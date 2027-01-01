// Vật liệu, nhãn và bộ gộp hình của nhà máy GMP. Mọi thứ đứng yên trong một phòng được gộp theo vật liệu để vẽ ít lượt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const { PI, sin, cos, abs, min, max, floor, sqrt, random, round } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const kep = (x, a, b) => min(b, max(a, x)), muot = (t) => t * t * (3 - 2 * t);
let hat = 7; export const ng = (a = 0, b = 1) => { hat = (hat * 16807) % 2147483647; return a + (b - a) * hat / 2147483647; };
export const anh = (w, h, ve, { mau = true, lap = false } = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (mau) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (lap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const lapMet = (t, u, v = u) => { t.repeat.set(1 / u, 1 / v); return t; };   // uv của hình tính bằng mét

// ── vật liệu dùng chung
const soc = anh(256, 256, (k, w, h) => { k.fillStyle = '#8c8c8c'; k.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const g = 118 + ng(0, 58) | 0; k.fillStyle = `rgba(${g},${g},${g},.4)`; k.fillRect(ng(0, w) - 60, ng(0, h), ng(40, 190), 1); } }, { mau: false, lap: true });
const tuong = lapMet(anh(256, 32, (k, w, h) => { k.fillStyle = '#fff'; k.fillRect(0, 0, w, h); k.fillStyle = '#aeb7bb'; k.fillRect(0, 0, 2, h); k.fillStyle = '#e9eef0'; k.fillRect(2, 0, 3, h); }, { lap: true }), 1.18, 1);
const san = lapMet(anh(256, 256, (k, w, h) => { k.fillStyle = '#fafbfb'; k.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(${ng() < 0.5 ? '120,135,145' : '255,255,255'},${ng(0.04, 0.16)})`; k.fillRect(ng(0, w), ng(0, h), ng(1, 2.6), ng(1, 2.6)); } }, { lap: true }), 1.6);
const beTong = lapMet(anh(256, 256, (k, w, h) => { k.fillStyle = '#eee'; k.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = ng(0, w), y = ng(0, h), r = ng(8, 50), g = k.createRadialGradient(x, y, 0, x, y, r), a = ng(0.02, 0.07); g.addColorStop(0, `rgba(${ng() < 0.5 ? '90,100,104' : '255,255,255'},${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(x - r, y - r, 2 * r, 2 * r); } }, { lap: true }), 4);
const canhBao = lapMet(anh(64, 64, (k) => { k.fillStyle = '#f5c400'; k.fillRect(0, 0, 64, 64); k.fillStyle = '#17191b'; for (let i = -2; i < 3; i++) { k.beginPath(); k.moveTo(i * 32, 64); k.lineTo(i * 32 + 16, 64); k.lineTo(i * 32 + 80, 0); k.lineTo(i * 32 + 64, 0); k.fill(); } }, { lap: true }), 0.16);
const luoi = lapMet(anh(64, 64, (k) => { k.fillStyle = '#fff'; k.fillRect(0, 0, 64, 64); k.fillStyle = '#5c666b'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { k.beginPath(); k.arc(8 + x * 16, 8 + y * 16, 4.6, 0, TAU); k.fill(); } }, { lap: true }), 0.09);
const S = (color, roughness = 0.6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const met = (color, roughness, o = {}) => S(color, roughness, 1, { roughnessMap: lapMet(soc.clone(), 0.9), envMapIntensity: 1.12, ...o });
export const M = {
  inox: met('#b4babe', 0.47), inoxBong: met('#ccd1d4', 0.2), inoxToi: met('#737c82', 0.52), nhom: S('#c3cbd0', 0.42, 0.85), thep: S('#59636a', 0.45, 0.8), den: S('#1b1f22', 0.5), denBong: S('#101315', 0.18), xam: S('#8b959b', 0.6),
  tuong: S('#e3e8e7', 0.42, 0, { map: tuong }), bo: S('#c9d2d1', 0.42), tran: S('#f1f4f4', 0.7, 0, { map: tuong, emissive: '#dfe6e8', emissiveIntensity: 0.3 }), san: S('#9aaeab', 0.16, 0, { map: san }), sanKho: S('#a9b1b0', 0.36, 0, { map: beTong, envMapIntensity: 0.7 }), tuongKho: S('#e2e6e5', 0.85),
  cua: S('#2670ae', 0.36), khungCua: S('#d4dadd', 0.4, 0.6), trang: S('#f4f6f6', 0.5), kem: S('#e9e5d8', 0.8), bot: S('#fbfaf6', 0.95), vai: S('#eef0ee', 0.95), nhua: S('#1c66b4', 0.42), nhuaTrang: S('#f1f3f2', 0.42), pallet: S('#2a63b8', 0.55), keXanh: S('#1f4f9c', 0.42, 0.25), keCam: S('#e8651c', 0.45, 0.2), vang: S('#f2c300', 0.5), do: S('#cf2b26', 0.45), xanhLa: S('#239a57', 0.45), giay: S('#c99c69', 0.88), bang: S('#1f9c86', 0.5), caoSu: S('#26292b', 0.85), dong: S('#c98a4a', 0.35, 0.9), luc: S('#2aa47a', 0.5), go: S('#c59d6a', 0.7),
  canhBao: S('#ffffff', 0.55, 0, { map: canhBao }), luoi: S('#eef1f2', 0.45, 0.3, { map: luoi }), lo: S('#dfe5e8', 0.4, 0.7, { map: luoi }),
  kinh: new THREE.MeshPhysicalMaterial({ color: '#dcecf2', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide }),
  kinhDam: new THREE.MeshPhysicalMaterial({ color: '#b9d2dc', roughness: 0.05, transparent: true, opacity: 0.24, depthWrite: false, envMapIntensity: 1.7, side: THREE.DoubleSide }),
  silicon: S('#e9efe9', 0.3, 0, { transparent: true, opacity: 0.72 }), rem: S('#cfe6ea', 0.2, 0, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), nuoc: S('#bfe3f0', 0.06, 0, { transparent: true, opacity: 0.55, depthWrite: false }),
  den2: new THREE.MeshBasicMaterial({ color: '#ffffff' }), denDo: new THREE.MeshBasicMaterial({ color: '#ff3b30' }), denXanh: new THREE.MeshBasicMaterial({ color: '#2fe07a' }), an: new THREE.MeshBasicMaterial({ visible: false }),
};

// ── hình cơ bản, uv tính bằng mét
function uvMet(g) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = abs(n.getX(i)), b = abs(n.getY(i)), c = abs(n.getZ(i)); if (b >= a && b >= c) uv.setXY(i, p.getX(i), p.getZ(i)); else if (a > c) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i)); } return g; }
const uvNhan = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; };
export const gHop = (w, h, d) => uvMet(new THREE.BoxGeometry(w, h, d));
/** Hộp bo cạnh bán kính r. */
export function gBo(w, h, d, r = 0.02, n = 2) {
  r = min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const s = 2 * n + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, m = g.attributes.normal, a = V3(), b = V3();
  const o = (t, l) => { const i = Math.round((t + 0.5) * s); return i <= n ? [-(l / 2 - r), -(n - i) / n] : [l / 2 - r, (i - n - 1) / n]; };
  for (let i = 0; i < p.count; i++) { const [x, u] = o(p.getX(i), w), [y, v] = o(p.getY(i), h), [z, q] = o(p.getZ(i), d); a.set(Math.tan(u * PI / 4), Math.tan(v * PI / 4), Math.tan(q * PI / 4)); b.set(m.getX(i), m.getY(i), m.getZ(i)); if (b.x) a.x = b.x; if (b.y) a.y = b.y; if (b.z) a.z = b.z; a.normalize(); p.setXYZ(i, x + a.x * r, y + a.y * r, z + a.z * r); m.setXYZ(i, a.x, a.y, a.z); }
  return uvMet(g);
}
export const gTru = (r1, r2, h, seg = 28, ho = false, a = 0, l = TAU) => uvNhan(new THREE.CylinderGeometry(r1, r2, h, seg, 1, ho, a, l), max(r1, r2) * l, h);
export const gTien = (ds, seg = 40) => uvNhan(new THREE.LatheGeometry(ds.map(([x, y]) => new THREE.Vector2(x, y)), seg), TAU * 0.4, 1);
export const gCau = (r, a = 24, b = 14) => new THREE.SphereGeometry(r, a, b);
export const gVong = (R, r, a = 8, b = 40, cung = TAU) => new THREE.TorusGeometry(R, r, a, b, cung);
/** Ống đi qua các điểm, góc bo tròn. */
export function gOng(ds, r = 0.02, bo = 0.12, seg = 10) {
  const P = ds.map((p) => V3(...p)), c = new THREE.CurvePath(); let t = P[0];
  for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), k = min(bo, a.length() / 2, b.length() / 2), u = P[i].clone().addScaledVector(a.normalize(), k), v = P[i].clone().addScaledVector(b.normalize(), k); c.add(new THREE.LineCurve3(t, u)); c.add(new THREE.QuadraticBezierCurve3(u, P[i], v)); t = v; }
  c.add(new THREE.LineCurve3(t, P.at(-1))); const g = new THREE.TubeGeometry(c, max(2, (P.length - 2) * 9 + 3), r, seg); return uvNhan(g, c.getLength(), TAU * r);
}

