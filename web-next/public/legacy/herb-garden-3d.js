// ─────────────────────────────────────────────────────────────────────────
// VƯỜN DƯỢC LIỆU 3D (/herb-garden-3d): 28 cây trồng theo điều kiện sống, cùng một thước mét.
// Bấm vào cây (hoặc biển tên) → cây ra nền trắng, phóng vừa khung, xoay xem từ ngọn tới rễ.
// Hình cây: /sim3d/vuon-cay.js. Tên, họ, nơi sống: DB collection pharm-vuon-duoc-lieu.
// Chỉ vẽ khi có thay đổi; bóng đổ tính một lần sau mỗi cây trồng xong.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { groundTex } from '/sim3d/herbs.js';
import { dungCay, donVan } from '/sim3d/vuon-cay.js';
import { rng } from '/sim3d/botany.js';

const $ = (id) => document.getElementById(id), RAD = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
const NHO = Math.min(innerWidth, innerHeight) < 600 || navigator.maxTouchPoints > 1, CAO_KHUNG = () => innerHeight;
let song = true; // trang còn mở; rời trang thì mọi vòng lặp dừng

// ── Vị trí trồng [x, z, biển lệch x, biển trước gốc z, nền cao y, xoay°] ─────
const LUONG = 0.2; // mặt đất trong luống gỗ
const CHO = {
  // hai luống nắng giữa vườn, cây cao ở luống sau
  'tieu-hoi': [-3, -0.95, 0.72, 0.4, LUONG], 'ca-doc-duoc': [-1.15, -0.95, 0.78, 0.4, LUONG], 'bach-hop': [0.7, -0.95, 0.72, 0.4, LUONG], 'ich-mau': [2.5, -0.95, 0.72, 0.4, LUONG],
  'lay-on': [-3, 1.45, 0.72, 0.4, LUONG], 'cai-canh': [-1.15, 1.45, 0.72, 0.4, LUONG], 'dai-mach': [0.7, 1.45, 0.72, 0.4, LUONG], 'cuc-hoa-vang': [2.5, 1.45, 0.72, 0.4, LUONG],
  // nương cát khô
  'cam-thao': [5.7, 2, 0.62, 0.5, 0], 'dua-can': [7.3, 2, 0.75, 0.45, 0],
  // ao và bờ ao
  sen: [-7.4, 0.4, 1.35, 2.25, 0], 'diep-ca': [-5.1, 2.9, 0.95, 0.5, 0], 'bac-ha': [-4.75, 0.7, 0.05, 0.62, 0],
  // dưới tán long não
  gung: [10.2, -2.3, 0.75, 0.5, 0], rieng: [9.9, -4.1, 0.75, 0.5, 0], 'nhan-sam': [5.9, -1.9, 0.98, 0.78, 0], 'ban-ha-nam': [8, -2.3, 0.72, 0.5, 0], 'ca-phe': [6.4, -4.4, 0.85, 0.7, 0],
  // giàn leo
  'dau-van-trang': [-6.4, -4, 0.4, 0.5, 0], 'muop-dang': [-4.4, -4, 0.4, 0.5, 0], 'ha-thu-o': [-2.4, -4, 0.4, 0.5, 0], 'cu-mai': [-0.4, -4, 0.4, 0.5, 0],
  // cây gỗ phía sau
  cau: [-12.6, -9.6, 0.6, 0.6, 0], buoi: [-6.6, -8.4, 0.9, 1.6, 0], dao: [-1.4, -8.6, 0.9, 1.5, 0], 'dau-tam': [2.7, -6.2, 0.7, 1.1, 0], 'dam-but': [10.6, 1, -1.35, 1, 0], 'long-nao': [8.5, -5.4, -0.95, 0.75, 0],
};
// Trồng thêm vài khóm cùng loài cho luống đầy đặn: [lệch x, lệch z, cỡ, xoay]. Dùng chung lưới với khóm chính.
const HAI = [[-0.42, -0.2, 0.9, 70], [0.4, -0.28, 0.84, 200]];
const KHOM = { 'tieu-hoi': HAI, 'ich-mau': HAI, 'cai-canh': HAI, 'dai-mach': [...HAI, [0.02, -0.34, 0.94, 120]], 'cuc-hoa-vang': HAI, 'lay-on': [[0.35, -0.3, 0.92, 20]], 'bach-hop': [[-0.3, -0.25, 0.92, 100]], 'ca-doc-duoc': [], 'cam-thao': [[-0.65, -0.35, 0.9, 60], [0.3, -0.6, 0.85, 220]], 'dua-can': [[-0.5, 0.15, 0.9, 40], [0.1, -0.5, 1, 130], [-0.45, -0.42, 0.85, 250], [0.55, -0.25, 0.95, 310]], 'nhan-sam': [[-0.15, 0.3, 0.9, 120], [0.35, -0.35, 1, 40]], 'ban-ha-nam': [[-0.75, -0.5, 1, 90], [0.3, -0.75, 0.9, 200]], gung: [[-0.5, -0.75, 0.95, 60]], rieng: [[-0.75, -0.4, 0.92, 80]], 'ca-phe': [[-1.1, 0.5, 0.75, 70]] };
const AO = { x: -7.4, z: 0.5, rx: 2.15, rz: 1.9 }, CAT = { x: 6.7, z: 2.15, rx: 2.1, rz: 1.25 }, MUN = { x: 8.3, z: -3.6, rx: 4.5, rz: 3 };
const trong = (o, x, z, k = 1) => ((x - o.x) / o.rx / k) ** 2 + ((z - o.z) / o.rz / k) ** 2 < 1;

