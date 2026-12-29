// Wrap-mount cho trang Next /PS01-er.
// Copy NGUYÊN VĂN nội dung khối <script type="module"> của public/PS01-er.html
// — KHÔNG dịch sang React, KHÔNG đổi hành vi. Engine Three.js (cấp cứu phản vệ ER
// 3D + vitals monitor + hold-to-administer + scoring + POST api/attempts).
//
// Bare-specifier `three` / `three/addons/` được giải qua <script type="importmap">
// mà page.tsx chèn TRƯỚC file này (giữ nguyên map trỏ unpkg CDN như bản gốc).
// Asset ngoài (CDN unpkg three.module.js, OrbitControls, RoomEnvironment) giữ
// nguyên đường dẫn; POST 'api/attempts' (tương đối) → /api/attempts → Express qua
// proxy của Next. Content lâm sàng (actionMap, scenario) hardcode trong script gốc
// → giữ nguyên tại đây (ngoài cây app), CHƯA đưa DB — xem risks.

import { gocDoc, gapBang, nheMay } from '/js/3d/may-doc.js?v=2';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { patient, oxygenMask, sculpt, ell, cap } from '/sim3d/people.js?v=2';
import { sweep, grid, merge } from '/sim3d/botany.js';

// ============================================================
// CONFIG
// ============================================================
const T0 = performance.now();

// Vital state — starts critical, improves when correct interventions chosen
const vitals = {
  sbp: 80, dbp: 50, spo2: 88, hr: 130, rr: 28,
  target: { sbp: 80, dbp: 50, spo2: 88, hr: 130, rr: 28 },
};

// Treatment progress
const done = {
  adrIM: false, adrIV: false, o2: false, fluid: false,
  diphen: false, methylp: false, salb: false, repeat: false,
};
const decisions = []; // log entries

// ============================================================
// SCENE
// ============================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeef3ee);
scene.fog = new THREE.Fog(0xeef3ee, 14, 40);

const camera = new THREE.PerspectiveCamera(44, innerWidth/innerHeight, 0.05, 100);
gocDoc(camera, 44, { rong: 0.7, nang: 0.1 });
gapBang(['#scenario', '#scenario-head'], ['#log', '#log h3']);
camera.position.set(innerWidth < innerHeight ? 1.2 : 0.5, innerWidth < innerHeight ? 2.6 : 2.15, innerWidth < innerHeight ? 3.6 : 2.75);

const MAT_DO = nheMay(THREE);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(MAT_DO);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.02, 0.86, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.51;
controls.minDistance = 1.2;
controls.maxDistance = 5.5;
controls.update();

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const sun = new THREE.DirectionalLight(0xffffff, 0.85);
sun.position.set(3, 4, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -4; sun.shadow.camera.right = 4;
sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -3;
sun.shadow.bias = -0.0005;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xc8e1ff, 0.3);
fill.position.set(-2, 3, -1);
scene.add(fill);

// ER ceiling exam light (warm)
const spot = new THREE.SpotLight(0xfff5e0, 0.9, 10, Math.PI/5.5, 0.4, 1.3);
spot.position.set(0, 3.6, 0.3);
spot.target.position.set(0, 1.0, 0);
spot.castShadow = true;
scene.add(spot); scene.add(spot.target);

// ============================================================
// ROOM
// ============================================================
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 8),
  new THREE.MeshStandardMaterial({ color: 0xd8dcd8, roughness: 0.92 })
);
floor.rotation.x = -Math.PI/2;
floor.receiveShadow = true;
scene.add(floor);

const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9eee7, roughness: 0.95 });
const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), wallMat);
wallBack.position.set(0, 2.25, -1.6); wallBack.receiveShadow = true;
scene.add(wallBack);

const wallSide = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), wallMat);
wallSide.position.set(-3.5, 2.25, 0); wallSide.rotation.y = Math.PI/2;
wallSide.receiveShadow = true;
scene.add(wallSide);

// Hospital tile pattern on floor (subtle grid lines)
const tileMat = new THREE.MeshBasicMaterial({ color: 0xc7ccc8 });
for (let i = -5; i <= 5; i++) {
  const ln = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.005), tileMat);
  ln.rotation.x = -Math.PI/2; ln.position.set(0, 0.001, i);
  scene.add(ln);
  const ln2 = new THREE.Mesh(new THREE.PlaneGeometry(0.005, 8), tileMat);
  ln2.rotation.x = -Math.PI/2; ln2.position.set(i, 0.001, 0);
  scene.add(ln2);
}

