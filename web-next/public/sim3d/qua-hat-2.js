// ─────────────────────────────────────────────────────────────────────────
// Quả và hạt của 9 loài ở flowers-2.js. Mọi phần là khối đặc kín để dao cắt được.
// Đơn vị cm thật; cỡ quả theo Flora of China. Bề dày từng lớp vỏ là phần dựng hình.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, sweep, blob, merge, mesh, tissue, petal, fuzz, rng, lerp, tube } from './botany.js';
import { FLOWERS } from './flowers.js';
import { tron, than, doi, dac, vong, vo, vach, dat, que, cuc, mau, van, hat, Qua } from './qua-hat.js';

const RAD = Math.PI / 180, { sin, cos, max, min, abs, exp, PI } = Math;
const cau = (R, H = R) => Array.from({ length: 13 }, (_, i) => { const a = PI * i / 12; return [R * sin(a), H * (1 - cos(a))]; });
/** Hai nửa của một lớp vỏ, tách ra hai bên. */
const haiNua = (b, part, w, S, trong, m, cat, xa, them) => { [0, 180].forEach((a) => { const g = vo(S, trong, a, 89.96, 46, 60); b.khoi(part, w, [[g, m, cat]], { a, no: cuc(a, xa, 0), them: them ? them(g, a) : [] }); }); return b; };

// ── Long não: quả tím đen ngồi trên chén (đế hoa lớn lên) ───────────────────
function longNaoQua() {
  const b = new Qua({ dir: [1, 0.3, 0.7], ngangY: 0.52 }), S = doi(tron(cau(0.36, 0.38)), 0, 0.16, 0), T = doi(tron(cau(0.345, 0.365)), 0, 0.175, 0), H = doi(tron(cau(0.25, 0.27)), 0, 0.27, 0);
  haiNua(b, 'vo-ngoai', 'Q1', S, T, mau(0x2a1f33, { coat: 0.8, rough: 0.25 }), 0x3a2743, 0.36);
  haiNua(b, 'thit', 'Q2', T, H, mau(0x8f9a4a, { coat: 0.3 }), 0xa9b25c, 0.2);
  b.khoi('hat', 'X2', [[dac(H, 0.004), mau(0x5b4630, { rough: 0.8 }), 0xf4ecc9]]);
  b.khoi('chen', 'U', [[dac(tron([[0, -0.32], [0.07, -0.3], [0.1, -0.1], [0.2, 0.08], [0.235, 0.2], [0.2, 0.215], [0.13, 0.15], [0, 0.13]]), 0, 40, 40), mau(0x8a9a4e, { rough: 0.7 }), 0xcdd29a]], { fixed: true });
  return b.cuong([[0, -0.28, 0], [0.02, -0.6, 0], [0.08, -0.95, 0]], 0.045);
}
const longNaoHat = () => hat({ S: than(0.53, 0.5, 0.5, { p: 0.96 }), tv: 0.022, voMat: van([[0, '#5b4630'], [1, '#6d553a']], { veins: 7, rough: 0.8 }), voCat: 0x7d6142, la: { t: 0.026, g: 0.002 }, truc: que([[0, 0.2, 0], [0, 0.16, 0], [0, 0.11, 0]], 0.026, 12, 10) });