// ── Khung vẽ ───────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true }); const NET = () => Math.min(devicePixelRatio, 2); renderer.setPixelRatio(NET()); renderer.setSize(innerWidth, CAO_KHUNG());
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; document.body.appendChild(renderer.domElement);
const cv = renderer.domElement, env = (() => { const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose(); return t; })();
let canVe = 2, cham = 0, yeu = false, veCuoi = 0; const ve = (n = 2) => { canVe = Math.max(canVe, n); };

const vuon = new THREE.Scene(); vuon.background = new THREE.Color(0xbfe0f0); vuon.fog = new THREE.Fog(0xcfe6dc, 26, 90); vuon.environment = env;
vuon.add(new THREE.HemisphereLight(0xeaf6ff, 0x6b8f4e, 0.55));
const nangV = new THREE.DirectionalLight(0xfff1d0, 1.9); nangV.position.set(-6, 20, 4.5); nangV.castShadow = true; nangV.shadow.mapSize.setScalar(NHO ? 2048 : 4096); nangV.shadow.bias = -0.0005; nangV.shadow.normalBias = 0.02; Object.assign(nangV.shadow.camera, { left: -14, right: 14, top: 13, bottom: -11, near: 4, far: 42 }); vuon.add(nangV);

const mayV = new THREE.PerspectiveCamera(50, innerWidth / CAO_KHUNG(), 0.05, 120), NHIN = V(0, 1.35, -1.5);
const datMay = () => { const doc = innerWidth < innerHeight; mayV.position.set(0, doc ? 5.2 : 3.5, doc ? 13.5 : 10.6); }; datMay();
const lai = new OrbitControls(mayV, cv); lai.target.copy(NHIN); lai.enableDamping = true; lai.dampingFactor = 0.09; lai.minDistance = 0.8; lai.maxDistance = 24; lai.maxPolarAngle = Math.PI * 0.487; lai.screenSpacePanning = false; lai.zoomToCursor = true;
lai.addEventListener('change', () => { const t = lai.target; t.set(THREE.MathUtils.clamp(t.x, -11, 11), THREE.MathUtils.clamp(t.y, 0.1, 6), THREE.MathUtils.clamp(t.z, -9, 4)); ve(); });