// ============================================================
// CÁNG CẤP CỨU + NGƯỜI BỆNH
// ============================================================
const bedGroup = new THREE.Group();
scene.add(bedGroup);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const put = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const steelMat = std(0xb9c1c8, { metalness: 0.8, roughness: 0.28 }), greyMat = std(0x59636e, { roughness: 0.5, metalness: 0.2 }), rubberMat = std(0x1f2429, { roughness: 0.8 });
const soft = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, sheen: 0.4, sheenRoughness: 0.8, envMapIntensity: 0.6 });
const W1 = [1, 1, 1];
/** Hộp bo góc (đệm, tủ, vỏ máy). */
const rbox = (w, h, d, r) => { const q = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; q.absarc(x, y, r, 0, Math.PI / 2); q.absarc(-x, y, r, Math.PI / 2, Math.PI); q.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); q.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const b = Math.min(r, d / 2 - 1e-4) * 0.6, g = new THREE.ExtrudeGeometry(q, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6, steps: 1 }); g.translate(0, 0, -(d - 2 * b) / 2); g.scale((w) / (w + 2 * b), h / (h + 2 * b), 1); return g; };
const caster = (parent, x, z) => { const t = new THREE.TorusGeometry(0.05, 0.02, 10, 22); put(parent, t, rubberMat, x, 0.07, z); put(parent, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 18).rotateX(Math.PI / 2), steelMat, x, 0.07, z); put(parent, sweep([[x, 0.07, z + 0.03], [x, 0.14, z + 0.025], [x, 0.19, z]], 0.012, 8, 6), steelMat); };
// gầm: khung đế, hai cột nâng, bốn bánh xe
put(bedGroup, rbox(1.5, 0.1, 0.5, 0.045), greyMat, 0, 0.23, 0);
[-0.72, 0.72].forEach(x => [-0.3, 0.3].forEach(z => { caster(bedGroup, x, z); put(bedGroup, new THREE.BoxGeometry(0.07, 0.04, 0.12), greyMat, x, 0.2, z * 0.8); }));
[-0.42, 0.42].forEach(x => { put(bedGroup, new THREE.CylinderGeometry(0.07, 0.07, 0.24, 24), greyMat, x, 0.38, 0); put(bedGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.18, 24), steelMat, x, 0.57, 0); });
put(bedGroup, rbox(1.98, 0.05, 0.74, 0.02), greyMat, 0, 0.655, 0);
// đệm, ga trải có nếp, gối và gối kê chân
put(bedGroup, rbox(1.96, 0.11, 0.74, 0.045), std(0x2f5d73, { roughness: 0.55 }), 0, 0.735, 0);
{ const g = grid(90, 40, (u, v) => { const x = (u - 0.5) * 1.72, q = (v - 0.5) * 1.12, e = Math.abs(q) - 0.375, over = Math.max(0, e); return [x, 0.7965 - over * 1.0 + 0.0025 * Math.sin(x * 23 + q * 11) * Math.sin(q * 17 - x * 6), Math.sign(q) * (Math.min(Math.abs(q), 0.375) + Math.min(over, 0.006) + over * 0.05 * (1 + Math.sin(x * 38)))]; }); const m = soft(0xe9f0f4); m.side = THREE.DoubleSide; put(bedGroup, g, m); }
put(bedGroup, sculpt([ell([0, 0, 0], [0.17, 0.05, 0.27], 0.02), ell([-0.03, 0.02, 0], [0.1, 0.045, 0.2], 0.03)], 0.012, W1, { warp: (x, y, z) => 0.004 * Math.sin(x * 34 + z * 13) }), soft(0xf4f7f8), -0.72, 0.812, 0);
put(bedGroup, sculpt([cap([-0.12, 0, -0.24], [-0.12, 0, 0.24], 0.055, 0.055, 0.05), cap([0.12, 0, -0.24], [0.12, 0, 0.24], 0.055, 0.055, 0.05), ell([0, 0, 0], [0.2, 0.06, 0.29], 0.04)], 0.014, W1), soft(0xc3dbe6), 0.6, 0.862, 0);
// thanh chắn: bên trong dựng lên, bên ngoài hạ xuống để thao tác
[[-0.41, 0.80, 1], [0.41, 0.50, 0]].forEach(([z, y, up]) => { put(bedGroup, sweep([[-0.62, y, z], [-0.6, y + 0.2, z], [-0.5, y + 0.235, z], [0, y + 0.235, z], [0.5, y + 0.235, z], [0.6, y + 0.2, z], [0.62, y, z]], 0.014, 60, 10), steelMat); [-0.3, 0, 0.3].forEach(x => put(bedGroup, new THREE.CylinderGeometry(0.008, 0.008, 0.235, 10), steelMat, x, y + 0.118, z)); put(bedGroup, rbox(1.3, 0.035, 0.03, 0.012), greyMat, 0, y, z); });
[-1.0, 1.0].forEach(x => put(bedGroup, sweep([[x, 0.66, -0.3], [x * 1.04, 0.9, -0.3], [x * 1.045, 0.95, -0.24], [x * 1.045, 0.95, 0.24], [x * 1.04, 0.9, 0.3], [x, 0.66, 0.3]], 0.015, 50, 10), steelMat));

// NGƯỜI BỆNH — phù môi mí, đỏ da, mày đay; nằm đầu bằng, chân kê cao
const pt = patient();
pt.g.position.set(0, 0.925, 0);
scene.add(pt.g);
const lipMat = pt.lips;
const world = (v) => v.clone().add(pt.g.position);

// Đầu giường: hộp khí y tế, ổ điện; rèm ngăn; đồng hồ
{
  const panel = new THREE.Group(); panel.position.set(-0.15, 1.72, -1.57); scene.add(panel);
  put(panel, rbox(2.5, 0.24, 0.07, 0.03), std(0xf3f5f5, { roughness: 0.4 }), 0, 0, 0); put(panel, new THREE.BoxGeometry(2.4, 0.03, 0.02), std(0x6aa7b8), 0, -0.09, 0.035);
  [[-0.95, 0x2f9e5b], [-0.78, 0x2f9e5b], [-0.55, 0xd9b33a], [-0.38, 0xdfe3e6]].forEach(([x, c]) => { put(panel, new THREE.CylinderGeometry(0.043, 0.043, 0.03, 28).rotateX(Math.PI / 2), std(c), x, 0.02, 0.045); put(panel, new THREE.CylinderGeometry(0.018, 0.018, 0.05, 18).rotateX(Math.PI / 2), steelMat, x, 0.02, 0.05); });
  [0.1, 0.28, 0.46, 0.64].forEach(x => { put(panel, rbox(0.13, 0.1, 0.012, 0.012), std(0xffffff, { roughness: 0.35 }), x, 0.02, 0.04); [-0.018, 0.018].forEach(d => put(panel, new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10).rotateX(Math.PI / 2), rubberMat, x + d, 0.02, 0.047)); });
  put(scene, new THREE.BoxGeometry(12, 0.16, 0.03), std(0x9fc4c9, { roughness: 0.7 }), 0, 0.95, -1.585); put(scene, new THREE.BoxGeometry(0.03, 0.16, 8), std(0x9fc4c9, { roughness: 0.7 }), -3.485, 0.95, 0);
  const cloth = soft(0x8fc0c4); cloth.side = THREE.DoubleSide;
  put(scene, grid(160, 12, (u, v) => [-2.05 + 0.055 * Math.sin(u * 62) * (0.75 + 0.25 * v), 2.55 - 2.2 * v, -1.5 + u * 1.7 + 0.02 * Math.sin(u * 124)]), cloth); put(scene, new THREE.CylinderGeometry(0.014, 0.014, 2.2, 10).rotateX(Math.PI / 2), steelMat, -2.05, 2.58, -0.5);
}

// Breathing motion target
let breathT = 0;

// ============================================================
// VITALS MONITOR (on stand next to bed)
// ============================================================
const monGroup = new THREE.Group();
monGroup.position.set(0.5, 0, -0.95);
scene.add(monGroup);

// Stand
const standMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.6, roughness: 0.5 });
const monStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 16), standMat);
monStand.position.set(0, 0.7, 0);
monGroup.add(monStand);
const monBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24), standMat);
monBase.position.set(0, 0.02, 0);
monGroup.add(monBase);

