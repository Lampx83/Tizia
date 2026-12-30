// ─────────────────────────────────────────────────────────────────────────
// Bạc hà, Gừng, Diếp cá, Cam thảo bắc: CÀNH MANG HOA và CÀNH MANG QUẢ (đơn vị cm).
// Lá, vòng hoa, bông, chùm dựng ở đây được Vườn dược liệu (vuon-cay.js) dùng lại nên hai phòng luôn khớp.
// Mỗi phần dùng chung là [hình, màu khi nhìn xa, hàm tạo chất liệu khi nhìn gần]; nhe: lưới thưa cho cả vườn.
// Nguồn số đo ghi ở đầu flowers-3.js và pharm-phan-tich-hoa-3.js; số hoa, số lá trên cành là phần dựng hình.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, petal, tube, sweep, blob, merge, tissue, mesh, rng, lerp, leafMat, uon, spine, placed, laGung, laGungMat, laBacHa, laBacHaMat, chiTiet, mucChiTiet } from './botany.js';
import { FLOWERS } from './flowers.js';
import './flowers-3.js';
import { Canh, khuon, manh, gop, huong, xanh } from './canh.js';
import { quaK } from './canh-qua.js';
import './qua-hat-3.js';

const RAD = Math.PI / 180, { sin, cos, PI, max, min, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), O = [0, 0, 0], Y1 = [0, 1, 0];
const ong = (pts, r, seg = 12, canh = 8) => sweep(pts.map((p) => (p.isVector3 ? p : V(...p))), r, seg, canh);
export const gan = (ds) => ds.map(([geo, , mat]) => ({ geo, mat: mat() }));

// ── Bạc hà ─────────────────────────────────────────────────────────────────
/** Lá (cm): cuống ngắn rồi phiến ngả dần ra ngoài. i = 3 là lá non. */
export function laBacHaCanh(i, nhe) {
  const [L, W, a, m, pet] = [[5.2, 3.1, [[0, 58], [0.4, 74], [1, 104]], '#458a31', 0.9], [5, 2.8, [[0, 66], [0.4, 88], [1, 122]], '#3d7f2d', 0.9], [4.8, 2.7, [[0, 46], [0.5, 60], [1, 84]], '#4f9638', 0.7], [3.2, 1.8, [[0, 20], [0.5, 34], [1, 62]], '#7fb84c', 0.2]][i];
  const x = a[0][1] * RAD, E = [0, pet * cos(x), -pet * sin(x)], g = uon(laBacHa(L, W, { ph: i * 1.9 }), L, a, 0.16).translate(...E), cu = ong([[0, 0, 0], [0, E[1] * 0.5, E[2] * 0.5], [0, E[1] + cos(x) * 0.15, E[2] - sin(x) * 0.15]], 0.07, nhe ? 1 : 6, nhe ? 3 : 7);
  return [[g, m, () => laBacHaMat(m, i === 3 ? { lung: 0.85, glow: 0.24 } : undefined)], [cu, '#93b35c', () => tissue({ color: '#93b35c' })]];
}
/** Vòng hoa, tâm là trục thân. kieu: no (đang nở), tan (chỉ còn đài), nu (còn nụ), qua (đài khô mang hạch nhỏ). */
export function vongBacHa(kieu, nhe, rnd, day = 1) { // day: hoa dày gấp mấy lần (cành xem gần)
  const dai = [], trang = [], nhi = [], phan = [], hach = [], n = nhe ? 20 : Math.round((kieu === 'nu' ? 34 : 44) * day), R = kieu === 'nu' ? 0.42 : 0.52;
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, s = sqrt(1 - y * y), d = V(s * cos(a), y * 0.8 + 0.12, s * sin(a)).normalize(), T = new THREE.Matrix4().compose(V(cos(a) * 0.2 * s, y * 0.3, sin(a) * 0.2 * s).addScaledVector(d, R - 0.3), new THREE.Quaternion().setFromUnitVectors(UP, d), V(1, 1, 1)), no = kieu === 'no' ? rnd() < 0.78 : kieu === 'tan' && rnd() < 0.14, L = 0.26 + 0.05 * rnd();
    if (nhe) { const g = new THREE.ConeGeometry(no ? 0.2 : 0.11, no ? 0.42 : 0.3, 4, 1, true); if (no) g.rotateX(PI); (no ? trang : dai).push(g.translate(0, 0.24, 0).applyMatrix4(T)); continue; }
    if (kieu === 'qua') { // đài mở miệng, răng nhọn, bên trong thấy bốn hạch
      dai.push(ong([[0, 0, 0], [0, L * 0.5, 0], [0, L * 0.9, 0]], (t) => 0.035 + 0.06 * t, 4, 8).applyMatrix4(T)); for (let q = 0; q < 5; q++) { const b = q * 1.2566; dai.push(ong([[cos(b) * 0.088, L * 0.85, sin(b) * 0.088], [cos(b) * 0.1, L * 1.05, sin(b) * 0.1], [cos(b) * 0.116, L * 1.24, sin(b) * 0.116]], (t) => 0.03 * (1.04 - t), 3, 4).applyMatrix4(T)); }
      for (let q = 0; q < 4; q++) { const b = q * 1.571 + 0.4; hach.push(blob(0.034, 0.045, 0.034, [cos(b) * 0.042, L * 0.86, sin(b) * 0.042], 6).applyMatrix4(T)); } continue; }
    dai.push(ong([[0, 0, 0], [0, L * 0.5, 0], [0, L, 0]], (t) => 0.035 + 0.035 * t, 4, 6).applyMatrix4(T)); if (kieu === 'nu' && rnd() < 0.7) trang.push(blob(0.055, 0.08, 0.055, [0, L + 0.03, 0], 6).applyMatrix4(T)); if (!no) continue;
    trang.push(merge([ong([[0, L * 0.7, 0], [0, L + 0.06, 0], [0, L + 0.15, 0]], (t) => 0.045 + 0.03 * t, 3, 6), ...[0, 90, 180, 270].map((th, q) => petal({ L: q ? 0.2 : 0.23, W: q ? 0.13 : 0.18, claw: 0.7, m: 0.5, e: 0.7, er: 0.3, ek: 1.6, ang: [[0, 30], [0.5, 62], [1, 84]], cup: 0.2, nu: 5, nv: 4 }).translate(0, L + 0.13, -0.05).rotateY(-th * RAD))]).applyMatrix4(T));
    for (let q = 0; q < 4; q++) { const b = q * 1.571 + 0.6, r = 0.1 + 0.03 * rnd(), h = L + 0.36 + 0.08 * rnd(); nhi.push(ong([[0, L + 0.1, 0], [cos(b) * r * 0.6, L + 0.26, sin(b) * r * 0.6], [cos(b) * r, h, sin(b) * r]], 0.008, 3, 3).applyMatrix4(T)); phan.push(blob(0.02, 0.026, 0.02, [cos(b) * r, h, sin(b) * r], 4).applyMatrix4(T)); } }
  const mD = { tan: '#93974f', qua: '#a08a58' }[kieu] || '#8aa455', loi = blob(0.3, 0.32, 0.3, [0, 0, 0], nhe ? 6 : 12);
  return [[[loi, ...dai], mD, () => tissue({ color: mD, rough: 0.75, glow: 0.06 })], [trang, '#c3a5d6', () => tissue({ color: kieu === 'nu' ? '#a98bc0' : '#cdb3e0', glow: 0.2, trans: 0.6 })], [nhi, '', () => tissue({ color: '#e9dcf0', glow: 0.2 })], [phan, '', () => tissue({ color: '#7d5a96', rough: 0.8 })], [hach, '', () => tissue({ color: '#5f4128', rough: 0.85 })]].filter(([g]) => g.length).map(([g, m, f]) => [merge(g), m, f]);
}
export const THAN_BACHA = { color: '#ffffff', rough: 0.6, tex: { stops: [[0, '#7d3f50'], [0.1, '#85505a'], [0.24, '#8a7a4a'], [0.42, '#86a650'], [1, '#97bd5c']], veins: 9, parallel: true, vein: 'rgba(60,70,30,0.2)' } };
/** Tiết diện vuông, bốn góc tù. */
export const thanVuong = (g, r) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = 0.2 * r * cos(u.getX(i) * 8 * PI); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } g.computeVertexNormals(); return g; };