// ── Nền đất ────────────────────────────────────────────────────────────────
const chat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0.4, ...o });
/** Vệt đất mép nhoè tự nhiên, nằm sát mặt cỏ. */
function vetDat(o, mau, cham, y, soi = 0, tranh = null) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(mau + o.x), tb = Math.sqrt(o.rx * o.rz);
  for (let i = 0; i < 2600; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * S * 0.44 * (1 + 0.07 * Math.sin(a * 5 + o.x) + 0.05 * Math.sin(a * 9)), px = S / 2 + Math.cos(a) * d, py = S / 2 + Math.sin(a) * d, R = 14 + r() * 26, q = x.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, mau); q.addColorStop(1, mau + '00'); x.fillStyle = q; x.fillRect(px - R, py - R, 2 * R, 2 * R); }
  x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 9000; i++) { x.fillStyle = cham[Math.floor(r() * cham.length)]; x.globalAlpha = 0.2 + r() * 0.45; x.beginPath(); x.ellipse(r() * S, r() * S, (0.8 + r() * 2.4) * tb / o.rx, (0.6 + r() * 1.6) * tb / o.rz, 0, 0, 7); x.fill(); }
  if (tranh) { x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(S / 2 + (tranh.x - o.x) / (o.rx * 2.4) * S, S / 2 + (tranh.z - o.z) / (o.rz * 2.4) * S, tranh.rx / (o.rx * 2.4) * S, tranh.rz / (o.rz * 2.4) * S, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(o.rx * 2.4, o.rz * 2.4), chat(t, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 * y })); m.rotation.x = -Math.PI / 2; m.position.set(o.x, 0.002 * y, o.z); m.renderOrder = y; m.receiveShadow = true; vuon.add(m);
  if (soi) { const g = new THREE.IcosahedronGeometry(1, 1), I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95 }), soi), M = new THREE.Object3D(), k = new THREE.Color(); for (let i = 0; i < soi; i++) { const a = r() * 6.283, d = Math.sqrt(r()); M.position.set(o.x + Math.cos(a) * d * o.rx * 0.96, 0.004, o.z + Math.sin(a) * d * o.rz * 0.96); M.rotation.set(0, r() * 6, 0); const s = 0.01 + 0.035 * r() ** 4; M.scale.set(s * 1.3, s * 0.6, s); M.updateMatrix(); I.setMatrixAt(i, M.matrix); I.setColorAt(i, k.setHSL(0.09 + r() * 0.03, 0.12 + r() * 0.16, 0.28 + r() * 0.22)); } I.castShadow = I.receiveShadow = true; I.raycast = () => {}; vuon.add(I); }
}
function troi() {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H), r = rng('troi'); g.addColorStop(0, '#7fbde2'); g.addColorStop(0.6, '#bfe0f0'); g.addColorStop(1, '#e3f1ee'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const cx = r() * W, cy = H * (0.12 + 0.38 * r()), s = 30 + r() * 50; for (let j = 0; j < 14; j++) { const px = cx + (r() - 0.5) * s * 5, py = cy + (r() - 0.5) * s * 0.7, R = s * (0.5 + r() * 0.8), q = x.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(px - R, py - R, 2 * R, 2 * R); } }
  [['#a9cdbb', 86, 50], ['#86b48d', 60, 34], ['#6b9f63', 36, 22]].forEach(([mau, cao, co]) => { x.fillStyle = mau; for (let i = 0; i < 420; i++) { const px = i / 420 * W, y = H - cao * (0.65 + 0.35 * Math.sin(px / W * 6.283 * 5 + co) * Math.sin(px / W * 6.283 * 3)), R = co * (0.35 + r() * 0.5); for (const o of [0, -W, W]) { x.beginPath(); x.arc(px + o, y + r() * 12, R, 0, 7); x.fill(); } x.fillRect(px - 4, y, 14, H - y); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, 30, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); m.position.y = 14.4; m.raycast = () => {}; vuon.add(m);
}
function nenDat() {
  troi();
  // mặt cỏ khoét lỗ ở ao
  const s = new THREE.Shape(); s.moveTo(-45, -45); s.lineTo(45, -45); s.lineTo(45, 45); s.lineTo(-45, 45); s.closePath(); const lo = new THREE.Path(); lo.absellipse(AO.x, -AO.z, AO.rx, AO.rz, 0, Math.PI * 2); s.holes.push(lo);
  const g = new THREE.ShapeGeometry(s, 64), m = new THREE.Mesh(g, chat(groundTex('co', 0.32, 0.32))); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; vuon.add(m);
  // ao: lòng bùn, bờ đá, mặt nước
  const day = new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); day.scale(AO.rx * 1.01, 0.5, AO.rz * 1.01); const D = new THREE.Mesh(day, chat(groundTex('dat', 6, 2), { side: THREE.DoubleSide, color: 0x8a8468 })); D.position.set(AO.x, 0.01, AO.z); D.receiveShadow = true; vuon.add(D);
  const nuoc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshPhysicalMaterial({ color: 0x3f6a58, roughness: 0.08, transparent: true, opacity: 0.78, envMapIntensity: 1.1 })); nuoc.rotation.x = -Math.PI / 2; nuoc.scale.set(AO.rx, AO.rz, 1); nuoc.position.set(AO.x, -0.045, AO.z); nuoc.receiveShadow = true; vuon.add(nuoc);
  const r = rng('da'), n = 96, I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.5 }), n), M = new THREE.Object3D(), k = new THREE.Color(); { const p = I.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), q = 1 + 0.12 * Math.sin(v.x * 4 + 1) * Math.cos(v.z * 3.7) + 0.08 * Math.sin(v.y * 6 + v.x * 3); p.setXYZ(i, v.x * q, v.y * q, v.z * q); } I.geometry.computeVertexNormals(); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.05, q = 1.02 + r() * 0.05, s = 0.09 + r() * 0.07; M.position.set(AO.x + Math.cos(a) * AO.rx * q, -0.02 + r() * 0.03, AO.z + Math.sin(a) * AO.rz * q); M.rotation.set(r() * 0.4, r() * 6, r() * 0.4); M.scale.set(s * 1.5, s * 0.75, s * 1.1); M.updateMatrix(); I.setMatrixAt(i, M.matrix); I.setColorAt(i, k.setHSL(0.09, 0.04 + r() * 0.08, 0.17 + r() * 0.16)); } I.castShadow = I.receiveShadow = true; I.raycast = () => {}; vuon.add(I);
  vetDat({ x: -5.1, z: 1.8, rx: 1.45, rz: 1.9 }, '#5a4a30', ['#443821', '#75623f', '#36301c'], 1, 0, AO); // bờ ao ẩm
  vetDat(MUN, '#4b3a26', ['#2f2415', '#6f5636', '#87683f', '#5b4a22'], 2); vetDat(CAT, '#cdb486', ['#e2cda0', '#a98f62', '#bfa474', '#efe0bb'], 3, 420);
  for (const o of [{ x: 0, z: 0.27, rx: 3.75, rz: 0.55 }, { x: 0, z: 3.15, rx: 3.7, rz: 0.55 }, { x: 0, z: 6.6, rx: 0.85, rz: 4 }]) vetDat(o, '#b9a27c', ['#d2bf9a', '#8d7854', '#a48e66'], 4); // lối đi giữa hai luống
  for (const [x, z, rx, rz] of [[-6.4, -4], [-4.4, -4], [-2.4, -4], [-0.4, -4]].map(([x, z]) => [x, z, 0.95, 0.4]).concat([[-12.6, -9.6, 0.8, 0.7], [-6.6, -8.4, 1.3, 1], [-1.4, -8.6, 1.2, 0.9], [2.7, -6.2, 1, 0.8], [10.6, 1, 1.2, 0.9]])) vetDat({ x, z, rx, rz }, '#5b4129', ['#3f2a17', '#7a5a3a', '#8e6e4a'], 5);
  // hai luống đóng thành gỗ
  const dat = chat(groundTex('dat', 6, 1)), go = chat(groundTex('go', 3, 0.3), { roughness: 0.85 }), hop = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), go); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; vuon.add(b); };
  for (const z of [-0.9, 1.5]) { const T = new THREE.PlaneGeometry(7.4, 1.3, 110, 22); T.rotateX(-Math.PI / 2); const p = T.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.014 * Math.sin(p.getX(i) * 9) * Math.cos(p.getZ(i) * 11 + p.getX(i)) + 0.008 * Math.sin(p.getX(i) * 23 + p.getZ(i) * 17)); T.computeVertexNormals(); const m = new THREE.Mesh(T, dat); m.position.set(0, LUONG, z); m.receiveShadow = true; vuon.add(m); hop(7.5, 0.26, 0.05, 0, 0.13, z - 0.67); hop(7.5, 0.26, 0.05, 0, 0.13, z + 0.67); hop(0.05, 0.26, 1.3, -3.72, 0.13, z); hop(0.05, 0.26, 1.3, 3.72, 0.13, z); }
  // nhà lưới che nắng cho nhân sâm
  const cot = new THREE.MeshStandardMaterial({ color: 0x8d6a45, roughness: 0.85 }), [sx, sz] = CHO['nhan-sam']; for (const a of [-0.85, 0.85]) for (const b of [-0.7, 0.7]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 8), cot); c.position.set(sx + a, 0.56, sz + b); c.castShadow = true; vuon.add(c); }
  { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#23402f'; for (let i = 0; i < S; i += 8) { x.fillRect(i, 0, 5, S); x.fillRect(0, i, S, 5); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); t.colorSpace = THREE.SRGBColorSpace; const L = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.56), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 })); L.rotation.x = -Math.PI / 2 + 0.06; L.position.set(sx, 1.12, sz); L.castShadow = true; L.raycast = () => {}; vuon.add(L); }
  // cỏ ngoài các luống và khu đất trồng
  const nc = NHO ? 9000 : 26000, la = new THREE.BufferGeometry(); la.setAttribute('position', new THREE.Float32BufferAttribute([-0.007, 0, 0, 0.007, 0, 0, -0.004, 0.05, -0.012, 0.004, 0.05, -0.012, 0, 0.09, -0.04], 3)); la.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); la.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(5).fill([0, 1, 0.2]).flat(), 3));
  const C = new THREE.InstancedMesh(la, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.4 }), nc), q = rng('co vuon'); for (let i = 0; i < nc;) { const x = (q() - 0.5) * 28, z = 8 - 19 * Math.sqrt(q()) * q() - 2 * q(); if (trong(AO, x, z, 1.06) || trong(CAT, x, z, 0.95) || trong(MUN, x, z, 0.9) || (Math.abs(x) < 3.9 && z > -1.7 && z < 2.3) || trong({ x: -5.1, z: 1.8, rx: 1.45, rz: 1.9 }, x, z, 0.85) || (Math.abs(x) < 3.7 && z > 2.75 && z < 3.55) || (Math.abs(x) < 0.7 && z > 3)) continue; M.position.set(x, 0, z); M.rotation.set(0, q() * 6.28, 0); M.scale.setScalar(0.6 + q() * 0.9); M.updateMatrix(); C.setMatrixAt(i, M.matrix); C.setColorAt(i, k.setHSL(0.24 + q() * 0.06, 0.42 + q() * 0.15, 0.24 + q() * 0.14)); i++; }
  C.receiveShadow = true; C.raycast = () => {}; vuon.add(C);
}

