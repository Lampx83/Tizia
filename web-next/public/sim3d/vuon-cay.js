// ─────────────────────────────────────────────────────────────────────────
// CẢ CÂY của 28 loài trong Vườn dược liệu. Đơn vị là MÉT và mọi cây dùng chung một thước.
// Ngọn, lá, hoa, quả lấy lại từ mẫu Cành mang hoa / Cành mang quả của phòng Phân tích hoa nên hai
// phòng luôn khớp nhau; tệp này dựng phần thân, cành, tán và phần dưới đất.
// Quy tắc: mọi rễ, củ, thân rễ bắt đầu TỪ TRONG gốc thân; mọi ngọn cắm đúng đầu thân.
// Hai mức: NHẸ cho cả vườn (lưới thưa, màu nằm ở đỉnh lưới, một chất liệu); RÕ khi xem riêng một cây.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, grid, vanNhe, clearTex, chiTiet, petal, sweep, blob, merge, tissue, rng, lerp, leafMat, uon, spine, placed, laCa, laCaMat, laCaPhe, laCaPheMat, laGung, laGungMat, laBacHa, laBacHaMat, laCai, laCaiMat, laGuom, laGuomTM, LAY } from './botany.js';
import { FLOWERS } from './flowers.js';
import './flowers-2.js';
import { khuon, nuHoa, laMuopDang } from './canh.js';
import './canh-2.js';
import './qua-hat.js';
import './qua-hat-2.js';
import { muopTrai } from './qua-hat.js';
import { GUONG_DAM, quaK, chumCaPhe, MAU_CAPHE } from './canh-qua.js';

const RAD = Math.PI / 180, { sin, cos, PI, max, min, round, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const TRON = /^(truc|cuong|coc|nhanh|cuong-la|tua-cuon|than|nhanh-kho|hoa-nhe)$/; // ống mảnh: giữ nguyên lưới, thưa nữa là mất

// ── Màu và lưới nhẹ ────────────────────────────────────────────────────────
const MAU = new WeakMap(), _c = new THREE.Color();
/** Hàm tra màu (tuyến tính) của một chất liệu tại toạ độ vân. */
function mauTai(mat) {
  if (mat.ham) return mat.ham; if (MAU.has(mat)) return MAU.get(mat); const c = mat.color; let f = () => [c.r, c.g, c.b];
  if (mat.map?.image) {
    const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(mat.map.image, 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S).data, T = new Float32Array(S * S * 3); for (let i = 0; i < S * S; i++) { _c.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace); T.set([_c.r * c.r, _c.g * c.g, _c.b * c.b], i * 3); }
    f = (u, v) => { const i = (min(S - 1, max(0, Math.floor((1 - v) * S))) * S + min(S - 1, max(0, Math.floor(u * S)))) * 3; return [T[i], T[i + 1], T[i + 2]]; };
  }
  MAU.set(mat, f); return f;
}
const chatChung = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.68, envMapIntensity: 0.7 });
/** Gom đỉnh gần nhau thành một (ô vuông cạnh e). ds: [{ geo, mat, tron }]; mauDinh: ghi màu vào đỉnh thay cho vân. */
function gom(ds, e, mauDinh) {
  const P = [], N = [], C = [], U = [], I = [];
  for (const { geo, mat, tron } of ds) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ix = geo.index, m = ix ? ix.count : p.count, ee = tron ? max(0, (e - 0.4) * 0.2) : e, at = (i) => (ix ? ix.getX(i) : i), tint = mauDinh && mauTai(mat), goc = P.length / 3;
    const ref = new Uint32Array(p.count), o = new Map(), dem = []; let k = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = !ee ? i : ((round(x / ee) + 8192) * 16384 + round(y / ee) + 8192) * 16384 + round(z / ee) + 8192; let j = o.get(key);
      const c = tint && tint(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      if (j === undefined) { j = k++; o.set(key, j); dem.push(1); P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (tint) C.push(...c); else U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
      else { const q = (goc + j) * 3; dem[j]++; P[q] += x; P[q + 1] += y; P[q + 2] += z; N[q] += n.getX(i); N[q + 1] += n.getY(i); N[q + 2] += n.getZ(i); if (tint) { C[q] += c[0]; C[q + 1] += c[1]; C[q + 2] += c[2]; } }
      ref[i] = goc + j;
    }
    dem.forEach((s, j) => { const q = (goc + j) * 3; for (let a = 0; a < 3; a++) { P[q + a] /= s; if (tint) C[q + a] /= s; } const l = Math.hypot(N[q], N[q + 1], N[q + 2]); if (l < 1e-4) { N[q] = 0; N[q + 1] = 1; N[q + 2] = 0; } else for (let a = 0; a < 3; a++) N[q + a] /= l; });
    for (let i = 0; i < m; i += 3) { const a = ref[at(i)], b = ref[at(i + 1)], c = ref[at(i + 2)]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (mauDinh) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); else g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const soTG = (g) => g.index.count / 3;
/** Thưa dần cho tới khi vừa ngân sách tam giác; trả danh sách { geo, mat }. */
function vua(ds, M, nganSach, lonNhat = 2.4) {
  const nhom = new Map(); if (M.nhe) nhom.set(chatChung, ds); else ds.forEach((d) => { if (!nhom.has(d.mat)) nhom.set(d.mat, []); nhom.get(d.mat).push(d); });
  let e = M.nhe ? 0.16 : 0, kq;
  for (;;) { kq = [...nhom].map(([mat, l]) => ({ geo: gom(l, e, M.nhe), mat })); if (kq.reduce((s, x) => s + soTG(x.geo), 0) <= nganSach || e > lonNhat) return kq; kq.forEach((x) => x.geo.dispose()); e = e ? e * 1.45 : 0.05; }
}

// ── Lấy mẫu từ các cành ────────────────────────────────────────────────────
/** Mẫu cành { tpl, goc: [x,y,z,r] đầu dưới của thân, dinh, cao }, đơn vị cm; la: các mẫu lá rời, gốc cuống ở (0,0,0). */
function layMau(id, M, { bo = [], giu, nganSach = 2500, la = 0, goc, veGoc, motMau } = {}) {
  const key = [id, bo, giu, nganSach, la, motMau].join('/'); if (M.kho.has(key)) return M.kho.get(key);
  chiTiet(M.ct); const b = FLOWERS[id](); chiTiet(1); b.root.updateMatrixWorld(true);
  let laDau; const ds = [], LA = [], inv = new THREE.Matrix4(), hop = new THREE.Box3(), bang = new Map(), cung = (mat) => { const k = [mat.map?.uuid, mat.color.getHex(), mat.roughness, mat.side].join(); if (!bang.has(k)) bang.set(k, mat); return bang.get(k); };
  b.organs.forEach((o) => {
    const { part, w } = o.userData.organ; if (w === 'S' || part === 'giot' || part === 'mat-nuoc') return; let i = 0; const L = [], than = o.userData.body || o; inv.copy(o.matrixWorld).invert();
    than.traverse((m) => { if (!m.isMesh) return; const tron = TRON.test(part) || (part === 'la' && i++ > 0); if (part === 'la') L.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv), mat: cung(m.material), tron });
      if (bo.includes(part) || (giu && !giu.includes(part))) return; const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.computeBoundingBox(); hop.union(geo.boundingBox); ds.push({ geo, mat: motMau && part === 'la' && !tron ? (laDau ??= cung(m.material)) : cung(m.material), tron }); });
    if (L.length) LA.push(L);
  });
  const T = b.than, r = { tpl: ds.length ? vua(ds, M, nganSach) : [], goc: goc || (T ? T[0] : [0, 0, 0, 0.1]), dinh: T ? T[T.length - 1] : [0, 0, 0, 0.1], truc: b.cacTruc, cao: hop.max.y, la: la ? LA.slice(0, veGoc ? 1 : 3).map((l) => { if (veGoc) { const h = new THREE.Box3(); l.forEach((x) => { x.geo.computeBoundingBox(); h.union(x.geo.boundingBox); }); const H = h.max.y - h.min.y; l.forEach((x) => { x.geo.translate(0, -h.min.y, 0.45); const p = x.geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * lerp(0.42, 0.85, min(1, p.getY(i) / H / 0.45))); x.geo.computeVertexNormals(); }); } return vua(l, M, la, 3); }) : [] };
  M.kho.set(key, r); return r;
}
/** Ma trận: điểm goc (cm) của mẫu về p (m), trục đứng của mẫu theo hướng d, xoay th độ quanh trục, cỡ k. ngang: giữ mặt lá nằm ngang. */
function khung(p, d, th = 0, k = 1, goc = [0, 0, 0], ngang) {
  const Y = d.clone().normalize(), q = new THREE.Quaternion(); if (ngang) { const X = new THREE.Vector3().crossVectors(UP, Y).normalize(); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); } else q.setFromUnitVectors(UP, Y);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, -th * RAD)); const s = 0.01 * k; return new THREE.Matrix4().compose(p, q, V(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(-goc[0], -goc[1], -goc[2]));
}

/** Vỏ xù xì loang địa y cho bản nhẹ: [khe tối, nền, địa y]. */
const voLoang = (m) => { const [a, b, c] = m.map((x) => new THREE.Color(x)), q = new THREE.Color(); return (u, v) => { const n = 0.5 + 0.5 * sin(u * 19 + v * 31) * sin(v * 47 - u * 12.6 + 1), d = sin(v * 23 + u * 6.283 + 2) * sin(v * 9 + 1); q.lerpColors(a, b, n).lerp(c, max(0, d - 0.35) * 0.9); return [q.r, q.g, q.b]; }; };
/** Gom mọi phần của một cây: hình riêng (thân, rễ) và hình lặp lại (lá, ngọn, hoa). */
class Cay {
  constructor(M) { this.M = M; this.rieng = new Map(); this.lap = new Map(); this.rnd = rng('cay'); }
  them(geo, mau, o = {}) { const k = mau + JSON.stringify(o); if (!this.rieng.has(k)) this.rieng.set(k, { mau, o, gs: [] }); this.rieng.get(k).gs.push(geo); return this; }
  dat(tpl, m) { if (!this.lap.has(tpl)) this.lap.set(tpl, []); this.lap.get(tpl).push(m); return this; }
  xong() {
    const g = new THREE.Group(), dua = (geo, mat, ds) => { const m = ds ? new THREE.InstancedMesh(geo, mat, ds.length) : new THREE.Mesh(geo, mat); if (ds) { const c = new THREE.Color(); ds.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.setScalar((x.dam ?? 1) * (0.88 + 0.2 * this.rnd()))); }); m.computeBoundingSphere(); m.computeBoundingBox(); } m.castShadow = m.receiveShadow = true; g.add(m); };
    if (this.M.nhe) { const ds = [...this.rieng.values()].flatMap(({ mau, o, gs }) => { const mat = { color: new THREE.Color(mau), ham: o.ham || (o.vo ? mauVoNao : o.loang && voLoang(o.loang)) }; return gs.map((geo) => ({ geo, mat, tron: true })); }); if (ds.length) dua(gom(ds, 0, true), chatChung); }
    else this.rieng.forEach(({ mau, o, gs }) => { const m = tissue({ color: mau, rough: 0.82, glow: 0.03, bump: 0.6, ...o }); if (o.vo) { m.map = m.emissiveMap = vanVoNao(); m.emissive.set(0xffffff); } dua(merge(gs), m); });
    this.lap.forEach((ds, tpl) => tpl.forEach(({ geo, mat }) => dua(geo, mat, ds))); return g;
  }
}
const ong = (pts, r, seg = 12, canh = 8) => sweep(pts.map((p) => (p.isVector3 ? p : V(...p))), r, seg, canh);

// ── Phần dưới đất: luôn bắt đầu cao hơn mặt đất một chút, nằm trong gốc thân ─────
const reCon = (C, tu, n, L, mau, rnd, r = 0.0011) => { for (let i = 0; i < n; i++) { const p = tu(rnd()), a = rnd() * 6.283, l = L * (0.5 + rnd() * 0.7), e = 0.5 + rnd() * 0.6; C.them(ong([p, [p.x + cos(a) * l * 0.4 * e, p.y - l * 0.3, p.z + sin(a) * l * 0.4 * e], [p.x + cos(a + 0.5) * l * 0.7 * e, p.y - l * 0.75, p.z + sin(a + 0.5) * l * 0.7 * e]], (t) => r * (1.1 - 0.85 * t), 7, 5), mau); } };
/** Rễ cọc: rễ cái đi tiếp thân, rễ bên mọc ra từ rễ cái. */
function reCoc(C, r, L, mau, rnd, [x, z] = [0, 0], ben = 12) {
  const c = new THREE.CatmullRomCurve3([V(x, 0.012, z), V(x, -0.12 * L, z), V(x + 0.05 * L, -0.5 * L, z + 0.03 * L), V(x + 0.01 * L, -L, z)]), R = (t) => r * 1.12 * (1 - 0.88 * Math.pow(t, 0.8)); C.them(ong(c.getPoints(10), R, 26, 10), mau);
  for (let i = 0; i < ben; i++) { const t = 0.1 + 0.75 * i / ben, p = c.getPoint(t), a = i * 2.4 + rnd(), l = L * (0.62 - 0.4 * t) * (0.7 + rnd() * 0.5), q = new THREE.CatmullRomCurve3([p, V(p.x + cos(a) * l * 0.45, p.y - l * 0.18, p.z + sin(a) * l * 0.45), V(p.x + cos(a + 0.3) * l * 0.85, p.y - l * 0.52, p.z + sin(a + 0.3) * l * 0.85)]), rb = R(t) * 0.45; C.them(ong(q.getPoints(5), (s) => rb * (1.1 - 0.9 * s), 11, 6), mau); reCon(C, (s) => q.getPoint(0.25 + 0.7 * s), 4, l * 0.45, mau, rnd, max(0.0006, rb * 0.25)); }
}
/** Rễ chùm: nhiều rễ nhỏ đều nhau toả từ gốc thân. */
function reChum(C, r, L, mau, rnd, [x, z] = [0, 0], n = 22) {
  C.them(blob(r * 1.25, r * 1.6, r * 1.25, [x, -r * 0.9, z], 10), mau);
  for (let i = 0; i < n; i++) { const a = i * 2.4, l = L * (0.65 + rnd() * 0.5), e = 0.25 + 0.55 * sqrt((i + 0.5) / n), r0 = max(0.0009, r * 0.17); C.them(ong([[x, -r * 0.8, z], [x + cos(a) * r * 1.3, -r * 1.7, z + sin(a) * r * 1.3], [x + cos(a) * l * 0.35 * e, -l * 0.42, z + sin(a) * l * 0.35 * e], [x + cos(a + 0.4) * l * 0.62 * e, -l, z + sin(a + 0.4) * l * 0.62 * e]], (t) => r0 * (1.1 - 0.75 * t), 13, 5), mau); }
}
/** Thân rễ nằm ngang nối các gốc thân [x,z]…, có đốt và vảy vòng. */
function thanRe(C, goc, r, mau, mauDot, rnd, y = -0.035) {
  const doan = (a, b) => { const A = V(a[0], y, a[1]), B = V(b[0], y, b[1]), g = A.clone().lerp(B, 0.5); g.y -= r * 0.5; const c = new THREE.CatmullRomCurve3([A, g, B]), n = max(3, round(A.distanceTo(B) / (r * 1.5))); C.them(ong(c.getPoints(8), (t) => r * (1 + 0.035 * sin(t * n * 2 * PI)), n * 6, 12), mau);
    for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), v = new THREE.TorusGeometry(r * 1.03, r * 0.045, 5, 18); v.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), c.getTangent(t).normalize())); v.translate(p.x, p.y, p.z); C.them(v, mauDot); } reCon(C, (s) => { const p = c.getPoint(s); p.y -= r * 0.7; return p; }, 7, 0.13, mauDot, rnd, 0.0012); };
  for (let i = 1; i < goc.length; i++) { let k = 0, d = 9; for (let j = 0; j < i; j++) { const q = Math.hypot(goc[i][0] - goc[j][0], goc[i][1] - goc[j][1]); if (q < d) { d = q; k = j; } } doan(goc[k], goc[i]); }
  goc.forEach(([x, z]) => C.them(blob(r * 1.15, r * 1.05, r * 1.15, [x, y, z], 14), mau));
}
/** Thân hành: vảy trắng mọng úp lên nhau quanh gốc thân, rễ ở đế hành. */
function hanh(C, r, [x, z], rnd) {
  const Y = -0.075, R = 0.03; C.them(ong([[x, 0.01, z], [x, -0.04, z], [x, Y - 0.012, z]], r * 1.05, 6, 10), '#a7b06a');
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const g = petal({ L: 0.052 - 0.004 * k, W: 0.026, claw: 0.55, m: 0.45, e: 0.12, er: 0.05, ek: 1, cup: 0.55, ang: [[0, 66 - 16 * k], [0.45, 14], [1, -38 + 8 * k]], nu: 12, nv: 8, ph: i }); g.translate(0, Y - 0.018 + 0.003 * k, -(0.004 + 0.009 * (2 - k) / 2)); g.rotateY(-(i * 40 + k * 21) * RAD); g.translate(x, 0, z); C.them(g, k === 0 ? '#efe6cd' : '#f7f1de', { rough: 0.5 }); }
  C.them(blob(R * 0.55, 0.008, R * 0.55, [x, Y - 0.02, z], 12), '#b59a6a'); reCon(C, () => V(x + (rnd() - 0.5) * 0.02, Y - 0.022, z + (rnd() - 0.5) * 0.02), 22, 0.12, '#d9c9a0', rnd, 0.0013);
}
/** Giò lay ơn: thân hành đặc dẹt, đỉnh lõm quanh gốc chồi; áo sợi nâu bọc nhiều lớp, mép xơ rách; rễ trắng mập ở đáy, giò con đính quanh gốc bằng cuống ngắn. */
function gio(C, R, [x, z], Y, rnd, con = 4) {
  const q = rnd() * 6, H = R * 0.76, be = (th, y) => 1 + 0.035 * sin(th * 2 + q) + 0.022 * sin(th * 5 + q * 2 + y * 3), mat = (f, th, e = 0) => { const r = sin(f) * (R + e) * be(th, f), lom = H * 0.42 * Math.exp(-((r / (R * 0.34)) ** 2)) * (f < 1.6 ? 1 : 0.35); return [x + cos(th) * r, Y + (cos(f) * (H + e) - (f < 1.6 ? lom : -lom)), z + sin(th) * r]; };
  const AO = (a, b) => ({ color: '#ffffff', rough: 0.88, glow: 0.02, bump: 0.9, tex: { stops: a.map((m, i) => [i / (a.length - 1), m]), veins: 60, parallel: true, vein: b } }), NAU = AO(['#8d6843', '#7b5535', '#6a462b', '#8a6644'], 'rgba(40,22,10,0.5)'), SANG = AO(['#d6ab6c', '#c08a4c', '#a9713a', '#c69a60'], 'rgba(110,62,24,0.42)');
  C.them(grid(26, 48, (u, v) => mat(PI * (1 - u), v * 2 * PI)), '#b98a50', SANG);
  for (let i = 0; i < 6; i++) { // mỗi lớp áo là một mảnh ôm giò, mép trên xơ, chỗ hở để lộ lớp trong nhạt hơn
    const t0 = i * 2.4 + rnd(), rong = R > 0.022 ? 2.7 + 1.5 * rnd() : 1.6 + rnd(), f0 = [0.2, 0.62, 0.95, 1.35, 1.7, 0.45][i], f1 = min(3, f0 + 1.5 + rnd() * 0.8), P = [rnd() * 6, rnd() * 6]; if (R <= 0.022 && i > 1) break;
    C.them(grid(16, 70, (u, v) => { const th = t0 + (v - 0.5) * rong * (1 - 0.16 * sin(u * 5 + P[0])), rua = 0.13 * sin(th * 3 + P[0]) + 0.05 * sin(th * 13 + P[1]) + 0.035 * sin(th * 37), f = lerp(f1, f0 + rua, u), mep = max(u ** 5, Math.abs(2 * v - 1) ** 9); return mat(f, th, 0.0003 + 0.0002 * i + 0.0011 * mep * (0.6 + 0.4 * sin(th * 5 + P[1]))); }), ['#6a472c', '#7a5636', '#5d3d26'][i % 3], { ...NAU, color: ['#ffe9d2', '#ffffff', '#e6d3c4'][i % 3] });
  }
  const re = (a, r0, L, n) => { const p = mat(2.72, a), c = DI(rnd)(V(...p), V(cos(a) * (0.55 + 0.5 * rnd()), -0.8, sin(a) * (0.55 + 0.5 * rnd())), L, 6, 0.2, 0.08); C.them(ong(c.getPoints(10), (t) => r0 * (1.05 - 0.6 * t), 16, 7), '#ece2c4', { rough: 0.6 }); if (n) reCon(C, (s) => c.getPoint(0.35 + 0.6 * s), n, L * 0.2, '#e4d8b6', rnd, 0.0004); };
  const m = R > 0.022 ? 24 : 9; for (let i = 0; i < m; i++) re(i * 2.4 + rnd(), R * (0.032 + 0.022 * rnd()), R * (1.9 + 2.6 * rnd()), i % 2 ? 3 : 0);
  for (let i = 0; i < con; i++) { const a = q + i * 2.1 + rnd() * 0.6, k = R * (0.12 + 0.13 * rnd()), g = mat(2.3 + 0.2 * rnd(), a), e = V(...g).add(V(cos(a) * k * 0.75, -k * 0.85, sin(a) * k * 0.75)); C.them(ong([g, V(...g).lerp(e, 0.5).add(V(0, -0.002, 0)), e], R * 0.035, 6, 6), '#c9a670').them(sweep([[0, -k, 0], [0, 0, 0], [0, k * 1.45, 0]].map((p) => V(...p)), (t) => k * 1.05 * max(0.03, sin(PI * min(1, t * 1.02) ** 0.8)) ** 0.62, 18, 14).applyMatrix4(new THREE.Matrix4().compose(e, new THREE.Quaternion().setFromUnitVectors(UP, V(cos(a) * 0.5, 0.8, sin(a) * 0.5).normalize()), V(1, 1, 1))), i % 2 ? '#b98448' : '#9a6a3e', { rough: 0.9 }); }
}
/** Rễ củ nhân sâm: thân rễ ngắn mang sẹo thân, củ hình trụ nâu vàng có ngấn vòng, dưới chia nhiều rễ nhánh mang chùm rễ con. */
function cuSam(C, r, [x, z], rnd) {
  const S = 0.1 * (0.9 + 0.25 * rnd()), q = rnd() * 6.28, P = (a) => a.map(([u, y, w]) => V(x + (u * cos(q) - w * sin(q)) * S, y * S, z + (u * sin(q) + w * cos(q)) * S)), VO = ['#c4965a', '#b98a4f', '#cda26a'];
  C.them(ong(P([[0, 0.12, 0], [0.05, 0, 0.02], [-0.04, -0.12, 0], [0.02, -0.26, 0]]), (t) => lerp(r * 1.03, 0.0072, min(1, t * 2)) * (1 + 0.13 * sin(t * 30)), 26, 10), '#a87c48', { rough: 0.95 });
  const T = new THREE.CatmullRomCurve3(P([[0.01, -0.17, 0], [0.02, -0.4, 0.02], [-0.03, -0.72, 0], [0.02, -1.02, 0.02], [0.03, -1.22, 0.02]])), R = (t) => 0.172 * S * min(1, 0.45 + t * 6) * (1 - 0.3 * t) * (t > 0.86 ? 1 - (t - 0.86) * 4 : 1) * (1 + 0.035 * sin(t * 64) * (1 - t) + 0.05 * sin(t * 11 + q)); C.them(ong(T.getPoints(14), R, 70, 16), VO[0], { rough: 0.95, bump: 1.2 });
  for (let i = 0; i < 7; i++) { const t = 0.06 + i * 0.055 + 0.02 * rnd(), p = T.getPoint(t), v = new THREE.TorusGeometry(R(t) * 1.005, 0.00045, 4, 26); v.rotateX(PI / 2 + (rnd() - 0.5) * 0.18); v.translate(p.x, p.y, p.z); C.them(v, '#8d6538'); }
  const nhanh = (p, a, xoe, L, r0, n) => { const d = V(cos(a) * xoe, -1, sin(a) * xoe).normalize(), c = DI(rnd)(p, d, L, 6, 0.16, 0.06); C.them(ong(c.getPoints(9), (t) => r0 * (1 - 0.86 * t ** 0.8), 14, 7), VO[Math.floor(rnd() * 3)], { rough: 0.95 }); reCon(C, (s) => c.getPoint(0.2 + 0.78 * s), n, L * 0.42, '#c69e66', rnd, max(0.0005, r0 * 0.2)); };
  for (let i = 0; i < 3; i++) nhanh(T.getPoint(0.86 + 0.04 * i), i * 2.1 + rnd(), 0.2 + 0.14 * rnd(), S * (1.1 + 0.4 * rnd()), 0.075 * S, 7); // rễ nhánh to nối tiếp củ
  for (let i = 0; i < 9; i++) nhanh(T.getPoint(0.66 + 0.3 * rnd()), i * 2.4 + rnd(), 0.35 + 0.4 * rnd(), S * (0.6 + 0.6 * rnd()), 0.032 * S, 4);
  for (let i = 0; i < 4; i++) nhanh(T.getPoint(0.03 + 0.3 * rnd()), i * 1.7 + 0.5, 0.75 + 0.5 * rnd(), S * (0.55 + 0.6 * rnd()), 0.035 * S, 3); // vài rễ mảnh mọc gần cổ
}
/** Rễ phình thành củ trên đường rễ (hà thủ ô): pts là đường rễ, [t, bán kính] là chỗ phình. */
const reCu = (C, pts, r0, cu, mau) => C.them(ong(pts, (t) => cu.reduce((s, [q, R, w = 0.09]) => s + R * Math.exp(-(((t - q) / w) ** 2)), r0 * (1.1 - 0.7 * t)), 44, 14), mau, { rough: 0.95, bump: 1.4 });

