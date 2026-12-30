// ─────────────────────────────────────────────────────────────────────────
// Quả và hạt của 15 loài đầu trong phòng Phân tích hoa (9 loài nữa ở qua-hat-2.js) (mã "<loài>:qua", "<loài>:hat").
// Mọi phần là KHỐI ĐẶC KÍN để dao cắt được cả dọc lẫn ngang (flower-lab.js tự tô mặt cắt).
// Đơn vị cm thật; +Y dọc trục quả; dao dọc đi qua x = 0. Kích thước theo Flora of China.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, sweep, blob, merge, mesh, tissue, grid, weldSeam, petal, fuzz, rng, lerp, luoi } from './botany.js';
import { Bloom, FLOWERS } from './flowers.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, { sin, cos, max, min, abs, exp, hypot, PI } = Math;

// ── Khối ──────────────────────────────────────────────────────────────────
const lat3 = (g) => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } const n = g.attributes.normal; for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; return g; };
/** Quay mọi mặt ra ngoài (đo bằng thể tích có dấu). */
const huong = (g) => { const p = g.attributes.position.array, i = g.index.array; let v = 0; for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v < 0 ? lat3(g) : g; };
const nguoc = (g) => lat3(huong(g));
const keo = (prof) => { const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal'), P = c.getSpacedPoints(160); return (u) => { const x = min(1, max(0, u)) * 160, i = min(159, Math.floor(x)), k = x - i; return [max(0, lerp(P[i].x, P[i + 1].x, k)), lerp(P[i].y, P[i + 1].y, k)]; }; };
/** Mặt tròn xoay S(u, θ, t): t là độ lùi vào trong. mod(r, y, u, θ) → [r, y]. */
const tron = (prof, mod) => { const f = keo(prof), ys = prof.map((p) => p[1]), y0 = min(...ys), y1 = max(...ys), ym = (y0 + y1) / 2, h = (y1 - y0) / 2, rm = max(...prof.map((p) => p[0])); return (u, th, t = 0) => { let [r, y] = f(u); if (mod && !t) [r, y] = mod(r, y, u, th); const q = max(0, r - t * min(1, r / (rm * 0.4))); return [q * sin(th), ym + (y - ym) * (1 - t / h), -q * cos(th)]; }; };
/** Thân hạt bầu dục, tâm ở gốc: dài L (y), rộng W (z), dày D (x); k cong hình thận, nhon thuôn một đầu. */
const than = (L, W, D, { k = 0, nhon = 0, p = 0.8, mod } = {}) => (u, th, t = 0) => { const a = PI * u, e = Math.pow(max(0, sin(a)), p), c = (1 - nhon * u) * (mod && !t ? mod(u, th) : 1), y = -cos(a); return [sin(th) * max(0.001, D / 2 - t) * e * c, y * (L / 2 - t), -cos(th) * max(0.001, W / 2 - t) * e * c + k * W * (y * y - 0.4)]; };
const doi = (S, x, y, z) => (u, th, t) => { const p = S(u, th, t); return [p[0] + x, p[1] + y, p[2] + z]; };
const dac = (S, t = 0, nu = 40, nv = 48) => { nu = luoi(nu, 6); nv = luoi(nv, 7); return huong(weldSeam(grid(nu, nv, (u, v) => S(u, -v * TAU, t)), nu, nv)); }; // luoi: lưới thưa hơn khi quả chỉ là một phần của cả cành
const vong = (S, t, nu, nv) => merge([dac(S, 0, nu, nv), nguoc(dac(typeof t === 'function' ? t : S, typeof t === 'function' ? 0 : t, nu, nv))]);
/** Một mảnh vỏ: cung từ a−half tới a+half (độ), dày t (hoặc mặt trong cho bằng hàm). */
const vo = (S, t, a, half, nu = 44, nv = 40) => { nu = luoi(nu, 8); nv = luoi(nv, 12); const I = typeof t === 'function' ? (u, th) => t(u, th, 0) : (u, th) => S(u, th, t), a0 = (a - half) * RAD, a1 = (a + half) * RAD, n = Math.round(nv * 0.5), C = [];
  // mép cắt là cạnh sắc: cột ở mép được lặp lại để pháp tuyến mặt ngoài không bị kéo lệch (nếu không sẽ thành rãnh)
  for (let i = 0; i <= n; i++) C.push([0, lerp(a0, a1, i / n)]); C.push([0, a1], [1, a1]); for (let i = 0; i <= n; i++) C.push([1, lerp(a1, a0, i / n)]); C.push([1, a0], [0, a0]);
  return huong(grid(nu, C.length - 1, (u, v) => { const [k, th] = C[Math.round(v * (C.length - 1))]; return k ? I(u, th) : S(u, th, 0); })); };
/** Trục giữa có n vách toả ra tới mặt trong của vỏ; w nửa bề dày vách, loi bán kính trục. */
const vach = (S, t, n, start, w, loi, nu = 40) => { const seg = 16; return huong(weldSeam(grid(nu, n * seg, (u, v) => { const x = v * n, i = Math.floor(x + 0.5), d = x - i, o = Math.sign(d) * Math.pow(abs(d) * 2, 2.4) * PI / n, th = -(start * RAD + i * TAU / n + o), p = S(u, th, t), R = hypot(p[0], p[2]) || 1e-6, r = max(min(R, loi), min(R, w / max(1e-4, sin(abs(o))))); return [p[0] * r / R, p[1], p[2] * r / R]; }), nu, n * seg)); };
/** Một lá mầm: nửa thân hạt phía x·dau > g; lom là hõm ở mặt trong. */
const nua = (S, t, dau, g = 0.004, lom = 0) => huong(weldSeam(grid(34, 40, (u, v) => { if (v < 0.62) { const p = S(u, dau * PI * v / 0.62, t); return [dau * max(g, abs(p[0])), p[1], p[2]]; } const q = (v - 0.62) / 0.38, a = S(u, PI, t), b = S(u, 0, t); return [dau * (g + lom * sin(PI * q) * sin(PI * u)), a[1], lerp(a[2], b[2], q)]; }), 34, 40));
const dat = (g, p, r = [0, 0, 0], k = 1) => g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r.map((x) => x * RAD), 'YXZ')), new THREE.Vector3(k, k, k)));
const thon = (r) => (t) => r * Math.pow(max(0, 1 - Math.pow(abs(2 * t - 1), 5)), 0.5); // ống bịt tròn hai đầu
const que = (pts, r, seg = 24, n = 10) => huong(sweep(pts, thon(r), seg, n));
const cuc = (th, r, y) => [sin(th * RAD) * r, y, -cos(th * RAD) * r];
const mau = (c, o = {}) => tissue({ color: c, glow: 0.06, rough: 0.6, ...o });
const van = (stops, o = {}) => { const { rough = 0.6, glow = 0.06, coat, bump, ...t } = o; return tissue({ tex: { stops, veins: 13, parallel: true, vein: 'rgba(90,70,30,0.2)', ...t }, rough, glow, coat, bump }); };

class Qua extends Bloom {
  constructor(o = {}) { super({ tilt: 0, stem: 0 }); this.khoiDac = []; this.xoay = o.xoay || 0; this.dir = o.dir || [0.55, 0.22, 1]; this.ngangY = o.ngangY; }
  /** ds: [[hình, chất liệu, màu ruột, {part, w}]…]; a: góc của mảnh, y: cao độ bản lề, no: hướng tách, quay: góc bung. */
  khoi(part, w, ds, o = {}) {
    const a = o.a ?? 0, y = o.y ?? 0, ve = (g) => g.translate(0, -y, 0).rotateY(a * RAD), ms = ds.map(([g, m]) => mesh(ve(g), m));
    const no = o.no && new THREE.Vector3(...o.no).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.xoay * RAD).toArray();
    const h = this.add({ part, w, th: a + this.xoay, r: 0, y, ang: 0, n: o.n ?? 1, no, quay: o.quay, fixed: o.fixed }, ms, (o.them || []).map((t) => { if (t.isObject3D) { ve(t.geometry); return t; } return mesh(ve(t[0]), t[1]); }));
    ds.forEach((d, i) => { if (d[2] !== null) this.khoiDac.push({ mesh: ms[i], organ: h, cat: d[2], ...d[3] }); }); return this;
  }
  cuong(pts, r, c = 0x7a9a50, them) { return this.khoi('cuong', 'U', [[que(pts, r), mau(c), 0xdfe6b8]], { fixed: true, them }); }
  /** Quả treo: lật ngược để cuống ở trên. */
  lat() { this.treo = true; const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI); this.organs.forEach((h) => { h.position.set(h.position.x, -h.position.y, -h.position.z); h.quaternion.premultiply(q); const g = h.userData.organ; if (g.no) g.no = [g.no[0], -g.no[1], -g.no[2]]; }); if (this.ngangY !== undefined) this.ngangY *= -1; return this; }
}
const NHU = 0xf3ecd2, PHOI = 0xf6efb8, LAMAM = 0xf8f0cf;
/** Hạt: vỏ hai nửa, nội nhũ (nếu có), phôi. */
function hat({ S, tv, voMat, voCat, them = [], nhu, phoi = [], la, truc, dir, ngangY = 0, ngoai }) {
  const b = new Qua({ dir: dir || [1, 0.25, 0.75], ngangY });
  if (ngoai) ngoai(b);
  [60, 240].forEach((a, i) => b.khoi('vo-hat', 'X2', [[vo(S, tv, a, 89.95, 48, 56), voMat, voCat]], { a, no: [sin(a * RAD) * 0.55, 0, -cos(a * RAD) * 0.3], them: i ? [] : them }));
  if (nhu) b.khoi('noi-nhu', 'X3', [[dac(S, tv * 1.04), mau(NHU, { glow: 0.12 }), nhu === true ? 0xf4eed6 : nhu]]);
  if (la) [1, -1].forEach((d) => b.khoi('la-mam', 'X4', [[nua(S, la.t ?? tv * 1.05, d, la.g, la.lom), mau(la.c ?? LAMAM, { glow: 0.14 }), la.cat ?? 0xfbf6e2]], { a: d > 0 ? 90 : 270, no: [d * 0.24, 0, 0] }));
  phoi.forEach(([g, c, part]) => b.khoi(part || 'phoi', 'X4', [[g, mau(c ?? PHOI, { glow: 0.16 }), 0xe4cf55]], { no: nhu ? [0, 0.85, 0] : undefined }));
  if (truc) b.khoi('choi-re', 'X4', [[truc, mau(0xe9e08e, { glow: 0.16 }), 0xe9e08e]]);
  return b;
}

