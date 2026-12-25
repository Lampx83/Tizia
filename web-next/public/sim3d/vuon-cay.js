// ─────────────────────────────────────────────────────────────────────────
// CẢ CÂY của 28 loài trong Vườn dược liệu. Đơn vị là MÉT và mọi cây dùng chung một thước.
// Ngọn, lá, hoa, quả lấy lại từ mẫu Cành mang hoa / Cành mang quả của phòng Phân tích hoa nên hai
// phòng luôn khớp nhau; tệp này dựng phần thân, cành, tán và phần dưới đất.
// Quy tắc: mọi rễ, củ, thân rễ bắt đầu TỪ TRONG gốc thân; mọi ngọn cắm đúng đầu thân.
// Hai mức: NHẸ cho cả vườn (lưới thưa, màu nằm ở đỉnh lưới, một chất liệu); RÕ khi xem riêng một cây.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, vanNhe, clearTex, chiTiet, petal, sweep, blob, merge, tissue, rng, lerp } from './botany.js';
import { FLOWERS } from './flowers.js';
import './flowers-2.js';
import './canh.js';
import './canh-2.js';
import './qua-hat.js';
import './qua-hat-2.js';
import './canh-qua.js';
import { buildHerb } from './herbs.js';

const RAD = Math.PI / 180, { sin, cos, PI, max, min, round, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const TRON = /^(truc|cuong|coc|nhanh|cuong-la|tua-cuon|than|nhanh-kho)$/; // ống mảnh: giữ nguyên lưới, thưa nữa là mất

// ── Màu và lưới nhẹ ────────────────────────────────────────────────────────
const MAU = new WeakMap(), _c = new THREE.Color();
/** Hàm tra màu (tuyến tính) của một chất liệu tại toạ độ vân. */
function mauTai(mat) {
  if (MAU.has(mat)) return MAU.get(mat); const c = mat.color; let f = () => [c.r, c.g, c.b];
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
function layMau(id, M, { bo = [], giu, nganSach = 2500, la = 0, goc, veGoc } = {}) {
  const key = [id, bo, giu, nganSach, la].join('/'); if (M.kho.has(key)) return M.kho.get(key);
  chiTiet(M.ct); const b = FLOWERS[id](); chiTiet(1); b.root.updateMatrixWorld(true);
  const ds = [], LA = [], inv = new THREE.Matrix4(), hop = new THREE.Box3(), bang = new Map(), cung = (mat) => { const k = [mat.map?.uuid, mat.color.getHex(), mat.roughness, mat.side].join(); if (!bang.has(k)) bang.set(k, mat); return bang.get(k); };
  b.organs.forEach((o) => {
    const { part, w } = o.userData.organ; if (w === 'S' || part === 'giot' || part === 'mat-nuoc') return; let i = 0; const L = [], than = o.userData.body || o; inv.copy(o.matrixWorld).invert();
    than.traverse((m) => { if (!m.isMesh) return; const tron = TRON.test(part) || (part === 'la' && i++ > 0); if (part === 'la') L.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv), mat: cung(m.material), tron });
      if (bo.includes(part) || (giu && !giu.includes(part))) return; const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.computeBoundingBox(); hop.union(geo.boundingBox); ds.push({ geo, mat: cung(m.material), tron }); });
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

/** Gom mọi phần của một cây: hình riêng (thân, rễ) và hình lặp lại (lá, ngọn, hoa). */
class Cay {
  constructor(M) { this.M = M; this.rieng = new Map(); this.lap = new Map(); this.rnd = rng('cay'); }
  them(geo, mau, o = {}) { const k = mau + JSON.stringify(o); if (!this.rieng.has(k)) this.rieng.set(k, { mau, o, gs: [] }); this.rieng.get(k).gs.push(geo); return this; }
  dat(tpl, m) { if (!this.lap.has(tpl)) this.lap.set(tpl, []); this.lap.get(tpl).push(m); return this; }
  xong() {
    const g = new THREE.Group(), dua = (geo, mat, ds) => { const m = ds ? new THREE.InstancedMesh(geo, mat, ds.length) : new THREE.Mesh(geo, mat); if (ds) { const c = new THREE.Color(); ds.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.setScalar(0.88 + 0.2 * this.rnd())); }); m.computeBoundingSphere(); m.computeBoundingBox(); } m.castShadow = m.receiveShadow = true; g.add(m); };
    if (this.M.nhe) { const ds = [...this.rieng.values()].flatMap(({ mau, gs }) => { const mat = { color: new THREE.Color(mau) }; return gs.map((geo) => ({ geo, mat, tron: true })); }); if (ds.length) dua(gom(ds, 0, true), chatChung); }
    else this.rieng.forEach(({ mau, o, gs }) => dua(merge(gs), tissue({ color: mau, rough: 0.82, glow: 0.03, bump: 0.6, ...o })));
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
/** Giò lay ơn: thân hành đặc dẹt, bọc áo xơ nâu, rễ chùm ở đáy. */
function gio(C, r, [x, z], rnd) {
  const Y = -0.05; C.them(ong([[x, 0.012, z], [x, Y, z]], r * 1.1, 4, 10), '#c9c48a').them(blob(0.027, 0.017, 0.027, [x, Y, z], 20), '#a5764a', { rough: 0.95 });
  for (let i = 0; i < 4; i++) { const t = -0.5 + i * 0.32, q = sqrt(1 - t * t), v = new THREE.TorusGeometry(0.0272 * q, 0.0007, 5, 30); v.rotateX(PI / 2); v.translate(x, Y + 0.017 * t, z); C.them(v, '#7a5230'); }
  reCon(C, () => { const a = rnd() * 6.283; return V(x + cos(a) * 0.012, Y - 0.013, z + sin(a) * 0.012); }, 20, 0.12, '#e0d2ae', rnd, 0.0012);
}
/** Rễ củ nhân sâm: cổ rễ mang sẹo thân, thân củ, hai "chân", hai "tay", rễ con. */
function cuSam(C, r, [x, z], rnd) {
  const O = V(x, 0, z), S = 0.105, P = (a) => a.map((p) => V(...p).multiplyScalar(S).add(O)), R = (a, r0, k = 0.8) => C.them(ong(P(a), (t) => r0 * S * (1 - k * Math.pow(t, 1.3)) * (0.86 + 0.14 * min(1, t * 8)), 26, 12), '#e2c99a', { rough: 0.9 });
  C.them(ong(P([[0, 0.14, 0], [0.03, 0, 0], [-0.05, -0.12, 0], [0.01, -0.24, 0]]), (t) => lerp(r * 1.02, 0.0075, min(1, t * 2)) * (1 + 0.1 * sin(t * 26)), 22, 10), '#cfae78'); R([[0, -0.16, 0], [0.01, -0.5, 0.01], [0, -0.92, 0]], 0.15, 0.25);
  R([[0.03, -0.82, 0], [0.14, -1.2, 0.02], [0.2, -1.75, 0]], 0.1, 0.9); R([[-0.03, -0.82, 0], [-0.15, -1.15, 0.03], [-0.16, -1.6, 0.02]], 0.105, 0.9); R([[0.08, -0.36, 0], [0.33, -0.55, 0.03], [0.46, -0.95, 0.02]], 0.06, 0.88); R([[-0.08, -0.4, 0], [-0.32, -0.6, 0.02], [-0.44, -0.92, 0.04]], 0.055, 0.88);
  for (let i = 0; i < 8; i++) { const v = new THREE.TorusGeometry(0.146 * S, 0.0005, 4, 26); v.rotateX(PI / 2 + (rnd() - 0.5) * 0.1); v.translate(x, (-0.26 - i * 0.05) * S, z); C.them(v, '#a98652'); }
  const T = P([[0.18, -1.55, 0], [-0.15, -1.45, 0.02], [0.44, -0.88, 0.02], [-0.43, -0.86, 0.04], [0.1, -1.1, 0.02], [-0.1, -1.05, 0.02]]); reCon(C, (s) => T[Math.floor(s * 5.99)].clone(), 26, 0.06, '#d9bd8a', rnd, 0.0007);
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
  const C = new Cay(M), rnd = rng(id), { H, R = 0.2, rb = 0, chia = 0, k = 1, la, to = 1.5, thap = 0.72, mauThan } = c, n = M.nhe ? c.n : min(c.n, c.nRo ?? 9), mau = layMau(c.mau, M, { nganSach: M.nhe ? c.ns ?? 2400 : round(M.tong / n), la: la ? (M.nhe ? la.ns ?? 110 : 3000) : 0, goc: c.gocMau, bo: c.bo?.(M), veGoc: la?.veGoc }), hN = (mau.cao - mau.goc[1]) * 0.01 * k, goc = [], LA = M.nhe && la?.nhe ? [la.nhe()] : mau.la, rj = mau.goc[3] * 0.01 * k; let chinh, r0 = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 137.5 * RAD + 0.6, q = i ? sqrt(i / max(1, n - 1)) : 0, h = max(0.02, (H - hN) * (i ? lerp(1, thap, rnd()) : 1)), g = rb ? V(sin(a) * rb * q, 0, -cos(a) * rb * q) : V(0, 0, 0), xoe = V(sin(a) * R * q, 0, -cos(a) * R * q), dau = i && chia ? chinh.getPoint(min(0.98, chia * (0.75 + 0.5 * rnd()))) : V(g.x, 0, g.z), tren = V(g.x + xoe.x, max(h, dau.y + 0.02), g.z + xoe.z);
    const c3 = new THREE.CatmullRomCurve3([...(i && chia ? [dau] : [V(g.x, -0.02, g.z), V(g.x, 0.004, g.z)]), dau.clone().lerp(tren, 0.45).add(V(xoe.x * 0.12, 0, xoe.z * 0.12)), tren]), rg = rj * (i && chia ? 1.15 : to); if (!i) { chinh = c3; r0 = rg; } if (!(i && chia)) goc.push([g.x, g.z]);
    C.them(ong(c3.getPoints(8), (t) => lerp(rg, rj, t), M.nhe ? 6 : 18, M.nhe ? 6 : 12), mauThan); C.dat(mau.tpl, khung(tren, c3.getTangent(1).lerp(UP, 0.35), rnd() * 360, k * (i ? 0.92 + rnd() * 0.12 : 1), mau.goc));
    if (la && LA.length) { const L = c3.getLength(), so = Math.floor((L * (la.toi ?? 1) - (i && chia ? 0 : la.tu ?? 0.03)) / la.buoc); for (let j = 0; j < so; j++) { const s = (la.toi ?? 1) - (j + 0.55) * la.buoc / L, p = c3.getPoint(s), co = lerp(la.k0 ?? 1.2, la.k1 ?? 1, s) * k * (0.9 + rnd() * 0.2), th0 = la.kieu === 'hai-day' ? j * 180 : la.kieu === 'doi' ? j * 90 : j * 137.5; for (const d of la.kieu === 'doi' ? [0, 180] : [0]) C.dat(LA[(j + (d ? 1 : 0)) % LA.length], khung(p, c3.getTangent(s).lerp(UP, 0.5), th0 + d + i * 47, co)); } }
  }
  c.re?.(C, r0, goc, rnd); return C.xong();
}

