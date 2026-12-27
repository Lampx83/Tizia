// Dựng vật thể 3D cho việc ra lẻ thuốc: vỉ (cắt được theo từng viên), gói, ống, lọ, tuýp, hộp giấy mở nắp, bao bì ra lẻ.
// Đơn vị: mét, đúng tỷ lệ với vỏ hộp trên kệ. Mọi món đặt tâm ở gốc toạ độ.
// Vỉ và gói nằm phẳng trên mặt XZ, mặt trước hướng +Y; ống, lọ, tuýp đứng theo trục Y.
import * as THREE from 'three';
import { quyCach, luoiVi, kieuVien } from './quy-cach.js?v=ph1229';
import { veMatTruoc, veMatSau, veMatBen, veNap, veDay, veTiepXuc, veLungVi, veNhanBao, mauHop, BAO } from './nhan-hop.js?v=ph1229';
import { hasSachetDesign, buildSachet, sachetAspect } from './sachet.js?v=ph1229';

const vl = (mau, them = {}) => new THREE.MeshStandardMaterial({ color: mau, roughness: 0.6, envMapIntensity: 0.5, ...them });
export function anh(cv, them = {}) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, them); return t; }
export function don(g) { g?.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); g?.parent?.remove(g); }

// ── vỉ ───────────────────────────────────────────────────────────────────────
/** Kích thước vỉ nằm vừa hộp: L theo chiều cao hộp, B theo bề rộng hộp. */
export function coVi(d, st) { const q = quyCach(d), [C, R] = luoiVi(q.moiTam); return { C, R, L: Math.min(st.h * 0.92, C * 0.019 + 0.006), B: Math.min(st.w * 0.88, R * 0.021 + 0.005) }; }
export function dungVi(d, lo, st, o) {
  const { C, R, L, B } = coVi(d, st), a = L / C, b = B / R, g = new THREE.Group(), trong = new THREE.Group(), T = 0.0005; g.add(trong);
  const q = quyCach(d).moiTam; o = (o || Array.from({ length: q }, (_, i) => i)).slice().sort((x, y) => x - y);
  // tấm nhôm ghép từ các ô còn lại; góc ngoài của vỉ bo tròn
  const pt = [], nt = [], ut = [], pd = [], nd = [], ud = [], bo = Math.min(a, b) * 0.2;
  const tam = (i) => { const c = Math.floor(i / R), r = i % R; return [(c + 0.5) * a - L / 2, (r + 0.5) * b - B / 2, c, r]; };
  const cuoi = q % R ? [Math.floor((q - 1) / R)] : [];   // cột cuối thiếu ô thì nới ô cho kín vỉ
  for (const i of o) {
    const [x, z, c, r] = tam(i), het = cuoi.includes(c) && i === q - 1; const x0 = x - a / 2, x1 = x + a / 2, z0 = z - b / 2, z1 = het ? B / 2 : z + b / 2, g4 = [[x0, z0, c === 0 && r === 0], [x1, z0, c === C - 1 && r === 0], [x1, z1, c === C - 1 && (r === R - 1 || het)], [x0, z1, c === 0 && (r === R - 1 || het)]], da = [];
    g4.forEach(([px, pz, cong], k) => { if (!cong) return da.push([px, pz]); const sx = px < x ? 1 : -1, sz = pz < z ? 1 : -1, a0 = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][k]; for (let t = 0; t <= 4; t++) { const u = a0 + (t / 4) * (Math.PI / 2); da.push([px + sx * bo + Math.cos(u) * bo, pz + sz * bo + Math.sin(u) * bo]); } });
    for (let k = 0; k < da.length; k++) { const A = [x, z], P = da[k], Q = da[(k + 1) % da.length]; for (const v of [A, Q, P]) { pt.push(v[0], T, v[1]); nt.push(0, 1, 0); ut.push(v[0] / L + 0.5, v[1] / B + 0.5); } for (const v of [A, P, Q]) { pd.push(v[0], 0, v[1]); nd.push(0, -1, 0); ud.push(v[0] / L + 0.5, v[1] / B + 0.5); } }
  }
  const geo = (p, n, u) => { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); x.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); x.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return x; };
  trong.add(new THREE.Mesh(geo(pt, nt, ut), vl(0x9aa4ae, { metalness: 0.12, roughness: 0.42 })));
  trong.add(new THREE.Mesh(geo(pd, nd, ud), vl(0xffffff, { map: anh(veLungVi(d, lo, L / B, R)), metalness: 0.2, roughness: 0.45 })));
  // viên và bầu nhựa: mỗi loại một lượt vẽ
  const k = kieuVien(d), dai = ['nang', 'dai', 'mem'].includes(k.kieu), ngang = dai && a < b * 0.92, n = o.length, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const nho = Math.min(a, b), lon = Math.max(a, b); let r, l, cao;
  if (dai) { r = Math.min(nho * 0.33, 0.0042); l = Math.min(lon * 0.4, r * (k.kieu === 'mem' ? 1.6 : 2.7)); cao = r * (k.kieu === 'dai' ? 0.8 : 1); } else { r = Math.min(nho * 0.35, 0.0062); l = r; cao = k.kieu === 'hoan' ? r : r * 0.42; }
  const nhom = (gg, m, ve) => { const im = new THREE.InstancedMesh(gg, m, n); o.forEach((i, j) => { const [x, z] = tam(i); Q.setFromAxisAngle(Y, ngang ? Math.PI / 2 : 0); ve(x, z); im.setMatrixAt(j, M); }); im.castShadow = !m.transparent; im.userData.o = o; trong.add(im); return im; };
  const dat = (x, y, z, sx, sy, sz, qz) => { const q2 = Q.clone(); if (qz) q2.multiply(new THREE.Quaternion().setFromAxisAngle(Z, qz)); M.compose(P.set(x, y, z), q2, S.set(sx, sy, sz)); };
  const y0 = T + cao + 0.0002;
  if (k.kieu === 'nang') {
    const nua = (d0) => { const x = new THREE.CapsuleGeometry(r * (d0 > 0 ? 1.04 : 1), 2 * (l - r) * 0.5, 6, 14); x.translate(0, (d0 * (l - r)) / 2, 0); return x; };
    nhom(nua(1), vl(k.mau, { roughness: 0.28 }), (x, z) => dat(x, y0, z, 1, 1, 1, Math.PI / 2)); nhom(nua(-1), vl(k.mau2, { roughness: 0.28 }), (x, z) => dat(x, y0, z, 1, 1, 1, Math.PI / 2));
  } else if (dai) nhom(new THREE.CapsuleGeometry(r, 2 * (l - r), 6, 16), vl(k.mau, { roughness: k.kieu === 'mem' ? 0.12 : 0.45, ...(k.kieu === 'mem' ? { transparent: false } : {}) }), (x, z) => dat(x, y0, z, cao / r, 1, 1, Math.PI / 2));
  else if (k.kieu === 'hoan') nhom(new THREE.SphereGeometry(r, 16, 12), vl(k.mau, { roughness: 0.7 }), (x, z) => dat(x, y0, z, 1, 1, 1));
  else { const v = [[0, -cao], [r * 0.82, -cao], [r, -cao * 0.55], [r, cao * 0.55], [r * 0.82, cao], [0, cao * 1.06]].map((p) => new THREE.Vector2(...p)); nhom(new THREE.LatheGeometry(v, 22), vl(k.mau, { roughness: 0.55 }), (x, z) => dat(x, y0, z, 1, 1, 1)); if (r > 0.004) nhom(new THREE.BoxGeometry(r * 1.6, cao * 0.06, r * 0.07), vl(0x9b9486), (x, z) => dat(x, y0 + cao * 1.02, z, 1, 1, 1)); }
  const vom = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const bau = nhom(vom, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0, envMapIntensity: 1.2, depthWrite: false }), (x, z) => dat(x, T, z, l * 1.22 + 0.0006, cao * 2 + 0.0016, r * 1.28 + 0.0004)); bau.name = 'bau';
  // đưa tâm phần còn lại về gốc
  let mx = 0, mz = 0; { const xs = o.map((i) => tam(i)[0]), zs = o.map((i) => tam(i)[1]); mx = (Math.min(...xs) + Math.max(...xs)) / 2; mz = (Math.min(...zs) + Math.max(...zs)) / 2; }
  trong.position.set(-mx, 0, -mz);
  const nc = new Set(o.map((i) => Math.floor(i / R))).size, nr = new Set(o.map((i) => i % R)).size;
  g.userData = { loai: 'vi', o, w: nc * a, h: nr * b, day: cao * 2 + 0.002, luoi: { C, R, L, B, a, b }, lech: [mx, mz], trong };
  return g;
}
/** Đường kéo cắt lấy n viên đầu (theo thứ tự cột), trong toạ độ của vỉ. */
export function duongCat(g, n) {
  const { luoi: { R, L, B, a, b }, o, lech: [mx, mz] } = g.userData, i = o[n - 1], j = o[n], c = Math.floor(i / R), dem = o.filter((x, k) => k < n && Math.floor(x / R) === c), con = o.slice(n).filter((x) => Math.floor(x / R) === c);
  const X = (k) => k * a - L / 2 - mx, Zr = (k) => k * b - B / 2 - mz;
  if (!con.length || j === undefined) return [[X(c + 1), Zr(0)], [X(c + 1), Zr(R)]];
  const kr = (dem[dem.length - 1] % R) + 1; return [[X(c + 1), Zr(0)], [X(c + 1), Zr(kr)], [X(c), Zr(kr)], [X(c), Zr(R)]].filter((p, k, m) => !k || p[0] !== m[k - 1][0] || p[1] !== m[k - 1][1]);
}

