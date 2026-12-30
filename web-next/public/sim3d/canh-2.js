// ─────────────────────────────────────────────────────────────────────────
// Cành mang hoa của 9 loài ở flowers-2.js. Kiểu cụm hoa, cỡ lá, cách mọc lá, chiều dài
// cụm hoa theo Flora of China; vị trí từng hoa là phần dựng hình. Hoa chỉ vài milimet
// thì trên cành dùng khuôn giản lược (đủ số cánh, số nhị) cho nhẹ.
// ─────────────────────────────────────────────────────────────────────────
import { luoi, laBanHa, laBanHaMat, laCaPhe, laCaPheMat, laSam, laSamMat, THREE, laLongNao, laLongNaoMat, laTrungTim, laDauMat, petal, tube, teeth, sweep, blob, merge, tissue, mesh, twoSided, rng, lerp, thuyLa, uon, lathe, spine, placed, fuzz, antherGeo } from './botany.js';
import { FLOWERS, green, ring } from './flowers.js';
import { moBanHa, trucBanHa, cauDuc } from './flowers-2.js';
import { khuon, manh, nuHoa, gop, Canh, laXoe, xanh, huong, laMat, ngon, moDau, moMat } from './canh.js';

const RAD = Math.PI / 180, { sin, cos, PI, min, max } = Math;
const mau = (c, o = {}) => tissue({ color: c, glow: 0.16, ...o });
const cong3 = (p, d, k) => p.map((x, i) => x + d[i] * k);
/** Hoa nhỏ giản lược: n phiến + nhị + khối giữa. */
const hoaNho = ({ n, start = 0, L, W, a = 60, cup = 0.25, mat, nhi = 0, nL = L * 0.8, na = 30, r = 0.05, chi, bao, giua, them = [] }) => manh(
  [merge(ring(n, start).map((t, i) => placed(petal({ L, W, claw: 0.7, m: 0.45, e: 0.4, er: 0.3, ek: 1.6, ang: [[0, a * 0.7], [1, a * 1.15]], cup, ph: i, nu: 5, nv: 4, crisp: 0, wave: 0 }), t, r, 0))), mat],
  ...(nhi ? [[merge(ring(nhi, start + 180 / n).map((t) => placed(sweep([[0, 0, 0], [0, nL * cos(na * RAD) * 0.6, -nL * sin(na * RAD) * 0.6], [0, nL * cos(na * RAD), -nL * sin(na * RAD)]], L * 0.028, 3, 4), t, r * 0.8, 0))), chi], [merge(ring(nhi, start + 180 / n).map((t) => placed(blob(L * 0.09, L * 0.13, L * 0.08, [0, nL * cos(na * RAD), -nL * sin(na * RAD)], 6), t, r * 0.8, 0))), bao]] : []),
  ...(giua ? [giua] : []), ...them);
/** Lá gốc hình tim: phiến chính và hai thuỳ tròn ở gốc. */
const laTim = (L, W, k = 1) => [{ d: 0, th: 0, L, W, claw: 0.86 * k, m: 0.2, e: 0.04, er: 0.03, ek: 1, nu: 34, nv: 16, cup: 0.05 }, ...[1, -1].map((s) => ({ d: L * 0.05, th: s * 142, L: L * 0.3, W: W * 0.56, claw: 0.9, m: 0.35, e: 0.72, er: 0.42, ek: 2.2, nu: 12, nv: 12 }))];
/** Chùm kép: trục chính cong theo pts, nhánh so le, mỗi nhánh mang vài hoa. Gom vào list. */
const chumKep = (pts, { nh, L, hoa, R, F, N, rnd, r = 0.045, k = 1, nuTu = 0.7, tu = 0.22 }, ra) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), Y = new THREE.Vector3(0, 1, 0); ra.c.push(sweep(pts, (t) => r * (1.25 - 0.75 * t), 24, 7));
  for (let i = 0; i <= nh; i++) {
    const t = lerp(tu, 1, i / nh), p = c.getPoint(t), T = c.getTangent(t), a = i * 137.5, X = new THREE.Vector3(sin(a * RAD), 0.1, -cos(a * RAD)).addScaledVector(T, 0.9).normalize(), l = i === nh ? 0.12 : L * (1.05 - 0.75 * t) * (0.85 + 0.3 * rnd()), q = p.clone().addScaledVector(X, l).addScaledVector(Y, l * 0.06), P = p.toArray(), Q = q.toArray();
    ra.c.push(sweep([P, p.clone().lerp(q, 0.55).addScaledVector(Y, -l * 0.05).toArray(), Q], r * 0.55, 6, 5));
    const m = i === nh ? 2 : Math.max(2, Math.round(hoa * (1.1 - 0.5 * t))); // hoa dọc nhánh, hoa cuối nhánh nở trước
    for (let j = 0; j < m; j++) { const s = m === 1 ? 1 : lerp(0.4, 1, j / (m - 1)), b = p.clone().lerp(q, s), h = j * 150 + i * 60 + rnd() * 40, d = new THREE.Vector3(sin(h * RAD), 0.35 + 0.3 * rnd(), -cos(h * RAD)).addScaledVector(X, j === m - 1 ? 1.2 : 0.5).normalize(), e = b.clone().addScaledVector(d, R); ra.c.push(sweep([b.toArray(), b.clone().lerp(e, 0.5).toArray(), e.toArray()], r * 0.32, 3, 4)); (t > nuTu || rnd() < 0.18 ? ra.n : ra.h).push([t > nuTu || rnd() < 0.12 ? N : F, e.toArray(), d.toArray(), k * (0.9 + 0.2 * rnd())]); }
  }
};
const xep = (b, ra, C) => { b.dat('hoa', gop(ra.h), [0, 0, 0], [0, 1, 0]); if (ra.n.length) b.dat('nu', gop(ra.n), [0, 0, 0], [0, 1, 0]); b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(ra.c), C)); return b; };