// ── Diếp cá ────────────────────────────────────────────────────────────────
const MEP_TIM = [[0, 0], [0.1, -0.075], [0.3, -0.15], [0.58, -0.14], [0.83, -0.03], [0.98, 0.13], [1, 0.29], [0.88, 0.47], [0.65, 0.64], [0.4, 0.78], [0.2, 0.88], [0.08, 0.95], [0, 1]];
function laTimPhang(w, N, M, mang, gon, ph) {
  const c = new THREE.CatmullRomCurve3(MEP_TIM.map(([x, y]) => V(x, y, 0)), false, 'centripetal'), P = [], U = [], I = [];
  for (const s of [-1, 1]) { const g0 = P.length / 3; for (let i = 0; i <= N; i++) { const t = i / N, q = c.getPoint(t), x = q.x * w / 2, m = max(0, q.y - 0.55 * x); for (let j = 0; j <= M; j++) { const k = j / M; P.push(s * x * k, mang * x * k + 0.03 * sin(k * PI) + gon * k * k * sin(t * 13 + ph + s), -lerp(m, q.y, k)); U.push(0.5 + s * q.x * k * 0.47, (lerp(m, q.y, k) + 0.15) / 1.17); if (i < N && j < M) { const a = g0 + i * (M + 1) + j, b = a + M + 1; if (s > 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Lá diếp cá dài 1 đơn vị, gốc phiến ở (0,0,0): mặt trên xanh, mặt dưới ánh tím. i = 3 là lá non. */
export function laDiepCa(i, nhe) {
  if (i === 3) return nhe ? [[uon(laTimPhang(0.7, 6, 1, 0.5, 0, 1), 1, [[0, 14], [1, 40]]), '#7fae48']] : [[uon(laTimPhang(0.7, 30, 8, 0.55, 0.01, 1), 1, [[0, 14], [1, 40]]), '#7fae48', () => leafMat('#7fae48', { n: 5, goc: 2, vein: 'rgba(215,235,160,0.4)' })]];
  const [w, ang, mang] = [[0.86, [[0, 98], [0.45, 114], [1, 138]], 0.13], [0.9, [[0, 82], [0.5, 98], [1, 124]], 0.18], [0.8, [[0, 104], [0.5, 122], [1, 148]], 0.1]][i], g = uon(laTimPhang(w, nhe ? 12 : 40, nhe ? 2 : 10, mang, nhe ? 0 : 0.012, i * 2), 1, ang), mt = (mau, ve) => leafMat(mau, { n: 5, goc: 2, vein: ve, rough: 0.42, coat: 0.2, bump: 0.9, lung: 0.2, trans: 0.22 });
  return nhe ? [[g, ['#3c7a2e', '#4a8a34', '#6d5a44'][i]]] : [[g, '', () => { const m = i % 2 ? mt('#4b8a35', 'rgba(185,215,130,0.38)') : mt('#3f7a30', 'rgba(170,205,120,0.38)'); m.side = THREE.FrontSide; m.color.setRGB(0.5, 0.74, 0.42); m.emissive.setRGB(0.5, 0.74, 0.42); return m; }], [g, '', () => { const m = mt('#86606a', 'rgba(140,50,70,0.5)'); m.side = THREE.BackSide; return m; }]];
}
/** Bốn lá bắc trắng hình trứng ngược ở gốc bông. kho: đã héo khi thành quả. */
export const bacDiepCa = (nhe, kho) => [[merge([0, 90, 180, 270].map((th, i) => { const g = petal({ L: i % 2 ? 1.5 : 1.75, W: 1.2, claw: 0.42, m: 0.58, e: 0.62, er: 0.32, ek: 2.4, ang: kho ? [[0, 80], [0.4, 116], [1, 158]] : [[0, 50], [0.4, 68], [1, 88]], cup: kho ? 0.4 : 0.2, crisp: kho ? 0.02 : 0.004, wave: kho ? 0.09 : 0.03, nu: nhe ? 5 : 26, nv: nhe ? 4 : 16, ph: i }); g.translate(0, 0, -0.16); g.rotateY(-th * RAD + 0.2); return g; })), '#f7f5ee', () => tissue(kho ? { tex: { stops: [[0, '#a8a06a'], [0.4, '#b99f70'], [1, '#8f6f48']], veins: 9, vein: 'rgba(90,60,30,0.35)' }, rough: 0.85 } : { color: '#d6d3cc', tex: { stops: [[0, '#cfdaa6'], [0.25, '#ece9dc'], [1, '#f1ece6']], veins: 9, vein: 'rgba(150,140,125,0.35)' }, glow: 0.16, trans: 0.8, rough: 0.55 })]];
/** Bông hình trụ kín hoa nhỏ, mỗi hoa ba nhị; bản gần thêm chỉ nhị và ba vòi. */
export function bongDiepCa(nhe, rnd) {
  const nho = [], xanhB = [], chi = [], nh = nhe ? 40 : 120, tru = ong([[0, -0.05, 0], [0, 0.9, 0], [0, 1.86, 0]], (t) => 0.22 * (1 - 0.35 * t), nhe ? 2 : 10, nhe ? 6 : 14);
  for (let i = 0; i < nh; i++) { const y = (i + 0.5) / nh, R = 0.25 * (1 - 0.3 * y) * sqrt(max(0.1, 1 - max(0, (y - 0.86) / 0.15) ** 2)), a = i * 2.39996, Y = 0.14 + 1.75 * y, q = [sin(a) * R, Y, -cos(a) * R]; if (nhe) { nho.push(blob(0.1, 0.1, 0.1, q, 4)); continue; }
    xanhB.push(blob(0.055, 0.055, 0.055, q, 6)); const O2 = (b, r, h) => [sin(b) * r, Y + h, -cos(b) * r];
    for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.42, e = 0.055 + 0.03 * rnd(), h = (rnd() - 0.4) * 0.07; nho.push(blob(0.036, 0.055, 0.036, O2(b, R + e, h), 6)); chi.push(ong([O2(a, R, 0), O2(b, R + e, h)], 0.011, 1, 4), ong([O2(a + (j - 1) * 0.08, R + 0.04, 0.02 * (j % 2)), O2(a + (j - 1) * 0.2, R + 0.085, 0.045 * (j % 2 ? 1 : -0.5))], 0.009, 1, 3)); } }
  return nhe ? [[merge([tru, ...nho]), '#dcb93c']] : [[tru, '', () => tissue({ color: '#b9b35a' })], [merge(xanhB), '', () => tissue({ color: '#b7bd62' })], [merge(chi), '', () => tissue({ color: '#f1efd8', glow: 0.2 })], [merge(nho), '', () => tissue({ color: '#e3b62e', glow: 0.08, rough: 0.7 })]];
}
export const THAN_DIEP = { color: '#ffffff', rough: 0.6, tex: { stops: [[0, '#ece2c8'], [0.12, '#dcc3a4'], [0.24, '#a5694f'], [0.5, '#8c6a42'], [0.72, '#7a8a41'], [1, '#7fa348']], veins: 7, parallel: true, vein: 'rgba(90,50,30,0.18)' } };

// ── Cam thảo bắc ───────────────────────────────────────────────────────────
/** Lá chét của bản nhẹ: hình bầu dục bốn tam giác, gập nhẹ theo gân giữa. */
const chetNhe = (L, W) => { const g = new THREE.BufferGeometry(), w = W / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -w, 0.1, -L * 0.42, w, 0.1, -L * 0.42, -w * 0.72, 0.06, -L * 0.74, w * 0.72, 0.06, -L * 0.74, 0, -0.05, -L], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0, 0, 0.42, 1, 0.42, 0.14, 0.74, 0.86, 0.74, 0.5, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 4, 1, 4, 3, 3, 4, 5]); g.computeVertexNormals(); return g; };
/** Lá kép lông chim lẻ (cm): cuống chung cong, các đôi lá chét mọc đối, một lá chét ở ngọn. i = 3 là lá non. */
export function laCamThao(i, nhe) {
  const [doi, Lr, k, ang] = [[5, 11.5, 1, [[0, 36], [0.5, 62], [1, 84]]], [6, 14.5, 1, [[0, 42], [0.5, 72], [1, 98]]], [6, 13.5, 0.94, [[0, 28], [0.5, 52], [1, 74]]], [4, 5.6, 0.5, [[0, 24], [0.5, 44], [1, 66]]]][i], ph = i + 1, non = i === 3;
  const sp = spine(Lr, ang), r = rng(`la ${ph}`), la = [], q = (t) => { const w = sp(t); return V(0, w.y, -w.r); };
  const chet = (t, e, kk) => { const L = 3.1 * k * kk, W = L * 0.54, g = nhe ? chetNhe(L, W) : petal({ L, W, claw: 0.16, m: 0.44, e: 0.1, er: 0.05, ek: 1.15, ang: [[0, 80], [0.5, 92], [1, 104]], cup: 0.16, crisp: 0.002, wave: 0.05, pleat: 0.004, nu: 15, nv: 6, ph: ph * 20 + t * 9 + e }), a = sp(t).a, o = q(t); if (e) g.rotateZ(-e * (0.1 + r() * 0.16)); g.translate(0, 0, -0.16); g.rotateY(-e * (72 - 24 * t + (r() - 0.5) * 10) * RAD); g.rotateX(PI / 2 - a); g.translate(o.x, o.y, o.z); la.push(g); };
  for (let j = 0; j < doi; j++) { const t = 0.24 + 0.68 * j / (doi - 1), kk = 0.78 + 0.26 * sin(PI * (0.15 + 0.7 * j / (doi - 1))); chet(t, 1, kk); chet(t + 0.012, -1, kk); } chet(1, 0, 1.02);
  const cu = ong([0, 0.33, 0.66, 1].map(q), (t) => 0.085 * (1.15 - 0.55 * t), nhe ? 3 : 16, nhe ? 3 : 7);
  const mat = () => { const s = non ? [0.6, 0.8, 0.46] : [0.46, 0.76, 0.4], m = leafMat(non ? '#8cbb50' : i === 1 ? '#44853a' : '#4b8e3c', { n: 8, vein: 'rgba(200,225,150,0.3)', rough: 0.4, coat: 0.18, lung: non ? 0.85 : 0.3, trans: 0.24 }); m.color.setRGB(...s); m.emissive.setRGB(...s); return m; };
  return [[merge(la), ['#3f7d2f', '#38732b', '#478636', '#86b34c'][i], mat], [cu, '#7f9a4a', () => tissue({ color: '#86a04e' })]];
}
const ongDai = (r, L) => ong([[0, 0, 0], [0, 0.03, -L * 0.5], [0, 0.05, -L]], (t) => r * (0.45 + 0.55 * min(1, t * 2.2)), 5, 7);
/** Chùm hoa (cm): cuống trần rồi hoa đậu xếp xoắn dày, dưới nở trước, ngọn còn nụ. */
export function chumCamThao(n, tran, dai, nhe) {
  const co = [], tr = [], dai2 = [], truc = ong([[0, 0, 0], [0.1, (tran + dai) * 0.5, 0], [0, tran + dai, 0]], (t) => 0.09 * (1.1 - 0.6 * t), nhe ? 3 : 14, nhe ? 3 : 7);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), th = i * 137.5, y = tran + dai * t, k = lerp(1.1, 0.42, t ** 1.5), no = t < 0.68, a = lerp(74, 26, t); const dat = (g, ds) => { g.rotateX((90 - a) * RAD); ds.push(placed(g, th, 0.1, y, k)); };
    if (nhe) { const g = chetNhe(1.7, 0.9); dat(g, co); dai2.push(placed(blob(0.2, 0.2, 0.36, [0, 0, -0.3], 4).rotateX((90 - a) * RAD), th, 0.1, y, k)); continue; }
    dat(ongDai(0.24, 0.62), dai2); // đài hình ống
    if (no) { const c = petal({ L: 1.35, W: 0.95, claw: 0.4, m: 0.6, e: 0.6, er: 0.2, ek: 2.2, ang: [[0, 88], [0.45, 74], [1, 28]], cup: -0.18, fold: 0.18, nu: 7, nv: 5, ph: i }); c.translate(0, 0.08, -0.4); dat(c, co); for (const e of [-1, 1]) { const w = petal({ L: 1.15, W: 0.42, claw: 0.35, m: 0.6, e: 0.5, er: 0.2, ek: 2, ang: [[0, 92], [1, 84]], cup: 0.2, nu: 5, nv: 3, ph: i + e }); w.rotateZ(e * 1.15); w.translate(e * 0.13, -0.02, -0.4); dat(w, tr); } }
    else { dat(blob(0.17, 0.19, 0.5, [0, 0, -0.72], 7), co); } }
  return [[merge(co), '#e294e2', () => tissue({ tex: { stops: [[0, '#f2dcec'], [0.35, '#d99ad6'], [1, '#b765bd']], veins: 9, vein: 'rgba(130,50,140,0.35)' }, glow: 0.2 })], ...(tr.length ? [[merge(tr), '#e6bde2', () => tissue({ color: '#e6bde2', glow: 0.2 })]] : []), [merge([truc, ...dai2]), '#7d8c52', () => tissue({ color: '#84935a' })]];
}
/** Chùm quả đậu cong hình liềm, chụm dày ở đầu cuống. */
export function chumQuaCamThao(nhe, rnd) {
  const L = [], n = nhe ? 7 : 11, tr = ong([[0, 0, 0], [0, 4.2, 0]], 0.1, 3, nhe ? 3 : 7);
  for (let i = 0; i < n; i++) { const g = ong([[0, 0, 0], [0, 0.1, -0.9], [0, 0.55, -1.9], [0, 1.45, -2.7]], (t) => 0.04 + 0.3 * sin(PI * min(1, t * 0.93 + 0.06)) ** 0.8 * (nhe ? 1 : 1 + 0.12 * sin(t * 34)), nhe ? 4 : 26, nhe ? 4 : 10); g.scale(0.62, 1, 1); L.push(placed(g, i * 137.5, 0.05, 2.5 + 1.7 * i / n, 0.8 + 0.3 * rnd())); }
  return [[merge(nhe ? [tr, ...L] : L), '#8f7a45', () => tissue({ color: '#94814a', rough: 0.9, bump: 1.4 })], ...(nhe ? [] : [[tr, '', () => tissue({ color: '#84935a' })]])];
}
export const THAN_CAMTHAO = { color: '#ffffff', rough: 0.7, tex: { stops: [[0, '#8a6a44'], [0.18, '#8d8a50'], [1, '#86a850']], veins: 9, parallel: true, vein: 'rgba(80,70,30,0.2)' } };

