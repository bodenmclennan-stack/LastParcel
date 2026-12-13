/* Cursed Delivery Nightshift — overnight route. */
(function () {
  "use strict";

  const canvas = document.getElementById("view");
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);
  scene.fog = new THREE.FogExp2(0x05060a, 0.011);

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
  let vanLean = 0;
  let vanKick = 0;
  let vanBobT = 0;
  let vanPrev = 0;
  let vanAudio = null;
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

  const lurker = {
    x: 38, z: 94.7, cool: 0, mesh: null, mode: "walk", spawned: false, path: [],
    pause: 0, phase: 0, unseen: 0, speed: 0, spotT: 0, lostT: 0, searchT: 0, loseT: 0, lastX: 0, lastZ: 0
  };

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
  function updateEngine(speed, on) {
    if (!started) return;
    const ctx = ac();
    if (!vanAudio) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < len; i++) {
        brown = (brown + 0.02 * (Math.random() * 2 - 1)) * 0.98;
        data[i] = brown * 3.2;
      }
      const rumble = ctx.createBufferSource();
      rumble.buffer = buf;
      rumble.loop = true;
      const hum = ctx.createOscillator();
      hum.type = "sine";
      hum.frequency.value = 58;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 90;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      rumble.connect(filter);
      hum.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      rumble.start();
      hum.start();
      vanAudio = { hum: hum, filter: filter, gain: gain };
    }
    const t = ctx.currentTime;
    const spd = Math.abs(speed);
    vanAudio.hum.frequency.setTargetAtTime(52 + spd * 2.4, t, 0.18);
    vanAudio.filter.frequency.setTargetAtTime(78 + spd * 6, t, 0.15);
    vanAudio.gain.gain.setTargetAtTime(on ? 0.012 + Math.min(0.028, spd * 0.0016) : 0, t, 0.12);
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
    const slab = { minx: minx, maxx: maxx, miny: miny, maxy: maxy, minz: minz, maxz: maxz };
    solids.push(slab);
    return slab;
  }

  function garage(spec) {
    const group = new THREE.Group();
    group.position.set(spec.x, 0, spec.z);
    const n = 7;
    const ph = spec.h / n;
    const panels = [];
    const ribMat = mat(0x6e5840, 0.62);
    ribMat.metalness = 0.25;
    for (let i = 0; i < n; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(spec.w, ph - 0.035, 0.07), ribMat);
      panel.position.y = i * ph + ph / 2;
      group.add(panel);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.025, 0.09), mat(0x3a3028, 0.5));
      rib.position.y = ph - 0.03;
      panel.add(rib);
      panels.push(panel);
    }
    scene.add(group);
    const slab = block(spec.x - spec.w / 2, spec.x + spec.w / 2, 0, spec.h, spec.z - 0.08, spec.z + 0.08);
    const door = { panels: panels, h: spec.h, open: false, amt: 0, slab: slab };
    CDNS.garages = CDNS.garages || [];
    CDNS.garages.push(door);
    use(function () { return { x: spec.x, y: 1.4, z: spec.z - 1.6 }; }, function () {
      return door.open ? "Close bay door" : "Open bay door";
    }, function () {
      door.open = !door.open;
      click();
      say(door.open ? "The bay door rolls up." : "The bay door comes down.");
    }, 3.2);
    use(function () { return { x: spec.x, y: 1.4, z: spec.z + 1.6 }; }, function () {
      return door.open ? "Close bay door" : "Open bay door";
    }, function () {
      door.open = !door.open;
      click();
    }, 3.2);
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

  function use(posFn, promptFn, act, near, aim) {
    uses.push({ pos: posFn, prompt: promptFn, act: act, near: near || 2.1, aim: !!aim });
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

  function takeStock(item) {
    if (!item || item.taken) return;
    while (item.above && !item.above.taken) item = item.above;
    if (held) { say("Your hands are full."); return; }
    const order = item.orderId ? orderById(item.orderId) : null;
    const claim = order && order.state === "shelf";
    item.taken = true;
    if (CDNS.hideStock) CDNS.hideStock(item);
    if (claim) {
      held = order;
      order.state = "carried";
      order.progress = "carried";
      order.color = item.color;
      order.map = item.map;
      order.bw = item.sx;
      order.bh = item.sy;
      order.bd = item.sz;
      say(order.id + "  ·  " + order.item + ". Scan it at the packing counter.");
      refresh();
      return;
    }
    held = {
      loose: true,
      id: "EXTRA",
      item: item.name,
      brand: item.brand,
      qty: 1,
      color: item.color,
      map: item.map,
      src: item,
      state: "carried",
      progress: "carried"
    };
    say(item.brand + " " + item.name + ". Not on tonight's board. Q puts it back.");
    refresh();
  }

  function boardOrder() {
    const packing = orders.filter(function (o) {
      return o.state !== "delivered" && o.state !== "loaded" && o.progress !== "labeled";
    })[0];
    if (packing) return packing;
    return orders.filter(function (o) { return o.state !== "delivered"; })[0] || null;
  }

  function pack() {
    if (!held) { say("Nothing in your hands."); return; }
    if (held.loose) { say("That one is not on the sheet. Put it back."); return; }
    const need = boardOrder();
    if (!need || held.id !== need.id) {
      say("The board wants " + (need ? need.item : "nothing else") + ". This one does not scan.");
      return;
    }
    if (held.progress === "carried") {
      held.progress = "scanned";
      beep();
      say("Beep. " + held.item + " is checked off.");
    } else if (held.progress === "scanned") {
      held.progress = "labeled";
      say("Label printed: " + held.id + "  →  " + held.addr + ". It is marked on the map.");
    } else say("Already labeled. Load it in the van.");
    refresh();
  }

  function cargoDoor() {
    if (held) {
      if (held.loose) { say("That one is not on the sheet."); return; }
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
    const match = orders.filter(function (o) { return o.dest === dest; })[0];
    if (!held) { say("You need the parcel in hand."); return false; }
    if (held.loose) { say((match ? match.who : "They") + ": \"I didn't order that.\""); return false; }
    if (!match || held.id !== match.id) {
      say((match ? match.who + ": \"That's not mine. Check the label.\"" : "That door is not on this label."));
      wrongUntil = performance.now() + 4000;
      return false;
    }
    if (held.progress !== "labeled") { say("That parcel has no label."); return false; }
    if (match.buzzer && buzzer < 2) { say("The street door buzzer still sticks. Press it twice."); return false; }
    lastEarn = orderPay(held);
    cash += lastEarn;
    cashPop = performance.now() + 2400;
    held.state = "delivered";
    held = null;
    say(match.who + " signs for " + match.id + ". \"Thanks. Get home safe.\"  +$" + lastEarn);
    if (allDone()) say("Sheet is clear. Back to the depot. Hang the clipboard beside the bay door.");
    refresh();
    return true;
  }

  function clockIn() {
    if (!hasClip) {
      hasClip = true;
      if (CDNS.wallClip) CDNS.wallClip.visible = false;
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

  const settling = [];

  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  function dropHeld() {
    if (!held || driving) return;
    if (held.loose) {
      if (held.src && CDNS.showStock) CDNS.showStock(held.src);
      held = null;
      say("Back on the shelf.");
      refresh();
      return;
    }
    const o = held;
    held = null;
    o.state = "dropped";
    const w = o.bw || 0.56;
    const h = o.bh || 0.46;
    const d = o.bd || 0.95;
    const f = fwd(player.yaw);
    const x1 = player.x + f.x * 1.15;
    const z1 = player.z + f.z * 1.15;
    const x0 = player.x + f.x * 0.55;
    const z0 = player.z + f.z * 0.55;
    const ground = supportAt(x1, z1, player.y);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ map: o.map || null, color: o.map ? 0xffffff : (o.color || 0xb48a58), roughness: 0.88 })
    );
    mesh.position.set(x0, player.y + 1.05, z0);
    mesh.rotation.y = player.yaw;
    scene.add(mesh);
    const rec = { x: x0, y: player.y + 1.05, z: z0, order: o, mesh: mesh };
    drops.push(rec);
    settling.push({
      mesh: mesh, rec: rec,
      x0: x0, z0: z0, x1: x1, z1: z1,
      y0: player.y + 1.05, y1: ground + h / 2 + 0.01,
      yaw: player.yaw, t: 0
    });
    refresh();
  }

  function tickDrops(dt) {
    for (let i = settling.length - 1; i >= 0; i--) {
      const s = settling[i];
      if (!s.mesh.parent) { settling.splice(i, 1); continue; }
      s.t += dt / 0.72;
      const e = ease(Math.min(1, s.t));
      s.mesh.position.set(
        s.x0 + (s.x1 - s.x0) * e,
        s.y0 + (s.y1 - s.y0) * e,
        s.z0 + (s.z1 - s.z0) * e
      );
      s.mesh.rotation.x = 0.28 * (1 - e);
      s.mesh.rotation.y = s.yaw;
      s.mesh.rotation.z = 0.12 * (1 - e);
      s.rec.x = s.mesh.position.x;
      s.rec.y = s.mesh.position.y;
      s.rec.z = s.mesh.position.z;
      if (s.t >= 1) {
        s.mesh.position.set(s.x1, s.y1, s.z1);
        s.mesh.rotation.set(0, s.yaw, 0);
        s.rec.x = s.x1;
        s.rec.y = s.y1;
        s.rec.z = s.z1;
        settling.splice(i, 1);
        thud();
      }
    }
  }

  function shiftCam(step) {
    const tv = CDNS.cctv;
    if (!tv || !tv.open) return;
    tv.index = (tv.index + step + tv.cams.length) % tv.cams.length;
    tv.dirty = true;
    const name = document.getElementById("cam-name");
    if (name) name.textContent = tv.names[tv.index];
  }

  const camPrev = document.getElementById("cam-prev");
  const camNext = document.getElementById("cam-next");
  if (camPrev) camPrev.addEventListener("click", function (e) { e.stopPropagation(); shiftCam(-1); });
  if (camNext) camNext.addEventListener("click", function (e) { e.stopPropagation(); shiftCam(1); });

  function syncCams() {
    const tv = CDNS.cctv;
    const el = document.getElementById("cams");
    if (!tv || !el) return;
    if (tv.open) {
      const dx = player.x - 18;
      const dz = player.z - 19;
      if (paused || driving || dx * dx + dz * dz > 8 * 8) { tv.open = false; clearKeys(); }
    }
    el.hidden = !tv.open;
    if (tv.screen) tv.screen.visible = !!tv.open;
    if (tv.open) {
      const name = document.getElementById("cam-name");
      if (name) name.textContent = tv.names[tv.index];
    }
  }

  function renderCctv() {
    const tv = CDNS.cctv;
    if (!started || paused || !tv || tv.dead || !tv.open || !tv.dirty || !tv.cams || !tv.cams.length) return;
    const dx = player.x - 18;
    const dz = player.z - 19;
    if (dx * dx + dz * dz > 7 * 7) return;
    tv.dirty = false;
    const prev = renderer.getRenderTarget();
    const size = new THREE.Vector2();
    renderer.getDrawingBufferSize(size);
    try {
      if (tv.screen) tv.screen.visible = false;
      const feed = tv.cams[tv.index];
      budgetLights(feed.position.x, feed.position.y, feed.position.z);
      renderer.setRenderTarget(tv.target);
      renderer.render(scene, feed);
      renderer.setRenderTarget(prev);
      renderer.setViewport(0, 0, size.x, size.y);
      if (tv.screen) tv.screen.visible = true;
      budgetLights(camera.position.x, camera.position.y, camera.position.z);
    } catch (err) {
      tv.dead = true;
      renderer.setRenderTarget(prev);
      renderer.setViewport(0, 0, size.x, size.y);
      if (tv.screen) tv.screen.visible = true;
      budgetLights(camera.position.x, camera.position.y, camera.position.z);
    }
  }

  const vm = CDNS.buildViewmodel(camera);
  const flash = new THREE.SpotLight(0xfff4d0, 0, 28, 0.55, 0.35, 1);
  flash.position.set(0.16, -0.12, -0.1);
  flash.target.position.set(0, -0.2, -8);
  camera.add(flash);
  camera.add(flash.target);

  function vanTex(draw) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    draw(c.getContext("2d"));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function buildVan() {
    const group = new THREE.Group();
    const paintMap = vanTex(function (g) {
      g.fillStyle = "#4a5c68";
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "#3a4a54";
      for (let y = 0; y < 512; y += 4) g.fillRect(0, y, 512, 1);
      g.strokeStyle = "rgba(0,0,0,0.55)";
      g.lineWidth = 4;
      [70, 150, 250, 340, 430].forEach(function (x) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, 512);
        g.stroke();
      });
      g.strokeStyle = "rgba(210,220,226,0.18)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 300);
      g.lineTo(512, 300);
      g.stroke();
      g.fillStyle = "rgba(20,16,12,0.35)";
      g.fillRect(0, 430, 512, 82);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = "rgba(180,190,196," + (0.05 + Math.random() * 0.12) + ")";
        g.beginPath();
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        g.moveTo(x, y);
        g.lineTo(x + 30 + Math.random() * 50, y + (Math.random() - 0.5) * 8);
        g.stroke();
      }
    });
    const paint = new THREE.MeshStandardMaterial({ map: paintMap, emissiveMap: paintMap, emissive: 0xffffff, emissiveIntensity: 0.55, color: 0xffffff, roughness: 0.48, metalness: 0.28 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x12161a, roughness: 0.35, metalness: 0.7 });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.85, 1.9), paint);
    cargo.position.set(-1.15, 1.25, 0);
    group.add(cargo);
    [[-0.55, 0.9], [-0.55, -0.9], [-1.7, 0.9], [-1.7, -0.9]].forEach(function (p) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.7, 0.025), trim);
      seam.position.set(p[0], 1.25, p[1]);
      group.add(seam);
    });
    const bulk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 1.7), mat(0x12161a, 0.8));
    bulk.position.set(0.2, 1.2, 0);
    group.add(bulk);
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.75), mat(0x2a241c, 0.9));
    cabFloor.position.set(1.15, 0.5, 0);
    group.add(cabFloor);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.8), paint);
    roof.position.set(1.15, 1.85, 0);
    group.add(roof);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.55), mat(0x1a1c1e, 0.62));
    dash.position.set(1.84, 1.0, 0);
    group.add(dash);
    const well = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.45), mat(0x241e18, 0.95));
    well.position.set(1.05, 0.64, -0.05);
    group.add(well);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 16), mat(0x161616, 0.55));
    wheel.position.set(1.5, 1.3, -0.4);
    wheel.rotation.y = Math.PI / 2;
    group.add(wheel);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9bb4c4, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.78), glassMat);
    wind.position.set(2.02, 1.42, 0);
    wind.rotation.y = Math.PI / 2;
    group.add(wind);
    [-0.78, 0.78].forEach(function (z) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.06), trim);
      pillar.position.set(2.0, 1.45, z);
      group.add(pillar);
    });
    const header = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.62), trim);
    header.position.set(2.0, 1.84, 0);
    group.add(header);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.62), trim);
    sill.position.set(2.0, 1.06, 0);
    group.add(sill);
    [-0.9, 0.9].forEach(function (z) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.06), paint);
      side.position.set(1.1, 0.85, z);
      group.add(side);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), glassMat);
      win.position.set(1.15, 1.38, z > 0 ? 0.96 : -0.96);
      group.add(win);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.03), trim);
      handle.position.set(0.7, 1.05, z > 0 ? 0.95 : -0.95);
      group.add(handle);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.16), trim);
      mirror.position.set(1.7, 1.35, z > 0 ? 1.05 : -1.05);
      group.add(mirror);
    });
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 1.75), paint);
    hood.position.set(2.15, 0.72, 0);
    group.add(hood);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 1.9), trim);
    bumper.position.set(2.52, 0.42, 0);
    group.add(bumper);
    const grill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.7), new THREE.MeshStandardMaterial({ color: 0x0c0e10, roughness: 0.4, metalness: 0.8 }));
    grill.position.set(2.5, 0.72, 0);
    group.add(grill);
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.62), trim);
      slat.position.set(2.52, 0.64 + i * 0.06, 0);
      group.add(slat);
    }
    [[0.55, 0xfff2cc], [-0.55, 0xfff2cc]].forEach(function (h) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.34), trim);
      housing.position.set(2.5, 0.7, h[0]);
      group.add(housing);
      const lampM = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: h[1] }));
      lampM.position.set(2.54, 0.7, h[0]);
      group.add(lampM);
    });
    [[0.62, 0x9a1c14], [-0.62, 0x9a1c14]].forEach(function (t) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: t[1], emissive: t[1], emissiveIntensity: 0.35, roughness: 0.4 }));
      tail.position.set(-2.42, 0.85, t[0]);
      group.add(tail);
    });
    const badgeCanvas = document.createElement("canvas");
    badgeCanvas.width = 512;
    badgeCanvas.height = 128;
    const bg = badgeCanvas.getContext("2d");
    bg.fillStyle = "#d7c48a";
    bg.fillRect(0, 0, 512, 128);
    bg.fillStyle = "#1a140c";
    bg.font = "bold 54px Georgia, serif";
    bg.textAlign = "center";
    bg.textBaseline = "middle";
    bg.fillText("NIGHT DEPOT", 256, 64);
    const badgeMap = new THREE.CanvasTexture(badgeCanvas);
    badgeMap.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.28),
      new THREE.MeshBasicMaterial({ map: badgeMap })
    );
    badge.position.set(-1.15, 1.15, 0.96);
    group.add(badge);
    const tread = vanTex(function (g) {
      g.fillStyle = "#141414";
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "#0a0a0a";
      for (let x = 0; x < 512; x += 28) g.fillRect(x, 0, 10, 512);
      g.fillStyle = "#2a2a2a";
      g.fillRect(0, 40, 512, 18);
      g.fillRect(0, 450, 512, 18);
    });
    const tireMat = new THREE.MeshStandardMaterial({ map: tread, roughness: 0.92, metalness: 0.05 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7bcc0, roughness: 0.32, metalness: 0.75 });
    [[1.55, 0.98], [1.55, -0.98], [-1.7, 0.98], [-1.7, -0.98]].forEach(function (w) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 20), tireMat);
      m.rotation.x = Math.PI / 2;
      m.position.set(w[0], 0.36, w[1]);
      group.add(m);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(w[0], 0.36, w[1]);
      group.add(rim);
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
    scene.add(new THREE.AmbientLight(0x6a7a90, 0.26));
    scene.add(new THREE.HemisphereLight(0x1a2844, 0x100e0c, 0.24));
    const moon = new THREE.DirectionalLight(0x8aa0be, 0.22);
    moon.position.set(-40, 60, -20);
    scene.add(moon);
    const bay = new THREE.SpotLight(0xffe8c4, 26, 46, 1.0, 0.45, 1);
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
    garage: garage,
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
    player: function () { return player; },
    thud: thud,
    knock: function () {
      vm.knock = 0;
      CDNS.knockTimes.forEach(function (k) {
        setTimeout(function () {
          tone(92, 0.1, "sine", 0.14);
          noiseBurst(0.06, 500, 220, 0.18, 1.5);
        }, k * 1000);
      });
    },
    creak: function () {
      sweep(170, 260, 0.7, "sawtooth", 0.012);
      noiseBurst(0.6, 900, 1400, 0.03, 9);
    },
    buzzLabel: function () { return buzzer >= 2 ? "Buzzer (unlocked)" : "Buzzer — press twice"; },
    buzz: function () {
      buzzer += 1;
      tone(220, 0.25, "square", 0.02);
      say(buzzer === 1 ? "It sticks." : "Second press. The street door lock lets go.");
    }
  };

  CDNS.debug = { player: player, lurker: lurker, van: van, vm: vm, camera: camera };
  buildLights();
  addBox(30, 1.6, 0.12, -20, 0.8, -2, 0x3d4650);
  addBox(18, 1.6, 0.12, 40, 0.8, -2, 0x3d4650);
  CDNS.buildWarehouse(api);
  CDNS.buildCity(api);
  buildRain();
  const lightPool = [];
  for (let li = 0; li < 6; li++) {
    const poolLight = new THREE.PointLight(0xffffff, 0, 1, 2);
    scene.add(poolLight);
    lightPool.push(poolLight);
  }
  const cityLights = [];
  scene.traverse(function (o) {
    if (o.isPointLight && lightPool.indexOf(o) < 0) cityLights.push(o);
  });
  cityLights.forEach(function (L) { L.visible = false; });
  function budgetLights(x, y, z) {
    cityLights.sort(function (a, b) {
      const da = (a.position.x - x) * (a.position.x - x) + (a.position.y - y) * (a.position.y - y) + (a.position.z - z) * (a.position.z - z);
      const db = (b.position.x - x) * (b.position.x - x) + (b.position.y - y) * (b.position.y - y) + (b.position.z - z) * (b.position.z - z);
      return da - db;
    });
    for (let i = 0; i < lightPool.length; i++) {
      const src = cityLights[i];
      const L = lightPool[i];
      if (!src) { L.intensity = 0; continue; }
      const dx = src.position.x - x;
      const dy = src.position.y - y;
      const dz = src.position.z - z;
      const reach = src.distance || 24;
      if (dx * dx + dy * dy + dz * dz > reach * reach) { L.intensity = 0; continue; }
      L.position.copy(src.position);
      L.color.copy(src.color);
      L.intensity = src.intensity;
      L.distance = src.distance;
      L.decay = src.decay;
    }
  }
  use(function () { return vanWorld(-2.3, 0.2, 1); }, function () {
    if (held) return "Load parcel";
    return "Cargo door";
  }, cargoDoor, 2.6);

  function inDepot(p) {
    return p.z > 18.4 && p.z < 128.3 && Math.abs(p.x) < 41.7 && p.y < 8.5;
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
      if (Math.abs(x - e.x) < 0.9 && Math.abs(z - e.z) < 0.95 && feet > e.y - 0.6 && feet < e.y + 1.4) best = e.y;
    });
    return best;
  }

  function inLift() {
    for (let i = 0; i < CDNS.lifts.length; i++) {
      const e = CDNS.lifts[i];
      if (Math.abs(player.x - e.x) < 0.9 && Math.abs(player.z - e.z) < 0.95 && Math.abs(player.y - e.y) < 1.4) return e;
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
      if (CDNS.inDrive && !CDNS.inDrive(wx, wz)) return true;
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

  const LCOLS = [-38, -18.25, 0, 18.25, 38];
  const LANES = 15;
  function laneZ(i) { return 28.7 + i * 6.6; }
  function colOpen(ci, a, b) {
    if (Math.abs(LCOLS[ci]) !== 18.25) return true;
    return Math.min(a, b) >= 4;
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  const lnodes = [];
  for (let li = 0; li < LANES; li++) {
    for (let ci = 0; ci < LCOLS.length; ci++) lnodes.push({ ci: ci, li: li, x: LCOLS[ci], z: laneZ(li) });
  }
  function lnode(ci, li) { return lnodes[li * LCOLS.length + ci]; }
  function lnext(n) {
    const out = [];
    if (n.ci > 0) out.push(lnode(n.ci - 1, n.li));
    if (n.ci < LCOLS.length - 1) out.push(lnode(n.ci + 1, n.li));
    if (n.li > 0 && colOpen(n.ci, n.li, n.li - 1)) out.push(lnode(n.ci, n.li - 1));
    if (n.li < LANES - 1 && colOpen(n.ci, n.li, n.li + 1)) out.push(lnode(n.ci, n.li + 1));
    return out;
  }
  function lpath(a, b) {
    const prev = new Map();
    prev.set(a, null);
    const queue = [a];
    while (queue.length) {
      const n = queue.shift();
      if (n === b) break;
      lnext(n).forEach(function (m) {
        if (!prev.has(m)) { prev.set(m, n); queue.push(m); }
      });
    }
    if (!prev.has(b)) return [];
    const out = [];
    for (let n = b; n; n = prev.get(n)) out.unshift(n);
    return out;
  }
  function nearestNode(x, z) {
    const sorted = lnodes.slice().sort(function (p, q) { return Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z); });
    for (let i = 0; i < 10; i++) if (los(x, z, sorted[i].x, sorted[i].z)) return sorted[i];
    return sorted[0];
  }
  function lurkerRoute(x, z) {
    const p = lpath(nearestNode(lurker.x, lurker.z), nearestNode(x, z));
    lurker.path = p.map(function (n) { return { x: n.x, z: n.z }; });
    lurker.path.push({ x: x, z: z });
  }
  function lurkerWander() {
    const a = nearestNode(lurker.x, lurker.z);
    let b = pick(lnodes);
    for (let k = 0; k < 8; k++) {
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d > 14 && d < 55) break;
      b = pick(lnodes);
    }
    lurker.path = lpath(a, b).map(function (n) { return { x: n.x, z: n.z }; });
  }
  function lurkerRelocate(minDist, maxDist) {
    for (let k = 0; k < 60; k++) {
      const n = pick(lnodes);
      const d = Math.hypot(n.x - player.x, n.z - player.z);
      if (d < minDist || (maxDist && d > maxDist && k < 45)) continue;
      if (inDepot(player) && los(player.x, player.z, n.x, n.z) && k < 50) continue;
      lurker.x = n.x;
      lurker.z = n.z;
      lurker.mode = "walk";
      lurker.path = [];
      lurker.pause = 1 + Math.random() * 3;
      lurker.unseen = 0;
      return;
    }
  }

  function noiseBurst(dur, f0, f1, gain, q) {
    if (!started) return;
    const ctx = ac();
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q || 4;
    f.frequency.setValueAtTime(f0, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start();
  }
  function sweep(f0, f1, dur, type, gain) {
    if (!started) return;
    const ctx = ac();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }
  function screech(dist) {
    const v = 0.42 + Math.max(0, 1 - dist / 58) * 0.58;
    noiseBurst(1.3, 3200, 500, v * 0.55, 7);
    noiseBurst(0.9, 1100, 260, v * 0.4, 3);
    sweep(420, 95, 1.2, "sawtooth", 0.06 * v);
    sweep(433, 101, 1.2, "sawtooth", 0.05 * v);
  }

  const fearEl = document.createElement("div");
  fearEl.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;z-index:5;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 28%, rgba(90,0,0,0.62) 68%, rgba(12,0,0,0.97) 100%);";
  document.body.appendChild(fearEl);
  const blackEl = document.createElement("div");
  blackEl.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;z-index:6;background:#000;";
  document.body.appendChild(blackEl);
  const stingEl = document.createElement("div");
  stingEl.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;z-index:7;background:radial-gradient(circle at center, #fff 0%, #ffd0c8 38%, #3a0000 100%);";
  document.body.appendChild(stingEl);
  let fear = 0;
  let heartT = 0;
  let shake = 0;
  let blackT = 0;
  let sting = 0;
  let stingHold = 0;

  function updateLurker(dt) {
    const mesh = lurker.mesh;
    if (!mesh) return;
    const inside = inDepot(player) && !driving;
    let fearGoal = 0;
    if (!inside) {
      mesh.visible = false;
      if (lurker.mode !== "walk") { lurker.mode = "walk"; lurker.path = []; }
      fear += (0 - fear) * Math.min(1, dt * 2);
      fearEl.style.opacity = fear.toFixed(3);
      shake = 0;
      return;
    }
    if (!lurker.spawned) {
      lurker.spawned = true;
      lurkerRelocate(38);
    }
    const t = performance.now() / 1000;
    if (lurker.mode === "grab") {
      lurker.grabT -= dt;
      const k = Math.min(1, 1 - lurker.grabT / 1.35);
      const bite = k < 0.58 ? 0 : (k - 0.58) / 0.42;
      const ease = k * k * (3 - 2 * k);
      player.x = lurker.gx;
      player.z = lurker.gz;
      const gd = lurker.gd0 + (1.72 - lurker.gd0) * ease;
      lurker.x = player.x - Math.sin(lurker.gyaw) * gd;
      lurker.z = player.z - Math.cos(lurker.gyaw) * gd;
      mesh.visible = true;
      mesh.position.set(lurker.x, 0, lurker.z);
      mesh.rotation.y = lurker.gyaw;
      player.yaw += (lurker.gyaw - player.yaw) * Math.min(1, dt * 22);
      const lookUp = 0.18 + ease * 0.48;
      player.pitch += (lookUp - player.pitch) * Math.min(1, dt * 16);
      shake = 0.02 + ease * 0.05 + bite * 0.16;
      fear = 1;
      fearEl.style.opacity = (0.48 + bite * 0.22).toFixed(3);
      sting = bite * (Math.sin(t * 62) > 0 ? 0.95 : 0.2);
      if (t - (lurker.grabBeat || 0) > 0.16 - bite * 0.08) {
        lurker.grabBeat = t;
        tone(36 + bite * 40, 0.09, "sine", 0.1 + bite * 0.16);
      }
      CDNS.animateLurker(mesh, lurker.phase, 0, t, 1);
      const U = mesh.userData;
      U.spine.rotation.x = 0.48 + 0.32 * ease;
      U.head.rotation.x = -0.42 - 0.22 * ease + Math.sin(t * 36) * (0.04 + bite * 0.1);
      U.head.rotation.z = Math.sin(t * 27) * (0.06 + bite * 0.16);
      U.jaw.rotation.x = 0.55 + 0.7 * ease + Math.sin(t * 50) * (0.05 + bite * 0.16);
      U.eyeMat.color.setRGB(1, 0.05 + (1 - bite) * 0.3, 0.03);
      U.arms.forEach(function (a, i) {
        a.rotation.x = -0.85 - 0.55 * ease;
        a.rotation.z = (i ? 1 : -1) * (0.28 + 0.42 * ease);
      });
      U.elbows.forEach(function (el) { el.rotation.x = -0.55 - 0.7 * bite; });
      U.hands.forEach(function (h) { h.rotation.x = -0.9 - bite * 0.4; });
      vm.root.visible = false;
      const roll = (Math.random() - 0.5) * shake * (0.4 + bite);
      camera.position.set(player.x, player.y + 1.62, player.z);
      camera.rotation.set(player.pitch + (Math.random() - 0.5) * shake, player.yaw + (Math.random() - 0.5) * shake, roll, "YXZ");
      if (lurker.grabT <= 0) caught();
      return;
    }
    lurker.cool -= dt;
    const dx = lurker.x - player.x;
    const dz = lurker.z - player.z;
    const dist = Math.hypot(dx, dz);
    const sprinting = moving && (keys.ShiftLeft || keys.ShiftRight);
    const clear = dist < 72 && los(player.x, player.z, lurker.x, lurker.z);
    const fx = Math.sin(mesh.rotation.y);
    const fz = Math.cos(mesh.rotation.y);
    const facing = dist > 0.01 ? (-dx * fx - dz * fz) / dist : 1;
    const sees = clear && lurker.cool <= 0 &&
      (dist < (sprinting ? 22 : 14) ||
        (dist < (sprinting ? 56 : 46) && facing > 0.05) ||
        (flashlightOn && dist < 64 && facing > -0.35));
    const hunting = lurker.mode === "chase" || lurker.mode === "spot";

    if (sees && !hunting) {
      lurker.spotT = lurker.mode === "search" ? 0.2 : 0.75;
      lurker.mode = "spot";
      lurker.path = [];
      screech(dist);
      if (!returnBeat) {
        returnBeat = true;
        say("Something tall turns toward you between the racks. Get out of its sight.");
      }
    }
    if (sees) {
      lurker.lastX = player.x;
      lurker.lastZ = player.z;
      lurker.lostT = 0;
    }
    if (clear) lurker.unseen = 0;
    else lurker.unseen += dt;

    let speed = 0;
    let tx = null;
    let tz = null;
    if (lurker.mode === "spot") {
      lurker.spotT -= dt;
      if (lurker.spotT <= 0) lurker.mode = "chase";
    } else if (lurker.mode === "chase") {
      if (dist > 62) {
        lurker.mode = "lose";
        lurker.loseT = 2.5;
        sweep(140, 60, 1.6, "sawtooth", 0.03);
      } else if (clear) {
        tx = player.x;
        tz = player.z;
        speed = 4.3;
      } else {
        lurker.lostT += dt;
        if (lurker.lostT > 0.35 || Math.hypot(lurker.lastX - lurker.x, lurker.lastZ - lurker.z) < 0.5) {
          lurker.mode = "search";
          lurker.searchT = 0;
          lurkerRoute(lurker.lastX, lurker.lastZ);
        } else {
          tx = lurker.lastX;
          tz = lurker.lastZ;
          speed = 4.0;
        }
      }
    } else if (lurker.mode === "search") {
      speed = 2.6;
      if (!lurker.path.length) {
        speed = 0;
        lurker.searchT += dt;
        mesh.rotation.y += Math.sin(t * 1.3) * dt * 1.6;
        if (lurker.searchT > 3.5) {
          lurker.mode = "walk";
          lurker.pause = 1.5;
          sweep(120, 55, 1.4, "sawtooth", 0.02);
        }
      }
    } else if (lurker.mode === "lose") {
      lurker.loseT -= dt;
      if (lurker.loseT <= 0) {
        lurker.mode = "walk";
        lurker.cool = 4;
        lurkerWander();
      }
    } else {
      speed = 1.2;
      if (lurker.pause > 0) { lurker.pause -= dt; speed = 0; }
      else if (!lurker.path.length) {
        lurkerWander();
        if (Math.random() < 0.4) lurker.pause = 1.5 + Math.random() * 4;
      }
      if (lurker.unseen > 40 && dist > 45) lurkerRelocate(20, 36);
    }

    let moved = 0;
    if (speed > 0) {
      const onPath = tx == null && lurker.path.length > 0;
      if (onPath) { tx = lurker.path[0].x; tz = lurker.path[0].z; }
      if (tx != null) {
        const gx = tx - lurker.x;
        const gz = tz - lurker.z;
        const gd = Math.hypot(gx, gz);
        if (gd < 0.15) {
          if (onPath) lurker.path.shift();
        } else {
          const step = Math.min(gd, speed * dt);
          const nx = lurker.x + (gx / gd) * step;
          const nz = lurker.z + (gz / gd) * step;
          if (!CDNS.rackBlocks(nx, nz)) { lurker.x = nx; lurker.z = nz; }
          else if (!CDNS.rackBlocks(nx, lurker.z)) lurker.x = nx;
          else if (!CDNS.rackBlocks(lurker.x, nz)) lurker.z = nz;
          moved = step / dt;
          let diff = Math.atan2(gx, gz) - mesh.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          mesh.rotation.y += diff * Math.min(1, dt * (lurker.mode === "chase" ? 10 : 4));
        }
      }
    }
    if (!moved && (lurker.mode === "spot" || (clear && lurker.mode !== "search"))) {
      let diff = Math.atan2(player.x - lurker.x, player.z - lurker.z) - mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mesh.rotation.y += diff * Math.min(1, dt * (lurker.mode === "spot" ? 8 : 1.2));
    }
    const chasing = lurker.mode === "chase" || lurker.mode === "spot";
    lurker.speed += (moved - lurker.speed) * Math.min(1, dt * 6);
    const before = Math.sin(lurker.phase);
    lurker.phase += dt * lurker.speed * (chasing ? 1.9 : 2.3);
    const after = Math.sin(lurker.phase);
    if (lurker.speed > 0.3 && Math.sign(before) !== Math.sign(after) && dist < 58) {
      const f = Math.pow(1 - dist / 58, 2);
      tone(42 + Math.random() * 10, chasing ? 0.28 : 0.2, "sine", (chasing ? 0.06 : 0.02) + f * (chasing ? 0.16 : 0.09));
      if (chasing) tone(90, 0.06, "triangle", 0.02 + f * 0.05);
    }
    if (chasing && Math.random() < dt * 0.6) noiseBurst(0.5, 700, 250, 0.08 + Math.max(0, 1 - dist / 52) * 0.15, 5);
    mesh.visible = dist < 82;
    mesh.position.set(lurker.x, 0.2, lurker.z);
    CDNS.animateLurker(mesh, lurker.phase, lurker.speed, t, chasing ? 1 : 0);

    if (chasing) fearGoal = Math.max(0.28, Math.min(1, 1.15 - dist / 48));
    else if (lurker.mode === "search" || lurker.mode === "lose") fearGoal = 0.2;
    else if (clear && dist < 20) fearGoal = 0.08;
    fear += (fearGoal - fear) * Math.min(1, dt * (fearGoal > fear ? 4 : 1.2));
    fearEl.style.opacity = (fear * (0.85 + Math.sin(t * 9) * 0.15 * fear)).toFixed(3);
    shake = chasing && dist < 8 ? (1 - dist / 8) * 0.014 : 0;
    if (fear > 0.12) {
      heartT -= dt;
      if (heartT <= 0) {
        heartT = 1.05 - fear * 0.62;
        tone(58, 0.11, "sine", 0.05 + fear * 0.12);
        setTimeout(function () { tone(50, 0.12, "sine", 0.04 + fear * 0.1); }, 150);
      }
    }
    const lampRange = chasing ? 12 : 6;
    for (let i = 0; i < CDNS.depotLamps.length; i++) {
      const L = CDNS.depotLamps[i];
      const near = mesh.visible && Math.hypot(L.x - lurker.x, L.z - lurker.z) < lampRange;
      const on = !near || Math.sin(t * 23 + L.x) + Math.sin(t * 7.3 + L.z * 3) > 0.35;
      if (L.on === on) continue;
      L.on = on;
      if (L.light) L.light.intensity = on ? L.base : L.base * 0.06;
      if (L.tube) L.tube.material.color.set(on ? 0xe8e6dc : 0x2a2d32);
    }

    if (dist < 2.55 && lurker.mode === "chase") {
      lurker.mode = "grab";
      lurker.grabT = 1.35;
      lurker.grabBeat = 0;
      lurker.gx = player.x;
      lurker.gz = player.z;
      lurker.gd0 = Math.max(1.9, Math.min(2.7, dist));
      lurker.gyaw = Math.atan2(dx, dz) + Math.PI;
      let dy = lurker.gyaw - player.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      lurker.gyaw = player.yaw + dy;
      screech(0);
      noiseBurst(0.7, 1400, 180, 0.55, 2);
      sweep(980, 70, 1.25, "sawtooth", 0.16);
    }
  }

  function caught() {
    noiseBurst(0.28, 2600, 70, 0.9, 1);
    noiseBurst(1.5, 420, 40, 0.8, 1.1);
    sweep(640, 28, 0.85, "sawtooth", 0.2);
    sweep(110, 32, 1.7, "square", 0.045);
    tone(42, 0.45, "sine", 0.22);
    sting = 1;
    stingHold = 0.34;
    stingEl.style.opacity = "1";
    blackT = 3.5;
    blackEl.style.opacity = "1";
    shake = 0;
    player.x = 2;
    player.y = 0;
    player.z = 6;
    player.yaw = Math.PI;
    player.pitch = 0;
    if (held && !held.loose) { held.state = "shelf"; held.progress = "shelf"; held = null; }
    else if (held && held.loose) dropHeld();
    lurker.cool = 14;
    lurker.mode = "walk";
    fear = 0;
    lurkerRelocate(45);
    say("You come to outside the bay door. Your hands are empty.");
    refresh();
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
      if (u.aim && dot < 0.988) continue;
      const label = u.prompt();
      if (!label) continue;
      const score = u.aim ? (1 - dot) * 6 : dist;
      if (score < bestD) { best = u; bestD = score; }
    }
    const stock = nearestStock(cp, dir);
    if (stock && stock.dist < bestD) {
      best = stock;
      bestD = stock.dist;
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

  function nearestStock(cp, dir) {
    const rows = CDNS.stockRows;
    const list = CDNS.stock;
    if (!rows || !list) return null;
    let best = null;
    let bestScore = 99;
    let bestDist = 0;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (Math.abs(row.z - cp.z) > 5) continue;
      for (let i = row.start; i < row.start + row.count; i++) {
        const it = list[i];
        if (it.taken) continue;
        const dx = it.x - cp.x;
        const dy = it.y - cp.y;
        const dz = it.z - cp.z;
        const horiz = Math.hypot(dx, dz);
        if (horiz > 2.05 || it.y > cp.y + 4.7 || it.y < cp.y - 1.9) continue;
        const dist = Math.hypot(horiz, dy);
        if (dist > 4.8) continue;
        const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / (dist || 1);
        if (dot < 0.8) continue;
        const score = (1 - dot) * 5 + dist * 0.12;
        if (score < bestScore) {
          best = it;
          bestScore = score;
          bestDist = dist;
        }
      }
    }
    if (!best) return null;
    const item = best;
    return {
      dist: Math.min(bestDist, 1.2),
      prompt: function () {
        return "E  take " + item.brand + " " + item.name + (item.orderId ? "  ·  " + item.orderId : "");
      },
      act: function () { takeStock(item); }
    };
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
      say("You're out. E gets you back in.");
      refresh();
      return;
    }
    if (!vanNear()) { say("The van is on the lot, nose toward the street."); return; }
    driving = true;
    lookYaw = 0;
    lookPitch = -0.08;
    say("Driver's seat. The street is ahead. E gets you out. M is the map.");
    refresh();
  }

  function checked(o) {
    return o.progress === "scanned" || o.progress === "labeled" || o.state === "loaded" || o.state === "delivered";
  }

  function clipboardHtml() {
    const o = boardOrder();
    const n = orders.length;
    const at = o ? orders.indexOf(o) + 1 : n;
    let body = "<div class=\"board\"><div class=\"metal-clip\"></div><div class=\"paper\">";
    body += "<p class=\"sheet-kicker\">Night sheet  ·  " + at + " of " + n + "</p>";
    if (!o) {
      body += "<h3>Sheet is clear</h3><p class=\"who\">Hang this beside the bay door.</p></div></div>";
      return body;
    }
    const box = checked(o) ? "box on" : "box";
    const mark = checked(o) ? "✓" : "";
    body += "<h3>" + o.addr + "</h3>";
    body += "<p class=\"who\">" + o.who + "  ·  Floor " + o.floor + "  ·  " + o.unit + "</p>";
    body += "<div class=\"check-row\"><span class=\"" + box + "\">" + mark + "</span><span><strong>" + o.item + "</strong><em>" + o.brand + "  ·  ×" + o.qty + "</em></span></div>";
    body += "<p class=\"notes\">" + o.notes + "</p>";
    if (o.progress === "labeled" || o.state === "loaded") body += "<p class=\"who\">Packed. It is marked on the map.</p>";
    else if (!checked(o)) body += "<p class=\"who\">Scan this at the packing counter.</p>";
    body += "</div></div>";
    return body;
  }

  function stopSpot(o) {
    const b = CDNS.buildings.filter(function (x) { return o && x.name === o.building; })[0];
    if (!b) return null;
    return { id: b.id, x: b.x, z: b.side > 0 ? -14 : -6, label: o.addr, building: b.id };
  }

  function nextStop() {
    const depot = { id: "depot", x: 0, z: 12, label: "Depot" };
    if (!hasClip || allDone()) return depot;
    const next = orders.filter(function (o) {
      return o.state !== "delivered" && (o.progress === "labeled" || o.state === "loaded");
    })[0];
    return stopSpot(next) || depot;
  }

  function paintRoute(ctx, w, h, who, yaw, goal) {
    ctx.fillStyle = "#efe4cc";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#6d5838";
    ctx.lineWidth = Math.max(3, w * 0.01);
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = "#3a2c18";
    ctx.font = "bold " + Math.max(14, w * 0.038 | 0) + "px Georgia, serif";
    ctx.fillText("MOTH LANE", 20, 34);
    ctx.font = Math.max(11, w * 0.022 | 0) + "px Georgia, serif";
    ctx.fillStyle = "#6a5438";
    ctx.fillText("Night route  ·  blue arrow is you", 20, 54);
    const minX = -55;
    const maxX = 500;
    const minZ = -72;
    const maxZ = 46;
    function P(x, z) {
      return [
        24 + ((x - minX) / (maxX - minX)) * (w - 48),
        66 + ((z - minZ) / (maxZ - minZ)) * (h - 90)
      ];
    }
    function rect(x, z, rw, rd, fill) {
      const a = P(x - rw / 2, z - rd / 2);
      const b = P(x + rw / 2, z + rd / 2);
      ctx.fillStyle = fill;
      ctx.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    }
    (CDNS.mapBlocks || []).forEach(function (bl) { rect(bl.x, bl.z, bl.w, bl.d, "#cbb89a"); });
    rect(225, -18.4, 490, 3.6, "#e4d8c0");
    rect(225, -1.0, 490, 4.8, "#e4d8c0");
    rect(225, -10, 490, 12.6, "#3c424a");
    rect(3, 8.5, 88, 16, "#4a4e54");
    const cross = [140, 215, 290, 365, 440];
    const names = ["ASH ST", "VEIL AVE", "LOCK ST", "WREN ST", "GALLOWS RD"];
    cross.forEach(function (cx, i) {
      rect(cx, -32, 9, 28, "#3c424a");
      rect(cx, 8, 9, 24, "#3c424a");
      const p = P(cx + 6, -44);
      ctx.fillStyle = "#14502a";
      ctx.font = "bold " + Math.max(10, w * 0.02 | 0) + "px Georgia, serif";
      ctx.fillText(names[i], p[0], p[1]);
    });
    ctx.strokeStyle = "#e6d48a";
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    const d0 = P(-14, -10);
    const d1 = P(466, -10);
    ctx.moveTo(d0[0], d0[1]);
    ctx.lineTo(d1[0], d1[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(80,60,30,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 64);
    ctx.lineTo(w / 2, h - 16);
    ctx.stroke();
    ctx.fillStyle = "#1c1c1c";
    ctx.font = "bold " + Math.max(11, w * 0.026 | 0) + "px Georgia, serif";
    const dep = P(2, 14);
    ctx.fillText("DEPOT", dep[0] - 22, dep[1]);
    const fuel = P(62, -30);
    ctx.fillStyle = "#8a1a16";
    ctx.fillText("FUEL", fuel[0] - 16, fuel[1]);
    CDNS.buildings.forEach(function (b) {
      const p = P(b.x, b.side > 0 ? b.z + b.d / 2 + 2 : b.z - b.d / 2 - 2);
      ctx.fillStyle = "#2a2218";
      ctx.font = Math.max(10, w * 0.02 | 0) + "px Georgia, serif";
      ctx.fillText(b.street, p[0] - 16, p[1]);
    });
    const piled = {};
    orders.forEach(function (o) {
      const packed = o.progress === "labeled" || o.state === "loaded" || o.state === "delivered";
      if (!packed) return;
      const spot = stopSpot(o);
      if (!spot) return;
      const n = piled[spot.building] || 0;
      piled[spot.building] = n + 1;
      const p = P(spot.x, spot.z + n * 4);
      if (o.state === "delivered") {
        ctx.fillStyle = "#1d6a38";
        ctx.fillRect(p[0] - 8, p[1] - 8, 16, 16);
        ctx.fillStyle = "#f6f1e4";
        ctx.font = "bold 14px Georgia, serif";
        ctx.fillText("✓", p[0] - 5, p[1] + 5);
      } else {
        ctx.fillStyle = "#8d2414";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f0d7a4";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#1c140c";
        ctx.font = "bold " + Math.max(11, w * 0.022 | 0) + "px Georgia, serif";
        ctx.fillText(o.unit, p[0] + 12, p[1] + 4);
      }
    });
    const g = P(goal.x, goal.z);
    ctx.strokeStyle = "rgba(180,140,40,0.9)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    const you = P(who.x, who.z);
    ctx.moveTo(you[0], you[1]);
    ctx.lineTo(g[0], g[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#c9a227";
    ctx.beginPath();
    ctx.arc(g[0], g[1], 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(you[0], you[1]);
    ctx.rotate(Math.atan2(-Math.cos(yaw), -Math.sin(yaw)));
    ctx.fillStyle = "#1d6fd0";
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, 4.5);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(-6, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMap() {
    const c = hud.map;
    if (!c) return;
    const goal = nextStop();
    const who = driving ? van : player;
    const yaw = driving ? van.yaw : player.yaw;
    paintRoute(c.getContext("2d"), c.width, c.height, who, yaw, goal);
  }

  function refresh() {
    const now = performance.now();
    if (now < wrongUntil) hud.objective.textContent = "Wrong door. Check the label.";
    else if (!hasClip) hud.objective.textContent = "Take the clipboard beside the bay door.";
    else if (allDone()) hud.objective.textContent = "Return to Night Depot and hang the clipboard beside the bay door.";
    else {
      const board = boardOrder();
      if (held && held.loose) hud.objective.textContent = held.brand + " " + held.item + " is not on the board. Q puts it back.";
      else if (held && !held.loose && board && held.id !== board.id) hud.objective.textContent = "The board wants " + board.item + ". This one does not scan.";
      else if (board && (board.state === "shelf" || board.state === "dropped")) hud.objective.textContent = "Pick " + board.item + "  ·  " + (board.loc || "the shelves");
      else if (held && held.progress === "carried") hud.objective.textContent = "Scan " + held.item + " at the packing counter.";
      else if (held && held.progress === "scanned") hud.objective.textContent = "Print the label, then load the van.";
      else if (held && held.progress === "labeled" && held.state === "carried") hud.objective.textContent = "Load " + held.id + " in the van. Cargo door on the side.";
      else if (board) hud.objective.textContent = "Deliver " + board.addr + "  ·  M map";
      else hud.objective.textContent = "Hang the clipboard beside the bay door.";
    }
    hud.carry.textContent = held ? "Carrying  " + held.item : "";
    if (vm && vm.lastHeld !== held) {
      vm.lastHeld = held;
      const pm = vm.parcel.material;
      const map = (held && held.map) || null;
      if (pm.map !== map) {
        pm.map = map;
        pm.needsUpdate = true;
      }
      pm.color.set(map ? 0xffffff : (held && held.color) || 0x8a5a42);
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
      hud.dash.textContent = "E  get out\n" + (next ? next.id + "  " + next.addr + "\n" + next.unit : "Night Depot");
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
  let skipLook = 0;
  function clearKeys() {
    for (const code in keys) keys[code] = false;
  }
  document.addEventListener("pointerlockchange", function () {
    clearKeys();
    skipLook = 3;
  });
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearKeys();
  });
  document.addEventListener("mousemove", function (e) {
    if (document.pointerLockElement !== canvas || paused) return;
    if (CDNS.cctv && CDNS.cctv.open) return;
    if (lurker.mode === "grab") return;
    if (skipLook > 0) { skipLook--; return; }
    if (Math.abs(e.movementX) > 180 || Math.abs(e.movementY) > 180) return;
    const s = sens * (clipUp ? 0.45 : 1);
    if (driving) {
      lookYaw = Math.max(-1.1, Math.min(1.1, lookYaw - e.movementX * 0.0022 * s));
      lookPitch = Math.max(-0.2, Math.min(0.38, lookPitch - e.movementY * 0.0022 * s));
    } else {
      player.yaw -= e.movementX * 0.0022 * s;
      player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - e.movementY * 0.0022 * s));
    }
  });
  document.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    if (CDNS.cctv && CDNS.cctv.open && !e.repeat) {
      if (e.code === "KeyA") { shiftCam(-1); keys.KeyA = false; return; }
      if (e.code === "KeyD") { shiftCam(1); keys.KeyD = false; return; }
      if (e.code === "KeyE") { CDNS.cctv.open = false; clearKeys(); return; }
    }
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
      if (!hasClip) say("The clipboard is hanging beside the bay door.");
      else { clipUp = !clipUp; if (!clipUp) clipLarge = false; click(); }
    }
    if (e.code === "KeyM") { mapUp = !mapUp; click(); }
    if (e.code === "Tab") { if (hasClip) { clipUp = true; clipLarge = true; } e.preventDefault(); }
    if (e.code === "KeyE") {
      const u = driving ? null : nearestUse();
      if (driving || !u && vanNear()) enterVan();
      else if (u) u.act();
    }
    if (e.code === "KeyF") {
      flashlightOn = !flashlightOn;
      flash.intensity = flashlightOn ? 18 : 0;
      say(flashlightOn ? "Light's on." : "Light's off.");
    }
    if (e.code === "KeyQ") dropHeld();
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
    const dt = Math.min(clock.getDelta(), 0.1);
    vanCd = Math.max(0, vanCd - dt);
    const rainTarget = started && rainTonight ? 1 : 0;
    rainAmt += (rainTarget - rainAmt) * Math.min(1, dt * 0.12);
    const indoors = inDepot(player) || player.y > 2.2;
    const insideDepot = inDepot(player) && !driving;
    if (CDNS.depotFill) CDNS.depotFill.intensity = insideDepot ? 0.24 : 0.11;
    scene.fog.density += ((insideDepot ? 0.04 : 0.012) - scene.fog.density) * Math.min(1, dt * 2);
    const fnow = performance.now();
    CDNS.flickers.forEach(function (f, i) {
      const on = Math.sin(fnow / 37 + i * 9) + Math.sin(fnow / 610 + i) * 1.6 > 0.4;
      if (f.light) f.light.intensity = on ? f.base : f.base * 0.05;
      f.tube.material.color.set(on ? 0xe8e6dc : 0x2a2d32);
    });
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

    (CDNS.garages || []).forEach(function (g) {
      const goal = g.open ? 1 : 0;
      g.amt += (goal - g.amt) * Math.min(1, dt * 1.8);
      const n = g.panels.length;
      const ph = g.h / n;
      const travel = g.h - ph;
      for (let i = 0; i < n; i++) g.panels[i].position.y = i * ph + ph / 2 + travel * g.amt;
      g.slab.maxy = 0.12 + g.h * (1 - g.amt);
    });
    CDNS.lifts.forEach(function (e) {
      const goal = e.target * e.rise;
      const prev = e.y;
      const rider = inLift() === e;
      const there = Math.abs(goal - e.y) < 0.01;
      const nearDoor = Math.abs(player.x - e.x) < 2.4 && Math.abs(player.z - (e.z + (e.face || -1) * 1.9)) < 2.2 && Math.abs(player.y - e.y) < 1.6;
      if (e.summoned && (rider || nearDoor)) e.hold = 0;
      else if (e.doorAmt > 0.9) {
        e.hold += dt;
        if (e.hold > 7) e.summoned = false;
      }
      const wantOpen = there && !!e.summoned;
      if (!there) {
        e.doorT = Math.max(0, (e.doorT || 0) - dt / 1.6);
        e.announced = false;
        if (e.doorT <= 0) {
          e.y += Math.sign(goal - e.y) * Math.min(Math.abs(goal - e.y), 1.15 * dt);
          if (Math.abs(goal - e.y) < 0.01) e.y = goal;
          if (rider && Math.random() < dt * 2) tone(55, 0.14, "sine", 0.01);
        }
      } else if (wantOpen) {
        if (!e.announced) {
          e.announced = true;
          e.openAt = performance.now() + 420;
          tone(740, 0.16, "sine", 0.045);
          tone(988, 0.55, "sine", 0.03);
        }
        if (performance.now() >= (e.openAt || 0)) {
          e.doorT = Math.min(1, (e.doorT || 0) + dt / 2.6);
          if (e.doorT < 0.98 && Math.random() < dt * 3) tone(90 + e.doorT * 40, 0.09, "triangle", 0.008);
        }
      } else {
        e.doorT = Math.max(0, (e.doorT || 0) - dt / 1.8);
        e.announced = false;
      }
      const s = e.doorT || 0;
      e.doorAmt = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
      if (e.mesh) e.mesh.position.y = e.y;
      if (e.light) e.light.intensity = 0.25 + e.doorAmt * 0.85;
      if (rider) player.y += e.y - prev;
      const spread = 0.62 * e.doorAmt;
      if (e.cabDoors) {
        e.cabDoors[0].position.x = -0.27 - spread;
        e.cabDoors[1].position.x = 0.27 + spread;
      }
      const stop = Math.round(e.y / e.rise);
      const level = Math.abs(e.y - stop * e.rise) < 0.02;
      (e.leaves || []).forEach(function (leaf) {
        const amt = leaf.floor === stop && level ? spread : 0;
        leaf.left.position.x = leaf.x - 0.27 - amt;
        leaf.right.position.x = leaf.x + 0.27 + amt;
        leaf.slab.maxy = amt > 0.42 ? leaf.floorY + 0.02 : leaf.floorY + 2.15;
        if (leaf.call) {
          const lit = leaf.floor === e.target && e.summoned && !there;
          leaf.call.material.emissiveIntensity = lit ? 1 : 0.05;
        }
        if (leaf.arrow) leaf.arrow.material.color.set(leaf.floor === stop && e.doorAmt > 0.2 ? 0xffd27a : 0x2a2420);
      });
      (e.buttons || []).forEach(function (btn, i) {
        const lit = i === e.target && e.summoned && !there;
        btn.material.emissiveIntensity = lit ? 1 : 0.04;
      });
    });
    CDNS.tickPeople(CDNS.people, performance.now() / 1000, player, dt);
    if (CDNS.tickUnits) CDNS.tickUnits(dt, api);
    if (blackT > 0) {
      blackT -= dt;
      if (blackT < 0) blackT = 0;
      blackEl.style.opacity = blackT > 0 ? Math.min(1, blackT / 0.7).toFixed(3) : "0";
    }
    if (stingHold > 0) stingHold = Math.max(0, stingHold - dt);
    else if (sting > 0 && lurker.mode !== "grab") sting = Math.max(0, sting - dt * 2.4);
    stingEl.style.opacity = Math.min(1, sting).toFixed(3);

    if (started && !paused && !finished) {
      if (driving) {
        let throttle = 0;
        if (keys.KeyW || keys.ArrowUp) throttle += 1;
        if (keys.KeyS || keys.ArrowDown) throttle -= 1;
        let steer = 0;
        if (keys.KeyA || keys.ArrowLeft) steer += 1;
        if (keys.KeyD || keys.ArrowRight) steer -= 1;
        const braking = keys.ShiftLeft || keys.ShiftRight;
        if (braking) van.speed *= Math.max(0, 1 - 5 * dt);
        else van.speed += throttle * 6.2 * dt;
        const drag = 0.42 + (throttle === 0 ? 0.35 : 0);
        van.speed -= Math.sign(van.speed) * Math.min(Math.abs(van.speed), drag * dt);
        if (Math.abs(van.speed) < 0.04 && throttle === 0) van.speed = 0;
        van.speed = Math.max(-5.5, Math.min(13.5, van.speed));
        const spd = Math.abs(van.speed);
        if (spd > 0.3) {
          const rate = Math.min(0.68, spd * 0.085);
          van.yaw += steer * rate * dt * Math.sign(van.speed);
        }
        const f = fwd(van.yaw);
        const nx = van.x + f.x * van.speed * dt;
        const nz = van.z + f.z * van.speed * dt;
        if (!vanBlocked(nx, nz, van.yaw)) { van.x = nx; van.z = nz; }
        else van.speed *= 0.2;
        const accel = (van.speed - vanPrev) / Math.max(dt, 0.016);
        vanPrev = van.speed;
        vanKick += (Math.max(-0.1, Math.min(0.07, -accel * 0.012)) - vanKick) * Math.min(1, dt * 3);
        vanLean += (steer * Math.min(1, spd / 7) * -0.07 - vanLean) * Math.min(1, dt * 2.5);
        vanBobT += dt * (0.6 + spd * 1.15);
        const bob = Math.sin(vanBobT) * 0.015 * Math.min(1, spd / 8);
        const eye = vanWorld(1.22, -0.4, 1.4 + bob);
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(lookPitch - 0.04 + vanKick, van.yaw + lookYaw, vanLean, "YXZ");
        vm.root.visible = false;
      } else {
        const grabbed = lurker.mode === "grab";
        vm.root.visible = !(CDNS.cctv && CDNS.cctv.open) && !grabbed;
        let mx = 0;
        let mz = 0;
        const watching = (CDNS.cctv && CDNS.cctv.open) || grabbed;
        if (!grabbed && keys.ArrowLeft) player.yaw += 1.6 * dt * sens;
        if (!grabbed && keys.ArrowRight) player.yaw -= 1.6 * dt * sens;
        if (!grabbed && keys.ArrowUp) player.pitch = Math.min(1.15, player.pitch + 1.1 * dt);
        if (!grabbed && keys.ArrowDown) player.pitch = Math.max(-1.15, player.pitch - 1.1 * dt);
        const speed = (keys.ShiftLeft || keys.ShiftRight) && !held ? 5.2 : held ? 3.2 : 3.7;
        const f = fwd(player.yaw);
        const r = right(player.yaw);
        if (!watching && keys.KeyW) { mx += f.x; mz += f.z; }
        if (!watching && keys.KeyS) { mx -= f.x; mz -= f.z; }
        if (!watching && keys.KeyA) { mx -= r.x; mz -= r.z; }
        if (!watching && keys.KeyD) { mx += r.x; mz += r.z; }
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
        camera.rotation.set(player.pitch + (Math.random() - 0.5) * shake, player.yaw + (Math.random() - 0.5) * shake, 0, "YXZ");
        CDNS.updateViewmodel(vm, moving, !!held && held.state === "carried", bobTime, dt, {
          yaw: player.yaw, pitch: player.pitch, sprint: (keys.ShiftLeft || keys.ShiftRight) && !held
        });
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
    if (CDNS.cctv && CDNS.cctv.open && started) prompt = "A / D  switch     E  close";
    else if (driving && started) prompt = "E  get out";
    else if (u) prompt = u.prompt();
    else if (!driving && vanNear() && started) prompt = "E  get in";
    hud.prompt.textContent = prompt;
    hud.prompt.style.display = prompt ? "block" : "none";
    if (subtitles && radioText && performance.now() < radioUntil) hud.radio.textContent = "Dispatch  ·  " + radioText;
    else hud.radio.textContent = "";
    updateEngine(van.speed, driving && started && !paused && !finished);
    if (started && !paused) tickDrops(dt);
    if (started) refresh();
    if (mapUp) drawMap();
    syncCams();
    const fovGoal = lurker.mode === "grab" ? 50 : clipUp ? 56 : (driving ? 62 : 68);
    camera.fov += (fovGoal - camera.fov) * Math.min(1, dt * (lurker.mode === "grab" ? 10 : 6));
    camera.updateProjectionMatrix();
    stingEl.style.opacity = Math.min(1, sting).toFixed(3);
    const watch = CDNS.cctv && CDNS.cctv.open && CDNS.cctv.cams[CDNS.cctv.index];
    if (watch) {
      const feed = CDNS.cctv.cams[CDNS.cctv.index];
      budgetLights(feed.position.x, feed.position.y, feed.position.z);
      renderer.render(scene, feed);
    } else {
      budgetLights(camera.position.x, camera.position.y, camera.position.z);
      renderer.render(scene, camera);
    }
  }
  frame();
})();