// Monitor body
const monBodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 });
const monBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.08), monBodyMat);
monBody.position.set(0, 1.42, 0);
monBody.castShadow = true;
monGroup.add(monBody);

// Screen — dynamic canvas texture
const screenCanvas = document.createElement('canvas');
screenCanvas.width = 480; screenCanvas.height = 320;
const screenCtx = screenCanvas.getContext('2d');
const screenTex = new THREE.CanvasTexture(screenCanvas);
screenTex.colorSpace = THREE.SRGBColorSpace;
const screen = new THREE.Mesh(
  new THREE.PlaneGeometry(0.42, 0.28),
  new THREE.MeshBasicMaterial({ map: screenTex })
);
screen.position.set(0, 1.42, 0.041);
monGroup.add(screen);

// ECG trace history
const ecgHistory = new Array(120).fill(0);
let ecgPhase = 0;

function drawScreen() {
  const c = screenCtx;
  c.fillStyle = '#0a0e14';
  c.fillRect(0, 0, 480, 320);

  // Top status bar
  c.fillStyle = '#16a34a';
  c.font = 'bold 14px monospace';
  c.fillText('● MONITOR  PATIENT 28F  ER-BED-3', 10, 20);
  c.fillStyle = '#9ca3af';
  c.font = '11px monospace';
  c.fillText(formatTime(), 380, 20);

  // ECG (top half)
  c.strokeStyle = '#22c55e';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i < ecgHistory.length; i++) {
    const x = (i / ecgHistory.length) * 460 + 10;
    const y = 100 - ecgHistory[i] * 35;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // SpO2 plethysmography (mid)
  c.strokeStyle = '#fb923c';
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < ecgHistory.length; i++) {
    const x = (i / ecgHistory.length) * 460 + 10;
    const t = i / ecgHistory.length;
    // pulse wave shape, scaled by SpO2 health
    const amp = Math.max(0.3, (vitals.spo2 - 70) / 30);
    const phase = t * 4 + ecgPhase * 0.5;
    const y = 175 - Math.sin(phase) * 18 * amp - Math.max(0, Math.cos(phase * 1.4)) * 8 * amp;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // Bottom: numeric values
  const bp = `${Math.round(vitals.sbp)}/${Math.round(vitals.dbp)}`;
  c.fillStyle = vitals.sbp < 90 ? '#ef4444' : '#22c55e';
  c.font = 'bold 38px monospace';
  c.fillText(bp, 10, 270);
  c.fillStyle = '#6b7280'; c.font = '10px monospace';
  c.fillText('NIBP mmHg', 10, 285);

  c.fillStyle = vitals.spo2 < 92 ? '#f59e0b' : '#22c55e';
  c.font = 'bold 38px monospace';
  c.fillText(Math.round(vitals.spo2), 170, 270);
  c.fillStyle = '#6b7280'; c.font = '10px monospace';
  c.fillText('SpO₂ %', 170, 285);

  c.fillStyle = (vitals.hr > 120 || vitals.hr < 50) ? '#ef4444' : '#22c55e';
  c.font = 'bold 38px monospace';
  c.fillText(Math.round(vitals.hr), 280, 270);
  c.fillStyle = '#6b7280'; c.font = '10px monospace';
  c.fillText('HR /min', 280, 285);

  c.fillStyle = vitals.rr > 24 ? '#f59e0b' : '#22c55e';
  c.font = 'bold 38px monospace';
  c.fillText(Math.round(vitals.rr), 390, 270);
  c.fillStyle = '#6b7280'; c.font = '10px monospace';
  c.fillText('RR /min', 390, 285);

  // Alarm bar
  if (vitals.sbp < 90 || vitals.spo2 < 92) {
    c.fillStyle = '#dc2626';
    c.fillRect(0, 295, 480, 25);
    c.fillStyle = '#fff';
    c.font = 'bold 14px monospace';
    c.fillText('!! ANAPHYLAXIS — STAGE III !!', 130, 313);
  }

  screenTex.needsUpdate = true;
}

function tickEcg() {
  // shift left
  ecgHistory.shift();
  ecgPhase += 0.1;
  // periodic QRS spike: period depends on heart rate
  const beatsPerSec = vitals.hr / 60;
  const samplesPerBeat = 60 / beatsPerSec; // 30Hz
  const phase = (ecgPhase * 60 / samplesPerBeat) % 1;
  let v;
  if (phase < 0.04) v = 0.3;         // P
  else if (phase > 0.10 && phase < 0.13) v = -0.4;  // Q
  else if (phase > 0.13 && phase < 0.18) v = 1.8;   // R spike
  else if (phase > 0.18 && phase < 0.22) v = -0.6;  // S
  else if (phase > 0.30 && phase < 0.38) v = 0.5;   // T
  else v = 0;
  ecgHistory.push(v + (Math.random() - 0.5) * 0.04);
}
setInterval(tickEcg, 33);