// ── Gừng ───────────────────────────────────────────────────────────────────
export function laGungCanh(i, nhe) {
  const [L, W, a, m] = [[23, 2.7, [[0, 38], [0.4, 60], [1, 116]], '#3f7a2e'], [24, 2.8, [[0, 46], [0.4, 72], [1, 132]], '#386f2b'], [21, 2.5, [[0, 32], [0.4, 48], [1, 88]], '#478233'], [15, 1.8, [[0, 14], [0.5, 26], [1, 58]], '#6da043']][i];
  return [[uon(laGung(L, W, { ph: i * 1.7 }), L, a, 0.22), m, () => laGungMat(m)]];
}
/** Bông gừng cao khoảng 4,8 cm: lá bắc lục nhạt mép vàng, lợp lên nhau. Gốc bông ở (0,0,0). gia: lúc mang quả. */
export function bongGung(nhe, gia) {
  const L = [[], []], n = nhe ? 16 : 26;
  for (let i = 0; i < n; i++) { const s = i / (n - 1), k = 1 - 0.42 * s, r = 0.98 * sin(PI * (0.2 + 0.72 * s)) ** 0.8, g = petal({ L: 2.5 * k, W: 2.1 * k, claw: 0.72, m: 0.5, e: 0.3, er: 0.14, ek: 1.2, cup: 0.5, crisp: 0.004, wave: 0.015, ang: gia ? [[0, 52], [0.4, 20], [1, 4]] : [[0, 44], [0.4, 8], [1, -20 - 14 * s]], nu: nhe ? 6 : 20, nv: nhe ? 5 : 16, ph: i }); L[i % 3 ? 0 : 1].push(placed(g, i * 137.5, r * 0.62, 3.1 * s ** 1.05)); }
  const m = (a, b, c) => () => tissue({ tex: { stops: [[0, a], [0.75, b], [0.93, c], [1, gia ? '#8a5a3a' : '#e6d79a']], veins: 17, parallel: true, vein: gia ? 'rgba(120,60,30,0.25)' : 'rgba(70,110,40,0.28)' }, rough: 0.5, coat: 0.15, glow: 0.06 });
  return [[merge([...L[0], blob(0.62, 1.9, 0.62, [0, 1.9, 0], nhe ? 6 : 14)]), '#9dbb62', gia ? m('#a9a45c', '#b98f56', '#a8683f') : m('#8fb056', '#a5c06c', '#c9cf86')], [merge(L[1]), '#b6c873', gia ? m('#b0a660', '#b07a4a', '#9a5638') : m('#9dba60', '#b5c97a', '#d6d592')]];
}
/** Cán bông: mảnh, bọc các bẹ vảy lợp nhau. pts: từ gốc tới đỉnh cán (cm). */
export function canBongGung(pts, nhe) {
  const q = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), be = [], n = nhe ? 0 : 6;
  for (let i = 0; i < n; i++) { const t = 0.02 + 0.9 * i / n, p = q.getPoint(t), T = q.getTangent(t), a0 = i * PI + 0.5, r = 0.36 - 0.012 * i, g = tube({ prof: [[0.27, 0], [r, 0.5], [r + 0.01, 1.6], [r + 0.07, 2.7]], edge: (th) => 0.66 + 0.34 * (0.5 + 0.5 * cos(th - a0)) ** 1.4, nu: 14, nv: 30 }); g.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, T), V(1, 1, 1))); be.push(g); }
  return { can: [[ong(q.getPoints(16), nhe ? 0.36 : 0.27, nhe ? 5 : 40, nhe ? 5 : 12), '#8fae5c', () => tissue({ color: '#9ab466', rough: 0.55 })]], be: be.length ? [[merge(be), '', () => tissue({ tex: { stops: [[0, '#c9b98a'], [0.3, '#b9c386'], [1, '#93b05c']], veins: 13, parallel: true, vein: 'rgba(90,110,50,0.28)' }, rough: 0.6, glow: 0.05 })]] : [] };
}
/** Hoa gừng của bản nhẹ: ba thuỳ tràng lục vàng, cánh môi tím. */
export const hoaGungNhe = () => { const p = (L, W, th, a) => petal({ L, W, claw: 0.4, m: 0.5, e: 0.2, er: 0.1, ek: 1, cup: 0.3, ang: [[0, 30], [1, a]], nu: 4, nv: 3 }).rotateY(-th * RAD).translate(0, 1.9, 0); return [[merge([ong([[0, 0, 0], [0, 1, 0], [0, 2, 0]], 0.13, 2, 4), p(1.8, 0.8, 0, 60), p(1.7, 0.5, 120, 95), p(1.7, 0.5, 240, 95)]), '#e6d98f'], [p(1.3, 1.1, 180, 110), '#6e2f52']]; };
/** Các hoa đang nở nhô ra giữa lá bắc: [gốc hoa, hướng, cỡ]. */
export const HOA_GUNG = [[[0.35, 1.5, 0.35], [0.55, 0.85, 0.62], 0.95], [[-0.3, 2.3, 0.28], [-0.62, 0.95, 0.4], 0.86]];

