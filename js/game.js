/* Cursed Delivery Nightshift — browser build of the first Night Depot shift. */
(function () {
  "use strict";

  const canvas = document.getElementById("view");
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.FogExp2(0x0b0d14, 0.012);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 220);
  camera.rotation.order = "YXZ";
  camera.up.set(0, 1, 0);
  scene.add(camera);

  const solids = [];
  const floors = [{ minx: -200, maxx: 240, minz: -80, maxz: 80, y: 0 }];
  const uses = [];

  const player = { x: 0, y: 0, z: 4.2, yaw: Math.PI, pitch: 0, vy: 0 };
  const van = { x: 8.2, y: 0, z: 0.2, yaw: -Math.PI / 2, speed: 0 };
  let driving = false;
  let lookYaw = 0;
  let lookPitch = 0;

  const orders = [
    {
      id: "LP-1042",
      item: "AA Batteries 4-Pack",
      brand: "Northcell",
      loc: "Zone B → Aisle 07 → Rack 03 → Shelf C → Bin 02",
      who: "Mira Chen",
      addr: "14 Holt Street",
      building: "The Holt Walk-Up",
      floor: 3,
      unit: "3B",
      notes: "Buzzer sticks. Press it twice.",
      dest: "holt_3b",
      handoff: "signature",
      qty: 4,
      state: "shelf",
      progress: "shelf"
    },
    {
      id: "LP-1043",
      item: "Bath Towel Set",
      brand: "Harborfold",
      loc: "Zone A → Aisle 02 → Rack 01 → Shelf B → Bin 04",
      who: "Room 412 / N. Okonkwo",
      addr: "220 Mercer Avenue",
      building: "The Calder",
      floor: 1,
      unit: "Front Desk",
      notes: "Leave with the front desk if I'm downstairs. Guest is in 412.",
      dest: "calder_desk",
      handoff: "reception",
      qty: 3,
      state: "shelf",
      progress: "shelf"
    }
  ];

  let held = null;
  let hasClip = false;
  let clipUp = false;
  let clipLarge = false;
  let flashlightOn = false;
  let paused = false;
  let started = false;
  let finished = false;
  let glimpseOn = false;
  let returnBeat = false;
  let buzzer = 0;
  let objectiveAt = 0;
  let radioText = "";
  let radioUntil = 0;
  let bob = 0;
  let bobTime = 0;
  const drops = [];
  const keys = {};
  let sens = 1;
  let bobEnabled = true;
  let subtitles = true;
  let textScale = 1;
  let rainAmt = 0;
  let rainTonight = false;
  let nightRolled = false;
  let rainGain = null;
  let rainPoints = null;
  let mapUp = false;
  let cash = 0;
  let cashPop = 0;
  let lastEarn = 0;
  let vanCd = 0;
  let moving = false;
  const swingingDoors = [];

  const creature = { x: 0, z: 39, mesh: null, index: 0, cool: 0 };
  const patrol = [
    { x: 0, z: 34 },
    { x: 0, z: 39 },
    { x: 8.5, z: 39 },
    { x: 0, z: 39 }
  ];

  const elevators = [
    { id: "holt", x: 49.2, z: 10.5, y: 0, target: 0, floors: 3, rise: 3.15 },
    { id: "calder", x: 112.2, z: -23.2, y: 0, target: 0, floors: 2, rise: 3.15 }
  ];

  const hud = {
    objective: document.getElementById("objective"),
    carry: document.getElementById("carry"),
    prompt: document.getElementById("prompt"),
    radio: document.getElementById("radio"),
    dash: document.getElementById("dash"),
    clip: document.getElementById("clip"),
    hud: document.getElementById("hud"),
    cash: document.getElementById("cash"),
    map: document.getElementById("map")
  };

  const audio = { ctx: null };
  function ac() {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }
  function tone(freq, dur, type, gain) {
    if (!started) return;
    const ctx = ac();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.value = gain || 0.04;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }
  function beep() { tone(880, 0.09, "square", 0.03); }
  function click() { tone(180, 0.05, "triangle", 0.04); }
  function thud() { tone(70, 0.25, "sine", 0.08); }

  function say(text) {
    radioText = text;
    radioUntil = performance.now() + 7000;
  }

  function mat(color, rough, emit) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough == null ? 0.86 : rough,
      metalness: 0.04,
      emissive: emit || 0x000000,
      emissiveIntensity: emit ? 0.8 : 0
    });
  }

  function addBox(w, h, d, x, y, z, color, opt) {
    opt = opt || {};
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opt.rough, opt.emit));
    mesh.position.set(x, y, z);
    mesh.castShadow = !opt.noShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (opt.solid !== false) {
      solids.push({
        minx: x - w / 2, maxx: x + w / 2,
        miny: y - h / 2, maxy: y + h / 2,
        minz: z - d / 2, maxz: z + d / 2
      });
    }
    if (opt.floor) {
      floors.push({ minx: x - w / 2, maxx: x + w / 2, minz: z - d / 2, maxz: z + d / 2, y: y + h / 2 });
    }
    return mesh;
  }

  function sign(text, x, y, z, yaw, w, h, bg, fg) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.max(128, Math.floor(512 * (h / w)));
    const g = c.getContext("2d");
    g.fillStyle = bg || "#1c1812";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg || "#f0e2b8";
    g.font = "64px Segoe UI, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lines = String(text).split("\n");
    lines.forEach(function (line, i) {
      g.fillText(line, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * 72, c.width - 24);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    const back = new THREE.Mesh(mesh.geometry, mesh.material);
    back.position.set(x, y, z);
    back.rotation.y = yaw + Math.PI;
    scene.add(back);
    return mesh;
  }

  function addSwingingDoor(spec) {
    const hinge = new THREE.Group();
    hinge.position.set(spec.x - spec.w / 2, 0, spec.z);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w - 0.04, spec.h, 0.08),
      mat(spec.color, 0.72)
    );
    leaf.position.set(spec.w / 2, spec.h / 2, 0);
    leaf.castShadow = true;
    hinge.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat(0xd8c48a, 0.4));
    knob.position.set(spec.w - 0.14, spec.h * 0.48, 0.05);
    hinge.add(knob);
    scene.add(hinge);
    const block = {
      minx: spec.x - spec.w / 2 + 0.02,
      maxx: spec.x + spec.w / 2 - 0.02,
      miny: 0,
      maxy: spec.h,
      minz: spec.z - 0.08,
      maxz: spec.z + 0.08,
      closedMaxY: spec.h
    };
    solids.push(block);
    hinge.userData.block = block;
    hinge.userData.open = false;
    hinge.userData.inward = spec.inward;
    swingingDoors.push(hinge);
    use(function () { return { x: spec.useX, y: spec.h * 0.5, z: spec.useZ }; }, function () {
      return hinge.userData.open ? spec.shut : spec.open;
    }, function () {
      hinge.userData.open = !hinge.userData.open;
      click();
    }, spec.near || 2.2);
    return hinge;
  }

  function use(posFn, promptFn, act, near) {
    uses.push({ pos: posFn, prompt: promptFn, act: act, near: near || 2.1 });
  }

  function fwd(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
  function right(yaw) { return { x: Math.cos(yaw), z: -Math.sin(yaw) }; }

  function buildWorld() {
    addBox(420, 1, 180, 20, -0.5, -6, 0x12141a, { rough: 0.42, floor: true, solid: false, noShadow: true });

    scene.add(new THREE.AmbientLight(0x8ea0c0, 0.55));
    const hemi = new THREE.HemisphereLight(0x243656, 0x1a140e, 0.7);
    scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xb7c8e6, 0.85);
    moon.position.set(-30, 40, -10);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.near = 1;
    moon.shadow.camera.far = 120;
    moon.shadow.camera.left = -40;
    moon.shadow.camera.right = 40;
    moon.shadow.camera.top = 40;
    moon.shadow.camera.bottom = -40;
    scene.add(moon);

    const lamp = new THREE.SpotLight(0xffe8c4, 46, 48, 1.05, 0.35, 1);
    lamp.position.set(0.2, 5.2, 11.2);
    lamp.target.position.set(0.2, 0, 8);
    scene.add(lamp);
    scene.add(lamp.target);

    addBox(14, 2.2, 0.12, -12, 1.1, -3.2, 0x3d4650);
    addBox(8, 2.2, 0.12, 16, 1.1, -3.2, 0x3d4650);
    addBox(0.12, 2.2, 16, -18, 1.1, 2, 0x3d4650);
    addBox(0.12, 2.2, 10, 20, 1.1, 2, 0x3d4650);
    sign("NIGHT DEPOT  —  PERSONNEL", 0, 3.3, 11.6, 0, 4.2, 0.4, "#2a2418", "#f0e2b0");
    sign("LOADING BAY 1", 10.5, 2.4, 6.5, -Math.PI / 2, 2.6, 0.36, "#2a2418", "#e2c56a");

    for (let i = 0; i < 7; i++) {
      const x = -28 + i * 9;
      addBox(5, 16, 4, x, 8, 58, 0x1a1e28, { solid: false });
      if (i % 2 === 0) addBox(1.2, 0.8, 0.1, x, 10, 56.05, 0xffc98a, { solid: false, emit: 0xffb060 });
    }
    addBox(16, 0.4, 2.2, 22, 5.2, -2, 0x2a2e36, { solid: false });
    sign("OVERPASS", 22, 6, -2, Math.PI, 2, 0.3, "#222", "#aaa");

    const receipt = addBox(0.28, 0.02, 0.18, -1.4, 0.03, 2.2, 0xd9c8a0, { solid: false });
    receipt.name = "receipt";

    buildWarehouse();
    buildRoad();
    buildHolt();
    buildCalder();
    buildShelter();
    buildVanMesh();
    buildCreature();
    buildCarry();
    buildRain();
  }

  function buildRain() {
    const n = 700;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 36;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xb7c3d0, size: 0.035, transparent: true, opacity: 0, depthWrite: false
    }));
    rainPoints.frustumCulled = false;
    scene.add(rainPoints);
  }

  function carton(w, h, d, x, y, z, color) {
    return addBox(w, h, d, x, y, z, color, { solid: false, noShadow: true });
  }

  function stockRack(x, z, seed) {
    const tall = 6.15;
    [[-1.15, -0.38], [1.15, -0.38], [-1.15, 0.38], [1.15, 0.38]].forEach(function (p) {
      addBox(0.07, tall, 0.07, x + p[0], tall / 2, z + p[1], 0xb7c0c8);
    });
    addBox(0.06, tall * 0.72, 0.04, x, tall * 0.55, z - 0.38, 0x9aa3ab, { solid: false });
    const levels = [0.5, 1.65, 2.8, 3.95, 5.15];
    const colors = [0xc4a574, 0x8d9a78, 0xb7b1a4, 0x6e7c8a, 0xd2c4a2, 0x8a5a42, 0x4e6a58];
    levels.forEach(function (y, li) {
      addBox(2.35, 0.05, 0.78, x, y, z, 0x6d5a40, { solid: false });
      const n = 2 + ((seed + li) % 2);
      for (let i = 0; i < n; i++) {
        const bw = 0.46 + ((seed + i + li) % 3) * 0.14;
        const bh = 0.26 + ((seed + li) % 3) * 0.1;
        const bd = 0.42 + ((seed + i) % 2) * 0.1;
        carton(bw, bh, bd, x - 0.62 + i * 0.62, y + 0.025 + bh / 2, z, colors[(seed + li + i) % colors.length]);
      }
    });
  }

  function buildWarehouse() {
    const wallC = 0x3a4048;
    const wallH = 7.5;
    addBox(36, 0.2, 40, 0, 0.1, 32, 0x8a8e94, { floor: true, solid: false, rough: 0.82 });
    addBox(15, wallH, 0.3, -10.2, wallH / 2, 12, wallC);
    addBox(15, wallH, 0.3, 10.2, wallH / 2, 12, wallC);
    addBox(36, wallH, 0.3, 0, wallH / 2, 52, wallC);
    addBox(0.3, wallH, 40, -18, wallH / 2, 32, wallC);
    addBox(0.3, wallH, 40, 18, wallH / 2, 32, wallC);
    addBox(1.95, wallH, 0.3, -1.725, wallH / 2, 12, wallC);
    addBox(1.95, wallH, 0.3, 1.725, wallH / 2, 12, wallC);
    addBox(1.5, 5.1, 0.3, 0, 4.95, 12, wallC);
    addBox(36, 0.18, 40, 0, 7.55, 32, 0x2a2e34, { solid: false });
    for (let beam = 0; beam < 5; beam++) {
      addBox(36, 0.12, 0.18, 0, 7.2, 16 + beam * 8, 0x5c656e, { solid: false });
    }

    const entry = addBox(8, 0.08, 0.45, 0, 4.4, 13.4, 0xf7f9ff, { solid: false, noShadow: true });
    entry.material = new THREE.MeshBasicMaterial({ color: 0xf4f7ff });
    const entryL = new THREE.PointLight(0xeef3ff, 10, 16, 1.3);
    entryL.position.set(0, 4.8, 14.2);
    scene.add(entryL);

    addSwingingDoor({
      x: 0, z: 11.86, w: 1.64, h: 2.42, color: 0x6a5344, inward: -1,
      useX: 0, useZ: 11.35, open: "Open personnel door", shut: "Close personnel door", near: 2.4
    });

    addBox(0.5, 0.7, 0.12, -3.2, 1.5, 13.2, 0xc8b080, { solid: false, emit: 0x665030 });
    sign("TIME CLOCK", -3.2, 2.15, 13.15, 0, 1.4, 0.28, "#222", "#f0e6c8");
    use(function () { return { x: -3.2, y: 1.5, z: 13.4 }; }, function () {
      if (!hasClip) return "Clock in — take clipboard";
      if (bothDelivered()) return "Clock out";
      return "Time clock";
    }, clockIn);

    addBox(3.2, 0.9, 1.2, 6.5, 0.45, 15, 0x4a4038);
    addBox(0.35, 0.12, 0.2, 5.4, 1.0, 15, 0x222222, { solid: false });
    sign("PACK / SCAN", 6.5, 1.7, 15.8, 0, 1.8, 0.3, "#243028", "#d5e6cf");
    use(function () { return { x: 6.2, y: 1.1, z: 15.2 }; }, function () {
      if (!held) return "Packing counter";
      if (held.progress === "carried") return "Scan barcode";
      if (held.progress === "scanned") return "Print label";
      return "Packing counter";
    }, function () {
      if (!held) { say("Nothing in your hands."); return; }
      if (held.progress === "carried") {
        held.progress = "scanned";
        beep();
        say("Beep. Match to ticket.");
      } else if (held.progress === "scanned") {
        held.progress = "labeled";
        say("Label printed: " + held.id + "  →  " + held.item);
      } else {
        say("Already labeled. Load it in the van.");
      }
      refresh();
    });

    addBox(3, 2.2, 2.4, 13, 1.1, 15.5, 0x3a342c, { solid: false });
    sign("DISPATCH", 13, 2.4, 16.6, 0, 1.6, 0.28, "#2a261e", "#ddd2b8");
    addBox(3, 2.2, 2.4, -13, 1.1, 15.5, 0x3a342c, { solid: false });
    sign("BREAK", -13, 2.4, 16.6, 0, 1.2, 0.28, "#2a241c", "#e6d2b0");

    const whFill = new THREE.HemisphereLight(0xf2f6ff, 0x3a342c, 0.2);
    scene.add(whFill);
    window.__whFill = whFill;

    for (let aisle = 1; aisle <= 8; aisle++) {
      const z = 18.5 + (aisle - 1) * 3.85;
      const zone = aisle <= 4 ? "A" : "B";
      sign("AISLE " + String(aisle).padStart(2, "0"), -16.2, 5.6, z, Math.PI / 2, 1.6, 0.55, "#8e1e1e", "#f4f4f4");
      sign("ZONE " + zone, -16.2, 4.7, z, Math.PI / 2, 1.2, 0.32, "#1c1c1c", "#f0d878");
      addBox(28, 0.02, 0.07, 0, 0.22, z, 0xe0b84a, { solid: false, noShadow: true });
      [-12, -8, 8, 12].forEach(function (x, ri) {
        stockRack(x, z, aisle * 5 + ri);
      });
      [-10, 0, 10].forEach(function (x, k) {
        const dead = aisle === 8 && k === 2;
        const tube = addBox(3.4, 0.07, 0.22, x, 6.95, z, dead ? 0x2a2e34 : 0xf7f9ff, { solid: false, noShadow: true });
        if (!dead) tube.material = new THREE.MeshBasicMaterial({ color: 0xf4f7ff });
      });
      const strip = new THREE.PointLight(0xf4f7ff, aisle === 6 ? 5 : 12, 22, 1.2);
      strip.position.set(0, 6.4, z);
      scene.add(strip);
      if (aisle === 6) window.__flicker = strip;
      const side = new THREE.PointLight(0xe7eeff, 6, 14, 1.4);
      side.position.set(aisle % 2 === 0 ? -7 : 7, 5.2, z);
      scene.add(side);
    }

    const batZ = 18.5 + 6 * 3.85;
    const towZ = 18.5 + 1 * 3.85;
    const shelfC = 2.8;
    const shelfB = 1.65;
    const bat = carton(0.38, 0.28, 0.32, 7.05, shelfC + 0.18, batZ, 0x2d5a3a);
    bat.material.emissive = new THREE.Color(0x1f6a40);
    bat.material.emissiveIntensity = 0.85;
    orderById("LP-1042").mesh = bat;
    sign("C  ·  BIN 02\nAA BATTERIES", 6.55, shelfC + 0.55, batZ, -Math.PI / 2, 1.15, 0.42, "#201c14", "#f3e6c0");
    use(function () { return { x: 6.35, y: 1.7, z: batZ }; }, function () { return "E  take AA batteries"; }, function () { tryPick("LP-1042"); }, 3.3);

    const tow = carton(0.56, 0.34, 0.42, -10.95, shelfB + 0.22, towZ, 0xe4ddd0);
    tow.material.emissive = new THREE.Color(0x8a7a58);
    tow.material.emissiveIntensity = 0.45;
    orderById("LP-1043").mesh = tow;
    sign("B  ·  BIN 04\nBATH TOWELS", -10.55, shelfB + 0.62, towZ, Math.PI / 2, 1.15, 0.42, "#201c14", "#f3e6c0");
    use(function () { return { x: -9.7, y: 1.65, z: towZ }; }, function () { return "E  take bath towels"; }, function () { tryPick("LP-1043"); }, 3.3);

    addBox(1.15, 0.08, 0.62, 3.2, 0.16, 17.2, 0x24282c);
    addBox(0.1, 0.9, 0.42, 3.55, 0.6, 17.2, 0xe2a31a, { solid: false });
    addBox(0.06, 0.55, 0.06, 2.55, 0.55, 17.2, 0x1a1a1a, { solid: false });

    const counterLamp = new THREE.PointLight(0xffe2b0, 4.5, 10, 1.6);
    counterLamp.position.set(6.5, 3.2, 15);
    scene.add(counterLamp);
  }

  function wallWindows(cx, cz, face, seed) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const lit = (r + c + seed) % 3 !== 1;
        const win = addBox(0.72, 0.95, 0.06, cx + (c - 0.5) * 1.7, 2.1 + r * 2.15, cz + face, lit ? 0xffe6c4 : 0x161410, { solid: false, noShadow: true, emit: lit ? 0xffc890 : 0 });
        if (lit) win.material.emissiveIntensity = 0.9;
      }
    }
  }

  function streetlight(x, z) {
    addBox(0.1, 5.4, 0.1, x, 2.7, z, 0x2c3136);
    addBox(0.9, 0.06, 0.28, x, 5.35, z, 0x3a4046, { solid: false });
    const head = addBox(0.7, 0.06, 0.22, x, 5.28, z, 0xfff3d2, { solid: false, noShadow: true });
    head.material = new THREE.MeshBasicMaterial({ color: 0xfff6df });
    const pl = new THREE.PointLight(0xffe0b0, 3.4, 22, 1.6);
    pl.position.set(x, 5.0, z);
    scene.add(pl);
  }

  function cityBlock(b) {
    addBox(b.w, b.h, b.d, b.x, b.h / 2, b.z, b.c, { solid: false });
    addBox(b.w + 0.2, 0.18, b.d + 0.2, b.x, b.h + 0.08, b.z, b.roof || 0x24262c, { solid: false });
    const cols = Math.min(4, Math.max(2, Math.round(b.w / 2.4)));
    const rows = Math.min(5, Math.max(2, Math.round(b.h / 2.6)));
    const faceZ = b.z + b.face * (b.d / 2 + 0.05);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = ((r * 5 + c * 3 + Math.abs(Math.floor(b.x))) % 4) !== 0;
        const wx = b.x + (c - (cols - 1) / 2) * (b.w * 0.72 / Math.max(1, cols - 1 || 1));
        const wy = 1.5 + r * ((b.h - 2.2) / rows);
        const win = addBox(0.58, 0.74, 0.05, wx, wy, faceZ, lit ? 0xffe2b4 : 0x121820, { solid: false, noShadow: true, emit: lit ? 0xffb878 : 0 });
        if (lit) win.material.emissiveIntensity = 0.9;
      }
    }
    if (b.shop) {
      addBox(b.w * 0.85, 0.08, 1.3, b.x, 2.5, b.z + b.face * (b.d / 2 + 0.55), b.awning || 0x6a2830, { solid: false });
    }
  }

  function buildRoad() {
    addBox(180, 0.08, 8, 80, 0.04, -8, 0x1a1c22, { rough: 0.55, floor: true, solid: false });
    addBox(180, 0.02, 0.12, 80, 0.07, -12.05, 0xc8c2b0, { solid: false, noShadow: true });
    addBox(180, 0.02, 0.12, 80, 0.07, -3.95, 0xc8c2b0, { solid: false, noShadow: true });
    for (let i = 0; i < 14; i++) {
      addBox(1.5, 0.015, 0.18, 8 + i * 11, 0.09, -8, 0xd8d2c4, { solid: false, noShadow: true });
    }
    for (let i = 0; i < 7; i++) {
      const x = 18 + i * 22;
      streetlight(x, -13.4);
      streetlight(x, -2.6);
    }
    sign("HOLT ST  →", 40, 2.5, -5.2, Math.PI, 2.2, 0.36, "#1a1a1a", "#f4f0e4");
    sign("MERCER AVE  →", 92, 2.5, -5.2, Math.PI, 2.6, 0.36, "#1a1a1a", "#f4f0e4");
    sign("NIGHT DEPOT", 14, 2.2, -4.6, 0, 2.2, 0.32, "#241e10", "#e6c86a");
    [
      { x: 28, z: -28, w: 10, h: 8, d: 7, c: 0x4a3c34, face: -1, shop: true, awning: 0x6e2430 },
      { x: 42, z: -32, w: 6, h: 15, d: 6, c: 0x2a3140, face: -1, roof: 0x1c2028 },
      { x: 56, z: -27, w: 8, h: 6, d: 6, c: 0x5a463c, face: -1, shop: true, awning: 0x243048 },
      { x: 72, z: -31, w: 7, h: 11, d: 6, c: 0x343c48, face: -1 },
      { x: 86, z: -26, w: 9, h: 5.5, d: 6, c: 0x3e342c, face: -1 },
      { x: 126, z: -30, w: 8, h: 12, d: 7, c: 0x2e343c, face: -1 },
      { x: 140, z: -27, w: 11, h: 7, d: 6, c: 0x3a3030, face: -1, shop: true, awning: 0x3a3028 },
      { x: 156, z: -32, w: 6, h: 9, d: 5, c: 0x2c2824, face: -1 },
      { x: 32, z: 2.2, w: 8, h: 6.5, d: 5, c: 0x52463c, face: 1, shop: true, awning: 0x6a3038 },
      { x: 78, z: 1.6, w: 7, h: 8, d: 5, c: 0x3a4440, face: 1 },
      { x: 94, z: 2.4, w: 6, h: 4.8, d: 5, c: 0x5c4a3c, face: 1 },
      { x: 132, z: 1.4, w: 9, h: 10, d: 6, c: 0x2c3440, face: 1 },
      { x: 150, z: 2, w: 6, h: 5.2, d: 5, c: 0x40362e, face: 1, shop: true, awning: 0x243030 }
    ].forEach(cityBlock);
  }

  function buildHolt() {
    const wall = 0x6e4638;
    addBox(6, 9.6, 0.3, 49.2, 4.8, 4.2, wall);
    addBox(6, 9.6, 0.3, 60.8, 4.8, 4.2, wall);
    addBox(16, 9.6, 0.3, 55, 4.8, 17.2, wall);
    addBox(0.3, 9.6, 13, 47.1, 4.8, 10.7, wall);
    addBox(0.3, 9.6, 13, 62.9, 4.8, 10.7, wall);
    sign("14 HOLT STREET", 55, 3.4, 3.7, Math.PI, 3.2, 0.36, "#3a241c", "#f4ead8");
    sign("THE HOLT WALK-UP", 55, 2.9, 3.7, Math.PI, 2.8, 0.28, "#3a241c", "#e6d2b4");
    wallWindows(49.2, 4.2, -0.24, 1);
    wallWindows(60.8, 4.2, -0.24, 4);

    addBox(2.15, 9.6, 0.3, 53.275, 4.8, 4.2, wall);
    addBox(2.15, 9.6, 0.3, 56.725, 4.8, 4.2, wall);
    addBox(1.36, 7.2, 0.3, 55, 6.0, 4.2, wall);
    addSwingingDoor({
      x: 55, z: 4.2, w: 1.28, h: 2.3, color: 0x4a342c, inward: -1,
      useX: 55, useZ: 3.45, open: "Enter The Holt", shut: "Close door"
    });
    const mira = makePerson({ shirt: 0x6a3a48, pants: 0x2a2428, hair: 0x140e0c, skin: 0xc4a07c });
    mira.position.set(56.15, 6.15, 15.7);
    mira.rotation.y = Math.PI;
    scene.add(mira);

    use(function () { return { x: 56.3, y: 1.3, z: 4.5 }; }, function () {
      return buzzer >= 2 ? "Buzzer" : "Buzzer — press twice";
    }, function () {
      buzzer += 1;
      click();
      if (buzzer === 1) say("It sticks.");
      else if (buzzer === 2) say("Second press. The lock lets go.");
      else say("It's already open.");
    }, 1.6);

    for (let f = 0; f < 3; f++) {
      const y = f * 3.15;
      addBox(12, 0.16, 11, 53.6, y + 0.08, 11.2, 0x6a5a4c, { floor: true, solid: false });
      sign("FL " + (f + 1), 58.5, y + 1.6, 6.2, -Math.PI / 2, 0.8, 0.28, "#3a2c22", "#f0d9a8");
      const warm = new THREE.PointLight(0xffc98a, 0.45, 8, 2);
      warm.position.set(54, y + 2.6, 11);
      scene.add(warm);
    }
    for (let s = 0; s < 21; s++) {
      addBox(1.3, 0.12, 0.42, 61.3, s * 0.3 + 0.06, 6.4 + s * 0.42, 0x5c5048, { floor: true, solid: false });
    }
    sign("STAIRS", 61.2, 1.2, 5.6, Math.PI, 1.1, 0.26, "#2a2420", "#ddd4c4");

    const cab = addBox(1.7, 2.2, 1.7, 49.2, 1.15, 10.5, 0x8a9098, { solid: false });
    cab.name = "holtCab";
    elevators[0].mesh = cab;
    for (let f = 0; f < 3; f++) {
      const y = f * 3.15 + 1.2;
      use(function () { return { x: 50.4, y: y, z: 9.2 }; }, function () { return "Call elevator — floor " + (f + 1); }, function () {
        elevators[0].target = f;
        click();
      }, 1.6);
    }
    use(function () { return { x: 49.2, y: elevators[0].y + 1.2, z: 10.5 }; }, function () { return "Floor 3"; }, function () {
      elevators[0].target = 2;
      click();
    }, 1.5);

    sign("3B  CHEN", 56.2, 6.15 + 1.7, 16.5, Math.PI, 1.2, 0.28, "#3a2c22", "#f4ead0");
    sign("3A", 51.5, 6.15 + 1.7, 16.5, Math.PI, 0.7, 0.28, "#3a2c22", "#ddd6c8");
    use(function () { return { x: 56.2, y: 6.15 + 1.2, z: 16.4 }; }, function () { return "Get signature — 3B"; }, function () { deliver("holt_3b"); });
    use(function () { return { x: 51.5, y: 6.15 + 1.2, z: 16.4 }; }, function () { return "3A — check the label"; }, function () { deliver("holt_3a"); });
    addBox(0.35, 0.08, 0.2, 54.2, 6.3, 15.6, 0x222222, { solid: false });
  }

  function buildCalder() {
    const wall = 0xc2b49a;
    addBox(7, 8, 0.3, 101, 4, -16.2, wall);
    addBox(7, 8, 0.3, 113, 4, -16.2, wall);
    addBox(18, 8, 0.3, 107, 4, -30, wall);
    addBox(0.3, 8, 14, 98.1, 4, -23, wall);
    addBox(0.3, 8, 14, 115.9, 4, -23, wall);
    addBox(16, 0.16, 12, 107, 0.08, -23, 0x8a7048, { floor: true, solid: false, rough: 0.95 });
    addBox(16, 0.16, 12, 107, 3.23, -23, 0x8a7048, { floor: true, solid: false });
    sign("THE CALDER", 107, 3.6, -15.7, Math.PI, 3.4, 0.42, "#1c1a18", "#f4ecdc");
    sign("220 MERCER AVENUE", 107, 3.05, -15.7, Math.PI, 2.8, 0.26, "#1c1a18", "#e6dcc8");
    wallWindows(101, -16.2, 0.24, 2);
    wallWindows(113, -16.2, 0.24, 5);
    const lobby = new THREE.PointLight(0xffe2c0, 1.1, 16, 2);
    lobby.position.set(107, 3.2, -20);
    scene.add(lobby);

    addBox(1.4, 8, 0.3, 105.2, 4, -16.2, wall);
    addBox(1.4, 8, 0.3, 108.8, 4, -16.2, wall);
    addBox(2.2, 5.4, 0.3, 107, 5.3, -16.2, wall);
    addSwingingDoor({
      x: 107, z: -16.2, w: 2.1, h: 2.45, color: 0x8ea4b4, inward: 1,
      useX: 107, useZ: -15.35, open: "Enter lobby", shut: "Close lobby door"
    });

    addBox(3.2, 1.1, 0.8, 103.5, 0.55, -22, 0x4a3428);
    sign("RECEPTION  /  OVERNIGHT DROPS", 103.5, 1.8, -21.4, Math.PI, 3.2, 0.28, "#2a2218", "#f0e2c4");
    use(function () { return { x: 103.5, y: 1.1, z: -21.5 }; }, function () { return "Hand to front desk"; }, function () { deliver("calder_desk"); });

    const cab = addBox(1.7, 2.2, 1.7, 112.2, 1.15, -23.2, 0x9aa2aa, { solid: false });
    elevators[1].mesh = cab;
    use(function () { return { x: 113.4, y: 1.2, z: -22 }; }, function () { return "Call elevator"; }, function () {
      elevators[1].target = elevators[1].target === 0 ? 1 : 0;
      click();
    }, 1.6);
    for (let s = 0; s < 10; s++) {
      addBox(1.2, 0.12, 0.4, 114.2, s * 0.315 + 0.06, -27.4 + s * 0.4, 0xb8aa96, { floor: true, solid: false });
    }
    sign("STAIRS", 114.2, 1.3, -20.5, -Math.PI / 2, 1.1, 0.26, "#2a2620", "#eee6d8");
    addBox(0.7, 0.9, 0.4, 109, 0.5, -19, 0xd8d2c8, { solid: false });
  }

  function buildShelter() {
    addBox(2.4, 0.1, 1.2, 30, 2.3, -12.6, 0x3a4048, { solid: false });
    addBox(0.08, 2.3, 0.08, 28.9, 1.15, -12.6, 0x3a4048);
    addBox(0.08, 2.3, 0.08, 31.1, 1.15, -12.6, 0x3a4048);
    sign("BUS", 30, 1.1, -13.3, Math.PI, 0.7, 0.28, "#22220c", "#e6e2a0");
    const person = makePerson({ shirt: 0x1c2430, pants: 0x14161a, coat: 0x12161c, hair: 0x0e0c0a, skin: 0xb08a6e });
    person.position.set(30, 0, -12.5);
    person.rotation.y = 0.15;
    scene.add(person);
    person.userData.base = 0.15;
    window.__shelter = person;
    const clerk = makePerson({ shirt: 0x243028, pants: 0x1a1816, hair: 0x2a2118, skin: 0xa87858 });
    clerk.position.set(103.5, 0, -22.85);
    clerk.rotation.y = Math.PI;
    scene.add(clerk);
  }

  function makePerson(opt) {
    opt = opt || {};
    const g = new THREE.Group();
    const skin = mat(opt.skin || 0xc69674, 0.62);
    const shirt = mat(opt.shirt || 0x243044, 0.8);
    const pants = mat(opt.pants || 0x1a1c22, 0.86);
    const hairM = mat(opt.hair || 0x1a120e, 0.7);
    const shoe = mat(0x121212, 0.55);
    function add(geo, material, x, y, z) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    }
    add(new THREE.CapsuleGeometry(0.065, 0.4, 3, 6), pants, -0.09, 0.44, 0);
    add(new THREE.CapsuleGeometry(0.065, 0.4, 3, 6), pants, 0.09, 0.44, 0);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.18), shoe, -0.09, 0.05, 0.03);
    add(new THREE.BoxGeometry(0.1, 0.06, 0.18), shoe, 0.09, 0.05, 0.03);
    const torso = add(new THREE.CapsuleGeometry(0.155, 0.34, 4, 8), opt.coat ? mat(opt.coat, 0.88) : shirt, 0, 1.08, 0);
    torso.scale.z = 0.82;
    add(new THREE.CapsuleGeometry(0.048, 0.28, 3, 6), shirt, -0.24, 1.08, 0);
    add(new THREE.CapsuleGeometry(0.048, 0.28, 3, 6), shirt, 0.24, 1.08, 0);
    add(new THREE.SphereGeometry(0.042, 8, 8), skin, -0.24, 0.8, 0.02);
    add(new THREE.SphereGeometry(0.042, 8, 8), skin, 0.24, 0.8, 0.02);
    add(new THREE.SphereGeometry(0.125, 14, 12), skin, 0, 1.5, 0.01);
    const hair = add(new THREE.SphereGeometry(0.132, 12, 10), hairM, 0, 1.56, -0.02);
    hair.scale.set(1, 0.72, 1.05);
    const eye = mat(0x1a120e, 0.35);
    add(new THREE.SphereGeometry(0.016, 6, 6), eye, -0.042, 1.52, 0.1);
    add(new THREE.SphereGeometry(0.016, 6, 6), eye, 0.042, 1.52, 0.1);
    return g;
  }

  let vanMesh;
  let headL;
  let headR;
  function buildVanMesh() {
    vanMesh = new THREE.Group();
    const paint = mat(0x1a2228, 0.42);
    paint.metalness = 0.42;
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.72, 1.88), paint);
    cargo.position.set(-0.45, 1.38, 0);
    cargo.castShadow = true;
    vanMesh.add(cargo);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.48, 1.82), paint);
    cab.position.set(1.62, 1.22, 0);
    cab.castShadow = true;
    vanMesh.add(cab);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 1.78), paint);
    hood.position.set(2.42, 0.78, 0);
    vanMesh.add(hood);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9eb4c6, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.5
    });
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.7), glassMat);
    wind.position.set(2.02, 1.48, 0);
    wind.rotation.order = "YXZ";
    wind.rotation.y = Math.PI / 2;
    wind.rotation.x = -0.28;
    vanMesh.add(wind);
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.48), glassMat);
    sideGlass.position.set(1.55, 1.48, 0.92);
    vanMesh.add(sideGlass);
    const sideGlassL = sideGlass.clone();
    sideGlassL.position.z = -0.92;
    sideGlassL.rotation.y = Math.PI;
    vanMesh.add(sideGlassL);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.2, 0.04), mat(0x141a20, 0.5));
    slide.position.set(-0.35, 1.25, 0.96);
    vanMesh.add(slide);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 1.9), mat(0x2a3036, 0.45));
    bumper.position.set(2.82, 0.48, 0);
    vanMesh.add(bumper);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.9), mat(0x0c0e10, 0.5));
    grille.position.set(2.78, 0.78, 0);
    vanMesh.add(grille);
    [[0.62, 0xffe8c0], [-0.62, 0xffe8c0]].forEach(function (h) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: h[1] }));
      lamp.position.set(2.8, 0.72, h[0]);
      vanMesh.add(lamp);
    });
    [[0.7, 0x8a1c18], [-0.7, 0x8a1c18]].forEach(function (t) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.22), new THREE.MeshBasicMaterial({ color: t[1] }));
      tail.position.set(-2.25, 0.85, t[0]);
      vanMesh.add(tail);
    });
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16);
    const tire = mat(0x141414, 0.92);
    [[1.7, 0.98], [1.7, -0.98], [-1.35, 0.98], [-1.35, -0.98]].forEach(function (w) {
      const wheel = new THREE.Mesh(wheelGeo, tire);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(w[0], 0.34, w[1]);
      vanMesh.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 10), mat(0x8a9094, 0.35));
      hub.rotation.x = Math.PI / 2;
      hub.position.set(w[0], 0.34, w[1]);
      vanMesh.add(hub);
    });
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.16), mat(0x111418, 0.3));
    mirror.position.set(1.85, 1.55, 1.02);
    vanMesh.add(mirror);
    const mirrorL = mirror.clone();
    mirrorL.position.z = -1.02;
    vanMesh.add(mirrorL);
    headL = new THREE.SpotLight(0xfff4dc, 0, 28, 0.55, 0.35, 1);
    headL.position.set(2.75, 0.72, 0.55);
    headL.target.position.set(14, 0.3, 0.55);
    vanMesh.add(headL);
    vanMesh.add(headL.target);
    headR = new THREE.SpotLight(0xfff4dc, 0, 28, 0.55, 0.35, 1);
    headR.position.set(2.75, 0.72, -0.55);
    headR.target.position.set(14, 0.3, -0.55);
    vanMesh.add(headR);
    vanMesh.add(headR.target);
    scene.add(vanMesh);
    syncVanMesh();
  }

  function buildCreature() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.15, 0.16), mat(0x140e12, 0.95));
    body.position.y = 1.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), mat(0x1a1216, 0.9));
    arm.position.set(0.28, 1.7, 0.05);
    g.add(body);
    g.add(arm);
    g.visible = false;
    g.position.set(creature.x, 0, creature.z);
    scene.add(g);
    creature.mesh = g;
  }

  let carryMesh;
  function buildCarry() {
    carryMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.2), mat(0x2d5a3a, 0.7));
    carryMesh.position.set(0.28, -0.22, -0.55);
    carryMesh.visible = false;
    camera.add(carryMesh);
    const flash = new THREE.SpotLight(0xfff4d0, 0, 34, 0.62, 0.32, 1.1);
    flash.position.set(0.18, -0.08, 0.15);
    flash.target.position.set(0, -0.35, -6);
    camera.add(flash);
    camera.add(flash.target);
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.7, 9, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0.05, -0.25, -4.6);
    cone.visible = false;
    camera.add(cone);
    camera.userData.flash = flash;
    camera.userData.cone = cone;
    buildViewHands();
  }

  function buildViewHands() {
    const root = new THREE.Group();
    camera.add(root);
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc49578, roughness: 0.58 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.82 });
    function limb(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.16, -0.24, -0.46);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), sleeveMat);
      sleeve.rotation.x = 0.85;
      sleeve.position.set(side * 0.01, 0.01, -0.05);
      g.add(sleeve);
      const hand = new THREE.Group();
      hand.position.set(side * 0.012, -0.045, -0.18);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
      palm.scale.set(1.2, 0.55, 1.25);
      palm.castShadow = true;
      hand.add(palm);
      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.05, 2, 5), skinMat);
        finger.rotation.x = 0.28;
        finger.position.set((f - 1.5) * 0.022, -0.012, -0.078);
        hand.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.038, 2, 5), skinMat);
      thumb.rotation.z = side * -0.9;
      thumb.rotation.x = 0.3;
      thumb.position.set(side * 0.05, -0.008, -0.02);
      hand.add(thumb);
      g.add(hand);
      g.userData.side = side;
      root.add(g);
      return g;
    }
    camera.userData.armRoot = root;
    camera.userData.arms = [limb(-1), limb(1)];
  }

  function syncVanMesh() {
    vanMesh.position.set(van.x, 0, van.z);
    vanMesh.rotation.y = van.yaw + Math.PI / 2;
    const on = driving ? 6 : 0.4;
    headL.intensity = on;
    headR.intensity = on;
  }

  function vanWorld(fx, rx, y) {
    const f = fwd(van.yaw);
    const r = right(van.yaw);
    return { x: van.x + f.x * fx + r.x * rx, y: y, z: van.z + f.z * fx + r.z * rx };
  }

  function orderById(id) { return orders.filter(function (o) { return o.id === id; })[0]; }

  function tryPick(id) {
    const o = orderById(id);
    if (held) { say("Your hands are full."); return; }
    if (o.state === "loaded") { say("That one is already in the van."); return; }
    if (o.state === "delivered") { say("Already delivered."); return; }
    if (o.state !== "shelf") { say("It is not on the shelf."); return; }
    held = o;
    o.state = "carried";
    o.progress = "carried";
    if (o.mesh) o.mesh.visible = false;
    say(id === "LP-1042" ? "1042's a small one. Keep it out of the wet if you can." : "Towel set on 1043. Don't stack heavy on it.");
    refresh();
  }

  function bothLoaded() {
    return orders.every(function (o) { return o.state === "loaded" || o.state === "delivered" || (o.state === "carried" && o.progress === "labeled"); });
  }
  function allInVan() {
    return orders.every(function (o) { return o.state === "loaded" || o.state === "delivered"; });
  }
  function bothDelivered() {
    return orders.every(function (o) { return o.state === "delivered"; });
  }

  function loadHeld() {
    if (!held) {
      const ready = orders.filter(function (o) { return o.state === "loaded"; });
      if (!ready.length) { say("Nothing loaded to take."); return; }
      const next = ready[0];
      next.state = "carried";
      held = next;
      say("Took " + next.id + " for " + next.addr + ".");
      refresh();
      return;
    }
    if (held.progress !== "labeled") { say("Scan and label it at the packing counter first."); return; }
    held.state = "loaded";
    say(held.id + " loaded.");
    held = null;
    if (allInVan()) say("Both parcels showing loaded. Holt first if you follow the sheet. Mercer if you want the hotel lights sooner. Your call.");
    refresh();
  }

  function takeSpecific(id) {
    if (held) { say("Your hands are full."); return; }
    const o = orderById(id);
    if (o.state !== "loaded") { say("That slot is empty."); return; }
    o.state = "carried";
    held = o;
    say("Took " + o.id + ". " + o.addr + ".");
    refresh();
  }

  function deliver(dest) {
    if (!held) { say("You need the parcel in hand."); return; }
    const match = orders.filter(function (o) { return o.dest === dest; })[0];
    if (!match || held.id !== match.id) {
      say("That unit isn't on the ticket. You can keep the parcel and check the label.");
      wrongUntil = performance.now() + 4000;
      return;
    }
    if (held.progress !== "labeled") { say("That parcel has no label. The counter can print one."); return; }
    if (dest === "holt_3b" && buzzer < 2) { say("The buzzer still sticks. Press it twice."); return; }
    lastEarn = orderPay(held);
    cash += lastEarn;
    cashPop = performance.now() + 2400;
    held.state = "delivered";
    held = null;
    if (dest === "holt_3b") say("Thanks. The chain slides. The signature is a scribble.");
    else say("Front desk takes it without looking up. \"412. We'll send it up.\"");
    if (bothDelivered()) {
      glimpseOn = true;
      if (creature.mesh) creature.mesh.visible = true;
      say("Lot's open. Park at the bay and hang the board if you're done.");
    }
    refresh();
  }

  function clockIn() {
    if (!hasClip) {
      hasClip = true;
      click();
      say("Night Depot dispatch. Board's hanging — you have it. Two stops on the opener. Holt Street, then the Calder. Take your time on the first loop.");
      refresh();
      return;
    }
    if (bothDelivered()) {
      finishShift();
      return;
    }
    say("You still have stops on the board.");
  }

  function finishShift() {
    finished = true;
    paused = true;
    driving = false;
    const done = orders.filter(function (o) { return o.state === "delivered"; }).length;
    const missed = orders.length - done;
    document.getElementById("results-body").textContent = "Completed  " + done + "\nMissed  " + missed + "\nReturned  0";
    document.getElementById("results").hidden = false;
    say("That's the opener. Hang the clipboard. Leave the keys on the hook.");
  }

  function dropHeld() {
    if (!held || driving) return;
    const o = held;
    held = null;
    o.state = "dropped";
    const mesh = addBox(o.id === "LP-1043" ? 0.46 : 0.28, 0.16, 0.22, player.x + fwd(player.yaw).x * 0.7, player.y + 0.2, player.z + fwd(player.yaw).z * 0.7, o.id === "LP-1043" ? 0xc8c2b8 : 0x2d5a3a, { solid: false });
    const spot = { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, order: o, mesh: mesh };
    drops.push(spot);
    refresh();
  }

  function pointBlocked(x, y, z, rad) {
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (x + rad > s.minx && x - rad < s.maxx && z + rad > s.minz && z - rad < s.maxz && y + 1.6 > s.miny && y + 0.2 < s.maxy) return s;
    }
    return null;
  }

  function supportAt(x, z, feet) {
    let best = 0;
    for (let i = 0; i < floors.length; i++) {
      const f = floors[i];
      if (x > f.minx && x < f.maxx && z > f.minz && z < f.maxz && f.y <= feet + 0.45 && f.y >= best - 0.001) {
        if (f.y <= feet + 0.45) best = Math.max(best, f.y);
      }
    }
    elevators.forEach(function (e) {
      if (Math.abs(x - e.x) < 0.85 && Math.abs(z - e.z) < 0.85) best = e.y;
    });
    return best;
  }

  function inElevator() {
    for (let i = 0; i < elevators.length; i++) {
      const e = elevators[i];
      if (Math.abs(player.x - e.x) < 0.8 && Math.abs(player.z - e.z) < 0.8) return e;
    }
    return null;
  }

  function tryMove(dx, dz) {
    const nx = player.x + dx;
    if (!pointBlocked(nx, player.y, player.z, 0.32)) player.x = nx;
    else {
      const hit = pointBlocked(nx, player.y, player.z, 0.32);
      if (hit && hit.maxy - player.y > 0 && hit.maxy - player.y <= 0.45 && !pointBlocked(nx, hit.maxy, player.z, 0.32)) {
        player.x = nx;
        player.y = hit.maxy;
      }
    }
    const nz = player.z + dz;
    if (!pointBlocked(player.x, player.y, nz, 0.32)) player.z = nz;
    else {
      const hit = pointBlocked(player.x, player.y, nz, 0.32);
      if (hit && hit.maxy - player.y > 0 && hit.maxy - player.y <= 0.45 && !pointBlocked(player.x, hit.maxy, nz, 0.32)) {
        player.z = nz;
        player.y = hit.maxy;
      }
    }
  }

  function vanBlocked(x, z, yaw) {
    const f = fwd(yaw);
    const r = right(yaw);
    const samples = [[1.8, 0.7], [1.8, -0.7], [-1.8, 0.7], [-1.8, -0.7], [0, 0]];
    for (let i = 0; i < samples.length; i++) {
      const wx = x + f.x * samples[i][0] + r.x * samples[i][1];
      const wz = z + f.z * samples[i][0] + r.z * samples[i][1];
      if (pointBlocked(wx, 0.2, wz, 0.2)) return true;
    }
    return false;
  }

  function los(x1, z1, x2, z2) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.ceil(dist / 0.45));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (pointBlocked(x1 + (x2 - x1) * t, 0.4, z1 + (z2 - z1) * t, 0.05)) return false;
    }
    return true;
  }

  function updateCreature(dt) {
    if (!glimpseOn || !creature.mesh) return;
    creature.mesh.visible = true;
    creature.cool -= dt;
    const goal = patrol[creature.index];
    let tx = goal.x;
    let tz = goal.z;
    const seen = !driving && los(creature.x, creature.z, player.x, player.z) && Math.hypot(player.x - creature.x, player.z - creature.z) < 14;
    if (seen) { tx = player.x; tz = player.z; }
    const dx = tx - creature.x;
    const dz = tz - creature.z;
    const len = Math.hypot(dx, dz) || 1;
    const speed = seen ? 2.1 : 1.25;
    creature.x += (dx / len) * speed * dt;
    creature.z += (dz / len) * speed * dt;
    if (!seen && len < 0.4) creature.index = (creature.index + 1) % patrol.length;
    creature.mesh.position.set(creature.x, 0, creature.z);
    creature.mesh.rotation.y = Math.atan2(dx, dz);
    const pd = Math.hypot(player.x - creature.x, player.z - creature.z);
    if (!driving && seen && pd < 1.15 && creature.cool <= 0) {
      player.x = 0;
      player.y = 0;
      player.z = 4.2;
      player.yaw = Math.PI;
      creature.x = 8;
      creature.z = 46;
      creature.cool = 4;
      thud();
      say("You come to by the loading bay. The board still has your stops.");
    }
  }

  function nearestUse() {
    const cp = camera.position;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    let best = null;
    let bestD = 99;
    for (let i = 0; i < uses.length; i++) {
      const u = uses[i];
      const p = u.pos();
      const dx = p.x - cp.x;
      const dy = p.y - cp.y;
      const dz = p.z - cp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > u.near) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / (dist || 1);
      if (dot < 0.08) continue;
      if (dist < bestD) { best = u; bestD = dist; }
    }
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const dist = Math.hypot(d.x - cp.x, d.y - cp.y, d.z - cp.z);
      if (dist < 1.8 && dist < bestD) {
        best = {
          prompt: function () { return "Pick up parcel"; },
          act: function () {
            if (held) { say("Your hands are full."); return; }
            held = d.order;
            held.state = "carried";
            scene.remove(d.mesh);
            drops.splice(i, 1);
            refresh();
          }
        };
        bestD = dist;
      }
    }
    return best;
  }

  function orderPay(o) { return 8 + (o.qty || 1) * 12; }

  function vanNear() {
    return Math.hypot(player.x - van.x, player.z - van.z) < 4.2;
  }

  function enterVan() {
    if (vanCd > 0) return;
    vanCd = 0.55;
    if (driving) {
      driving = false;
      const r = right(van.yaw);
      const f = fwd(van.yaw);
      const spots = [[-2.7, 0.2], [2.7, 0.2], [-2.4, -2.2], [2.4, 2.4]];
      let placed = false;
      for (let i = 0; i < spots.length; i++) {
        const x = van.x + r.x * spots[i][0] + f.x * spots[i][1];
        const z = van.z + r.z * spots[i][0] + f.z * spots[i][1];
        if (!pointBlocked(x, 0.1, z, 0.34)) {
          player.x = x;
          player.z = z;
          placed = true;
          break;
        }
      }
      if (!placed) {
        player.x = van.x - r.x * 2.7;
        player.z = van.z - r.z * 2.7;
      }
      player.y = supportAt(player.x, player.z, 0);
      player.yaw = Math.atan2(player.x - van.x, player.z - van.z);
      lookYaw = 0;
      lookPitch = 0;
      van.speed = 0;
      say("You're out. F gets you back in.");
      refresh();
      return;
    }
    if (!vanNear()) { say("The van is over by the loading bay."); return; }
    driving = true;
    lookYaw = 0;
    lookPitch = 0;
    if (allInVan() && !bothDelivered()) {
      const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
      say(next ? "Next stop " + next.addr + ". M opens the map." : "Back to the depot.");
    }
    refresh();
  }

  function mapGoal() {
    if (!hasClip || bothDelivered()) return { id: "depot", x: 2, z: 10, label: "Depot" };
    const stillHere = orders.some(function (o) { return o.state === "shelf" || o.state === "dropped" || (o.state === "carried" && o.progress !== "labeled") || (o.state === "carried"); });
    if (!allInVan() && stillHere) return { id: "depot", x: 2, z: 10, label: "Depot" };
    const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
    if (next && next.dest === "holt_3b") return { id: "holt", x: 55, z: 8, label: "14 Holt" };
    if (next && next.dest === "calder_desk") return { id: "calder", x: 107, z: -16, label: "Calder" };
    return { id: "depot", x: 2, z: 10, label: "Depot" };
  }

  function drawMap() {
    const c = hud.map;
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#10141a";
    ctx.fillRect(0, 0, w, h);
    function P(x, z) {
      return [
        ((x + 18) / 190) * (w - 36) + 18,
        h - 18 - ((z + 42) / 100) * (h - 36)
      ];
    }
    ctx.strokeStyle = "#3c4450";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    const roadA = P(0, -8);
    const roadB = P(168, -8);
    ctx.moveTo(roadA[0], roadA[1]);
    ctx.lineTo(roadB[0], roadB[1]);
    ctx.stroke();
    const marks = [
      { id: "depot", x: 2, z: 14, label: "Depot" },
      { id: "holt", x: 55, z: 8, label: "14 Holt" },
      { id: "calder", x: 107, z: -16, label: "Calder" }
    ];
    const goal = mapGoal();
    const who = driving ? van : player;
    const you = P(who.x, who.z);
    if (goal) {
      const g = P(goal.x, goal.z);
      ctx.strokeStyle = "rgba(230,197,106,0.85)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(you[0], you[1]);
      ctx.lineTo(g[0], g[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    marks.forEach(function (m) {
      const p = P(m.x, m.z);
      const hot = goal && goal.id === m.id;
      ctx.fillStyle = hot ? "#e6c56a" : "#d5cbb8";
      ctx.beginPath();
      ctx.arc(p[0], p[1], hot ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#efe6d4";
      ctx.font = "13px Segoe UI, sans-serif";
      ctx.fillText(m.label, p[0] + 8, p[1] + 4);
    });
    ctx.fillStyle = "#8ec8ff";
    ctx.beginPath();
    ctx.arc(you[0], you[1], 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9a9284";
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.fillText(goal ? "Next  " + goal.label : "Route", 14, 18);
  }

  function mark(o) {
    if (o.state === "delivered") return "[x] delivered";
    if (o.state === "loaded") return "[x] loaded";
    if (o.progress === "labeled") return "[x] labeled";
    if (o.progress === "scanned") return "[x] scanned";
    if (o.state === "carried" || o.state === "dropped") return "[x] picked";
    return "[ ] pick";
  }

  function clipboardHtml() {
    let body = "<div class=\"paper\"><div class=\"clip-top\"></div><h3>CURSED DELIVERY · NIGHT SHIFT · CLIP 19</h3>";
    orders.forEach(function (o) {
      body += "<div class=\"order\"><strong>ORDER " + o.id + "</strong><br>" +
        o.item + " · " + o.brand + " · x" + (o.qty || 1) + "<br>" +
        o.loc + "<br><span class=\"mark\">" + mark(o) + "</span><br>" +
        "TO: " + o.who + "<br>" + o.addr + "<br>" + o.building + " · Fl." + o.floor + " · " + o.unit +
        "<br><span class=\"muted\">Notes: " + o.notes + "</span></div>";
    });
    body += "<div class=\"muted\">Radio if a stop isn't as written. Hang the board at clock-out.</div></div>";
    return body;
  }

  function refresh() {
    const now = performance.now();
    if (now < wrongUntil) hud.objective.textContent = "Wrong stop. Check the label on the clipboard.";
    else if (!hasClip && now < objectiveAt) hud.objective.textContent = "";
    else if (!hasClip) hud.objective.textContent = "Clock in at the time clock. Your clipboard is hanging beside it.";
    else if (bothDelivered()) hud.objective.textContent = "Return to Night Depot. Park at the bay and clock out.";
    else {
      const shelf = orders.filter(function (o) { return o.state === "shelf" || o.state === "dropped"; })[0];
      const hands = orders.filter(function (o) { return o.state === "carried"; })[0];
      if (shelf) hud.objective.textContent = "Pick " + shelf.item + "  " + shelf.loc + "  (" + shelf.id + ")";
      else if (hands && hands.progress === "carried") hud.objective.textContent = "Scan the item at the packing counter, then print a label.";
      else if (hands && hands.progress === "scanned") hud.objective.textContent = "Print a label at the packing counter.";
      else if (hands && hands.progress === "labeled") hud.objective.textContent = "Load the labeled parcel. Sliding door on the curb side.";
      else {
        const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
        hud.objective.textContent = next ? "Deliver " + next.id + " — " + next.addr + ".  M opens the map." : "Return to Night Depot and clock out.";
      }
    }
    hud.carry.textContent = held ? "Carrying  " + held.item : "";
    if (carryMesh) {
      carryMesh.visible = !!held && !driving;
      if (held) {
        const big = held.id === "LP-1043";
        carryMesh.scale.set(big ? 1.7 : 1, big ? 1.5 : 1, big ? 1.4 : 1);
        carryMesh.material.color.set(big ? 0xc8c2b8 : 0x2d5a3a);
      }
    }
    if (hasClip && clipUp) {
      hud.clip.hidden = false;
      hud.clip.className = clipLarge ? "large" : "";
      hud.clip.innerHTML = clipboardHtml();
    } else hud.clip.hidden = true;

    if (driving) {
      const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
      hud.dash.hidden = false;
      hud.dash.textContent = "F  get out\n" + (next
        ? next.id + "  " + next.addr + "\n" + next.building + "  " + next.unit + "\n" + next.notes
        : "Night Depot\nLoading bay");
    } else hud.dash.hidden = true;
    if (cash > 0 && hud.cash) {
      hud.cash.hidden = false;
      hud.cash.textContent = "Cash   $" + cash + (performance.now() < cashPop ? "    +$" + lastEarn : "");
    } else if (hud.cash) hud.cash.hidden = true;
    if (hud.map) hud.map.hidden = !mapUp;
  }

  function applySettings() {
    document.documentElement.style.setProperty("--text", (16 * textScale) + "px");
    renderer.toneMappingExposure = parseFloat(document.getElementById("bright").value);
  }

  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem("lastparcel-settings") || "{}");
      if (s.sens) sens = s.sens;
      if (s.text) textScale = s.text;
      if (s.bright) document.getElementById("bright").value = s.bright;
      if (s.bob === false) bobEnabled = false;
      if (s.subs === false) subtitles = false;
    } catch (e) { /* keep defaults */ }
    document.getElementById("sens").value = sens;
    document.getElementById("textSize").value = textScale;
    document.getElementById("bob").checked = bobEnabled;
    document.getElementById("subs").checked = subtitles;
    applySettings();
  }

  function saveSettings() {
    sens = parseFloat(document.getElementById("sens").value);
    textScale = parseFloat(document.getElementById("textSize").value);
    bobEnabled = document.getElementById("bob").checked;
    subtitles = document.getElementById("subs").checked;
    localStorage.setItem("lastparcel-settings", JSON.stringify({
      sens: sens, text: textScale, bright: document.getElementById("bright").value, bob: bobEnabled, subs: subtitles
    }));
    applySettings();
  }

  ["textSize", "sens", "bright", "bob", "subs"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", saveSettings);
    document.getElementById(id).addEventListener("change", saveSettings);
  });

  function wireVanUses() {
    use(function () { return vanWorld(-2.2, 0.55, 1); }, function () {
      const o = orderById("LP-1042");
      if (held && held.id === "LP-1042") return "Load LP-1042";
      if (o.state === "loaded") return "Take LP-1042";
      return "Sliding door";
    }, function () {
      if (held && held.id === "LP-1042") loadHeld();
      else if (!held) takeSpecific("LP-1042");
      else loadHeld();
    }, 2.4);
    use(function () { return vanWorld(-2.2, -0.55, 1); }, function () {
      const o = orderById("LP-1043");
      if (held && held.id === "LP-1043") return "Load LP-1043";
      if (o.state === "loaded") return "Take LP-1043";
      return "Sliding door";
    }, function () {
      if (held && held.id === "LP-1043") loadHeld();
      else if (!held) takeSpecific("LP-1043");
      else loadHeld();
    }, 2.4);
  }

  document.getElementById("begin").addEventListener("click", function () {
    if (!nightRolled) {
      nightRolled = true;
      let nights = 0;
      try { nights = parseInt(localStorage.getItem("cdn-nights") || "0", 10) || 0; } catch (err) { nights = 0; }
      rainTonight = nights < 2 || Math.random() < 0.3;
      try { localStorage.setItem("cdn-nights", String(nights + 1)); } catch (err) { /* keep going */ }
    }
    started = true;
    objectiveAt = performance.now() + 8000;
    document.getElementById("start").hidden = true;
    hud.hud.hidden = false;
    ac();
    canvas.requestPointerLock();
    refresh();
  });
  document.getElementById("resume").addEventListener("click", function () {
    paused = false;
    document.getElementById("pause").hidden = true;
    canvas.requestPointerLock();
  });
  document.getElementById("again").addEventListener("click", function () { location.reload(); });

  canvas.addEventListener("click", function () {
    if (started && !paused && !finished) canvas.requestPointerLock();
  });

  document.addEventListener("mousemove", function (e) {
    if (document.pointerLockElement !== canvas || paused) return;
    const s = sens * (clipUp ? 0.45 : 1);
    if (driving) {
      lookYaw = Math.max(-0.9, Math.min(0.9, lookYaw - e.movementX * 0.0022 * s));
      lookPitch = Math.max(-0.45, Math.min(0.4, lookPitch - e.movementY * 0.0022 * s));
    } else {
      player.yaw -= e.movementX * 0.0022 * s;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - e.movementY * 0.0022 * s));
    }
  });

  document.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    if (e.repeat) return;
    if (!started) return;
    if (e.code === "Escape") {
      if (finished) return;
      paused = !paused;
      document.getElementById("pause").hidden = !paused;
      if (paused) document.exitPointerLock();
      e.preventDefault();
    }
    if (paused) return;
    if (e.code === "KeyC") {
      if (!hasClip) say("The clipboard is on the hook by the time clock.");
      else { clipUp = !clipUp; if (!clipUp) clipLarge = false; click(); }
    }
    if (e.code === "KeyM") { mapUp = !mapUp; click(); }
    if (e.code === "Tab") { if (hasClip) { clipUp = true; clipLarge = true; } e.preventDefault(); }
    if (e.code === "KeyE") {
      const u = nearestUse();
      if (u) u.act();
      else if (!driving && vanNear()) say("F gets you in. E on the rear door loads or unloads.");
    }
    if (e.code === "KeyF") enterVan();
    if (e.code === "KeyG") dropHeld();
    if (e.code === "KeyQ") {
      flashlightOn = !flashlightOn;
      camera.userData.flash.intensity = flashlightOn ? 22 : 0;
      if (camera.userData.cone) camera.userData.cone.visible = flashlightOn;
      say(flashlightOn ? "Light's on." : "Light's off.");
    }
  });
  document.addEventListener("keyup", function (e) {
    keys[e.code] = false;
    if (e.code === "Tab") clipLarge = false;
  });

  window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  buildWorld();
  wireVanUses();
  loadSettings();

  let wrongUntil = 0;
  let foot = 0;
  let shelterSaid = false;
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    vanCd = Math.max(0, vanCd - dt);
    const rainTarget = started && rainTonight ? 1 : 0;
    rainAmt += (rainTarget - rainAmt) * Math.min(1, dt * 0.12);
    const indoors = !driving && player.z > 12.4 && player.z < 51 && Math.abs(player.x) < 17.2 && player.y < 6.8;
    if (window.__whFill) window.__whFill.intensity = indoors ? 1.7 : 0.05;
    if (window.__flicker) window.__flicker.intensity = Math.sin(performance.now() / 70) > 0.82 ? 1.2 : 7.5;
    if (rainPoints) {
      const anchor = driving ? van : player;
      rainPoints.position.set(anchor.x, 0, anchor.z);
      rainPoints.visible = rainAmt > 0.04;
      rainPoints.material.opacity = rainAmt * (indoors ? 0.03 : 0.28);
      if (rainAmt > 0.03) {
        const arr = rainPoints.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= dt * (11 + (i % 9));
          if (arr[i + 1] < 0) {
            arr[i + 1] = 14 + Math.random() * 4;
            arr[i] = (Math.random() - 0.5) * 36;
            arr[i + 2] = (Math.random() - 0.5) * 36;
          }
        }
        rainPoints.geometry.attributes.position.needsUpdate = true;
      }
    }
    if (started && rainAmt > 0.25 && rainGain == null) {
      try {
        const ctx = ac();
        const len = ctx.sampleRate;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 420;
        rainGain = ctx.createGain();
        rainGain.gain.value = 0;
        src.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(ctx.destination);
        src.start();
      } catch (err) {
        rainGain = { gain: { value: 0 } };
      }
    }
    if (rainGain && rainGain.gain) rainGain.gain.value = rainAmt * (indoors ? 0.0012 : 0.0045);
    const receipt = scene.getObjectByName("receipt");
    if (receipt && performance.now() < 20000) {
      receipt.position.x = -1.4 + Math.sin(performance.now() / 500) * 0.9;
      receipt.position.z = 2.2 + Math.cos(performance.now() / 700) * 0.4;
      receipt.rotation.y = performance.now() / 400;
    }

    elevators.forEach(function (e) {
      const goal = e.target * e.rise;
      const prev = e.y;
      e.y += Math.sign(goal - e.y) * Math.min(Math.abs(goal - e.y), 1.4 * dt);
      if (e.mesh) e.mesh.position.y = e.y + 1.15;
      if (inElevator() === e) player.y += e.y - prev;
    });

    const shelter = window.__shelter;
    if (shelter) {
      const d = Math.hypot(van.x - 30, van.z + 12.5);
      const aim = d < 18 ? Math.atan2(van.x - 30, van.z + 12.5) : shelter.userData.base;
      const clamped = shelter.userData.base + Math.max(-0.55, Math.min(0.55, aim - shelter.userData.base));
      shelter.rotation.y += (clamped - shelter.rotation.y) * Math.min(1, dt * 1.4);
      if (!shelterSaid && driving && d < 10) {
        shelterSaid = true;
        say("Someone under the shelter watches the van go by. Shoulders still face the road.");
      }
    }

    if (started && !paused && !finished) {
      if (driving) {
        let throttle = 0;
        if (keys.KeyW || keys.ArrowUp) throttle += 1;
        if (keys.KeyS || keys.ArrowDown) throttle -= 1;
        let steer = 0;
        if (keys.KeyA || keys.ArrowLeft) steer += 1;
        if (keys.KeyD || keys.ArrowRight) steer -= 1;
        const brake = keys.ShiftLeft || keys.ShiftRight;
        if (brake) van.speed *= Math.max(0, 1 - 8 * dt);
        else van.speed += throttle * 16 * dt;
        van.speed *= Math.max(0, 1 - 0.8 * dt);
        van.speed = Math.max(-7, Math.min(16, van.speed));
        van.yaw += steer * (0.5 + Math.min(Math.abs(van.speed), 10) / 10) * 1.3 * dt * Math.sign(van.speed || 1);
        const f = fwd(van.yaw);
        const nx = van.x + f.x * van.speed * dt;
        const nz = van.z + f.z * van.speed * dt;
        if (!vanBlocked(nx, nz, van.yaw)) { van.x = nx; van.z = nz; }
        else van.speed *= 0.4;
        const r = right(van.yaw);
        const eye = vanWorld(0.7, -0.35, 1.55);
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(lookPitch, van.yaw + lookYaw, 0, "YXZ");
      } else {
        let mx = 0;
        let mz = 0;
        if (keys.ArrowLeft) player.yaw += 1.6 * dt * sens;
        if (keys.ArrowRight) player.yaw -= 1.6 * dt * sens;
        if (keys.ArrowUp) player.pitch = Math.min(1.2, player.pitch + 1.2 * dt);
        if (keys.ArrowDown) player.pitch = Math.max(-1.2, player.pitch - 1.2 * dt);
        const speed = (keys.ShiftLeft || keys.ShiftRight) && !held ? 5.4 : held ? 3.1 : 3.8;
        const f = fwd(player.yaw);
        const r = right(player.yaw);
        const allow = clipLarge ? 0 : 1;
        if (keys.KeyW) { mx += f.x; mz += f.z; }
        if (keys.KeyS) { mx -= f.x; mz -= f.z; }
        if (keys.KeyA) { mx -= r.x; mz -= r.z; }
        if (keys.KeyD) { mx += r.x; mz += r.z; }
        const mag = Math.hypot(mx, mz);
        moving = mag > 0 && allow;
        if (moving) {
          tryMove((mx / mag) * speed * dt, (mz / mag) * speed * dt);
          if (bobEnabled) {
            bobTime += dt * speed;
            bob = Math.sin(bobTime * 2.2) * 0.07;
            foot -= dt;
            if (foot <= 0) { tone(140, 0.04, "sine", 0.02); foot = held ? 0.55 : 0.42; }
          }
        } else {
          moving = false;
          bob += (0 - bob) * Math.min(1, dt * 8);
        }
        const elev = inElevator();
        if (!elev) {
          const ground = supportAt(player.x, player.z, player.y);
          if (player.y > ground + 0.02) {
            player.vy -= 20 * dt;
            player.y += player.vy * dt;
            if (player.y < ground) { player.y = ground; player.vy = 0; }
          } else { player.y = ground; player.vy = 0; }
        }
        const sway = moving && bobEnabled ? Math.cos(bobTime * 2.2) * 0.035 : 0;
        camera.position.set(player.x + r.x * sway, player.y + 1.62 + bob, player.z + r.z * sway);
        camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
        if (clipUp) camera.fov += (52 - camera.fov) * Math.min(1, dt * 8);
        else camera.fov += (64 - camera.fov) * Math.min(1, dt * 8);
        camera.updateProjectionMatrix();
      }

      swingingDoors.forEach(function (hinge) {
        const target = hinge.userData.open ? hinge.userData.inward * 1.45 : 0;
        hinge.rotation.y += (target - hinge.rotation.y) * Math.min(1, dt * 5);
        const block = hinge.userData.block;
        block.maxy = Math.abs(hinge.rotation.y) > 0.65 ? -2 : block.closedMaxY;
      });
      if (camera.userData.armRoot) {
        camera.userData.armRoot.visible = !driving;
        const swing = moving ? Math.sin(bobTime * 2.1) : Math.sin(performance.now() / 800) * 0.04;
        camera.userData.arms.forEach(function (arm) {
          const side = arm.userData.side;
          arm.rotation.x = swing * 0.7 * side;
          arm.rotation.z = side * -0.08;
        });
      }

      updateCreature(dt);
      if (bothDelivered() && !returnBeat && player.z > 13 && !driving) {
        returnBeat = true;
        thud();
        say("A box somewhere in the back just moved.");
      }
    }

    syncVanMesh();
    const u = !driving && started && !paused ? nearestUse() : null;
    let prompt = "";
    if (driving && started) prompt = "F  get out";
    else if (u) prompt = u.prompt();
    else if (!driving && vanNear() && started) prompt = "F  get in";
    hud.prompt.textContent = prompt;
    hud.prompt.style.display = prompt ? "block" : "none";
    if (subtitles && radioText && performance.now() < radioUntil) hud.radio.textContent = "Dispatch  ·  " + radioText;
    else hud.radio.textContent = "";
    if (started) refresh();
    if (mapUp) drawMap();
    renderer.render(scene, camera);
  }

  frame();
})();