// ── Biển tên theo mẫu của trường: khung viền kép, logo bên trái, tên cây chữ hoa nhỏ ─────
const taiAnh = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const SERIF = '"Times New Roman", Tinos, "Liberation Serif", serif';
let logo = null;
function veBien(h, an) { // an: đang đố vui nên giấu tên
  const W = 768, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = '#111'; x.lineWidth = 9; x.strokeRect(12, 12, W - 24, H - 24); x.lineWidth = 3; x.strokeRect(24, 24, W - 48, H - 48);
  if (logo) x.drawImage(logo, 42, 42, 104, 104); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const vua = (t, kieu, co, rong) => { do x.font = `${kieu} ${co}px ${SERIF}`; while (x.measureText(t).width > rong && (co -= 2) > 16); return co; };
  vua('TRƯỜNG CAO ĐẲNG Y TẾ HÀ NỘI', 'bold', 40, 570); x.fillText('TRƯỜNG CAO ĐẲNG Y TẾ HÀ NỘI', 446, 88); vua('HANOI MEDICAL COLLEGE', 'bold', 34, 570); x.fillText('HANOI MEDICAL COLLEGE', 446, 132);
  if (an) { x.font = `bold 190px ${SERIF}`; x.fillText('?', W / 2, 385); return c; }
  // chữ hoa nhỏ: chữ đầu mỗi từ to hơn
  const tu = `CÂY ${h.ten.toLocaleUpperCase('vi')}`.split(' '), rong = (co) => tu.reduce((s, t) => { x.font = `bold ${co}px ${SERIF}`; const a = x.measureText(t[0]).width; x.font = `bold ${co * 0.78}px ${SERIF}`; return s + a + x.measureText(t.slice(1)).width; }, 0) + (tu.length - 1) * co * 0.27; let co = 134; while (rong(co) > 680) co -= 2;
  let px = (W - rong(co)) / 2; x.textAlign = 'left'; for (const t of tu) { x.font = `bold ${co}px ${SERIF}`; x.fillText(t[0], px, 272); px += x.measureText(t[0]).width; x.font = `bold ${co * 0.78}px ${SERIF}`; x.fillText(t.slice(1), px, 272); px += x.measureText(t.slice(1)).width + co * 0.27; } x.textAlign = 'center';
  vua(h.la, 'italic bold', 56, 680); x.fillText(h.la, W / 2, 364); const ho = `${h.hoVi[0].toLocaleUpperCase('vi')}${h.hoVi.slice(1)} (${h.ho})`; vua(ho, 'bold', 52, 680); x.fillText(ho, W / 2, 446); return c;
}
const vanBien = (h, an) => { const t = new THREE.CanvasTexture(veBien(h, an)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const CO_BIEN = 0.4; // bề ngang biển (m)
function cam(h, p, xoay = 0) {
  const g = new THREE.Group(), coc = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.44, 8), new THREE.MeshStandardMaterial({ color: 0x5d6468, metalness: 0.6, roughness: 0.45 })), trang = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.6 }), mat = new THREE.MeshStandardMaterial({ map: vanBien(h), color: 0xe4e4e0, roughness: 0.9, envMapIntensity: 0.3 }), b = new THREE.Mesh(new THREE.BoxGeometry(CO_BIEN, CO_BIEN * 2 / 3, 0.008), [trang, trang, trang, trang, mat, trang]);
  coc.position.set(0, 0.13, -0.012); b.position.set(0, 0.34, 0); b.rotation.x = -0.32; coc.castShadow = b.castShadow = true; g.add(coc, b); g.position.copy(p); g.rotation.y = xoay; b.userData.id = h.id; g.userData.mat = mat; vuon.add(g); return { g, b, mat };
}