// ═══ CÀNH ═══════════════════════════════════════════════════════════════════
/** Đính một lá mẫu vào thân: th góc quanh thân, nga lật phiến quanh trục lá. */
function dinhLa(b, tpl, { th, y, r = 0.1, k = 1, nga = 0, goc = 60, nghieng = 0 }) {
  const g = new THREE.Group(); tpl.forEach(({ geo, mat }) => g.add(mesh(geo, mat))); g.scale.setScalar(k);
  if (nghieng) g.rotateX(nghieng * RAD); if (nga) g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, cos(goc * RAD), -sin(goc * RAD)), nga * RAD));
  const h = b.add({ part: 'la', w: 'L', fixed: true, th, r, y }, g); b.bam(h, th, r, y); return h;
}
const ganThan = (b, y) => { const [x, z] = b.tam(y); return [x, y, z]; };

function bacHa(qua) {
  const b = new Canh({ tilt: 4, lean: 3, dir: [0.12, 0.34, 1] }), rnd = rng('bac ha canh'), LA = [0, 1, 2, 3].map((i) => gan(laBacHaCanh(i))), r = 0.2;
  b.truc([[0.7, -12.6, 0.3], [0.1, -7, 0], [0, 0, 0], [0.25, 7.6, 0]], (t) => r * lerp(1.05, 0.45, t), tissue({ ...THAN_BACHA, tex: { ...THAN_BACHA.tex, stops: [[0, '#8a6a4c'], [0.35, '#86a650'], [1, '#97bd5c']] } }), 16); thanVuong(b.organs.at(-1).children[0].children[0].geometry, r);
  const K = Object.fromEntries((qua ? ['qua', 'tan', 'nu'] : ['no', 'tan', 'nu']).map((k) => [k, [0, 1].map(() => gan(vongBacHa(k, false, rnd, 2.1)))]));
  [[-11.4, 0, 1, null], [-8.4, 1, 1.02, qua ? 'qua' : 'tan', 1.5], [-5.4, 0, 0.98, qua ? 'qua' : 'no', 1.5], [-2.6, 1, 0.92, qua ? 'qua' : 'no', 1.45], [0, 0, 0.84, qua ? 'qua' : 'no', 1.35], [2.3, 2, 0.76, qua ? 'tan' : 'no', 1.2], [4.3, 2, 0.62, qua ? 'tan' : 'nu', 1.15], [5.9, 3, 0.78, 'nu', 0.85]].forEach(([y, i, k, v, kv], j) => {
    [0, 180].forEach((q) => { const th = (j % 2 ? 72 : -18) + q + (rnd() - 0.5) * 12; dinhLa(b, LA[(i + (q && i < 2 ? 1 - 2 * i : 0))], { th, y, k: k * (0.94 + 0.12 * rnd()), nga: 34 * sin(th * RAD), nghieng: cos(th * RAD) < -0.5 ? -14 : 0 }); });
    if (v) b.dat(v === 'qua' ? 'qua-chin' : v === 'tan' && qua ? 'qua-non' : v === 'no' ? 'hoa' : v === 'tan' ? 'dai' : 'nu', K[v][j % 2], ganThan(b, y + 0.15), Y1, kv * (qua ? 0.84 : 0.88)); });
  const p = ganThan(b, 7.3); [[0, 0.8], [90, 0.56], [45, 0.36]].forEach(([th, k], i) => [0, 180].forEach((q) => b.add({ part: 'choi-la', w: 'N', fixed: true, th: th + q, r: 0, y: p[1] + i * 0.12 }, LA[3].map(({ geo, mat }) => mesh(geo.clone().scale(k, k, k).translate(p[0] * (q ? -1 : 1) * 0, 0, 0), mat))).position.add(V(p[0], 0, p[2]))));
  return b;
}

