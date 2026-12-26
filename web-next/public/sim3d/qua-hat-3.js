// ─────────────────────────────────────────────────────────────────────────
// Quả và hạt của Bạc hà, Gừng, Diếp cá, Cam thảo bắc (cách dựng xem đầu tệp qua-hat.js). Đơn vị cm.
// Số đo có nguồn: đài bạc hà 3–3,5 mm; nang diếp cá 2–3 mm; quả cam thảo bắc dài 3,1–4,6 cm.
// Cỡ quả và hạt gừng, cỡ hạch bạc hà, cỡ hạt diếp cá chưa có nguồn xác minh: dựng minh hoạ.
// ─────────────────────────────────────────────────────────────────────────
import { sweep, blob, merge, mesh, tissue, grid, weldSeam, petal, fuzz, luoi, rng } from './botany.js';
import { FLOWERS } from './flowers.js';
import { tron, than, doi, dac, vo, vach, dat, que, cuc, mau, van, hat, Qua } from './qua-hat.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, { sin, cos, PI, max, min, exp } = Math;

// ── Bạc hà: bốn hạch nhỏ trong đài ──────────────────────────────────────────
const HACH = (k = 0) => than(0.09 - 2 * k, 0.066 - 2 * k, 0.062 - 2 * k, { nhon: 0.12 });
function bacHaQua() {
  const b = new Qua({ dir: [0.35, 0.8, 1], ngangY: 0.075 }), nep = (r, y, u, th) => [r * (1 + 0.03 * cos(10 * th)), y + 0.05 * max(0, (y - 0.2) / 0.05) * (0.5 + 0.5 * cos(5 * th)) ** 1.6];
  const D = tron([[0, 0], [0.05, 0], [0.09, 0.03], [0.108, 0.12], [0.122, 0.235], [0.132, 0.262], [0.124, 0.262], [0.112, 0.23], [0.099, 0.12], [0.082, 0.038], [0.046, 0.012], [0, 0.012]], nep), g = dac(D, 0, 60, 90);
  b.khoi('dai', 'Q1', [[g, van([[0, '#8a8f56'], [0.6, '#a08f62'], [1, '#8b6f55']], { veins: 10, rough: 0.8 }), 0xc7bd8c]], { no: [0, -0.62, 0], them: [fuzz(g, 420, 0.02, 0xf2efda, 'dai bac ha', (x, y, z) => Math.hypot(x, z) > 0.1)] });
  [45, 135, 225, 315].forEach((a) => { const c = cuc(a, 0.041, 0.062); b.khoi('hach-nho', 'Q3', [[dac(doi(HACH(), ...c), 0, 22, 28), mau(0x7a5633, { rough: 0.85 }), 0x8d6c48], [dac(doi(HACH(0.005), ...c), 0, 18, 24), mau(0xf3ead0), 0xf6efd6, { part: 'hat', w: 'X2' }]], { no: cuc(a, 0.12, 0) }); });
  return b.cuong([[0, 0.006, 0], [0, -0.07, 0], [0.012, -0.15, 0]], 0.018);
}
function bacHaHat() {
  const S = (u, th, t = 0) => HACH(0.0052)(u, th, t);
  return hat({ S, tv: 0.0018, voMat: mau(0xd9c79c, { rough: 0.7 }), voCat: 0xb59c68, la: { g: 0.0006, t: 0.0024 }, truc: que([[0, -0.0385, 0], [0, -0.03, 0], [0, -0.018, 0]], 0.0048, 12, 10),
    ngoai: (b) => [60, 240].forEach((a) => b.khoi('vo-qua', 'Q1', [[vo(HACH(), 0.0042, a, 89.95, 40, 56), mau(0x7a5633, { rough: 0.9, bump: 1.4 }), 0x8d6c48]], { a, no: [sin(a * RAD) * 0.95, 0, -cos(a * RAD) * 0.5] })) });
}

