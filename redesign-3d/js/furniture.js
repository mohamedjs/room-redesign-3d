/**
 * Detailed 3D Architectural Room & Furniture Models
 * Matches the user's actual room (checkered floor, protruding column, curtains,
 * beige tufted sofa, warm wall sconces, black egg chair, white tree, Scandinavian desk,
 * dual laptops, 27" monitor on arm, square LED ring light, boom mic, phone mount).
 */
window.createRoomModels = function createRoomModels(THREE, textures) {
  const root = new THREE.Group();

  // Shared high-quality PBR materials
  const mats = {
    wall: new THREE.MeshStandardMaterial({
      color: 0xe6e2dc,
      roughness: 0.86,
      metalness: 0.02,
      bumpMap: textures.wallBump,
      bumpScale: 0.004,
    }),
    column: new THREE.MeshStandardMaterial({
      color: 0xebe7e1,
      roughness: 0.82,
      metalness: 0.02,
      bumpMap: textures.wallBump,
      bumpScale: 0.003,
    }),
    trimWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f2ee,
      roughness: 0.45,
      metalness: 0.05,
    }),
    skirting: new THREE.MeshStandardMaterial({
      map: textures.skirting,
      roughness: 0.32,
      metalness: 0.06,
    }),
    floor: new THREE.MeshPhysicalMaterial({
      map: textures.floor.map,
      roughnessMap: textures.floor.roughnessMap,
      bumpMap: textures.floor.bumpMap,
      bumpScale: 0.004,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    }),
    rug: new THREE.MeshStandardMaterial({
      map: textures.rug.map,
      bumpMap: textures.rug.bumpMap,
      bumpScale: 0.014,
      roughness: 0.94,
      metalness: 0.0,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: textures.wood.map,
      bumpMap: textures.wood.bumpMap,
      bumpScale: 0.006,
      roughness: 0.52,
      metalness: 0.04,
    }),
    deskWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f4f2,
      roughness: 0.36,
      metalness: 0.04,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x1b1d24,
      roughness: 0.34,
      metalness: 0.82,
    }),
    matteBlack: new THREE.MeshStandardMaterial({
      color: 0x14161c,
      roughness: 0.68,
      metalness: 0.12,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.14,
      metalness: 0.96,
    }),
    silverAluminum: new THREE.MeshStandardMaterial({
      color: 0xaab0ba,
      roughness: 0.28,
      metalness: 0.85,
    }),
    goldAccent: new THREE.MeshStandardMaterial({
      color: 0xd9a74a,
      roughness: 0.26,
      metalness: 0.88,
    }),
    sofaFabric: new THREE.MeshStandardMaterial({
      map: textures.sofa.map,
      bumpMap: textures.sofa.bumpMap,
      bumpScale: 0.009,
      roughness: 0.88,
      metalness: 0.0,
    }),
    pillowGeo: new THREE.MeshStandardMaterial({
      map: textures.pillowGeo,
      roughness: 0.86,
      metalness: 0.0,
    }),
    curtain: new THREE.MeshPhysicalMaterial({
      map: textures.curtain,
      color: 0xa5a1b0,
      roughness: 0.56,
      metalness: 0.18,
      sheen: 0.65,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xd5d2e8),
      side: THREE.DoubleSide,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.72,
      transparent: true,
      opacity: 0.65,
    }),
    sconceGlow: new THREE.MeshStandardMaterial({
      color: 0xffdf99,
      emissive: new THREE.Color(0xffb444),
      emissiveIntensity: 2.6,
      roughness: 0.2,
    }),
    ringLightGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff6eb),
      emissiveIntensity: 3.2,
      roughness: 0.15,
    }),
    rgbGlow: new THREE.MeshStandardMaterial({
      color: 0x7a6bff,
      emissive: new THREE.Color(0x4f3dff),
      emissiveIntensity: 3.4,
      roughness: 0.2,
    }),
    biasLedGlow: new THREE.MeshStandardMaterial({
      color: 0xa594ff,
      emissive: new THREE.Color(0x7c5cff),
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  };

  function shadowify(obj, cast = true, receive = true) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
    return obj;
  }

  // Helper: rounded box using ExtrudeGeometry (auto-clamps radius to avoid self-intersection)
  function makeRoundedBox(w, h, d, r = 0.04, mat) {
    const cr = Math.min(r, w * 0.42, d * 0.42);
    const shape = new THREE.Shape();
    const x = -w / 2;
    const y = -d / 2;
    shape.moveTo(x + cr, y);
    shape.lineTo(x + w - cr, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + cr);
    shape.lineTo(x + w, y + d - cr);
    shape.quadraticCurveTo(x + w, y + d, x + w - cr, y + d);
    shape.lineTo(x + cr, y + d);
    shape.quadraticCurveTo(x, y + d, x, y + d - cr);
    shape.lineTo(x, y + cr);
    shape.quadraticCurveTo(x, y, x + cr, y);

    const bevel = Math.min(0.006, h * 0.18, cr * 0.45);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: bevel > 0.001,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // =========================================================================
  // 1. ROOM ARCHITECTURE (Floor, Walls, Protruding Column, Skirting, Molding)
  // =========================================================================
  const archGroup = new THREE.Group();
  const W = 4.1; // X: -2.05 to +2.05
  const D = 4.5; // Z: -2.25 to +2.25
  const H = 2.95;

  // Floor slab
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.08, D + 0.16), mats.floor);
  floorMesh.position.set(0, -0.04, 0);
  floorMesh.receiveShadow = true;
  archGroup.add(floorMesh);

  // Subtle dark outer plinth under floor so cutaway floats like an architectural maquette
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.22, 0.07, D + 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f121c, roughness: 0.7 })
  );
  plinth.position.set(0, -0.11, 0);
  archGroup.add(plinth);

  // Left Wall (x = -2.05)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, D + 0.14), mats.wall);
  leftWall.position.set(-W / 2 - 0.07, H / 2, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  archGroup.add(leftWall);

  // Right Wall (x = +2.05) — Sofa & Sconces Wall
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, D + 0.14), mats.wall);
  rightWall.position.set(W / 2 + 0.07, H / 2, 0);
  rightWall.receiveShadow = true;
  rightWall.castShadow = true;
  archGroup.add(rightWall);

  // Back Wall (z = -2.25) — Window Wall with Recessed Frame
  const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, H, 0.14), mats.wall);
  backWallLeft.position.set(-W / 2 + 0.225, H / 2, -D / 2 - 0.07);
  backWallLeft.receiveShadow = true;
  archGroup.add(backWallLeft);

  const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(0.92, H, 0.14), mats.wall);
  backWallRight.position.set(W / 2 - 0.46, H / 2, -D / 2 - 0.07);
  backWallRight.receiveShadow = true;
  archGroup.add(backWallRight);

  const backHeader = new THREE.Mesh(new THREE.BoxGeometry(W, 0.42, 0.18), mats.wall);
  backHeader.position.set(0, H - 0.21, -D / 2 - 0.05);
  backHeader.receiveShadow = true;
  archGroup.add(backHeader);

  // Dark Balcony Window Backdrop behind curtain
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, H - 0.35),
    new THREE.MeshStandardMaterial({
      color: 0x0c1124,
      emissive: new THREE.Color(0x0c1330),
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.6,
    })
  );
  windowGlass.position.set(-0.24, (H - 0.35) / 2, -D / 2 - 0.08);
  archGroup.add(windowGlass);

  // *** PROTRUDING STRUCTURAL COLUMN ON LEFT WALL (BEHIND THE MONITOR!) ***
  // Width along Z = 1.20m (z = -0.35 to +0.85, center z = +0.25), protrudes 0.24m (face at x = -1.81)
  const colW = 0.24;
  const colLen = 1.20;
  const colCenterZ = 0.25;
  const columnGroup = new THREE.Group();

  const colMesh = new THREE.Mesh(new THREE.BoxGeometry(colW, H, colLen), mats.column);
  colMesh.position.set(-W / 2 + colW / 2, H / 2, colCenterZ);
  colMesh.castShadow = true;
  colMesh.receiveShadow = true;
  columnGroup.add(colMesh);

  // Exact thin vertical decorative molding strips on both edges of the column (Photos 4 & 5!)
  [-colLen / 2 + 0.015, colLen / 2 - 0.015].forEach((dz) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, H - 0.18, 0.018), mats.trimWhite);
    strip.position.set(-W / 2 + colW + 0.005, H / 2 + 0.05, colCenterZ + dz);
    columnGroup.add(strip);
  });

  // Ceramic skirting wrapped around the column + left wall + right wall
  const skirtH = 0.11;
  const addSkirting = (w, d, x, z) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, skirtH, d), mats.skirting);
    s.position.set(x, skirtH / 2, z);
    s.receiveShadow = true;
    archGroup.add(s);
  };
  addSkirting(0.018, D, -W / 2 + 0.009, 0);
  addSkirting(0.018, D, W / 2 - 0.009, 0);
  addSkirting(0.92, 0.018, W / 2 - 0.46, -D / 2 + 0.009);
  // Column wrap skirting
  addSkirting(0.018, colLen + 0.02, -W / 2 + colW + 0.009, colCenterZ);
  addSkirting(colW + 0.02, 0.018, -W / 2 + colW / 2, colCenterZ - colLen / 2 - 0.009);
  addSkirting(colW + 0.02, 0.018, -W / 2 + colW / 2, colCenterZ + colLen / 2 + 0.009);

  // Ceiling Crown Molding (Gypsum Cornice - كرانيش جبس)
  const addCornice = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.trimWhite);
    m.position.set(x, y, z);
    archGroup.add(m);
  };
  addCornice(0.09, 0.11, D, -W / 2 + 0.045, H - 0.055, 0);
  addCornice(0.09, 0.11, D, W / 2 - 0.045, H - 0.055, 0);
  addCornice(W, 0.11, 0.09, 0, H - 0.055, -D / 2 + 0.045);

  // Wall power outlet strip on the front-left recessed wall right next to column (Photo 2 & 5)
  const outletGroup = new THREE.Group();
  const outletPlate = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.20, 0.075), mats.trimWhite);
  outletPlate.position.set(-W / 2 + 0.012, 0.96, 0.96);
  outletGroup.add(outletPlate);
  for (let i = 0; i < 4; i++) {
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.045), mats.matteBlack);
    sock.position.set(-W / 2 + 0.025, 0.89 + i * 0.046, 0.96);
    outletGroup.add(sock);
  }
  archGroup.add(outletGroup);
  archGroup.add(columnGroup);

  // Area Rug (between desk and sofa)
  const rugMesh = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.012, 2.35), mats.rug);
  rugMesh.position.set(0.14, 0.006, 0.16);
  rugMesh.receiveShadow = true;
  archGroup.add(rugMesh);

  root.add(archGroup);

  // =========================================================================
  // 2. PLEATED SHIMMERING CURTAINS (Back Wall)
  // =========================================================================
  const curtainGroup = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 3.05, 16), mats.darkMetal);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(-0.24, 2.52, -2.14);
  curtainGroup.add(rod);

  function createCurtainPanel(width, startX) {
    const segX = 48;
    const segY = 20;
    const geo = new THREE.PlaneGeometry(width, 2.50, segX, segY);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const normY = (py + 1.25) / 2.50; // 0 bottom, 1 top
      const fold = Math.sin((px / width) * Math.PI * 11) * (0.055 + (1 - normY) * 0.028);
      const drape = Math.sin(normY * Math.PI) * 0.02;
      pos.setZ(i, fold + drape);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mats.curtain);
    mesh.position.set(startX, 1.26, -2.12);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  curtainGroup.add(createCurtainPanel(1.48, -0.96));
  curtainGroup.add(createCurtainPanel(1.48, 0.48));
  root.add(curtainGroup);

  // =========================================================================
  // 3. TWO WARM CIRCULAR WALL SCONCES (Right Sofa Wall)
  // =========================================================================
  const sconcesGroup = new THREE.Group();
  const sconceZPositions = [-0.45, 1.15];
  sconceZPositions.forEach((sz) => {
    const sg = new THREE.Group();
    sg.position.set(W / 2 - 0.03, 1.88, sz);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 14, 32), mats.darkMetal);
    ring.rotation.y = Math.PI / 2;
    sg.add(ring);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.028, 28), mats.sconceGlow);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = -0.008;
    sg.add(disc);

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.04, 16), mats.darkMetal);
    mount.rotation.z = Math.PI / 2;
    mount.position.x = 0.014;
    sg.add(mount);

    sconcesGroup.add(sg);
  });
  root.add(sconcesGroup);

  // =========================================================================
  // 4. L-SHAPED / SECTIONAL TUFTED BEIGE SOFA (Right Wall)
  // =========================================================================
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(1.56, 0, 0.62);

  // Wooden plinth base
  const sofaPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 2.86), mats.wood);
  sofaPlinth.position.set(0, 0.12, 0);
  sofaPlinth.castShadow = true;
  sofaPlinth.receiveShadow = true;
  sofaGroup.add(sofaPlinth);

  // Sofa tapered legs
  [[-0.38, -1.36], [0.38, -1.36], [-0.38, 0], [0.38, 0], [-0.38, 1.36], [0.38, 1.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.10, 10), mats.darkMetal);
    leg.position.set(lx, 0.05, lz);
    sofaGroup.add(leg);
  });

  // Main seat cushion
  const seatMain = makeRoundedBox(0.84, 0.22, 2.74, 0.05, mats.sofaFabric);
  seatMain.position.set(-0.02, 0.16, 0);
  sofaGroup.add(seatMain);

  // Back frame
  const backFrame = makeRoundedBox(0.14, 0.54, 2.84, 0.04, mats.sofaFabric);
  backFrame.position.set(0.38, 0.20, 0);
  sofaGroup.add(backFrame);

  // Left (window-side) armrest
  const armBack = makeRoundedBox(0.88, 0.44, 0.16, 0.04, mats.sofaFabric);
  armBack.position.set(0, 0.18, -1.37);
  sofaGroup.add(armBack);

  // Front chaise/corner return hint
  const armFront = makeRoundedBox(0.88, 0.44, 0.16, 0.04, mats.sofaFabric);
  armFront.position.set(0, 0.18, 1.37);
  sofaGroup.add(armFront);

  // 4 Tufted Back Cushions with recessed buttons
  for (let i = 0; i < 4; i++) {
    const cz = -0.96 + i * 0.64;
    const bc = makeRoundedBox(0.18, 0.40, 0.61, 0.05, mats.sofaFabric);
    bc.position.set(0.24, 0.37, cz);
    bc.rotation.z = 0.12;
    sofaGroup.add(bc);

    // Tufting buttons
    [-0.14, 0.14].forEach((bz) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), mats.sofaFabric);
      btn.position.set(0.16, 0.56, cz + bz);
      sofaGroup.add(btn);
    });
  }

  // Geometric Pattern Throw Pillows (exact match!)
  const pillow1 = makeRoundedBox(0.11, 0.34, 0.36, 0.05, mats.pillowGeo);
  pillow1.position.set(0.04, 0.38, -0.82);
  pillow1.rotation.set(0.12, 0.38, 0.25);
  sofaGroup.add(pillow1);

  const pillow2 = makeRoundedBox(0.11, 0.34, 0.36, 0.05, mats.pillowGeo);
  pillow2.position.set(0.04, 0.38, 0.72);
  pillow2.rotation.set(-0.08, -0.26, 0.22);
  sofaGroup.add(pillow2);

  // Sofa Clutter (Visible in BEFORE: black backpack + rumpled blanket on seat)
  const sofaBeforeClutter = new THREE.Group();
  const backpack = makeRoundedBox(0.18, 0.40, 0.30, 0.06, mats.matteBlack);
  backpack.position.set(-0.06, 0.38, 0.06);
  backpack.rotation.set(0.12, -0.35, -0.18);
  sofaBeforeClutter.add(backpack);

  const messyBlanket = makeRoundedBox(0.36, 0.09, 0.42, 0.04, new THREE.MeshStandardMaterial({ color: 0x9b9ba2, roughness: 0.92 }));
  messyBlanket.position.set(-0.14, 0.37, -0.38);
  messyBlanket.rotation.y = 0.45;
  sofaBeforeClutter.add(messyBlanket);
  sofaGroup.add(sofaBeforeClutter);

  // Sofa Tidy Throw (Visible in AFTER: neatly folded blanket over armrest + backpack neatly tucked)
  const sofaAfterTidy = new THREE.Group();
  const foldedBlanket = makeRoundedBox(0.42, 0.06, 0.22, 0.025, new THREE.MeshStandardMaterial({ color: 0x8d8f9c, roughness: 0.9 }));
  foldedBlanket.position.set(-0.05, 0.62, -1.36);
  sofaAfterTidy.add(foldedBlanket);

  const tidyBag = makeRoundedBox(0.16, 0.38, 0.28, 0.05, mats.matteBlack);
  tidyBag.position.set(-0.14, 0.02, 1.56);
  tidyBag.rotation.y = 0.18;
  sofaAfterTidy.add(tidyBag);
  sofaGroup.add(sofaAfterTidy);

  root.add(sofaGroup);

  // =========================================================================
  // 5. BLACK HANGING EGG CHAIR ("كرسي المرجيحة البيضاوي") WITH BLUE LED RIM
  // =========================================================================
  const eggChairGroup = new THREE.Group();

  // Circular steel base ring
  const eggBase = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 12, 42), mats.darkMetal);
  eggBase.rotation.x = Math.PI / 2;
  eggBase.position.y = 0.022;
  eggChairGroup.add(eggBase);

  // Curved C-pole arch supporting the basket
  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, -0.44),
    new THREE.Vector3(0, 0.68, -0.52),
    new THREE.Vector3(0, 1.48, -0.44),
    new THREE.Vector3(0, 1.88, -0.14),
    new THREE.Vector3(0, 1.86, 0.05),
  ]);
  const eggPole = new THREE.Mesh(new THREE.TubeGeometry(poleCurve, 28, 0.022, 12, false), mats.darkMetal);
  eggChairGroup.add(eggPole);

  // Hanging chain
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), mats.chrome);
  chain.position.set(0, 1.74, 0.04);
  eggChairGroup.add(chain);

  // Egg basket teardrop shell (woven wire / rattan ribs)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(0, 0.98, 0.04);

  // Outer teardrop profile ring
  const teardropPts = [];
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    const x = Math.sin(t) * (0.44 - 0.10 * Math.cos(t));
    const y = Math.cos(t) * 0.60;
    teardropPts.push(new THREE.Vector3(x, y, 0.14 * Math.cos(t * 0.5)));
  }
  const rimCurve = new THREE.CatmullRomCurve3(teardropPts, true);
  const eggRim = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 44, 0.016, 10, true), mats.darkMetal);
  basketGroup.add(eggRim);

  // Glowing Blue LED strip along top arch of egg chair (exact match to Photos 2-4!)
  const ledPts = [];
  for (let i = -9; i <= 9; i++) {
    const t = (i / 18) * Math.PI * 0.72;
    const x = Math.sin(t) * (0.45 - 0.10 * Math.cos(t));
    const y = Math.cos(t) * 0.61;
    ledPts.push(new THREE.Vector3(x, y, 0.14 * Math.cos(t * 0.5) + 0.01));
  }
  const eggLedMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 24, 0.009, 8, false),
    mats.rgbGlow
  );
  basketGroup.add(eggLedMesh);

  // Curved back basket ribs (open wire rattan look)
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.26;
    const ribPts = [];
    for (let j = 0; j <= 14; j++) {
      const u = j / 14;
      const theta = u * Math.PI;
      const rx = Math.sin(theta) * Math.sin(angle) * 0.44;
      const ry = Math.cos(theta) * 0.58;
      const rz = -Math.sin(theta) * Math.cos(angle) * 0.40;
      ribPts.push(new THREE.Vector3(rx, ry, rz));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 16, 0.008, 6, false),
      mats.darkMetal
    );
    basketGroup.add(rib);
  }
  // Horizontal basket bands
  for (let h = -0.35; h <= 0.35; h += 0.17) {
    const r = Math.sqrt(Math.max(0.04, 1 - (h / 0.6) ** 2)) * 0.42;
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.006, 6, 20, Math.PI * 1.15),
      mats.darkMetal
    );
    band.rotation.x = Math.PI / 2;
    band.rotation.z = Math.PI * 0.92;
    band.position.y = h;
    basketGroup.add(band);
  }

  // Soft plush cushion inside the egg chair
  const eggCushion = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xc2c0c8, roughness: 0.92 })
  );
  eggCushion.scale.set(1.05, 0.52, 0.92);
  eggCushion.position.set(0, -0.34, -0.05);
  basketGroup.add(eggCushion);

  const eggBackCushion = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xb5b3bd, roughness: 0.92 })
  );
  eggBackCushion.scale.set(1.0, 1.1, 0.42);
  eggBackCushion.position.set(0, -0.06, -0.24);
  basketGroup.add(eggBackCushion);

  eggChairGroup.add(basketGroup);
  shadowify(eggChairGroup);
  root.add(eggChairGroup);

  // =========================================================================
  // 6. TALL WHITE-LEAVED DECORATIVE ARTIFICIAL TREE
  // =========================================================================
  const treeGroup = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.11, 0.28, 18),
    new THREE.MeshStandardMaterial({ color: 0x262832, roughness: 0.45 })
  );
  pot.position.y = 0.14;
  treeGroup.add(pot);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6ff,
    roughness: 0.55,
    metalness: 0.05,
    emissive: new THREE.Color(0x231b55),
    emissiveIntensity: 0.3,
    side: THREE.DoubleSide,
  });

  // Multi-stem organic branches + clustered luminous white leaves
  const branchConfigs = [
    [0, 1.55, 0],
    [-0.14, 1.38, 0.12],
    [0.16, 1.44, -0.10],
    [-0.18, 1.15, -0.14],
    [0.14, 1.18, 0.15],
  ];

  // Deterministic pseudo-random for rich repeatable foliage
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  branchConfigs.forEach(([bx, by, bz]) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.24, 0),
      new THREE.Vector3(bx * 0.45, by * 0.55, bz * 0.45),
      new THREE.Vector3(bx, by, bz),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012, 6, false), trunkMat);
    treeGroup.add(branch);

    // Leaf clusters along upper 65% of each stem
    for (let i = 0; i < 28; i++) {
      const t = 0.35 + rand() * 0.65;
      const pt = curve.getPoint(t);
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.055 + rand() * 0.032, 6), leafMat);
      leaf.scale.set(0.65, 1.35, 1);
      leaf.position.set(
        pt.x + (rand() - 0.5) * 0.28,
        pt.y + (rand() - 0.5) * 0.24,
        pt.z + (rand() - 0.5) * 0.28
      );
      leaf.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      treeGroup.add(leaf);
    }
  });
  shadowify(treeGroup, true, false);
  root.add(treeGroup);

  // =========================================================================
  // 7. RGB CORNER FLOOR LIGHT BAR (Vertical LED Tube)
  // =========================================================================
  const rgbBarGroup = new THREE.Group();
  const rgbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.025, 16), mats.darkMetal);
  rgbBase.position.y = 0.0125;
  rgbBarGroup.add(rgbBase);
  const rgbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.32, 12), mats.rgbGlow);
  rgbPole.position.y = 0.67;
  rgbBarGroup.add(rgbPole);
  root.add(rgbBarGroup);

  // =========================================================================
  // 8. WHITE SCANDINAVIAN DESK + TECH SETUP (Monitor, 2 Laptops, Mic, Phone!)
  // =========================================================================
  const deskGroup = new THREE.Group();

  // Desk tabletop (depth X = 0.62m, width Z = 1.24m, top at Y = 0.74m)
  const deskTop = makeRoundedBox(0.62, 0.028, 1.24, 0.045, mats.deskWhite);
  deskTop.position.set(0, 0.712, 0);
  deskGroup.add(deskTop);

  // 4 Splayed Natural Wood Scandinavian Legs
  const legPos = [
    [-0.23, -0.52, -0.08, -0.10],
    [0.23, -0.52, 0.08, -0.10],
    [-0.23, 0.52, -0.08, 0.10],
    [0.23, 0.52, 0.08, 0.10],
  ];
  legPos.forEach(([lx, lz, rx, rz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.73, 12), mats.wood);
    leg.position.set(lx, 0.36, lz);
    leg.rotation.set(rz, 0, -rx);
    leg.castShadow = true;
    deskGroup.add(leg);
  });

  // Topographic Desk Mat
  const deskMatMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.004, 0.84),
    new THREE.MeshStandardMaterial({ map: textures.deskMat, roughness: 0.88 })
  );
  deskMatMesh.position.set(0.07, 0.742, -0.04);
  deskMatMesh.receiveShadow = true;
  deskGroup.add(deskMatMesh);

  // Wooden Footrest underneath desk (Photo 4 & 5)
  const footrest = new THREE.Group();
  const frTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.42), mats.wood);
  frTop.position.set(-0.04, 0.15, 0.06);
  frTop.rotation.z = -0.22;
  footrest.add(frTop);
  [-0.19, 0.19].forEach((fz) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.024), mats.wood);
    side.position.set(-0.04, 0.11, 0.06 + fz);
    footrest.add(side);
  });
  deskGroup.add(footrest);

  // Small black trash bin under right corner
  const trashBin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.26, 16), mats.matteBlack);
  trashBin.position.set(-0.05, 0.13, -0.50);
  deskGroup.add(trashBin);

  // Bias LED Strip on back edge of desk/column (Shown in AFTER mode!)
  const biasLedBar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.02, 1.05), mats.biasLedGlow);
  biasLedBar.position.set(-0.305, 0.75, 0);
  deskGroup.add(biasLedBar);

  // Under-desk cable management tray (Shown in AFTER mode!)
  const cableTray = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.82), mats.darkMetal);
  cableTray.position.set(-0.20, 0.65, 0);
  deskGroup.add(cableTray);

  // --- 27" External Monitor on Articulated Arm ---
  const monitorGroup = new THREE.Group();
  // Clamp at back of desk
  const armClamp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.08), mats.darkMetal);
  armClamp.position.set(-0.28, 0.75, -0.24);
  monitorGroup.add(armClamp);

  const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 12), mats.darkMetal);
  armPole.position.set(-0.26, 0.96, -0.24);
  monitorGroup.add(armPole);

  const armLink = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.26), mats.darkMetal);
  armLink.position.set(-0.23, 1.15, -0.11);
  monitorGroup.add(armLink);

  // Monitor Panel (27": width 0.61m along Z, height 0.35m)
  const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.365, 0.625), mats.matteBlack);
  monFrame.position.set(-0.18, 1.17, 0);
  monFrame.castShadow = true;
  monitorGroup.add(monFrame);

  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 0.34),
    new THREE.MeshStandardMaterial({
      map: textures.monitorScreen,
      emissiveMap: textures.monitorScreen,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.78,
      roughness: 0.18,
    })
  );
  monScreen.rotation.y = Math.PI / 2;
  monScreen.position.set(-0.167, 1.17, 0);
  monitorGroup.add(monScreen);
  deskGroup.add(monitorGroup);

  // Helper to construct realistic sleek laptops
  function createLaptop(bodyMat, screenTex, widthZ = 0.32, depthX = 0.22) {
    const g = new THREE.Group();
    const base = makeRoundedBox(depthX, 0.013, widthZ, 0.01, bodyMat);
    base.position.set(0, 0, 0);
    g.add(base);

    // Dark keyboard deck
    const kb = new THREE.Mesh(
      new THREE.PlaneGeometry(widthZ * 0.86, depthX * 0.46),
      new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: 0.7 })
    );
    kb.rotation.x = -Math.PI / 2;
    kb.rotation.z = Math.PI / 2;
    kb.position.set(-0.015, 0.018, 0);
    g.add(kb);

    // Trackpad
    const tp = new THREE.Mesh(
      new THREE.PlaneGeometry(widthZ * 0.34, depthX * 0.28),
      new THREE.MeshStandardMaterial({ color: 0x252834, roughness: 0.45 })
    );
    tp.rotation.x = -Math.PI / 2;
    tp.rotation.z = Math.PI / 2;
    tp.position.set(0.062, 0.018, 0);
    g.add(tp);

    // Hinged Display Lid
    const lidPivot = new THREE.Group();
    lidPivot.position.set(-depthX / 2 + 0.008, 0.013, 0);
    lidPivot.rotation.z = 0.30; // comfortable ~107 deg open angle

    const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.007, depthX * 0.96, widthZ), bodyMat);
    lidBack.position.set(0, depthX * 0.48, 0);
    lidBack.castShadow = true;
    lidPivot.add(lidBack);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(widthZ * 0.94, depthX * 0.88),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissiveMap: screenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.16,
      })
    );
    screen.rotation.y = Math.PI / 2;
    screen.position.set(0.0045, depthX * 0.48, 0);
    lidPivot.add(screen);

    g.add(lidPivot);
    return g;
  }

  // Primary MacBook (Midnight / Dark Aluminum)
  const macBookGroup = createLaptop(mats.darkMetal, textures.macScreen, 0.31, 0.22);
  deskGroup.add(macBookGroup);

  // Secondary Laptop (Silver/Grey Windows Laptop) + Optional Elevated Stand (for AFTER!)
  const secondLaptopGroup = new THREE.Group();
  const secondLaptopMesh = createLaptop(mats.silverAluminum, textures.secondLaptopScreen, 0.34, 0.24);
  secondLaptopGroup.add(secondLaptopMesh);

  // Angled Aluminum Laptop Stand (visible in AFTER!)
  const laptopStand = new THREE.Group();
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.24), mats.silverAluminum);
  standBase.position.set(0, 0.004, 0);
  laptopStand.add(standBase);
  const standArm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.095, 0.18), mats.silverAluminum);
  standArm.position.set(-0.02, 0.048, 0);
  standArm.rotation.z = 0.25;
  laptopStand.add(standArm);
  const standPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.26), mats.silverAluminum);
  standPlate.position.set(0, 0.09, 0);
  standPlate.rotation.z = -0.22;
  laptopStand.add(standPlate);
  secondLaptopGroup.add(laptopStand);
  deskGroup.add(secondLaptopGroup);

  // Small Desk Accessories (Mouse, Speaker, Notebook, AirPods, Mug)
  const mouseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), mats.matteBlack);
  mouseMesh.scale.set(1.4, 0.65, 0.9);
  mouseMesh.position.set(0.11, 0.755, -0.26);
  deskGroup.add(mouseMesh);

  const speakerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.085, 16), mats.matteBlack);
  speakerMesh.position.set(-0.14, 0.785, 0.22);
  deskGroup.add(speakerMesh);

  const notebookMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.014, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf4e4a6, roughness: 0.75 })
  );
  notebookMesh.position.set(0.16, 0.75, 0.24);
  notebookMesh.rotation.y = 0.12;
  deskGroup.add(notebookMesh);

  const airpodsMesh = makeRoundedBox(0.045, 0.022, 0.056, 0.01, mats.trimWhite);
  airpodsMesh.position.set(0.18, 0.744, 0.34);
  deskGroup.add(airpodsMesh);

  const mugMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.088, 16), mats.trimWhite);
  mugMesh.position.set(-0.08, 0.784, -0.45);
  deskGroup.add(mugMesh);

  // --- Condenser Mic on Articulated Scissor Boom Arm ---
  const micBoomGroup = new THREE.Group();
  const micClamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.05), mats.darkMetal);
  micClamp.position.set(0, 0, 0);
  micBoomGroup.add(micClamp);

  const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.38, 0.018), mats.darkMetal);
  lowerArm.position.set(0.02, 0.18, 0.07);
  lowerArm.rotation.x = 0.42;
  micBoomGroup.add(lowerArm);

  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.38, 0.016), mats.darkMetal);
  upperArm.position.set(0.10, 0.24, 0.28);
  upperArm.rotation.x = 1.25;
  upperArm.rotation.z = -0.35;
  micBoomGroup.add(upperArm);

  // Gold & Black Condenser Mic Capsule
  const micHead = new THREE.Group();
  micHead.position.set(0.16, 0.14, 0.43);
  micHead.rotation.z = -0.25;
  const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.10, 14), mats.matteBlack);
  micHead.add(micBody);
  const micGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.022, 0.06, 14), mats.goldAccent);
  micGrille.position.y = 0.065;
  micHead.add(micGrille);
  micBoomGroup.add(micHead);
  deskGroup.add(micBoomGroup);

  // --- DEDICATED PHONE CAMERA MOUNT ABOVE MONITOR (THE REDESIGN HERO!) ---
  const phoneMountGroup = new THREE.Group();
  // Vertical slim camera pole clamped behind monitor
  const camPole = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.72, 10), mats.darkMetal);
  camPole.position.set(-0.24, 1.09, 0.02);
  phoneMountGroup.add(camPole);

  const camArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 10), mats.darkMetal);
  camArm.rotation.z = Math.PI / 2;
  camArm.position.set(-0.18, 1.44, 0.02);
  phoneMountGroup.add(camArm);

  // Glowing accent collar ring to help spot the recommended phone mount immediately
  const camBadgeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.004, 10, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffbe5c,
      emissive: new THREE.Color(0xff9d2e),
      emissiveIntensity: 1.5,
    })
  );
  camBadgeRing.rotation.y = Math.PI / 2;
  camBadgeRing.position.set(-0.14, 1.44, 0.02);
  phoneMountGroup.add(camBadgeRing);

  deskGroup.add(phoneMountGroup);

  // Smartphone Object (Moves smoothly between Ring Light center in BEFORE -> Top-of-Monitor Mount in AFTER!)
  const phoneGroup = new THREE.Group();
  const phoneBody = makeRoundedBox(0.010, 0.078, 0.158, 0.012, mats.darkMetal);
  phoneBody.position.set(-0.005, -0.039, 0);
  phoneGroup.add(phoneBody);

  const phoneScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.146, 0.070),
    new THREE.MeshStandardMaterial({
      map: textures.phoneScreen,
      emissiveMap: textures.phoneScreen,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.9,
      roughness: 0.15,
    })
  );
  phoneScreenMesh.rotation.y = Math.PI / 2;
  phoneScreenMesh.position.set(0.006, 0, 0);
  phoneGroup.add(phoneScreenMesh);

  // Camera lens bump on back
  const lensBump = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.028, 0.028), mats.matteBlack);
  lensBump.position.set(-0.008, 0.018, 0.052);
  phoneGroup.add(lensBump);

  // Camera Field-Of-View (FOV) Translucent Frustum Cone attached to the Phone!
  const fovGroup = new THREE.Group();
  const coneLen = 2.6;
  const coneGeo = new THREE.ConeGeometry(1.18, coneLen, 4, 1, true);
  coneGeo.rotateY(Math.PI / 4);
  coneGeo.rotateZ(Math.PI / 2);
  coneGeo.translate(coneLen / 2, 0, 0);
  const fovCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0x3ddc97,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  fovGroup.add(fovCone);

  const fovEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coneGeo),
    new THREE.LineBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.65 })
  );
  fovGroup.add(fovEdges);
  fovGroup.visible = false;
  phoneGroup.add(fovGroup);

  root.add(phoneGroup);
  shadowify(deskGroup);
  root.add(deskGroup);

  // =========================================================================
  // 9. SQUARE LED RING / PANEL LIGHT ON FLOOR TRIPOD (Exact match to Photos 2-5!)
  // =========================================================================
  const ringLightGroup = new THREE.Group();

  // Tripod 3 legs
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.56, 8), mats.darkMetal);
    tLeg.position.set(Math.cos(a) * 0.16, 0.21, Math.sin(a) * 0.16);
    tLeg.rotation.z = -Math.cos(a) * 0.58;
    tLeg.rotation.x = Math.sin(a) * 0.58;
    ringLightGroup.add(tLeg);
  }
  const tripodPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.38, 10), mats.darkMetal);
  tripodPole.position.y = 0.78;
  ringLightGroup.add(tripodPole);

  // Square LED Ring Head (height adjustable via ringHeadGroup.position.y!)
  const ringHeadGroup = new THREE.Group();
  ringHeadGroup.position.y = 1.48;

  // Build rounded square frame with luminous white diffuser clearly offset forward (+X)
  const rw = 0.34;
  const rh = 0.30;
  const thick = 0.036;
  const addBar = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    ringHeadGroup.add(m);
  };
  // Back dark housing
  addBar(0.020, thick, rw, -0.008, rh / 2, 0, mats.darkMetal);
  addBar(0.020, thick, rw, -0.008, -rh / 2, 0, mats.darkMetal);
  addBar(0.020, rh, thick, -0.008, 0, -rw / 2 + thick / 2, mats.darkMetal);
  addBar(0.020, rh, thick, -0.008, 0, rw / 2 - thick / 2, mats.darkMetal);
  // Front glowing white diffuser facing +X
  addBar(0.012, thick * 0.84, rw - 0.008, 0.007, rh / 2, 0, mats.ringLightGlow);
  addBar(0.012, thick * 0.84, rw - 0.008, 0.007, -rh / 2, 0, mats.ringLightGlow);
  addBar(0.012, rh - 0.008, thick * 0.84, 0.007, 0, -rw / 2 + thick / 2, mats.ringLightGlow);
  addBar(0.012, rh - 0.008, thick * 0.84, 0.007, 0, rw / 2 - thick / 2, mats.ringLightGlow);
  // Center horizontal bracket bar inside square ring (exact match to Photos 4 & 5!)
  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, rw - 0.06), mats.darkMetal);
  ringHeadGroup.add(centerBar);
  const centerClamp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.075, 0.034), mats.darkMetal);
  ringHeadGroup.add(centerClamp);

  ringLightGroup.add(ringHeadGroup);
  shadowify(ringLightGroup);
  root.add(ringLightGroup);

  // =========================================================================
  // 10. SMALL SIDE TABLE + ELECTRIC KETTLE + CABLE MANAGEMENT BOX
  // =========================================================================
  const sideTableGroup = new THREE.Group();
  const stTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.022, 0.56),
    new THREE.MeshPhysicalMaterial({ color: 0x262933, roughness: 0.22, metalness: 0.15, clearcoat: 0.4 })
  );
  stTop.position.y = 0.56;
  sideTableGroup.add(stTop);

  const stShelf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.016, 0.52), mats.matteBlack);
  stShelf.position.y = 0.18;
  sideTableGroup.add(stShelf);

  [[-0.18, -0.25], [0.18, -0.25], [-0.18, 0.25], [0.18, 0.25]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8), mats.darkMetal);
    leg.position.set(sx, 0.28, sz);
    sideTableGroup.add(leg);
  });

  // Sleek Matte Black Cable Management Box (Shown on side table in AFTER!)
  const cableBox = makeRoundedBox(0.14, 0.12, 0.28, 0.018, mats.matteBlack);
  cableBox.position.set(-0.08, 0.57, -0.10);
  const cableBoxLid = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.012, 0.285), mats.wood);
  cableBoxLid.position.set(-0.08, 0.695, -0.10);
  const cableBoxGroup = new THREE.Group();
  cableBoxGroup.add(cableBox, cableBoxLid);
  sideTableGroup.add(cableBoxGroup);

  shadowify(sideTableGroup);
  root.add(sideTableGroup);

  // Electric Glass Kettle (Moves from floor under desk in BEFORE -> top of side table in AFTER!)
  const kettleGroup = new THREE.Group();
  const kettleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 16), mats.matteBlack);
  kettleBase.position.y = 0.015;
  kettleGroup.add(kettleBase);
  const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.18, 18), mats.glass);
  kettleBody.position.y = 0.12;
  kettleGroup.add(kettleBody);
  const kettleLid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 16), mats.matteBlack);
  kettleLid.position.y = 0.22;
  kettleGroup.add(kettleLid);
  const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 16, Math.PI), mats.matteBlack);
  kettleHandle.rotation.z = -Math.PI / 2;
  kettleHandle.position.set(0.07, 0.12, 0);
  kettleGroup.add(kettleHandle);
  root.add(kettleGroup);

  // Messy dangling cables (Visible ONLY in BEFORE!)
  const messyCablesGroup = new THREE.Group();
  const cablePaths = [
    [new THREE.Vector3(-2.01, 0.96, 0.96), new THREE.Vector3(-1.86, 0.62, 0.94), new THREE.Vector3(-1.62, 0.72, 0.78)],
    [new THREE.Vector3(-2.01, 0.92, 0.96), new THREE.Vector3(-1.90, 0.35, 1.02), new THREE.Vector3(-1.55, 0.12, 0.98)],
    [new THREE.Vector3(-1.72, 0.72, 0.55), new THREE.Vector3(-1.76, 0.42, 0.25), new THREE.Vector3(-1.74, 0.16, -0.15)],
  ];
  cablePaths.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.0055, 6, false), mats.matteBlack);
    messyCablesGroup.add(wire);
  });
  root.add(messyCablesGroup);

  // Clean single routed cable sleeve (Visible ONLY in AFTER!)
  const cleanCableGroup = new THREE.Group();
  const cleanCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.76, 0.65, 0.62),
    new THREE.Vector3(-1.82, 0.65, 0.88),
    new THREE.Vector3(-1.86, 0.66, 1.12),
    new THREE.Vector3(-2.01, 0.93, 0.96),
  ]);
  const cleanSleeve = new THREE.Mesh(new THREE.TubeGeometry(cleanCurve, 18, 0.009, 8, false), mats.darkMetal);
  cleanCableGroup.add(cleanSleeve);
  root.add(cleanCableGroup);

  // =========================================================================
  // 11. ERGONOMIC BLACK MESH OFFICE CHAIR (Chrome 5-Star Base + Headrest)
  // =========================================================================
  const officeChairGroup = new THREE.Group();

  // 5-star chrome caster base
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.022, 0.026), mats.chrome);
    arm.position.set(Math.cos(a) * 0.15, 0.065, Math.sin(a) * 0.15);
    arm.rotation.y = -a;
    officeChairGroup.add(arm);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.026, 12), mats.matteBlack);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.29, 0.025, Math.sin(a) * 0.29);
    officeChairGroup.add(wheel);
  }
  const gasLift = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.38, 14), mats.chrome);
  gasLift.position.y = 0.25;
  officeChairGroup.add(gasLift);

  // Seat cushion
  const chairSeat = makeRoundedBox(0.48, 0.075, 0.48, 0.06, mats.matteBlack);
  chairSeat.position.set(0, 0.43, 0);
  officeChairGroup.add(chairSeat);

  // Mesh Backrest Frame
  const meshBackMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    roughness: 0.85,
    transparent: true,
    opacity: 0.86,
  });
  const backPanel = makeRoundedBox(0.04, 0.52, 0.44, 0.04, meshBackMat);
  backPanel.position.set(0.22, 0.50, 0);
  backPanel.rotation.z = -0.14;
  officeChairGroup.add(backPanel);

  // Headrest
  const headPost = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.05), mats.darkMetal);
  headPost.position.set(0.28, 1.05, 0);
  officeChairGroup.add(headPost);
  const headrest = makeRoundedBox(0.06, 0.13, 0.26, 0.03, mats.matteBlack);
  headrest.position.set(0.25, 1.10, 0);
  officeChairGroup.add(headrest);

  // Armrests
  [-0.25, 0.25].forEach((az) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.20, 0.03), mats.darkMetal);
    post.position.set(0.02, 0.56, az);
    officeChairGroup.add(post);
    const pad = makeRoundedBox(0.26, 0.028, 0.075, 0.02, mats.matteBlack);
    pad.position.set(-0.02, 0.66, az);
    officeChairGroup.add(pad);
  });

  shadowify(officeChairGroup);
  root.add(officeChairGroup);

  // =========================================================================
  // 12. WALL FAN & STANDING PEDESTAL FAN ("FRESH")
  // =========================================================================
  function createFanHead() {
    const g = new THREE.Group();
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.010, 8, 28), mats.darkMetal);
    cage.rotation.y = Math.PI / 2;
    g.add(cage);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), mats.darkMetal);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.16, 0.065), mats.matteBlack);
      const a = (i * Math.PI * 2) / 3;
      blade.position.set(0.01, Math.cos(a) * 0.09, Math.sin(a) * 0.09);
      blade.rotation.x = a;
      g.add(blade);
    }
    return g;
  }

  // Wall-mounted fan (high on front-left recessed wall)
  const wallFan = createFanHead();
  wallFan.position.set(-1.90, 2.18, 1.38);
  wallFan.rotation.z = -0.25;
  root.add(wallFan);

  // Standing pedestal fan
  const standFanGroup = new THREE.Group();
  const fanBase = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.016, 10, 24), mats.darkMetal);
  fanBase.rotation.x = Math.PI / 2;
  fanBase.position.y = 0.016;
  standFanGroup.add(fanBase);
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.18, 10), mats.darkMetal);
  fanPole.position.y = 0.60;
  standFanGroup.add(fanPole);
  const fanHead = createFanHead();
  fanHead.position.y = 1.24;
  standFanGroup.add(fanHead);
  shadowify(standFanGroup);
  root.add(standFanGroup);

  // =========================================================================
  // EXPOSE ANIMATABLE STATE HANDLES FOR BEFORE / AFTER TRANSITIONS
  // =========================================================================
  return {
    root,
    mats,
    parts: {
      deskGroup,
      monitorGroup,
      macBookGroup,
      secondLaptopGroup,
      secondLaptopMesh,
      laptopStand,
      micBoomGroup,
      phoneMountGroup,
      phoneGroup,
      fovGroup,
      ringLightGroup,
      ringHeadGroup,
      eggChairGroup,
      treeGroup,
      rgbBarGroup,
      sideTableGroup,
      cableBoxGroup,
      kettleGroup,
      messyCablesGroup,
      cleanCableGroup,
      sofaBeforeClutter,
      sofaAfterTidy,
      officeChairGroup,
      standFanGroup,
      biasLedBar,
      cableTray,
      eggLedMesh,
    },
  };
};