// ── 1. Dâm bụt: quả nang 5 mảnh ─────────────────────────────────────────────
const hatThan = (L, W, D, k, nu = 12, nv = 14) => dac(than(L, W, D, { k }), 0, nu, nv);
function damButQua() {
  const b = new Qua({ ngangY: 1.05, xoay: 18 }), S = tron([[0, 0], [0.5, 0.04], [0.84, 0.5], [0.9, 1.05], [0.6, 1.72], [0.16, 2.16], [0, 2.32]], (r, y, u, th) => [r * (1 + 0.035 * cos(5 * th)), y]), V = van([[0, '#a58a55'], [0.6, '#b99d62'], [1, '#8c6f40']], { veins: 9 }), h1 = hatThan(0.44, 0.36, 0.26, 0.28), lo = [0, 1, 2, 3, 4];
  lo.forEach((i) => b.khoi('manh-vo', 'Q1', [[vo(S, 0.085, i * 72, 35.7), V, 0xe3cf9a]], { a: i * 72, quay: -62 }));
  b.khoi('vach', 'Q4', [[vach(S, 0.088, 5, 0, 0.03, 0.1), mau(0xdcc890), 0xefe2ba]]);
  lo.forEach((i) => { const a = 36 + i * 72, g = merge([0.5, 0.95, 1.4].map((y, j) => dat(h1, cuc(a, 0.42 - j * 0.05, y), [0, 90 - a, 0]))); b.khoi('hat', 'X2', [[g, mau(0x6d5238, { rough: 0.9 }), 0xefe4c0]], { a, n: 3, no: cuc(a, 0.16, 0.0), them: [fuzz(g, 420, 0.05, 0xffffff, 'bong' + i)] }); });
  const D = tissue({ tex: { stops: [[0, '#7f9a52'], [1, '#a88f5a']], veins: 5 } });
  b.add({ part: 'dai', w: 'U', fixed: true }, mesh(merge([0, 72, 144, 216, 288].map((t) => petal({ L: 1.35, W: 0.95, claw: 0.9, m: 0.25, e: 0.05, er: 0.05, ek: 1, cup: 0.3, ang: [[0, 92], [0.45, 78], [0.7, 50], [1, 40]] }).translate(0, -0.06, -0.12).rotateY(-(t + 36) * RAD))), D), mesh(merge([...Array(7)].map((_, i) => petal({ L: 0.8, W: 0.16, claw: 0.9, m: 0.3, e: 0.05, er: 0.05, ek: 1, ang: [[0, 92], [1, 60]] }).translate(0, -0.12, -0.12).rotateY(-i * 51.4 * RAD))), D));
  return b.cuong([[0, -0.02, 0], [0.02, -0.7, 0], [0.1, -1.4, 0]], 0.1);
}
function damButHat() {
  const S = than(0.5, 0.42, 0.3, { k: 0.3 }), g = dac(S), C = (r, k, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8) * RAD; return [k, sin(a) * r, 0.09 - cos(a) * r * 0.85]; });
  return hat({ S, tv: 0.02, voMat: mau(0x5f4630, { rough: 0.95 }), voCat: 0x8a6a48, them: [fuzz(g, 1500, 0.07, 0xffffff, 'bong hat')], nhu: true,
    phoi: [[merge([que(C(0.17, 0.021, -72, 80), 0.026, 30), que(C(0.17, -0.021, -72, 80), 0.026, 30), que(C(0.12, 0.021, -60, 74), 0.022, 26), que(C(0.12, -0.021, -60, 74), 0.022, 26), que([[0, -0.15, 0.03], [0, -0.19, 0.085], [0, -0.17, 0.14]], 0.034, 14)]), 0xeef0b0]] });
}

// ── 2. Dừa cạn: hai quả đại ─────────────────────────────────────────────────
function duaCanQua() {
  const b = new Qua({ dir: [1, 0.16, 0.3], ngangY: 1.5 }), P = [[0, 0], [0.09, 0.1], [0.15, 0.6], [0.155, 1.6], [0.13, 2.5], [0.05, 3.05], [0, 3.2]], nep = (r, y, u, th) => [r * (1 + 0.05 * cos(12 * th)), y], S = tron(P, nep), V = van([[0, '#8a9a52'], [0.6, '#9aa65c'], [1, '#7d7a42']], { veins: 15 }), h1 = dac(than(0.22, 0.085, 0.08, { mod: (u, th) => 1 + 0.12 * sin(u * 34) * cos(3 * th) }), 0, 14, 10);
  const nghieng = (g, d) => g.rotateX(d * 11 * RAD).translate(0, 0.05, d * 0.09), hang = (z) => merge(Array.from({ length: 22 }, (_, i) => dat(h1, [(i % 2 ? 1 : -1) * 0.042, 0.42 + i * 0.102, z + (i % 3 - 1) * 0.02], [0, i * 40, (i % 2 ? 8 : -8)])));
  // quả bên trái còn kín, quả bên phải đã nứt theo đường bụng (phía quay vào nhau)
  b.khoi('qua-dai', 'Q1', [[nghieng(vong(S, 0.022, 50, 40), 1), V, 0xd3d59a]], { no: [0, 0, 0.12] }).khoi('hat', 'X2', [[nghieng(hang(0), 1), mau(0x1d1815, { rough: 0.8 }), 0xe9e2c8]], { n: 22, no: [0, 0, 0.3] });
  const Mo = tron([[0, 0], [0.1, 0.1], [0.2, 0.6], [0.24, 1.6], [0.2, 2.5], [0.07, 3.0], [0, 3.15]], nep);
  b.khoi('qua-dai', 'Q1', [[nghieng(vo(Mo, 0.022, 45, 125, 50, 52), -1), V, 0xd3d59a]], { no: [0, 0, -0.12] }).khoi('hat', 'X2', [[nghieng(hang(0.02), -1), mau(0x1d1815, { rough: 0.8 }), 0xe9e2c8]], { n: 22, no: [0, 0, -0.3] });
  b.add({ part: 'dai', w: 'U', fixed: true }, mesh(merge([0, 72, 144, 216, 288].map((t) => petal({ L: 0.42, W: 0.07, claw: 0.9, m: 0.2, e: 0.05, er: 0.05, ek: 1, ang: [[0, 80], [1, 40]] }).translate(0, 0, -0.05).rotateY(-t * RAD))), mau(0x8aa85a)));
  return b.cuong([[0, 0.08, 0], [0, -0.25, 0], [0.03, -0.5, 0]], 0.06);
}
function duaCanHat() {
  const S = than(0.24, 0.1, 0.09, { p: 0.6, mod: (u, th) => 1 + 0.07 * sin(u * 40 + 2 * sin(3 * th)) - 0.3 * exp(-(((th % TAU + TAU) % TAU - PI) ** 2) / 0.08) * sin(PI * u) });
  return hat({ S, tv: 0.008, voMat: mau(0x231d19, { rough: 0.85 }), voCat: 0x4b3d33, nhu: true, phoi: [[merge([que([[0, -0.08, 0], [0, 0.0, 0], [0, 0.02, 0]], 0.011, 14), dat(dac(than(0.075, 0.034, 0.008), 0, 12, 14), [0.0052, 0.05, 0]), dat(dac(than(0.075, 0.034, 0.008), 0, 12, 14), [-0.0052, 0.05, 0])]), PHOI]] });
}

// ── 3. Cà độc dược: quả nang có gai ngắn, treo ──────────────────────────────
const CA = [[0, 0], [0.7, 0.08], [1.36, 0.7], [1.5, 1.45], [1.3, 2.2], [0.7, 2.78], [0, 2.95]];
/** Thân quả hơi sần, đường nứt lượn chứ không thẳng tắp (lech). */
const caThan = (lech = 0) => { const S = tron(CA, (r, y, u, th) => [r * (1 - 0.03 * (0.5 + 0.5 * cos(4 * th + PI)) + 0.014 * sin(9 * th + 5 * y) * sin(7 * y + 2 * sin(3 * th))), y]); return (u, th, t) => S(u, th + lech * sin(PI * u) * (sin(u * 9 + 1) + 0.6 * sin(u * 21)), t); };
/** Gai: gốc phình, thuôn nhọn, dài ngắn và nghiêng không đều. Mỗi góc phần tư n gai. */
const caGai = (S, a, n, rnd, k0 = 1) => Array.from({ length: n }, (_, i) => {
  const u = 0.1 + 0.82 * ((i * 0.618 + rnd() * 0.05) % 1), th = (a - 40 + 80 * ((i + 0.2 + rnd() * 0.6) / n)) * RAD, p = new THREE.Vector3(...S(u, th, 0)), du = new THREE.Vector3(...S(u + 0.02, th, 0)).sub(p).normalize(), dv = new THREE.Vector3(...S(u, th + 0.03, 0)).sub(p).normalize(), m = new THREE.Vector3().crossVectors(du, dv).normalize(); if (m.dot(new THREE.Vector3(p.x, p.y - 1.45, p.z)) < 0) m.negate();
  const L = k0 * (0.16 + 0.26 * rnd()), g = 0.075 + 0.05 * rnd(), ng = du.clone().multiplyScalar((rnd() - 0.35) * 0.5).addScaledVector(dv, (rnd() - 0.5) * 0.5), D = (s) => p.clone().addScaledVector(m, s).addScaledVector(ng, max(0, s) * max(0, s) / L).toArray();
  return huong(sweep([D(-0.07), D(0), D(L * 0.45), D(L)], (t) => t < 0.01 ? 0 : g * Math.pow(max(0, 1 - t), 1.7) * 1.25 + 0.011 * (1 - t), 9, 8)); });