// ── Hà thủ ô đỏ: quả đóng ba cạnh trong bao hoa có cánh ─────────────────────
const haS = tron([[0, 0], [0.04, 0.015], [0.1, 0.1], [0.115, 0.16], [0.075, 0.235], [0.02, 0.28], [0, 0.285]], (r, y, u, th) => [r * (1 + 0.2 * cos(3 * (th - PI / 6))), y]);
function haThuOQua() {
  const b = new Qua({ dir: [1, 0.3, 0.85], ngangY: 0.15 }), V = tissue({ tex: { stops: [[0, '#b9c07a'], [0.5, '#e3e0b4'], [1, '#efe6c6']], veins: 7, vein: 'rgba(130,110,60,0.35)' }, glow: 0.2, trans: 0.4 });
  [30, 150, 270].forEach((a) => { const O = tube({ prof: [[0.03, -0.02], [0.13, 0.06], [0.155, 0.16], [0.11, 0.27], [0.04, 0.33]], from: -58, to: 58, nu: 20, nv: 24 }), canh = new THREE.PlaneGeometry(1, 1, 26, 8); // mảnh ngoài: ôm quả, lưng có cánh mỏng
    const p = canh.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, y = -0.16 + 0.62 * u, r0 = 0.15 * sin(PI * min(1, max(0, (y + 0.06) / 0.42))), r1 = 0.33 * Math.pow(max(0, sin(PI * u)), 0.55); p.setXYZ(i, 0.012 * sin(u * 14) * v, y, -(lerp(min(r0, r1), max(r0, r1), v))); } canh.computeVertexNormals();
    b.add({ part: 'bao-hoa', w: 'K', th: a, r: 0, y: 0, ang: 0, n: 1, no: cuc(a, 0.36, 0) }, mesh(merge([O, canh].map((g) => { const q = g.index ? g : g; return q; })), V)); });
  haiNua(b, 'vo-qua', 'Q1', haS, 0.008, mau(0x2f2119, { coat: 0.8, rough: 0.28 }), 0x5b4433, 0.16);
  b.khoi('hat', 'X2', [[dac(haS, 0.0095), mau(0xc9a878, { rough: 0.7 }), 0xf6f0dc]]);
  return b.cuong([[0, 0.01, 0], [0, -0.2, 0], [0.03, -0.42, 0]], 0.016, 0xb4c07a);
}
const haThuOHat = () => { const S = (u, th, t = 0) => { const p = haS(u, th, 0.0095 + t); return [p[0], p[1] - 0.142, p[2]]; }; return hat({ S, tv: 0.004, voMat: mau(0xc9a878, { rough: 0.7 }), voCat: 0x9c7a50, nhu: 0xfbf8ee, phoi: [[merge([que([[0, 0.1, 0.03], [0, 0.03, 0.036], [0, -0.02, 0.036]], 0.0095, 14), dat(dac(than(0.085, 0.034, 0.007), 0, 12, 14), [0.0045, -0.052, 0.036]), dat(dac(than(0.085, 0.034, 0.007), 0, 12, 14), [-0.0045, -0.052, 0.036])]), 0xf0e9a4]] }); };

// ── Dâu tằm: quả kép, mỗi hoa cái thành một quả đóng bọc trong đài nạc ──────
function dauTamQua() {
  const b = new Qua({ dir: [1, 0.2, 0.9], ngangY: 1.1 }), rnd = rng('qua dau'), G = { 0: [[], [], []], 180: [[], [], []] }, R = (y) => 0.36 * Math.pow(max(0, sin(PI * (0.06 + 0.9 * y / 2.2))), 0.55), u1 = dac(than(0.31, 0.3, 0.34, { p: 0.9, mod: (u, th) => 1 + 0.06 * cos(4 * th) }), 0, 12, 16), a1 = dac(than(0.17, 0.14, 0.11, { nhon: 0.2 }), 0, 8, 10);
  for (let i = 0; i < 74; i++) { const y = 0.12 + 1.98 * (i + 0.5) / 74, th = (i * 137.508) % 360, a = cos(th * RAD) > 0 ? 0 : 180, c = cuc(th, R(y), y), k = 0.86 + 0.2 * rnd(), e = 90 - (y - 1.1) * 38, r = [-e, -th, rnd() * 60]; G[a][0].push(dat(u1, c, r, k)); G[a][1].push(dat(a1, c, r, k)); const o = cuc(th, 0.165 * k * sin(e * RAD), 0.165 * k * cos(e * RAD)), q = c.map((x, j) => x + o[j]); [-1, 1].forEach((s) => G[a][2].push(sweep([q, [q[0] + 0.03 * s, q[1] + 0.03, q[2] + o[2] * 0.15], [q[0] + o[0] * 0.4 + 0.06 * s, q[1] + 0.05, q[2] + o[2] * 0.35]], (t) => 0.009 * (1.1 - t), 5, 4))); }
  [0, 180].forEach((a) => { b.khoi('dai-nac', 'Q2', [[merge(G[a][0]), mau(0x3d1230, { coat: 0.85, rough: 0.22, glow: 0.04 }), 0x7d1f48]], { a: 0, n: 37, no: cuc(a, 0.55, 0), them: [[merge(G[a][2]), mau(0x4a3524)]] }); b.khoi('qua-dong', 'Q3', [[merge(G[a][1]), mau(0xc8a868, { rough: 0.7 }), 0xefe2b6]], { a: 0, n: 37, no: cuc(a, 0.24, 0) }); });
  b.khoi('truc', 'Q4', [[que([[0, 0.02, 0], [0, 1.1, 0], [0, 2.05, 0]], 0.12, 30, 16), mau(0xc8cf92), 0xe6e4bf]]);
  return b.cuong([[0, 0.06, 0], [0, -0.35, 0], [0.05, -0.8, 0]], 0.05).lat();
}
function dauTamHat() { // phôi cong hình móc trong nội nhũ
  const C = (k, a0, a1, r = 0.04) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8) * RAD; return [k, sin(a) * r * 1.15, 0.008 - cos(a) * r]; });
  return hat({ S: than(0.15, 0.125, 0.09, { nhon: 0.15 }), tv: 0.004, voMat: mau(0xcfae70, { rough: 0.7 }), voCat: 0x9a7a45, nhu: true, phoi: [[merge([que(C(0, 40, 160), 0.0085, 18), que(C(0.0058, -80, 52), 0.0068, 18), que(C(-0.0058, -80, 52), 0.0068, 18)]), 0xeef0b4]] });
}

