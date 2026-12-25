// ─────────────────────────────────────────────────────────────────────────
// CÀNH MANG QUẢ của 24 loài (mã "<loài>:canh-qua"): quả đính ở đâu, hướng nào, chín theo thứ tự nào.
// Thân và lá lấy lại từ cành mang hoa, quả lấy lại từ mẫu Quả với lưới thưa hơn, nên cùng một loài
// thì hai mục luôn khớp nhau. Cỡ quả, hướng quả theo Flora of China; số quả trên cành là phần dựng hình.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, laCaPhe, laCaPheMat, petal, tube, sweep, blob, merge, tissue, mesh, rng, lerp, chiTiet, mucChiTiet, spine } from './botany.js';
import { FLOWERS } from './flowers.js';
import { ichMau, laBuoi, manh, gop, Canh, xanh, huong, laMat, ngon, moDau, moMat } from './canh.js';
import { chumKep, daiMach } from './canh-2.js';
import { tron, dac, cuc, mau, van } from './qua-hat.js';

const RAD = Math.PI / 180, { sin, cos, PI, max, min } = Math, O = [0, 0, 0], Y1 = [0, 1, 0];
const V3 = (p) => new THREE.Vector3(...p), cong = (p, d, k) => p.map((x, i) => x + d[i] * k);

/** Cắt ngang khúc nằm dưới cao độ y0 (như cắt ngắn cành); mép cắt phẳng. */
function xen(o, y0) {
  o.updateWorldMatrix(true, true); const p = new THREE.Vector3(), nguoc = new THREE.Matrix4();
  o.traverse((m) => {
    if (!m.isMesh) return; nguoc.copy(m.matrixWorld).invert(); m.geometry = m.geometry.clone(); // hình có thể dùng chung cho nhiều lá, nhiều hoa
    const a = m.geometry.attributes.position, i = m.geometry.index.array, thap = new Uint8Array(a.count), out = [];
    for (let k = 0; k < a.count; k++) { p.fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld); if (p.y < y0) { thap[k] = 1; p.y = y0; p.applyMatrix4(nguoc); a.setXYZ(k, p.x, p.y, p.z); } }
    for (let k = 0; k < i.length; k += 3) if (!(thap[i[k]] && thap[i[k + 1]] && thap[i[k + 2]])) out.push(i[k], i[k + 1], i[k + 2]);
    m.geometry.setIndex(out);
  });
}
/** Cành mang hoa đã bỏ hoa, nụ và các phần trong `bo`; cắt bỏ khúc dưới y0; boLa: bỏ lá ở cao độ này vì che mất quả. */
function goc(id, bo, y0, boLa) {
  const b = FLOWERS[id](), het = ['hoa', 'nu', 'hoa-duc', 'hoa-cai', ...bo];
  b.organs = b.organs.filter((o) => { const g = o.userData.organ; if (het.includes(g.part) || (g.part === 'la' && o.position.y === boLa) || (y0 !== undefined && g.part === 'la' && o.position.y < y0 && o.position.y !== 0)) { o.removeFromParent(); return false; } return true; });
  if (y0 !== undefined) b.organs.forEach((o) => { if (['truc', 'la', 'la-kem', 'cuong'].includes(o.userData.organ.part) && (o.userData.organ.part !== 'la' || !o.position.y)) xen(o, y0); });
  return b;
}
/** Quả làm khuôn: gốc ở (0,0,0), đỉnh quả theo +Y. giu: các phần cần giữ; mo: độ bung của mảnh vỏ (0–1); son: đổi chất liệu theo tên phần; loc: chọn theo thứ tự. */
export function quaK(id, { giu, k = 0.45, mo = 0, son = {}, loc, dy = 0 } = {}) {
  const c0 = mucChiTiet(); chiTiet(k * c0); const b = FLOWERS[id](); chiTiet(c0); const G = new Map(), L = new THREE.Matrix4(); if (b.treo) L.makeRotationX(PI); L.premultiply(new THREE.Matrix4().makeTranslation(0, dy, 0));
  b.organs.forEach((o, i) => { const g = o.userData.organ; if ((giu && !giu.includes(g.part)) || (loc && !loc(g, i))) return;
    if (mo && g.quay) o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), g.quay * mo * RAD));
    o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; const t = son[g.part] || m.material, key = son[g.part] ? g.part : [t.map?.uuid, t.color.getHex(), t.roughness, t.side].join(); if (!G.has(key)) G.set(key, { mat: t, gs: [] }); G.get(key).gs.push(m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(L)); }); });
  return [...G.values()].map(({ mat, gs }) => ({ geo: merge(gs), mat }));
}
/** Dời khuôn cho điểm gần gốc toạ độ nhất về đúng gốc, để đầu cuống chạm quả. */
const chamGoc = (tpl) => { const p = new THREE.Vector3(), g = new THREE.Vector3(0, 1e3, 0); tpl.forEach(({ geo }) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) if (p.fromBufferAttribute(a, i).lengthSq() < g.lengthSq()) g.copy(p); }); tpl.forEach(({ geo }) => geo.translate(-g.x, -g.y, -g.z)); return tpl; };
const mot = (geo, mat) => manh([geo, mat]), xoayY = (tpl, a) => tpl.map(({ geo, mat }) => ({ geo: geo.clone().rotateY(a * RAD), mat }));
const vanV = (a, b, c, o = {}) => van([[0, a], [0.55, b], [1, c]], { veins: 9, vein: 'rgba(90,120,50,0.22)', rough: 0.5, coat: 0.2, ...o });
/** Gom quả chín, quả non và cuống của cụm quả nhiều nhánh. */
const xepQua = (b, ra, C) => { if (ra.h.length) b.dat('qua-chin', gop(ra.h), O, Y1); if (ra.n.length) b.dat('qua-non', gop(ra.n), O, Y1); b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(ra.c), C)); return b; };
/** Đặt quả và cuống: ds [[phần, khuôn, gốc cuống, gốc quả, hướng quả, cỡ]…]. */
const treo = (b, ds, r, C) => { ds.forEach(([part, K, , p, d, k = 1]) => b.dat(part, K, p, d, k)); return b.cuong(ds.map(([, , a, p, d]) => [a, p, d]), r, C); };