// ── Dữ liệu, trồng dần từng cây ────────────────────────────────────────────
let DS = [], KHU = []; const theoId = {}, cayV = {}, bienV = {}, bat = [], khomThem = [];
const nghi = () => new Promise((r) => setTimeout(r, 0));
async function taiDuLieu() { const r = await fetch('/api/content/pharm-vuon-duoc-lieu'); if (!r.ok) throw new Error(r.status); const j = await r.json(), ds = (j.items || []).filter((x) => CHO[x.id]); if (!ds.length) throw new Error('trống'); KHU = (j.items.find((x) => x.id === '_khu') || {}).ds || []; DS = KHU.flatMap((k) => ds.filter((x) => x.khu === k.id)); if (!DS.length) DS = ds; DS.forEach((h) => { theoId[h.id] = h; }); }
function dsChon() { const s = $('chon'); s.innerHTML = '<option value="">Chọn cây…</option>'; KHU.forEach((k) => { const g = document.createElement('optgroup'); g.label = k.ten; DS.filter((h) => h.khu === k.id).forEach((h) => { const o = document.createElement('option'); o.value = h.id; o.textContent = h.ten; g.appendChild(o); }); s.appendChild(g); }); s.disabled = false; }
async function trongVuon() {
  const thuTu = [...DS].sort((a, b) => (CHO[b.id][1] + (b.khu === 'go' ? -20 : 0)) - (CHO[a.id][1] + (a.khu === 'go' ? -20 : 0)));
  DS.forEach((h) => { const [x, z, bx, bz, y = 0] = CHO[h.id], p = V(x + bx, y, z + bz); const b = cam(h, p, Math.atan2(-p.x, 14 - p.z) * 0.6); bienV[h.id] = b; bat.push(b.b); }); renderer.shadowMap.needsUpdate = true; ve(); await nghi();
  for (let i = 0; i < thuTu.length && song; i++) {
    const h = thuTu[i], [x, z, , , y = 0, xoay = 0] = CHO[h.id]; $('dang-trong').textContent = `Đang trồng ${i + 1}/${thuTu.length}`;
    while (xem.dang && song) await new Promise((r) => setTimeout(r, 250)); // đang xem riêng một cây thì nhường máy
    try { const c = dungCay(h.id, { thua: NHO ? 0.5 : 1 }); c.g.position.set(x, h.id === 'sen' ? -0.045 : y, z); c.g.rotation.y = xoay * RAD; vuon.add(c.g); cayV[h.id] = c; if (!NHO) for (const [dx, dz, k, q] of KHOM[h.id] || []) { const e = c.g.clone(); e.position.set(x + dx, y, z + dz); e.scale.setScalar(k); e.rotation.y = q * RAD; vuon.add(e); khomThem.push(e); }
      // vùng bấm: khối hộp quanh cây, cây nhỏ cũng dễ bấm trúng
      const s = c.hop.getSize(V(0, 0, 0)), m = c.hop.getCenter(V(0, 0, 0)), H = Math.max(0.3, c.top), go = h.khu === 'go' && h.id !== 'dam-but', o = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.35, s.x * (go ? 0.72 : 0.92)), H, Math.max(0.35, s.z * (go ? 0.72 : 0.92))), new THREE.MeshBasicMaterial({ visible: false })); o.position.set(x + m.x, y + H / 2, z + m.z); o.userData.id = h.id; vuon.add(o); bat.push(o);
    } catch (e) { console.error('Không dựng được cây', h.id, e); }
    renderer.shadowMap.needsUpdate = true; ve(); await nghi(); await new Promise((r) => requestAnimationFrame(r));
  }
  $('dang-trong').hidden = true;
}