// ── Cây gỗ, cây bụi ────────────────────────────────────────────────────────
/** H cao; goc: cao phân cành; r: bán kính gốc; bac: số lần chia cành; nh: số nhánh mỗi lần; xoe: độ xoè; ngon: [mẫu, tỉ lệ, ngân sách tam giác]…; day: số ngọn trên mỗi cành cuối. */
function go(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { H, goc, r, bac = 4, nh = 3, xoe = 44, k = 1.15, day = 4, mauVo, mauCanh = mauVo, rung = 0.16 } = c, cuoi = [];
  const lech = (d, a, th) => { const X = V(-d.y, d.x, 0.31).cross(d).normalize(); return d.clone().applyAxisAngle(X, a * RAD).applyAxisAngle(d, th).normalize(); };
  const canh = (p, d, L, r1, b) => { if (d.y < 0.12) { d.y = 0.12 + 0.2 * rnd(); d.normalize(); } // cành không chúc xuống đất
    const m = p.clone().addScaledVector(d, L * 0.5).add(V((rnd() - 0.5) * L * rung, 0, (rnd() - 0.5) * L * rung)), d2 = d.clone().lerp(UP, c.vuon ?? 0.12).normalize(), e = p.clone().addScaledVector(d, L * 0.5).addScaledVector(d2, L * 0.5), q = new THREE.CatmullRomCurve3([p, m, e]), r2 = max(0.0035, r1 * (b === 0 ? 0.35 : 0.68)); C.them(ong(q.getPoints(6), (t) => lerp(r1, r2, t), M.nhe ? 4 : 9, b >= bac - 1 ? 10 : M.nhe ? 5 : 7), b >= bac - 1 ? mauVo : mauCanh);
    if (b <= 1) { const so = b ? round(day * 0.6) : day; for (let i = 0; i < so; i++) { const t = b ? 0.45 + 0.5 * i / so : 0.25 + 0.75 * (i + 1) / so, dd = i === so - 1 && !b ? q.getTangent(1) : lech(q.getTangent(t), 48 + rnd() * 18, rnd() * 6.283); cuoi.push([q.getPoint(t), dd.lerp(UP, c.ngong ?? 0.25).normalize()]); } }
    if (!b) return; for (let i = 0; i < nh; i++) { const a = i ? xoe * (0.75 + rnd() * 0.5) : xoe * 0.35 * rnd(); canh(i ? q.getPoint(0.62 + 0.38 * (i / nh)) : e, lech(q.getTangent(0.95), a, i * 2.1 + rnd() * 1.4), L * (0.66 + rnd() * 0.16), r2 * (i ? 0.78 : 0.95), b - 1); }
  };
  // tổng độ dài các đoạn nối tiếp quyết định chiều cao: thân + L(1 + 0,74 + 0,74² …)
  const S = Array.from({ length: bac }, (_, i) => 0.74 ** i).reduce((a, b) => a + b, 0), L = (H - goc) / (S * 0.86), chinh = new THREE.CatmullRomCurve3([V(0, -0.03, 0), V(0, 0.01, 0), V(goc * 0.05, goc * 0.5, 0.02), V(goc * 0.02, goc, 0)]);
  C.them(ong(chinh.getPoints(8), (t) => r * (1 + 0.45 * Math.exp(-t * 14) - 0.28 * t), 16, 14), mauVo); const dau = c.dau ?? nh + 1; for (let i = 0; i < dau; i++) canh(chinh.getPoint(i ? 0.86 + 0.14 * i / dau : 1), lech(UP, i ? xoe * (0.7 + 0.45 * rnd()) : 8, i * 6.283 / max(1, dau - 1) + rnd() * 0.5), L * (i ? 0.92 : 1), r * (i ? 0.52 : 0.7), bac - 1);
  if (M.nhe && M.thua < 1) { for (let i = cuoi.length - 1; i >= 0; i--) if (rnd() > M.thua) cuoi.splice(i, 1); } // máy yếu: tán thưa hơn
  const tong = c.ngon.reduce((s, [, w]) => s + w, 0), T = c.ngon.map(([m, w, ns, o]) => [layMau(m, M, { nganSach: M.nhe ? ns : min(24000, round(M.tong * 1.4 / cuoi.length)), ...o }), w / tong]);
  cuoi.forEach(([p, d]) => { let x = rnd(), i = 0; while (i < T.length - 1 && x > T[i][1]) x -= T[i++][1]; const m = T[i][0]; C.dat(m.tpl, khung(p, d, rnd() * 360, k * (0.85 + rnd() * 0.3), m.goc)); });
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + rnd() * 0.4, l = c.reDai ?? H * 0.2, q = [V(cos(a) * r * 0.3, r * 1.2, sin(a) * r * 0.3), V(cos(a) * r * 1.15, -r * 0.35, sin(a) * r * 1.15), V(cos(a) * l * 0.6, -l * 0.3, sin(a) * l * 0.6), V(cos(a + 0.3) * l, -l * (0.5 + 0.4 * rnd()), sin(a + 0.3) * l)]; C.them(ong(q, (t) => r * 0.5 * (1.1 - t), 14, 8), c.mauRe ?? '#7a5b3e'); const cu = new THREE.CatmullRomCurve3(q); reCon(C, (s) => cu.getPoint(0.35 + 0.6 * s), 5, l * 0.45, c.mauRe ?? '#7a5b3e', rnd, r * 0.07); }
  return C.xong();
}
/** Cà phê: một thân đứng, cành mọc đối nằm ngang, lá xếp hai bên cành, quả ở nách lá. */
function caPhe(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { H } = c, rq = 0.02, dot = 0.115, n = Math.floor((H - 0.45) / dot), ngan = M.nhe ? 700 : round(M.tong / (n * 5)), G = layMau('ca-phe:canh-qua', M, { bo: ['choi-la'], nganSach: ngan }), E = layMau('ca-phe:canh', M, { nganSach: ngan, bo: ['hoa'] });
  C.them(ong([[0, -0.03, 0], [0, 0.02, 0], [0.02, H * 0.5, 0.01], [0, H - 0.1, 0]], (t) => rq * (1.25 - 0.95 * t), 20, 10), '#8d7a5c'); C.dat(E.tpl, khung(V(0, H - 0.11, 0), UP, 0, 1, E.goc));
  for (let i = 0; i < n; i++) { const y = 0.42 + i * dot, t = i / (n - 1), so = max(1, round(lerp(3.4, 1, t))); for (const s of [0, 180]) { const a = (i * 107 + s + (rnd() - 0.5) * 20) * RAD; let p = V(0.02 * (y / H), y, 0), d = V(sin(a), 0.42 + 0.3 * t + (rnd() - 0.5) * 0.3, -cos(a)).normalize();
    const day = [p.clone()]; for (let j = 0; j < so; j++) { const m = j === so - 1 ? E : G, L = (m.dinh[1] - m.goc[1]) * 0.01; C.dat(m.tpl, khung(p, d, 0, 1.2, m.goc, true)); p = p.clone().addScaledVector(d, L * 1.18); day.push(p.clone()); d = d.clone().add(V(0, -0.13, 0)).normalize(); } if (day.length > 2) C.them(ong(day.slice(0, -1), (t) => 0.0042 - 0.0018 * t, 12, 6), '#8f9560'); } }
  reCoc(C, rq * 1.2, 0.55, '#a08457', rnd, [0, 0], 14); return C.xong();
}
/** Lá chét cau: dải gấp nếp hình mái nhà, rủ dần, ngọn cắt xéo. Mọc từ gốc về phía −z. */
function laChet(L, W, n) {
  const P = [], I = [], w = (t) => W / 2 * (0.4 + 0.6 * sin(PI * min(0.5, t * 1.6 + 0.08))) * (1 - 0.35 * t * t); for (let i = 0; i <= n; i++) { const t = i / n, y = 0.1 * L * sin(t * 2) - 0.3 * L * t * t, z = -L * (t - 0.12 * t * t), h = w(t); P.push(-h, y - h * 0.4, z + (t === 1 ? 0.05 : 0), 0, y + h * 0.3, z, h, y - h * 0.4, z - (t === 1 ? 0.03 : 0)); if (i < n) for (const a of [0, 1]) { const k = i * 3 + a; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Lá tiểu hồi bản nhẹ (cm): xẻ ba lần thành dải mảnh, mỗi dải là một băng hẹp. */
function laSoi(L) {
  const P = [], I = [], tam = (x, y, z, th, l, r, cap) => { const dx = sin(th), dz = -cos(th), k = P.length / 3, s = (u) => -0.5 * l * u * u * (cap === 2 ? 0.7 : 0.35), n = cap === 2 ? 4 : 1; for (let i = 0; i <= n; i++) { const u = i / n, q = r * (1 - 0.6 * u); P.push(x + dx * l * u - dz * q, y + s(u), z + dz * l * u + dx * q, x + dx * l * u + dz * q, y + s(u), z + dz * l * u - dx * q); if (i < n) I.push(k + 2 * i, k + 2 * i + 1, k + 2 * i + 2, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2); }
    if (cap) for (let i = 0; i < 6; i++) { const u = 0.2 + 0.75 * i / 5; for (const d of [-1, 1]) tam(x + dx * l * u, y + s(u), z + dz * l * u, th + d * (0.85 - 0.25 * u), l * (0.5 - 0.3 * u), r * 0.8, cap - 1); } };
  tam(0, 0, 0, 0, L, 0.11, 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); g.rotateX(0.6); return [{ geo: gom([{ geo: g, mat: { color: new THREE.Color('#5c9440') }, tron: true }], 0, true), mat: chatChung }];
}
/** Cau: thân cột có vòng sẹo lá, bẹ lá xanh ôm nhau thành ống, lá xẻ lông chim, buồng quả ngay dưới bẹ. */
function cau(M, c, id) {
  const C = new Cay(M), rnd = rng(id), { H } = c, rt = 0.062, hT = H - 2.25, hB = 0.85, x = (y) => 0.05 * sin(y / H * 2.4), tam = Array.from({ length: 9 }, (_, i) => { const y = -0.05 + (hT + 0.05) * i / 8; return V(x(y), y, 0); });
  C.them(ong(tam, (t) => rt * (1 + 0.4 * Math.exp(-t * 26)), 60, 16), '#8f8f7c'); for (let y = 0.25; y < hT - 0.02; y += lerp(0.2, 0.09, y / hT)) { const v = new THREE.CylinderGeometry(rt * 1.03, rt * 1.03, 0.014, 16, 1, true); v.translate(x(y), y, 0); C.them(v, '#c9c8b2'); }
  C.them(ong([[x(hT), hT - 0.75, 0], [x(hT), hT - 0.05, 0]], rt * 1.012, 4, 16), '#5f7f45').them(ong([[x(hT), hT - 0.06, 0], [x(hT), hT + hB * 0.35, 0], [x(hT) + 0.01, hT + hB, 0]], (t) => rt * (1.1 + 0.55 * sin(PI * min(1, t * 1.5)) * (1 - t) - 0.35 * t), 18, 16), '#6fa53a');
  // một tàu lá: sống lá cong, lá chét gấp nếp, ngọn lá chét bị cắt xéo
  const L = 1.75, song = (t) => V(0, 0.04 + L * (0.72 * sin(t * 1.7) * 0.8 - 0.3 * t * t), -L * 0.92 * t), gl = [], P = 26; for (let i = 0; i < P; i++) { const t = 0.16 + 0.84 * i / (P - 1), p = song(t), l = 0.62 * sin(PI * (0.2 + 0.72 * t)) + 0.08; for (const s of [-1, 1]) { const g = laChet(l, 0.07, M.nhe ? 3 : 9); g.rotateY(-s * lerp(66, 26, t) * RAD); g.translate(p.x, p.y, p.z); gl.push(g); } }
  const cuongT = ong(Array.from({ length: 9 }, (_, i) => song(i / 8)), (t) => 0.02 * (1.15 - t), M.nhe ? 7 : 16, 6), tpl = M.nhe ? [{ geo: gom([{ geo: merge(gl), mat: { color: new THREE.Color('#4c8a34') } }, { geo: cuongT, mat: { color: new THREE.Color('#9cb558') }, tron: true }], 0, true), mat: chatChung }] : [{ geo: merge(gl), mat: tissue({ color: '#4c8a34', rough: 0.45 }) }, { geo: cuongT, mat: tissue({ color: '#9cb558' }) }];
  for (let i = 0; i < 10; i++) { const cao = i / 9, m = new THREE.Matrix4().makeTranslation(x(hT) + 0.01, hT + hB - 0.12 + 0.1 * cao, 0).multiply(new THREE.Matrix4().makeRotationY(-i * 137.5 * RAD)).multiply(new THREE.Matrix4().makeRotationX(lerp(-12, 62, cao) * RAD)); C.dat(tpl, m); } // tàu già ngả ngang và rủ, tàu non dựng
  const B = layMau('cau:canh-qua', M, { giu: ['truc', 'qua-non', 'qua-chin', 'cuong', 'nhanh-kho'], nganSach: M.nhe ? 5200 : 90000 }), k = rt / 0.046; [0, 150].forEach((th) => { const m = new THREE.Matrix4().makeTranslation(x(hT), hT - 0.1 - th * 0.0012, 0).multiply(new THREE.Matrix4().makeRotationY(th * RAD)).multiply(new THREE.Matrix4().makeScale(0.01 * k, 0.01 * k, 0.01 * k)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 6.5)); C.dat(B.tpl, m); });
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
/** Leo bằng thân quấn (hà thủ ô, củ mài): mỗi thân quấn quanh một dây căng đứng. */
function leoQuan(M, c, id) {
  const C = new Cay(M), rnd = rng(id), W = 1.5, H = 1.9, day = [-0.54, -0.18, 0.18, 0.54], cao = c.cao, ns = M.nhe ? 900 : round(M.tong / (day.length * cao)), A = layMau(c.mau, M, { bo: ['coc', 'choi-la'], nganSach: ns }), E = layMau(c.mau, M, { bo: ['coc'], nganSach: ns }); khungTre(C, W, H, [0.25]);
  day.forEach((x, i) => { let p = V(x, 0.2, 0); const T = A.truc.at(-1), a = T[0], b = T[T.length - 1], truc = [V(x, -0.0 + 0.05, -0.02)], X = V(0, 0, 0); void X; C.them(ong([[0, 0.002, 0], [x * 0.35, 0.05, 0.02], [x * 0.85, 0.12, 0.015], [p.x, p.y, p.z]], (t) => c.r * (1.5 - 0.5 * t), 16, 7), c.mauThan);
    for (let j = 0; j < cao; j++) { const m = j === cao - 1 ? E : A, K = khung(p, UP, i * 90 + j * 137.5, c.k, a); C.dat(m.tpl, K); X.set(0, a[1], 0).applyMatrix4(K); truc.push(X.clone()); p = V(...b).applyMatrix4(K); } truc.push(V(p.x, H, -0.02)); truc.shift(); C.them(ong([V(x, 0.0, -0.01), ...truc], 0.0022, 50, 5), '#cdbb8c'); });
  c.re(C, c.r * 1.5, rnd); return C.xong();
}

// ── Sen ────────────────────────────────────────────────────────────────────
function sen(M, c) {
  const C = new Cay(M), rnd = rng('sen'), k = 2.1, m = layMau('sen:canh', M, { nganSach: M.nhe ? 16000 : M.tong }), nuoc = c.nuoc, K = new THREE.Matrix4().makeScale(0.01 * k, 0.01 * k, 0.01 * k); C.dat(m.tpl, K); if (M.nhe) { C.dat(m.tpl, new THREE.Matrix4().makeTranslation(-0.25, 0, -1.15).multiply(new THREE.Matrix4().makeRotationY(2.2)).multiply(new THREE.Matrix4().makeScale(0.0085 * k, 0.0085 * k, 0.0085 * k))); return C.xong(); }
  // dưới mặt nước: cuống đi xuống từng mấu của ngó sen nằm trong bùn
  const G = [[-15, -4], [17, -6], [-10, 8], [13, 9], [2, -16], [-6, 1], [6, 1], [-20, -9], [23, -10], [-1, 6], [-9, -13], [1.5, 17], [-24, 12]].map(([x, z]) => [x * 0.01 * k, z * 0.01 * k]), day = -nuoc, nut = [[-0.46, -0.1], [-0.2, 0.06], [0.06, -0.06], [0.32, 0.05], [0.52, -0.12]], r = 0.027;
  G.forEach(([x, z]) => { const q = nut.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); C.them(ong([[x, 0.012, z], [lerp(x, q[0], 0.35), day * 0.5, lerp(z, q[1], 0.35)], [q[0], day + 0.01, q[1]], [q[0], day - r * 0.4, q[1]]], 0.0034 * k, 16, 8), '#8a9f62'); });
  for (let i = 1; i < nut.length; i++) { const a = V(nut[i - 1][0], day - r * 0.6, nut[i - 1][1]), b = V(nut[i][0], day - r * 0.6, nut[i][1]); C.them(ong([a, a.clone().lerp(b, 0.5).add(V(0, -0.012, 0)), b], (t) => r * (0.42 + 0.58 * Math.pow(sin(PI * min(1, max(0, t))), 0.35)), 30, 16), '#e6d6b4', { rough: 0.6 }); }
  nut.forEach(([x, z]) => { C.them(blob(r * 0.6, r * 0.6, r * 0.6, [x, day - r * 0.6, z], 12), '#b98d5a'); reCon(C, () => V(x, day - r, z), 14, 0.14, '#9a7a50', rnd, 0.0012); }); return C.xong();
}
/** Bán hạ nam: mẫu cành đã đủ lá, hoa, thân củ và rễ. */
function banHa(M) { const C = new Cay(M), m = layMau('ban-ha-nam:canh', M, { nganSach: M.nhe ? 3200 : M.tong }), rnd = rng('ban ha'); (M.nhe ? [[0, 0], [0.34, 0.1], [-0.3, 0.16], [0.08, 0.36], [-0.14, -0.3]] : [[0, 0]]).forEach(([x, z], i) => C.dat(m.tpl, khung(V(x, 0, z), UP, i * 97 + rnd() * 30, i ? 0.8 + rnd() * 0.3 : 1))); return C.xong(); }
/** Bốn cây của vườn cũ: gừng, bạc hà, cam thảo, diếp cá; đưa về đúng cỡ thật. */
function vuonCu(M, c) {
  const { g } = buildHerb(c.cu); g.updateMatrixWorld(true); const K = new THREE.Matrix4().makeScale(c.s, c.s, c.s); if (!M.nhe) { g.applyMatrix4(K); const n = new THREE.Group(); n.add(g); return n; }
  const ds = []; g.traverse((m) => { if (m.isMesh) ds.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat: m.material }); }); let e = 0.012, geo; for (;;) { geo = gom(ds, e, true); if (soTG(geo) < c.ns || e > 0.09) break; geo.dispose(); e *= 1.3; } geo.applyMatrix4(K);
  const C = new Cay(M), t = [{ geo, mat: chatChung }]; (c.cum ?? [[0, 0]]).forEach(([x, z], i) => C.dat(t, new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(i * 1.9)))); return C.xong();
}