// ============================================================
// IV STAND + NaCl bag
// ============================================================
const ivGroup = new THREE.Group();
ivGroup.position.set(-0.5, 0, -0.62);
scene.add(ivGroup);
for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, x = Math.cos(a) * 0.27, z = Math.sin(a) * 0.27; put(ivGroup, sweep([[0, 0.13, 0], [x * 0.6, 0.1, z * 0.6], [x, 0.075, z]], (t) => 0.017 - 0.006 * t, 10, 8), steelMat); put(ivGroup, new THREE.SphereGeometry(0.03, 16, 12), rubberMat, x, 0.03, z); }
put(ivGroup, new THREE.CylinderGeometry(0.014, 0.014, 1.15, 16), steelMat, 0, 0.68, 0); put(ivGroup, new THREE.CylinderGeometry(0.009, 0.009, 1.0, 14), steelMat, 0, 1.7, 0); put(ivGroup, new THREE.CylinderGeometry(0.02, 0.02, 0.06, 16), greyMat, 0, 1.25, 0);
[1, -1].forEach(k => put(ivGroup, sweep([[0, 2.19, 0], [0.07 * k, 2.22, 0], [0.11 * k, 2.2, 0], [0.115 * k, 2.165, 0], [0.095 * k, 2.15, 0]], 0.0055, 24, 8), steelMat));
// túi dịch truyền: vỏ mềm, mức dịch hạ dần khi đang truyền
const bagMat = new THREE.MeshPhysicalMaterial({ color: 0xeaf5fa, transparent: true, opacity: 0.45, roughness: 0.15, clearcoat: 0.8, side: THREE.DoubleSide, depthWrite: false });
const fluidMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f1, transparent: true, opacity: 0.6, roughness: 0.05, clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.02)] });
renderer.localClippingEnabled = true;
const bagX = 0.1, bagPrims = [ell([0, 0, 0], [0.078, 0.15, 0.03], 0.02), cap([-0.055, 0.1, 0], [0.055, 0.1, 0], 0.018, 0.018, 0.04), cap([-0.05, -0.1, 0], [0.05, -0.1, 0], 0.018, 0.018, 0.04)];
const salineBag = put(ivGroup, sculpt(bagPrims, 0.007, W1), bagMat, bagX, 1.97, 0); salineBag.castShadow = false;
put(ivGroup, sculpt(bagPrims, 0.007, W1).scale(0.94, 0.96, 0.9), fluidMat, bagX, 1.97, 0).castShadow = false;
const bagLabelCanvas = document.createElement('canvas');
bagLabelCanvas.width = 512; bagLabelCanvas.height = 640;
{ const c = bagLabelCanvas.getContext('2d'); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(0, 0, 512, 640); c.fillStyle = '#0b5c8a'; c.fillRect(0, 0, 512, 120); c.fillStyle = '#fff'; c.font = 'bold 62px sans-serif'; c.fillText('NaCl 0,9%', 34, 82); c.fillStyle = '#10202c'; c.font = 'bold 92px sans-serif'; c.fillText('500 mL', 34, 240); c.font = '38px sans-serif'; c.fillText('Natri clorid 0,9%', 34, 320); c.fillText('Dung dịch tiêm truyền', 34, 372); c.fillText('Đẳng trương, vô khuẩn', 34, 424); c.fillStyle = '#0b5c8a'; for (let i = 0; i < 5; i++) c.fillRect(430, 180 + i * 90, 50, 5); }
const bagLabelTex = new THREE.CanvasTexture(bagLabelCanvas); bagLabelTex.colorSpace = THREE.SRGBColorSpace; bagLabelTex.anisotropy = 8;
put(ivGroup, new THREE.PlaneGeometry(0.095, 0.12), new THREE.MeshBasicMaterial({ map: bagLabelTex, transparent: true }), bagX, 1.985, 0.034).castShadow = false;
// buồng nhỏ giọt, khoá, dây truyền tới tĩnh mạch khuỷu tay
put(ivGroup, new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), bagMat, bagX, 1.8, 0); put(ivGroup, new THREE.CylinderGeometry(0.012, 0.01, 0.07, 18), bagMat, bagX, 1.745, 0);
const drop = put(ivGroup, new THREE.SphereGeometry(0.0035, 10, 8), fluidMat.clone(), bagX, 1.77, 0); drop.material.clippingPlanes = null; drop.material.opacity = 0.95; drop.visible = false;
const vein = world(pt.elbow), tubeMat = new THREE.MeshPhysicalMaterial({ color: 0xf4fafc, roughness: 0.2, transparent: true, opacity: 0.8, clearcoat: 1 });
put(scene, sweep([[-0.5 + bagX, 1.71, -0.62], [-0.39, 1.4, -0.6], [-0.36, 1.12, -0.52], [-0.28, 1.0, -0.4], [vein.x + 0.06, vein.y + 0.05, vein.z - 0.02], [vein.x, vein.y + 0.012, vein.z]], 0.0034, 90, 7), tubeMat);
put(scene, rbox(0.05, 0.035, 0.004, 0.006).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), vein.x, vein.y + 0.012, vein.z);
put(ivGroup, rbox(0.03, 0.05, 0.02, 0.006), std(0x3d7fb0), bagX + 0.007, 1.45, 0.02);

// ============================================================
// O2 TANK + MASK
// ============================================================
const o2Group = new THREE.Group();
o2Group.position.set(-1.4, 0, 0.4);
scene.add(o2Group);

const o2Mat = new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.4, roughness: 0.45 });
const o2Tank = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.65, 24), o2Mat);
o2Tank.position.set(0, 0.4, 0);
o2Tank.castShadow = true;
o2Group.add(o2Tank);
const o2Top = new THREE.Mesh(new THREE.SphereGeometry(0.10, 18, 12, 0, Math.PI*2, 0, Math.PI/2), o2Mat);
o2Top.position.set(0, 0.73, 0);
o2Group.add(o2Top);
// regulator
const regMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.3 });
const reg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), regMat);
reg.position.set(0, 0.82, 0);
o2Group.add(reg);
// O2 label
const o2Label = makeTextLabel('O₂', 0xffffff, 0x16a34a);
o2Label.scale.set(0.16, 0.08, 1);
o2Label.position.set(0, 0.45, 0.105);
o2Group.add(o2Label);

// Mặt nạ có túi dự trữ: treo ở bình; khi ra y lệnh thở oxy thì úp lên mặt người bệnh
const o2Mask = oxygenMask();
const hoseMat = new THREE.MeshPhysicalMaterial({ color: 0xa9dcbd, transparent: true, opacity: 0.85, roughness: 0.3, clearcoat: 0.6 });
let o2Hose = null;
function placeMask(on) {
  if (o2Hose) { scene.remove(o2Hose); o2Hose.geometry.dispose(); }
  if (on) { // hệ của người nằm: trên đầu là −X, trước mặt là +Y
    const m = world(pt.mouth); o2Mask.matrixAutoUpdate = false;
    o2Mask.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(m.x - 0.008, m.y - 0.012, m.z);
    o2Hose = put(scene, sweep([[-1.32, 0.86, 0.42], [-1.2, 0.98, 0.45], [-0.98, 0.86, 0.42], [m.x + 0.12, 0.95, 0.24], [m.x + 0.09, m.y + 0.035, 0.05], [m.x + 0.045, m.y + 0.03, 0]], 0.0055, 80, 8), hoseMat);
  } else {
    o2Mask.matrixAutoUpdate = true; o2Mask.position.set(-1.27, 0.8, 0.52); o2Mask.rotation.set(0, 0.35, 0);
    o2Hose = put(scene, sweep([[-1.32, 0.86, 0.42], [-1.24, 0.92, 0.5], [-1.24, 0.84, 0.56], [-1.265, 0.765, 0.555]], 0.0055, 40, 8), hoseMat);
  }
}
scene.add(o2Mask); placeMask(false);
// lưu lượng kế + đồng hồ áp
put(o2Group, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24).rotateX(Math.PI / 2), std(0xf5f5f5, { roughness: 0.3 }), -0.045, 0.86, 0.07); put(o2Group, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 16), new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.6, clearcoat: 1 }), 0.055, 0.88, 0.05);

