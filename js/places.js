/* Warehouse, blocks, apartments, and the fuel stop. */
window.CDNS = window.CDNS || {};

(function () {
  CDNS.people = [];
  CDNS.lifts = [];
  CDNS.racks = [];
  CDNS.depot = { minx: -50, maxx: 50, minz: 18, maxz: 150 };

  function lamp(scene, x, y, z, color, intensity, dist) {
    const light = new THREE.PointLight(color, intensity, dist, 1.6);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  }

  function standPerson(api, opt) {
    const p = CDNS.makePerson(opt);
    p.position.set(opt.x, opt.y || 0, opt.z);
    p.rotation.y = opt.yaw || 0;
    api.scene.add(p);
    CDNS.people.push(p);
    return p;
  }

  function stockField(api) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const mats = CDNS.palette.map(function (c) {
      return new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 });
    });
    const buckets = mats.map(function () { return []; });
    const shelves = [0.55, 1.7, 2.9, 4.15, 5.4, 6.7];
    const orderSlots = [];
    for (let row = 0; row < 18; row++) {
      const z = 34 + row * 6.1;
      for (let bay = 0; bay < 18; bay++) {
        const x = -44 + bay * 5.15;
        if (Math.abs(x) < 4.2) continue;
        if (Math.abs(Math.abs(x) - 22) < 2.2) continue;
        [[-2, -0.6], [2, -0.6], [-2, 0.6], [2, 0.6]].forEach(function (p) {
          api.addBox(0.08, 7.3, 0.08, x + p[0], 3.65, z + p[1], 0xb7c0c8, { solid: false });
        });
        shelves.forEach(function (sy) {
          api.addBox(4.2, 0.05, 1.15, x, sy, z, 0x6d5a40, { solid: false });
        });
        api.block(x - 2.15, x + 2.15, 0, 7.4, z - 0.68, z + 0.68);
        CDNS.racks.push({ minx: x - 2.15, maxx: x + 2.15, minz: z - 0.7, maxz: z + 0.7 });
        for (let s = 0; s < shelves.length; s++) {
          const n = 3 + ((row + bay + s) % 2);
          for (let i = 0; i < n; i++) {
            const gi = (row * 17 + bay * 3 + s + i) % CDNS.goods.length;
            const tint = (row + bay * 2 + s + i) % mats.length;
            const bw = 0.55 + ((bay + i) % 3) * 0.12;
            const bh = 0.28 + ((s + row) % 3) * 0.1;
            const bd = 0.45 + ((i + s) % 2) * 0.12;
            const px = x - 1.15 + i * 0.85;
            const py = shelves[s] + bh / 2;
            buckets[tint].push(px, py, z, bw, bh, bd);
            if (i === 1 && orderSlots.length < CDNS.orders.length && (row * 3 + bay + s) % 5 === 0) {
              orderSlots.push({ x: px, y: py, z: z, rackX: x, aisleZ: z + 2.15 });
            }
          }
        }
      }
      if (row % 2 === 0) {
        const tube = api.addBox(3.2, 0.08, 0.18, 0, 8.6, z + 3, 0xf4f7ff, { solid: false, noShadow: true });
        tube.material = new THREE.MeshBasicMaterial({ color: row % 6 === 4 ? 0x2a2e34 : 0xf4f7ff });
        if (row % 4 === 0) lamp(api.scene, 0, 8.1, z + 3, 0xf4f7ff, row === 8 ? 4 : 9, 18);
      }
    }
    buckets.forEach(function (arr, mi) {
      const count = arr.length / 6;
      if (!count) return;
      const inst = new THREE.InstancedMesh(box, mats[mi], count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        dummy.position.set(arr[i * 6], arr[i * 6 + 1], arr[i * 6 + 2]);
        dummy.scale.set(arr[i * 6 + 3], arr[i * 6 + 4], arr[i * 6 + 5]);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      api.scene.add(inst);
    });
    CDNS.orders.forEach(function (order, i) {
      const slot = orderSlots[i] || { x: -12, y: 3.1, z: 40 + i * 6, rackX: -12, aisleZ: 42 + i * 6 };
      const pick = api.addBox(0.42, 0.32, 0.36, slot.x, slot.y, slot.z, i % 2 ? 0xd8d2c6 : 0x2d5a3a, { solid: false });
      pick.material.emissive = new THREE.Color(i % 2 ? 0x8a7a58 : 0x1f6a40);
      pick.material.emissiveIntensity = 0.7;
      order.mesh = pick;
      order.color = i % 2 ? 0xd8d2c6 : 0x2d5a3a;
      order.loc = "Aisle " + (Math.floor((slot.z - 34) / 6.1) + 1) + "  ·  bay near x " + Math.round(slot.rackX);
      const ux = slot.rackX > 0 ? slot.rackX - 1.7 : slot.rackX + 1.7;
      api.use(function () { return { x: ux, y: 1.5, z: slot.aisleZ }; }, function () {
        return "E  take " + order.item;
      }, function () { api.tryPick(order.id); }, 3.2);
    });
  }

  CDNS.buildWarehouse = function (api) {
    const wall = 0x3a4048;
    const h = 9.2;
    api.addBox(100, 0.2, 132, 0, 0.1, 84, 0x8a8e94, { floor: true, solid: false, rough: 0.8 });
    api.addBox(42, h, 0.35, -28, h / 2, 18, wall);
    api.addBox(42, h, 0.35, 28, h / 2, 18, wall);
    api.addBox(100, h, 0.35, 0, h / 2, 150, wall);
    api.addBox(0.35, h, 132, -50, h / 2, 84, wall);
    api.addBox(0.35, h, 132, 50, h / 2, 84, wall);
    api.addBox(7.2, h - 2.5, 0.35, 0, 2.5 + (h - 2.5) / 2, 18, wall);
    api.addBox(100, 0.2, 132, 0, 9.3, 84, 0x2a2e34, { solid: false });
    api.door({
      x: 0, z: 18, w: 1.7, h: 2.45, color: 0x6a5344, inward: -1,
      useX: 0, useZ: 16.6, open: "Open personnel door", shut: "Close personnel door"
    });
    api.sign("NIGHT DEPOT  —  PERSONNEL", 0, 3.5, 17.7, 0, 5.2, 0.42, "#2a2418", "#f0e2b0");
    api.addBox(0.55, 0.7, 0.12, -4.2, 1.5, 19.2, 0xc8b080, { solid: false, emit: 0x665030 });
    api.sign("TIME CLOCK", -4.2, 2.2, 19.3, 0, 1.5, 0.28, "#222", "#f0e6c8");
    api.use(function () { return { x: -4.2, y: 1.5, z: 19.6 }; }, function () {
      if (!api.hasClip()) return "Clock in — take clipboard";
      if (api.allDone()) return "Clock out";
      return "Time clock";
    }, function () { api.clockIn(); });

    api.addBox(4.2, 0.95, 1.3, 8, 0.48, 22, 0x4a4038);
    api.sign("PACK / SCAN", 8, 1.8, 22.8, 0, 2.2, 0.32, "#243028", "#d5e6cf");
    api.use(function () { return { x: 8, y: 1.2, z: 22.4 }; }, function () {
      const held = api.held();
      if (!held) return "Packing counter";
      if (held.progress === "carried") return "Scan barcode";
      if (held.progress === "scanned") return "Print label";
      return "Packing counter";
    }, function () { api.pack(); });
    lamp(api.scene, 8, 3.2, 22, 0xffe2b0, 5, 12);
    lamp(api.scene, 0, 4.6, 20, 0xeef3ff, 10, 16);

    api.addBox(4, 2.4, 2.6, 18, 1.2, 23, 0x3a342c, { solid: false });
    api.sign("DISPATCH", 18, 2.6, 24.2, 0, 1.8, 0.3, "#2a261e", "#ddd2b8");
    api.addBox(4, 2.4, 2.6, -18, 1.2, 23, 0x3a342c, { solid: false });
    api.sign("BREAK", -18, 2.6, 24.2, 0, 1.3, 0.3, "#2a241c", "#e6d2b0");
    api.addBox(1.2, 0.08, 0.7, 6, 0.16, 26, 0x24282c);
    api.addBox(0.12, 1.1, 0.5, 6.4, 0.7, 26, 0xe2a31a, { solid: false });

    for (let beam = 0; beam < 8; beam++) {
      api.addBox(100, 0.14, 0.22, 0, 8.9, 28 + beam * 15, 0x5c656e, { solid: false });
    }
    [-30, 30].forEach(function (x) {
      api.sign("ZONE " + (x < 0 ? "A" : "B"), x, 7.4, 30, 0, 1.6, 0.36, "#1c1c1c", "#f0d878");
    });
    stockField(api);
    const fill = new THREE.HemisphereLight(0xf2f6ff, 0x3a342c, 0.15);
    api.scene.add(fill);
    CDNS.depotFill = fill;
  };

  function windows(api, x, z, yaw, floors, seed) {
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < 3; c++) {
        const lit = (f + c + seed) % 4 !== 1;
        const wx = x + (c - 1) * 2.2;
        const wy = 1.6 + f * 3.15;
        const win = api.addBox(0.7, 1.05, 0.08, wx, wy, z, lit ? 0xffe6c4 : 0x14120e, { solid: false, emit: lit ? 0xffc890 : 0 });
        if (lit) win.material.emissiveIntensity = 0.85;
        win.rotation.y = yaw;
      }
    }
  }

  function furnishHall(api, x, z, y, seed) {
    api.addBox(0.5, 0.7, 0.5, x - 2.2, y + 0.35, z, 0x4a4034, { solid: false });
    api.addBox(0.9, 0.45, 0.35, x + 1.4, y + 0.25, z + 0.4, 0x3a342c, { solid: false });
    if (seed % 2 === 0) {
      api.addBox(0.35, 0.9, 0.35, x + 2.4, y + 0.45, z - 0.6, 0x2a2620, { solid: false });
    }
    const warm = new THREE.PointLight(0xffc98a, 0.35, 7, 2);
    warm.position.set(x, y + 2.4, z);
    api.scene.add(warm);
  }

  CDNS.buildApartment = function (api, b) {
    const rise = b.rise;
    const baseY = 0;
    const front = b.z + b.d / 2;
    const back = b.z - b.d / 2;
    api.addBox(b.w, 0.16, b.d, b.x, 0.08, b.z, 0x6a5e52, { floor: true, solid: false });
    for (let f = 1; f <= b.floors; f++) {
      api.addBox(b.w - 0.4, 0.14, b.d - 0.4, b.x, f * rise, b.z, 0x6a5e52, { floor: true, solid: false });
    }
    api.addBox(b.w, b.floors * rise + 1.2, 0.3, b.x, (b.floors * rise) / 2, back, b.wall);
    api.addBox(0.3, b.floors * rise + 1.2, b.d, b.x - b.w / 2, (b.floors * rise) / 2, b.z, b.wall);
    api.addBox(0.3, b.floors * rise + 1.2, b.d, b.x + b.w / 2, (b.floors * rise) / 2, b.z, b.wall);
    const doorW = 1.5;
    api.addBox((b.w - doorW) / 2, b.floors * rise + 1.2, 0.3, b.x - (doorW / 2 + (b.w - doorW) / 4), (b.floors * rise) / 2, front, b.wall);
    api.addBox((b.w - doorW) / 2, b.floors * rise + 1.2, 0.3, b.x + (doorW / 2 + (b.w - doorW) / 4), (b.floors * rise) / 2, front, b.wall);
    api.addBox(doorW, b.floors * rise + 1.2 - 2.4, 0.3, b.x, 2.4 + (b.floors * rise - 1.2) / 2, front, b.wall);
    api.door({
      x: b.x, z: front, w: 1.4, h: 2.35, color: 0x4a342c, inward: 1,
      useX: b.x, useZ: front + 1.3, open: "Enter " + b.name, shut: "Close door"
    });
    api.sign(b.addr, b.x, 3.3, front + 0.2, 0, 3.4, 0.32, "#3a241c", "#f4ead8");
    api.sign(b.name, b.x, 2.85, front + 0.2, 0, 2.8, 0.26, "#3a241c", "#e6d2b4");
    windows(api, b.x, front + 0.2, 0, Math.min(b.floors, 4), b.x);

    const shaftX = b.x - b.w / 2 + 2.4;
    const shaftZ = b.z + 1.2;
    api.addBox(0.12, b.floors * rise, 1.8, shaftX - 0.95, (b.floors * rise) / 2, shaftZ, 0x9aa2aa);
    api.addBox(0.12, b.floors * rise, 1.8, shaftX + 0.95, (b.floors * rise) / 2, shaftZ, 0x9aa2aa);
    api.addBox(1.9, b.floors * rise, 0.12, shaftX, (b.floors * rise) / 2, shaftZ - 0.9, 0x9aa2aa);

    const cab = new THREE.Group();
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.6 });
    const floorM = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.5), cabMat);
    floorM.position.y = 0.04;
    cab.add(floorM);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: 0xaaa49a, roughness: 0.5 }));
    ceil.position.y = 2.35;
    cab.add(ceil);
    [-0.78, 0.78].forEach(function (sx) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 1.4), cabMat);
      side.position.set(sx, 1.1, 0);
      cab.add(side);
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.06), cabMat);
    backWall.position.set(0, 1.1, -0.7);
    cab.add(backWall);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.7, 0.04), new THREE.MeshStandardMaterial({ color: 0x222018, roughness: 0.4 }));
    panel.position.set(0.62, 1.25, -0.2);
    cab.add(panel);
    cab.position.set(shaftX, 0, shaftZ);
    api.scene.add(cab);
    const lift = { id: b.id, x: shaftX, z: shaftZ, y: 0, target: 0, floors: b.floors, rise: rise, mesh: cab, door: 1 };
    CDNS.lifts.push(lift);

    for (let f = 0; f < b.floors; f++) {
      const y = f * rise;
      api.sign("FL " + (f + 1), shaftX + 1.3, y + 1.6, shaftZ, -Math.PI / 2, 0.7, 0.26, "#2a2420", "#f0d9a8");
      furnishHall(api, b.x + 1, shaftZ + 1.5, y, f + b.x);
      api.use(function () {
        return { x: shaftX + 1.15, y: y + 1.3, z: shaftZ + 0.95 };
      }, function () { return "Call elevator  ·  floor " + (f + 1); }, function () {
        lift.target = f;
        api.click();
      }, 1.7);
    }
    for (let f = 0; f < b.floors; f++) {
      (function (floor) {
        const row = floor - (b.floors - 1) / 2;
        api.use(function () {
          return { x: shaftX + 0.62, y: lift.y + 1.2 + row * 0.11, z: shaftZ - 0.2 };
        }, function () {
          if (Math.abs(api.player().x - shaftX) > 0.95 || Math.abs(api.player().z - shaftZ) > 0.9) return "";
          return "Button  ·  floor " + (floor + 1);
        }, function () {
          if (Math.abs(api.player().x - shaftX) > 0.95 || Math.abs(api.player().z - shaftZ) > 0.9) return;
          lift.target = floor;
          api.click();
        }, 1.15);
      })(f);
    }

    const stairX = b.x + b.w / 2 - 1.6;
    for (let s = 0; s < b.floors * 8; s++) {
      api.addBox(1.15, 0.1, 0.38, stairX, s * (rise / 8) + 0.05, b.z - 1 + (s % 8) * 0.36, 0xb8aa96, { floor: true, solid: false });
    }
    api.sign("STAIRS", stairX, 1.3, front - 1.2, Math.PI, 1.1, 0.24, "#2a2420", "#ddd4c4");

    b.units.forEach(function (u) {
      if (u.slot < 0) {
        api.addBox(2.4, 1.05, 0.7, b.x - 1, 0.55, b.z + 1.5, 0x4a3428);
        api.sign("RECEPTION", b.x - 1, 1.7, b.z + 2, 0, 1.8, 0.26, "#2a2218", "#f0e2c4");
        standPerson(api, Object.assign({ x: b.x - 1, y: 0, z: b.z + 0.6, yaw: 0 }, (CDNS.orders.filter(function (o) { return o.dest === u.dest; })[0] || {}).look));
        api.use(function () { return { x: b.x - 1, y: 1.1, z: b.z + 2 }; }, function () { return "Hand to front desk"; }, function () { api.deliver(u.dest); });
        return;
      }
      const y = (u.floor - 1) * rise;
      const dz = -1.2 + u.slot * 1.5;
      const doorZ = b.z - 2 + dz;
      api.sign(u.unit + "  " + u.who, b.x - 1, y + 1.7, doorZ, Math.PI / 2, 1.1, 0.26, "#3a2c22", "#f4ead0");
      const order = CDNS.orders.filter(function (o) { return o.dest === u.dest; })[0];
      standPerson(api, Object.assign({ x: b.x - 2.2, y: y, z: doorZ, yaw: Math.PI / 2 }, order ? order.look : {}));
      api.use(function () { return { x: b.x - 0.4, y: y + 1.2, z: doorZ }; }, function () {
        return "Deliver  ·  " + u.unit;
      }, function () { api.deliver(u.dest); }, 2.2);
    });
    lamp(api.scene, b.x, 2.8, front - 1, 0xffe2c0, 0.8, 10);
  };

  function car(api, x, z, yaw, color) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: color, roughness: 0.45, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.7, 1.7), paint);
    body.position.y = 0.55;
    g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 1.55), paint);
    cab.position.set(-0.2, 1.1, 0);
    g.add(cab);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 1.45), new THREE.MeshStandardMaterial({
      color: 0x9eb4c6, roughness: 0.1, transparent: true, opacity: 0.45
    }));
    glass.position.set(-0.15, 1.15, 0);
    g.add(glass);
    const wheel = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10);
    const tire = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
    [[1.3, 0.85], [1.3, -0.85], [-1.3, 0.85], [-1.3, -0.85]].forEach(function (w) {
      const m = new THREE.Mesh(wheel, tire);
      m.rotation.z = Math.PI / 2;
      m.position.set(w[0], 0.3, w[1]);
      g.add(m);
    });
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    api.scene.add(g);
  }

  function house(api, x, z, w, h, d, color, floors) {
    api.addBox(w, h, d, x, h / 2, z, color, { solid: true });
    const roof = api.addBox(w + 0.4, 0.4, d + 0.4, x, h + 0.2, z, 0x2a241c, { solid: false });
    roof.material.roughness = 0.95;
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < 2; c++) {
        const lit = (f + c + Math.round(x)) % 3 !== 0;
        const win = api.addBox(0.55, 0.7, 0.08, x + (c - 0.5) * w * 0.35, 1.4 + f * 2.4, z + d / 2 + 0.02, lit ? 0xffe2b8 : 0x12100e, { solid: false, emit: lit ? 0xffc890 : 0 });
        if (lit) win.material.emissiveIntensity = 0.8;
      }
    }
    api.addBox(0.7, 1.6, 0.12, x, 0.8, z + d / 2 + 0.05, 0x3a2c24, { solid: false });
  }

  CDNS.buildGas = function (api) {
    const x = 62;
    const z = -28;
    api.addBox(16, 0.08, 12, x, 0.04, z, 0x2a2c30, { floor: true, solid: false, rough: 0.9 });
    api.addBox(11, 0.15, 7, x - 1, 3.3, z - 1, 0x242028, { solid: false });
    [-4, 4].forEach(function (dx) {
      api.addBox(0.18, 3.2, 0.18, x - 1 + dx, 1.6, z - 4, 0x3a4046);
      api.addBox(0.18, 3.2, 0.18, x - 1 + dx, 1.6, z + 2, 0x3a4046);
    });
    api.addBox(7, 3.2, 5, x + 6, 1.6, z - 1, 0x3a3438);
    api.addBox(2.2, 2.3, 0.1, x + 3.6, 1.3, z - 1, 0x1a1818, { solid: false });
    api.sign("MOTH LANE FUEL", x - 1, 4.1, z + 3.2, 0, 4.2, 0.45, "#1a120c", "#e6c56a");
    api.sign("OPEN", x + 6, 3.4, z + 1.6, 0, 1.2, 0.4, "#201810", "#c45a4a");
    [-2.2, 2.2].forEach(function (dx) {
      api.addBox(0.5, 1.2, 0.8, x - 1 + dx, 0.6, z, 0xc2b49a);
      api.addBox(0.15, 1.6, 0.15, x - 1 + dx, 1.5, z, 0x222);
      api.addBox(0.7, 0.08, 0.7, x - 1 + dx, 2.2, z, 0x333);
    });
    api.sign("4.79", x - 1, 2.5, z + 1.4, 0, 0.8, 0.4, "#14180c", "#d6e27a");
    lamp(api.scene, x - 1, 3.1, z, 0xffe0a0, 2.2, 14);
    const flicker = lamp(api.scene, x + 6, 2.6, z + 1, 0xffb090, 1.4, 8);
    CDNS.gasFlicker = flicker;
    standPerson(api, {
      x: x + 6.4, y: 0, z: z - 1.4, yaw: Math.PI, skin: 0xb09888, shirt: 0x3a1012, pants: 0x1a1a1a, hair: 0x1a1816, coat: 0x2a1014, height: 1.08
    });
    api.use(function () { return { x: x + 5.2, y: 1.2, z: z + 0.4 }; }, function () {
      return "The counter is open. Nothing on your sheet is here.";
    }, function () { api.say("The attendant does not look up. The pump numbers keep rolling."); }, 2.4);
  };

  CDNS.buildCity = function (api) {
    api.addBox(520, 0.12, 14, 230, 0.02, -10, 0x1a1c22, { floor: true, solid: false, rough: 0.92 });
    for (let i = 0; i < 28; i++) {
      api.addBox(2.2, 0.04, 0.18, 20 + i * 16, 0.06, -10, 0xd8d2b0, { solid: false });
    }
    api.addBox(520, 0.04, 0.15, 230, 0.05, -16.6, 0xb7b1a4, { solid: false });
    api.addBox(520, 0.04, 0.15, 230, 0.05, -3.4, 0xb7b1a4, { solid: false });
    for (let i = 0; i < 16; i++) {
      const x = 24 + i * 28;
      streetPole(api, x, -17.2);
      streetPole(api, x + 12, -2.6);
    }
    CDNS.buildings.forEach(function (b) { CDNS.buildApartment(api, b); });
    CDNS.buildGas(api);
    const skips = CDNS.buildings.map(function (b) { return b.x; });
    for (let i = 0; i < 16; i++) {
      const x = 80 + i * 24;
      if (skips.some(function (s) { return Math.abs(s - x) < 16; })) continue;
      const h = 6 + (i % 5) * 2.2;
      const colors = [0x3a444c, 0x4a3a32, 0x2c3038, 0x53483c, 0x3e2e32];
      const names = ["PAWN", "LAUNDRY", "CLOSED", "KEYS CUT", "NOODLES", "NIGHT CLINIC", "LOCKS", "VIDEO", "DRY GOODS", "TATTOO", "CHECK CASH", "MOTEL"];
      const hz = -36 - (i % 3) * 2;
      house(api, x, hz, 8 + (i % 3), h, 8, colors[i % colors.length], 1 + (i % 3));
      api.sign(names[i % names.length], x, 2.4, hz + 4.2, 0, 2.2, 0.32, "#1a120e", "#f0d8a0");
      if (i % 2 === 0) car(api, x - 3, -6.2, Math.PI / 2, [0x1a2228, 0x3a2424, 0x2a2e24, 0x22262c][i % 4]);
    }
    for (let i = 0; i < 8; i++) {
      const x = 90 + i * 40;
      house(api, x, 6, 9, 7 + (i % 4) * 1.5, 8, [0x52463c, 0x3a4440, 0x40362e, 0x2c3440][i % 4], 2);
    }
    api.addBox(2.6, 0.12, 1.3, 36, 2.4, -14, 0x3a4048, { solid: false });
    api.addBox(0.08, 2.3, 0.08, 34.8, 1.15, -14, 0x3a4048);
    api.addBox(0.08, 2.3, 0.08, 37.2, 1.15, -14, 0x3a4048);
    api.sign("BUS", 36, 1.2, -14.8, 0, 0.8, 0.28, "#22220c", "#e6e2a0");
    standPerson(api, { x: 36, y: 0, z: -13.6, yaw: 0.4, skin: 0xb08a6e, shirt: 0x1c2430, pants: 0x14161a, hair: 0x0e0c0a, coat: 0x12161c });
    api.sign("HOLT", 100, 2.4, -6.2, Math.PI, 1.4, 0.32, "#1a1a1a", "#f4f0e4");
    api.sign("MERCER", 170, 2.4, -6.2, Math.PI, 1.6, 0.32, "#1a1a1a", "#f4f0e4");
    api.sign("KEENE", 244, 2.4, -6.2, Math.PI, 1.4, 0.32, "#1a1a1a", "#f4f0e4");
    api.sign("SILT", 320, 2.4, -6.2, Math.PI, 1.2, 0.32, "#1a1a1a", "#f4f0e4");
    api.sign("MARROW", 396, 2.4, -6.2, Math.PI, 1.6, 0.32, "#1a1a1a", "#f4f0e4");
  };

  function streetPole(api, x, z) {
    api.addBox(0.1, 5.6, 0.1, x, 2.8, z, 0x2c3136);
    const head = api.addBox(0.7, 0.08, 0.28, x, 5.5, z, 0xfff6df, { solid: false });
    head.material = new THREE.MeshBasicMaterial({ color: 0xfff6df });
    if (((Math.round(x) + Math.round(z)) % 56) === 0) {
      lamp(api.scene, x, 5.2, z, 0xffe0b0, 2.4, 18);
    }
  }

  CDNS.rackBlocks = function (x, z) {
    for (let i = 0; i < CDNS.racks.length; i++) {
      const r = CDNS.racks[i];
      if (x > r.minx && x < r.maxx && z > r.minz && z < r.maxz) return true;
    }
    return false;
  };
})();
