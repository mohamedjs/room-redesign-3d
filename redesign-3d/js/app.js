/**
 * Blender GLB-Powered Three.js Interactive 3D Room Studio
 * - Exact Original Room Layout by default (الكنبة -> الشجرة -> الترابيزة، والمكتب -> عش العصفور بالليد الأزرق، وستاند الرينج لايت، بدون مروحة)
 * - Free Drag & Rotate on Floor for: عش العصفور (with Blue LED), الشجرة, الترابيزة, ستاند الرينج لايت (with real Spotlight!)
 * - 4 Switchable Wall/Room Styles + Before/After Preset Comparison + Phone POV
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const container = document.getElementById('canvas-container');
const loaderText = document.querySelector('.loader-text');

// 1. Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// 2. Scene & Studio Environment
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090b14);
scene.fog = new THREE.FogExp2(0x090b14, 0.026);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;

// 3. Camera & OrbitControls
const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.06, 45);
camera.position.set(1.85, 2.35, 3.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 0.6;
controls.maxDistance = 9.5;
controls.target.set(-0.10, 0.92, -0.10);

// 4. Post-Processing Bloom
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.55, 1.12);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// 5. Real-Time Studio Lights
const hemiLight = new THREE.HemisphereLight(0xb8c6ff, 0x1c1726, 0.42);
scene.add(hemiLight);

const ceilingKey = new THREE.DirectionalLight(0xf2f4ff, 0.42);
ceilingKey.position.set(1.6, 4.4, 2.2);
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

const daylight = new THREE.DirectionalLight(0xfff9ee, 1.45);
daylight.position.set(-0.4, 3.2, -3.5);
daylight.visible = false;
scene.add(daylight);

// Two Warm Golden Sconces (Sofa Wall)
const sconceLight1 = new THREE.PointLight(0xff9f38, 2.6, 4.8, 1.5);
sconceLight1.position.set(1.86, 1.88, -0.42);
const sconceLight2 = new THREE.PointLight(0xff9f38, 2.6, 4.8, 1.5);
sconceLight2.position.set(1.86, 1.88, 1.16);
scene.add(sconceLight1, sconceLight2);

// Vivid Electric Blue LED Light attached dynamically to عش العصفور (moves WITH it!)
const eggBlueLight = new THREE.PointLight(0x1a56ff, 5.4, 5.4, 1.35);
eggBlueLight.position.set(-1.35, 1.22, -1.30);
scene.add(eggBlueLight);

const cornerBlueLight = new THREE.PointLight(0x2840ff, 3.4, 5.0, 1.45);
cornerBlueLight.position.set(1.58, 1.12, -1.78);
const curtainBlueWash = new THREE.PointLight(0x1f48ff, 3.0, 5.2, 1.4);
curtainBlueWash.position.set(-0.30, 1.48, -1.55);
scene.add(cornerBlueLight, curtainBlueWash);

// Square LED Ring Light Spot (follows RingLight_Root live!)
const ringSpot = new THREE.SpotLight(0xfff5e8, 4.4, 5.2, Math.PI / 2.6, 0.68, 1.3);
ringSpot.position.set(-1.24, 1.28, 1.10);
ringSpot.castShadow = true;
ringSpot.shadow.mapSize.set(1024, 1024);
ringSpot.shadow.bias = -0.0006;
const ringTarget = new THREE.Object3D();
ringTarget.position.set(-0.76, 1.05, 0.25);
scene.add(ringTarget);
ringSpot.target = ringTarget;
scene.add(ringSpot);

// Column Bias + Shelf + Gallery Washes
const biasLight = new THREE.PointLight(0x4f78ff, 1.6, 2.5, 1.6);
biasLight.position.set(-1.66, 1.08, 0.25);
const shelfWashLight = new THREE.PointLight(0xffb85c, 2.0, 2.4, 1.6);
shelfWashLight.position.set(-1.62, 1.55, 0.25);
const galleryWashLight = new THREE.PointLight(0xffb45c, 2.2, 3.2, 1.5);
galleryWashLight.position.set(-1.58, 2.25, -1.14);
scene.add(biasLight, shelfWashLight, galleryWashLight);

// =========================================================================
// 6. LOAD BLENDER GLB & SETUP MOVABLE OBJECTS + 4 STYLES
// =========================================================================
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const GLB_URL = window.BLENDER_GLB_URL || './models/studio_room_redesign.glb';

const B = {};
const B_MATS = {};
const ORIGINAL_STATE = {};
const CUTAWAY_OBJS = [];
const STYLE_GROUPS = {};
let fovGroup = null;
let modelLoaded = false;

let currentMode = 'before'; // Default to user's ORIGINAL photo layout!
let activeCamPreset = 'overview';
let activeStyleId = 1;
let showHotspots = true;

// Movable objects list
const MOVABLE_NAMES = ['EggChair_Root', 'WhiteTree_Root', 'SideTable_Alcove', 'RingLight_Root'];
const MOVABLE_LABELS = {
  EggChair_Root: 'عش العصفور',
  WhiteTree_Root: 'الشجرة البيضاء',
  SideTable_Alcove: 'الترابيزة الصغيرة',
  RingLight_Root: 'ستاند الرينج لايت',
};
let selectedMovable = null;
let isDraggingObj = false;
let customPositions = false; // Becomes true when user manually drags/rotates an item!

// Floor selection ring indicator
const selRing = new THREE.Mesh(
  new THREE.RingGeometry(0.36, 0.44, 36),
  new THREE.MeshBasicMaterial({ color: 0xffbe5c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
);
selRing.rotation.x = -Math.PI / 2;
selRing.position.y = 0.025;
selRing.visible = false;
scene.add(selRing);

const STYLE_CONFIGS = {
  1: {
    rootName: 'Style1_WoodSlats',
    wallTint: new THREE.Color(0xc4bbb2),
    eggCol: new THREE.Color(0x1a56ff),
    cornerCol: new THREE.Color(0x2840ff),
    curtainCol: new THREE.Color(0x1f48ff),
    biasCol: new THREE.Color(0x4f78ff),
    biasInt: 1.6,
    shelfCol: new THREE.Color(0xffb85c),
    shelfInt: 2.0,
    galCol: new THREE.Color(0xffb45c),
    galInt: 2.2,
    daylightOn: false,
  },
  2: {
    rootName: 'Style2_DarkPanels',
    wallTint: new THREE.Color(0xa6a09a),
    eggCol: new THREE.Color(0x164dff),
    cornerCol: new THREE.Color(0x2238ff),
    curtainCol: new THREE.Color(0x1b3eff),
    biasCol: new THREE.Color(0xffaa44),
    biasInt: 2.0,
    shelfCol: new THREE.Color(0xffae4a),
    shelfInt: 2.2,
    galCol: new THREE.Color(0xffb668),
    galInt: 2.6,
    daylightOn: false,
  },
  3: {
    rootName: 'Style3_CyberRGB',
    wallTint: new THREE.Color(0x7d7a88),
    eggCol: new THREE.Color(0x00d8ff),
    cornerCol: new THREE.Color(0x9b22ff),
    curtainCol: new THREE.Color(0x6d1cff),
    biasCol: new THREE.Color(0x00e1ff),
    biasInt: 3.0,
    shelfCol: new THREE.Color(0x00d8ff),
    shelfInt: 2.4,
    galCol: new THREE.Color(0xd938ff),
    galInt: 2.8,
    daylightOn: false,
  },
  4: {
    rootName: 'Style4_MinimalLight',
    wallTint: new THREE.Color(0xece8e2),
    eggCol: new THREE.Color(0x4d7cff),
    cornerCol: new THREE.Color(0x5a7dff),
    curtainCol: new THREE.Color(0x88a8ff),
    biasCol: new THREE.Color(0xffe6bd),
    biasInt: 1.4,
    shelfCol: new THREE.Color(0xffca7a),
    shelfInt: 1.8,
    galCol: new THREE.Color(0xfff1dc),
    galInt: 2.4,
    daylightOn: true,
  },
};

function applyRoomStyle(styleId) {
  activeStyleId = styleId;
  const cfg = STYLE_CONFIGS[styleId];
  if (!cfg) return;

  Object.keys(STYLE_GROUPS).forEach((k) => {
    STYLE_GROUPS[k].visible = Number(k) === styleId;
  });

  document.querySelectorAll('.style-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.style) === styleId);
  });

  if (B_MATS.Mat_WallPlaster) B_MATS.Mat_WallPlaster.color.copy(cfg.wallTint);
  if (B_MATS.Mat_ColumnPlaster) B_MATS.Mat_ColumnPlaster.color.copy(cfg.wallTint);

  eggBlueLight.color.copy(cfg.eggCol);
  cornerBlueLight.color.copy(cfg.cornerCol);
  curtainBlueWash.color.copy(cfg.curtainCol);
  biasLight.color.copy(cfg.biasCol);
  biasLight.intensity = cfg.biasInt;
  shelfWashLight.color.copy(cfg.shelfCol);
  shelfWashLight.intensity = cfg.shelfInt;
  galleryWashLight.color.copy(cfg.galCol);
  galleryWashLight.intensity = cfg.galInt;

  if (B_MATS.Mat_EggChairBlueLED) {
    if (styleId === 3) B_MATS.Mat_EggChairBlueLED.emissive.setRGB(0.0, 0.85, 1.0);
    else B_MATS.Mat_EggChairBlueLED.emissive.setRGB(0.04, 0.28, 1.0);
  }

  const dayToggle = document.getElementById('toggle-daylight');
  dayToggle.checked = cfg.daylightOn;
  daylight.visible = cfg.daylightOn;
  hemiLight.intensity = cfg.daylightOn ? 1.15 : 0.42;
  ceilingKey.intensity = cfg.daylightOn ? 0.95 : 0.42;
  scene.environmentIntensity = cfg.daylightOn ? 0.65 : 0.28;
}

function buildFovCone() {
  const g = new THREE.Group();
  const len = 2.65;
  const coneGeo = new THREE.ConeGeometry(1.18, len, 4, 1, true);
  coneGeo.rotateY(Math.PI / 4);
  coneGeo.rotateZ(Math.PI / 2);
  coneGeo.translate(len / 2, 0, 0);
  const coneMesh = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
  );
  const coneEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coneGeo),
    new THREE.LineBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.65 })
  );
  g.add(coneMesh, coneEdges);
  g.visible = false;
  return g;
}

gltfLoader.load(
  GLB_URL,
  (gltf) => {
    const model = gltf.scene;
    scene.add(model);

    const cutawayNames = new Set([
      'Wall_Front', 'Door_Frame', 'Door_Leaf', 'Door_Handle',
      'Skirt_Front', 'Skirt_Front_Top', 'Cornice_F_A', 'Cornice_F_B', 'Ceiling',
    ]);

    model.traverse((obj) => {
      if (cutawayNames.has(obj.name)) CUTAWAY_OBJS.push(obj);
      if (obj.isMesh) {
        obj.castShadow = !['Room_Floor', 'Area_Rug', 'Wall_Left', 'Wall_Right', 'Ceiling', 'Curtain_Left', 'Curtain_Right'].includes(obj.name);
        obj.receiveShadow = true;

        const m = obj.material;
        if (m) {
          B_MATS[m.name] = m;
          if (m.name === 'Mat_CurtainSatin') m.side = THREE.DoubleSide;
          if (m.name === 'Mat_CheckeredFloor') { m.roughness = 0.28; m.metalness = 0.06; m.envMapIntensity = 1.25; }
          if (m.name === 'Mat_EggChairBlueLED') { m.emissive.setRGB(0.04, 0.28, 1.0); m.emissiveIntensity = 3.4; }
          if (m.name === 'Mat_SconceWarm') { m.emissive.setRGB(1.0, 0.58, 0.14); m.emissiveIntensity = 2.8; }
          if (m.name === 'Mat_RingLightLED') { m.emissive.setRGB(1.0, 0.95, 0.88); m.emissiveIntensity = 2.6; }
          if (m.name === 'Mat_ColumnBiasLED') { m.emissive.setRGB(0.22, 0.38, 1.0); m.emissiveIntensity = 2.2; }
          if (m.name === 'Mat_ShelfWarmLED') { m.emissive.setRGB(1.0, 0.66, 0.22); m.emissiveIntensity = 2.8; }
          if (m.name === 'Mat_CyberCyanLED') { m.emissive.setRGB(0.0, 0.88, 1.0); m.emissiveIntensity = 3.4; }
          if (m.name === 'Mat_CyberMagentaLED') { m.emissive.setRGB(0.95, 0.12, 0.85); m.emissiveIntensity = 3.4; }
          if (m.name === 'Mat_NeonStudioSign') { m.emissiveIntensity = 1.85; }
          if (['Mat_MonitorScreen', 'Mat_MacScreen', 'Mat_LaptopLeftScreen', 'Mat_PhoneRecScreen'].includes(m.name)) {
            m.emissiveIntensity = 1.05;
          }
        }
      }
    });

    [1, 2, 3, 4].forEach((id) => {
      const g = model.getObjectByName(STYLE_CONFIGS[id].rootName);
      if (g) STYLE_GROUPS[id] = g;
    });

    const trackedNames = [
      'Desk_Root', 'EggChair_Root', 'SideTable_Alcove', 'RingLight_Root', 'RingLight_Head',
      'OfficeChair_Root', 'WhiteTree_Root', 'Sofa_Root',
      'Phone_FilmingMount', 'Phone_ClampPole', 'Phone_Boom', 'Phone_GoldCollar',
      'LaptopStand_Root', 'Laptop_Secondary', 'Desk_BiasLED', 'Desk_CableTray',
      'RGB_Bar_Base', 'RGB_Bar_Tube',
    ];
    trackedNames.forEach((n) => {
      const o = model.getObjectByName(n);
      if (o) {
        B[n] = o;
        ORIGINAL_STATE[n] = { pos: o.position.clone(), quat: o.quaternion.clone() };
      }
    });

    // Tag all 4 movable hierarchies + add generous invisible hitboxes for easy mobile touch selection!
    MOVABLE_NAMES.forEach((mname) => {
      const root = B[mname];
      if (!root) return;
      const hb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.65, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hb.position.y = 0.82;
      hb.castShadow = false;
      hb.receiveShadow = false;
      root.add(hb);
      root.traverse((c) => {
        if (c.isMesh) c.userData.movable = mname;
      });
    });

    fovGroup = buildFovCone();
    if (B.Phone_FilmingMount) B.Phone_FilmingMount.add(fovGroup);
    else scene.add(fovGroup);

    setCutawayWalls(true);
    applyRoomStyle(1);
    updateModeVisibilities('before');
    modelLoaded = true;

    setTimeout(() => document.getElementById('loading-overlay').classList.add('hidden'), 180);
  },
  (xhr) => {
    if (xhr.total && loaderText) {
      const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
      loaderText.textContent = `جاري تحميل موديل Blender الواقعي... ${pct}%`;
    }
  },
  (err) => {
    console.error('Failed to load Blender GLB:', err);
    if (loaderText) loaderText.textContent = 'تعذر تحميل ملف Blender GLB.';
  }
);

function setCutawayWalls(cutaway) {
  CUTAWAY_OBJS.forEach((o) => { o.visible = !cutaway; });
}

function updateModeVisibilities(mode) {
  const isAfter = mode === 'after';
  const biasOn = document.getElementById('toggle-bias').checked;
  if (B.Desk_BiasLED) B.Desk_BiasLED.visible = biasOn;
  biasLight.visible = biasOn;
  shelfWashLight.visible = true;
  galleryWashLight.visible = true;
  // Keep 4 wall decor styles visible in BOTH modes so user always sees the wall decor behind the desk!
  Object.keys(STYLE_GROUPS).forEach((k) => {
    STYLE_GROUPS[k].visible = Number(k) === activeStyleId;
  });
  // Keep phone & stand visible
  ['Phone_ClampPole', 'Phone_Boom', 'Phone_GoldCollar', 'LaptopStand_Root', 'Desk_CableTray'].forEach((k) => {
    if (B[k]) B[k].visible = true;
  });
  if (B.RingLight_Head && ORIGINAL_STATE.RingLight_Head && !customPositions) {
    // Adjust ring height subtly between original (1.32m) and studio 45° (1.66m)
    B.RingLight_Head.position.y = isAfter ? 1.66 : 1.32;
  }
}

// Preset target positions for Before (Exact Photo Layout) vs After (Redesigned Studio)
const vTmp = new THREE.Vector3();
const AFTER_QUATS = {
  EggChair_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.80, 0)),
  RingLight_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.05, 0)),
  OfficeChair_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.17, 0)),
};

function lerpPresetLayout(dt) {
  if (!modelLoaded || customPositions) return;
  const k = 1 - Math.exp(-dt * 6.0);
  const isAfter = currentMode === 'after';

  const lerpItem = (name, afterPos, hasAfterQuat = false) => {
    const o = B[name], orig = ORIGINAL_STATE[name];
    if (!o || !orig) return;
    o.position.lerp(isAfter ? afterPos : orig.pos, k);
    if (hasAfterQuat && AFTER_QUATS[name]) {
      o.quaternion.slerp(isAfter ? AFTER_QUATS[name] : orig.quat, k);
    }
  };

  // Before = EXACT Original Photo Layout:
  //   EggChair_Root = (-1.40, 0, -1.36) next to Desk!
  //   WhiteTree_Root = (1.70, 0, -1.24) right beside Sofa!
  //   SideTable_Alcove = (1.56, 0, -1.90) right beside WhiteTree!
  //   RingLight_Root = (-1.26, 0, 1.12) next to Desk!
  // After = Suggested Studio Redesign Layout:
  lerpItem('EggChair_Root', vTmp.set(1.02, 0, -1.32), true);
  lerpItem('WhiteTree_Root', vTmp.set(1.68, 0, -1.78), false);
  lerpItem('SideTable_Alcove', vTmp.set(-1.82, 0, 1.25), false);
  lerpItem('RingLight_Root', vTmp.set(-1.34, 0, 1.32), true);
  lerpItem('OfficeChair_Root', vTmp.set(-0.74, 0, 0.25), true);
  lerpItem('RGB_Bar_Base', vTmp.set(1.86, 0.012, -2.08), false);
  lerpItem('RGB_Bar_Tube', vTmp.set(1.86, 0.70, -2.08), false);
}

// Keep dynamic lights locked directly to the live position/rotation of EggChair & RingLight!
const ringFwd = new THREE.Vector3();
function syncDynamicLightsAndRing() {
  if (!modelLoaded) return;
  if (B.EggChair_Root) {
    eggBlueLight.position.set(B.EggChair_Root.position.x + 0.05, 1.22, B.EggChair_Root.position.z + 0.05);
  }
  if (B.RingLight_Root && B.RingLight_Head) {
    const rp = B.RingLight_Root.position;
    const headY = B.RingLight_Head.position.y;
    ringFwd.set(1, 0, 0).applyQuaternion(B.RingLight_Root.quaternion).normalize();
    ringSpot.position.set(rp.x + ringFwd.x * 0.08, headY, rp.z + ringFwd.z * 0.08);
    ringTarget.position.set(rp.x + ringFwd.x * 1.45, 0.96, rp.z + ringFwd.z * 1.45);
  }
  if (selectedMovable && B[selectedMovable]) {
    selRing.visible = true;
    selRing.position.set(B[selectedMovable].position.x, 0.025, B[selectedMovable].position.z);
  } else {
    selRing.visible = false;
  }
}

// =========================================================================
// 7. DIRECT FLOOR DRAG & ROTATE FOR MOVABLE OBJECTS (MOUSE + TOUCH!)
// =========================================================================
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPt = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

function setNdc(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
}

function selectMovable(name) {
  selectedMovable = name;
  document.querySelectorAll('.move-chip[data-pick]').forEach((b) => {
    b.classList.toggle('active', b.dataset.pick === name);
  });
  const actions = document.getElementById('mover-actions');
  const tip = document.getElementById('mover-tip');
  if (name) {
    actions.style.display = 'flex';
    tip.textContent = `محدد الآن: ${MOVABLE_LABELS[name]} — اسحبها على الأرضية أو لفها بالأزرار`;
  } else {
    actions.style.display = 'none';
    tip.textContent = 'اضغط على أي قطعة فوق أو المسها مباشرة في الغرفة لسحبها وتدويرها';
  }
}

function pickMovableAt(clientX, clientY) {
  if (!modelLoaded) return null;
  setNdc(clientX, clientY);
  raycaster.setFromCamera(ndc, camera);
  const roots = MOVABLE_NAMES.map((n) => B[n]).filter(Boolean);
  const hits = raycaster.intersectObjects(roots, true);
  if (!hits.length) return null;
  return hits[0].object.userData.movable || null;
}

function startDrag(clientX, clientY) {
  const hitName = pickMovableAt(clientX, clientY);
  if (!hitName) return false;

  // If user clicks/drags one of the 4 objects, select it and begin floor drag!
  selectMovable(hitName);
  customPositions = true;
  setNdc(clientX, clientY);
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
    dragOffset.copy(B[hitName].position).sub(hitPt);
    dragOffset.y = 0;
    isDraggingObj = true;
    controls.enabled = false;
    renderer.domElement.style.cursor = 'grabbing';
    return true;
  }
  return false;
}

function moveDrag(clientX, clientY) {
  if (!isDraggingObj || !selectedMovable || !B[selectedMovable]) return;
  setNdc(clientX, clientY);
  raycaster.setFromCamera(ndc, camera);
  if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
    const nx = THREE.MathUtils.clamp(hitPt.x + dragOffset.x, -1.85, 1.85);
    const nz = THREE.MathUtils.clamp(hitPt.z + dragOffset.z, -2.05, 2.05);
    B[selectedMovable].position.set(nx, 0, nz);
  }
}

function endDrag() {
  if (isDraggingObj) {
    isDraggingObj = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = 'grab';
  }
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  startDrag(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  if (isDraggingObj) {
    moveDrag(e.clientX, e.clientY);
  } else if (e.pointerType === 'mouse' && modelLoaded) {
    const hovered = pickMovableAt(e.clientX, e.clientY);
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  }
});
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

// Mover Dock Buttons
document.querySelectorAll('.move-chip[data-pick]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.pick;
    selectMovable(selectedMovable === name ? null : name);
  });
});

document.getElementById('btn-rot-left').addEventListener('click', () => {
  if (selectedMovable && B[selectedMovable]) {
    customPositions = true;
    B[selectedMovable].rotation.y += Math.PI / 12; // +15 deg
  }
});
document.getElementById('btn-rot-right').addEventListener('click', () => {
  if (selectedMovable && B[selectedMovable]) {
    customPositions = true;
    B[selectedMovable].rotation.y -= Math.PI / 12; // -15 deg
  }
});
document.getElementById('btn-deselect').addEventListener('click', () => selectMovable(null));

// =========================================================================
// 8. CAMERA PRESETS & TRANSITIONS
// =========================================================================
let camAnim = null;

function getCameraPreset(name) {
  if (name === 'phone_pov') {
    return { pos: new THREE.Vector3(-1.50, 1.44, 0.27), target: new THREE.Vector3(1.38, 1.05, -0.22), fov: 54 };
  }
  const presets = {
    overview: { pos: new THREE.Vector3(1.85, 2.35, 3.65), target: new THREE.Vector3(-0.10, 0.92, -0.10), fov: 44 },
    desk_column: { pos: new THREE.Vector3(0.45, 1.54, 1.68), target: new THREE.Vector3(-1.58, 1.24, -0.08), fov: 44 },
    lighting: { pos: new THREE.Vector3(-0.18, 2.25, 2.95), target: new THREE.Vector3(-0.45, 1.04, -0.25), fov: 46 },
    top: { pos: new THREE.Vector3(0.0, 5.85, 0.25), target: new THREE.Vector3(0.0, 0.0, -0.05), fov: 42 },
  };
  return presets[name] || presets.overview;
}

function transitionToCamera(presetName) {
  activeCamPreset = presetName;
  const p = getCameraPreset(presetName);
  camAnim = {
    startPos: camera.position.clone(),
    endPos: p.pos.clone(),
    startTarget: controls.target.clone(),
    endTarget: p.target.clone(),
    startFov: camera.fov,
    endFov: p.fov,
    t: 0,
    duration: 0.85,
  };
  document.querySelectorAll('.cam-btn:not(.style-btn)').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === presetName);
  });
  const isPhone = presetName === 'phone_pov';
  document.getElementById('camera-overlay').classList.toggle('visible', isPhone);
  if (B.Phone_FilmingMount) B.Phone_FilmingMount.visible = !isPhone;
  setCutawayWalls(!isPhone);
}

controls.addEventListener('start', () => {
  camAnim = null;
  if (activeCamPreset === 'phone_pov') {
    document.getElementById('camera-overlay').classList.remove('visible');
    if (B.Phone_FilmingMount) B.Phone_FilmingMount.visible = true;
    setCutawayWalls(true);
  }
});

// =========================================================================
// 9. HOTSPOTS (UPDATED FOR EXACT PHOTO LAYOUT + MOVABLE PIECES!)
// =========================================================================
const HOTSPOTS = [
  {
    id: 'phone',
    num: '1',
    tag: 'أهم تعديل للتصوير',
    title: 'أفضل مكان للتليفون (فوق الشاشة مباشرة)',
    pos: new THREE.Vector3(-1.58, 1.56, 0.27),
    camPos: new THREE.Vector3(-0.08, 1.50, 1.18),
    camTarget: new THREE.Vector3(-1.58, 1.38, 0.27),
    text: 'تثبيت التليفون فوق الشاشة الـ 27 بوصة في المنتصف على مستوى العين بيخليك تبص طبيعي للابتوبين والشاشة أثناء التصوير. تقدر كمان تضغط على ستاند الرينج لايت وتحركه في أي مكان يعجبك!',
  },
  {
    id: 'column',
    num: '2',
    tag: 'ديكور العمود والحيطة',
    title: 'ديكورات العمود والحيطة وراء المكتب (4 استايلات)',
    pos: new THREE.Vector3(-1.78, 2.05, 0.25),
    camPos: new THREE.Vector3(0.45, 1.54, 1.68),
    camTarget: new THREE.Vector3(-1.58, 1.24, -0.08),
    text: 'بدّل بين الـ 4 استايلات من القائمة اليمين (خشب مودرن، دارك نيون، سايبر RGB، مينيمال فاتح) عشان تشوف شكل التجاليد والرفوف والنيون واللوحات وراء مكتبك.',
  },
  {
    id: 'egg',
    num: '3',
    tag: 'قابل للتحريك بحرية',
    title: 'عش العصفور بالليد الأزرق (جنب المكتب)',
    posObj: 'EggChair_Root',
    yOff: 1.45,
    camPos: new THREE.Vector3(0.55, 1.65, 0.45),
    camTarget: new THREE.Vector3(-1.40, 1.05, -1.36),
    text: 'عش العصفور مكانه الأصلي جنب المكتب وحواليه الليد الأزرق بتاعه. اضغط عليه واسحبه في أي مكان في الأوضة والليد الأزرق هيتحرك معاه!',
  },
  {
    id: 'corner',
    num: '4',
    tag: 'الكنبة ← الشجرة ← الترابيزة',
    title: 'الركن اليمين (الكنبة جنبها الشجرة جنبها الترابيزة)',
    posObj: 'WhiteTree_Root',
    yOff: 1.55,
    camPos: new THREE.Vector3(-0.35, 1.68, 0.65),
    camTarget: new THREE.Vector3(1.55, 0.95, -1.35),
    text: 'الكنبة على الحيطة اليمين، جنبها علطول الشجرة البيضاء، وجنب الشجرة الترابيزة الصغيرة. تقدر تمسك الشجرة أو الترابيزة وتسحبهم وتلفهم براحتك!',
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

const guideList = document.getElementById('guide-list');
HOTSPOTS.forEach((hs) => {
  const item = document.createElement('button');
  item.className = 'guide-item';
  item.dataset.id = hs.id;
  item.innerHTML = `<div class="guide-item-head"><span class="guide-num">${hs.num}</span><span>${hs.title}</span></div><p>${hs.tag}</p>`;
  item.addEventListener('click', () => openHotspot(hs.id, true));
  guideList.appendChild(item);
});

function openHotspot(id, focusCamera = false) {
  const hs = HOTSPOTS.find((h) => h.id === id);
  if (!hs) return;
  document.getElementById('info-tag').textContent = hs.tag;
  document.getElementById('info-title').textContent = hs.title;
  document.getElementById('info-body').textContent = hs.text;
  document.getElementById('info-drawer').classList.remove('hidden');

  hotspotEls.forEach(({ hs: h, btn }) => btn.classList.toggle('active', h.id === id));
  document.querySelectorAll('.guide-item').forEach((el) => el.classList.toggle('active', el.dataset.id === id));

  if (focusCamera) {
    document.getElementById('camera-overlay').classList.remove('visible');
    if (B.Phone_FilmingMount) B.Phone_FilmingMount.visible = true;
    setCutawayWalls(true);
    activeCamPreset = 'custom';
    document.querySelectorAll('.cam-btn:not(.style-btn)').forEach((b) => b.classList.remove('active'));
    camAnim = {
      startPos: camera.position.clone(),
      endPos: hs.camPos.clone(),
      startTarget: controls.target.clone(),
      endTarget: hs.camTarget.clone(),
      startFov: camera.fov,
      endFov: 44,
      t: 0,
      duration: 0.8,
    };
  }
}

document.getElementById('info-close').addEventListener('click', () => {
  document.getElementById('info-drawer').classList.add('hidden');
  hotspotEls.forEach(({ btn }) => btn.classList.remove('active'));
  document.querySelectorAll('.guide-item').forEach((el) => el.classList.remove('active'));
});

function updateHotspotPositions() {
  const hideAll = !showHotspots || activeCamPreset === 'phone_pov';
  hotspotsLayer.style.display = hideAll ? 'none' : 'block';
  if (hideAll) return;

  const v = new THREE.Vector3();
  hotspotEls.forEach(({ hs, btn }) => {
    if (hs.posObj && B[hs.posObj]) {
      v.set(B[hs.posObj].position.x, hs.yOff || 1.3, B[hs.posObj].position.z);
    } else if (hs.pos) {
      v.copy(hs.pos);
    }
    v.project(camera);
    if (v.z > 1) {
      btn.style.opacity = '0';
      btn.style.pointerEvents = 'none';
      return;
    }
    btn.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
    btn.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
    btn.style.opacity = '1';
    btn.style.pointerEvents = 'auto';
  });
}

// =========================================================================
// 10. UI CONTROLS BINDINGS
// =========================================================================
document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    customPositions = false;
    selectMovable(null);
    currentMode = btn.dataset.mode;
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
    updateModeVisibilities(currentMode);
    if (activeCamPreset === 'phone_pov') transitionToCamera('phone_pov');
  });
});

document.querySelectorAll('.cam-btn:not(.style-btn)').forEach((btn) => {
  btn.addEventListener('click', () => transitionToCamera(btn.dataset.cam));
});

document.querySelectorAll('.style-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyRoomStyle(Number(btn.dataset.style)));
});

document.querySelectorAll('.vf-ratio-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.vf-ratio-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('vf-frame').classList.toggle('vertical', btn.dataset.ratio === '9:16');
  });
});

document.getElementById('toggle-ring').addEventListener('change', (e) => {
  ringSpot.visible = e.target.checked;
  if (B_MATS.Mat_RingLightLED) B_MATS.Mat_RingLightLED.emissiveIntensity = e.target.checked ? 2.6 : 0.05;
});
document.getElementById('toggle-sconces').addEventListener('change', (e) => {
  sconceLight1.visible = e.target.checked;
  sconceLight2.visible = e.target.checked;
  if (B_MATS.Mat_SconceWarm) B_MATS.Mat_SconceWarm.emissiveIntensity = e.target.checked ? 2.8 : 0.05;
});
document.getElementById('toggle-rgb').addEventListener('change', (e) => {
  eggBlueLight.visible = e.target.checked;
  cornerBlueLight.visible = e.target.checked;
  curtainBlueWash.visible = e.target.checked;
  if (B_MATS.Mat_EggChairBlueLED) B_MATS.Mat_EggChairBlueLED.emissiveIntensity = e.target.checked ? 3.4 : 0.05;
});
document.getElementById('toggle-bias').addEventListener('change', (e) => {
  biasLight.visible = e.target.checked;
  if (B.Desk_BiasLED) B.Desk_BiasLED.visible = e.target.checked;
});
document.getElementById('toggle-daylight').addEventListener('change', (e) => {
  daylight.visible = e.target.checked;
  hemiLight.intensity = e.target.checked ? 1.15 : 0.42;
  ceilingKey.intensity = e.target.checked ? 0.95 : 0.42;
  scene.environmentIntensity = e.target.checked ? 0.65 : 0.28;
});
document.getElementById('toggle-fov').addEventListener('change', (e) => {
  if (fovGroup) fovGroup.visible = e.target.checked;
});

const hotspotsBtn = document.getElementById('btn-hotspots');
hotspotsBtn.addEventListener('click', () => {
  showHotspots = !showHotspots;
  hotspotsBtn.classList.toggle('active', showHotspots);
});

const panelToggleBtn = document.getElementById('btn-toggle-panel');
const sidePanel = document.getElementById('side-panel');
panelToggleBtn.addEventListener('click', () => {
  const collapsed = sidePanel.classList.toggle('collapsed');
  panelToggleBtn.classList.toggle('active', !collapsed);
});

if (window.innerWidth < 768) {
  sidePanel.classList.add('collapsed');
  panelToggleBtn.classList.remove('active');
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================================
// 11. RENDER LOOP
// =========================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  lerpPresetLayout(dt);
  syncDynamicLightsAndRing();

  if (camAnim) {
    camAnim.t += dt / camAnim.duration;
    const u = Math.min(camAnim.t, 1);
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    camera.fov = THREE.MathUtils.lerp(camAnim.startFov, camAnim.endFov, ease);
    camera.updateProjectionMatrix();
    if (u >= 1) camAnim = null;
  }

  controls.update();
  updateHotspotPositions();
  composer.render();
}

animate();
