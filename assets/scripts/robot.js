// Shared wheel-legged platform. The route supplies terrain and motion at each sample.
window.createMobot = function (world) {
  'use strict';
  const T = window.THREE;
  const { PI, sin, cos } = Math;
  const quarter = PI / 2,
    tau = 2 * PI;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
  const levelGround = () => 0;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  function group(parent, x = 0, y = 0, z = 0) {
    const node = new T.Group();
    parent.add(node);
    node.position.set(x, y, z);
    return node;
  }
  const shapes = new Map(),
    finishes = new Map();
  function shape(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  }
  function mat(color) {
    if (typeof color !== 'number') return color;
    if (!finishes.has(color))
      finishes.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }));
    return finishes.get(color);
  }
  const flat = (color) => new T.MeshBasicMaterial({ color });
  function mesh(g, geo, col, x, y, z) {
    const m = new T.Mesh(geo, mat(col));
    g.add(m);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = !m.material.isMeshBasicMaterial;
    return m;
  }
  // A fillet around each edge keeps the shell and motor housings smooth in close-up.
  function box(g, x, y, z, a, b, c, col, r = 0) {
    const geo = shape([a, b, c, r].join('/'), () => {
      if (!r) return new T.BoxGeometry(a, b, c);
      const geometry = new T.BoxGeometry(1, 1, 1, 5, 5, 5);
      const { position, normal } = geometry.attributes;
      const half = v(a / 2, b / 2, c / 2);
      const radius = Math.min(r, half.x, half.y, half.z);
      half.addScalar(-radius);
      for (let i = 0; i < position.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(position, i);
        const signs = v(Math.sign(p.x), Math.sign(p.y), Math.sign(p.z));
        const n = p.addScaledVector(signs, -0.1).normalize();
        const corner = signs.multiply(half).addScaledVector(n, radius);
        position.setXYZ(i, corner.x, corner.y, corner.z);
        normal.setXYZ(i, n.x, n.y, n.z);
      }
      return geometry;
    });
    return mesh(g, geo, col, x, y, z);
  }
  function cylinder(g, x, y, z, r, h, col, axis = 'y', r2 = r, segments = 24) {
    const geo = shape('c' + [r, h, r2, segments], () => new T.CylinderGeometry(r, r2, h, segments));
    const obj = mesh(g, geo, col, x, y, z);
    if (axis === 'z') obj.rotation.x = PI / 2;
    if (axis === 'x') obj.rotation.z = -PI / 2;
    return obj;
  }
  function blob(g, x, y, z, a, b, c, col, detail = 1) {
    const o = mesh(
      g,
      shape('s' + detail, () => new T.IcosahedronGeometry(1, detail)),
      col,
      x,
      y,
      z,
    );
    o.scale.set(a, b, c);
    return o;
  }
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const ink = shadowCanvas.getContext('2d');
  const gradient = ink.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(35,49,62,.38)');
  gradient.addColorStop(0.44, 'rgba(35,49,62,.19)');
  gradient.addColorStop(1, 'rgba(35,49,62,0)');
  ink.fillStyle = gradient;
  ink.fillRect(0, 0, 128, 128);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  });
  function shadow(g, x, y, z, a, b) {
    const m = mesh(
      g,
      shape('plane', () => new T.PlaneGeometry(1, 1)),
      shade,
      x,
      y,
      z,
    );
    m.rotation.x = -PI / 2;
    m.scale.set(a, b, 1);
    return m;
  }
  const carbon = 0x232933,
    rubber = 0x191a1e,
    white = flat(0xffffff),
    blue = flat(0x08cfee);
  const steel = new T.MeshStandardMaterial({ color: 0x929fab, metalness: 0.34, roughness: 0.34 });
  const alloy = new T.MeshStandardMaterial({ color: 0xc2c5ca, metalness: 0.22, roughness: 0.34 });
  const pearl = new T.MeshStandardMaterial({ color: 0xd9dbe0, metalness: 0.18, roughness: 0.31 });
  const graphite = new T.MeshStandardMaterial({
    color: 0x202126,
    metalness: 0.22,
    roughness: 0.46,
  });
  const optics = new T.MeshStandardMaterial({ color: 0x0c121d, metalness: 0.28, roughness: 0.14 });
  const turquoise = flat(0x3bfff9);
  const dog = group(world),
    body = group(dog);
  // One scale for chassis, mast, wheel contacts and joint kinematics.
  const robotScale = 0.73;
  dog.scale.setScalar(robotScale);
  const hipHeight = 0.608,
    wheelR = 0.135,
    track = 0.244;
  const bellyShadow = shadow(world, 0, 0.006, 0, 0.87, 0.47);
  function tube(g, coords, r, col) {
    const curve = new T.CatmullRomCurve3(coords.map((p) => v(...p)));
    return mesh(
      g,
      new T.TubeGeometry(curve, Math.max(4, coords.length * 4), r, 8, false),
      col,
      0,
      0,
      0,
    );
  }
  function turned(g, profile, material) {
    const geo = shape(
      'lathe' + profile,
      () =>
        new T.LatheGeometry(
          profile.map(([r, z]) => new T.Vector2(r, z)),
          48,
        ),
    );
    const m = mesh(g, geo, material, 0, 0, 0);
    m.rotation.x = quarter;
    return m;
  }
  // A low chassis with a narrow sensor pod under the nose.
  box(body, -0.002, 0.004, 0, 0.802, 0.199, 0.252, alloy, 0.077);
  box(body, -0.028, -0.057, 0, 0.657, 0.102, 0.226, steel, 0.043);
  box(body, -0.012, 0.062, 0, 0.758, 0.103, 0.239, pearl, 0.047);
  box(body, 0.366, 0.012, 0, 0.162, 0.186, 0.232, alloy, 0.046);
  box(body, 0.447, 0.008, 0, 0.016, 0.145, 0.062, graphite, 0.011);
  cylinder(body, 0.457, 0.054, 0, 0.02, 0.009, optics, 'x');
  cylinder(body, 0.463, 0.054, 0, 0.01, 0.004, rubber, 'x');
  cylinder(body, 0.458, -0.007, 0, 0.02, 0.009, flat(0x233bff), 'x');
  cylinder(body, 0.464, -0.007, 0, 0.01, 0.004, flat(0x79dfff), 'x');
  const lidar = group(body, 0.389, -0.096, 0);
  lidar.rotation.z = 0.19;
  cylinder(lidar, 0, -0.012, 0, 0.078, 0.062, graphite);
  blob(lidar, 0, -0.039, 0, 0.077, 0.054, 0.077, optics, 4);
  cylinder(lidar, 0, -0.012, 0, 0.0785, 0.015, optics);
  box(body, -0.401, 0.007, 0, 0.036, 0.123, 0.165, steel, 0.018);
  for (let j = 0; j < 8; j++)
    box(body, -0.421, 0.016, (j - 3.5) * 0.015, 0.006, 0.051, 0.006, graphite, 0.002);
  for (const d of [-1, 1]) {
    box(body, -0.411, 0.057, 0.078 * d, 0.013, 0.014, 0.032, flat(0xc73725), 0.004);
    for (let j = 0; j < 4; j++)
      box(body, 0.334 + j * 0.01, 0.056, d * 0.117, 0.005, 0.036, 0.006, pearl, 0.002).rotation.z =
        0.42;
    for (const x of [-0.135, 0, 0.135])
      cylinder(body, x, 0.04, 0.127 * d, 0.005, 0.004, steel, 'z', 0.005, 8);
    box(body, -0.058, 0.113, 0.079 * d, 0.388, 0.002, 0.003, steel);
    for (let j = 0; j < 6; j++)
      box(body, -0.275 + 0.013 * j, 0.112, 0.047 * d, 0.005, 0.004, 0.041, carbon, 0.002);
  }
  // The main equipment enclosure sits directly on the rails. Its top deck
  // carries the shallow round cover and cable socket only.
  const housing = group(body, -0.049, 0.114, 0);
  const satin = new T.MeshStandardMaterial({ color: 0xb7babf, metalness: 0.23, roughness: 0.37 });
  const trim = new T.MeshStandardMaterial({ color: 0x81868e, metalness: 0.36, roughness: 0.29 });
  box(housing, 0, 0.002, 0, 0.349, 0.017, 0.243, graphite, 0.007);
  box(housing, 0, 0.011, 0, 0.36, 0.012, 0.265, trim, 0.005);
  // Shape a rounded casting, flaring the rear and beveling the two front shoulders.
  const mainCase = box(housing, 0, 0.151, 0, 0.366, 0.285, 0.296, satin, 0.019);
  const shell = (mainCase.geometry = mainCase.geometry.clone());
  const vertices = shell.attributes.position;
  for (let j = 0; j < vertices.count; j++) {
    const x = vertices.getX(j),
      y = vertices.getY(j),
      z = vertices.getZ(j);
    const t = clamp(y / 0.285 + 0.5),
      nose = clamp((x + 0.18) / 0.36);
    vertices.setXYZ(j, x - 0.061 * t * nose, y - 0.009 * t * nose, z);
  }
  shell.computeVertexNormals();
  // The slanted front fairing narrows into the chassis beside the mast stay.
  const fairing = box(housing, 0.101, 0.143, 0, 0.2, 0.261, 0.225, alloy, 0.016);
  const noseGeo = (fairing.geometry = fairing.geometry.clone());
  const nosePos = noseGeo.attributes.position;
  for (let j = 0; j < nosePos.count; j++) {
    const x = nosePos.getX(j),
      y = nosePos.getY(j),
      z = nosePos.getZ(j);
    const t = clamp(y / 0.261 + 0.5),
      k = clamp(x / 0.2 + 0.5);
    nosePos.setXYZ(j, x + 0.06 * t * k, y + t * (0.027 - 0.064 * k), z);
  }
  noseGeo.computeVertexNormals();
  const rear = box(housing, -0.195, 0.159, 0, 0.095, 0.267, 0.23, alloy, 0.013);
  const rearGeo = (rear.geometry = rear.geometry.clone());
  const rearPos = rearGeo.attributes.position;
  for (let j = 0; j < rearPos.count; j++) {
    const x = rearPos.getX(j),
      y = rearPos.getY(j),
      z = rearPos.getZ(j);
    const top = clamp(y / 0.267 + 0.5);
    const back = clamp(0.5 - x / 0.095);
    rearPos.setXYZ(j, x + 0.025 * (1 - back) + back * (0.065 - 0.157 * top), y, z);
  }
  rearGeo.computeVertexNormals();
  for (const d of [-1, 1]) {
    box(housing, -0.057, 0.151, d * 0.148, 0.0016, 0.249, 0.0012, trim);
    for (const x of [-0.12, -0.078, -0.036, 0.006]) {
      for (const y of [0.155, 0.204]) {
        cylinder(housing, x, y, d * 0.148, 0.006, 0.002, trim, 'z', 0.006, 12);
        cylinder(housing, x, y, d * 0.15, 0.0034, 0.003, pearl, 'z', 0.0034, 6);
      }
    }
  }
  cylinder(housing, -0.047, 0.292, 0, 0.135, 0.008, trim, 'y', 0.133, 56);
  cylinder(housing, -0.047, 0.298, 0, 0.134, 0.008, pearl, 'y', 0.136, 56);
  blob(housing, -0.047, 0.301, 0, 0.134, 0.043, 0.133, alloy, 7);
  const port = group(housing, 0.147, 0.272, 0.018);
  port.rotation.z = -0.235;
  cylinder(port, 0, 0.002, 0, 0.042, 0.009, graphite);
  blob(port, 0, 0.004, 0, 0.033, 0.027, 0.033, optics, 4);
  cylinder(port, 0, 0.009, 0, 0.032, 0.004, flat(0x304ab6));
  box(housing, 0.229, 0.185, 0, 0.009, 0.051, 0.073, graphite, 0.004).rotation.z = -0.247;

  // Camera mast, angled stay, fasteners, cable and the portrait camera.
  const mast = group(body, 0.339, 0.11, 0);
  box(mast, 0, 0.006, 0, 0.094, 0.019, 0.097, graphite, 0.006);
  cylinder(mast, 0, 0.295, 0, 0.016, 0.582, 0x303038);
  for (const y of [0.042, 0.518]) {
    cylinder(mast, 0, y, 0, 0.032, 0.052, graphite);
    for (const side of [-1, 1])
      for (const yy of [-0.012, 0.012])
        cylinder(mast, 0, y + yy, side * 0.032, 0.004, 0.004, steel, 'z', 0.004, 8);
  }
  cylinder(mast, 0, 0.191, 0, 0.023, 0.026, pearl);
  tube(
    mast,
    [
      [-0.15, 0.009, 0],
      [-0.019, 0.19, 0],
    ],
    0.011,
    pearl,
  );
  box(mast, -0.145, 0.006, 0, 0.067, 0.018, 0.073, alloy, 0.006);
  tube(
    mast,
    [
      [-0.221, 0.294, 0.02],
      [-0.203, 0.402, 0.023],
      [-0.153, 0.515, 0.017],
      [-0.094, 0.574, 0.009],
      [-0.037, 0.581, 0],
    ],
    0.0049,
    graphite,
  );
  const scanner = group(mast, 0, 0.551, 0);
  box(scanner, 0, 0, 0, 0.098, 0.015, 0.081, steel, 0.007);
  box(scanner, 0, 0.104, 0, 0.066, 0.197, 0.073, 0x32343b, 0.017);
  box(scanner, 0.029, 0.106, 0, 0.009, 0.18, 0.056, optics, 0.004);
  for (const y of [0.101, 0.171]) {
    cylinder(scanner, 0.035, y, 0, 0.017, 0.009, carbon, 'x');
    cylinder(scanner, 0.041, y, 0, 0.012, 0.005, optics, 'x');
    cylinder(scanner, 0.045, y, 0.003, 0.004, 0.001, steel, 'x');
  }
  box(scanner, 0.035, 0.029, 0, 0.006, 0.007, 0.021, turquoise, 0.002);
  box(scanner, -0.029, 0.026, 0, 0.014, 0.021, 0.019, rubber, 0.005);

  // Cast links use changing elliptical cross-sections between the round joints.
  function casting(g, sections, col) {
    const pos = [],
      indices = [],
      n = 16;
    sections.forEach(([y, x, rx, rz], row) => {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        pos.push(x + rx * cos(a), -y, rz * sin(a));
        if (row) {
          const k = (row - 1) * n + j,
            l = (row - 1) * n + ((j + 1) % n);
          indices.push(k, l, k + n, l, l + n, k + n);
        }
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    mesh(g, geo, col, 0, 0, 0);
  }
  function buildWheel(g, side) {
    const rim = group(g);
    if (side < 0) rim.rotation.y = PI;
    turned(
      rim,
      [
        [0.082, -0.038],
        [0.096, -0.043],
        [0.116, -0.04],
        [0.13, -0.028],
        [wheelR, -0.015],
        [wheelR, 0.015],
        [0.13, 0.028],
        [0.116, 0.04],
        [0.096, 0.043],
        [0.082, 0.038],
        [0.082, -0.038],
      ],
      rubber,
    );
    turned(
      rim,
      [
        [0.001, -0.035],
        [0.084, -0.035],
        [0.089, -0.03],
        [0.089, 0.039],
        [0.086, 0.042],
        [0.079, 0.042],
        [0.074, 0.033],
        [0.064, 0.022],
        [0.047, 0.016],
        [0.029, 0.021],
        [0.014, 0.024],
        [0.001, 0.024],
      ],
      pearl,
    );
    cylinder(rim, 0, 0, 0.025, 0.019, 0.01, alloy, 'z');
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      cylinder(rim, 0.038 * cos(a), 0.038 * sin(a), 0.024, 0.0055, 0.009, steel, 'z', 0.0055, 6);
    }
    cylinder(rim, 0.057, 0.026, 0.035, 0.005, 0.038, graphite, 'z');
    const treadBlock = new T.BoxGeometry(0.023, 0.005, 0.029);
    const lugs = new T.InstancedMesh(treadBlock, mat(0x242529), 52);
    const model = new T.Group();
    for (let i = 0; i < 52; i++) {
      const a = (i * tau) / 52,
        d = i % 2 ? 1 : -1;
      model.position.set(-0.132 * sin(a), 0.132 * cos(a), d * 0.016);
      model.rotation.set(0, d * 0.46, a, 'ZXY');
      model.updateMatrix();
      lugs.setMatrixAt(i, model.matrix);
    }
    rim.add(lugs);
  }
  const limbs = [],
    thighLength = 0.245,
    shinLength = 0.337;
  for (const front of [-1, 1])
    for (const side of [-1, 1]) {
      const x = front * 0.282,
        z = side * track;
      const upper = group(dog),
        lower = group(dog),
        wheel = group(dog);
      cylinder(body, x, 0, side * 0.148, 0.091, 0.12, alloy, 'z');
      cylinder(body, x, 0, side * 0.184, 0.092, 0.009, steel, 'z');
      cylinder(body, x, 0, side * 0.214, 0.088, 0.052, alloy, 'z');
      cylinder(upper, 0, 0, side * 0.007, 0.081, 0.077, alloy, 'z');
      blob(upper, 0, 0, side * 0.044, 0.078, 0.078, 0.024, pearl, 4);
      casting(
        upper,
        [
          [0, 0, 0.078, 0.055],
          [0.05, -0.004, 0.074, 0.05],
          [0.114, -0.017, 0.054, 0.039],
          [0.178, -0.023, 0.034, 0.032],
          [0.217, -0.015, 0.024, 0.028],
          [thighLength, 0, 0.023, 0.025],
        ],
        pearl,
      );
      cylinder(upper, 0, -thighLength, 0, 0.026, 0.055, alloy, 'z');
      cylinder(upper, 0, -thighLength, side * 0.028, 0.012, 0.007, steel, 'z');
      cylinder(upper, 0, -thighLength, side * 0.033, 0.006, 0.002, pearl, 'z');
      casting(
        lower,
        [
          [0, 0, 0.023, 0.015],
          [0.069, 0.006, 0.031, 0.018],
          [0.205, 0.013, 0.037, 0.018],
          [0.282, 0.006, 0.052, 0.024],
          [shinLength, 0, 0.057, 0.03],
        ],
        alloy,
      );
      box(lower, 0.01, -0.16, side * 0.014, 0.045, 0.167, 0.01, pearl, 0.004);
      cylinder(lower, 0, -shinLength, 0, 0.057, 0.067, alloy, 'z');
      cylinder(lower, 0, -shinLength, side * 0.037, 0.051, 0.021, steel, 'z');
      tube(
        upper,
        [
          [0.035, -0.022, -side * 0.06],
          [0.046, -0.104, -side * 0.066],
          [0.006, -0.198, -side * 0.034],
          [0.004, -0.239, -side * 0.017],
        ],
        0.006,
        graphite,
      );
      buildWheel(wheel, side);
      const contact = shadow(world, 0, 0.002, 0, 0.25, 0.137);
      limbs.push({ x, z, upper, lower, wheel, contact });
    }

  function drive({
    x,
    z,
    a,
    s,
    rolled = s,
    wheelTravel = null,
    turn = 0,
    look = 0,
    throttle = 0,
    activity = 1,
    slopes = [0, 0],
    height = levelGround,
    wheelFloor = levelGround,
  }) {
    const level = (slopes[0] + slopes[1]) / 2;
    dog.position.set(x, level + hipHeight * robotScale, z);
    dog.rotation.y = a;
    const moving = smooth(activity);
    const gradeAngle = Math.atan2(slopes[1] - slopes[0], 0.6 * robotScale);
    const phase = tau * (s / 1.32 + 0.052 * sin(2 * s));
    const compliance = moving * (1 - 0.68 * clamp(gradeAngle / 0.18));
    const lean = moving * turn;
    body.rotation.z = gradeAngle + 0.042 * throttle + 0.018 * compliance * sin(phase - 0.37);
    body.rotation.x = -0.059 * lean + 0.018 * compliance * sin(phase + 0.92);
    body.position.y =
      -0.017 * moving -
      0.011 * Math.abs(throttle) +
      compliance * (0.012 * sin(phase * 1.67) + 0.006 * cos(phase));
    body.position.x = -0.014 * throttle + 0.006 * compliance * cos(phase);
    scanner.rotation.y = look * 0.76;

    bellyShadow.position.set(x, height(x, z) + 0.006, z);
    bellyShadow.rotation.z = a;
    bellyShadow.visible = slopes[0] === slopes[1];
    const localY = v(0, -1, 0);
    for (const leg of limbs) {
      const { upper, lower, wheel, contact } = leg,
        side = Math.sign(leg.z);
      // Solve each linkage from its moving hip to a rolling, grounded axle.
      // Fore and aft links flex out of phase, with more travel on the outside of a bend.
      const hip = v(leg.x, 0, leg.z).applyQuaternion(body.quaternion).add(body.position);
      const front = Math.sign(leg.x);
      const stroke =
        (0.034 + 0.007 * side * lean) *
        compliance *
        sin(phase + (front < 0 ? 2.55 : 0) + side * 0.67);
      const travel = stroke + front * 0.019 * moving + 0.016 * throttle;
      const wx = leg.x * cos(gradeAngle) + 0.018 + travel,
        wz = leg.z + side * 0.084;
      const px = x + robotScale * (wx * cos(a) + wz * sin(a)),
        pz = z + robotScale * (-wx * sin(a) + wz * cos(a));
      const floor = wheelFloor(px, pz),
        foot = v(wx, (floor - level) / robotScale + wheelR - hipHeight, leg.z);
      const down = foot.clone().sub(hip),
        d = down.length();
      down.normalize();
      const h = (thighLength ** 2 - shinLength ** 2 + d * d) / (2 * d);
      const knee = hip
        .clone()
        .addScaledVector(down, h)
        .addScaledVector(
          v(down.y, -down.x, 0).normalize(),
          Math.sqrt(Math.max(0, thighLength ** 2 - h * h)),
        );
      function link(obj, from, to) {
        obj.position.copy(from);
        obj.quaternion.setFromUnitVectors(localY, to.clone().sub(from).normalize());
      }
      link(upper, hip, knee);
      link(lower, knee, foot);
      wheel.position.set(wx, foot.y, wz);
      // A rigid rolling chassis supplies the integrated arc for each tyre in metres.
      // The walking rig accounts for fore/aft leg travel in its own coordinate frame.
      const roll = wheelTravel
        ? wheelTravel(wx * robotScale, wz * robotScale) / robotScale
        : rolled / robotScale + a * wz + travel;
      wheel.rotation.set(
        0,
        Math.atan2(turn * wx, 1 + turn * wz),
        -roll / wheelR,
        'YXZ',
      );
      const pad = height(px, pz);
      contact.position.set(px, pad + 0.004, pz);
      contact.rotation.z = a;
      contact.visible = floor - pad < 0.04;
    }
  }
  return {
    drive,
    v,
    group,
    mesh,
    shape,
    box,
    blob,
    cylinder,
    tube,
    flat,
    mat,
    shadow,
    steel,
    carbon,
    rubber,
    white,
    blue,
    turquoise,
    dog,
    casting,
    hipHeight,
    robotScale,
    wheelR,
  };
};