// Bơm tiêm adrenalin: hiện ở mặt trước–ngoài đùi khi tiêm bắp
const jab = new THREE.Group(); jab.visible = false; scene.add(jab);
put(jab, new THREE.CylinderGeometry(0.0075, 0.0075, 0.075, 18), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, clearcoat: 1, roughness: 0.1 }), 0, 0.075, 0); put(jab, new THREE.CylinderGeometry(0.0009, 0.0009, 0.035, 8), steelMat, 0, 0.02, 0); const plunger = put(jab, merge([new THREE.CylinderGeometry(0.0035, 0.0035, 0.08, 10), new THREE.CylinderGeometry(0.011, 0.011, 0.003, 20).translate(0, 0.04, 0), new THREE.CylinderGeometry(0.0068, 0.0068, 0.008, 16).translate(0, -0.04, 0)]), std(0xf2f4f5), 0, 0.14, 0); put(jab, new THREE.CylinderGeometry(0.004, 0.0065, 0.014, 14), std(0x3b82c4), 0, 0.036, 0);
let jabT = -1, seen = { adr: 0, o2: false };

// ============================================================
// CRASH CART with vials
// ============================================================
const cartGroup = new THREE.Group();
cartGroup.position.set(1.55, 0, 0.35);
scene.add(cartGroup);

const redMat = std(0xc9302c, { roughness: 0.4, metalness: 0.05 });
put(cartGroup, rbox(0.6, 0.72, 0.44, 0.03), redMat, 0, 0.49, 0); put(cartGroup, rbox(0.64, 0.03, 0.48, 0.012), std(0xf1f3f4, { roughness: 0.35 }), 0, 0.865, 0);
put(cartGroup, sweep([[-0.31, 0.88, 0.22], [-0.31, 0.92, 0.2], [-0.31, 0.92, -0.2], [-0.29, 0.92, -0.225], [0.29, 0.92, -0.225], [0.31, 0.92, -0.2], [0.31, 0.92, 0.2], [0.31, 0.88, 0.22]], 0.006, 60, 8), steelMat);
['THUỐC CẤP CỨU', 'ĐƯỜNG THỞ', 'TIÊM TRUYỀN', 'DỊCH TRUYỀN'].forEach((t, i) => {
  const h = i < 2 ? 0.12 : 0.18, y = [0.77, 0.64, 0.48, 0.29][i];
  put(cartGroup, rbox(0.54, h, 0.02, 0.012), std(0xdb4a43, { roughness: 0.38 }), 0, y, 0.222); put(cartGroup, sweep([[-0.09, y - h * 0.18, 0.232], [-0.085, y - h * 0.18, 0.255], [0.085, y - h * 0.18, 0.255], [0.09, y - h * 0.18, 0.232]], 0.006, 20, 8), steelMat);
  const c = document.createElement('canvas'); c.width = 512; c.height = 80; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 512, 80); q.fillStyle = '#7a1512'; q.font = 'bold 46px sans-serif'; q.textAlign = 'center'; q.fillText(t, 256, 57); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; put(cartGroup, new THREE.PlaneGeometry(0.21, 0.033), new THREE.MeshStandardMaterial({ map: x, roughness: 0.6 }), 0, y + h * 0.26, 0.2335).castShadow = false;
});
[-0.24, 0.24].forEach(x => [-0.16, 0.16].forEach(z => caster(cartGroup, x, z)));

// Vials on top of cart
const vialDefs = [
  { name: 'ADRENALIN', sub: '1 mg/1 mL', color: 0xfacc15, x: -0.22 },
  { name: 'DIPHENHYDRAMIN', sub: '50 mg/mL', color: 0xa78bfa, x: -0.09 },
  { name: 'METHYLPRED', sub: '125 mg', color: 0xf472b6, x: 0.04 },
  { name: 'SALBUTAMOL', sub: '5 mg neb', color: 0x14b8a6, x: 0.17 },
];
vialDefs.forEach(v => {
  const vGroup = new THREE.Group();
  vGroup.position.set(v.x, 0.91, -0.05);
  cartGroup.add(vGroup);
  const vialGlass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 0.85, thickness: 0.2,
    roughness: 0.08, metalness: 0, ior: 1.5,
  });
  const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 18), vialGlass);
  vial.castShadow = true;
  vGroup.add(vial);
  // cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.015, 18),
    new THREE.MeshStandardMaterial({ color: v.color, metalness: 0.6, roughness: 0.4 }));
  cap.position.y = 0.042;
  vGroup.add(cap);
  // label
  const lblCanvas = document.createElement('canvas');
  lblCanvas.width = 128; lblCanvas.height = 64;
  const lc = lblCanvas.getContext('2d');
  lc.fillStyle = '#fff'; lc.fillRect(0,0,128,64);
  lc.fillStyle = '#' + v.color.toString(16).padStart(6,'0'); lc.fillRect(0,0,128,14);
  lc.fillStyle = '#000'; lc.font = 'bold 11px sans-serif';
  lc.fillText(v.name, 4, 28);
  lc.font = '9px sans-serif';
  lc.fillText(v.sub, 4, 42);
  const lblTex = new THREE.CanvasTexture(lblCanvas);
  const lblMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.04, 0.02),
    new THREE.MeshBasicMaterial({ map: lblTex })
  );
  lblMesh.position.set(0, 0.0, 0.019);
  vGroup.add(lblMesh);
});

// Syringes (laid out)
for (let i = 0; i < 3; i++) {
  const syrGroup = new THREE.Group();
  syrGroup.position.set(-0.15 + i*0.1, 0.89, 0.12);
  cartGroup.add(syrGroup);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.7, roughness: 0.1 }));
  barrel.rotation.z = Math.PI/2;
  syrGroup.add(barrel);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.03, 8),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9 }));
  needle.rotation.z = Math.PI/2;
  needle.position.x = 0.055;
  syrGroup.add(needle);
}

