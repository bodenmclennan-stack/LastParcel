/* People, the driver's hands, and the figure in the aisles. */
window.CDNS = window.CDNS || {};

(function () {
  const geos = {};
  function geo(key, build) {
    if (!geos[key]) geos[key] = build();
    return geos[key];
  }

  function faceCanvas(skin, hair) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 160;
    const g = c.getContext("2d");
    g.fillStyle = "#" + skin.toString(16).padStart(6, "0");
    g.fillRect(0, 0, 128, 160);
    g.fillStyle = "rgba(0,0,0,0.08)";
    g.fillRect(0, 0, 128, 28);
    g.fillStyle = "#" + hair.toString(16).padStart(6, "0");
    g.fillRect(0, 0, 128, 36);
    g.fillStyle = "#f4f1ea";
    g.beginPath();
    g.ellipse(40, 78, 14, 8, 0, 0, Math.PI * 2);
    g.ellipse(88, 78, 14, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1a140e";
    g.beginPath();
    g.arc(40, 78, 5, 0, Math.PI * 2);
    g.arc(88, 78, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(40,24,16,0.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(64, 86);
    g.lineTo(60, 102);
    g.lineTo(68, 102);
    g.stroke();
    g.strokeStyle = "rgba(90,40,40,0.7)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(50, 122);
    g.quadraticCurveTo(64, 130, 78, 122);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function mesh(parent, geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = false;
    parent.add(m);
    return m;
  }

  CDNS.makePerson = function (opt) {
    opt = opt || {};
    const g = new THREE.Group();
    const height = opt.height || 1;
    g.scale.setScalar(height);
    const skin = new THREE.MeshStandardMaterial({ color: opt.skin || 0xc69674, roughness: 0.62 });
    const cloth = new THREE.MeshStandardMaterial({ color: opt.shirt || 0x243044, roughness: 0.84 });
    const pants = new THREE.MeshStandardMaterial({ color: opt.pants || 0x1c1e24, roughness: 0.88 });
    const hairM = new THREE.MeshStandardMaterial({ color: opt.hair || 0x1a120e, roughness: 0.7 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 });
    const coat = opt.coat ? new THREE.MeshStandardMaterial({ color: opt.coat, roughness: 0.9 }) : cloth;

    const hip = new THREE.Group();
    hip.position.y = 0.92;
    g.add(hip);
    mesh(g, geo("shin", function () { return new THREE.CapsuleGeometry(0.055, 0.36, 3, 6); }), pants, -0.09, 0.36, 0);
    mesh(g, geo("shin", function () { return geos.shin; }), pants, 0.09, 0.36, 0);
    mesh(g, geo("shoe", function () { return new THREE.BoxGeometry(0.1, 0.06, 0.2); }), shoe, -0.09, 0.05, 0.04);
    mesh(g, geo("shoe", function () { return geos.shoe; }), shoe, 0.09, 0.05, 0.04);
    mesh(hip, geo("pelvis", function () { return new THREE.SphereGeometry(0.13, 10, 8); }), pants, 0, 0, 0).scale.set(1.15, 0.7, 0.85);
    const belly = mesh(hip, geo("belly", function () { return new THREE.CapsuleGeometry(0.13, 0.16, 3, 8); }), coat, 0, 0.22, 0);
    belly.scale.set(1, 1, 0.82);
    const chest = mesh(hip, geo("chest", function () { return new THREE.CapsuleGeometry(0.15, 0.18, 4, 8); }), coat, 0, 0.46, 0);
    chest.scale.set(1.05, 1, 0.78);
    mesh(hip, geo("neck", function () { return new THREE.CylinderGeometry(0.045, 0.05, 0.1, 8); }), skin, 0, 0.66, 0);

    const head = new THREE.Group();
    head.position.set(0, 0.8, 0);
    hip.add(head);
    const skull = mesh(head, geo("skull", function () { return new THREE.SphereGeometry(0.125, 16, 14); }), skin, 0, 0, 0);
    skull.scale.set(0.92, 1.05, 0.96);
    const hair = mesh(head, geo("hair", function () { return new THREE.SphereGeometry(0.132, 14, 12); }), hairM, 0, 0.04, -0.01);
    hair.scale.set(1.02, 0.62, 1.05);
    mesh(head, geo("ear", function () { return new THREE.SphereGeometry(0.028, 8, 6); }), skin, -0.12, -0.01, 0).scale.set(0.6, 1, 0.7);
    mesh(head, geo("ear", function () { return geos.ear; }), skin, 0.12, -0.01, 0).scale.set(0.6, 1, 0.7);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.2),
      new THREE.MeshBasicMaterial({ map: faceCanvas(opt.skin || 0xc69674, opt.hair || 0x1a120e), transparent: true })
    );
    face.position.set(0, -0.01, 0.1);
    head.add(face);

    function limb(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.2, 0.5, 0);
      hip.add(shoulder);
      const upper = new THREE.Group();
      shoulder.add(upper);
      const upperMesh = mesh(upper, geo("uarm", function () { return new THREE.CapsuleGeometry(0.045, 0.22, 3, 6); }), coat, side * 0.02, -0.16, 0);
      upperMesh.rotation.z = side * 0.08;
      const elbow = new THREE.Group();
      elbow.position.set(side * 0.03, -0.28, 0.02);
      upper.add(elbow);
      const fore = mesh(elbow, geo("farm", function () { return new THREE.CapsuleGeometry(0.038, 0.2, 3, 6); }), cloth, 0, -0.14, 0.02);
      fore.rotation.x = 0.15;
      const hand = mesh(elbow, geo("hand", function () { return new THREE.SphereGeometry(0.04, 8, 6); }), skin, side * 0.01, -0.3, 0.04);
      hand.scale.set(0.8, 1.05, 0.55);
      shoulder.userData.idle = side;
      return shoulder;
    }
    g.userData.arms = [limb(-1), limb(1)];
    g.userData.hip = hip;
    g.userData.baseY = 0;
    return g;
  };

  CDNS.tickPeople = function (list, time) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const hip = p.userData.hip;
      if (!hip) continue;
      hip.position.y = 0.92 + Math.sin(time * 1.4 + i) * 0.012;
      hip.rotation.z = Math.sin(time * 0.7 + i) * 0.02;
      const arms = p.userData.arms;
      for (let a = 0; a < arms.length; a++) {
        const side = arms[a].userData.idle;
        arms[a].rotation.x = Math.sin(time * 0.9 + a) * 0.06;
        arms[a].rotation.z = side * 0.04;
      }
    }
  };

  function skinMat() {
    return new THREE.MeshStandardMaterial({ color: 0xc49578, roughness: 0.55 });
  }
  function sleeveMat() {
    return new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.82 });
  }

  CDNS.buildViewmodel = function (camera) {
    const root = new THREE.Group();
    camera.add(root);
    const skin = skinMat();
    const sleeve = sleeveMat();
    const parcel = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.75 })
    );
    parcel.visible = false;
    const hold = new THREE.Group();
    hold.position.set(0, -0.28, -0.46);
    hold.add(parcel);
    root.add(hold);

    function arm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.22, -0.28, -0.46);
      root.add(shoulder);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 4, 8), sleeve);
      fore.position.set(side * 0.04, -0.08, 0.14);
      fore.rotation.x = -1.15;
      shoulder.add(fore);
      const wrist = new THREE.Group();
      wrist.position.set(0, -0.02, 0.02);
      shoulder.add(wrist);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.09), skin);
      palm.position.set(0, 0, 0.02);
      wrist.add(palm);
      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.042, 2, 5), skin);
        finger.position.set((f - 1.5) * 0.016, -0.012, 0.07);
        finger.rotation.x = 0.55;
        wrist.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.03, 2, 5), skin);
      thumb.position.set(side * 0.042, -0.006, 0.02);
      thumb.rotation.z = side * -0.6;
      wrist.add(thumb);
      return { shoulder: shoulder, wrist: wrist, side: side };
    }

    const arms = [arm(-1), arm(1)];
    return {
      root: root,
      parcel: parcel,
      hold: hold,
      arms: arms,
      blend: 0
    };
  };

  CDNS.updateViewmodel = function (vm, moving, holding, bobTime, dt) {
    if (!vm) return;
    const goal = holding ? 1 : 0;
    vm.blend += (goal - vm.blend) * Math.min(1, dt * 6);
    const b = vm.blend;
    const swing = moving && b < 0.5 ? Math.sin(bobTime * 2.05) : Math.sin(bobTime * 1.2) * 0.04;
    vm.hold.position.set(0, -0.3 + b * 0.02 + (holding ? Math.sin(bobTime * 2.05) * 0.012 : 0), -0.42 - b * 0.06);
    vm.parcel.visible = b > 0.2;
    for (let i = 0; i < vm.arms.length; i++) {
      const a = vm.arms[i];
      const side = a.side;
      const stride = swing * 0.05 * -side;
      a.shoulder.position.x = side * (0.24 - b * 0.1);
      a.shoulder.position.y = -0.26 + b * 0.04 + (holding ? 0 : Math.abs(swing) * 0.01);
      a.shoulder.position.z = -0.5 + stride * (1 - b) - b * 0.02;
      a.wrist.rotation.x = 0.15 * (1 - b);
      a.wrist.rotation.z = side * 0.25 * b;
      a.wrist.rotation.y = side * 0.15 * b;
    }
  };

  CDNS.buildLurker = function () {
    const g = new THREE.Group();
    const hide = new THREE.MeshStandardMaterial({ color: 0x100c10, roughness: 0.95 });
    const limb = new THREE.MeshStandardMaterial({ color: 0x160e12, roughness: 0.9 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 4, 8), hide);
    torso.position.y = 1.35;
    torso.scale.set(0.7, 1, 0.45);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hide);
    head.position.set(0, 1.92, 0.04);
    head.scale.set(0.85, 1.15, 0.8);
    g.add(head);
    function longArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.18, 1.6, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.85, 3, 6), limb);
      arm.position.y = -0.5;
      arm.rotation.z = side * 0.15;
      pivot.add(arm);
      g.add(pivot);
      return pivot;
    }
    g.userData.arms = [longArm(-1), longArm(1)];
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.7, 3, 6), hide);
    legL.position.set(-0.08, 0.45, 0);
    const legR = legL.clone();
    legR.position.x = 0.08;
    g.add(legL);
    g.add(legR);
    g.visible = false;
    return g;
  };
})();
