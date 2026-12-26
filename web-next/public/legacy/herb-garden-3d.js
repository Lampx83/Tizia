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
import { dungCay, nhanCay, luoiXa, donVan } from '/sim3d/vuon-cay.js';
import { rng } from '/sim3d/botany.js';

const $ = (id) => document.getElementById(id), RAD = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
const NHO = matchMedia('(pointer: coarse)').matches || innerWidth < 700, /* điện thoại, máy tính bảng; máy tính phóng to trang vẫn là máy tính */ CAO_KHUNG = () => innerHeight;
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
// Trồng thêm cây cùng loài cho thành vạt: [lệch x, lệch z, cỡ]. Mỗi loài thêm chỉ tốn một lệnh vẽ cho mỗi chất liệu.
const VAT = [[0.42, -0.3], [0.8, -0.02], [-0.42, -0.28], [0.36, 0.2], [1.14, -0.3], [-0.4, 0.28], [1.18, 0.3], [0.02, -0.4], [0.78, -0.36], [0.02, 0.36]]; // luống gỗ, chừa chỗ biển tên
const DAY = [[0, -0.95]]; // giàn thứ hai đứng sau giàn đầu
const KHOM = {
  'tieu-hoi': VAT.slice(0, 7), 'ca-doc-duoc': [[0.74, -0.22, 0.82], [-0.62, -0.2, 0.76]], 'bach-hop': VAT, 'ich-mau': VAT, 'lay-on': VAT.slice(0, 9), 'cai-canh': [[0.42, -0.3], [0.78, 0], [-0.14, -0.28], [0.34, 0.2], [1.06, -0.3], [-0.14, 0.24], [1.08, 0.28]], 'dai-mach': VAT, 'cuc-hoa-vang': VAT,
  'cam-thao': [[-0.75, -0.1], [-0.3, -0.55], [0.3, -0.6], [0.75, -0.3], [-0.45, 0.45], [0.15, 0.6]], 'dua-can': [[-0.5, 0.15], [0.1, -0.5], [-0.45, -0.42], [0.55, -0.35], [0.95, -0.05], [-0.35, 0.65], [0.15, 0.55], [0.35, 0.05], [1.05, 0.3], [-0.1, -0.85]],
  sen: [[-1.15, 0.1, 0.8], [0.95, 0.35, 0.8], [-0.2, 0.95, 0.7], [-0.4, -0.95, 0.7]], 'diep-ca': [[-0.95, 0.15], [-0.35, -0.75], [0.55, -0.55], [0.1, 0.55]], 'bac-ha': [[0.44, 0.08], [0.08, -0.44], [0.5, -0.4], [0.12, -0.88], [0.55, -0.86], [0.88, -0.16]],
  gung: [[-0.45, -0.7], [-0.85, -0.05], [-0.4, 0.5], [0.25, 0.6]], rieng: [[-0.75, -0.4], [0.6, -0.45], [1.1, 0.1], [0.15, -0.9], [-0.5, 0.45], [1.3, -0.7]], 'nhan-sam': [[-0.55, 0.35], [0.5, -0.4], [-0.5, -0.4], [0.55, 0.3], [0, 0.5], [0, -0.55]], 'ban-ha-nam': [[-0.75, -0.5], [0.3, -0.75], [-0.75, 0.3], [-0.2, 0.55], [0.75, -0.2], [-0.25, -1.15]], 'ca-phe': [[-1.1, 0.5, 0.75], [-1.05, -0.8], [0.45, -1.25, 0.85], [-1.9, -0.2, 0.8]],
  'dau-van-trang': DAY, 'ha-thu-o': DAY, 'cu-mai': DAY,
  cau: [[1.9, -1.7, 0.92], [3.6, -3.2, 0.82], [-1.2, -3, 1.04]], buoi: [[-2.3, -4.7, 0.95], [3, -4.6, 0.9]], dao: [[2.5, -2.9, 0.92], [-1.3, -4.2, 1.05]], 'dau-tam': [[1.7, -2.6, 0.95], [-0.5, -4.6, 1.05], [3, -5, 0.9]], 'dam-but': [[2.4, -1, 0.9], [2.6, 1.8, 0.95], [0.2, 2.6, 0.85]], 'long-nao': [[7, -6.5, 0.9]],
};
const AO = { x: -7.4, z: 0.5, rx: 2.15, rz: 1.9 }, CAT = { x: 6.7, z: 2.15, rx: 2.1, rz: 1.25 }, MUN = { x: 8.3, z: -3.6, rx: 4.5, rz: 3 };
const trong = (o, x, z, k = 1) => ((x - o.x) / o.rx / k) ** 2 + ((z - o.z) / o.rz / k) ** 2 < 1;