// ============================================================
// Helper — text label sprite
// ============================================================
function makeTextLabel(text, fg = 0xffffff, bg = 0x000000) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + bg.toString(16).padStart(6,'0');
  ctx.fillRect(0,0,256,128);
  ctx.fillStyle = '#' + fg.toString(16).padStart(6,'0');
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 128, 90);
  const tex = new THREE.CanvasTexture(c);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
}

// ============================================================
// UI BINDINGS
// ============================================================
const elBP   = document.getElementById('m-bp');
const elSPO2 = document.getElementById('m-spo2');
const elHR   = document.getElementById('m-hr');
const elRR   = document.getElementById('m-rr');
const elSBP   = document.getElementById('s-bp');
const elSSPO2 = document.getElementById('s-spo2');
const elSHR   = document.getElementById('s-hr');
const elSRR   = document.getElementById('s-rr');
const elMonitor = document.getElementById('vitals-monitor');
const elTimeline = document.getElementById('timeline');
const elTimer = document.getElementById('timer');
const elAlarm = document.getElementById('alarm');
const submitBtn = document.getElementById('submit-btn');

function formatTime() {
  const sec = Math.floor((performance.now() - T0) / 1000);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function refreshVitals() {
  // Ease towards target
  const k = 0.06;
  vitals.sbp  += (vitals.target.sbp  - vitals.sbp)  * k;
  vitals.dbp  += (vitals.target.dbp  - vitals.dbp)  * k;
  vitals.spo2 += (vitals.target.spo2 - vitals.spo2) * k;
  vitals.hr   += (vitals.target.hr   - vitals.hr)   * k;
  vitals.rr   += (vitals.target.rr   - vitals.rr)   * k;

  const bp = `${Math.round(vitals.sbp)}/${Math.round(vitals.dbp)}`;
  elBP.textContent = bp;
  elSPO2.textContent = Math.round(vitals.spo2);
  elHR.textContent = Math.round(vitals.hr);
  elRR.textContent = Math.round(vitals.rr);
  elSBP.textContent = bp;
  elSSPO2.textContent = Math.round(vitals.spo2) + '%';
  elSHR.textContent = Math.round(vitals.hr);
  elSRR.textContent = Math.round(vitals.rr);

  const stable = vitals.sbp >= 95 && vitals.spo2 >= 94 && vitals.hr <= 110;
  elMonitor.classList.toggle('improving', stable);
  elAlarm.classList.toggle('on', !stable);

  elTimer.textContent = formatTime();
}
setInterval(refreshVitals, 80);

// ============================================================
// DECISION LOGIC + VITALS RESPONSE
// ============================================================
// Action specs — quality, feedback, vital deltas
const actionMap = {
  'adr-im': {
    quality: 'gold', // first-line, correct
    title: 'Adrenalin 0.5 mg IM mặt trước–ngoài đùi (1:1000)',
    feedback: 'Đúng — first-line. 0.5 mg (0.5 mL dd 1 mg/mL) IM đùi giữa cho người lớn ≥50 kg. Tác dụng <5 phút.',
    ref: 'BYT Quyết định 51/2017 · Resuscitation Council UK 2021 · ASCIA',
    cls: 'ok',
    apply: () => { vitals.target.sbp = 105; vitals.target.dbp = 68; vitals.target.spo2 = 93; vitals.target.hr = 110; vitals.target.rr = 22; },
    key: 'adrIM',
    holdMs: 1500,
  },
  'adr-iv': {
    quality: 'danger',
    title: 'Adrenalin IV bolus (KHÔNG đúng ở bước đầu)',
    feedback: '❌ KHÔNG — Adrenalin IV bolus chỉ dùng khi đã ngừng tim hoặc trong tay BS hồi sức có monitor liên tục. Nguy cơ loạn nhịp thất, NMCT, XHN. First-line vẫn là IM đùi.',
    ref: 'BYT 51/2017 · WAO 2020 — IM is first-line',
    cls: 'bad',
    apply: () => { vitals.target.hr = 160; vitals.target.sbp = Math.max(70, vitals.target.sbp - 5); }, // tachy/risk
    key: 'adrIV',
    holdMs: 2000,
  },
  'o2': {
    quality: 'gold',
    title: 'Thở O₂ mặt nạ 10 L/phút',
    feedback: 'Đúng — O₂ lưu lượng cao (mặt nạ không hít lại 10–15 L/phút) cho mọi BN phản vệ có giảm SpO₂.',
    ref: 'BYT 51/2017 Mục 5 · ASCIA',
    cls: 'ok',
    apply: () => { vitals.target.spo2 = Math.max(vitals.target.spo2, 96); vitals.target.rr = Math.min(vitals.target.rr, 20); },
    key: 'o2',
    holdMs: 1200,
  },
  'fluid': {
    quality: 'gold',
    title: 'Truyền NaCl 0.9% 500 mL nhanh (bolus)',
    feedback: 'Đúng — truyền nhanh 500–1000 mL NaCl 0.9% (10–20 mL/kg) cho tụt HA do giãn mạch + thoát mạch. Có thể lặp.',
    ref: 'BYT 51/2017 Mục 6 · RC UK 2021',
    cls: 'ok',
    apply: () => { vitals.target.sbp = Math.max(vitals.target.sbp, 110); vitals.target.dbp = Math.max(vitals.target.dbp, 70); vitals.target.hr = Math.min(vitals.target.hr, 100); },
    key: 'fluid',
    holdMs: 1500,
  },
  'diphen': {
    quality: 'secondary',
    title: 'Diphenhydramin 50 mg IM (thuốc HỖ TRỢ)',
    feedback: '⚠️ Chỉ là thuốc thứ phát — KHÔNG cứu sống, không thay thế Adrenalin. Chỉ dùng SAU khi đã tiêm Adrenalin để giảm ngứa & mề đay.',
    ref: 'AAAAI/ACAAI 2020 Joint Task Force',
    cls: 'warn',
    apply: () => { /* no vital change */ },
    key: 'diphen',
    holdMs: 1500,
  },
  'methylp': {
    quality: 'secondary',
    title: 'Methylprednisolon 80 mg IV (thuốc HỖ TRỢ)',
    feedback: '⚠️ Không phải first-line. Tác dụng sau 4–6h, dùng để giảm pha muộn (biphasic). KHÔNG được dùng thay Adrenalin.',
    ref: 'BYT 51/2017 · ASCIA 2023',
    cls: 'warn',
    apply: () => { /* no immediate vital change */ },
    key: 'methylp',
    holdMs: 1500,
  },
  'salb': {
    quality: 'secondary',
    title: 'Salbutamol khí dung 5 mg',
    feedback: '✓ Hợp lý cho co thắt phế quản tồn tại sau khi tiêm Adrenalin. Không thay thế Adrenalin.',
    ref: 'BYT 51/2017 · GINA 2024',
    cls: 'ok',
    apply: () => { vitals.target.rr = Math.min(vitals.target.rr, 18); vitals.target.spo2 = Math.max(vitals.target.spo2, 95); },
    key: 'salb',
    holdMs: 1500,
  },
  'repeat': {
    quality: 'gold',
    title: 'Lặp Adrenalin 0.5 mg IM sau 5 phút',
    feedback: 'Đúng — nếu sau 5–15 phút BN chưa đáp ứng (HA vẫn thấp, vẫn khó thở) → lặp lại liều IM ở chân đối bên. Có thể lặp ≥3 liều rồi cân nhắc infusion.',
    ref: 'BYT 51/2017 Mục 4 · RC UK 2021',
    cls: 'ok',
    apply: () => { vitals.target.sbp = Math.max(vitals.target.sbp, 118); vitals.target.dbp = Math.max(vitals.target.dbp, 78); vitals.target.hr = Math.min(vitals.target.hr, 92); vitals.target.spo2 = Math.max(vitals.target.spo2, 97); },
    key: 'repeat',
    holdMs: 1500,
  },
};

function logDecision(actId) {
  const spec = actionMap[actId];
  if (!spec) return;
  if (done[spec.key]) {
    showToast('Đã thực hiện rồi', 'warn');
    return;
  }

  // Special: if user clicks IM Adrenalin first time, alarm subsides
  done[spec.key] = true;
  spec.apply();

  decisions.push({
    t: formatTime(),
    actId,
    quality: spec.quality,
    title: spec.title,
    feedback: spec.feedback,
    ref: spec.ref,
    cls: spec.cls,
  });
  renderTimeline();
  showToast((spec.cls === 'bad' ? '❌ ' : spec.cls === 'warn' ? '⚠️ ' : '✓ ') + spec.title, spec.cls === 'bad' ? 'err' : spec.cls === 'warn' ? 'warn' : 'ok');

  // Visual: mark button as done
  const btn = document.querySelector(`.act[data-act="${actId}"]`);
  if (btn) btn.classList.add('done');

  // Enable submit when criteria reached
  checkSubmit();
}

function renderTimeline() {
  if (decisions.length === 0) {
    elTimeline.innerHTML = '<div class="empty">Chưa có y lệnh nào — bắt đầu xử trí…</div>';
    return;
  }
  elTimeline.innerHTML = decisions.map(d => `
    <div class="entry ${d.cls}">
      <div class="t">${d.t}</div>
      <div class="a">${d.title}</div>
      <div class="f">${d.feedback}</div>
      <div class="ref">📚 ${d.ref}</div>
    </div>
  `).join('');
  elTimeline.scrollTop = elTimeline.scrollHeight;
}

function checkSubmit() {
  // Allow submit if 3+ actions taken OR core triad done
  const coreDone = done.adrIM && done.o2 && done.fluid;
  const enoughActions = decisions.length >= 3;
  submitBtn.disabled = !(coreDone || enoughActions);
}

// Toast helper
const elToast = document.getElementById('toast');
let toastTimer = null;
function showToast(msg, cls = '') {
  elToast.textContent = msg;
  elToast.className = '';
  if (cls) elToast.classList.add(cls);
  elToast.style.display = 'block';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { elToast.style.display = 'none'; }, 2400);
}

