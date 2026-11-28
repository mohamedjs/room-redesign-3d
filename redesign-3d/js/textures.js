/**
 * Procedural PBR Texture Generators for the 3D Room Redesign
 * Creates crisp CanvasTextures (color, roughness, bump) with zero external image dependencies.
 */
window.createRoomTextures = function createRoomTextures(THREE) {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function toTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // 1. Checkered Ceramic Floor Tiles (Black & Off-White with subtle marble veins + grout)
  function createCheckeredFloor() {
    const size = 512;
    const half = size / 2;
    const [cColor, ctx] = makeCanvas(size, size);
    const [cRough, rCtx] = makeCanvas(size, size);
    const [cBump, bCtx] = makeCanvas(size, size);

    const grout = 5;
    // Grout base
    ctx.fillStyle = '#5a5a60';
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#e5e5e5'; // rough grout
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030'; // recessed grout
    bCtx.fillRect(0, 0, size, size);

    const tiles = [
      { x: 0, y: 0, dark: true },
      { x: half, y: 0, dark: false },
      { x: 0, y: half, dark: false },
      { x: half, y: half, dark: true },
    ];

    tiles.forEach((t) => {
      const gx = t.x + grout / 2;
      const gy = t.y + grout / 2;
      const gw = half - grout;
      const gh = half - grout;

      const grad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      if (t.dark) {
        grad.addColorStop(0, '#171922');
        grad.addColorStop(0.5, '#1e212c');
        grad.addColorStop(1, '#14161e');
      } else {
        grad.addColorStop(0, '#ebe7e1');
        grad.addColorStop(0.5, '#f2efe9');
        grad.addColorStop(1, '#e4dfd7');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, gh);

      // Subtle ceramic speckle / faint marble streaks
      ctx.save();
      ctx.beginPath();
      ctx.rect(gx, gy, gw, gh);
      ctx.clip();
      ctx.strokeStyle = t.dark ? 'rgba(255,255,255,0.03)' : 'rgba(130,120,110,0.06)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        const sy = gy + Math.random() * gh;
        ctx.moveTo(gx, sy);
        ctx.bezierCurveTo(
          gx + gw * 0.35, sy + (Math.random() - 0.5) * 40,
          gx + gw * 0.7, sy + (Math.random() - 0.5) * 40,
          gx + gw, sy + (Math.random() - 0.5) * 30
        );
        ctx.stroke();
      }
      ctx.restore();

      // Glossy tile surface in roughness map (darker = smoother)
      rCtx.fillStyle = t.dark ? '#383838' : '#4a4a4a';
      rCtx.fillRect(gx, gy, gw, gh);

      // Raised tile in bump map
      bCtx.fillStyle = '#e8e8e8';
      bCtx.fillRect(gx, gy, gw, gh);
    });

    return {
      map: toTex(cColor, 5.2, 5.7, true),
      roughnessMap: toTex(cRough, 5.2, 5.7, false),
      bumpMap: toTex(cBump, 5.2, 5.7, false),
    };
  }

  // 2. Distressed Grey / Cream Abstract Area Rug
  function createAreaRug() {
    const [c, ctx] = makeCanvas(512, 512);
    const [cb, bCtx] = makeCanvas(512, 512);

    ctx.fillStyle = '#c8c3bc';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    // Organic mottled cloudy patches matching photos
    const palette = ['#9b9794', '#dcd7cf', '#b4afa8', '#838080', '#e5e0d7', '#a6a09a'];
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const rx = 18 + Math.random() * 68;
      const ry = 12 + Math.random() * 44;
      const color = palette[Math.floor(Math.random() * palette.length)];
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(200,195,188,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.25 + Math.random() * 0.28;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Fine woven pile fibers
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 512, 1);
      bCtx.fillStyle = y % 6 === 0 ? '#a8a8a8' : '#666666';
      bCtx.fillRect(0, y, 512, 1);
    }
    for (let x = 0; x < 512; x += 4) {
      bCtx.fillStyle = 'rgba(255,255,255,0.12)';
      bCtx.fillRect(x, 0, 1, 512);
    }

    // Subtle stitched border
    ctx.strokeStyle = '#9e9992';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);

    return {
      map: toTex(c, 1, 1, true),
      bumpMap: toTex(cb, 2, 2, false),
    };
  }

  // 3. Geometric Cube Pattern Throw Pillow (exact match to photo 1-3!)
  function createGeometricPillow() {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#e8e4de';
    ctx.fillRect(0, 0, 512, 512);

    const s = 48; // hexagon radius
    const dx = s * Math.sqrt(3);
    const dy = s * 1.5;

    for (let row = -1; row < 12; row++) {
      for (let col = -1; col < 10; col++) {
        const cx = col * dx + (row % 2 === 0 ? 0 : dx / 2);
        const cy = row * dy;

        const pts = [];
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 180) * (60 * i - 30);
          pts.push([cx + s * Math.cos(ang), cy + s * Math.sin(ang)]);
        }

        // Top rhombus (cream/white)
        ctx.fillStyle = '#ece9e4';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pts[4][0], pts[4][1]);
        ctx.lineTo(pts[5][0], pts[5][1]);
        ctx.lineTo(pts[0][0], pts[0][1]);
        ctx.closePath();
        ctx.fill();

        // Left rhombus (warm taupe grey)
        ctx.fillStyle = '#9c9693';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.lineTo(pts[3][0], pts[3][1]);
        ctx.lineTo(pts[4][0], pts[4][1]);
        ctx.closePath();
        ctx.fill();

        // Right rhombus (charcoal slate)
        ctx.fillStyle = '#5c5b63';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.closePath();
        ctx.fill();

        // Crisp subtle outline
        ctx.strokeStyle = 'rgba(245,243,240,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < 6; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.stroke();
      }
    }

    return toTex(c, 1, 1, true);
  }

  // 4. Sofa Taupe Suede/Linen Fabric
  function createSofaFabric() {
    const [c, ctx] = makeCanvas(512, 512);
    const [cb, bCtx] = makeCanvas(512, 512);

    ctx.fillStyle = '#c5b4a4';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,240,0.06)' : 'rgba(65,52,42,0.055)';
      ctx.fillRect(x, y, 2 + Math.random() * 4, 2);
      bCtx.fillStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
      bCtx.fillRect(x, y, 2, 2);
    }

    return {
      map: toTex(c, 3, 3, true),
      bumpMap: toTex(cb, 4, 4, false),
    };
  }

  // 5. Natural Wood Grain (Desk legs, footrest, sofa plinth, laptop stand)
  function createWoodTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    const [cb, bCtx] = makeCanvas(512, 512);

    ctx.fillStyle = '#b98f65';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 2) {
      const n = Math.sin(x * 0.08) * 14 + Math.sin(x * 0.23) * 6;
      const lum = Math.floor(155 + n);
      ctx.fillStyle = `rgba(${lum}, ${Math.floor(lum * 0.72)}, ${Math.floor(lum * 0.48)}, 0.42)`;
      ctx.fillRect(x, 0, 2, 512);

      const b = Math.floor(128 + n * 1.4);
      bCtx.fillStyle = `rgb(${b},${b},${b})`;
      bCtx.fillRect(x, 0, 2, 512);
    }

    // Fine vertical grain streaks
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      ctx.fillStyle = 'rgba(84,54,28,0.16)';
      ctx.fillRect(x, 0, 1 + Math.random() * 2, 512);
    }

    return {
      map: toTex(c, 1, 1, true),
      bumpMap: toTex(cb, 1, 1, false),
    };
  }

  // 6. Topographic Desk Mat (Black with crisp white contour lines!)
  function createTopographicDeskMat() {
    const [c, ctx] = makeCanvas(1024, 512);
    ctx.fillStyle = '#15171d';
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = 'rgba(235, 240, 255, 0.34)';
    ctx.lineWidth = 2;

    // Draw layered organic topographic contour rings
    const centers = [
      { x: 220, y: 180, r: 170 },
      { x: 540, y: 310, r: 220 },
      { x: 830, y: 150, r: 185 },
      { x: 400, y: 110, r: 140 },
    ];

    centers.forEach((ctr, ci) => {
      for (let ring = 1; ring <= 9; ring++) {
        const radius = (ctr.r / 9) * ring;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
          const wobble =
            Math.sin(a * 3 + ci) * (radius * 0.14) +
            Math.cos(a * 5 + ring * 0.4) * (radius * 0.07);
          const px = ctr.x + Math.cos(a) * (radius + wobble);
          const py = ctr.y + Math.sin(a) * (radius * 0.72 + wobble * 0.7);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    });

    return toTex(c, 1, 1, true);
  }

  // 7. Wall Plaster Subtle Bump + Baseboard Ceramic Skirting
  function createWallPlaster() {
    const [cb, bCtx] = makeCanvas(256, 256);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      const v = 112 + Math.floor(Math.random() * 32);
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    return toTex(cb, 6, 4, false);
  }

  function createSkirtingTexture() {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#cbbba9';
    ctx.fillRect(0, 0, 512, 128);
    // Darker accent ceramic tiles along baseboard matching Photo 5
    ctx.fillStyle = '#4e4138';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillStyle = '#b9a693';
    ctx.fillRect(140, 14, 210, 114);
    ctx.strokeStyle = '#7c6e62';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(140, 0); ctx.lineTo(140, 128);
    ctx.moveTo(350, 0); ctx.lineTo(350, 128);
    ctx.stroke();
    return toTex(c, 5, 1, true);
  }

  // 8. Monitor Screen (Dark YouTube / Studio Interface matching Photos 4 & 5)
  function createMonitorScreen() {
    const [c, ctx] = makeCanvas(1024, 576);
    ctx.fillStyle = '#0f1014';
    ctx.fillRect(0, 0, 1024, 576);

    // Top bar
    ctx.fillStyle = '#181a20';
    ctx.fillRect(0, 0, 1024, 46);
    ctx.fillStyle = '#ff2b4a';
    ctx.fillRect(22, 13, 30, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('StudioTube', 60, 29);

    // Search bar
    ctx.fillStyle = '#252832';
    ctx.fillRect(300, 10, 420, 26);

    // Left sidebar
    ctx.fillStyle = '#14161c';
    ctx.fillRect(0, 46, 150, 530);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i === 0 ? '#2b3040' : '#20232d';
      ctx.fillRect(16, 66 + i * 44, 118, 28);
    }

    // Video thumbnail cards (colorful studio videos matching the photos!)
    const thumbs = [
      ['#1e293b', '#f59e0b', '#38bdf8'],
      ['#312e81', '#ec4899', '#facc15'],
      ['#064e3b', '#34d399', '#fbbf24'],
      ['#3b0764', '#a855f7', '#f97316'],
      ['#172554', '#60a5fa', '#f43f5e'],
      ['#451a03', '#fb923c', '#fde047'],
    ];
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 3; col++) {
        const idx = r * 3 + col;
        const x = 175 + col * 275;
        const y = 70 + r * 245;
        const pal = thumbs[idx];
        const g = ctx.createLinearGradient(x, y, x + 252, y + 148);
        g.addColorStop(0, pal[0]);
        g.addColorStop(1, pal[1]);
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 252, 148);

        // Bright highlight badge / face graphic
        ctx.fillStyle = pal[2];
        ctx.beginPath();
        ctx.arc(x + 190, y + 66, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x + 12, y + 98, 140, 28);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 20, y + 108, 110, 8);

        // Title lines below thumbnail
        ctx.fillStyle = '#d4d8e5';
        ctx.fillRect(x + 42, y + 162, 195, 11);
        ctx.fillStyle = '#7c8499';
        ctx.fillRect(x + 42, y + 182, 130, 9);
        ctx.fillStyle = pal[1];
        ctx.beginPath();
        ctx.arc(x + 16, y + 174, 15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return toTex(c, 1, 1, true);
  }

  // 9. MacBook Screen (Vibrant macOS blue/green/cyan diagonal wallpaper matching Photos 4 & 5!)
  function createMacBookScreen() {
    const [c, ctx] = makeCanvas(512, 320);
    const g = ctx.createLinearGradient(0, 0, 512, 320);
    g.addColorStop(0, '#072a6c');
    g.addColorStop(0.38, '#0c6ef2');
    g.addColorStop(0.68, '#1cd8b4');
    g.addColorStop(1, '#26398f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 320);

    // Bold diagonal light beams
    ctx.fillStyle = 'rgba(130, 255, 196, 0.35)';
    ctx.beginPath();
    ctx.moveTo(160, 0); ctx.lineTo(340, 0); ctx.lineTo(220, 320); ctx.lineTo(80, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(30, 120, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(310, 0); ctx.lineTo(490, 0); ctx.lineTo(390, 320); ctx.lineTo(250, 320);
    ctx.closePath();
    ctx.fill();

    // Top menu bar & floating widget + Dock
    ctx.fillStyle = 'rgba(12, 16, 28, 0.55)';
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(16, 30, 104, 62);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(24, 42, 42, 10);

    ctx.fillStyle = 'rgba(20, 24, 38, 0.65)';
    ctx.fillRect(126, 288, 260, 22);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ['#38bdf8', '#4ade80', '#fb7185', '#facc15', '#a78bfa', '#f97316', '#2dd4bf', '#ffffff'][i];
      ctx.fillRect(140 + i * 30, 292, 16, 14);
    }

    return toTex(c, 1, 1, true);
  }

  // 10. Secondary Laptop Screen (Light Workspace / Script & Notes Dashboard)
  function createSecondLaptopScreen() {
    const [c, ctx] = makeCanvas(512, 320);
    ctx.fillStyle = '#f4f5f9';
    ctx.fillRect(0, 0, 512, 320);

    // Sidebar
    ctx.fillStyle = '#e5e8f0';
    ctx.fillRect(0, 0, 110, 320);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i === 1 ? '#6366f1' : '#c6ccd9';
      ctx.fillRect(14, 30 + i * 32, 82, 16);
    }

    // Content cards
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(128, 26, 362, 120);
    ctx.fillRect(128, 162, 174, 115);
    ctx.fillRect(316, 162, 174, 115);

    ctx.fillStyle = '#fb923c';
    ctx.fillRect(380, 102, 92, 28);
    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(144, 44 + i * 20, 220 - i * 28, 9);
    }

    // Bottom taskbar
    ctx.fillStyle = '#1e2230';
    ctx.fillRect(0, 294, 512, 26);
    return toTex(c, 1, 1, true);
  }

  // 11. Phone Recording Camera Screen
  function createPhoneScreen() {
    const [c, ctx] = makeCanvas(512, 288);
    const g = ctx.createLinearGradient(0, 0, 512, 288);
    g.addColorStop(0, '#2a2258');
    g.addColorStop(0.55, '#46376e');
    g.addColorStop(1, '#785038');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 288);

    // Mini warm sconce glows inside preview
    const drawGlow = (x, y, col, r) => {
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawGlow(130, 88, 'rgba(255,205,115,0.9)', 55);
    drawGlow(390, 92, 'rgba(255,205,115,0.9)', 55);
    drawGlow(72, 190, 'rgba(80,100,255,0.8)', 75);

    // Rule of thirds lines
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(170, 0); ctx.lineTo(170, 288);
    ctx.moveTo(341, 0); ctx.lineTo(341, 288);
    ctx.moveTo(0, 96); ctx.lineTo(512, 96);
    ctx.moveTo(0, 192); ctx.lineTo(512, 192);
    ctx.stroke();

    // REC HUD
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(28, 26, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('REC 4K 60fps', 46, 33);

    return toTex(c, 1, 1, true);
  }

  // 12. Shimmering Satin Curtain Fabric
  function createCurtainFabric() {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = '#8b8894';
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 2) {
      const shade = Math.sin(x * 0.25) * 10;
      ctx.fillStyle = `rgba(${145 + shade}, ${140 + shade}, ${156 + shade}, 0.4)`;
      ctx.fillRect(x, 0, 2, 512);
    }
    return toTex(c, 4, 2, true);
  }

  return {
    floor: createCheckeredFloor(),
    rug: createAreaRug(),
    pillowGeo: createGeometricPillow(),
    sofa: createSofaFabric(),
    wood: createWoodTexture(),
    deskMat: createTopographicDeskMat(),
    wallBump: createWallPlaster(),
    skirting: createSkirtingTexture(),
    monitorScreen: createMonitorScreen(),
    macScreen: createMacBookScreen(),
    secondLaptopScreen: createSecondLaptopScreen(),
    phoneScreen: createPhoneScreen(),
    curtain: createCurtainFabric(),
  };
};