// ── Khung vẽ ───────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true }); const NET = () => Math.min(devicePixelRatio, 2); renderer.setPixelRatio(NET()); renderer.setSize(innerWidth, CAO_KHUNG());
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; document.body.appendChild(renderer.domElement);
const cv = renderer.domElement, env = (() => { const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose(); return t; })();
let canVe = 2, cham = 0, yeu = false, ratYeu = false, veCuoi = 0; const ve = (n = 2) => { canVe = Math.max(canVe, n); };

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
/** Thảm cỏ lá tre: lá ngắn, to bản, đan kín nhiều lớp; lớp dưới tối, lớp trên bắt nắng. Một ô vân rộng 1,5 m. */
function vanCo() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng('tham co'); x.fillStyle = '#2f5420'; x.fillRect(0, 0, S, S);
  const la = (px, py, a, L, W, mau) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = mau; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.4, -W, L, (r() - 0.5) * W); x.quadraticCurveTo(L * 0.45, W, 0, 0); x.fill(); x.restore(); };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4200; i++) { const px = r() * S, py = r() * S, a = r() * 6.283, L = 22 + r() * 24, W = 3 + r() * 2.6, l = [23, 30, 37, 45][k] + r() * 9, h = 82 + r() * 18 - k * 2, m = r() < 0.025 ? 'hsl(52 42% 58%)' : `hsl(${h} ${42 + r() * 16}% ${l}%)`; for (const dx of [0, px < 50 ? S : px > S - 50 ? -S : 0]) for (const dy of [0, py < 50 ? S : py > S - 50 ? -S : 0]) la(px + dx, py + dy, a, L, W, m); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.5, 1 / 1.5); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