// ── Quả ở nách lá, chạc cành ────────────────────────────────────────────────
function damBut() {
  const b = goc('dam-but:canh', ['cuong'], -7), C = xanh(0x8a9a50), xanhV = vanV('#7f9a4c', '#9ab45e', '#86a04e'), xanhD = xanh(0x6f9447);
  const no = quaK('dam-but:qua', { giu: ['manh-vo', 'vach', 'hat', 'dai'], mo: 0.42 }), kin = quaK('dam-but:qua', { giu: ['manh-vo', 'dai'], son: { 'manh-vo': xanhV, dai: xanhD } }), nau = quaK('dam-but:qua', { giu: ['manh-vo', 'dai'] });
  return treo(b, [['qua-chin', no, [0.05, -3.1, 0], [1.2, -2.2, 3.6], [0.3, 0.62, 1], 1.05], ['qua-chin', nau, [0.1, 1.7, 0], [3, 3.6, 1.8], [0.55, 0.85, 0.5]], ['qua-non', kin, [0.1, 3.9, 0], [-2.5, 6, 1.9], [-0.5, 0.95, 0.4], 0.9], ['qua-non', kin, [0.05, 7.4, 0], [0.4, 9, 1.5], [0.15, 1, 0.4], 0.55]], 0.11, C);
}
function duaCan() {
  const b = goc('dua-can:canh', ['cuong']), T = xanh(0x8a9a58), nau = van([[0, '#a08a58'], [0.6, '#b59c66'], [1, '#8c7446']], { veins: 13 });
  const chin = quaK('dua-can:qua', { giu: ['qua-dai', 'hat', 'dai'], k: 0.55, son: { 'qua-dai': nau } }), mot1 = quaK('dua-can:qua', { giu: ['qua-dai'], loc: (g, i) => i === 0, k: 0.55 }), dai = quaK('dua-can:qua', { giu: ['dai'] }), non = gop([[mot1, O, Y1, 1], [xoayY(mot1, 180), O, Y1, 1], [dai, O, Y1, 1]]);
  return treo(b, [['qua-chin', xoayY(chin, 78), [0, -4.8, 0], [-0.75, -4.1, 0.75], [-0.5, 1, 0.5]], ['qua-non', xoayY(non, 60), [0, -2.2, 0], [0.5, -1.7, 0.85], [0.7, 0.9, 0.8], 0.95], ['qua-non', xoayY(non, 90), [0, 0.9, 0], [0.05, 1.7, 0.12], [-0.1, 1, 0.12], 0.72]], 0.055, T);
}
function caDocDuoc() { // cuống cong xuống nên quả rủ; quả ở chạc dưới chín trước
  const b = goc('ca-doc-duoc:canh', ['cuong'], -9.5, -1.4), T = xanh(0x6f7050, { rough: 0.55 }), n = ngon(laMat('#4a7030', { n: 5, rough: 0.6, coat: 0.05 }), { L: 3.6, W: 1.7, r: 0.24 }), chin = quaK('ca-doc-duoc:qua-gia', { giu: ['manh-vo', 'vach', 'hat', 'dai'], k: 0.6 }), non = quaK('ca-doc-duoc:qua', { giu: ['manh-vo', 'dai'], k: 0.55 });
  b.dat('choi-la', n, [-9.4, 13.2, -1.6], [-0.35, 1, 0.1]).dat('choi-la', n, [10, 11.8, -2], [0.4, 1, 0.1]);
  return treo(b, [['qua-chin', chin, [0, -0.3, 0.2], [0.3, -0.9, 3], [0.05, -0.62, 1], 1.1], ['qua-non', non, [-5.6, 6, -1], [-5.3, 4.9, 1.5], [-0.05, -1, 0.35], 1], ['qua-non', non, [7.4, 7.1, -1.7], [7.5, 6.2, 0.7], [0.08, -1, 0.35], 0.85], ['qua-non', non, [-9.4, 13.3, -1.6], [-9.9, 13, 0.1], [-0.3, -1, 0.5], 0.45]], 0.2, T);
}
function muopDang() {
  const b = goc('muop-dang:canh', ['la-bac', 'cuong']), T = xanh(0x8aae5c), N = [[-8, 1.6, 0], [0, 0.4, 0.3], [8, 1.8, 0]];
  const giu = ['manh-vo'], X = tissue({ tex: { stops: [[0, '#a9c85a'], [0.5, '#6fa238'], [1, '#5c9130']], veins: 0 }, rough: 0.4, coat: 0.35, glow: 0.1 }), chin = quaK('muop-dang:qua', { giu: ['manh-vo', 'ao-hat'], k: 0.55, mo: 1.1 }), non = quaK('muop-dang:qua', { giu, k: 0.5, son: { 'manh-vo': X } });
  treo(b, [['qua-non', non, N[1], [1.4, -3.6, 1.6], [0.06, -1, 0.08], 0.92], ['qua-chin', chin, N[0], [-8.7, -2.6, 1.2], [-0.12, -1, 0.12], 0.8], ['qua-non', non, N[2], [9.2, -1.6, 1.2], [0.1, -1, 0.14], 0.36]], 0.11, T);
  return b.cuong([[N[0], [-9.4, 6.2, 1], [-0.3, 0.5, 1]], [N[1], [1.6, 5.2, 1.4], [0.1, 0.55, 1]], [N[2], [10, 6, 0.6], [0.35, 0.5, 1]]], 0.07, T); // cuống lá
}
function dao() { // quả sát cành, ra cùng lá
  const b = goc('dao:canh', ['choi-la']), M = laMat('#4c7f30', { n: 11, coat: 0.35, rough: 0.42, vein: 'rgba(206,224,150,0.42)' }), rnd = rng('dao canh qua');
  b.lean = -30; b.dir = [0.1, 0.16, 1];
  [[-8.8, 70], [-7.4, 262], [-5.4, 20], [-3.6, 300], [-2.2, 96], [-0.6, 250], [1.4, 40], [2.8, 290], [4, 110], [5.6, 220], [6.8, 70], [8, 300], [8.9, 150], [9.6, 20]].forEach(([y, th], i) => { const k = y > 7 ? lerp(0.85, 0.5, (y - 7) / 3) : 0.92 + 0.16 * rnd(); b.la(M, { L: 11 * k, W: 2.9 * k, pet: 1.1 * k, th, y, r: 0.18, a: 54 - (y > 6 ? 16 : 0), cong: 56, claw: 0.22, m: 0.42, e: 0.03, er: 0.015, ek: 1, serr: 0.05, sn: 26, fold: 0.2, wave: 0.05, rp: 0.06, nu: 52 }); });
  b.dat('choi-la', ngon(M, { L: 4.4, W: 1.2, r: 0.13 }), [0, 9.9, 0], [0, 1, 0.05]);
  const chin = quaK('dao:qua', { giu: ['vo-ngoai'], k: 0.7 }), uong = quaK('dao:qua', { giu: ['vo-ngoai'], k: 0.6, son: { 'vo-ngoai': tissue({ tex: { stops: [[0, '#dfe0a0'], [0.6, '#c9d183'], [1, '#d9a06e']], veins: 0 }, rough: 0.85, glow: 0.16, sheen: 1, sheenColor: 0xfff0e0 }) } });
  return treo(b, [['qua-chin', chin, [0, -4.4, 0], [0.5, -4.6, 0.55], [0.5, -0.45, 1], 1], ['qua-chin', chin, [0, 1.9, 0], [-0.45, 1.8, 0.4], [-0.95, -0.4, 0.75], 0.94], ['qua-non', uong, [0, 6.3, 0], [0.35, 6.2, 0.35], [1, -0.25, 0.7], 0.7]], 0.16, xanh(0x8a7a4a));
}
function buoi() { // quả nặng kéo cành trĩu xuống
  const b = new Canh({ tilt: 0, dir: [0.04, 0.12, 1] }), T = xanh(0x7c8a4a, { rough: 0.7 }), P = [[-14, 7.6, -1.4], [-7, 9.4, -0.8], [0, 8.8, -0.3], [5.4, 6, 0], [7, 3, 0.2]], c = new THREE.CatmullRomCurve3(P.map(V3)), M = laMat('#33631f', { n: 8, coat: 0.5, rough: 0.38, vein: 'rgba(186,214,112,0.42)' }), gan0 = xanh(0x93b84e);
  b.truc(P, (t) => 0.5 - 0.24 * t, T, 14);
  // lá mọc cách trên cành ngang: mặt trên ngửa lên, phiến hơi rủ
  [[0.04, 1, 1, 0.5], [0.13, -1, 0.95, 0.6], [0.22, 1, 1.05, 0.7], [0.31, -1, 0.9, 0.5], [0.42, 1, 1.05, 0.6], [0.5, -1, 0.95, 0.8], [0.59, 1, 1, 0.5], [0.68, 1, 0.95, 0.4], [0.76, -1, 0.9, 0.9], [0.84, 1, 0.98, 0.25], [0.92, 1, 0.85, 0.1]].forEach(([t, s, k, z], i) => { const p = c.getPoint(t), T0 = c.getTangent(t), d = [T0.x * 0.7 + (s > 0 ? 0.12 : -0.25), s > 0 ? 0.85 - 0.5 * t : 0.3, z], [la, gan] = laBuoi(k, { a: 14, cong: 44, ph: i * 1.3 }).map((g) => g.rotateY(PI)); b.dat('la', manh([la, M], [gan, gan0]), p.toArray(), d); });
  const chin = quaK('buoi:qua', { giu: ['vo-ngoai'], k: 0.75 }), non = quaK('buoi:qua', { giu: ['vo-ngoai'], k: 0.6, son: { 'vo-ngoai': tissue({ color: 0x8fb044, rough: 0.45, coat: 0.3, glow: 0.08 }) } });
  return treo(b, [['qua-chin', chin, [7, 3.1, 0.2], [7.3, 1.2, 0.6], [0.04, -1, 0.04]], ['qua-non', non, c.getPoint(0.42).toArray(), [-4.6, 7, 2], [-0.06, -1, 0.1], 0.58]], 0.28, T);
}
/** Chỗ đứng của n quả quanh một đốt cành cà phê: hai vòng khít nhau rồi mấy quả chen ra ngoài. d: hướng quả, p: gốc quả. */
export function chumCaPhe(n, rnd, r = 0.42) {
  const lech = rnd() * 360; return Array.from({ length: n }, (_, i) => { const [v, a, y, R] = i < 5 ? [i * 72, 58, 0.36, r] : i < 10 ? [i * 72 + 36, 112, -0.34, r] : [(i - 10) * 120 + 18, 88, 0, r + 0.72], h = lech + v + (rnd() - 0.5) * 16, d = huong(h, a + (rnd() - 0.5) * 14); return { p: [sin(h * RAD) * R, y + (rnd() - 0.5) * 0.14, -cos(h * RAD) * R], d, k: 0.9 + 0.16 * rnd() }; });
}
/** Màu quả cà phê từ non tới chín nẫu: [gốc, giữa, đỉnh]. */
export const MAU_CAPHE = { l: ['#6f9540', '#86a94e', '#7b9a45'], v: ['#a9b04a', '#d9b04c', '#d98a3c'], c: ['#d99a44', '#dc6a30', '#c23a26'], d: ['#c2282a', '#bf1d25', '#8f1520'], t: ['#6e1a2a', '#4a1528', '#2c1220'] };
function caPhe() { // quả bám kín từng đốt của đoạn cành già đã rụng lá, chín không đều; lá chỉ còn phía ngọn
  const b = new Canh({ tilt: 6, lean: -4, dir: [0.3, 0.5, 1] }), rnd = rng('ca phe qua'), T = xanh(0x7f9a55), M = laCaPheMat(), MN = laCaPheMat('#4d7f30'), DOT = [[-13, 'dtddtdcdtddtd'], [-10.1, 'ddcdtdddcdtdc'], [-7.2, 'dddtdcddvcdd'], [-4.3, 'dcdvdcdcldvcd'], [-1.4, 'cvdlcvclvdlcv'], [1.5, 'lvllclvllvl'], [4.4, 'lllllll']], K = {}, ra = { h: [], n: [], c: [] };
  const phinh = (y0, L, r0, r1, k) => (t) => { const y = y0 + L * t; return lerp(r0, r1, t) + k * [...DOT, [7.4], [9.8]].reduce((s, [q]) => s + Math.exp(-(((y - q) / 0.3) ** 2)), 0); };
  b.truc([[0, -15.5, 0], [0.2, -6, 0], [0, 3, 0], [0.1, 11.4, 0]], phinh(-15.5, 26.9, 0.24, 0.1, 0.05), T).truc([[0, -15.6, 0], [0.2, -6, 0], [0, 3, 0]], phinh(-15.6, 18.6, 0.3, 0.17, 0.07), mau(0x8d7d62, { rough: 0.95 })).dat('choi-la', ngon(MN, { L: 2.2, W: 0.7, n: 2, r: 0.1 }), [0.1, 11.3, 0], [0, 1, 0.05]);
  Object.entries(MAU_CAPHE).forEach(([k, [a, m, z]]) => { K[k] = quaK('ca-phe:qua', { giu: ['vo-ngoai'], k: 0.24, son: { 'vo-ngoai': tissue({ tex: { stops: [[0, a], [0.55, m], [1, z]], veins: 0 }, coat: 0.55, rough: 0.32, glow: 0.06 }) } }); });
  DOT.forEach(([y, ms], t) => { const [x, z] = b.tam(y); chumCaPhe(ms.length, rnd).forEach(({ p, d, k }, i) => { const c = t === 6 ? 0.62 : 1, q = [x + p[0] * (c < 1 ? 0.75 : 1), y + p[1] * c, z + p[2] * (c < 1 ? 0.75 : 1)]; (ms[i] === 'l' ? ra.n : ra.h).push([K[ms[i]], q, d, k * c]); ra.c.push(sweep([[x, y, z], q.map((v, j) => lerp([x, y, z][j], v, 0.6)), cong(q, d, 0.08)], 0.085, 5, 6)); }); });
  [[-1.4, 88, 13.5], [1.5, 94, 13], [4.4, 86, 11.5], [7.4, 94, 8.6], [9.8, 88, 5]].forEach(([y, th, L], i) => [0, 180].forEach((q) => { if (!i && q) return; b.laUon(L < 9 ? MN : M, { geo: laCaPhe(L, L * 0.42, { ph: i * 1.7 + q }), L, ang: [[0, 58], [0.35, 86], [1, 128]], pet: 0.9 * L / 13, th: th + q, y, r: 0.16, nga: 46 * sin((th + q) * RAD), rp: 0.075, col: 0x8aa858, mang: 0.1 }); }));
  return xepQua(b, ra, xanh(0x8f9560));
}
function dauTam() {
  const b = goc('dau-tam:canh', []), G = ['dai-nac', 'truc', 'cuong'], K = (c) => quaK('dau-tam:qua', { giu: G, k: 0.55, dy: 0.8, son: { 'dai-nac': mau(c, { coat: 0.8, rough: 0.25, glow: 0.06 }) } }), tim = K(0x3d1230), doQ = K(0xb3202c), luc = K(0xc3cf86);
  [[-9.6, 124, tim, tim], [-6.9, 238, tim, doQ], [-4.2, 118, tim, doQ], [-1.6, 242, doQ, tim], [0.9, 126, doQ, luc], [3.2, 236, luc, luc]].forEach(([y, th, A, B], i) => [[22, A], [62, B]].forEach(([q0, K0], j) => { if (i === 5 && j) return; const q = th < 180 ? q0 : -q0, h = th + q; b.dat(K0 === luc ? 'qua-non' : 'qua-chin', K0, [b.tam(y)[0] + sin(h * RAD) * 0.1, y + 0.1, b.tam(y)[1] - cos(h * RAD) * 0.1], huong(th + q * 1.1, 118 - j * 10), K0 === luc ? 0.72 : 1 - 0.06 * j); }));
  return b;
}

