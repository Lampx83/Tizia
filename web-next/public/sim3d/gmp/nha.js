// Vỏ nhà máy: mặt bằng, tường panel, cửa, cửa kính, trần, sàn. Toạ độ thật bằng mét; hành lang sạch chạy dọc trục x.
import { THREE, M, Xay, cum, anh, V3, PI, TAU, min, max, abs, floor, cos, sin, kep, ng, bienPhong, dongHoAp } from './vat.js?v=3';

// [x0, x1, z0, z1, cao]
export const MB = {
  kho: [-16, 0, -8.3, 8.3, 6.4], hl: [0, 50, -1.3, 1.3, 2.8],
  thayDo: [0, 7, -8.3, -1.3, 2.8], can: [7, 14, -8.3, -1.3, 2.9], com: [14, 24, -8.3, -1.3, 4.6], tron: [24, 31, -8.3, -1.3, 4.2], dap: [31, 38, -8.3, -1.3, 3.0], nuoc: [38, 50, -8.3, -1.3, 4.2],
  dong: [0, 14, 1.3, 8.3, 3.0], vi: [14, 24, 1.3, 8.3, 3.0], bao: [24, 31, 1.3, 8.3, 3.4], ipc: [31, 38, 1.3, 8.3, 2.9], voTrung: [38, 50, 1.3, 8.3, 3.0],
};
export const tamPhong = (id) => { const [a, b, c, d] = MB[id]; return [(a + b) / 2, (c + d) / 2]; };
const CAO = 2.15;
// cửa: phòng, trục tường, vị trí tường, tâm, rộng, biển
export const CUA = {
  kho: { t: 'x', o: 0, c: 0, r: 1.9, vi: 'KHO NGUYÊN LIỆU', en: 'WAREHOUSE', ap: 5 },
  thayDo: { t: 'z', o: -1.3, c: 5.7, r: 1.0, vi: 'THAY ĐỒ', en: 'GOWNING ROOM', ap: 20 },
  can: { t: 'z', o: -1.3, c: 12.7, r: 1.2, vi: 'CÂN NGUYÊN LIỆU', en: 'WEIGHING & DISPENSING ROOM', ap: 15 },
  com: { t: 'z', o: -1.3, c: 16, r: 1.7, vi: 'DÂY CHUYỀN|LÀM CỐM 120 KG', en: '120 KG GRANULATION LINE', ap: 15 },
  tron: { t: 'z', o: -1.3, c: 25.4, r: 1.7, vi: 'TRỘN HOÀN TẤT', en: 'FINAL BLENDING', ap: 15 },
  dap: { t: 'z', o: -1.3, c: 32.6, r: 1.2, vi: 'DẬP VIÊN', en: 'TABLET COMPRESSION', ap: 15 },
  nuoc: { t: 'z', o: -1.3, c: 39.4, r: 1.2, vi: 'NƯỚC TINH KHIẾT', en: 'PURIFIED WATER SYSTEM', ap: 10 },
  dong: { t: 'z', o: 1.3, c: 12.6, r: 1.7, vi: 'ĐÓNG GÓI CẤP 2', en: 'SECONDARY PACKAGING', ap: 15 },
  vi: { t: 'z', o: 1.3, c: 22.8, r: 1.2, vi: 'ÉP VỈ', en: 'BLISTER PACKING', ap: 15 },
  bao: { t: 'z', o: 1.3, c: 29.8, r: 1.2, vi: 'BAO PHIM', en: 'FILM COATING', ap: 15 },
  ipc: { t: 'z', o: 1.3, c: 36.9, r: 1.0, vi: 'KIỂM TRA|TRONG QUÁ TRÌNH', en: 'IN PROCESS CONTROL', ap: 18 },
  voTrung: { t: 'z', o: 1.3, c: 39.2, r: 1.0, vi: 'KHU VÔ TRÙNG', en: 'STERILE AREA', ap: 30 },
};
// lỗ trên tường: [trục, vị trí tường, từ, đến, y dưới, y trên, có kính]
const LO = [
  ...Object.values(CUA).map((c) => [c.t, c.o, c.c - c.r / 2, c.c + c.r / 2, 0, CAO, 0]),
  ['z', -8.3, 1, 2, 0, CAO, 0], ['x', 0, 5.6, 7.4, 0, 2.4, 0],
  ...[[9.6, 1.9], [20.4, 3], [28.6, 2.2], [35.7, 2.6], [45, 3.4]].map(([c, r]) => ['z', -1.3, c - r / 2, c + r / 2, 1, 2.05, 1]),
  ...[[5.5, 4.4], [18.2, 3.4], [26.6, 2.4], [33.6, 2.2], [44.6, 4.6]].map(([c, r]) => ['z', 1.3, c - r / 2, c + r / 2, 1, 2.05, 1]),
  ['x', 14, 2.1, 4.6, 0.95, 2.1, 1], ['x', 14, 4.8, 5.6, 0.72, 1.35, 0], ['x', 14, 5.8, 7.8, 0.95, 2.1, 1], ['x', 31, 3.4, 6.6, 0.95, 2.05, 1], ['x', 31, -7, -4, 0.95, 2.05, 1],
];
const D = 0.05;
function tuong(k, mat, truc, o, a, b, h, vao) {   // vao: hướng vào phòng
  const dat = (p, q, y0, y1, m = mat, day = D) => { if (q - p < 0.004 || y1 - y0 < 0.004) return; const c = (p + q) / 2, y = (y0 + y1) / 2, e = o + vao * D / 2; truc === 'z' ? k.hop(m, q - p, y1 - y0, day, c, y, e) : k.hop(m, day, y1 - y0, q - p, e, y, c); };
  const lo = LO.filter((l) => l[0] === truc && abs(l[1] - o) < 0.01 && l[2] >= a - 0.01 && l[3] <= b + 0.01).sort((x, y) => x[2] - y[2]); let p = a;
  const chan = (u, v) => { if (v - u < 0.05) return; const c = (u + v) / 2, e = o + vao * (D + 0.018), g = new THREE.BoxGeometry(v - u, 0.075, 0.075); truc === 'z' ? k.g(g, M.bo, c, 0.006, e, PI / 4) : k.g(g.rotateX(PI / 4), M.bo, e, 0.006, c, 0, PI / 2); };
  for (const [, , u, v, y0, y1, kinh] of lo) {
    dat(p, u, 0, h); dat(u, v, 0, y0); dat(u, v, y1, h); chan(p, y0 > 0 ? v : u); p = v;
    const nep = kinh ? M.den : M.khungCua, w = 0.035, e = 0.074; dat(u, u + w, y0, y1, nep, e); dat(v - w, v, y0, y1, nep, e); dat(u, v, y1 - w, y1, nep, e); if (y0) dat(u, v, y0, y0 + w, nep, e);
    if (kinh && vao > 0) { const g = new THREE.PlaneGeometry(v - u, y1 - y0); truc === 'z' ? k.g(g, M.kinh, (u + v) / 2, (y0 + y1) / 2, o) : k.g(g, M.kinh, o, (y0 + y1) / 2, (u + v) / 2, 0, PI / 2); }
  }
  dat(p, b, 0, h); chan(p, b);
}
/** Vỏ một phòng, hình tĩnh theo toạ độ thật. Trả { nhom, tran }. */
export function vo(id) {
  const [x0, x1, z0, z1, h] = MB[id], kho = id === 'kho', k = new Xay(), t = new Xay(), sn = new Xay(), m = kho ? M.tuongKho : M.tuong, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  tuong(k, m, 'z', z0, x0, x1, h, 1); tuong(k, m, 'z', z1, x0, x1, h, -1); tuong(k, m, 'x', x0, z0, z1, h, 1); tuong(k, m, 'x', x1, z0, z1, h, -1);
  sn.hop(kho ? M.sanKho : M.san, w, 0.1, d, cx, -0.05, cz);
  t.hop(kho ? M.xam : M.tran, w, 0.06, d, cx, h + 0.03, cz);
  if (kho) { for (let i = 0; i < 6; i++) { const x = x0 + 1.4 + i * 2.7; t.hop(M.xam, 0.16, 0.34, d, x, h - 0.18, cz); for (let j = 0; j < 4; j++) { const z = z0 + 2.1 + j * 4.1; t.hop(M.trang, 0.16, 0.06, 1.5, x + 1.3, h - 0.5, z); t.hop(M.den2, 0.07, 0.03, 1.44, x + 1.3, h - 0.545, z); } } }
  else if (id === 'hl') for (let i = 0; i < 20; i++) { const x = x0 + 1.25 + i * 2.5; t.hop(M.khungCua, 0.66, 0.02, 1.26, x, h - 0.008, 0); t.hop(M.den2, 0.6, 0.02, 1.2, x, h - 0.014, 0); if (i % 2) t.hop(M.luoi, 0.55, 0.02, 0.55, x + 1.25, h - 0.01, 0); }
  else { const nx = max(2, Math.round(w / 2.4)), nz = max(2, Math.round(d / 2.4)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + 0.5) * w / nx, z = z0 + (j + 0.5) * d / nz; t.hop(M.khungCua, 1.26, 0.02, 0.66, x, h - 0.008, z); t.hop(M.den2, 1.2, 0.02, 0.6, x, h - 0.014, z); if (i < nx - 1) { t.hop(M.khungCua, 0.62, 0.02, 0.62, x + w / nx / 2, h - 0.006, z); t.hop(M.luoi, 0.56, 0.02, 0.56, x + w / nx / 2, h - 0.012, z); } } for (const [x, z] of [[x0 + 0.6, z0 + 0.6], [x1 - 0.6, z1 - 0.6]]) { t.tru(M.trang, 0.055, 0.035, x, h - 0.017, z); t.tru(M.do, 0.02, 0.04, x, h - 0.04, z); } }
  // miệng gió hồi sát sàn, ổ điện, ống khí nén
  if (!kho && id !== 'hl') { const b = z0 < 0 ? z0 : z1, s = z0 < 0 ? 1 : -1; for (const x of [x0 + 0.5, x1 - 0.5]) { k.hop(M.khungCua, 0.56, 0.46, 0.03, x, 0.42, b + s * 0.055); k.hop(M.lo, 0.5, 0.4, 0.034, x, 0.42, b + s * 0.057); } if (id !== 'thayDo') for (const [x, m2] of [[x0 + 1.15, M.nhua], [x0 + 1.25, M.inox]]) { k.ong(m2, [[x, h, b + s * 0.09], [x, 1.25, b + s * 0.09]], 0.016); k.bo(M.den, 0.045, 0.08, 0.05, x, 1.22, b + s * 0.09, 0.01); } k.bo(M.trang, 0.24, 0.12, 0.05, x1 - 1.2, 0.95, b + s * 0.07, 0.01); }
  const nhom = sn.xong(new THREE.Group()), cao = k.xong(new THREE.Group()), tran = t.xong(new THREE.Group(), { bong: false }); nhom.add(cao, tran); return { nhom, tran, cao };
}
/** Bóng tiếp xúc: viền phòng và chân máy, vẽ thô rồi phóng lên cho mềm. */
export function bongSan(id, chan) {
  const [x0, x1, z0, z1] = MB[id], w = x1 - x0, d = z1 - z0, n = 9, W = Math.round(w * n), H = Math.round(d * n);
  const t = anh(W, H, (k) => { const a = (x, y, g, r, s) => { k.save(); k.translate((x - x0) * n, (y - z0) * n); k.rotate(-r); for (let i = 3; i >= 0; i--) { k.fillStyle = `rgba(24,36,44,${s})`; k.fillRect((-g[0] / 2 - i * 0.07) * n, (-g[1] / 2 - i * 0.07) * n, (g[0] + i * 0.14) * n, (g[1] + i * 0.14) * n); } k.restore(); };
    for (let i = 0; i < 4; i++) { k.strokeStyle = `rgba(24,36,44,${0.1 - i * 0.022})`; k.lineWidth = 1.4; k.strokeRect(i + 0.5, i + 0.5, W - 2 * i - 1, H - 2 * i - 1); } for (const [x, z, gw, gd, r] of chan) a(x, z, [gw, gd], r, 0.13); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); m.renderOrder = 1; return m;
}
/** Cánh cửa xanh có ô kính. Trả nhóm .mo(0…1). */
function canh(r, trai) {
  const g = new THREE.Group(), s = trai ? 1 : -1, c = s * r / 2; g.add(cum((k) => { k.hop(M.cua, r - 0.012, 0.98, 0.044, c, 0.5, 0); k.hop(M.cua, r - 0.012, 0.3, 0.044, c, CAO - 0.165, 0); for (const e of [-1, 1]) k.hop(M.cua, r * 0.26, 0.86, 0.044, c + e * (r * 0.37 - 0.006), 1.405, 0); for (const z of [-0.026, 0.026]) { k.hop(M.khungCua, r * 0.52, 0.025, 0.012, c, 0.985, z); k.hop(M.khungCua, r * 0.52, 0.025, 0.012, c, 1.825, z); for (const e of [-1, 1]) k.hop(M.khungCua, 0.025, 0.86, 0.012, c + e * r * 0.25, 1.405, z); k.hop(M.inox, r - 0.05, 0.24, 0.006, c, 0.15, z); k.tru(M.inoxBong, 0.012, 0.16, s * (r - 0.11), 1.02, z * 2.4, { rz: PI / 2 }); k.tru(M.inoxBong, 0.012, 0.05, s * (r - 0.05), 1.02, z * 1.6, { rx: PI / 2 }); } k.hop(M.kinh, r * 0.5, 0.84, 0.01, c, 1.405, 0); })); return g;
}
export function cua(id) {
  const c = CUA[id], g = new THREE.Group(), doi = c.r > 1.4, r = doi ? c.r / 2 : c.r, ds = [canh(r - 0.035, true)]; if (doi) ds.push(canh(r - 0.035, false));
  ds.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (c.r / 2 - 0.035); g.add(q); });
  g.position.set(c.t === 'z' ? c.c : c.o, 0.01, c.t === 'z' ? c.o : c.c); if (c.t === 'x') g.rotation.y = PI / 2; const huong = c.t === 'z' ? Math.sign(c.o) : -1; let v = 0;
  g.mo = (t) => { v = kep(t, 0, 1); ds.forEach((q, i) => { q.rotation.y = (i ? 1 : -1) * huong * v * 1.5; }); }; Object.defineProperty(g, 'v', { get: () => v }); g.mo(0);
  // biển và đồng hồ chênh áp ở phía hành lang
  const b = bienPhong(c.vi, c.en), a = dongHoAp(c.ap), n = c.t === 'z' ? -huong : 1; b.parent.remove(b); const o = new THREE.Group(); o.add(b, a); b.position.set(0, 2.335, 0); a.position.set(0, 2.555, 0); o.rotation.y = n > 0 ? 0 : PI; o.position.z = n * 0.056; g.add(o); g.ap = a; g.bien = o; return g;
}