// ── Cây thảo ───────────────────────────────────────────────────────────────
/**
 * H cao cây (m); n số thân; R độ xoè ngọn; rb: các thân mọc cách nhau bao xa (0: chung một gốc);
 * chia: các nhánh tách khỏi thân chính ở mấy phần chiều cao; mau, k: mẫu ngọn và cỡ; la: lá dọc thân
 * { kieu: 'doi' | 'sole' | 'hai-day', buoc, tu, k0, k1 }; to: thân phình về gốc; thap: thân thấp nhất cao bằng mấy phần thân chính.
 */
function thao(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { H, nuBuoc = 4, R = 0.2, rb = 0, chia = 0, k = 1, la, to = 1.5, thap = 0.72, mauThan } = c, n = M.nhe ? c.n : min(c.n, c.nRo ?? 9), MN = c.mauNu && layMau(c.mauNu, M, { nganSach: M.nhe ? 1600 : round(M.tong / n * 0.6) }), mau = layMau(c.mau, M, { nganSach: M.nhe ? c.ns ?? 2400 : round(M.tong / n), la: la ? (M.nhe ? la.ns ?? 110 : 3000) : 0, goc: c.gocMau, bo: c.bo?.(M), veGoc: la?.veGoc }), hN = (mau.cao - mau.goc[1]) * 0.01 * k, goc = [], LA = M.nhe && la?.nhe ? [la.nhe()] : mau.la, rj = mau.goc[3] * 0.01 * k; let chinh, r0 = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 137.5 * RAD + 0.6, q = i ? sqrt(i / max(1, n - 1)) : 0, h = max(0.02, (H - hN) * (i ? lerp(1, thap, rnd()) : 1)), g = rb ? V(sin(a) * rb * q, 0, -cos(a) * rb * q) : V(0, 0, 0), xoe = V(sin(a) * R * q, 0, -cos(a) * R * q), dau = i && chia ? chinh.getPoint(min(0.98, chia * (0.75 + 0.5 * rnd()))) : V(g.x, 0, g.z), tren = V(g.x + xoe.x, max(h, dau.y + 0.02), g.z + xoe.z);
    const c3 = new THREE.CatmullRomCurve3([...(i && chia ? [dau] : [V(g.x, -0.02, g.z), V(g.x, 0.004, g.z)]), dau.clone().lerp(tren, 0.45).add(V(xoe.x * 0.12, 0, xoe.z * 0.12)), tren]), rg = rj * (i && chia ? 1.15 : to); if (!i) { chinh = c3; r0 = rg; } if (!(i && chia)) goc.push([g.x, g.z]);
    C.them(ong(c3.getPoints(8), (t) => lerp(rg, rj, t), M.nhe ? 6 : 18, M.nhe ? 6 : 12), mauThan); const nu = MN && i % nuBuoc === nuBuoc - 1; C.dat((nu ? MN : mau).tpl, khung(tren, c3.getTangent(1).lerp(UP, 0.35), rnd() * 360, k * (i ? 0.92 + rnd() * 0.12 : 1), (nu ? MN : mau).goc));
    if (la && LA.length) { const L = c3.getLength(), so = Math.floor((L * (la.toi ?? 1) - (i && chia ? 0 : la.tu ?? 0.03)) / la.buoc); for (let j = 0; j < so; j++) { const s = (la.toi ?? 1) - (j + 0.55) * la.buoc / L, p = c3.getPoint(s), co = lerp(la.k0 ?? 1.2, la.k1 ?? 1, s) * k * (0.9 + rnd() * 0.2), th0 = la.kieu === 'hai-day' ? j * 180 : la.kieu === 'doi' ? j * 90 : j * 137.5; for (const d of la.kieu === 'doi' ? [0, 180] : [0]) C.dat(LA[(j + (d ? 1 : 0)) % LA.length], khung(p, c3.getTangent(s).lerp(UP, 0.5), th0 + d + i * 47, co)); } }
  }
  c.re?.(C, r0, goc, rnd); return C.xong();
}

/** Cà độc dược: bụi xoè, cành chẻ đôi mãi; mỗi chạc một hoa rồi một quả, nên quả già ở chạc dưới, quả xanh ở giữa, hoa và nụ trên ngọn. */
function caDocDuoc(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, H = c.H, mv = (m) => ({ color: new THREE.Color(m) }), gop1 = (ds) => [{ geo: gom(ds.map(([geo, m]) => ({ geo, mat: mv(m) })), 0, true), mat: chatChung }];
  // lá: cuống vểnh lên, phiến gần nằm ngang rồi rủ; ba dáng
  chiTiet(nhe ? 0.12 : M.ct); const E = [0, 3.2, -4.4], pet = () => ong([[0, 0, 0], [0, 1.9, -2], E], 0.13, nhe ? 2 : 8, nhe ? 3 : 7);
  const LA = [[15, 10.8, [[0, 72], [0.4, 94], [1, 126]], 0.12], [15, 10.4, [[0, 62], [0.4, 82], [1, 112]], -0.12], [15, 10, [[0, 82], [0.4, 106], [1, 138]], 0.1]].map(([L, W, ang, lech], i) => { const g = uon(laCa(L, W, { lech, ph: i * 2.2 }), L, ang, 0.1).translate(...E); return nhe ? gop1([[g, ['#3b6a34', '#44783a', '#335d30'][i]], [pet(), '#83905a']]) : [{ geo: g, mat: i === 1 ? laCaMat('#447a38') : laCaMat() }, { geo: pet(), mat: tissue({ color: '#8a9560' }) }]; });
  chiTiet(1);
  const dai = '#7f9f55', HOA = vua(khuon('ca-doc-duoc', nhe ? 0.2 : 0.42), M, nhe ? 420 : 26000), k0 = nhe ? 0.25 : 0.6; chiTiet(k0);
  const NU = vua(nuHoa({ r: 0.8, L: 7.4, m: 0.35, xoan: 1.2, y0: 3.6, tex: { stops: [[0, '#cfdf9c'], [0.7, '#dfe8b8'], [1, '#eef0d4']], veins: 7, vein: 'rgba(130,155,90,0.3)' }, dai: { prof: [[0.34, 0], [0.82, 0.5], [0.92, 3], [0.88, 6.2]], sau: 0.18, mat: tissue({ color: dai }) } }), M, nhe ? 150 : 6000);
  const TAN = vua(nuHoa({ r: 0.62, L: 12.5, m: 0.72, xoan: 2.6, y0: 2.6, tex: { stops: [[0, '#d9cf9a'], [0.35, '#c9a572'], [1, '#8a5a34']], veins: 11, vein: 'rgba(80,45,20,0.5)' }, dai: { prof: [[0.32, 0], [0.7, 0.5], [0.78, 2.6], [0.8, 5]], sau: 0.2, mat: tissue({ color: '#a7a45c' }) } }), M, nhe ? 150 : 6000); chiTiet(1);
  // quả: bản nhìn xa giữ gai thành khối riêng, khỏi bị bớt nét
  const gai = (R, n, m) => merge(Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, d = V(sqrt(1 - y * y) * cos(a), y, sqrt(1 - y * y) * sin(a)); const g = new THREE.ConeGeometry(0.13, 0.42, 3, 1, true).translate(0, R + 0.14, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d)); return g.translate(0, 1.5, 0); }));
  const XANH = nhe ? gop1([[blob(1.5, 1.5, 1.5, [0, 1.5, 0], 9), '#86a552'], [gai(1.42, 40), '#b3c77d'], [new THREE.ConeGeometry(0.95, 0.4, 7, 1, true).translate(0, 0.05, 0), '#9aa866']]) : vua(quaK('ca-doc-duoc:qua', { giu: ['manh-vo', 'dai'], k: 0.3 }), M, 16000), GIA = vua(quaK('ca-doc-duoc:qua-gia', { giu: ['manh-vo', 'vach', 'hat', 'dai'], k: nhe ? 0.2 : 0.36 }), M, nhe ? 620 : 26000);
  const mauCanh = ['#564a45', '#5f5a45', '#6a6a48', '#74794c', '#7d874f'], dat = (tpl, p, d, k, th = rnd() * 360) => C.dat(tpl, khung(p, d, th, k));
  const la = (p, th, k, ng = 0) => C.dat(LA[Math.floor(rnd() * 3)], new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, -th).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ng)), V(0.01 * k, 0.01 * k, 0.01 * k)));
  const qua = (tpl, p, a, k) => { const ra = V(sin(a), 0, -cos(a)), q = p.clone().addScaledVector(ra, 0.058).add(V(0, -0.02, 0)), d = ra.clone().multiplyScalar(0.32).add(V(0, -1, 0)); C.them(ong([p, p.clone().addScaledVector(ra, 0.034).add(V(0, 0.009, 0)), q], 0.0028, 6, nhe ? 4 : 7), '#8a9558'); dat(tpl, q, d, k); };
  let nHoa = 0, nQua = 0; const DAI = [0.24, 0.2, 0.17, 0.13].map((x) => x * H / 0.92);
  const re = (p, d, b, mp, r) => { // p: chỗ bắt đầu đoạn cành, b: bậc chẻ, mp: hướng mặt phẳng chẻ
    const L = DAI[b] * (0.88 + 0.24 * rnd()), d2 = d.clone().lerp(UP, 0.2).normalize(), e = p.clone().addScaledVector(d, L * 0.5).addScaledVector(d2, L * 0.5), q = new THREE.CatmullRomCurve3([p, p.clone().addScaledVector(d, L * 0.5).add(V((rnd() - 0.5) * 0.012, 0, (rnd() - 0.5) * 0.012)), e]), r2 = r * 0.74; C.them(ong(q.getPoints(6), (t) => lerp(r, r2, t), nhe ? 3 : 12, nhe ? 6 : 12), mauCanh[b]);
    const ng = Math.atan2(e.x, -e.z), cuoi = b === 3, kl = [1.2, 1.22, 1.08, 0.82][b], ru = [-0.42, -0.3, -0.12, 0.05][b]; // lá quay ra phía ngoài tán, lá dưới rủ hơn
    [0.35, 0.68].forEach((t) => la(q.getPoint(t), ng + (rnd() - 0.5) * 3, kl * (0.85 + 0.3 * rnd()), ru - 0.25 * rnd())); la(e, ng + 0.7 + rnd() * 0.9, kl * (0.9 + 0.2 * rnd()), ru + 0.1); la(e, ng - 0.7 - rnd() * 0.9, kl * (0.85 + 0.2 * rnd()), ru + 0.1);
    if (cuoi) { la(e, ng + (rnd() - 0.5), 0.5, 0.5); la(e, ng + 2 + rnd() * 2, 0.62, 0.15); if (rnd() < 0.5) dat(NU, e, d2.clone().lerp(UP, 0.6), 0.7 + 0.5 * rnd()); return; }
    const x = V(cos(mp), 0, sin(mp)), a = (29 + rnd() * 8) * RAD, xx = x.clone().addScaledVector(d2, -x.dot(d2)).normalize(); let hoa = false;
    if (b === 2) { nHoa++; hoa = nHoa % 5 < 2; if (hoa) { const n = V(sin(ng), 0, -cos(ng)), f = d2.clone().lerp(UP, 0.4).addScaledVector(n, 0.25).normalize(), p1 = e.clone().addScaledVector(f, 0.055); C.them(ong([e, e.clone().lerp(p1, 0.5), p1], 0.003, 5, nhe ? 4 : 7), '#7d874f'); dat(HOA, p1, f, 1 + 0.15 * rnd()); } else if (nHoa % 5 === 2) dat(TAN, e, V(sin(ng), -0.5, -cos(ng)), 1); else qua(nHoa === 4 || nHoa === 13 ? GIA : XANH, e, ng, 1.15 + 0.2 * rnd()); }
    else if (b === 1) { nQua++; qua(nQua % 3 === 2 ? GIA : XANH, e, ng, 1.25 + 0.15 * rnd()); } else qua(GIA, e, ng, 1.28);
    for (const s of hoa ? [nHoa % 2 ? 1 : -1] : [-1, 1]) re(e, d2.clone().multiplyScalar(cos(a)).addScaledVector(xx, s * sin(a)).normalize(), b + 1, mp + PI / 2 + (rnd() - 0.5) * 0.7, r2 * 0.92);
  };
  const goc0 = V(0, 0.075, 0), r0 = 0.0145; C.them(ong([[0, -0.03, 0], [0, 0.005, 0], [0.004, 0.04, 0], goc0], (t) => r0 * (1.25 - 0.3 * t), nhe ? 4 : 14, nhe ? 8 : 16), mauCanh[0]);
  for (let i = 0; i < 6; i++) { const a = i * 1.2566 + 0.35, x = i < 5 ? 0.78 + 0.2 * (i % 2) : 0.08; re(goc0.clone().add(V(0, -0.012 - 0.006 * (i % 3), 0)), V(sin(a) * x, 1, -cos(a) * x).normalize(), 0, a + PI / 2 * (i % 2), r0 * 0.72); }
  reCoc(C, r0 * 1.25, 0.32, '#d8c79c', rnd, [0, 0], 14); return C.xong();
}

// ── Cây gỗ, cây bụi ────────────────────────────────────────────────────────
/** Vỏ sần: đẩy mặt ống ra vào theo vân sóng, khỏi tròn như ống nước. */
const san = (g, rr, k = 0.1) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = sin(x * 31 + y * 9 + z * 17) + 0.7 * sin(y * 23 - z * 41 + 1.3) + 0.5 * sin(x * 57 + z * 49 + y * 5), e = rr * k * u * 0.5; p.setXYZ(i, x + n.getX(i) * e, y + n.getY(i) * e, z + n.getZ(i) * e); } g.computeVertexNormals(); return g; };
/** Đường cành: hướng đổi dần theo một nhịp lắc ngẫu nhiên; nang > 0 thì đầu cành trĩu xuống. */
const DI = (rnd) => (p, d, L, n, lac, nang) => { const P = [p.clone()], f = [rnd() * 6, rnd() * 6, 2.4 + rnd() * 2, 3 + rnd() * 2]; d = d.clone().normalize(); p = p.clone(); for (let i = 1; i <= n; i++) { const t = i / n; d.add(V(sin(f[0] + t * f[2] * 3) * lac, sin(f[1] + t * f[3] * 3) * lac * 0.6 - nang * t, cos(f[1] + t * f[2] * 3.4) * lac)).normalize(); p.addScaledVector(d, L / n); P.push(p.clone()); } return new THREE.CatmullRomCurve3(P); };
/** Hướng cành con: lệch goc độ khỏi hướng cành mẹ, quay quanh nó góc th. */
const toa = (d, goc, th) => { const X = V(-d.y, d.x, 0.31).cross(d).normalize(); return d.clone().applyAxisAngle(X, goc * RAD).applyAxisAngle(d, th).normalize(); };
/** Vỏ long não: gờ dọc nứt sâu, đứt quãng. a: vòng quanh thân (0–1), y: dọc thân (m). Trả độ nổi 0–1. */
const voNao = (a, y) => { const w = a * 2 * PI, f = a * 19 + 0.5 * sin(2 * w + y * 1.9) + 0.35 * sin(3 * w - y * 4.3) + 0.16 * sin(5 * w + y * 11), i = ((Math.floor(f) % 19) + 19) % 19, s = Math.abs(sin(PI * f)) ** 0.55, q = 0.5 + 0.5 * sin(y * (5 + (i % 4)) + i * 2.4), ngang = Math.exp(-((sin(y * (9 + (i % 3) * 2) + i * 1.7) / 0.13) ** 2)); return max(0, min(1, (0.22 + 0.78 * s) * (0.78 + 0.22 * q) - 0.28 * ngang * s)); };
const CAO_NAO = 7.6, SAU_NAO = 0.42, yNao = (v) => v * (CAO_NAO + SAU_NAO) - SAU_NAO, _re = new THREE.Color('#7a5b3e'), _ke = new THREE.Color('#3a2f26'), _go = new THREE.Color('#96856f'), _xam = new THREE.Color('#a59c8c'), _tren = new THREE.Color('#7c7a4e'), _m = new THREE.Color();
/** Màu vỏ: khe tối, gờ nâu xám, càng lên cao càng ngả lục. Dùng cho cả màu đỉnh lẫn vân. */
function mauVoNao(a, v) { const y = yNao(v), h = voNao(a, y), n = 0.5 + 0.5 * sin(a * 12.57 + y * 2.3) * sin(y * 1.1 + a * 6.283 + 1); _m.copy(_go).lerp(_xam, n * 0.6).lerp(_tren, min(0.8, max(0, (y - 3.4) / 4))); _m.lerpColors(_ke, _m, min(1, h * 1.15)).lerp(_re, min(1, max(0, (0.07 - y) / 0.13))); return [_m.r, _m.g, _m.b]; }
let _voNao; function vanVoNao() {
  if (_voNao) return _voNao; const W = 512, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), k = new THREE.Color(), r = rng('vo nao'); const soc = Array.from({ length: W }, () => 0.9 + 0.2 * r());
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = mauVoNao(i / W, 1 - j / H), g = soc[i] * (0.93 + 0.14 * r()); k.setRGB(q[0] * g, q[1] * g, q[2] * g).convertLinearToSRGB(); im.data.set([k.r * 255, k.g * 255, k.b * 255, 255], (j * W + i) * 4); }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return (_voNao = t);
}
/** Long não: một thân thẳng, vỏ nâu xám nứt dọc, đi suốt lên ngọn; tán dày, sẫm, bắt đầu cao trên đầu người; lá rủ. */
function longNao(M, c, id) {
  const C = new Cay(M), rnd = rng(id), di = DI(rnd), nhe = M.nhe, { r } = c, H = CAO_NAO, GOC = 2.2;
  const than = new THREE.CatmullRomCurve3([V(0.02, -SAU_NAO, 0.01), V(0, -0.1, 0), V(0, 0.1, 0), V(0.03, 1.1, 0.01), V(-0.01, 2.4, 0.03), V(0.07, 3.8, -0.03), V(0, 5.2, 0.04), V(0.06, 6.6, 0), V(0.03, H, 0.02)]), day = (y) => (y < 0 ? r * 1.42 * max(0.006, 1 + y / SAU_NAO) ** 0.9 : y < GOC ? r * (1 + 0.42 * Math.exp(-max(0, y) * 5) - 0.1 * y / GOC) : lerp(0.014, r * 0.9, max(0, 1 - (y - GOC) / (H - GOC)) ** 0.85));
  const g = ong(than.getPoints(14), (t) => day(yNao(t)), nhe ? 60 : 260, nhe ? 76 : 228), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; // vỏ nứt là hình khối thật, không chỉ là vân
  for (let i = 0; i < p.count; i++) { const y = yNao(uv.getY(i)), e = (voNao(uv.getX(i), y) - 0.8) * day(y) * 0.15 * min(1, max(0.25, (5.5 - y) / 3)) * min(1, max(0.15, (y + 0.2) / 0.25)); p.setXYZ(i, p.getX(i) + n.getX(i) * e, p.getY(i), p.getZ(i) + n.getZ(i) * e); } g.computeVertexNormals(); C.them(g, '#ffffff', { vo: true, rough: 0.95 });
  // cành cái xếp xoắn quanh thân, dưới ngang hơn, trên dựng hơn; tán hình trứng
  const la = [], N = 24, VO = '#857862', VO2 = '#6b7040';
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1), y = lerp(GOC + 0.1, H - 0.7, s ** 0.92), t = (y + SAU_NAO) / (H + SAU_NAO), h = i * 2.39996 + rnd() * 0.5, doc = lerp(28, 62, s) * RAD, L = (s < 0.3 ? lerp(2.2, 2.75, s / 0.3) : lerp(2.75, 0.8, ((s - 0.3) / 0.7) ** 1.3)) * (0.9 + 0.2 * rnd()), P0 = than.getPointAt(min(1, t)), ra = V(sin(h) * cos(doc), sin(doc), cos(h) * cos(doc)), r1 = min(day(y) * 0.55, 0.062), q = di(P0, ra, L, 7, 0.16, -0.03);
    C.them(ong(q.getPoints(12), (u) => lerp(r1, 0.011, u ** 0.8) * (1 + 0.75 * Math.exp(-max(0, u * L - day(y) * 0.8) / 0.07)), nhe ? 14 : 40, nhe ? 6 : 12), VO);
    const nb = max(5, round(L * 4)); for (let j = 0; j < nb; j++) { const u = 0.26 + 0.74 * j / (nb - 1), a = q.getPoint(u), T = q.getTangent(u), d = j === nb - 1 ? T : toa(T, 46 + rnd() * 24, j * 2.4 + rnd()), l = lerp(0.95, 0.5, u) * (0.8 + 0.4 * rnd()), b = di(a, d, l, 4, 0.2, 0.03);
      C.them(ong(b.getPoints(5), (v) => lerp(0.0115, 0.004, v), nhe ? 4 : 10, nhe ? 4 : 7), VO2);
      for (let k = 0; k < 7; k++) { const v = 0.22 + 0.78 * k / 6; la.push([b.getPoint(v), (k === 6 ? b.getTangent(1) : toa(b.getTangent(v), 42 + rnd() * 22, k * 2.4 + rnd() * 2)).lerp(UP, 0.12).normalize()]); } }
  }
  for (let i = 0; i < 9; i++) la.push([than.getPointAt(0.9 + 0.1 * i / 8), i === 8 ? UP.clone() : V(sin(i * 2.4), 0.9, cos(i * 2.4)).normalize()]);
  if (nhe && M.thua < 1) for (let i = la.length - 1; i >= 0; i--) if (rnd() > M.thua) la.splice(i, 1);
  const G = layMau('long-nao:canh', M, { bo: ['hoa', 'nu', 'cuong'], nganSach: nhe ? 96 : min(24000, round(M.tong * 1.3 / la.length)) }), tam = V(0, 4.4, 0);
  la.forEach(([q, d]) => { const m = khung(q, d, rnd() * 360, c.k * (0.85 + rnd() * 0.3), G.goc), e = Math.hypot((q.x - tam.x) / 2.5, (q.y - tam.y) / 3.1, (q.z - tam.z) / 2.5); m.dam = lerp(0.5, 1.08, min(1, max(0, (e - 0.25) / 0.65))) * (q.y < 3 ? 0.88 : 1); C.dat(G.tpl, m); }); // trong tán tối, ngoài tán sáng
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + rnd() * 0.4, l = c.reDai * (0.85 + 0.3 * rnd()), q = [V(cos(a) * r * 0.55, r * 0.35, sin(a) * r * 0.55), V(cos(a) * r * 1.15, -r * 0.12, sin(a) * r * 1.15), V(cos(a) * r * 2.4, -r * 0.7, sin(a) * r * 2.4), V(cos(a) * l * 0.6, -l * 0.28, sin(a) * l * 0.6), V(cos(a + 0.3) * l, -l * (0.45 + 0.4 * rnd()), sin(a + 0.3) * l)]; C.them(ong(q, (t) => r * 0.62 * (1.03 - t) ** 1.5 + 0.004, nhe ? 14 : 30, nhe ? 8 : 14), '#7a5b3e'); const cu = new THREE.CatmullRomCurve3(q); reCon(C, (u) => cu.getPoint(0.35 + 0.6 * u), 5, l * 0.45, '#7a5b3e', rnd, r * 0.05); }
  return C.xong();
}
/** Cây bụi thân gỗ: gốc cong, vỏ sần; cành cái mọc so le ở nhiều độ cao, cong queo, chia dần thành cành nhỏ; hoa ở mặt ngoài tán; đọt non vươn thẳng khỏi tán.
 *  H cao; r bán kính gốc; thanH: thân cao bằng mấy phần cây; goc: cành thấp nhất ở mấy phần thân; cai: số cành cái; R: nửa bề rộng tán; phu: số thân phụ từ gốc; vuot: số đọt vươn; day: số cành nhỏ mỗi mét; vo: [khe, nền, gờ]; hoa: [mẫu, số cành, ngân sách, tuỳ chọn]; la: [mẫu, ngân sách, tuỳ chọn]. */
