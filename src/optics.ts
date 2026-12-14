import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Controller, Frame } from "./sceneTypes";
const pi = Math.PI;
export function mount(host: HTMLDivElement, initial: Frame): Controller {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) throw Error("No WebGL");
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  host.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.05, 100);
  const explorer = initial.mode === "explorer",
    hero = initial.mode === "hero";
  const mint = 0x61ffcf,
    blue = 0x63baff,
    cyan = 0x69f8ff,
    amber = 0xff9859;
  const add = (parent: T.Object3D, obj: T.Object3D, x = 0, y = 0, z = 0) => {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  const group = (parent: T.Object3D, x = 0, y = 0, z = 0) =>
    add(parent, new T.Group(), x, y, z) as T.Group;
  const solid = (color: number, opacity = 1) =>
    new T.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
      side: T.DoubleSide,
    });
  const steel = (color: number, shine = 34) =>
    new T.MeshPhongMaterial({ color, specular: 0x91afc4, shininess: shine });
  const black = steel(0x0d151c, 65),
    dark = steel(0x1a252e),
    silver = steel(0x617486, 55),
    edge = steel(0x334354, 85);
  const mesh = (
    parent: T.Object3D,
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y = 0,
    z = 0,
  ) => add(parent, new T.Mesh(g, m), x, y, z) as T.Mesh;
  function box(
    p: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.035,
  ) {
    return mesh(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  }
  function cyl(
    p: T.Object3D,
    m: T.Material,
    x: number,
    r: number,
    w: number,
    y = 0,
    z = 0,
    n = 64,
  ) {
    const c = mesh(p, new T.CylinderGeometry(r, r, w, n), m, x, y, z);
    c.rotation.z = -pi / 2;
    return c;
  }
  function ring(p: T.Object3D, m: T.Material, x: number, r: number, t: number) {
    const c = mesh(p, new T.TorusGeometry(r, t, 8, 80), m, x);
    c.rotation.y = pi / 2;
    return c;
  }
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const gc = glowCanvas.getContext("2d")!,
    gradient = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [i, a] of [
    [0, 1],
    [0.09, 0.82],
    [0.26, 0.41],
    [0.58, 0.1],
    [1, 0],
  ])
    gradient.addColorStop(i, "rgba(255,255,255," + a + ")");
  gc.fillStyle = gradient;
  gc.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(glowCanvas);
  function glow(
    p: T.Object3D,
    color: number,
    size: number,
    opacity: number,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        color,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sp.scale.setScalar(size);
    add(p, sp, x, y, z);
    return sp;
  }
  scene.add(new T.HemisphereLight(0xcde6ff, 0x243846, 1.2));
  for (const [x, y, z, c, i] of [
    [-3, 6, 2, 0xd4edff, 2],
    [1, 4, -4, 0xabcfff, 3],
    [0, -2, 5, 0x769ab3, 0.45],
  ])
    add(scene, new T.DirectionalLight(c, i), x, y, z);
  // Machined optical bench units. Local positive X always faces the channel.
  function station(side: number, color: number) {
    const g = group(scene, side * 5.65);
    if (side === 1) g.rotation.y = pi;
    const led = solid(color),
      white = solid(0xe3ffff);
    box(g, black, 3.22, 0.18, 2.46, -0.07, -1.4, 0, 0.08);
    box(g, edge, 3.02, 0.08, 2.31, -0.07, -1.27, 0);
    box(g, black, 2.85, 0.2, 2.25, -0.07, -1.16, 0);
    for (const z of [-1, 1]) {
      box(g, led, 1.28, 0.032, 0.035, -0.25, -1.145, z * 1.128, 0);
      for (const x of [-1.34, 1.23]) {
        const b = cyl(g, silver, x, 0.085, 0.08, -1.28, z * 1.05, 8);
        b.rotation.z = 0;
      }
    }
    box(g, dark, 1.85, 1.96, 2.02, -0.55, -0.07, 0, 0.18);
    box(g, black, 1.76, 1.76, 2.08, -0.59, -0.08, 0, 0.14);
    for (const z of [-1, 1]) {
      box(g, edge, 1.56, 1.35, 0.04, -0.6, -0.08, z * 1.045, 0.02);
      box(g, black, 1.5, 1.3, 0.045, -0.6, -0.08, z * 1.07);
      for (let i = 0; i < 9; i++)
        box(g, dark, 0.046, 0.61, 0.08, -1.2 + i * 0.106, -0.13, z * 1.1, 0.02);
      for (let j = 0; j < 3; j++)
        box(
          g,
          j === 2 ? white : led,
          0.22,
          0.058,
          0.04,
          -0.02,
          0.27 - j * 0.17,
          z * 1.11,
          0.01,
        );
    }
    for (let i = 0; i < 10; i++)
      box(g, black, 0.076, 0.055, 1.47, -1.22 + i * 0.13, 0.924, 0, 0.01);
    for (const [x, w, m] of [
      [-1.37, 0.12, edge],
      [-1.18, 0.05, silver],
      [0.19, 0.18, edge],
      [0.32, 0.042, led],
      [0.4, 0.095, black],
    ] as const)
      box(g, m, w, 2.09, 2.19, x, -0.025, 0, 0.09);
    for (const y of [-0.83, 0.83])
      for (const z of [-0.88, 0.88]) {
        cyl(g, silver, 0.46, 0.073, 0.08, y, z, 8);
        cyl(g, black, 0.51, 0.034, 0.03, y, z, 6);
      }
    cyl(g, black, 0.65, 0.97, 0.42);
    for (let i = 0; i < 11; i++)
      cyl(g, i === 1 || i === 9 ? silver : edge, 0.47 + i * 0.05, 0.996, 0.025);
    cyl(g, black, 1.14, 0.89, 0.47);
    for (const [x, r, w, m] of [
      [0.98, 0.907, 0.07, led],
      [1.03, 0.925, 0.036, silver],
      [1.18, 0.915, 0.19, dark],
      [1.29, 0.93, 0.035, edge],
      [1.35, 0.915, 0.044, led],
      [1.4, 0.92, 0.065, black],
      [1.46, 0.85, 0.068, silver],
      [1.51, 0.8, 0.075, black],
      [1.558, 0.69, 0.05, led],
      [1.588, 0.64, 0.035, black],
      [1.62, 0.53, 0.055, edge],
      [1.66, 0.46, 0.08, black],
      [1.71, 0.395, 0.032, led],
      [1.735, 0.35, 0.018, solid(0x103342)],
    ] as const)
      cyl(g, m, x, r, w);
    ring(g, white, 1.57, 0.68, 0.018);
    ring(g, led, 1.76, 0.29, 0.03);
    for (let i = 0; i < 36; i++) {
      const a = (i * pi) / 18;
      const t = box(
        g,
        i % 3 ? edge : silver,
        0.14,
        0.024,
        0.028,
        1.17,
        0.919 * Math.sin(a),
        0.919 * Math.cos(a),
        0,
      );
      t.rotation.x = -a;
    }
    const dial = group(g, 1.78);
    box(dial, white, 0.022, 0.52, 0.036, 0, 0, 0, 0);
    glow(g, color, 1.9, 0.78, 1.85);
    glow(g, color, 3, 0.28, 2);
    const light = add(
      g,
      new T.PointLight(color, 2, 4),
      2.23,
      0.04,
      0,
    ) as T.PointLight;
    const baseGlow = glow(g, color, 3, 0.22, 0, -1.49, 0.45);
    baseGlow.scale.y = 0.56;
    return { dial, light, g };
  }
  const left = explorer ? null : station(-1, blue),
    right = explorer ? null : station(1, cyan);
  const eve = group(scene);
  if (!explorer) {
    box(eve, black, 1.24, 0.24, 1.8, 0, -1.37, 0);
    box(eve, solid(amber), 0.94, 0.034, 1.81, 0, -1.34, 0);
    box(eve, edge, 0.38, 0.68, 0.45, 0, -1.08, 0);
    for (const x of [-0.25, 0.25]) {
      ring(eve, edge, x, 0.81, 0.09);
      ring(eve, solid(amber), x, 0.72, 0.028);
    }
    cyl(eve, solid(amber, 0.16), 0, 0.72, 0.1);
    glow(eve, amber, 2.5, 0.38);
  }
  const analyzer = group(eve);
  box(analyzer, solid(amber), 0.06, 1.39, 0.045, 0, 0, 0, 0);
  const terrain = group(scene, 0, -1.515);
  const grid = new T.GridHelper(48, 60, 0x4c8491, 0x487880);
  grid.material.transparent = true;
  grid.material.opacity = 0.155;
  terrain.add(grid);
  const dots: number[] = [];
  for (let i = -35; i <= 35; i++)
    for (let j = -28; j < 12; j++) dots.push(i * 0.8, 0, j * 0.8);
  const points = (
    p: T.Object3D,
    arr: number[],
    color: number,
    size: number,
    opacity: number,
  ) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    const obj = new T.Points(
      g,
      new T.PointsMaterial({
        size,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    p.add(obj);
    return obj;
  };
  points(terrain, dots, 0x83bac0, 0.016, 0.42);
  const dust: number[] = [];
  for (let i = 0; i < 1600; i++)
    dust.push(
      (Math.random() - 0.5) * 32,
      Math.random() * 8 - 1.5,
      -Math.random() * 10,
    );
  const motes = points(scene, dust, 0x93dcca, 0.018, 0.57);
  scene.fog = new T.FogExp2(0x070d11, 0.039);
  const laser = group(scene);
  cyl(laser, solid(0xb1fff5), 0, 0.011, 8);
  for (let i = 1; i <= 4; i++)
    cyl(laser, solid(mint, 0.12 / i), 0, 0.027 * i, 8);
  const pulse = group(scene),
    halo = glow(pulse, mint, 2.7, 0.82);
  glow(pulse, 0xdcffff, 0.53, 1);
  const flare = glow(pulse, 0xeaffff, 1.52, 1);
  flare.scale.y = 0.19;
  const packet = mesh(
    pulse,
    new T.SphereGeometry(0.09, 24, 16),
    solid(0xf4ffff),
    0,
  );
  packet.scale.x = 2;
  // A bundle of sampled sinusoidal field lines, with a moving intensity envelope.
  const N = 200,
    K = explorer ? 15 : 41;
  const positions = new Float32Array(N * K * 6),
    colors = new Float32Array(positions.length);
  const waveG = new T.BufferGeometry(),
    waveP = new T.BufferAttribute(positions, 3),
    waveC = new T.BufferAttribute(colors, 3);
  waveG.setAttribute("position", waveP);
  waveG.setAttribute("color", waveC);
  const wave = new T.LineSegments(
    waveG,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: explorer ? 0.66 : 0.47,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  wave.frustumCulled = false;
  scene.add(wave);
  const sparks = points(scene, Array(3 * 1050).fill(0), mint, 0.027, 0.85);
  sparks.frustumCulled = false;
  const field = group(scene);
  ring(field, solid(mint, 0.65), 0, 1.34, 0.012);
  for (let i = 0; i < 36; i++) {
    const a = (i * pi) / 18;
    let t = box(
      field,
      solid(mint, 0.58),
      0.015,
      i % 9 ? 0.055 : 0.17,
      0.017,
      0,
      1.33 * Math.cos(a),
      1.33 * Math.sin(a),
      0,
    );
    t.rotation.x = a;
  }
  const axis = group(field);
  box(axis, solid(0xbdfff0), 0.026, 2.48, 0.026, 0, 0, 0, 0);
  for (let i = -14; i <= 14; i++) {
    const bar = box(
      axis,
      solid(mint, 0.55),
      0.015,
      1,
      0.015,
      i * 0.25,
      0,
      0,
      0,
    );
    bar.name = "vector";
  }
  field.visible = explorer;
  let yaw = explorer ? -0.72 : 0,
    pitch = explorer ? 0.26 : 0.235,
    zoom = 1,
    startX = 0,
    startY = 0,
    drag = false,
    lastView = "",
    lastAngle = 0;
  const reset = () => {
    yaw = explorer ? -0.72 : 0;
    pitch = explorer ? 0.26 : 0.235;
    zoom = 1;
  };
  function scale(factor: number) {
    zoom = T.MathUtils.clamp(zoom * factor, 0.68, 3.2);
  }
  let originX = 0,
    originY = 0;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "3D optical schematic. Arrow keys rotate. Plus and minus zoom. Home resets the camera.",
  );
  canvas.onkeydown = (e) => {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "+",
        "=",
        "-",
        "Home",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === "Home") reset();
    else if (e.key === "-" || e.key === "+" || e.key === "=")
      scale(e.key === "-" ? 0.84 : 1.19);
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      yaw += e.key === "ArrowLeft" ? 0.12 : -0.12;
    else
      pitch = T.MathUtils.clamp(
        pitch + (e.key === "ArrowUp" ? 0.09 : -0.09),
        -0.05,
        1.25,
      );
    host.dispatchEvent(new Event("camera"));
  };
  canvas.onpointerdown = (e) => {
    originX = e.clientX;
    originY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    startX = e.clientX;
    startY = e.clientY;
    drag = true;
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw -= (e.clientX - startX) * 0.009;
      pitch = T.MathUtils.clamp(
        pitch + (e.clientY - startY) * 0.006,
        -0.05,
        1.25,
      );
      startX = e.clientX;
      startY = e.clientY;
    }
  };
  canvas.onpointercancel = () => (drag = false);
  canvas.onpointerup = (e) => {
    drag = false;
    if (
      Math.hypot(e.clientX - originX, e.clientY - originY) > 5 ||
      !left ||
      !right
    )
      return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      eve.visible ? [left.g, right.g, eve] : [left.g, right.g],
      true,
    )[0];
    if (!hit) return;
    let obj = hit.object;
    while (obj.parent && obj.parent !== scene) obj = obj.parent;
    host.dispatchEvent(
      new CustomEvent("inspect", {
        detail: obj === eve ? "Eve" : obj === left.g ? "Alice" : "Bob",
      }),
    );
  };
  canvas.onwheel = (e) => {
    if (hero && !e.ctrlKey) return;
    e.preventDefault();
    scale(Math.exp(-e.deltaY * 0.001));
  };
  let width = 0,
    height = 0;
  function render(f: Frame) {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
    }
    const aspect = w / h;
    camera.aspect = aspect;
    const t = f.time,
      rec = f.photon,
      hit = !!rec?.eve;
    const u = f.progress,
      px = explorer ? 0 : (u - 0.5) * 7.79;
    const after = hit && u >= 0.5,
      state = after ? rec!.eve!.resent : f.state;
    if (f.view !== lastView) {
      lastView = f.view;
      reset();
      if (f.view === "Alice") yaw = 0.76;
      if (f.view === "Bob") yaw = -0.76;
      if (f.view === "Eve") yaw = 0.68;
    }
    const wide = f.view === "Channel";
    const target = wide
      ? 0
      : f.view === "Follow"
        ? px
        : f.view === "Alice"
          ? -5
          : f.view === "Bob"
            ? 5
            : 0;
    const span = explorer
      ? Math.max(9.85, 4.6 * aspect)
      : wide
        ? Math.max(hero ? 17.7 : 17, 4.65 * aspect)
        : Math.max(6, 4.55 * aspect);
    const distance = explorer ? 10 : wide ? 11 : 6;
    camera.fov = (360 / pi) * Math.atan(span / (2 * distance * aspect * zoom));
    camera.position.set(
      target + distance * Math.sin(yaw) * Math.cos(pitch),
      distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(target, 0, 0);
    camera.updateProjectionMatrix();
    eve.visible = !explorer && (hit || f.view === "Eve");
    eve.position.y = hit ? 0 : -1;
    analyzer.rotation.x = (-(rec?.eve?.output.angle ?? 0) * pi) / 180 + pi / 2;
    if (left && right) {
      left.dial.rotation.x = pi / 2 - (f.state.angle * pi) / 180;
      right.dial.rotation.x =
        pi / 2 + (rec?.bob.output.basis === "×" ? pi / 4 : 0);
      left.light.intensity = 2 + 5 * Math.exp(-100 * u * u);
      right.light.intensity = 2 + 6 * Math.exp(-100 * (1 - u) ** 2);
    }
    laser.scale.set(1, f.highlight ? 1.85 : 1, f.highlight ? 1.85 : 1);
    pulse.position.x = px;
    halo.material.color.set(after ? amber : mint);
    pulse.scale.setScalar(
      (explorer ? 0.6 : 1 + 0.07 * Math.sin(t * 5)) *
        (hit ? 1 - 0.87 * Math.exp(-1800 * (u - 0.48) ** 2) : 1),
    );
    motes.position.y = 0.09 * Math.sin(t * 0.43);
    const angle = (state.angle * pi) / 180;
    lastAngle +=
      (angle - lastAngle) *
      (matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.17);
    axis.rotation.x = pi / 2 - lastAngle;
    const phase = (x: number) => Math.sin(3.7 * x - t * 4.4);
    for (const child of axis.children)
      if (child.name === "vector") {
        let v = phase(child.position.x) * 1.18;
        child.scale.y = Math.abs(v);
        child.position.y = v / 2;
      }
    let idx = 0;
    for (let j = 0; j < K; j++) {
      const a = j / (K - 1) - 0.5;
      for (let i = 0; i <= N; i++) {
        const x = (i / N - 0.5) * 7.8,
          changed = hit && x >= 0 && after;
        const theta = explorer
          ? lastAngle
          : ((changed ? rec!.eve!.resent.angle : f.state.angle) * pi) / 180;
        const power = Math.exp(-((x - px) ** 2) / 1.38);
        const env = explorer
          ? 1.16
          : Math.pow(Math.sin((i / N) * pi), 0.6) * (0.54 + power * 0.31);
        const s =
          env *
          Math.sin(
            x * (explorer ? 3.7 : 3.43) -
              t * (explorer ? 4.4 : 2.5) +
              a * (explorer ? 0.16 : 1.24),
          ) *
          (1 - 0.73 * Math.abs(a));
        const y = s * Math.sin(theta),
          z = s * Math.cos(theta);
        for (let k = 0; k < (i === 0 || i === N ? 1 : 2); k++) {
          positions[idx] = x;
          positions[idx + 1] = y;
          positions[idx + 2] = z;
          const b = (0.34 + power * 0.7) * (1 - Math.abs(a) * 0.95);
          colors[idx] = changed ? b : 0.04 * b;
          colors[idx + 1] = changed ? 0.38 * b : b;
          colors[idx + 2] = changed ? 0.11 * b : 0.78 * b;
          idx += 3;
        }
      }
    }
    waveP.needsUpdate = waveC.needsUpdate = true;
    const arr = sparks.geometry.attributes.position;
    for (let i = 0; i < arr.count; i++) {
      const x = ((i * 17.721 + t * 0.55) % 7.8) - 3.9;
      const spread = 0.07 + 0.58 * Math.sin(((x + 3.9) * pi) / 7.8) ** 2;
      arr.setXYZ(
        i,
        x,
        spread * Math.sin(i * 8.51 + t) * Math.cos(i * 7.2 + t * 0.1),
        spread * Math.cos(i * 6.08),
      );
    }
    arr.needsUpdate = true;
    function anchor(name: string, x: number, y: number, z: number) {
      const v = new T.Vector3(x, y, z).project(camera);
      host.style.setProperty("--" + name + "x", (v.x + 1) * 50 + "%");
      host.style.setProperty("--" + name + "y", (1 - v.y) * 50 + "%");
    }
    anchor("alice", -5.56, -1.46, 1.19);
    anchor("bob", 5.56, -1.46, 1.19);
    anchor("ph", px, 0, 0);
    renderer.render(scene, camera);
  }
  return {
    render,
    reset,
    zoom: scale,
    dispose: () => {
      scene.traverse((o) => {
        if (
          o instanceof T.Mesh ||
          o instanceof T.Points ||
          o instanceof T.Line ||
          o instanceof T.Sprite
        ) {
          o.geometry?.dispose();
          o.material.dispose();
        }
      });
      texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