// ── Cà phê: quả hạch đỏ, hai nhân, mặt trong phẳng có rãnh ──────────────────
/** Nhân cà phê phía d (±1): lưng cong, mặt bụng phẳng có rãnh dọc. L, W, D nửa kích thước. */
const nhan = (d, L, W, D, k = 0, ran = 0.13) => (u, th, t = 0) => { const a = PI * u, e = Math.pow(max(0, sin(a)), 0.78), zz = -cos(th), q = sin(th), sx = zz < 0 ? Math.sign(q) * Math.pow(abs(q), 1.9) : q, x = sx * (W - t) * e, v = zz > 0 ? zz * (D - t) * e : zz * 0.03 * e; const g = zz < 0 ? ran * exp(-((sx * W * e / 0.06) ** 2)) * Math.pow(max(0, 1 - (cos(a) * (L - t) / L) ** 2), 0.25) : 0; return [x, -cos(a) * (L - t), d * (k + t + max(v, 0) + (zz < 0 ? v : 0) + g)]; };
const CP = [[0, 0], [0.3, 0.04], [0.56, 0.36], [0.6, 0.72], [0.5, 1.12], [0.24, 1.36], [0.1, 1.37], [0.08, 1.33], [0, 1.33]];
function caPheQua() {
  const b = new Qua({ dir: [1, 0.22, 0.75], ngangY: 0.7 }), S = tron(CP), T = (u, th) => S(u, th, 0.03), H = doi(tron([[0, 0], [0.24, 0.04], [0.455, 0.35], [0.47, 0.6], [0.36, 0.98], [0, 1.12]]), 0, 0.12, 0);
  haiNua(b, 'vo-ngoai', 'Q1', S, T, tissue({ tex: { stops: [[0, '#a3161a'], [0.6, '#c21f20'], [1, '#8f1416']], veins: 0, vein: 'rgba(0,0,0,0)' }, coat: 0.8, rough: 0.25, glow: 0.08 }), 0xb3262a, 0.75);
  haiNua(b, 'thit', 'Q2', T, H, mau(0xe8c27a, { coat: 0.5, rough: 0.35 }), 0xf0cf8f, 0.45);
  [1, -1].forEach((d) => { const y = 0.68, No = doi(nhan(d, 0.5, 0.42, 0.4, 0.012, 0.1), 0, y, 0), Tr = doi(nhan(d, 0.465, 0.385, 0.355, 0.034), 0, y, 0);
    b.khoi('vo-trau', 'Q3', [[merge([dac(No, 0, 50, 60)]), mau(0xe9d9a8, { rough: 0.6 }), 0xcdb67c]], { no: [0, 0, d * 0.22] }); b.khoi('hat', 'X2', [[dac(Tr, 0, 60, 80), mau(0x9fae86, { rough: 0.5 }), 0xdfe4c4]], { no: [0.0, 0, d * 0.22] }); });
  return b.cuong([[0, 0.05, 0], [0, -0.12, 0], [0.02, -0.35, 0]], 0.09).lat();
}
function caPheHat() {
  const S = doi(nhan(1, 0.465, 0.385, 0.355, 0), 0, 0, -0.14);
  return hat({ S, tv: 0.008, voMat: mau(0xb9b893, { rough: 0.45, coat: 0.2 }), voCat: 0x8f8a5e, nhu: 0xe6e8cf, phoi: [[merge([que([[0, -0.4, 0.05], [0, -0.33, 0.07], [0, -0.25, 0.085]], 0.022, 14), dat(dac(than(0.12, 0.085, 0.014), 0, 12, 14), [0.009, -0.2, 0.09]), dat(dac(than(0.12, 0.085, 0.014), 0, 12, 14), [-0.009, -0.2, 0.09])]), 0xf6f1b8]], dir: [0.8, 0.25, -1] });
}