// ── Gừng: quả nang đỏ 3 mảnh, hạt đen có áo trắng ───────────────────────────
const hatGung = (k = 0) => than(0.42 - 2 * k, 0.3 - 2 * k, 0.28 - 2 * k, { p: 0.7, mod: (u, th) => 1 + 0.04 * cos(3 * th + 4 * u) });
/** Áo hạt: túi mỏng ôm nửa dưới hạt, miệng rách không đều. */
const aoGung = (day = 0.022) => { const N = luoi(26, 8), M = luoi(110, 16), T = hatGung(-0.012), mep = (th) => 0.68 + 0.08 * sin(5 * th + 1) + 0.045 * sin(9 * th + 2 * sin(3 * th)), f = (s) => (u, th) => T(u * mep(th), th, -s * day); return weldSeam(grid(N * 2, M, (w, v) => { const th = -v * TAU, u = w < 0.5 ? w * 2 : 2 - w * 2; return f(w < 0.5 ? 1 : 0)(u, th); }), N * 2, M); };
function gungQua() {
  const b = new Qua({ ngangY: 1, xoay: 30 }), S = tron([[0, 0], [0.24, 0.02], [0.62, 0.4], [0.72, 0.95], [0.58, 1.6], [0.2, 1.96], [0, 1.98]], (r, y, u, th) => [r * (1 + 0.06 * cos(3 * th) + 0.012 * cos(9 * th)), y]), V = tissue({ tex: { stops: [[0, '#c4543a'], [0.5, '#c93a28'], [1, '#a82a20']], veins: 21, vein: 'rgba(90,10,10,0.25)' }, rough: 0.45, coat: 0.3, glow: 0.1 });
  [0, 120, 240].forEach((a) => b.khoi('manh-vo', 'Q1', [[vo(S, 0.045, a, 59.7, 56, 50), V, 0xe59a72]], { a, quay: -46 }));
  b.khoi('vach', 'Q4', [[vach(S, 0.05, 3, 0, 0.014, 0.08, 44), mau(0xf3d9b8, { glow: 0.16 }), 0xf8ead2]]);
  [60, 180, 300].forEach((a) => { const ds = [[0.42, 14], [0.78, -16], [1.14, 15], [1.48, -8]].map(([y, d], i) => [cuc(a + d, i === 3 ? 0.27 : 0.33, y), [18 * (i % 2 ? 1 : -1), a, 10]]), A = aoGung(), H = dac(hatGung(), 0, 16, 22);
    b.khoi('ao-hat', 'X1', [[merge(ds.map(([p, r]) => dat(A, p, r))), mau(0xfaf5ea, { glow: 0.26, coat: 0.2 }), 0xffffff], [merge(ds.map(([p, r]) => dat(H, p, r))), mau(0x1e1714, { rough: 0.3, coat: 0.6, glow: 0.02 }), 0xf3ead2, { part: 'hat', w: 'X2' }]], { a, n: 4, no: cuc(a, 0.2, 0) }); });
  b.khoi('dai', 'U', [[dac(tron([[0, 1.94], [0.09, 1.95], [0.1, 2.15], [0.13, 2.5], [0.115, 2.5], [0.08, 2.16], [0.06, 2], [0, 1.99]], (r, y, u, th) => [r * (1 + 0.06 * cos(3 * th)), y]), 0, 40, 36), mau(0xb98d5c, { rough: 0.75 }), 0xd8b890]], { fixed: true });
  return b.cuong([[0, 0.03, 0], [0, -0.14, 0], [0.02, -0.3, 0]], 0.08, 0xa98c56);
}
function gungHat() {
  const b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0 }), S = hatGung(), N = than(0.27, 0.13, 0.13);
  b.khoi('ao-hat', 'X1', [[aoGung(0.026), mau(0xfaf5ea, { glow: 0.28, trans: 0.7 }), 0xffffff]], { no: [0, -0.75, 0] });
  [60, 240].forEach((a) => b.khoi('vo-hat', 'X2', [[vo(S, 0.016, a, 89.95, 44, 54), mau(0x1e1714, { rough: 0.3, coat: 0.6, glow: 0.02 }), 0x4a3426]], { a, no: [sin(a * RAD) * 0.6, 0, -cos(a * RAD) * 0.3] }));
  b.khoi('ngoai-nhu', 'X3', [[dac(S, 0.017), mau(0xf7f4ea, { glow: 0.15 }), 0xfbfaf3]]).khoi('noi-nhu', 'X3', [[dac(N), mau(0xe8dfbe, { glow: 0.12 }), 0xe8dfbe]], { no: [0, 0.75, 0] });
  return b.khoi('phoi', 'X4', [[que([[0, -0.11, 0], [0, 0, 0], [0, 0.09, 0]], 0.022, 20, 12), mau(0xf6e78c, { glow: 0.16 }), 0xf6e78c]], { no: [0, 1.2, 0] });
}