function diepCa(qua) {
  const b = new Canh({ tilt: 2, lean: -3, dir: [0.1, 0.5, 1] }), rnd = rng('diep ca canh'), LA = [0, 1, 2, 3].map((i) => gan(laDiepCa(i))), N = [-9.4, -6.6, -3.9, -1.4, 0.9, 2.9], T = tissue({ color: '#83984a' });
  b.truc([[-0.5, -11.6, 0], ...N.map((y, i) => [(i % 2 ? 0.16 : -0.16), y, 0]), [0.05, 4.2, 0]], (t) => 0.2 * (1.1 - 0.45 * t), tissue({ ...THAN_DIEP, tex: { ...THAN_DIEP.tex, stops: [[0, '#a5694f'], [0.4, '#8c6a42'], [0.7, '#7a8a41'], [1, '#7fa348']] } }));
  const cu = [], kem = []; // lá mọc cách; cuống lá có bẹ (lá kèm dính vào cuống)
  N.forEach((y, i) => { const th = i % 2 ? 78 : 282, t = ganThan(b, y), k = [5.6, 6.4, 6.6, 6, 4.8, 3.2][i], l = [2.6, 2.9, 2.6, 2.1, 1.5, 0.9][i], th2 = th + (rnd() - 0.5) * 30 + (th < 180 ? 34 : -34) * (i % 3 === 0 ? 1 : 0.4), D = V(sin(th2 * RAD), 0, -cos(th2 * RAD)), P = V(...t), e = P.clone().addScaledVector(D, l * 0.74).add(V(0, l * 0.62, 0));
    cu.push(ong([P, P.clone().addScaledVector(D, l * 0.3).add(V(0, l * 0.36, 0)), e], 0.085, 12, 8)); kem.push(petal({ L: 1.1, W: 0.62, claw: 0.9, m: 0.3, e: 0.4, er: 0.2, ek: 2, cup: 1, ang: [[0, 20], [1, 34]], nu: 10, nv: 8 }).translate(0, 0, -0.12).rotateY(-th2 * RAD).translate(...t));
    const g = new THREE.Group(); LA[i === 2 ? 2 : i % 2].forEach(({ geo, mat }) => g.add(mesh(geo, mat))); g.scale.setScalar(k); g.rotateX(0.2); g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, -1), (th < 180 ? 1 : -1) * 32 * RAD)); const h = b.add({ part: 'la', w: 'L', fixed: true, th: th2 }, g); h.position.copy(e); });
  b.add({ part: 'cuong-la', w: 'U', fixed: true }, mesh(merge(cu), T)).userData.organ.n = N.length; b.add({ part: 'la-kem', w: 'N', fixed: true }, mesh(merge(kem), tissue({ color: '#a9b272', trans: 0.5, glow: 0.12 })));
  const B = gan(bacDiepCa(false, qua)), H = gan(bongDiepCa(false, rnd)), F = [[[0.05, 4.1, 0], [0.5, 6.7, 0.5], [0.12, 1, 0.12], 1], [ganThan(b, 2.9), [-2.3, 5.6, 1], [-0.42, 1, 0.3], 0.8]];
  if (qua) { const Q = quaK('diep-ca:qua', { giu: ['manh-vo', 'voi'], k: 0.22 }), ds = [[H[0], 0]].map(([t]) => [[t], O, Y1, 1]); for (let i = 0; i < 74; i++) { const y = (i + 0.5) / 74, a = i * 137.5, d = huong(a, lerp(84, 34, max(0, (y - 0.72) / 0.28))), R = 0.2 * (1 - 0.3 * y); ds.push([Q, [d[0] * R, 0.12 + 1.8 * y, d[2] * R], d, 0.92 - 0.2 * y]); } const G = gop(ds); F.forEach(([, p, d, k]) => b.dat('la-bac', B, p, d, k * 0.9).dat('qua-chin', G, p, d, k * 1.12)); }
  else F.forEach(([, p, d, k]) => b.dat('la-bac', B, p, d, k).dat('hoa', H, p, d, k));
  const non = ganThan(b, 4); [[200, 1.9], [330, 1.3]].forEach(([th, k]) => b.add({ part: 'choi-la', w: 'N', fixed: true, th }, LA[3].map(({ geo, mat }) => mesh(geo.clone().scale(k, k, k), mat))).position.set(...non));
  return b.cuong(F.map(([a, p, d]) => [a, p, d]), 0.1, xanh('#8a9a4c'));
}