/** Chất liệu mặt cỏ: thêm mảng đậm nhạt rộng vài mét để không thấy vân lặp. */
function chatCo() {
  const m = chat(vanCo(), { color: 0xf2f2e8 }); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDat = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vDat;
float ngau( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 4375.5 ); }
float may( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( ngau( i ), ngau( i + vec2( 1, 0 ) ), f.x ), mix( ngau( i + vec2( 0, 1 ) ), ngau( i + vec2( 1, 1 ) ), f.x ), f.y ); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec2 q = mat2( 0.8, 0.6, -0.6, 0.8 ) * vDat * 0.47; vec3 b = texture2D( map, q ).rgb; float n = may( vDat * 0.55 ) * 0.55 + may( vDat * 1.7 + 7.0 ) * 0.3 + may( vDat * 5.0 ) * 0.15;
diffuseColor.rgb = mix( diffuseColor.rgb, b, smoothstep( 0.42, 0.6, n ) * 0.8 ); diffuseColor.rgb *= mix( vec3( 0.78, 0.84, 0.72 ), vec3( 1.1, 1.06, 1.0 ), n ); }`); }; return m;
}
// Vệt đất quanh gốc cây và chân giàn: [x, z, rx, rz]
const DAT = [[-6.4, -4], [-4.4, -4], [-2.4, -4], [-0.4, -4]].map(([x, z]) => [x, z - 0.45, 0.95, 0.9]).concat([[-12.6, -9.6, 0.8, 0.7], [-6.6, -8.4, 1.3, 1], [-1.4, -8.6, 1.2, 0.9], [2.7, -6.2, 1, 0.8], [10.6, 1, 1.2, 0.9]], ['cau', 'buoi', 'dao', 'dau-tam', 'dam-but', 'long-nao'].flatMap((id) => KHOM[id].map(([dx, dz]) => [CHO[id][0] + dx, CHO[id][1] + dz, id === 'cau' ? 0.6 : 0.95, id === 'cau' ? 0.5 : 0.75])));
function nenDat() {
  troi();
  // mặt cỏ khoét lỗ ở ao
  const s = new THREE.Shape(); s.moveTo(-45, -45); s.lineTo(45, -45); s.lineTo(45, 45); s.lineTo(-45, 45); s.closePath(); const lo = new THREE.Path(); lo.absellipse(AO.x, -AO.z, AO.rx, AO.rz, 0, Math.PI * 2); s.holes.push(lo);
  const g = new THREE.ShapeGeometry(s, 64), m = new THREE.Mesh(g, chatCo()); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; vuon.add(m);
  // ao: lòng bùn, bờ đá, mặt nước
  const day = new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); day.scale(AO.rx * 1.01, 0.5, AO.rz * 1.01); const D = new THREE.Mesh(day, chat(groundTex('dat', 6, 2), { side: THREE.DoubleSide, color: 0x8a8468 })); D.position.set(AO.x, 0.01, AO.z); D.receiveShadow = true; vuon.add(D);
  const nuoc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshPhysicalMaterial({ color: 0x3f6a58, roughness: 0.08, transparent: true, opacity: 0.78, envMapIntensity: 1.1 })); nuoc.rotation.x = -Math.PI / 2; nuoc.scale.set(AO.rx, AO.rz, 1); nuoc.position.set(AO.x, -0.045, AO.z); nuoc.receiveShadow = true; vuon.add(nuoc);
  const r = rng('da'), n = 96, I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.5 }), n), M = new THREE.Object3D(), k = new THREE.Color(); { const p = I.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), q = 1 + 0.12 * Math.sin(v.x * 4 + 1) * Math.cos(v.z * 3.7) + 0.08 * Math.sin(v.y * 6 + v.x * 3); p.setXYZ(i, v.x * q, v.y * q, v.z * q); } I.geometry.computeVertexNormals(); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.05, q = 1.02 + r() * 0.05, s = 0.09 + r() * 0.07; M.position.set(AO.x + Math.cos(a) * AO.rx * q, -0.02 + r() * 0.03, AO.z + Math.sin(a) * AO.rz * q); M.rotation.set(r() * 0.4, r() * 6, r() * 0.4); M.scale.set(s * 1.5, s * 0.75, s * 1.1); M.updateMatrix(); I.setMatrixAt(i, M.matrix); I.setColorAt(i, k.setHSL(0.09, 0.04 + r() * 0.08, 0.17 + r() * 0.16)); } I.castShadow = I.receiveShadow = true; I.raycast = () => {}; vuon.add(I);
  vetDat({ x: -5.1, z: 1.8, rx: 1.45, rz: 1.9 }, '#5a4a30', ['#443821', '#75623f', '#36301c'], 1, 0, AO); // bờ ao ẩm
  vetDat(MUN, '#4b3a26', ['#2f2415', '#6f5636', '#87683f', '#5b4a22'], 2); vetDat(CAT, '#cdb486', ['#e2cda0', '#a98f62', '#bfa474', '#efe0bb'], 3, 420);
  for (const o of [{ x: 0, z: 0.27, rx: 3.75, rz: 0.55 }, { x: 0, z: 3.15, rx: 3.7, rz: 0.55 }, { x: 0, z: 6.6, rx: 0.85, rz: 4 }]) vetDat(o, '#b9a27c', ['#d2bf9a', '#8d7854', '#a48e66'], 4); // lối đi giữa hai luống
  for (const [x, z, rx, rz] of DAT) vetDat({ x, z, rx, rz }, '#5b4129', ['#3f2a17', '#7a5a3a', '#8e6e4a'], 5);
  // hai luống đóng thành gỗ
  const dat = chat(groundTex('dat', 6, 1)), go = chat(groundTex('go', 3, 0.3), { roughness: 0.85 }), hop = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), go); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; vuon.add(b); };
  for (const z of [-0.9, 1.5]) { const T = new THREE.PlaneGeometry(7.4, 1.3, 110, 22); T.rotateX(-Math.PI / 2); const p = T.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.014 * Math.sin(p.getX(i) * 9) * Math.cos(p.getZ(i) * 11 + p.getX(i)) + 0.008 * Math.sin(p.getX(i) * 23 + p.getZ(i) * 17)); T.computeVertexNormals(); const m = new THREE.Mesh(T, dat); m.position.set(0, LUONG, z); m.receiveShadow = true; vuon.add(m); hop(7.5, 0.26, 0.05, 0, 0.13, z - 0.67); hop(7.5, 0.26, 0.05, 0, 0.13, z + 0.67); hop(0.05, 0.26, 1.3, -3.72, 0.13, z); hop(0.05, 0.26, 1.3, 3.72, 0.13, z); }
  // nhà lưới che nắng cho nhân sâm
  const cot = new THREE.MeshStandardMaterial({ color: 0x8d6a45, roughness: 0.85 }), [sx, sz] = CHO['nhan-sam']; for (const a of [-0.85, 0.85]) for (const b of [-0.7, 0.7]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 8), cot); c.position.set(sx + a, 0.56, sz + b); c.castShadow = true; vuon.add(c); }
  { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#23402f'; for (let i = 0; i < S; i += 8) { x.fillRect(i, 0, 5, S); x.fillRect(0, i, S, 5); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); t.colorSpace = THREE.SRGBColorSpace; const L = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.56), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 })); L.rotation.x = -Math.PI / 2 + 0.06; L.position.set(sx, 1.12, sz); L.castShadow = true; L.raycast = () => {}; vuon.add(L); }
  // cỏ ngoài các luống và khu đất trồng
  const nc = NHO ? 8000 : 24000, la = new THREE.BufferGeometry(), P = [], ix = [], q = rng('co vuon'); // mỗi khóm sáu lá ngắn, to bản, xoè nằm
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + q() * 0.8, L = 0.034 + q() * 0.03, w = 0.0034 + q() * 0.0018, h = 0.014 + q() * 0.02, o = q() * 0.022, X = Math.cos(a), Z = Math.sin(a), n = P.length / 3; P.push(X * o, 0, Z * o, X * (o + L * 0.45) - Z * w, h, Z * (o + L * 0.45) + X * w, X * (o + L * 0.45) + Z * w, h, Z * (o + L * 0.45) - X * w, X * (o + L), h * 0.75, Z * (o + L)); ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  la.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); la.setIndex(ix); la.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length / 3).fill([0, 1, 0.1]).flat(), 3));
  const C = new THREE.InstancedMesh(la, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.4 }), nc), BO = { x: -5.1, z: 1.8, rx: 1.45, rz: 1.9 };
  const biDat = (x, z) => trong(AO, x, z, 1.08) || trong(CAT, x, z, 1.02) || trong(MUN, x, z, 1.02) || trong(BO, x, z, 1.12) || (Math.abs(x) < 3.8 && z > -1.7 && z < 2.3) || (Math.abs(x) < 3.9 && z > 2.6 && z < 3.7) || (Math.abs(x) < 0.95 && z > 2) || DAT.some(([dx, dz, rx, rz]) => trong({ x: dx, z: dz, rx, rz }, x, z, 1));
  for (let i = 0; i < nc;) { const x = (q() - 0.5) * 24, z = 9 - 17 * q() * Math.sqrt(q()); if (biDat(x, z)) continue; M.position.set(x, 0, z); M.rotation.set(0, q() * 6.28, 0); M.scale.setScalar(0.8 + q() * 0.7); M.updateMatrix(); C.setMatrixAt(i, M.matrix); C.setColorAt(i, k.setHSL(0.235 + q() * 0.05, 0.42 + q() * 0.16, 0.26 + q() * 0.18)); i++; }
  // cánh hoa đào rụng quanh gốc
  { const n = 260, g = new THREE.CircleGeometry(0.012, 6), I = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), n), goc = [[0, 0], ...KHOM.dao]; for (let i = 0; i < n; i++) { const [dx, dz] = goc[i % goc.length], a = q() * 6.283, d = 0.3 + 2 * Math.sqrt(q()); M.position.set(CHO.dao[0] + dx + Math.cos(a) * d, 0.028, CHO.dao[1] + dz + Math.sin(a) * d); M.rotation.set(-1.57 + (q() - 0.5) * 0.7, 0, q() * 6); M.scale.set(1, 1.5, 1); M.updateMatrix(); I.setMatrixAt(i, M.matrix); I.setColorAt(i, k.setHSL(0.93, 0.62, 0.7 + q() * 0.14)); } I.receiveShadow = true; I.raycast = () => {}; vuon.add(I); }
  C.receiveShadow = true; C.raycast = () => {}; C.userData = { k: 1, n: nc }; vuon.add(C); vat.push(C);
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
function cam(h, p, xoay = 0, cao = 0) { // cao: cọc cao hơn để cây phía trước không che biển
  const g = new THREE.Group(), coc = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.44 + cao, 8), new THREE.MeshStandardMaterial({ color: 0x5d6468, metalness: 0.6, roughness: 0.45 })), trang = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.6 }), mat = new THREE.MeshStandardMaterial({ map: vanBien(h), color: 0xe4e4e0, roughness: 0.9, envMapIntensity: 0.3 }), b = new THREE.Mesh(new THREE.BoxGeometry(CO_BIEN, CO_BIEN * 2 / 3, 0.008), [trang, trang, trang, trang, mat, trang]);
  coc.position.set(0, 0.13 + cao / 2, -0.012); b.position.set(0, 0.34 + cao, 0); b.rotation.x = -0.32; coc.castShadow = b.castShadow = true; g.add(coc, b); g.position.copy(p); g.rotation.y = xoay; b.userData.id = h.id; g.userData.mat = mat; vuon.add(g); return { g, b, mat };
}

// ── Dữ liệu, trồng dần từng cây ────────────────────────────────────────────
let DS = [], KHU = []; const theoId = {}, cayV = {}, gocV = {} /* chỗ đứng của từng gốc: cây chính rồi các cây trồng thêm */, bienV = {}, bat = [], vat = [];
const nghi = () => new Promise((r) => setTimeout(r, 0));
async function taiDuLieu() { const r = await fetch('/api/content/pharm-vuon-duoc-lieu'); if (!r.ok) throw new Error(r.status); const j = await r.json(), ds = (j.items || []).filter((x) => CHO[x.id]); if (!ds.length) throw new Error('trống'); KHU = (j.items.find((x) => x.id === '_khu') || {}).ds || []; DS = KHU.flatMap((k) => ds.filter((x) => x.khu === k.id)); if (!DS.length) DS = ds; DS.forEach((h) => { theoId[h.id] = h; }); }
function dsChon() { const s = $('chon'); s.innerHTML = '<option value="">Chọn cây…</option>'; KHU.forEach((k) => { const g = document.createElement('optgroup'); g.label = k.ten; DS.filter((h) => h.khu === k.id).forEach((h) => { const o = document.createElement('option'); o.value = h.id; o.textContent = h.ten; g.appendChild(o); }); s.appendChild(g); }); s.disabled = false; }
function trongThem(h, c, x, y, z) {
  const xa = h.khu === 'go', o = NHO ? (xa ? 0.05 : 0.022) : h.id === 'dao' ? 0.011 : xa ? 0.03 : h.id === 'cuc-hoa-vang' ? 0.006 : 0.0105, L = KHOM[h.id] || [], r = rng(`vat ${h.id}`), M = new THREE.Object3D(), gian = L === DAY;
  const ds = (NHO ? L.slice(0, Math.ceil(L.length * 0.4)) : L).map(([dx, dz, k]) => { M.position.set(x + dx + (gian || xa ? 0 : (r() - 0.5) * 0.09), h.id === 'sen' ? -0.045 : y, z + dz + (gian || xa ? 0 : (r() - 0.5) * 0.09)); M.rotation.y = gian ? 0 : r() * 6.283; M.scale.setScalar(k || 0.84 + r() * 0.2); M.updateMatrix(); return M.matrix.clone(); });
  if (ds.length) { const g = nhanCay(xa ? dungCay(h.id, { thua: NHO ? 0.35 : 0.5 }).g : c.g, ds, o); vuon.add(g); vat.push(...g.children); gocV[h.id].push(...ds.map((m, j) => ({ m, j, im: g.children }))); } c.g.traverse((m) => { if (m.isMesh) m.geometry = luoiXa(m, h.id === 'dao' ? 0.008 : xa ? 0.022 : 0.004); }); // cây chính giữ lưới mịn hơn
  for (const m of ds) { const e = m.elements, k = Math.hypot(e[0], e[2]), R = Math.max(0.3, c.rong * k * (xa ? 1.1 : 1.3)), H = Math.max(0.3, c.top * k), v = new THREE.Mesh(new THREE.BoxGeometry(R, H, R), AN); v.position.set(e[12], e[13] + H / 2, e[14]); v.userData.id = h.id; vuon.add(v); bat.push(v); }
}
const AN = new THREE.MeshBasicMaterial({ visible: false }); // vùng bấm
async function trongVuon() {
  const thuTu = [...DS].sort((a, b) => (CHO[b.id][1] + (b.khu === 'go' ? -20 : 0)) - (CHO[a.id][1] + (a.khu === 'go' ? -20 : 0)));
  DS.forEach((h) => { const [x, z, bx, bz, y = 0] = CHO[h.id], p = V(x + bx, y, z + bz); const b = cam(h, p, Math.atan2(-p.x, 14 - p.z) * 0.6, h.khu === 'gian' ? 0.75 : z === -0.95 ? 0.22 : 0); bienV[h.id] = b; bat.push(b.b); }); renderer.shadowMap.needsUpdate = true; ve(); await nghi();
  for (let i = 0; i < thuTu.length && song; i++) {
    const h = thuTu[i], [x, z, , , y = 0, xoay = 0] = CHO[h.id]; $('dang-trong').textContent = `Đang trồng ${i + 1}/${thuTu.length}`;
    while (xem.dang && song) await new Promise((r) => setTimeout(r, 250)); // đang xem riêng một cây thì nhường máy
    try { const c = dungCay(h.id, { thua: NHO ? 0.5 : 1 }); c.g.position.set(x, h.id === 'sen' ? -0.045 : y, z); c.g.rotation.y = xoay * RAD; vuon.add(c.g); cayV[h.id] = c; c.g.updateMatrix(); gocV[h.id] = [{ m: c.g.matrix.clone() }]; trongThem(h, c, x, y, z);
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
  const c = xem.cay; if (!c) return; const H = c.top + c.depth, y0 = phan === 'ngon' ? c.top - Math.min(H * 0.34, Math.max(0.3, c.rong * 0.7)) : -c.depth, y1 = phan === 're' ? Math.min(c.top, Math.max(c.depth * 0.55, 0.06)) : c.top, k = khungNhin(), w = Math.max(200, innerWidth - k.trai), h = Math.max(200, CAO_KHUNG() - k.tren - k.duoi), hop = c.hop, rong = phan === 'cay' || !phan ? Math.max(hop.max.x - hop.min.x, hop.max.z - hop.min.z) : Math.min(hop.max.x - hop.min.x, (y1 - y0) * w / h), t = Math.tan(15 * RAD), cao = (y1 - y0) * 1.08, m = V(phan === 'cay' || !phan ? (hop.min.x + hop.max.x) / 2 : 0, (y0 + y1) / 2, 0); let d = Math.max(cao / 2 / t * (CAO_KHUNG() / h), rong * 1.06 / 2 / t * (CAO_KHUNG() / w)) + (phan === 'cay' || !phan ? rong * 0.35 : 0);
  const rieng = phan === 'rieng' && c.rieng; if (c.rieng) { c.rieng.g.parent.children.forEach((o) => { o.visible = rieng ? o === c.rieng.g : o !== c.rieng.g; }); if (xem.vach) xem.vach.visible = !rieng; }
  if (rieng) { c.g.updateMatrixWorld(true); c.rieng.hop.setFromObject(c.rieng.g, true).getCenter(m); /* đo lại vì cây có thể đã xoay */ d = Math.max(((c.rieng.hop.max.y - c.rieng.hop.min.y) * 0.88 + (c.rieng.hop.max.z - c.rieng.hop.min.z) * 0.48) * 1.12 / 2 / t * (CAO_KHUNG() / h), (c.rieng.hop.max.x - c.rieng.hop.min.x) * 1.25 / 2 / t * (CAO_KHUNG() / w)); }
  mayX.setViewOffset(innerWidth, CAO_KHUNG(), -k.trai / 2, (k.duoi - k.tren) / 2, innerWidth, CAO_KHUNG());
  const tu = { p: mayX.position.clone(), t: laiX.target.clone() }, den = { p: m.clone().add(V(0.12, phan === 're' ? 0.02 : phan === 'rieng' ? 0.55 : 0.16, 1).normalize().multiplyScalar(d)), t: m }; laiX.minDistance = d * 0.05; laiX.maxDistance = d * 2.2; mayX.near = d * 0.01; mayX.far = d * 20; mayX.updateProjectionMatrix();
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
    boRo(); donVan(); const c = dungCay(id, { ro: true, tong: NHO ? 260000 : 700000 }); phong.add(c.g); xem.cay = c; c.g.traverse((o) => { if (o.userData.xemRieng) c.rieng = o.userData.xemRieng; });
    document.querySelector('#phan [data-p=rieng]')?.remove(); if (c.rieng) { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = 'rieng'; b.textContent = c.rieng.ten; $('phan').append(b); }
    // vạch mặt đất: vòng mảnh màu nâu quanh gốc
    const R = Math.min(c.rong * 1.02, Math.max(0.12, c.depth * 1.1)), v = new THREE.Mesh(new THREE.RingGeometry(R * 0.985, R, 90), new THREE.MeshBasicMaterial({ color: id === 'sen' ? 0x7fb0c4 : 0xb79a72, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); v.rotation.x = -Math.PI / 2; phong.add(v); xem.vach = v; $('x-cao').textContent = id === 'sen' ? `Cao trên mặt nước ${met(c.top)}` : h.khu === 'gian' ? `Giàn trong vườn cao ${h.id === 'muop-dang' ? '2' : '1,9'} m` : `Cây trong vườn cao ${met(c.top)}`;
  } catch (e) { console.error(e); $('x-cao').textContent = 'Không dựng được cây này, thử tải lại trang.'; }
  xem.moi = true; xem.xoay = !matchMedia('(prefers-reduced-motion: reduce)').matches; canh('cay'); $('man').classList.remove('on'); xem.ban = false;
}
function veVuon() { if (!xem.dang || xem.ban) return; $('man').classList.add('on'); setTimeout(() => { boCay(); xem.dang = null; xem.bay = null; $('chon').value = ''; document.body.classList.remove('xem'); laiX.enabled = false; lai.enabled = true; lai.update(); RO.can = true; $('man').classList.remove('on'); ve(); }, 200); }
const ke = (d) => { const i = DS.findIndex((h) => h.id === xem.dang); moCay(DS[(i + d + DS.length) % DS.length].id); };

// ── Lại gần thì cây trong vườn đổi sang đúng mẫu rõ của phần xem riêng ──────
// Chỉ làm khi máy quay đã đứng yên; mỗi lượt dựng một loài, gốc gần nhất trước, dừng khi hết ngân sách tam giác.
const RO = { can: true, luc: 0, ban: false, kho: new Map(), hien: new Map() }, _hc = new THREE.Frustum(), _cau = new THREE.Sphere(), _mt = new THREE.Matrix4();
lai.addEventListener('change', () => { RO.can = true; RO.luc = performance.now(); });
function chonRo() {
  _hc.setFromProjectionMatrix(_mt.multiplyMatrices(mayV.projectionMatrix, mayV.matrixWorldInverse)); const L = [], p = mayV.position;
  for (const id in gocV) { const c = cayV[id], tam = (theoId[id].khu === 'go' ? 4 : 2) * (NHO ? 0.75 : 1); gocV[id].forEach((g, i) => { const e = g.m.elements, k = Math.hypot(e[0], e[2]), H = c.top * k, y = Math.min(Math.max(p.y, e[13]), e[13] + H), d = Math.hypot(p.x - e[12], p.y - y, p.z - e[14]) - Math.min(c.rong * k, 1) * 0.6; if (d > tam * (RO.hien.get(id)?.i.includes(i) ? 1.25 : 1)) return; _cau.center.set(e[12], e[13] + H / 2, e[14]); _cau.radius = Math.max(H / 2, c.rong * k); if (_hc.intersectsSphere(_cau)) L.push({ id, i, d }); }); }
  const M = new Map(); L.sort((a, b) => a.d - b.d).forEach(({ id, i }) => { if (!M.has(id)) { if (M.size >= (NHO || ratYeu ? 1 : 4)) return; M.set(id, []); } M.get(id).push(i); }); return M;
}
/** Hiện bản rõ ở các gốc `i`, bản nhẹ ở những gốc còn lại. */
function doiRo(id, i, g) {
  const cu = RO.hien.get(id); if (cu) { vuon.remove(cu.g); cu.g.children.forEach((m) => m.dispose()); RO.hien.delete(id); } if (g) { vuon.add(g); RO.hien.set(id, { g, i }); }
  cayV[id].g.visible = !i.includes(0); const them = gocV[id].slice(1); if (them.length) them[0].im.forEach((m) => { const A = m.instanceMatrix, k = m.userData.k * 16; if (!m.userData.goc) { if (!i.length) return; m.userData.goc = A.array.slice(); } A.array.set(m.userData.goc); i.forEach((q) => { if (q) for (let z = (q - 1) * k; z < q * k; z++) A.array[z] = z % 16 === 15 ? 1 : 0; }); A.needsUpdate = true; });
  renderer.shadowMap.needsUpdate = true; ve();
}
function boRo() { [...RO.hien.keys()].forEach((id) => doiRo(id, [])); RO.kho.forEach(({ g }) => g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.dispose?.(); } })); RO.kho.clear(); RO.can = true; }
function mauRo(id) {
  let r = RO.kho.get(id); if (r) { RO.kho.delete(id); RO.kho.set(id, r); return r; }
  if (RO.kho.size >= 5) for (const [k, { g }] of RO.kho) if (!RO.hien.has(k)) { g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.dispose?.(); } }); RO.kho.delete(k); break; }
  const { g } = dungCay(id, { ro: true, tong: NHO ? 90000 : 240000 }); g.children.filter((o) => o.userData.xemRieng).forEach((o) => g.remove(o)); let tg = 0; g.traverse((m) => { if (m.isMesh) tg += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); r = { g, tg }; RO.kho.set(id, r); return r;
}
async function capRo() {
  if (RO.ban) return; RO.ban = true; RO.can = false; let con = NHO || ratYeu ? 5e5 : 2.4e6; const doi = () => RO.can || xem.dang || !song;
  try {
    const chon = chonRo(); [...RO.hien.keys()].forEach((id) => { if (!chon.has(id)) doiRo(id, []); });
    for (const [id, ds] of chon) {
      if (con <= 0) { if (RO.hien.has(id)) doiRo(id, []); continue; } await nghi(); if (doi()) break; const r = mauRo(id), i = ds.slice(0, Math.max(con > 2e6 ? 1 : 0, Math.floor(con / r.tg))); con -= i.length * r.tg;
      if (!i.length) { if (RO.hien.has(id)) doiRo(id, []); continue; } if (RO.hien.get(id)?.i.join() === i.join()) continue;
      const g = nhanCay(r.g, i.map((q) => gocV[id][q].m), 0); await renderer.compileAsync(g, mayV, vuon); if (xem.dang || !song) break; doiRo(id, i, g); await new Promise((x) => requestAnimationFrame(x));
    }
  } catch (e) { console.error('Không dựng được bản rõ', e); } RO.ban = false;
}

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
  const d = mayX.position.distanceTo(laiX.target), px = CAO_KHUNG() / (2 * d * Math.tan(15 * RAD)), m = (innerWidth > 760 ? 150 : 70) / px, b = 10 ** Math.floor(Math.log10(m)), v = [5, 2, 1].map((k) => k * b).find((k) => k <= m); const s = `${Math.round(v * px)}|${v >= 1 ? `${v} m` : v >= 0.01 ? `${Math.round(v * 100)} cm` : `${+(v * 1000).toFixed(1)} mm`}`; if (s !== coThuoc) { coThuoc = s; const [w, t] = s.split('|'); $('thuoc-v').style.width = `${w}px`; $('thuoc-t').textContent = t; }
}
/** Máy chậm: lần đầu chỉ bớt nét khi đang xoay; vẫn chậm thì giữ bốn phần mười số cây và khóm cỏ trồng thêm. */
function giamTai() { cham = 0; if (yeu) { ratYeu = true; vat.forEach((m) => { m.count = m.userData.k * Math.ceil(m.userData.n * 0.4); }); renderer.shadowMap.needsUpdate = true; ve(); } yeu = true; }
function lap(t) {
  if (!song) return; requestAnimationFrame(lap); const dt = Math.min(0.05, (t - truocT) / 1000); truocT = t; if (document.hidden) return;
  if (bayV) { bayV.t = Math.min(1, bayV.t + dt / 0.6); const k = em(bayV.t); mayV.position.lerpVectors(bayV.tu.p, bayV.den.p, k); lai.target.lerpVectors(bayV.tu.t, bayV.den.t, k); mayV.lookAt(lai.target); if (bayV.t === 1) bayV = null; ve(); } else if (!xem.cay) lai.update();
  if (xem.cay) { if (xem.bay) { const b = xem.bay; b.t = Math.min(1, b.t + dt / 0.55); const k = em(b.t); mayX.position.lerpVectors(b.tu.p, b.den.p, k); laiX.target.lerpVectors(b.tu.t, b.den.t, k); if (b.t === 1) xem.bay = null; ve(); } if (xem.xoay) { xem.cay.g.rotation.y += dt * 0.25; ve(); } laiX.update(); }
  if (RO.can && !RO.ban && !bayV && !xem.dang && $('dang-trong').hidden && performance.now() - RO.luc > 260) capRo();
  // Máy yếu (vẽ liên tục mà dưới 20 hình một giây): chỉ bớt nét TRONG LÚC đang xoay; dừng tay là vẽ lại đủ nét, không để hình mờ.
  if (yeu && !canVe && t - veCuoi > 160 && renderer.getPixelRatio() < NET()) { renderer.setPixelRatio(NET()); canVe = 1; veCuoi = Infinity; }
  if (canVe > 0) { canVe--; if (veCuoi === Infinity) veCuoi = t; else { veCuoi = t; if (yeu) { const n = xem.cay ? NET() : Math.max(1, NET() * 0.62); if (renderer.getPixelRatio() !== n) renderer.setPixelRatio(n); } }
    if (!ratYeu && $('dang-trong').hidden && !xem.dang) { cham = dt > 0.049 ? cham + 1 : Math.max(0, cham - 1); if (cham > 14) giamTai(); }
    if (xem.cay) { thuoc(); renderer.render(phong, mayX); } else renderer.render(vuon, mayV); }
}
const chua = () => mayV.setViewOffset(innerWidth, CAO_KHUNG(), 0, -46, innerWidth, CAO_KHUNG()); chua();
const doiCo = () => { const w = innerWidth, h = CAO_KHUNG(); renderer.setPixelRatio(NET()); renderer.setSize(w, h); mayV.aspect = mayX.aspect = w / h; chua(); mayX.updateProjectionMatrix(); if (xem.cay) { xem.moi = true; canh('cay'); } ve(); }; addEventListener('resize', doiCo);
window.__vuon = { xem, moCay, veVuon, canh, renderer, batDo, tra, do_, mayV, lai, RO, gocV, cayV, ve, giamTai }; // để thử
window.__vuonDong = () => { song = false; removeEventListener('resize', doiCo); removeEventListener('keydown', phim); renderer.dispose(); };

(async () => {
  try { await taiDuLieu(); } catch (e) { console.error(e); $('dang-trong').textContent = 'Không tải được dữ liệu vườn. Tải lại trang để thử lại.'; $('loading').hidden = true; return; }
  logo = await taiAnh('/img/gpp/logo-cdyt-hanoi.jpg'); nenDat(); dsChon(); $('loading').hidden = true; requestAnimationFrame(lap); const id = new URLSearchParams(location.search).get('cay'); if (id && theoId[id]) moCay(id); await trongVuon();
})();
