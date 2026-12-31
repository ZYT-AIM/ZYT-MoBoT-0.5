// Offline orthographic globe. The map and the pins use the same longitude and latitude.
function createStreetGlobe(root, locations, select) {
  const rad = Math.PI / 180;
  const full = 2 * Math.PI;
  const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  const clamp = angle => Math.max(-1.45, Math.min(1.45, angle));
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const pins = locations.map(([lon, lat], i) => {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.onclick = () => select(i);
    root.append(pin);
    return {pin, lon: lon * rad, lat: lat * rad};
  });

  // Rasterize the Natural Earth rings once. Project this mask without WebGL or map tiles.
  const mask = document.createElement('canvas');
  const width = mask.width = 2160;
  const height = mask.height = width / 2;
  const m = mask.getContext('2d', {willReadFrequently: true});
  m.fillStyle = '#f4f8f7';
  m.fillRect(0, 0, width, height);
  const land = new Path2D();
  for (const ring of landRings) {
    for (const [i, [x, y]] of ring.entries()) {
      const u = (x + 180) * 6, v = (90 - y) * 6;
      if (i) land.lineTo(u, v);
      else land.moveTo(u, v);
    }
    land.closePath();
  }
  m.fillStyle = '#ffffff';
  m.fill(land, 'evenodd');
  // Fine dots keep the white land legible against the pale ocean.
  m.save();
  m.clip(land, 'evenodd');
  // One clipped draw avoids a separate coastline mask pass for every dot.
  const dots = new Path2D();
  m.fillStyle = '#8eaead';
  for (let y = 6; y < height; y += 10) {
    const spacing = 10 / Math.cos((y / height - .5) * Math.PI);
    for (let x = (y % 20) / 20 * spacing; x < width; x += spacing) dots.rect(x, y, 3.1, 3.1);
  }
  m.fill(dots);
  m.restore();
  m.lineWidth = 2.5;
  m.strokeStyle = '#adc7c5';
  m.stroke(land);
  m.beginPath();
  for (let i = 0; i < width; i += 120) {
    m.moveTo(i, 0);
    m.lineTo(i, height);
  }
  for (let i = height / 2 % 120; i < height; i += 120) {
    m.moveTo(0, i);
    m.lineTo(width, i);
  }
  m.strokeStyle = '#1a6d6730';
  m.lineWidth = 2;
  m.stroke();
  const pixels = m.getImageData(0, 0, width, height).data;
  let lon = 0, lat = 0, active = -1, animation = 0, drag;
  let region = null;
  const preview = ctx.createImageData(320, 320);
  const still = ctx.createImageData(720, 720);

  // Use a local equirectangular projection for the fixed detail map. Draw
  // from the source rings so that the globe's dot pattern is not enlarged.
  function drawRegion() {
    const n = canvas.width = canvas.height = still.width;
    const scale = n * region.zoom * rad / 12;
    ctx.fillStyle = '#edf5f3';
    ctx.fillRect(0, 0, n, n);
    ctx.save();
    ctx.translate(n / 2, n / 2);
    ctx.scale(scale * Math.cos(lat), scale);
    ctx.translate(-(region.lon + 180) * 6, -(90 - region.lat) * 6);
    ctx.fillStyle = '#fff';
    ctx.fill(land, 'evenodd');
    ctx.strokeStyle = '#adc7c5';
    ctx.lineWidth = 3 / scale;
    ctx.stroke(land);
    ctx.clip(land, 'evenodd');
    ctx.resetTransform();
    const pattern = new Path2D();
    ctx.fillStyle = '#bed3d1';
    for (let y = 0; y < n; y += 14)
      for (let x = (y % 28) / 2; x < n; x += 14) pattern.rect(x, y, 4, 4);
    ctx.fill(pattern);
    ctx.restore();
    placePins();
  }

  function draw(moving = false) {
    const image = moving ? preview : still;
    const n = image.width;
    const rgba = image.data;
    const cos = Math.cos(lat), sin = Math.sin(lat);
    if (canvas.width !== n) canvas.width = canvas.height = n;
    // Inverse orthographic projection for the visible hemisphere.
    for (let v = 0; v < n; v++) {
      const y = 1 - (2 * v + 1) / n;
      const dx = Math.sqrt(1 - y * y);
      const first = Math.ceil((1 - dx) * n / 2 - .5);
      for (let u = first; u < n - first; u++) {
        const x = (2 * u + 1) / n - 1;
        const z = Math.sqrt(Math.max(0, 1 - x*x - y*y));
        const a = lon + Math.atan2(x, z*cos - y*sin);
        const b = Math.asin(y*cos + z*sin);
        const col = Math.floor(width * (1.5 + a / full)) % width;
        const row = Math.min(height - 1, Math.floor(height * (.5 - b / Math.PI)));
        const source = 4 * (row * width + col), dest = 4 * (v * n + u);
        const lighting = 1 - 19 * (1 - z) - 5 * x + 9 * y;
        rgba[dest] = pixels[source] + lighting;
        rgba[dest + 1] = pixels[source + 1] + lighting * .91;
        rgba[dest + 2] = pixels[source + 2] + lighting * .84;
        rgba[dest + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    placePins();
  }

  // Keep the selected location and the pins nearest the viewer at their
  // projected coordinates. The filmstrip always offers every city.
  function placePins() {
    const size = root.clientWidth;
    const cos = Math.cos(lat), sin = Math.sin(lat);
    const visible = [];
    const zoom = region?.zoom || 1;
    for (const [i, city] of pins.entries()) {
      const phi = city.lat, delta = city.lon - lon;
      const side = Math.cos(phi) * Math.cos(delta);
      const depth = Math.sin(phi)*sin + side*cos;
      if (region ? !region.indices.has(i) : depth < .055) {
        city.pin.hidden = true;
        continue;
      }
      const x = .5 + (region ? zoom * delta * cos : Math.cos(phi) * Math.sin(delta)) / 2;
      const y = .5 - (region ? zoom * (phi - lat) : Math.sin(phi)*cos - side*sin) / 2;
      visible.push({pin:city.pin, x, y, priority:city === pins[active] ? 2 : depth});
    }
    // The regional view is fixed. Ease overlapping markers apart without
    // shifting the cluster when a different city is selected.
    if (region && size) {
      for (let pass = 0; pass < 10; pass++) {
        for (const a of visible) for (const b of visible) {
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
          if (!d || d * size >= 14) continue;
          const offset = (14 / size - d) / (2 * d);
          a.x += dx * offset;
          a.y += dy * offset;
          b.x -= dx * offset;
          b.y -= dy * offset;
        }
      }
    }
    const placed = [];
    for (const point of visible.sort((a, b) => b.priority - a.priority)) {
      const {pin, x, y} = point;
      pin.hidden = !region && placed.some(p => Math.hypot(x - p.x, y - p.y) * size < (p.priority === 2 ? 16 : 12));
      if (pin.hidden) continue;
      pin.style.left = x * 100 + '%';
      pin.style.top = y * 100 + '%';
      placed.push(point);
    }
  }
  new ResizeObserver(placePins).observe(root);

  function center(index, names, force = false, focus = null) {
    pins.forEach(({pin}, i) => {
      pin.title = names[i];
      pin.setAttribute('aria-label', names[i]);
      pin.setAttribute('aria-pressed', i === index);
    });
    if (!force && index === active && focus === region) return;
    if (focus && focus === region) {
      active = index;
      return;
    }
    region = focus;
    root.classList.toggle('local', !!region);
    canvas.tabIndex = region ? -1 : 0;
    cancelAnimationFrame(animation);
    drag = null;
    if (region) {
      active = index;
      lon = region.lon * rad;
      lat = region.lat * rad;
      drawRegion();
      return;
    }
    const instant = active < 0 || reducedMotion.matches;
    active = index;
    const start = performance.now(), fromLon = lon, fromLat = lat;
    const turn = wrap(pins[index].lon - lon);
    const tilt = pins[index].lat * .82 - lat;
    function step(now) {
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / 690));
      const eased = t * t * (3 - 2 * t);
      lon = wrap(fromLon + turn * eased);
      lat = fromLat + tilt * eased;
      draw(t < 1);
      if (t < 1) animation = requestAnimationFrame(step);
    }
    step(start);
  }
  // A gesture may start on a marker. Capture a drag only after it moves,
  // so tapping a marker still selects it.
  root.onpointerdown = e => {
    if (region || !e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(animation);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, lon, lat};
  };
  root.onpointermove = e => {
    if (drag?.id !== e.pointerId || !e.buttons) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!root.hasPointerCapture(e.pointerId)) {
      if (Math.hypot(dx, dy) < 4) return;
      root.setPointerCapture(e.pointerId);
    }
    const scale = 2.65 / canvas.clientWidth;
    lon = wrap(drag.lon - dx * scale);
    lat = clamp(drag.lat + dy * scale);
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(() => draw(true));
  };
  root.onpointerup = root.onpointercancel = e => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    cancelAnimationFrame(animation);
    draw();
  };
  canvas.onkeydown = e => {
    if (region || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    cancelAnimationFrame(animation);
    if (e.key === 'Home') return select(active);
    if (e.key === 'ArrowLeft') lon = wrap(lon - 20 * rad);
    if (e.key === 'ArrowRight') lon = wrap(lon + 20 * rad);
    if (e.key === 'ArrowUp') lat = clamp(lat + 15 * rad);
    if (e.key === 'ArrowDown') lat = clamp(lat - 15 * rad);
    draw();
  };
  return center;
}