function camThao(qua) {
  const b = new Canh({ tilt: 2, lean: 2, dir: [0.05, 0.4, 1] }), LA = [0, 1, 2, 3].map((i) => gan(laCamThao(i))), rnd = rng('cam thao canh');
  b.truc([[0.5, -13, 0], [0, -6, 0], [0.15, 1, 0], [0, 8.6, 0]], (t) => 0.25 * (1.1 - 0.68 * t), tissue(THAN_CAMTHAO));
  const N = [[-11, 76, 1, 0.92], [-7.9, 292, 0, 1], [-4.9, 64, 2, 0.98], [-2, 300, 0, 0.92], [0.8, 82, 2, 0.8], [3.4, 282, 0, 0.7], [5.6, 70, 3, 1.25], [7.2, 290, 3, 1]];
  N.forEach(([y, th, i, k]) => dinhLa(b, LA[i], { th, y, k, nga: 44 * sin(th * RAD), goc: 70 }));
  [[60, 0.8, 0], [200, 0.62, 0.3], [310, 0.42, 0.5]].forEach(([th, k, y]) => b.add({ part: 'choi-la', w: 'N', fixed: true, th, y: 8.4 + y * 0.3 }, LA[3].map(({ geo, mat }) => mesh(geo.clone().scale(k, k, k), mat))));
  const kem = [], sp = petal({ L: 0.7, W: 0.22, claw: 0.8, m: 0.2, e: 0.05, er: 0.05, ek: 1, ang: 24, nu: 6, nv: 4 }); N.forEach(([y, th]) => { const t = ganThan(b, y); [-38, 38].forEach((d) => kem.push(sp.clone().translate(0, 0, -0.14).rotateY(-(th + d) * RAD).translate(...t))); }); b.add({ part: 'la-kem', w: 'N', fixed: true }, mesh(merge(kem), xanh('#8fa65a')));
  if (!qua) { // hoa lấy từ mẫu hoa đơn; dưới nở trước, ngọn còn nụ
    const F = khuon('cam-thao', 0.1), dai = tissue({ tex: { stops: [[0, '#8f9c5a'], [1, '#8d7a60']], veins: 5 } }), tim = tissue({ tex: { stops: [[0, '#ead6ea'], [0.6, '#c78fcb'], [1, '#a765b6']], veins: 7, vein: 'rgba(120,50,130,0.25)' }, glow: 0.2 }), nu = manh([ongDai(0.21, 0.8).rotateX(PI / 2), dai], [blob(0.17, 0.42, 0.2, [0, 0.86, 0], 9), tim]);
    [[-7.9, 226, 34, 4.6, 5.2, 1], [-4.9, 142, 34, 4.4, 5, 0.98], [-2, 214, 26, 3.4, 4, 0.9], [0.8, 130, 20, 2.6, 3, 0.78], [3.4, 236, 14, 1.6, 2, 0.62]].forEach(([y, th, n, tran, dai2, k], q) => {
      const p = ganThan(b, y), d = huong(th, 38), H = [], U = [], truc = ong([[0, 0, 0], [0.1, (tran + dai2) * 0.5, 0], [0, tran + dai2, 0]], (t) => 0.1 * (1.1 - 0.6 * t), 20, 8), het = q > 2 ? 0 : 0.62;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 137.5, no = t < het, h = huong(a, lerp(78, 18, t)), Y = tran + dai2 * t; (no ? H : U).push([no ? F : nu, [h[0] * 0.12, Y, h[2] * 0.12], h, no ? 0.98 : lerp(q > 2 ? 0.86 : 0.95, 0.3, (t - het) / (1 - het))]); }
      b.dat('truc', manh([truc, xanh('#8a9a58')]), p, d, k); if (H.length) b.dat('hoa', gop(H), p, d, k); b.dat('nu', gop(U), p, d, k); });
    return b;
  }
  const giu = ['manh-vo', 'mo-qua', 'gai'], chin = quaK('cam-thao:qua', { giu, k: 0.3 }), non = quaK('cam-thao:qua', { giu, k: 0.3, son: { 'manh-vo': tissue({ color: '#9aab5c', rough: 0.8, bump: 1.2 }), 'mo-qua': xanh('#9aab5c') } }), lat = (K) => K.map(({ geo, mat }) => ({ geo, mat }));
  [[-7.9, 226, 13, 1, chin], [-4.9, 142, 12, 0.96, chin], [-2, 214, 9, 0.84, non], [0.8, 130, 7, 0.66, non]].forEach(([y, th, n, k, K]) => { const p = ganThan(b, y), d = huong(th, 48), ds = [], tran = 4, cu = [ong([[0, 0, 0], [0.08, 3, 0], [0, 7, 0]], (t) => 0.12 * (1.1 - 0.6 * t), 16, 8)];
    for (let i = 0; i < n; i++) { const a = i * 137.5, t = i / (n - 1), h = huong(a, lerp(98, 42, t)), Y = tran + 2.7 * t; ds.push([lat(K), [h[0] * 0.3, Y + 0.05, h[2] * 0.3], h, 0.86 + 0.16 * rnd()]); cu.push(ong([[0, Y, 0], [h[0] * 0.34, Y + 0.05, h[2] * 0.34]], 0.05, 3, 5)); }
    b.dat('truc', manh([merge(cu), xanh('#8f8a55')]), p, d, k).dat(K === chin ? 'qua-chin' : 'qua-non', gop(ds), p, d, k); });
  return b;
}

