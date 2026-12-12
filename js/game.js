/* Cursed Delivery Nightshift — overnight route. */
(function () {
  "use strict";

  const canvas = document.getElementById("view");
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.FogExp2(0x0b0d14, 0.0075);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.08, 520);
  camera.rotation.order = "YXZ";
  camera.up.set(0, 1, 0);
  scene.add(camera);

  const solids = [];
  const floors = [{ minx: -80, maxx: 520, minz: -80, maxz: 170, y: 0 }];
  const uses = [];
  const swingingDoors = [];
  const drops = [];

  const player = { x: 0, y: 0, z: 5, yaw: Math.PI, pitch: 0, vy: 0 };
  const van = { x: 18, y: 0, z: 2.4, yaw: 0, speed: 0 };
  let driving = false;
  let lookYaw = 0;
  let lookPitch = 0;
  const orders = CDNS.orders;

  let held = null;
  let hasClip = false;
  let clipUp = false;
  let clipLarge = false;
  let flashlightOn = false;
  let paused = false;
  let started = false;
  let finished = false;
  let returnBeat = false;
  let buzzer = 0;
  let objectiveAt = 0;
  let radioText = "";
  let radioUntil = 0;
  let bob = 0;
  let bobTime = 0;
  let moving = false;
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
  let wrongUntil = 0;

  const lurker = { x: 22, z: 40, y: 0, watch: 0, hiding: false, cool: 0, mesh: null, aisle: 40 };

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
  function thud() { tone(70, 0.22, "sine", 0.07); }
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
    scene.add(mesh);
    if (opt.solid !== false) {
      solids.push({
        minx: x - w / 2, maxx: x + w / 2,
        miny: y - h / 2, maxy: y + h / 2,
        minz: z - d / 2, maxz: z + d / 2
      });
    }
    if (opt.floor) floors.push({ minx: x - w / 2, maxx: x + w / 2, minz: z - d / 2, maxz: z + d / 2, y: y + h / 2 });
    return mesh;
  }

  function block(minx, maxx, miny, maxy, minz, maxz) {
    solids.push({ minx: minx, maxx: maxx, miny: miny, maxy: maxy, minz: minz, maxz: maxz });
  }

  function sign(text, x, y, z, yaw, w, h, bg, fg) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.max(128, Math.floor(512 * (h / Math.max(w, 0.2))));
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
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    const back = new THREE.Mesh(mesh.geometry, mesh.material);
    back.position.set(x, y, z);
    back.rotation.y = yaw + Math.PI;
    scene.add(back);
    return mesh;
  }

  function use(posFn, promptFn, act, near) {
    uses.push({ pos: posFn, prompt: promptFn, act: act, near: near || 2.1 });
  }

  function door(spec) {
    const hinge = new THREE.Group();
    hinge.position.set(spec.x - spec.w / 2, 0, spec.z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.04, spec.h, 0.08), mat(spec.color, 0.72));
    leaf.position.set(spec.w / 2, spec.h / 2, 0);
    hinge.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0xd8c48a, 0.4));
    knob.position.set(spec.w - 0.16, spec.h * 0.48, 0.06);
    hinge.add(knob);
    scene.add(hinge);
    const slab = {
      minx: spec.x - spec.w / 2, maxx: spec.x + spec.w / 2,
      miny: 0, maxy: spec.h, minz: spec.z - 0.08, maxz: spec.z + 0.08, shut: spec.h
    };
    solids.push(slab);
    hinge.userData.block = slab;
    hinge.userData.open = false;
    hinge.userData.inward = spec.inward;
    swingingDoors.push(hinge);
    use(function () { return { x: spec.useX, y: spec.h * 0.45, z: spec.useZ }; }, function () {
      return hinge.userData.open ? spec.shut : spec.open;
    }, function () {
      hinge.userData.open = !hinge.userData.open;
      click();
    }, spec.near || 2.3);
  }

  function fwd(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
  function right(yaw) { return { x: Math.cos(yaw), z: -Math.sin(yaw) }; }
  function vanWorld(fx, rx, y) {
    const f = fwd(van.yaw);
    const r = right(van.yaw);
    return { x: van.x + f.x * fx + r.x * rx, y: y, z: van.z + f.z * fx + r.z * rx };
  }

  function orderById(id) { return orders.filter(function (o) { return o.id === id; })[0]; }
  function allInVan() { return orders.every(function (o) { return o.state === "loaded" || o.state === "delivered"; }); }
  function allDone() { return orders.every(function (o) { return o.state === "delivered"; }); }
  function orderPay(o) { return 8 + (o.qty || 1) * 12; }

  function tryPick(id) {
    const o = orderById(id);
    if (!o) return;
    if (held) { say("Your hands are full."); return; }
    if (o.state !== "shelf") { say("It is not on the shelf."); return; }
    held = o;
    o.state = "carried";
    o.progress = "carried";
    if (o.mesh) o.mesh.visible = false;
    say(o.id + "  ·  " + o.item + ". Scan it at the packing counter.");
    refresh();
  }

  function pack() {
    if (!held) { say("Nothing in your hands."); return; }
    if (held.progress === "carried") {
      held.progress = "scanned";
      beep();
      say("Beep. Match to ticket.");
    } else if (held.progress === "scanned") {
      held.progress = "labeled";
      say("Label printed: " + held.id + "  →  " + held.addr);
    } else say("Already labeled. Load it in the van.");
    refresh();
  }

  function cargoDoor() {
    if (held) {
      if (held.progress !== "labeled") { say("Scan and label it at the packing counter first."); return; }
      held.state = "loaded";
      say(held.id + " loaded.");
      held = null;
      if (allInVan()) say("The sheet is loaded. M is the map. Holt is the first street if you take them in order.");
      refresh();
      return;
    }
    const next = orders.filter(function (o) { return o.state === "loaded"; })[0];
    if (!next) { say("Nothing loaded to take."); return; }
    next.state = "carried";
    held = next;
    say("Took " + next.id + " for " + next.addr + ".");
    refresh();
  }

  function deliver(dest) {
    if (!held) { say("You need the parcel in hand."); return; }
    const match = orders.filter(function (o) { return o.dest === dest; })[0];
    if (!match || held.id !== match.id) {
      say("That door is not on this label.");
      wrongUntil = performance.now() + 4000;
      return;
    }
    if (held.progress !== "labeled") { say("That parcel has no label."); return; }
    if (match.buzzer && buzzer < 2) { say("The buzzer still sticks. Press it twice."); return; }
    lastEarn = orderPay(held);
    cash += lastEarn;
    cashPop = performance.now() + 2400;
    held.state = "delivered";
    held = null;
    say(match.who + " takes " + match.id + ".  +$" + lastEarn);
    if (allDone()) say("Sheet is clear. Back to the depot. Clock out at the time clock.");
    refresh();
  }

  function clockIn() {
    if (!hasClip) {
      hasClip = true;
      click();
      say("Board's yours. Ten stops. Pick, scan, label, load. The map is M.");
      refresh();
      return;
    }
    if (allDone()) { finishShift(); return; }
    say("You still have stops on the board.");
  }

  function finishShift() {
    finished = true;
    paused = true;
    driving = false;
    const done = orders.filter(function (o) { return o.state === "delivered"; }).length;
    document.getElementById("results-body").textContent =
      "Completed  " + done + "\nMissed  " + (orders.length - done) + "\nCash  $" + cash;
    document.getElementById("results").hidden = false;
    say("Hang the clipboard. Leave the keys on the hook.");
  }

  function dropHeld() {
    if (!held || driving) return;
    const o = held;
    held = null;
    o.state = "dropped";
    const mesh = addBox(0.32, 0.18, 0.24, player.x + fwd(player.yaw).x * 0.8, player.y + 0.2, player.z + fwd(player.yaw).z * 0.8, o.color || 0x8a5a42, { solid: false });
    drops.push({ x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, order: o, mesh: mesh });
    refresh();
  }

  const vm = CDNS.buildViewmodel(camera);
  const flash = new THREE.SpotLight(0xfff4d0, 0, 28, 0.55, 0.35, 1);
  flash.position.set(0.16, -0.12, -0.1);
  flash.target.position.set(0, -0.2, -8);
  camera.add(flash);
  camera.add(flash.target);

  function buildVan() {
    const group = new THREE.Group();
    const paint = mat(0x1a2228, 0.4);
    paint.metalness = 0.4;
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.85, 1.9), paint);
    cargo.position.set(-1.15, 1.25, 0);
    group.add(cargo);
    const bulk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 1.7), mat(0x12161a, 0.8));
    bulk.position.set(0.2, 1.2, 0);
    group.add(bulk);
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.75), mat(0x2a241c, 0.9));
    cabFloor.position.set(1.15, 0.5, 0);
    group.add(cabFloor);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.8), paint);
    roof.position.set(1.15, 1.85, 0);
    group.add(roof);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 1.5), mat(0x1a1c1e, 0.55));
    dash.position.set(1.85, 0.95, 0);
    group.add(dash);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 14), mat(0x111111, 0.5));
    wheel.position.set(1.62, 1.12, -0.38);
    wheel.rotation.y = Math.PI / 2;
    group.add(wheel);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9eb4c6, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.7), glassMat);
    wind.position.set(2.02, 1.45, 0);
    wind.rotation.y = Math.PI / 2;
    group.add(wind);
    [-0.9, 0.9].forEach(function (z) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.06), paint);
      side.position.set(1.1, 0.85, z);
      group.add(side);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), glassMat);
      win.position.set(1.15, 1.4, z);
      group.add(win);
    });
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 1.75), paint);
    hood.position.set(2.15, 0.72, 0);
    group.add(hood);
    [[0.55, 0xfff2cc], [-0.55, 0xfff2cc]].forEach(function (h) {
      const lampM = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: h[1] }));
      lampM.position.set(2.5, 0.7, h[0]);
      group.add(lampM);
    });
    const wgeo = new THREE.CylinderGeometry(0.34, 0.34, 0.18, 12);
    const tire = mat(0x141414, 0.9);
    [[1.55, 0.95], [1.55, -0.95], [-1.7, 0.95], [-1.7, -0.95]].forEach(function (w) {
      const m = new THREE.Mesh(wgeo, tire);
      m.rotation.x = Math.PI / 2;
      m.position.set(w[0], 0.34, w[1]);
      group.add(m);
    });
    scene.add(group);
    const headL = new THREE.SpotLight(0xfff4dc, 0.4, 36, 0.5, 0.4, 1);
    const headR = new THREE.SpotLight(0xfff4dc, 0.4, 36, 0.5, 0.4, 1);
    headL.position.set(2.4, 0.7, 0.5);
    headR.position.set(2.4, 0.7, -0.5);
    headL.target.position.set(16, 0.4, 0.5);
    headR.target.position.set(16, 0.4, -0.5);
    group.add(headL);
    group.add(headR);
    group.add(headL.target);
    group.add(headR.target);
    return { group: group, headL: headL, headR: headR };
  }

  const vanView = buildVan();

  function syncVan() {
    vanView.group.position.set(van.x, 0, van.z);
    vanView.group.rotation.y = van.yaw + Math.PI / 2;
    const on = driving ? 8 : 0.35;
    vanView.headL.intensity = on;
    vanView.headR.intensity = on;
  }

  function buildRain() {
    const n = 500;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 28;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xb7c3d0, size: 0.03, transparent: true, opacity: 0, depthWrite: false }));
    rainPoints.frustumCulled = false;
    scene.add(rainPoints);
  }

  function buildLights() {
    scene.add(new THREE.AmbientLight(0x8ea0c0, 0.42));
    scene.add(new THREE.HemisphereLight(0x243656, 0x1a140e, 0.55));
    const moon = new THREE.DirectionalLight(0xb7c8e6, 0.55);
    moon.position.set(-40, 60, -20);
    scene.add(moon);
    const bay = new THREE.SpotLight(0xffe8c4, 36, 46, 1.0, 0.45, 1);
    bay.position.set(0, 7, 10);
    bay.target.position.set(0, 0, 4);
    scene.add(bay);
    scene.add(bay.target);
  }

  lurker.mesh = CDNS.buildLurker();
  scene.add(lurker.mesh);

  const api = {
    scene: scene,
    addBox: addBox,
    block: block,
    sign: sign,
    use: use,
    door: door,
    mat: mat,
    tryPick: tryPick,
    pack: pack,
    deliver: deliver,
    clockIn: clockIn,
    click: click,
    say: say,
    held: function () { return held; },
    hasClip: function () { return hasClip; },
    allDone: allDone,
    player: function () { return player; }
  };

  buildLights();
  addBox(30, 1.6, 0.12, -20, 0.8, -2, 0x3d4650);
  addBox(18, 1.6, 0.12, 40, 0.8, -2, 0x3d4650);
  CDNS.buildWarehouse(api);
  CDNS.buildCity(api);
  buildRain();
  use(function () { return { x: 110.2, y: 1.4, z: -21.6 }; }, function () {
    return buzzer >= 2 ? "Buzzer" : "Buzzer — press twice";
  }, function () {
    buzzer += 1;
    click();
    say(buzzer === 1 ? "It sticks." : "Second press. The lock lets go.");
  }, 1.8);
  use(function () { return vanWorld(-2.3, 0.2, 1); }, function () {
    if (held) return "Load parcel";
    return "Cargo door";
  }, cargoDoor, 2.6);

  function inDepot(p) {
    return p.z > 18.4 && p.z < 149 && Math.abs(p.x) < 49.5 && p.y < 8.5;
  }

  function pointBlocked(x, y, z, rad) {
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (x + rad > s.minx && x - rad < s.maxx && z + rad > s.minz && z - rad < s.maxz && y + 1.55 > s.miny && y + 0.2 < s.maxy) return s;
    }
    return null;
  }

  function supportAt(x, z, feet) {
    let best = 0;
    for (let i = 0; i < floors.length; i++) {
      const f = floors[i];
      if (x > f.minx && x < f.maxx && z > f.minz && z < f.maxz && f.y <= feet + 0.55) best = Math.max(best, f.y);
    }
    CDNS.lifts.forEach(function (e) {
      if (Math.abs(x - e.x) < 0.75 && Math.abs(z - e.z) < 0.7) best = e.y;
    });
    return best;
  }

  function inLift() {
    for (let i = 0; i < CDNS.lifts.length; i++) {
      const e = CDNS.lifts[i];
      if (Math.abs(player.x - e.x) < 0.7 && Math.abs(player.z - e.z) < 0.65 && Math.abs(player.y - e.y) < 1.4) return e;
    }
    return null;
  }

  function tryMove(dx, dz) {
    const nx = player.x + dx;
    if (!pointBlocked(nx, player.y, player.z, 0.32)) player.x = nx;
    const nz = player.z + dz;
    if (!pointBlocked(player.x, player.y, nz, 0.32)) player.z = nz;
  }

  function vanBlocked(x, z, yaw) {
    const f = fwd(yaw);
    const r = right(yaw);
    const samples = [[2.1, 0.8], [2.1, -0.8], [-2.1, 0.8], [-2.1, -0.8]];
    for (let i = 0; i < samples.length; i++) {
      const wx = x + f.x * samples[i][0] + r.x * samples[i][1];
      const wz = z + f.z * samples[i][0] + r.z * samples[i][1];
      if (pointBlocked(wx, 0.2, wz, 0.25)) return true;
    }
    return false;
  }

  function los(x1, z1, x2, z2) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(1, Math.ceil(dist / 0.6));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (CDNS.rackBlocks(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t)) return false;
    }
    return true;
  }

  function updateLurker(dt) {
    const mesh = lurker.mesh;
    if (!mesh) return;
    const inside = inDepot(player) && !driving;
    if (!inside) { mesh.visible = false; return; }
    lurker.cool -= dt;
    const aisleZ = 37 + (Math.floor(lurker.x / 30) % 6) * 6.1;
    lurker.aisle += (aisleZ - lurker.aisle) * Math.min(1, dt);
    const goalX = Math.sin(performance.now() / 2400) * 28;
    lurker.x += Math.max(-1, Math.min(1, goalX - lurker.x)) * 1.7 * dt;
    const dx = lurker.x - player.x;
    const dz = lurker.aisle - player.z;
    const dist = Math.hypot(dx, dz);
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const dot = dist > 0.01 ? ((lurker.x - camera.position.x) * dir.x + (1.4 - camera.position.y) * dir.y + (lurker.aisle - camera.position.z) * dir.z) / dist : 0;
    const seen = dot > 0.42 && dist < 26 && los(player.x, player.z, lurker.x, lurker.aisle);
    if (seen) lurker.watch += dt;
    else lurker.watch = Math.max(0, lurker.watch - dt * 0.8);
    lurker.hiding = lurker.watch > 0.85;
    const cover = lurker.hiding ? -1.35 : 0;
    lurker.z += ((lurker.aisle + cover) - lurker.z) * Math.min(1, dt * 3);
    const show = los(player.x, player.z, lurker.x, lurker.z) && dist < 24;
    mesh.visible = show;
    mesh.position.set(lurker.x, 0, lurker.z);
    mesh.rotation.y = Math.atan2(player.x - lurker.x, player.z - lurker.z);
    const arms = mesh.userData.arms || [];
    arms.forEach(function (a, i) { a.rotation.x = Math.sin(performance.now() / 500 + i) * 0.08; });
    if (show && !lurker.hiding && dist < 1.25 && lurker.cool <= 0) {
      player.x = 2;
      player.y = 0;
      player.z = 6;
      player.yaw = Math.PI;
      lurker.x = 30;
      lurker.z = 70;
      lurker.cool = 6;
      lurker.watch = 0;
      thud();
      say("You come to by the loading bay. The board still has your stops.");
    } else if (show && !returnBeat && dist < 12 && lurker.watch > 0.3) {
      returnBeat = true;
      say("Something at the end of the aisle stepped behind the rack.");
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
      if (dot < 0.12) continue;
      const label = u.prompt();
      if (!label) continue;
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

  function vanNear() { return Math.hypot(player.x - van.x, player.z - van.z) < 4.6; }

  function enterVan() {
    if (vanCd > 0) return;
    vanCd = 0.5;
    if (driving) {
      driving = false;
      const r = right(van.yaw);
      const f = fwd(van.yaw);
      const spots = [[-2.6, 0.4], [2.6, 0.4], [0.2, -3.1], [0.2, 3.1]];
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
        player.x = van.x - r.x * 2.6;
        player.z = van.z - r.z * 2.6;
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
    if (!vanNear()) { say("The van is on the lot, nose toward the street."); return; }
    driving = true;
    lookYaw = 0;
    lookPitch = -0.08;
    say("Driver's seat. The street is ahead. F gets you out. M is the map.");
    refresh();
  }

  function mark(o) {
    if (o.state === "delivered") return "[x] delivered";
    if (o.state === "loaded") return "[x] loaded";
    if (o.progress === "labeled") return "[x] labeled";
    if (o.state === "carried" || o.state === "dropped") return "[x] picked";
    return "[ ] pick";
  }

  function clipboardHtml() {
    let body = "<div class=\"paper\"><div class=\"clip-top\"></div><h3>CURSED DELIVERY · NIGHT SHIFT</h3>";
    orders.forEach(function (o) {
      body += "<div class=\"order\"><strong>" + o.id + "</strong> · " + o.item + " · x" + o.qty +
        "<br>" + (o.loc || "On the shelf") + "<br><span class=\"mark\">" + mark(o) + "</span><br>TO: " +
        o.who + "<br>" + o.addr + " · " + o.building + " · Fl." + o.floor + " · " + o.unit +
        "<br><span class=\"muted\">" + o.notes + "</span></div>";
    });
    body += "</div>";
    return body;
  }

  function nextStop() {
    if (!hasClip || allDone() || !allInVan()) return { id: "depot", x: 0, z: 12, label: "Depot" };
    const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
    const b = CDNS.buildings.filter(function (x) { return next && x.name === next.building; })[0];
    if (!b) return { id: "depot", x: 0, z: 12, label: "Depot" };
    return { id: b.id, x: b.x, z: b.z + 8, label: next.addr };
  }

  function drawMap() {
    const c = hud.map;
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = "#10141a";
    ctx.fillRect(0, 0, w, h);
    function P(x, z) {
      return [((x + 30) / 480) * (w - 28) + 14, h - 16 - ((z + 55) / 210) * (h - 30)];
    }
    ctx.strokeStyle = "#3c4450";
    ctx.lineWidth = 7;
    ctx.beginPath();
    const a = P(0, -10);
    const b = P(460, -10);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    const goal = nextStop();
    const who = driving ? van : player;
    const you = P(who.x, who.z);
    const marks = [{ id: "depot", x: 0, z: 20, label: "Depot" }, { id: "gas", x: 62, z: -28, label: "Fuel" }];
    CDNS.buildings.forEach(function (b) { marks.push({ id: b.id, x: b.x, z: b.z, label: b.street }); });
    const g = P(goal.x, goal.z);
    ctx.strokeStyle = "rgba(230,197,106,0.85)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(you[0], you[1]);
    ctx.lineTo(g[0], g[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    marks.forEach(function (m) {
      const p = P(m.x, m.z);
      ctx.fillStyle = m.label === goal.label || m.id === goal.id ? "#e6c56a" : "#d5cbb8";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#efe6d4";
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText(m.label, p[0] + 6, p[1] + 3);
    });
    ctx.fillStyle = "#8ec8ff";
    ctx.beginPath();
    ctx.arc(you[0], you[1], 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function refresh() {
    const now = performance.now();
    if (now < wrongUntil) hud.objective.textContent = "Wrong door. Check the label.";
    else if (!hasClip) hud.objective.textContent = "Clock in at the time clock. The clipboard is beside it.";
    else if (allDone()) hud.objective.textContent = "Return to Night Depot and clock out.";
    else {
      const shelf = orders.filter(function (o) { return o.state === "shelf" || o.state === "dropped"; })[0];
      if (shelf) hud.objective.textContent = "Pick " + shelf.item + "  ·  " + (shelf.loc || "the shelves") + "  (" + shelf.id + ")";
      else if (held && held.progress === "carried") hud.objective.textContent = "Scan " + held.id + " at the packing counter.";
      else if (held && held.progress === "scanned") hud.objective.textContent = "Print the label, then load the van.";
      else if (held && held.progress === "labeled" && held.state === "carried") hud.objective.textContent = "Load " + held.id + " in the van. Cargo door on the side.";
      else {
        const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
        hud.objective.textContent = next ? "Deliver " + next.id + " — " + next.addr + "  ·  M map" : "Clock out.";
      }
    }
    hud.carry.textContent = held ? "Carrying  " + held.item : "";
    if (vm) {
      vm.parcel.material.color.set((held && held.color) || 0x8a5a42);
      const q = held ? held.qty : 1;
      vm.parcel.scale.set(0.8 + q * 0.12, 0.7 + Math.min(q, 4) * 0.08, 0.9);
    }
    if (hasClip && clipUp) {
      hud.clip.hidden = false;
      hud.clip.className = clipLarge ? "large" : "";
      hud.clip.innerHTML = clipboardHtml();
    } else hud.clip.hidden = true;
    if (driving) {
      const next = orders.filter(function (o) { return o.state !== "delivered"; })[0];
      hud.dash.hidden = false;
      hud.dash.textContent = "F  get out\n" + (next ? next.id + "  " + next.addr + "\n" + next.unit : "Night Depot");
    } else hud.dash.hidden = true;
    if (cash > 0 && hud.cash) {
      hud.cash.hidden = false;
      hud.cash.textContent = "Cash   $" + cash + (now < cashPop ? "    +$" + lastEarn : "");
    } else if (hud.cash) hud.cash.hidden = true;
    if (hud.map) hud.map.hidden = !mapUp;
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
    objectiveAt = performance.now() + 4000;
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
    if (started && !paused && !finished && document.pointerLockElement !== canvas) canvas.requestPointerLock();
  });
  document.addEventListener("mousemove", function (e) {
    if (document.pointerLockElement !== canvas || paused) return;
    const s = sens * (clipUp ? 0.45 : 1);
    if (driving) {
      lookYaw = Math.max(-1.1, Math.min(1.1, lookYaw - e.movementX * 0.0022 * s));
      lookPitch = Math.max(-0.55, Math.min(0.45, lookPitch - e.movementY * 0.0022 * s));
    } else {
      player.yaw -= e.movementX * 0.0022 * s;
      player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - e.movementY * 0.0022 * s));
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
      else if (!driving && vanNear()) say("F gets you in. E on the cargo door loads or unloads.");
    }
    if (e.code === "KeyF") enterVan();
    if (e.code === "KeyG") dropHeld();
    if (e.code === "KeyQ") {
      flashlightOn = !flashlightOn;
      flash.intensity = flashlightOn ? 18 : 0;
      say(flashlightOn ? "Light's on." : "Light's off.");
    }
    if (e.code === "KeyB") {
      const nearHolt = Math.hypot(player.x - 108, player.z + 24) < 8;
      if (nearHolt) {
        buzzer += 1;
        click();
        say(buzzer === 1 ? "It sticks." : "Second press. The lock lets go.");
      }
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

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    vanCd = Math.max(0, vanCd - dt);
    const rainTarget = started && rainTonight ? 1 : 0;
    rainAmt += (rainTarget - rainAmt) * Math.min(1, dt * 0.12);
    const indoors = inDepot(player) || player.y > 2.2;
    if (CDNS.depotFill) CDNS.depotFill.intensity = inDepot(player) ? 1.15 : 0.05;
    if (CDNS.gasFlicker) CDNS.gasFlicker.intensity = Math.sin(performance.now() / 90) > 0.65 ? 0.15 : 1.5;
    if (rainPoints) {
      const anchor = driving ? van : player;
      rainPoints.position.set(anchor.x, 0, anchor.z);
      rainPoints.visible = rainAmt > 0.04 && !indoors;
      rainPoints.material.opacity = rainAmt * 0.28;
      if (rainAmt > 0.03) {
        const arr = rainPoints.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= dt * (10 + (i % 7));
          if (arr[i + 1] < 0) {
            arr[i + 1] = 12;
            arr[i] = (Math.random() - 0.5) * 28;
            arr[i + 2] = (Math.random() - 0.5) * 28;
          }
        }
        rainPoints.geometry.attributes.position.needsUpdate = true;
      }
    }
    if (started && rainAmt > 0.3 && rainGain == null) {
      try {
        const ctx = ac();
        const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 380;
        rainGain = ctx.createGain();
        rainGain.gain.value = 0;
        src.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(ctx.destination);
        src.start();
      } catch (err) { rainGain = { gain: { value: 0 } }; }
    }
    if (rainGain && rainGain.gain) rainGain.gain.value = rainAmt * (indoors ? 0.0008 : 0.0035);

    CDNS.lifts.forEach(function (e) {
      const goal = e.target * e.rise;
      const prev = e.y;
      e.y += Math.sign(goal - e.y) * Math.min(Math.abs(goal - e.y), 1.6 * dt);
      if (e.mesh) e.mesh.position.y = e.y;
      if (inLift() === e) player.y += e.y - prev;
    });
    CDNS.tickPeople(CDNS.people, performance.now() / 1000);

    if (started && !paused && !finished) {
      if (driving) {
        let throttle = 0;
        if (keys.KeyW || keys.ArrowUp) throttle += 1;
        if (keys.KeyS || keys.ArrowDown) throttle -= 1;
        let steer = 0;
        if (keys.KeyA || keys.ArrowLeft) steer += 1;
        if (keys.KeyD || keys.ArrowRight) steer -= 1;
        if (keys.ShiftLeft || keys.ShiftRight) van.speed *= Math.max(0, 1 - 8 * dt);
        else van.speed += throttle * 14 * dt;
        van.speed *= Math.max(0, 1 - 0.7 * dt);
        van.speed = Math.max(-6, Math.min(18, van.speed));
        van.yaw += steer * (0.45 + Math.min(Math.abs(van.speed), 10) / 12) * 1.15 * dt * Math.sign(van.speed || 1);
        const f = fwd(van.yaw);
        const nx = van.x + f.x * van.speed * dt;
        const nz = van.z + f.z * van.speed * dt;
        if (!vanBlocked(nx, nz, van.yaw)) { van.x = nx; van.z = nz; }
        else van.speed *= 0.35;
        const eye = vanWorld(1.35, -0.36, 1.48);
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(lookPitch, van.yaw + lookYaw, 0, "YXZ");
        vm.root.visible = false;
      } else {
        vm.root.visible = true;
        let mx = 0;
        let mz = 0;
        if (keys.ArrowLeft) player.yaw += 1.6 * dt * sens;
        if (keys.ArrowRight) player.yaw -= 1.6 * dt * sens;
        if (keys.ArrowUp) player.pitch = Math.min(1.15, player.pitch + 1.1 * dt);
        if (keys.ArrowDown) player.pitch = Math.max(-1.15, player.pitch - 1.1 * dt);
        const speed = (keys.ShiftLeft || keys.ShiftRight) && !held ? 5.2 : held ? 3.2 : 3.7;
        const f = fwd(player.yaw);
        const r = right(player.yaw);
        if (keys.KeyW) { mx += f.x; mz += f.z; }
        if (keys.KeyS) { mx -= f.x; mz -= f.z; }
        if (keys.KeyA) { mx -= r.x; mz -= r.z; }
        if (keys.KeyD) { mx += r.x; mz += r.z; }
        const mag = Math.hypot(mx, mz);
        moving = mag > 0 && !clipLarge;
        if (moving) {
          tryMove((mx / mag) * speed * dt, (mz / mag) * speed * dt);
          if (bobEnabled) {
            bobTime += dt * speed;
            bob = Math.sin(bobTime * 2.15) * 0.055;
            if (Math.sin(bobTime * 2.15) > 0.95) tone(120, 0.03, "sine", 0.012);
          }
        } else bob += (0 - bob) * Math.min(1, dt * 8);
        const ride = inLift();
        if (!ride) {
          const ground = supportAt(player.x, player.z, player.y);
          if (player.y > ground + 0.04) {
            player.vy -= 18 * dt;
            player.y += player.vy * dt;
            if (player.y < ground) { player.y = ground; player.vy = 0; }
          } else { player.y = ground; player.vy = 0; }
        }
        const sway = moving && bobEnabled ? Math.cos(bobTime * 2.15) * 0.02 : 0;
        camera.position.set(player.x + r.x * sway, player.y + 1.62 + bob, player.z + r.z * sway);
        camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
        CDNS.updateViewmodel(vm, moving, !!held && held.state === "carried", bobTime, dt);
      }
      swingingDoors.forEach(function (hinge) {
        const target = hinge.userData.open ? hinge.userData.inward * 1.45 : 0;
        hinge.rotation.y += (target - hinge.rotation.y) * Math.min(1, dt * 5);
        const slab = hinge.userData.block;
        slab.maxy = Math.abs(hinge.rotation.y) > 0.7 ? -2 : slab.shut;
      });
      updateLurker(dt);
    }
    syncVan();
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
    const fovGoal = clipUp ? 56 : (driving ? 62 : 68);
    camera.fov += (fovGoal - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  frame();
})();