const caDai = (b, c) => b.khoi('dai', 'U', [[dac(tron([[0, -0.13], [0.5, -0.13], [0.92, -0.22], [1, -0.17], [0.66, 0.01], [0, 0.04]], (r, y, u, th) => [r * (1 + 0.08 * cos(5 * th) + 0.03 * sin(11 * th)), y - 0.07 * cos(5 * th + 0.5) * r]), 0, 26, 60), mau(c), 0xcdd29a]], { fixed: true });
const caHatNho = () => dac(than(0.31, 0.27, 0.13, { k: 0.2 }), 0, 9, 10);
function caQua() { // quả còn xanh
  const b = new Qua({ ngangY: 1.4 }), S = caThan(), V = van([[0, '#8fa85c'], [0.5, '#a9bd78'], [1, '#bccb8c']], { rough: 0.55, coat: 0.2, veins: 9, vein: 'rgba(80,110,50,0.14)', spots: { n: 220, from: 0.05, to: 0.95, color: 'rgba(214,224,170,0.35)', r: 5 } }), rnd = rng('gai');
  [0, 90, 180, 270].forEach((a) => b.khoi('manh-vo', 'Q1', [[merge([vo(S, 0.17, a, 44.8), ...caGai(S, a, 44, rnd)]), V, 0xd9e0a8]], { a, quay: -52 }));
  const thai = [45, 135, 225, 315].map((a) => dac(doi(than(2.0, 0.5, 0.36), ...cuc(a, 0.72, 1.42)), 0, 20, 18));
  b.khoi('vach', 'Q4', [[merge([vach(S, 0.175, 4, 45, 0.045, 0.2), ...thai]), mau(0xe6e6b8), 0xf1f0cf]]);
  const h1 = caHatNho();
  [0, 90, 180, 270].forEach((a) => { const ds = []; for (let i = 0; i < 52; i++) { const y = 0.42 + 2 * ((i * 0.618) % 1), Rm = 1.22 * Math.sqrt(max(0.05, 1 - ((y - 1.45) / 1.45) ** 2)), r = Rm * (0.52 + 0.44 * Math.sqrt(rnd())), w = max(4, 45 - (0.33 / r) / RAD), th = a + (rnd() * 2 - 1) * w; ds.push(dat(h1, cuc(th, r, y), [rnd() * 360, rnd() * 360, rnd() * 360])); } b.khoi('hat', 'X2', [[merge(ds), mau(0xd9b873, { rough: 0.7 }), 0xf3e9c8]], { a, n: 52, no: cuc(a, 0.2, 0) }); });
  caDai(b, 0x9aa866);
  return b.cuong([[0, -0.08, 0], [0, -0.8, 0], [0.5, -1.6, 0]], 0.17).lat();
}
function caChin() { // quả chín: vỏ khô màu rơm nứt không đều, lòng trắng, hạt nâu cam chen kín quanh giá noãn
  const b = new Qua({ ngangY: 1.4, dir: [0.72, -0.42, 0.85] }), S = caThan(0.2), rnd = rng('ca chin'), V = van([[0, '#a88a52'], [0.45, '#cfb27a'], [1, '#d9c08c']], { rough: 0.85, veins: 9, vein: 'rgba(110,80,40,0.25)', spots: { n: 260, from: 0.03, to: 0.97, color: 'rgba(128,92,48,0.28)', r: 6 } }), T = mau(0xe9e4c4, { rough: 0.85, glow: 0.1 });
  const mo = (g, a, w) => g.translate(0, -0.12, 0).rotateY(a * RAD).translate(0, 0, 0.45).rotateX(w * RAD).translate(0, 0, -0.45).rotateY(-a * RAD).translate(0, 0.12, 0); // bung quanh bản lề ở gốc quả
  [[0, -36], [90, -64], [180, -7], [270, -10]].forEach(([a, w]) => b.khoi('manh-vo', 'Q1', [[mo(merge([vo(S, 0.1, a, 44.4), ...caGai(S, a, 40, rnd, 1.05)]), a, w), V, 0xd8c48e], [mo(vo((u, th, t = 0) => S(u, th, 0.1 + t), 0.035, a, 43.6), a, w), T, 0xf0ebcf]], { a, quay: -34 }));
  const thai = [45, 135, 225, 315].map((a) => dac(doi(than(2.25, 0.95, 0.8), ...cuc(a, 0.55, 1.4)), 0, 22, 20));
  b.khoi('vach', 'Q4', [[merge([vach(S, 0.2, 2, 90, 0.035, 0.2), ...thai]), mau(0xe4dcb4, { rough: 0.85 }), 0xefe9c8]]);
  const h1 = caHatNho(), G = 180 * (3 - Math.sqrt(5));
  // hạt xếp sát nhau quanh giá noãn, cạnh dày quay ra ngoài; hai khối cách nhau bởi vách
  [0, 180].forEach((a) => { const ds = [[], []], vun = []; for (const [n, k] of [[400, 1], [170, 0.8]]) for (let i = 0; i < n; i++) { const c = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - c * c), th = (i * G) % 360, x = sin(th * RAD) * s, z = -cos(th * RAD) * s, d = cos((th - a) * RAD) * s; if (d < 0.11) continue;
      const q = k * (1 + (rnd() - 0.5) * 0.07), P = [x * 1.24 * q, 1.42 + c * 1.24 * q, z * 1.24 * q], M = new THREE.Matrix4().compose(new THREE.Vector3(...P), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, c, z).normalize()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, rnd() * TAU))), new THREE.Vector3(1, 1, 1)); ds[rnd() < 0.55 ? 0 : 1].push(h1.clone().applyMatrix4(M)); if (k === 1 && rnd() < 0.13) vun.push(blob(0.05, 0.04, 0.05, [P[0] * 1.03 + 0.12 * (rnd() - 0.5), P[1] + 0.14, P[2] * 1.03], 6)); }
    b.khoi('hat', 'X2', [[merge(ds[0]), mau(0xb9743f, { rough: 0.62, glow: 0.03 }), 0xf3e9c8], [merge(ds[1]), mau(0xa05f33, { rough: 0.62, glow: 0.03 }), 0xf3e9c8]], { a, n: ds[0].length + ds[1].length, no: cuc(a, 0.3, 0), them: [[merge(vun), mau(0xefe6c4, { rough: 0.8 })]] }); });
  caDai(b, 0xa58e58);
  return b.cuong([[0, -0.08, 0], [0, -0.8, 0], [0.5, -1.6, 0]], 0.17, 0x8f8a52).lat();
}
function caHat() {
  const S = than(0.32, 0.29, 0.13, { k: 0.2, mod: (u, th) => 1 + 0.035 * sin(u * 40) * cos(5 * th) }), C = Array.from({ length: 11 }, (_, i) => { const a = lerp(-88, 96, i / 10) * RAD; return [0, sin(a) * 0.105, 0.035 - cos(a) * 0.098]; });
  return hat({ S, tv: 0.014, voMat: mau(0xb4763e, { rough: 0.85 }), voCat: 0x8a5a30, nhu: true, phoi: [[que(C, 0.019, 40, 12), 0xf7f0a8]] });
}

// ── 4. Đậu ván trắng: quả đậu ───────────────────────────────────────────────
const DV = { L: 6.2, W: 1.65 };
function dauQua() {
  const DL = [luoi(90), luoi(24) * 2];
  const b = new Qua({ dir: [1, 0.12, 0.35], ngangY: 3.05 }), { L, W } = DV, k = 0.1, cx = (s) => k * (4 * (s - 0.5) ** 2) * L * 0.55, rong = (s) => W / 2 * Math.pow(sin((PI / 2) * min(1, 0.05 + s / 0.6)), 1.15) * Math.pow(max(0, 1 - Math.pow(max(0, (s - 0.5) / 0.5), 3.4)), 0.8) * min(1, s / 0.01), HS = [0.33, 0.48, 0.63, 0.78];
  const day = (s, u) => { let d = 0.13; HS.forEach((h) => { d += 0.15 * exp(-(((s - h) / 0.055) ** 2) - (u / 0.55) ** 2); }); return d * Math.sqrt(max(0, 1 - u * u)) * min(1, rong(s) / 0.3); };
  const mat = (s, u, d, t) => [d * max(0.0015, day(s, u) - t), s * L, cx(s) - u * (rong(s) - 0.03 * (t > 0 ? 1 : 0))];
  const V = tissue({ tex: { stops: [[0, '#b7c97e'], [0.5, '#cfdc9a'], [1, '#bccb86']], veins: 11, vein: 'rgba(120,150,70,0.3)' }, rough: 0.6, glow: 0.12 });
  [1, -1].forEach((d) => b.khoi('manh-vo', 'Q1', [[huong(weldSeam(grid(DL[0], DL[1], (s, v) => (v < 0.5 ? mat(s, -cos(v * TAU), d, 0) : mat(s, cos((v - 0.5) * TAU), d, 0.045))), ...DL)), V, 0xe3ebbd]], { a: d > 0 ? 90 : 270, no: [d * 0.2, 0, 0] }));
  HS.forEach((h, i) => { const y = h * L, z = cx(h), S = doi(than(0.72, 0.9, 0.34), 0, y, z + 0.04); b.khoi('hat', 'X2', [[dac(S, 0, 24, 28), mau(0xf6f1df, { coat: 0.3, rough: 0.45, glow: 0.12 }), 0xfbf7e6], [merge([que([[0, y - 0.24, z - 0.36], [0, y, z - 0.43], [0, y + 0.24, z - 0.36]], 0.055, 20), que([[0, y + 0.02, z - 0.45], [0, y + 0.05, z - 0.54], [0, y + 0.03, z - 0.62]], 0.028, 12)]), mau(0xffffff, { glow: 0.3 }), 0xffffff, { part: 'ao-hat', w: 'X1' }]], { no: [0, 0, 0.0], a: 0, y: 0 }); });
  const m = cx(1); b.khoi('mo-qua', 'U', [[que([[0, L - 0.08, m], [0, L + 0.1, m - 0.05], [0, L + 0.26, m - 0.28]], 0.035, 16), mau(0xa9b878), 0xd8dfae]], { fixed: true });
  return b.cuong([[0, 0.06, cx(0)], [0, -0.3, cx(0) + 0.05], [0, -0.7, cx(0) + 0.25]], 0.085).lat();
}
function dauHat() {
  const S = than(1.12, 0.78, 0.46, { p: 0.72 }), g = 0.36;
  return hat({ S, tv: 0.03, voMat: mau(0xf4eedb, { coat: 0.35, rough: 0.4, glow: 0.12 }), voCat: 0xe6dcc0, la: { cat: 0xfdf8e6 }, dir: [1, 0.25, -0.75],
    truc: merge([que([[0, 0.02, -0.29], [0, -0.14, -0.31], [0, -0.27, -0.2]], 0.045, 18), dat(dac(than(0.24, 0.13, 0.03), 0, 12, 14), [0, 0.1, -0.2], [30, 0, 0])]),
    ngoai: (b) => b.khoi('ao-hat', 'X1', [[que([[0, -0.32, -g + 0.05], [0, -0.16, -g - 0.035], [0, 0.05, -g - 0.05], [0, 0.26, -g + 0.02], [0, 0.36, -g + 0.1]], 0.075, 34, 12), mau(0xffffff, { glow: 0.32, rough: 0.7 }), 0xffffff]], { no: [0, 0, -0.4] }) });
}

// ── 5. Cải canh: quả cải ────────────────────────────────────────────────────
function caiQua() {
  const b = new Qua({ dir: [1, 0.12, 0.4], ngangY: 1.6 }), H = 3.5, bump = (r, y) => r * (1 + 0.06 * cos((y - 0.35) / 0.31 * TAU)), S = tron([[0, 0], [0.12, 0.08], [0.175, 0.4], [0.18, 1.7], [0.17, 3.1], [0.1, 3.42], [0, H]], (r, y, u, th) => [bump(r, y) * (1 + 0.07 * exp(-((abs(cos(th)) - 1) ** 2) / 0.004)), y]), V = van([[0, '#8fae58'], [1, '#a9b867']], { veins: 5 });
  [0, 180].forEach((a) => b.khoi('manh-vo', 'Q1', [[vo(S, 0.024, a, 84, 80, 36), V, 0xd2dda0]], { a, y: H, quay: 34 }));
  const R = keo([[0, 0], [0.12, 0.08], [0.17, 0.4], [0.172, 1.7], [0.163, 3.1], [0.095, 3.42], [0, H]]), khung = [1, -1].map((d) => que(Array.from({ length: 14 }, (_, i) => { const [r, y] = R(0.01 + 0.98 * i / 13); return [d * r, y, 0]; }), 0.021, 60, 8));
  b.khoi('vach-gia', 'Q4', [[merge([huong(weldSeam(grid(50, 24, (u, v) => { const [r, y] = R(u), a = v * TAU; return [cos(a) * r, y, sin(a) * 0.005 * min(1, r * 20)]; }), 50, 24)), ...khung]), mau(0xe9ecc6, { glow: 0.2 }), 0xf4f5dc]]);
  const h1 = dac(than(0.15, 0.15, 0.15, { p: 1 }), 0, 12, 14);
  [0, 180].forEach((a) => b.khoi('hat', 'X2', [[merge(Array.from({ length: 9 }, (_, i) => dat(h1, cuc(a, 0.084, 0.36 + i * 0.31)))), mau(0x6b4423, { rough: 0.8 }), 0xf0dc7a]], { a, n: 9, no: cuc(a, 0.09, 0) }));
  b.khoi('mo-qua', 'U', [[dac(tron([[0, H - 0.05], [0.09, H], [0.07, H + 0.4], [0.03, H + 0.85], [0.035, H + 0.93], [0, H + 0.96]]), 0, 30, 18), mau(0x9cb45e), 0xd2dda0]], { fixed: true });
  return b.cuong([[0, 0.04, 0], [0, -0.5, 0], [0.2, -1.1, 0]], 0.055);
}
function caiHat() {
  const S = than(0.15, 0.15, 0.145, { p: 1 }), C1 = than(0.128, 0.128, 0.122, { p: 1 }), C2 = than(0.084, 0.084, 0.08, { p: 1 }), g = dac(S, 0, 50, 60), p = g.attributes.position; // mặt vỏ có mạng lưới rất nhỏ
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - 0.012 * max(0, sin(x * 260) * sin(y * 260) * sin(z * 260 + 1)); p.setXYZ(i, x * k, y * k, z * k); }
  const b = hat({ S, tv: 0.007, voMat: mau(0x7a4e28, { rough: 0.75, bump: 1.4 }), voCat: 0x5b3a1e, ngangY: 0 });
  b.khoi('la-mam', 'X4', [[vo(C1, 0.0205, 180, 118, 30, 44), mau(0xf2dc6c, { glow: 0.16 }), 0xf2dc6c]], { a: 180, no: [0, 0, 0.35] });
  b.khoi('la-mam', 'X4', [[vo(C2, 0.026, 180, 112, 28, 40), mau(0xf6e58a, { glow: 0.16 }), 0xf6e58a]], { a: 180, no: [0, 0, 0.0] });
  b.khoi('choi-re', 'X4', [[que([[0, 0.054, -0.006], [0, 0.036, -0.036], [0, 0, -0.045], [0, -0.046, -0.028]], 0.017, 20, 12), mau(0xdfe07a, { glow: 0.16 }), 0xdfe07a]], { no: [0, 0, -0.35] });
  return b;
}