/** Bộ gộp hình: thêm hình theo vật liệu rồi xong(nhóm) ra mỗi vật liệu một lưới. */
export class Xay {
  constructor() { this.o = new Map(); this.m = [new THREE.Matrix4()]; this.chan = []; }
  /** Đặt cụm con tại (x, y, z), xoay ry; hình thêm trong fn theo hệ của cụm. */
  tai(x, y, z, ry, fn) { const m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z); this.m.push(this.m.at(-1).clone().multiply(m)); fn(this); this.m.pop(); return this; }
  g(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(this.m.at(-1)); geo.applyMatrix4(m);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); for (const k in geo.attributes) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!this.o.has(mat)) this.o.set(mat, []); this.o.get(mat).push(geo); return this;
  }
  hop(mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.g(gHop(w, h, d), mat, x, y, z, rx, ry, rz); }
  bo(mat, w, h, d, x, y, z, r = 0.02, ry = 0, rx = 0, rz = 0) { return this.g(gBo(w, h, d, r), mat, x, y, z, rx, ry, rz); }
  tru(mat, r, h, x, y, z, { r2 = r, seg = 24, rx = 0, rz = 0, ho = false } = {}) { return this.g(gTru(r, r2, h, seg, ho), mat, x, y, z, rx, 0, rz); }
  tien(mat, ds, x, y, z, { seg = 40, rx = 0, rz = 0 } = {}) { return this.g(gTien(ds, seg), mat, x, y, z, rx, 0, rz); }
  ong(mat, ds, r = 0.02, bo = 0.12, seg = 10) { return this.g(gOng(ds, r, bo, seg), mat); }
  vong(mat, R, r, x, y, z, { rx = 0, ry = 0, b = 40 } = {}) { return this.g(gVong(R, r, 8, b), mat, x, y, z, rx, ry); }
  cau(mat, r, x, y, z) { return this.g(gCau(r), mat, x, y, z); }
  /** Bánh xe đẩy tại chân (x, z). */
  banh(x, z, r = 0.055) { this.tru(M.caoSu, r, 0.035, x, r, z, { rz: PI / 2, seg: 18 }); this.hop(M.nhom, 0.055, 0.05, 0.09, x, r * 2 + 0.012, z); return this; }
  /** Vết chân máy, để tô bóng tiếp xúc dưới sàn. */
  dau(w, d, x = 0, z = 0) { const p = V3(x, 0, z).applyMatrix4(this.m.at(-1)), e = new THREE.Euler().setFromRotationMatrix(this.m.at(-1), 'YXZ'); this.chan.push([p.x, p.z, w, d, e.y]); return this; }
  xong(nhom, { bong = true } = {}) { for (const [mat, ds] of this.o) { const m = new THREE.Mesh(ds.length > 1 ? mergeGeometries(ds) : ds[0], mat), trong = mat.transparent || mat === M.den2; m.castShadow = bong && !trong; m.receiveShadow = !trong; if (trong) m.renderOrder = 3; nhom.add(m); } this.o.clear(); return nhom; }
}
/** Dựng một nhóm riêng (bộ phận chuyển động). */
export const cum = (fn, cha, x = 0, y = 0, z = 0) => { const g = new THREE.Group(), k = new Xay(); fn(k); k.xong(g); g.position.set(x, y, z); cha?.add(g); return g; };
export const luoiNhieu = (geo, mat, n, cha) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; cha?.add(m); return m; };