// ============================================================
// HOLD-TO-ADMINISTER button binding
// ============================================================
document.querySelectorAll('.act').forEach(btn => {
  const actId = btn.dataset.act;
  const spec = actionMap[actId];
  const progressEl = btn.querySelector('.progress');
  let holdStart = 0;
  let raf = null;
  const HOLD_MS = spec.holdMs;

  const start = (e) => {
    if (btn.disabled || btn.classList.contains('done')) return;
    e && e.preventDefault();
    holdStart = performance.now();
    document.getElementById('hint').classList.add('shown');
    const step = () => {
      const elapsed = performance.now() - holdStart;
      const pct = Math.min(100, (elapsed / HOLD_MS) * 100);
      progressEl.style.width = pct + '%';
      if (elapsed >= HOLD_MS) {
        progressEl.style.width = '0%';
        document.getElementById('hint').classList.remove('shown');
        logDecision(actId);
        holdStart = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    progressEl.style.width = '0%';
    document.getElementById('hint').classList.remove('shown');
    holdStart = 0;
  };

  btn.addEventListener('mousedown', start);
  btn.addEventListener('touchstart', start, { passive: false });
  btn.addEventListener('mouseup', stop);
  btn.addEventListener('mouseleave', stop);
  btn.addEventListener('touchend', stop);
  btn.addEventListener('touchcancel', stop);
});

// ============================================================
// SUBMIT & SCORING
// ============================================================
submitBtn.addEventListener('click', () => submitResult());

function scoreCase() {
  let score = 0;
  const breakdown = [];

  // Critical correct actions
  if (done.adrIM) { score += 45; breakdown.push({ k: 'Adrenalin 0.5 mg IM (first-line)', s: '+45', ok: true }); }
  else            { breakdown.push({ k: 'Adrenalin 0.5 mg IM (first-line)', s: 'BỎ SÓT — bệnh nhân tử vong nguy cơ cao', ok: false }); }

  if (done.o2)    { score += 12; breakdown.push({ k: 'O₂ mặt nạ 10 L/phút', s: '+12', ok: true }); }
  else            { breakdown.push({ k: 'O₂ mặt nạ', s: 'thiếu', ok: false }); }

  if (done.fluid) { score += 13; breakdown.push({ k: 'Truyền NaCl 0.9% nhanh', s: '+13', ok: true }); }
  else            { breakdown.push({ k: 'Truyền dịch nhanh', s: 'thiếu', ok: false }); }

  if (done.repeat) { score += 10; breakdown.push({ k: 'Đánh giá lại + lặp Adrenalin', s: '+10', ok: true }); }
  else             { breakdown.push({ k: 'Đánh giá lại sau 5 phút', s: 'không lặp', ok: false }); }

  // Supportive (after Adrenalin only — only if Adrenalin was given)
  if (done.salb && done.adrIM)   { score += 6;  breakdown.push({ k: 'Salbutamol (hỗ trợ)', s: '+6', ok: true }); }
  if (done.diphen && done.adrIM) { score += 6;  breakdown.push({ k: 'Diphenhydramin (sau Adrenalin)', s: '+6', ok: true }); }
  if (done.methylp && done.adrIM){ score += 8;  breakdown.push({ k: 'Methylprednisolon (sau Adrenalin)', s: '+8', ok: true }); }

  // Penalties
  if (done.adrIV) {
    score -= 25;
    breakdown.push({ k: 'Tiêm Adrenalin IV bolus ở bước đầu', s: '-25 (nguy hiểm)', ok: false });
  }
  if ((done.diphen || done.methylp) && !done.adrIM) {
    score -= 20;
    breakdown.push({ k: 'Dùng antihistamin/corticoid THAY Adrenalin', s: '-20 (sai phác đồ)', ok: false });
  }

  score = Math.max(0, Math.min(100, score));
  return { score, breakdown };
}

async function submitResult() {
  const { score, breakdown } = scoreCase();
  const stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0;

  document.getElementById('r-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  document.getElementById('r-score').textContent = `${score}/100`;
  document.getElementById('result-card').classList.toggle('poor', score < 60);
  document.getElementById('r-title').textContent = score >= 90 ? '🏆 Xử trí xuất sắc'
    : score >= 70 ? '👍 Xử trí đạt yêu cầu' : score >= 50 ? '⚠️ Có sai sót — cần xem lại' : '❌ Sai phác đồ nghiêm trọng';

  document.getElementById('r-rows').innerHTML = breakdown.map(b =>
    `<div class="row ${b.ok ? 'true' : 'bad'}"><span>${b.k}</span><b>${b.s}</b></div>`
  ).join('');

  document.getElementById('r-refs').innerHTML = `
    <b>📚 Tham khảo</b>
    • Bộ Y Tế VN — Thông tư 51/2017/TT-BYT: Hướng dẫn phòng & xử trí phản vệ.<br>
    • Resuscitation Council UK — Emergency Treatment of Anaphylaxis (2021 update).<br>
    • ASCIA (Úc) — Acute Management of Anaphylaxis Guidelines (2023).<br>
    • WAO Anaphylaxis Guidance 2020.
  `;
  document.getElementById('result-modal').classList.add('open');

  // Submit attempt to backend
  const durationMs = Math.round(performance.now() - T0);
  try {
    await fetch('api/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        version: 'PS01-er-anaphylaxis',
        playerName: localStorage.getItem('tizia:playerName') || 'Ẩn danh',
        classCode: localStorage.getItem('tizia:classCode') || undefined,
        score,
        correct: score >= 70 ? 1 : 0,
        total: 1,
        durationMs,
        details: JSON.stringify({
          kind: 'anaphylaxis-er',
          done,
          decisions: decisions.map(d => ({ t: d.t, act: d.actId, quality: d.quality })),
          finalVitals: {
            sbp: Math.round(vitals.sbp), dbp: Math.round(vitals.dbp),
            spo2: Math.round(vitals.spo2), hr: Math.round(vitals.hr), rr: Math.round(vitals.rr),
          },
          stars,
        }),
      }),
    });
  } catch (e) { console.warn('submit failed', e); }
}