/** Một khúc thân rễ có ngấn vòng, đầu tròn. */
function khucGung(ds, r, dau) {
  const q = new THREE.CatmullRomCurve3(ds.map((p) => V(...p))), rnd = rng('khuc' + r + ds[0]), L = q.getLength(), vong = []; for (let u = 0.08; u < 0.82; u += (0.55 + 0.5 * rnd()) / L) vong.push(u);
  return ong(q.getPoints(20), (t) => r * (0.96 + 0.1 * sin(t * 6 + r * 9) + 0.04 * sin(t * 17) - 0.1 * vong.reduce((s, u) => max(s, Math.exp(-(((t - u) * L / 0.09) ** 2))), 0)) * (t > 0.84 ? sqrt(max(0.02, 1 - ((t - 0.84) / 0.162) ** 2)) : 1) * (dau && t < 0.09 ? sqrt(max(0.02, 1 - ((0.09 - t) / 0.0905) ** 2)) : dau || t > 0.12 ? 1 : 0.72 + 2.3 * t), Math.round(L * 12), 24);
}
function gung(qua) {
  const b = new Canh({ tilt: 2, dir: [0.12, 0.3, 1] }), LA = [2, 3].map((i) => gan(laGungCanh(i)));
  const DA = tissue({ color: '#ffffff', rough: 0.68, coat: 0.12, bump: 1.1, glow: 0.05, tex: { stops: [[0, '#cba65a'], [0.4, '#e3c472'], [0.84, '#efd68a'], [1, '#f1dfae']], veins: 0, crepe: true, spots: { n: 160, from: 0, to: 0.8, color: 'rgba(140,96,48,0.22)', r: 9 } } });
  b.add({ part: 'cu', w: 'N', fixed: true }, mesh(merge([khucGung([[-6.4, -1.5, 0.2], [-3.4, -1.9, 0], [0.2, -1.6, 0.2], [3.4, -1.9, 0], [6.2, -1.2, -0.4]], 1.15, true), khucGung([[-3.2, -1.7, 0], [-4, -0.6, -0.5], [-4.1, 0.55, -0.7]], 0.82), khucGung([[0.4, -1.5, 0.2], [1.1, -0.7, 0.7], [1.3, 0.2, 0.9]], 0.72), khucGung([[3, -1.8, 0], [4.4, -2.5, 1], [5.4, -2.6, 1.7]], 0.74), khucGung([[-1.4, -1.8, 0.2], [-2.2, -2.7, 1], [-3, -3, 1.6]], 0.68)]), DA));
  const re = [], rnd = rng('re gung canh'); for (let i = 0; i < 16; i++) { const x = lerp(-5.6, 5.2, (i + rnd()) / 16), l = 2.4 + 2.4 * rnd(), a = rnd() * 6.283; re.push(ong([[x, -2.3, 0.1], [x + cos(a) * 0.4, -2.6 - l * 0.4, sin(a) * 0.5], [x + cos(a) * 0.9 + (rnd() - 0.5) * 0.6, -2.4 - l, sin(a) * 1]], (t) => 0.1 * (1.05 - 0.8 * t), 12, 6)); } b.add({ part: 're', w: 'N', fixed: true }, mesh(merge(re), tissue({ color: '#c49a63', rough: 0.8 })));
  // chồi lá non: thân giả do bẹ lá cuộn
  const S = [[-4.1, 0.2, -0.7], [-4.3, 3, -0.8], [-4.7, 8, -0.9], [-5.1, 12.5, -1]], q = new THREE.CatmullRomCurve3(S.map((p) => V(...p)));
  b.add({ part: 'than', w: 'N', fixed: true }, mesh(ong(q.getPoints(12), (t) => 0.5 * (1.15 - 0.72 * t), 40, 14), tissue({ color: '#ffffff', rough: 0.55, coat: 0.15, tex: { stops: [[0, '#e6a095'], [0.08, '#e3b7a0'], [0.2, '#c3cf8c'], [0.4, '#86ae54'], [1, '#6a9c40']], veins: 15, parallel: true, vein: 'rgba(50,90,30,0.22)' } })));
  [[0.42, 262, 0, 0.42], [0.6, 82, 0, 0.5], [0.78, 262, 0, 0.52], [0.92, 82, 0, 0.42], [0.985, 262, 1, 0.42], [1, 100, 1, 0.3]].forEach(([t, th, i, k]) => { const p = q.getPoint(t), g = new THREE.Group(); LA[i].forEach(({ geo, mat }) => g.add(mesh(geo, mat))); g.scale.setScalar(k); g.quaternion.setFromAxisAngle(V(0, cos(50 * RAD), -sin(50 * RAD)), 40 * sin(th * RAD) * RAD); b.add({ part: 'la', w: 'L', fixed: true, th }, g).position.copy(p); });
  // bông trên cán riêng mọc từ thân rễ, không mang lá
  const { can, be } = canBongGung([[1.3, 0, 0.9], [1.7, 3.6, 1], [2.2, 7.6, 0.9], [2.6, 10.8, 0.8]]); const P = [2.6, 10.6, 0.8], D = [0.1, 1, -0.02];
  gan(can).forEach(({ geo, mat }) => b.add({ part: 'truc', w: 'T', fixed: true }, mesh(geo, mat))); gan(be).forEach(({ geo, mat }) => b.add({ part: 'be-la', w: 'N', fixed: true }, mesh(geo, mat)));
  b.dat('la-bac', gan(bongGung(false, qua)), P, D, 1);
  if (!qua) { const F = khuon('gung', 0.45); HOA_GUNG.forEach(([p, d, k]) => b.dat('hoa', F, [P[0] + p[0], P[1] + p[1], P[2] + p[2]], d, k)); return b; }
  const Q = quaK('gung:qua', { giu: ['manh-vo', 'dai'], k: 0.45 });
  [[20, 1, 48, 0.92], [160, 0.7, 60, 0.9], [235, 1.6, 52, 0.9], [120, 2, 44, 0.84], [190, 2.5, 34, 0.84], [290, 2.7, 40, 0.76]].forEach(([th, y, a, k]) => { const d = huong(th, a), r = 0.75; b.dat('qua-chin', Q, [P[0] + d[0] * r, P[1] + y, P[2] + d[2] * r], d, k); });
  return b;
}

Object.assign(FLOWERS, {
  'bac-ha:canh': () => bacHa(), 'gung:canh': () => gung(), 'diep-ca:canh': () => diepCa(), 'cam-thao:canh': () => camThao(),
  'bac-ha:canh-qua': () => bacHa(true), 'gung:canh-qua': () => gung(true), 'diep-ca:canh-qua': () => diepCa(true), 'cam-thao:canh-qua': () => camThao(true),
});