// ── 6. Ích mẫu: bốn hạch nhỏ trong đài ──────────────────────────────────────
const hachNho = (k = 1, t = 0) => (u, th) => { const [r, y] = keoHach(u), q = 0.74 + 0.26 * abs(cos(1.5 * (th))) ** 0.8; return [max(0, r * k - t * min(1, r * 30)) * q * sin(th), 0.125 + (y - 0.125) * (1 - t / 0.125), -max(0, r * k - t * min(1, r * 30)) * q * cos(th)]; };
const keoHach = keo([[0, 0], [0.028, 0.008], [0.062, 0.1], [0.078, 0.2], [0.07, 0.243], [0.04, 0.25], [0, 0.25]]);
function ichQua() {
  const b = new Qua({ dir: [0.35, 0.75, 1], ngangY: 0.13 }), nep = (r, y, u, th) => [r * (1 + 0.035 * cos(5 * th)), y + 0.2 * max(0, (y - 0.42) / 0.2) * Math.pow(0.5 + 0.5 * cos(5 * th), 2.2)];
  const D = tron([[0, 0], [0.12, 0], [0.2, 0.12], [0.235, 0.4], [0.27, 0.62], [0.255, 0.63], [0.215, 0.4], [0.178, 0.14], [0.1, 0.03], [0, 0.03]], nep), gai = [0, 72, 144, 216, 288].map((a) => huong(sweep([cuc(a, 0.272, 0.79), cuc(a, 0.29, 0.86), cuc(a, 0.33, 0.96)], (t) => 0.017 * (1 - t) + 0.001, 14, 8)));
  b.khoi('dai', 'Q1', [[merge([dac(D, 0, 60, 70), ...gai]), van([[0, '#8a8f56'], [0.6, '#a28f68'], [1, '#8b6f5c']], { veins: 10, rough: 0.8 }), 0xc7bd8c]], { no: [0, -0.62, 0], them: [] });
  [45, 135, 225, 315].forEach((a) => { const c = cuc(a, 0.082, 0.035), S = (k, t) => { const f = hachNho(k, t); return (u, th) => { const p = f(u, th - a * RAD + PI), q = p; return [q[0] + c[0], q[1] + c[1], q[2] + c[2]]; }; };
    b.khoi('hach-nho', 'Q3', [[dac(S(1, 0), 0, 26, 36), mau(0x6d5236, { rough: 0.85 }), 0x8d6c48], [dac(S(1, 0.012), 0, 20, 30), mau(0xf3ead0), 0xf6efd6, { part: 'hat', w: 'X2' }]], { no: cuc(a, 0.12, 0) }); });
  return b.cuong([[0, 0.01, 0], [0, -0.06, 0], [0.01, -0.12, 0]], 0.05);
}
function ichHat() {
  const f = (t) => { const g = hachNho(1, t); return (u, th) => { const p = g(u, th); return [p[0], p[1] - 0.125, p[2]]; }; }, S = (u, th, t = 0) => f(0.006 + t)(u, th), V = (u, th, t = 0) => f(t)(u, th), b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0.03 });
  [60, 240].forEach((a) => b.khoi('vo-qua', 'Q1', [[vo(V, 0.005, a, 89.95, 34, 60), mau(0x6d5236, { rough: 0.9 }), 0x8d6c48]], { a, no: [sin(a * RAD) * 0.62, 0, -cos(a * RAD) * 0.3] }));
  [60, 240].forEach((a) => b.khoi('vo-hat', 'X2', [[vo(S, 0.003, a, 89.95, 34, 60), mau(0xd9c79c, { rough: 0.7 }), 0xb59c68]], { a, no: [sin(a * RAD) * 0.36, 0, -cos(a * RAD) * 0.18] }));
  [1, -1].forEach((d) => b.khoi('la-mam', 'X4', [[nua(S, 0.0045, d, 0.001), mau(LAMAM, { glow: 0.14 }), 0xfbf6e2]], { a: d > 0 ? 90 : 270, no: [d * 0.14, 0.02, 0] }));
  return b.khoi('choi-re', 'X4', [[que([[0, -0.112, 0], [0, -0.09, 0], [0, -0.066, 0]], 0.012, 12, 10), mau(0xe9e08e, { glow: 0.16 }), 0xe9e08e]]);
}

// ── 7. Bách hợp: quả nang 3 mảnh, hạt dẹt có cánh ───────────────────────────
function bachQua() {
  const b = new Qua({ ngangY: 2.7, xoay: 30 }), S = tron([[0, 0], [0.45, 0.05], [1.15, 0.8], [1.6, 2.4], [1.55, 4], [1.0, 5.1], [0.35, 5.35], [0, 5.3]], (r, y, u, th) => [r * (1 + 0.075 * cos(6 * th) - 0.05 * cos(3 * th + PI)), y]), V = van([[0, '#98a05a'], [0.6, '#b3a868'], [1, '#a18f55']], { veins: 21 });
  [0, 120, 240].forEach((a) => b.khoi('manh-vo', 'Q1', [[vo(S, 0.1, a, 59.7, 60, 60), V, 0xdfd9a2]], { a, quay: -34 }));
  b.khoi('vach', 'Q4', [[vach(S, 0.12, 3, 0, 0.035, 0.16, 50), mau(0xe3dcae), 0xf0ebcb]]);
  const dia = merge([dac(than(0.05, 0.98, 0.86, { p: 0.35 }), 0, 8, 24), dac(than(0.09, 0.62, 0.5, { p: 0.6 }), 0, 8, 18)]);
  [60, 180, 300].forEach((a) => { const ds = []; for (let i = 0; i < 26; i++) for (const d of [-1, 1]) { const y = 0.95 + i * 0.145, k = min(1, 0.55 + sin(PI * min(1, (y - 0.4) / 4.6)) * 0.55), c = cuc(a, 0.72 * k, y), e = cuc(a + 90, d * 0.47 * k, 0); ds.push(dat(dia, [c[0] + e[0], y, c[2] + e[2]], [3 * d, a, 2], k)); } b.khoi('hat', 'X2', [[merge(ds), mau(0xb08748, { rough: 0.8 }), 0xefe3bd]], { a, n: 52, no: cuc(a, 0.22, 0) }); });
  return b.cuong([[0, 0.03, 0], [0, -0.7, 0], [0.12, -1.5, 0]], 0.17);
}
function bachHat() {
  const S = than(0.66, 0.56, 0.1, { p: 0.6 }), canh = vong(than(1.0, 0.9, 0.03, { p: 0.5, mod: (u, th) => 1 + 0.02 * sin(9 * th + u * 7) }), than(0.63, 0.53, 0.024, { p: 0.6 }), 40, 60);
  return hat({ S, tv: 0.012, voMat: mau(0xa87c3e, { rough: 0.8 }), voCat: 0x8a6230, nhu: true, phoi: [[que([[0, -0.2, 0.02], [0, 0, 0.05], [0, 0.2, 0.0]], 0.024, 24, 10), PHOI]],
    ngoai: (b) => b.khoi('canh-hat', 'X1', [[canh, tissue({ color: 0xc9a05c, rough: 0.7, glow: 0.2, trans: 0.7 }), 0xc9a05c]], { no: [-0.35, 0, 0] }) });
}

// ── 8. Riềng: quả hình cầu đỏ, hạt có áo ────────────────────────────────────
function riengQua() {
  const b = new Qua({ ngangY: 0.52, xoay: 30 }), S = tron([[0, 0], [0.22, 0.03], [0.47, 0.28], [0.5, 0.52], [0.42, 0.8], [0.16, 0.97], [0, 0.98]], (r, y, u, th) => [r * (1 + 0.012 * cos(3 * th)), y]), V = tissue({ color: 0xc8321c, rough: 0.35, coat: 0.45, glow: 0.12 });
  [121, 301].forEach((a) => b.khoi('vo-qua', 'Q1', [[vo(S, 0.05, a, 89.97), V, 0xe98a5c]], { a, no: cuc(a, 0.55, 0) }));
  b.khoi('vach', 'Q4', [[vach(S, 0.052, 3, 0, 0.012, 0.05), mau(0xf0dfc2, { glow: 0.2 }), 0xf6ead2]]);
  [60, 180, 300].forEach((a) => { const ds = [[0.36, 0], [0.62, 16], [0.56, -20]].map(([y, d], i) => [cuc(a + d, i ? 0.25 : 0.23, y), [i * 40, a, i * 25]]), goc = (th) => 1 + 0.07 * cos(4 * th), A = dac(than(0.27, 0.24, 0.24, { mod: (u, th) => goc(th) }), 0, 14, 20), H = dac(than(0.23, 0.2, 0.2, { mod: (u, th) => goc(th) }), 0, 12, 18);
    b.khoi('ao-hat', 'X1', [[merge(ds.map(([p, r]) => dat(A, p, r))), mau(0xf5ead8, { glow: 0.25, coat: 0.3 }), 0xfaf3e6], [merge(ds.map(([p, r]) => dat(H, p, r))), mau(0x3a2a20), 0xefe6d0, { part: 'hat', w: 'X2' }]], { a, n: 3, no: cuc(a, 0.17, 0) }); });
  b.khoi('dai', 'U', [[merge([dac(tron([[0, 0.93], [0.07, 0.95], [0.085, 1.08], [0.115, 1.24], [0.105, 1.245], [0.07, 1.09], [0.05, 0.99], [0, 0.98]], (r, y, u, th) => [r * (1 + 0.06 * cos(3 * th)), y]), 0, 40, 40)]), mau(0xb07a4a, { rough: 0.7 }), 0xd8b890]], { fixed: true });
  return b.cuong([[0, 0.02, 0], [0, -0.16, 0], [0.02, -0.34, 0]], 0.055, 0x9c8a50);
}
function riengHat() {
  const goc = (u, th) => 1 + 0.06 * cos(4 * th) + 0.03 * cos(7 * th + 5 * u), A = than(0.36, 0.33, 0.33, { mod: goc }), S = than(0.3, 0.27, 0.27, { mod: goc }), N = than(0.2, 0.15, 0.15);
  const b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0 });
  [60, 240].forEach((a) => b.khoi('ao-hat', 'X1', [[vo(A, S, a, 89.95, 40, 50), mau(0xf6ecdc, { glow: 0.25, coat: 0.3 }), 0xfcf6ea]], { a, no: [sin(a * RAD) * 0.85, 0, -cos(a * RAD) * 0.4] }));
  [60, 240].forEach((a) => b.khoi('vo-hat', 'X2', [[vo(S, 0.018, a, 89.95, 40, 50), mau(0x35261d, { rough: 0.7 }), 0x4a3426]], { a, no: [sin(a * RAD) * 0.48, 0, -cos(a * RAD) * 0.22] }));
  b.khoi('ngoai-nhu', 'X3', [[dac(S, 0.019), mau(0xf7f4ea, { glow: 0.15 }), 0xfbfaf3]]).khoi('noi-nhu', 'X3', [[dac(N), mau(0xe8dfbe, { glow: 0.12 }), 0xe8dfbe]], { no: [0, 0.62, 0] });
  return b.khoi('phoi', 'X4', [[que([[0, -0.125, 0], [0, -0.02, 0], [0, 0.06, 0]], 0.022, 20, 12), mau(0xf6e78c, { glow: 0.16 }), 0xf6e78c]], { no: [0, 1.05, 0] });
}