// Long não: lá mọc cách, 3 gân từ gốc; chùm kép ở nách lá
function longNao() {
  const b = new Canh({ tilt: 4, lean: -6, dir: [0.1, 0.45, 1] }), rnd = rng('long nao canh'), ra = { h: [], n: [], c: [] }, C = xanh(0x9fb765), T = xanh(0x7d9a4c);
  b.truc([[0.4, -9.5, 0], [0, -4, 0.1], [0, 3.6, 0]], (t) => 0.19 - 0.09 * t, T);
  const M = laLongNaoMat(), Mv = laLongNaoMat('#7ba63c', { rough: 0.4 }), non = laMat('#8fae46', { non: true, n: 3, coat: 0.5, rough: 0.4, vein: 'rgba(230,238,170,0.5)' });
  // lá mọc cách, cuống mảnh vàng lục, phiến rủ xuống
  [[-8.4, 110, 9.5, 5.5], [-6.6, 250, 10, 5.8], [-4.8, 25, 9.6, 5.5], [-3.1, 165, 9, 5.2], [-1.6, 300, 8.6, 4.9], [-0.3, 80, 7.8, 4.3], [1, 215, 7, 3.7], [2.1, 345, 5.6, 2.8], [3, 130, 4, 1.8]].forEach(([y, th, L, W], i) => { const k = L / 9.5; b.laUon(i > 6 ? Mv : M, { geo: laLongNao(L, W, { ph: i * 2.3, lech: i % 2 ? 0.07 : -0.06 }), L, ang: i > 6 ? [[0, 48], [0.5, 62], [1, 84]] : [[0, 74], [0.35, 96], [0.75, 124], [1, 134]], nga: 52 * sin(th * RAD), pet: 3.1 * k, th, y, r: 0.11, rp: 0.062, col: 0xb9c25c, mang: 0.13 }); });
  b.dat('choi-la', ngon(non, { L: 2.2, W: 0.7 }), [0, 3.55, 0], [0, 1, 0.05]);
  const mt = tissue({ tex: { stops: [[0, '#cbd68c'], [0.4, '#eff0c8'], [1, '#faf8e0']], veins: 1, vein: 'rgba(170,180,90,0.2)' }, glow: 0.28 }), F = hoaNho({ n: 6, L: 0.22, W: 0.15, a: 62, mat: mt, nhi: 9, nL: 0.15, na: 34, r: 0.09, chi: mau(0xeeebc0), bao: mau(0xe2b93e), giua: [blob(0.045, 0.09, 0.045, [0, 0.03, 0], 7), mau(0xb6cc74)] }), N = manh([blob(0.085, 0.12, 0.085, [0, 0.08, 0], 9), mau(0xc9d58c)]);
  [[-3.1, 165, 6.2], [-1.6, 300, 6.6], [-0.3, 80, 6.2], [1, 215, 5.4], [2.1, 345, 4.8], [-4.8, 25, 5.6]].forEach(([y, th, L]) => { const d = huong(th, 34), e = huong(th, 22); chumKep([[d[0] * 0.15, y + 0.1, d[2] * 0.15], [d[0] * L * 0.5, y + d[1] * L * 0.5, d[2] * L * 0.5], [d[0] * L * 0.5 + e[0] * L * 0.5, y + (d[1] + e[1]) * L * 0.5, d[2] * L * 0.5 + e[2] * L * 0.5]], { nh: 8, L: 1.5, hoa: 4, R: 0.18, F, N, rnd, tu: 0.45, nuTu: 0.86 }, ra); });
  return xep(b, ra, C);
}

// Hà thủ ô đỏ: thân quấn, lá hình tim, bẹ chìa ở mấu, chùm kép ở ngọn và nách lá
function haThuO() {
  const b = new Canh({ tilt: 3, dir: [0.12, 0.16, 1] }), rnd = rng('ha thu o canh'), ra = { h: [], n: [], c: [] }, than = (y) => [0.42 * sin(y * 0.75), y, 0.42 * cos(y * 0.75)];
  // cọc cho dây quấn quanh
  b.add({ part: 'coc', w: 'T', fixed: true }, mesh(sweep([[0, -11.5, 0], [0, -3, 0], [0, 4.6, 0]], (t) => 0.3 * Math.sqrt(1 - Math.max(0, (t - 0.97) / 0.0301) ** 2), 60, 12), xanh(0xb59a6e, { rough: 0.9 })));
  b.truc([...Array.from({ length: 31 }, (_, i) => than(-11 + i * 0.53)), [0.1, 5.7, 0.4], [0.35, 6.6, 0.3], [0.85, 7.3, 0.35]], (t) => 0.13 - 0.085 * t, xanh(0x9a6a52, { rough: 0.7 }));
  const M = laMat('#4f7f33', { n: 7, rough: 0.55, coat: 0.12, vein: 'rgba(206,224,150,0.42)' }), be = [];
  [[-9.6, 128, 7, 5], [-7.4, 236, 6.8, 4.9], [-5.1, 118, 6.4, 4.6], [-2.8, 242, 6, 4.2], [-0.6, 124, 5.2, 3.6], [1.6, 238, 4.4, 3], [3.7, 120, 3.4, 2.2]].forEach(([y, th, L, W]) => { const p = than(y), t = than(y + 0.3), l = than(y - 0.3); b.laUon(M, { list: laTim(L, W), L, ang: [[0, 88], [0.4, 100], [1, 118]], nga: 62 * sin(th * RAD), pet: L * 0.42, th, y, r: 0.05, x: p[0], z: p[2], rp: 0.05, col: 0x9a7a55, mang: 0.1 }); be.push(sweep([l, p, t], (q) => 0.15 + 0.02 * q, 8, 12)); });
  b.dat('choi-la', ngon(laMat('#8db04c', { n: 5, non: true }), { L: 1.5, W: 0.8 }), [0.85, 7.25, 0.35], [0.5, 1, 0.1]);
  b.add({ part: 'be-chia', w: 'U', fixed: true }, mesh(merge(be), xanh(0xb08a62, { rough: 0.85 })));
  const mt = tissue({ tex: { stops: [[0, '#cfdba0'], [0.4, '#f6f7ea'], [1, '#ffffff']], veins: 1, vein: 'rgba(170,190,120,0.2)' }, glow: 0.3 }), F = hoaNho({ n: 5, L: 0.23, W: 0.15, a: 56, mat: mt, nhi: 8, nL: 0.16, na: 26, r: 0.03, chi: mau(0xffffff), bao: mau(0xe6cf8e), giua: [blob(0.04, 0.08, 0.04, [0, 0.05, 0], 7), mau(0xa8c464)] }), N = manh([blob(0.06, 0.09, 0.06, [0, 0.07, 0], 8), mau(0xe9eecb)]);
  [[-2.8, 235, 9, 40], [-0.6, 105, 9.5, 36], [1.6, 285, 10, 28], [3.7, 80, 8.5, 26], [6, 200, 9, 8]].forEach(([y, th, L, a]) => { const p = than(Math.min(y, 6)), d = huong(th, a), e = huong(th, a + 14); chumKep([p, cong3(p, d, L * 0.5), cong3(cong3(p, d, L * 0.5), e, L * 0.5)], { nh: 12, L: 3, hoa: 7, R: 0.25, F, N, rnd, tu: 0.25, nuTu: 0.82, r: 0.05 }, ra); });
  return xep(b, ra, xanh(0xa9b878));
}