// ── Nhân sâm: quả đỏ dẹt, hai hạt ───────────────────────────────────────────
function nhanSamQua() {
  const b = new Qua({ dir: [1, 0.3, 0.8], ngangY: 0.24 }), S = tron(cau(0.33, 0.225), (r, y, u, th) => [r * (1 + 0.05 * cos(2 * th)), y]), T = (u, th) => S(u, th, 0.012);
  const h = [1, -1].map((d) => doi(than(0.31, 0.215, 0.36, { p: 0.75 }), 0, 0.225, d * 0.135));
  haiNua(b, 'vo-ngoai', 'Q1', S, T, mau(0xc4161c, { coat: 0.9, rough: 0.2, glow: 0.1 }), 0xb01a1e, 0.4);
  b.khoi('thit', 'Q2', [[dac((u, th) => S(u, th, 0.02)), mau(0xe9674f, { coat: 0.6, rough: 0.3 }), 0xf08a6e]]);
  h.forEach((s, i) => b.khoi('hat', 'X2', [[dac(s), mau(0xeee3c2, { rough: 0.8 }), 0xf7f0da]], { no: [0, 0.42, i ? -0.2 : 0.2] }));
  b.add({ part: 'dai', w: 'U', fixed: true }, mesh(merge([0, 72, 144, 216, 288].map((t) => petal({ L: 0.05, W: 0.05, claw: 0.9, m: 0.2, e: 0.05, er: 0.05, ek: 1, ang: 40, nu: 6, nv: 6 }).translate(0, 0.44, -0.05).rotateY(-t * RAD))), mau(0x7a5a34)), mesh(merge([1, -1].map((d) => sweep([[0, 0.43, d * 0.012], [0, 0.49, d * 0.02], [0, 0.53, d * 0.06]], (t) => 0.012 * (1.2 - t), 8, 6))), mau(0x8a6a3c)));
  return b.cuong([[0, 0.015, 0], [0, -0.3, 0], [0.03, -0.6, 0]], 0.028, 0x9aa860);
}
const nhanSamHat = () => hat({ S: than(0.46, 0.4, 0.17, { k: 0.22, mod: (u, th) => 1 + 0.03 * sin(u * 26) * cos(5 * th) }), tv: 0.022, voMat: mau(0xeadfbd, { rough: 0.85 }), voCat: 0xc9b98a, nhu: true, phoi: [[merge([que([[0, 0.165, 0.01], [0, 0.15, 0.008], [0, 0.135, 0.005]], 0.012, 10), blob(0.011, 0.016, 0.014, [0, 0.125, 0.004], 10)]), PHOI]] });
const PHOI = 0xf6efb8;