// ── 9. Cúc hoa vàng: quả bế không mào lông ──────────────────────────────────
const cucS = tron([[0, 0], [0.012, 0.002], [0.022, 0.04], [0.034, 0.11], [0.036, 0.145], [0.026, 0.162], [0.012, 0.166], [0, 0.166]], (r, y, u, th) => [r * (1 + 0.07 * Math.pow(abs(cos(3 * th)), 6)), y]);
function cucQua() {
  const b = new Qua({ dir: [1, 0.35, 0.6], ngangY: 0.1 });
  [0, 180].forEach((a) => b.khoi('vo-qua', 'Q1', [[vo(cucS, 0.0035, a, 89.95, 50, 60), van([[0, '#5a4a34'], [1, '#7a6647']], { veins: 7, rough: 0.8 }), 0x8b7350]], { a, no: cuc(a, 0.42, 0) }));
  b.khoi('hat', 'X2', [[dac(cucS, 0.0045), mau(0xe6d6ae, { rough: 0.7 }), 0xf7efd2]]);
  return b.khoi('dia', 'U', [[dac(tron([[0, 0.163], [0.014, 0.163], [0.017, 0.169], [0.012, 0.173], [0, 0.171]]), 0, 14, 24), mau(0xb9a272), 0xcbb88c]], { fixed: true });
}
function cucHat() {
  const S = (u, th, t = 0) => { const p = cucS(u, th, 0.0045 + t); return [p[0] * 1, p[1] - 0.083, p[2]]; };
  return hat({ S, tv: 0.0014, voMat: mau(0xdcc89a, { rough: 0.6 }), voCat: 0xb89c62, la: { t: 0.0018, g: 0.0004 }, truc: que([[0, -0.072, 0], [0, -0.055, 0], [0, -0.036, 0]], 0.0062, 12, 10), ngangY: 0.02 });
}

// ── 10. Tiểu hồi: quả bế đôi ────────────────────────────────────────────────
const hoiR = keo([[0, 0], [0.05, 0.02], [0.092, 0.18], [0.1, 0.36], [0.082, 0.56], [0.04, 0.68], [0, 0.7]]);
/** Nửa quả phía a: lưng 5 sống, mặt bụng phẳng (mặt tiếp hợp). k thu nhỏ, song độ cao sống. */
const hoiNua = (a, k, song, lui) => (u, v) => { const [r0, y] = hoiR(u), r = r0 * k; let x, z; if (v < 0.7) { const f = lerp(-90, 90, v / 0.7); let g = 1; [-78, -39, 0, 39, 78].forEach((s) => { g += song * exp(-(((f - s) / 7) ** 2)); }); x = r * g * sin(f * RAD); z = -r * g * cos(f * RAD); } else { x = lerp(r * (1 + song * 0.3), -r * (1 + song * 0.3), (v - 0.7) / 0.3); z = 0; } const d = a ? -1 : 1; return [x * d, 0.35 + (y - 0.35) * (0.35 + 0.65 * k), (z - lui) * d]; };
const hoiKhoi = (a, k, song, lui, nv = 90) => huong(weldSeam(grid(44, nv, hoiNua(a, k, song, lui)), 44, nv));
const ongDau = (a, seg = 40) => { const d = a ? -1 : 1, ds = [-58.5, -19.5, 19.5, 58.5].map((f) => [sin(f * RAD) * 0.9, -cos(f * RAD) * 0.9, 0.006]); [-0.42, 0.42].forEach((x) => ds.push([x, -0.045, 0.004])); return merge(ds.map(([x, z]) => que(Array.from({ length: 9 }, (_, i) => { const [r, y] = hoiR(0.2 + 0.62 * i / 8); return [x * r * d, y, (z * r - 0.004) * d]; }), 0.0068, seg, 8))); };
function hoiQua() {
  const b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0.36 }), V = van([[0, '#a89a55'], [0.5, '#b6a862'], [1, '#94834a']], { veins: 0, rough: 0.7 });
  [0, 180].forEach((a) => { const no = cuc(a, 0.3, 0); b.khoi('phan-qua', 'Q1', [[hoiKhoi(a, 1, 0.17, 0.003), V, 0xcdbb7c], [hoiKhoi(a, 0.8, 0, 0.012, 50), mau(NHU), 0xf5eed4, { part: 'noi-nhu', w: 'X3' }], [ongDau(a), mau(0x5b3b1c), 0x5b3b1c, { part: 'ong-dau', w: 'Q3' }], [que([[0, 0.5, (a ? 1 : -1) * 0.04], [0, 0.56, (a ? 1 : -1) * 0.038], [0, 0.61, (a ? 1 : -1) * 0.03]], 0.011, 12, 10), mau(PHOI), 0xe3cf4e, { part: 'phoi', w: 'X4' }]], { a, no });
    b.khoi('chan-voi', 'U', [[dac(doi(than(0.055, 0.06, 0.09), 0, 0.71, (a ? 1 : -1) * 0.022), 0, 16, 20), mau(0xc3b46a), 0xd9cd92]], { a, no, fixed: true, them: [[sweep([cuc(a, 0.02, 0.73), cuc(a, 0.045, 0.765), cuc(a, 0.075, 0.755)], 0.006, 8, 6), mau(0xa89458)]] }); });
  b.khoi('truc-qua', 'Q4', [[merge([que([[0, -0.02, 0], [0, 0.05, 0], [0, 0.35, 0.004], [0, 0.66, 0.012]], 0.0035, 30, 6), que([[0, 0.03, 0], [0, 0.35, -0.004], [0, 0.66, -0.012]], 0.0035, 30, 6)]), mau(0x9d9150), 0xc9bd84]]);
  return b.cuong([[0, 0.0, 0], [0, -0.12, 0], [0.02, -0.3, 0]], 0.02);
}
function hoiHat() {
  const S = (t) => hoiKhoi(0, 0.8 - t, 0, 0.012 + t * 0.03, 60).translate(0, -0.35, 0.05), b = new Qua({ dir: [1, 0.25, -0.75], ngangY: 0.18 });
  b.khoi('vo-hat', 'X2', [[merge([S(0), nguoc(S(0.08))]), van([[0, '#a8925a'], [1, '#c0a972']], { veins: 9, vein: 'rgba(90,65,25,0.35)' }), 0x9b8450]], { no: [0, -0.7, 0] }).khoi('noi-nhu', 'X3', [[S(0.09), mau(NHU, { glow: 0.12 }), 0xf5eed4]]);
  return b.khoi('phoi', 'X4', [[merge([que([[0, 0.24, 0.012], [0, 0.21, 0.011], [0, 0.18, 0.01]], 0.0085, 14, 10), que([[0.005, 0.19, 0.01], [0.0062, 0.15, 0.009], [0.006, 0.115, 0.009]], 0.0055, 12, 8), que([[-0.005, 0.19, 0.01], [-0.0062, 0.15, 0.009], [-0.006, 0.115, 0.009]], 0.0055, 12, 8)]), mau(0xf0e27c, { glow: 0.16 }), 0xe8d65c]], { no: [0, 0.75, 0] });
}