// Dâu tằm: đuôi sóc đực dài rủ xuống, cụm hoa cái ngắn, ở nách lá
function dauTam() {
  const b = new Canh({ tilt: 2, lean: 5, dir: [0.1, 0.26, 1] }), rnd = rng('dau canh'), T = xanh(0x8c8468, { rough: 0.85 }), M = laDauMat(), Mv = laDauMat('#558c34', { color: 0xc4e09a });
  b.truc([[-0.6, -11.5, 0], [0, -5, 0], [0.2, 6.3, 0]], (t) => 0.27 - 0.2 * t, T).dat('choi-la', ngon(laMat('#7fa83e', { n: 6, non: true }), { L: 2, W: 1.3, serr: 0.06, sn: 12, nu: 40 }), [0.2, 6.2, 0], [0.05, 1, 0.05]);
  const nut = [[-9.6, 124], [-6.9, 238], [-4.2, 118], [-1.6, 242], [0.9, 126], [3.2, 236], [5, 150]];
  nut.forEach(([y, th], i) => { const k = [1, 1, 0.95, 0.9, 0.8, 0.62, 0.4][i], L = 10.5 * k, W = 7.6 * k; b.laUon(k < 0.7 ? Mv : M, { geo: laTrungTim(L, W, { ph: i * 2.1, lech: i % 2 ? 0.08 : -0.08 }), L, ang: [[0, 76], [0.4, 90], [1, 110]], nga: 58 * sin(th * RAD), pet: 3.2 * k, th, y, r: 0.2, rp: 0.075, col: 0x9ab25e, mang: 0.12 }); });
  const vay = mau(0xa9c26c), chi = mau(0xf6f6e4), bao = mau(0xf0dd8c, { rough: 0.8 }), nho = hoaNho({ n: 4, L: 0.2, W: 0.16, a: 62, cup: 0.4, mat: vay, nhi: 4, nL: 0.3, na: 36, r: 0.03, chi, bao });
  const soc = (L) => { const ds = []; for (let i = 0; i < 58; i++) { const y = 0.5 + (L - 0.5) * i / 58, d = huong(i * 137.5, 92); ds.push([nho, [d[0] * 0.13, y, d[2] * 0.13], d, 1]); } const ax = sweep([[0, 0, 0], [0, L / 2, 0], [0, L, 0]], (t) => 0.06 + 0.05 * sin(PI * Math.min(1, t * 1.05)), 12, 8); return [...gop(ds), { geo: ax, mat: vay }]; }; // hoa đực: 4 nhị thò ra
  const num = mau(0xfbf9ea, { rough: 0.85 }), cai = (() => { const g = [], v = []; for (let i = 0; i < 46; i++) { const y = 0.75 + 1.15 * i / 46, R = 0.3 * Math.sqrt(Math.max(0.12, 1 - ((y - 1.3) / 0.72) ** 2)), d = huong(i * 137.5, 90 - (y - 1.3) * 40), M4 = (q) => [d[0] * R * q, y + d[1] * 0.1 * q, d[2] * R * q]; g.push(blob(0.115, 0.115, 0.115, M4(1), 8)); [-1, 1].forEach((s) => { const e = huong(i * 137.5 + s * 26, 90 - (y - 1.3) * 40 - 14); v.push(sweep([M4(1.3), cong3(M4(1.3), e, 0.12), cong3(M4(1.3), e, 0.24)], (t) => 0.018 * (1.2 - t), 3, 4)); }); } return manh([merge([...g, sweep([[0, 0, 0], [0, 0.4, 0], [0, 0.8, 0]], 0.05, 6, 6)]), mau(0x9cbd58)], [merge(v), num]); })();
  const DUC = soc(3.3), D2 = soc(2.7);
  nut.slice(0, 6).forEach(([y, th], i) => { const lech = [[-28, 26], [-32, 22], [-24, 30], [-30, 24], [-26, 28], [-24, 24]][i], duc = i % 2 === 0, t0 = b.tam(y); (duc ? lech : [lech[0]]).forEach((q, j) => { const d = huong(th + q * 1.7, duc ? 132 : 60), r = 0.12; const t = b.tam(y); b.dat(duc ? 'hoa-duc' : 'hoa-cai', duc ? (j ? D2 : DUC) : cai, [t[0] + sin((th + q) * RAD) * r, y + 0.12, t[1] - cos((th + q) * RAD) * r], d, 1); }); if (!duc) b.dat('hoa-cai', cai, [t0[0] + sin((th + 26) * RAD) * 0.12, y + 0.1, t0[1] - cos((th + 26) * RAD) * 0.12], huong(th + 26, 60), 0.92); });
  return b;
}