// ── Bán hạ nam: nhiều quả mọng trên một trục ────────────────────────────────
function banHaQua() {
  const b = new Qua({ dir: [1, 0.35, 0.8], ngangY: 0.95 }), rnd = rng('qua ban ha'), G = { 0: [[], []], 180: [[], []] }, q = dac(than(0.42, 0.4, 0.4, { p: 0.9 }), 0, 14, 18), h = dac(than(0.23, 0.22, 0.22, { p: 0.95 }), 0, 9, 12), num = [];
  for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, y = 0.24 + 1.42 * t, th = (i * 137.508) % 360, R = 0.52 * Math.pow(sin(PI * (0.14 + 0.72 * t)), 0.6), a = cos(th * RAD) > 0 ? 0 : 180, c = cuc(th, R, y), k = 0.88 + 0.2 * rnd(), e = 90 - (y - 0.95) * 45; G[a][0].push(dat(q, c, [-e, -th, 0], k)); G[a][1].push(dat(h, c, [-e, -th, 0], k)); const o = cuc(th, 0.205 * k * sin(e * RAD), 0.205 * k * cos(e * RAD)); num.push([a, blob(0.035, 0.035, 0.035, c.map((x, j) => x + o[j]), 7)]); }
  [0, 180].forEach((a) => { b.khoi('qua-mong', 'Q2', [[merge(G[a][0]), mau(0xeef0dc, { coat: 0.6, rough: 0.3, glow: 0.14 }), 0xe3e8c4]], { n: 23, no: cuc(a, 0.62, 0), them: [[merge(num.filter((x) => x[0] === a).map((x) => x[1])), mau(0x6a4a3a)]] }); b.khoi('hat', 'X2', [[merge(G[a][1]), mau(0xb89a68, { rough: 0.8 }), 0xf6f1de]], { n: 23, no: cuc(a, 0.24, 0) }); });
  b.khoi('truc', 'Q4', [[que([[0, 0.0, 0], [0, 0.85, 0], [0, 1.68, 0]], 0.27, 30, 20), mau(0xd9d6a6), 0xeeecca]]);
  return b.cuong([[0, 0.08, 0], [0, -0.8, 0], [0.12, -1.7, 0]], 0.24);
}
const banHaHat = () => hat({ S: than(0.27, 0.24, 0.24, { nhon: 0.12, p: 0.92 }), tv: 0.01, voMat: mau(0xb89a68, { rough: 0.85 }), voCat: 0x8c6f42, nhu: true, phoi: [[que([[0, 0.1, 0], [0, 0.03, 0], [0, -0.06, 0]], 0.024, 20, 12), PHOI]] });

// ── Củ mài: quả nang ba cánh, hạt có cánh mỏng ──────────────────────────────
/** Một thuỳ quả: dẹt, toả ra từ trục theo hướng θ = 0. */
const thuyCM = (t0 = 0) => (u, th, t = 0) => { const a = PI * u, q = t + t0, c = sin(a), R = 1.5 * Math.pow(max(0, c), 0.62), d = 0.23 * Math.pow(max(0, c), 0.8), z = -cos(th); return [sin(th) * max(0.001, d - q) * (1 - 0.35 * max(0, z)), 1.05 - cos(a) * (1.02 - q), -(R - q) * (0.5 + 0.5 * -z) - 0.02 - q * 0.5]; };
function cuMaiQua() {
  const b = new Qua({ dir: [0.85, 0.35, 1], ngangY: 1.02, xoay: 0 }), S = thuyCM(), I = thuyCM(0.035), V = van([[0, '#a58a52'], [0.5, '#bfa468'], [1, '#a88c54']], { veins: 9, rough: 0.75 }), dia = merge([dac(than(0.022, 0.98, 0.86, { p: 0.3 }), 0, 8, 26), dac(than(0.075, 0.42, 0.36, { p: 0.7 }), 0, 8, 16)]);
  [0, 120, 240].forEach((a) => { b.khoi('manh-vo', 'Q1', [[merge([dac(S, 0, 46, 48), dacNguoc(I)]).rotateY(-a * RAD), V, 0xdcc68e]], { a, no: cuc(a, 0.7, 0) }); b.khoi('hat', 'X2', [[merge([-1, 1].map((s) => dat(dia, [s * 0.06, 1.02 + s * 0.05, -0.78], [0, 0, 90]))).rotateY(-a * RAD), mau(0xb07c42, { rough: 0.7 }), 0xefe2bb]], { a, n: 2, no: [cuc(a, 0.75, 0)[0], 0.75, cuc(a, 0.75, 0)[2]] }); });
  b.khoi('truc', 'Q4', [[que([[0, 0.02, 0], [0, 1, 0], [0, 2.08, 0]], 0.07, 24, 14), mau(0xb99c60), 0xe3d3a2]]);
  b.add({ part: 'bao-hoa', w: 'U', fixed: true }, mesh(merge([0, 60, 120, 180, 240, 300].map((t) => petal({ L: 0.13, W: 0.08, claw: 0.9, m: 0.3, e: 0.3, er: 0.2, ang: [[0, 50], [1, 20]], nu: 8, nv: 6 }).translate(0, 2.08, -0.05).rotateY(-t * RAD))), mau(0x8a6a3c)));
  return b.cuong([[0, 0.05, 0], [0, -0.18, 0], [0.05, -0.4, 0]], 0.06, 0x9a8250);
}
const dacNguoc = (I) => { const g = dac(I, 0, 46, 48), i = g.index.array, n = g.attributes.normal.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } for (let k = 0; k < n.length; k++) n[k] *= -1; return g; };
function cuMaiHat() { // cánh mỏng bao quanh hạt
  const S = than(0.46, 0.4, 0.1, { p: 0.62 });
  return hat({ S, tv: 0.008, voMat: mau(0x9c6a36, { rough: 0.8 }), voCat: 0x7a5228, nhu: true, phoi: [[merge([que([[0, 0.17, 0], [0, 0.14, 0], [0, 0.11, 0]], 0.014, 10), dat(dac(than(0.12, 0.11, 0.014), 0, 10, 16), [0, 0.06, 0])]), PHOI]], dir: [1, 0.3, 0.5],
    ngoai: (b) => b.khoi('canh', 'X1', [[vong(than(1.02, 0.94, 0.018, { p: 0.55 }), than(0.44, 0.38, 0.03, { p: 0.6 }), 30, 60), van([[0, '#c99a5a'], [0.5, '#dcb478'], [1, '#c99a5a']], { veins: 21, rough: 0.6, glow: 0.2, vein: 'rgba(130,80,30,0.3)' }), 0xd9b67c]], { no: [-0.55, 0, 0] }) });
}