// ── 11. Sen: nhiều quả bế trong gương ───────────────────────────────────────
function senQua() { // gương tươi: mặt phẳng, mép mỏng lượn sóng ửng tím, quả còn xanh ló khỏi miệng ổ
  const rnd = rng('guong sen'), lech = (k) => (rnd() - 0.5) * k, T = 5.72, song = (th) => 0.5 * sin(5 * th + 0.6) + 0.32 * sin(9 * th + 2) + 0.2 * sin(14 * th);
  const De = tron([[0, 0], [0.44, 0.04], [1.05, 0.85], [2.45, 2.25], [3.6, 3.75], [4.02, 4.9], [4.2, 5.62], [4.27, 5.8], [4.2, 5.87], [4.06, 5.81], [3.8, T], [0, T]], (r, y, u, th) => { const k = min(1, max(0, (r - 0.5) / 1.2)), m = u > 0.6 ? exp(-Math.pow((r - 4.2) / 0.35, 2)) : exp(-Math.pow((y - 5.8) / 1.1, 2)), g = u < 0.6 ? 0.034 * k * (Math.pow(abs(cos(12 * th)), 0.7) - 0.6) * min(1, (5.9 - y) / 1.2) : 0; return [r * (1 + g + 0.035 * m * song(th)), y + 0.13 * m * song(th + 1.3)]; });
  const cho = [...[0, 120, 240].map((a) => [a, 0.78]), ...Array.from({ length: 8 }, (_, i) => [i * 45, 1.96]), ...Array.from({ length: 12 }, (_, i) => [i * 30, 3.14])].map(([a, r]) => a % 180 ? [a + lech(r > 1 ? 6 : 14), r + lech(0.12)] : [a, r]);
  const V = van([[0, '#8a9a4a'], [0.3, '#a9b45e'], [0.54, '#aeb068'], [0.6, '#a08468'], [0.632, '#85535a'], [0.65, '#85595a'], [0.675, '#8c8763'], [0.74, '#8f9b62'], [1, '#95a765']], { veins: 27, rough: 0.82, vein: 'rgba(110,60,66,0.3)', spots: { n: 170, from: 0.04, to: 0.97, color: 'rgba(122,62,82,0.16)', r: 11 } });
  const Q = than(1.66, 1.1, 1.1), VQ = van([[0, '#a9c265'], [0.75, '#86ad48'], [0.93, '#6f9640'], [1, '#5f6b35']], { veins: 0, rough: 0.42, coat: 0.25, glow: 0.1 });
  // miệng ổ: vành vàng lục nhạt hơi gồ quanh quả
  const mieng = merge(cho.map(([a, r]) => { const k = 1 + lech(0.12); return huong(new THREE.LatheGeometry([[0.36, -0.06], [0.385, 0.05], [0.43, 0.085], [0.5, 0.075], [0.57, 0.03], [0.63, -0.03]].map(([x, y]) => new THREE.Vector2(x * (x > 0.4 ? k : 1), y)), 30)).translate(...cuc(a, r, T)); }));
  const b = new Qua({ dir: [0.3, 0.78, 1], ngangY: 4.95 });
  b.khoi('de', 'Q4', [[merge([dac(De, 0, 110, 156), ...cho.map(([a, r]) => { const c = cuc(a, r, 4.95); return nguoc(dac(doi(than(1.5, 1.27, 1.27), ...c), 0, 22, 26)); })]), V, 0xe9ecc8]], { them: [[mieng, tissue({ color: 0xa3ba68, rough: 0.6, glow: 0.06, side: 2 })]] });
  cho.forEach(([a, r]) => { const c = cuc(a, r, 5.12 + lech(0.07)), d = [c[0] + lech(0.08), c[1] + 0.83, c[2] + lech(0.08)]; b.khoi('qua-be', 'Q1', [[dac(doi(Q, ...c), 0, 26, 30), VQ, 0xb4cb7e], [dac(doi(Q, ...c), 0.1, 22, 26), mau(0xf3ead0), 0xf7f0da, { part: 'hat', w: 'X2' }], [que([[c[0], c[1] - 0.45, c[2]], c, [c[0], c[1] + 0.5, c[2]]], 0.085, 16, 10), mau(0x6e9a3a), 0x6e9a3a, { part: 'tam-sen', w: 'X4' }]], { a: 0, no: [c[0] * 0.03, 0.34, c[2] * 0.03], them: [[merge([blob(0.07, 0.035, 0.07, d, 10), blob(0.035, 0.04, 0.035, [d[0], d[1] + 0.025, d[2]], 8)]), mau(0x3d2a1e, { rough: 0.8 })]] }); });
  return b.cuong([[0, 0.05, 0], [0, -1.2, 0], [0.22, -2.7, 0]], 0.4, 0x7f9a4c);
}
/** Đổi chiều mặt của một mảnh hở (không kín nên không đo thể tích được). */
const nguoc2 = (g) => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const x = i[k]; i[k] = i[k + 1]; i[k + 1] = x; } return g; };
function senGia() { // gương già: miệng ổ mở rộng, quả tím xám nằm lỏng bên trong, xen ổ có quả lép và ổ đã rụng quả
  const rnd = rng('guong gia'), lech = (k) => (rnd() - 0.5) * k, T = 5.72, R = 4.02, song = (th) => 0.5 * sin(4 * th + 0.9) + 0.3 * sin(7 * th + 2.2) + 0.2 * sin(13 * th);
  const than0 = tron([[0, 0], [0.44, 0.04], [1.05, 0.85], [2.45, 2.25], [3.6, 3.75], [4.12, 4.9], [4.27, 5.5], [4.29, 5.73], [4.2, 5.79], [R, T]], (r, y, u, th) => { const m = exp(-Math.pow((y - 5.7) / 1.1, 2)) * min(1, max(0, u > 0.9 ? (r - R) / 0.16 : 1)), g = u < 0.9 ? 0.034 * min(1, max(0, (r - 0.5) / 1.2)) * (Math.pow(abs(cos(12 * th)), 0.7) - 0.6) * min(1, (5.8 - y) / 1.2) : 0; return [r * (1 + g + 0.03 * m * song(th)), y + 0.1 * m * song(th + 1.3)]; });
  // loại ổ: d = quả chắc, l = quả lép, o = ổ trống
  const LOAI = 'dldddldlddoddddodddlddd', cho = [...[0, 120, 240].map((a) => [a, 0.8]), ...Array.from({ length: 8 }, (_, i) => [i * 45, 2.05]), ...Array.from({ length: 12 }, (_, i) => [i * 30, 3.3])].map(([a, r], i) => { const k = LOAI[i], c = cuc(a % 180 ? a + lech(r > 1 ? 5 : 12) : a, a % 180 ? r + lech(0.1) : r, 0), n = k === 'l' ? 0.36 + rnd() * 0.05 : 0.53 + rnd() * 0.04, ph = rnd() * TAU; return { k, x: c[0], z: c[2], mep: (th) => n * (1 + 0.06 * cos(2 * th + ph) + 0.035 * cos(3 * th - ph)), n }; });
  // tô màu: dọc ảnh là vị trí trên thân; mặt trên và lòng ổ lấy màu ở hai vùng riêng của cùng tấm ảnh
  const uv = (g, f) => { const q = g.attributes.position, w = g.attributes.uv; for (let i = 0; i < q.count; i++) w.setXY(i, ...f(q.getX(i), q.getY(i), q.getZ(i))); return g; };
  const hinh = new THREE.Shape(Array.from({ length: 120 }, (_, i) => new THREE.Vector2(sin(i * TAU / 120) * R, cos(i * TAU / 120) * R)));
  cho.forEach((o) => hinh.holes.push(new THREE.Path(Array.from({ length: 30 }, (_, i) => { const th = i * TAU / 30, r = o.mep(th); return new THREE.Vector2(o.x + sin(th) * r, -(o.z + cos(th) * r)); }))));
  const mat = uv(new THREE.ShapeGeometry(hinh).rotateX(-PI / 2).translate(0, T, 0), (x, y, z) => [0.5 + x / 14, 0.83 + z / 32]);
  const than1 = grid(90, 144, (u, v) => than0(u, -v * TAU, 0)); { const w = than1.attributes.uv; for (let i = 0; i < w.count; i++) w.setY(i, 0.07 + 0.58 * w.getY(i)); }
  const long = (o) => { const s = o.k === 'l' ? 0.62 : 0.94, f = keo([[0, T - 1.62 * s], [0.34 * s, T - 1.54 * s], [0.62 * s, T - 1.05 * s], [0.66 * s, T - 0.5 * s], [0.6 * s, T]]); return uv(nguoc2(grid(20, 30, (u, v) => { const [r, y] = f(u), th = v * TAU, k = u > 0.75 ? lerp(r, o.mep(th), (u - 0.75) * 4) : r; return [o.x + sin(th) * k, y, o.z + cos(th) * k]; })), (x, y) => [0.5 + (x - o.x) / 8, 0.012 + 0.02 * max(0, (y - T + 1.6) / 1.6)]); };
  const V = van([[0, '#b7a368'], [0.03, '#d8cb93'], [0.05, '#cdc58a'], [0.075, '#7f9150'], [0.3, '#93a862'], [0.56, '#93ab6c'], [0.64, '#7f9862'], [0.68, '#7f9d68'], [0.85, '#86a56e'], [1, '#7f9d68']], { veins: 27, rough: 0.8, vein: 'rgba(92,110,60,0.1)', spots: { n: 150, from: 0.1, to: 0.98, color: 'rgba(196,208,150,0.16)', r: 7 } }); V.side = THREE.DoubleSide;
  const vien = merge(cho.map((o) => { const P = Array.from({ length: 25 }, (_, i) => { const th = i * TAU / 24, r = o.mep(th); return [o.x + sin(th) * r, T + 0.005, o.z + cos(th) * r]; }); return sweep(P, 0.028, 48, 6); }));
  const b = new Qua({ dir: [0.3, 0.95, 1], ngangY: 4.95 }), up = (g) => { g.computeVertexNormals(); return g; };
  b.khoi('de', 'Q4', [[merge([than1, mat, ...cho.map(long)].map(up)), V, 0xe6e2ba]], { them: [[vien, mau(0xc6cc7c, { rough: 0.7, glow: 0.1 })]] });
  const Q = than(1.62, 1.08, 1.08), VQ = van([[0, '#5a5048'], [0.5, '#4d4954'], [0.9, '#56525f'], [1, '#6a625f']], { veins: 0, rough: 0.55, coat: 0.15, glow: 0.07 }), L = than(0.95, 0.56, 0.56);
  cho.forEach((o, i) => {
    if (o.k === 'o') return; const lep = o.k === 'l', h = lep ? 0.475 : 0.81, cy = lep ? T - 0.42 + lech(0.08) : T - 0.67 + lech(0.07), giu = abs(o.x) < 0.02, M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(giu ? 0 : lech(0.3), 0, giu ? 0 : lech(0.3))).setPosition(o.x, cy, o.z), g = (x) => x.applyMatrix4(M);
    const nau = i % 2, cham = g(merge([blob(0.06, 0.04, 0.06, [0, h, 0], 10), blob(0.026, 0.05, 0.026, [0, h + 0.03, 0], 8)])), C = { a: 0, no: [o.x * 0.03, 0.34, o.z * 0.03], them: [[cham, mau(0x6b4c38, { rough: 0.8 })]] };
    if (lep) b.khoi('qua-lep', 'Q1', [[g(dac(L, 0, 20, 24)), mau(nau ? 0xa9bd72 : 0x9a7a58, { rough: 0.6 }), 0xcfd3a0]], C);
    else b.khoi('qua-be', 'Q1', [[g(dac(Q, 0, 26, 30)), VQ, 0x5d5049], [g(dac(Q, 0.1, 22, 26)), mau(0xf3ead0), 0xf7f0da, { part: 'hat', w: 'X2' }], [g(que([[0, -0.45, 0], [0, 0, 0], [0, 0.5, 0]], 0.085, 16, 10)), mau(0x6e9a3a), 0x6e9a3a, { part: 'tam-sen', w: 'X4' }]], C);
  });
  return b.cuong([[0, 0.05, 0], [0, -1.2, 0], [0.22, -2.7, 0]], 0.4, 0x7a8a4c);
}
function senHat() {
  const V = than(1.72, 1.2, 1.2), S = than(1.5, 0.98, 0.98), b = new Qua({ dir: [1, 0.25, 0.75], ngangY: 0 }), g = 0.004, lom = 0.13;
  [60, 240].forEach((a) => b.khoi('vo-qua', 'Q1', [[vo(V, 0.09, a, 89.95, 50, 60), mau(0x4c4851, { rough: 0.5, coat: 0.2 }), 0x6b5a4c]], { a, no: [sin(a * RAD) * 0.85, 0, -cos(a * RAD) * 0.4] }));
  [60, 240].forEach((a) => b.khoi('vo-hat', 'X2', [[vo(S, 0.022, a, 89.95, 50, 60), van([[0, '#a8623f'], [1, '#c48a62']], { veins: 15, vein: 'rgba(110,40,20,0.35)' }), 0xa9663f]], { a, no: [sin(a * RAD) * 0.52, 0, -cos(a * RAD) * 0.24] }));
  [1, -1].forEach((d) => b.khoi('la-mam', 'X4', [[nua(S, 0.024, d, g, lom), mau(0xfaf4e2, { glow: 0.16 }), 0xfdfaf0]], { a: d > 0 ? 90 : 270, no: [d * 0.24, 0, 0] }));
  const la = (d) => que([[0, -0.1, d * 0.03], [0, 0.22, d * 0.075], [0, 0.42, d * 0.12], [0, 0.3, d * 0.19], [0, 0.08, d * 0.2]], 0.05, 40, 10);
  return b.khoi('tam-sen', 'X4', [[merge([que([[0, -0.52, 0], [0, -0.3, 0], [0, -0.02, 0]], 0.075, 20, 12), la(1), la(-1)]), tissue({ color: 0x5d8f33, rough: 0.5, glow: 0.12 }), 0x7fae4c]]);
}