// ── Xem riêng một cây trên nền trắng ───────────────────────────────────────
const phong = new THREE.Scene(); phong.background = new THREE.Color(0xffffff); phong.environment = env; phong.add(new THREE.HemisphereLight(0xffffff, 0xc9d3c0, 0.55));
const denX = new THREE.DirectionalLight(0xfff5e2, 1.7); denX.position.set(-0.55, 0.9, 0.75); phong.add(denX);
const mayX = new THREE.PerspectiveCamera(30, innerWidth / CAO_KHUNG(), 0.01, 200), laiX = new OrbitControls(mayX, cv); laiX.enableDamping = true; laiX.dampingFactor = 0.09; laiX.enabled = false; laiX.addEventListener('change', () => ve()); laiX.addEventListener('start', () => { xem.xoay = false; });
const xem = { dang: null, cay: null, xoay: false, bay: null };
const khungNhin = () => { const p = innerWidth > 760 ? $('the').offsetWidth + 24 : 0, d = innerWidth > 760 ? 0 : $('the').offsetHeight; return { trai: p, tren: 112, duoi: d + (innerWidth > 760 ? 64 : 58) }; };
/** Đặt máy để đoạn [y0, y1] của cây vừa khung trống giữa các bảng chữ. */
function canh(phan) {
  const c = xem.cay; if (!c) return; const H = c.top + c.depth, y0 = phan === 'ngon' ? c.top - Math.min(H * 0.34, Math.max(0.3, c.rong * 0.7)) : -c.depth, y1 = phan === 're' ? Math.min(c.top, Math.max(c.depth * 0.55, 0.06)) : c.top, k = khungNhin(), w = Math.max(200, innerWidth - k.trai), h = Math.max(200, CAO_KHUNG() - k.tren - k.duoi), hop = c.hop, rong = phan === 'cay' || !phan ? Math.max(hop.max.x - hop.min.x, hop.max.z - hop.min.z) : Math.min(hop.max.x - hop.min.x, (y1 - y0) * w / h), t = Math.tan(15 * RAD), cao = (y1 - y0) * 1.08, d = Math.max(cao / 2 / t * (CAO_KHUNG() / h), rong * 1.06 / 2 / t * (CAO_KHUNG() / w)) + (phan === 'cay' || !phan ? rong * 0.35 : 0);
  mayX.setViewOffset(innerWidth, CAO_KHUNG(), -k.trai / 2, (k.duoi - k.tren) / 2, innerWidth, CAO_KHUNG());
  const m = V(phan === 'cay' || !phan ? (hop.min.x + hop.max.x) / 2 : 0, (y0 + y1) / 2, 0), tu = { p: mayX.position.clone(), t: laiX.target.clone() }, den = { p: m.clone().add(V(0.12, phan === 're' ? 0.02 : 0.16, 1).normalize().multiplyScalar(d)), t: m }; laiX.minDistance = d * 0.05; laiX.maxDistance = d * 2.2; mayX.near = d * 0.01; mayX.far = d * 20; mayX.updateProjectionMatrix();
  if (xem.moi) { xem.moi = false; mayX.position.copy(den.p); laiX.target.copy(den.t); laiX.update(); } else xem.bay = { tu, den, t: 0 };
  document.querySelectorAll('#phan button').forEach((b) => b.classList.toggle('on', b.dataset.p === (phan || 'cay'))); ve();
}
function boCay() { if (!xem.cay) return; phong.remove(xem.cay.g); if (xem.vach) phong.remove(xem.vach); xem.cay.g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } }); xem.cay = null; }
const met = (m) => (m >= 1 ? `${m.toFixed(1).replace('.', ',').replace(',0', '')} m` : `${Math.round(m * 100)} cm`);
async function moCay(id) {
  const h = theoId[id]; if (!h || xem.ban) return; xem.ban = true; if (!do_.bat) $('do').hidden = true; const tuVuon = !xem.dang; xem.dang = id; $('chon').value = id;
  if (tuVuon) { const [x, z, , , y = 0] = CHO[id], c = cayV[id], H = c ? c.top : 1, d = Math.max(1.2, H * 1.7), m = V(x, y + H * 0.5, z); lai.enabled = false; bayV = { tu: { p: mayV.position.clone(), t: lai.target.clone() }, den: { p: m.clone().add(mayV.position.clone().sub(m).setY(0).normalize().multiplyScalar(d)).add(V(0, H * 0.25 + 0.3, 0)), t: m }, t: 0 }; ve(); await new Promise((r) => setTimeout(r, 620)); }
  $('man').classList.add('on'); await new Promise((r) => setTimeout(r, 190)); boCay();
  $('x-ten').textContent = h.ten; $('x-la').textContent = h.la; $('x-ho').textContent = `${h.hoVi[0].toLocaleUpperCase('vi')}${h.hoVi.slice(1)} (${h.ho})`;
  const dong = [['Bộ phận dùng', h.boPhanDung], ['Công dụng', h.congDung], ['Nơi sống', h.noiSong], [h.khu === 'gian' ? 'Chiều dài dây ngoài đời' : 'Chiều cao ngoài đời', h.cao]]; $('x-kv').replaceChildren(...dong.filter(([, v]) => v).flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; }));
  $('x-hoa').hidden = !h.phanTichHoa; $('x-hoa').href = `/phan-tich-hoa?hoa=${encodeURIComponent(id)}`;
  document.body.classList.add('xem'); laiX.enabled = true; lai.enabled = false; await nghi();
  try {
    donVan(); const c = dungCay(id, { ro: true, tong: NHO ? 260000 : 700000 }); phong.add(c.g); xem.cay = c;
    // vạch mặt đất: vòng mảnh màu nâu quanh gốc
    const R = Math.min(c.rong * 1.02, Math.max(0.12, c.depth * 1.1)), v = new THREE.Mesh(new THREE.RingGeometry(R * 0.985, R, 90), new THREE.MeshBasicMaterial({ color: id === 'sen' ? 0x7fb0c4 : 0xb79a72, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); v.rotation.x = -Math.PI / 2; phong.add(v); xem.vach = v; $('x-cao').textContent = id === 'sen' ? `Cao trên mặt nước ${met(c.top)}` : h.khu === 'gian' ? 'Giàn trong vườn cao 1,9 m' : `Cây trong vườn cao ${met(c.top)}`;
  } catch (e) { console.error(e); $('x-cao').textContent = 'Không dựng được cây này, thử tải lại trang.'; }
  xem.moi = true; xem.xoay = !matchMedia('(prefers-reduced-motion: reduce)').matches; canh('cay'); $('man').classList.remove('on'); xem.ban = false;
}
function veVuon() { if (!xem.dang || xem.ban) return; $('man').classList.add('on'); setTimeout(() => { boCay(); xem.dang = null; xem.bay = null; $('chon').value = ''; document.body.classList.remove('xem'); laiX.enabled = false; lai.enabled = true; lai.update(); $('man').classList.remove('on'); ve(); }, 200); }
const ke = (d) => { const i = DS.findIndex((h) => h.id === xem.dang); moCay(DS[(i + d + DS.length) % DS.length].id); };

// ── Đố vui: nhìn cây, tìm theo tên khoa học và họ ───────────────────────────
const do_ = { bat: false, ds: [], i: 0, diem: 0 };
const bienDo = (an) => Object.entries(bienV).forEach(([id, b]) => { b.mat.map.dispose(); b.mat.map = vanBien(theoId[id], an); b.mat.needsUpdate = true; });
function hoi() { const h = theoId[do_.ds[do_.i]]; $('do').innerHTML = ''; const a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('span'); a.textContent = `Câu ${do_.i + 1}/${do_.ds.length}. Tìm cây `; b.textContent = h.la; c.textContent = `, ${h.hoVi}`; $('do').append(a, b, c); }
function batDo() { if (xem.dang) veVuon(); do_.bat = true; do_.i = do_.diem = 0; do_.sai = false; do_.ds = [...DS].sort(() => Math.random() - 0.5).slice(0, 10).map((h) => h.id); bienDo(true); $('do').hidden = false; $('nut-do').textContent = 'Dừng đố'; $('chon').disabled = true; hoi(); ve(); }
function dungDo() { do_.bat = false; bienDo(false); $('do').hidden = true; $('nut-do').textContent = 'Đố vui'; $('chon').disabled = false; ve(); }
function tra(id) {
  const dung = do_.ds[do_.i]; if (id !== dung) { do_.sai = true; return bao(`Chưa đúng, đây là ${theoId[id].ten} (${theoId[id].la})`); }
  if (!do_.sai) do_.diem++; do_.sai = false; bao(`Đúng rồi, ${theoId[id].ten}`); do_.i++; if (do_.i < do_.ds.length) setTimeout(() => do_.bat && hoi(), 900); else { const d = do_.diem, n = do_.ds.length; dungDo(); $('do').hidden = false; $('do').textContent = `Đúng ngay lần đầu ${d}/${n} cây`; setTimeout(() => { if (!do_.bat) $('do').hidden = true; }, 6000); }
}
function bao(t) { const e = $('bao'); e.textContent = t; e.hidden = false; clearTimeout(bao.t); bao.t = setTimeout(() => { e.hidden = true; }, 2600); }

// ── Bấm chọn ───────────────────────────────────────────────────────────────
const tia = new THREE.Raycaster(), tro = new THREE.Vector2(); let xuong = null, bayV = null;
function trung(e) { const r = cv.getBoundingClientRect(); tro.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); tia.setFromCamera(tro, mayV); const L = tia.intersectObjects(bat, false); if (!L.length) return null;
  // biển và cây thấp được ưu tiên hơn tán cây gỗ nằm chắn phía trước
  const b = L.find((x) => theoId[x.object.userData.id].khu !== 'go'); return (b && b.distance < L[0].distance + 6 ? b : L[0]).object.userData.id; }