function goCong(M, c, id) {
  const C = new Cay(M), rnd = rng(id), di = DI(rnd), nhe = M.nhe, { H, r, goc, cai = 6, R, phu = 0, vuot = 0, k = 0.9, vo, mauCanh, mauNon, nghieng = 0.2, thanH = 0.3, cum = 4, day = 7, ngong = 0.2, nhieu, diaY } = c; // nhieu: nhiều thân cùng gốc [góc, cỡ, cao, số cành cái]; diaY: mảng địa y trên vỏ
  const VO = vo[1], TO = { color: '#ffffff', loang: diaY && ['#2f251d', vo[2], '#a5a78c'], rough: 0.94, bump: 1.9, tex: { stops: [[0, vo[2]], [0.35, vo[1]], [0.7, vo[2]], [1, vo[1]]], veins: 15, parallel: true, vein: vo[0], crepe: true, ...(diaY ? { spots: { n: 120, from: 0, to: 1, color: diaY, r: 26 } } : {}) } }, la = [], dot = [];
  const lac = (e) => (rnd() - 0.5) * e, nho = (q, L) => { const nb = max(4, round(L * day)); for (let j = 0; j < nb; j++) { const u = 0.3 + 0.7 * j / (nb - 1), T = q.getTangent(u), cuoi = j === nb - 1, d = cuoi ? T.clone() : toa(T, 40 + rnd() * 26, j * 2.4 + rnd()), l = R * lerp(0.46, 0.3, u) * (0.75 + 0.5 * rnd()), b = di(q.getPoint(u), d.lerp(UP, ngong).setY(max(d.y, 0.08)).normalize(), l, 5, 0.22, -0.06);
    C.them(ong(b.getPoints(6), (v) => lerp(max(0.0045, r * 0.13), 0.0026, v), nhe ? 5 : 12, nhe ? 4 : 7), mauCanh);
    for (let w = 0; w < cum; w++) { const v = cum < 2 ? 1 : 0.25 + 0.75 * w / (cum - 1), g = b.getTangent(v), dd = w === cum - 1 ? g : toa(g, 34 + rnd() * 24, w * 2.4 + rnd() * 2); la.push([b.getPoint(v), dd.lerp(UP, 0.22).normalize()]); } if (cuoi || rnd() < 0.3) dot.push([b.getPoint(1), b.getTangent(1)]); } };
  const cay1 = (x0, z0, r0, hT, nCai, tyLe, az) => { // một thân ngắn, cong; cành cái tách ra ở nhiều độ cao, ra ngoài rồi cong lên tới mặt tán vòm
    const a0 = rnd() * 6.28, f = nhieu ? 0.8 : 1 + 0.9 * (x0 || z0 ? 1 : 0), P = [V(x0, -0.05, z0), V(x0, 0.02, z0)]; for (let i = 1; i <= 4; i++) { const u = i / 4, w = nghieng * hT * (0.7 * u + 0.55 * sin(u * 4.2 + 0.4)); P.push(V(x0 * (1 + u * f * 3) + cos(a0) * w + lac(0.03 * hT), hT * u, z0 * (1 + u * f * 3) + sin(a0) * w + lac(0.03 * hT))); }
    const than = new THREE.CatmullRomCurve3(P), rT = (t) => r0 * lerp(1, 0.6, max(0, t)) * (1 + 0.55 * Math.exp(-max(0, t * hT - 0.03) / 0.05)) * (nhieu ? 1 + 0.1 * sin(t * 11 + a0) + 0.22 * Math.exp(-(((t - 0.97) / 0.06) ** 2)) : 1); C.them(san(ong(than.getPoints(22), rT, nhe ? 18 : 110, nhe ? 9 : 30), r0, nhieu ? 0.42 : 0.2), VO, TO);
    for (let i = 0; i < nCai; i++) { const s = nCai > 1 ? i / (nCai - 1) : 1, t = i === nCai - 1 ? 1 : lerp(goc, 1, s ** 0.6), p0 = than.getPointAt(t), h = az === undefined ? i * 2.39996 + a0 + lac(0.5) : az + (i - (nCai - 1) / 2) * 0.85 + lac(0.4), ro = R * tyLe * sqrt(1 - 0.9 * s ** 3) * (0.72 + 0.12 * rnd()), yT = H * tyLe * lerp(0.5, 0.84, s ** 0.8) * (0.96 + 0.08 * rnd()), dich = V(p0.x * 0.5 + cos(h) * ro, max(p0.y + 0.15, yT), p0.z * 0.5 + sin(h) * ro), r1 = r0 * lerp(0.42, 0.56, s);
      const giua = (u, ra, len) => V(lerp(p0.x, dich.x, ra) + lac(0.09 * R), lerp(p0.y, dich.y, len) + lac(0.05 * R), lerp(p0.z, dich.z, ra) + lac(0.09 * R)), q = new THREE.CatmullRomCurve3([p0, giua(0.25, 0.3, 0.2), giua(0.5, 0.58, 0.45), giua(0.75, 0.82, 0.74), dich]), L = q.getLength();
      C.them(san(ong(q.getPoints(18), (u) => lerp(r1, r1 * 0.24, u ** 0.8) * (1 + 0.55 * Math.exp(-max(0, u * L - r0 * 0.6) / 0.035)), nhe ? 14 : 46, nhe ? 6 : 16), r1, 0.16), VO, TO); nho(q, L);
      const u0 = 0.34 + 0.16 * rnd(), T = q.getTangent(u0), b = di(q.getPoint(u0), toa(T, 36 + 14 * rnd(), rnd() * 6.28).lerp(UP, 0.2).normalize(), L * (0.55 + 0.15 * rnd()), 6, 0.2, -0.06), r2 = lerp(r1, r1 * 0.24, u0 ** 0.8) * 0.72; C.them(san(ong(b.getPoints(12), (u) => lerp(r2, r2 * 0.35, u) * (1 + 0.5 * Math.exp(-u * L / 0.05)), nhe ? 9 : 30, nhe ? 5 : 12), r2, 0.14), VO, TO); nho(b, L * 0.62); }
  };
  if (nhieu) nhieu.forEach(([a, kr, kh, n]) => cay1(cos(a) * r * 1.05, sin(a) * r * 1.05, r * kr, H * thanH * kh, n, 1, a)); else cay1(0, 0, r, H * thanH, cai, 1);
  for (let i = 0; i < phu; i++) { const a = i * 2.6 + 0.7; cay1(cos(a) * r * 0.8, sin(a) * r * 0.8, r * (0.4 - 0.06 * i), H * thanH * 0.9, 2, 0.72 - 0.08 * i); }
  if (nhe && M.thua < 1) for (let i = la.length - 1; i >= 0; i--) if (rnd() > M.thua) la.splice(i, 1); // tỉa trước khi thêm đọt, để đọt không trơ lá
  const caoXa = ([p]) => p.y + 0.55 * Math.hypot(p.x, p.z); dot.sort((a, b) => caoXa(b) - caoXa(a)).slice(0, vuot).forEach(([p, d]) => { const l = H * (0.1 + 0.09 * rnd()), q = di(p, d.clone().lerp(UP, 0.72), l, 4, 0.08, -0.05); C.them(ong(q.getPoints(5), (t) => lerp(0.003, 0.0018, t), nhe ? 4 : 10, nhe ? 4 : 7), mauNon ?? mauCanh); la.push([q.getPoint(0.45), toa(q.getTangent(0.45), 30, rnd() * 6)], [q.getPoint(1), q.getTangent(1)]); });
  const hop = new THREE.Box3().setFromPoints(la.map(([p]) => p)), tam = hop.getCenter(V(0, 0, 0)), ban = hop.getSize(V(0, 0, 0)).multiplyScalar(0.5), xa = (p) => Math.hypot((p.x - tam.x) / ban.x, (p.y - tam.y) / ban.y, (p.z - tam.z) / ban.z);
  // cành mang hoa, quả chỉ ở mặt ngoài tán, cách đều nhau
  const thu = la.map((x, i) => i).filter((i) => xa(la[i][0]) > 0.7).sort((i, j) => Math.atan2(la[i][0].z, la[i][0].x) - Math.atan2(la[j][0].z, la[j][0].x)), mang = new Map(); let dau = 0; for (const [m, so, ns, o] of c.hoa) { const T = layMau(m, M, { nganSach: nhe ? ns : 20000, ...o }); for (let i = 0; i < so; i++) mang.set(thu[Math.floor((((dau++) * 0.618034) % 1) * thu.length)], T); }
  const [mLa, nsLa, oLa] = c.la, TL = layMau(mLa, M, { nganSach: nhe ? nsLa : min(16000, round(M.tong * 1.1 / la.length)), ...oLa });
  la.forEach(([p, d], i) => { const T = mang.get(i) ?? TL, co = mang.has(i); if (co) { const ra = p.clone().sub(tam).setY(0).normalize(); d = d.clone().addScaledVector(ra, 0.3).normalize(); } const m = khung(p, d, rnd() * 360, k * (0.85 + rnd() * 0.3), T.goc); m.dam = lerp(0.55, 1.05, min(1, max(0, (xa(p) - 0.2) / 0.6))); C.dat(T.tpl, m); });
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + rnd() * 0.4, l = c.reDai * (0.8 + 0.35 * rnd()), q = [V(cos(a) * r * 0.4, r * 0.9, sin(a) * r * 0.4), V(cos(a) * r * 1.2, -r * 0.2, sin(a) * r * 1.2), V(cos(a) * r * 2.6, -r * 0.9, sin(a) * r * 2.6), V(cos(a) * l * 0.6, -l * 0.3, sin(a) * l * 0.6), V(cos(a + 0.3) * l, -l * (0.5 + 0.4 * rnd()), sin(a + 0.3) * l)]; C.them(ong(q, (t) => r * 0.55 * (1.03 - t) ** 1.4 + 0.0015, nhe ? 12 : 26, nhe ? 6 : 12), '#7a5b3e'); const cu = new THREE.CatmullRomCurve3(q); reCon(C, (u) => cu.getPoint(0.35 + 0.6 * u), 5, l * 0.45, '#7a5b3e', rnd, r * 0.06); }
  return C.xong();
}
/** Bưởi: thân ngắn, sẫm màu, chẻ rất thấp thành mấy cành cái to; cành cong queo, vươn rộng rồi trĩu; quả lớn treo thõng dưới tán. */
function buoi(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { r } = c, VO = '#574b3d', TO = { color: '#ffffff', rough: 0.93, bump: 2.2, tex: { stops: [[0, '#665a49'], [0.35, '#4d4336'], [0.7, '#5d5242'], [1, '#544939']], veins: 17, parallel: true, vein: 'rgba(24,18,12,0.4)', crepe: true } };
  const di = DI(rnd);
  const than = new THREE.CatmullRomCurve3([V(0, -0.04, 0), V(0, 0.02, 0), V(0.012, 0.3, 0.01), V(0.05, 0.62, 0), V(0.075, 0.86, -0.01)]), bk = (t) => r * (1 + 0.5 * Math.exp(-t * 11) - 0.16 * t + 0.1 * Math.exp(-(((t - 0.8) / 0.16) ** 2)));
  C.them(san(ong(than.getPoints(12), bk, M.nhe ? 18 : 44, M.nhe ? 12 : 26), r, 0.13), VO, TO);
  const la = [], qua = [], CAI = [[0.93, 15, 74, 2.7, 0.8], [0.9, 195, 66, 2.8, 0.74], [0.66, 262, 58, 2.75, 0.56], [0.76, 100, 60, 2.7, 0.6], [0.84, 318, 62, 2.4, 0.5]]; // cao chẻ trên thân, hướng, độ dốc, dài, cỡ so với thân
  CAI.forEach(([t0, h, doc, L, k]) => {
    h = (h + (rnd() - 0.5) * 20) * RAD; doc *= RAD; const g = than.getPoint(t0 - 0.12), ra = V(sin(h) * cos(doc), sin(doc), cos(h) * cos(doc)), r1 = r * k, r2 = 0.02, q0 = di(than.getPoint(t0).addScaledVector(ra, r * 0.9), ra.clone().lerp(V(sin(h), 0.5, cos(h)).normalize(), 0.18), L, 9, 0.2, 0.13), cv = new THREE.CatmullRomCurve3([g, ...q0.points]), bc = (t) => r2 + (r1 - r2) * (1 - t) ** 0.85;
    C.them(san(ong(cv.getPoints(20), bc, M.nhe ? 16 : 46, M.nhe ? 7 : 16), r1, 0.11), VO, TO);
    for (let i = 0; i < 8; i++) { const t = 0.3 + 0.7 * i / 7, p = cv.getPoint(t), T = cv.getTangent(t), d = i === 7 ? T : toa(T, 42 + rnd() * 22, i * 2.4 + rnd()), l = lerp(1.35, 0.75, t) * (0.85 + 0.3 * rnd()), ra1 = bc(t) * (i === 7 ? 1 : 0.72); if (d.y < -0.1) d.y = 0.1 + 0.2 * rnd(); const b = di(p, d, l, 6, 0.24, 0.16);
      C.them(ong(b.getPoints(10), (u) => lerp(ra1, 0.007, u ** 0.7), M.nhe ? 6 : 18, M.nhe ? 5 : 9), VO, TO);
      for (let j = 0; j < 5; j++) { const u = 0.24 + 0.76 * j / 4, a = b.getPoint(u), dd = j === 4 ? b.getTangent(1) : toa(b.getTangent(u), 45 + rnd() * 25, j * 2.4 + rnd() * 1.5).lerp(UP, 0.15).normalize(), e = di(a, dd, 0.42 * (0.8 + 0.5 * rnd()), 3, 0.2, 0.2); C.them(ong(e.getPoints(4), (v) => 0.0068 - 0.004 * v, 4, M.nhe ? 4 : 6), '#5f6a41'); for (const v of [0.2, 0.48, 0.76, 1]) la.push([e.getPoint(v), (v === 1 ? e.getTangent(1) : toa(e.getTangent(v), 50, rnd() * 6.283)).lerp(UP, 0.2).normalize()]); if (a.y < 3.3) qua.push(e.getPoint(0.8)); } }
  });
  if (M.nhe && M.thua < 1) for (let i = la.length - 1; i >= 0; i--) if (rnd() > M.thua) la.splice(i, 1);
  const o = { bo: ['hoa', 'nu', 'cuong'], nganSach: M.nhe ? 170 : min(20000, round(M.tong * 1.2 / la.length)) }, G0 = layMau('buoi:canh', M, { ...o, motMau: true }), G1 = layMau('buoi:canh', M, o); la.forEach(([p, d]) => { const G = rnd() < 0.14 ? G1 : G0; if (p.y > 0.75) C.dat(G.tpl, khung(p, d, rnd() * 360, 1.25 * (0.85 + rnd() * 0.35), G.goc)); });
  // quả: hơi thon về cuống, treo thõng, chọn các điểm cách xa nhau
  const cau0 = (mau) => { const g = new THREE.SphereGeometry(1, M.nhe ? 12 : 40, M.nhe ? 8 : 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.1 * max(0, y); p.setXYZ(i, p.getX(i) * k, y * (y > 0 ? 1 : 0.94), p.getZ(i) * k); } g.computeVertexNormals(); return M.nhe ? [{ geo: gom([{ geo: g, mat: { color: new THREE.Color(mau) } }], 0, true), mat: chatChung }] : [{ geo: g, mat: tissue({ color: mau, rough: 0.46, coat: 0.22, bump: 0.5, glow: 0.05 }) }]; }, Q = [cau0('#e0a930'), cau0('#dcb444'), cau0('#b9b04a')], treoQ = [];
  for (let n = 0; n < 400 && treoQ.length < 38; n++) { const p = qua[Math.floor(rnd() * qua.length)], R = 0.082 + 0.018 * rnd(), l = 0.05 + 0.16 * rnd(), o = V(p.x + (rnd() - 0.5) * 0.06, p.y - l - R, p.z + (rnd() - 0.5) * 0.06); if (o.y < 0.8 || treoQ.some((x) => x.distanceTo(o) < 0.2)) continue; treoQ.push(o); C.them(ong([p, p.clone().lerp(o, 0.4).add(V(0.012, 0, 0.01)), V(o.x, o.y + R * 0.93, o.z)], 0.0032, 5, M.nhe ? 4 : 6), '#6d7a45'); C.dat(Q[rnd() < 0.55 ? 0 : rnd() < 0.7 ? 1 : 2], new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromAxisAngle(V(rnd(), 0, rnd()).normalize(), rnd() * 0.3), V(R, R, R))); }
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + rnd() * 0.4, l = 0.85 + 0.3 * rnd(), q = [V(cos(a) * r * 0.3, r * 1.1, sin(a) * r * 0.3), V(cos(a) * r * 1.2, -r * 0.3, sin(a) * r * 1.2), V(cos(a) * l * 0.6, -l * 0.28, sin(a) * l * 0.6), V(cos(a + 0.3) * l, -l * (0.45 + 0.4 * rnd()), sin(a + 0.3) * l)]; C.them(ong(q, (t) => r * 0.46 * (1.08 - t), 14, 8), '#7a6248'); const cu = new THREE.CatmullRomCurve3(q); reCon(C, (s) => cu.getPoint(0.35 + 0.6 * s), 5, l * 0.45, '#7a6248', rnd, r * 0.05); }
  return C.xong();
}
/** Cà phê: một thân đứng, cành mọc đối nằm ngang, lá xếp hai bên cành, quả ở nách lá. */
/** Nhân sâm: mỗi củ một thân đứng, một vòng lá kép chân vịt, một tán; cây đang có quả đỏ xen cây đang hoa. */
function nhanSam(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe; [[0, 0, 1, 0.47, 1], [0.32, 0.1, 0, 0.45, 0.94], ...(nhe ? [[-0.27, 0.17, 1, 0.46, 0.96], [0.02, -0.31, 1, 0.45, 0.9]] : [])].forEach(([x, z, coQua, H, k]) => {
    const m = layMau(coQua ? 'nhan-sam:canh-qua' : 'nhan-sam:canh', M, { nganSach: nhe ? (coQua ? 4200 : 3000) : 90000 }), h = H - (m.cao - m.goc[1]) * 0.01 * k, p = V(x + 0.012 * (rnd() - 0.5), h, z), r = m.goc[3] * 0.01 * k;
    C.them(ong([[x, -0.012, z], [x, 0.01, z], [lerp(x, p.x, 0.5), h * 0.5, z], p], (t) => r * (1.18 - 0.18 * t), 14, nhe ? 6 : 12), '#7f944c'); C.dat(m.tpl, khung(p, UP, rnd() * 360, k, m.goc)); cuSam(C, r * 1.18, [x, z], rnd);
  }); return C.xong();
}
const chatBong = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.34, envMapIntensity: 0.8 });
/** Cà phê: một thân đứng, từng đôi cành ngang chéo chữ thập, cành dưới dài và trĩu; quả bám kín nửa trong của cành, sát thân chín trước; lá to rủ ở nửa ngoài. */
function caPhe(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, { H } = c, rq = 0.021, di = DI(rnd), mv = (m) => ({ color: new THREE.Color(m) });
  chiTiet(nhe ? 0.12 : M.ct * 0.8); const pet = (E) => ong([[0, 0, 0], [0, E[1] * 0.7, E[2] * 0.5], E], 0.09, nhe ? 1 : 6, nhe ? 3 : 6);
  const LA = [[14, [[0, 74], [0.35, 98], [1, 142]], '#26562a'], [14.5, [[0, 64], [0.35, 90], [1, 128]], '#2c5f2b'], [13, [[0, 84], [0.35, 112], [1, 152]], '#234f28'], [9, [[0, 52], [0.4, 74], [1, 104]], '#5b8f35']].map(([L, a, m], i) => { const E = [0, 0.5, -0.9], g = uon(laCaPhe(L, L * 0.43, { ph: i * 1.9 }), L, a, 0.08).translate(...E); return nhe ? [{ geo: gom([{ geo: g, mat: mv(m) }, { geo: pet(E), mat: mv('#8aa858') }], 0, true), mat: chatBong }] : [{ geo: g, mat: laCaPheMat(m) }, { geo: pet(E), mat: tissue({ color: '#8aa858' }) }]; }); chiTiet(1);
  // một chùm quả quanh đốt; màu chuyển dọc quả nên ghi vào đỉnh lưới
  const son = Object.fromEntries(Object.entries(MAU_CAPHE).map(([k, ds]) => { const [a, b, z] = ds.map((x) => new THREE.Color(x)), q = new THREE.Color(); return [k, { color: b, ham: (u, v) => { if (v < 0.5) q.lerpColors(a, b, v * 2); else q.lerpColors(b, z, v * 2 - 1); return [q.r, q.g, q.b]; } }]; }));
  const qua = (nhe ? new THREE.SphereGeometry(0.64, 5, 3) : new THREE.SphereGeometry(0.62, 11, 8)).scale(1, 1.12, 1).translate(0, 0.72, 0), rop = new THREE.CylinderGeometry(0.1, 0.12, 0.05, 8).translate(0, 1.42, 0);
  const CHUM = ['dtdddtddcdtdd', 'ddcdvdcdddvcd', 'cvdcvlcvdclvc', 'lvllvlcllvll', 'llllllll'].map((ms) => { const ds = []; chumCaPhe(ms.length, rnd).forEach(({ p, d, k }, i) => { const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromUnitVectors(UP, V(...d).normalize()), V(k, k, k)); ds.push({ geo: qua.clone().applyMatrix4(m), mat: son[ms[i]] }); if (!nhe) ds.push({ geo: rop.clone().applyMatrix4(m), mat: mv('#5a4030') }); }); return [{ geo: gom(ds, 0, true), mat: chatBong }]; });
  const la = (p, th, k, ng) => C.dat(LA[k < 0.72 ? 3 : Math.floor(rnd() * 3)], new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, -th).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ng)), V(0.01 * k, 0.01 * k, 0.01 * k)));
  const than = new THREE.CatmullRomCurve3([V(0, -0.03, 0), V(0, 0.02, 0), V(0.02, H * 0.45, 0.012), V(0, H - 0.06, 0)]), rT = (t) => rq * (1.2 - 0.98 * t); C.them(ong(than.getPoints(12), rT, nhe ? 12 : 40, nhe ? 7 : 14), '#857a69');
  const canh = (p, d, L, nang, r, quaTu, quaDen, bac) => { // đốt cách nhau 5 cm; quả từ quaTu tới quaDen, lá từ giữa đoạn mang quả trở ra
    const q = di(p, d, L, 8, 0.05, nang), n = max(3, round(L / 0.041)), th = (t) => { const g = q.getTangentAt(t); return Math.atan2(g.x, -g.z); }, go1 = min(0.95, quaDen + 0.08), R = (t) => r * (1 - 0.62 * t);
    C.them(ong(q.getSpacedPoints(12), (t) => R(t) * (nhe ? 1 : 1 + 0.28 * Math.exp(-((((t * n + 0.5) % 1 - 0.5) / 0.13) ** 2))), nhe ? 6 : n * 6, nhe ? 4 : 8), quaDen > 0.1 ? '#8b7d5f' : '#8a9558');
    for (let i = 1; i <= n; i++) { const t = i / n, P = q.getPointAt(t), a = th(t);
      if (t > quaTu && t < quaDen) { const s = (t - quaTu) / (quaDen - quaTu), k = min(4, max(0, Math.floor(s * 4.2 + (rnd() - 0.5) * 1.1 + bac))); C.dat(CHUM[k], khung(P, q.getTangentAt(t), rnd() * 360, k === 4 ? 0.9 : 1.08 + 0.14 * rnd())); }
      const co = t < quaDen * 0.5 ? 0.12 : t < quaDen ? 0.4 : 0.85, k = t > 0.93 ? 0.66 : t > 0.82 ? 0.9 : 1.05 + 0.25 * rnd(); for (const s of [-1, 1]) if (rnd() < co) la(P, a + s * (1.02 - 0.3 * t + 0.25 * rnd()), k, 0.12 - 0.3 * rnd() + 0.1 * t); }
    la(q.getPointAt(1), th(1), 0.6, 0.35); return q;
  };
  let i = 0; for (let y = 0.3; y < H - 0.12; y += lerp(0.085, 0.07, y / H)) { const u = (y - 0.3) / (H - 0.42), g = than.getPoint(min(1, (y + 0.02) / H)); let p = g, best = 9; for (let k = 0; k <= 60; k++) { const w = than.getPoint(k / 60); if (Math.abs(w.y - y) < best) { best = Math.abs(w.y - y); p = w; } }
    for (const s of [0, 180]) { const a = (i * 97 + s + (rnd() - 0.5) * 36) * RAD, L = (u < 0.25 ? lerp(0.62, 0.8, u * 4) : lerp(0.8, 0.13, ((u - 0.25) / 0.75) ** 1.25)) * (0.86 + 0.28 * rnd()), coQua = u < 0.72; const q = canh(p, V(sin(a), lerp(0.35, 1.15, u), -cos(a)), L, lerp(0.3, 0.05, u), lerp(0.0062, 0.003, u), 0.06, coQua ? lerp(0.6, 0.38, u) : 0, u * 1.6 - 0.2);
      if (u < 0.45 && rnd() < 0.55) { const t = 0.5 + 0.2 * rnd(), k = rnd() < 0.5 ? 1 : -1; canh(q.getPointAt(t), q.getTangentAt(t).applyAxisAngle(UP, k * 0.8).add(V(0, 0.25, 0)), L * 0.42, 0.14, 0.003, 0, 0, 0); } }
    i++; }
  const ng = than.getPoint(1); C.dat(LA[3], khung(ng, V(0.1, 1, 0), 0, 0.6)); for (let k = 0; k < 4; k++) la(ng.clone().add(V(0, -0.03 * (k >> 1), 0)), k * PI + (k >> 1) * PI / 2, 0.55 + 0.2 * (k >> 1), 0.5);
  reCoc(C, rq * 1.2, 0.55, '#a08457', rnd, [0, 0], 14); return C.xong();
}
/** Lá chét cau: bản rộng gấp nếp dọc theo gân, đầu cụt nham nhở; vươn theo d rồi võng xuống vì nặng.
 *  w: hướng bề ngang; W: nửa bề rộng; nang: độ võng; nep: số nếp; n: số đốt dọc. */
