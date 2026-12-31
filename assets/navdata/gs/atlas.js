// A standalone renderer keeps WebGL state, canvas input and projection coordinates isolated.
'use strict';

const $ = s => document.querySelector(s),
  $$ = s => Array.from(document.querySelectorAll(s));
const en = new URLSearchParams(location.search).get('lang') === 'en';
const translate = (zh, english) => en ? english : zh;
document.documentElement.lang = translate('zh-CN', 'en');
for (const el of $$('[data-label]')) {
  const label = translate(...el.dataset.label.split('|'));
  el.title = label;
  el.setAttribute('aria-label', label);
}
if (en) {
  for (const el of $$('[data-en]')) el.textContent = el.dataset.en;
  const labels = {
    '白色轿车': 'White sedan',
    '黑色奔驰车': 'Black sedan',
    '白色汽车': 'White car',
    '黑色轿车': 'Black car',
    '白色骆驼': 'White camel',
    '仙鹤摆件': 'Crane',
    '彩绘大花瓶': 'Painted vase',
    '麻将桌': 'Mahjong table',
    '棕色皮椅': 'Brown chair',
    '客户休息区招牌': 'Lounge sign'
  };
  worlds.forEach((w, i) => {
    w.name = ['Car showroom', 'Gallery', 'Open office', 'Game room'][i];
    for (const o of [...w.objects, ...w.extra]) {
      const label = o.category || 'object';
      o.label = labels[o.label] || label[0].toUpperCase() + label.slice(1);
    }
  });
}
function tabs(root, items, cb, selected = 0) {
  let active = selected;
  root.replaceChildren(...items.map((txt, i) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.onclick = () => choose(i);
    return b;
  }));
  function choose(i) {
    active = i;
    [...root.children].forEach((b, j) => {
      b.classList.toggle('on', i === j);
      b.setAttribute('aria-pressed', i === j);
    });
    cb(i);
  }
  choose(active);
  return choose;
}
(() => {
  const stage = $('#explore'),
    viewport = $('#orbit'),
    overlay = $('#overlay'),
    ctx = overlay.getContext('2d'),
    cache = new Map(),
    loading = new Set();
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    pi = Math.PI;
  let scene,
    obj,
    layer = 0,
    angle,
    tilt,
    zoom,
    center,
    radius,
    W,
    H,
    px,
    S,
    cos,
    sin,
    ce,
    se,
    visible = false,
    spin = false,
    frame = 0,
    last = 0,
    dirty = true,
    fallback;
  let cloud = $('#pointCanvas'),
    gl = cloud.getContext('webgl', {
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true
    });
  let program,
    buf,
    uniforms = {},
    activeGPU,
    gs,
    fullBoxes = false,
    color = true;
  function initGL() {
    if (!gl) {
      spin = false;
      fallback = cloud.getContext('2d');
      return;
    }
    try {
      program = gl.createProgram();
      for (let [t, src] of [[gl.VERTEX_SHADER, `
   precision highp float;
   attribute vec3 coord;
   attribute vec4 color;
   uniform vec3 origin;
   uniform vec4 rot;
   uniform vec4 viewport;
   uniform vec2 factor;
   varying lowp vec3 rgb;
   void main(){
    vec3 p=coord/512.-origin;
    vec2 d=vec2(dot(p.xy,rot.xy),dot(p.xy,vec2(-rot.y,rot.x)));
    float height=d.y*rot.z+p.z*rot.w;
    float depth=d.y*rot.w-p.z*rot.z;
    gl_Position=vec4(d.x*viewport.x,height*viewport.y,depth*.008,1.);
    gl_PointSize=viewport.z;
    float cut=smoothstep(.62,1.04,-d.y/viewport.w)*(1.-smoothstep(.78,1.,rot.z));
    if(coord.z/512.>mix(factor.y,.24,cut) || (factor.x>0.5 && coord.z<60.))gl_Position.z=2.;
    vec3 base=pow(color.rgb,vec3(.91))*(.84+.24*color.a);
    rgb=mix(base,base*vec3(.32,.40,.46),factor.x);
   }`], [gl.FRAGMENT_SHADER, `
   precision mediump float;
   varying lowp vec3 rgb;
   void main(){
    vec2 d=gl_PointCoord-vec2(.5);
    if(dot(d,d)>.29)discard;
    gl_FragColor=vec4(rgb,1.);
   }`]]) {
        const sh = gl.createShader(t);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program, sh);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || 'WebGL program link failed');
      gl.useProgram(program);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let [name, n, t, norm, off] of [['coord', 3, gl.SHORT, false, 0], ['color', 4, gl.UNSIGNED_BYTE, true, 6]]) {
        const l = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, t, norm, 10, off);
      }
      for (let k of ['origin', 'rot', 'viewport', 'factor']) uniforms[k] = gl.getUniformLocation(program, k);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      activeGPU = null;
    } catch (err) {
      console.warn('3DGS WebGL disabled, using Canvas fallback', err);
      useCanvas();
    }
  }
  function useCanvas() {
    const replacement = cloud.cloneNode();
    cloud.replaceWith(replacement);
    cloud = replacement;
    gs = null;
    gl = null;
    program = null;
    spin = false;
    fallback = cloud.getContext('2d');
  }
  initGL();
  cloud.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    useCanvas();
    onGS(scene.id, 'fallback');
    spinning(false);
  });
  function onGS(id, state) {
    if (scene?.id !== id) return;
    $('#surface').disabled = state !== 'ready';
    stage.dataset.render = state;
    if (state === 'ready') $('#loading').hidden = true;
    update();
  }
  try {
    gs = createGaussianRenderer(gl, onGS);
  } catch (err) {
    console.warn('3DGS unavailable', err);
  }
  $('#surface').onclick = () => {
    color = !color;
    $('#surface').setAttribute('aria-pressed', color);
    update();
  };
  let showAll = false;
  $('#allObjects').onclick = () => {
    showAll = !showAll;
    $('#allObjects').setAttribute('aria-pressed', showAll);
    spinning(false);
    refresh();
  };
  $('#density').onclick = () => {
    fullBoxes = !fullBoxes;
    $('#density').setAttribute('aria-pressed', fullBoxes);
    update();
  };
  function project3([x, y, z]) {
    x -= center[0];
    y -= center[1];
    z -= center[2];
    return [W / 2 + (x * cos + y * sin) * S, H / 2 - ((-x * sin + y * cos) * se + z * ce) * S];
  }
  function drawCloud() {
    let data = cache.get(scene.id),
      nav = layer === 2,
      size = clamp(scene.step * S * 2.12, 1.65, 7.0);
    if (gl && program) {
      if (!nav && gs?.draw(scene, center, S, cos, sin, se, ce, W, H, px, radius, layer === 1 ? matches : null, layer === 1 ? obj : null, color)) return;
      gs?.invalidate();
      gl.useProgram(program);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
      for (const [name, n, t, norm, off] of [['coord', 3, gl.SHORT, false, 0], ['color', 4, gl.UNSIGNED_BYTE, true, 6]]) {
        const index = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index, n, t, norm, 10, off);
      }
      gl.viewport(0, 0, cloud.width, cloud.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!data) return;
      if (activeGPU !== scene.id) {
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        activeGPU = scene.id;
      }
      gl.uniform3fv(uniforms.origin, center);
      gl.uniform4f(uniforms.rot, cos, sin, se, ce);
      gl.uniform4f(uniforms.viewport, 2 * S / W, 2 * S / H, size * px, radius);
      gl.uniform2f(uniforms.factor, +nav, scene.id === 2 ? 3.25 : 2.68);
      gl.drawArrays(gl.POINTS, 0, data.length / 10);
    } else if (fallback) {
      const w = cloud.width,
        h = cloud.height,
        img = fallback.createImageData(w, h),
        pixels = img.data,
        zbuf = new Float32Array(w * h).fill(99);
      if (data) {
        const pts = new Int16Array(data.buffer),
          step = pointers.size ? 15 : 5;
        for (let i = 0; i < pts.length; i += step) {
          const x = pts[i] / 512 - center[0],
            y = pts[i + 1] / 512 - center[1],
            z = pts[i + 2] / 512 - center[2],
            d = -x * sin + y * cos;
          if (pts[i + 2] / 512 > (scene.id === 2 ? 3.25 : 2.68) || d < -.83 * radius && se < .91 && pts[i + 2] > 280 || nav && pts[i + 2] < 60) continue;
          const u = Math.floor(w / 2 + (x * cos + y * sin) * S * px),
            v = Math.floor(h / 2 - (d * se + z * ce) * S * px);
          if (u < 0 || u >= w - 1 || v < 0 || v >= h - 1) continue;
          const depth = d * ce - z * se,
            k = v * w + u;
          if (depth > zbuf[k]) continue;
          zbuf[k] = depth;
          const a = i * 2 + 6,
            t = nav ? .4 : 1.05;
          for (let b = k; b <= k + w; b += w) for (let c = 0; c <= 1; c++) {
            const n = (b + c) * 4;
            pixels[n] = data[a] * t;
            pixels[n + 1] = data[a + 1] * t;
            pixels[n + 2] = data[a + 2] * t;
            pixels[n + 3] = 255;
          }
        }
      }
      fallback.putImageData(img, 0, 0);
    }
  }
  const tags = $('#markers');
  function line(p, q) {
    ctx.moveTo(...p);
    ctx.lineTo(...q);
  }
  let matches = [],
    markers = [],
    hits = [];
  function drawBoxes() {
    const rects = [],
      labels = [],
      dots = [],
      frames = [],
      used = new Set();
    const mobile = W < 470,
      max = mobile ? 4 : Math.min(10, Math.floor(W / 92));
    hits = [];
    // Place the selected object first, then favour spatially separated names.
    const ordered = obj ? [obj, ...matches.filter(o => o !== obj)] : [];
    for (const o of ordered) {
      const on = o === obj,
        raw = o.extra;
      const [cx, cy] = project3(o.center);
      if (!on && (cx < 0 || cx > W || cy < 0 || cy > H)) continue;
      hits.push([cx, cy, o]);
      dots.push([cx, cy, on, raw]);
      if (!on && labels.length >= max) continue;
      const crowded = labels.some(t => Math.hypot(t.cx - cx, t.cy - cy) < (mobile ? 45 : 68));
      if (!on && (crowded || used.has(o.label) && matches.length > max * 2)) continue;
      const pts = o.corners.map(project3);
      const top = Math.min(...pts.map(p => p[1])),
        bottom = Math.max(...pts.map(p => p[1]));
      const mark = markers[labels.length];
      const width = Math.min(145, Math.min(W * .4, Math.ceil(ctx.measureText(o.label).width) + (mobile ? 27 : 34)));
      const h = mobile ? 23 : 27;
      const x = clamp(cx - width / 2, 6, W - width - 8);
      const fits = t => t >= 49 && t + h < H - 44 && rects.every(([l, u, r, b]) => x + width + 6 < l || x > r + 6 || t + h + 5 < u || t > b + 5) && !(x + width >= W - 59 && t > H / 2 - 124 && t < H / 2 + 98);
      let y = [clamp(top - h - 13, 52, H - h - 46), bottom + 11, top - 2 * h - 20, bottom + h + 18].find(fits);
      if (y === undefined) {
        if (!on) continue;
        y = 55;
      }
      const color = on ? '#63b189' : raw ? '#cbdbea' : '#13393c';
      labels.push({
        cx,
        cy,
        mark,
        x,
        y,
        width,
        h,
        color,
        on,
        o,
        top,
        bottom
      });
      used.add(o.label);
      rects.push([x, y, x + width, y + h]);
      frames.push({
        pts,
        color,
        on
      });
    }
    if (fullBoxes) {
      ctx.beginPath();
      for (const [,, o] of hits) {
        if (o === obj || labels.some(t => t.o === o)) continue;
        const pts = o.corners.map(project3);
        pts.forEach((p, i) => {
          for (let k of [1, 2, 4]) if (i < (i ^ k)) line(p, pts[i ^ k]);
        });
      }
      ctx.strokeStyle = matches.length > 100 ? '#8fecd94a' : '#1a6d678c';
      ctx.lineWidth = .95;
      ctx.stroke();
    }
    for (const {
      pts,
      color,
      on
    } of frames.reverse()) {
      ctx.beginPath();
      pts.forEach((p, i) => {
        for (let k of [1, 2, 4]) if (i < (i ^ k)) line(p, pts[i ^ k]);
      });
      ctx.lineWidth = on ? 2.25 : 1;
      ctx.strokeStyle = on ? color : color + '99';
      ctx.shadowColor = '#000a';
      ctx.shadowBlur = on ? 3 : 0;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    for (const [x, y, on, raw] of dots.reverse()) {
      if (!fullBoxes && !on && !labels.some(l => l.cx === x && l.cy === y)) continue;
      ctx.beginPath();
      ctx.arc(x, y, on ? 5 : raw ? 2.3 : 3.6, 0, 2 * pi);
      ctx.fillStyle = on ? '#63b189' : raw ? '#d1e6f1a6' : '#a9e8c8';
      ctx.fill();
      ctx.lineWidth = on ? 1.7 : 1;
      ctx.strokeStyle = on ? '#fff' : '#062322ba';
      ctx.stroke();
    }
    for (const {
      mark,
      x,
      y,
      width,
      h,
      color,
      on,
      o,
      cx,
      cy
    } of labels) {
      if (mark.ref !== o) {
        mark.ref = o;
        mark.textContent = o.label;
        mark.title = translate('查看 ', 'View ') + o.label + ' #' + o.id;
        mark.classList.toggle('raw', o.extra);
        mark.setAttribute('aria-label', mark.title);
      }
      mark.setAttribute('aria-pressed', on);
      mark.style.visibility = 'visible';
      mark.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      ctx.beginPath();
      line([x + width / 2, y + h / 2], [cx, cy]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let k = labels.length; k < markers.length; k++) markers[k].style.visibility = 'hidden';
  }
  for (let i = 0; i < 15; i++) {
    const m = document.createElement('button');
    m.onpointerdown = () => spinning(false);
    m.onclick = () => {
      spinning(false);
      chooseObject(m.ref);
    };
    tags.appendChild(m);
    markers.push(m);
  }
  let walk,
    paths,
    ground;
  function prepMap() {
    const {
        grid: g,
        unit,
        cells,
        start
      } = scene,
      n = cells.length / 3;
    const [A, B] = g.shape;
    walk = [];
    const indices = new Int32Array(A * B).fill(-1);
    ground = document.createElement('canvas');
    ground.width = A;
    ground.height = B;
    const ink = ground.getContext('2d');
    let best = 1e6,
      source;
    for (let i = 0; i < n; i++) {
      let r = cells[i * 3],
        c = cells[i * 3 + 1],
        ok = cells[i * 3 + 2];
      const p = gridPoint(r + .5, c + .5);
      walk.push({
        r,
        c,
        p,
        ok
      });
      const dist = (p[0] - start[0]) ** 2 + (p[1] - start[1]) ** 2;
      if (ok) {
        indices[r * B + c] = i;
        if (dist < best) {
          best = dist;
          source = i;
        }
      }
      ink.fillStyle = ok ? '#1a6d67' : '#cfa56b';
      ink.fillRect(r, c, 1, 1);
    }
    paths = new Int32Array(n).fill(-1);
    paths[source] = source;
    let q = [source];
    for (let k = 0; k < q.length; k++) {
      const i = q[k],
        {
          r,
          c
        } = walk[i];
      for (let d of [-B, B, 1, -1]) {
        const j = indices[r * B + c + d];
        if (j >= 0 && paths[j] < 0 && Math.abs(walk[j].c - c) <= 1) {
          paths[j] = i;
          q.push(j);
        }
      }
    }
    routeTo(q[Math.floor(.985 * q.length)]);
  }
  function gridPoint(r, c) {
    const {
      grid: g,
      unit
    } = scene;
    return g.right.map((v, i) => v * (g.origin[0] + r * unit) + g.forward[i] * (g.origin[1] + c * unit));
  }
  function routeTo(index) {
    const no = paths[index] < 0;
    let end = walk[index];
    const path = [];
    if (!no) for (let k = index;; k = paths[k]) {
      path.push(walk[k].p);
      if (paths[k] === k) break;
    }
    scene.path = path.reverse();
    scene.end = end.p;
    $('#routeStatus').textContent = no
      ? translate('请选择绿色地面上的停点。', 'Choose a point on the green floor.')
      : '';
    update();
  }
  function findPoint(x, y) {
    let best = 1e7,
      index = 0;
    walk.forEach(({
      p
    }, i) => {
      const [u, v] = project3(p),
        d = (x - u) ** 2 + (y - v) ** 2;
      if (d < best) {
        best = d;
        index = i;
      }
    });
    if (best < Math.max(10, scene.unit * S) ** 2) routeTo(index);else $('#routeStatus').textContent = translate('这里没有可用网格，请点选地图上的色块。', 'Pick a point inside the grid.');
  }
  function drawPath() {
    let [[x, y], [r, c], [a, b]] = [[0, 0], [1, 0], [0, 1]].map(([u, v]) => project3(gridPoint(u, v)));
    ctx.save();
    ctx.transform(r - x, c - y, a - x, b - y, x, y);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = .66;
    ctx.drawImage(ground, 0, 0);
    ctx.restore();
    let points = scene.path.map(project3);
    ctx.beginPath();
    points.forEach(p => ctx.lineTo(...p));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#63b189';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    for (let [p, txt, col] of [[points[0] || project3(scene.start), translate('起点', 'Start'), '#fff'], [project3(scene.end), points.length ? translate('终点', 'Goal') : translate('不连通', 'No path'), '#63b189']]) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(...p, 6, 0, 2 * pi);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeText(txt, p[0], p[1] - 12);
      ctx.fillText(txt, p[0], p[1] - 12);
    }
  }
  function render() {
    W = viewport.clientWidth;
    H = viewport.clientHeight;
    if (!W || !H) return;
    px = gl ? Math.min(1.65, devicePixelRatio) : 1;
    for (let c of [cloud, overlay]) if (c.width !== Math.round(W * px) || c.height !== Math.round(H * px)) {
      c.width = Math.round(W * px);
      c.height = Math.round(H * px);
    }
    cos = Math.cos(angle);
    sin = Math.sin(angle);
    se = Math.sin(tilt);
    ce = Math.cos(tilt);
    const [lo, hi] = scene.bounds,
      dx = (hi[0] - lo[0]) * .5 + .65,
      dy = (hi[1] - lo[1]) * .5 + .65;
    const sx = Math.abs(sin),
      cx = Math.abs(cos);
    S = Math.min(W * .46 / (cx * dx + sx * dy), H * .46 / ((sx * dx + cx * dy) * se + 1.55 * ce)) * zoom;
    drawCloud();
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (layer === 1) {
      ctx.font = '600 ' + (W < 530 ? 10 : 12) + 'px ' + getComputedStyle(stage).fontFamily;
      drawBoxes();
    }
    if (layer === 2) drawPath();
    $('#above').setAttribute('aria-pressed', tilt === pi / 2);
  }
  function loop(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    const run = spin;
    if (run && last) angle += Math.min(80, time - last) * .000105;
    if (dirty || run) {
      render();
      dirty = false;
    }
    last = run ? time : 0;
    if (run) frame = requestAnimationFrame(loop);
  }
  function update() {
    dirty = true;
    if (!frame) frame = requestAnimationFrame(loop);
  }
  function spinning(v) {
    spin = v;
    $('#spin').textContent = spin ? translate('暂停', 'Pause') : translate('旋转', 'Spin');
    $('#spin').setAttribute('aria-pressed', spin);
    update();
  }
  $('#spin').onclick = () => spinning(!spin);
  function reset() {
    let [lo, hi] = scene.bounds;
    center = lo.map((n, i) => (n + hi[i]) / 2);
    center[2] = 1.24;
    radius = .52 * Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    zoom = .93;
    angle = {
      5: 1.24,
      2: -.22,
      7: -.55,
      8: .38
    }[scene.id];
    tilt = .65;
    if (layer === 2) {
      tilt = pi / 2;
      angle = scene.id === 5 ? pi / 2 : 0;
      zoom = .92;
    }
    update();
  }
  function scale(v) {
    zoom = clamp(zoom * v, .52, 4);
    if (layer === 1) focusCenter();
    spinning(false);
  }
  function focusCenter() {
    if (!obj) return;
    const inBounds = [0, 1].every(k => obj.center[k] >= scene.bounds[0][k] && obj.center[k] <= scene.bounds[1][k]);
    const a = inBounds ? clamp(1.6 - 1.6 / zoom, 0, 1) : 1;
    center[2] = 1.24 + (obj.center[2] - 1.24) * a;
    for (let k = 0; k < 2; k++) {
      const c = (scene.bounds[0][k] + scene.bounds[1][k]) * .5;
      center[k] = c + (obj.center[k] - c) * a;
    }
  }
  $('#home').onclick = () => {
    reset();
    spinning(false);
  };
  $('#above').onclick = () => {
    spinning(false);
    tilt = tilt === pi / 2 ? .68 : pi / 2;
    zoom = .93;
    focusCenter();
  };
  $('#plus').onclick = () => scale(1.23);
  $('#minus').onclick = () => scale(1 / 1.23);
  const pointers = new Map();
  let startX,
    startY,
    moved,
    pinch = 0;
  const distance = () => {
    let [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  viewport.onpointerdown = e => {
    if (e.target.closest('button')) return;
    viewport.focus({
      preventScroll: true
    });
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY
    });
    spinning(false);
    if (pointers.size === 1) {
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
    } else {
      pinch = distance();
      moved = true;
    }
  };
  viewport.onpointermove = e => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    let x = e.clientX,
      y = e.clientY;
    pointers.set(e.pointerId, {
      x,
      y
    });
    if (pointers.size === 2) {
      const d = distance();
      if (pinch > 1) scale(d / pinch);
      pinch = d;
    } else {
      moved = moved || Math.hypot(startX - x, startY - y) > 4;
      if (!moved) return;
      angle += (x - old.x) * .007;
      tilt = clamp(tilt + (y - old.y) * .006, .16, pi / 2);
      update();
    }
  };
  viewport.onlostpointercapture = viewport.onpointercancel = e => {
    pointers.delete(e.pointerId);
    update();
  };
  // Intersect the orthographic viewing ray with the original oriented boxes.
  // A roof or back surface may lack annotated samples even on a clearly visible object.
  function boxHit(x, y) {
    const u = (x - W / 2) / S,
      v = (H / 2 - y) / S;
    const origin = [center[0] + u * cos - v * sin * se, center[1] + u * sin + v * cos * se, center[2] + v * ce];
    const ray = [-sin * ce, cos * ce, -se];
    let best = Infinity,
      result;
    for (const [,, o] of hits) {
      const start = o.corners[0];
      let lo = -Infinity,
        hi = Infinity;
      for (const j of [1, 2, 4]) {
        const axis = o.corners[j].map((a, i) => a - start[i]);
        const length2 = dot(axis, axis);
        const offset = dot(diff(origin, start), axis),
          speed = dot(ray, axis);
        if (length2 < 1e-10 || Math.abs(speed) < 1e-9) {
          if (offset < 0 || offset > length2) {
            hi = -Infinity;
            break;
          }
          continue;
        }
        const a = -offset / speed,
          b = (length2 - offset) / speed;
        lo = Math.max(lo, Math.min(a, b));
        hi = Math.min(hi, Math.max(a, b));
        if (lo > hi) break;
      }
      if (lo <= hi && Number.isFinite(lo) && lo < best) {
        best = lo;
        result = o;
      }
    }
    return result;
  }
  viewport.onpointerup = e => {
    if (!pointers.delete(e.pointerId)) return;
    update();
    if (moved || pointers.size) return;
    const r = viewport.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    if (layer === 2) findPoint(x, y);
    if (layer === 1) {
      const id = gs?.pick(scene.id, x - W / 2, y - H / 2, S, center, cos, sin, se, ce, e.pointerType === 'touch' ? 5 : 3);
      const picked = matches.find(o => o.id === id) || boxHit(x, y);
      let near = hits.map(([u, v, o]) => [Math.hypot(u - x, v - y), o]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] < 6) chooseObject(near[1]);else if (picked) chooseObject(picked);else if (near && near[0] < (e.pointerType === 'touch' ? 24 : 15)) chooseObject(near[1]);
    }
  };
  viewport.addEventListener('wheel', e => {
    if (!e.ctrlKey && document.activeElement !== viewport) return;
    e.preventDefault();
    scale(Math.exp(-e.deltaY * .0014));
  }, {
    passive: false
  });
  viewport.onkeydown = e => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '+', '-', '=', '0'].includes(e.key)) return;
    e.stopPropagation();
    e.preventDefault();
    spinning(false);
    switch (e.key) {
      case 'ArrowUp':
        tilt = clamp(tilt + .1, .16, pi / 2);
        break;
      case 'ArrowDown':
        tilt = clamp(tilt - .1, .16, pi / 2);
        break;
      case 'ArrowLeft':
        angle -= .14;
        break;
      case 'ArrowRight':
        angle += .14;
        break;
      case '0':
        reset();
        break;
      default:
        scale(e.key === '-' ? 1 / 1.2 : 1.2);
    }
  };
  function chooseObject(o) {
    obj = o;
    if(layer === 1) focusCenter();
    update();
  }
  function refresh() {
    matches = showAll ? scene.objects.concat(scene.extra) : scene.objects;
    hits = [];
    chooseObject(matches.includes(obj) ? obj : matches[0]);
  }
  tabs($('#layers'), [translate('场景', 'Scene'), translate('GS 实例', 'Objects'), translate('通行区域', 'Paths')], i => {
    const prev = layer;
    layer = i;
    tags.hidden = $('#highlight').hidden = i !== 1;
    $('#routeStatus').hidden = i !== 2;
    if (scene && (i === 2 || prev === 2)) {
      reset();
      spinning(false);
    }
    update();
  }, 1);
  window.bindPoints = (id, b64) => {
    let raw;
    try {
      raw = atob(b64);
    } catch {
      raw = '';
    }
    const data = new Uint8Array(raw.length);
    for (let k = 0; k < raw.length; k++) data[k] = raw.charCodeAt(k);
    if (!raw || data.length !== worlds.find(w => w.id === id)?.packed * 10) {
      loading.delete(id);
      if (scene && scene.id === id) {
        $('#loading').hidden = false;
        $('#loading').textContent = translate('请重新加载场景','Reload the scene');
      }
      return;
    }
    cache.set(id, data);
    loading.delete(id);
    if (scene && scene.id === id) {
      $('#loading').hidden = true;
      update();
    }
  };
  function getPoints(id) {
    $('#loading').hidden = cache.has(id);
    if (cache.has(id) || loading.has(id)) return;
    $('#loading').textContent = translate('正在读取三维点云…', 'Loading…');
    loading.add(id);
    const s = document.createElement('script');
    s.src = `worlds/p${id}.js`;
    s.onload = () => s.remove();
    s.onerror = () => {
      loading.delete(id);
      if (scene.id === id) $('#loading').textContent = translate('点云读取失败，请重新选择场景', 'Unable to load the point cloud. Try another scene.');
      s.remove();
    };
    document.body.appendChild(s);
  }
  function selectWorld(i) {
    scene = worlds[i];
    reset();
    $$('#worldList button').forEach((btn, k) => btn.setAttribute('aria-pressed', i === k));
    obj = null;
    refresh();
    prepMap();
    getPoints(scene.id);
    onGS(scene.id, gs ? 'loading' : 'fallback');
    gs?.load(scene);
  }
  worlds.forEach((w, i) => {
    const b = document.createElement('button');
    b.textContent = w.name;
    b.onclick = () => selectWorld(i);
    $('#worldList').appendChild(b);
  });
  // The article supplies its own illustrated selector. Keep the standalone tabs.
  const requested = new URLSearchParams(location.search).get('scene');
  const initial = worlds.findIndex(w => String(w.id) === requested);
  if (initial >= 0) {
    $('#worldList').hidden = true;
    document.addEventListener('select-world', ({detail}) => {
      const index = worlds.findIndex(w => w.id === detail);
      if (index >= 0 && scene !== worlds[index]) selectWorld(index);
    });
  }
  selectWorld(initial < 0 ? 0 : initial);
  spinning(spin);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(viewport);
  new ResizeObserver(update).observe(viewport);
  document.addEventListener('visibilitychange', update);
})();