// ── Sơ đồ bỏ mái: tường thấp cho cả nhà, để lộ máy trong phòng
const THAP = 0.8, CAM_ = [['x', -16, -4.9, -2.3], ['x', -16, 2.1, 4.7]];
export function tuongThap() {
  const k = new Xay(), than = new THREE.MeshStandardMaterial({ color: '#f1f4f4', roughness: 0.8 }), dinh = new THREE.MeshStandardMaterial({ color: '#3f5665', roughness: 0.8 }), lo = [...LO.filter((l) => l[4] < 0.8), ...CAM_];
  const t = (truc, o, a, b) => { let p = a; const doan = (u, v) => { if (v - u < 0.02) return; const c = (u + v) / 2, L = v - u; truc === 'z' ? (k.hop(than, L, THAP, 0.14, c, THAP / 2, o), k.hop(dinh, L, 0.03, 0.15, c, THAP + 0.015, o)) : (k.hop(than, 0.14, THAP, L, o, THAP / 2, c), k.hop(dinh, 0.15, 0.03, L, o, THAP + 0.015, c)); }; for (const [, , u, v] of lo.filter((l) => l[0] === truc && abs(l[1] - o) < 0.01 && l[2] >= a - 0.01 && l[3] <= b + 0.01).sort((x, y) => x[2] - y[2])) { doan(p, u); p = v; } doan(p, b); };
  for (const z of [-8.3, 8.3]) t('z', z, -16, 50); for (const z of [-1.3, 1.3]) t('z', z, 0, 50); for (const x of [-16, 0, 50]) t('x', x, -8.3, 8.3); for (const x of [7, 14, 24, 31, 38]) t('x', x, -8.3, -1.3); for (const x of [14, 24, 31, 38]) t('x', x, 1.3, 8.3);
  return k.xong(new THREE.Group());
}
/** Đường đi một chiều: nguyên liệu vào cửa nhận, vòng qua từng phòng theo thứ tự công đoạn, ra cửa xuất; không đi ngược. */
export const DUONG = [
  { id: 'hang', ten: 'Nguyên liệu → thành phẩm', mau: '#e8761a', ds: [[-18.2, -3.6], [-14.9, -3.6], [-14.9, -5.1], [-5.2, -5.1], [-5.2, -0.5], [12.35, -0.5], [12.35, -3.4], [13.05, -3.4], [13.05, -0.5], [15.6, -0.5], [15.6, -3.9], [21.6, -3.9], [21.6, -2.6], [16.4, -2.6], [16.4, -0.5], [25, -0.5], [25, -3.6], [25.8, -3.6], [25.8, -0.5], [32.25, -0.5], [32.25, -3.4], [33, -3.4], [33, 0.35], [30.15, 0.35], [30.15, 3.6], [29.45, 3.6], [29.45, 0.35], [22.8, 0.35], [22.8, 2.6], [15.2, 2.6], [15.2, 5.2], [12.8, 5.2], [1.4, 5.2], [1.4, 6.5], [-1.2, 6.5], [-4.9, 6.5], [-4.9, 3.4], [-18.4, 3.4]] },
  { id: 'nguoi', ten: 'Người', mau: '#2670ae', ds: [[1.5, -9.8], [1.5, -5], [5.7, -5], [5.7, -1.05]] },
  { id: 'mau', ten: 'Mẫu kiểm', mau: '#7a3fb0', ds: [[33.9, -2.6], [33.9, 0.1], [36.9, 0.1], [36.9, 2.9]] },
];
/** Bo góc rồi chia đều: trả danh sách [x, z, quãng đường]. */
export function chiaDuong(ds, bo = 0.55, buoc = 0.2) {
  const q = [ds[0]]; for (let i = 1; i < ds.length - 1; i++) { const [a, b, c] = [ds[i - 1], ds[i], ds[i + 1]], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), r = min(bo, l1 / 2, l2 / 2), u = [b[0] + (a[0] - b[0]) * r / l1, b[1] + (a[1] - b[1]) * r / l1], v = [b[0] + (c[0] - b[0]) * r / l2, b[1] + (c[1] - b[1]) * r / l2]; for (let j = 0; j <= 6; j++) { const t = j / 6, s = 1 - t; q.push([s * s * u[0] + 2 * s * t * b[0] + t * t * v[0], s * s * u[1] + 2 * s * t * b[1] + t * t * v[1]]); } } q.push(ds.at(-1));
  const kq = [[...q[0], 0]]; let L = 0; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.ceil(l / buoc)); if (l < 1e-6) continue; for (let j = 1; j <= n; j++) { const t = j / n; kq.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, L + l * t]); } L += l; } return kq;
}
/** Dải sơn trên sàn có mũi tên chỉ chiều, máy đứng trước thì che dải như thật. */
export function daiDuong(d, rong) {
  const q = chiaDuong(d.ds, max(0.5, rong)), p = [], uv = [], ix = [], n = q.length, L = q[n - 1][2]; q.forEach(([x, z, l], i) => { const a = q[max(0, i - 1)], b = q[min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz) || 1, nx = -dz / m * rong / 2, nz = dx / m * rong / 2; p.push(x - nx, 0, z - nz, x + nx, 0, z + nz); uv.push(l / (rong * 2.6), 0, l / (rong * 2.6), 1); if (i) { const k = (i - 1) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const t = anh(166, 64, (k) => { k.fillStyle = d.mau; k.fillRect(0, 0, 166, 64); k.strokeStyle = '#fff'; k.lineWidth = 15; k.lineJoin = 'miter'; k.beginPath(); k.moveTo(62, 9); k.lineTo(92, 32); k.lineTo(62, 55); k.stroke(); }); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  const o = new THREE.Group(), vl = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }); o.add(new THREE.Mesh(g, vl)); const [a, b] = [q[n - 2], q[n - 1]], h = new THREE.Shape([[0, -1.05], [1.5, 0], [0, 1.05]].map(([x, y]) => new THREE.Vector2(x * rong, y * rong))), mui = new THREE.Mesh(new THREE.ShapeGeometry(h), new THREE.MeshBasicMaterial({ color: d.mau, toneMapped: false, side: THREE.DoubleSide })); mui.rotation.set(-PI / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0])); mui.position.set(b[0], 0, b[1]); o.add(mui); o.position.y = 0.03; o.renderOrder = 2; o.q = q; return o;
}