document.getElementById('r-again').addEventListener('click', () => location.reload());
document.getElementById('r-home').addEventListener('click', () => location.href = '/');

// ============================================================
// RENDER LOOP
// ============================================================
let lastT = performance.now();
function render3D(t) {
  const dt = (t - lastT) / 1000;
  lastT = t;

  // Patient breathing — labored when struggling, calmer when stable
  breathT += dt * (vitals.rr / 16);
  const breathAmp = vitals.spo2 < 92 ? 0.025 : 0.012;
  pt.breathe(0.5 + 0.5 * Math.sin(breathT * 2) + (breathAmp - 0.012) * 20 * Math.sin(breathT * 2));

  // Diễn biến theo y lệnh: mặt nạ oxy, dịch chảy, mũi tiêm bắp đùi
  if (done.o2 !== seen.o2) { seen.o2 = done.o2; placeMask(done.o2); }
  drop.visible = done.fluid;
  if (done.fluid) { const q = (t * 0.0022) % 1; drop.position.y = 1.772 - 0.045 * q * q; const w = fluidMat.clippingPlanes[0]; w.constant = Math.max(1.88, w.constant - dt * 0.0012); }
  const shots = (done.adrIM ? 1 : 0) + (done.repeat ? 1 : 0);
  if (shots > seen.adr) { seen.adr = shots; jabT = 0; const q = world(pt.thigh); jab.position.set(q.x, q.y, shots === 1 ? q.z : -q.z); jab.rotation.x = (shots === 1 ? 1 : -1) * 0.3; }
  if (jabT >= 0) { jabT += Math.min(dt, 0.1); const k = Math.min(1, jabT / 0.6), out = Math.max(0, jabT - 3.2) / 0.6; jab.visible = true; plunger.position.y = 0.14 - 0.045 * Math.min(1, Math.max(0, jabT - 0.8) / 1.6); jab.position.y = world(pt.thigh).y - 0.022 + (1 - k) * 0.16 + out * 0.2; if (out > 1) { jab.visible = false; jabT = -1; } }

  // If stable, slight lip color recovery
  const flush = Math.max(0, Math.min(1, (vitals.spo2 - 88) / 8));
  lipMat.color.lerp(new THREE.Color(0xb91c1c).lerp(new THREE.Color(0xe07370), flush), 0.05);

  // Screen draw
  drawScreen();

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(render3D);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  gocDoc(camera, 44, { rong: 0.7, nang: 0.1 });
  renderer.setSize(innerWidth, innerHeight);
});

requestAnimationFrame(render3D);

// Initial state pulse: critical
elAlarm.classList.add('on');

// Initial hint
setTimeout(() => showToast('🚨 BN sốc phản vệ — hãy ra y lệnh ngay!', 'err'), 600);

// Debug hook
window.__ps01 = { vitals, done, decisions, actionMap };