// ── Diếp cá: nang nhỏ mở ở đỉnh, giữa các vòi ───────────────────────────────
const hatDiep = (k = 0) => than(0.05 - 2 * k, 0.037 - 2 * k, 0.037 - 2 * k, { p: 0.85 });
function diepCaQua() {
  const b = new Qua({ dir: [0.4, 0.6, 1], ngangY: 0.13 }), S = tron([[0, 0], [0.04, 0.004], [0.095, 0.07], [0.125, 0.15], [0.105, 0.215], [0.05, 0.248], [0, 0.25]], (r, y, u, th) => [r * (1 + 0.06 * cos(3 * th)), y]), V = van([[0, '#a39a58'], [0.6, '#b3a064'], [1, '#97804c']], { veins: 11 });
  [0, 120, 240].forEach((a) => { const c = (r, y) => cuc(0, r, y); b.khoi('manh-vo', 'Q1', [[vo(S, 0.011, a, 59.6, 40, 40), V, 0xdccf9a], [que([c(0.06, 0.236), c(0.075, 0.285), c(0.115, 0.31), c(0.16, 0.3)].map(([x, y, z]) => [x * cos(a * RAD) - z * sin(a * RAD), y, x * sin(a * RAD) + z * cos(a * RAD)]), 0.013, 18, 9), mau(0x8a6a40, { rough: 0.85 }), 0xb99a68, { part: 'voi', w: 'U' }]], { a, quay: -30 }); });
  const h = dac(hatDiep(), 0, 12, 16); // hạt bám ba giá noãn trên vách, chỗ hai lá noãn giáp nhau
  [60, 180, 300].forEach((a) => { const ds = [[0.052, 0, 0.034], [0.09, -20, 0.062], [0.1, 21, 0.064], [0.138, 0, 0.066], [0.17, -21, 0.066], [0.18, 20, 0.062]]; b.khoi('hat', 'X2', [[merge(ds.map(([y, d, r], i) => dat(h, cuc(a + d, r, y), [i * 40, a, i * 25]))), mau(0x9c6b3e, { rough: 0.7 }), 0xf0e6cc]], { a, n: 6, no: cuc(a, 0.24, 0) }); });
  b.khoi('gia-noan', 'Q4', [[merge([60, 180, 300].map((a) => que([cuc(a, 0.046, 0.036), cuc(a, 0.098, 0.12), cuc(a, 0.076, 0.205)], 0.009, 16, 8))), mau(0xd9c98e), 0xe6dbae]], {});
  return b.cuong([[0, 0.005, 0], [0, -0.03, 0], [0.005, -0.06, 0]], 0.024, 0xa7a65c);
}
function diepCaHat() {
  const S = hatDiep(), b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0.0145 });
  [60, 240].forEach((a) => b.khoi('vo-hat', 'X2', [[vo(S, 0.0024, a, 89.95, 44, 54), mau(0xa9774a, { rough: 0.75, bump: 1.2 }), 0x8a5c34]], { a, no: [sin(a * RAD) * 0.6, 0, -cos(a * RAD) * 0.3] }));
  b.khoi('ngoai-nhu', 'X3', [[dac(S, 0.0026), mau(0xf9f6ec, { glow: 0.15 }), 0xfcfaf3]]).khoi('noi-nhu', 'X3', [[dac(doi(than(0.014, 0.017, 0.017), 0, 0.0145, 0)), mau(0xe6d9ae, { glow: 0.12 }), 0xe6d9ae]], { no: [0, 0.75, 0] });
  return b.khoi('phoi', 'X4', [[dac(doi(than(0.007, 0.007, 0.007), 0, 0.0165, 0)), mau(0xf2e07a, { glow: 0.16 }), 0xf2e07a]], { no: [0, 1.15, 0] });
}