// Cà phê: lá mọc đối có lá kèm giữa hai cuống, hoa trắng chụm ở nách lá
function caPhe() {
  const b = new Canh({ tilt: 6, lean: -4, dir: [0.3, 0.5, 1] }), T = xanh(0x7f9a55), M = laCaPheMat(), MN = laCaPheMat('#4d7f30'), F = khuon('ca-phe', 0.3), rnd = rng('ca phe canh'), kem = [], c = [];
  b.truc([[0, -10.5, 0], [0, -3, 0], [0.1, 6.4, 0]], (t) => 0.2 - 0.1 * t, T).dat('choi-la', ngon(M, { L: 2.2, W: 0.7, n: 2, r: 0.1 }), [0.1, 6.3, 0], [0, 1, 0.05]);
  const N = nuHoa({ r: 0.27, L: 1.5, m: 0.62, tu: 0.72, xoan: 0.5, khia: 5, y0: 0.55, tex: { stops: [[0, '#dfe8bd'], [0.4, '#f8faf0'], [1, '#ffffff']], veins: 3, vein: 'rgba(180,190,150,0.2)' } }), ong = manh([merge([sweep([[0, 0, 0], [0, 0.4, 0], [0, 0.85, 0]], 0.1, 6, 8)]), mau(0xf6f8ea)], [blob(0.14, 0.17, 0.14, [0, -0.02, 0], 10), xanh(0x7ea653)]), nu = gop([[N, [0, 0, 0], [0, 1, 0], 1], [ong, [0, 0, 0], [0, 1, 0], 1]]);
  [[-8.4, 92, 13, 1], [-4.3, 88, 12.5, 1], [-0.4, 94, 11, 1], [2.9, 86, 8.5, 0.6], [5.3, 92, 5, 0]].forEach(([y, th, L, no], i) => [0, 180].forEach((q) => {
b.laUon(L < 9 ? MN : M, { geo: laCaPhe(L, L * 0.42, { ph: i * 2.3 + q }), L, ang: [[0, 58], [0.35, 84], [1, 122]], pet: 0.9 * L / 13, th: th + q, y, r: 0.16, nga: 46 * sin((th + q) * RAD), rp: 0.075, col: 0x8aa858, mang: 0.1 });
    kem.push(petal({ L: 0.62, W: 0.7, claw: 0.98, m: 0.1, e: 0.05, er: 0.04, ek: 1, cup: 0.2, ang: 14, nu: 6, nv: 6 }).translate(0, y + 0.05, -0.17).rotateY(-(th + 90 + q) * RAD));
    if (!no) return; // mỗi nách lá vài hoa, chen nụ
    const s = no === 1 ? [[-42, 62, 1], [-14, 38, 1], [16, 66, 1], [44, 48, 1], [2, 84, 0], [-28, 88, 0]] : [[-26, 50, 0], [0, 34, 0], [26, 56, 0]];
    s.forEach(([da, a, no2], j) => { const t = th + q + da, d = huong(t, a + rnd() * 8), p = [sin(t * RAD) * 0.42, y + 0.32, -cos(t * RAD) * 0.42]; b.dat(no2 ? 'hoa' : 'nu', no2 ? F : nu, p, d, no2 ? 0.96 : 0.9 + 0.1 * rnd()); c.push([[0, y + 0.08, 0], p, d]); });
  }));
  b.add({ part: 'la-kem', w: 'U', fixed: true }, mesh(merge(kem), green('#7f9a55', '#a9b86c')));
  return b.cuong(c, 0.07, T);
}

// Nhân sâm: lá kép chân vịt xếp một vòng ở ngọn thân, một tán hoa trên cuống dài
function nhanSam() {
  const b = new Canh({ tilt: 8, dir: [0.06, 0.34, 1] }), T = xanh(0x8ea35c), M = laSamMat(), rnd = rng('sam canh');
  b.truc([[0.2, -8, 0], [0, -4, 0], [0, 0, 0]], (t) => 0.24 - 0.05 * t, T); b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(sweep([[0, 0, 0], [0.05, 7, 0], [0, 14, 0]], 0.13, 18, 10), T));
  // bốn lá kép mọc vòng; mỗi lá năm lá chét có cuống riêng, hai lá chét gốc nhỏ hơn hẳn
  [20, 112, 198, 291].forEach((th, i) => { const P = 8 + 0.7 * rnd(), d = huong(th, 58 + 6 * rnd()), e = [d[0] * P, d[1] * P * 0.84, d[2] * P], C = [], xoay = (g, a) => g.rotateX(-0.12).rotateY(-(th + a) * RAD).translate(...e);
    const G = [[0, 12.2, 5.3, 1.7], [-50, 10.8, 4.7, 1.4], [52, 11, 4.7, 1.4], [-104, 5.4, 2.8, 0.7], [106, 5.1, 2.6, 0.7]].map(([a, L, W, c], j) => { C.push(xoay(sweep([[0, 0, 0], [0, 0.06, -c * 0.5], [0, 0.04, -c - 0.1]], 0.06, 5, 6), a)); return xoay(uon(laSam(L, W, { ph: i * 2 + j }), L, [[0, 78], [0.4, 92 + 5 * rnd()], [1, 118 + 10 * rnd()]], 0.12).translate(0, 0.04, -c), a); });
    b.add({ part: 'la', w: 'L', fixed: true }, mesh(merge(G), M), mesh(merge([sweep([[0, 0, 0], [e[0] * 0.5, e[1] * 0.6, e[2] * 0.5], e], (t) => 0.105 - 0.03 * t, 14, 8), ...C]), T)); });
  const F = khuon('nhan-sam', 0.18), N = manh([blob(0.1, 0.11, 0.1, [0, 0.18, 0], 9), mau(0xdfe8b8)], [lathe([[0.02, 0], [0.08, 0.05], [0.1, 0.13], [0, 0.17]], 12), xanh(0x86a857)]), h = [], n = [], c = [], O = [0, 14, 0], G = 180 * (3 - Math.sqrt(5));
  for (let i = 0; i < 42; i++) { const y = 1 - 1.55 * (i + 0.5) / 42, d = huong(i * G, Math.acos(y) / RAD), L = 1.15 + 0.15 * rnd(), e = cong3(O, d, L); c.push(sweep([O, cong3(O, d, L * 0.5), e], 0.026, 4, 5)); (y > 0.72 ? n : h).push([y > 0.72 ? N : F, cong3(e, d, y > 0.72 ? 0 : 0.0), d, y > 0.72 ? 0.95 : 1.25]); } // vòng ngoài nở trước
  return xep(b, { h, n, c }, T);
}