// ── Cau: vỏ quả giữa nhiều xơ, vỏ trong mỏng, một hạt ───────────────────────
const CAU = [[0, 0], [1.0, 0.1], [1.85, 1.2], [2.0, 2.5], [1.6, 4.1], [0.7, 5.2], [0.16, 5.45], [0, 5.42]];
const cauHatS = tron([[0, 0], [0.9, 0.02], [1.18, 0.4], [1.14, 1.1], [0.7, 1.95], [0.22, 2.25], [0, 2.28]]);
function cauQua() {
  const b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 2.4 }), S = tron(CAU), T = (u, th) => S(u, th, 0.07), H = doi(tron([[0, 0], [0.98, 0.02], [1.3, 0.44], [1.26, 1.2], [0.8, 2.12], [0.26, 2.48], [0, 2.52]]), 0, 1.28, 0), Ht = doi(cauHatS, 0, 1.38, 0);
  haiNua(b, 'vo-ngoai', 'Q1', S, T, van([[0, '#d98a2b'], [0.6, '#e8a33c'], [1, '#d07f26']], { veins: 21, vein: 'rgba(150,80,20,0.18)', coat: 0.5, rough: 0.35 }), 0xc97a24, 1.6);
  const X = (a) => { const l = []; for (let i = 0; i < 90; i++) { const th = a - 86 + 172 * ((i * 0.618) % 1), k = 0.35 + 0.6 * ((i * 0.377) % 1), P = [0, 0.14, 0.3, 0.5, 0.7, 0.86, 1].map((u) => { const o = T(0.08 + u * 0.84, th * RAD), n = H(0.08 + u * 0.84, th * RAD); return [0, 1, 2].map((j) => lerp(n[j], o[j], k)); }); l.push(que(P, 0.03, 18, 5)); } return merge(l); };
  [0, 180].forEach((a) => b.khoi('xo', 'Q2', [[vo(T, H, a, 89.96, 46, 60), van([[0, '#d8bd82'], [1, '#e2cb95']], { veins: 41, vein: 'rgba(140,100,50,0.5)', rough: 0.95 }), 0xe2cb95]], { a, no: cuc(a, 0.95, 0) }));
  [0, 180].forEach((a) => b.khoi('xo', 'Q2', [[X(a), mau(0xb08a4e, { rough: 0.95 }), 0x9c7440]], { no: cuc(a, 0.95, 0) }));
  haiNua(b, 'vo-trong', 'Q3', H, Ht, mau(0xc9a86c, { rough: 0.7 }), 0xa87f48, 0.4);
  b.khoi('hat', 'X2', [[dac(Ht, 0.004), mau(0xa5683c, { rough: 0.7 }), 0xf1e6d2]]); b.khoi('hat', 'X2', [[nepCau(1.38), mau(0x8f4f2c), 0x9a5632]], { n: 0 });
  const D = tissue({ tex: { stops: [[0, '#a8a25a'], [1, '#b99a5c']], veins: 15, parallel: true, vein: 'rgba(100,80,40,0.3)' } });
  b.add({ part: 'bao-hoa', w: 'U', fixed: true }, mesh(merge([0, 60, 120, 180, 240, 300].map((t, i) => petal({ L: i % 2 ? 1.5 : 1.9, W: 2, claw: 0.9, m: 0.35, e: 0.3, er: 0.2, ek: 1.5, cup: 0.5, ang: [[0, 88], [0.5, 40], [1, 20]], nu: 16, nv: 14 }).translate(0, -0.12, -0.35).rotateY(-t * RAD))), D));
  return b.cuong([[0, 0.05, 0], [0, -0.4, 0], [0.1, -0.9, 0]], 0.42, 0xa8a25a).lat();
}
/** Vỏ hạt ăn sâu thành nếp vào nội nhũ: các tấm mỏng hướng tâm, dài ngắn không đều. */
function nepCau(dy = 0) {
  const l = [], rnd = rng('nep cau'), f = (y) => (y < 0.4 ? lerp(0.86, 1.13, y / 0.4) : y < 1.1 ? 1.12 : lerp(1.12, 0.3, (y - 1.1) / 1.0));
  for (let i = 0; i < 15; i++) { const y = 0.22 + 1.55 * i / 14; for (let j = 0; j < 16; j++) { const th = j * 22.5 + (i % 2) * 11 + rnd() * 8, R = f(y) * 0.97, d = R * (0.45 + 0.4 * rnd()), c = cuc(th, R - d / 2 - 0.01, y + dy); l.push(dat(dac(than(d, 0.26 + 0.14 * rnd(), 0.05, { p: 0.5 }), 0, 8, 8).rotateY(rnd() * PI), c, [90 + (rnd() - 0.5) * 16, -th, 0])); } }
  return merge(l);
}
function cauHat() {
  const S = (u, th, t = 0) => { const p = cauHatS(u, th, t); return [p[0], p[1] - 1.1, p[2]]; };
  const b = hat({ S, tv: 0.03, voMat: van([[0, '#9a5e34'], [0.5, '#b0733f'], [1, '#8f5530']], { veins: 13, vein: 'rgba(230,200,150,0.55)', rough: 0.75 }), voCat: 0x8a4c2a, nhu: 0xf4ead8, dir: [1, 0.2, 0.7], ngangY: -0.1 });
  b.khoi('nep', 'X3', [[nepCau(-1.1), mau(0x9a5632, { rough: 0.8 }), 0x9a5632]], { n: 1 });
  b.khoi('phoi', 'X4', [[merge([dac(doi(than(0.3, 0.2, 0.2), 0, -0.92, 0), 0, 16, 18)]), mau(PHOI, { glow: 0.16 }), 0xe4cf55]], { no: [0, -0.7, 0] });
  return b;
}