function laChet(p, d, w, L, W, nang, nep, n, rnd) {
  const P = [], U = [], I = [], m = nep * 2, dai = Array.from({ length: m + 1 }, (_, j) => (j % 2 ? 1 : 0.86) - 0.16 * j / m - 0.08 * rnd()), truc = []; p = p.clone(); d = d.clone();
  for (let i = 0; i <= n; i++) { const t = i / n, x = w.clone().addScaledVector(d, -w.dot(d)).normalize(); truc.push({ p: p.clone(), x, y: x.clone().cross(d).normalize(), h: W * (0.35 + 0.65 * sin(PI / 2 * min(1, t * 3))) * (1 - 0.5 * t ** 1.6) }); d.y -= nang * (0.4 + t) / n; d.normalize(); p.addScaledVector(d, L / n); }
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const q = i / n * dai[j] * n, a = min(n - 1, Math.floor(q)), f = q - a, A = truc[a], B = truc[a + 1], u = 2 * j / m - 1, h = lerp(A.h, B.h, f), c = ((j % 2 ? 0.5 : -0.5) / nep + 0.22 * (1 - Math.abs(u))) * h * (1.5 - 0.6 * i / n);
    const v = A.p.clone().lerp(B.p, f).addScaledVector(A.x.clone().lerp(B.x, f), u * h).addScaledVector(A.y.clone().lerp(B.y, f), c); P.push(v.x, v.y, v.z); U.push(j / m, i / n); if (i < n && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Lá tiểu hồi bản nhẹ (cm): xẻ ba lần thành dải mảnh, mỗi dải là một băng hẹp. */
function laSoi(L) {
  const P = [], I = [], tam = (x, y, z, th, l, r, cap) => { const dx = sin(th), dz = -cos(th), k = P.length / 3, s = (u) => -0.5 * l * u * u * (cap === 2 ? 0.7 : 0.35), n = cap === 2 ? 4 : 1; for (let i = 0; i <= n; i++) { const u = i / n, q = r * (1 - 0.6 * u); P.push(x + dx * l * u - dz * q, y + s(u), z + dz * l * u + dx * q, x + dx * l * u + dz * q, y + s(u), z + dz * l * u - dx * q); if (i < n) I.push(k + 2 * i, k + 2 * i + 1, k + 2 * i + 2, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2); }
    if (cap) for (let i = 0; i < 6; i++) { const u = 0.2 + 0.75 * i / 5; for (const d of [-1, 1]) tam(x + dx * l * u, y + s(u), z + dz * l * u, th + d * (0.85 - 0.25 * u), l * (0.5 - 0.3 * u), r * 0.8, cap - 1); } };
  tam(0, 0, 0, 0, L, 0.11, 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); g.rotateX(0.6); return [{ geo: gom([{ geo: g, mat: { color: new THREE.Color('#5c9440') }, tron: true }], 0, true), mat: chatChung }];
}
/** Cau: thân cột có vòng sẹo lá, bẹ lá xanh ôm nhau thành ống, lá xẻ lông chim, buồng quả ngay dưới bẹ. */
function cau(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { H } = c, rt = 0.062, hT = H - 2.15, hB = 0.72, x = (y) => 0.05 * sin(y / H * 2.4), tam = Array.from({ length: 9 }, (_, i) => { const y = -0.05 + (hT + 0.05) * i / 8; return V(x(y), y, 0); });
  C.them(ong(tam, (t) => rt * (1 + 0.4 * Math.exp(-t * 26)), 60, 16), '#8f8f7c'); for (let y = 0.25; y < hT - 0.02; y += lerp(0.2, 0.09, y / hT)) { const v = new THREE.CylinderGeometry(rt * 1.03, rt * 1.03, 0.014, 16, 1, true); v.translate(x(y), y, 0); C.them(v, '#c9c8b2'); }
  C.them(ong([[x(hT), hT - 0.75, 0], [x(hT), hT - 0.05, 0]], rt * 1.012, 4, 16), '#5f7f45').them(ong([[x(hT), hT - 0.06, 0], [x(hT), hT + hB * 0.35, 0], [x(hT) + 0.01, hT + hB, 0]], (t) => rt * (1.06 + 0.34 * sin(PI * min(1, t * 1.6)) * (1 - t) - 0.3 * t), 18, 16), '#6fa53a');
  // chín tàu, mỗi tàu một dáng: tàu non dựng gần đứng, tàu già cong vòng rồi rủ xuống ôm thân; lá chét sát nhau, đôi cuối dính thành đuôi cá
  const XANH = ['#28591f', '#336b27', '#74893a'], ds = [], gl = XANH.map(() => []), so = M.nhe ? 25 : 30, chan = V(x(hT) + 0.01, hT + hB - 0.1, 0), TAU = 9;
  for (let k = 0; k < TAU; k++) {
    const gia = k / (TAU - 1), a = k * 137.5 * RAD + (rnd() - 0.5) * 0.35, L = lerp(1.5, 2.1, min(1, gia * 1.6)), e0 = lerp(85, 50, gia), ha = lerp(28, 150, gia ** 0.8) + (rnd() - 0.5) * 26, lech = (rnd() - 0.5) * 0.9, S = [], ngang = (t) => a + lech * t * t, N = 30; let p = chan.clone().add(V(0, 0.07 * (1 - gia), 0));
    for (let i = 0; i <= N; i++) { const t = i / N, e = (e0 - ha * t ** lerp(1.4, 0.72, gia)) * RAD, b = ngang(t), d = V(sin(b) * cos(e), sin(e), cos(b) * cos(e)); S.push({ p: p.clone(), d, ben: V(cos(b), 0, -sin(b)) }); p.addScaledVector(d, L / N); }
    const tai = (t) => { const q = min(N - 0.001, t * N), i = Math.floor(q), f = q - i; return { p: S[i].p.clone().lerp(S[i + 1].p, f), d: S[i].d, ben: S[i].ben }; };
    for (let i = 0; i < so; i++) for (const s of [-1, 1]) {
      const u = i / (so - 1), cuoi = i === so - 1, t = lerp(0.13, 0.995, u), { p: q, d, ben } = tai(t), tren = ben.clone().cross(d).normalize(), xoe = (cuoi ? 13 : lerp(62, 24, u) + (rnd() - 0.5) * 20) * RAD, len = lerp(0.55, 0.15, u) * (1 - 0.6 * gia) + (rnd() - 0.5) * 0.5, dai = cuoi ? 0.4 : 0.8 * (0.62 + 0.38 * sin(PI * min(1, u * 1.35 + 0.12))) * (1 - 0.32 * u) * (0.88 + 0.2 * rnd());
      const h = d.clone().multiplyScalar(cos(xoe)).addScaledVector(ben, s * sin(xoe)).addScaledVector(tren, len * sin(xoe)).normalize(), g = laChet(q, h, d.clone().multiplyScalar(s), dai, cuoi ? 0.05 : lerp(0.03, 0.025, u) * (0.8 + 0.4 * rnd()), lerp(0.5, 2, gia) * (0.6 + 0.8 * rnd()), cuoi ? 3 : 2, M.nhe ? 4 : 14, rnd), mau = k === TAU - 2 && u < 0.75 ? 2 : (k + (rnd() < 0.25)) % 2;
      if (M.nhe) ds.push({ geo: g, mat: { color: new THREE.Color(XANH[mau]) } }); else gl[mau].push(g);
    }
    C.them(ong(S.filter((_, i) => i % (M.nhe ? 5 : 2) === 0).map((o) => o.p), (t) => 0.021 * (1.12 - t) + 0.002, M.nhe ? 10 : 30, M.nhe ? 5 : 8), '#93ad4c');
  }
  C.them(ong([[chan.x, chan.y - 0.1, 0], [chan.x + 0.02, chan.y + 0.6, 0.01], [chan.x + 0.06, chan.y + 1.25, 0.02]], (t) => 0.02 * (1.08 - t), 12, 8), '#7fae46'); // lá non còn cuộn
  C.dat(M.nhe ? [{ geo: gom(ds, 0, true), mat: chatChung }] : gl.flatMap((g, i) => (g.length ? [{ geo: merge(g), mat: tissue({ tex: { stops: [[0, XANH[i]], [1, i === 2 ? '#8f9f42' : XANH[i]]], veins: 15, parallel: true, vein: 'rgba(190,215,130,0.22)' }, rough: 0.42, coat: 0.15, glow: 0.05 }) }] : [])), new THREE.Matrix4());
  const B = layMau('cau:canh-qua', M, { giu: ['truc', 'qua-non', 'qua-chin', 'cuong', 'nhanh-kho'], nganSach: M.nhe ? 5200 : 90000 }), k = rt / 0.046 * 1.3; [0, 150].forEach((th) => { const m = new THREE.Matrix4().makeTranslation(x(hT), hT - 0.1 - th * 0.0012, 0).multiply(new THREE.Matrix4().makeRotationY(th * RAD)).multiply(new THREE.Matrix4().makeScale(0.01 * k, 0.01 * k, 0.01 * k)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 5.6)); C.dat(B.tpl, m); });
  for (let i = 0; i < 46; i++) { const a = i * 2.4, l = 0.4 + rnd() * 0.6, q = 0.25 + 0.75 * rnd(), y = 0.1 * rnd(); C.them(ong([[cos(a) * rt * 0.8, y, sin(a) * rt * 0.8], [cos(a) * rt * 1.9, y - 0.12, sin(a) * rt * 1.9], [cos(a + 0.25) * l * 0.5 * q, -l * 0.45, sin(a + 0.25) * l * 0.5 * q], [cos(a - 0.1) * l * 0.7 * q, -l * 0.75, sin(a - 0.1) * l * 0.7 * q], [cos(a + 0.2) * l * q, -l, sin(a + 0.2) * l * q]], (t) => 0.0075 * (1.1 - 0.7 * t), 10, 5), '#a47b4e'); }
  return C.xong();
}

// ── Dây leo, mỗi cây một khung giàn tre ────────────────────────────────────
const TRE = '#b99a5e';
function khungTre(C, w, h, hang) { for (const x of [-w / 2, w / 2]) C.them(ong([[x, -0.25, -0.02], [x, h + 0.06, -0.02]], 0.017, 3, 8), TRE); for (const y of [...hang, h]) C.them(ong([[-w / 2 - 0.06, y, -0.02], [w / 2 + 0.06, y, -0.02]], 0.011, 3, 7), TRE); }
/** Leo bằng cuộn quanh hàng ngang (đậu ván, mướp đắng): thân chính đi lên cọc giữa, nhánh toả hai bên từng hàng. */
function leoNgang(M, c, id) {
  const C = new Cay(M), rnd = rng(id), W = 1.5, H = 1.9, hang = [0.55, 1, 1.45], G = Array.from({ length: c.hang }, (_, i) => 0.42 + (H - 0.42) * i / (c.hang - 1)), so = c.doan, n = G.length * 2 * so, mau = c.mau.map(([m, w]) => [layMau(m, M, { bo: ['choi-la'], nganSach: M.nhe ? 750 : round(M.tong / n) }), w]), cuoi = layMau(c.mau[0][0], M, { nganSach: M.nhe ? 750 : round(M.tong / n) }); khungTre(C, W, H, hang); C.them(ong([[0, -0.2, -0.035], [0, H, -0.035]], 0.012, 3, 7), TRE);
  const rt = c.r; G.forEach((y) => C.them(ong([[-W / 2, y, -0.02], [W / 2, y, -0.02]], 0.0016, 2, 4), '#d8cba4')); const chinh = Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * 34; return V(cos(a) * 0.02 * min(1, t * 12), -0.02 + (H + 0.02) * t, -0.035 + sin(a) * 0.02 * min(1, t * 12) + 0.03 * max(0, 1 - t * 12)); }); C.them(ong(chinh, (t) => rt * (1.5 - 0.8 * t), M.nhe ? 60 : 150, 7), c.mauThan);
  G.forEach((y, h) => [1, -1].forEach((s) => { let p = chinh[min(39, round((y + 0.02) / (H + 0.02) * 39))].clone(); let ng = (rnd() - 0.5) * 0.3; for (let j = 0; j < so; j++) { ng = -ng * (0.7 + rnd() * 0.6); const m = j === so - 1 && rnd() < 0.6 ? cuoi : (rnd() < mau[0][1] ? mau[0] : mau[mau.length - 1])[0], T = m.truc[0], a = T[0], b = T[T.length - 1], q = new THREE.Matrix4().makeRotationY(s < 0 ? PI : 0).multiply(new THREE.Matrix4().makeRotationZ(ng)), ks = 0.01 * c.k * (j === so - 1 ? 0.85 : 1), S = new THREE.Matrix4().makeScale(ks, ks, ks), K = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(q).multiply(S).multiply(new THREE.Matrix4().makeTranslation(-a[0], -a[1], -a[2])); C.dat(m.tpl, K); p = V(...b).applyMatrix4(K); } void h; }));
  reCoc(C, rt * 1.5, 0.32, c.mauRe, rnd, [0, 0.0 - 0.005], 12); return C.xong();
}
/**
 * Giàn mướp đắng: năm cọc đỡ mặt giàn nằm ngang; mỗi cọc một gốc leo lên rồi toả kín mặt giàn, lá ngửa thành mái,
 * ngọn non buông qua mép; quả treo thõng bên dưới, xanh là chính, vài quả chín vàng cam, có quả nứt lộ hạt đỏ.
 */
function gianMuop(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, e = (k) => (rnd() - 0.5) * k, W = 0.82, Z0 = 0.06, Z1 = -1.4, H = 2, GO = '#9c7e58', TH = '#86a657', V3 = (a) => V(...a);
  // khung giàn: cọc gỗ, đòn tre, lưới dây
  const COC = [[-W, Z0], [W, Z0], [-W, Z1], [W, Z1], [0, Z1]]; COC.forEach(([x, z], i) => C.them(ong([[x + e(0.03), -0.25, z], [x + e(0.02), H * 0.5, z + e(0.03)], [x, H + 0.05, z]], (t) => 0.027 - 0.005 * t, nhe ? 4 : 12, nhe ? 6 : 14), i % 2 ? GO : '#a5875f', { rough: 0.95, bump: 1.2 }));
  for (const z of [Z0, (Z0 + Z1) / 2, Z1]) C.them(ong([[-W - 0.14, H, z], [0, H - 0.012, z], [W + 0.14, H, z]], 0.014, 4, nhe ? 5 : 9), TRE); for (const x of [-W, -W / 3, W / 3, W]) C.them(ong([[x, H + 0.024, Z0 + 0.13], [x, H + 0.018, Z1 - 0.13]], 0.012, 3, nhe ? 5 : 9), TRE);
  for (let i = 1; i < 9; i++) { const x = lerp(-W, W, i / 9), z = lerp(Z0, Z1, i / 9); C.them(ong([[x, H + 0.012, Z0], [x, H - 0.004, (Z0 + Z1) / 2], [x, H + 0.012, Z1]], 0.0013, 2, 3), '#d9cba6').them(ong([[-W, H + 0.012, z], [0, H - 0.004, z], [W, H + 0.012, z]], 0.0013, 2, 3), '#d9cba6'); }
  // khuôn lá, hoa, quả
  const LA = nhe ? vua(laMuopDang(undefined, 8, 4), M, 80) : laMuopDang(undefined, ...(M.tong > 4e5 ? [9, 4] : [6, 3])), NON = nhe ? { nu: 16, nv: 14 } : { nu: M.tong > 4e5 ? 90 : 56, nv: M.tong > 4e5 ? 72 : 48 }, gon = (ds) => (nhe ? ds.map(({ geo, mat }) => ({ geo: gom([{ geo, mat }], 0, true), mat: chatChung })) : ds), HOA = layMau('muop-dang:duc', M, { nganSach: nhe ? 130 : round(M.tong * 0.1 / 16) });
  const QUA = { non: gon(muopTrai('non', NON)), dai: gon(muopTrai('non', { ...NON, L: 20, R: 2.2, cong: 0.9 })), chin: gon(muopTrai('chin', NON)), nut: gon(muopTrai('nut', { ...NON, nv: nhe ? 18 : NON.nv })) };
  const la = (p, th, k, d) => { const ra = V(sin(th), 0, -cos(th)), q = p.clone().addScaledVector(ra, 0.028 * k).addScaledVector(d, 0.05 * k); C.them(ong([p, p.clone().lerp(q, 0.5).add(V(0, 0.006, 0)), q], 0.0011, nhe ? 1 : 6, nhe ? 3 : 6), TH); C.dat(LA, khung(q, d, th / RAD, k)); };
  const hoa = (p, d, L = 0.06) => { const q = p.clone().addScaledVector(d, L); C.them(ong([p, p.clone().lerp(q, 0.5).add(V(0, -0.006, 0)), q], 0.0009, nhe ? 2 : 6, nhe ? 3 : 6), TH); C.dat(HOA.tpl, khung(q, d, rnd() * 360, 1.15 + 0.3 * rnd())); };
  const tua = (p, th) => { if (nhe) return; const x = V(sin(th), 0, -cos(th)), L = 0.05 + 0.03 * rnd(); C.them(ong(Array.from({ length: 34 }, (_, i) => { const t = i / 33, w = max(0, t - 0.4) / 0.6, a = w * 25; return p.clone().addScaledVector(x, t * L + sin(a) * 0.004 * min(1, w * 5)).add(V(0, 0.008 * sin(t * 3) - 0.03 * t * t + (1 - cos(a)) * 0.004 * min(1, w * 5), 0)); }), (t) => 0.0007 - 0.0003 * t, 110, 5), TH); };
  /** Một đoạn dây mang lá so le ở mỗi mắt. ph: hướng ngửa của lá. */
  const day = (pts, r0, r1, buoc, kl, ngua, tu = 0) => { const q = new THREE.CatmullRomCurve3(pts), L = q.getLength(), n = Math.floor(L / buoc); C.them(ong(q.getPoints(pts.length * 3), (t) => lerp(r0, r1, t), nhe ? pts.length * 2 : pts.length * 8, nhe ? 4 : 8), TH); for (let i = 0; i < n; i++) { const t = tu + (1 - tu) * (i + 0.5 + e(0.3)) / n, p = q.getPoint(min(1, t)), T = q.getTangent(min(1, t)), th = Math.atan2(T.x, -T.z) + (i % 2 ? 1 : -1) * (0.9 + 0.5 * rnd()); la(p, th, kl * (0.85 + 0.35 * rnd()) * (t > 0.88 ? 0.6 : 1), ngua(p, th)); if (i % 4 === 1) tua(p, th + PI * 0.8); } return q; };
  const troi = () => V(e(1.3), 1, e(1.3) + 0.25).normalize();
  // năm gốc leo cọc, mỗi gốc toả sáu nhánh trên mặt giàn
  COC.forEach(([x, z], i) => {
    const giua = !x, sx = giua ? 1 : -Math.sign(x), sz = z === Z0 ? -1 : 1, g = V(giua ? 0.03 : x + sx * 0.07, 0, z + sz * 0.05), leo = [V(g.x, -0.02, g.z), V(g.x, 0.02, g.z)]; for (let k = 1; k <= 12; k++) { const t = k / 12, a = t * 15 + i; leo.push(V(x + cos(a) * 0.034, 0.02 + (H - 0.01) * t, z + sin(a) * 0.034)); }
    day(leo, 0.0052, 0.0034, 0.15, 0.95, (p, th) => V(sin(th), 0.42, -cos(th)).normalize(), 0.12); const D = V(leo.at(-1).x, H + 0.03, leo.at(-1).z);
    for (let k = 0; k < 6; k++) { const a = (giua ? lerp(0.35, 2.8, k / 5) : lerp(-0.1, 1.67, k / 5)) + e(0.12), dx = cos(a) * sx, dz = sin(a) * sz, L = lerp(0.86, 1.08, rnd()), P = [D.clone()]; let u = 0; for (let m = 1; m <= 7; m++) { u += e(0.16); const s = L * m / 7; P.push(V(min(W + 0.1, max(-W - 0.1, D.x + dx * s - dz * u * 0.4)), H + 0.028 + e(0.024), min(Z0 + 0.12, max(Z1 - 0.12, D.z + dz * s + dx * u * 0.4)))); } day(P, 0.003, 0.0014, 0.05, 1.4, troi); }
    reCoc(C, 0.006, 0.3, '#dccb9c', rnd, [g.x, g.z], nhe ? 2 : 10);
  });
  // ngọn non buông qua mép giàn
  [[-0.62, Z0 + 0.1, 0, 1, 0.34], [-0.2, Z0 + 0.12, 0, 1, 0.2], [0.42, Z0 + 0.1, 0, 1, 0.4], [W + 0.1, -0.35, 1, 0, 0.36], [W + 0.1, -1, 1, 0, 0.24], [-W - 0.1, -0.5, -1, 0, 0.3], [-W - 0.1, -1.15, -1, 0, 0.42], [0.1, Z1 - 0.1, 0, -1, 0.3], [-0.5, Z1 - 0.1, 0, -1, 0.22]].forEach(([x, z, nx, nz, L], i) => { const A = V(x - nx * 0.2, H + 0.03, z - nz * 0.2), B = V(x + nx * 0.03, H + 0.012, z + nz * 0.03); const q = day([A, B, V(x + nx * 0.07 + e(0.03), H - L * 0.45, z + nz * 0.07 + e(0.03)), V(x + nx * 0.055 + e(0.06), H - L, z + nz * 0.055 + e(0.06)), V(x + nx * 0.1 + e(0.06), H - L - 0.03, z + nz * 0.1)], 0.0018, 0.0009, 0.07, 0.8, (p, th) => V(nx * 0.8 + sin(th) * 0.3, 0.6, nz * 0.8 - cos(th) * 0.3).normalize()); hoa(q.getPoint(0.62), V(nx + e(0.6), 0.35, nz + e(0.6)).normalize(), 0.05); });
  // hoa trên mặt giàn và quanh mép
  for (let i = 0; i < 9; i++) { const x = lerp(-W, W, (i + 0.5) / 9) + e(0.08), tr = i % 3 !== 1; hoa(V(x, H + 0.02, tr ? Z0 + 0.08 : e(0.6) - 0.6), V(e(0.4), tr ? 0.5 : 1, tr ? 1 : e(0.4)).normalize(), tr ? 0.06 : 0.1); }
  // quả treo dưới giàn, mỗi quả một cuống dài
  [['dai', -0.58, -0.12, 1], ['non', -0.3, -0.06, 0.82], ['nut', -0.05, -0.2, 0.96], ['dai', 0.2, -0.05, 1.06], ['non', 0.47, -0.16, 0.95], ['non', 0.66, -0.4, 0.62], ['non', -0.68, -0.5, 0.9], ['chin', -0.38, -0.46, 0.92], ['non', 0.02, -0.55, 1.04], ['dai', 0.34, -0.5, 0.84], ['nut', 0.62, -0.78, 0.9], ['dai', -0.5, -0.86, 1.02], ['non', -0.14, -0.92, 0.7], ['dai', 0.24, -0.92, 1], ['non', -0.66, -1.2, 0.95], ['chin', 0.06, -1.25, 0.95], ['dai', 0.5, -1.2, 0.92], ['non', -0.3, -1.24, 0.5]].forEach(([k, x, z, s], i) => { const L = 0.07 + 0.07 * rnd(), p = V(x, H + 0.02, z), q = V(x + e(0.03), H - L, z + e(0.03)), d = V(e(0.12), -1, e(0.12)); C.them(ong([p, p.clone().lerp(q, 0.5).add(V(e(0.02), 0, e(0.02))), q, q.clone().addScaledVector(d, 0.004)], (t) => 0.0015 + 0.0009 * t, nhe ? 3 : 14, nhe ? 4 : 8), k === 'non' || k === 'dai' ? '#86a657' : '#a7a24c'); C.dat(QUA[k], khung(q, d, k === 'nut' ? [165, 200][i % 2] : rnd() * 360, s)); });
  return C.xong();
}
/** Leo bằng thân quấn (hà thủ ô, củ mài): mỗi thân quấn quanh một dây căng đứng. */
function leoQuan(M, c, id) {
  const C = new Cay(M), rnd = rng(id), W = 1.5, H = 1.9, day = [-0.54, -0.18, 0.18, 0.54], cao = c.cao, ns = M.nhe ? 900 : round(M.tong / (day.length * cao)), A = layMau(c.mau, M, { bo: ['coc', 'choi-la'], nganSach: ns }), E = layMau(c.mau, M, { bo: ['coc'], nganSach: ns }); khungTre(C, W, H, [0.25]);
  day.forEach((x, i) => { let p = V(x, 0.2, 0); const T = A.truc.at(-1), a = T[0], b = T[T.length - 1], truc = [V(x, -0.0 + 0.05, -0.02)], X = V(0, 0, 0); void X; C.them(ong([[0, 0.002, 0], [x * 0.35, 0.05, 0.02], [x * 0.85, 0.12, 0.015], [p.x, p.y, p.z]], (t) => c.r * (1.5 - 0.5 * t), 16, 7), c.mauThan);
    for (let j = 0; j < cao; j++) { const m = j === cao - 1 ? E : A, K = khung(p, UP, i * 90 + j * 137.5, c.k, a); C.dat(m.tpl, K); X.set(0, a[1], 0).applyMatrix4(K); truc.push(X.clone()); p = V(...b).applyMatrix4(K); } truc.push(V(p.x, H, -0.02)); truc.shift(); C.them(ong([V(x, 0.0, -0.01), ...truc], 0.0022, 50, 5), '#cdbb8c'); });
  c.re(C, c.r * 1.5, rnd); return C.xong();
}