// ── gói ──────────────────────────────────────────────────────────────────────
function mangPhong(w, h, phong, mep = 0.07) {
  const x = new THREE.PlaneGeometry(w, h, 20, 24), p = x.attributes.position, ax = w / 2 - mep * w, ay = h / 2 - mep * h;
  for (let i = 0; i < p.count; i++) { const u = Math.abs(p.getX(i)) / ax, v = Math.abs(p.getY(i)) / ay; p.setZ(i, 0.0003 + (u < 1 && v < 1 ? phong * Math.sqrt((1 - u ** 4) * (1 - v ** 4)) : 0)); }
  x.computeVertexNormals(); return x;
}
export function coGoi(d, st) { const as = sachetAspect(d); let w = st.w * 0.86, h = st.h * 0.86; if (as) { if (w / h > as) w = h * as; else h = w / as; } else w = Math.min(w, h * 0.92); return { w, h }; }
export function dungGoi(d, lo, st, meta) {
  const { w, h } = coGoi(d, st), g = new THREE.Group();
  if (hasSachetDesign(d)) { const x = buildSachet({ drug: d, meta, width: w }); x.traverse((k) => { if (k.material) k.material.envMapIntensity = 0.42; }); g.add(x); }
  else { const i = new THREE.Group(), m = () => vl(0xffffff, { map: anh(veTiepXuc(d, lo, w / h)), roughness: 0.46, metalness: 0.15 }), s = mangPhong(w, h, Math.min(w, h) * 0.05); const t = s.clone(); t.rotateY(Math.PI); i.add(new THREE.Mesh(s, m()), new THREE.Mesh(t, m())); i.rotation.x = -Math.PI / 2; g.add(i); }
  g.userData = { loai: 'goi', w, h, day: Math.min(w, h) * 0.1 }; return g;
}