// ── 12. Mướp đắng: quả nạc có u, chín nứt 3 mảnh ────────────────────────────
const M_HANG = 30, M_COT = 22, bam = (i, j, k) => { const x = Math.sin(i * 127.1 + ((j % M_COT) + M_COT) % M_COT * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };
/** U trên vỏ mướp đắng tại (t dọc quả 0–1, θ): u to kéo dài nối nhau thành gờ dọc, xen u nhỏ tròn, chỗ to chỗ nhỏ không đều hàng. → 0–1 */
const uMuop = (t, th) => {
  const y = t * M_HANG + 0.55 * sin(th * 3 + t * 5) + 0.3 * sin(th * 7 - t * 9), x = (((th / TAU) % 1 + 1) % 1 * M_COT + 0.5 * sin(t * 11 + 2 * th) + 0.28 * sin(t * 27 + th) + M_COT) % M_COT, i0 = Math.floor(y), j0 = Math.floor(x); let m = 0;
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const go = (((j % M_COT) + M_COT) % M_COT) % 3 === 0; if (go ? (i & 1) || bam(i, j, 6) < 0.12 : bam(i, j, 6) < 0.1) continue; const dai = go ? 1.15 + 0.75 * bam(i, j, 1) : 0.5 + 0.28 * bam(i, j, 1), rong = go ? 0.66 : 0.44 + 0.2 * bam(i, j, 2), dy = (y - i - 0.5 - (bam(i, j, 3) - 0.5) * 0.7) / dai, dx = (x - j - 0.5 - (bam(i, j, 4) - 0.5) * 0.45) / rong, d = dx * dx + dy * dy; if (d < 1) m = max(m, (go ? 1 : 0.3 + 0.55 * bam(i, j, 5)) * Math.pow(1 - d, 0.8)); }
  return m;
};
const M_R = [[0, 0.05], [0.04, 0.22], [0.12, 0.5], [0.3, 0.88], [0.48, 1], [0.66, 0.9], [0.82, 0.6], [0.93, 0.27], [1, 0.02]], M_DANG = keo(M_R.map(([y, r]) => [r, y])), kMuop = {};
/** Bán kính vỏ (theo R = 1) ở độ cao t. */
const rMuop = (t) => { let a = 0, b = 1; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (M_DANG(m)[1] < t) a = m; else b = m; } return M_DANG(a)[0]; };
/** Vỏ mướp đắng. Vân trải theo (θ, t); dải trên cùng của vân là màu mặt trong. */
function voMuop(chin) {
  const k = chin ? 'chin' : 'non'; if (!kMuop[k]) {
    const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), I = x.createImageData(W, H), C = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), [khe, dinh, dau, trong] = (chin ? ['#e27a0c', '#fdbb28', '#a9b83c', '#f6c25e'] : ['#477f2f', '#c6dd98', '#5f9a3c', '#e8efcd']).map(C);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const t = (1 - (py + 0.5) / H) / 0.96, o = (py * W + px) * 4; let m = trong; if (t <= 1) { const b = Math.pow(uMuop(t, px / W * TAU), 0.75), g = chin ? 0.85 * max(0, 1 - t / 0.3) : 0.35 * max(0, 1 - t / 0.2), f = chin ? 0 : 0.18 * t; m = [0, 1, 2].map((n) => lerp(lerp(lerp(khe[n], dinh[n], b), dau[n], g), dinh[n], f)); } for (let n = 0; n < 3; n++) I.data[o + n] = m[n]; I.data[o + 3] = 255; }
    x.putImageData(I, 0, 0); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = THREE.RepeatWrapping; T.anisotropy = 8; kMuop[k] = T;
  }
  const m = tissue({ color: 0xffffff, rough: 0.42, coat: 0.28, glow: 0.12 }); m.map = m.emissiveMap = kMuop[k]; m.emissive.set(0xffffff); return m;
}
const AO_DO = () => tissue({ color: 0xc51d1a, rough: 0.25, coat: 0.6, glow: 0.14 });
/**
 * Quả mướp đắng làm khuôn: gốc ở (0,0,0), đỉnh theo +Y, dài L, nửa rộng R (cm). kieu: 'non' xanh, 'chin' vàng cam còn kín,
 * 'nut' chín nứt từ ngọn: nửa trên còn liền, ba mảnh cong ra ngoài, hạt bọc áo đỏ lộ ở khe. → [{ geo, mat }]
 */
export function muopTrai(kieu = 'non', { L = 17, R = 2.35, nu = 90, nv = 72, cong = 0.5, hat = 1 } = {}) {
  const u = (t, th) => { const r = rMuop(t) * R; return r + 0.27 * uMuop(t, th) * min(1, r / (0.55 * R)); }, mat = voMuop(kieu !== 'non'), oan = (t) => cong * sin(PI * t);
  if (kieu !== 'nut') return [{ geo: huong(weldSeam(grid(nu, nv, (t, s) => { const th = s * TAU, r = u(t, th); return [r * sin(th) + oan(t), t * L, -r * cos(th)]; }), nu, nv)), mat }].map((x) => { const a = x.geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * 0.96); return x; });
  const T0 = 0.4, N = 60, gs = [], nua3 = round3(nv), O = [[0, 1.05, 104], [120, 1, 82], [240, 0.94, 92]].map(([a, k, A]) => { const P = [[0, 0, 0]]; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, g = t < T0 ? 0 : A * RAD * Math.pow((t - T0) / (1 - T0), 1.15); P.push([P[i][0] + sin(g) * L * k / N, P[i][1] + cos(g) * L * k / N, g]); } return { a, P }; });
  const tai = (P, t) => { const x = t * N, i = min(N - 1, Math.floor(x)), k = x - i; return [0, 1, 2].map((n) => lerp(P[i][n], P[i + 1][n], k)); };
  O.forEach(({ a, P }) => { // mỗi mảnh: mặt ngoài sần, mặt trong nhạt, khép kín thành một dải
    const m = nua3, cot = 2 * m + 3, g = grid(nu, cot, (t, s) => { const c = Math.round(s * cot), ngoai = c <= m, d = (ngoai ? lerp(-60, 60, c / m) : lerp(60, -60, min(1, max(0, (c - m - 1) / (m + 1))))) * (1 - 0.12 * max(0, (t - T0) / (1 - T0))), th = (a + d) * RAD, r = ngoai ? u(t, th) : max(0.01, rMuop(t) * R - 0.3 * min(1, rMuop(t) * 2)), [ox, oy, gg] = tai(P, t), rc = r * cos(d * RAD), rs = r * sin(d * RAD), x = ox + rc * cos(gg), y = oy - rc * sin(gg); return [x * sin(a * RAD) + rs * cos(a * RAD) + oan(min(t, T0)), y, -x * cos(a * RAD) + rs * sin(a * RAD)]; });
    const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const c = i % (cot + 1), t = Math.floor(i / (cot + 1)) / nu; if (c <= m) U.setXY(i, (a + lerp(-60, 60, c / m)) / 360 + 1, t * 0.96); else U.setXY(i, 0.5, 0.985); } gs.push(huong(g)); });
  const A = dac(than(1.7, 1.2, 0.8, { p: 0.7 }), 0, 12, 12), rnd = rng('hat do'), H = []; if (hat) { for (let i = 0; i < 9; i++) { const t = 0.42 + 0.036 * i, a = i * 137.5 + 60; H.push(dat(A, [sin(a * RAD) * 0.62 + oan(T0), t * L, -cos(a * RAD) * 0.62], [rnd() * 50 - 25, 90 - a, rnd() * 60 - 30], 0.85 + 0.25 * rnd())); }
    O.forEach(({ a, P }, k) => [0.6, 0.76].slice(0, k === 2 ? 1 : 2).forEach((t) => { const [ox, oy, gg] = tai(P, t), r = rMuop(t) * R - 0.62, x = ox + r * cos(gg), y = oy - r * sin(gg); H.push(dat(A, [x * sin(a * RAD) + oan(T0), y, -x * cos(a * RAD)], [0, 90 - a, gg / RAD * -1], 0.85)); })); }
  return [{ geo: merge(gs), mat }, ...(hat ? [{ geo: merge(H), mat: AO_DO() }] : [])];
}
const round3 = (nv) => max(5, Math.round(nv / 3));
function muopQua() {
  const H = 17, R = 2.35, b = new Qua({ dir: [0.55, 0.05, 1], ngangY: 8.2 }), S = tron(M_R.map(([y, r]) => [r * R, y * H]), (r, y, u, th) => [r + 0.27 * uMuop(y / H, th) * min(1, r / (0.55 * R)), y]), V = voMuop(true);
  const vm = (a) => { const g = vo(S, 0.36, a, 59.7, 190, 120), U = g.attributes.uv, p = g.attributes.position; let cot = 1; while (U.getY(cot) === U.getY(0)) cot++; const n = (cot - 6) / 2; for (let i = 0; i < U.count; i++) { const c = i % cot; if (c <= n + 1 || c === cot - 1) U.setXY(i, (a + lerp(-59.7, 59.7, min(1, (c === cot - 1 ? 0 : c) / n))) / 360, p.getY(i) / H * 0.96); else U.setXY(i, 0.5, 0.985); } return g; };
  [60, 180, 300].forEach((a) => b.khoi('manh-vo', 'Q1', [[vm(a), V, 0xf6cf78]], { a, quay: -26 }));
  const A = dac(than(1.75, 1.25, 0.6, { p: 0.7 }), 0, 20, 24), Hh = dac(than(1.5, 1.0, 0.34, { p: 0.6 }), 0, 16, 20);
  [60, 180, 300].forEach((a, j) => { const ds = Array.from({ length: 6 }, (_, i) => { const y = 3.9 + i * 1.72 + j * 0.35, r = min(0.86, (rMuop(y / H) * R - 0.36) * 0.52); return [cuc(a, r, y), [0, 90 - a, 8 * (i % 2 ? 1 : -1)]]; }); b.khoi('ao-hat', 'X1', [[merge(ds.map(([p, r]) => dat(A, p, r))), AO_DO(), 0xd4302a], [merge(ds.map(([p, r]) => dat(Hh, p, r))), mau(0xc9a368), 0xefe2bf, { part: 'hat', w: 'X2' }]], { a, n: 6, no: cuc(a, 0.13, 0) }); });
  return b.cuong([[0, 0.05, 0], [0, -1.6, 0], [0.7, -3.6, 0]], 0.17).lat();
}
function muopHat() {
  const kh = (u, th) => 1 + 0.05 * cos(6 * PI * u) * Math.pow(abs(cos(th)), 6) + 0.035 * sin(u * 30) * Math.pow(abs(sin(th)), 2) * cos(4 * th), S = than(1.6, 1.05, 0.4, { p: 0.5, mod: kh }), A = than(1.85, 1.3, 0.68, { p: 0.65 });
  return hat({ S, tv: 0.055, voMat: mau(0xc29a5e, { rough: 0.75 }), voCat: 0xa57f46, la: { t: 0.06 }, truc: que([[0, 0.7, 0], [0, 0.58, 0], [0, 0.42, 0]], 0.05, 14, 10),
    ngoai: (b) => [60, 240].forEach((a) => b.khoi('ao-hat', 'X1', [[vo(A, than(1.62, 1.07, 0.42, { p: 0.55 }), a, 89.95, 50, 60), tissue({ color: 0xc51d1a, rough: 0.22, coat: 0.7, glow: 0.14 }), 0xd9382f]], { a, no: [sin(a * RAD) * 0.85, 0, -cos(a * RAD) * 0.4] })) });
}