// ── Quả xếp dọc trục ────────────────────────────────────────────────────────
function dauVan() {
  const b = goc('dau-van-trang:canh', ['qua', 'cuong']), T = xanh(0x86a050), giu = ['manh-vo', 'mo-qua'], X = chamGoc(quaK('dau-van-trang:qua', { giu, k: 0.4 })), vang = chamGoc(quaK('dau-van-trang:qua', { giu, k: 0.4, son: { 'manh-vo': tissue({ tex: { stops: [[0, '#d2c283'], [0.5, '#e2d49c'], [1, '#cdb978']], veins: 11, vein: 'rgba(150,120,60,0.3)' }, rough: 0.7, glow: 0.12 }) } }));
  b.add({ part: 'truc', w: 'U', fixed: true }, mesh(blob(0.1, 0.24, 0.1, [0, 8.75, 0], 10), T));
  // quả đính ở các mấu, treo chếch xuống; gốc chùm chín trước, ngọn còn quả lép
  const Y = [[-3.4, 118, 142, 1], [-3.4, 246, 146, 0.96], [-2.1, 190, 150, 0.98], [-0.7, 78, 134, 1], [-0.7, 292, 136, 0.98], [0.75, 150, 140, 0.94], [2.2, 262, 132, 0.95], [2.2, 98, 130, 0.88], [3.6, 196, 128, 0.8], [4.85, 300, 122, 0.66], [4.85, 76, 122, 0.6], [5.9, 180, 112, 0.42], [6.75, 250, 100, 0.3], [7.4, 110, 90, 0.22]];
  treo(b, Y.map(([y, th, a, k], i) => { const h = huong(th, 76), R = 0.75 - 0.03 * i, t = b.tam(y); return [i < 5 ? 'qua-chin' : 'qua-non', i < 5 ? vang : X, [0, y, 0], [t[0] + h[0] * R, y + 0.12, t[1] + h[2] * R], huong(th, a), k]; }), 0.055, T);
  return b.cuong([[[0, -9.1, -0.4], [-6.4, -4.4, 0.2], [-0.12, 1, 0.1]], [[5.8, -8.9, -0.4], [7, -2.4, -0.6], [0.14, 1, 0.1]], [[-7.2, -9.5, -0.5], [-6.6, 3.4, -3.4], [-0.1, 1, 0.1]]], 0.06, T);
}
function caiCanh() { // trục chùm dài ra, quả thưa dần xuống dưới, chín từ dưới lên
  const b = new Canh({ tilt: 4, dir: [0, 0.1, 1] }), T = xanh(0xa3b566), rnd = rng('cai qua'), giu = ['manh-vo', 'mo-qua'], rom = van([[0, '#c2ad68'], [1, '#d6c384']], { veins: 5 }), D = [];
  b.truc([[0.3, -10, 0], [0, -3, 0], [0.1, 4, 0], [0, 9.4, 0]], (t) => 0.16 - 0.1 * t, T);
  const M = laMat('#8aa552', { n: 7, rough: 0.6, vein: 'rgba(226,234,180,0.45)' }); b.la(M, { L: 5, W: 0.95, pet: 0.3, th: 100, y: -9.2, a: 50, cong: 50, serr: 0.08, sn: 6 }).la(M, { L: 4, W: 0.7, pet: 0.2, th: 262, y: -8, a: 46, cong: 46 });
  const xanhK = quaK('cai-canh:qua', { giu, k: 0.4 }), chin = quaK('cai-canh:qua', { giu, k: 0.4, son: { 'manh-vo': rom, 'mo-qua': rom } }), nut = quaK('cai-canh:qua', { giu: [...giu, 'vach-gia', 'hat'], k: 0.45, mo: 0.62, son: { 'manh-vo': rom, 'mo-qua': rom } });
  for (let i = 0; i < 24; i++) { const t = i / 23, y = lerp(-6.8, 8.7, Math.pow(t, 0.86)), th = i * 137.5 + 70, e = huong(th, lerp(62, 40, t)), L = lerp(1.5, 0.7, t), p = [e[0] * L, y + e[1] * L, e[2] * L], no = i === 1 || i === 4, k = t > 0.8 ? lerp(0.85, 0.3, (t - 0.8) / 0.2) : 0.92 + 0.14 * rnd(); D.push([i < 9 ? 'qua-chin' : 'qua-non', no ? nut : i < 9 ? chin : xanhK, [0, y, 0], p, huong(th, lerp(46, 22, t)), k]); }
  return treo(b, D, 0.05, T);
}
function bachHop() { // quả đứng thẳng ở ngọn thân
  const b = goc('bach-hop:canh', ['cuong'], -13), C = xanh(0x7f8f4c), X = van([[0, '#7f9a4a'], [0.6, '#93ab58'], [1, '#86994e']], { veins: 21, vein: 'rgba(70,100,40,0.25)' });
  const kin = quaK('bach-hop:qua', { giu: ['manh-vo'], k: 0.5, son: { 'manh-vo': X } }), no = quaK('bach-hop:qua', { giu: ['manh-vo', 'vach', 'hat'], k: 0.6, mo: 0.42 });
  return treo(b, [['qua-non', kin, O, [-3.3, 3.6, 0.6], [-0.14, 1, 0.05], 0.95], ['qua-chin', no, O, [0.5, 4.6, 1.8], [0.02, 1, 0.16]], ['qua-non', kin, O, [3.9, 2.9, 0.2], [0.18, 1, 0.02], 0.88]], 0.26, C);
}
function rieng() {
  const b = goc('rieng:canh', ['cuong'], -11), T = xanh(0xa9a062), giu = ['vo-qua', 'dai'], K = (c) => quaK('rieng:qua', { giu, k: 0.4, son: { 'vo-qua': tissue({ color: c, rough: 0.35, coat: 0.45, glow: 0.12 }) } }), DO = K(0xc8321c), CAM = K(0xd8762c), LUC = K(0x9db04c), D = [];
  for (let i = 0; i < 18; i++) { const t = i / 17, y = -3 + i * 0.53, th = i * 137.5 + 150, d = huong(th, lerp(74, 34, t)), R = lerp(0.62, 0.4, t), p = [d[0] * R, y + d[1] * R, d[2] * R]; D.push([i < 14 ? 'qua-chin' : 'qua-non', i < 10 ? DO : i < 14 ? CAM : LUC, [0, y, 0], p, d, i < 11 ? 0.98 - 0.02 * (i % 4) : lerp(0.92, 0.5, (i - 11) / 6)]); }
  return treo(b, D, 0.08, T);
}
function layOn() {
  const b = goc('lay-on:canh', []), kho = van([[0, '#a99a62'], [0.6, '#c4ab72'], [1, '#b08f58']], { veins: 13, vein: 'rgba(110,80,40,0.3)', rough: 0.8 }), X = van([[0, '#7f9a50'], [0.5, '#94a95c'], [1, '#a39a5c']], { veins: 21, vein: 'rgba(80,90,40,0.3)' });
  const bac = (L, W, a) => merge([[180, L, W], [0, L * 0.86, W * 0.9]].map(([th, l, w]) => petal({ L: l, W: w, claw: 0.72, m: 0.32, e: 0.08, er: 0.04, ek: 1, cup: 0.55, crisp: 0.02, ang: [[0, 30], [0.45, a], [1, a + 14]], nu: 18, nv: 10 }).translate(0, -0.1, -0.24).rotateY(-th * RAD)));
  const La = mot(bac(3, 1.7, 20), kho), kin = quaK('lay-on:qua', { giu: ['manh-vo'], k: 0.5, son: { 'manh-vo': X } }), chin = quaK('lay-on:qua', { giu: ['manh-vo'], k: 0.5 }), no = quaK('lay-on:qua', { giu: ['manh-vo', 'vach', 'hat'], k: 0.6, mo: 0.55 }), lep = mot(merge([bac(2.6, 1.2, 4), blob(0.2, 0.7, 0.2, [0, 0.7, 0], 8)]), kho);
  [[-8.4, 150, no, 1.05], [-4.6, 212, chin, 1.05], [-0.8, 148, no, 1], [2.8, 210, kin, 1], [6.2, 152, kin, 0.92], [9.4, 208, kin, 0.8], [12.4, 156, lep, 1], [15, 204, lep, 0.85], [17.4, 158, lep, 0.7], [19.4, 200, lep, 0.55]].forEach(([y, th, K, k]) => { const d = huong(th, 24), r = lerp(0.36, 0.12, (y + 10) / 32), p = [sin(th * RAD) * r, y, -cos(th * RAD) * r]; if (K !== lep) b.dat('la-bac', La, p, d, k); b.dat(K === lep ? 'la-bac' : K === kin ? 'qua-non' : 'qua-chin', K, p, d, k); });
  return b;
}
function cuMai() { // quả 3 cánh, hướng về phía ngọn bông, không quặp ngược
  const b = goc('cu-mai:canh', ['cuong']), T = xanh(0x9a9a52), than = (y) => [0.42 * sin(-y * 0.8), y, 0.42 * cos(y * 0.8)], giu = ['manh-vo', 'bao-hoa'], chin = quaK('cu-mai:qua', { giu, k: 0.42 }), non = quaK('cu-mai:qua', { giu, k: 0.42, son: { 'manh-vo': vanV('#8fae52', '#b3c672', '#9ab258', { veins: 11 }) } }), c = [];
  [[-4.2, 116, 8.2, 1], [-4.2, 244, 8.6, 1], [0, 122, 9, 1], [0, 238, 8.6, 0], [3.8, 244, 7.4, 0]].forEach(([y, th, L, gia], j) => {
    const p = than(y), a = 180 + (th - 180) * 0.8, P = Array.from({ length: 11 }, (_, i) => { const t = i / 10, r = 3.7 * sin(min(1, t * 2.4) * PI / 2) + 0.4 * t; return [p[0] + sin(a * RAD) * r, y - L * Math.pow(t, 1.25), p[2] - cos(a * RAD) * r + 0.35 * t]; }), q = new THREE.CatmullRomCurve3(P.map(V3)); c.push(sweep(P, (t) => 0.07 - 0.03 * t, 40, 7));
    for (let i = 0; i < 5; i++) { const e = q.getPoint(0.36 + 0.145 * i).toArray(), s = i % 2 ? 1 : -1; b.dat(gia ? 'qua-chin' : 'qua-non', xoayY(gia ? chin : non, i * 40 + j * 25), e, [s * 0.95, -0.55, 0.3 + 0.3 * (i % 3)], (gia ? 0.84 : 0.76) - 0.05 * i); }
  });
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(c), T)); return b;
}