// ── ống, lọ, tuýp ────────────────────────────────────────────────────────────
const tien = (pts, m, n = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), m);
function nhanTru(d, lo, r, h, y, SS = 2) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h, 32, 1, true, -Math.PI / 2, Math.PI), vl(0xffffff, { map: anh(veTiepXuc(d, lo, (Math.PI * r) / h, SS, 0.17)), side: THREE.DoubleSide, roughness: 0.55 })); m.position.y = y; return m; }
export function coOng(d, st, n) { const nx = Math.max(1, Math.ceil(Math.sqrt((n * st.w) / st.d))), nz = Math.max(1, Math.ceil(n / nx)); return { nx, nz, r: Math.min((st.w * 0.9) / nx, (st.d * 0.86) / nz, 0.017) / 2 * 0.92, h: Math.min(st.h * 0.84, 0.095) }; }
export function dungOng(d, lo, st) {
  const { r, h } = coOng(d, st, quyCach(d).soTam), g = new THREE.Group(), tiem = /tiêm/i.test(d.form || ''), y = -h / 2;
  const vo = new THREE.MeshStandardMaterial({ color: tiem ? 0xe9f3f8 : 0xf4f7f8, transparent: true, opacity: 0.36, roughness: 0.08, depthWrite: false }), nuoc = vl(tiem ? 0xd8ecf4 : /men|bào tử|enterogermina/i.test(`${d.brand} ${d.generic}`) ? 0xf0ede2 : 0xc98f45, { transparent: true, opacity: 0.75, roughness: 0.15 });
  g.add(tien([[0, y], [r * 0.85, y], [r * 0.86, y + h * 0.56], [0, y + h * 0.56]], nuoc));
  if (tiem) { g.add(tien([[0, y], [r, y], [r, y + h * 0.66], [r * 0.4, y + h * 0.74], [r * 0.36, y + h * 0.78], [r * 0.52, y + h * 0.84], [r * 0.3, y + h * 0.97], [0, y + h]], vo)); const v = new THREE.Mesh(new THREE.TorusGeometry(r * 0.38, r * 0.05, 8, 20), vl(0x2f6fb5)); v.rotation.x = Math.PI / 2; v.position.y = y + h * 0.77; g.add(v); }
  else { g.add(tien([[0, y], [r, y], [r, y + h * 0.76], [r * 0.42, y + h * 0.82], [r * 0.42, y + h * 0.86], [0, y + h * 0.86]], vo)); const t = new THREE.Mesh(new THREE.BoxGeometry(r * 1.7, h * 0.13, r * 0.35), vl(0xf5f7f9, { roughness: 0.4 })); t.position.y = y + h * 0.92; g.add(t); }
  g.add(nhanTru(d, lo, r, h * 0.46, y + h * 0.33)); g.userData = { loai: 'ong', w: r * 2, h, day: r * 2, dung: true }; return g;
}
export function dungLo(d, lo, st, n = 1) {
  const g = new THREE.Group(), f = String(d.form || '').toLowerCase(), p = String(d.pack || '').toLowerCase(), co = n > 1 ? coOng(d, st, n) : null, m = mauHop(d);
  const R = co ? co.r : Math.min(st.w * 0.88, st.d * 0.88) / 2, H = co ? co.h : st.h * 0.86, y = -H / 2;
  const tuyp = /tuýp/.test(p) && !/viên/.test(f + p);
  if (tuyp) {
    const r = Math.min(R, H * 0.16), h0 = H * 0.82, nap = H - h0, N = 32, K = 14, pos = [], uv = [], idx = [];
    for (let j = 0; j <= K; j++) { const t = j / K, e = t < 0.12 ? 0.7 + 2.5 * t : 1; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.sin(a) * r * e * (1 + 0.32 * t), y + nap + h0 * t, Math.cos(a) * r * e * (1 - t ** 1.4 * 0.97)); uv.push(((i / N) * 2 + 0.5) % 1.0001, t); } }
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
    const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const u2 = []; for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) u2.push((i / N) * 2 + 0.5, j / K); x.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); x.setIndex(idx); x.computeVertexNormals();
    g.add(new THREE.Mesh(x, vl(0xffffff, { map: anh(veTiepXuc(d, lo, (Math.PI * r * 1.15) / h0, 2, 0.15), { wrapS: THREE.RepeatWrapping }), side: THREE.DoubleSide, roughness: 0.36 })), tien([[0, y], [r * 0.78, y], [r * 0.7, y + nap], [0, y + nap]], vl(m.chinh, { roughness: 0.45 }), 24));
    g.userData = { loai: 'lo', w: r * 2.6, h: H, day: r * 2, dung: true }; return g;
  }
  const nhua = (mau) => vl(mau, { roughness: 0.35 }), nap = nhua(/viên|nang/.test(f) ? 0xffffff : m.chinh); let r = R, yn, hn;
  if (/hít|khí dung/.test(f)) { r = Math.min(R * 0.8, H * 0.2); const than = tien([[0, y], [r, y], [r, y + H * 0.62], [r * 0.9, y + H * 0.66], [0, y + H * 0.66]], nhua(m.phu)), mieng = new THREE.Mesh(new THREE.BoxGeometry(r * 1.3, r * 1.1, r * 1.5), nhua(m.phu)); mieng.position.set(0, y + r * 0.55, r * 0.95); g.add(than, mieng, tien([[0, y + H * 0.66], [r * 0.72, y + H * 0.66], [r * 0.72, y + H * 0.95], [r * 0.4, y + H], [0, y + H]], vl(0xd5dbe1, { metalness: 0.6, roughness: 0.3 }))); yn = y + H * 0.42; hn = H * 0.34; }
  else if (/nhỏ|mắt|mũi|tai|xịt/.test(f)) { r = Math.min(R, H * 0.2); const xit = /xịt/.test(f); g.add(tien([[0, y], [r, y], [r, y + H * 0.52], [r * 0.82, y + H * 0.6], [r * 0.4, y + H * 0.63], [0, y + H * 0.63]], nhua(0xf7f9fa)), tien(xit ? [[0, y + H * 0.61], [r * 0.7, y + H * 0.61], [r * 0.66, y + H * 0.72], [r * 0.3, y + H * 0.8], [r * 0.24, y + H], [0, y + H]] : [[0, y + H * 0.61], [r * 0.6, y + H * 0.61], [r * 0.5, y + H * 0.96], [r * 0.4, y + H], [0, y + H]], nap)); yn = y + H * 0.27; hn = H * 0.44; }
  else if (/viên|nang|hoàn/.test(f)) { r = Math.min(R, H * 0.3); g.add(tien([[0, y], [r * 0.94, y], [r, y + H * 0.03], [r, y + H * 0.7], [r * 0.8, y + H * 0.77], [0, y + H * 0.77]], nhua(0xf4f6f7)), tien([[0, y + H * 0.76], [r * 0.86, y + H * 0.76], [r * 0.86, y + H * 0.98], [r * 0.8, y + H], [0, y + H]], nap)); yn = y + H * 0.37; hn = H * 0.58; }
  else { r = Math.min(R, H * 0.24); g.add(tien([[0, y], [r * 0.95, y], [r, y + H * 0.03], [r, y + H * 0.62], [r * 0.7, y + H * 0.73], [r * 0.42, y + H * 0.79], [r * 0.42, y + H * 0.84], [0, y + H * 0.84]], vl(0x7a3d12, { transparent: true, opacity: 0.93, roughness: 0.12 })), tien([[0, y + H * 0.82], [r * 0.54, y + H * 0.82], [r * 0.54, y + H * 0.98], [r * 0.48, y + H], [0, y + H]], nap)); yn = y + H * 0.32; hn = H * 0.5; }
  g.add(nhanTru(d, lo, r, hn, yn)); g.userData = { loai: 'lo', w: r * 2, h: H, day: r * 2, dung: true }; return g;
}