// ── Đại mạch: quả thóc trong hai mày hoa ────────────────────────────────────
const dmS = (u, th, t = 0) => { const p = than(0.86, 0.29, 0.34, { p: 0.62 })(u, th, t), h = ((th % (2 * PI)) + 2 * PI) % (2 * PI), c = 1 - 0.3 * exp(-((h - PI) ** 2) / 0.05) * Math.pow(max(0, sin(PI * u)), 0.5); return [p[0] * c, p[1] + 0.45, p[2] * c]; }; // rãnh dọc ở mặt bụng (θ = 180)
function daiMachQua() {
  const b = new Qua({ dir: [1, 0.25, 0.55], ngangY: 0.45 }), V = van([[0, '#c9ad62'], [0.5, '#dcc379'], [1, '#cfb166']], { veins: 5, vein: 'rgba(130,100,40,0.35)', rough: 0.7 }), O = (u, th, t = 0) => { const p = than(1.02, 0.37, 0.43, { p: 0.6 })(u, th, t); return [p[0], p[1] + 0.47, p[2]]; };
  b.khoi('may-hoa-duoi', 'B', [[vo(O, 0.014, 0, 104, 46, 50), V, 0xb99b52]], { a: 0, no: [0, 0, -0.45], them: [[merge([sweep([[0, 0.93, -0.03], [0, 1.4, -0.06], [0, 1.95, -0.12]], (t) => 0.02 * (1.08 - 0.3 * t), 14, 7), ...Array.from({ length: 13 }, (_, i) => { const y = 1.02 + i * 0.07, z = -0.035 - (y - 0.95) * 0.08; return sweep([[0, y, z], [(i % 2 ? 1 : -1) * 0.03, y + 0.045, z]], 0.003, 2, 4); })]), V]] });
  b.khoi('may-hoa-tren', 'B', [[vo((u, th, t = 0) => O(u, th, 0.016 + t), 0.012, 180, 82, 46, 40), V, 0xcdb16a]], { a: 0, no: [0, 0, 0.4] });
  b.khoi('hat-thoc', 'Q1', [[dac((u, th) => dmS(u, th, 0), 0, 60, 70), mau(0xcfa65c, { rough: 0.6 }), 0xfaf5e6]], { them: [fuzz(dac((u, th) => dmS(u, th, 0), 0, 40, 40), 420, 0.05, 0xffffff, 'thoc', (x, y) => y > 0.84)] });
  b.khoi('phoi', 'X4', [[dat(dac(than(0.24, 0.14, 0.055), 0, 14, 16), [0, 0.17, -0.105], [14, 90, 0]), mau(PHOI, { glow: 0.16 }), 0xe4cf55]], { no: [0, 0, -0.16] });
  return b.cuong([[0, 0.0, 0], [0, -0.05, 0], [0, -0.13, 0]], 0.03, 0xb39a5a);
}
function daiMachHat() { // cắt dọc: vỏ quả dính vỏ hạt, nội nhũ bột, phôi nằm lệch ở gốc phía lưng
  const S = (u, th, t = 0) => { const p = dmS(u, th, t); return [p[0], p[1] - 0.45, p[2]]; };
  return hat({ S, tv: 0.01, voMat: van([[0, '#c99e52'], [1, '#d8b26a']], { veins: 5, rough: 0.65 }), voCat: 0x9c7434, nhu: 0xfbf7ea, dir: [1, 0.25, -0.5],
    phoi: [[dat(dac(than(0.25, 0.045, 0.15, { p: 0.7 }), 0, 16, 18), [0, -0.24, -0.052], [10, 0, 0]), 0xe9dc98, 'la-mam'], [merge([que([[0, -0.24, -0.09], [0, -0.19, -0.098], [0, -0.14, -0.1]], 0.018, 14), que([[0, -0.25, -0.088], [0, -0.29, -0.076], [0, -0.325, -0.06]], 0.017, 14)]), 0xf3efae]] });
}

Object.assign(FLOWERS, {
  'long-nao:qua': longNaoQua, 'long-nao:hat': longNaoHat, 'ha-thu-o:qua': haThuOQua, 'ha-thu-o:hat': haThuOHat, 'dau-tam:qua': dauTamQua, 'dau-tam:hat': dauTamHat,
  'ca-phe:qua': caPheQua, 'ca-phe:hat': caPheHat, 'nhan-sam:qua': nhanSamQua, 'nhan-sam:hat': nhanSamHat, 'ban-ha-nam:qua': banHaQua, 'ban-ha-nam:hat': banHaHat,
  'cu-mai:qua': cuMaiQua, 'cu-mai:hat': cuMaiHat, 'cau:qua': cauQua, 'cau:hat': cauHat, 'dai-mach:qua': daiMachQua, 'dai-mach:hat': daiMachHat,
});