// ── chữ, màn hình, đồng hồ
export const CHU = '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", sans-serif';
export const tam = (t, w, h, cha, x, y, z, ry = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, ...o })); m.position.set(x, y, z); m.rotation.y = ry; cha.add(m); return m; };
export const vuaChu = (k, s, rong, co, nang = 700) => { do { k.font = `${nang} ${co}px ${CHU}`; co -= 2; } while (co > 8 && k.measureText(s).width > rong); };
/** Biển phòng: nền xanh tím, viền trắng góc lõm, tiếng Việt trên, tiếng Anh dưới. */
export function bienPhong(vi, en, w = 0.62, h = 0.27) {
  return tam(anh(512, 224, (k) => { k.fillStyle = '#312c86'; k.fillRect(0, 0, 512, 224); k.strokeStyle = '#fff'; k.lineWidth = 5; k.beginPath(); const a = 16, b = 512 - 16, c = 16, d = 224 - 16, r = 22; k.moveTo(a + r, c); k.lineTo(b - r, c); k.arc(b, c, r, PI, PI / 2, true); k.lineTo(b, d - r); k.arc(b, d, r, -PI / 2, PI, true); k.lineTo(a + r, d); k.arc(a, d, r, 0, -PI / 2, true); k.lineTo(a, c + r); k.arc(a, c, r, PI / 2, 0, true); k.stroke(); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; const D = vi.split('|'); D.forEach((s, i) => { vuaChu(k, s, 430, D.length > 1 ? 44 : 54); k.fillText(s, 256, D.length > 1 ? 66 + i * 50 : 92); }); vuaChu(k, en, 420, 30, 500); k.fillText(en, 256, D.length > 1 ? 172 : 156); }), w, h, new THREE.Group(), 0, 0, 0);
}
const mat0 = anh(256, 256, (k) => { k.fillStyle = '#fdfdfb'; k.beginPath(); k.arc(128, 128, 128, 0, TAU); k.fill(); k.strokeStyle = k.fillStyle = '#14181a'; k.textAlign = 'center'; k.textBaseline = 'middle'; for (let i = 0; i <= 30; i++) { const a = PI * (0.75 + 1.5 * i / 30), L = i % 5 ? 10 : 20; k.lineWidth = i % 5 ? 2 : 4; k.beginPath(); k.moveTo(128 + cos(a) * 112, 128 + sin(a) * 112); k.lineTo(128 + cos(a) * (112 - L), 128 + sin(a) * (112 - L)); k.stroke(); if (i % 5 === 0) { k.font = `700 24px ${CHU}`; k.fillText(i * 2, 128 + cos(a) * 76, 128 + sin(a) * 76); } } k.font = `600 22px ${CHU}`; k.fillText('Pa', 128, 182); });
/** Đồng hồ chênh áp 0–60 Pa. Trả nhóm có .dat(Pa). */
export function dongHoAp(pa = 15) {
  const g = cum((k) => { k.tru(M.den, 0.068, 0.035, 0, 0, 0.017, { rx: PI / 2, seg: 32 }); k.vong(M.denBong, 0.062, 0.007, 0, 0, 0.036); }), t = tam(mat0, 0.118, 0.118, g, 0, 0, 0.036, 0, { roughness: 0.3, transparent: true }); void t;
  const kim = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.002).translate(0, 0.019, 0), M.do); kim.position.z = 0.04; g.add(kim); let v = pa; g.dat = (p) => { v = p; kim.rotation.z = PI * 0.75 - PI * 1.5 * kep(p, -2, 62) / 60; }; g.dat(pa); Object.defineProperty(g, 'pa', { get: () => v }); return g;
}
/** Màn hình điều khiển vẽ lại được: m.ve((k, w, h) => …). */
export function manHinh(w, h, cha, x, y, z, ry = 0, rx = 0, px = 512) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); cha.add(m); let cu = '';
  /** ds: [[nhãn, giá trị, đơn vị]…]; chỉ vẽ lại khi nội dung đổi. */
  m.so = (ten, ds, den = '#2fe07a') => { const s = JSON.stringify([ten, ds, den]); if (s === cu) return; cu = s; const W = c.width, H = c.height, hh = H * 0.17; k.fillStyle = '#e8eef1'; k.fillRect(0, 0, W, H); k.fillStyle = '#23507f'; k.fillRect(0, 0, W, hh); k.fillStyle = '#fff'; k.textBaseline = 'middle'; k.textAlign = 'left'; vuaChu(k, ten, W * 0.8, hh * 0.62); k.fillText(ten, W * 0.03, hh / 2); k.fillStyle = den; k.beginPath(); k.arc(W * 0.95, hh / 2, hh * 0.24, 0, TAU); k.fill(); const n = ds.length, cot = n > 3 ? 2 : 1, hang = Math.ceil(n / cot), oh = (H - hh) / hang, ow = W / cot; ds.forEach(([a, b, u], i) => { const X = (i % cot) * ow, Y = hh + floor(i / cot) * oh; k.fillStyle = '#fff'; k.fillRect(X + 6, Y + 6, ow - 12, oh - 12); k.fillStyle = '#4b5f6b'; k.textAlign = 'left'; vuaChu(k, a, ow * 0.86, oh * 0.24, 500); k.fillText(a, X + 18, Y + oh * 0.27); k.fillStyle = '#10263a'; const S2 = `${b}${u ? ` ${u}` : ''}`; vuaChu(k, S2, ow * 0.84, oh * 0.44); k.fillText(S2, X + 18, Y + oh * 0.65); }); t.needsUpdate = true; };
  m.ve = (fn) => { cu = ''; fn(k, c.width, c.height); t.needsUpdate = true; }; return m;
}
const TT = { dat: ['ĐẠT', '#1f9a52', '#fff'], bietTru: ['BIỆT TRỮ', '#f3c60a', '#1d1d1d'], loai: ['LOẠI', '#cf2b26', '#fff'] };
/** Nhãn nguyên liệu đủ bốn mục tối thiểu (mục 14.13): tên và mã nội bộ; số lô nhà cung cấp và số kiểm soát; tình trạng; hạn dùng. */
export const nhanKien = (a) => anh(384, 288, (k) => { k.fillStyle = '#fff'; k.fillRect(0, 0, 384, 288); const [s, n, c] = TT[a.tt]; k.fillStyle = n; k.fillRect(0, 0, 384, 78); k.fillStyle = c; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `800 48px ${CHU}`; k.fillText(s, 192, 41); k.fillStyle = '#111'; vuaChu(k, a.ten, 350, 42); k.fillText(a.ten, 192, 108); k.textAlign = 'left'; [['Mã', a.ma, 'KS', a.ks], ['Lô', a.lo, '', ''], ['HD', a.hd, '', '']].forEach(([p, q, u, v], i) => { const y = 156 + i * 46; k.font = `500 27px ${CHU}`; k.fillStyle = '#4b5f6b'; k.fillText(p, 18, y); if (u) k.fillText(u, 202, y); k.fillStyle = '#111'; k.font = `700 ${i ? 38 : 30}px ${CHU}`; k.fillText(q, 64, y); if (v) { vuaChu(k, v, 130, 30); k.fillText(v, 244, y); } }); k.strokeStyle = '#333'; k.lineWidth = 4; k.strokeRect(2, 2, 380, 284); });