/** Một món đúng quy cách của thuốc. o = danh sách ô còn lại (chỉ dùng cho vỉ). */
export function dungMon(d, lo, st, { o = null, meta = null } = {}) {
  const q = quyCach(d), g = q.loai === 'vi' ? dungVi(d, lo, st, o) : q.loai === 'goi' ? dungGoi(d, lo, st, meta) : q.loai === 'ong' ? dungOng(d, lo, st) : dungLo(d, lo, st, q.soTam);
  g.traverse((x) => { if (x.isMesh && !x.material.transparent) x.castShadow = true; }); return g;
}

// ── hộp giấy mở nắp ──────────────────────────────────────────────────────────
export function dungHop(d, lo, st) {
  const { w, h, d: s } = st, g = new THREE.Group(), m = mauHop(d), trong = vl(0xefe9dc, { side: THREE.BackSide, roughness: 0.9 }), T = 0.0006;
  const mat = (cv) => vl(0xffffff, { map: anh(cv), roughness: 0.5 });
  const tam = (W, H, mt, vt, qy) => { const k = new THREE.Group(), p = new THREE.PlaneGeometry(W, H); k.add(new THREE.Mesh(p, mt), new THREE.Mesh(p, trong)); k.position.set(...vt); k.rotation.y = qy; k.children[0].castShadow = true; g.add(k); return k; };
  const ben = (trai) => mat(veMatBen(d, lo, s / h, 2, trai));
  tam(w, h, mat(veMatTruoc(d, lo, w / h, 3)), [0, 0, s / 2], 0); tam(w, h, mat(veMatSau(d, lo, w / h, 3)), [0, 0, -s / 2], Math.PI); tam(s, h, ben(false), [w / 2, 0, 0], Math.PI / 2); tam(s, h, ben(true), [-w / 2, 0, 0], -Math.PI / 2);
  const day = new THREE.Mesh(new THREE.PlaneGeometry(w, s), vl(m.chinh, { side: THREE.DoubleSide })); day.rotation.x = Math.PI / 2; day.position.y = -h / 2 + 0.0004; g.add(day);
  const cd = veDay(d, lo, 2); if (cd) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, s), mat(cd)); p.rotation.x = Math.PI / 2; p.position.y = -h / 2; g.add(p); }
  // nắp chính gấp ở mép sau, có tai cài; hai tai bên gấp ở mép trái và phải
  const nap = new THREE.Group(); nap.position.set(0, h / 2 + T, -s / 2); const tn = new THREE.PlaneGeometry(w, s); tn.rotateX(-Math.PI / 2); tn.translate(0, 0, s / 2);
  const tn2 = tn.clone(); nap.add(new THREE.Mesh(tn, mat(veNap(d, lo, w / s, 2))), new THREE.Mesh(tn2, trong)); nap.children[0].castShadow = true;
  const cai = new THREE.Group(); cai.position.z = s; const c = s * 0.34, tc = new THREE.PlaneGeometry(w * 0.94, c); tc.translate(0, -c / 2, 0); cai.add(new THREE.Mesh(tc, vl(0xf5f2ea, { side: THREE.DoubleSide, roughness: 0.85 }))); cai.position.z = s - 0.0008; nap.add(cai); g.add(nap);
  const tai = [-1, 1].map((k) => { const t = new THREE.Group(); t.position.set((k * w) / 2, h / 2, 0); const r = Math.min(w * 0.36, s * 0.7), x = new THREE.PlaneGeometry(r, s * 0.9); x.rotateX(-Math.PI / 2); x.translate((-k * r) / 2, 0, 0); t.add(new THREE.Mesh(x, vl(0xf5f2ea, { side: THREE.DoubleSide, roughness: 0.85 }))); g.add(t); return t; });
  // mo: 0 đóng, 1 mở hết
  g.userData.mo = (t) => { const a = Math.min(1, t * 1.6), b = Math.max(0, Math.min(1, t * 1.7 - 0.7)); nap.rotation.x = -a * 1.95; cai.rotation.x = -a * 0.5; tai.forEach((x, i) => { x.rotation.z = (i ? -1 : 1) * b * 1.9; }); };
  g.userData.mo(0); g.traverse((x) => { x.userData.hop = true; }); return g;
}

