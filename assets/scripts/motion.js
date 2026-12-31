// A seekable, scripted comparison. No policy inference or recorded robot data.
const motionSamples = (() => {
  'use strict';
  const T = window.THREE;
  const figure = document.querySelector('#react-flow');
  const select = (s) => figure.querySelector(s);
  const worldCanvas = select('#motion-world'),
    hud = select('#motion-overlay'),
    ctx = hud.getContext('2d');
  const overviewPlay = select('#overview-toggle');
  const modes = [...figure.querySelectorAll('.flow-interfaces button')];
  const views = [...figure.querySelectorAll('.flow-cameras button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const english = () => document.documentElement.lang === 'en';
  const tr = (zh, en) => (english() ? en : zh);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const { PI, cos, sin } = Math;
  const tau = 2 * PI;
  const { start, goal: landing } = discreteDemo;
  const palette = getComputedStyle(figure);
  const uiFont = palette.getPropertyValue('--ui').trim();
  const green = palette.getPropertyValue('--scene-green').trim(),
    dark = palette.getPropertyValue('--scene-dark').trim(),
    highlight = palette.getPropertyValue('--green-light').trim();
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const curve = (points) => new T.CatmullRomCurve3(points.map(([x, z]) => v(x, 0, z)));
  const xyz = (p) => [p.x, p.z];
  const angle = (d) => {
    const a = Math.atan2(-d.z, d.x);
    return a < 0 ? a + tau : a;
  };
  // A clamped cubic B-spline with no interior knots has Bernstein basis.
  // The renderer interpolates the 32 resulting waypoints for smooth playback.
  const waypointCount = 32;
  function spline(a, b, c, d) {
    const points = Array.from({ length: waypointCount }, (_, i) => {
      const t = i / (waypointCount - 1), u = 1 - t;
      return [0, 1].map((j) =>
        u ** 3 * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t ** 3 * d[j]);
    });
    const path = curve(points);
    path.waypoints = path.points;
    return path;
  }
  // A right turn from the negative X axis points toward negative Z.
  const right = Math.PI / 2;
  function plans() {
    const plans = [];
    function sequence() {
      const parts = [];
      let time = 0,
        distance = 0,
        pos = start,
        yaw = PI;
      function step(label, duration, path = null, turnTo = null, continuous = false) {
        const length = path?.getLength() ?? 0;
        const from = yaw,
          at = pos,
          offset = distance;
        const pose = (u) => {
          const phase = continuous ? clamp(u) : ease((u - 0.1) / 0.83);
          const point = path ? xyz(path.getPointAt(phase)) : at;
          const a =
            turnTo !== null
              ? from + (turnTo - from) * phase
              : path
                ? angle(path.getTangentAt(phase))
                : from;
          return { x: point[0], z: point[1], a, s: offset + phase * length };
        };
        parts.push({ label, start: time, duration, pose, path });
        const last = pose(1);
        yaw = last.a;
        pos = [last.x, last.z];
        time += duration;
        distance += length;
        return parts.at(-1);
      }
      plans.push(parts);
      return step;
    }
    plans.push(discreteDemo.playback().map((part) => ({
      ...part,
      path: part.length ? curve([0, 0.5, 1].map((u) => xyz(part.pose(u)))) : null,
    })));

    let step = sequence();
    const bend = [0, 1.5], entrance = [-1.5, 0.6];
    const paths = [
      spline(start, [2, 1.5], [1, 1.5], bend),
      spline(bend, [-0.9, 1.5], [-1.5, 1.25], entrance),
      spline(entrance, [-1.5, -0.1], [-1.5, -0.8], landing),
    ];
    paths.forEach((path, i) => {
      step(['直行|Straight', '弧线转弯|Arc', '入室|Enter'][i], path.getLength() / 0.88, path, null, true);
    });
    step('到达|Arrive', 1.45);

    step = sequence();
    step('P₁', 3.4, curve([start, [0.15, 1.5]]));
    step(
      'P₂',
      2.8,
      curve([
        [0.15, 1.5],
        [-0.47, 1.5],
        [-1.18, 1.29],
        [-1.5, 0.95],
        [-1.5, 0.6],
      ]),
    );
    step('P₃', 2.7, curve([[-1.5, 0.6], [-1.5, -0.35], landing]));
    step('到达|Arrive', 1.45);

    step = sequence();
    step('定位门框|Ground', 1.6);
    step(
      '靠近|Approach',
      4.7,
      curve([start, [1.65, 1.56], [0.1, 1.44], [-0.92, 1.29], [-1.5, 1.16]]),
    );
    step('对齐|Align', 1.55, null, right);
    step('穿过|Cross', 2.95, curve([[-1.5, 1.16], landing]));
    step('到达|Arrive', 1.3);

    step = sequence();
    step('委派|Assign', 1.35);
    step(
      '寻找入口|Find door',
      4.95,
      curve([start, [1.3, 1.5], [0.15, 1.55], [-0.87, 1.45], [-1.5, 1.09], [-1.5, 0.68]]),
    );
    step('回传核验|Verify', 1.85);
    step('进入房间|Enter', 2.8, curve([[-1.5, 0.68], landing]));
    step('完成|Done', 1.65);
    return plans;
  }
  const routes = plans();
  // The interface value identifies a route independently of its visual order.
  let mode = Number(modes.find((button) => button.getAttribute('aria-pressed') === 'true').value),
    firstPerson = false,
    elapsed = 0,
    previous = 0,
    frame = 0;
  let paused = reduced.matches,
    visible = false,
    scene = null,
    initialized = false;
  // End the approach after the turn, before crossing the doorway.
  const doorTimes = [
    routes[0].find((part, i) =>
      part.label === 'forward' && routes[0][i - 1]?.label === 'right').start,
    routes[1][2].start,
    routes[2][2].start,
    routes[3][3].start,
    routes[4][2].start,
  ];
  const architecture = createArchitecture(figure, seek);
  const route = () => routes[mode];
  const duration = () => route().at(-1).start + route().at(-1).duration;
  function sample(t) {
    const list = route();
    const index = list.findLastIndex((part) => part.start <= Math.max(0, t));
    const part = list[index];
    const u = clamp((t - part.start) / part.duration);
    return { ...part.pose(u), index, u, part };
  }
  // First-person view from the forward camera, also used for bounding boxes and point goals.
  const sensor = new T.PerspectiveCamera(82, 16 / 9, 0.04, 45);
  function aimSensor(cam, pose, controlMode = mode) {
    const { x, z, a, index, u } = pose;
    let yaw = a,
      tilt = 0.22;
    if (controlMode === 3 && index < 3) {
      yaw = Math.atan2(z, -1.5 - x);
      tilt = 0;
    } else if (controlMode === 3 && index === 3) {
      tilt *= ease(u / 0.25);
    } else if (controlMode === 2) {
      const target = pose.part.path?.getPointAt(1);
      if (target) {
        const delta = Math.atan2(z - target.z, target.x - x) - a;
        yaw += Math.atan2(sin(delta), cos(delta)) * (1 - ease((u - 0.48) / 0.4));
      }
      tilt = 0.46;
    } else if (controlMode === 4 && index === 2) yaw += 0.27 * sin(u * tau);
    cam.position.set(x + 0.245 * cos(a), 1.01, z - 0.245 * sin(a));
    cam.lookAt(cam.position.clone().add(v(cos(yaw), -Math.tan(tilt), -sin(yaw))));
    cam.updateMatrixWorld();
    return yaw - a;
  }
  function cameraPixel(camera, point) {
    const local = point.clone().applyMatrix4(camera.matrixWorldInverse);
    if (local.z >= -0.01) return null;
    const p = point.clone().project(camera);
    return [(p.x + 1) / 2, (1 - p.y) / 2, -local.z];
  }
  const doorCorners = [-2.2, -0.8].flatMap((x) => [0, 2.05].map((y) => v(x, y, 0.05)));
  function boundingBox(camera) {
    const points = doorCorners.map((p) => cameraPixel(camera, p));
    if (points.some((p) => !p)) return null;
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  // Freeze the observation at the start of a leg. Project the floor point,
  // then lift the selected pixel with camera-axis depth to recover the target.
  function goal(part) {
    const pose = { ...part.pose(0), u: 0, part };
    aimSensor(sensor, pose, 2);
    const [u, vv, depth] = cameraPixel(sensor, part.path.getPointAt(1));
    const ray = v(2 * u - 1, 1 - 2 * vv, 0.5).applyMatrix4(sensor.projectionMatrixInverse);
    const target = ray.multiplyScalar(-depth / ray.z).applyMatrix4(sensor.matrixWorld);
    return { u, v: vv, depth, target };
  }
  // The still in door-spline.png looks down the corridor just before the turn.
  // Project its 32 ground points independently of the live camera and viewport.
  const turn = routes[1][1].path.waypoints;
  const turnCamera = new T.PerspectiveCamera(62, 16 / 9, 0.04, 45);
  turnCamera.position.set(0.90 - 0.245, 1.01, 1.5);
  turnCamera.lookAt(-1.00, 0, 1.43);
  turnCamera.updateMatrixWorld();
  const samplesAtDoor = {
    turn,
    turnPixels: turn.map(point => cameraPixel(turnCamera, point)),
    door: goal(routes[2][1]),
  };

  function room() {
    // Limit the 3D pixel budget independently of the text and overlay canvas.
    const options = { alpha: false, antialias: false };
    const gl =
      worldCanvas.getContext('webgl2', options) || worldCanvas.getContext('webgl', options);
    if (!gl) return null;
    const renderer = new T.WebGLRenderer({ canvas: worldCanvas, context: gl, ...options });
    renderer.setClearColor(0xf2f3ee);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const world = new T.Scene();
    const rig = window.createMobot(world);
    const { box, cylinder, blob, shadow, flat, dog, drive } = rig;
    // Only the room casts into this map. The moving rig already has contact
    // shadows under its chassis and wheels. Rebuild when the cutaway changes.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    dog.traverse((part) => { part.castShadow = false; });
    const ivory = 0xfaf9f4,
      linen = 0xe9e7df,
      stone = 0xc4c9c4,
      slate = 0x80918c,
      ash = 0xd6cdbb;
    const block = (x, y, z, w, h, d, col = ivory, r = 0.018) =>
      box(world, x, y, z, w, h, d, col, r);
    const sun = new T.DirectionalLight(0xfff6e4, 1.74);
    sun.position.set(4.5, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, {
      left: -8,
      right: 8,
      top: 8,
      bottom: -8,
      near: 0.1,
      far: 25,
    });
    sun.shadow.normalBias = 0.008;
    sun.shadow.bias = -0.00016;
    world.add(sun, new T.HemisphereLight(0xf7fbff, 0xdddcd4, 1.94));
    function plant(x, z, k) {
      cylinder(world, x, 0.24 * k, z, 0.28 * k, 0.48 * k, ivory, 'y', 0.21 * k);
      cylinder(world, x, 0.48 * k, z, 0.24 * k, 0.012, slate);
      for (let j = 0; j < 14; j++) {
        const a = j * 2.4,
          h = 0.63 + 0.05 * (j % 5);
        const leaf = blob(
          world,
          x + 0.16 * k * cos(a),
          k * h,
          z + 0.16 * k * sin(a),
          0.112 * k,
          0.385 * k,
          0.06 * k,
          [0x98a88f, 0x718671, 0xb2bfa5][j % 3],
          2,
        );
        leaf.rotation.set(0, -a, -0.2 - 0.14 * (j % 6), 'YXZ');
      }
      shadow(world, x, 0.006, z, 1.38 * k, 1.38 * k);
    }
    // Open roof, two furnished rooms, numbered door jambs and a tiled corridor.
    block(0, -0.14, -0.45, 12, 0.23, 8.9, stone);
    for (let i = -6; i < 6; i++)
      for (let j = 0; j < 4; j++)
        block(
          i + 0.5,
          -0.035,
          j + 0.5,
          0.993,
          0.07,
          0.993,
          (i + j) % 2 ? 0xe9e9e3 : 0xeeeeea,
          0,
        );
    for (let j = 0; j < 22; j++)
      block(0, -0.035, -0.1 - j * 0.2, 12, 0.07, 0.197, j % 3 ? 0xe1dbcf : 0xe6dfd3, 0);
    block(0, 1.33, -4.36, 12, 2.66, 0.16);
    for (const x of [-5.92, 0, 5.92]) block(x, 1.29, -2.2, 0.14, 2.58, 4.4);
    for (const x of [-5.92, 5.92]) block(x, 1.31, 2, 0.14, 2.62, 4);
    // A low cutaway facade keeps the furniture visible in the overview.
    const upperWalls = [];
    for (const [x, w] of [
      [-4.12, 3.76],
      [0, 1.52],
      [4.12, 3.76],
    ]) {
      block(x, 0.55, 0, w, 1.1, 0.14);
      block(x, 0.062, 0.079, w, 0.124, 0.025, stone, 0.004);
      upperWalls.push(block(x, 1.86, 0, w, 1.52, 0.14));
    }
    const windows = rig.group(world);
    for (let i = -6; i < 6; i++) {
      box(windows, i + 0.5, 1.33, 3.12, 0.97, 2.64, 0.09, 0xd7e2e4);
      box(windows, i, 1.33, 3.06, 0.065, 2.64, 0.14, ivory);
    }
    function numberSign(x, n) {
      const board = document.createElement('canvas');
      board.width = board.height = 128;
      const c = board.getContext('2d');
      c.fillStyle = dark;
      c.fillRect(0, 0, 128, 128);
      c.textAlign = 'center';
      c.fillStyle = 'white';
      c.font = '600 84px ' + uiFont;
      c.fillText(n, 64, 94);
      const tex = new T.CanvasTexture(board);
      tex.colorSpace = T.SRGBColorSpace;
      const sign = new T.Mesh(
        new T.PlaneGeometry(0.345, 0.345),
        new T.MeshBasicMaterial({ map: tex }),
      );
      sign.position.set(x, 1.36, 0.13);
      world.add(sign);
    }
    const lintel = new T.MeshStandardMaterial({ color: slate, transparent: true });
    for (const x of [-1.5, 1.5]) {
      for (const side of [-1, 1]) {
        block(x + side * 0.744, 1.04, 0, 0.086, 2.08, 0.21, stone);
        block(x + side * 1.12, 1.58, 0, 0.69, 0.96, 0.13, ivory);
      }
      block(x, 2.09, 0, 1.58, 0.096, 0.21, x < 0 ? lintel : slate);
      const overhead = block(x, 2.38, 0, 1.49, 0.49, 0.12);
      upperWalls.push(overhead);
      block(x, 0.006, 0, 1.4, 0.012, 0.13, ash);
      block(x - 0.737, 1, -0.68, 0.06, 2, 1.34, ash);
      block(x - 0.66, 0.96, -1.17, 0.14, 0.045, 0.21, slate);
      numberSign(x + 0.996, x > 0 ? '01' : '02');
    }
    // Room 01 is a lounge. Room 02 is identifiable by the table and screen.
    block(2.87, 0.21, -3.58, 3.67, 0.42, 1.03, 0xbac5b4, 0.105);
    block(2.87, 0.58, -3.98, 3.67, 0.82, 0.27, 0xbac5b4, 0.09);
    for (const x of [1.73, 2.87, 4.01]) {
      block(x, 0.44, -3.49, 1.117, 0.17, 0.79, 0xd5dccd, 0.06);
      block(x, 0.748, -3.88, 1.11, 0.56, 0.21, 0xd5dccd, 0.06);
    }
    cylinder(world, 2.8, 0.37, -2.08, 0.69, 0.085, ivory);
    cylinder(world, 2.8, 0.18, -2.08, 0.22, 0.36, stone);
    block(-2.25, 0.739, -2.89, 3.4, 0.095, 1.02, ash, 0.045);
    for (const dx of [-1.31, 1.31]) block(-2.25 + dx, 0.35, -2.89, 0.13, 0.7, 0.76, stone);
    for (const x of [-3.52, -2.52, -1.03])
      for (const d of [-1, 1]) {
        const z = -2.89 + 0.8 * d;
        cylinder(world, x, 0.21, z, 0.045, 0.42, slate);
        cylinder(world, x, 0.034, z, 0.208, 0.06, stone);
        block(x, 0.46, z, 0.46, 0.11, 0.48, stone, 0.05);
        block(x, 0.69, z + 0.215 * d, 0.46, 0.5, 0.083, stone, 0.04);
      }
    block(-2.35, 1.7, -4.23, 2.52, 1.35, 0.083, slate);
    block(-2.35, 1.7, -4.18, 2.43, 1.26, 0.028, 0xd8e1df);
    for (let j = 0; j < 3; j++)
      block(-5.834, 1.45, 0.87 + j * 0.73, 0.065, 0.99, 0.57, [stone, ash, 0xb7c8c2][j]);
    plant(-4.88, 0.62, 1.32);
    plant(0.13, 0.38, 0.87);
    plant(4.41, 0.54, 1.1);
    plant(-4.95, -3.38, 1.33);
    plant(5.2, -3.74, 1.17);
    shadow(world, -2.2, 0.006, -2.9, 5.2, 2.5);
    const camera = new T.PerspectiveCamera(30, 2, 0.035, 40);
    const colors = [flat(0x365c2b), flat(0x17628b), flat(0x75979f)];
    const samples = Array.from({ length: 3 * waypointCount }, () =>
      cylinder(world, 0, 0.016, 0, 0.043, 0.012, colors[0]),
    );
    const goalDisc = cylinder(world, 0, 0.019, 0, 0.093, 0.02, flat(dark));
    const halo = rig.group(world);
    for (let i = 0; i < 40; i++) {
      const a = (tau * i) / 40;
      box(halo, 0.215 * cos(a), 0.014, 0.215 * sin(a), 0.028, 0.01, 0.037, colors[1]).rotation.y =
        -a;
    }
    let lastMode = -1;
    function draw(p, w, h) {
      if (w !== worldCanvas.width || h !== worldCanvas.height) renderer.setSize(w, h, false);
      if (lastMode !== mode) {
        let count = 0;
        for (const [index, part] of route().entries()) {
          if (!part.path) continue;
          const steps = part.path.waypoints ? waypointCount - 1 : Math.ceil(part.path.getLength() / 0.125);
          for (let j = 1; j <= steps; j++) {
            const dot = samples[count++];
            dot.position.copy(part.path.getPointAt(j / steps));
            dot.position.y = 0.014;
            dot.userData = { index, s: part.pose(0).s + (j / steps) * part.path.getLength() };
          }
        }
        for (; count < samples.length; count++) samples[count].userData = null;
        lastMode = mode;
      }
      for (const dot of samples) {
        const point = dot.userData;
        dot.visible =
          !!point &&
          (point.s <= p.s ||
            (mode === 0 && route()[point.index].round === p.part.round) ||
            (mode === 2 && point.index === p.index) ||
            mode === 1);
        if (!dot.visible) continue;
        dot.material = point.s <= p.s ? colors[0] : colors[point.index === p.index ? 1 : 2];
      }
      halo.visible = goalDisc.visible = mode === 2 && !!p.part.path;
      if (halo.visible) {
        const target = goal(p.part).target;
        halo.position.set(target.x, 0.01, target.z);
        goalDisc.position.set(target.x, 0.021, target.z);
        halo.scale.setScalar(1 + 0.08 * sin(elapsed * 5));
      }
      // Fade the crossbar only in the cutaway as the robot passes beneath it.
      lintel.opacity = firstPerson ? 1 : 1 - ease((0.15 - p.z) / 0.95);
      dog.visible = !firstPerson;
      if (windows.visible !== firstPerson) renderer.shadowMap.needsUpdate = true;
      windows.visible = firstPerson;
      for (const wall of upperWalls) wall.visible = firstPerson;
      const gaze = aimSensor(sensor, p);
      const { speed, bend } = p;
      drive({
        x: p.x,
        z: p.z,
        a: p.a,
        s: p.s,
        turn: Math.max(-1.8, Math.min(1.8, bend)),
        activity: clamp(speed + 0.26 * Math.abs(bend)),
        look: gaze / 0.76,
      });
      camera.aspect = w / h;
      if (firstPerson) {
        camera.fov = sensor.fov;
        aimSensor(camera, p);
      } else {
        // Look slightly ahead along the corridor, then follow the turn into room 02.
        const approach = ease((p.x + 1.5) / 2.2);
        const enter = ease((1 - p.z) / 2.5);
        const lead = mode === 2 ? 1.1 : 0.8;
        const aim = v(p.x - lead * approach, 0.58, p.z - 0.48 + 0.4 * enter);
        let width = 3.4 + (mode === 2 ? 0.9 : 0.5) * approach;
        // Keep both the robot and the box in frame during visual grounding.
        const grounding = mode === 3 ? ease(p.z / 1.15) : 0;
        if (mode === 3) {
          aim.y += 0.32 * grounding;
          aim.x = (p.x - 1.5) / 2;
          width = Math.max(width, p.x + 1.5 + 2.15);
        }
        camera.position.copy(aim).add(v(0.9 * approach, 5.9 + 0.7 * enter, 6.7 - enter));
        const height = Math.max(width / camera.aspect, 3.25 + 0.6 * grounding);
        camera.fov = 2 * Math.atan(height / (2 * camera.position.distanceTo(aim))) * 180 / PI;
        camera.lookAt(aim);
      }
      camera.updateProjectionMatrix();
      renderer.render(world, camera);
      return camera;
    }
    return draw;
  }
  function line(points, color, width = 2, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (const point of points) if (point) ctx.lineTo(...point);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function circle(x, y, r, color, outline = 'white') {
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    ctx.stroke();
  }
  function tag(x, y, label, color) {
    const size = hud.clientWidth < 520 ? 11 : 12;
    ctx.font = '600 ' + size + 'px ' + uiFont;
    const w = Math.min(hud.clientWidth - 8, ctx.measureText(label).width + 16);
    const center = Math.max(w / 2 + 4, Math.min(hud.clientWidth - w / 2 - 4, x));
    y = Math.max(16, Math.min(hud.clientHeight - 16, y));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(center - w / 2, y - 11, w, 22, 5);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, center, y + 0.5, Math.max(1, w - 12));
  }
  // An interactive plan view also works without WebGL.
  function planView(p, w, h) {
    const k = Math.min(w / 7.7, h / 6.6);
    const project = (x, z) => [w / 2 + x * k, h * 0.61 + z * k];
    ctx.fillStyle = '#eceee8';
    ctx.fillRect(0, 0, w, h);
    const rect = (x, z, a, b, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(...project(x, z), a * k, b * k);
    };
    rect(-4.2, -3.8, 8.4, 6.55, '#fcfcf9');
    for (const x of [-4.2, 0, 4.2]) rect(x, -3.8, 0.07, 3.8, '#9ca69e');
    for (const [x, length] of [
      [-4.2, 2],
      [-0.8, 1.6],
      [2.2, 2],
    ])
      rect(x, 0, length, 0.08, '#9ca69e');
    rect(-3.5, -3.18, 2.68, 0.86, '#d6cdbb');
    rect(0.65, -3.44, 2.96, 0.88, '#bfcdb8');
    for (const x of [-3.15, -2.25, -1.35])
      for (const z of [-3.63, -2.15]) rect(x, z, 0.38, 0.29, '#bfc8c1');
    for (const x of [-1.5, 1.5]) tag(...project(x + 0.94, -0.3), x < 0 ? '02' : '01', dark);
    for (const [i, part] of route().entries()) {
      if (!part.path) continue;
      const vertices = mode === 0 ? part.path.points : part.path.getSpacedPoints(50);
      const points = vertices.map((q) => project(q.x, q.z));
      if (i <= p.index || mode === 1 || (mode === 0 && part.round === p.part.round))
        line(points, '#99b3bc', 2, [3, 4]);
      if (i < p.index) line(points, green, 2);
      else if (i === p.index) {
        const progress = (p.s - part.pose(0).s) / part.path.getLength();
        line([...points.slice(0, 1 + Math.floor((points.length - 1) * progress)), project(p.x, p.z)], green, 2);
      }
    }
    ctx.save();
    ctx.translate(...project(p.x, p.z));
    ctx.rotate(-p.a);
    ctx.fillStyle = '#303d45';
    for (const x of [-0.23, 0.23])
      for (const z of [-0.22, 0.22])
        ctx.fillRect((x - 0.09) * k, (z - 0.05) * k, 0.18 * k, 0.1 * k);
    ctx.fillStyle = '#bdc6cc';
    ctx.fillRect(-0.34 * k, -0.155 * k, 0.68 * k, 0.31 * k);
    circle(0.27 * k, 0, 3, dark);
    ctx.restore();
    return project;
  }
  function annotate(p, camera, w, h) {
    ctx.clearRect(0, 0, w, h);
    const project = camera
      ? (x, z, height = 0.025) => {
          const pixel = cameraPixel(camera, v(x, height, z));
          return pixel ? [w * pixel[0], h * pixel[1]] : null;
        }
      : planView(p, w, h);
    const { part, index } = p;
    const finished = index === route().length - 1;
    if (finished) {
      tag(w / 2, h - 23, tr('已进入会议室', 'Room entered'), green);
      return;
    }
    if (mode === 0) {
      // A fixed cue for the bend avoids flashing a new target every two steps.
      if (part.label === 'right' && !firstPerson) {
        const pos = project(p.x, p.z);
        if (pos) tag(pos[0], pos[1] + 33, tr('原地右转', 'Turn in place'), dark);
      }
    } else if (mode === 1) {
      const points = part.path.waypoints.map((pt) => project(pt.x, pt.z));
      for (const point of points) if (point) circle(...point, w < 480 ? 1.8 : 2.6, dark);
      const end = points.at(-1);
      if (end) circle(...end, 5, highlight);
      tag(w / 2, h - 23, tr('B 样条 · 32 个路点', 'B-spline · 32 points'), dark);
    } else if (mode === 3) {
      let box;
      if (camera) box = boundingBox(camera);
      else {
        const [x1, y1] = project(-2.2, -0.24),
          [x2, y2] = project(-0.8, 0.24);
        box = [x1 / w, y1 / h, x2 / w, y2 / h];
      }
      if (box && index < 3) {
        const [x1, y1, x2, y2] = box.map((n, i) =>
          Math.min((i % 2 ? h : w) - 5, Math.max(5, n * (i % 2 ? h : w))),
        );
        ctx.save();
        ctx.fillStyle = green;
        ctx.globalAlpha = .08;
        ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        ctx.restore();
        ctx.strokeStyle = green;
        ctx.lineWidth = 2;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        for (const x of [x1, x2])
          for (const y of [y1, y2])
            line(
              [
                [x + (x === x1 ? 1 : -1) * 12, y],
                [x, y],
                [x, y + (y === y1 ? 1 : -1) * 12],
              ],
              highlight,
              4,
            );
        tag((x1 + x2) / 2, y1 > 32 ? y1 - 14 : y1 + 15, 'BBox 02', green);
      }
    } else if (mode === 2) {
      const { target } = goal(part);
      const pos = project(target.x, target.z);
      if (pos && pos[1] < h && pos[1] > 0) {
        const [x, y] = pos;
        if (!scene) circle(x, y, 6, dark);
        line(
          [
            [x, y - 8],
            [x, y - 32],
          ],
          dark,
          1.4,
        );
        tag(x, y - 41, 'P' + (index + 1), dark);
      }
    } else {
      const stages = [
        tr('Flash → Lite', 'Flash → Lite'),
        tr('Lite · 执行中', 'Lite · Running'),
        tr('Lite → Flash', 'Lite → Flash'),
        tr('Lite · 执行中', 'Lite · Running'),
      ];
      tag(w / 2, h - 23, stages[index], index === 2 ? green : dark);
    }
  }
  let resolution = 1, slowFrames = 0;
  function paint() {
    architecture.update(elapsed, !paused);
    const w = hud.clientWidth,
      h = hud.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, devicePixelRatio, 1500 / w);
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (hud.width !== width || hud.height !== height) {
      hud.width = width;
      hud.height = height;
    }
    if (sensor.aspect !== width / height) {
      sensor.aspect = width / height;
      // Keep the doorway visible in the narrow physical-world column.
      sensor.fov = Math.min(116, Math.max(82, 2 * Math.atan(0.7 / sensor.aspect) * 180 / PI));
      sensor.updateProjectionMatrix();
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const p = sample(elapsed);
    // Stay within this command so a STOP never includes the preceding motion.
    const radius = 0.055 / p.part.duration;
    const u0 = clamp(p.u - radius), u1 = clamp(p.u + radius);
    const before = p.part.pose(u0), after = p.part.pose(u1);
    const dt = (u1 - u0) * p.part.duration;
    p.speed = (after.s - before.s) / dt;
    p.bend = (after.a - before.a) / dt;
    const scale = Math.min(1500 / w, Math.max(1.5, ratio)) * resolution;
    const camera = scene?.(p, Math.round(w * scale), Math.round(h * scale));
    annotate(p, camera, w, h);
    architecture.telemetry(p);
  }
  function tick(now) {
    frame = 0;
    if (!visible || paused || document.hidden) return;
    const dt = previous ? now - previous : 0;
    previous = now;
    if (dt <= 0) {
      // sync() has already drawn the starting pose.
      frame = requestAnimationFrame(tick);
      return;
    }
    elapsed += Math.min(0.15, dt / 1000);
    // Back off on sustained slow frames, without resizing on a single hiccup.
    slowFrames = dt > 30 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (scene && resolution > 0.55 && slowFrames >= 10) {
      resolution = Math.max(0.55, resolution * 0.74);
      slowFrames = 0;
    }
    if (elapsed >= duration() && mode === 0) {
      elapsed = duration();
      paused = true;
      sync();
      return;
    }
    if (elapsed >= duration()) elapsed = 0;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    overviewPlay.classList.toggle('playing', !paused);
    overviewPlay.setAttribute('aria-label', paused ? tr('播放', 'Play') : tr('暂停', 'Pause'));
    if (frame) cancelAnimationFrame(frame);
    frame = previous = 0;
    if (!visible || document.hidden) {
      architecture.update(elapsed, false);
      return;
    }
    if (!initialized) {
      scene = room();
      initialized = true;
      select('.flow-cameras').hidden = !scene;
    }
    paint();
    if (!paused) frame = requestAnimationFrame(tick);
  }
  function refresh() {
    architecture.configure(mode, doorTimes[mode], route().at(-1).start, duration());
    modes.forEach(el => el.setAttribute('aria-pressed', Number(el.value) === mode));
    sync();
  }
  modes.forEach(
    (button) =>
      (button.onclick = () => {
        mode = Number(button.value);
        paused = reduced.matches;
        elapsed = 0;
        refresh();
      }),
  );
  views.forEach(
    (button, i) =>
      (button.onclick = () => {
        firstPerson = i === 1;
        views.forEach((el, j) => el.setAttribute('aria-pressed', i === j));
        sync();
      }),
  );
  overviewPlay.onclick = () => {
    if (elapsed >= duration()) elapsed = 0;
    paused = !paused;
    sync();
  };
  function seek(time) {
    paused = true;
    elapsed = time;
    sync();
  }
  refresh();
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  // On phones the controls can remain visible after the 3D view scrolls out.
  new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1).isIntersecting;
      sync();
    },
    { rootMargin: '120px 0px' },
  ).observe(figure);
  new ResizeObserver(sync).observe(select('.motion-stage'));
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    sync();
  });
  return samplesAtDoor;
})();
