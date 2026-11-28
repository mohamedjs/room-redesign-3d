/**
 * Main Three.js Application Controller
 * Handles Renderer, Studio PBR Environment, Lighting, Smooth Before/After Animation,
 * Camera Presets, Phone POV Viewfinder, Camera FOV Cone, and Arabic Interactive Hotspots.
 */
window.initRoomStudio = function initRoomStudio(THREE, OrbitControls, RoomEnvironment) {
  const container = document.getElementById('canvas-container');

  // 1. Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // 2. Scene & Studio PMREM Environment (makes chrome, tiles, glass & satin pop!)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0f1a);
  scene.fog = new THREE.FogExp2(0x0c0f1a, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;

  // 3. Camera & OrbitControls
  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.08, 45);
  camera.position.set(1.95, 2.35, 3.65);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 0.65;
  controls.maxDistance = 9.5;
  controls.target.set(-0.18, 0.92, -0.10);

  // 4. Build Textures & Detailed Room Models
  const textures = window.createRoomTextures(THREE);
  const room = window.createRoomModels(THREE, textures);
  scene.add(room.root);
  const P = room.parts;

  // 5. Layered Studio Lighting
  const hemiLight = new THREE.HemisphereLight(0xd2dcff, 0x262030, 0.58);
  scene.add(hemiLight);

  const ceilingKey = new THREE.DirectionalLight(0xf6f3ff, 0.55);
  ceilingKey.position.set(1.8, 4.4, 2.2);
  ceilingKey.castShadow = true;
  ceilingKey.shadow.mapSize.set(2048, 2048);
  ceilingKey.shadow.camera.near = 0.5;
  ceilingKey.shadow.camera.far = 12;
  ceilingKey.shadow.camera.left = -3.4;
  ceilingKey.shadow.camera.right = 3.4;
  ceilingKey.shadow.camera.top = 3.4;
  ceilingKey.shadow.camera.bottom = -3.4;
  ceilingKey.shadow.bias = -0.0005;
  ceilingKey.shadow.normalBias = 0.02;
  scene.add(ceilingKey);

  // Optional Daylight Fill (Toggleable)
  const daylight = new THREE.DirectionalLight(0xfffaf0, 1.35);
  daylight.position.set(-0.4, 3.2, -3.5);
  daylight.visible = false;
  scene.add(daylight);

  // Two Warm Circular Wall Sconces (Right Sofa Wall)
  const sconceLight1 = new THREE.PointLight(0xffb44c, 2.3, 4.8, 1.5);
  sconceLight1.position.set(1.84, 1.88, -0.45);
  scene.add(sconceLight1);

  const sconceLight2 = new THREE.PointLight(0xffb44c, 2.3, 4.8, 1.5);
  sconceLight2.position.set(1.84, 1.88, 1.15);
  scene.add(sconceLight2);

  // Blue / Violet RGB Corner Ambient Lights (Matching the real photos!)
  const rgbLightMain = new THREE.PointLight(0x4b40ff, 4.4, 5.6, 1.4);
  rgbLightMain.position.set(1.55, 1.25, -1.85);
  scene.add(rgbLightMain);

  const rgbCurtainWash = new THREE.PointLight(0x6b35ff, 2.8, 4.6, 1.5);
  rgbCurtainWash.position.set(-0.65, 1.65, -1.75);
  scene.add(rgbCurtainWash);

  // Square LED Ring Key Light SpotLight
  const ringSpot = new THREE.SpotLight(0xfff7ed, 3.8, 4.6, Math.PI / 3.1, 0.65, 1.35);
  ringSpot.position.set(-1.32, 1.66, 1.34);
  ringSpot.castShadow = true;
  ringSpot.shadow.mapSize.set(1024, 1024);
  ringSpot.shadow.bias = -0.0006;
  const ringSpotTarget = new THREE.Object3D();
  ringSpotTarget.position.set(-0.76, 1.18, 0.25);
  scene.add(ringSpotTarget);
  ringSpot.target = ringSpotTarget;
  scene.add(ringSpot);

  // Subtle Column Bias LED Backlight (Behind Monitor in AFTER mode!)
  const biasLight = new THREE.PointLight(0x8c6cff, 1.25, 2.2, 1.7);
  biasLight.position.set(-1.68, 1.12, 0.25);
  scene.add(biasLight);

  // =========================================================================
  // 6. BEFORE vs AFTER LAYOUT DEFINITIONS
  // =========================================================================
  const LAYOUTS = {
    before: {
      deskPos: new THREE.Vector3(-1.49, 0, 0.34),
      macPos: new THREE.Vector3(0.06, 0.744, -0.05),
      secondPos: new THREE.Vector3(0.06, 0.744, 0.41),
      secondRotY: -0.22,
      secondLiftY: 0,
      secondTiltZ: 0,
      micPos: new THREE.Vector3(0.28, 0.74, -0.56),
      micRotY: -0.22,
      phonePos: new THREE.Vector3(-1.26, 1.24, 1.07),
      phoneRot: new THREE.Euler(0, 0.96, -0.04),
      ringPos: new THREE.Vector3(-1.28, 0, 1.08),
      ringRotY: 0.96,
      ringHeadY: 1.24,
      ringHeadTiltZ: 0,
      eggPos: new THREE.Vector3(-1.38, 0, -1.42),
      eggRotY: 0.68,
      treePos: new THREE.Vector3(1.74, 0, -1.94),
      rgbBarPos: new THREE.Vector3(-1.82, 0, -1.86),
      rgbLightPos: new THREE.Vector3(-1.48, 1.35, -1.78),
      sideTablePos: new THREE.Vector3(1.06, 0, -1.86),
      kettlePos: new THREE.Vector3(-1.76, 0, 1.02),
      chairPos: new THREE.Vector3(-0.62, 0, -0.06),
      chairRotY: -0.34,
      fanPos: new THREE.Vector3(-1.66, 0, 1.56),
      fanRotY: 0.35,
    },
    after: {
      deskPos: new THREE.Vector3(-1.49, 0, 0.25),
      macPos: new THREE.Vector3(0.06, 0.744, -0.02),
      secondPos: new THREE.Vector3(-0.02, 0.744, 0.41),
      secondRotY: -0.38,
      secondLiftY: 0.098,
      secondTiltZ: -0.22,
      micPos: new THREE.Vector3(-0.26, 0.74, -0.58),
      micRotY: 0.32,
      phonePos: new THREE.Vector3(-1.60, 1.44, 0.27),
      phoneRot: new THREE.Euler(0, 0.14, -0.09),
      ringPos: new THREE.Vector3(-1.38, 0, 1.36),
      ringRotY: 1.04,
      ringHeadY: 1.66,
      ringHeadTiltZ: -0.18,
      eggPos: new THREE.Vector3(1.16, 0, -1.42),
      eggRotY: -0.65,
      treePos: new THREE.Vector3(1.76, 0, -1.92),
      rgbBarPos: new THREE.Vector3(1.82, 0, -2.06),
      rgbLightPos: new THREE.Vector3(1.55, 1.25, -1.85),
      sideTablePos: new THREE.Vector3(-1.82, 0, 1.25),
      kettlePos: new THREE.Vector3(-1.76, 0.572, 1.38),
      chairPos: new THREE.Vector3(-0.76, 0, 0.25),
      chairRotY: 0.04,
      fanPos: new THREE.Vector3(-1.76, 0, 1.98),
      fanRotY: 0.45,
    },
  };

  let currentMode = 'after';
  let activeCamPreset = 'overview';
  let showHotspots = true;
  let activeHotspotId = null;

  // Immediate snap on initial load
  function applyModeInstant(mode) {
    const s = LAYOUTS[mode];
    P.deskGroup.position.copy(s.deskPos);
    P.macBookGroup.position.copy(s.macPos);
    P.secondLaptopGroup.position.copy(s.secondPos);
    P.secondLaptopGroup.rotation.y = s.secondRotY;
    P.secondLaptopMesh.position.y = s.secondLiftY;
    P.secondLaptopMesh.rotation.z = s.secondTiltZ;
    P.micBoomGroup.position.copy(s.micPos);
    P.micBoomGroup.rotation.y = s.micRotY;
    P.phoneGroup.position.copy(s.phonePos);
    P.phoneGroup.rotation.copy(s.phoneRot);
    P.ringLightGroup.position.copy(s.ringPos);
    P.ringLightGroup.rotation.y = s.ringRotY;
    P.ringHeadGroup.position.y = s.ringHeadY;
    P.ringHeadGroup.rotation.z = s.ringHeadTiltZ;
    P.eggChairGroup.position.copy(s.eggPos);
    P.eggChairGroup.rotation.y = s.eggRotY;
    P.treeGroup.position.copy(s.treePos);
    P.rgbBarGroup.position.copy(s.rgbBarPos);
    rgbLightMain.position.copy(s.rgbLightPos);
    P.sideTableGroup.position.copy(s.sideTablePos);
    P.kettleGroup.position.copy(s.kettlePos);
    P.officeChairGroup.position.copy(s.chairPos);
    P.officeChairGroup.rotation.y = s.chairRotY;
    P.standFanGroup.position.copy(s.fanPos);
    P.standFanGroup.rotation.y = s.fanRotY;
    updateModeVisibilities(mode);
  }

  function updateModeVisibilities(mode) {
    const isAfter = mode === 'after';
    P.laptopStand.visible = isAfter;
    P.phoneMountGroup.visible = isAfter;
    P.cableBoxGroup.visible = isAfter;
    P.cleanCableGroup.visible = isAfter;
    P.cableTray.visible = isAfter;
    P.biasLedBar.visible = isAfter && document.getElementById('toggle-bias').checked;
    biasLight.visible = isAfter && document.getElementById('toggle-bias').checked;
    P.sofaAfterTidy.visible = isAfter;

    P.messyCablesGroup.visible = !isAfter;
    P.sofaBeforeClutter.visible = !isAfter;
  }

  // Smooth per-frame morph toward currentMode target
  function lerpLayout(dt) {
    const s = LAYOUTS[currentMode];
    const k = 1 - Math.exp(-dt * 6.5);

    P.deskGroup.position.lerp(s.deskPos, k);
    P.macBookGroup.position.lerp(s.macPos, k);
    P.secondLaptopGroup.position.lerp(s.secondPos, k);
    P.secondLaptopGroup.rotation.y = THREE.MathUtils.lerp(P.secondLaptopGroup.rotation.y, s.secondRotY, k);
    P.secondLaptopMesh.position.y = THREE.MathUtils.lerp(P.secondLaptopMesh.position.y, s.secondLiftY, k);
    P.secondLaptopMesh.rotation.z = THREE.MathUtils.lerp(P.secondLaptopMesh.rotation.z, s.secondTiltZ, k);

    P.micBoomGroup.position.lerp(s.micPos, k);
    P.micBoomGroup.rotation.y = THREE.MathUtils.lerp(P.micBoomGroup.rotation.y, s.micRotY, k);

    P.phoneGroup.position.lerp(s.phonePos, k);
    P.phoneGroup.rotation.x = THREE.MathUtils.lerp(P.phoneGroup.rotation.x, s.phoneRot.x, k);
    P.phoneGroup.rotation.y = THREE.MathUtils.lerp(P.phoneGroup.rotation.y, s.phoneRot.y, k);
    P.phoneGroup.rotation.z = THREE.MathUtils.lerp(P.phoneGroup.rotation.z, s.phoneRot.z, k);

    P.ringLightGroup.position.lerp(s.ringPos, k);
    P.ringLightGroup.rotation.y = THREE.MathUtils.lerp(P.ringLightGroup.rotation.y, s.ringRotY, k);
    P.ringHeadGroup.position.y = THREE.MathUtils.lerp(P.ringHeadGroup.position.y, s.ringHeadY, k);
    P.ringHeadGroup.rotation.z = THREE.MathUtils.lerp(P.ringHeadGroup.rotation.z, s.ringHeadTiltZ, k);

    // Keep ring spot light locked to ring light head
    ringSpot.position.set(
      P.ringLightGroup.position.x + 0.05,
      P.ringHeadGroup.position.y,
      P.ringLightGroup.position.z - 0.03
    );

    P.eggChairGroup.position.lerp(s.eggPos, k);
    P.eggChairGroup.rotation.y = THREE.MathUtils.lerp(P.eggChairGroup.rotation.y, s.eggRotY, k);
    P.treeGroup.position.lerp(s.treePos, k);
    P.rgbBarGroup.position.lerp(s.rgbBarPos, k);
    rgbLightMain.position.lerp(s.rgbLightPos, k);

    P.sideTableGroup.position.lerp(s.sideTablePos, k);
    P.kettleGroup.position.lerp(s.kettlePos, k);
    P.officeChairGroup.position.lerp(s.chairPos, k);
    P.officeChairGroup.rotation.y = THREE.MathUtils.lerp(P.officeChairGroup.rotation.y, s.chairRotY, k);
    P.standFanGroup.position.lerp(s.fanPos, k);
    P.standFanGroup.rotation.y = THREE.MathUtils.lerp(P.standFanGroup.rotation.y, s.fanRotY, k);
  }

  // =========================================================================
  // 7. CAMERA PRESETS & SMOOTH TRANSITION CONTROLLER
  // =========================================================================
  let camAnim = null;

  function getCameraPreset(name) {
    if (name === 'phone_pov') {
      if (currentMode === 'after') {
        return {
          pos: new THREE.Vector3(-1.52, 1.44, 0.27),
          target: new THREE.Vector3(1.65, 1.12, -0.22),
          fov: 54,
        };
      }
      return {
        pos: new THREE.Vector3(-1.20, 1.24, 1.04),
        target: new THREE.Vector3(1.45, 1.05, -0.45),
        fov: 54,
      };
    }

    const presets = {
      overview: {
        pos: new THREE.Vector3(1.95, 2.35, 3.65),
        target: new THREE.Vector3(-0.18, 0.92, -0.10),
        fov: 44,
      },
      desk_column: {
        pos: new THREE.Vector3(0.45, 1.56, 1.65),
        target: new THREE.Vector3(-1.52, 1.02, 0.36),
        fov: 42,
      },
      lighting: {
        pos: new THREE.Vector3(-0.22, 2.28, 2.95),
        target: new THREE.Vector3(-0.78, 1.05, 0.12),
        fov: 46,
      },
      top: {
        pos: new THREE.Vector3(0.0, 5.85, 0.28),
        target: new THREE.Vector3(0.0, 0.0, -0.05),
        fov: 42,
      },
    };
    return presets[name] || presets.overview;
  }

  function transitionToCamera(presetName) {
    activeCamPreset = presetName;
    const targetPreset = getCameraPreset(presetName);

    camAnim = {
      startPos: camera.position.clone(),
      endPos: targetPreset.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: targetPreset.target.clone(),
      startFov: camera.fov,
      endFov: targetPreset.fov,
      t: 0,
      duration: 0.85,
    };

    // Update UI buttons
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === presetName);
    });

    // Show REC viewfinder overlay only in Phone POV
    const vf = document.getElementById('camera-overlay');
    vf.classList.toggle('visible', presetName === 'phone_pov');

    // In Phone POV, hide the phone mesh slightly so lens doesn't clip near plane
    P.phoneGroup.visible = presetName !== 'phone_pov';
  }

  // Cancel scripted camera motion if user manually drags/zooms
  controls.addEventListener('start', () => {
    camAnim = null;
    if (activeCamPreset === 'phone_pov') {
      document.getElementById('camera-overlay').classList.remove('visible');
      P.phoneGroup.visible = true;
    }
  });

  // =========================================================================
  // 8. INTERACTIVE 3D HOTSPOTS (ARABIC REDESIGN GUIDE)
  // =========================================================================
  const HOTSPOTS = [
    {
      id: 'phone',
      num: '1',
      tag: 'أهم تعديل للتصوير',
      title: 'أفضل مكان للتليفون (فوق الشاشة مباشرة)',
      posAfter: new THREE.Vector3(-1.58, 1.56, 0.27),
      posBefore: new THREE.Vector3(-1.26, 1.42, 1.08),
      camPos: new THREE.Vector3(-0.10, 1.52, 1.15),
      camTarget: new THREE.Vector3(-1.58, 1.36, 0.27),
      text: 'افصل التليفون عن الرينج لايت! ثبته بحامل مكتبي (Desk Clamp Arm) في المنتصف فوق حافة الشاشة الـ 27 بوصة على مستوى العين وبميل خفيف لتحت. كده هتبص طبيعي للابتوبين والشاشة وإنت بتصور، واللقطة بتطلعك في النص وخلفك 3 متر عمق (الركنة + الأبليك الدافئ + الشجرة والستارة).',
    },
    {
      id: 'column',
      num: '2',
      tag: 'العمود البارز وراء الشاشة',
      title: 'استغلال العمود البارز لصالح التصميم',
      posAfter: new THREE.Vector3(-1.80, 1.85, 0.25),
      posBefore: new THREE.Vector3(-1.80, 1.85, 0.25),
      camPos: new THREE.Vector3(0.42, 1.60, 1.45),
      camTarget: new THREE.Vector3(-1.68, 1.25, 0.25),
      text: 'سنتر المكتب بالظبط على وش العمود البارز (عرضه ~120 سم) بدل ما يكون مرحّل لجنب. الميزة الذهبية هنا إن التجويفين اللي يمين وشمال العمود (بعمق ~24 سم) بيتحولوا لمناطق مخفية: الشمال لإخفاء المشترك والسلوك وترابيزة الكاتل، واليمين مساحة مفتوحة لذراع المايك والشاشة، ومع شريط LED خفيف ورا الشاشة العمود هيبان كأنه ديكور مقصود!',
    },
    {
      id: 'ringlight',
      num: '3',
      tag: 'إضاءة استوديو احترافية',
      title: 'الرينج لايت المربع بزاوية 45° (Rembrandt)',
      posAfter: new THREE.Vector3(-1.38, 1.82, 1.36),
      posBefore: new THREE.Vector3(-1.28, 1.44, 1.08),
      camPos: new THREE.Vector3(0.55, 1.75, 2.25),
      camTarget: new THREE.Vector3(-1.35, 1.42, 1.15),
      text: 'ارفع الرينج لايت المربع لأعلى مستوى فوق العين بـ 30-40 سم وحطه في التجويف الشمال بزاوية 45° ناحية وشك. ده بيديك إضاءة سينمائية ناعمة بدون لمعة مزعجة على شاشة اللابتوب أو النظارة، وكمان بيفضي الممر واللابتوب الشمال تماماً.',
    },
    {
      id: 'laptops',
      num: '4',
      tag: 'راحة الشغل واللابتوبين',
      title: 'تنظيم اللابتوبين + الشاشة + ذراع المايك',
      posAfter: new THREE.Vector3(-1.46, 0.96, 0.56),
      posBefore: new THREE.Vector3(-1.46, 0.96, 0.68),
      camPos: new THREE.Vector3(-0.08, 1.42, 1.28),
      camTarget: new THREE.Vector3(-1.48, 0.92, 0.25),
      text: 'الماك بوك الأساسي في النص تحت الشاشة مباشرة للاستخدام الرئيسي، واللابتوب التاني على ستاند مائل (Laptop Stand) على الشمال لتوفير 35% من عمق المكتب ورفع شاشته لمستوى مريح للعين. وانقل تثبيت ذراع المايك لآخر المكتب من اليمين عشان ييجي من تحت مستوى الشاشة بدون ما يغطي على اللابتوب.',
    },
    {
      id: 'cables',
      num: '5',
      tag: 'إخفاء الفوضى والسلوك',
      title: 'ركن القهوة والكهرباء في التجويف الشمال',
      posAfter: new THREE.Vector3(-1.82, 0.78, 1.25),
      posBefore: new THREE.Vector3(-1.82, 0.55, 1.02),
      camPos: new THREE.Vector3(-0.15, 1.28, 2.20),
      camTarget: new THREE.Vector3(-1.80, 0.65, 1.22),
      text: 'انقل الترابيزة الصغيرة من جنب الستارة وحطها في التجويف اللي شمال العمود تحت المشترك مباشرة! حط فوقها صندوق إخفاء السلوك (Cable Box) والكاتل والمجات، مع حامل سلوك تحت المكتب (Cable Tray) — بكده الأرضية تحت المكتب تفضل فاضية ونظيفة 100%.',
    },
    {
      id: 'background',
      num: '6',
      tag: 'خلفية الفيديو السينمائية',
      title: 'نقل المرجيحة + تنسيق الشجرة والأبليك',
      posAfter: new THREE.Vector3(1.18, 1.38, -1.42),
      posBefore: new THREE.Vector3(-1.38, 1.42, -1.42),
      camPos: new THREE.Vector3(-0.85, 1.65, 1.45),
      camTarget: new THREE.Vector3(1.25, 1.15, -1.15),
      text: 'انقل كرسي المرجيحة من ورا المكتب لزاوية الشباك اليمين جنب الركنة والشجرة البيضاء! بكده فكّيت الزحمة اللي كانت خانقة المكتب والستارة، وفي نفس الوقت كسبت خلفية يوتيوب خرافية: المرجيحة بالليد الأزرق + الشجرة المنورة بـ RGB + الركنة المرتبة + الأبليك الدافئ (تباين ألوان أزرق × ذهبي سينمائي!).',
    },
  ];

  const hotspotsLayer = document.getElementById('hotspots-layer');
  const hotspotEls = [];

  HOTSPOTS.forEach((hs) => {
    const btn = document.createElement('button');
    btn.className = 'hotspot-pin';
    btn.innerHTML = `${hs.num}<span class="hotspot-label">${hs.title}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openHotspot(hs.id, true);
    });
    hotspotsLayer.appendChild(btn);
    hotspotEls.push({ hs, btn });
  });

  // Populate quick-guide list in side panel
  const guideList = document.getElementById('guide-list');
  HOTSPOTS.forEach((hs) => {
    const item = document.createElement('button');
    item.className = 'guide-item';
    item.dataset.id = hs.id;
    item.innerHTML = `
      <div class="guide-item-head">
        <span class="guide-num">${hs.num}</span>
        <span>${hs.title}</span>
      </div>
      <p>${hs.tag}</p>
    `;
    item.addEventListener('click', () => openHotspot(hs.id, true));
    guideList.appendChild(item);
  });

  function openHotspot(id, focusCamera = false) {
    const hs = HOTSPOTS.find((h) => h.id === id);
    if (!hs) return;
    activeHotspotId = id;

    document.getElementById('info-tag').textContent = hs.tag;
    document.getElementById('info-title').textContent = hs.title;
    document.getElementById('info-body').textContent = hs.text;
    document.getElementById('info-drawer').classList.remove('hidden');

    hotspotEls.forEach(({ hs: h, btn }) => btn.classList.toggle('active', h.id === id));
    document.querySelectorAll('.guide-item').forEach((el) => el.classList.toggle('active', el.dataset.id === id));

    if (focusCamera) {
      document.getElementById('camera-overlay').classList.remove('visible');
      P.phoneGroup.visible = true;
      activeCamPreset = 'custom';
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      camAnim = {
        startPos: camera.position.clone(),
        endPos: hs.camPos.clone(),
        startTarget: controls.target.clone(),
        endTarget: hs.camTarget.clone(),
        startFov: camera.fov,
        endFov: 42,
        t: 0,
        duration: 0.8,
      };
    }
  }

  document.getElementById('info-close').addEventListener('click', () => {
    document.getElementById('info-drawer').classList.add('hidden');
    activeHotspotId = null;
    hotspotEls.forEach(({ btn }) => btn.classList.remove('active'));
    document.querySelectorAll('.guide-item').forEach((el) => el.classList.remove('active'));
  });

  function updateHotspotPositions() {
    const hideAll = !showHotspots || activeCamPreset === 'phone_pov';
    hotspotsLayer.style.display = hideAll ? 'none' : 'block';
    if (hideAll) return;

    const v = new THREE.Vector3();
    hotspotEls.forEach(({ hs, btn }) => {
      const worldPos = currentMode === 'after' ? hs.posAfter : hs.posBefore;
      v.copy(worldPos).project(camera);
      if (v.z > 1) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }
      const x = (v.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
      btn.style.left = `${x}px`;
      btn.style.top = `${y}px`;
      btn.style.opacity = '1';
      btn.style.pointerEvents = 'auto';
    });
  }

  // =========================================================================
  // 9. UI EVENT BINDINGS
  // =========================================================================
  // Mode Switcher (Before / After)
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentMode = btn.dataset.mode;
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      updateModeVisibilities(currentMode);
      // If currently in Phone POV, smoothly adapt to the new phone position!
      if (activeCamPreset === 'phone_pov') {
        transitionToCamera('phone_pov');
      }
    });
  });

  // Camera Preset Buttons
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => transitionToCamera(btn.dataset.cam));
  });

  // Viewfinder Aspect Ratio (16:9 YouTube vs 9:16 Reels/TikTok)
  document.querySelectorAll('.vf-ratio-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.vf-ratio-btn').forEach((b) => b.classList.toggle('active', b === btn));
      const frame = document.getElementById('vf-frame');
      frame.classList.toggle('vertical', btn.dataset.ratio === '9:16');
    });
  });

  // Lighting Toggles
  document.getElementById('toggle-ring').addEventListener('change', (e) => {
    ringSpot.visible = e.target.checked;
    room.mats.ringLightGlow.emissiveIntensity = e.target.checked ? 3.2 : 0.08;
  });

  document.getElementById('toggle-sconces').addEventListener('change', (e) => {
    sconceLight1.visible = e.target.checked;
    sconceLight2.visible = e.target.checked;
    room.mats.sconceGlow.emissiveIntensity = e.target.checked ? 2.6 : 0.05;
  });

  document.getElementById('toggle-rgb').addEventListener('change', (e) => {
    rgbLightMain.visible = e.target.checked;
    rgbCurtainWash.visible = e.target.checked;
    room.mats.rgbGlow.emissiveIntensity = e.target.checked ? 3.4 : 0.08;
  });

  document.getElementById('toggle-bias').addEventListener('change', (e) => {
    const on = e.target.checked && currentMode === 'after';
    biasLight.visible = on;
    P.biasLedBar.visible = on;
  });

  document.getElementById('toggle-daylight').addEventListener('change', (e) => {
    daylight.visible = e.target.checked;
    hemiLight.intensity = e.target.checked ? 1.05 : 0.58;
    ceilingKey.intensity = e.target.checked ? 0.95 : 0.55;
  });

  // Camera FOV Cone Toggle
  document.getElementById('toggle-fov').addEventListener('change', (e) => {
    P.fovGroup.visible = e.target.checked;
  });

  // Hotspots Toggle Button
  const hotspotsBtn = document.getElementById('btn-hotspots');
  hotspotsBtn.addEventListener('click', () => {
    showHotspots = !showHotspots;
    hotspotsBtn.classList.toggle('active', showHotspots);
  });

  // Collapse Side Panel Button
  const panelToggleBtn = document.getElementById('btn-toggle-panel');
  const sidePanel = document.getElementById('side-panel');
  panelToggleBtn.addEventListener('click', () => {
    const collapsed = sidePanel.classList.toggle('collapsed');
    panelToggleBtn.classList.toggle('active', !collapsed);
  });

  // Handle Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Initialize into redesigned AFTER state
  applyModeInstant('after');

  // Hide loading overlay smoothly
  requestAnimationFrame(() => {
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('hidden');
    }, 280);
  });

  // =========================================================================
  // 10. ANIMATION LOOP
  // =========================================================================
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    // Morph furniture smoothly between Before & After
    lerpLayout(dt);

    // Smooth camera preset transition
    if (camAnim) {
      camAnim.t += dt / camAnim.duration;
      const u = Math.min(camAnim.t, 1);
      // Cubic ease in-out
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      camera.fov = THREE.MathUtils.lerp(camAnim.startFov, camAnim.endFov, ease);
      camera.updateProjectionMatrix();

      if (u >= 1) camAnim = null;
    }

    controls.update();
    updateHotspotPositions();
    renderer.render(scene, camera);
  }

  animate();
};