// ── 13. Bưởi: quả loại cam ──────────────────────────────────────────────────
/** Thịt múi: tép dài toả từ trục ra vỏ. */
function tepMat() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), rnd = rng('tep'); x.fillStyle = '#f3dba6'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
  for (let i = 0; i < 5200; i++) { const a = rnd() * TAU, r = 60 + 380 * Math.sqrt(rnd()), L = 26 + rnd() * 34, W = 6 + rnd() * 6; x.save(); x.rotate(a); x.translate(r, 0); const g = x.createLinearGradient(0, -W, 0, W), k = rnd(); g.addColorStop(0, k > 0.5 ? '#fbeec6' : '#f8e2b4'); g.addColorStop(0.6, '#f0cf8c'); g.addColorStop(1, '#d9ac62'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, L, W, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(L * 0.25, -W * 0.35, L * 0.3, W * 0.16, 0, 0, TAU); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.3, clearcoat: 0.5, envMapIntensity: 0.5 });
}
function buoiQua() {
  const b = new Qua({ ngangY: 6.4 }), P = [[0, 0], [2.2, 0.05], [5.4, 1.8], [6.9, 5.4], [6.5, 9], [4.4, 12], [1.6, 13.6], [0, 13.7]], S = tron(P);
  const V = tissue({ color: 0xc9d05a, rough: 0.42, coat: 0.3, glow: 0.1 }), W = mau(0xfbf6e4, { rough: 0.95, glow: 0.16 }), rnd = rng('tui dau'); V.normalScale.set(0.22, 0.22);
  [0, 90, 180, 270].forEach((a) => { b.khoi('vo-ngoai', 'Q1', [[vo(S, 0.22, a, 44.98, 60, 60), V, 0xb9c24a]], { a, quay: -104, them: [[merge(Array.from({ length: 420 }, () => { const u = 0.04 + 0.92 * rnd(), th = (a - 44 + 88 * rnd()) * RAD, p = S(u, th); return new THREE.CircleGeometry(0.05 + rnd() * 0.035, 6).applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(...p), new THREE.Vector3(0, 6.4, 0), new THREE.Vector3(0, 1, 0)).setPosition(p[0] * 1.002, p[1], p[2] * 1.002)); })), mau(0x9aa83a, { rough: 0.3 })]] }); });
  const M = tron([[0, 1.5], [1.8, 1.55], [4.2, 3], [5.3, 5.8], [5.0, 8.4], [3.4, 10.7], [1.2, 11.9], [0, 12]]), Sg = (u, th, t) => S(u, th, 0.23 + (t || 0));
  [0, 90, 180, 270].forEach((a) => b.khoi('cui-trang', 'Q2', [[vo(Sg, M, a, 44.98, 50, 50), W, 0xfffaf0]], { a, quay: -82 }));
  const Mi = tron([[0, 1.62], [1.75, 1.68], [4.12, 3.08], [5.2, 5.8], [4.9, 8.36], [3.32, 10.62], [1.15, 11.78], [0, 11.86]]), lt = (u, th) => { const p = Mi(u, th, 0), R = hypot(p[0], p[2]) || 1e-6, r = min(R, 0.62); return [p[0] * r / R, p[1], p[2] * r / R]; }, mui = van([[0, '#f6ecd0'], [0.5, '#f3dfae'], [1, '#f6ecd0']], { veins: 15, vein: 'rgba(200,150,70,0.35)', rough: 0.4, glow: 0.14, coat: 0.3 }), tep = tepMat(), h1 = dac(than(1.45, 0.85, 0.6, { nhon: 0.35, mod: (u, th) => 1 + 0.06 * cos(9 * th) }), 0, 16, 28);
  for (let i = 0; i < 14; i++) { const a = i * 360 / 14, no = cuc(a, 0.16, 0); b.khoi('mui', 'Q3', [[vo(Mi, lt, a, 12.35, 44, 44), mui, i ? tep.clone() : tep], [merge((i % 3 ? [5.4, 7.4] : [4.6, 6.4, 8.2]).map((y, j) => dat(h1, cuc(a, 1.45 + 0.1 * j, y), [0, a, 180]))), mau(0xefe3c2), 0xfbf5e0, { part: 'hat', w: 'X2' }]], { a, no }); }
  b.khoi('loi', 'Q4', [[dac(tron([[0, 1.45], [0.4, 1.6], [0.56, 4], [0.56, 8.6], [0.4, 11.7], [0, 12]]), 0, 30, 24), W, 0xfffaf0]]);
  return b.cuong([[0, 0.12, 0], [0, -0.7, 0], [0.15, -1.6, 0]], 0.28).lat();
}
function buoiHat() {
  const S = than(1.55, 0.88, 0.62, { nhon: 0.4, mod: (u, th) => 1 + 0.06 * cos(9 * th) * sin(PI * u) }), T = (u, th, t = 0) => S(u, th, 0.05 + t);
  const b = hat({ S, tv: 0.045, voMat: van([[0, '#ece0bd'], [1, '#f3ead0']], { veins: 11, vein: 'rgba(170,140,80,0.3)' }), voCat: 0xe0cf9e, la: { t: 0.075, c: 0xfbf7ea, cat: 0xfffdf4 }, truc: que([[0, 0.66, 0], [0, 0.56, 0], [0, 0.44, 0]], 0.04, 14, 10) });
  [60, 240].forEach((a) => b.khoi('vo-hat-trong', 'X2', [[vo(T, 0.018, a, 89.95, 48, 56), mau(0xb98a56, { rough: 0.6 }), 0xa87444]], { a, no: [sin(a * RAD) * 0.38, 0, -cos(a * RAD) * 0.2] }));
  return b;
}

// ── 14. Đào: quả hạch ───────────────────────────────────────────────────────
const daoHach = than(3.1, 1.75, 2.35, { nhon: -0.0, p: 0.72, mod: (u, th) => 1 - 0.055 * Math.pow(0.5 + 0.5 * sin(u * 34 + 2.4 * sin(4 * th)), 3) - 0.05 * Math.pow(0.5 + 0.5 * cos(11 * th + 3 * sin(u * 9)), 4) });
function daoQua() {
  const b = new Qua({ dir: [1, 0.2, 0.8], ngangY: 2.9 }), S = tron([[0, 0.55], [0.55, 0.12], [1.5, 0.14], [2.75, 1.5], [3.05, 3], [2.62, 4.6], [1.45, 5.55], [0.36, 5.92], [0, 6.02]], (r, y, u, th) => { const d = ((th - PI / 2 + PI) % TAU + TAU) % TAU - PI; return [r * (1 - 0.075 * exp(-((d / 0.17) ** 2))), y]; }), g = 0.05, Ho = doi(than(3.16, 1.8, 2.4, { p: 0.72 }), 0, 2.95, 0), St = doi(daoHach, 0, 2.95, 0);
  const V = tissue({ tex: { stops: [[0, '#e9d488'], [0.35, '#eebf7a'], [0.7, '#e08a62'], [1, '#c8473f']], veins: 0, vein: 'rgba(0,0,0,0)' }, rough: 0.8, glow: 0.2, sheen: 1, sheenColor: 0xfff0e0 });
  [0, 180].forEach((a) => { const w = vo(S, g, a, 89.97, 60, 80); b.khoi('vo-ngoai', 'Q1', [[w, V, 0xd9705a]], { a, no: cuc(a, 0.62, 0), them: [fuzz(w, 5200, 0.032, 0xfff4e2, 'long dao' + a)] }); });
  [0, 180].forEach((a) => b.khoi('thit', 'Q2', [[vo((u, th) => S(u, th, g * 1.05), Ho, a, 89.97, 60, 80), mau(0xf7dfa0, { rough: 0.4, coat: 0.3, glow: 0.16 }), 0xfae6ae]], { a, no: cuc(a, 0.36, 0) }));
  [0, 180].forEach((a) => b.khoi('hach', 'Q3', [[vo(St, doi(than(1.95, 0.62, 1.4), 0, 2.95, 0), a, 89.7, 70, 90), mau(0x8d5a34, { rough: 0.9 }), 0xb27c4c]], { a, no: cuc(a, 0.17, 0) }));
  b.khoi('hat', 'X2', [[dac(doi(than(1.8, 0.5, 1.22, { nhon: 0.35 }), 0, 2.95, 0)), van([[0, '#9c5a2e'], [1, '#b8733f']], { veins: 13, vein: 'rgba(80,35,15,0.45)' }), 0xfaf3df]]);
  return b.cuong([[0, 0.6, 0], [0, 0.1, 0], [0.04, -0.35, 0]], 0.17, 0x8a7a4a).lat();
}
function daoHat() {
  const S = than(1.75, 1.2, 0.52, { nhon: 0.4, mod: (u, th) => 1 + 0.012 * cos(22 * th) });
  return hat({ S, tv: 0.022, voMat: van([[0, '#8f4f27'], [0.5, '#a9632f'], [1, '#95552a']], { veins: 17, vein: 'rgba(70,30,12,0.55)', vw: 1.4, rough: 0.8 }), voCat: 0x8a4f28, la: { t: 0.026, cat: 0xfffaf0 }, truc: que([[0, 0.8, 0], [0, 0.7, 0], [0, 0.55, 0]], 0.045, 14, 10) });
}

// ── 15. Lay ơn: quả nang 3 mảnh, hạt dẹt có cánh rộng ───────────────────────
function layQua() {
  const b = new Qua({ ngangY: 1.5, xoay: 30 }), S = tron([[0, 0], [0.32, 0.04], [0.62, 0.55], [0.86, 1.5], [0.84, 2.2], [0.56, 2.72], [0.18, 2.86], [0, 2.82]], (r, y, u, th) => [r * (1 + 0.09 * cos(3 * th) + 0.035 * cos(6 * th)), y + 0.05 * sin(PI * u) * cos(3 * th)]), V = van([[0, '#9aa25e'], [0.5, '#b9a56a'], [1, '#a5874f']], { veins: 25, vein: 'rgba(90,70,30,0.32)' });
  [0, 120, 240].forEach((a) => b.khoi('manh-vo', 'Q1', [[vo(S, 0.06, a, 59.7, 60, 60), V, 0xd9cf9a]], { a, quay: -34 }));
  b.khoi('vach', 'Q4', [[vach(S, 0.075, 3, 0, 0.022, 0.09, 50), mau(0xe3dcae), 0xf0ebcb]]);
  const dia = merge([dac(than(0.035, 0.5, 0.44, { p: 0.35 }), 0, 8, 22), dac(than(0.09, 0.24, 0.2, { p: 0.7 }), 0, 8, 14)]);
  [60, 180, 300].forEach((a) => { const ds = []; for (let i = 0; i < 17; i++) for (const d of [-1, 1]) { const y = 0.5 + i * 0.122, k = min(1, 0.5 + 0.55 * sin(PI * min(1, y / 2.9))), c = cuc(a, 0.42 * k, y), e = cuc(a + 90, d * 0.235 * k, 0); ds.push(dat(dia, [c[0] + e[0], y, c[2] + e[2]], [8 * d, a, 6 * d], k * 0.94)); } b.khoi('hat', 'X2', [[merge(ds), mau(0x9c6a32, { rough: 0.8 }), 0xefe3bd]], { a, n: 34, no: cuc(a, 0.16, 0) }); });
  return b.cuong([[0, 0.03, 0], [0, -0.4, 0], [0.06, -0.9, 0]], 0.13);
}
function layHat() {
  const S = than(0.36, 0.32, 0.17, { p: 0.75 }), canh = vong(than(0.98, 0.72, 0.026, { p: 0.86, mod: (u, th) => 1 + 0.035 * sin(5 * th + u * 6) }), than(0.32, 0.28, 0.02, { p: 0.6 }), 40, 60);
  return hat({ S, tv: 0.012, voMat: mau(0x8a5526, { rough: 0.8 }), voCat: 0x6f431f, nhu: true, phoi: [[que([[0, -0.11, 0], [0, 0, 0.01], [0, 0.08, 0]], 0.02, 20, 10), PHOI]],
    ngoai: (b) => b.khoi('canh-hat', 'X1', [[canh, tissue({ color: 0xc08a48, rough: 0.7, glow: 0.2, trans: 0.7 }), 0xc08a48]], { no: [-0.32, 0, 0] }) });
}

Object.assign(FLOWERS, {
  'dam-but:qua': damButQua, 'dam-but:hat': damButHat, 'dua-can:qua': duaCanQua, 'dua-can:hat': duaCanHat, 'ca-doc-duoc:qua': caQua, 'ca-doc-duoc:qua-gia': caChin, 'ca-doc-duoc:hat': caHat,
  'dau-van-trang:qua': dauQua, 'dau-van-trang:hat': dauHat, 'cai-canh:qua': caiQua, 'cai-canh:hat': caiHat, 'ich-mau:qua': ichQua, 'ich-mau:hat': ichHat,
  'bach-hop:qua': bachQua, 'bach-hop:hat': bachHat, 'rieng:qua': riengQua, 'rieng:hat': riengHat, 'cuc-hoa-vang:qua': cucQua, 'cuc-hoa-vang:hat': cucHat,
  'tieu-hoi:qua': hoiQua, 'tieu-hoi:hat': hoiHat, 'sen:qua': senQua, 'sen:qua-gia': senGia, 'sen:hat': senHat, 'muop-dang:qua': muopQua, 'muop-dang:hat': muopHat,
  'buoi:qua': buoiQua, 'buoi:hat': buoiHat, 'dao:qua': daoQua, 'dao:hat': daoHat, 'lay-on:qua': layQua, 'lay-on:hat': layHat,
});
export { tron, than, doi, dac, vong, vo, vach, dat, que, cuc, mau, van, hat, Qua };