// ── Cụm quả nhiều nhánh, tán, đầu ───────────────────────────────────────────
function longNao() {
  const b = goc('long-nao:canh', ['cuong'], -7), rnd = rng('long nao qua'), ra = { h: [], n: [], c: [] }, K = (o) => quaK('long-nao:qua', { giu: ['vo-ngoai', 'chen'], k: 0.3, dy: 0.32, ...o }), F = K(), N = K({ son: { 'vo-ngoai': tissue({ color: 0x7fa044, coat: 0.5, rough: 0.35, glow: 0.08 }) } });
  [[-4.8, 25, 5.4], [-3.1, 165, 6.4], [-1.6, 300, 6.2], [-0.3, 80, 6], [1, 215, 5.2], [2.1, 345, 4.4]].forEach(([y, th, L]) => { const d = huong(th, 40), e = huong(th, 52); chumKep([[d[0] * 0.15, y + 0.1, d[2] * 0.15], [d[0] * L * 0.5, y + d[1] * L * 0.5, d[2] * L * 0.5], [(d[0] + e[0]) * L * 0.5, y + (d[1] + e[1]) * L * 0.5, (d[2] + e[2]) * L * 0.5]], { nh: 4, L: 1.5, hoa: 2, R: 0.4, F, N, rnd, tu: 0.5, nuTu: 2 }, ra); });
  return xepQua(b, ra, xanh(0x8f9a4e));
}
function haThuO() { // quả nhỏ rủ trên cuống mảnh, bao hoa thành 3 cánh mỏng
  const b = goc('ha-thu-o:canh', ['cuong']), rnd = rng('ha thu o qua'), ra = { h: [], n: [], c: [] }, than = (y) => [0.42 * sin(y * 0.75), y, 0.42 * cos(y * 0.75)];
  const canhQ = merge([30, 150, 270].map((a) => { const g = new THREE.PlaneGeometry(1, 1, 8, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5; p.setXYZ(i, 0.014 * sin(u * 12) * v, 0.02 + 0.62 * u, -lerp(0.05, 0.33 * Math.pow(max(0, sin(PI * u)), 0.55), v)); } g.computeVertexNormals(); return g.rotateY(-a * RAD); })), ruot = blob(0.135, 0.22, 0.135, [0, 0.33, 0], 8);
  const V = (a, z) => tissue({ tex: { stops: [[0, a], [1, z]], veins: 5, vein: 'rgba(130,110,60,0.3)' }, glow: 0.2, trans: 0.4 }), F = manh([canhQ, V('#cfcf96', '#f0e6cc')], [ruot, mau(0xb39a6a)]), N = manh([canhQ, V('#b5cc80', '#e3ecc2')], [ruot, mau(0x9db560)]);
  [[-2.8, 235, 9, 44], [-0.6, 105, 9.5, 40], [1.6, 285, 10, 32], [3.7, 80, 8.5, 30], [6, 200, 9, 12]].forEach(([y, th, L, a]) => { const p = than(min(y, 6)), d = huong(th, a), e = huong(th, a + 26); chumKep([p, cong(p, d, L * 0.5), cong(cong(p, d, L * 0.5), e, L * 0.5)], { nh: 10, L: 3, hoa: 5, R: 0.3, F, N, rnd, tu: 0.25, nuTu: 0.86, r: 0.05 }, ra); });
  [...ra.h, ...ra.n].forEach((q) => { q[2] = [q[2][0] * 0.7, -0.75, q[2][2] * 0.7 + 0.2]; });
  return xepQua(b, ra, xanh(0xb0a872));
}
function nhanSam() {
  const b = goc('nhan-sam:canh', ['cuong']), T = xanh(0x8ea35c), rnd = rng('sam qua'), D = [], G = 180 * (3 - Math.sqrt(5)), K = (c) => quaK('nhan-sam:qua', { giu: ['vo-ngoai', 'dai'], k: 0.3, son: { 'vo-ngoai': mau(c, { coat: 0.9, rough: 0.2, glow: 0.1 }) } }), DO = K(0xc4161c), LUC = K(0x8fae48);
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(sweep([O, [0.05, 7, 0], [0, 14, 0]], 0.13, 18, 10), T));
  for (let i = 0; i < 46; i++) { const y = 1 - 1.72 * (i + 0.5) / 46, d = huong(i * G, Math.acos(y) / RAD), L = 1.02 + 0.2 * rnd(), non = i < 4; D.push([non ? 'qua-non' : 'qua-chin', non ? LUC : DO, [0, 14, 0], cong([0, 14, 0], d, L), d, non ? 0.75 : 0.98 + 0.08 * rnd()]); }
  return treo(b, D, 0.03, T);
}
function banHaNam() { // cuống dài ra, gốc ống mo khô còn ôm phía sau cụm quả
  const b = goc('ban-ha-nam:canh', ['mo', 'cuong']), T = xanh(0x86a058), P = [0.5, 6.6, 2.6];
  b.dat('mo', mot(tube({ prof: [[0.28, -0.12], [0.72, 0.35], [0.84, 1.05], [0.7, 1.75], [0.8, 2.15]], from: -105, to: 105, nu: 20, nv: 40, mod: (t, th, r, y) => [r * (1 + 0.04 * sin(7 * th + 3 * t)), y + 0.16 * t * t * sin(5 * th)] }), tissue({ tex: { stops: [[0, '#8f9a5a'], [0.5, '#a58a5e'], [1, '#7d5a48']], veins: 13, vein: 'rgba(80,50,40,0.35)' }, rough: 0.85, glow: 0.08 })), P, [0.05, 1, 0.12]);
  b.dat('qua-chin', quaK('ban-ha-nam:qua', { giu: ['qua-mong', 'truc'], k: 0.7 }), P, [0.05, 1, 0.12]);
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(sweep([[0.1, -0.3, 0.5], [0.3, 3.2, 1.9], [0.48, 6.75, 2.6]], 0.3, 16, 12), T)); return b;
}
function cucHoaVang() { // đầu hoa đã tàn: lưỡi khô rụng dần, quả nhỏ xếp kín trên đế
  const b = goc('cuc-hoa-vang:canh', ['cuong'], -6), T = xanh(0x9a925c, { rough: 0.8 }), rnd = rng('cuc qua'), D = [], kho = mau(0xb09a62, { rough: 0.9 }), G = 2.39996;
  const vay = merge([[9, 0.3, 0.42, 74], [12, 0.26, 0.5, 58]].flatMap(([n, r, L, a], h) => Array.from({ length: n }, (_, i) => petal({ L, W: 0.2, claw: 0.8, m: 0.4, e: 0.5, er: 0.25, cup: 0.3, ang: [[0, a + 14], [1, a - 22]], nu: 6, nv: 5 }).translate(0, 0.04 + h * 0.05, -r).rotateY(-(i * 360 / n + h * 14) * RAD)))), de = blob(0.36, 0.22, 0.36, [0, 0.14, 0], 14);
  const q1 = dac(tron([[0, 0], [0.014, 0.002], [0.026, 0.05], [0.037, 0.13], [0.026, 0.165], [0, 0.168]]), 0, 6, 7), dau = (tu, luoi) => { const h = []; for (let i = 0; i < 95; i++) { const s = Math.sqrt((i + 0.5) / 95), a = i * G, x = sin(a) * s * 0.35, z = -cos(a) * s * 0.35, y = 0.14 + 0.22 * Math.sqrt(max(0, 1 - (s * 0.97) ** 2)); if (s < tu && rnd() < 0.85) continue; h.push(q1.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(Y1), new THREE.Vector3(x * 1.6, 0.5, z * 1.6).normalize())).translate(x, y - 0.02, z)); }
    const l = Array.from({ length: luoi }, (_, i) => petal({ L: 0.75 + 0.3 * rnd(), W: 0.16, claw: 0.5, m: 0.5, e: 0.4, er: 0.2, cup: 0.9, crisp: 0.06, twist: 0.8 * (rnd() - 0.5), ang: [[0, 80], [0.4, 118 + 20 * rnd()], [1, 165]], nu: 9, nv: 4 }).translate(0, 0.2, -0.33).rotateY(-(i * 360 / luoi + rnd() * 24) * RAD)); return [manh([merge([de, vay]), kho], ...(l.length ? [[merge(l), mau(0xb98a3a, { rough: 0.9 })]] : [])), mot(merge(h), mau(0x5f4c34, { rough: 0.8 }))]; };
  const KQ = [dau(0, 11), dau(0, 5), dau(0.5, 0), dau(0, 0)], nh = [];
  [[0.1, 0, 5.6, 1.2, 3], [2.4, 25, 5.2, 0.4, 0], [2.5, 88, 5.4, -0.2, 1], [2.3, 160, 4.9, -0.8, 2], [2.6, 225, 5.3, -1.4, 3], [2.4, 292, 5, 0.1, 0], [4.2, 60, 4.7, -1, 1], [4.3, 128, 4.4, -1.8, 3], [4.1, 196, 4.5, -2.4, 1], [4.4, 262, 4.6, -1.6, 2], [3.9, 330, 4.9, -0.4, 0], [3.4, 112, 4, -1, 1], [3.2, 180, 3.7, -1.2, 0]].forEach(([R, th, y, y0, l]) => { const p = [sin(th * RAD) * R, y, -cos(th * RAD) * R], d = huong(th + (rnd() - 0.5) * 60, R * 5 + rnd() * 16), k = 1.05 + rnd() * 0.12; b.dat('dau', KQ[l][0], p, d, k).dat('qua-chin', KQ[l][1], p, d, k); nh.push([[0, y0, 0], p, d]); });
  return b.cuong(nh, 0.06, T);
}
function tieuHoi() {
  const b = goc('tieu-hoi:cum', ['tan-con']), rnd = rng('hoi qua'), G = 180 * (3 - Math.sqrt(5)), song = tron([[0, 0], [0.05, 0.015], [0.095, 0.16], [0.105, 0.28], [0.085, 0.42], [0.04, 0.5], [0, 0.51]], (r, y, u, th) => [r * (1 + 0.13 * cos(10 * th)), y]), qua = dac(song, 0, 9, 40), chan = merge([-1, 1].map((s) => blob(0.034, 0.03, 0.034, [0, 0.52, s * 0.024], 6)));
  const nau = van([[0, '#a59a52'], [1, '#b9a862']], { veins: 0 }), luc = van([[0, '#8fa84a'], [1, '#a9b85a']], { veins: 0 }), cv = mau(0xcdbd62), chin = manh([qua, nau], [chan, cv]), non = manh([qua, luc], [chan, cv]), st = [], C = [], N = [];
  for (let i = 0; i < 15; i++) { // tia dài ngắn khác nhau; mỗi tia một tán con mang quả đứng
    const trong = i < 5, th = trong ? i * 72 + 20 : (i - 5) * 36, a = trong ? 16 : 38 + (i % 2) * 8, L = 4 + rnd() * 1.5, sp = spine(L, [[0, a + 12], [1, a - 8]]), pt = [0, 0.35, 0.7, 1].map((t) => { const p = sp(t); return [sin(th * RAD) * p.r, p.y, -cos(th * RAD) * p.r]; }), e = pt[3], ds = [], truc = V3(huong(th, a * 0.6)), Q = new THREE.Quaternion().setFromUnitVectors(V3(Y1), truc); st.push(sweep(pt, (t) => 0.05 - 0.018 * t, 14, 7));
    for (let k = 0; k < 13; k++) { const d = V3(huong(k * G, 70 * Math.sqrt((k + 0.4) / 13))).applyQuaternion(Q), l = 0.55 + 0.3 * rnd(), p = V3(e).addScaledVector(d, l), h = d.clone().addScaledVector(truc, 0.6).normalize(); st.push(sweep([e, V3(e).addScaledVector(d, l * 0.5).toArray(), p.toArray()], 0.013, 5, 4)); ds.push([trong ? non : chin, p.toArray(), h.toArray(), 0.92 + 0.16 * rnd()]); }
    (trong ? N : C).push(...ds);
  }
  b.dat = Canh.prototype.dat; b.dat('qua-chin', gop(C), O, Y1).dat('qua-non', gop(N), O, Y1).add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(st), xanh(0x93a552))); return b;
}
function cau() { // buồng quả thưa, xoè ngang ngay dưới bẹ lá; đầu nhánh (chỗ hoa đực đã rụng) khô thành sợi rủ
  const b = new Canh({ tilt: 2, dir: [0.12, 0.1, 1] }), T = xanh(0x86a84a, { rough: 0.55 }), rnd = rng('buong cau'), Z = -6.5, giu = ['vo-ngoai', 'bao-hoa'], QL = 2.5;
  const cot = (y0, y1, R, n) => { const g = new THREE.CylinderGeometry(1, 1, 1, 40, n, true), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = lerp(y0, y1, a.getY(i) + 0.5), r = R(y); a.setXYZ(i, a.getX(i) * r, y, a.getZ(i) * r + Z); } g.computeVertexNormals(); return g; };
  // thân có ngấn: mỗi ngấn là sẹo của một lá đã rụng; phía trên là bẹ lá xanh, phình ở gốc
  const san = [-3.6, -7.4, -11, -14.8, -18.4], than = (y) => 4.5 + san.reduce((t, q) => t + 0.1 * Math.exp(-(((y - q) / 0.7) ** 2)), 0);
  b.add({ part: 'than', w: 'T', fixed: true }, mesh(moDau(cot(-21, -0.2, than, 90), -21, 99, 1, 6), moMat(tissue({ tex: { stops: [[0, '#5d7148'], [0.5, '#6b7f50'], [1, '#61774a']], veins: 0 }, rough: 0.85 }))), mesh(moDau(merge(san.map((q) => cot(q - 0.6, q + 0.6, (y) => than(y) + 0.015, 6))), -21, 99, 1, 6), moMat(xanh(0xaeb090, { rough: 1 }))));
  b.add({ part: 'be-la', w: 'L', fixed: true }, mesh(moDau(cot(-0.2, 23, (y) => 4.75 + 1.25 * Math.sin(PI * min(1, max(0, (y + 0.2) / 15)) ** 0.7) - 0.02 * y, 60), -99, 23, 9, 1), moMat(tissue({ tex: { stops: [[0, '#8cbf3c'], [0.4, '#6fae34'], [1, '#5f9a3c']], veins: 23, parallel: true, vein: 'rgba(220,245,170,0.14)' }, rough: 0.42, coat: 0.25, glow: 0.06 }))));
  const K = (c) => quaK('cau:qua', { giu, k: 0.42, son: { 'vo-ngoai': van(c, { veins: 21, vein: 'rgba(60,80,30,0.14)', coat: 0.2, rough: 0.5 }) } }), LUC = K([[0, '#6f9a3c'], [0.6, '#7fa646'], [1, '#6c9038']]), NGA = K([[0, '#93a844'], [0.5, '#bdb94a'], [1, '#a3a742']]), CAM = K([[0, '#dba032'], [0.6, '#e8892a'], [1, '#d6761f']]);
  const P = [[0, -1.6, -2.6], [0, -1.2, 0.2], [0, 0, 2.6], [0, 1.2, 4]], truc = new THREE.CatmullRomCurve3(P.map(V3)), nh = [], tua = [], tam = []; b.truc(P, (t) => 1.05 - 0.5 * t, T, 14);
  const N = 18; let dem = 0;
  for (let i = 0; i < N; i++) { // nhánh toả sang hai bên rồi trĩu dần
    const s = i % 2 ? 1 : -1, a = lerp(88, 6, i / (N - 1)) * s, cao = [0.35, -0.12, 0.62, 0.1, -0.35][i % 5], sau = [0.25, 0.75, 0.5][i % 3], d = V3([sin(a * RAD), cao, sau * cos(a * 0.6 * RAD)]).normalize(), L = lerp(17, 9, i / (N - 1)) * (0.9 + 0.2 * rnd()), o = truc.getPoint(lerp(0.45, 1, i / (N - 1))), at = (u) => { const q = o.clone().addScaledVector(d, L * u); q.y -= 4.6 * u * u; return q; };
    nh.push(sweep([0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => at(u).toArray()), (t) => 0.36 - 0.2 * t, 22, 7));
    for (let j = 0; j < 6; j++) { // quả không cuống, đính so le hai bên nhánh
      const u = 0.24 + j * 0.15, q = at(u), t = at(min(1, u + 0.05)).sub(at(u - 0.05)).normalize(), ben = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(j % 2 ? 1 : -1), e = ben.multiplyScalar(0.85).addScaledVector(t, 0.55).add(V3([0, -0.1, 0.35])).normalize(), c = q.clone().addScaledVector(e, QL);
      if (c.y > 9 || Math.hypot(c.x, c.z - Z) < 8.2 || tam.some((w) => w.distanceTo(c) < 3.7)) continue; tam.push(c);
      const m = (dem++ * 7 + 3) % 20, k = m < 13 ? 0.74 + 0.12 * rnd() : 0.86 + 0.08 * rnd(); b.dat(m < 13 ? 'qua-non' : 'qua-chin', m < 13 ? LUC : m < 17 ? NGA : CAM, q.toArray(), e.toArray(), k);
    }
    for (let j = 0; j < 8; j++) { // sợi khô ở đầu nhánh
      const q = at(0.5 + 0.07 * j), P2 = [q.toArray()]; let x = q.x, y = q.y, z = q.z; const dx = s * (0.2 + 0.5 * rnd()), l = 1.1 + 0.8 * rnd(); for (let h = 1; h < 7; h++) { x += dx * (1 - h / 8) + (rnd() - 0.5) * 0.9; y -= l * (0.5 + h * 0.12); z += (rnd() - 0.4) * 0.7; P2.push([x, y, z]); } tua.push(sweep(P2, (t) => 0.075 - 0.045 * t, 22, 4));
    }
  }
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(nh), T)); b.add({ part: 'nhanh-kho', w: 'U', fixed: true }, mesh(merge(tua), xanh(0x8f7a55, { rough: 0.95 }))); return b;
}
/** Gắn gương sen kèm cuống có gai vào đầm. ds: [bộ phận, khuôn, gốc cuống (x z), chỗ gương, hướng mặt gương, cỡ]. */
function ganGuong(b, ds, rnd) {
  const T = xanh(0x84a05a, { rough: 0.7 }), KH = xanh(0x8a7a4c, { rough: 0.8 }), cg = [], ck = [];
  ds.forEach(([part, K, g, p, d, k]) => {
    b.dat(part, K, p, d, k); const u = V3(d).normalize(), e = V3(p).addScaledVector(u, 0.2), n = V3(p).addScaledVector(u, -2.4 * k), r = 0.36 * (0.75 + 0.25 * k), c = new THREE.CatmullRomCurve3([V3([g[0], 0, g[1]]), V3([lerp(g[0], p[0], 0.45) + (rnd() - 0.5) * 2, p[1] * 0.5, lerp(g[1], p[2], 0.5)]), n, e]), L = part === 'guong-gia' ? ck : cg;
    L.push(sweep(c.points.map((q) => q.toArray()), r, 34, 10)); for (let i = 0; i < 46; i++) { const q = c.getPointAt(0.04 + 0.86 * rnd()), a = rnd() * 6.283; L.push(blob(0.07, 0.05, 0.07, [q.x + cos(a) * r, q.y, q.z + sin(a) * r], 5)); } // gai nhỏ trên cuống
  });
  [[cg, T], [ck, KH]].forEach(([l, m]) => { if (l.length) b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(l), m)); }); return b;
}
const guongXanh = () => quaK('sen:qua', { giu: ['de', 'qua-be'], k: 0.5 }), guongGia = () => quaK('sen:qua-gia', { giu: ['de', 'qua-be', 'qua-lep'], k: 0.5 });
/** Gương non: cánh vừa rụng, đế hoa còn nhỏ, vàng lục, quả mới ló, vành nhị héo rủ quanh gốc. */
function guongNon() {
  const rnd = rng('nhi heo'), de = tissue({ tex: { stops: [[0, '#b9c05a'], [0.3, '#cdd06a'], [0.58, '#d6d67a'], [0.64, '#c3c768'], [0.75, '#d0d27c'], [1, '#d4d683']], veins: 21, parallel: true, vein: 'rgba(130,150,50,0.35)' }, rough: 0.7, glow: 0.08 });
  const chi = [], bao = []; for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 0.55 + 0.5 * rnd(), L = 1.9 + rnd() * 1.5, o = 0.7 + rnd() * 0.9, x = sin(a), z = cos(a), y = 0.25 + 0.5 * rnd(), q = [x * (r + o), y - L, z * (r + o)]; chi.push(sweep([[x * r * 0.8, y, z * r * 0.8], [x * (r + o * 0.75), y - 0.1 * L, z * (r + o * 0.75)], q], 0.05, 6, 4)); bao.push(sweep([q, [q[0] + x * 0.06, q[1] - 0.35, q[2] + z * 0.06], [q[0] + (rnd() - 0.5) * 0.3, q[1] - 0.75, q[2] + (rnd() - 0.5) * 0.3]], 0.085, 4, 5)); }
  return [...quaK('sen:qua', { giu: ['de', 'qua-be'], k: 0.45, son: { de } }), { geo: merge(chi), mat: tissue({ color: 0xd9c98a, rough: 0.8 }) }, { geo: merge(bao), mat: tissue({ color: 0xb98a3c, rough: 0.9 }) }];
}
/** Gương trong đầm có hoa: [tuổi, gốc cuống, chỗ, hướng mặt, cỡ]. Vườn dược liệu dùng lại để đặt mẫu nhẹ. */
export const GUONG_DAM = [['guong-non', [-13, -14], [-14.2, 36, -10], [-0.1, 1, 0.42], 0.6], ['guong-non', [-13, 5], [-17.5, 21.5, 5], [-0.16, 1, 0.4], 0.52], ['guong', [14, -14], [18.5, 37, -10], [0.12, 1, 0.6], 0.88], ['guong-gia', [2, -11], [1, 41, -10], [0.16, 0.42, 1], 0.95], ['guong-gia', [20, 4], [24.5, 24, 5], [0.5, -0.2, 0.9], 0.85]];
const damHoa = FLOWERS['sen:canh'];
/** Đầm sen đủ các tuổi: nụ, hoa, gương non, gương xanh, gương già ngả nghiêng. */
function damSen() {
  const K = { 'guong-non': guongNon(), guong: guongXanh(), 'guong-gia': guongGia() }; return ganGuong(damHoa(), GUONG_DAM.map(([p, ...r]) => [p, K[p], ...r]), rng('dam guong hoa'));
}
function sen() { // gương sen ở nhiều tuổi, giữ nguyên lá và mặt nước của cảnh đầm
  const b = damHoa(); b.organs = b.organs.filter((o) => { if (!['hoa', 'nu', 'cuong'].includes(o.userData.organ.part)) return true; o.removeFromParent(); return false; }); const xanhG = guongXanh(), gia = guongGia();
  return ganGuong(b, [['guong-gia', gia, [6, 1], [9, 28.5, 4], [0.22, 0.75, 1], 1.02], ['guong-gia', gia, [-20, -9], [-21, 26, -7], [-0.35, 0.8, 0.9], 0.95], ['guong', xanhG, [-6, 1], [-6.6, 30.5, 3], [-0.06, 1, 0.55], 1], ['guong', xanhG, [23, -10], [25, 27, -10], [0.15, 1, 0.45], 0.85], ['guong-non', guongNon(), [-1, 6], [-0.8, 19, 8], [0.05, 1, 0.5], 0.55]], rng('dam guong'));
}

Object.assign(FLOWERS, {
  'dam-but:canh-qua': damBut, 'dua-can:canh-qua': duaCan, 'ca-doc-duoc:canh-qua': caDocDuoc, 'dau-van-trang:canh-qua': dauVan, 'cai-canh:canh-qua': caiCanh, 'ich-mau:canh-qua': () => ichMau(true),
  'bach-hop:canh-qua': bachHop, 'rieng:canh-qua': rieng, 'cuc-hoa-vang:canh-qua': cucHoaVang, 'tieu-hoi:canh-qua': tieuHoi, 'sen:canh': damSen, 'sen:canh-qua': sen, 'muop-dang:canh-qua': muopDang,
  'buoi:canh-qua': buoi, 'dao:canh-qua': dao, 'lay-on:canh-qua': layOn, 'long-nao:canh-qua': longNao, 'ha-thu-o:canh-qua': haThuO, 'dau-tam:canh-qua': dauTam,
  'ca-phe:canh-qua': caPhe, 'nhan-sam:canh-qua': nhanSam, 'ban-ha-nam:canh-qua': banHaNam, 'cu-mai:canh-qua': cuMai, 'cau:canh-qua': cau, 'dai-mach:canh-qua': () => daiMach('chin'),
});
