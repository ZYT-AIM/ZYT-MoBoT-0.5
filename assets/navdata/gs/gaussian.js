'use strict';

// Orthographic Gaussian projection. Covariance = J R diag(scale²) Rᵀ Jᵀ.
// Render back-to-front with premultiplied alpha. The camera basis is shared with the box layer.
function createGaussianRenderer(gl, notify) {
  if (!gl || !gl.getExtension('OES_element_index_uint') || location.protocol === 'file:') return null;
  const program = gl.createProgram(),
    buffer = gl.createBuffer(),
    indices = gl.createBuffer();
  const vertex = `
 precision highp float;
 attribute vec3 xyz;
 attribute vec4 rgba;
 attribute vec4 rotation;
 attribute vec3 logs;
 attribute float tag;
 uniform vec2 selection;
 uniform vec3 origin;
 uniform vec4 basis;
 uniform vec4 view;
 uniform vec2 settings;
 varying vec4 col;
 varying vec3 conic;
 vec3 inverseRotate(vec3 v,vec4 q){
   return v+2.*cross(q.yzw,cross(q.yzw,v)-q.x*v);
 }
 void main(){
   vec3 pos=xyz/512.;
   vec3 p=pos-origin;
   vec3 right=vec3(basis.xy,0.);
   vec3 up=vec3(-basis.y*basis.z,basis.x*basis.z,basis.w);
   float ahead=dot(p.xy,vec2(-basis.y,basis.x));
   float cut=smoothstep(.65,1.0,-ahead/view.w)*(1.-smoothstep(.78,1.,basis.z));
   bool selected=tag>0. && abs(tag-selection.x)<.5;
   if(!selected&&pos.z>mix(settings.y,.24,cut)){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
   }
   gl_Position=vec4(dot(p,right)*view.x,dot(p,up)*view.y,0.,1.);
   vec4 q=normalize(rotation);
   vec3 sigma=exp(logs/24.-12.)*view.z;
   vec3 rx=inverseRotate(right,q)*sigma,ry=inverseRotate(up,q)*sigma;
   float filterWidth=settings.x;
   float a=dot(rx,rx)+filterWidth, b=dot(rx,ry), c=dot(ry,ry)+filterWidth;
   float lambda=.5*(a+c)+length(vec2(.5*(a-c),b));
   float diameter=clamp(5.4*sqrt(lambda),2.,64.);
   gl_PointSize=diameter;
   conic=vec3(c,2.*b,a)*(.5*diameter*diameter/max(.00001,a*c-b*b));
   col=rgba;
   if(tag>0.&&selection.y>.5){
     // A stable hue per instance, retaining the original surface shading.
     vec3 tint=.55+.4*cos(6.2831853*(tag*.618034+vec3(.0,.66,.33)));
     float light=dot(col.rgb,vec3(.30,.59,.11));
     vec3 dyed=selected?vec3(26.,109.,103.)/255.:tint;
     col.rgb=mix(col.rgb,dyed*(.77+.38*light),selected?.82:.56);
   }
 }`;
  const fragment = `
 precision highp float;
 varying vec4 col;
 varying vec3 conic;
 void main(){
   vec2 d=gl_PointCoord-vec2(.5);
   float exponent=dot(conic,vec3(d.x*d.x,d.x*d.y,d.y*d.y));
   if(exponent>6.)discard;
   float a=col.a*exp(-exponent);
   gl_FragColor=vec4(col.rgb*a,a);
 }`;
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  const attrs = [['xyz', 3, gl.SHORT, false, 0], ['rgba', 4, gl.UNSIGNED_BYTE, true, 6], ['rotation', 4, gl.BYTE, true, 10], ['logs', 3, gl.UNSIGNED_BYTE, false, 14]];
  attrs.forEach(([name], i) => gl.bindAttribLocation(program, i, name));
  gl.bindAttribLocation(program, 4, 'tag');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const [ori, axes, view, settings] = ['origin', 'basis', 'view', 'settings'].map(k => gl.getUniformLocation(program, k));
  const hist = new Uint32Array(65536),
    tagBuffer = gl.createBuffer(),
    selection = gl.getUniformLocation(program, 'selection');
  let tags, links, chosen, shown;
  function updateTags(w, objects, active) {
    if (shown === objects && chosen === active) return;
    shown = objects;
    chosen = active;
    previous = null;
    tags.fill(0);
    if (links && objects) {
      // In overlaps, give the current object precedence, then the curated group.
      function apply(id) {
        const offset = w.count + 1;
        for (let j = links[id]; j < links[id + 1]; j++) tags[links[offset + j]] = id + 1;
      }
      for (let i = objects.length - 1; i >= 0; i--) apply(objects[i].id);
      if (active) apply(active.id);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, tagBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, tags, gl.DYNAMIC_DRAW);
  }
  function pick(id, x, y, scale, center, cos, sin, se, ce, tolerance) {
    if (current !== id || !links || !shown) return;
    let hit = -1,
      closest = Infinity;
    const smooth = t => {
      const k = Math.min(1, Math.max(0, t));
      return k * k * (3 - 2 * k);
    };
    const fade = 1 - smooth((se - .78) / .22);
    // Reject clicks through occluding surfaces by testing the front samples first.
    for (let i = 0, j = 0; i < count; i++, j += 9) {
      const a = verts[j] / 512 - center[0],
        b = verts[j + 1] / 512 - center[1];
      const dx = (a * cos + b * sin) * scale - x;
      if (Math.abs(dx) > tolerance) continue;
      const z = verts[j + 2] / 512 - center[2],
        d = b * cos - a * sin,
        dy = -(d * se + z * ce) * scale - y;
      const r2 = dx * dx + dy * dy;
      if (r2 > tolerance * tolerance) continue;
      const maxZ = id === 5 ? 2.66 : 3.25;
      const clip = tags[i] === chosen?.id + 1 ? Infinity : maxZ + (.24 - maxZ) * smooth((-d / lastRadius - .65) / .35) * fade;
      if (verts[j + 2] / 512 > clip) continue;
      const distance = d * ce - z * se + r2 * .045;
      if (distance < closest) {
        hit = tags[i] - 1;
        closest = distance;
      }
    }
    return hit;
  }
  function linked(id, o) {
    if (current !== id || !links || !o) return null;
    return links[o.id + 1] - links[o.id];
  }
  let current,
    verts,
    depth,
    order,
    count,
    lastBasis,
    previous,
    controller,
    request,
    lastRadius = 1;
  function sort(bx, by, bz) {
    const axis = [bx, by, bz];
    if (lastBasis && axis.every((v, i) => Math.abs(v - lastBasis[i]) < .008)) return;
    lastBasis = axis;
    hist.fill(0);
    for (let i = 0, j = 0; i < count; i++, j += 9) {
      const d = 32768 - Math.round(verts[j] * bx + verts[j + 1] * by + verts[j + 2] * bz);
      depth[i] = d;
      hist[d]++;
    }
    for (let i = 1; i < hist.length; i++) hist[i] += hist[i - 1];
    for (let i = count - 1; i >= 0; i--) order[--hist[depth[i]]] = i;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.DYNAMIC_DRAW);
  }
  async function load(w) {
    if (controller) controller.abort();
    request = w.id;
    if (request === current) {
      notify(current, 'ready', count);
      return;
    }
    controller = new AbortController();
    try {
      const fetchFile = async name => {
        const res = await fetch('worlds/' + name + w.id + '.bin', {
          signal: controller.signal
        });
        if (!res.ok) throw Error('HTTP ' + res.status);
        return res.arrayBuffer();
      };
      const [bytes, map] = await Promise.all([fetchFile('g'), fetchFile('links')]);
      if (request !== w.id) return;
      if (bytes.byteLength !== w.gaussians * 18) throw Error('GS size mismatch');
      const next = new Uint32Array(map);
      if (next[0] !== 0 || next[w.count] !== next.length - w.count - 1 || next.some((n, i) => i <= w.count ? i && n < next[i - 1] : n >= w.gaussians)) throw Error('Invalid GS links');
      verts = new Int16Array(bytes);
      count = verts.length / 9;
      links = next;
      tags = new Uint16Array(count);
      shown = chosen = undefined;
      depth = new Uint16Array(count);
      order = new Uint32Array(count);
      previous = lastBasis = null;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      current = w.id;
      notify(w.id, 'ready', count);
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.warn(e);
        notify(w.id, 'fallback');
      }
    }
  }
  function draw(w, center, S, cos, sin, se, ce, width, height, px, radius, objects, active, color) {
    if (current !== w.id) return false;
    lastRadius = radius;
    updateTags(w, objects, active);
    const key = [...center, S, cos, sin, se, ce, width, height, px, color].join('/');
    if (previous === key) return true;
    previous = key;
    sort(-sin * ce, cos * ce, -se);
    gl.useProgram(program);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    attrs.forEach(([, n, t, norm, off], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, t, norm, 18, off);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, tagBuffer);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.UNSIGNED_SHORT, false, 2, 0);
    gl.uniform2f(selection, active ? active.id + 1 : 0, +color);
    gl.uniform3fv(ori, center);
    gl.uniform4f(axes, cos, sin, se, ce);
    gl.uniform4f(view, 2 * S / width, 2 * S / height, S * px, radius);
    const sigma = Math.min(1.8, Math.max(.43, w.step * S * px * .37));
    gl.uniform2f(settings, .16 + sigma * sigma, w.id === 5 ? 2.66 : 3.25);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.POINTS, count, gl.UNSIGNED_INT, 0);
    return true;
  }
  return {
    draw,
    load,
    pick,
    linked,
    invalidate() {
      previous = null;
    }
  };
}
