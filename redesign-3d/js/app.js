/**
 * Blender GLB-Powered Three.js Interactive 3D Room Redesign Studio
 * Loads studio_room_redesign.glb exported directly from Blender 5.2 (Draco-compressed),
 * renders with ACESFilmic tone mapping + UnrealBloomPass + RoomEnvironment reflections,
 * and animates the actual Blender scene objects between Before & After layouts!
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

// 1. Renderer + Studio Tone Mapping
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// 2. Scene & Studio PMREM Environment
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090b14);
scene.fog = new THREE.FogExp2(0x090b14, 0.028);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;

// 3. Camera & OrbitControls (Touch-Friendly for Mobile & Desktop!)
const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.06, 45);
camera.position.set(1.85, 2.25, 3.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 0.6;
controls.maxDistance = 9.5;
controls.target.set(-0.18, 0.94, -0.05);

// 4. Post-Processing Pipeline (Subtle Optical Camera Bloom matching Cycles Glare!)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, // strength
  0.55, // radius
  1.12  // threshold (only bright LEDs & sconces bloom!)
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// 5. Real-Time Lights Matching the Blender Cycles Studio Setup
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

// Optional Daylight Preview
const daylight = new THREE.DirectionalLight(0xfff9ee, 1.45);
daylight.position.set(-0.4, 3.2, -3.5);
daylight.visible = false;
scene.add(daylight);

// Two Warm Golden Circular Wall Sconces (Right Sofa Wall)
const sconceLight1 = new THREE.PointLight(0xff9f38, 2.6, 4.8, 1.5);
sconceLight1.position.set(1.86, 1.88, -0.42);
scene.add(sconceLight1);

const sconceLight2 = new THREE.PointLight(0xff9f38, 2.6, 4.8, 1.5);
sconceLight2.position.set(1.86, 1.88, 1.16);
scene.add(sconceLight2);

// Vivid Electric Blue LED Lights around عش العصفور (Egg Chair) + White Tree + Curtains!
const eggBlueLight = new THREE.PointLight(0x1a56ff, 5.2, 5.4, 1.35);
eggBlueLight.position.set(0.98, 1.20, -1.24);
scene.add(eggBlueLight);

const cornerBlueLight = new THREE.PointLight(0x2840ff, 3.8, 5.0, 1.45);
cornerBlueLight.position.set(1.58, 1.12, -1.78);
scene.add(cornerBlueLight);

const curtainBlueWash = new THREE.PointLight(0x1f48ff, 3.2, 5.2, 1.4);
curtainBlueWash.position.set(-0.30, 1.48, -1.55);
scene.add(curtainBlueWash);

// Square LED Ring Key Light (45° Rembrandt Key!)
const ringSpot = new THREE.SpotLight(0xfff5e8, 4.2, 5.0, Math.PI / 2.8, 0.68, 1.3);
ringSpot.position.set(-1.26, 1.66, 1.24);
ringSpot.castShadow = true;
ringSpot.shadow.mapSize.set(1024, 1024);
ringSpot.shadow.bias = -0.0006;
const ringTarget = new THREE.Object3D();
ringTarget.position.set(-0.76, 1.10, 0.25);
scene.add(ringTarget);
ringSpot.target = ringTarget;
scene.add(ringSpot);

// Subtle Column Bias LED Backlight + Shelf & Gallery Accent Washes
const biasLight = new THREE.PointLight(0x4f78ff, 1.6, 2.5, 1.6);
biasLight.position.set(-1.66, 1.08, 0.25);
scene.add(biasLight);

const shelfWashLight = new THREE.PointLight(0xffb85c, 2.0, 2.4, 1.6);
shelfWashLight.position.set(-1.62, 1.55, 0.25);
scene.add(shelfWashLight);

const galleryWashLight = new THREE.PointLight(0xffb45c, 2.2, 3.2, 1.5);
galleryWashLight.position.set(-1.58, 2.25, -1.14);
scene.add(galleryWashLight);

// =========================================================================
// 6. LOAD BLENDER GLB MODEL (DRACO-COMPRESSED)
// =========================================================================
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const GLB_URL = window.BLENDER_GLB_URL || './models/studio_room_redesign.glb';

// References to real Blender scene nodes & materials populated on load
const B = {};
const B_MATS = {};
const AFTER_STATE = {};
const CUTAWAY_OBJS = [];
const STYLE_GROUPS = {};
let fovGroup = null;
let modelLoaded = false;

let currentMode = 'after';
let activeCamPreset = 'overview';
let activeStyleId = 1;
let showHotspots = true;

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
    STYLE_GROUPS[k].visible = Number(k) === styleId && currentMode === 'after';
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
    new THREE.MeshBasicMaterial({
      color: 0x3ddc97,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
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

    // Index meshes, materials, shadows & cutaway architecture
    const cutawayNames = new Set([
      'Wall_Front', 'Door_Frame', 'Door_Leaf', 'Door_Handle',
      'Skirt_Front', 'Skirt_Front_Top', 'Cornice_F_A', 'Cornice_F_B', 'Ceiling',
    ]);

    model.traverse((obj) => {
      if (cutawayNames.has(obj.name)) {
        CUTAWAY_OBJS.push(obj);
      }
      if (obj.isMesh) {
        obj.castShadow = !['Room_Floor', 'Area_Rug', 'Wall_Left', 'Wall_Right', 'Ceiling', 'Curtain_Left', 'Curtain_Right'].includes(obj.name);
        obj.receiveShadow = true;

        const m = obj.material;
        if (m) {
          B_MATS[m.name] = m;
          // Polish specific Blender PBR materials for WebGL realism
          if (m.name === 'Mat_CurtainSatin') {
            m.side = THREE.DoubleSide;
          }
          if (m.name === 'Mat_CheckeredFloor') {
            m.roughness = 0.28;
            m.metalness = 0.06;
            m.envMapIntensity = 1.25;
          }
          if (m.name === 'Mat_EggChairBlueLED') {
            m.emissive.setRGB(0.05, 0.30, 1.0);
            m.emissiveIntensity = 3.2;
          }
          if (m.name === 'Mat_SconceWarm') {
            m.emissive.setRGB(1.0, 0.58, 0.14);
            m.emissiveIntensity = 2.8;
          }
          if (m.name === 'Mat_RingLightLED') {
            m.emissive.setRGB(1.0, 0.95, 0.88);
            m.emissiveIntensity = 2.6;
          }
          if (m.name === 'Mat_ColumnBiasLED') {
            m.emissive.setRGB(0.22, 0.38, 1.0);
            m.emissiveIntensity = 2.2;
          }
          if (m.name === 'Mat_ShelfWarmLED') {
            m.emissive.setRGB(1.0, 0.66, 0.22);
            m.emissiveIntensity = 2.8;
          }
          if (m.name === 'Mat_CyberCyanLED') {
            m.emissive.setRGB(0.0, 0.88, 1.0);
            m.emissiveIntensity = 3.4;
          }
          if (m.name === 'Mat_CyberMagentaLED') {
            m.emissive.setRGB(0.95, 0.12, 0.85);
            m.emissiveIntensity = 3.4;
          }
          if (m.name === 'Mat_NeonStudioSign') {
            m.emissiveIntensity = 1.85;
          }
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

    // Grab key Blender parent empties & toggleable redesigned pieces
    const trackedNames = [
      'Desk_Root', 'EggChair_Root', 'SideTable_Alcove', 'RingLight_Root', 'RingLight_Head',
      'OfficeChair_Root', 'StandingFan_Root', 'WhiteTree_Root', 'Sofa_Root',
      'Phone_FilmingMount', 'Phone_ClampPole', 'Phone_Boom', 'Phone_GoldCollar',
      'LaptopStand_Root', 'Laptop_Secondary', 'Desk_BiasLED', 'Desk_CableTray',
      'CableBox_Body', 'CableBox_OakLid', 'Clean_CableSleeve',
      'RGB_Bar_Base', 'RGB_Bar_Tube',
    ];
    trackedNames.forEach((n) => {
      const o = model.getObjectByName(n);
      if (o) {
        B[n] = o;
        AFTER_STATE[n] = {
          pos: o.position.clone(),
          quat: o.quaternion.clone(),
        };
      }
    });

    // Attach translucent Camera FOV Cone directly to the Blender Phone!
    fovGroup = buildFovCone();
    if (B.Phone_FilmingMount) {
      B.Phone_FilmingMount.add(fovGroup);
    } else {
      fovGroup.position.set(-1.58, 1.44, 0.27);
      scene.add(fovGroup);
    }

    // Apply cutaway wall state & initial After mode + Style 1
    setCutawayWalls(true);
    applyRoomStyle(1);
    updateModeVisibilities('after');
    modelLoaded = true;

    // Hide loading screen smoothly
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('hidden');
    }, 180);
  },
  (xhr) => {
    if (xhr.total && loaderText) {
      const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
      loaderText.textContent = `جاري تحميل موديل Blender الواقعي... ${pct}%`;
    }
  },
  (err) => {
    console.error('Failed to load Blender GLB:', err);
    if (loaderText) loaderText.textContent = 'تعذر تحميل ملف Blender GLB — يرجى تشغيل الصفحة عبر سيرفر محلي أو الرابط الأونلاين.';
  }
);

function setCutawayWalls(cutaway) {
  CUTAWAY_OBJS.forEach((o) => {
    o.visible = !cutaway;
  });
}

function updateModeVisibilities(mode) {
  const isAfter = mode === 'after';
  const afterOnly = [
    'Phone_ClampPole', 'Phone_Boom', 'Phone_GoldCollar',
    'LaptopStand_Root', 'Desk_CableTray', 'CableBox_Body', 'CableBox_OakLid', 'Clean_CableSleeve',
  ];
  afterOnly.forEach((k) => {
    if (B[k]) B[k].visible = isAfter;
  });
  const biasOn = isAfter && document.getElementById('toggle-bias').checked;
  if (B.Desk_BiasLED) B.Desk_BiasLED.visible = biasOn;
  biasLight.visible = biasOn;
  shelfWashLight.visible = isAfter;
  galleryWashLight.visible = isAfter;
  Object.keys(STYLE_GROUPS).forEach((k) => {
    STYLE_GROUPS[k].visible = isAfter && Number(k) === activeStyleId;
  });
}

// Smooth per-frame morph between Blender's exact AFTER state and the original BEFORE room!
const vTmp = new THREE.Vector3();
const qTmp = new THREE.Quaternion();
const eTmp = new THREE.Euler();

const BEFORE_QUATS = {
  EggChair_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.73, 0)),
  RingLight_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.92, 0)),
  OfficeChair_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.36, 0)),
  StandingFan_Root: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.45, 0)),
  Laptop_Secondary: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.22, 0)),
  Phone_FilmingMount: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.92, 0)),
};

function lerpBlenderLayout(dt) {
  if (!modelLoaded) return;
  const k = 1 - Math.exp(-dt * 6.0);
  const isAfter = currentMode === 'after';

  const lerpObj = (name, beforePos, useBeforeQuat = false) => {
    const o = B[name];
    const a = AFTER_STATE[name];
    if (!o || !a) return;
    o.position.lerp(isAfter ? a.pos : beforePos, k);
    if (useBeforeQuat && BEFORE_QUATS[name]) {
      o.quaternion.slerp(isAfter ? a.quat : BEFORE_QUATS[name], k);
    }
  };

  // Relocate real Blender parent groups cleanly between Before & After!
  lerpObj('Desk_Root', vTmp.set(-1.48, 0, 0.34));
  lerpObj('EggChair_Root', vTmp.set(-1.36, 0, -1.42), true);
  lerpObj('SideTable_Alcove', vTmp.set(1.06, 0, -1.86));
  lerpObj('RingLight_Root', vTmp.set(-1.26, 0, 1.08), true);
  lerpObj('OfficeChair_Root', vTmp.set(-0.58, 0, -0.05), true);
  lerpObj('StandingFan_Root', vTmp.set(-1.66, 0, 1.56), true);
  lerpObj('RGB_Bar_Base', vTmp.set(-1.84, 0.012, -1.84));
  lerpObj('RGB_Bar_Tube', vTmp.set(-1.84, 0.70, -1.84));

  // RingLight_Head lowers in Before (1.24m) vs elevated Rembrandt 45° in After (1.66m)!
  if (B.RingLight_Head && AFTER_STATE.RingLight_Head) {
    const ty = isAfter ? AFTER_STATE.RingLight_Head.pos.y : 1.24;
    B.RingLight_Head.position.y = THREE.MathUtils.lerp(B.RingLight_Head.position.y, ty, k);
    qTmp.setFromEuler(eTmp.set(0, 0, 0));
    B.RingLight_Head.quaternion.slerp(isAfter ? AFTER_STATE.RingLight_Head.quat : qTmp, k);
  }

  // Secondary Laptop drops down flat on desk in Before vs raised on brushed-aluminum stand in After!
  lerpObj('Laptop_Secondary', vTmp.set(0.06, 0.744, 0.41), true);

  // Phone moves from inside Square Ring Light (Before) -> Top of 27" Monitor Mount (After)!
  lerpObj('Phone_FilmingMount', vTmp.set(0.22, 1.24, 0.73), true);

  // Track real-time lights cleanly with moving Blender fixtures!
  const targetEggL = isAfter ? vTmp.set(0.98, 1.20, -1.24) : vTmp.set(-1.32, 1.22, -1.36);
  eggBlueLight.position.lerp(targetEggL, k);

  if (B.RingLight_Root && B.RingLight_Head) {
    ringSpot.position.set(
      B.RingLight_Root.position.x + 0.06,
      B.RingLight_Head.position.y,
      B.RingLight_Root.position.z - 0.06
    );
  }
}

// =========================================================================
// 7. CAMERA PRESETS & SMOOTH TRANSITIONS
// =========================================================================
let camAnim = null;

function getCameraPreset(name) {
  if (name === 'phone_pov') {
    if (currentMode === 'after') {
      return {
        pos: new THREE.Vector3(-1.50, 1.44, 0.27),
        target: new THREE.Vector3(1.38, 1.05, -0.22),
        fov: 54,
      };
    }
    return {
      pos: new THREE.Vector3(-1.20, 1.24, 1.02),
      target: new THREE.Vector3(1.42, 1.02, -0.45),
      fov: 54,
    };
  }
  const presets = {
    overview: {
      pos: new THREE.Vector3(1.85, 2.25, 3.65),
      target: new THREE.Vector3(-0.18, 0.94, -0.05),
      fov: 44,
    },
    desk_column: {
      pos: new THREE.Vector3(0.32, 1.48, 1.62),
      target: new THREE.Vector3(-1.50, 1.04, 0.28),
      fov: 40,
    },
    lighting: {
      pos: new THREE.Vector3(-0.18, 2.25, 2.95),
      target: new THREE.Vector3(-0.72, 1.04, 0.08),
      fov: 46,
    },
    top: {
      pos: new THREE.Vector3(0.0, 5.85, 0.25),
      target: new THREE.Vector3(0.0, 0.0, -0.05),
      fov: 42,
    },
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
  // Show full enclosed ceiling/front wall in Phone POV; cutaway in orbit views!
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
    camPos: new THREE.Vector3(-0.08, 1.50, 1.18),
    camTarget: new THREE.Vector3(-1.58, 1.38, 0.27),
    text: 'افصل التليفون عن الرينج لايت! ثبته بحامل مكتبي في المنتصف فوق حافة الشاشة الـ 27 بوصة على مستوى العين. كده هتبص طبيعي للابتوبين والشاشة وإنت بتصور، والخلفية وراك هتكون عش العصفور بالليد الأزرق + الركنة المرتبة + الأبليكين الدافئين.',
  },
  {
    id: 'column',
    num: '2',
    tag: 'العمود البارز وراء الشاشة',
    title: 'استغلال العمود البارز لصالح التصميم',
    posAfter: new THREE.Vector3(-1.80, 1.85, 0.25),
    posBefore: new THREE.Vector3(-1.80, 1.85, 0.25),
    camPos: new THREE.Vector3(0.40, 1.56, 1.48),
    camTarget: new THREE.Vector3(-1.68, 1.24, 0.25),
    text: 'سنتر المكتب بالظبط على وش العمود البارز (~120 سم) مع شريط Bias LED خلف الشاشة. التجويف اللي شمال العمود بيخفي المشترك والسلوك والكاتل بالكامل، والتجويف اليمين بيدي مساحة مريحة لذراع المايك والشاشة.',
  },
  {
    id: 'ringlight',
    num: '3',
    tag: 'إضاءة استوديو احترافية',
    title: 'الرينج لايت المربع بزاوية 45°',
    posAfter: new THREE.Vector3(-1.34, 1.82, 1.32),
    posBefore: new THREE.Vector3(-1.26, 1.44, 1.08),
    camPos: new THREE.Vector3(0.55, 1.75, 2.25),
    camTarget: new THREE.Vector3(-1.34, 1.42, 1.15),
    text: 'ارفع الرينج لايت المربع فوق مستوى العين بـ 30-40 سم وحطه في التجويف الشمال بزاوية 45° ناحية وشك. إضاءة سينمائية ناعمة بدون لمعة على الشاشات أو النظارة وبدون زحمة على اللابتوب الشمال.',
  },
  {
    id: 'laptops',
    num: '4',
    tag: 'راحة الشغل واللابتوبين',
    title: 'تنظيم اللابتوبين + الشاشة + ذراع المايك',
    posAfter: new THREE.Vector3(-1.46, 0.98, 0.62),
    posBefore: new THREE.Vector3(-1.46, 0.96, 0.72),
    camPos: new THREE.Vector3(-0.08, 1.42, 1.30),
    camTarget: new THREE.Vector3(-1.48, 0.94, 0.25),
    text: 'الماك بوك الأساسي في النص تحت الشاشة مباشرة، واللابتوب التاني على ستاند ألومنيوم مائل على الشمال لتوفير المساحة ورفع الشاشة لمستوى مريح، وذراع المايك مثبّت في الخلف يمين بعيد عن اللابتوب.',
  },
  {
    id: 'cables',
    num: '5',
    tag: 'إخفاء الفوضى والسلوك',
    title: 'ركن القهوة والكهرباء في التجويف الشمال',
    posAfter: new THREE.Vector3(-1.82, 0.78, 1.25),
    posBefore: new THREE.Vector3(-1.76, 0.45, 1.02),
    camPos: new THREE.Vector3(-0.15, 1.28, 2.22),
    camTarget: new THREE.Vector3(-1.80, 0.66, 1.22),
    text: 'انقل الترابيزة الصغيرة للتجويف اللي شمال العمود تحت المشترك وحط فوقها صندوق إخفاء السلوك (Cable Box) والكاتل والمج — الأرضية تحت المكتب تفضل نظيفة 100%.',
  },
  {
    id: 'background',
    num: '6',
    tag: 'خلفية الفيديو السينمائية',
    title: 'عش العصفور بالليد الأزرق + الشجرة والأبليك',
    posAfter: new THREE.Vector3(1.02, 1.38, -1.32),
    posBefore: new THREE.Vector3(-1.36, 1.38, -1.42),
    camPos: new THREE.Vector3(-0.72, 1.62, 1.48),
    camTarget: new THREE.Vector3(1.12, 1.12, -1.15),
    text: 'انقل كرسي المرجيحة (عش العصفور) بليده الأزرق المضيء من وراء المكتب إلى زاوية الشباك اليمين جنب الركنة والشجرة البيضاء! فكيت الزحمة وكسبت خلفية أزرق × ذهبي خرافية في فيديوهاتك.',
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
      endFov: 42,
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
    const wp = currentMode === 'after' ? hs.posAfter : hs.posBefore;
    v.copy(wp).project(camera);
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
// 9. UI CONTROLS BINDINGS
// =========================================================================
document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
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
  if (B_MATS.Mat_EggChairBlueLED) B_MATS.Mat_EggChairBlueLED.emissiveIntensity = e.target.checked ? 3.2 : 0.05;
});

document.getElementById('toggle-bias').addEventListener('change', (e) => {
  const on = e.target.checked && currentMode === 'after';
  biasLight.visible = on;
  if (B.Desk_BiasLED) B.Desk_BiasLED.visible = on;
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

// Start side panel collapsed on small mobile screens so the 3D Blender room fills the phone screen!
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
// 10. RENDER LOOP
// =========================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  lerpBlenderLayout(dt);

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
