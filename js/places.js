/* Warehouse, blocks, apartments, and the fuel stop. */
window.CDNS = window.CDNS || {};

(function () {
  CDNS.people = [];
  CDNS.lifts = [];
  CDNS.racks = [];
  CDNS.flickers = [];
  CDNS.depot = { minx: -42, maxx: 42, minz: 18, maxz: 128 };

  function hex(c) { return "#" + c.toString(16).padStart(6, "0"); }

  function canvasTex(w, h, draw, rx, ry) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4;
    return t;
  }

  function speckle(g, w, h, n, colors, size, alpha) {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = (alpha || 0.08) * (0.4 + Math.random());
      g.fillStyle = colors[i % colors.length];
      const s = 1 + Math.random() * size;
      g.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
    g.globalAlpha = 1;
  }

  function blotch(g, w, h, n, rgb, maxR, alpha) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = maxR * (0.3 + Math.random() * 0.7);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(" + rgb + "," + (alpha * (0.5 + Math.random() * 0.5)) + ")");
      grad.addColorStop(1, "rgba(" + rgb + ",0)");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  CDNS.concreteTex = function (rx, ry) {
    return canvasTex(512, 512, function (g, w, h) {
      g.fillStyle = "#7d7f80";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 14000, ["#5a5c5e", "#9c9e9f", "#6f6a63", "#45484a", "#8a8477"], 2.5, 0.12);
      blotch(g, w, h, 18, "28,26,24", 90, 0.22);
      blotch(g, w, h, 6, "70,52,30", 60, 0.14);
      blotch(g, w, h, 10, "200,200,196", 70, 0.06);
      g.strokeStyle = "rgba(25,25,25,0.4)";
      g.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        let x = Math.random() * w;
        let y = Math.random() * h;
        g.beginPath();
        g.moveTo(x, y);
        for (let s = 0; s < 22; s++) {
          x += (Math.random() - 0.5) * 26;
          y += (Math.random() - 0.3) * 18;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = "rgba(18,18,18,0.55)";
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, 0, 3, h);
      for (let i = 0; i < 30; i++) {
        g.fillStyle = "rgba(10,10,10," + (0.1 + Math.random() * 0.2) + ")";
        g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 1 + Math.random() * 2);
      }
    }, rx, ry);
  };

  CDNS.metalTex = function (base, rx, ry) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        const grad = g.createLinearGradient(x, 0, x + 16, 0);
        grad.addColorStop(0, "rgba(255,255,255,0.08)");
        grad.addColorStop(0.45, "rgba(0,0,0,0.0)");
        grad.addColorStop(0.55, "rgba(0,0,0,0.22)");
        grad.addColorStop(1, "rgba(255,255,255,0.05)");
        g.fillStyle = grad;
        g.fillRect(x, 0, 16, h);
      }
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * w;
        const len = 20 + Math.random() * 120;
        const grad = g.createLinearGradient(0, 0, 0, len);
        grad.addColorStop(0, "rgba(90,50,24,0.35)");
        grad.addColorStop(1, "rgba(90,50,24,0)");
        g.fillStyle = grad;
        g.fillRect(x, Math.random() * h * 0.6, 2 + Math.random() * 3, len);
      }
      const dirt = g.createLinearGradient(0, h * 0.7, 0, h);
      dirt.addColorStop(0, "rgba(10,10,8,0)");
      dirt.addColorStop(1, "rgba(10,10,8,0.5)");
      g.fillStyle = dirt;
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 2500, ["#000", "#fff"], 1.5, 0.05);
    }, rx, ry);
  };

  CDNS.brickTex = function (base, rx, ry) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = "#5e5750";
      g.fillRect(0, 0, w, h);
      const rows = 16;
      const bh = h / rows;
      const bw = w / 4;
      const r0 = (base >> 16) & 255;
      const g0 = (base >> 8) & 255;
      const b0 = base & 255;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? bw / 2 : 0;
        for (let c = -1; c < 5; c++) {
          const v = 0.75 + Math.random() * 0.45;
          g.fillStyle = "rgb(" + Math.min(255, r0 * v | 0) + "," + Math.min(255, g0 * v | 0) + "," + Math.min(255, b0 * v | 0) + ")";
          g.fillRect(c * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
        }
      }
      speckle(g, w, h, 5000, ["#000", "#3a2a20", "#c8b8a0"], 1.6, 0.12);
      blotch(g, w, h, 8, "12,10,10", 70, 0.3);
      const soot = g.createLinearGradient(0, 0, 0, h);
      soot.addColorStop(0, "rgba(0,0,0,0.25)");
      soot.addColorStop(0.3, "rgba(0,0,0,0)");
      g.fillStyle = soot;
      g.fillRect(0, 0, w, h);
    }, rx, ry);
  };

  CDNS.tileTex = function (a, b, rx, ry) {
    return canvasTex(256, 256, function (g, w, h) {
      const n = 4;
      const s = w / n;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          g.fillStyle = (x + y) % 2 ? a : b;
          g.fillRect(x * s, y * s, s, s);
        }
      }
      g.strokeStyle = "rgba(0,0,0,0.35)";
      g.lineWidth = 2;
      for (let i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
      }
      speckle(g, w, h, 3000, ["#000", "#fff", "#4a3a2a"], 2, 0.07);
      blotch(g, w, h, 6, "30,24,18", 60, 0.2);
    }, rx, ry);
  };

  CDNS.boxTex = function (brand, name, ink, seed) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = seed % 3 === 0 ? "#b98f5c" : seed % 3 === 1 ? "#a98154" : "#c29c68";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 6000, ["#8a6438", "#d8b888", "#6e4e2c"], 2, 0.12);
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = "rgba(90,60,30,0.08)";
        g.beginPath();
        const y = Math.random() * h;
        g.moveTo(0, y);
        g.lineTo(w, y + (Math.random() - 0.5) * 6);
        g.stroke();
      }
      g.fillStyle = "rgba(230,214,170,0.55)";
      g.fillRect(0, 0, w, 26);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(0, 6, w, 3);
      g.fillStyle = ink;
      g.fillRect(14, 40, w - 28, 54);
      g.fillStyle = "#f6f0e2";
      g.font = "bold 30px Segoe UI, Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(brand.toUpperCase(), w / 2, 67, w - 40);
      g.fillStyle = "#2a1e14";
      g.font = "bold 22px Segoe UI, Arial, sans-serif";
      g.fillText(name, w / 2, 116, w - 30);
      g.fillStyle = "#f2efe6";
      g.fillRect(w - 112, h - 86, 98, 70);
      g.fillStyle = "#111";
      for (let i = 0; i < 34; i++) {
        const bw = 1 + ((i * 7 + seed) % 3);
        g.fillRect(w - 106 + i * 2.6, h - 78, bw, 40);
      }
      g.font = "11px Consolas, monospace";
      g.fillText("SKU " + (40210 + seed * 37), w - 63, h - 26);
      g.strokeStyle = "#2a1e14";
      g.lineWidth = 3;
      for (let a = 0; a < 2; a++) {
        const ax = 28 + a * 30;
        g.beginPath();
        g.moveTo(ax, h - 22); g.lineTo(ax, h - 62);
        g.moveTo(ax - 9, h - 50); g.lineTo(ax, h - 62); g.lineTo(ax + 9, h - 50);
        g.stroke();
      }
      g.font = "bold 12px Segoe UI, Arial, sans-serif";
      g.fillStyle = "#2a1e14";
      g.textAlign = "left";
      g.fillText("THIS SIDE UP", 18, h - 12);
      const edge = g.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.75);
      edge.addColorStop(0, "rgba(0,0,0,0)");
      edge.addColorStop(1, "rgba(30,18,8,0.35)");
      g.fillStyle = edge;
      g.fillRect(0, 0, w, h);
      if (seed % 4 === 1) blotch(g, w, h, 2, "60,40,20", 40, 0.25);
    });
  };

  CDNS.texBox = function (mesh, tex, tint) {
    mesh.material.map = tex;
    mesh.material.color.set(tint == null ? 0xffffff : tint);
    mesh.material.needsUpdate = true;
    return mesh;
  };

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

  CDNS.depotLamps = [];
  CDNS.interiors = [];
  CDNS.units = [];
  CDNS.drive = [];

  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function rgbOf(c, v) {
    const r = Math.min(255, ((c >> 16) & 255) * v | 0);
    const g = Math.min(255, ((c >> 8) & 255) * v | 0);
    const b = Math.min(255, (c & 255) * v | 0);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function repeatTex(base, rx, ry) {
    const t = base.clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return t;
  }

  const texCache = {};
  function cached(key, make) {
    if (!texCache[key]) texCache[key] = make();
    return texCache[key];
  }

  CDNS.stuccoTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = rgbOf(base, 1);
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 9000, [rgbOf(base, 0.7), rgbOf(base, 1.2), "#000"], 2, 0.14);
      blotch(g, w, h, 10, "20,18,14", 60, 0.22);
      blotch(g, w, h, 6, "255,250,240", 50, 0.06);
      for (let i = 0; i < 9; i++) {
        const x = Math.random() * w;
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(30,24,18,0.3)");
        grad.addColorStop(1, "rgba(30,24,18,0)");
        g.fillStyle = grad;
        g.fillRect(x, 0, 2 + Math.random() * 6, h * (0.3 + Math.random() * 0.6));
      }
    });
  };

  CDNS.sidingTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const v = 0.85 + Math.random() * 0.25;
        g.fillStyle = rgbOf(base, v);
        g.fillRect(0, i * h / n, w, h / n);
        g.fillStyle = "rgba(0,0,0,0.45)";
        g.fillRect(0, (i + 1) * h / n - 3, w, 3);
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(0, i * h / n, w, 2);
      }
      speckle(g, w, h, 3000, ["#000", "#fff"], 1.4, 0.06);
      blotch(g, w, h, 6, "14,12,10", 70, 0.25);
    });
  };

  CDNS.stoneTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = "#3a3630";
      g.fillRect(0, 0, w, h);
      const rows = 6;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? 64 : 0;
        for (let c = -1; c < 3; c++) {
          g.fillStyle = rgbOf(base, 0.82 + Math.random() * 0.25);
          g.fillRect(c * 128 + off + 2, r * h / rows + 2, 124, h / rows - 4);
        }
      }
      speckle(g, w, h, 7000, ["#2a2622", "#e8e0d0", "#5a5248"], 1.8, 0.12);
      blotch(g, w, h, 12, "20,18,16", 60, 0.26);
    });
  };

  CDNS.panelConcreteTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = rgbOf(base, 1);
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 9000, ["#3a3c3e", "#b0b2b4", "#5a5650"], 2, 0.13);
      blotch(g, w, h, 12, "18,18,18", 70, 0.25);
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * w;
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(16,14,12,0.35)");
        grad.addColorStop(1, "rgba(16,14,12,0)");
        g.fillStyle = grad;
        g.fillRect(x, 0, 1 + Math.random() * 4, h * Math.random());
      }
      g.fillStyle = "rgba(10,10,10,0.6)";
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, 0, 3, h);
      g.fillRect(0, h / 2, w, 2);
    });
  };

  CDNS.claddingTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      const n = 8;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = rgbOf(base, 0.8 + Math.random() * 0.4);
          g.fillRect(x * 64 + 1, y * 32 + 1, 62, 30);
        }
      }
      speckle(g, w, h, 3000, ["#000", "#9aa"], 1.5, 0.1);
      blotch(g, w, h, 8, "0,0,0", 60, 0.3);
    });
  };

  CDNS.plasterTex = function (base) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = rgbOf(base, 1);
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 6000, [rgbOf(base, 0.8), rgbOf(base, 1.1)], 2, 0.1);
      blotch(g, w, h, 7, "40,30,20", 70, 0.16);
      const grime = g.createLinearGradient(0, h * 0.75, 0, h);
      grime.addColorStop(0, "rgba(30,24,16,0)");
      grime.addColorStop(1, "rgba(30,24,16,0.35)");
      g.fillStyle = grime;
      g.fillRect(0, 0, w, h);
    });
  };

  CDNS.carpetTex = function (a, b) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = a;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = b;
      g.lineWidth = 3;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const cx = x * 64 + 32;
          const cy = y * 64 + 32;
          g.beginPath();
          g.moveTo(cx, cy - 22); g.lineTo(cx + 22, cy); g.lineTo(cx, cy + 22); g.lineTo(cx - 22, cy); g.closePath();
          g.stroke();
        }
      }
      speckle(g, w, h, 14000, ["#000", "#fff", b], 1.4, 0.08);
      blotch(g, w, h, 8, "10,6,4", 50, 0.3);
    });
  };

  CDNS.groundTex = function () {
    return canvasTex(512, 512, function (g, w, h) {
      g.fillStyle = "#2c2a22";
      g.fillRect(0, 0, w, h);
      blotch(g, w, h, 40, "52,58,30", 70, 0.5);
      blotch(g, w, h, 30, "70,62,48", 60, 0.4);
      blotch(g, w, h, 20, "18,16,12", 80, 0.5);
      speckle(g, w, h, 30000, ["#55503e", "#1a1814", "#6e6450", "#3e4a26", "#807a68"], 2.4, 0.3);
      g.strokeStyle = "rgba(60,72,32,0.5)";
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (Math.random() - 0.5) * 4, y - 3 - Math.random() * 6);
        g.stroke();
      }
    });
  };

  CDNS.sidewalkTex = function () {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = "#86847e";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 12000, ["#5a5854", "#a8a6a0", "#4a463e"], 2, 0.14);
      blotch(g, w, h, 8, "20,18,16", 60, 0.28);
      blotch(g, w, h, 3, "10,8,6", 30, 0.45);
      g.fillStyle = "rgba(20,20,20,0.7)";
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, 0, 3, h);
      g.strokeStyle = "rgba(20,20,20,0.5)";
      g.beginPath();
      g.moveTo(40, 80); g.lineTo(90, 110); g.lineTo(120, 170);
      g.stroke();
    });
  };

  CDNS.roofTex = function () {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = "#2a2826";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 16000, ["#4a4642", "#151413", "#5e5a54"], 2.2, 0.25);
      blotch(g, w, h, 10, "8,8,8", 60, 0.4);
    });
  };

  function awningTex(a, b) {
    return canvasTex(256, 64, function (g, w, h) {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? a : b;
        g.fillRect(i * 32, 0, 32, h);
      }
      speckle(g, w, h, 2000, ["#000"], 1.5, 0.15);
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.45)");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    });
  }

  function shopTex(seed) {
    return canvasTex(256, 128, function (g, w, h) {
      const r = rng(seed);
      g.fillStyle = seed % 2 ? "#ffe6b8" : "#e8f0ff";
      g.fillRect(0, 0, w, h);
      for (let s = 0; s < 3; s++) {
        g.fillStyle = "rgba(40,30,20,0.55)";
        g.fillRect(0, 30 + s * 32, w, 4);
        for (let i = 0; i < 24; i++) {
          g.fillStyle = "hsla(" + (r() * 360 | 0) + ",40%,45%,0.7)";
          g.fillRect(i * 11 + r() * 3, 12 + s * 32, 8, 18);
        }
      }
      g.fillStyle = "rgba(20,14,10,0.6)";
      g.fillRect(w * 0.6, h * 0.3, 18, h * 0.7);
      g.beginPath();
      g.arc(w * 0.6 + 9, h * 0.25, 9, 0, Math.PI * 2);
      g.fill();
      const v = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,0.5)");
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
  }

  function litWindowTex(kind) {
    return canvasTex(64, 96, function (g, w, h) {
      if (kind === 0) {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#ffd9a0");
        grad.addColorStop(1, "#c88a48");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(120,40,30,0.75)";
        g.fillRect(0, 0, 14, h);
        g.fillRect(w - 14, 0, 14, h);
        g.fillStyle = "rgba(0,0,0,0.25)";
        for (let i = 0; i < 4; i++) { g.fillRect(3 + i * 3, 0, 1, h); g.fillRect(w - 12 + i * 3, 0, 1, h); }
      } else if (kind === 1) {
        g.fillStyle = "#f2d6a8";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(60,40,20,0.45)";
        for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 3);
      } else if (kind === 2) {
        g.fillStyle = "#4a6aa8";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(180,210,255,0.6)";
        g.fillRect(10, 20, 30, 22);
        g.fillStyle = "rgba(0,0,0,0.5)";
        g.fillRect(0, h * 0.6, w, h * 0.4);
      } else {
        g.fillStyle = "#6a5236";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(0,0,0,0.6)";
        g.fillRect(20, 30, 16, 66);
        g.beginPath();
        g.arc(28, 24, 8, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  function doorTex(color, label) {
    return canvasTex(128, 256, function (g, w, h) {
      g.fillStyle = rgbOf(color, 1);
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = "rgba(0,0,0," + (0.04 + Math.random() * 0.08) + ")";
        g.beginPath();
        const x = Math.random() * w;
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h);
        g.stroke();
      }
      [[16, 18, 96, 92], [16, 128, 96, 110]].forEach(function (p) {
        g.fillStyle = "rgba(255,255,255,0.10)";
        g.fillRect(p[0], p[1], p[2], p[3]);
        g.fillStyle = "rgba(0,0,0,0.28)";
        g.fillRect(p[0] + 5, p[1] + 5, p[2] - 5, p[3] - 5);
        g.fillStyle = rgbOf(color, 0.95);
        g.fillRect(p[0] + 7, p[1] + 7, p[2] - 14, p[3] - 14);
      });
      if (label) {
        g.fillStyle = "#c9a85a";
        g.fillRect(36, 40, 56, 30);
        g.fillStyle = "#2a1e0c";
        g.font = "bold 22px Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(label, 64, 56, 52);
      }
      g.fillStyle = "#111";
      g.beginPath();
      g.arc(64, 84, 3.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#b89a58";
      g.fillRect(6, h - 22, w - 12, 16);
      const edge = g.createLinearGradient(0, 0, 0, h);
      edge.addColorStop(0.8, "rgba(0,0,0,0)");
      edge.addColorStop(1, "rgba(0,0,0,0.35)");
      g.fillStyle = edge;
      g.fillRect(0, 0, w, h);
    });
  }

  function mailboxTex() {
    return canvasTex(256, 128, function (g, w, h) {
      g.fillStyle = "#3a2c1a";
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          g.fillStyle = "#b89048";
          g.fillRect(c * 32 + 2, r * 32 + 2, 28, 28);
          g.fillStyle = "#2a2014";
          g.fillRect(c * 32 + 6, r * 32 + 8, 20, 4);
          g.fillStyle = "#f0e8d0";
          g.fillRect(c * 32 + 6, r * 32 + 18, 20, 6);
        }
      }
      speckle(g, w, h, 1500, ["#000"], 1.4, 0.2);
    });
  }

  function palletTex() {
    return canvasTex(128, 64, function (g, w, h) {
      g.fillStyle = "#2a1e12";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i % 2 ? "#8c6a40" : "#a07c4c";
        g.fillRect(i * 18 + 1, 0, 15, h);
      }
      g.fillStyle = "#9a7648";
      g.fillRect(0, 0, w, 12);
      g.fillRect(0, h - 12, w, 12);
      g.fillStyle = "#1a120a";
      g.fillRect(14, 18, 34, 28);
      g.fillRect(80, 18, 34, 28);
      speckle(g, w, h, 1200, ["#3a2814", "#c8a070"], 1.5, 0.25);
    });
  }

  function beamTex() {
    return canvasTex(512, 32, function (g, w, h) {
      g.fillStyle = "#d06a26";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 1500, ["#7a3a10", "#f09050"], 1.5, 0.2);
      [64, 256, 448].forEach(function (x, i) {
        g.fillStyle = "#f4f0e2";
        g.fillRect(x - 34, 6, 68, 20);
        g.fillStyle = "#111";
        for (let k = 0; k < 18; k++) g.fillRect(x - 30 + k * 2.4, 9, 1 + (k % 3 === 0 ? 1 : 0), 10);
        g.font = "bold 8px Consolas, monospace";
        g.fillText("0" + (i + 1), x + 14, 18);
      });
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fillRect(0, h - 4, w, 4);
    });
  }

  function uprightTex(color) {
    return canvasTex(32, 512, function (g, w, h) {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(0,0,0,0.85)";
      for (let y = 6; y < h; y += 14) {
        g.fillRect(8, y, 5, 8);
        g.fillRect(19, y, 5, 8);
      }
      speckle(g, w, h, 600, ["#000", "#ddd"], 1.2, 0.15);
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(0, 0, 3, h);
    });
  }

  function makeInst() {
    const groups = {};
    const dummy = new THREE.Object3D();
    return {
      add: function (key, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
        const grp = groups[key] || (groups[key] = { geo: geo, mat: mat, list: [] });
        grp.list.push([x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0]);
      },
      flush: function (scene) {
        Object.keys(groups).forEach(function (key) {
          const grp = groups[key];
          const inst = new THREE.InstancedMesh(grp.geo, grp.mat, grp.list.length);
          grp.list.forEach(function (p, i) {
            dummy.position.set(p[0], p[1], p[2]);
            dummy.scale.set(p[3], p[4], p[5]);
            dummy.rotation.set(p[6], p[7], p[8], "YXZ");
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          });
          inst.instanceMatrix.needsUpdate = true;
          inst.frustumCulled = false;
          scene.add(inst);
        });
      }
    };
  }

  function captureInterior(api, start, x, z, r) {
    const g = new THREE.Group();
    api.scene.children.slice(start).forEach(function (o) {
      let light = false;
      o.traverse(function (c) { if (c.isLight) light = true; });
      if (!light) g.add(o);
    });
    api.scene.add(g);
    CDNS.interiors.push({ group: g, x: x, z: z, r: r });
  }

  function stockField(api) {
    CDNS.stock = [];
    CDNS.stockRows = [];
    const dummy = new THREE.Object3D();
    CDNS.hideStock = function (item) {
      dummy.position.set(0, -40, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      item.inst.setMatrixAt(item.index, dummy.matrix);
      item.inst.instanceMatrix.needsUpdate = true;
    };
    CDNS.showStock = function (item) {
      dummy.position.set(item.x, item.y, item.z);
      dummy.scale.set(item.sx, item.sy, item.sz);
      dummy.rotation.set(0, item.ry, 0);
      dummy.updateMatrix();
      item.inst.setMatrixAt(item.index, dummy.matrix);
      item.inst.instanceMatrix.needsUpdate = true;
      item.taken = false;
    };
    const box = new THREE.BoxGeometry(1, 1, 1);
    const tallLevels = [0, 1.7, 3.4, 5.1];
    const shortLevels = [0, 1.7, 3.4];
    const tallH = 6.7;
    const shortH = 5.0;
    const beamMat = new THREE.MeshStandardMaterial({ map: beamTex(), roughness: 0.5, metalness: 0.35 });
    const upMats = [
      new THREE.MeshStandardMaterial({ map: uprightTex("#2c5a92"), roughness: 0.5, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: uprightTex("#8a949c"), roughness: 0.45, metalness: 0.5 })
    ];
    const palletMat = new THREE.MeshStandardMaterial({ map: palletTex(), roughness: 0.92 });
    const guardMat = new THREE.MeshStandardMaterial({ color: 0xe2b21a, roughness: 0.6 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x2a2e32, roughness: 0.6, metalness: 0.5 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.22 });
    const postGeo = { tall: new THREE.BoxGeometry(0.11, tallH, 0.09), short: new THREE.BoxGeometry(0.11, shortH, 0.09) };
    const beamGeo = new THREE.BoxGeometry(2.78, 0.15, 0.06);
    const braceGeo = new THREE.BoxGeometry(0.035, 0.035, 1.63);
    const horizGeo = new THREE.BoxGeometry(0.035, 0.035, 1.1);
    const spacerGeo = new THREE.BoxGeometry(0.06, 0.06, 0.14);
    const palletGeo = new THREE.BoxGeometry(1.2, 0.14, 1.0);
    const plateGeo = new THREE.BoxGeometry(0.2, 0.02, 0.18);
    const guardGeo = new THREE.BoxGeometry(0.22, 0.5, 0.22);
    const I = makeInst();
    let seed = 0;
    for (let row = 0; row < 14; row++) {
      const z = 32 + row * 6.6;
      const order = CDNS.orders[row] || null;
      const goodA = order ? [order.brand, order.item] : CDNS.goods[(row * 5 + 3) % CDNS.goods.length];
      const goodB = CDNS.goods[(row * 11 + 7) % CDNS.goods.length];
      const goodC = CDNS.goods[(row * 17 + 29) % CDNS.goods.length];
      const kinds = [
        { good: goodA, orderId: order ? order.id : null, w: 0.56, h: 0.46 + (row % 3) * 0.08, d: 0.95, per: 2, list: [] },
        { good: goodB, orderId: null, w: 0.57, h: 0.6 + (row % 2) * 0.06, d: 0.92, per: 2, list: [] },
        { good: goodC, orderId: null, w: 1.12, h: 0.86, d: 0.96, per: 1, list: [] }
      ];
      kinds.forEach(function (k, i) {
        k.tex = CDNS.boxTex(k.good[0], k.good[1], hex(CDNS.palette[(row * 3 + i * 5 + 1) % CDNS.palette.length]), seed++);
      });
      const tall = row !== 6 && row !== 13;
      const levels = tall ? tallLevels : shortLevels;
      const H = tall ? tallH : shortH;
      const umat = upMats[row % 2];
      function bayOn(side, k) {
        if (k < 0 || k > 9) return false;
        if (row >= 4 && k === 4) return false;
        if (row % 5 === 4 && side > 0 && k >= 6) return false;
        if (!tall && side < 0 && k >= 6) return false;
        return true;
      }
      [-1, 1].forEach(function (side) {
        for (let k = 0; k < 10; k++) {
          if (!bayOn(side, k)) continue;
          const c = side * (6.65 + k * 2.9);
          const edges = [c - side * 1.45];
          if (!bayOn(side, k + 1)) edges.push(c + side * 1.45);
          edges.forEach(function (ex) {
            [-1.15, -0.05, 0.05, 1.15].forEach(function (zz) {
              I.add("post" + tall + row % 2, tall ? postGeo.tall : postGeo.short, umat, ex, 0.2 + H / 2, z + zz, 1, 1, 1);
              I.add("plate", plateGeo, plateMat, ex, 0.21, z + zz, 1, 1, 1);
            });
            [-1, 1].forEach(function (f) {
              const zc = z + f * 0.6;
              for (let b = 0; b < Math.floor((H - 0.4) / 1.2); b++) {
                I.add("brace" + row % 2, braceGeo, umat, ex, 0.8 + b * 1.2, zc, 1, 1, 1, b % 2 ? 0.83 : -0.83, 0, 0);
              }
              I.add("horiz" + row % 2, horizGeo, umat, ex, 0.32, zc, 1, 1, 1);
              I.add("horiz" + row % 2, horizGeo, umat, ex, H + 0.1, zc, 1, 1, 1);
            });
            for (let y = 1.4; y < H; y += 2) I.add("spacer", spacerGeo, plateMat, ex, y, z, 1, 1, 1);
          });
          if (k === 0) {
            [-1.25, 1.25].forEach(function (zz) { I.add("guard", guardGeo, guardMat, c - side * 1.55, 0.45, z + zz, 1, 1, 1); });
          }
          levels.forEach(function (L) {
            if (L > 0) {
              [-1.15, -0.05, 0.05, 1.15].forEach(function (zz) {
                I.add("beam", beamGeo, beamMat, c, L - 0.075, z + zz, 1, 1, 1);
              });
            }
          });
          api.block(c - 1.45, c + 1.45, 0, H + 0.2, z - 1.22, z + 1.22);
          CDNS.racks.push({ minx: c - 1.45, maxx: c + 1.45, minz: z - 1.22, maxz: z + 1.22 });
          levels.forEach(function (L, li) {
            const base = L === 0 ? 0.2 : L;
            const top = li + 1 < levels.length ? levels[li + 1] - 0.22 : H;
            [-1, 1].forEach(function (f) {
              const zc = z + f * 0.6;
              [-0.7, 0.7].forEach(function (p, pi) {
                const hsh = (row * 131 + k * 31 + li * 17 + (f + 1) * 7 + pi * 3 + (side + 1) * 53) % 23;
                if (hsh === 5 && li > 0) return;
                const px = c + p;
                I.add("pallet", palletGeo, palletMat, px, base + 0.07, zc, 1, 1, 1, 0, (hsh % 5 - 2) * 0.01, 0);
                if (hsh === 11) return;
                let kind = kinds[0];
                if (hsh % 7 === 3) kind = kinds[1];
                if (hsh % 9 === 4) kind = kinds[2];
                if (!kind.orderId && hsh % 4 === 0 && order) kind = kinds[0];
                const clear = top - base - 0.14;
                const stack = Math.max(1, Math.min(2, Math.floor(clear / (kind.h + 0.02))));
                const jit = (hsh % 5 - 2) * 0.012;
                for (let n = 0; n < kind.per; n++) {
                  const cx = kind.per === 1 ? px : px + (n ? 0.29 : -0.29);
                  for (let st = 0; st < stack; st++) {
                    kind.list.push({
                      x: cx + jit, y: base + 0.14 + kind.h / 2 + st * (kind.h + 0.005), z: zc,
                      sx: kind.w, sy: kind.h, sz: kind.d, ry: jit * 1.4, below: st > 0 ? kind.list.length - 1 : -1
                    });
                  }
                }
                if (kind.per === 1 && hsh % 2 === 0) {
                  I.add("wrap", box, wrapMat, px, base + 0.14 + kind.h * stack / 2, zc, 1.17, kind.h * stack + 0.03, 1.0);
                }
              });
            });
          });
        }
      });
      kinds.forEach(function (kind) {
        if (!kind.list.length) return;
        const mat = new THREE.MeshStandardMaterial({ map: kind.tex, roughness: 0.88 });
        const inst = new THREE.InstancedMesh(box, mat, kind.list.length);
        inst.frustumCulled = false;
        const start = CDNS.stock.length;
        kind.list.forEach(function (m, i) {
          dummy.position.set(m.x, m.y, m.z);
          dummy.scale.set(m.sx, m.sy, m.sz);
          dummy.rotation.set(0, m.ry, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          CDNS.stock.push({
            x: m.x, y: m.y, z: m.z, sx: m.sx, sy: m.sy, sz: m.sz, ry: m.ry,
            name: kind.good[1], brand: kind.good[0], color: 0xb48a58, map: kind.tex,
            orderId: kind.orderId, taken: false, inst: inst, index: i, row: row, above: null
          });
        });
        kind.list.forEach(function (m, i) {
          if (m.below >= 0) CDNS.stock[start + m.below].above = CDNS.stock[start + i];
        });
        inst.instanceMatrix.needsUpdate = true;
        api.scene.add(inst);
        CDNS.stockRows.push({ z: z, start: start, count: kind.list.length });
      });
      if (order) {
        order.loc = "Aisle " + (row + 1) + "  ·  " + goodA[0] + " " + goodA[1];
        order.color = 0xb48a58;
        order.mesh = null;
      }
      api.sign("AISLE " + (row + 1) + "\n" + goodA[0] + "  ·  " + goodB[0], 0, 5.2, z, 0, 3.2, 0.8, "#161410", "#f4e7c8");
      [-1, 1].forEach(function (side) {
        api.sign(String(row + 1), side * 5.12, 2.4, z, side * Math.PI / 2 * -1, 0.9, 0.9, "#f0d040", "#161410");
        api.sign(String(row + 1), side * 41.6, 2.3, z + 3.3, -side * Math.PI / 2, 0.6, 0.45, "#161410", "#f0d878");
      });
      const dead = row % 6 === 5;
      const flicker = row % 5 === 2;
      const lz = z + 3.3;
      [-36, -18.25, 0, 18.25, 36].forEach(function (lx) {
        const off = dead && lx !== 0;
        const tube = api.addBox(2.6, 0.07, 0.16, lx, 8.55, lz, 0xf7f4ea, { solid: false });
        tube.material = new THREE.MeshBasicMaterial({ color: off ? 0x22252a : 0xe8e6dc });
        const housing = api.addBox(2.8, 0.06, 0.3, lx, 8.62, lz, 0x2a2c30, { solid: false });
        housing.material.metalness = 0.4;
        if (flicker && lx === 0) CDNS.flickers.push({ tube: tube, light: null, base: 0 });
        if (!off) CDNS.depotLamps.push({ tube: tube, light: null, x: lx, z: lz });
      });
      if (row % 2 === 0 || flicker) {
        const l = lamp(api.scene, 0, 8.1, lz, 0xe6e8de, dead ? 2.0 : 5.2, 19);
        if (flicker) {
          CDNS.flickers[CDNS.flickers.length - 1].light = l;
          CDNS.flickers[CDNS.flickers.length - 1].base = l.intensity;
        } else CDNS.depotLamps.push({ tube: null, light: l, base: l.intensity, x: 0, z: lz });
      }
      if (row % 4 === 1) {
        const lx = row % 8 === 1 ? -27 : 27;
        const l = lamp(api.scene, lx, 8.1, lz, 0xd8e0ea, 2.8, 15);
        CDNS.depotLamps.push({ tube: null, light: l, base: l.intensity, x: lx, z: lz });
      }
    }
    I.flush(api.scene);
  }

  function wallTv(api) {
    const feeds = [
      { name: "Bay", at: [0.2, 5.8, 16.2], look: [0, 1.3, 1] },
      { name: "Aisles", at: [0, 6.4, 34], look: [0, 1.4, 100] },
      { name: "East racks", at: [26, 6, 46], look: [6, 1.2, 90] },
      { name: "Street", at: [14, 4.8, 2], look: [40, 1.5, -12] }
    ];
    const target = new THREE.WebGLRenderTarget(256, 144);
    target.texture.colorSpace = THREE.SRGBColorSpace;
    const cams = feeds.map(function (feed) {
      const cam = new THREE.PerspectiveCamera(50, 256 / 144, 0.3, 220);
      cam.position.set(feed.at[0], feed.at[1], feed.at[2]);
      cam.lookAt(feed.look[0], feed.look[1], feed.look[2]);
      return cam;
    });
    const x = 18;
    const y = 2.05;
    const z = 18.5;
    api.addBox(3.15, 1.9, 0.1, x, y, 18.32, 0x121418, { solid: false });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.64),
      new THREE.MeshStandardMaterial({ color: 0x0c1218, roughness: 0.35, metalness: 0.25, emissive: 0x142028, emissiveIntensity: 0.55 })
    );
    screen.position.set(x, y, z);
    api.scene.add(screen);
    CDNS.cctv = { cams: cams, target: target, screen: screen, index: 0, open: false, dirty: false, names: feeds.map(function (f) { return f.name; }) };
    api.use(function () { return { x: x, y: y, z: z + 0.5 }; }, function () {
      if (CDNS.cctv.open) return "";
      return "E  open security camera";
    }, function () {
      const tv = CDNS.cctv;
      if (tv.open) return;
      tv.open = true;
      tv.dirty = true;
      if (document.exitPointerLock) document.exitPointerLock();
    }, 2.6);
  }

  function hangClipboard(api) {
    const x = -4.55;
    const y = 1.45;
    const z = 18.28;
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6240, roughness: 0.62, emissive: 0x3a2414, emissiveIntensity: 0.35 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.86, 0.045), wood);
    group.add(board);
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.66),
      new THREE.MeshBasicMaterial({ map: clipboardPaper() })
    );
    paper.position.set(0, -0.02, 0.035);
    group.add(paper);
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.09, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xd5dbe2 })
    );
    clip.position.set(0, 0.34, 0.04);
    group.add(clip);
    const peg = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.03),
      new THREE.MeshBasicMaterial({ color: 0x2a2c30 })
    );
    peg.position.set(0, 0.48, 0.03);
    group.add(peg);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.16),
      new THREE.MeshBasicMaterial({ map: clipboardLabel(), transparent: true })
    );
    label.position.set(0, 0.62, 0.04);
    group.add(label);
    api.scene.add(group);
    CDNS.wallClip = group;
    api.use(function () { return { x: x + 0.15, y: y, z: z + 0.85 }; }, function () {
      if (!api.hasClip()) return "E  take the clipboard";
      if (api.allDone()) return "E  hang the clipboard";
      return "";
    }, function () { api.clockIn(); }, 2.2);
  }

  function clipboardLabel() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#241c14";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#f3e7c4";
    g.font = "bold 64px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("CLIPBOARD", 256, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function clipboardPaper() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 360;
    const g = c.getContext("2d");
    g.fillStyle = "#efe3c8";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#c4b498";
    g.lineWidth = 2;
    g.strokeRect(10, 10, 236, 340);
    g.fillStyle = "#3a2c1c";
    g.font = "bold 28px Georgia, serif";
    g.textAlign = "center";
    g.fillText("NIGHT SHEET", 128, 52);
    g.strokeStyle = "rgba(90,70,40,0.35)";
    g.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const ly = 90 + i * 30;
      g.strokeRect(28, ly, 22, 22);
      g.beginPath();
      g.moveTo(62, ly + 16);
      g.lineTo(214, ly + 16);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  CDNS.buildWarehouse = function (api) {
    CDNS.mapBlocks = CDNS.mapBlocks || [];
    CDNS.mapBlocks.push({ x: 0, z: 48, w: 84, d: 28 });
    const wall = 0x3a4048;
    const h = 9.2;
    const floor = api.addBox(84, 0.2, 112, 0, 0.1, 73, 0x8a8e94, { floor: true, solid: false, rough: 0.72 });
    CDNS.texBox(floor, CDNS.concreteTex(14, 18), 0xc4c6c8);
    CDNS.texBox(api.addBox(0.5, h, 112, -42, h / 2, 73, wall), CDNS.metalTex("#4a525a", 28, 2.3), 0xd0d4d8);
    CDNS.texBox(api.addBox(0.5, h, 112, 42, h / 2, 73, wall), CDNS.metalTex("#4a525a", 28, 2.3), 0xd0d4d8);
    CDNS.texBox(api.addBox(84.5, h, 0.45, 0, h / 2, 128.6, wall), CDNS.metalTex("#4a525a", 21, 2.3), 0xd0d4d8);
    CDNS.texBox(api.addBox(37.9, h, 0.45, -23.1, h / 2, 18, wall), CDNS.metalTex("#4a525a", 9.5, 2.3), 0xd0d4d8);
    CDNS.texBox(api.addBox(37.9, h, 0.45, 23.1, h / 2, 18, wall), CDNS.metalTex("#4a525a", 9.5, 2.3), 0xd0d4d8);
    CDNS.texBox(api.addBox(8.4, h - 4.55, 0.45, 0, 4.55 + (h - 4.55) / 2, 18, wall), CDNS.metalTex("#4a525a", 2, 1.2), 0xd0d4d8);
    api.addBox(84, 0.22, 112, 0, 9.35, 73, 0x1e2126, { solid: false });
    [-1, 1].forEach(function (side) {
      const kick = api.addBox(0.1, 1.1, 110, side * 41.7, 0.75, 73, 0xe2b21a, { solid: false });
      kick.material.roughness = 0.6;
    });
    [-3.7, 3.7].forEach(function (lx) {
      api.addBox(0.12, 0.012, 100, lx, 0.207, 76, 0xd6ad2e, { solid: false, rough: 0.6 });
    });
    for (let r = 0; r < 14; r++) {
      [-1, 1].forEach(function (side) {
        api.addBox(29.5, 0.012, 0.1, side * 20.4, 0.207, 32 + r * 6.6 + 1.42 * 1, 0xd6ad2e, { solid: false });
        api.addBox(29.5, 0.012, 0.1, side * 20.4, 0.207, 32 + r * 6.6 - 1.42, 0xd6ad2e, { solid: false });
      });
    }
    for (let s = 0; s < 9; s++) {
      const stripe = api.addBox(1.3, 0.012, 0.22, -3 + s * 0.75, 0.207, 21.2, s % 2 ? 0x1a1a1a : 0xd6ad2e, { solid: false });
      stripe.rotation.y = 0.6;
    }
    for (let t = 0; t < 8; t++) {
      api.addBox(84, 0.08, 0.08, 0, 8.95, 24 + t * 14.5, 0x3c4248, { solid: false });
      for (let k = 0; k < 12; k++) {
        const web = api.addBox(0.05, 0.8, 0.05, -38.5 + k * 7, 8.6, 24 + t * 14.5, 0x3c4248, { solid: false });
        web.rotation.z = k % 2 ? 0.7 : -0.7;
      }
    }
    for (let d = 0; d < 3; d++) {
      const duct = api.addBox(0.6, 0.6, 106, -24 + d * 24, 8.2, 74, 0x5a6066, { solid: false });
      duct.material.metalness = 0.6;
      duct.material.roughness = 0.35;
    }
    if (api.garage) api.garage({ x: 0, z: 18, w: 7.7, h: 4.4 });
    api.sign("NIGHT DEPOT", 0, 6.35, 17.62, 0, 6.2, 0.72, "#1c1812", "#f0e2b0");
    hangClipboard(api);

    api.addBox(4.2, 0.95, 1.3, 8, 0.48, 22, 0x4a4038);
    api.sign("PACK / SCAN", 8, 1.8, 22.8, 0, 2.2, 0.32, "#243028", "#d5e6cf");
    api.use(function () { return { x: 8, y: 1.2, z: 22.4 }; }, function () {
      const held = api.held();
      if (!held) return "Packing counter";
      if (held.progress === "carried") return "Scan barcode";
      if (held.progress === "scanned") return "Print label";
      return "Packing counter";
    }, function () { api.pack(); });
    lamp(api.scene, 8, 3.2, 22, 0xffe2b0, 4, 12);
    lamp(api.scene, 0, 4.6, 20, 0xeef3ff, 7.5, 16);

    wallTv(api);
    api.addBox(1.2, 0.08, 0.7, 6, 0.16, 26, 0x24282c);
    api.addBox(0.12, 1.1, 0.5, 6.4, 0.7, 26, 0xe2a31a, { solid: false });

    [-28, 28].forEach(function (x) {
      api.sign("ZONE " + (x < 0 ? "A" : "B"), x, 7.6, 27, 0, 1.6, 0.36, "#1c1c1c", "#f0d878");
    });
    stockField(api);
    const fill = new THREE.HemisphereLight(0xf2f6ff, 0x3a342c, 0.15);
    api.scene.add(fill);
    CDNS.depotFill = fill;
  };

  function panelTex(floors) {
    const W = 128;
    const H = 330;
    return canvasTex(W, H, function (g) {
      const grad = g.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "#7c8288");
      grad.addColorStop(0.5, "#a4aab0");
      grad.addColorStop(1, "#767c82");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = "rgba(255,255,255,0.05)";
        g.fillRect(0, Math.random() * H, W, 1);
      }
      g.fillStyle = "#101214";
      g.fillRect(24, 12, 80, 30);
      g.fillStyle = "#d8562e";
      g.font = "bold 22px Consolas, monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("--", 64, 28);
      g.font = "bold 15px Segoe UI, Arial, sans-serif";
      for (let i = 0; i < floors; i++) {
        const p = liftButton(i);
        const u = (p.z - 0.36) / 0.24 * W;
        const v = (1.56 - p.y) / 0.62 * H;
        g.strokeStyle = "#3a3e42";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(u, v, 13, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#16181a";
        g.fillText(i === 0 ? "L" : String(i + 1), u - 23, v + 1);
      }
      const by = H - 40;
      [["\u25C0\u25B6", 40], ["\u25B6\u25C0", 88]].forEach(function (k) {
        g.strokeStyle = "#3a3e42";
        g.beginPath();
        g.arc(k[1], by, 13, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#16181a";
        g.font = "11px Segoe UI, Arial, sans-serif";
        g.fillText(k[0], k[1], by + 1);
      });
      g.fillStyle = "#b8a020";
      g.beginPath();
      g.arc(64, H - 12, 7, 0, Math.PI * 2);
      g.fill();
    });
  }

  function liftButton(i) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    return { y: 1.02 + row * 0.12, z: 0.48 + (col ? 0.05 : -0.05) };
  }

  function localFrame(api, b) {
    const s = b.side;
    const yawOff = s > 0 ? 0 : Math.PI;
    function wx(lx) { return b.x + s * lx; }
    function wz(lz) { return b.z + s * lz; }
    return {
      s: s, yawOff: yawOff, x: wx, z: wz,
      box: function (w, h, d, lx, y, lz, color, opt) { return api.addBox(w, h, d, wx(lx), y, wz(lz), color, opt); },
      block: function (x0, x1, y0, y1, z0, z1) {
        return api.block(Math.min(wx(x0), wx(x1)), Math.max(wx(x0), wx(x1)), y0, y1, Math.min(wz(z0), wz(z1)), Math.max(wz(z0), wz(z1)));
      },
      sign: function (text, lx, y, lz, yaw, w, h, bg, fg) { return api.sign(text, wx(lx), y, wz(lz), yaw + yawOff, w, h, bg, fg); },
      place: function (obj, lx, y, lz, yaw) {
        obj.position.set(wx(lx), y, wz(lz));
        obj.rotation.y = (yaw || 0) + yawOff;
        return obj;
      }
    };
  }

  function extinguisher() {
    const M = cached("extMats", function () {
      return {
        red: new THREE.MeshStandardMaterial({ color: 0xb01a14, roughness: 0.32, metalness: 0.2 }),
        black: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 }),
        chrome: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.2, metalness: 0.8 }),
        label: new THREE.MeshStandardMaterial({ color: 0xece4cc, roughness: 0.8 }),
        sign: new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, function (g) {
          g.fillStyle = "#c01c16"; g.fillRect(0, 0, 128, 128);
          g.fillStyle = "#fff"; g.font = "bold 30px Arial"; g.textAlign = "center";
          g.fillText("FIRE", 64, 48); g.fillText("EXT.", 64, 88);
        }), roughness: 0.7 })
      };
    });
    const g = new THREE.Group();
    function add(geo, mat, x, y, z, rx, rz) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (rz) m.rotation.z = rz;
      g.add(m);
      return m;
    }
    add(new THREE.BoxGeometry(0.16, 0.04, 0.1), M.black, 0, 0.92, -0.03);
    add(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 16), M.red, 0, 0.62, 0.05);
    add(new THREE.SphereGeometry(0.075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.red, 0, 0.83, 0.05);
    add(new THREE.CylinderGeometry(0.077, 0.077, 0.12, 16, 1, true, -0.9, 1.8), M.label, 0, 0.6, 0.05);
    add(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 8), M.chrome, 0, 0.92, 0.05);
    add(new THREE.BoxGeometry(0.11, 0.02, 0.03), M.black, 0.03, 0.955, 0.05);
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), M.chrome, -0.03, 0.93, 0.085, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 6), M.black, 0.075, 0.74, 0.08, 0, -0.12);
    add(new THREE.ConeGeometry(0.02, 0.07, 8), M.black, 0.098, 0.53, 0.08, Math.PI);
    const sign = add(new THREE.PlaneGeometry(0.2, 0.2), M.sign, 0, 1.28, -0.075);
    sign.position.z = -0.078;
    return g;
  }

  function buildLift(api, b, F, back) {
    const rise = b.rise;
    const H = b.floors * rise + 0.3;
    const s = F.s;
    const cz = back - 1.08;
    const sx = F.x(0);
    const sz = F.z(cz);
    const brushed = new THREE.MeshStandardMaterial({ map: CDNS.metalTex("#9aa0a6", 1, 1), metalness: 0.45, roughness: 0.34 });
    const steel = new THREE.MeshStandardMaterial({ map: CDNS.metalTex("#b4bac0", 1, 1), color: 0xd8dce0, metalness: 0.45, roughness: 0.3 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x5a6066, metalness: 0.7, roughness: 0.35 });
    const shaftWall = 0x5e5a52;
    F.box(0.12, H + 1.6, 1.98, -1.03, (H + 1.6) / 2, back - 1.08, shaftWall);
    F.box(0.12, H + 1.6, 1.98, 1.03, (H + 1.6) / 2, back - 1.08, shaftWall);
    F.box(2.18, H + 1.6, 0.12, 0, (H + 1.6) / 2, back - 2.07, shaftWall);
    CDNS.texBox(F.box(2.6, 1.7, 2.5, 0, H + 1.6, back - 1.0, 0x6a645a, { solid: false }), repeatTex(cached("roofConc", function () { return CDNS.panelConcreteTex(0x6a645a); }), 1, 1), 0xffffff);

    const cab = new THREE.Group();
    function part(geo, mat, x, y, z) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      cab.add(m);
      return m;
    }
    part(new THREE.BoxGeometry(1.76, 0.08, 1.7), new THREE.MeshStandardMaterial({ map: CDNS.tileTex("#3a3632", "#2a2622", 2, 2), roughness: 0.8 }), 0, 0.04, 0);
    part(new THREE.BoxGeometry(1.76, 0.06, 1.7), new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.6 }), 0, 2.3, 0);
    part(new THREE.BoxGeometry(1.0, 0.02, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff1da }), 0, 2.265, 0);
    [-0.86, 0.86].forEach(function (x) {
      part(new THREE.BoxGeometry(0.04, 2.25, 1.66), brushed, x, 1.13, 0);
    });
    part(new THREE.BoxGeometry(1.72, 2.25, 0.04), brushed, 0, 1.13, 0.85);
    part(new THREE.BoxGeometry(1.3, 1.0, 0.01), new THREE.MeshStandardMaterial({ color: 0x8e979e, metalness: 0.35, roughness: 0.18 }), 0, 1.5, 0.826);
    const rail = new THREE.CylinderGeometry(0.018, 0.018, 1.5, 10);
    const backRail = part(rail, darkSteel, 0, 0.92, 0.77);
    backRail.rotation.z = Math.PI / 2;
    const sideRail = part(rail, darkSteel, -0.78, 0.92, 0.05);
    sideRail.rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(0.014, 0.66, 0.26), darkSteel, 0.84, 1.25, -0.48);
    const face = part(new THREE.PlaneGeometry(0.24, 0.62), new THREE.MeshStandardMaterial({ map: panelTex(b.floors), metalness: 0.4, roughness: 0.4 }), 0.832, 1.25, -0.48);
    face.rotation.y = -Math.PI / 2;
    const btnGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.014, 18);
    const buttons = [];
    for (let i = 0; i < b.floors; i++) {
      const p = liftButton(i);
      const mat = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, metalness: 0.7, roughness: 0.28, emissive: 0xffa830, emissiveIntensity: 0.04 });
      const btn = part(btnGeo, mat, 0.826, p.y, p.z - 0.96);
      btn.rotation.z = Math.PI / 2;
      buttons.push(btn);
    }
    const cabLight = new THREE.PointLight(0xfff0dc, 0.9, 4.5, 2);
    cabLight.position.set(0, 2.05, 0);
    cab.add(cabLight);
    const cabLeaf = new THREE.BoxGeometry(0.56, 2.12, 0.035);
    const cabLeft = part(cabLeaf, steel, -0.265, 1.06, -0.8);
    const cabRight = part(cabLeaf, steel, 0.265, 1.06, -0.8);
    cab.position.set(sx, 0, sz);
    cab.rotation.y = s > 0 ? Math.PI : 0;
    api.scene.add(cab);
    const flip = -s;

    const lift = {
      id: b.id, x: sx, z: sz, y: 0, target: 0, floors: b.floors, rise: rise, face: s,
      mesh: cab, buttons: buttons, leaves: [], cabDoors: [cabLeft, cabRight],
      doorAmt: 0, doorT: 0, summoned: false, hold: 0, announced: false, light: cabLight
    };
    CDNS.lifts.push(lift);

    const leafGeo = new THREE.BoxGeometry(0.56, 2.12, 0.045);
    const doorZ = F.z(back - 0.02);
    for (let f = 0; f < b.floors; f++) {
      const fy = f * rise;
      F.box(0.5, rise, 0.3, -0.78, fy + rise / 2, back, 0x8a8070);
      F.box(0.5, rise, 0.3, 0.78, fy + rise / 2, back, 0x8a8070);
      F.box(1.06, rise - 2.15, 0.3, 0, fy + 2.15 + (rise - 2.15) / 2, back, 0x8a8070);
      [-0.6, 0.6].forEach(function (tx) {
        const m = F.box(0.09, 2.24, 0.05, tx, fy + 1.1, back + 0.17, 0x9aa0a6, { solid: false });
        m.material = brushed;
      });
      const top = F.box(1.29, 0.09, 0.05, 0, fy + 2.2, back + 0.17, 0x9aa0a6, { solid: false });
      top.material = brushed;
      const sill = F.box(1.2, 0.02, 0.12, 0, fy + 0.085, back + 0.06, 0x8a9096, { solid: false });
      sill.material = darkSteel;
      const left = new THREE.Mesh(leafGeo, steel);
      const right = new THREE.Mesh(leafGeo, steel);
      left.position.set(sx - 0.27, fy + 1.06, doorZ);
      right.position.set(sx + 0.27, fy + 1.06, doorZ);
      api.scene.add(left);
      api.scene.add(right);
      const slabBlock = F.block(-0.56, 0.56, fy, fy + 2.15, back - 0.14, back + 0.1);
      const plate = F.box(0.11, 0.2, 0.015, 0.84, fy + 1.15, back + 0.16, 0x3a3e42, { solid: false });
      plate.material = brushed;
      const callMat = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, metalness: 0.6, roughness: 0.3, emissive: 0xffa830, emissiveIntensity: 0.05 });
      const call = new THREE.Mesh(btnGeo, callMat);
      call.rotation.x = Math.PI / 2;
      call.position.set(F.x(0.84), fy + 1.15, F.z(back + 0.17));
      api.scene.add(call);
      const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: 0x2a2420 }));
      arrow.position.set(sx, fy + 2.36, F.z(back + 0.18));
      api.scene.add(arrow);
      F.sign(f === 0 ? "L" : String(f + 1), 0, fy + 2.62, back + 0.18, 0, 0.32, 0.26, "#1a1816", "#f0d9a8");
      lift.leaves.push({ floor: f, x: sx, z: doorZ, floorY: fy, left: left, right: right, slab: slabBlock, call: call, arrow: arrow });
      (function (floor, cy) {
        api.use(function () { return { x: F.x(0.84), y: cy + 1.15, z: F.z(back + 0.4) }; }, function () {
          return "Call elevator";
        }, function () {
          lift.target = floor;
          lift.summoned = true;
          lift.hold = 0;
          api.click();
        }, 1.9);
      })(f, fy);
    }
    for (let i = 0; i < b.floors; i++) {
      (function (floor) {
        const p = liftButton(floor);
        function inside() {
          const pl = api.player();
          return Math.abs(pl.x - sx) < 0.9 && Math.abs(pl.z - sz) < 0.9 && Math.abs(pl.y - lift.y) < 1.2;
        }
        api.use(function () {
          return { x: sx + flip * 0.826, y: lift.y + p.y, z: sz + flip * (p.z - 0.96) };
        }, function () {
          if (!inside()) return "";
          return floor === 0 ? "Lobby" : "Floor " + (floor + 1);
        }, function () {
          if (!inside()) return;
          lift.target = floor;
          lift.summoned = true;
          lift.hold = 0;
          api.click();
        }, 1.6, true);
      })(i);
    }
  }

  const knockLines = [
    "No answer.",
    "Something shuffles behind the door, then goes still.",
    "A TV goes quiet on the other side.",
    "Nobody answers. The peephole darkens for a second.",
    "A chain rattles. Nobody opens it.",
    "Someone whispers through the door: \"Not tonight.\"",
    "A dog growls low, then stops all at once."
  ];

  function facadeTex(style, color) {
    return cached(style + color, function () {
      if (style === "brick") return CDNS.brickTex(color, 1, 1);
      if (style === "stone") return CDNS.stoneTex(color);
      if (style === "concrete") return CDNS.panelConcreteTex(color);
      if (style === "tile") return CDNS.claddingTex(color);
      if (style === "siding") return CDNS.sidingTex(color);
      return CDNS.stuccoTex(color);
    });
  }

  function facadeRepeat(style) {
    if (style === "brick") return [2.6, 2.6];
    if (style === "stone") return [3.2, 2.4];
    if (style === "concrete") return [3.6, 3.1];
    if (style === "tile") return [2.4, 1.2];
    if (style === "siding") return [3, 2.4];
    return [4, 4];
  }

  function clad(mesh, style, color, w, h) {
    const r = facadeRepeat(style);
    return CDNS.texBox(mesh, repeatTex(facadeTex(style, color), w / r[0], h / r[1]), 0xffffff);
  }

  const shared = {};
  function sharedMats() {
    if (shared.ready) return shared;
    shared.ready = true;
    shared.box = new THREE.BoxGeometry(1, 1, 1);
    shared.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
    shared.glassDark = new THREE.MeshStandardMaterial({ color: 0x0e141c, roughness: 0.12, metalness: 0.7 });
    shared.lit = [0, 1, 2, 3].map(function (k) {
      const t = litWindowTex(k);
      return new THREE.MeshStandardMaterial({ color: 0x1a140c, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k === 2 ? 0.7 : 0.85, roughness: 0.3 });
    });
    shared.trim = {};
    shared.trimMat = function (c) {
      return shared.trim[c] || (shared.trim[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
    };
    shared.metal = new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.5, metalness: 0.6 });
    shared.rust = new THREE.MeshStandardMaterial({ map: CDNS.metalTex("#3a2e26", 1, 1), roughness: 0.6, metalness: 0.5 });
    shared.roof = new THREE.MeshStandardMaterial({ map: CDNS.roofTex(), roughness: 0.95 });
    shared.ac = new THREE.MeshStandardMaterial({ map: CDNS.metalTex("#8a8e90", 1, 1), roughness: 0.5, metalness: 0.4 });
    shared.shutter = new THREE.MeshStandardMaterial({ map: CDNS.metalTex("#6a6e72", 6, 1), roughness: 0.5, metalness: 0.5 });
    shared.shop = [shopTex(3), shopTex(8), shopTex(13)].map(function (t) {
      return new THREE.MeshStandardMaterial({ color: 0x14100c, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.75, roughness: 0.2 });
    });
    shared.awning = [["#7a1e1e", "#d8ccb0"], ["#1e4a2a", "#d8ccb0"], ["#1e2e5a", "#c8c0a8"], ["#4a2a1a", "#c89a48"]].map(function (c) {
      return new THREE.MeshStandardMaterial({ map: awningTex(c[0], c[1]), roughness: 0.85 });
    });
    shared.bulb = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });
    shared.wood = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.85 });
    shared.leaf = new THREE.MeshStandardMaterial({ color: 0x1e2a18, roughness: 0.95 });
    shared.bark = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.95 });
    shared.ico = new THREE.IcosahedronGeometry(1, 1);
    return shared;
  }

  function facadeWindows(I, opt) {
    const S = sharedMats();
    const r = rng(opt.seed);
    const o = opt.out;
    const cols = Math.max(1, Math.floor((opt.w - 1.0) / opt.pitch));
    const span = opt.w - 1.0;
    for (let f = 0; f < opt.floors; f++) {
      const y = opt.y0 + f * opt.rise;
      for (let c = 0; c < cols; c++) {
        const x = opt.x - span / 2 + (c + 0.5) * (span / cols);
        if (opt.skip && opt.skip(f, x)) continue;
        const roll = r();
        let mat = S.glassDark;
        let key = "gd";
        if (roll < 0.18) { mat = S.lit[0]; key = "l0"; }
        else if (roll < 0.27) { mat = S.lit[1]; key = "l1"; }
        else if (roll < 0.33) { mat = S.lit[2]; key = "l2"; }
        else if (roll < 0.36) { mat = S.lit[3]; key = "l3"; }
        const fz = opt.z + o * 0.03;
        I.add("frame" + opt.trim, S.box, S.trimMat(opt.trim), x, y, fz, opt.ww + 0.18, opt.wh + 0.18, 0.06);
        I.add(key, S.box, mat, x, y, opt.z + o * 0.07, opt.ww, opt.wh, 0.02);
        I.add("mull" + opt.trim, S.box, S.trimMat(opt.trim), x, y, opt.z + o * 0.085, 0.05, opt.wh, 0.02);
        I.add("mull" + opt.trim, S.box, S.trimMat(opt.trim), x, y + opt.wh * 0.12, opt.z + o * 0.085, opt.ww, 0.05, 0.02);
        I.add("sill" + opt.trim, S.box, S.trimMat(opt.trim), x, y - opt.wh / 2 - 0.1, opt.z + o * 0.1, opt.ww + 0.34, 0.08, 0.2);
        if (opt.lintel) I.add("lint" + opt.lintel, S.box, S.trimMat(opt.lintel), x, y + opt.wh / 2 + 0.16, opt.z + o * 0.05, opt.ww + 0.3, 0.2, 0.1);
        if (opt.ac && r() < 0.12 && f > 0) I.add("acw", S.box, S.ac, x, y - opt.wh / 2 + 0.25, opt.z + o * 0.35, 0.7, 0.45, 0.6);
      }
    }
  }

  function fireEscape(I, x, z, o, floors, y0, rise) {
    const S = sharedMats();
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * rise;
      I.add("fe", S.box, S.rust, x, y, z + o * 0.65, 3.2, 0.06, 1.2);
      I.add("fe", S.box, S.rust, x, y + 0.95, z + o * 1.24, 3.2, 0.04, 0.04);
      I.add("fe", S.box, S.rust, x, y + 0.5, z + o * 1.24, 3.2, 0.03, 0.03);
      for (let k = 0; k < 9; k++) I.add("fe", S.box, S.rust, x - 1.55 + k * 0.39, y + 0.48, z + o * 1.24, 0.025, 0.95, 0.025);
      [-1.58, 1.58].forEach(function (dx) { I.add("fe", S.box, S.rust, x + dx, y + 0.48, z + o * 0.65, 0.03, 0.95, 1.2); });
      if (f < floors - 1) {
        const len = Math.hypot(2.6, rise);
        I.add("fe", S.box, S.rust, x, y + rise / 2, z + o * 0.85, len, 0.05, 0.6, 0, 0, Math.atan2(rise, 2.6) * (f % 2 ? 1 : -1));
      }
    }
    I.add("fe", S.box, S.rust, x + 1.2, y0 - 1.2, z + o * 1.0, 0.04, 2.2, 0.04);
    I.add("fe", S.box, S.rust, x + 1.6, y0 - 1.2, z + o * 1.0, 0.04, 2.2, 0.04);
    for (let k = 0; k < 6; k++) I.add("fe", S.box, S.rust, x + 1.4, y0 - 2.1 + k * 0.35, z + o * 1.0, 0.4, 0.03, 0.03);
  }

  function waterTower(api, x, y, z) {
    const S = sharedMats();
    const wood = new THREE.MeshStandardMaterial({ map: CDNS.sidingTex(0x4a3a2a), roughness: 0.9 });
    const g = new THREE.Group();
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 16), wood);
    tank.position.y = 3.4;
    g.add(tank);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.9, 16), S.metal);
    roof.position.y = 5.05;
    g.add(roof);
    [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(function (p) {
      const leg = new THREE.Mesh(S.box, S.rust);
      leg.scale.set(0.12, 2.2, 0.12);
      leg.position.set(p[0], 1.1, p[1]);
      g.add(leg);
    });
    [0.5, 1.6].forEach(function (yy) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.03, 4, 20), S.metal);
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.3 + yy;
      g.add(band);
    });
    g.position.set(x, y, z);
    api.scene.add(g);
  }

  CDNS.buildApartment = function (api, b, I) {
    CDNS.mapBlocks.push({ x: b.x, z: b.z, w: b.w, d: b.d });
    const S = sharedMats();
    const F = localFrame(api, b);
    const s = F.s;
    const rise = b.rise;
    const hw = b.w / 2;
    const hd = b.d / 2;
    const front = hd;
    const back = -hd;
    const H = b.floors * rise;
    const tall = H + 1.2;
    const cw = 1.6;
    const lobbyDepth = 4.5;
    const style = b.style;

    const gap = 1.03;
    [-1, 1].forEach(function (k) {
      clad(F.box(hw - gap, tall, 0.3, k * (gap + (hw - gap) / 2), tall / 2, back, b.wall), style, b.wall, hw - gap, tall);
      clad(F.box(0.3, tall, b.d, k * hw, tall / 2, 0, b.wall), style, b.wall, b.d, tall);
    });
    const doorW = 1.6;
    const sideW = (b.w - doorW) / 2;
    [-1, 1].forEach(function (k) {
      clad(F.box(sideW, tall, 0.3, k * (doorW / 2 + sideW / 2), tall / 2, front, b.wall), style, b.wall, sideW, tall);
    });
    clad(F.box(doorW, tall - 2.5, 0.3, 0, 2.5 + (tall - 2.5) / 2, front, b.wall), style, b.wall, doorW, tall - 2.5);
    const roofCap = F.box(b.w + 0.1, 0.2, b.d + 0.1, 0, H + 0.12, 0, 0x2a2826, { solid: false });
    roofCap.material = S.roof;
    const corniceY = tall - 0.2;
    F.box(b.w + 0.6, 0.45, 0.7, 0, corniceY, front + 0.2, b.trim, { solid: false });
    F.box(b.w + 0.3, 0.2, 0.45, 0, corniceY - 0.4, front + 0.1, b.trim, { solid: false });
    for (let k = 0; k < Math.floor(b.w / 0.9); k++) {
      F.box(0.16, 0.22, 0.3, -hw + 0.45 + k * 0.9, corniceY - 0.3, front + 0.3, b.trim, { solid: false });
    }
    for (let f = 1; f < b.floors; f++) {
      F.box(b.w + 0.12, 0.14, 0.14, 0, f * rise, front + 0.1, b.trim, { solid: false });
    }
    F.box(b.w + 0.1, 0.6, 0.12, 0, 0.3, front + 0.1, 0x3a3632, { solid: false });
    [-1, 1].forEach(function (k) {
      F.box(0.5, tall - 0.4, 0.2, k * (hw - 0.1), (tall - 0.4) / 2, front + 0.12, b.trim, { solid: false });
    });
    const o = s;
    facadeWindows(I, {
      x: b.x, z: F.z(front + 0.15), out: o, w: b.w, floors: b.floors, y0: 1.6, rise: rise,
      pitch: style === "concrete" ? 2.6 : 2.0, ww: style === "concrete" ? 1.6 : 0.95, wh: style === "concrete" ? 1.3 : 1.55,
      trim: b.trim, lintel: style === "brick" ? 0xb0a48c : 0, seed: b.x * 7, ac: true,
      skip: function (f, x) { return f < 2 && Math.abs(x - b.x) < 2.3; }
    });
    if (style === "brick") fireEscape(I, F.x(hw - 3.5), F.z(front + 0.15), o, b.floors - 1, rise, rise);
    if (style === "concrete") {
      for (let f = 1; f < b.floors; f++) {
        [-hw + 3, hw - 3].forEach(function (lx) {
          I.add("balc", S.box, S.trimMat(0x6a6e72), F.x(lx), f * rise + 0.05, F.z(front + 0.75), 2.6, 0.14, 1.2);
          I.add("balcr", S.box, S.metal, F.x(lx), f * rise + 0.6, F.z(front + 1.33), 2.6, 0.9, 0.04);
        });
      }
    }
    if (b.floors >= 5) waterTower(api, F.x(-hw + 3.5), H + 0.2, F.z(back + 3));
    for (let k = 0; k < 3; k++) I.add("acroof", S.box, S.ac, F.x(-2 + k * 2.6), H + 0.65, F.z(2 + (k % 2)), 1.3, 0.9, 1.0);

    const canopy = F.box(3.2, 0.14, 1.6, 0, 2.75, front + 0.95, b.trim, { solid: false });
    canopy.material = S.trimMat(b.trim);
    [-1.45, 1.45].forEach(function (lx) { F.box(0.08, 2.7, 0.08, lx, 1.35, front + 1.65, 0x22262a, { solid: false }); });
    F.box(3.0, 0.16, 1.0, 0, 0.08, front + 0.65, 0x8a8478, { floor: true, solid: false });
    F.box(2.6, 0.08, 0.5, 0, 0.2, front + 0.45, 0x8a8478, { floor: true, solid: false });
    const bulb = F.box(0.3, 0.06, 0.3, 0, 2.66, front + 0.95, 0xffe2b0, { solid: false });
    bulb.material = S.bulb;
    lamp(api.scene, F.x(0), 2.5, F.z(front + 1.0), 0xffd6a0, 1.3, 8);
    api.door({
      x: F.x(0), z: F.z(front), w: 1.6, h: 2.45, color: b.door, inward: s > 0 ? 1 : -1,
      useX: F.x(0), useZ: F.z(front + 0.1), open: "Enter " + b.name, shut: "Close door", near: 2.2
    });
    F.sign(b.addr, 0, 2.97, front + 1.76, 0, 2.6, 0.26, "#2a1a12", "#f4ead8");
    F.sign(b.name.toUpperCase(), 0, rise + 1.35, front + 0.17, 0, 4.2, 0.5, "#1a1410", "#e8d4a8");
    F.sign(String(parseInt(b.addr, 10)), 1.15, 2.1, front + 0.17, 0, 0.42, 0.3, "#c9a85a", "#2a1e0c");
    const hasBuzzer = b.units.some(function (u) {
      const ord = CDNS.orders.filter(function (x) { return x.dest === u.dest; })[0];
      return ord && ord.buzzer;
    });
    F.box(0.22, 0.34, 0.04, -1.2, 1.35, front + 0.17, 0x9a9a92, { solid: false }).material = S.ac;
    if (hasBuzzer) {
      api.use(function () { return { x: F.x(-1.2), y: 1.35, z: F.z(front + 0.45) }; }, function () {
        return api.buzzLabel();
      }, function () { api.buzz(); }, 1.8);
    }

    const start = api.scene.children.length;
    const lobby = F.box(b.w, 0.16, b.d, 0, 0.08, 0, 0x6a5e52, { floor: true, solid: false });
    CDNS.texBox(lobby, CDNS.tileTex(style === "stone" ? "#d8d0c0" : "#c8c0b0", "#2a2622", b.w / 2.4, b.d / 2.4), 0xd8d0c4);
    const carpet = CDNS.carpetTex(["#4a1e1e", "#1e2e3a", "#3a2e1e", "#2a2a30"][b.x % 4 | 0], "#8a6a3a");
    const plaster = cached("plaster" + b.id, function () { return CDNS.plasterTex([0xb8aa90, 0x9aa49a, 0xc0b49c, 0x8a9098, 0xa49480][(b.x / 7 | 0) % 5]); });
    const ceilMat = new THREE.MeshStandardMaterial({ map: repeatTex(cached("ceil", function () { return CDNS.tileTex("#d8d2c4", "#ccc6b8", 1, 1); }), b.w / 1.2, b.d / 1.2), roughness: 0.95 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x5a5248, roughness: 0.9 });
    function slab(x0, x1, z0, z1, y) {
      if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
      const m = F.box(x1 - x0, 0.14, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, 0x6a5e52, { floor: true, solid: false });
      const top = new THREE.MeshStandardMaterial({ map: repeatTex(carpet, (x1 - x0) / 2, (z1 - z0) / 2), roughness: 0.95 });
      m.material = [edgeMat, edgeMat, top, ceilMat, edgeMat, edgeMat];
    }
    const sx0 = 1.75;
    const sx1 = 4.35;
    const hole0 = back + 0.15;
    const hole1 = back + 3.85;
    for (let f = 1; f <= b.floors; f++) {
      const y = f * rise;
      if (f < b.floors) {
        slab(-hw + 0.15, sx0, back - 0.12, front - 0.15, y);
        slab(sx1, hw - 0.15, back - 0.12, front - 0.15, y);
        slab(sx0, sx1, hole1, front - 0.15, y);
        slab(sx0, sx1, back - 0.12, hole0, y);
      } else slab(-hw + 0.15, hw - 0.15, back - 0.12, front - 0.15, y);
    }

    function wallPiece(w, h, d, lx, y, lz, rx, ry, opt) {
      const m = F.box(w, h, d, lx, y, lz, 0xb8aa90, opt);
      CDNS.texBox(m, repeatTex(plaster, rx, ry), 0xffffff);
      return m;
    }
    function partition(px, z0, z1, fy, openings) {
      const list = openings.slice().sort(function (a, c) { return a.z0 - c.z0; });
      let zc = z0;
      list.forEach(function (op) {
        if (op.z0 > zc + 0.02) wallPiece(0.15, rise, op.z0 - zc, px, fy + rise / 2, (zc + op.z0) / 2, (op.z0 - zc) / 2.5, rise / 2.5);
        wallPiece(0.15, rise - op.h, op.z1 - op.z0, px, fy + op.h + (rise - op.h) / 2, (op.z0 + op.z1) / 2, 0.4, 0.3);
        zc = op.z1;
      });
      if (z1 > zc + 0.02) wallPiece(0.15, rise, z1 - zc, px, fy + rise / 2, (zc + z1) / 2, (z1 - zc) / 2.5, rise / 2.5);
      zc = z0;
      list.concat([{ z0: z1, z1: z1 }]).forEach(function (op) {
        if (op.z0 > zc + 0.05) {
          const wain = F.box(0.17, 0.95, op.z0 - zc, px, fy + 0.55, (zc + op.z0) / 2, 0x4a3426, { solid: false });
          wain.material = S.wood;
          F.box(0.19, 0.06, op.z0 - zc, px, fy + 1.04, (zc + op.z0) / 2, 0x3a2a1e, { solid: false }).material = S.wood;
        }
        zc = op.z1;
      });
    }

    const slotZ = [back + 3.0, back + 6.5, back + 6.5, back + 9.8, back + 9.8];
    const slotSide = [-1, -1, 1, -1, 1];
    const names = CDNS.surnames;
    let nameIdx = Math.abs(b.x * 3 | 0);
    const r = rng(b.x * 13);

    function unitDoor(fy, slot, label, plateName, resident) {
      const side = slotSide[slot];
      const lz = slotZ[slot];
      const nW = -side * s;
      const wx = F.x(side * 1.625);
      const wz = F.z(lz);
      [-0.57, 0.57].forEach(function (dz) {
        F.box(0.21, 2.36, 0.1, side * 1.675, fy + 1.25, lz + dz, 0x2a2018, { solid: false }).material = S.trimMat(0x2a2018);
      });
      F.box(0.21, 0.12, 1.24, side * 1.675, fy + 2.38, lz, 0x2a2018, { solid: false }).material = S.trimMat(0x2a2018);
      const color = resident ? b.door : [0x4a2a20, 0x2a3a2c, 0x3a3a44, 0x5a4a3a, 0x20262c][(slot + fy | 0) % 5];
      const tex = doorTex(color, label);
      const leafMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
      const hinge = new THREE.Group();
      hinge.position.set(wx, fy + 0.07, wz - 0.49);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.14, 0.98), leafMat);
      leaf.position.set(0, 1.07, 0.49);
      hinge.add(leaf);
      const knobMat = S.trimMat(0xc8a858);
      [-1, 1].forEach(function (k) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), knobMat);
        knob.position.set(k * 0.06, 1.0, 0.86);
        hinge.add(knob);
        const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), knobMat);
        rose.rotation.z = Math.PI / 2;
        rose.position.set(k * 0.035, 1.0, 0.86);
        hinge.add(rose);
      });
      api.scene.add(hinge);
      F.block(side * 1.55, side * 1.75, fy, fy + 2.3, lz - 0.55, lz + 0.55);
      F.sign(plateName, side * 1.58 - side * 0.02, fy + 2.5, lz, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9, 0.2, "#2a2016", "#e8d49a");
      const mat = F.box(0.55, 0.02, 0.85, side * 1.28, fy + 0.08, lz, [0x3a2e24, 0x2a3024, 0x3a2424][slot % 3], { solid: false });
      mat.material.roughness = 1;
      const unit = {
        hinge: hinge, ang: 0, target: 0, open: -nW * 1.4, person: null, dest: resident ? resident.dest : null,
        who: resident ? resident.who : plateName, label: label, state: "shut", t: 0, line: knockLines[(slot * 3 + fy * 7 | 0) % knockLines.length],
        x: F.x(side * 1.3), y: fy, z: wz
      };
      if (resident) {
        wallPiece(0.12, rise, 1.7, side * 3.45, fy + rise / 2, lz, 0.7, 1.2);
        [-0.85, 0.85].forEach(function (dz) { wallPiece(1.7, rise, 0.12, side * 2.6, fy + rise / 2, lz + dz, 0.7, 1.2); });
        F.box(1.6, 0.02, 1.6, side * 2.6, fy + 0.085, lz, 0x5a3a28, { solid: false }).material.roughness = 1;
        F.box(0.05, 0.5, 0.36, side * 3.38, fy + 1.6, lz + 0.2, 0x8a6a3a, { solid: false });
        F.box(0.3, 0.9, 0.2, side * 3.3, fy + 1.3, lz - 0.55, 0x2a3040, { solid: false });
        const glow = F.box(0.3, 0.05, 0.3, side * 2.6, fy + rise - 0.1, lz, 0xffe2b0, { solid: false });
        glow.material = S.bulb;
        const ord = resident.order;
        const p = CDNS.makePerson(Object.assign({ height: 0.96 + (r() * 0.1) }, ord ? ord.look : {}, { seed: slot + fy * 3 + b.x }));
        F.place(p, side * 2.35, fy + 0.07, lz, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        p.visible = false;
        api.scene.add(p);
        CDNS.people.push(p);
        unit.person = p;
      }
      CDNS.units.push(unit);
      api.use(function () { return { x: wx + nW * 0.3, y: fy + 1.25, z: wz }; }, function () {
        if (unit.state === "shut") return "Knock  ·  " + label;
        if (unit.state === "knocked") return "";
        if (unit.state === "open" && unit.dest) {
          const held = api.held();
          return held && !held.loose ? "Hand over parcel" : "Talk";
        }
        return "";
      }, function () {
        if (unit.state === "shut") {
          api.knock();
          unit.state = "knocked";
          unit.t = 0;
          return;
        }
        if (unit.state === "open" && unit.dest) {
          if (api.deliver(unit.dest)) {
            unit.state = "thanks";
            unit.t = 0;
            if (unit.person) unit.person.userData.reach = 1;
          } else if (!api.held()) api.say(unit.who + ": \"You have something for me?\"");
        }
      }, 1.9);
      return unit;
    }

    for (let f = 0; f < b.floors; f++) {
      const fy = f * rise;
      const zEnd = f === 0 ? front - lobbyDepth : front - 0.15;
      const leftOpen = [];
      const rightOpen = [{ z0: back + 3.9, z1: back + 4.85, h: 2.2 }];
      for (let slot = 0; slot < 5; slot++) {
        const lz = slotZ[slot];
        if (lz + 0.62 > zEnd - 0.1) continue;
        const u = b.units.filter(function (x) { return x.floor === f + 1 && x.slot === slot; })[0];
        const letter = "ABCDE"[slot];
        const label = b.hotel ? String(f + 1) + "0" + (slot + 3) : String(f + 1) + letter;
        let resident = null;
        let plate;
        if (u) {
          const ord = CDNS.orders.filter(function (x) { return x.dest === u.dest; })[0];
          resident = { dest: u.dest, who: ord ? ord.who : u.who, order: ord };
          plate = b.hotel ? "ROOM " + label : (ord ? ord.who.toUpperCase() : u.who.toUpperCase());
        } else {
          plate = b.hotel ? "ROOM " + label : names[nameIdx++ % names.length].toUpperCase();
        }
        (slotSide[slot] < 0 ? leftOpen : rightOpen).push({ z0: lz - 0.6, z1: lz + 0.6, h: 2.36 });
        unitDoor(fy, slot, label, plate, resident);
      }
      partition(-cw - 0.075, back + 0.15, zEnd, fy, leftOpen);
      partition(cw + 0.075, back + 0.15, zEnd, fy, rightOpen);
      if (f > 0) {
        F.box(0.1, 1.4, 1.2, 0, fy + 1.6, front - 0.17, 0x0e1420, { solid: false, emit: 0x101828 });
        F.box(1.4, 1.6, 0.06, 0, fy + 1.6, front - 0.16, b.trim, { solid: false }).visible = false;
        const win = F.box(1.2, 1.4, 0.04, 0, fy + 1.6, front - 0.17, 0x0e1420, { solid: false, emit: 0x0a1424 });
        win.material.emissiveIntensity = 0.6;
        F.box(1.36, 0.08, 0.2, 0, fy + 0.86, front - 0.2, b.trim, { solid: false });
        const runner = F.box(1.1, 0.012, zEnd - back - 0.6, 0, fy + 0.078, (zEnd + back) / 2 + 0.2, 0x5a1e1e, { solid: false });
        runner.material.roughness = 1;
      }
      [back + 2.0, back + 8.2].forEach(function (lz) {
        if (lz > zEnd - 0.3) return;
        [-1, 1].forEach(function (side) {
          const sc = F.box(0.08, 0.22, 0.14, side * (cw - 0.04), fy + 1.9, lz, 0xffe2b0, { solid: false });
          sc.material = S.bulb;
        });
      });
      const fixture = F.box(0.5, 0.06, 0.5, 0, fy + rise - 0.12, back + b.d * 0.45, 0xfff2da, { solid: false });
      fixture.material = new THREE.MeshBasicMaterial({ color: 0xe8e6dc });
      const hall = new THREE.PointLight(0xffd9a8, f === 0 ? 1.1 : 0.82, 13, 1.8);
      hall.position.set(F.x(0), fy + rise - 0.4, F.z(back + b.d * 0.45));
      api.scene.add(hall);
      if ((b.id === "marrow" && f === 5) || (f === 2 && b.id === "silt")) CDNS.flickers.push({ tube: fixture, light: hall, base: hall.intensity });
      api.scene.add(F.place(extinguisher(), cw - 0.1, fy, back + 5.4, -Math.PI / 2));
      F.sign("FLOOR " + (f + 1), -cw + 0.02, fy + 1.75, back + 1.0, Math.PI / 2, 0.7, 0.2, "#1a1612", "#e8dcc0");
    }

    const stairWall = cached("stairConc", function () { return CDNS.panelConcreteTex(0x8a8c84); });
    function stairBox(w, h, d, lx, y, lz, opt) {
      const m = F.box(w, h, d, lx, y, lz, 0x8a8c84, opt);
      CDNS.texBox(m, repeatTex(stairWall, Math.max(w, d) / 3, h / 3), 0xffffff);
      return m;
    }
    stairBox(0.1, H, back + 5.0 - (back + 0.15), 4.45, H / 2, (back + 5.0 + back + 0.15) / 2);
    stairBox(4.5 - 1.6, H, 0.1, (4.5 + 1.6) / 2, H / 2, back + 5.0);
    stairBox(0.1, H, hole1 - (back + 1.15), 3.05, H / 2, (hole1 + back + 1.15) / 2);
    const rh = rise / 18;
    const stepMat = new THREE.MeshStandardMaterial({ map: CDNS.concreteTex(0.4, 0.2), roughness: 0.8 });
    const nose = new THREE.MeshStandardMaterial({ color: 0xc8a020, roughness: 0.6 });
    for (let f = 0; f < b.floors - 1; f++) {
      const fy = f * rise;
      for (let i = 1; i <= 9; i++) {
        const st = F.box(1.25, rh * i, 0.3, 3.725, fy + rh * i / 2, hole1 - (i - 0.5) * 0.3, 0x8a8478, { floor: true, solid: false });
        st.material = stepMat;
        F.box(1.25, 0.012, 0.05, 3.725, fy + rh * i + 0.006, hole1 - (i - 1) * 0.3 - 0.03, 0xc8a020, { solid: false }).material = nose;
      }
      const landing = F.box(sx1 - sx0, 0.2, 1.0, (sx0 + sx1) / 2, fy + rise / 2 - 0.1, back + 0.65, 0x8a8478, { floor: true, solid: false });
      landing.material = stepMat;
      for (let j = 1; j <= 9; j++) {
        const top = fy + rise / 2 + j * rh;
        const st = F.box(1.25, 0.3 + rh, 0.3, 2.375, top - (0.3 + rh) / 2, back + 1.15 + (j - 0.5) * 0.3, 0x8a8478, { floor: true, solid: false });
        st.material = stepMat;
        F.box(1.25, 0.012, 0.05, 2.375, top + 0.006, back + 1.15 + (j - 1) * 0.3 + 0.03, 0xc8a020, { solid: false }).material = nose;
      }
      const ang = Math.atan2(rise / 2, 2.7);
      const railA = F.box(0.05, 0.05, Math.hypot(2.7, rise / 2), 3.16, fy + rise / 4 + 0.95, back + 2.5, 0x2a2e32, { solid: false });
      railA.rotation.set(-ang, F.yawOff, 0, "YXZ");
      const railB = F.box(0.05, 0.05, Math.hypot(2.7, rise / 2), 2.94, fy + rise * 0.75 + 0.95, back + 2.5, 0x2a2e32, { solid: false });
      railB.rotation.set(ang, F.yawOff, 0, "YXZ");
      F.sign(String(f + 1), 3.0, fy + 1.8, back + 4.94, Math.PI, 0.6, 0.6, "#2a5a2a", "#f4f4e8");
    }
    const topY = (b.floors - 1) * rise;
    F.box(1.25, 1.0, 0.06, 3.725, topY + 0.55, hole1, 0x2a2e32);
    F.sign(String(b.floors), 3.0, topY + 1.8, back + 4.94, Math.PI, 0.6, 0.6, "#2a5a2a", "#f4f4e8");
    for (let f = 0; f < b.floors; f++) {
      const fy = f * rise;
      const exit = F.sign("EXIT", cw - 0.03, fy + 2.42, back + 4.375, -Math.PI / 2, 0.5, 0.18, "#0a3a14", "#7cff8a");
      exit.material.color.set(0xffffff);
      F.sign("STAIRS", cw - 0.03, fy + 1.7, back + 5.3, -Math.PI / 2, 0.6, 0.16, "#1a1612", "#e8dcc0");
      const sl = F.box(0.3, 0.06, 0.3, 3.0, fy + rise - 0.1, back + 4.4, 0xe8f0e0, { solid: false });
      sl.material = new THREE.MeshBasicMaterial({ color: 0xd8e8d0 });
    }
    const stairH = b.floors * rise;
    const stairLight = new THREE.PointLight(0xdfe8d4, 1.1, stairH + 4, 1.1);
    stairLight.position.set(F.x(3.05), stairH * 0.5 + 1.2, F.z(back + 2.6));
    api.scene.add(stairLight);

    const mb = F.box(2.4, 1.1, 0.1, -cw - 2.6, 1.4, front - lobbyDepth + 0.08, 0x3a2c1a, { solid: false });
    CDNS.texBox(mb, mailboxTex(), 0xffffff);
    F.sign("MAIL", -cw - 2.6, 2.12, front - lobbyDepth + 0.14, 0, 0.6, 0.16, "#2a1e10", "#e8d4a0");
    F.box(1.6, 0.45, 0.5, cw + 2.6, 0.38, front - lobbyDepth + 0.45, 0x3a2a1e);
    F.box(0.5, 0.5, 0.5, hw - 0.7, 0.4, front - 0.8, 0x3a3028);
    const plant = new THREE.Mesh(S.ico, S.leaf);
    plant.scale.set(0.45, 0.6, 0.45);
    F.place(plant, hw - 0.7, 1.15, front - 0.8);
    api.scene.add(plant);
    F.sign("NOTICE\nElevator inspected 1987.\nDo not prop the stair door.\nQuiet hours 10pm - 7am.", -hw + 0.18, 1.6, front - 2.2, Math.PI / 2, 1.0, 0.75, "#e8e0c8", "#2a2218");
    const rug = F.box(1.6, 0.012, 2.4, 0, 0.165, front - 1.6, 0x5a1e1e, { solid: false });
    rug.material.roughness = 1;
    [-1, 1].forEach(function (side) {
      wallPiece(hw - cw - 0.15, rise, 0.15, side * (cw + (hw - cw) / 2), rise / 2, front - lobbyDepth, (hw - cw) / 2.5, rise / 2.5);
    });

    if (b.desk) {
      const deskX = -hw + 4;
      const desk = F.box(3.2, 1.05, 0.8, deskX, 0.6, front - 2.6, 0x3a2418);
      desk.material = S.wood;
      F.box(3.3, 0.06, 0.9, deskX, 1.14, front - 2.6, 0x1a1410, { solid: false });
      F.sign("RECEPTION", deskX, 2.4, front - 3.6, 0, 1.8, 0.28, "#1a140e", "#e8d0a0");
      F.box(0.4, 0.3, 0.3, deskX + 1.0, 1.32, front - 2.7, 0x22262a, { solid: false });
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), S.trimMat(0xc8a858));
      F.place(bell, deskX - 0.6, 1.17, front - 2.4);
      api.scene.add(bell);
      const ord = CDNS.orders.filter(function (x) { return x.dest === "calder_desk"; })[0];
      const clerk = CDNS.makePerson(Object.assign({ seed: 77 }, ord ? ord.look : {}));
      F.place(clerk, deskX, 0.16, front - 3.25, 0);
      api.scene.add(clerk);
      CDNS.people.push(clerk);
      api.use(function () { return { x: F.x(deskX), y: 1.1, z: F.z(front - 2.1) }; }, function () { return "Hand to front desk"; }, function () {
        if (api.deliver("calder_desk")) clerk.userData.reach = 1;
      });
    }
    captureInterior(api, start, b.x, b.z, Math.max(b.w, b.d) / 2 + 26);
    buildLift(api, b, F, back);
  };

  CDNS.tickUnits = function (dt, api) {
    let lit = null;
    CDNS.units.forEach(function (u) {
      if (u.state === "knocked") {
        u.t += dt;
        if (!u.person && u.t > 1.6) {
          api.say(u.line);
          u.state = "shut";
        } else if (u.person && u.t > 2.1) {
          const ord = CDNS.orders.filter(function (o) { return o.dest === u.dest; })[0];
          if (ord && ord.state === "delivered") {
            api.say("They already have their parcel. Nobody comes back to the door.");
            u.state = "shut";
          } else {
            u.state = "open";
            u.t = 0;
            u.target = u.open;
            u.person.visible = true;
            api.creak();
            api.say(u.who + " opens the door. \"Is that for me?\"");
          }
        }
      } else if (u.state === "open") {
        u.t += dt;
        const p = api.player();
        if (u.t > 6 && Math.hypot(p.x - u.x, p.z - u.z) > 6) u.state = "closing";
      } else if (u.state === "thanks") {
        u.t += dt;
        if (u.t > 2.4) u.state = "closing";
      } else if (u.state === "closing") {
        u.target = 0;
        if (u.person) u.person.userData.reach = 0;
        if (Math.abs(u.ang) < 0.05) {
          if (u.person) u.person.visible = false;
          u.state = "shut";
          api.thud();
        }
      }
      u.ang += (u.target - u.ang) * Math.min(1, dt * 3.2);
      u.hinge.rotation.y = u.ang;
      if (u.person && u.person.visible) lit = u;
    });
    if (CDNS.doorLight) {
      const L = CDNS.doorLight;
      if (lit) {
        L.position.set((lit.person.position.x + lit.x) / 2, lit.y + 2.2, (lit.person.position.z + lit.z) / 2);
        L.intensity += (2.2 * Math.min(1, Math.abs(lit.ang) / 1.2) - L.intensity) * Math.min(1, dt * 4);
      } else L.intensity += (0 - L.intensity) * Math.min(1, dt * 4);
    }
    const p = api.player();
    CDNS.interiors.forEach(function (it) {
      it.group.visible = Math.hypot(p.x - it.x, p.z - it.z) < it.r;
    });
  };

  function carMesh(api, x, z, yaw, color, seed) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: color, roughness: 0.35, metalness: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0c1218, roughness: 0.08, metalness: 0.8 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.25, metalness: 0.9 });
    const len = 4.3 + (seed % 3) * 0.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(len, 0.62, 1.78), paint);
    body.position.y = 0.62;
    g.add(body);
    const cabin = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.9, 2.3, 4, 1), glass);
    cabin.rotation.y = Math.PI / 4;
    cabin.scale.set(1, 1, 1);
    const cabinGroup = new THREE.Group();
    cabinGroup.add(cabin);
    cabinGroup.rotation.z = Math.PI / 2;
    cabinGroup.scale.set(0.5, 1, 1.1);
    cabinGroup.position.set(-0.2, 1.17, 0);
    g.add(cabinGroup);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.38), paint);
    roof.position.set(-0.2, 1.44, 0);
    g.add(roof);
    [1, -1].forEach(function (e) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 1.8), e > 0 ? chrome : dark);
      bumper.position.set(e * (len / 2 + 0.04), 0.42, 0);
      g.add(bumper);
      [-0.62, 0.62].forEach(function (dz) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: e > 0 ? 0x8a8676 : 0x5a0c0c }));
        l.position.set(e * (len / 2 + 0.01), 0.72, dz);
        g.add(l);
      });
    });
    const wheel = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14);
    const hub = new THREE.CylinderGeometry(0.18, 0.18, 0.23, 10);
    [[1.35, 0.82], [1.35, -0.82], [-1.35, 0.82], [-1.35, -0.82]].forEach(function (w) {
      const m = new THREE.Mesh(wheel, dark);
      m.rotation.x = Math.PI / 2;
      m.position.set(w[0], 0.34, w[1]);
      g.add(m);
      const h = new THREE.Mesh(hub, chrome);
      h.rotation.x = Math.PI / 2;
      h.position.set(w[0], 0.34, w[1]);
      g.add(h);
    });
    g.position.set(x, 0.08, z);
    g.rotation.y = yaw;
    api.scene.add(g);
    const c = Math.abs(Math.cos(yaw));
    const hx = (c * len + (1 - c) * 1.8) / 2;
    const hz = (c * 1.8 + (1 - c) * len) / 2;
    api.block(x - hx, x + hx, 0, 1.5, z - hz, z + hz);
  }

  CDNS.asphaltTex = function (rx, ry) {
    return canvasTex(512, 512, function (g, w, h) {
      g.fillStyle = "#26282c";
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 16000, ["#3a3c40", "#16171a", "#4a4a48", "#2e2a26"], 2.2, 0.2);
      blotch(g, w, h, 10, "8,8,10", 110, 0.35);
      blotch(g, w, h, 5, "60,60,64", 80, 0.12);
      g.fillStyle = "rgba(14,14,16,0.6)";
      for (let i = 0; i < 3; i++) g.fillRect(Math.random() * w, Math.random() * h, 60 + Math.random() * 100, 40 + Math.random() * 60);
      g.strokeStyle = "rgba(8,8,8,0.6)";
      g.lineWidth = 1.5;
      for (let k = 0; k < 6; k++) {
        let x = Math.random() * w;
        let y = Math.random() * h;
        g.beginPath();
        g.moveTo(x, y);
        for (let s = 0; s < 16; s++) {
          x += (Math.random() - 0.5) * 30;
          y += (Math.random() - 0.5) * 30;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }, rx, ry);
  };

  CDNS.buildGas = function (api) {
    const x = 62;
    const z = -28;
    CDNS.mapBlocks.push({ x: x, z: z, w: 14, d: 12 });
    CDNS.texBox(api.addBox(20, 0.1, 18, x, 0.05, z - 2, 0x2a2c30, { floor: true, solid: false, rough: 0.9 }), CDNS.concreteTex(5, 4.5), 0x8a8c8e);
    api.addBox(11, 0.15, 7, x - 1, 3.3, z - 1, 0x242028, { solid: false });
    api.addBox(11.2, 0.5, 7.2, x - 1, 3.55, z - 1, 0x8a1e1a, { solid: false });
    const under = api.addBox(10, 0.02, 6, x - 1, 3.21, z - 1, 0xffffff, { solid: false });
    under.material = new THREE.MeshBasicMaterial({ color: 0xd8e0d8 });
    [-4, 4].forEach(function (dx) {
      api.addBox(0.3, 3.2, 0.3, x - 1 + dx, 1.6, z - 4, 0xc8c4b8);
      api.addBox(0.3, 3.2, 0.3, x - 1 + dx, 1.6, z + 2, 0xc8c4b8);
    });
    CDNS.texBox(api.addBox(7, 3.6, 6, x + 6, 1.8, z - 1.5, 0x3a3438), CDNS.stuccoTex(0x8a8070), 0xffffff);
    api.addBox(2.2, 2.3, 0.1, x + 3.6, 1.3, z + 1.5, 0x1a1818, { solid: false });
    const shop = api.addBox(4.6, 1.6, 0.06, x + 6.6, 1.6, z + 1.52, 0xffffff, { solid: false });
    shop.material = sharedMats().shop[1];
    api.sign("MOTH LANE FUEL", x - 1, 4.15, z + 2.62, 0, 4.2, 0.45, "#1a120c", "#e6c56a");
    api.sign("OPEN 24H", x + 6, 3.2, z + 1.58, 0, 1.6, 0.36, "#201810", "#ff6a5a");
    [-2.2, 2.2].forEach(function (dx) {
      api.addBox(0.6, 0.2, 1.4, x - 1 + dx, 0.2, z - 1, 0xa8a49a);
      api.addBox(0.5, 1.5, 0.8, x - 1 + dx, 0.95, z - 1, 0xc2b49a);
      api.addBox(0.52, 0.4, 0.82, x - 1 + dx, 1.5, z - 1, 0x8a1e1a, { solid: false });
      api.sign("4.79", x - 1 + dx, 1.1, z - 0.58, 0, 0.36, 0.16, "#0a0c08", "#d6e27a");
    });
    lamp(api.scene, x - 1, 3.0, z - 1, 0xeef4ff, 2.6, 16);
    const flicker = lamp(api.scene, x + 6, 2.6, z + 2, 0xffb090, 1.4, 8);
    CDNS.gasFlicker = flicker;
    const attendant = CDNS.makePerson({ skin: 0xb09888, shirt: 0x3a1012, pants: 0x1a1a1a, hair: 0x1a1816, height: 1.0, seed: 40 });
    attendant.position.set(x + 6.4, 0.1, z - 0.4);
    attendant.rotation.y = 0;
    api.scene.add(attendant);
    CDNS.people.push(attendant);
    api.use(function () { return { x: x + 5.2, y: 1.2, z: z + 1.8 }; }, function () {
      return "The counter is open. Nothing on your sheet is here.";
    }, function () { api.say("The attendant does not look up. The pump numbers keep rolling."); }, 2.4);
  };

  const shopNames = ["PAWN", "LAUNDROMAT", "KEYS CUT", "NOODLE BAR", "NIGHT CLINIC", "LOCKSMITH", "VIDEO RENTAL", "DRY GOODS", "TATTOO",
    "CHECK CASHING", "LIQUOR", "DELI", "HARDWARE", "BARBER", "PHARMACY", "THRIFT", "DONUTS", "BOOKS", "TAILOR", "PHONE REPAIR"];

  function cityBuilding(api, I, x, side, w, d, seed) {
    const S = sharedMats();
    const r = rng(seed);
    const o = side;
    const front = side > 0 ? -20.2 : 1.4;
    const cz = front - side * d / 2;
    CDNS.mapBlocks.push({ x: x, z: cz, w: w, d: d });
    const styles = ["brick", "brick", "stucco", "concrete", "siding", "stone", "brick", "tile"];
    const style = styles[Math.floor(r() * styles.length)];
    const palette = {
      brick: [0x7a3e2c, 0x6a4636, 0x8a5a3e, 0x5a3428, 0x704a3a, 0x4e3a30],
      stucco: [0xb8ab94, 0x9c8e7a, 0x8a9088, 0xa89a80, 0x7c7468],
      concrete: [0x8a8c8e, 0x6c7074, 0x9a968e],
      siding: [0x4a5a62, 0x6a5040, 0x3e4a3a, 0x7a7466],
      stone: [0xb0a48c, 0x9a8e78],
      tile: [0x3a4048, 0x4a3a34]
    }[style];
    const color = palette[Math.floor(r() * palette.length)];
    const trim = [0xd0c4aa, 0x3a3430, 0x8a8070, 0xe0dccc, 0x2a2e32][Math.floor(r() * 5)];
    const floors = 2 + Math.floor(r() * (style === "siding" ? 2 : 5));
    const H = 3.6 + (floors - 1) * 3.1;
    clad(api.addBox(w, H, d, x, H / 2, cz, color), style, color, w, H);
    I.add("roof", S.box, S.roof, x, H + 0.06, cz, w + 0.05, 0.12, d + 0.05);
    I.add("trim" + trim, S.box, S.trimMat(trim), x, H + 0.35, front + o * 0.1, w + 0.3, 0.7, 0.35);
    if (style !== "siding") I.add("trim" + trim, S.box, S.trimMat(trim), x, H - 0.15, front + o * 0.2, w + 0.5, 0.25, 0.45);
    I.add("plinth", S.box, S.trimMat(0x34302c), x, 0.3, front + o * 0.06, w + 0.04, 0.6, 0.14);
    if (r() < 0.5) {
      for (let f = 1; f < floors; f++) I.add("trim" + trim, S.box, S.trimMat(trim), x, 3.6 + (f - 1) * 3.1 - 0.05, front + o * 0.07, w + 0.06, 0.12, 0.12);
    }
    I.add("pipe", S.cyl, S.metal, x + w / 2 - 0.2, H / 2, front + o * 0.12, 0.1, H, 0.1);
    const shopFront = r() < 0.65;
    const ys = 3.6 + 1.55;
    facadeWindows(I, {
      x: x, z: front, out: o, w: w, floors: floors - 1, y0: ys, rise: 3.1,
      pitch: style === "concrete" ? 2.7 : 1.9 + r() * 0.5, ww: style === "concrete" ? 1.7 : 0.9 + r() * 0.3, wh: 1.4 + r() * 0.3,
      trim: trim, lintel: style === "brick" ? 0xb8ab94 : 0, seed: seed, ac: style !== "stone"
    });
    if (shopFront) {
      const lit = r() < 0.55;
      const gw = w - 2.4;
      if (lit) I.add("shop" + seed % 3, S.box, S.shop[seed % 3], x - 0.6, 1.55, front + o * 0.05, gw, 2.0, 0.04);
      else I.add("shutter", S.box, S.shutter, x - 0.6, 1.55, front + o * 0.05, gw, 2.0, 0.06);
      I.add("frame" + trim, S.box, S.trimMat(trim), x - 0.6, 2.62, front + o * 0.07, gw + 0.2, 0.14, 0.1);
      I.add("bulk", S.box, S.trimMat(0x22201e), x - 0.6, 0.38, front + o * 0.08, gw + 0.2, 0.36, 0.12);
      I.add("gd", S.box, S.glassDark, x + w / 2 - 0.9, 1.2, front + o * 0.05, 0.95, 2.3, 0.04);
      I.add("frame" + trim, S.box, S.trimMat(trim), x + w / 2 - 0.9, 1.2, front + o * 0.03, 1.1, 2.42, 0.06);
      if (r() < 0.75) {
        const k = Math.floor(r() * 4);
        I.add("awn" + k, S.box, S.awning[k], x, 3.05, front + o * 0.75, w - 0.6, 0.05, 1.5, -o * 0.35, 0, 0);
        I.add("awnv" + k, S.box, S.awning[k], x, 2.72, front + o * 1.45, w - 0.6, 0.3, 0.03);
      }
      const name = shopNames[seed % shopNames.length];
      const signW = Math.min(w - 1, 1.2 + name.length * 0.32);
      const colors = [["#1a120e", "#f0d8a0"], ["#0e1a2a", "#9ad0ff"], ["#2a0e0e", "#ff8a7a"], ["#0e2a14", "#a0f0b0"], ["#f0e8d0", "#2a1a0e"]];
      const cc = colors[seed % colors.length];
      api.sign(name, x, 3.55, front + o * 0.16, o > 0 ? 0 : Math.PI, signW, 0.48, cc[0], cc[1]);
      if (r() < 0.4) api.sign(r() < 0.5 ? "OPEN" : "CLOSED", x - w / 4, 1.9, front + o * 0.09, o > 0 ? 0 : Math.PI, 0.6, 0.22, "#100808", r() < 0.5 ? "#ff4a3a" : "#ffb03a");
    } else {
      I.add("frame" + trim, S.box, S.trimMat(trim), x, 1.25, front + o * 0.04, 1.4, 2.6, 0.08);
      I.add("door" + seed % 4, S.box, S.trimMat([0x3a2418, 0x1e2a22, 0x2a2a34, 0x4a1e1a][seed % 4]), x, 1.18, front + o * 0.09, 1.1, 2.3, 0.04);
      I.add("step", S.box, S.trimMat(0x6a6660), x, 0.12, front + o * 0.5, 1.8, 0.24, 0.9);
      I.add("bulb", S.box, S.bulb, x, 2.75, front + o * 0.12, 0.18, 0.24, 0.1);
      facadeWindows(I, { x: x, z: front, out: o, w: w, floors: 1, y0: 1.7, rise: 3.1, pitch: 2.0, ww: 0.9, wh: 1.3, trim: trim, seed: seed + 5, skip: function (f, wx) { return Math.abs(wx - x) < 1.4; } });
      api.sign(String(10 + seed % 180), x + 1.0, 2.4, front + o * 0.1, o > 0 ? 0 : Math.PI, 0.36, 0.24, "#e8e0c8", "#1a1410");
    }
    if (style === "brick" && floors >= 3 && r() < 0.6) fireEscape(I, x + (r() - 0.5) * (w - 4), front, o, floors - 1, 3.6, 3.1);
    if (r() < 0.35 && floors >= 3) waterTower(api, x + (r() - 0.5) * (w - 3), H + 0.12, cz + (r() - 0.5) * (d - 3));
    for (let k = 0; k < 1 + Math.floor(r() * 3); k++) I.add("acroof", S.box, S.ac, x + (r() - 0.5) * (w - 2), H + 0.55, cz + (r() - 0.5) * (d - 2), 1.2, 0.8, 1.0);
    if (r() < 0.3) I.add("ant", S.cyl, S.metal, x + (r() - 0.5) * w * 0.6, H + 2, cz, 0.06, 4, 0.06);
    return H;
  }

  function streetLight(api, I, x, z, o, real) {
    const S = sharedMats();
    I.add("pole", S.cyl, S.metal, x, 3.3, z, 0.16, 6.6, 0.16);
    I.add("pole", S.cyl, S.metal, x, 0.4, z, 0.3, 0.8, 0.3);
    I.add("arm", S.box, S.metal, x, 6.5, z + o * 0.8, 0.1, 0.1, 1.6);
    I.add("head", S.box, S.metal, x, 6.42, z + o * 1.5, 0.45, 0.16, 0.8);
    I.add("bulbs", S.box, S.bulb, x, 6.33, z + o * 1.5, 0.36, 0.03, 0.66);
    if (real) lamp(api.scene, x, 6.1, z + o * 1.5, 0xffd8a0, 2.5, 22);
  }

  function tree(I, x, z, k) {
    const S = sharedMats();
    I.add("bark", S.cyl, S.bark, x, 1.5, z, 0.22, 3.0, 0.22);
    I.add("pit", S.box, S.metal, x, 0.17, z, 1.1, 0.03, 1.1);
    I.add("leaf", S.ico, S.leaf, x, 3.6, z, 1.4 + k * 0.2, 1.6, 1.4 + k * 0.2, k, k * 2, 0);
    I.add("leaf", S.ico, S.leaf, x + 0.5, 4.4, z - 0.3, 0.9, 1.0, 0.9, 0, k, 0);
  }

  function yardFence(api, x0, z0, x1, z1, gate) {
    const h = 2.25;
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const span = Math.hypot(x1 - x0, z1 - z0);
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    g.strokeStyle = "rgba(70, 76, 82, 0.95)";
    g.lineWidth = 1.4;
    for (let i = -64; i <= 128; i += 14) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 64, 64);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 64);
      g.lineTo(i + 64, 0);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(span / 0.42, (h * 0.82) / 0.42);
    tex.colorSpace = THREE.SRGBColorSpace;
    const link = new THREE.Mesh(
      new THREE.PlaneGeometry(span, h * 0.82),
      new THREE.MeshBasicMaterial({ map: tex, color: 0x8a9298, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 })
    );
    link.position.set(midX, h * 0.5, midZ);
    if (!alongX) link.rotation.y = Math.PI / 2;
    api.scene.add(link);
    const posts = Math.max(2, Math.round(span / 2.2));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = x0 + (x1 - x0) * t;
      const pz = z0 + (z1 - z0) * t;
      const post = api.addBox(0.09, h, 0.09, px, h / 2, pz, 0x737b80, { solid: false });
      post.material.metalness = 0.78;
      post.material.roughness = 0.28;
    }
    const top = api.addBox(alongX ? span : 0.05, 0.055, alongX ? 0.05 : span, midX, h - 0.05, midZ, 0x9aa3a8, { solid: false });
    top.material.metalness = 0.72;
    top.material.roughness = 0.3;
    const low = api.addBox(alongX ? span : 0.04, 0.045, alongX ? 0.04 : span, midX, 0.16, midZ, 0x9aa3a8, { solid: false });
    low.material.metalness = 0.72;
    low.material.roughness = 0.3;
    if (gate) {
      const gx = alongX ? 1 : 0;
      const gz = alongX ? 0 : 1;
      [-1.15, 0, 1.15].forEach(function (d) {
        const bar = api.addBox(0.07, h * 0.88, 0.06, midX + d * gx, h * 0.46, midZ + d * gz, 0xb4bcc2, { solid: false });
        bar.material.metalness = 0.8;
        bar.material.roughness = 0.25;
      });
      [0.22, h * 0.78].forEach(function (gy) {
        const rail = api.addBox(alongX ? 2.4 : 0.06, 0.07, alongX ? 0.06 : 2.4, midX, gy, midZ, 0xb4bcc2, { solid: false });
        rail.material.metalness = 0.8;
        rail.material.roughness = 0.25;
      });
    }
    if (alongX) api.block(Math.min(x0, x1), Math.max(x0, x1), 0, h, midZ - 0.22, midZ + 0.22);
    else api.block(midX - 0.22, midX + 0.22, 0, h, Math.min(z0, z1), Math.max(z0, z1));
  }

  CDNS.buildCity = function (api) {
    CDNS.mapBlocks = CDNS.mapBlocks || [];
    const S = sharedMats();
    const I = makeInst();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 300), new THREE.MeshStandardMaterial({ map: CDNS.groundTex(), roughness: 1 }));
    ground.material.map.repeat.set(80, 38);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(220, -0.005, 20);
    api.scene.add(ground);
    const xEnd = 470;
    const roadLen = xEnd + 20;
    const roadCx = (xEnd - 20) / 2;
    CDNS.texBox(api.addBox(roadLen, 0.12, 13.2, roadCx, 0.02, -10, 0x1a1c22, { floor: true, solid: false, rough: 0.92 }), CDNS.asphaltTex(roadLen / 8, 1.65), 0xb8b8b8);
    const walkTex = CDNS.sidewalkTex();
    [[-18.4, 3.6], [-1.0, 4.8]].forEach(function (sw) {
      const walk = api.addBox(roadLen, 0.16, sw[1], roadCx, 0.08, sw[0], 0x6a6c6e, { floor: true, solid: false, rough: 0.85 });
      CDNS.texBox(walk, repeatTex(walkTex, roadLen / 1.8, sw[1] / 1.8), 0xb0b0b0);
    });
    [-16.6, -3.4].forEach(function (cz) {
      I.add("curb", S.box, S.trimMat(0x8a8880), roadCx, 0.1, cz, roadLen, 0.2, 0.18);
    });
    for (let x = -14; x < xEnd; x += 9) I.add("dash", S.box, S.trimMat(0xd8c870), x, 0.085, -10, 3, 0.01, 0.14);
    I.add("edge", S.box, S.trimMat(0xc8c4b8), roadCx, 0.085, -16.2, roadLen, 0.01, 0.12);
    I.add("edge", S.box, S.trimMat(0xc8c4b8), roadCx, 0.085, -3.8, roadLen, 0.01, 0.12);
    CDNS.drive.push({ minx: -18, maxx: xEnd, minz: -16.4, maxz: -3.6 });

    const lot = api.addBox(54.2, 0.1, 18.4, -0.5, 0.05, 8.75, 0x24262a, { floor: true, solid: false });
    CDNS.texBox(lot, CDNS.asphaltTex(6.5, 2.3), 0xa8a8a8);
    for (let k = 0; k < 5; k++) {
      I.add("lotline", S.box, S.trimMat(0xe0dcc8), 14 + k * 2.8, 0.105, 13.5, 0.1, 0.01, 5);
    }
    for (let k = 4; k < 7; k++) {
      I.add("lotline", S.box, S.trimMat(0xe0dcc8), -36 + k * 2.8, 0.105, 13.5, 0.1, 0.01, 5);
    }
    yardFence(api, 26.5, 18.15, 26.5, -3.45, true);
    yardFence(api, -27.6, 18.15, -27.6, -3.45, true);
    api.block(26.7, 52, 0, 3.2, -3.55, 18.2);
    api.block(-70, -27.8, 0, 3.2, -3.55, 18.2);
    api.block(-70, -42.45, 0, 3.2, -3.55, 140);
    api.block(42.45, 70, 0, 3.2, 18.05, 140);
    api.block(-42.4, 42.4, 0, 3.2, 128.7, 155);
    api.block(-80, 530, 0, 3.2, -100, -82);
    api.block(-80, 530, 0, 3.2, 155, 190);
    api.block(-80, -70, 0, 3.2, -100, 190);
    api.block(515, 545, 0, 3.2, -100, 190);
    CDNS.drive.push({ minx: -40, maxx: 47, minz: -3.8, maxz: 17.0 });
    CDNS.drive.push({ minx: 50, maxx: 74, minz: -37, maxz: -16 });

    const cross = [140, 215, 290, 365, 440];
    const crossNames = ["ASH ST", "VEIL AVE", "LOCK ST", "WREN ST", "GALLOWS RD"];
    cross.forEach(function (cx, i) {
      CDNS.texBox(api.addBox(9, 0.12, 30, cx, 0.021, -31.6, 0x1a1c22, { floor: true, solid: false }), CDNS.asphaltTex(1.1, 3.6), 0xb8b8b8);
      CDNS.texBox(api.addBox(9, 0.12, 26, cx, 0.021, 9.6, 0x1a1c22, { floor: true, solid: false }), CDNS.asphaltTex(1.1, 3.2), 0xb8b8b8);
      CDNS.drive.push({ minx: cx - 4.3, maxx: cx + 4.3, minz: -46, maxz: 22 });
      for (let k = 0; k < 7; k++) {
        I.add("xwalk", S.box, S.trimMat(0xe8e4d4), cx - 3.6 + k * 1.2, 0.09, -15.0, 0.55, 0.01, 2.4);
        I.add("xwalk", S.box, S.trimMat(0xe8e4d4), cx - 3.6 + k * 1.2, 0.09, -5.0, 0.55, 0.01, 2.4);
      }
      [-46.6, 22.6].forEach(function (ez) {
        for (let k = 0; k < 4; k++) {
          api.addBox(1.9, 0.8, 0.5, cx - 3.3 + k * 2.2, 0.4, ez, 0xb8b4a8);
          I.add("stripe", S.box, S.trimMat(0xd84a1a), cx - 3.3 + k * 2.2, 0.62, ez + (ez > 0 ? -0.26 : 0.26), 1.9, 0.14, 0.02);
        }
        api.sign("ROAD CLOSED", cx, 1.5, ez + (ez > 0 ? -0.3 : 0.3), ez > 0 ? Math.PI : 0, 2.4, 0.5, "#e8e0d0", "#b82a1a");
      });
      [[-4.9, -17.4, 1], [4.9, -2.6, -1]].forEach(function (p) {
        I.add("pole", S.cyl, S.metal, cx + p[0], 2.2, p[1], 0.12, 4.4, 0.12);
        I.add("tl", S.box, S.metal, cx + p[0], 4.0, p[1], 0.32, 0.9, 0.3);
        I.add("tlr", S.box, new THREE.MeshBasicMaterial({ color: 0xff2a1a }), cx + p[0], 4.28, p[1] + p[2] * 0.16, 0.16, 0.16, 0.02);
        I.add("tlo", S.box, S.trimMat(0x1a1210), cx + p[0], 3.98, p[1] + p[2] * 0.16, 0.16, 0.16, 0.02);
        I.add("tlo", S.box, S.trimMat(0x101a10), cx + p[0], 3.7, p[1] + p[2] * 0.16, 0.16, 0.16, 0.02);
        api.sign(crossNames[i], cx + p[0], 3.1, p[1], Math.PI / 2, 1.3, 0.26, "#14502a", "#f4f4ec");
        api.sign("MOTH LN", cx + p[0], 3.4, p[1], 0, 1.3, 0.26, "#14502a", "#f4f4ec");
      });
    });

    [-18, xEnd].forEach(function (ex) {
      for (let k = 0; k < 6; k++) {
        api.addBox(0.5, 0.8, 1.9, ex + (ex < 0 ? -0.6 : 0.6), 0.4, -15.3 + k * 2.2, 0xb8b4a8);
        I.add("stripe", S.box, S.trimMat(0xd84a1a), ex + (ex < 0 ? -0.34 : 0.34), 0.62, -15.3 + k * 2.2, 0.02, 0.14, 1.9);
      }
      api.sign(ex < 0 ? "DEAD END" : "ROAD CLOSED", ex + (ex < 0 ? -0.4 : 0.4), 1.6, -10, ex < 0 ? Math.PI / 2 : -Math.PI / 2, 2.4, 0.5, "#e8e0d0", "#b82a1a");
    });
    clad(api.addBox(14, 14, 42, -32, 7, -25, 0x5a4a3e), "brick", 0x5a4a3e, 42, 14);
    clad(api.addBox(14, 18, 60, xEnd + 9, 9, -16, 0x4a4e52), "concrete", 0x6c7074, 60, 18);
    CDNS.mapBlocks.push({ x: -32, z: -25, w: 14, d: 42 });
    CDNS.mapBlocks.push({ x: xEnd + 9, z: -16, w: 14, d: 60 });
    const wallWest = xEnd + 2;
    let endHouse = null;
    CDNS.mapBlocks.forEach(function (b) {
      if (b.z < -18 && b.x > 420) {
        const east = b.x + b.w / 2;
        if (!endHouse || east > endHouse.east) endHouse = { b: b, east: east };
      }
    });
    if (endHouse && endHouse.east < wallWest - 0.05) {
      const gap = wallWest - endHouse.east;
      const b = endHouse.b;
      api.addBox(gap + 0.2, 16, b.d, endHouse.east + gap / 2, 8, b.z, 0x5a5048);
    }
    yardFence(api, 458, 15.2, 490, 15.2, true);
    yardFence(api, 490, 15.2, 490, 33.2, false);
    api.sign("FOUNDRY", -24.9, 9, -12, Math.PI / 2, 5, 1, "#1a1410", "#8a7a5a");

    CDNS.buildings.forEach(function (b) { CDNS.buildApartment(api, b, I); });
    CDNS.buildGas(api);

    function blocked(x0, x1, side) {
      if (cross.some(function (cx) { return x1 > cx - 6.2 && x0 < cx + 6.2; })) return true;
      if (CDNS.buildings.some(function (b) { return b.side === side && x1 > b.x - b.w / 2 - 1.2 && x0 < b.x + b.w / 2 + 1.2; })) return true;
      if (side > 0 && x1 > 49 && x0 < 76) return true;
      if (side < 0 && x0 < 52) return true;
      return false;
    }
    let seed = 1;
    [1, -1].forEach(function (side) {
      let x = side > 0 ? -16 : 53;
      while (x < xEnd - 4) {
        const r = rng(seed * 97 + (side > 0 ? 3 : 11));
        const w = 7 + Math.floor(r() * 9);
        const gapW = r() < 0.3 ? 1.6 : 0.2;
        if (blocked(x, x + w, side)) { x += 1; continue; }
        const d = 10 + Math.floor(r() * 6);
        cityBuilding(api, I, x + w / 2, side, w, d, seed);
        seed++;
        x += w + gapW;
      }
      for (let k = 0; k < 6; k++) {
        const bx = (side > 0 ? 30 : 102) + k * 72;
        const bz = side > 0 ? -58 : 40;
        const h = 14 + (k % 3) * 6;
        const col = [0x3a3e44, 0x4a4038, 0x34383e][k % 3];
        clad(api.addBox(60, h, 14, bx, h / 2, bz, col), k % 2 ? "concrete" : "brick", col, 60, h);
        CDNS.mapBlocks.push({ x: bx, z: bz, w: 60, d: 14 });
        facadeWindows(I, { x: bx, z: bz + side * 7, out: side, w: 60, floors: Math.floor(h / 3.4) - 1, y0: 3, rise: 3.4, pitch: 2.4, ww: 1.2, wh: 1.4, trim: 0x2a2a2a, seed: k * 31 + side });
      }
    });

    const parkColors = [0x1a2228, 0x3a2424, 0x2a2e24, 0x22262c, 0x5a5a58, 0x1c1c3a, 0x6a1a1a, 0x8a8a84];
    let pc = 0;
    [[-15.3, Math.PI / 2 * 0], [-4.7, Math.PI]].forEach(function (lane) {
      for (let x = 56; x < xEnd - 8; x += 7.2 + (pc % 3) * 3) {
        pc++;
        if (cross.some(function (cx) { return Math.abs(x - cx) < 9; })) continue;
        if (CDNS.buildings.some(function (b) { return Math.abs(x - b.x) < 3.5; })) continue;
        if (pc % 4 === 0) continue;
        carMesh(api, x, lane[0], lane[1], parkColors[pc % parkColors.length], pc);
      }
    });

    let li = 0;
    for (let x = -8; x < xEnd; x += 24) {
      li++;
      streetLight(api, I, x, -17.0, 1, li % 3 === 0);
      streetLight(api, I, x + 12, -3.0, -1, li % 3 === 2 && x > 40);
      if (li % 3 === 1 && !cross.some(function (cx) { return Math.abs(x + 6 - cx) < 7; })) {
        tree(I, x + 6, -18.9, li % 3);
        if (x > 52) tree(I, x + 18, -1.4, (li + 1) % 3);
      }
      if (li % 2 === 0) {
        I.add("hyd", S.cyl, S.trimMat(0x9a1e14), x + 3, 0.5, -17.1, 0.24, 0.7, 0.24);
        I.add("bin", S.cyl, S.trimMat(0x1e2a1e), x + 8, 0.62, -19.4, 0.55, 0.95, 0.55);
      } else if (x > 52) {
        I.add("bin", S.cyl, S.trimMat(0x1e2a1e), x + 15, 0.62, -1.2, 0.55, 0.95, 0.55);
        I.add("meter", S.cyl, S.metal, x + 4, 0.7, -3.0, 0.07, 1.2, 0.07);
        I.add("meterh", S.box, S.trimMat(0x6a6e70), x + 4, 1.35, -3.0, 0.2, 0.3, 0.14);
      }
      I.add("man", S.cyl, S.metal, x + 5, 0.081, -12.5, 0.9, 0.01, 0.9);
    }

    api.addBox(3.2, 0.1, 1.5, 36, 2.5, -19.1, 0x3a4048, { solid: false });
    api.addBox(3.2, 2.2, 0.05, 36, 1.3, -19.8, 0x8aa0b0, { solid: false }).material.transparent = true;
    api.addBox(0.08, 2.4, 0.08, 34.5, 1.2, -18.5, 0x3a4048);
    api.addBox(0.08, 2.4, 0.08, 37.5, 1.2, -18.5, 0x3a4048);
    api.addBox(2.6, 0.08, 0.45, 36, 0.55, -19.5, 0x5a4632);
    api.sign("BUS  ·  N4 NIGHT", 36, 2.2, -18.45, 0, 1.6, 0.26, "#22220c", "#e6e2a0");
    const waiting = CDNS.makePerson({ skin: 0xb08a6e, shirt: 0x1c2430, pants: 0x14161a, hair: 0x0e0c0a, coat: 0x12161c, seed: 9 });
    waiting.position.set(36.6, 0.16, -19.0);
    waiting.rotation.y = 0.3;
    api.scene.add(waiting);
    CDNS.people.push(waiting);
    const doorLight = new THREE.PointLight(0xffd6a8, 0, 5, 1.6);
    api.scene.add(doorLight);
    CDNS.doorLight = doorLight;
    I.flush(api.scene);
  };

  CDNS.inDrive = function (x, z) {
    for (let i = 0; i < CDNS.drive.length; i++) {
      const d = CDNS.drive[i];
      if (x > d.minx && x < d.maxx && z > d.minz && z < d.maxz) return true;
    }
    return false;
  };

  CDNS.rackBlocks = function (x, z) {
    for (let i = 0; i < CDNS.racks.length; i++) {
      const r = CDNS.racks[i];
      if (x > r.minx && x < r.maxx && z > r.minz && z < r.maxz) return true;
    }
    return false;
  };
})();