// ── Sen ────────────────────────────────────────────────────────────────────
/** Gương sen nhẹ (cm, đáy ở gốc toạ độ): chén loe, mặt phẳng, mười chín hạt. */
function guongNhe(vo, mat, hat) {
  const t = (geo, m) => ({ geo, mat: { color: new THREE.Color(m) }, tron: true }), H = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [1.55, i * 60]), ...Array.from({ length: 12 }, (_, i) => [3, i * 30 + 12])];
  return [{ geo: gom([t(new THREE.LatheGeometry([[0.4, 0], [1.05, 0.85], [2.45, 2.25], [3.7, 3.9], [4.25, 5.75]].map(([x, y]) => new THREE.Vector2(x, y)), 14), vo), t(new THREE.CircleGeometry(4.25, 14).rotateX(-PI / 2).translate(0, 5.72, 0), mat), t(merge(H.map(([r, a]) => new THREE.ConeGeometry(0.56, 0.4, 6, 1, true).translate(r * sin(a * RAD), 5.92, r * cos(a * RAD)))), hat)], 0, true), mat: chatChung }];
}
function sen(M, c) {
  const C = new Cay(M), rnd = rng('sen'), k = 2.1, m = layMau('sen:canh', M, { nganSach: M.nhe ? 16000 : M.tong, bo: M.nhe ? ['guong', 'guong-non', 'guong-gia'] : [] }), nuoc = c.nuoc, K = new THREE.Matrix4().makeScale(0.01 * k, 0.01 * k, 0.01 * k); C.dat(m.tpl, K);
  if (M.nhe) { // cảnh vườn nhìn xa: gương là mẫu nhẹ, mặt phẳng có hạt rõ, khỏi bị bớt nét thành cục
    const K2 = new THREE.Matrix4().makeTranslation(-0.25, 0, -1.15).multiply(new THREE.Matrix4().makeRotationY(2.2)).multiply(new THREE.Matrix4().makeScale(0.0085 * k, 0.0085 * k, 0.0085 * k)); C.dat(m.tpl, K2); const G = { 'guong-non': guongNhe('#a9b455', '#d3d780', '#8f9f4a'), guong: guongNhe('#7f9450', '#a9bd66', '#5f8a35'), 'guong-gia': guongNhe('#75804a', '#98a468', '#2f2a33') };
    GUONG_DAM.forEach(([p, , at, d, c0]) => { const q = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromUnitVectors(UP, V(...d).normalize()), V(c0, c0, c0)); [K, K2].forEach((n) => C.dat(G[p], n.clone().multiply(q))); }); return C.xong();
  }
  // dưới mặt nước: cuống đi xuống từng mấu của ngó sen nằm trong bùn
  const G = [[-15, -4], [17, -6], [-10, 8], [13, 9], [2, -16], [-6, 1], [6, 1], [-20, -9], [23, -10], [-1, 6], ...GUONG_DAM.map((g) => g[1]), [1.5, 17], [-24, 12]].map(([x, z]) => [x * 0.01 * k, z * 0.01 * k]), day = -nuoc, nut = [[-0.46, -0.1], [-0.2, 0.06], [0.06, -0.06], [0.32, 0.05], [0.52, -0.12]], r = 0.027;
  G.forEach(([x, z]) => { const q = nut.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); C.them(ong([[x, 0.012, z], [lerp(x, q[0], 0.35), day * 0.5, lerp(z, q[1], 0.35)], [q[0], day + 0.01, q[1]], [q[0], day - r * 0.4, q[1]]], 0.0034 * k, 16, 8), '#8a9f62'); });
  for (let i = 1; i < nut.length; i++) { const a = V(nut[i - 1][0], day - r * 0.6, nut[i - 1][1]), b = V(nut[i][0], day - r * 0.6, nut[i][1]); C.them(ong([a, a.clone().lerp(b, 0.5).add(V(0, -0.012, 0)), b], (t) => r * (0.42 + 0.58 * Math.pow(sin(PI * min(1, max(0, t))), 0.35)), 30, 16), '#e6d6b4', { rough: 0.6 }); }
  nut.forEach(([x, z]) => { C.them(blob(r * 0.6, r * 0.6, r * 0.6, [x, day - r * 0.6, z], 12), '#b98d5a'); reCon(C, () => V(x, day - r, z), 14, 0.14, '#9a7a50', rnd, 0.0012); }); return C.xong();
}
/** Bán hạ nam: mẫu cành đã đủ lá, hoa, thân củ và rễ. */
function banHa(M) { const C = new Cay(M), m = layMau('ban-ha-nam:canh', M.nhe ? M : { ...M, ct: 0.85 }, { nganSach: M.nhe ? 4000 : M.tong }), rnd = rng('ban ha'); (M.nhe ? [[0, 0], [0.34, 0.1], [-0.3, 0.16], [0.08, 0.36], [-0.14, -0.3]] : [[0, 0]]).forEach(([x, z], i) => C.dat(m.tpl, khung(V(x, 0, z), UP, i * 97 + rnd() * 30, i ? 0.8 + rnd() * 0.3 : 1))); return C.xong(); }
/** Phiến lá hình tim (dài 1, rộng w), cuống đính ở (0,0,0), mọc về −z: hai tai tròn ở gốc, đầu thon thành mũi nhọn. */
const MEP_TIM = [[0, 0], [0.1, -0.075], [0.3, -0.15], [0.58, -0.14], [0.83, -0.03], [0.98, 0.13], [1, 0.29], [0.88, 0.47], [0.65, 0.64], [0.4, 0.78], [0.2, 0.88], [0.08, 0.95], [0, 1]];
function laTimPhang(w, N, M, mang, gon, ph) {
  const c = new THREE.CatmullRomCurve3(MEP_TIM.map(([x, y]) => V(x, y, 0)), false, 'centripetal'), P = [], U = [], I = [];
  for (const s of [-1, 1]) { const g0 = P.length / 3; for (let i = 0; i <= N; i++) { const t = i / N, q = c.getPoint(t), x = q.x * w / 2, m = max(0, q.y - 0.55 * x); for (let j = 0; j <= M; j++) { const k = j / M; P.push(s * x * k, mang * x * k + 0.03 * sin(k * PI) + gon * k * k * sin(t * 13 + ph + s), -lerp(m, q.y, k)); U.push(0.5 + s * q.x * k * 0.47, (lerp(m, q.y, k) + 0.15) / 1.17); if (i < N && j < M) { const a = g0 + i * (M + 1) + j, b = a + M + 1; if (s > 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Vân vỏ thân rễ diếp cá: nền kem, lấm chấm nâu li ti, vài vệt đất. */
let _lamTam; function vanLamTam() {
  if (_lamTam) return _lamTam; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng('lam tam'); x.fillStyle = '#e9d3ae'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const X = r() * S, Y = r() * S, R = 20 + r() * 60, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, r() > 0.5 ? 'rgba(255,240,215,0.35)' : 'rgba(190,140,90,0.3)'); g.addColorStop(1, 'rgba(210,170,120,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); }
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${95 + r() * 60},${60 + r() * 35},35,${0.35 + r() * 0.5})`; x.beginPath(); x.ellipse(r() * S, r() * S, 1.5 + r() * 4, 0.6 + r() * 1.1, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (_lamTam = t);
}
/** Diếp cá: lá hình tim mọc cách, cuống dài, mặt dưới tím; bông vàng trên bốn lá bắc trắng như cánh hoa; thân rễ trắng có đốt bò ngang, mỗi thân đứng mọc lên từ một đốt. */
function diepCa(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, don = (geo, mau) => [{ geo: gom([{ geo, mat: { color: new THREE.Color(mau) } }], 0, true), mat: chatChung }], ma = (p, d, th, k, nghieng = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, -th).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), nghieng)), V(k, k, k));
  // ba dáng lá; mỗi lá có mặt trên xanh, mặt dưới ánh tím
  const mt = (mau, ve) => { const m = leafMat(mau, { n: 5, goc: 2, vein: ve, rough: 0.42, coat: 0.2, bump: 0.9, lung: 0.2, trans: 0.22 }); return m; }, tren = nhe ? null : [mt('#3f7a30', 'rgba(170,205,120,0.38)'), mt('#4b8a35', 'rgba(185,215,130,0.38)')], duoi = nhe ? null : mt('#86606a', 'rgba(140,50,70,0.5)'); if (!nhe) { tren.forEach((m) => { m.side = THREE.FrontSide; m.color.setRGB(0.5, 0.74, 0.42); m.emissive.setRGB(0.5, 0.74, 0.42); }); duoi.side = THREE.BackSide; }
  const LA = [[0.86, [[0, 98], [0.45, 114], [1, 138]], 0.13], [0.9, [[0, 82], [0.5, 98], [1, 124]], 0.18], [0.8, [[0, 104], [0.5, 122], [1, 148]], 0.1]].map(([w, ang, mang], i) => { const g = uon(laTimPhang(w, nhe ? 12 : 40, nhe ? 2 : 10, mang, nhe ? 0 : 0.012, i * 2), 1, ang); return nhe ? don(g, ['#3c7a2e', '#4a8a34', '#6d5a44'][i]) : [{ geo: g, mat: tren[i % 2] }, { geo: g, mat: duoi }]; }), LN = nhe ? don(uon(laTimPhang(0.7, 6, 1, 0.5, 0, 1), 1, [[0, 14], [1, 40]]), '#7fae48') : [{ geo: uon(laTimPhang(0.7, 30, 8, 0.55, 0.01, 1), 1, [[0, 14], [1, 40]]), mat: leafMat('#7fae48', { n: 5, goc: 2, vein: 'rgba(215,235,160,0.4)' }) }];
  // hoa (cm): bốn lá bắc hình trứng ngược, bông hình trụ kín hoa nhỏ, mỗi hoa ba bao phấn vàng
  const bac = merge([0, 90, 180, 270].map((th, i) => { const g = petal({ L: i % 2 ? 1.5 : 1.75, W: 1.2, claw: 0.42, m: 0.58, e: 0.62, er: 0.32, ek: 2.4, ang: [[0, 50], [0.4, 68], [1, 88]], cup: 0.2, crisp: 0.004, wave: 0.03, nu: nhe ? 5 : 26, nv: nhe ? 4 : 16, ph: i }); g.translate(0, 0, -0.16); g.rotateY(-th * RAD + 0.2); return g; })), nho = [], xanhB = [], nh = nhe ? 40 : 120;
  for (let i = 0; i < nh; i++) { const y = (i + 0.5) / nh, R = 0.25 * (1 - 0.3 * y) * sqrt(max(0.1, 1 - max(0, (y - 0.86) / 0.15) ** 2)), a = i * 2.39996, Y = 0.14 + 1.75 * y, q = [sin(a) * R, Y, -cos(a) * R]; if (nhe) nho.push(blob(0.1, 0.1, 0.1, q, 4)); else { xanhB.push(blob(0.055, 0.055, 0.055, q, 6)); for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.42, e = 0.055 + 0.03 * rnd(); nho.push(blob(0.036, 0.055, 0.036, [sin(b) * (R + e), Y + (rnd() - 0.4) * 0.07, -cos(b) * (R + e)], 6)); } } }
  const tru = ong([[0, -0.05, 0], [0, 0.9, 0], [0, 1.86, 0]], (t) => 0.22 * (1 - 0.35 * t), nhe ? 2 : 10, nhe ? 6 : 14), HOA = nhe ? [{ geo: gom([{ geo: bac, mat: { color: new THREE.Color('#f7f5ee') } }, { geo: merge([tru, ...nho]), mat: { color: new THREE.Color('#dcb93c') } }], 0, true), mat: chatChung }] : [{ geo: bac, mat: tissue({ color: '#d6d3cc', tex: { stops: [[0, '#cfdaa6'], [0.25, '#ece9dc'], [1, '#f1ece6']], veins: 9, vein: 'rgba(150,140,125,0.35)' }, glow: 0.16, trans: 0.8, rough: 0.55 }) }, { geo: tru, mat: tissue({ color: '#b9b35a' }) }, { geo: merge(xanhB), mat: tissue({ color: '#b7bd62' }) }, { geo: merge(nho), mat: tissue({ color: '#e3b62e', glow: 0.08, rough: 0.7 }) }];
  const THAN = { color: '#ffffff', rough: 0.6, tex: { stops: [[0, '#ece2c8'], [0.12, '#dcc3a4'], [0.24, '#a5694f'], [0.5, '#8c6a42'], [0.72, '#7a8a41'], [1, '#7fa348']], veins: 7, parallel: true, vein: 'rgba(90,50,30,0.18)' } }, RE = '#ece3cb';
  /** Một thân đứng mọc từ đốt q (dưới đất). */
  const than = (vao, H, huong, coHoa, no) => { const Q = Array.isArray(vao) ? vao : [vao], q = Q[Q.length - 1]; // vào: đoạn dưới đất uốn từ thân rễ lên
    const xien = 0.1 + 0.16 * rnd(), X = V(sin(huong), 0, -cos(huong)), dot = [], n = 6 + (H > 0.22 ? 1 : 0), mat = V(q.x + X.x * 0.006, 0, q.z + X.z * 0.006); for (let i = 0; i <= n; i++) { const t = i / n, zz = (i % 2 ? 1 : -1) * 0.0028 * (i ? 1 : 0), y = H * t ** 0.88; dot.push(V(mat.x + X.x * xien * y * (0.3 + 0.7 * t) + X.z * zz, y, mat.z + X.z * xien * y * (0.3 + 0.7 * t) - X.x * zz)); }
    C.them(ong([...Q, ...dot], (t) => 0.0025 * (1.12 - 0.54 * t), nhe ? 8 : 56, nhe ? 4 : 10), '#86773f', THAN); const lech = rnd() * 6.283;
    for (let i = 1; i <= n; i++) { const t = i / n, p = dot[i], th = lech + i * PI + (rnd() - 0.5) * 0.9 + i * 0.25, dinh = i === n; if (dinh && !coHoa) { C.dat(LN, ma(p.clone().add(V(0, -0.001, 0)), 0, th, 0.034)); C.dat(LN, ma(p, 0, th + 2.6, 0.022)); continue; } if (dinh) break;
      const k = (0.056 + 0.032 * sin(PI * min(1, t * 1.15 + 0.1))) * (0.88 + 0.24 * rnd()) * (i === n - 1 ? 0.74 : 1), cu = (0.036 - 0.018 * t) * (0.8 + 0.4 * rnd()), a = (32 + 14 * rnd()) * RAD, D = V(sin(th), 0, -cos(th)), e = p.clone().addScaledVector(D, cu * sin(a) * 1.15).add(V(0, cu * cos(a), 0));
      C.them(ong([p, p.clone().addScaledVector(D, cu * 0.35).add(V(0, cu * 0.5 * cos(a), 0)), e], 0.0011, nhe ? 2 : 8, nhe ? 3 : 7), i < 3 ? '#96684a' : '#83984a'); C.dat(rnd() < (i < 3 ? 0.3 : 0.08) ? LA[2] : LA[rnd() < 0.5 ? 0 : 1], ma(e, 0, th + (rnd() - 0.5) * 0.4, k, (rnd() - 0.35) * 0.35)); }
    const hoa = (p, d, L, k) => { const e = p.clone().addScaledVector(d, L * 0.5).add(V(0, L * 0.5, 0)), dd = d.clone().multiplyScalar(0.95).add(V(0, 0.8, 0)).normalize(); C.them(ong([p, p.clone().lerp(e, 0.55).add(V(0, L * 0.08, 0)), e], 0.00142, nhe ? 3 : 10, nhe ? 4 : 8), '#8a9a4c'); C.dat(HOA, khung(e, dd, rnd() * 90, k)); };
    if (coHoa) { const p = dot[n]; hoa(p, V(sin(no), 0.2, -cos(no)).normalize(), 0.028, 1.02); if (rnd() < 0.55) hoa(dot[n - 1], V(sin(no + 2.2), 0.3, -cos(no + 2.2)).normalize(), 0.034, 0.82); }
  };
  if (nhe) { for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 0.5 * sqrt((i + 0.5) / 40); than(V(cos(a) * r, -0.02, sin(a) * r * 0.85), 0.15 + 0.12 * rnd(), rnd() * 6.283, i % 5 < 2, PI + (rnd() - 0.5) * 2.4); } return C.xong(); }
  // thân rễ là đoạn thân nối dài dưới đất: màu kem lấm chấm nâu, đốt dài hơi phình, mỗi đốt một chùm rễ nhỏ nâu toả quanh; đầu già gãy cụt, đầu kia uốn lên thành thân đứng
  const vo = tissue({ color: '#ffffff', rough: 0.8, bump: 0.5 }); vo.map = vanLamTam(); const R0 = 0.0031, rn = rng('re diep ca');
  const reDot = (p, T) => { const A = Math.abs(T.y) > 0.9 ? V(1, 0, 0) : new THREE.Vector3().crossVectors(T, UP).normalize(), B = new THREE.Vector3().crossVectors(A, T).normalize();
    for (let i = 0; i < 17; i++) { const a = i * 2.4 + rn(), D = A.clone().multiplyScalar(cos(a)).addScaledVector(B, sin(a)).addScaledVector(T, (rn() - 0.5) * 0.9).normalize(), l = (0.016 + 0.03 * rn()) * (D.y > 0.4 ? 0.5 : 1), P = [p.clone().addScaledVector(D, R0 * 0.7)]; for (let k = 1; k <= 4; k++) { const t = k / 4; P.push(p.clone().addScaledVector(D, R0 + l * t).add(V((rn() - 0.5) * 0.007 * t, -l * 0.55 * t * t + (rn() - 0.5) * 0.003, (rn() - 0.5) * 0.007 * t))); }
      const mau = i % 3 ? '#a27f56' : '#86643f'; C.them(ong(P, (t) => 0.00052 * (1.1 - 0.85 * t), 10, 5), mau); for (let k = 0; k < 3; k++) { const o = P[1 + k % 3], L = 0.006 + 0.009 * rn(), e = V(rn() - 0.5, -0.35 - rn() * 0.4, rn() - 0.5).normalize(); C.them(ong([o, o.clone().addScaledVector(e, L * 0.5).add(V(0.001, 0, 0.001)), o.clone().addScaledVector(e, L)], (t) => 0.00024 * (1.1 - 0.7 * t), 4, 4), mau); } } };
  /** pts: đường đi (m); so: số đốt. Trả về các đốt [vị trí, hướng]. */
  const bo = (pts, so) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal'), vt = Array.from({ length: so }, (_, i) => (i + 0.32 + 0.3 * rn()) / so), g = ong(c.getSpacedPoints(24), (t) => R0 * (1 + vt.reduce((a, q) => a + 0.3 * Math.exp(-(((t - q) * c.getLength() / 0.0022) ** 2)), 0) + 0.05 * sin(t * 47)), 190, 14);
    C.dat([{ geo: g, mat: vo }], new THREE.Matrix4()); const e = c.getPoint(0), T0 = c.getTangent(0); C.them(blob(R0 * 0.99, R0 * 0.99, R0 * 0.35, [0, 0, 0], 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), T0)).translate(e.x, e.y, e.z), '#b08a5c', { rough: 0.95 }); // chỗ gãy
    return vt.map((t) => { const p = c.getPointAt(t), T = c.getTangentAt(t).normalize(); reDot(p, T); const v = new THREE.TorusGeometry(R0 * 1.24, 0.00032, 5, 20); v.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), T)); v.translate(p.x, p.y, p.z); C.them(v, '#a07a4e'); return [p, T]; }); };
  const choi = ([p, T], ben) => { const N = V(-T.z, 0, T.x).normalize().multiplyScalar(ben); return [p.clone(), p.clone().addScaledVector(T, 0.005).addScaledVector(N, 0.004).add(V(0, 0.004, 0)), p.clone().addScaledVector(T, 0.012).addScaledVector(N, 0.007).add(V(0, 0.018, 0))]; }; // chồi bên uốn dần lên khỏi đốt
  const cuoi = (P) => P.slice(-3).map((p) => V(...p));
  const P1 = [[-0.185, -0.05, 0.05], [-0.12, -0.043, 0.025], [-0.04, -0.05, 0.035], [0.04, -0.044, 0.015], [0.1, -0.04, 0.02], [0.118, -0.028, 0.02], [0.124, -0.012, 0.02]], P2 = [[0.16, -0.075, 0.075], [0.1, -0.062, 0.065], [0.03, -0.055, 0.075], [-0.04, -0.045, 0.07], [-0.062, -0.032, 0.066], [-0.068, -0.013, 0.065]], P3 = [[-0.1, -0.06, -0.075], [-0.03, -0.048, -0.06], [0.03, -0.046, -0.07], [0.05, -0.03, -0.068], [0.055, -0.012, -0.067]];
  const A = bo(P1, 7), B = bo(P2, 5), D = bo(P3, 4); // chín thân đứng: ba thân là đầu của thân rễ, sáu thân là chồi mọc ở đốt
  [[cuoi(P1), 0.27, 1.4, 1, 2.6], [cuoi(P2), 0.25, 5.6, 1, 3.5], [cuoi(P3), 0.29, 0.4, 1, 3.4], [choi(A[1], 1), 0.19, 3.7, 1, 3.6], [choi(A[3], -1), 0.23, 2.2, 0, 0], [choi(A[5], 1), 0.2, 0.6, 0, 0], [choi(B[1], -1), 0.18, 2.6, 0, 0], [choi(B[3], 1), 0.21, 3.2, 1, 3], [choi(D[1], -1), 0.25, 0, 1, 3.9]].forEach((x) => than(...x));
  return C.xong();
}
/** Lá chét của bản nhẹ: hình bầu dục bốn tam giác, gập nhẹ theo gân giữa. */
const chetNhe = (L, W) => { const g = new THREE.BufferGeometry(), w = W / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -w, 0.1, -L * 0.42, w, 0.1, -L * 0.42, -w * 0.72, 0.06, -L * 0.74, w * 0.72, 0.06, -L * 0.74, 0, -0.05, -L], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0, 0, 0.42, 1, 0.42, 0.14, 0.74, 0.86, 0.74, 0.5, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 4, 1, 4, 3, 3, 4, 5]); g.computeVertexNormals(); return g; };
/** Vỏ rễ nhăn dọc: đẩy đỉnh ống theo pháp tuyến thành các rãnh chạy dọc, hơi vặn. */
function nhanDoc(g, seg, canh, r, ph = 0) {
  const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i <= seg; i++) for (let j = 0; j <= canh; j++) { const k = i * (canh + 1) + j, a = (j % canh) / canh * 6.2832, t = i / seg, d = r * (0.07 * sin(a * 7 + 1.4 * sin(t * 9 + ph)) + 0.055 * sin(a * 12 - t * 6 + ph) + 0.05 * sin(t * 31 + ph + 2 * sin(a + ph))); p.setXYZ(k, p.getX(k) + n.getX(k) * d, p.getY(k) + n.getY(k) * d, p.getZ(k) + n.getZ(k) * d); }
  g.computeVertexNormals(); return g;
}
/** Mặt cắt rễ cam thảo: ruột vàng, tia toả tròn, vòng tầng phát sinh, lõi nhỏ hình sao, viền vỏ nâu. */
let _catRe; function matCatRe() {
  if (_catRe) return _catRe; const S = 256, c = document.createElement('canvas'), h = S / 2, x = (c.width = c.height = S, c.getContext('2d')), r = rng('cat re'); x.fillStyle = '#e6cc78'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) { const a = i / 150 * 6.2832 + r() * 0.03, u = r() > 0.5; x.strokeStyle = u ? 'rgba(255,244,190,0.55)' : 'rgba(165,120,45,0.42)'; x.lineWidth = 0.8 + r() * 1.4; x.beginPath(); x.moveTo(h + cos(a) * h * 0.12, h + sin(a) * h * 0.12); x.lineTo(h + cos(a) * h * 0.95, h + sin(a) * h * 0.95); x.stroke(); }
  x.strokeStyle = 'rgba(150,105,40,0.75)'; x.lineWidth = 3; x.beginPath(); x.arc(h, h, h * 0.7, 0, 7); x.stroke(); x.strokeStyle = '#6a4027'; x.lineWidth = 15; x.beginPath(); x.arc(h, h, h - 6, 0, 7); x.stroke(); x.fillStyle = '#8a5f28'; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 5 : 14; x.lineTo(h + cos(i * 0.628) * q, h + sin(i * 0.628) * q); } x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (_catRe = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide }));
}
/** Cam thảo bắc: thân đứng, lá kép lông chim lẻ mọc cách, lá chét bầu dục; chùm hoa tím hồng trên cuống dài ở kẽ lá; chùm quả nhọn cong; rễ dài vỏ nâu đỏ nhăn dọc, ruột vàng. */
function camThao(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, don = (geo, mau) => [{ geo: gom([{ geo, mat: { color: new THREE.Color(mau) } }], 0, true), mat: chatChung }], ma = (p, th, k, ng = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, -th).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ng)), V(k, k, k));
  // ── lá (cm): cuống chung cong, các đôi lá chét mọc đối, một lá chét ở ngọn
  const xanh = (mau, sac) => { const m = leafMat(mau, { n: 8, vein: 'rgba(200,225,150,0.3)', rough: 0.4, coat: 0.18, lung: 0.3, trans: 0.24 }); m.color.setRGB(...sac); m.emissive.setRGB(...sac); return m; };
  const laKep = (doi, Lr, k, ang, ph) => { const sp = spine(Lr, ang), r = rng(`la ${ph}`), la = [], q = (t) => { const w = sp(t); return V(0, w.y, -w.r); };
    const chet = (t, e, kk) => { const L = 3.1 * k * kk, W = L * 0.54, g = nhe ? chetNhe(L, W) : petal({ L, W, claw: 0.16, m: 0.44, e: 0.1, er: 0.05, ek: 1.15, ang: [[0, 80], [0.5, 92], [1, 104]], cup: 0.16, crisp: 0.002, wave: 0.05, pleat: 0.004, nu: 15, nv: 6, ph: ph * 20 + t * 9 + e }), a = sp(t).a, o = q(t); if (e) g.rotateZ(-e * (0.1 + r() * 0.16)); g.translate(0, 0, -0.16); g.rotateY(-e * (72 - 24 * t + (r() - 0.5) * 10) * RAD); g.rotateX(PI / 2 - a); g.translate(o.x, o.y, o.z); la.push(g); };
    for (let i = 0; i < doi; i++) { const t = 0.24 + 0.68 * i / (doi - 1), kk = 0.78 + 0.26 * sin(PI * (0.15 + 0.7 * i / (doi - 1))); chet(t, 1, kk); chet(t + 0.012, -1, kk); } chet(1, 0, 1.02);
    const cu = ong([0, 0.33, 0.66, 1].map(q), (t) => 0.085 * (1.15 - 0.55 * t), nhe ? 3 : 16, nhe ? 3 : 7); return { la: merge(la), cu }; };
  if (!nhe) chiTiet(0.55); const LA = [[5, 11.5, 1, [[0, 36], [0.5, 62], [1, 84]]], [6, 14.5, 1, [[0, 42], [0.5, 72], [1, 98]]], [6, 13.5, 0.94, [[0, 28], [0.5, 52], [1, 74]]], [4, 5.6, 0.5, [[0, 24], [0.5, 44], [1, 66]]]].map(([d, L, k, a], i) => { const { la, cu } = laKep(d, L, k, a, i + 1), non = i === 3; return nhe ? [...don(la, ['#3f7d2f', '#38732b', '#478636', '#86b34c'][i]), ...don(cu, '#7f9a4a')] : [{ geo: la, mat: xanh(non ? '#8cbb50' : i === 1 ? '#44853a' : '#4b8e3c', non ? [0.6, 0.8, 0.46] : [0.46, 0.76, 0.4]) }, { geo: cu, mat: tissue({ color: '#86a04e' }) }]; });
  // ── chùm hoa (cm): cuống trần rồi hoa đậu xếp xoắn dày, dưới nở trước, ngọn còn nụ
  const chum = (n, tran, dai) => { const co = [], tr = [], dai2 = [], truc = ong([[0, 0, 0], [0.1, (tran + dai) * 0.5, 0], [0, tran + dai, 0]], (t) => 0.09 * (1.1 - 0.6 * t), nhe ? 3 : 14, nhe ? 3 : 7);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), th = i * 137.5, y = tran + dai * t, k = lerp(1.1, 0.42, t ** 1.5), no = t < 0.68, a = lerp(74, 26, t); const dat = (g, ds) => { g.rotateX((90 - a) * RAD); ds.push(placed(g, th, 0.1, y, k)); };
      if (nhe) { const g = chetNhe(1.7, 0.9); dat(g, co); dai2.push(placed(blob(0.2, 0.2, 0.36, [0, 0, -0.3], 4).rotateX((90 - a) * RAD), th, 0.1, y, k)); continue; }
      dat(tube_(0.24, 0.62), dai2); // đài hình ống
      if (no) { const c = petal({ L: 1.35, W: 0.95, claw: 0.4, m: 0.6, e: 0.6, er: 0.2, ek: 2.2, ang: [[0, 88], [0.45, 74], [1, 28]], cup: -0.18, fold: 0.18, nu: 7, nv: 5, ph: i }); c.translate(0, 0.08, -0.4); dat(c, co); for (const e of [-1, 1]) { const w = petal({ L: 1.15, W: 0.42, claw: 0.35, m: 0.6, e: 0.5, er: 0.2, ek: 2, ang: [[0, 92], [1, 84]], cup: 0.2, nu: 5, nv: 3, ph: i + e }); w.rotateZ(e * 1.15); w.translate(e * 0.13, -0.02, -0.4); dat(w, tr); } }
      else { dat(blob(0.17, 0.19, 0.5, [0, 0, -0.72], 7), co); } }
    const m = (mau) => ({ color: new THREE.Color(mau) }); return nhe ? [{ geo: gom([{ geo: merge(co), mat: m('#e294e2') }, { geo: merge([truc, ...dai2]), mat: m('#7d8c52') }], 0, true), mat: chatChung }] : [{ geo: merge(co), mat: tissue({ tex: { stops: [[0, '#f2dcec'], [0.35, '#d99ad6'], [1, '#b765bd']], veins: 9, vein: 'rgba(130,50,140,0.35)' }, glow: 0.2 }) }, { geo: merge(tr), mat: tissue({ color: '#e6bde2', glow: 0.2 }) }, { geo: merge([truc, ...dai2]), mat: tissue({ color: '#84935a' }) }]; };
  const tube_ = (r, L) => ong([[0, 0, 0], [0, 0.03, -L * 0.5], [0, 0.05, -L]], (t) => r * (0.45 + 0.55 * min(1, t * 2.2)), 5, 7);
  const HOA = [chum(nhe ? 15 : 34, 4.4, 5), chum(nhe ? 12 : 26, 3.4, 3.8)];
  const quaDau = (() => { const L = [], n = nhe ? 7 : 11, tr = ong([[0, 0, 0], [0, 4.2, 0]], 0.1, 3, nhe ? 3 : 7); for (let i = 0; i < n; i++) { const g = ong([[0, 0, 0], [0, 0.1, -0.9], [0, 0.55, -1.9], [0, 1.45, -2.7]], (t) => 0.04 + 0.3 * sin(PI * min(1, t * 0.93 + 0.06)) ** 0.8 * (nhe ? 1 : 1 + 0.12 * sin(t * 34)), nhe ? 4 : 26, nhe ? 4 : 10); g.scale(0.62, 1, 1); L.push(placed(g, i * 137.5, 0.05, 2.5 + 1.7 * i / n, 0.8 + 0.3 * rnd())); } return nhe ? don(merge([tr, ...L]), '#8f7a45') : [{ geo: merge(L), mat: tissue({ color: '#94814a', rough: 0.9, bump: 1.4 }) }, { geo: tr, mat: tissue({ color: '#84935a' }) }]; })();
  chiTiet(1);
  // ── thân (m): mọc từ một cổ rễ, nhiều thân đứng, có cành ngắn mang lá
  const THAN = { color: '#ffffff', rough: 0.7, tex: { stops: [[0, '#8a6a44'], [0.18, '#8d8a50'], [1, '#86a850']], veins: 9, parallel: true, vein: 'rgba(80,70,30,0.2)' } }, X = (th) => V(sin(th), 0, -cos(th));
  const than = (goc, H, huong, xoe, n, chinh) => { const P = [], D = X(huong); for (let i = 0; i <= n; i++) { const t = i / n, zz = (i % 2 ? 1 : -1) * 0.0035 * (i ? 1 : 0) * (chinh ? 1 : 0.6); P.push(goc.clone().add(V(D.x * xoe * t ** 1.4 + D.z * zz, H * t, D.z * xoe * t ** 1.4 - D.x * zz))); }
    const r0 = chinh ? 0.0044 : 0.0021; C.them(ong(chinh ? [goc.clone().add(V(-goc.x * 0.6, -0.03, -goc.z * 0.6)), ...P] : P, (t) => r0 * (1.1 - 0.72 * t), nhe ? n + 1 : n * 5, nhe ? 4 : 9), chinh ? '#86924c' : '#86a850', chinh ? THAN : {});
    const lech = rnd() * 6.283; for (let i = chinh ? 2 : 1; i <= n; i++) { const t = i / n, p = P[i], th = lech + i * 2.4 + (rnd() - 0.5) * 0.4, dinh = i === n; if (dinh) { C.dat(LA[3], ma(p, th, 0.0115, 0)); C.dat(LA[3], ma(p, th + 2.4, 0.0085, 0.3)); C.dat(LA[3], ma(p, th + 4.6, 0.0055, 0.55)); break; }
      const k = (chinh ? 0.72 + 0.42 * sin(PI * (0.12 + 0.72 * t)) : 0.78) * (0.9 + 0.2 * rnd()) * (i === n - 1 ? 0.5 : i === n - 2 ? 0.7 : 1); C.dat(LA[Math.floor(rnd() * 2.99)], ma(p, th, 0.01 * k, (rnd() - 0.45) * 0.25));
      if (!chinh) continue; if (t > 0.42 && (i + (lech > 3 ? 1 : 0)) % 2) C.dat(HOA[t > 0.75 ? 1 : 0], new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, X(th + 0.25).multiplyScalar(0.62).add(UP).normalize()), V(0.01, 0.01, 0.01).multiplyScalar(0.92 + 0.2 * rnd())));
      else if (t > 0.25 && t < 0.5 && rnd() < 0.5) C.dat(quaDau, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, X(th + 0.3).multiplyScalar(0.8).add(UP).normalize()), V(0.01, 0.01, 0.01)));
      if (t > 0.15 && t < 0.72 && i % 3 === 0) than(p, 0.1 + 0.09 * rnd(), th + 0.3, 0.07 + 0.05 * rnd(), 4, false); } };
  [[0, 0, 0.62, 0.4, 0.03], [0.02, 0.012, 0.56, 1.9, 0.16], [-0.02, 0.012, 0.6, 4.4, 0.15], [0.004, -0.02, 0.5, 0.1, 0.17], [-0.006, 0.022, 0.46, 3.2, 0.16]].forEach(([x, z, H, h, xo]) => than(V(x, 0.004, z), H, h, xo, H > 0.55 ? 17 : 14, true));
  // ── rễ: cổ rễ, rễ cái dài, rễ bên và thân ngầm; ba đầu cắt ngang cho thấy ruột vàng
  const VO = { color: '#ffffff', rough: 0.95, bump: 1.6, tex: { stops: [[0, '#5e3521'], [0.5, '#79452b'], [1, '#6a3c26']], veins: 15, parallel: true, vein: 'rgba(35,16,8,0.5)' } }, cat = [];
  const re = (pts, r0, r1, ph, cutt) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg = nhe ? 10 : 70, canh = nhe ? 5 : 30, g = ong(pts, (t) => lerp(r0, r1, t ** 0.8), seg, canh); if (!nhe) nhanDoc(g, seg, canh, r0, ph); C.them(g, '#6f4029', VO); if (cutt) { const d = new THREE.CircleGeometry(r1 * 0.99, nhe ? 6 : 36); d.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), cv.getTangent(1))); const e = cv.getPoint(1); d.translate(e.x, e.y, e.z); cat.push(d); } if (!nhe) reCon(C, (s) => cv.getPointAt(0.15 + 0.8 * s), 9, 0.06, '#8a5a3c', rnd, 0.0007); return cv; };
  C.them(blob(0.027, 0.016, 0.025, [0, -0.006, 0], nhe ? 6 : 26), '#6f4029', VO);
  re([[0, 0, 0], [0.004, -0.12, 0.004], [-0.01, -0.26, 0.012], [0.012, -0.44, 0.05]], 0.0175, 0.0105, 0, true); re([[0.004, -0.02, 0.002], [0.08, -0.05, 0.03], [0.17, -0.062, 0.075], [0.235, -0.075, 0.15]], 0.0115, 0.0085, 2, true); re([[-0.004, -0.05, 0.002], [-0.055, -0.11, 0.025], [-0.12, -0.19, 0.05], [-0.15, -0.29, 0.1]], 0.0115, 0.0078, 4, true); re([[0.002, -0.17, 0.006], [0.05, -0.25, 0.0], [0.085, -0.36, -0.02], [0.09, -0.47, -0.02]], 0.007, 0.0012, 1); re([[-0.002, -0.02, -0.004], [-0.08, -0.05, -0.05], [-0.18, -0.06, -0.08]], 0.008, 0.0015, 5);
  C.dat(nhe ? don(merge(cat), '#e2c566') : [{ geo: merge(cat), mat: matCatRe() }], new THREE.Matrix4()); return C.xong();
}
/** Cải canh lúc ra hoa: lá gốc to có thuỳ đầu tròn, lá thân nhỏ và hẹp dần lên trên; thân phân cành nhiều tầng, đầu mỗi cành một chùm hoa vàng nhỏ, quả non xếp phía dưới hoa. */
function caiCanhCay(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, e = (k) => (rnd() - 0.5) * k, mv = (ds) => [{ geo: gom(ds.map(([geo, m]) => ({ geo, mat: { color: new THREE.Color(m) } })), 0, true), mat: chatChung }], TH = '#8fae6a';
  // lá (cm): gốc, giữa thân, ngọn; gân giữa nổi thành sống trắng nhạt
  const la = (k, L, W, a, m, ph, r) => { chiTiet(nhe ? (k === 'g' ? 0.3 : 0.16) : 0.55); const g = uon(laCai(k, L, W, { ph }), L, a, 0.1), s = uon(ong([[0, 0, 0.3], [0, -r * 0.4, -L * 0.35], [0, -r * 0.1, -L * 0.72]], (t) => r * (1.05 - 0.8 * t), nhe ? 3 : 16, nhe ? 3 : 8), L, a); chiTiet(1); return nhe ? mv([[g, m], [s, '#a9c084']]) : [{ geo: g, mat: laCaiMat(k, m) }, { geo: s, mat: tissue({ color: '#b3c98e', rough: 0.6 }) }]; };
  const GOC = [la('g', 27, 11.5, [[0, 34], [0.35, 52], [0.7, 92], [1, 128]], '#5b8a55', 0, 0.42), la('g', 25, 10.5, [[0, 46], [0.4, 66], [0.75, 100], [1, 122]], '#64935a', 2.2, 0.4), la('g', 24, 10, [[0, 24], [0.4, 40], [0.75, 82], [1, 126]], '#547f4e', 4.1, 0.38)];
  const GIUA = [la('t', 16, 6.4, [[0, 40], [0.4, 62], [1, 118]], '#66965a', 0.7, 0.2), la('t', 15, 5.4, [[0, 52], [0.4, 80], [1, 138]], '#6c9d5c', 3, 0.18)], NGON = [la('n', 7.5, 1.7, [[0, 36], [0.5, 58], [1, 104]], '#76a75f', 1.2, 0.1), la('n', 6.5, 1.35, [[0, 28], [0.5, 42], [1, 70]], '#7eae63', 3.4, 0.08)];
  // chùm hoa: bản rõ lấy từ phòng Phân tích hoa; bản nhẹ là hoa bốn cánh chữ thập, nụ ở đỉnh, quả non toả phía dưới
  const CHUM = nhe ? (() => { const hoa = [], canh = [], qua = [], cu = [], a4 = (s) => { const p = []; for (let i = 0; i < 4; i++) { const t = i * 1.571, A = [cos(t) * s, 0.16 * s, sin(t) * s], w = 0.5; const L = [cos(t - w) * s * 0.62, 0.05, sin(t - w) * s * 0.62], R = [cos(t + w) * s * 0.62, 0.05, sin(t + w) * s * 0.62]; p.push(0, 0, 0, ...R, ...L, ...R, ...A, ...L); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex([...Array(p.length / 3).keys()]); g.computeVertexNormals(); return g; };
    for (let i = 0; i < 16; i++) { const t = i / 15, th = i * 2.39996, y = 6.1 + 2.3 * t, a = lerp(1.2, 0.35, t), d = V(cos(th) * sin(a), cos(a), sin(th) * sin(a)), p = V(0, y, 0).addScaledVector(d, lerp(1.55, 0.9, t)); hoa.push(a4(0.78).applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, d), V(1, 1, 1)))); if (i % 2) cu.push(ong([[0, y, 0], p], 0.05, 1, 3)); }
    canh.push(blob(0.55, 0.45, 0.55, [0, 9.2, 0], 5)); for (let i = 0; i < 8; i++) { const th = i * 2.39996 + 1, y = 0.9 + i * 0.6, q = V(cos(th), 0, sin(th)), p = V(0, y, 0).addScaledVector(q, 1).add(V(0, 0.55, 0)); qua.push(ong([[0, y, 0], p, p.clone().addScaledVector(q, 0.9).add(V(0, lerp(2.5, 1.5, i / 7), 0))], (t) => (t < 0.45 ? 0.05 : 0.11), 3, 3)); }
    return { tpl: mv([[merge(hoa), '#f0cf1c'], [merge(canh), '#c9cf4a'], [merge(qua), '#93b257'], [merge([ong([[0, -0.4, 0], [0, 4, 0], [0, 9, 0]], (t) => 0.14 - 0.06 * t, 2, 4), ...cu]), TH]]), goc: [0, 0, 0] }; })() : layMau('cai-canh:canh', M, { bo: ['la'], nganSach: round(M.tong / 26) });
  const THAN = { color: '#ffffff', rough: 0.62, tex: { stops: [[0, '#a7b884'], [0.3, '#93ad70'], [1, '#8fb35f']], veins: 14, parallel: true, vein: 'rgba(60,90,50,0.22)' } };
  const chum = (q) => C.dat(CHUM.tpl, khung(q.getPoint(1), q.getTangent(1), rnd() * 360, 0.82 + 0.24 * rnd(), CHUM.goc));
  /** Một cành cong vút lên; cap 1 còn đẻ nhánh con. */
  const canh = (p, th, L, r, cap) => { const x = V(sin(th), 0, -cos(th)), xoe = cap === 1 ? 0.3 + 0.13 * rnd() : 0.38 + 0.12 * rnd(), q = new THREE.CatmullRomCurve3([p, p.clone().addScaledVector(x, L * xoe * 0.42).add(V(0, L * 0.27, 0)), p.clone().addScaledVector(x, L * xoe * 0.78).add(V(e(0.02), L * 0.62, e(0.02))), p.clone().addScaledVector(x, L * xoe).add(V(e(0.03), L * 0.95, e(0.03)))]);
    C.them(ong(q.getPoints(10), (t) => lerp(r, 0.00115, t), nhe ? 5 : 26, nhe ? 4 : 10), TH, THAN); chum(q); const n = cap === 1 ? 5 : 2; for (let i = 0; i < n; i++) { const t = 0.2 + 0.68 * (i + 0.3 * rnd()) / n; C.dat((cap === 1 && i < 2 ? GIUA : NGON)[i % 2], khung(q.getPoint(t), q.getTangent(t).lerp(UP, 0.4), (th / RAD) + i * 137.5 + e(40), (cap === 1 && i < 2 ? 0.62 : 0.95) * (0.85 + 0.3 * rnd()))); }
    if (cap === 1) { const m = L > 0.36 ? 2 : 1; for (let i = 0; i < m; i++) { const t = 0.34 + 0.28 * i + 0.1 * rnd(), a = th + (i ? -1 : 1) * (0.9 + 0.7 * rnd()), g = q.getPoint(t); C.dat(NGON[i], khung(g, q.getTangent(t), a / RAD, 1)); canh(g, a, L * (0.44 - 0.1 * i), r * 0.62, 2); } } };
  const H = 1.02, R0 = 0.0068, T = new THREE.CatmullRomCurve3([V(0, -0.02, 0), V(0, 0.01, 0), V(0.012, H * 0.3, -0.006), V(-0.008, H * 0.65, 0.01), V(0.014, H, 0)]), ban = (t) => R0 * lerp(1.2, 0.24, t ** 0.85);
  C.them(ong(T.getPoints(20), ban, nhe ? 9 : 60, nhe ? 6 : 16), TH, THAN); chum(T);
  for (let i = 0; i < 9; i++) { const t = 0.03 + 0.012 * i, k = 0.72 + 0.4 * rnd(); C.dat(GOC[i % 3], khung(T.getPoint(t), UP, i * 137.5 + e(30), k)); } // lá gốc
  for (let i = 0; i < 10; i++) { const t = 0.14 + 0.052 * i; C.dat(i < 4 ? GOC[i % 3] : GIUA[i % 2], khung(T.getPoint(t), UP, i * 137.5 + 200 + e(30), i < 4 ? 0.74 - 0.07 * i : 1.12 - 0.05 * i)); }
  for (let i = 0; i < 10; i++) { const t = 0.12 + 0.76 * i / 9 + e(0.03), th = (i * 137.5 + 40) * RAD + e(0.5), p = T.getPoint(t); if (i > 1) C.dat(i < 5 ? GIUA[i % 2] : NGON[i % 2], khung(p, UP, th / RAD, i < 5 ? 1 - 0.06 * i : 1.15)); canh(p, th, (H * 1.06 - p.y) * (i % 3 === 1 ? 0.56 + 0.14 * rnd() : 0.8 + 0.2 * rnd()), ban(t) * 0.68, 1); }
  reCoc(C, R0 * 1.25, 0.2, '#efe6cc', rnd, [0, 0], nhe ? 3 : 14); return C.xong();
}
/**
 * Lay ơn: khóm gồm nhiều chồi, mỗi chồi mọc từ một giò. Lá hình gươm xếp hai dãy trong một mặt phẳng như nan quạt:
 * phần gốc gấp đôi thành bẹ dẹt ôm nhau, lên trên hai nửa dính liền thành phiến đứng, gân song song, có sống giữa. Trục hoa vươn lên từ giữa quạt lá.
 */
const LAYC = LAY.map(([t, m]) => [t, new THREE.Color(m)]);
const mauLay = (k) => (u, v) => { let i = 1; while (i < LAYC.length - 1 && v > LAYC[i][0]) i++; _m.copy(LAYC[i - 1][1]).lerp(LAYC[i][1], min(1, max(0, (v - LAYC[i - 1][0]) / (LAYC[i][0] - LAYC[i - 1][0])))); return [_m.r * k, _m.g * k, _m.b * k]; };
function layOnCay(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, e = (k) => (rnd() - 0.5) * k, CHOI = c.choi, HOA = layMau('lay-on:canh', M, { bo: ['la'], nganSach: nhe ? 4200 : round(M.tong * 0.8 / CHOI.filter((x) => x[2]).length) }), rh = HOA.goc[3] * 0.01, caoHoa = (HOA.cao - HOA.goc[1]) * 0.01, Y = -0.07;
  const TONG = [['#ffffff', 1], ['#e4f0dc', 0.88], ['#f7ffe4', 1.08]];
  CHOI.forEach(([px, pz, hoa, co, R], i) => {
    const th = e(1.5), S = new THREE.Matrix4().compose(V(px, 0, pz), new THREE.Quaternion().setFromUnitVectors(UP, V(px * 0.9 + e(0.05), 1, pz * 0.9 + e(0.05)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, th)), V(1, 1, 1)), day = Y + R * 0.2, n = hoa ? 7 : 6, d0 = rnd() < 0.5 ? 1 : -1;
    const dat = (o, m) => { const [mau, dam] = TONG[m % 3], g = laGuom(o, nhe ? 6 : 46, nhe ? 4 : 20); if (o.xanh) { const q = g.attributes.uv; for (let k = 0; k < q.count; k++) q.setY(k, 0.2 + 0.8 * q.getY(k)); } C.them(g.applyMatrix4(S), mau, nhe ? { ham: mauLay(dam), k: dam } : laGuomTM(mau)); };
    for (let j = 0; j < n; j++) { const t = j / (n - 1), trong = 1 - 0.55 * t; // lá ngoài thấp và ngả nhiều, lá trong cao và đứng
      dat({ s: j % 2 ? d0 : -d0, L: co * (j ? lerp(0.5, 0.76, Math.sqrt(t)) * (0.93 + 0.14 * rnd()) : 0.26), W: co ** 0.5 * (j ? 0.034 + 0.008 * sin(t * 3) + e(0.004) : 0.02), hs: 0.075 + 0.115 * t, A: j ? lerp(24, 5, t) + e(7) : 9, rs: (0.0085 * trong + 0.0022) * lerp(0.72, 1, co), rz: (0.0062 * trong + 0.0012) * lerp(0.72, 1, co), y0: day, lz: (j - n / 2) * 0.0011, ru: j && rnd() < 0.55 ? 6 + 20 * rnd() * (1 - 0.6 * t) : 2, van: e(34) }, i + j); }
    if (hoa) { const h = hoa - caoHoa, T = [V(0, day, 0), V(0.001, h * 0.4, 0), V(0, h, 0)]; C.them(ong(T, (t) => lerp(0.0054, rh, t), nhe ? 3 : 20, nhe ? 5 : 14).applyMatrix4(S), '#7fa056', nhe ? {} : { color: '#ffffff', rough: 0.55, tex: { stops: [[0, '#d9d6a4'], [0.25, '#86a75b'], [1, '#7f9f56']], veins: 15, parallel: true, vein: 'rgba(60,95,40,0.25)' } });
      [[0.5, 0.27, 1], [0.78, 0.19, -1]].forEach(([y, L, s], j) => dat({ s: s * d0, L, W: 0.022 - 0.005 * j, hs: 0.075, A: 13, rs: 0.0068, rz: 0.0062, y0: h * y, lz: 0, ru: 6, van: e(20), xanh: true }, i + j)); // hai lá thân nhỏ ôm trục hoa
      C.dat(HOA.tpl, S.clone().multiply(khung(V(0, h, 0), UP, -th / RAD * 0.75, 1, HOA.goc))); }
    if (!nhe) gio(C, R, [px, pz], Y, rnd, R > 0.026 ? 4 : R > 0.02 ? 1 : 0);
  }); return C.xong();
}
/** Bạc hà: thân vuông, gốc tía; lá mọc đối, cặp trên chéo chữ thập với cặp dưới; hoa tím nhạt xếp vòng dày quanh các nách lá; thân ngầm bò ngang, mỗi đốt ra rễ và đâm một thân đứng. */
function bacHa(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, e = (k) => (rnd() - 0.5) * k, mv = (ds) => [{ geo: gom(ds.map(([geo, m]) => ({ geo, mat: { color: new THREE.Color(m) } })), 0, true), mat: chatChung }];
  // lá (cm): cuống ngắn rồi phiến ngả dần ra ngoài
  chiTiet(nhe ? 0.12 : 0.55); const cuongMat = nhe ? null : tissue({ color: '#93b35c' });
  const LA = [[5.2, 3.1, [[0, 58], [0.4, 74], [1, 104]], '#458a31', 0.9], [5, 2.8, [[0, 66], [0.4, 88], [1, 122]], '#3d7f2d', 0.9], [4.8, 2.7, [[0, 46], [0.5, 60], [1, 84]], '#4f9638', 0.7], [3.2, 1.8, [[0, 20], [0.5, 34], [1, 62]], '#7fb84c', 0.2]].map(([L, W, a, m, pet], q) => { const x = a[0][1] * RAD, E = [0, pet * cos(x), -pet * sin(x)], g = uon(laBacHa(L, W, { ph: q * 1.9 }), L, a, 0.16).translate(...E), cu = ong([[0, 0, 0], [0, E[1] * 0.5, E[2] * 0.5], [0, E[1] + cos(x) * 0.15, E[2] - sin(x) * 0.15]], 0.07, nhe ? 1 : 6, nhe ? 3 : 7); return nhe ? mv([[g, m], [cu, '#93b35c']]) : [{ geo: g, mat: laBacHaMat(m) }, { geo: cu, mat: cuongMat }]; }); chiTiet(1);
  // vòng hoa (cm), tâm là trục thân: đang nở, đã tàn (chỉ còn đài), còn nụ
  const vong = (kieu) => { const dai = [], trang = [], nhi = [], phan = [], n = nhe ? 20 : kieu === 'nu' ? 34 : 44, R = kieu === 'nu' ? 0.42 : 0.52;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, s = sqrt(1 - y * y), d = V(s * cos(a), y * 0.8 + 0.12, s * sin(a)).normalize(), T = new THREE.Matrix4().compose(V(cos(a) * 0.2 * s, y * 0.3, sin(a) * 0.2 * s).addScaledVector(d, R - 0.3), new THREE.Quaternion().setFromUnitVectors(UP, d), V(1, 1, 1)), no = kieu === 'no' ? rnd() < 0.78 : kieu === 'tan' && rnd() < 0.14, L = 0.26 + 0.05 * rnd();
      if (nhe) { const g = new THREE.ConeGeometry(no ? 0.2 : 0.11, no ? 0.42 : 0.3, 4, 1, true); if (no) g.rotateX(PI); (no ? trang : dai).push(g.translate(0, 0.24, 0).applyMatrix4(T)); continue; }
      dai.push(ong([[0, 0, 0], [0, L * 0.5, 0], [0, L, 0]], (t) => 0.035 + 0.035 * t, 4, 6).applyMatrix4(T)); if (kieu === 'nu' && rnd() < 0.7) trang.push(blob(0.055, 0.08, 0.055, [0, L + 0.03, 0], 6).applyMatrix4(T)); if (!no) continue;
      trang.push(merge([ong([[0, L * 0.7, 0], [0, L + 0.06, 0], [0, L + 0.15, 0]], (t) => 0.045 + 0.03 * t, 3, 6), ...[0, 90, 180, 270].map((th, q) => petal({ L: q ? 0.2 : 0.23, W: q ? 0.13 : 0.18, claw: 0.7, m: 0.5, e: 0.7, er: 0.3, ek: 1.6, ang: [[0, 30], [0.5, 62], [1, 84]], cup: 0.2, nu: 5, nv: 4 }).translate(0, L + 0.13, -0.05).rotateY(-th * RAD))]).applyMatrix4(T));
      for (let q = 0; q < 4; q++) { const b = q * 1.571 + 0.6, r = 0.1 + 0.03 * rnd(), h = L + 0.36 + 0.08 * rnd(); nhi.push(ong([[0, L + 0.1, 0], [cos(b) * r * 0.6, L + 0.26, sin(b) * r * 0.6], [cos(b) * r, h, sin(b) * r]], 0.008, 3, 3).applyMatrix4(T)); phan.push(blob(0.02, 0.026, 0.02, [cos(b) * r, h, sin(b) * r], 4).applyMatrix4(T)); } }
    const mD = kieu === 'tan' ? '#93974f' : '#8aa455', loi = blob(0.3, 0.32, 0.3, [0, 0, 0], nhe ? 6 : 12); if (nhe) return mv([[loi, mD], [merge(dai.length ? dai : [loi]), mD], ...(trang.length ? [[merge(trang), '#c3a5d6']] : [])]);
    return [[[loi, ...dai], tissue({ color: mD, rough: 0.75, glow: 0.06 })], [trang, tissue({ color: kieu === 'nu' ? '#a98bc0' : '#cdb3e0', glow: 0.2, trans: 0.6 })], [nhi, tissue({ color: '#e9dcf0', glow: 0.2 })], [phan, tissue({ color: '#7d5a96', rough: 0.8 })]].filter(([g]) => g.length).map(([g, mat]) => ({ geo: merge(g), mat })); };
  const NO = vong('no'), TAN = vong('tan'), NU = vong('nu');
  const THAN = { color: '#ffffff', rough: 0.6, tex: { stops: [[0, '#7d3f50'], [0.1, '#85505a'], [0.24, '#8a7a4a'], [0.42, '#86a650'], [1, '#97bd5c']], veins: 9, parallel: true, vein: 'rgba(60,70,30,0.2)' } };
  const vuong = (g, r) => { if (nhe) return g; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = 0.2 * r * cos(u.getX(i) * 8 * PI); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); return g; }; // tiết diện vuông, bốn góc tù
  const than = (x, z, H, coHoa, ra) => { // một thân đứng, gốc hơi nằm rồi cong lên
    const q = new THREE.CatmullRomCurve3([V(x - ra.x * 0.022, -0.018, z - ra.z * 0.022), V(x - ra.x * 0.006, -0.002, z - ra.z * 0.006), V(x + ra.x * 0.018, H * 0.2, z + ra.z * 0.018), V(x + ra.x * 0.05 + e(0.014), H * 0.6, z + ra.z * 0.05 + e(0.014)), V(x + ra.x * 0.07 + e(0.02), H, z + ra.z * 0.07 + e(0.02))]), r = 0.00135 + 0.0014 * H, n = round(H / 0.032), a0 = rnd() * 360;
    C.them(vuong(ong(q.getPoints(18), (t) => r * lerp(1.15, 0.42, t), nhe ? 7 : 40, nhe ? 4 : 16), r), '#8ba653', THAN); if (nhe) C.them(ong(q.getPoints(18).slice(0, 5), r * 1.16, 3, 4), '#80505a');
    for (let i = 0; i <= n; i++) { const s = i / n, t = lerp(0.1, 0.995, s ** 0.92), p = q.getPoint(t), T = q.getTangent(t).lerp(UP, 0.35).normalize(), ngon = i >= n - 1, k = ngon ? (i === n ? 0.72 : 1.05) : (s < 0.2 ? 0.7 + 2.2 * s : lerp(1.16, 0.82, (s - 0.2) / 0.8)) * (coHoa ? 1 : 1.08), th = a0 + i * 90;
      for (const d of [0, 180]) { if (s < 0.12 && rnd() < 0.5) continue; C.dat(ngon ? LA[3] : s > 0.72 ? LA[2] : LA[rnd() < 0.55 ? 0 : 1], khung(p, T, th + d + e(18), k * (0.88 + 0.24 * rnd()))); if (!ngon && !coHoa && s > 0.12 && s < 0.7 && rnd() < 0.4) for (const w of [0, 180]) C.dat(LA[3], khung(p.clone().add(V(0, 0.002, 0)), T.clone().add(V(sin((th + d) * RAD) * 0.7, 0, -cos((th + d) * RAD) * 0.7)).normalize(), th + d + 90 + w, 0.42 + 0.3 * rnd())); }
      if (coHoa && s > 0.34 && !ngon) C.dat(s > 0.84 ? NU : s < 0.52 ? TAN : NO, khung(p.clone().add(V(0, 0.002, 0)), T, rnd() * 360, (s > 0.84 ? 1.2 : 1.55) * (0.9 + 0.2 * rnd()))); }
    const p = q.getPoint(1), T = q.getTangent(1).lerp(UP, 0.4).normalize(); [[90, 0.95, 0], [45, 0.62, 0.001], [135, 0.42, 0.002]].forEach(([g, k, y]) => { for (const d of [0, 180]) C.dat(LA[3], khung(p.clone().addScaledVector(T, y - 0.001), g > 90 ? T : T.clone(), a0 + n * 90 + g + d, k)); }); // chùm lá non che kín đầu ngọn
  };
  // thân ngầm nối các gốc, bò sát mặt đất; mỗi gốc một chùm rễ xơ
  const RE = ['#c4a372', '#a98a5c'], N = 17, G = []; for (let i = 0; i < N; i++) { const a = i * 2.39996 + 0.4, R = 0.18 * sqrt((i + 0.3) / N); G.push(V(cos(a) * R + e(0.02), 0, sin(a) * R + e(0.02))); }
  G.forEach((g, i) => { const xa = G[i > 2 ? i - 3 : (i + 1) % 3], ra = g.clone().setLength(1).add(V(e(0.8), 0, e(0.8))), H = (i % 3 === 2 ? 0.2 : 0.32) + 0.12 * rnd(); than(g.x, g.z, H, i % 3 !== 2, ra);
    const b = V(g.x - ra.x * 0.022, -0.018, g.z - ra.z * 0.022), dich = V(xa.x, -0.02, xa.z); C.them(ong([b, b.clone().lerp(dich, 0.35).add(V(e(0.02), -0.007, e(0.02))), b.clone().lerp(dich, 0.7).add(V(e(0.02), -0.004, e(0.02))), dich], (t) => 0.0021 + 0.0003 * sin(t * 25), nhe ? 3 : 26, nhe ? 4 : 9), '#a9767c');
    if (!nhe) { for (let q = 0; q < 11; q++) { const a = rnd() * 6.283, l = 0.05 + 0.055 * rnd(), w = 0.15 + 0.75 * rnd(), o = [0, 0.25, 0.5, 0.75, 1].map((t) => V(b.x + cos(a) * l * w * t + (t ? e(0.009) : 0), b.y - l * t * (1.1 - 0.4 * w), b.z + sin(a) * l * w * t + (t ? e(0.009) : 0))), cv = new THREE.CatmullRomCurve3(o); C.them(ong(o, (t) => 0.0006 * (1.1 - 0.85 * t), 14, 5), RE[q % 2]); reCon(C, (u) => cv.getPoint(0.2 + 0.7 * u), 3, 0.022, RE[1], rnd, 0.0003); } for (const t of [0.35, 0.7]) { const o = b.clone().lerp(dich, t).add(V(0, -0.005, 0)); reCon(C, () => o, 5, 0.045, RE[1], rnd, 0.0006); } } });
  return C.xong();
}

/** Củ gừng già đã đào, đặt trên mặt đất: vỏ nâu vàng, khúc to và cong, ngấn vòng có viền vảy khô bong, nhánh cụt tròn, sẹo nâu. */
function cuGungGia(C, rnd, nhe, cho, nho = 0, quay = 0.25) { // nho > 0: củ chôn dưới đất, chỉ nhô lưng lên chừng đó mét
  const e = (k) => (rnd() - 0.5) * k, gs = [], dua = (g, mau, o) => { gs.push([g, mau, o]); }, cm = (a) => V(a[0] / 100, a[1] / 100, a[2] / 100);
  const VO = (dau) => ({ color: '#ffffff', rough: 0.62, coat: 0.16, bump: 1.2, glow: 0.04, tex: { stops: [[0, '#a67a49'], [0.3, '#bd925f'], [0.78, '#c99f6a'], [0.92, dau ? '#d3b173' : '#c0945f'], [1, dau ? '#e2ce84' : '#b28450']], veins: 0, crepe: true, spots: { n: 90, from: 0, to: 1, color: 'rgba(110,66,32,0.28)', r: 8 } } });
  const khuc = (ds, r, dau = 0) => {
    const q = new THREE.CatmullRomCurve3(ds.map(cm)), L = q.getLength(), lech = rnd() * 6, vong = []; for (let u = 0.16 + 0.08 * rnd(); u < 0.86; u += (0.013 + 0.01 * rnd()) / L) vong.push(u);
    const bac = (t) => { let k = 0; for (const u of vong) { const d = (t - u) * L; if (d < 0 && d > -0.008) k = max(k, 1 + d / 0.008); } return k; }; // mỗi ngấn hơi gờ lên rồi hụt xuống
    const R = (t) => r * (0.9 + 0.14 * sin(PI * min(1, t * 1.05)) + 0.05 * sin(t * 7 + lech) + 0.045 * bac(t)) * (t > 0.76 ? sqrt(max(0.012, 1 - ((t - 0.76) / 0.241) ** 2)) : 1) * (t < 0.1 ? 0.8 + 2 * t : 1);
    const g = ong(q.getPoints(14), R, nhe ? 7 : round(L * 1500) + 20, nhe ? 7 : 34);
    if (!nhe) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 100, y = p.getY(i) * 100, z = p.getZ(i) * 100, h = 0.0013 * (sin(x * 1.3 + z + lech) + 0.8 * sin(y * 1.5 - x * 0.8 + lech) + 0.3 * sin(x * 4 + y * 3.4 + z * 4.7) + 0.12 * sin(x * 11 + y * 9) * sin(z * 10 + y * 7)); p.setXYZ(i, p.getX(i) + n.getX(i) * h, p.getY(i) + n.getY(i) * h, p.getZ(i) + n.getZ(i) * h); } g.computeVertexNormals(); }
    dua(g, nhe ? '#a27847' : '#bd925f', VO(dau)); if (nhe) return q;
    vong.forEach((u) => { // viền vảy khô: dải mỏng mép răng cưa, ôm nghiêng quanh khúc, đứt quãng
      const Q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), q.getTangent(u).add(V(e(0.3), e(0.3), e(0.3))).normalize()), P = q.getPoint(u), a0 = rnd() * 6.28, sp = 3.2 + 2.6 * rnd(), N = 70, pos = [], idx = [];
      for (let i = 0; i <= N; i++) { const a = a0 + sp * i / N, w = 0.0009 * (0.7 + 0.3 * sin(i * 0.31 + lech) + 0.25 * sin(i * 0.83) + 0.18 * rnd()) * min(1, min(i, N - i) / 6), ro = R(u) * 1.0; [[ro * 0.97, -0.0004], [ro * 1.02 + 0.0004, w]].forEach(([h, z]) => { const v = V(cos(a) * h, sin(a) * h, z).applyQuaternion(Q).add(P); pos.push(v.x, v.y, v.z); }); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); v.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); v.setIndex(idx); v.computeVertexNormals(); dua(v, '#c79c63', { rough: 0.9, glow: 0.1 });
    });
    for (let i = 0; i < 2; i++) { const u = 0.25 + 0.5 * rnd(), h = toa(q.getTangent(u), 90, rnd() * 6.28); dua(blob(0.0022 + 0.0012 * rnd(), 0.0009, 0.002, [0, 0, 0], 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, h)).translate(...q.getPoint(u).addScaledVector(h, R(u) * 1.02).toArray()), '#6b4226', { rough: 0.9 }); } // sẹo rễ
    return q;
  };
  khuc([[-0.5, -4.5, 0], [0.3, -1, 0.2], [1.8, 2.6, 0.3], [1.9, 5.8, 0], [-0.4, 8.6, 0.2], [-2.2, 9.6, 0.3]], 0.0215, 1); // khúc chính cong
  khuc([[1.6, 2.5, -0.6], [3.3, 5.6, -1], [2.9, 8, -0.9], [1.2, 9.4, -0.6]], 0.0165);
  khuc([[-0.2, 0.4, 0.3], [-2.2, 2, 0.6], [-3.6, 4, 0.8], [-3.9, 5.3, 0.8]], 0.0128, 1);
  khuc([[-0.6, -1.4, 0.3], [-3.2, -0.6, 0.6], [-5.6, 0.6, 0.7], [-6.4, 1.6, 0.7]], 0.0135, 1);
  khuc([[-1, -2.4, 0.6], [-3, -2.2, 1.2], [-4.6, -1.9, 1.5]], 0.0088);
  khuc([[0.2, -4, 0], [-3, -4.4, 0.3], [-6, -5, 0.2], [-7.8, -5.8, 0]], 0.0178);
  khuc([[0, -3.6, 0], [0.4, -6.6, 0.2], [0, -9.2, 0.2], [-1, -11, 0]], 0.0198);
  khuc([[0.8, -3.4, -0.2], [3.4, -5.6, -0.2], [4.6, -8, 0], [4.4, -9.8, 0.2]], 0.0152, 1);
  khuc([[0.8, -2.8, -0.4], [4, -2.6, -0.6], [7.2, -1.2, -0.6], [9, 1, -0.4]], 0.0185);
  khuc([[1.8, -2.6, 0.4], [3.4, -1.4, 1], [3.9, 0.1, 1.2]], 0.0118);
  khuc([[4.2, -2.4, -0.6], [5, 0.4, -1.4], [4.7, 2.4, -1.8]], 0.0105);
  khuc([[0.6, -1, -0.8], [0.9, -0.6, -3], [1, 0.2, -5]], 0.0135); // khúc sau đỡ củ nghiêng
  const K = new THREE.Matrix4().makeRotationY(quay).multiply(new THREE.Matrix4().makeRotationX(nho ? -1.5 : -0.75)).multiply(new THREE.Matrix4().makeRotationZ(1.2)); let y0 = 9, y1 = -9; gs.forEach(([g]) => { g.applyMatrix4(K); g.computeBoundingBox(); y0 = min(y0, g.boundingBox.min.y); y1 = max(y1, g.boundingBox.max.y); }); if (nho) y0 = y1 - nho;
  const hop = new THREE.Box3(); gs.forEach(([g, mau, o]) => { C.them(g.translate(cho.x, cho.y - y0 - 0.003, cho.z), mau, o); g.computeBoundingBox(); hop.union(g.boundingBox); }); return hop;
}

/** Gừng: thân rễ phân nhánh như bàn tay, mập, có ngấn vòng; mỗi đầu ngón là một thân giả, một mầm hồng hay một mắt; lá hẹp xếp hai dãy, đầu lá rủ; cụm hoa mọc riêng từ thân rễ. */
function gung(M, c, id) {
  const C = new Cay(M), rnd = rng(id), nhe = M.nhe, e = (k) => (rnd() - 0.5) * k, DA = '#dcbf74', HONG = '#e6a49c', TRANG = '#f2e6c4';
  chiTiet(nhe ? 0.12 : 0.6);
  const LA = [[23, 2.7, [[0, 38], [0.4, 60], [1, 116]], '#3f7a2e'], [24, 2.8, [[0, 46], [0.4, 72], [1, 132]], '#386f2b'], [21, 2.5, [[0, 32], [0.4, 48], [1, 88]], '#478233'], [15, 1.8, [[0, 14], [0.5, 26], [1, 58]], '#6da043']].map(([L, W, a, m], i) => { const g = uon(laGung(L, W, { ph: i * 1.7 }), L, a, 0.22); return [nhe ? { geo: gom([{ geo: g, mat: { color: new THREE.Color(m) } }], 0, true), mat: chatChung } : { geo: g, mat: laGungMat(m) }]; }); chiTiet(1);
  const TH = { color: '#ffffff', rough: 0.55, coat: 0.15, tex: { stops: [[0, '#e6a095'], [0.03, '#e9b3a2'], [0.075, '#cfd196'], [0.13, '#8db35a'], [0.4, '#6fa045'], [1, '#6a9c40']], veins: 22, parallel: true, vein: 'rgba(50,90,30,0.22)' } };
  const thanLa = (p, ra, H, r) => { // thân giả do bẹ lá cuộn; lá đính hai dãy đối nhau
    const q = new THREE.CatmullRomCurve3([p.clone().addScaledVector(UP, -0.006), p.clone().add(V(ra.x * 0.012, 0.05, ra.z * 0.012)), p.clone().add(V(ra.x * 0.06 + e(0.012), H * 0.45, ra.z * 0.06 + e(0.012))), p.clone().add(V(ra.x * 0.16 + e(0.03), H, ra.z * 0.16 + e(0.03)))]), n = round(H / 0.047), t0 = 0.3 + 0.06 * rnd(), a0 = rnd() * 6.283;
    const nac = (t) => { const k = (t - t0) / (1 - t0) * n; return k < 0 ? Math.floor(t / 0.075) + 1 - t / 0.075 : 1 - (k % 1); }; C.them(ong(q.getPoints(16), (t) => r * lerp(1.25, 0.34, t ** 0.8) * (1 + 0.55 * Math.exp(-t * H / 0.018)) * (nhe ? 1 : 1 + 0.07 * max(0, min(1, nac(t)))), nhe ? 7 : 120, nhe ? 5 : 12), '#6fa045', TH);
    if (nhe) C.them(ong([p, p.clone().add(V(ra.x * 0.01, 0.045, ra.z * 0.01))], (t) => r * lerp(1.9, 1.3, t), 2, 6), HONG);
    for (let i = 0; i < n; i++) { const s = (i + 0.4) / n, t = lerp(t0, 0.985, s), k = s > 0.9 ? 0.95 : lerp(0.5, 1.1, sin(PI * min(1, 0.14 + s * 0.75))) * (0.9 + 0.2 * rnd()); C.dat(LA[s > 0.9 ? 3 : Math.floor(rnd() * 3)], khung(q.getPoint(t), q.getTangent(t).lerp(UP, 0.4), (a0 / RAD) + (i % 2) * 180 + e(26), k)); }
    C.dat(LA[3], khung(q.getPoint(0.99), q.getTangent(1), a0 / RAD, 0.8));
  };
  const mam = (p, d, l, r) => C.them(ong([p, p.clone().addScaledVector(d, l * 0.5), p.clone().addScaledVector(d, l)], (t) => r * (1 - t) ** 0.6 * (1 + 0.25 * Math.exp(-t * 9)) + 0.0003, nhe ? 4 : 16, nhe ? 5 : 12), HONG, { color: '#ffffff', rough: 0.5, tex: { stops: [[0, '#eec1ae'], [0.35, '#e79f9c'], [0.7, '#efc9a8'], [1, '#d8d98c']], veins: 9, parallel: true, vein: 'rgba(190,90,90,0.18)' } });
  const ngon = (ds, r, dau = '', sau = 3) => { // một nhánh thân rễ đi qua các điểm ds: mập, to nhỏ không đều, ngấn vòng là vết bẹ lá cũ, đầu tròn
    const q = new THREE.CatmullRomCurve3(new THREE.CatmullRomCurve3(ds).getSpacedPoints(12)), L = q.getLength(), lech = rnd() * 6, f = 5 + 4 * rnd(), vong = []; for (let u = 0.1 + 0.08 * rnd(); u < 0.8; u += (0.008 + 0.009 * rnd()) / L) vong.push(u);
    const R = (t) => r * (0.96 + 0.15 * sin(t * f + lech) + 0.05 * sin(t * 17 + lech * 2) - 0.1 * vong.reduce((s, u) => max(s, Math.exp(-(((t - u) * L / 0.0011) ** 2))), 0)) * (t > 0.84 ? sqrt(max(0.02, 1 - ((t - 0.84) / 0.162) ** 2)) : 1);
    const g = ong(q.getPoints(24), R, nhe ? 8 : round(L * 1100), nhe ? 6 : 24); if (!nhe) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 100, y = p.getY(i) * 100, z = p.getZ(i) * 100, h = 0.0011 * (sin(x * 2.1 + z * 1.3 + lech) + sin(y * 2.4 - x * 1.1) * 0.8 + 0.35 * sin(x * 5 + y * 4.3 + z * 5.6)); p.setXYZ(i, p.getX(i) + n.getX(i) * h, p.getY(i) + n.getY(i) * h, p.getZ(i) + n.getZ(i) * h); } g.computeVertexNormals(); }
    C.them(g, DA, { color: '#ffffff', rough: 0.68, coat: 0.12, bump: 1.1, glow: 0.05, tex: { stops: [[0, '#cba65a'], [0.4, '#e3c472'], [0.84, '#efd68a'], [0.94, dau ? '#f0d3a8' : '#f1dc9c'], [1, dau ? '#e9b3a4' : '#f4e6ba']], veins: 0, crepe: true, spots: { n: 160, from: 0, to: 0.8, color: 'rgba(140,96,48,0.22)', r: 9 } } });
    if (!nhe) vong.forEach((u) => { const v = new THREE.TorusGeometry(R(u) * 1.05, 0.0004 + 0.0004 * rnd(), 4, 30, 3.6 + 2.6 * rnd()); v.rotateZ(rnd() * 6.28); v.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), q.getTangent(u).add(V(e(0.12), e(0.12), e(0.12))).normalize())); const p = q.getPoint(u); v.translate(p.x, p.y, p.z); C.them(v, '#a07a45'); });
    if (sau) for (let i = 0; i < (nhe ? min(1, sau) : sau); i++) { const u = 0.22 + 0.6 * rnd(), p = q.getPoint(u), h = toa(q.getTangent(u), 62 + 20 * rnd(), rnd() * 6.28), l = r * (1.25 + 1.1 * rnd()), rn = r * (0.34 + 0.32 * rnd()); C.them(ong([p, p.clone().addScaledVector(h, l * 0.6), p.clone().addScaledVector(h, l)], (w) => rn * (1 - 0.25 * w) * (w > 0.7 ? sqrt(max(0.02, 1 - ((w - 0.7) / 0.302) ** 2)) : 1), nhe ? 4 : 16, nhe ? 5 : 16), DA, { color: '#ffffff', rough: 0.6, tex: { stops: [[0, '#dfc47c'], [0.7, '#e8d08c'], [0.9, '#efdca4'], [1, i ? '#f2e3b8' : '#ecc0a8']], veins: 0 } }); } // nhánh cụt, mắt mầm trắng hồng
    return q; };
  // Xếp theo ảnh khóm gừng nhổ lên: [điểm (cm), bán kính (cm), đầu nhánh: thân / mầm / cụt, số nhánh con, số thân]
  const NHANH = [
    [[[-4, -10.8, 0], [0, -11.7, 0.3], [4, -10.4, 0]], 2.15, '', 1],
    [[[-2, -10.6, 0.6], [-6.5, -9.3, 1.6], [-10.2, -7.2, 1.8], [-12.4, -4.4, 1], [-14.5, -2.8, 0.6], [-14.7, -0.9, 0.6]], 1.85, 'mam', 3],
    [[[-8.6, -8, 1.2], [-9.8, -5.4, -0.6], [-9, -2.8, -1.4], [-10.2, -1, -1.6]], 1.55, 'mam', 2],
    [[[-5.6, -9.4, 1.4], [-6.5, -7, 0.4], [-5.6, -4.4, -0.4]], 1.65, 'than', 1],
    [[[-3, -10.6, -0.4], [-7.4, -11.5, -0.6], [-11.4, -11.1, 0.4], [-13.7, -9.3, 0.8]], 1.6, '', 4],
    [[[-6, -11.2, 0], [-8.2, -13.1, 0.8], [-10, -13.7, 1]], 1.25, '', 1],
    [[[-1, -10.8, 1.4], [-3.4, -9.6, 3.4], [-3.1, -7.4, 4.6], [-1.8, -5.6, 4.8]], 2.1, 'than', 2, 2],
    [[[-3, -8.9, 3.6], [-5.7, -8.3, 5], [-7.2, -6.6, 5.2]], 1.2, '', 1],
    [[[0.5, -11, 0.4], [1.5, -9, 0.6], [1.3, -7.4, 0.4]], 1.65, 'than', 0],
    [[[2.6, -10.4, 0.8], [5.5, -9.3, 2.2], [6, -7, 2.8], [5, -5.1, 2.6]], 2.15, 'than', 3, 2],
    [[[5, -9, 0.6], [8.4, -7.4, -0.4], [9, -4.6, -1], [7.7, -2.2, -1], [8.3, -0.2, -1]], 1.75, 'than', 3],
    [[[6.4, -8.6, 1.8], [10.2, -8.2, 2.8], [12.6, -6, 2.4], [12.1, -3.8, 2]], 1.55, 'mam', 1],
    [[[9.6, -7.9, 2.2], [13.4, -7.8, 1], [15.5, -6, 0.4], [15.2, -3.4, 0.4]], 1.3, 'mam', 2],
    [[[3, -11, 1], [6.4, -12, 2.4], [9.4, -11.3, 3]], 1.3, '', 3],
    [[[-0.6, -10.8, -1], [-2.4, -9.4, -3.6], [-1.4, -7, -5.2], [-2.1, -4.4, -5.4]], 1.75, 'than', 2, 2],
    [[[2, -10.6, -1], [4.8, -9.8, -3.8], [6.5, -7.8, -5.8], [5.6, -5.8, -6.4]], 1.45, 'than', 2],
    [[[-4.6, -10.4, -1], [-7.4, -9.6, -4], [-10, -7.6, -4.8], [-9.5, -4.8, -5]], 1.25, 'mam', 1],
  ];
  const khom = (x, z, quay) => {
    const Q = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(quay)), G = V(0.012, -0.12, 0).applyMatrix4(Q); let pHoa = G;
    NHANH.forEach(([ds, r, dau, sau, so = 1]) => { const p = ds.map(([a, b, d], i) => V(a / 100 + (i ? e(0.007) : 0), b / 100, d / 100 + (i ? e(0.007) : 0)).applyMatrix4(Q)), q = ngon(p, r / 100, dau, sau), D = q.getPoint(0.965), xa = V(D.x - x, 0, D.z - z).multiplyScalar(8);
      if (dau === 'mam') mam(D, V(xa.x * 0.16 + e(0.2), 1, xa.z * 0.16 + e(0.2)).normalize(), max(0.04, 0.032 - D.y) * (0.75 + 0.6 * rnd()), 0.0068 + 0.0026 * rnd());
      if (dau === 'than') for (let i = 0; i < so; i++) { const P = i ? q.getPoint(0.72).add(V(0, r * 0.006, 0)) : D; thanLa(P, xa.clone().add(V(e(0.6), 0, e(0.6))), (i ? 0.72 : 0.86) * (0.92 + 0.24 * rnd()) * c.H, 0.0072 * (0.85 + 0.3 * rnd())); if (i) mam(q.getPoint(0.5).add(V(0, r * 0.007, 0)), V(e(0.5), 1, e(0.5)).normalize(), 0.03 + 0.03 * rnd(), 0.006); pHoa = D; } });
    for (let i = 0; i < 8; i++) { const a = i * 0.8 + e(0.4), l = 0.09 + 0.06 * rnd(), q = di(G.clone().add(V(cos(a) * 0.016, -0.01, sin(a) * 0.016)), V(cos(a) * 0.55, -1, sin(a) * 0.55), l, 5, 0.18, 0.04); C.them(ong(q.getPoints(7), (t) => 0.0021 * (1 - 0.75 * t), nhe ? 5 : 14, nhe ? 4 : 7), '#b98b55'); if (!nhe) reCon(C, (t) => q.getPoint(0.15 + 0.8 * t), 6, 0.04, '#a87a48', rnd, 0.0006); }
    return pHoa;
  };
  const di = DI(rnd); const pHoa = khom(0, 0, 0); if (nhe) khom(0.42, 0.06, 2.3);
  { // cụm hoa: cán riêng không lá, bông hình nón, lá bắc lợp nhau, một hoa vàng môi tím
    const p = pHoa, t = V(p.x + 0.05, 0.19, p.z + 0.12); C.them(ong([p, V(p.x + 0.015, 0.04, p.z + 0.05), t], (u) => 0.0036 + 0.0008 * sin(u * 40), nhe ? 5 : 30, nhe ? 5 : 10), '#8fae5c'); chiTiet(nhe ? 0.12 : 0.8);
    const bac = petal({ L: 2.5, W: 2.1, claw: 0.6, m: 0.5, e: 0.2, er: 0.1, ek: 1, cup: 0.6, ang: [[0, 40], [0.4, 12], [1, -16]], nu: 14, nv: 10 }), canh = petal({ L: 2.4, W: 0.8, claw: 0.4, m: 0.5, e: 0.1, er: 0.05, ek: 1, cup: 0.3, ang: [[0, 30], [1, 95]], nu: 12, nv: 8 }), moi = petal({ L: 2, W: 1.5, claw: 0.4, m: 0.6, e: 0.2, er: 0.1, ek: 1, cup: 0.2, ang: [[0, 40], [1, 120]], nu: 12, nv: 8 }); chiTiet(1);
    for (let i = 0; i < 20; i++) { const s = i / 19, g = bac.clone().scale(1 - 0.45 * s, 1 - 0.35 * s, 1 - 0.45 * s).translate(0, 0, -0.75 * sin(PI * (0.25 + 0.65 * s))).rotateY(-i * 137.5 * RAD).translate(0, 4.6 * s, 0).scale(0.01, 0.01, 0.01).translate(t.x, t.y - 0.004, t.z); C.them(g, i % 3 ? '#9dbb62' : '#b6c873', { rough: 0.5 }); }
    const h = V(t.x + 0.012, t.y + 0.034, t.z + 0.014); [20, 140, 260].forEach((a) => C.them(canh.clone().rotateY(-a * RAD).scale(0.01, 0.01, 0.01).translate(h.x, h.y, h.z), '#ead98a')); C.them(moi.clone().rotateY(-140 * RAD).scale(0.01, 0.01, 0.01).translate(h.x, h.y + 0.002, h.z), '#6e2f52');
  }
  if (nhe) { cuGungGia(C, rnd, nhe, V(0.02, 0, 0.05), 0.024, 0.5); cuGungGia(C, rnd, nhe, V(0.44, 0, 0.1), 0.02, 2.4); return C.xong(); } // trong vườn: lưng củ già hé khỏi đất ở gốc khóm
  const D = new Cay(M), hop = cuGungGia(D, rnd, nhe, V(0.27, 0, 0.13)), g = C.xong(), cu = D.xong(); cu.userData.xemRieng = { ten: 'Củ già', hop, g: cu }; g.add(cu); return g; // trang vườn thêm một nút nhìn cận
}

// ── 28 loài ────────────────────────────────────────────────────────────────
const V_NAU = '#c9ab7a';
const CAY = {
  // luống nắng
  'ca-doc-duoc': [caDocDuoc, { H: 1.08 }],
  'tieu-hoi': [thao, { mau: 'tieu-hoi:cum', bo: (M) => (M.nhe ? ['la'] : []), gocMau: [0.2, -9, 0, 0.19], H: 1.45, n: 7, nRo: 5, R: 0.38, chia: 0.3, thap: 0.72, k: 1.25, mauThan: '#6f9a4a', ns: 3000, to: 2.6, la: { kieu: 'sole', buoc: 0.1, tu: 0.03, k0: 3, k1: 1.3, nhe: () => laSoi(8) }, re: (C, r, [g], rnd) => reCoc(C, r * 1.1, 0.3, '#ded0a6', rnd, g, 10) }],
  'ich-mau': [thao, { mau: 'ich-mau:canh', H: 0.95, n: 6, nRo: 4, R: 0.24, chia: 0.06, thap: 0.7, mauThan: '#8a8f66', ns: 3600, to: 1.35, la: { kieu: 'doi', buoc: 0.056, tu: 0.06, k0: 1.55, k1: 1.2, ns: 150 }, re: (C, r, [g], rnd) => reCoc(C, r, 0.22, V_NAU, rnd, g, 16) }],
  'bach-hop': [thao, { mau: 'bach-hop:canh', H: 1.1, n: 3, R: 0.05, rb: 0.26, thap: 0.8, mauThan: '#5f8044', ns: 3600, to: 1.2, la: { kieu: 'sole', buoc: 0.024, tu: 0.1, k0: 0.8, k1: 1 }, re: (C, r, G, rnd) => G.forEach((g) => hanh(C, r, g, rnd)) }],
  'dai-mach': [thao, { mau: 'dai-mach:canh', mauNu: 'dai-mach:canh-cui', nuBuoc: 2, H: 0.95, n: 20, nRo: 14, R: 0.17, rb: 0.03, thap: 0.76, mauThan: '#86a566', ns: 700, to: 1.1, la: { kieu: 'hai-day', buoc: 0.12, tu: 0.07, k0: 1.3, k1: 1.1 }, re: (C, r, G, rnd) => { // các dảnh chụm gốc trong bẹ khô, rễ xơ mảnh rối, dính đất
    C.them(blob(0.026, 0.01, 0.026, [0, -0.014, 0], 14), '#9c8660'); G.forEach(([x, z]) => { C.them(ong([[x * 0.8, -0.02, z * 0.8], [x, 0.01, z], [x, 0.055, z]], (t) => 0.0042 - 0.0011 * t, 5, 7), '#d6cc9c');
      for (let i = 0; i < (C.M.nhe ? 1 : 7); i++) { const a = rnd() * 6.283, l = 0.07 + 0.09 * rnd(), w = () => (rnd() - 0.5) * 0.022, e = 0.25 + 0.75 * rnd(), q = [0, 0.25, 0.5, 0.75, 1].map((t) => V(x * 0.8 + cos(a) * l * e * t + (t ? w() : 0), -0.012 - l * t * (1.15 - 0.3 * e) + (t ? w() * 0.5 : 0), z * 0.8 + sin(a) * l * e * t + (t ? w() : 0))), m = ['#a48c62', '#8a7048', '#b9a47c'][i % 3]; C.them(ong(q, (t) => 0.00095 * (1.1 - 0.8 * t), 14, 5), m); if (!C.M.nhe) { const cu = new THREE.CatmullRomCurve3(q); reCon(C, (u) => cu.getPoint(0.2 + 0.75 * u), 4, 0.03, m, rnd, 0.0004); } } }); } }],
  'lay-on': [layOnCay, { choi: [[0.005, 0.015, 1.06, 1, 0.031], [-0.105, 0.02, 0.95, 0.94, 0.027], [0.108, -0.02, 1, 0.97, 0.029], [0.062, 0.095, 0, 0.74, 0.02], [-0.045, -0.095, 0, 0.88, 0.024], [-0.052, 0.115, 0, 0.6, 0.017]] }], // [x, z, cao trục hoa (0: chưa ra hoa), cỡ lá, bán kính giò]
  'cuc-hoa-vang': [thao, { mau: 'cuc-hoa-vang:canh', mauNu: 'cuc-hoa-vang:canh-nu', H: 0.46, n: 14, nRo: 14, R: 0.24, chia: 0.1, thap: 0.42, mauThan: '#6f7f48', ns: 2600, to: 1.6, la: { kieu: 'sole', buoc: 0.026, tu: 0.03, k0: 1.1, k1: 1.05 }, re: (C, r, [g], rnd) => { reCoc(C, r, 0.18, V_NAU, rnd, g, 8); reChum(C, r * 0.9, 0.2, V_NAU, rnd, g, 22); } }],
  'cai-canh': [caiCanhCay, {}],
  // đất cát khô
  'cam-thao': [camThao, {}],
  'dua-can': [thao, { mau: 'dua-can:canh', H: 0.42, n: 9, nRo: 6, R: 0.17, chia: 0.07, thap: 0.66, mauThan: '#8a8c5a', ns: 2200, to: 1.6, la: { kieu: 'doi', buoc: 0.028, tu: 0.06, k0: 1, k1: 1.05 }, re: (C, r, [g], rnd) => reCoc(C, r, 0.2, '#cbb383', rnd, g, 12) }],
  // ao và bờ ao
  sen: [sen, { nuoc: 0.42 }],
  'diep-ca': [diepCa, {}],
  'bac-ha': [bacHa, {}],
  // dưới bóng râm
  'nhan-sam': [nhanSam, {}],
  'ban-ha-nam': [banHa, {}],
  gung: [gung, { H: 1 }],
  rieng: [thao, { mau: 'rieng:canh', H: 1.25, n: 8, nRo: 5, R: 0.12, rb: 0.24, thap: 0.7, k: 1.3, mauThan: '#6b9440', ns: 2600, to: 1.35, la: { kieu: 'hai-day', buoc: 0.075, tu: 0.22, k0: 1, k1: 1.15 }, re: (C, r, G, rnd) => { G.forEach(([x, z]) => C.them(ong([[x, 0.01, z], [x, -0.04, z]], r, 3, 9), '#a8714f')); thanRe(C, G, 0.0125, '#a4593a', '#d9b28c', rnd); } }],
  'ca-phe': [caPhe, { H: 2.2 }],
  // giàn leo
  'dau-van-trang': [leoNgang, { mau: [['dau-van-trang:canh', 0.65], ['dau-van-trang:canh-qua', 0.35]], doan: 3, k: 1.05, hang: 9, r: 0.0035, mauThan: '#7b8550', mauRe: V_NAU }],
  'muop-dang': [gianMuop, {}],
  'ha-thu-o': [leoQuan, { mau: 'ha-thu-o:canh', r: 0.0028, k: 1.3, cao: 7, mauThan: '#8a5a44', re: (C, r, rnd) => { C.them(ong([[0, 0.015, 0], [0, -0.03, 0]], r * 1.4, 4, 9), '#7a4a34'); const O = [0, -0.018, 0]; reCu(C, [O, [0.03, -0.1, 0.02], [0.07, -0.2, 0.03], [0.06, -0.36, 0.01]], r * 1.2, [[0.42, 0.028, 0.13]], '#7d4630'); reCu(C, [O, [-0.05, -0.08, 0.03], [-0.13, -0.17, 0.05], [-0.2, -0.33, 0.04]], r * 1.1, [[0.4, 0.022, 0.1], [0.68, 0.016, 0.07]], '#84503a'); reCu(C, [O, [0.01, -0.1, -0.05], [0, -0.22, -0.11], [0.02, -0.38, -0.12]], r, [[0.55, 0.019, 0.1]], '#7d4630'); reCon(C, () => V((rnd() - 0.5) * 0.004, -0.024, (rnd() - 0.5) * 0.004), 16, 0.16, '#8f6246', rnd, 0.001); } }],
  'cu-mai': [leoQuan, { mau: 'cu-mai:canh', r: 0.0026, k: 1, cao: 8, mauThan: '#7f8a4c', re: (C, r, rnd) => { C.them(ong([[0, 0.015, 0], [0, -0.03, 0]], r * 1.4, 4, 9), '#94805a'); const c = [[0, -0.018, 0], [0.012, -0.16, 0.008], [-0.006, -0.36, 0], [0.004, -0.62, 0.006]]; C.them(ong(c, (t) => 0.004 + 0.021 * Math.pow(t, 1.4) * (t > 0.93 ? sqrt(max(0, 1 - ((t - 0.93) / 0.07) ** 2)) : 1), 44, 16), '#b79a6c', { rough: 0.95, bump: 1.2 }); const q = new THREE.CatmullRomCurve3(c.map((p) => V(...p))); reCon(C, (s) => q.getPoint(0.05 + 0.75 * s), 44, 0.07, '#c4a878', rnd, 0.0008); reCon(C, () => V(0, -0.02, 0), 14, 0.2, '#b79a6c', rnd, 0.0012); } }],
  // cây gỗ, cây bụi
  'dam-but': [goCong, { H: 2.35, r: 0.05, goc: 0.72, thanH: 0.42, nhieu: [[0.3, 1, 1, 3], [1.75, 0.8, 0.9, 3], [2.9, 0.95, 1.06, 3], [4.2, 0.72, 0.86, 2], [5.3, 0.85, 1.1, 3]], R: 1.42, vuot: 26, k: 0.85, nghieng: 0.17, day: 6, cum: 3, ngong: 0.12, vo: ['rgba(22,15,10,0.5)', '#4d3f33', '#74634f'], diaY: 'rgba(168,170,142,0.3)', mauCanh: '#76694f', mauNon: '#7d8f4c', hoa: [['dam-but:canh', 46, 1500]], la: ['dam-but:canh', 300, { bo: ['hoa', 'nu', 'cuong'] }], reDai: 0.55 }],
  buoi: [buoi, { r: 0.115 }],
  dao: [goCong, { H: 2.9, r: 0.062, goc: 0.6, thanH: 0.24, cai: 9, R: 1.55, k: 1.45, nghieng: 0.3, day: 6, cum: 5, vo: ['rgba(30,18,14,0.45)', '#56423a', '#6e574c'], mauCanh: '#6d4637', hoa: [], la: ['dao:canh', 260], reDai: 0.62 }],
  'dau-tam': [goCong, { H: 2.7, r: 0.054, goc: 0.5, thanH: 0.24, cai: 9, R: 1.25, k: 1.1, nghieng: 0.28, day: 5, cum: 3, ngong: 0.3, vo: ['rgba(60,48,34,0.4)', '#85775f', '#998a71'], mauCanh: '#7a6a50', hoa: [], la: ['dau-tam:canh-qua', 460], reDai: 0.56 }],
  'long-nao': [longNao, { r: 0.17, k: 2.1, reDai: 1.7 }],
  cau: [cau, { H: 7.2 }],
};
export const LOAI = Object.keys(CAY);
const MUC_NHE = { nhe: true, ct: 0.1, kho: new Map() };
/** Dựng một cây. ro: mức rõ để xem riêng (tong: ngân sách tam giác). → { g, top, depth, rong } (mét; mặt đất ở y = 0). */
export function dungCay(id, { ro = false, tong = 700000, thua = 1 } = {}) {
  const [f, c] = CAY[id], M = ro ? { nhe: false, ct: 0.34, kho: new Map(), tong } : Object.assign(MUC_NHE, { thua }); let g; vanNhe(!ro);
  try { g = f(M, c, id); } finally { chiTiet(1); vanNhe(false); if (!ro) { M.kho.clear(); } }
  g.updateMatrixWorld(true); const phu = g.children.find((o) => o.userData.xemRieng); if (phu) g.remove(phu); const b = new THREE.Box3().setFromObject(g); if (phu) g.add(phu); /* vật để xem riêng không tính vào cỡ cây */ return { g, top: b.max.y, depth: -b.min.y, rong: max(b.max.x, -b.min.x, b.max.z, -b.min.z), hop: b };
}
/** Lưới thưa hơn cho cây đứng xa: gộp các đỉnh cùng ô `o` mét và cùng hướng mặt. Dùng lại đỉnh cũ nên không tốn thêm bộ nhớ. */
export function gomLuoi(geo, o) {
  if (geo.groups.length > 1 || !geo.attributes.normal) return geo; const p = geo.attributes.position, n = geo.attributes.normal, N = p.count, ve = new Uint32Array(N), kho = new Map(); geo.computeBoundingBox(); const b = geo.boundingBox.min; { const k = geo.boundingBox.max.clone().sub(b).toArray().sort((x, y) => y - x); o = min(o, k[0] / 4, k[1] / 2.2); } // cánh hoa, lá nhỏ vẫn giữ đủ bề ngang
  for (let i = 0; i < N; i++) { const k = (((p.getX(i) - b.x) / o + 0.5) | 0) + (((p.getY(i) - b.y) / o + 0.5) | 0) * 2048 + (((p.getZ(i) - b.z) / o + 0.5) | 0) * 4194304 + ((n.getX(i) > 0 ? 1 : 0) + (n.getY(i) > 0 ? 2 : 0) + (n.getZ(i) > 0 ? 4 : 0)) * 8589934592, j = kho.get(k); if (j === undefined) { kho.set(k, i); ve[i] = i; } else ve[i] = j; }
  const cu = geo.index, m = cu ? cu.count : N, moi = []; for (let i = 0; i < m; i += 3) { const x = ve[cu ? cu.getX(i) : i], y = ve[cu ? cu.getX(i + 1) : i + 1], z = ve[cu ? cu.getX(i + 2) : i + 2]; if (x !== y && y !== z && x !== z) moi.push(x, y, z); }
  if (moi.length > m * 0.9) return geo; const g = new THREE.BufferGeometry(); for (const t in geo.attributes) g.setAttribute(t, geo.attributes[t]); g.setIndex(moi); return g;
}
/** Cỡ ô tính theo mét thật: lá, hoa lặp lại thì mẫu gốc nhỏ to tuỳ loại nên phải chia cho độ phóng trung bình của chúng. */
export function luoiXa(m, o) {
  if (!o) return m.geometry;
  if (!m.isInstancedMesh) return gomLuoi(m.geometry, o); let t = 0; const n = min(m.count, 40), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { m.getMatrixAt(i, nhanCay.t); v.setFromMatrixScale(nhanCay.t); t += max(v.x, v.y, v.z); } return gomLuoi(m.geometry, o / (t / n || 1));
}
/** Trồng thêm nhiều cây cùng loài trong một lệnh vẽ. ds: ma trận đặt từng cây; o: cỡ ô gộp lưới (m). */
export function nhanCay(goc, ds, o) {
  const g = new THREE.Group(), nguoc = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), c = new THREE.Color(); goc.updateMatrixWorld(true); nguoc.copy(goc.matrixWorld).invert();
  goc.traverse((m) => { if (!m.isMesh || !m.visible) return; const k = m.isInstancedMesh ? m.count : 1, I = new THREE.InstancedMesh(luoiXa(m, o), m.material, k * ds.length); A.multiplyMatrices(nguoc, m.matrixWorld); let i = 0;
    for (const d of ds) for (let j = 0; j < k; j++) { B.multiplyMatrices(d, A); if (m.isInstancedMesh) { m.getMatrixAt(j, nhanCay.t); B.multiply(nhanCay.t); if (m.instanceColor) { m.getColorAt(j, c); I.setColorAt(i, c); } } I.setMatrixAt(i++, B); }
    I.castShadow = m.castShadow; I.receiveShadow = m.receiveShadow; I.renderOrder = m.renderOrder; I.raycast = () => {}; I.computeBoundingSphere(); I.userData = { k, n: ds.length }; g.add(I); }); return g;
}
nhanCay.t = new THREE.Matrix4();
/** Bỏ vân của mẫu đã đóng. */
export const donVan = () => clearTex();
export { chatChung };