/** Ảnh phản chiếu của một phòng sạch: trần sáng, dải đèn, cửa kính tối, cửa xanh. */
export function moiTruong(R) {
  const s = new THREE.Scene(), b = (w, h, d, c, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  b(9, 0.1, 8, '#a9b3b7', 0, -1.4, 0, 0.62); b(9, 0.1, 8, '#ffffff', 0, 1.7, 0, 0.72); for (const z of [-4, 4]) b(9, 3.2, 0.1, '#eef2f3', 0, 0.1, z, 0.66); for (const x of [-4.5, 4.5]) b(0.1, 3.2, 8, '#eef2f3', x, 0.1, 0, 0.6);
  for (let i = -1; i <= 1; i++) for (const z of [-1.9, 1.9]) b(1.5, 0.05, 0.7, '#ffffff', i * 2.7, 1.62, z, 7);
  b(2.6, 1.1, 0.05, '#2f3b42', -1.8, 0.2, -3.9, 0.35); b(1, 2.2, 0.05, '#2670ae', 2.6, -0.3, -3.9, 0.5); b(0.05, 1.2, 3, '#2b363c', 4.4, 0.2, 0.4, 0.3); b(1.4, 1.8, 0.9, '#6e7a80', -3.3, -0.5, 2.6, 0.4); b(1.1, 2.1, 0.05, '#2670ae', 1, -0.3, 3.9, 0.45); b(0.8, 1.2, 0.8, '#39444a', 2.8, -0.8, 1.8, 0.5);
  const p = new THREE.PMREMGenerator(R), t = p.fromScene(s, 0.025).texture; p.dispose(); return t;
}
