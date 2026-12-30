// Dụng cụ chung của Lab Vật lý đại cương: bộ phận bấm được và bóc lớp, đồ thị nhiều đường, mũi tên, hạt chạy theo dây, tấm bo góc.
import { THREE, PI, sin, cos, min, max, V3, clamp } from './core.js?v=2';
const TAU = PI * 2;
export const DONG = (L, o = {}) => L.mat('#c9743a', { metalness: 0.82, roughness: 0.3, ...o }), THEP = (L, o = {}) => L.mat('#c3ccd2', { metalness: 0.82, roughness: 0.3, ...o });

/** Các bộ phận của một thiết bị. ds: [{ o, ten, mo, boc: [x, y, z] }]. Bấm vào thì hiện tên và công dụng; bóc(1) thì tách rời ra. */
export function boPhan(L, ds) {
  let k = 0, dich = 0, chon = null, t = 0; const nhan = L.label(' ', 0.2, { bg: '#ffc53d' }), hop = new THREE.Box3(), tam = V3(); nhan.visible = false; let cao = 0.2;
  ds.forEach((b, i) => { b.o.userData.id = b.id ?? i; b.goc = b.o.position.clone(); b.v = V3(...(b.boc || [0, 0, 0])); });
  const tim = (o) => ds.find((b) => b.o === o);
  return {
    ds, get chon() { return chon?.id ?? null; }, get k() { return k; }, picks: () => ds.filter((b) => b.o.visible).map((b) => b.o), boc(v, ngay) { dich = v; if (ngay) k = v; }, co(h) { cao = h; },
    pick(o) { const b = o && tim(o); chon = b || null; nhan.visible = !!b; if (!b) { L.say(''); return null; } nhan.text(b.ten); t = 0; L.say(b.mo, 7000); return b; },
    bo() { chon = null; nhan.visible = false; },
    tick(dt) {
      if (k !== dich) { k += clamp(dich - k, -dt * 1.5, dt * 1.5); }
      const e = k * k * (3 - 2 * k); for (const b of ds) if (b.v.lengthSq()) b.o.position.copy(b.goc).addScaledVector(b.v, e);
      if (chon) { t += dt; const s = 1 + 0.035 * max(0, sin(min(t, 0.9) / 0.9 * TAU)) * (t < 0.9 ? 1 : 0); chon.o.scale.setScalar(s); hop.setFromObject(chon.o); hop.getCenter(tam); nhan.position.set(tam.x, hop.max.y + cao * 0.75, tam.z); const w = nhan.scale.x / nhan.scale.y; nhan.scale.set(cao * w, cao, 1); }
    },
  };
}
/** Đồ thị nhiều đường trong bảng điều khiển. ds: [[tên, màu, thang]], push([y…]) với y đã chia thang về −1…1. */
export function doThi(L, ten, ds, { n = 260, am = true } = {}) {
  const dock = L.root.querySelector('.tn-dock'), w = document.createElement('figure'), cv = document.createElement('canvas'), f = document.createElement('figcaption'); w.className = 'tn-chart'; w.append(cv, f); dock.append(w); cv.width = 520; cv.height = 170; const x = cv.getContext('2d'), a = ds.map(() => []);
  f.innerHTML = ''; f.append(ten); ds.forEach(([t, c]) => { if (!t) return; const s = document.createElement('span'); s.style.cssText = `display:inline-flex;align-items:center;gap:5px;margin-left:10px;white-space:nowrap`; const i = document.createElement('i'); i.style.cssText = `width:14px;height:4px;border-radius:2px;background:${c}`; s.append(i, t); f.append(s); });
  const Y = (q) => (am ? 85 - 76 * clamp(q, -1.08, 1.08) : 160 - 148 * clamp(q, -0.04, 1.05)); let cho = 0;
  return { el: w, hien(v) { w.style.display = v ? '' : 'none'; }, xoa() { a.forEach((q) => { q.length = 0; }); this.ve(); }, push(v) { v.forEach((q, i) => { a[i].push(q); if (a[i].length > n) a[i].shift(); }); if (++cho % 2 === 0) this.ve(); },
    /** Vẽ cả đường một lúc: nhận [[y…], …]; danh dau: [vị trí 0…1, màu]. */
    dat(v, danhDau) { v.forEach((q, i) => { a[i] = q; }); this.ve(danhDau); },
    ve(dd) { x.clearRect(0, 0, 520, 170); x.strokeStyle = 'rgba(120,145,155,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(520, Y(0)); x.stroke(); a.forEach((q, i) => { if (!q.length) return; x.strokeStyle = ds[i][1]; x.lineWidth = 3.5; x.lineJoin = 'round'; x.beginPath(); const m = (dd !== undefined ? q.length : n) - 1; q.forEach((v, j) => x.lineTo(j / m * 520, Y(v))); x.stroke(); }); if (dd) { x.strokeStyle = dd[1]; x.lineWidth = 3; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(dd[0] * 520, 4); x.lineTo(dd[0] * 520, 166); x.stroke(); x.setLineDash([]); } } };
}
/** Mũi tên 3D: set(gốc, vectơ) đặt lại vị trí và độ dài; quá ngắn thì ẩn. */
export function muiTen(L, mau, r = 0.03, p = L.scene, sang = true) {
  const g = new THREE.Group(), m = sang ? L.glow(mau) : L.mat(mau), than = L.mesh(new THREE.CylinderGeometry(r, r, 1, 14).translate(0, 0.5, 0), m, 0, 0, 0, g), dau = L.mesh(new THREE.ConeGeometry(r * 2.6, r * 6.5, 18).translate(0, -r * 3.25, 0), m, 0, 0, 0, g), UP = V3(0, 1, 0), n = V3(); than.castShadow = dau.castShadow = false; p.add(g);
  g.set = (a, v) => { const d = v.length(); g.visible = d > r * 1.5; if (!g.visible) return; g.position.copy(a); g.quaternion.setFromUnitVectors(UP, n.copy(v).divideScalar(d)); const h = min(1, d / (r * 9)); dau.scale.setScalar(h); than.scale.set(h, max(0.001, d - r * 6 * h), h); dau.position.y = d; }; g.mau = m; return g;
}
/** Chùm hạt nhỏ (điện tích, proton…): dat(i, x, y, z). */
export function hat(L, n, mau, r = 0.03, p = L.scene, seg = 10) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, seg, seg - 2), L.glow(mau), n), t = new THREE.Matrix4(); m.frustumCulled = false; p.add(m); m.dat = (i, x, y, z, s = 1) => { t.makeScale(s, s, s).setPosition(x, y, z); m.setMatrixAt(i, t); }; m.xong = () => { m.instanceMatrix.needsUpdate = true; }; for (let i = 0; i < n; i++) m.dat(i, 0, -99, 0); return m;
}
/** Tra điểm trên đường gấp khúc theo tỉ lệ độ dài 0…1 (lặp vòng). */
export function theoDuong(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1])); const D = s.at(-1), o = V3(); return { dai: D, tai(u) { let q = (u % 1 + 1) % 1 * D, a = 0, b = s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= q) a = m; else b = m; } return o.copy(pts[a]).lerp(pts[b], (q - s[a]) / (s[b] - s[a] || 1)); } }; }
/** Tấm bo góc nằm ngang (mặt xz), dày h theo y, tâm ở gốc; lo: danh sách lỗ [x, z, bán kính]. */
export function tamBo(w, d, h, r, { vat = min(h * 0.32, 0.05), lo = [] } = {}) {
  const s = new THREE.Shape(), a = w / 2 - vat, b = d / 2 - vat, q = max(0.001, r - vat); s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -PI / 2, 0); s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, PI / 2); s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, PI / 2, PI); s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, PI, PI * 1.5);
  for (const [x, z, R] of lo) { const p = new THREE.Path(); p.absarc(x, -z, R, 0, TAU, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h - vat * 2, bevelEnabled: vat > 0, bevelSize: vat, bevelThickness: vat, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, -(h - vat * 2) / 2); g.rotateX(-PI / 2); return g;
}
/** Điểm của cuộn dây phẳng xoắn ốc (mặt xz). kx, kz: kéo dài thành hình bầu dục. */
export function xoanOc(rt, rn, vong, y = 0, { chia = 56, kx = 1, kz = 1, nguoc = false } = {}) { const P = [], n = vong * chia; for (let i = 0; i <= n; i++) { const a = i / chia * TAU * (nguoc ? -1 : 1), r = rt + (rn - rt) * i / n; P.push(V3(cos(a) * r * kx, y, sin(a) * r * kz)); } return P; }
export const ongDay = (L, pts, r, m, p, seg = 8) => { const e = L.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), pts.length - 1, r, seg), m, 0, 0, 0, p); return e; };
/** Đổi vật liệu sang trong suốt hay đặc. */
export const trong = (m, o) => { for (const q of [].concat(m)) { const t = o < 0.995; if (q.transparent !== t) { q.transparent = t; q.needsUpdate = true; } q.opacity = o; q.depthWrite = !t; } };
export const hienNum = (L, id, v) => { const e = L.root.querySelector(`[data-num="${id}"]`) || L.ui?.[id]?.el; if (e) e.style.display = v ? '' : 'none'; };
/** Gộp nhiều đường thành một lưới ống mảnh (đường sức nhìn rõ hơn nét 1 điểm ảnh). ds: [[V3…], …] */
export function gopOng(ds, r, canh = 5) {
  const P = [], I = [], N = [], t = V3(), u = V3(), v = V3(), a = V3(); let g = 0;
  for (const q of ds) { if (q.length < 2) continue; const n = q.length; for (let i = 0; i < n; i++) { t.subVectors(q[min(n - 1, i + 1)], q[max(0, i - 1)]); if (t.lengthSq() < 1e-12) t.set(0, 1, 0); t.normalize(); if (!i) { a.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0); u.crossVectors(t, a).normalize(); } else { u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) u.crossVectors(t, a); u.normalize(); } v.crossVectors(t, u); for (let j = 0; j < canh; j++) { const w = j / canh * TAU, c = cos(w), k = sin(w); N.push(u.x * c + v.x * k, u.y * c + v.y * k, u.z * c + v.z * k); P.push(q[i].x + N.at(-3) * r, q[i].y + N.at(-2) * r, q[i].z + N.at(-1) * r); if (i < n - 1) { const x = g + i * canh + j, y = g + i * canh + (j + 1) % canh; I.push(x, x + canh, y, y, x + canh, y + canh); } } } g += n * canh; }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); e.setIndex(I); return e;
}
/** Khung vẽ 2D trong cột điều khiển: { k: bút vẽ, hien, ten }. */
export const khungVe = (L, w, h, ten) => { const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'); f.className = 'tn-chart'; c.width = w; c.height = h; c.style.cssText = `width:auto;max-width:100%;height:auto;max-height:230px;aspect-ratio:${w}/${h}`; t.textContent = ten; f.append(c, t); L.root.querySelector('.tn-dock').append(f); return { k: c.getContext('2d'), hien: (v) => { f.style.display = v ? '' : 'none'; }, ten: (s) => { if (t.textContent !== s) t.textContent = s; } }; };