// Bán hạ nam: cả cây, lá xẻ 3 thuỳ sâu, bông mo mọc sát gốc
function banHaNam() { // lá ba thuỳ trên cuống dài, gốc cuống phình thành bẹ trắng ôm nhau; mo mọc thấp giữa các bẹ; củ là chùm củ con sần sùi đầy rễ
  const b = new Canh({ tilt: 2, dir: [0.1, 0.2, 1] }), M = ['#3b7d2c', '#468a31'].map((c) => laBanHaMat(c)), rnd = rng('ban ha nam'), V = (...a) => new THREE.Vector3(...a);
  // củ: khối tròn méo, vỏ kem loang nâu, mắt sần
  const cu = [[], []], re = [], mat = [], vo = [['#8a6536', '#c9ae74', '#dcc78f', '#cdb67f'], ['#5d3f20', '#8c6838', '#c2a468', '#a98450']].map((m) => tissue({ tex: { stops: m.map((x, i) => [i / 3, x]), veins: 0, crepe: true, spots: { n: 420, from: 0, to: 1, color: 'rgba(96,62,28,0.2)', r: 13 } }, rough: 0.92, bump: 1.4, glow: 0.07 }));
  [[0.1, -1.7, 0.1, 1.5], [-2.3, -1.9, 0.7, 1.4], [2.1, -2.3, 0.5, 1.5], [0.4, -2.9, 1.6, 1.15], [-0.7, -2.2, -1.7, 1.25]].forEach(([x, y, z, R], c) => {
    const g = blob(R, R * 0.88, R, [0, 0, 0], 38), p = g.attributes.position, h = c * 2.3; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), n = v.clone().normalize(), d = 0.2 * sin(n.x * 4 + h) * cos(n.y * 3 + n.z * 4 + h) + 0.09 * sin(n.y * 8 + n.x * 4 + h) + 0.055 * sin(n.x * 13 + h) * sin(n.z * 12 + n.y * 9 + h) + 0.03 * sin(n.x * 23 + n.y * 19) * sin(n.z * 21 + h); v.addScaledVector(n, d * R); p.setXYZ(i, v.x + x, v.y + y, v.z + z); } g.computeVertexNormals(); cu[c > 2 ? 1 : 0].push(g);
    for (let i = 0; i < 6; i++) { const d = huong(i * 137.5 + c * 40, 35 + (i * 47) % 110), q = [x + d[0] * R * 0.98, y + d[1] * R * 0.86, z + d[2] * R * 0.98]; mat.push(sweep([q, cong3(q, d, 0.2), [q[0] + d[0] * 0.34, q[1] + d[1] * 0.2 + 0.3, q[2] + d[2] * 0.34]], (t) => (0.2 + 0.1 * (i % 3)) * (1 - 0.92 * t * t), 7, 8)); }
    for (let i = 0; i < 20; i++) { const d = huong(i * 137.5 + c * 71, 45 + 75 * rnd()), l = 2 + 3.8 * rnd(), q = [x + d[0] * R * 0.9, y + d[1] * R * 0.8, z + d[2] * R * 0.9], w = () => (rnd() - 0.5) * 1.1; re.push(sweep([q, [q[0] + d[0] * l * 0.35 + w() * 0.4, q[1] + d[1] * l * 0.2 - 0.2, q[2] + d[2] * l * 0.35 + w() * 0.4], [q[0] + d[0] * l * 0.65 + w(), q[1] - l * 0.4, q[2] + d[2] * l * 0.65 + w()], [q[0] + d[0] * l * 0.8 + w(), q[1] - l * 0.8, q[2] + d[2] * l * 0.8 + w()]], (t) => (0.045 + 0.05 * (i % 3 === 0)) * (1.15 - 0.85 * t), 14, 5)); }
  });
  b.add({ part: 'cu', w: 'T', fixed: true }, ...cu.map((g, i) => mesh(merge(g), vo[i])), mesh(merge(mat), xanh(0xeadfbf, { rough: 0.8 })), mesh(merge(re), xanh(0xd8c08a, { rough: 0.9 })));
  // lá: phiến ngả ra ngoài, mặt trên ngửa về phía sáng
  const CUONG = tissue({ tex: { stops: [[0, '#efeedd'], [0.09, '#dfe4b8'], [0.22, '#a9c26f'], [0.45, '#7fa04a'], [1, '#86a552']], veins: 14, parallel: true, vein: 'rgba(60,90,30,0.2)' }, rough: 0.5, coat: 0.15, glow: 0.08 });
  [[112, 27, 31, 1.02, 30], [246, 23, 40, 1.05, 34], [306, 30, 24, 0.94, 22], [38, 32, 19, 0.96, 18]].forEach(([th, P, a, k, chuc], i) => {
    const d = huong(th, a), e = [d[0] * P, d[1] * P * 1.02, d[2] * P], r0 = huong(th, 90), g = laBanHa(k, { ru: 0.75 + 0.5 * rnd(), gon: 0.8 + 0.6 * rnd(), ph: i * 1.9 }), F = V(r0[0] * cos(chuc * RAD), -sin(chuc * RAD), r0[2] * cos(chuc * RAD)), U = V(0, 1, 0.5).addScaledVector(F, -V(0, 1, 0.5).dot(F)).normalize(), X = F.clone().cross(U);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X, F, U).setPosition(...e)); b.add({ part: 'la', w: 'L', fixed: true }, mesh(g, M[i % 2]));
    const ngoai = [e[0] - F.x * 0.5, e[1] - 1.1, e[2] - F.z * 0.5]; b.add({ part: 'cuong-la', w: 'U', fixed: true }, mesh(sweep([[d[0] * 0.3, -1.1, d[2] * 0.3], [r0[0] * 0.62, 1.1, r0[2] * 0.62], [e[0] * 0.3 + r0[0] * 0.2, e[1] * 0.42, e[2] * 0.3 + r0[2] * 0.2], [e[0] * 0.72, e[1] * 0.8, e[2] * 0.72], ngoai, e], (t) => 0.24 + 0.2 * (1 - t) + 0.5 * Math.exp(-((t * P / 3.4) ** 2)), 34, 14), CUONG));
  });
  const O = [0.35, 3.4, 1.1], g = new THREE.Group(); g.position.set(...O); g.rotation.set(0.1, 0.12, -0.05); const g2 = g.clone();
  g.add(...moBanHa(0.95)); trucBanHa(0.95).forEach(([q, m]) => g2.add(mesh(q, m))); b.add({ part: 'mo', w: 'H', fixed: true }, g); b.add({ part: 'hoa', w: 'H', fixed: true }, g2);
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(sweep([[0.05, -0.9, 0.3], [0.2, 1.4, 0.9], O], (t) => 0.4 - 0.04 * t, 14, 12), xanh(0xa9bf78))); return b;
}