cv.addEventListener('pointerdown', (e) => { xuong = [e.clientX, e.clientY]; });
cv.addEventListener('pointerup', (e) => { if (!xuong) return; const d = Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]); xuong = null; if (d > 6 || xem.dang) return; const id = trung(e); if (!id) return; if (do_.bat) tra(id); else moCay(id); });
if (matchMedia('(hover: hover)').matches) { let cho = 0; cv.addEventListener('pointermove', (e) => { if (xem.dang || e.buttons || performance.now() - cho < 60) return; cho = performance.now(); cv.style.cursor = trung(e) ? 'pointer' : ''; }); }
$('chon').addEventListener('change', (e) => { if (e.target.value) moCay(e.target.value); else veVuon(); }); $('ve-vuon').addEventListener('click', veVuon); $('truoc').addEventListener('click', () => ke(-1)); $('sau').addEventListener('click', () => ke(1));
$('phan').addEventListener('click', (e) => { const p = e.target.dataset.p; if (p) { xem.xoay = false; canh(p); } }); $('nut-do').addEventListener('click', () => (do_.bat ? dungDo() : batDo()));
const phim = (e) => { if (!xem.dang || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') veVuon(); else if (e.key === 'ArrowLeft') ke(-1); else if (e.key === 'ArrowRight') ke(1); }; addEventListener('keydown', phim);

// ── Vòng vẽ ────────────────────────────────────────────────────────────────
const em = (t) => t * t * (3 - 2 * t); let truocT = 0, coThuoc = '';
function thuoc() { // thước tỉ lệ: số tròn, vạch dài 60–150 px
  const d = mayX.position.distanceTo(laiX.target), px = CAO_KHUNG() / (2 * d * Math.tan(15 * RAD)), m = 150 / px, b = 10 ** Math.floor(Math.log10(m)), v = [5, 2, 1].map((k) => k * b).find((k) => k <= m); const s = `${Math.round(v * px)}|${v >= 1 ? `${v} m` : v >= 0.01 ? `${Math.round(v * 100)} cm` : `${+(v * 1000).toFixed(1)} mm`}`; if (s !== coThuoc) { coThuoc = s; const [w, t] = s.split('|'); $('thuoc-v').style.width = `${w}px`; $('thuoc-t').textContent = t; }
}
function lap(t) {
  if (!song) return; requestAnimationFrame(lap); const dt = Math.min(0.05, (t - truocT) / 1000); truocT = t; if (document.hidden) return;
  if (bayV) { bayV.t = Math.min(1, bayV.t + dt / 0.6); const k = em(bayV.t); mayV.position.lerpVectors(bayV.tu.p, bayV.den.p, k); lai.target.lerpVectors(bayV.tu.t, bayV.den.t, k); mayV.lookAt(lai.target); if (bayV.t === 1) bayV = null; ve(); } else if (!xem.cay) lai.update();
  if (xem.cay) { if (xem.bay) { const b = xem.bay; b.t = Math.min(1, b.t + dt / 0.55); const k = em(b.t); mayX.position.lerpVectors(b.tu.p, b.den.p, k); laiX.target.lerpVectors(b.tu.t, b.den.t, k); if (b.t === 1) xem.bay = null; ve(); } if (xem.xoay) { xem.cay.g.rotation.y += dt * 0.25; ve(); } laiX.update(); }
  // Máy yếu (vẽ liên tục mà dưới 20 hình một giây): chỉ bớt nét TRONG LÚC đang xoay; dừng tay là vẽ lại đủ nét, không để hình mờ.
  if (yeu && !canVe && t - veCuoi > 160 && renderer.getPixelRatio() < NET()) { renderer.setPixelRatio(NET()); canVe = 1; veCuoi = Infinity; }
  if (canVe > 0) { canVe--; if (veCuoi === Infinity) veCuoi = t; else { veCuoi = t; if (yeu) { const n = xem.cay ? NET() : Math.max(1, NET() * 0.62); if (renderer.getPixelRatio() !== n) renderer.setPixelRatio(n); } }
    if (!yeu && $('dang-trong').hidden && !xem.dang) { cham = dt > 0.049 ? cham + 1 : Math.max(0, cham - 1); if (cham > 14) { yeu = true; khomThem.forEach((g) => { g.visible = false; }); renderer.shadowMap.needsUpdate = true; } }
    if (xem.cay) { thuoc(); renderer.render(phong, mayX); } else renderer.render(vuon, mayV); }
}
const chua = () => mayV.setViewOffset(innerWidth, CAO_KHUNG(), 0, -46, innerWidth, CAO_KHUNG()); chua();
const doiCo = () => { const w = innerWidth, h = CAO_KHUNG(); renderer.setPixelRatio(NET()); renderer.setSize(w, h); mayV.aspect = mayX.aspect = w / h; chua(); mayX.updateProjectionMatrix(); if (xem.cay) { xem.moi = true; canh('cay'); } ve(); }; addEventListener('resize', doiCo);
window.__vuon = { xem, moCay, veVuon, canh, renderer, batDo, tra, do_, mayV, lai, ve, epYeu: () => { yeu = true; } }; // để thử
window.__vuonDong = () => { song = false; removeEventListener('resize', doiCo); removeEventListener('keydown', phim); renderer.dispose(); };

(async () => {
  try { await taiDuLieu(); } catch (e) { console.error(e); $('dang-trong').textContent = 'Không tải được dữ liệu vườn. Tải lại trang để thử lại.'; $('loading').hidden = true; return; }
  logo = await taiAnh('/img/gpp/logo-cdyt-hanoi.jpg'); nenDat(); dsChon(); $('loading').hidden = true; requestAnimationFrame(lap); const id = new URLSearchParams(location.search).get('cay'); if (id && theoId[id]) moCay(id); await trongVuon();
})();