// ── 28 loài ────────────────────────────────────────────────────────────────
const V_NAU = '#c9ab7a';
const CAY = {
  // luống nắng
  'ca-doc-duoc': [thao, { mau: 'ca-doc-duoc:canh', H: 1.1, n: 4, nRo: 4, R: 0.34, chia: 0.5, thap: 0.86, mauThan: '#5a4660', ns: 3600, to: 1.7, la: { kieu: 'sole', buoc: 0.055, tu: 0.12, k0: 1.5, k1: 1.2 }, re: (C, r, [g], rnd) => reCoc(C, r, 0.32, '#d8c79c', rnd, g, 14) }],
  'tieu-hoi': [thao, { mau: 'tieu-hoi:cum', bo: (M) => (M.nhe ? ['la'] : []), gocMau: [0.2, -9, 0, 0.19], H: 1.45, n: 7, nRo: 5, R: 0.38, chia: 0.3, thap: 0.72, k: 1.25, mauThan: '#6f9a4a', ns: 3000, to: 2.6, la: { kieu: 'sole', buoc: 0.1, tu: 0.03, k0: 3, k1: 1.3, nhe: () => laSoi(8) }, re: (C, r, [g], rnd) => reCoc(C, r * 1.1, 0.3, '#ded0a6', rnd, g, 10) }],
  'ich-mau': [thao, { mau: 'ich-mau:canh', H: 0.95, n: 6, nRo: 4, R: 0.24, chia: 0.06, thap: 0.7, mauThan: '#8a8f66', ns: 3600, to: 1.35, la: { kieu: 'doi', buoc: 0.056, tu: 0.06, k0: 1.55, k1: 1.2, ns: 150 }, re: (C, r, [g], rnd) => reCoc(C, r, 0.22, V_NAU, rnd, g, 16) }],
  'bach-hop': [thao, { mau: 'bach-hop:canh', H: 1.1, n: 3, R: 0.05, rb: 0.26, thap: 0.8, mauThan: '#5f8044', ns: 3600, to: 1.2, la: { kieu: 'sole', buoc: 0.024, tu: 0.1, k0: 0.8, k1: 1 }, re: (C, r, G, rnd) => G.forEach((g) => hanh(C, r, g, rnd)) }],
  'dai-mach': [thao, { mau: 'dai-mach:canh', H: 0.9, n: 18, nRo: 9, R: 0.14, rb: 0.028, thap: 0.78, mauThan: '#8fa856', ns: 900, to: 1.1, la: { kieu: 'hai-day', buoc: 0.13, tu: 0.08, k0: 1.25, k1: 1.05 }, re: (C, r, G, rnd) => { C.them(blob(0.03, 0.016, 0.03, [0, -0.01, 0], 14), '#c4b27c'); reChum(C, 0.011, 0.24, '#d9c9a0', rnd, [0, 0], 34); } }],
  'lay-on': [thao, { mau: 'lay-on:canh', bo: (M) => ['la'], H: 0.95, n: 4, nRo: 3, R: 0.03, rb: 0.2, thap: 0.9, mauThan: '#6d9a4c', ns: 4200, to: 1.2, la: { kieu: 'hai-day', buoc: 0.022, tu: 0.01, toi: 0.32, k0: 2.3, k1: 1.7, veGoc: true }, re: (C, r, G, rnd) => G.forEach((g) => gio(C, r, g, rnd)) }],
  'cuc-hoa-vang': [thao, { mau: 'cuc-hoa-vang:canh', H: 0.7, n: 8, nRo: 5, R: 0.26, chia: 0.08, thap: 0.7, mauThan: '#75854e', ns: 3200, to: 1.6, la: { kieu: 'sole', buoc: 0.03, tu: 0.05, k0: 1.15, k1: 1.05 }, re: (C, r, [g], rnd) => { reCoc(C, r, 0.18, V_NAU, rnd, g, 8); reChum(C, r * 0.9, 0.2, V_NAU, rnd, g, 22); } }],
  'cai-canh': [thao, { mau: 'cai-canh:canh', H: 0.85, n: 6, nRo: 5, R: 0.2, chia: 0.42, thap: 0.74, mauThan: '#8fb35c', ns: 2200, to: 2.6, la: { kieu: 'sole', buoc: 0.055, tu: 0.02, k0: 6, k1: 1.6, ns: 160 }, re: (C, r, [g], rnd) => reCoc(C, r * 1.15, 0.2, '#efe6cc', rnd, g, 12) }],
  // đất cát khô
  'cam-thao': [vuonCu, { cu: 'licorice', s: 0.33, ns: 15000 }],
  'dua-can': [thao, { mau: 'dua-can:canh', H: 0.42, n: 9, nRo: 6, R: 0.17, chia: 0.07, thap: 0.66, mauThan: '#8a8c5a', ns: 2200, to: 1.6, la: { kieu: 'doi', buoc: 0.028, tu: 0.06, k0: 1, k1: 1.05 }, re: (C, r, [g], rnd) => reCoc(C, r, 0.2, '#cbb383', rnd, g, 12) }],
  // ao và bờ ao
  sen: [sen, { nuoc: 0.42 }],
  'diep-ca': [vuonCu, { cu: 'fishmint', s: 0.27, ns: 9000, cum: [[0, 0], [0.42, 0.12], [-0.4, 0.1], [0.05, 0.4], [-0.22, -0.32], [0.3, -0.3]] }],
  'bac-ha': [vuonCu, { cu: 'mint', s: 0.3, ns: 12000, cum: [[0, 0], [0.36, 0.1], [-0.34, 0.06]] }],
  // dưới bóng râm
  'nhan-sam': [thao, { mau: 'nhan-sam:canh', H: 0.5, n: 4, nRo: 1, R: 0.02, rb: 0.34, thap: 0.8, mauThan: '#7f944c', ns: 3600, to: 1.05, re: (C, r, G, rnd) => G.forEach((g) => cuSam(C, r, g, rnd)) }],
  'ban-ha-nam': [banHa, {}],
  gung: [vuonCu, { cu: 'ginger', s: 0.38, ns: 9000, cum: [[0, 0], [0.42, 0.05]] }],
  rieng: [thao, { mau: 'rieng:canh', H: 1.25, n: 8, nRo: 5, R: 0.12, rb: 0.24, thap: 0.7, k: 1.3, mauThan: '#6b9440', ns: 2600, to: 1.35, la: { kieu: 'hai-day', buoc: 0.075, tu: 0.22, k0: 1, k1: 1.15 }, re: (C, r, G, rnd) => { G.forEach(([x, z]) => C.them(ong([[x, 0.01, z], [x, -0.04, z]], r, 3, 9), '#a8714f')); thanRe(C, G, 0.0125, '#a4593a', '#d9b28c', rnd); } }],
  'ca-phe': [caPhe, { H: 2.2 }],
  // giàn leo
  'dau-van-trang': [leoNgang, { mau: [['dau-van-trang:canh', 0.65], ['dau-van-trang:canh-qua', 0.35]], doan: 3, k: 1.05, hang: 9, r: 0.0035, mauThan: '#7b8550', mauRe: V_NAU }],
  'muop-dang': [leoNgang, { mau: [['muop-dang:canh', 0.55], ['muop-dang:canh-qua', 0.45]], doan: 2, k: 1.3, hang: 10, r: 0.003, mauThan: '#85a457', mauRe: '#dccb9c' }],
  'ha-thu-o': [leoQuan, { mau: 'ha-thu-o:canh', r: 0.0028, k: 1.3, cao: 7, mauThan: '#8a5a44', re: (C, r, rnd) => { C.them(ong([[0, 0.015, 0], [0, -0.03, 0]], r * 1.4, 4, 9), '#7a4a34'); const O = [0, -0.018, 0]; reCu(C, [O, [0.03, -0.1, 0.02], [0.07, -0.2, 0.03], [0.06, -0.36, 0.01]], r * 1.2, [[0.42, 0.028, 0.13]], '#7d4630'); reCu(C, [O, [-0.05, -0.08, 0.03], [-0.13, -0.17, 0.05], [-0.2, -0.33, 0.04]], r * 1.1, [[0.4, 0.022, 0.1], [0.68, 0.016, 0.07]], '#84503a'); reCu(C, [O, [0.01, -0.1, -0.05], [0, -0.22, -0.11], [0.02, -0.38, -0.12]], r, [[0.55, 0.019, 0.1]], '#7d4630'); reCon(C, () => V((rnd() - 0.5) * 0.004, -0.024, (rnd() - 0.5) * 0.004), 16, 0.16, '#8f6246', rnd, 0.001); } }],
  'cu-mai': [leoQuan, { mau: 'cu-mai:canh', r: 0.0026, k: 1, cao: 8, mauThan: '#7f8a4c', re: (C, r, rnd) => { C.them(ong([[0, 0.015, 0], [0, -0.03, 0]], r * 1.4, 4, 9), '#94805a'); const c = [[0, -0.018, 0], [0.012, -0.16, 0.008], [-0.006, -0.36, 0], [0.004, -0.62, 0.006]]; C.them(ong(c, (t) => 0.004 + 0.021 * Math.pow(t, 1.4) * (t > 0.93 ? sqrt(max(0, 1 - ((t - 0.93) / 0.07) ** 2)) : 1), 44, 16), '#b79a6c', { rough: 0.95, bump: 1.2 }); const q = new THREE.CatmullRomCurve3(c.map((p) => V(...p))); reCon(C, (s) => q.getPoint(0.05 + 0.75 * s), 44, 0.07, '#c4a878', rnd, 0.0008); reCon(C, () => V(0, -0.02, 0), 14, 0.2, '#b79a6c', rnd, 0.0012); } }],
  // cây gỗ, cây bụi
  'dam-but': [go, { H: 1.9, goc: 0.16, r: 0.03, bac: 3, nh: 3, dau: 7, xoe: 34, day: 4, k: 1, vuon: 0.3, ngong: 0.45, mauVo: '#8b7c62', mauCanh: '#7d7a4f', ngon: [['dam-but:canh', 1, 1000], ['dam-but:canh', 2.2, 380, { bo: ['hoa', 'nu', 'cuong'] }]], reDai: 0.5 }],
  buoi: [go, { H: 4, goc: 0.8, r: 0.085, bac: 4, nh: 3, dau: 5, xoe: 40, day: 4, k: 1.4, mauVo: '#7d6f58', mauCanh: '#6f7a4a', ngon: [['buoi:canh', 9, 220, { bo: ['hoa', 'nu', 'cuong'] }], ['buoi:canh', 0.9, 800], ['buoi:canh-qua', 0.75, 800]] }],
  dao: [go, { H: 3.1, goc: 0.55, r: 0.06, bac: 4, nh: 3, dau: 5, xoe: 40, day: 6, k: 1.45, mauVo: '#5c4336', mauCanh: '#6d4637', ngon: [['dao:canh', 1, 260]] }],
  'dau-tam': [go, { H: 2.8, goc: 0.35, r: 0.05, bac: 3, nh: 3, dau: 7, xoe: 32, day: 5, k: 1.1, vuon: 0.35, ngong: 0.4, mauVo: '#8a7a63', mauCanh: '#7a6a50', ngon: [['dau-tam:canh-qua', 1, 460]] }],
  'long-nao': [go, { H: 7, goc: 1.8, r: 0.19, bac: 5, nh: 3, dau: 5, xoe: 40, day: 3, k: 2.2, mauVo: '#75685a', mauCanh: '#6b6650', ngon: [['long-nao:canh', 1, 130, { bo: ['hoa', 'nu', 'cuong'] }]], reDai: 1.7 }],
  cau: [cau, { H: 7.2 }],
};
export const LOAI = Object.keys(CAY);
const MUC_NHE = { nhe: true, ct: 0.1, kho: new Map() };
/** Dựng một cây. ro: mức rõ để xem riêng (tong: ngân sách tam giác). → { g, top, depth, rong } (mét; mặt đất ở y = 0). */
export function dungCay(id, { ro = false, tong = 700000, thua = 1 } = {}) {
  const [f, c] = CAY[id], M = ro ? { nhe: false, ct: 0.34, kho: new Map(), tong } : Object.assign(MUC_NHE, { thua }); let g; vanNhe(!ro);
  try { g = f(M, c, id); } finally { chiTiet(1); vanNhe(false); if (!ro) { M.kho.clear(); } }
  g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); return { g, top: b.max.y, depth: -b.min.y, rong: max(b.max.x, -b.min.x, b.max.z, -b.min.z), hop: b };
}
/** Bỏ vân của mẫu đã đóng. */
export const donVan = () => clearTex();
export { chatChung };