// Củ mài, cây cái: thân quấn sang phải, lá hình tim nhiều gân gốc, bông hoa cái thưa rủ xuống
function cuMai() {
  const b = new Canh({ tilt: 2, dir: [0.1, 0.14, 1] }), than = (y) => [0.42 * sin(-y * 0.8), y, 0.42 * cos(y * 0.8)], M = laMat('#3f7a2e', { n: 7, coat: 0.45, rough: 0.38, vein: 'rgba(200,222,140,0.5)' }), T = xanh(0x86a052);
  b.add({ part: 'coc', w: 'T', fixed: true }, mesh(sweep([[0, -11.5, 0], [0, -3, 0], [0, 6.2, 0]], (t) => 0.3 * Math.sqrt(1 - Math.max(0, (t - 0.97) / 0.0301) ** 2), 60, 12), xanh(0xb59a6e, { rough: 0.9 })));
  b.truc([...Array.from({ length: 34 }, (_, i) => than(-11 + i * 0.52)), [0.1, 7.3, 0.4], [-0.25, 8.2, 0.35], [-0.8, 8.9, 0.4]], (t) => 0.13 - 0.085 * t, T).dat('choi-la', ngon(laMat('#86b040', { n: 5, non: true }), { L: 1.5, W: 0.7 }), [-0.8, 8.85, 0.4], [-0.5, 1, 0.1]);
  const F = khuon('cu-mai', 0.2), c = [], nut = [[-8.6, 122, 9.5, 5.6], [-4.2, 116, 9.2, 5.4], [0, 122, 8.4, 4.8], [3.8, 116, 6.8, 3.8], [6.6, 122, 4, 2.2]];
  nut.forEach(([y, th, L, W]) => [th, 360 - th].forEach((t) => { const p = than(y); b.laUon(M, { list: laTim(L, W, 0.94), L, ang: [[0, 92], [0.35, 104], [1, 122]], nga: 62 * sin(t * RAD), pet: 2.8 * L / 9.5, th: t, y, r: 0.05, x: p[0], z: p[2], rp: 0.055, col: 0x93ab5c, mang: 0.1 }); }));
  [[-4.2, 116, 6.6], [-4.2, 244, 7], [0, 122, 7.6], [0, 238, 7], [3.8, 244, 6.4]].forEach(([y, th, L]) => { // trục bông hơi dích dắc
    const p = than(y), P = []; for (let i = 0; i <= 10; i++) { const t = i / 10, r = 2.6 * sin(Math.min(1, t * 2.4) * PI / 2) + 0.4 * t, a = 180 + (th - 180) * 0.62, zz = (i % 2 ? 0.06 : -0.06); P.push([p[0] + sin(a * RAD) * r + zz, y - L * Math.pow(t, 1.25), p[2] - cos(a * RAD) * r + 0.35 * t]); }
    c.push(sweep(P, (t) => 0.055 - 0.025 * t, 40, 7));
    for (let i = 2; i <= 10; i++) { const s = i % 2 ? 1 : -1, d = [s * 0.8, -0.35, 0.55]; b.dat(i > 8 ? 'nu' : 'hoa-cai', F, P[i], d, i > 8 ? 0.62 : 1.02 - 0.03 * i); }
  });
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(c), T)); return b;
}

// Cau: bông mo phân nhánh; hoa cái ở gốc nhánh, hoa đực xếp hai dãy phía ngọn
function cau() { // cụm hoa phân nhánh ba cấp, dày và vươn lên như chổi, mọc ở thân ngay dưới bẹ lá; hoa cái như hạt cườm ở gốc nhánh con, ngọn nhánh kín hoa đực
  const b = new Canh({ tilt: 3, dir: [0.06, 0.2, 1] }), rnd = rng('cau canh'), T = tissue({ tex: { stops: [[0, '#8fb04a'], [0.5, '#a3bb4c'], [1, '#b4c552']], veins: 0 }, rough: 0.5, coat: 0.15, glow: 0.07 }), VANG = tissue({ color: 0xd6da4a, rough: 0.6, glow: 0.2 }), NGON = tissue({ color: 0x7aa82c, rough: 0.55, glow: 0.08 });
  const R = (y) => 4.1 + 1.15 * Math.sin(PI * min(1, max(0, (y - 1) / 17)) ** 0.8), g0 = new THREE.CylinderGeometry(1, 1, 24, 44, 60, true).translate(0, 5.5, 0), pa = g0.attributes.position;
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), r = R(y); pa.setXYZ(i, pa.getX(i) * r, y, pa.getZ(i) * r - 6.6); } g0.computeVertexNormals();
  b.add({ part: 'be-la', w: 'T', fixed: true }, mesh(moDau(g0, -6.5, 17.5, 8, 4), moMat(tissue({ tex: { stops: [[0, '#86b862'], [0.3, '#92c46c'], [1, '#a3d083']], veins: 15, parallel: true, vein: 'rgba(235,250,215,0.14)' }, rough: 0.36, coat: 0.45, glow: 0.05 }))));
  const P0 = [[0, -0.6, -2.9], [0, -0.3, -0.6], [0, 1, 1], [0, 4.2, 1.7]], c0 = new THREE.CatmullRomCurve3(P0.map((p) => new THREE.Vector3(...p))); b.truc(P0, (t) => 1.15 - 0.6 * t, T, 16);
  b.add({ part: 'seo-mo', w: 'H', fixed: true }, mesh(sweep([[0, -0.62, -2.75], [0, -0.52, -2.3], [0, -0.45, -1.9]], (t) => 1.2 + 0.22 * sin(PI * t), 12, 24), xanh(0xb39a62, { rough: 0.9 }))); // mo đã rụng
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), to = [], manhN = [], ngonN = [], D = [], C = [], cai = khuonCai();
  const duc = [{ geo: merge([0, 120, 240].map((a) => new THREE.ConeGeometry(0.085, 0.27, 4, 1, true).translate(0, 0.13, 0).rotateX(0.5).rotateY(a * RAD))), mat: tissue({ color: 0xf2e84e, rough: 0.55, glow: 0.3 }) }, { geo: blob(0.06, 0.1, 0.06, [0, 0.12, 0], 5), mat: mau(0xf6f2b8) }];
  const lech = (d, k) => d.clone().add(V3((rnd() - 0.5) * k, (rnd() - 0.35) * k, (rnd() - 0.5) * k)).normalize();
  const nhanh = (p, d, L, cong, r0, r1, kho, seg = 14, luon = 0) => { const ph = rnd() * 6, Q = Array.from({ length: seg + 1 }, (_, i) => { const u = i / seg; return p.clone().addScaledVector(d, L * u).add(V3(luon * sin(u * 5 + ph) * u, cong * u * u, luon * cos(u * 6 + ph) * u)); }); kho.push(sweep(Q.map((q) => q.toArray()), (t) => lerp(r0, r1, t), seg, r0 > 0.2 ? 8 : 5)); return Q; };
  const N = 13;
  for (let i = 0; i < N; i++) {
    const s = i % 2 ? 1 : -1, t = i / (N - 1), a = s * lerp(80, 4, Math.pow(t, 0.85)), f = [0.15, 0.75, 0.42, 1][i % 4], d = V3(sin(a * RAD), cos(a * RAD) + 0.12, f * (0.55 + 0.35 * cos(a * RAD))).normalize();
    const Q1 = nhanh(c0.getPoint(lerp(0.5, 1, t)), d, lerp(4.6, 2.6, t), 0.5, 0.52 - 0.12 * t, 0.36 - 0.08 * t, to, 8);
    for (let j = 0; j < 3; j++) { // nhánh cấp hai
      const d2 = lech(d, 0.62), Q2 = nhanh(Q1[[4, 6, 8][j]], d2, 2.1 + rnd() * 0.9, 0.25, 0.25, 0.17, to, 6);
      for (let k = 0; k < 4; k++) { // nhánh con mang hoa, hơi gấp khúc
        const d3 = lech(d2, 0.5), L = 8.6 + rnd() * 3.6, ngang = Math.abs(d3.x), Q3 = nhanh(Q2[[2, 4, 5, 6][k]], d3, L, lerp(1.2, -1.5, ngang) + rnd() * 0.8, 0.11, 0.055, manhN, 20, 0.5), e0 = V3(d3.y, -d3.x, 0.25).normalize();
        const cuoi = Q3[20], dn = cuoi.clone().sub(Q3[18]).normalize(); nhanh(cuoi, lech(dn, 0.2), 1.6 + rnd() * 1.6, 0.3, 0.057, 0.02, ngonN, 5, 0.25); // ngọn xanh, không hoa
        if (k % 2 === 0) for (let h = 0; h < 2; h++) { const q = Q3[1 + h * 2], e = e0.clone().multiplyScalar(h ? -1 : 1).add(V3(0, 0.35, 0.6)).normalize(); C.push([cai, cong3(q.toArray(), e.toArray(), 0.1), e.toArray(), 0.72]); }
        for (let h = 5; h < 21; h++) for (const m of [0, 0.5]) { const q = Q3[h - 1].clone().lerp(Q3[h], m), g = (h * 2 + m * 2) * 2.4, e = e0.clone().multiplyScalar(Math.cos(g)).add(V3(0, 0, Math.sin(g))).addScaledVector(d3, 0.7).normalize(); D.push([duc, cong3(q.toArray(), e.toArray(), 0.06), e.toArray(), 1.1 - 0.018 * h]); }
      }
    }
  }
  b.dat('hoa-cai', gop(C), [0, 0, 0], [0, 1, 0]); b.dat('hoa-duc', gop(D), [0, 0, 0], [0, 1, 0]);
  b.add({ part: 'nhanh', w: 'U', fixed: true }, mesh(merge(to), T), mesh(merge(manhN), VANG), mesh(merge(ngonN), NGON)); return b;
}
/** Hoa cái của cau (bỏ hai hoa đực và mẩu trục). */
const khuonCai = () => khuon(() => { const h = FLOWERS.cau(); h.organs = h.organs.filter((o) => o.userData.organ.part !== 'hoa-duc' && o.userData.organ.w !== 'A'); return h; }, 0.22);