// ── Cam thảo bắc: quả đậu cong hình liềm, vỏ nhăn, có lông tuyến cứng ────────
const CT = { L: 3.7, W: 0.66 };
function camThaoQua() {
  const DL = [luoi(110), luoi(22) * 2], b = new Qua({ dir: [1, 0.12, 0.35], ngangY: 1.72 }), { L, W } = CT, cx = (s) => 0.95 * (2 * (s - 0.45)) ** 2, rong = (s) => W / 2 * sin((PI / 2) * min(1, 0.06 + s / 0.22)) * max(0, 1 - max(0, (s - 0.72) / 0.28) ** 2.6) ** 0.8, HS = [0.16, 0.31, 0.46, 0.61, 0.76];
  const day = (s, u) => { let d = 0.075; HS.forEach((h) => { d += 0.1 * exp(-(((s - h) / 0.05) ** 2) - (u / 0.6) ** 2); }); return d * Math.sqrt(max(0, 1 - u * u)) * min(1, rong(s) / 0.16) * (1 + 0.1 * sin(s * 92 + 5 * u) * (1 - u * u)); };
  const mat = (s, u, d, t) => [d * max(0.0015, day(s, u) - t), s * L, cx(s) - u * (rong(s) - (t ? 0.018 : 0))];
  const V = tissue({ tex: { stops: [[0, '#8d7a48'], [0.5, '#a08a52'], [1, '#83683c']], veins: 11, vein: 'rgba(70,45,20,0.35)' }, rough: 0.9, bump: 1.5 });
  [1, -1].forEach((d) => { const g = grid(...DL, (s, v) => (v < 0.5 ? mat(s, -cos(v * TAU), d, 0) : mat(s, cos((v - 0.5) * TAU), d, 0.026))); weldSeam(g, ...DL); const lat = (() => { const p = g.attributes.position.array, i = g.index.array; let v = 0; for (let k = 0; k < i.length; k += 3) { const [a, q, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3]; v += p[a] * (p[q + 1] * p[c + 2] - p[q + 2] * p[c + 1]) + p[a + 1] * (p[q + 2] * p[c] - p[q] * p[c + 2]) + p[a + 2] * (p[q] * p[c + 1] - p[q + 1] * p[c]); } return v < 0; })();
    if (lat) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } const n = g.attributes.normal; for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; }
    const r = rng('gai cam thao' + d), gai = []; for (let i = 0, N = luoi(110, 26); i < N; i++) { const s = 0.05 + 0.88 * r(), u = 1.7 * (r() - 0.5), [x, y, z] = mat(s, u, d, 0), l = 0.07 + 0.05 * r(), n = [d * (1 - 0.5 * Math.abs(u)), 0.2 * (r() - 0.5), -u * 0.9], m = Math.hypot(...n); gai.push(sweep([[x, y, z], [x + n[0] / m * l * 0.5, y + n[1] / m * l * 0.5, z + n[2] / m * l * 0.5], [x + n[0] / m * l, y + n[1] / m * l, z + n[2] / m * l]], (t) => 0.012 * (1.05 - 0.75 * t), 3, 4)); }
    b.khoi('manh-vo', 'Q1', [[g, V, 0xd9c48e]], { a: d > 0 ? 90 : 270, no: [d * 0.2, 0, 0], them: [[merge(gai), mau(0x6e4a28, { rough: 0.8 })]] }); });
  HS.forEach((h) => { const y = h * L, z = cx(h); b.khoi('hat', 'X2', [[dac(doi(than(0.32, 0.34, 0.2), 0, y, z + 0.02), 0, 22, 26), mau(0x4c4a2c, { coat: 0.4, rough: 0.4 }), 0xe9dfae], [que([[0, y + 0.02, z - 0.14], [0, y + 0.03, z - 0.2], [0, y + 0.01, z - 0.29]], 0.018, 12), mau(0xd9cd9a), 0xe6dbae, { part: 'cuong-hat', w: 'X1' }]], { no: [0, 0, 0] }); });
  const m = cx(1); b.khoi('mo-qua', 'U', [[que([[0, L - 0.07, m - 0.03], [0, L + 0.08, m + 0.05], [0, L + 0.22, m + 0.16]], 0.026, 14), mau(0x8a6c40), 0xc9b27c]], { fixed: true });
  return b.cuong([[0, 0.05, cx(0)], [0, -0.12, cx(0) + 0.08], [0, -0.28, cx(0) + 0.2]], 0.05, 0x8f8a55).lat();
}
function camThaoHat() {
  const S = than(0.32, 0.35, 0.2, { k: 0.12, p: 0.75 });
  return hat({ S, tv: 0.013, voMat: mau(0x55532f, { coat: 0.4, rough: 0.4 }), voCat: 0x3c3a22, la: { cat: 0xf6edb8, c: 0xf0e6a6 }, dir: [1, 0.25, -0.75], truc: que([[0, 0.03, -0.128], [0, -0.05, -0.142], [0, -0.108, -0.09]], 0.022, 18),
    them: [[blob(0.02, 0.026, 0.012, [0, 0.015, -0.135], 10), mau(0xb9ab72)]] });
}

Object.assign(FLOWERS, {
  'bac-ha:qua': bacHaQua, 'bac-ha:hat': bacHaHat, 'gung:qua': gungQua, 'gung:hat': gungHat,
  'diep-ca:qua': diepCaQua, 'diep-ca:hat': diepCaHat, 'cam-thao:qua': camThaoQua, 'cam-thao:hat': camThaoHat,
});
