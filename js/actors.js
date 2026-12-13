/* People, the driver's hands, and the figure in the aisles. */
window.CDNS = window.CDNS || {};

(function () {
  const geos = {};
  function geo(key, build) {
    if (!geos[key]) geos[key] = build();
    return geos[key];
  }

  function rgb(c, v) {
    v = v == null ? 1 : v;
    return "rgb(" + Math.min(255, ((c >> 16) & 255) * v | 0) + "," + Math.min(255, ((c >> 8) & 255) * v | 0) + "," + Math.min(255, (c & 255) * v | 0) + ")";
  }

  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  let fabric = null;
  let pore = null;
  function poreTex() {
    if (pore) return pore;
    pore = canvasTexture(128, 128, function (g, w, h) {
      g.fillStyle = "#f4f1ee";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2800; i++) {
        const a = 0.04 + Math.random() * 0.1;
        g.fillStyle = Math.random() < 0.55 ? "rgba(90,40,30," + a + ")" : "rgba(255,255,255," + (a * 0.45) + ")";
        g.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3);
      }
    });
    pore.wrapS = pore.wrapT = THREE.RepeatWrapping;
    pore.repeat.set(2, 2);
    return pore;
  }

  function fabricTex() {
    if (fabric) return fabric;
    fabric = canvasTexture(128, 128, function (g, w, h) {
      g.fillStyle = "#d8d8d8";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        g.fillStyle = "rgba(0,0,0," + (0.05 + Math.random() * 0.05) + ")";
        g.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 2) {
        g.fillStyle = "rgba(255,255,255," + (0.03 + Math.random() * 0.04) + ")";
        g.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 12; i++) {
        g.fillStyle = "rgba(0,0,0,0.06)";
        g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 2 + Math.random() * 3);
      }
    });
    fabric.wrapS = fabric.wrapT = THREE.RepeatWrapping;
    fabric.repeat.set(3, 3);
    return fabric;
  }

  function faceTex(skin, hair, seed, female) {
    return canvasTexture(256, 256, function (g, w, h) {
      g.fillStyle = rgb(skin);
      g.fillRect(0, 0, w, h);
      const shade = g.createRadialGradient(128, 120, 30, 128, 128, 150);
      shade.addColorStop(0, "rgba(255,240,230,0.10)");
      shade.addColorStop(1, "rgba(40,20,10,0.35)");
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      g.save();
      g.setTransform(1, 0, 0, 0.71, 0, 58);
      [86, 170].forEach(function (x) {
        const sock = g.createRadialGradient(x, 104, 4, x, 104, 34);
        sock.addColorStop(0, "rgba(50,25,15,0.45)");
        sock.addColorStop(1, "rgba(50,25,15,0)");
        g.fillStyle = sock;
        g.fillRect(x - 40, 70, 80, 70);
        g.fillStyle = "rgba(30,15,10,0.55)";
        g.beginPath();
        g.ellipse(x, 98, 18, 3, 0, Math.PI, 0);
        g.fill();
        g.strokeStyle = "rgba(40,20,12,0.5)";
        g.lineWidth = 1.5;
        g.beginPath();
        g.ellipse(x, 112, 14, 4, 0, 0.2, Math.PI - 0.2);
        g.stroke();
      });
      g.strokeStyle = rgb(hair, 0.9);
      g.lineCap = "round";
      g.lineWidth = female ? 4 : 7;
      [[60, 112, 84, 72], [196, 144, 172, 72]].forEach(function (b) {
        g.beginPath();
        g.moveTo(b[0], 84);
        g.quadraticCurveTo(b[3] + (b[0] < 128 ? 10 : -10), b[3], b[1], 80);
        g.stroke();
      });
      const nose = g.createLinearGradient(118, 0, 140, 0);
      nose.addColorStop(0, "rgba(60,30,20,0.25)");
      nose.addColorStop(0.5, "rgba(255,240,230,0.12)");
      nose.addColorStop(1, "rgba(60,30,20,0.3)");
      g.fillStyle = nose;
      g.fillRect(116, 100, 26, 60);
      g.fillStyle = "rgba(40,18,12,0.5)";
      g.beginPath();
      g.ellipse(119, 162, 5, 3, 0.3, 0, Math.PI * 2);
      g.ellipse(137, 162, 5, 3, -0.3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(200,90,80,0.12)";
      g.beginPath();
      g.ellipse(76, 150, 22, 14, 0, 0, Math.PI * 2);
      g.ellipse(180, 150, 22, 14, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = female ? "rgba(150,50,55,0.85)" : "rgba(120,60,55,0.7)";
      g.beginPath();
      g.moveTo(100, 196);
      g.quadraticCurveTo(128, 186, 156, 196);
      g.quadraticCurveTo(128, 212, 100, 196);
      g.fill();
      g.strokeStyle = "rgba(40,15,12,0.7)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(102, 196);
      g.quadraticCurveTo(128, 200, 154, 196);
      g.stroke();
      g.strokeStyle = "rgba(40,20,12,0.25)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(96, 170); g.quadraticCurveTo(100, 186, 98, 196);
      g.moveTo(160, 170); g.quadraticCurveTo(156, 186, 158, 196);
      g.stroke();
      if (!female && seed % 3 !== 0) {
        for (let i = 0; i < 1400; i++) {
          const a = Math.random() * Math.PI;
          const rr = 60 + Math.random() * 60;
          const x = 128 + Math.cos(a) * rr * 0.9;
          const y = 150 + Math.sin(a) * rr * 0.75;
          if (y < 170 && Math.abs(x - 128) < 60) continue;
          g.fillStyle = "rgba(20,14,10,0.18)";
          g.fillRect(x, y, 1.4, 1.4);
        }
      }
      g.restore();
      g.fillStyle = rgb(hair);
      g.fillRect(0, 0, w, 46);
      for (let i = 0; i < 500; i++) {
        g.fillRect(Math.random() * w, 40 + Math.random() * 12, 1.5, 4 + Math.random() * 8);
      }
      for (let i = 0; i < 2500; i++) {
        g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.04)";
        g.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
      }
    });
  }

  function mesh(parent, geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function torsoGeo(key, pts) {
    return geo(key, function () {
      const g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 20);
      g.scale(1, 1, 0.66);
      return g;
    });
  }

  CDNS.makePerson = function (opt) {
    opt = opt || {};
    const seed = Math.abs(opt.seed | 0) + ((opt.skin || 0) % 97);
    const female = opt.female != null ? opt.female : seed % 2 === 1;
    const g = new THREE.Group();
    const height = opt.height || 1;
    g.scale.setScalar(height * (female ? 0.95 : 1));
    const skinPalette = [0xe0b89a, 0xc48a62, 0x8d552f, 0xd7a07c, 0xa86b42, 0x6e422c, 0xf0c8aa, 0x5c3828];
    const skinC = opt.skin || skinPalette[seed % skinPalette.length];
    const hairC = opt.hair || [0x1a120e, 0x3a2414, 0x0e0c0a, 0x6a5030, 0x2a1c14, 0xc8b48a][seed % 6];
    const skin = new THREE.MeshStandardMaterial({ color: skinC, map: poreTex(), roughness: 0.7 });
    const cloth = new THREE.MeshStandardMaterial({ color: opt.shirt || 0x243044, roughness: 0.86, map: fabricTex() });
    const pants = new THREE.MeshStandardMaterial({ color: opt.pants || 0x1c1e24, roughness: 0.9, map: fabricTex() });
    const hairM = new THREE.MeshStandardMaterial({ color: hairC, roughness: 0.75 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
    const coatC = opt.coat || 0;
    const coat = coatC ? new THREE.MeshStandardMaterial({ color: coatC, roughness: 0.9, map: fabricTex(), side: THREE.DoubleSide }) : null;

    const body = new THREE.Group();
    g.add(body);
    const legs = [];
    [-1, 1].forEach(function (side) {
      const hipJ = new THREE.Group();
      hipJ.position.set(side * 0.085, 0.92, 0);
      body.add(hipJ);
      mesh(hipJ, geo("thigh", function () { return new THREE.CylinderGeometry(0.078, 0.058, 0.44, 12); }), pants, 0, -0.22, 0);
      const knee = new THREE.Group();
      knee.position.y = -0.44;
      hipJ.add(knee);
      mesh(knee, geo("kneecap", function () { return new THREE.SphereGeometry(0.058, 10, 8); }), pants, 0, 0, 0);
      mesh(knee, geo("shin", function () { return new THREE.CylinderGeometry(0.056, 0.042, 0.4, 12); }), pants, 0, -0.2, 0);
      const foot = mesh(knee, geo("shoe", function () { return new THREE.CapsuleGeometry(0.045, 0.15, 4, 10); }), shoe, 0, -0.43, 0.04);
      foot.rotation.x = Math.PI / 2;
      foot.scale.set(1.05, 1, 0.7);
      legs.push(hipJ);
    });
    mesh(body, geo("pelvis", function () { return new THREE.SphereGeometry(0.15, 14, 10); }), pants, 0, 0.94, 0).scale.set(1.08, 0.62, 0.72);
    const beltM = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.5 });
    mesh(body, geo("belt", function () { return new THREE.CylinderGeometry(0.152, 0.152, 0.04, 20); }), beltM, 0, 1.0, 0).scale.set(1, 1, 0.68);

    const spine = new THREE.Group();
    spine.position.y = 0.98;
    body.add(spine);
    const torsoPts = female
      ? [[0.001, 0], [0.145, 0], [0.13, 0.12], [0.118, 0.2], [0.135, 0.3], [0.15, 0.36], [0.15, 0.42], [0.16, 0.47], [0.12, 0.52], [0.05, 0.55], [0.001, 0.555]]
      : [[0.001, 0], [0.148, 0], [0.145, 0.1], [0.142, 0.2], [0.152, 0.3], [0.168, 0.4], [0.18, 0.46], [0.165, 0.51], [0.09, 0.55], [0.001, 0.56]];
    const torso = mesh(spine, torsoGeo(female ? "torsoF" : "torsoM", torsoPts), cloth, 0, 0, 0);
    const chest = torso;
    if (coat) {
      const coatGeo = geo("coat", function () {
        const pts = [[0.165, -0.2], [0.162, 0], [0.16, 0.2], [0.17, 0.32], [0.185, 0.42], [0.195, 0.47], [0.175, 0.52], [0.1, 0.56]];
        const lg = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 20, 0.28, Math.PI * 2 - 0.56);
        lg.scale(1, 1, 0.7);
        return lg;
      });
      mesh(spine, coatGeo, coat, 0, 0, 0);
      [-1, 1].forEach(function (k) {
        const lapel = mesh(spine, geo("lapel", function () { return new THREE.BoxGeometry(0.05, 0.2, 0.01); }), coat, k * 0.055, 0.42, 0.12);
        lapel.rotation.z = k * 0.35;
      });
    }
    const collar = mesh(spine, geo("collar", function () { return new THREE.TorusGeometry(0.06, 0.014, 6, 16); }), coat || cloth, 0, 0.545, 0.005);
    collar.rotation.x = Math.PI / 2;
    const btnM = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.4 });
    if (!coat) for (let i = 0; i < 4; i++) mesh(spine, geo("btn", function () { return new THREE.SphereGeometry(0.007, 6, 4); }), btnM, 0, 0.12 + i * 0.11, female ? 0.1 + (i > 2 ? 0.01 : 0) : 0.1 + i * 0.006);
    mesh(spine, geo("neck", function () { return new THREE.CylinderGeometry(0.045, 0.054, 0.12, 12); }), skin, 0, 0.6, 0);

    const head = new THREE.Group();
    head.position.set(0, 0.74, 0.012);
    spine.add(head);
    const skull = mesh(head, geo("skull", function () { return new THREE.SphereGeometry(0.096, 24, 18); }), skin, 0, 0.01, -0.008);
    skull.scale.set(0.9, 1.08, 0.96);
    const jaw = mesh(head, geo("jaw", function () { return new THREE.SphereGeometry(0.07, 16, 12); }), skin, 0, -0.052, 0.016);
    jaw.scale.set(female ? 0.76 : 0.94, 0.58, 0.78);
    const chin = mesh(head, geo("chin", function () { return new THREE.SphereGeometry(0.026, 12, 8); }), skin, 0, -0.086, 0.042);
    chin.scale.set(female ? 0.75 : 1, 0.65, 0.75);
    const brow = mesh(head, geo("brow", function () { return new THREE.BoxGeometry(0.11, 0.012, 0.02); }), skin, 0, 0.038, 0.07);
    brow.rotation.x = -0.4;
    [-1, 1].forEach(function (k) {
      const cheek = mesh(head, geo("cheek", function () { return new THREE.SphereGeometry(0.028, 10, 8); }), skin, k * 0.052, -0.028, 0.042);
      cheek.scale.set(1.15, 0.65, 0.55);
    });
    const white = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.22 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x100c0a, roughness: 0.3 });
    const irisM = new THREE.MeshStandardMaterial({ color: [0x3a2414, 0x2a4a62, 0x3d5a32, 0x1a140e, 0x6a5a32][seed % 5], roughness: 0.18 });
    const lip = new THREE.MeshStandardMaterial({ color: female ? 0xc45a58 : 0xa85a52, roughness: 0.42 });
    [-1, 1].forEach(function (k) {
      const socket = mesh(head, geo("socket", function () { return new THREE.SphereGeometry(0.016, 10, 8); }), dark, k * 0.028, 0.012, 0.055);
      socket.scale.set(1.15, 0.62, 0.45);
      mesh(head, geo("eye", function () { return new THREE.SphereGeometry(0.0105, 14, 12); }), white, k * 0.028, 0.011, 0.062);
      mesh(head, geo("iris", function () { return new THREE.SphereGeometry(0.0054, 12, 8); }), irisM, k * 0.028, 0.011, 0.07);
      mesh(head, geo("pupil", function () { return new THREE.SphereGeometry(0.0026, 8, 6); }), dark, k * 0.028, 0.011, 0.074);
      const lid = mesh(head, geo("lid", function () { return new THREE.SphereGeometry(0.012, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); }), skin, k * 0.028, 0.016, 0.06);
      lid.rotation.x = -0.55;
      const lash = mesh(head, geo("lash", function () { return new THREE.BoxGeometry(0.02, 0.003, 0.004); }), hairM, k * 0.028, 0.02, 0.072);
      lash.rotation.x = -0.5;
      const ear = mesh(head, geo("ear", function () { return new THREE.SphereGeometry(0.018, 10, 8); }), skin, k * 0.084, -0.01, -0.01);
      ear.scale.set(0.32, 0.95, 0.5);
      const bowl = mesh(head, geo("earbowl", function () { return new THREE.SphereGeometry(0.01, 8, 6); }), skin, k * 0.096, -0.006, 0);
      bowl.scale.set(0.4, 0.65, 0.28);
      const eb = mesh(head, geo("ebrow", function () { return new THREE.BoxGeometry(0.024, 0.004, 0.006); }), hairM, k * 0.028, 0.026, 0.074);
      eb.rotation.z = female ? -k * 0.18 : k * 0.08;
      eb.rotation.x = -0.35;
    });
    const bridge = mesh(head, geo("nbridge", function () { return new THREE.BoxGeometry(0.01, 0.03, 0.012); }), skin, 0, 0.002, 0.078);
    bridge.rotation.x = -0.2;
    const tip = mesh(head, geo("nosetip", function () { return new THREE.SphereGeometry(0.01, 12, 8); }), skin, 0, -0.016, 0.086);
    tip.scale.set(1.05, 0.7, 0.8);
    [-1, 1].forEach(function (k) {
      const wing = mesh(head, geo("wing", function () { return new THREE.SphereGeometry(0.006, 8, 6); }), skin, k * 0.008, -0.02, 0.08);
      wing.scale.set(1, 0.5, 0.65);
    });
    mesh(head, geo("slot", function () { return new THREE.BoxGeometry(0.026, 0.003, 0.004); }), dark, 0, -0.052, 0.078);
    const upLip = mesh(head, geo("ulip", function () { return new THREE.SphereGeometry(0.012, 10, 8); }), lip, 0, -0.047, 0.08);
    upLip.scale.set(1.15, 0.28, 0.35);
    const loLip = mesh(head, geo("llip", function () { return new THREE.SphereGeometry(0.011, 10, 8); }), lip, 0, -0.056, 0.078);
    loLip.scale.set(1.05, 0.32, 0.32);
    const style = opt.hairStyle != null ? opt.hairStyle : (female ? [1, 2, 4][seed % 3] : [0, 0, 3, 4][seed % 4]);
    if (style !== 3) {
      const cap = mesh(head, geo("haircap", function () { return new THREE.SphereGeometry(0.108, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58); }), hairM, 0, 0.012, -0.012);
      cap.scale.set(1.0, 0.92, 1.04);
      cap.rotation.x = -0.42;
      const fringe = mesh(head, geo("fringe", function () { return new THREE.BoxGeometry(0.12, 0.02, 0.03); }), hairM, 0, 0.04, 0.07);
      fringe.rotation.x = -0.5;
      if (style === 1) {
        [-1, 1].forEach(function (k) {
          const sideH = mesh(head, geo("sidehair", function () { return new THREE.SphereGeometry(0.03, 8, 6); }), hairM, k * 0.07, -0.02, 0);
          sideH.scale.set(0.55, 1.8, 0.7);
        });
      }
    }
    if (style === 1) {
      const back = mesh(head, geo("hairlong", function () { return new THREE.CylinderGeometry(0.1, 0.12, 0.26, 16, 1, true, 0.9, Math.PI * 2 - 1.8); }), hairM, 0, -0.09, -0.01);
      back.material = hairM.clone();
      back.material.side = THREE.DoubleSide;
      back.scale.set(0.95, 1, 1);
    } else if (style === 2) {
      mesh(head, geo("bun", function () { return new THREE.SphereGeometry(0.045, 12, 10); }), hairM, 0, 0.09, -0.08);
    } else if (style === 4) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        if (Math.sin(a) > 0.55) continue;
        const curl = mesh(head, geo("curl", function () { return new THREE.IcosahedronGeometry(0.03, 0); }), hairM, Math.cos(a) * 0.085, 0.06 + (i % 3) * 0.015, Math.sin(a) * 0.09 - 0.01);
        curl.rotation.set(i, i * 2, 0);
      }
    }
    if (seed % 5 === 2) {
      const frameM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.6 });
      [-1, 1].forEach(function (k) {
        const rim = mesh(head, geo("rim", function () { return new THREE.TorusGeometry(0.019, 0.0025, 6, 16); }), frameM, k * 0.034, 0.012, 0.099);
        rim.scale.y = 0.8;
      });
      mesh(head, geo("bridge", function () { return new THREE.BoxGeometry(0.03, 0.003, 0.003); }), frameM, 0, 0.016, 0.1);
    }

    const sleeve = coat || cloth;
    const arms = [];
    [-1, 1].forEach(function (side) {
      const sh = new THREE.Group();
      sh.position.set(side * (female ? 0.17 : 0.2), 0.48, 0);
      spine.add(sh);
      const delt = mesh(sh, geo("delt", function () { return new THREE.SphereGeometry(0.055, 12, 10); }), sleeve, side * 0.01, 0.02, 0);
      delt.scale.set(1.35, 0.62, 0.85);
      mesh(sh, geo("uarm", function () { return new THREE.CylinderGeometry(0.052, 0.04, 0.28, 12); }), sleeve, 0, -0.15, 0);
      const el = new THREE.Group();
      el.position.y = -0.28;
      sh.add(el);
      mesh(el, geo("elb", function () { return new THREE.SphereGeometry(0.042, 10, 8); }), sleeve, 0, 0, 0);
      mesh(el, geo("farm", function () { return new THREE.CylinderGeometry(0.04, 0.032, 0.24, 12); }), sleeve, 0, -0.12, 0);
      mesh(el, geo("cuff", function () { return new THREE.CylinderGeometry(0.034, 0.032, 0.03, 10); }), sleeve, 0, -0.23, 0);
      mesh(el, geo("wrist", function () { return new THREE.CylinderGeometry(0.02, 0.022, 0.028, 10); }), skin, 0, -0.255, 0);
      const hand = new THREE.Group();
      hand.position.set(0, -0.27, 0.004);
      hand.rotation.x = 0.15;
      el.add(hand);
      const palm = mesh(hand, geo("phand", function () { return new THREE.SphereGeometry(0.032, 10, 8); }), skin, 0, -0.02, 0.006);
      palm.scale.set(0.85, 1.05, 0.5);
      for (let f = 0; f < 4; f++) {
        const fg = new THREE.Group();
        fg.position.set((f - 1.5) * 0.012, -0.042, 0.01);
        fg.rotation.x = 0.45 + (f === 0 || f === 3 ? 0.12 : 0);
        hand.add(fg);
        const fl = f === 1 ? 0.042 : f === 3 ? 0.03 : 0.036;
        mesh(fg, geo("pfing", function () { return new THREE.CapsuleGeometry(0.0065, 0.02, 3, 6); }), skin, 0, -fl * 0.45, 0).scale.y = fl / 0.032;
      }
      const th = new THREE.Group();
      th.position.set(side * 0.024, -0.012, 0.012);
      th.rotation.z = -side * 0.9;
      th.rotation.x = 0.3;
      hand.add(th);
      mesh(th, geo("pthumb", function () { return new THREE.CapsuleGeometry(0.007, 0.02, 3, 6); }), skin, 0, -0.016, 0);
      sh.rotation.z = side * 0.07;
      el.rotation.x = -0.12;
      arms.push({ sh: sh, el: el, side: side });
    });
    g.userData = { body: body, spine: spine, head: head, chest: chest, arms: arms, legs: legs, reach: 0, reachAmt: 0, look: 0, seed: seed };
    return g;
  };

  CDNS.tickPeople = function (list, time, player, dt) {
    dt = dt || 0.016;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const u = p.userData;
      if (!u.spine || !p.visible) continue;
      const ph = time + u.seed * 1.7;
      u.chest.scale.set(1, 1 + Math.sin(ph * 1.5) * 0.012, 1 + Math.sin(ph * 1.5) * 0.018);
      u.body.position.x = Math.sin(ph * 0.31) * 0.018;
      u.body.rotation.z = Math.sin(ph * 0.31) * 0.025;
      u.spine.rotation.z = -Math.sin(ph * 0.31) * 0.03;
      u.spine.rotation.x = Math.sin(ph * 0.5) * 0.015;
      u.legs[0].rotation.z = 0.02 + Math.max(0, Math.sin(ph * 0.31)) * 0.03;
      u.legs[1].rotation.z = -0.02 + Math.min(0, Math.sin(ph * 0.31)) * 0.03;
      let want = 0;
      if (player) {
        const dx = player.x - p.position.x;
        const dz = player.z - p.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 8) {
          let a = Math.atan2(dx, dz) - p.rotation.y;
          while (a > Math.PI) a -= Math.PI * 2;
          while (a < -Math.PI) a += Math.PI * 2;
          if (Math.abs(a) < 1.9) want = Math.max(-1.0, Math.min(1.0, a));
        }
      }
      u.look += (want - u.look) * Math.min(1, dt * 2.5);
      u.head.rotation.y = u.look * 0.8;
      u.spine.rotation.y = u.look * 0.2;
      u.head.rotation.x = Math.sin(ph * 0.4) * 0.03;
      u.head.rotation.z = Math.sin(ph * 0.27) * 0.04;
      u.reachAmt += (u.reach - u.reachAmt) * Math.min(1, dt * 3);
      for (let a = 0; a < u.arms.length; a++) {
        const arm = u.arms[a];
        const r = arm.side > 0 ? u.reachAmt : 0;
        arm.sh.rotation.x = Math.sin(ph * 0.8 + a) * 0.035 - r * 1.15;
        arm.sh.rotation.z = arm.side * (0.07 + Math.sin(ph * 0.31) * 0.015) - arm.side * r * 0.25;
        arm.el.rotation.x = -0.12 - r * 0.35;
      }
    }
  };

  const UP = new THREE.Vector3(0, 1, 0);
  const span = new THREE.Vector3();
  const wristP = new THREE.Vector3();
  const elbowP = new THREE.Vector3();

  function placeLimb(m, a, b, baseLen) {
    span.subVectors(b, a);
    const len = span.length() || 0.001;
    m.position.copy(a).addScaledVector(span, 0.5);
    m.quaternion.setFromUnitVectors(UP, span.multiplyScalar(1 / len));
    m.scale.set(1, len / baseLen, 1);
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  const _side = new THREE.Vector3();
  const _bit = new THREE.Vector3();
  function fingerGeometry(len, rad, curl) {
    const around = 14;
    const steps = 12;
    const along = 18;
    const positions = [];
    const index = [];
    const pts = [];
    let ang = 0.06;
    let y = 0;
    let z = 0;
    for (let i = 0; i <= steps; i++) {
      pts.push(new THREE.Vector3(0, y, z));
      const t = i / steps;
      ang += (0.1 + curl * 0.55) * (0.35 + t) / steps;
      const dl = len / steps;
      z -= Math.cos(ang) * dl;
      y -= Math.sin(ang) * dl;
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    function radAt(t) {
      return rad * (1.0 - t * 0.22);
    }
    function pushRing(center, tangent, radius) {
      _side.crossVectors(tangent, UP);
      if (_side.lengthSq() < 1e-8) _side.set(1, 0, 0);
      _side.normalize();
      _bit.crossVectors(_side, tangent).normalize();
      const base = positions.length / 3;
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        positions.push(
          center.x + (_side.x * c + _bit.x * s) * radius,
          center.y + (_side.y * c + _bit.y * s) * radius,
          center.z + (_side.z * c + _bit.z * s) * radius
        );
      }
      return base;
    }
    const rings = [];
    for (let i = 0; i <= along; i++) {
      const t = Math.min(0.999, i / along);
      rings.push(pushRing(curve.getPointAt(t), curve.getTangentAt(t).normalize(), radAt(i / along)));
    }
    const tipR = radAt(1);
    const tipCenter = curve.getPointAt(0.999);
    const tipT = curve.getTangentAt(0.999).normalize();
    for (let i = 1; i <= 7; i++) {
      const a = (i / 7) * (Math.PI / 2);
      const center = tipCenter.clone().addScaledVector(tipT, Math.sin(a) * tipR);
      if (i === 7) {
        positions.push(center.x, center.y, center.z);
        rings.push(-1);
      } else {
        rings.push(pushRing(center, tipT, Math.cos(a) * tipR));
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      const a0 = rings[i];
      const b0 = rings[i + 1];
      if (b0 < 0) {
        const pole = positions.length / 3 - 1;
        for (let j = 0; j < around; j++) index.push(a0 + j, pole, a0 + j + 1);
      } else {
        for (let j = 0; j < around; j++) {
          index.push(a0 + j, b0 + j, a0 + j + 1, b0 + j, b0 + j + 1, a0 + j + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }

  function makeFinger(parent, mat, x, y, z, len, rad, yaw) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw || 0;
    const mesh = new THREE.Mesh(fingerGeometry(len, rad, 0.42), mat);
    g.add(mesh);
    g.userData = { len: len, rad: rad, curl: 0.42, mesh: mesh };
    parent.add(g);
    return g;
  }

  function bendFinger(finger, curl) {
    if (!finger || Math.abs(finger.userData.curl - curl) < 0.02) return;
    finger.userData.curl = curl;
    const geo = fingerGeometry(finger.userData.len, finger.userData.rad, curl);
    finger.userData.mesh.geometry.dispose();
    finger.userData.mesh.geometry = geo;
  }

  function palmShape() {
    const slices = 14;
    const around = 18;
    const positions = [];
    const index = [];
    const row = around + 1;
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      const z = 0.04 - t * 0.1;
      const widen = smooth(Math.min(1, t * 1.15));
      const rx = 0.022 + 0.026 * widen;
      const ry = 0.017 - 0.004 * t;
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * Math.PI * 2;
        positions.push(Math.cos(a) * rx, Math.sin(a) * ry, z);
      }
    }
    for (let i = 0; i < slices; i++) {
      for (let j = 0; j < around; j++) {
        const a = i * row + j;
        index.push(a, a + row, a + 1, a + row, a + row + 1, a + 1);
      }
    }
    const wristCenter = positions.length / 3;
    positions.push(0, 0, 0.04);
    for (let j = 0; j < around; j++) index.push(wristCenter, j + 1, j);
    const front = slices * row;
    const frontCenter = positions.length / 3;
    positions.push(0, 0, -0.06);
    for (let j = 0; j < around; j++) index.push(frontCenter, front + j, front + j + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }

  CDNS.buildViewmodel = function (camera) {
    const root = new THREE.Group();
    camera.add(root);
    const skin = new THREE.MeshStandardMaterial({ color: 0xc99a7c, roughness: 0.6 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x323c4a, roughness: 0.88 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.72 });
    const stripe = new THREE.MeshStandardMaterial({ color: 0xc9cf7a, roughness: 0.35, emissive: 0x3a3c18, emissiveIntensity: 0.7 });
    const parcel = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.17, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.78 })
    );
    parcel.visible = false;
    const hold = new THREE.Group();
    hold.add(parcel);
    root.add(hold);

    const foreGeo = new THREE.CylinderGeometry(0.054, 0.037, 0.48, 16, 1);
    const cuffGeo = new THREE.CylinderGeometry(0.041, 0.039, 0.045, 16);
    const stripeGeo = new THREE.CylinderGeometry(0.0425, 0.0425, 0.012, 16);
    const palmGeo = palmShape();

    function arm(side) {
      const fore = new THREE.Mesh(foreGeo, sleeve);
      root.add(fore);
      const hand = new THREE.Group();
      root.add(hand);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      root.add(cuff);
      const band = new THREE.Mesh(stripeGeo, stripe);
      root.add(band);
      hand.add(new THREE.Mesh(palmGeo, skin));
      const fingers = [];
      const specs = [
        { x: 0.02, len: 0.074, rad: 0.0082 },
        { x: 0.006, len: 0.082, rad: 0.0086 },
        { x: -0.009, len: 0.076, rad: 0.008 },
        { x: -0.023, len: 0.06, rad: 0.007 }
      ];
      specs.forEach(function (sp) {
        fingers.push(makeFinger(hand, skin, -side * sp.x, 0.004, -0.034, sp.len, sp.rad, 0));
      });
      const thumb = makeFinger(hand, skin, -side * 0.028, -0.002, -0.008, 0.05, 0.009, side * 0.85);
      thumb.rotation.x = 0.2;
      thumb.rotation.z = -side * 0.45;
      return { side: side, fore: fore, hand: hand, cuff: cuff, band: band, fingers: fingers, thumb: thumb };
    }

    const arms = [arm(-1), arm(1)];
    return { root: root, parcel: parcel, hold: hold, arms: arms, blend: 0, walk: 0, sx: 0, sy: 0, lastYaw: null, lastPitch: 0, knock: -1 };
  };

  CDNS.knockTimes = [0.38, 0.62, 0.86];

  CDNS.updateViewmodel = function (vm, moving, holding, bobTime, dt, look) {
    if (!vm) return;
    look = look || {};
    const goal = holding ? 1 : 0;
    vm.blend += (goal - vm.blend) * Math.min(1, dt * 6);
    vm.walk += ((moving ? (look.sprint ? 1.5 : 1) : 0) - vm.walk) * Math.min(1, dt * 5);
    const b = vm.blend;
    const w = vm.walk;
    const ph = bobTime * 2.15;
    const gait = Math.sin(ph * 0.5);
    const pace = Math.min(w, 1);
    const counterBob = -Math.sin(ph - 0.45) * 0.003 * pace;
    const sway = gait * 0.0015 * pace;
    if (look.yaw != null) {
      if (vm.lastYaw == null) { vm.lastYaw = look.yaw; vm.lastPitch = look.pitch; }
      let dyaw = look.yaw - vm.lastYaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      const dp = look.pitch - vm.lastPitch;
      vm.lastYaw = look.yaw;
      vm.lastPitch = look.pitch;
      const tx = Math.max(-0.035, Math.min(0.035, dyaw / Math.max(dt, 0.001) * 0.006));
      const ty = Math.max(-0.025, Math.min(0.025, -dp / Math.max(dt, 0.001) * 0.005));
      vm.sx += (tx - vm.sx) * Math.min(1, dt * 7);
      vm.sy += (ty - vm.sy) * Math.min(1, dt * 7);
    }
    vm.root.position.set(vm.sx + sway, vm.sy + counterBob, 0);
    vm.root.rotation.set(vm.sy * 0.8, 0, vm.sx * 1.4);
    let kb = 0;
    let jab = 0;
    if (vm.knock >= 0) {
      vm.knock += dt;
      const t = vm.knock;
      kb = t < 0.22 ? smooth(t / 0.22) : t > 1.0 ? 1 - smooth((t - 1.0) / 0.25) : 1;
      CDNS.knockTimes.forEach(function (k) { jab = Math.max(jab, 1 - Math.abs(t - k) / 0.085); });
      if (t > 1.25) vm.knock = -1;
    }
    const breathe = Math.sin(performance.now() / 1300) * 0.0035;
    const halfW = 0.14 * vm.parcel.scale.x;
    vm.hold.position.set(0, -0.238 + breathe, -0.47);
    vm.parcel.visible = b > 0.25;
    for (let i = 0; i < vm.arms.length; i++) {
      const a = vm.arms[i];
      const s = a.side;
      const k = s > 0 ? kb : 0;
      const hb = b * (1 - k);
      const free = 1 - Math.max(hb, k);
      const swing = -s * gait * pace * free;
      const settle = Math.sin(performance.now() / 2600 + s) * 0.003 * (1 - pace) * free;
      const dip = Math.max(0, Math.sin(ph)) * 0.003 * pace * free;
      const px = lerp(s * 0.23, s * (halfW + 0.02), hb) + swing * 0.008 + settle;
      const py = lerp(-0.38, -0.26, hb) + breathe - swing * 0.003 - dip;
      const pz = lerp(-0.4, -0.46, hb) + swing * 0.016;
      a.hand.position.set(lerp(px, 0.06, k), lerp(py, -0.16, k), lerp(pz, -0.36, k) - jab * 0.05);
      a.hand.rotation.set(
        lerp(lerp(-0.55, -0.2, hb) - swing * 0.04, 0.15, k),
        lerp(lerp(s * 0.08, 0, hb), -0.04, k),
        lerp(lerp(-s * 0.22, -s * 0.7, hb), -0.45, k)
      );
      wristP.set(0, 0, 0.02).applyEuler(a.hand.rotation).add(a.hand.position);
      elbowP.set(
        lerp(lerp(s * 0.18, s * (halfW + 0.1), hb) + swing * 0.006, 0.14, k),
        lerp(lerp(-0.08, -0.2, hb), -0.18, k),
        lerp(lerp(0.04, -0.04, hb) + swing * 0.008, -0.06, k)
      );
      placeLimb(a.fore, wristP, elbowP, 0.48);
      span.subVectors(elbowP, wristP).normalize();
      a.cuff.quaternion.copy(a.fore.quaternion);
      a.cuff.position.copy(wristP).addScaledVector(span, 0.01);
      a.band.quaternion.copy(a.fore.quaternion);
      a.band.position.copy(wristP).addScaledVector(span, 0.04);
      const curl = lerp(lerp(0.42, 0.95, hb), 1.2, k);
      for (let f = 0; f < a.fingers.length; f++) bendFinger(a.fingers[f], curl);
      bendFinger(a.thumb, lerp(lerp(0.3, 0.7, hb), 0.9, k));
    }
  };

  CDNS.buildLurker = function () {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x100d10, roughness: 1, side: THREE.DoubleSide });
    const hide = new THREE.MeshStandardMaterial({ color: 0x0b090a, roughness: 1 });
    const flesh = new THREE.MeshStandardMaterial({ color: 0x9a9284, emissive: 0x161412, roughness: 0.6 });
    const pale = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, emissive: 0x24221e, roughness: 0.5 });
    const raw = new THREE.MeshStandardMaterial({ color: 0x3a1614, roughness: 0.5 });
    const bone = new THREE.MeshStandardMaterial({ color: 0xcfc2ae, roughness: 0.45 });
    const pit = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd8b0 });
    const glint = new THREE.MeshBasicMaterial({ color: 0x5a0804, transparent: true, opacity: 0.85 });

    const legs = [];
    const knees = [];
    [-1, 1].forEach(function (side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.15, 1.2, 0);
      body.add(hip);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 4, 8), hide);
      thigh.position.y = -0.32;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.62;
      hip.add(knee);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.46, 4, 8), flesh);
      shin.position.y = -0.28;
      knee.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.34), flesh);
      foot.position.set(0, -0.56, 0.09);
      knee.add(foot);
      for (let t = 0; t < 4; t++) {
        const toe = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.09, 5), bone);
        toe.rotation.x = Math.PI / 2;
        toe.position.set((t - 1.5) * 0.024, -0.57, 0.29);
        knee.add(toe);
      }
      legs.push(hip);
      knees.push(knee);
    });

    const spine = new THREE.Group();
    spine.position.y = 1.24;
    spine.rotation.x = 0.32;
    body.add(spine);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.4, 1.15, 14, 4, true), coatMat);
    hem.position.y = -0.14;
    const pos = hem.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < -0.5) pos.setY(i, pos.getY(i) - Math.random() * 0.25);
    }
    spine.add(hem);
    const ribs = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 4, 10), coatMat);
    ribs.scale.set(1.1, 1, 0.62);
    ribs.position.y = 0.58;
    spine.add(ribs);
    const chestOpen = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.42), raw);
    chestOpen.position.set(0, 0.6, 0.118);
    spine.add(chestOpen);
    for (let r = 0; r < 6; r++) {
      [-1, 1].forEach(function (k) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 4, 10, Math.PI * 0.7), bone);
        rib.position.set(k * 0.03, 0.42 + r * 0.065, 0.11);
        rib.rotation.set(0, k > 0 ? 0 : Math.PI, -0.3);
        spine.add(rib);
      });
    }
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.26), coatMat);
    yoke.position.y = 0.92;
    spine.add(yoke);
    for (let v = 0; v < 7; v++) {
      const knob = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 5), bone);
      knob.position.set(0, 0.3 + v * 0.11, -0.13);
      knob.rotation.x = -Math.PI / 2 - 0.4;
      spine.add(knob);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.36, 8), flesh);
    neck.position.set(0, 1.1, 0.08);
    neck.rotation.x = 0.6;
    spine.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 1.28, 0.2);
    head.rotation.x = -0.45;
    spine.add(head);
    head.scale.setScalar(1.25);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), pale);
    skull.scale.set(0.1, 0.18, 0.125);
    skull.position.y = 0.02;
    head.add(skull);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), pale);
    brow.scale.set(0.082, 0.024, 0.04);
    brow.position.set(0, 0.05, 0.088);
    head.add(brow);
    [-1, 1].forEach(function (k) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), pit);
      cheek.scale.set(0.7, 1.6, 0.5);
      cheek.position.set(k * 0.068, -0.045, 0.082);
      head.add(cheek);
      const tear = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.09), raw);
      tear.position.set(k * 0.04, -0.035, 0.111);
      tear.rotation.z = k * 0.12;
      head.add(tear);
    });
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), coatMat);
    hood.scale.set(1, 1.35, 1.05);
    hood.position.set(0, 0.03, -0.035);
    hood.rotation.x = -0.75;
    head.add(hood);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.06, 0.02);
    head.add(jaw);
    const jawBone = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.13), flesh);
    jawBone.position.set(0, -0.06, 0.04);
    jaw.add(jawBone);
    const maw = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.14), pit);
    maw.position.set(0, -0.11, 0.106);
    head.add(maw);
    const throat = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), raw);
    throat.position.set(0, -0.08, 0.06);
    head.add(throat);
    for (let t = 0; t < 7; t++) {
      const up = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.045, 4), bone);
      up.position.set((t - 3) * 0.012, -0.055, 0.1);
      up.rotation.x = Math.PI;
      head.add(up);
      const low = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.045, 4), bone);
      low.position.set((t - 3) * 0.012, -0.03, 0.1);
      jaw.add(low);
    }
    const eyes = [];
    [-0.04, 0.04].forEach(function (x) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), pit);
      socket.scale.set(0.9, 1.3, 0.6);
      socket.position.set(x, 0.025, 0.1);
      head.add(socket);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), eyeMat);
      eye.position.set(x, 0.02, 0.116);
      head.add(eye);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.0062, 0.011, 12), glint);
      halo.position.set(x, 0.02, 0.1195);
      head.add(halo);
      eyes.push(eye);
    });

    const arms = [];
    const elbows = [];
    const hands = [];
    [-1, 1].forEach(function (side) {
      const sh = new THREE.Group();
      sh.position.set(side * 0.42, 0.9, 0.02);
      sh.rotation.z = side * 0.06;
      spine.add(sh);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.68, 4, 8), coatMat);
      upper.position.y = -0.4;
      sh.add(upper);
      const el = new THREE.Group();
      el.position.y = -0.82;
      sh.add(el);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.8, 4, 8), flesh);
      fore.position.y = -0.44;
      el.add(fore);
      const hand = new THREE.Group();
      hand.position.y = -0.88;
      el.add(hand);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.03), pale);
      palm.position.y = -0.04;
      hand.add(palm);
      for (let f = 0; f < 5; f++) {
        const len = f === 0 ? 0.12 : 0.26;
        const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, len, 3, 5), pale);
        const fx = f === 0 ? -side * 0.05 : (f - 2.5) * 0.021;
        fing.position.set(fx, f === 0 ? -0.08 : -0.1 - len / 2, 0.01);
        fing.rotation.z = f === 0 ? side * 0.4 : (f - 2.5) * 0.06;
        fing.rotation.x = 0.15;
        hand.add(fing);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.05, 4), bone);
        claw.position.set(fx * 1.08, f === 0 ? -0.16 : -0.12 - len - 0.03, 0.02);
        claw.rotation.x = Math.PI + 0.2;
        hand.add(claw);
      }
      arms.push(sh);
      elbows.push(el);
      hands.push(hand);
    });

    g.scale.setScalar(1.12);
    g.userData = { body: body, spine: spine, head: head, jaw: jaw, legs: legs, knees: knees, arms: arms, elbows: elbows, hands: hands, eyes: eyes, eyeMat: eyeMat, chase: 0 };
    g.visible = false;
    return g;
  };

  CDNS.animateLurker = function (g, phase, speed, t, chase) {
    const u = g.userData;
    if (!u || !u.legs) return;
    u.chase += ((chase || 0) - u.chase) * 0.08;
    const c = u.chase;
    const s = Math.min(1.4, speed / 1.6);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const p = phase + i * Math.PI;
      u.legs[i].rotation.x = -Math.sin(p) * (0.5 + c * 0.25) * Math.min(1, s);
      u.knees[i].rotation.x = 0.12 + Math.max(0, Math.sin(p + 1.1)) * (0.85 + c * 0.4) * Math.min(1, s);
      const idleArm = Math.sin(p) * 0.32 * Math.min(1, s) + Math.sin(t * 0.8 + i) * 0.04;
      const reach = -1.35 + Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(p) * 0.18;
      u.arms[i].rotation.x = lerp(idleArm, reach, c);
      u.arms[i].rotation.z = side * lerp(0.06 + Math.sin(t * 0.6 + i * 2) * 0.03, 0.35, c);
      u.elbows[i].rotation.x = lerp(-0.18 - Math.max(0, Math.sin(p)) * 0.3 * s, -0.25 + Math.sin(t * 11 + i) * 0.1, c);
      u.hands[i].rotation.x = lerp(0, -0.5 + Math.sin(t * 13 + i * 3) * 0.3, c);
    }
    u.body.position.y = Math.abs(Math.sin(phase)) * 0.05 * s - 0.02 * s;
    u.spine.rotation.z = Math.sin(phase) * 0.05 * s + c * Math.sin(t * 7) * 0.04;
    u.spine.rotation.x = 0.32 + s * 0.1 + c * 0.28 + Math.sin(t * 0.5) * 0.02;
    const twitch = Math.sin(t * 2.7) > 0.985 ? 0.45 : 0;
    const jerk = c > 0.5 && Math.sin(t * 5.3) > 0.9 ? 0.5 : 0;
    u.head.rotation.z = lerp(Math.sin(t * 0.37) * 0.25 + twitch, Math.sin(t * 17) * 0.08 + jerk, c);
    u.head.rotation.y = lerp(Math.sin(t * 0.23) * 0.2, 0, c);
    u.head.rotation.x = -0.45 - c * 0.35;
    u.jaw.rotation.x = lerp(0.1 + Math.max(0, Math.sin(t * 0.9)) * 0.25, 0.75 + Math.sin(t * 14) * 0.15, c);
    u.eyeMat.color.setRGB(1, lerp(0.85, 0.25, c), lerp(0.7, 0.15, c));
  };
})();