// Đại mạch: bông kép, mỗi mấu 3 bông nhỏ, râu dài; lá có bẹ ôm thân
/** chin: bông đã chín vàng, hạt căng giữa hai mày hoa. */
/** Đại mạch sáu hàng hạt. kieu: '' bông đang trổ, hơi nghiêng; 'cui' bông chắc hạt còn xanh, cổ bông cong gục xuống; 'chin' cả cây vàng khô, bông gục nhẹ. */
function daiMach(kieu = '') {
  const chin = kieu === 'chin', cui = kieu === 'cui', b = new Canh({ tilt: 0, lean: -5, dir: [0.34, 0.08, 1] }), V3 = (p) => new THREE.Vector3(...p), rnd = rng('dai mach canh'), nhe = luoi(100, 1) < 20;
  const la = (c1, c2, v = 5) => tissue({ tex: { stops: [[0, c1], [1, c2]], veins: v, parallel: true, vein: 'rgba(240,246,204,0.55)' }, glow: 0.08, rough: 0.55 }), T = xanh(chin ? 0xcdb26a : 0x86a566);
  const TH = cui ? [[0.2, -15, 0], [0, -6, 0], [0.1, -0.6, 0], [0.75, 3.1, 0], [2.3, 5.3, 0], [4.2, 5, 0]] : chin ? [[0.2, -15, 0], [0, -6, 0], [0.05, -1.4, 0], [0.4, 1.2, 0], [1.2, 3, 0]] : [[0.2, -15, 0], [0, -6, 0], [0, 0, 0]], BG = cui ? [[4.2, 5, 0], [5.4, 3.3, 0], [6.1, 0.4, 0], [6.2, -3, 0]] : chin ? [[1.2, 3, 0], [2.9, 5, 0], [5.2, 6.4, 0], [8, 7, 0]] : [[0, 0, 0], [0.1, 2.8, 0], [0.4, 5.6, 0], [1, 8.4, 0]];
  const tr = new THREE.CatmullRomCurve3([...TH, ...BG.slice(1)].map(V3)), bong = new THREE.CatmullRomCurve3(BG.map(V3)); b.truc([...TH, ...BG.slice(1)], (t) => 0.17 - 0.1 * t, T);
  // hệ trục đi theo bông: dọc trục, ra hai bên
  const khung = (u) => { const D = bong.getTangentAt(u), N = V3([D.y, -D.x, 0]); return { P: bong.getPointAt(u), D, ra: (th) => N.clone().multiplyScalar(sin(th * RAD)).add(V3([0, 0, -cos(th * RAD)])) }; };
  const VO = chin ? la('#c49c48', '#e6cb86', 6) : cui ? la('#a9b465', '#dcd99a', 6) : la('#93aa55', '#cdd48a', 6), RAU = chin ? la('#d2b365', '#ead296', 1) : la('#b4c574', '#d9df9f', 1), rau = [];
  const rauTu = (P, D, R, L, day) => { const lech = V3([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]).multiplyScalar(0.34), h = D.clone().addScaledVector(R, 0.2 + 0.16 * rnd()).add(lech).normalize(), e = P.clone().addScaledVector(h, L).addScaledVector(R, 0.05 * L); if (cui || chin) e.y -= 0.12 * L; rau.push(sweep([P.clone().addScaledVector(D, -0.12), P.clone().addScaledVector(h, L * 0.5), e], (t) => day * (1.08 - 0.85 * t), nhe ? 2 : 8, nhe ? 3 : 4)); };
  if (nhe) { // bản nhìn xa: thân bông có gợn hạt và vài chục râu, không gộp lưới
    b.add({ part: 'hoa-nhe', w: 'H', fixed: true }, mesh(sweep(BG, (t) => 0.5 * Math.min(1, 0.55 + t * 5) * (1 - 0.6 * t ** 4) * (1 + 0.13 * (Math.round(t * 12) % 2 ? 1 : -1)), 12, 6), xanh(chin ? 0xd0ac5c : cui ? 0xc0c37c : 0xafbd6c)));
    for (let i = 0; i < 22; i++) { const q = khung(0.06 + 0.92 * i / 21), R = q.ra(i * 137.5); rauTu(q.P.clone().addScaledVector(R, 0.35), q.D, R, 9.5 + rnd() * 1.5, 0.045); } b.add({ part: 'hoa-nhe', w: 'H', fixed: true }, mesh(merge(rau), xanh(chin ? 0xe0c582 : 0xc2cf86)));
  } else {
    const hat = tissueHat(), H = [], nhi = [mau(0xf0f0dc), mau(0xe8d25c, { rough: 0.8 })], tua = manh([merge([-1, 1].map((s) => sweep([[s * 0.1, 0.9, 0], [s * 0.3, 1.02, -0.02], [s * 0.4, 0.8, -0.02]], 0.009, 5, 4))), nhi[0]], [merge([-1, 1].map((s) => placed(antherGeo(0.3, 0.075), 0, 0, 0.68).translate(s * 0.4, 0, -0.02))), nhi[1]]);
    const mb = merge([-1, 1].map((s) => merge([petal({ L: 0.5, W: 0.08, claw: 0.85, m: 0.3, e: 0.2, er: 0.1, ek: 1, ang: 12, nu: 5, nv: 4 }), sweep([[0, 0.46, -0.1], [0, 0.8, -0.18], [0, 1.2, -0.26]], (t) => 0.01 * (1.15 - t), 4, 4)]).translate(0, 0, -0.16).rotateY(s * 56 * RAD))), N = 24;
    for (let i = 0; i < N; i++) { const q = khung(0.02 + 0.95 * i / (N - 1)), k = (i < 3 ? 0.6 + 0.13 * i : i > N - 6 ? lerp(1, 0.62, (i - N + 6) / 5) : 1) * (0.95 + 0.1 * rnd()) * (kieu ? 1 : 0.9), m0 = i % 2 ? 90 : 270;
      [-58, 0, 58].forEach((da) => { const th = m0 + da + (rnd() - 0.5) * 7, R = q.ra(th), d = q.D.clone().multiplyScalar(0.9).addScaledVector(R, (da ? 0.4 : 0.36) + 0.05 * rnd()).normalize(), p = q.P.clone().addScaledVector(R, 0.13); H.push([manh([hat, VO], [mb, VO]), p.toArray(), d.toArray(), k]); if (!kieu && i > 7 && i < 16 && (i + da) % 3 !== 0) H.push([tua, p.toArray(), d.toArray(), k]); rauTu(p.clone().addScaledVector(d, 1.08 * k), q.D.clone().lerp(d, 0.5).normalize(), R, lerp(11.5, 9, i / N) + rnd() * 1.6, 0.026); }); }
    b.dat(chin ? 'qua-chin' : 'hoa', [...gop(H), { geo: merge(rau), mat: RAU }], [0, 0, 0], [0, 1, 0]);
  }
  const M = laMat(chin ? '#c2ab62' : '#4d7f43', { n: 1, rough: 0.62, coat: 0.05, vein: 'rgba(200,222,166,0.35)' });
  [[-5.2, 96, 14, 1.5, 20], [-11, 262, 19, 1.8, 26]].forEach(([y, th, L, W, a]) => { b.add({ part: 'la', w: 'L', fixed: true, th, r: 0.16, y }, mesh(petal({ L, W, claw: 0.82, m: 0.28, e: 0.02, er: 0.02, ek: 1, fold: 0.16, cup: 0.12, pleat: 0.012, pn: 9, twist: 0.5, ang: [[0, a], [0.4, a + 18], [0.7, a + 52], [1, 118]], nu: 50, nv: 12 }), M));
    const be = chin ? la('#cbb268', '#d8c284', 11) : la('#7fa25a', '#94b468', 11); b.add({ part: 'be-la', w: 'U', fixed: true }, mesh(sweep([[0.02, y - 4.2, 0], [0.01, y - 2, 0], [0, y + 0.1, 0]], (t) => 0.2 + 0.03 * t, 12, 14), be), mesh(merge([-1, 1].map((s) => sweep([[0, y + 0.05, 0], [0.12 * s, y + 0.1, 0.18], [0.3 * s, y - 0.05, 0.2]].map(([x, yy, z]) => { const c = cos(th * RAD), q = sin(th * RAD); return [x * c - z * q, yy, x * q + z * c]; }), (t) => 0.06 * (1.05 - t), 6, 5))), xanh(chin ? 0xd8c284 : 0xc9d6a0))); }); // tai lá ôm quanh thân
  return b;
}
/** Hạt còn vỏ: thoi mập, lưng tròn, đầu thon vào chân râu. */
function tissueHat() { const g = blob(0.3, 0.58, 0.25, [0, 0, 0], 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.58, k = 1 - 0.34 * Math.max(0, y) ** 1.5 - 0.14 * Math.max(0, -y) ** 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) + 0.55, p.getZ(i) * k - 0.02 - 0.05 * (1 - y * y)); } g.computeVertexNormals(); return g; }

Object.assign(FLOWERS, { 'long-nao:canh': longNao, 'ha-thu-o:canh': haThuO, 'dau-tam:canh': dauTam, 'ca-phe:canh': caPhe, 'nhan-sam:canh': nhanSam, 'ban-ha-nam:canh': banHaNam, 'cu-mai:canh': cuMai, 'cau:canh': cau, 'dai-mach:canh': () => daiMach(), 'dai-mach:canh-cui': () => daiMach('cui') });
export { chumKep, daiMach };