// ── bao bì ra lẻ ─────────────────────────────────────────────────────────────
export const CO_BAO = { w: 0.106, h: 0.15 };
/** Bao bì ra lẻ. phong = độ phồng (m), mo = nắp mở. cv = canvas nhãn mặt trước. */
export function dungBao(loai, cv, { phong = 0.0015, mo = false, ty = 1 } = {}) {
  let pg = phong;
  const w = CO_BAO.w * ty, h = CO_BAO.h * ty, g = new THREE.Group(), b = BAO[loai], zip = loai === 'zip', H1 = zip ? h : h * 0.96;
  const giay = zip ? new THREE.MeshStandardMaterial({ color: 0xdff1f6, transparent: true, opacity: 0.32, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }) : vl(b.giay, { side: THREE.DoubleSide, roughness: 0.92 });
  const tx = anh(cv); cv.khiCoLogo = () => { tx.needsUpdate = true; }; const truoc = new THREE.Mesh(mangPhong(w, H1, phong, 0.02), zip ? giay : vl(0xffffff, { map: tx, roughness: 0.9 })); truoc.position.y = -(h - H1) / 2; g.add(truoc);
  const sau = mangPhong(w, h, phong, 0.02); sau.rotateY(Math.PI); g.add(new THREE.Mesh(sau, giay));
  if (zip) { const n = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.72), vl(0xffffff, { map: tx, roughness: 0.8 })); n.position.set(0, -h * 0.08, phong + 0.0016); n.visible = !cv.trong; g.userData.nhan = n; g.add(n); const z = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.022, 0.0022), vl(0x1f7fc4, { roughness: 0.35 })); z.position.y = h * 0.42; g.add(z); }
  else { const n = new THREE.Group(); n.position.set(0, h / 2, -0.0002); const s = new THREE.Shape(), c = h * 0.2; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w * 0.36, c); s.lineTo(-w * 0.36, c); n.add(new THREE.Mesh(new THREE.ShapeGeometry(s), vl(b.giay, { side: THREE.DoubleSide, roughness: 0.9 }))); g.add(n); g.userData.nap = (t) => { n.rotation.x = -(1 - t) * (Math.PI - Math.asin(Math.min(0.6, (pg + 0.0012) / c))) - t * 0.35; }; g.userData.nap(mo ? 1 : 0); }
  g.traverse((x) => { if (x.isMesh && !x.material.transparent) x.castShadow = true; });
  Object.assign(g.userData, { bao: loai, w, h, day: phong * 2 + 0.004, tx, phong: (p) => { pg = p; [truoc, g.children[1]].forEach((k, i) => { const x = mangPhong(w, i ? h : H1, p, 0.02); if (i) x.rotateY(Math.PI); k.geometry.dispose(); k.geometry = x; }); if (zip) g.children[2].position.z = p + 0.0016; } });
  return g;
}

export function dungKeo() {
  const g = new THREE.Group(), thep = vl(0x7f8a95, { metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide }), can = vl(0x2b3440, { roughness: 0.5 });
  const nua = [-1, 1].map((k) => { const n = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0.05, 0); s.lineTo(0, k * 0.007); s.lineTo(-0.012, k * 0.005); s.lineTo(-0.03, -k * 0.004); s.lineTo(-0.03, -k * 0.009); s.lineTo(0, -k * 0.001); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0009, bevelEnabled: false }), thep); m.rotation.x = -Math.PI / 2; m.position.y = k * 0.0006; n.add(m); const t = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0028, 10, 24), can); t.rotation.x = Math.PI / 2; t.scale.set(1.3, 1, 1); t.position.set(-0.043, 0, k * 0.011); n.add(t); g.add(n); return n; });
  g.userData.ha = (a) => { nua[0].rotation.y = -a; nua[1].rotation.y = a; }; g.userData.ha(0.3); g.traverse((x) => { x.castShadow = true; }); return g;
}
export { veNhanBao };
