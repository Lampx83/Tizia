// ─────────────────────────────────────────────────────────────────────────
// Bốn mẫu hoa của các cây trong Vườn dược liệu: Bạc hà, Gừng, Diếp cá, Cam thảo bắc.
//
// Bạc hà: đài 3–3,5 mm, tràng 5–6 mm (Flora of New Zealand IV); 4 nhị gần bằng nhau (Flora of Taiwan, chi Mentha).
// Gừng: số đo đài, tràng, cánh môi, bao phấn, phần phụ trung đới theo Flora of Taiwan (Zingiber officinale).
// Diếp cá: 3 nhị, chỉ nhị dính gốc bầu, bầu 1 ô, 3 vòi (Flora of Taiwan, chi Houttuynia); cỡ từng hoa là minh hoạ.
// Cam thảo bắc: cấu tạo theo hoa thức phân họ Đậu; cỡ hoa là minh hoạ.
// Đơn vị cm; mã vòng xem đầu tệp flowers.js.
// ─────────────────────────────────────────────────────────────────────────
import { petal, tube, teeth, lathe, sweep, blob, antherGeo, merge, placed, fuzz, tissue, mesh, stamen, cutFace, mirror, oval, spine, grid, smooth } from './botany.js';
import { Bloom, FLOWERS, green, ring, wall, pedicel, ovulesAt, ovuleMat } from './flowers.js';

const RAD = Math.PI / 180;
const mau = (c, o = {}) => tissue({ color: c, glow: 0.12, ...o });

// ── Bạc hà — Lamiaceae ────────────────────────────────────────────────────
/** Tràng bạc hà: ống ngắn loe dần, 4 thuỳ gần đều; thuỳ trên to hơn, đầu lõm (hai cánh dính nhau). */
export const MAU_BACHA = { stops: [[0, '#efe6f4'], [0.45, '#dac6e8'], [1, '#c4a5da']], veins: 5, vein: 'rgba(130,80,165,0.2)' };
function bacHa() {
  const b = new Bloom({ tilt: 50, stem: 0.2 }); pedicel(b, 0.02, 0.22, '#93a860', 0.03);
  const kal = tube({ prof: [[0.03, 0], [0.078, 0.025], [0.095, 0.12], [0.104, 0.21], [0.128, 0.32]], nv: 110, nu: 26, edge: teeth(5, 0.36, 0.75), mod: (t, th, r, y) => [r * (1 + 0.022 * Math.cos(10 * th)), y] });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, tissue({ tex: { stops: [[0, '#8fab5a'], [0.6, '#9aa765'], [1, '#8b7a68']], veins: 11, parallel: true, vein: 'rgba(70,95,40,0.35)' }, glow: 0.06 })), fuzz(kal, 420, -0.022, 0xf6f8e6, 'dai bac ha'));
  const prof = [[0.03, 0.02], [0.034, 0.14], [0.05, 0.27], [0.078, 0.38]], T = tissue({ tex: MAU_BACHA, glow: 0.26, trans: 0.7 });
  const tren = petal({ L: 0.215, W: 0.2, claw: 0.62, m: 0.5, e: 0.8, er: 0.2, ek: 2.4, notch: 0.14, ang: [[0, 20], [0.4, 42], [1, 62]], cup: 0.18, nu: 18, nv: 16 }), ben = petal({ L: 0.185, W: 0.145, claw: 0.7, m: 0.5, e: 0.72, er: 0.28, ek: 2.2, ang: [[0, 24], [0.45, 58], [1, 84]], cup: 0.14, nu: 16, nv: 12 });
  const ong = (from, to) => { const g = tube({ prof, from, to, nu: 22, nv: 44 }), l = [placed(tren, 0, 0.07, 0.365), ...[90, 180, 270].map((t) => placed(ben, t, 0.07, 0.365))]; return [mesh(g, tissue({ tex: { stops: [[0, '#f2efdf'], [1, '#e0d0ea']], veins: 5, vein: 'rgba(140,100,170,0.14)' }, glow: 0.2 })), mesh(merge(l), T), fuzz(merge(l.map((q) => q.clone())), 260, 0.018, 0xffffff, 'trang bac ha')]; };
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: ong(150, 480) }, ong(0, 360));
  // 4 nhị gần bằng nhau, thò khỏi tràng, mỗi nhị gắp riêng được
  [45, 135, 225, 315].forEach((th, i) => { const h = [0.45, 0.42, 0.42, 0.45][i], a = antherGeo(0.055, 0.06); a.rotateX(-0.5); a.translate(0, h + 0.012, -0.085); b.nhiRoi('canh', { th, r: 0.04, y: 0.2 }, mesh(sweep([[0, 0, 0], [0, h * 0.4, -0.012], [0, h * 0.75, -0.045], [0, h, -0.082]], 0.007, 18, 6), mau(0xe9dcf1, { glow: 0.25 })), mesh(a, mau(0x8a5fa5, { rough: 0.8 }))); });
  const lobe = merge(ring(4, 45).map((th) => placed(blob(0.02, 0.028, 0.02, [0, 0.036, 0], 12), th, 0.021, 0)));
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(lobe, mau(0xa4c566, { coat: 0.2 })), mesh(merge([sweep([[0, 0.01, 0], [0, 0.3, 0], [0, 0.56, 0], [0, 0.76, -0.01]], 0.0065, 24, 6), sweep([[0, 0.755, -0.01], [0, 0.795, -0.022], [0, 0.825, -0.05]], 0.0055, 8, 5), sweep([[0, 0.755, -0.01], [0, 0.795, 0.004], [0, 0.825, 0.032]], 0.0055, 8, 5)]), mau(0xe6d6f0)));
  b.add({ part: 'dia', w: 'D', fixed: true }, mesh(lathe([[0, -0.004], [0.042, 0], [0.044, 0.009], [0, 0.014]], 24), mau(0xd9dc80, { coat: 0.6 })));
  b.cut([1, -1].map((s) => cutFace(oval(s * 0.0155, 0.036, 0.0185, 0.027), [oval(s * 0.0155, 0.036, 0.012, 0.02)], wall(), 0.007)), mesh(merge([1, -1].map((s) => blob(0.008, 0.015, 0.0085, [0.007, 0.031, -s * 0.0155], 10))), ovuleMat()));
  return b;
}

// ── Gừng — Zingiberaceae ──────────────────────────────────────────────────
/** Cánh môi gừng: tím sẫm, lấm tấm và sọc màu kem. */
export const MOI_GUNG = { stops: [[0, '#d9cf8e'], [0.16, '#8a4a63'], [0.4, '#5b1f42'], [1, '#6e2a50']], veins: 9, vein: 'rgba(240,215,170,0.28)', spots: { n: 150, from: 0.22, to: 0.98, color: 'rgba(243,226,166,0.85)', r: 8 } };
export const TRANG_GUNG = { stops: [[0, '#e6e5ac'], [0.6, '#eee3a0'], [1, '#ded07c']], veins: 9, parallel: true, vein: 'rgba(150,140,60,0.28)' };
function gung() {
  const b = new Bloom({ tilt: 60, stem: 0.4 }); b.stemY = -0.42; const Y = 2.2;
  const ovp = [[0.05, -0.42], [0.15, -0.35], [0.18, -0.19], [0.14, -0.04], [0.085, 0.01]], ov = tube({ prof: ovp, nv: 60, mod: (t, th, r, y) => [r * (1 + 0.05 * Math.cos(3 * th)), y] });
  const xe = (th) => { const d = Math.abs(((th / RAD - 180 + 540) % 360) - 180); return teeth(3, 0.16, 1, 60)(th) * (1 - 0.42 * Math.exp(-((d / 13) ** 2))); }; // miệng 3 răng, xẻ sâu một bên
  const kal = tube({ prof: [[0.09, 0], [0.14, 0.14], [0.16, 0.5], [0.185, 1]], edge: xe, nv: 90 });
  b.add({ part: 'dai', w: 'K', fused: true, n: 3, ang: 0 }, mesh(kal, tissue({ tex: { stops: [[0, '#d5e0ae'], [1, '#f1efdc']], veins: 11, parallel: true, vein: 'rgba(130,140,80,0.22)' }, glow: 0.22, trans: 0.7 })));
  const G = tissue({ tex: TRANG_GUNG, glow: 0.2, trans: 0.6 });
  b.add({ part: 'canh', w: 'C', fused: true, n: 3, ang: 0 }, mesh(tube({ prof: [[0.065, 0], [0.075, 0.8], [0.09, 1.7], [0.13, Y + 0.05]], nv: 36, nu: 30 }), G),
    mesh(merge([placed(petal({ L: 1.8, W: 0.8, claw: 0.5, m: 0.4, e: 0.2, er: 0.12, ek: 1.1, cup: 0.6, ang: [[0, 26], [0.5, 14], [1, -24]], nu: 34, nv: 18 }), 0, 0.11, Y), ...[118, 242].map((t) => placed(petal({ L: 1.7, W: 0.52, claw: 0.55, m: 0.36, e: 0.2, er: 0.12, ek: 1.1, cup: 0.4, ang: [[0, 34], [0.4, 74], [1, 126]], nu: 32, nv: 14 }), t, 0.11, Y))]), G));
  // cánh môi 3 thuỳ: thuỳ giữa 12 mm, hai thuỳ bên (nhị lép bên) 6 mm, chia gần tới gốc
  const moi = tissue({ tex: MOI_GUNG, glow: 0.12, rough: 0.5, sheen: 0.6, sheenColor: 0xd9a0c0 });
  b.add({ part: 'canh-moi', w: 'A', th: 180, r: 0.09, y: Y + 0.02, n: 0, ang: 48 }, mesh(merge([petal({ L: 1.25, W: 0.95, claw: 0.42, m: 0.62, e: 0.66, er: 0.24, ek: 2, notch: 0.06, ang: [[0, 12], [0.35, 48], [0.75, 80], [1, 112]], cup: 0.12, ruf: 0.07, rn: 4, nu: 36, nv: 26 }), ...[-1, 1].map((s) => petal({ L: 0.64, W: 0.42, claw: 0.55, m: 0.5, e: 0.4, er: 0.3, ek: 1.8, ang: [[0, 14], [1, 62]], cup: 0.2, nu: 18, nv: 14, ph: s }).rotateY(-s * 62 * RAD).translate(s * 0.07, 0, 0.02))]), moi));
  // nhị: hai ô phấn kẹp lấy vòi; trung đới kéo dài thành mỏ cong
  const an = antherGeo(0.9, 0.3); an.rotateX(0.06); an.translate(0, 0.6, 0.02);
  b.add({ part: 'nhi', w: 'A', th: 0, r: 0.07, y: Y, n: 1, ang: 8 }, mesh(petal({ L: 1.08, W: 0.16, claw: 0.95, m: 0.4, e: 0.95, er: 0.05, ang: [[0, 8], [1, -2]], cup: 0.5, nu: 20, nv: 8 }), mau(0xd9c890)), mesh(an, mau(0xe4d49a, { rough: 0.85 })), mesh(sweep([[0, 1, -0.045], [0, 1.24, -0.02], [0, 1.46, 0.09], [0, 1.58, 0.28], [0, 1.57, 0.46]], (t) => 0.075 * (1.05 - 0.78 * t), 28, 10), mau(0x5a2045, { rough: 0.45 })));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(ov, mau(0xa8c070)), mesh(merge([sweep([[0, 0, 0], [0, 1.2, 0], [0, Y, 0], [0, Y + 0.7, 0], [0, Y + 1.15, -0.06], [0, Y + 1.45, 0.05], [0, Y + 1.6, 0.24], [0, Y + 1.6, 0.44]], 0.012, 60, 6), lathe([[0.012, 0], [0.045, 0.07], [0.034, 0.1], [0, 0.085]], 14).rotateX(1.45).translate(0, Y + 1.6, 0.43)]), mau(0xf0eccb)));
  b.add({ part: 'tuyen-mat', w: 'D', fixed: true }, mesh(merge([90, 270].map((t) => placed(blob(0.02, 0.11, 0.02, [0, 0.11, 0], 10), t, 0.034, 0.01))), mau(0xe5c94a, { coat: 0.6 })));
  b.cut(cutFace(mirror(ovp), [[[-0.025, -0.33], [-0.115, -0.29], [-0.14, -0.18], [-0.1, -0.08], [-0.025, -0.07]]], wall(), 0.002), ovulesAt([[-0.066, -0.27], [-0.072, -0.195], [-0.066, -0.12]], 0.03));
  return b;
}

// ── Diếp cá — Saururaceae ─────────────────────────────────────────────────
/** Hoa nhỏ dựng theo milimet: xong thì thu mọi hình về centimet. */
const mm = (b, k = 0.1) => { const G = new Set(), gom = (o) => o.traverse((m) => m.geometry && G.add(m.geometry)); b.organs.forEach((h) => { h.position.multiplyScalar(k); gom(h); }); gom(b.section); G.forEach((g) => g.scale(k, k, k)); return b; };
function diepCa() {
  const b = new Bloom({ tilt: 40, stem: 0.05 });
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(lathe([[0, -0.5], [0.42, -0.42], [0.4, -0.1], [0.36, 0.04], [0, 0.06]], 24), mau(0xb4b45e)));
  b.add({ part: 'la-bac', w: 'B', th: 180, r: 0.36, y: -0.05, ang: 30 }, mesh(petal({ L: 1.15, W: 0.2, claw: 0.8, m: 0.3, e: 0.2, er: 0.2, ek: 1.2, ang: [[0, 50], [1, 14]], cup: 0.2, nu: 14, nv: 8 }), mau(0xc3c983)));
  // 3 nhị, chỉ nhị dính vào gốc bầu, dài hơn bầu
  [60, 180, 300].forEach((th, i) => { const s = stamen({ L: 2.5 + 0.12 * i, ang: [[0, 24], [0.4, 12], [1, 22 + 4 * i]], r: 0.075, aL: 0.95, aW: 0.5, pose: 6, dy: 0.42 }); b.add({ part: 'nhi', w: 'A', th, r: 0.42, y: 0.16, ang: 16 }, mesh(s.fil, mau(0xf5f3e0, { glow: 0.25 })), mesh(s.an, mau(0xe7bd36, { rough: 0.85 }))); });
  const op = [[0.1, 0], [0.42, 0.14], [0.56, 0.62], [0.52, 1.02], [0.3, 1.24], [0.004, 1.29]], ov = tube({ prof: op, nv: 72, mod: (t, th, r, y) => [r * (1 + 0.07 * Math.cos(3 * th) * Math.min(1, t * 2)), y] });
  const voi = [0, 120, 240].map((th) => placed(sweep([[0, 1.14, -0.22], [0, 1.42, -0.32], [0, 1.68, -0.52], [0, 1.78, -0.8]], (t) => 0.115 * (1.1 - 0.62 * t), 16, 9), th)); voi.push(...[0, 120, 240].map((th) => placed(blob(0.05, 0.05, 0.05, [0, 1.78, -0.8], 8), th)));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(ov, mau(0xb9c76a, { coat: 0.2 })), mesh(merge(voi), mau(0xeef0cf, { rough: 0.8 })));
  b.cut(cutFace(mirror(op), [[[0.05, 0.16], [0.3, 0.24], [0.43, 0.62], [0.4, 0.95], [0.2, 1.1], [-0.2, 1.1], [-0.4, 0.95], [-0.43, 0.62], [-0.3, 0.24], [-0.05, 0.16]]], wall(), 0.002), ovulesAt([1, -1].flatMap((s) => [0.38, 0.58, 0.78, 0.96].map((y) => [s * (0.32 - 0.04 * Math.abs(y - 0.6)), y])), 0.085));
  return mm(b);
}

// ── Cam thảo bắc — Fabaceae (Faboideae) ───────────────────────────────────
export const MAU_CAMTHAO = { stops: [[0, '#f3e6f2'], [0.35, '#d9a6d8'], [1, '#a765b6']], veins: 9, vein: 'rgba(110,40,125,0.3)' };
function camThao() {
  const b = new Bloom({ tilt: 72, stem: 0.3 }); pedicel(b, 0.04, 0.22, '#8b9a55', 0.04);
  const kal = tube({ prof: [[0.05, 0], [0.17, 0.05], [0.2, 0.3], [0.215, 0.5], [0.25, 0.86]], nv: 110, nu: 26, edge: teeth(5, 0.42, 0.85), mod: (t, th, r, y) => [r * (1 + 0.16 * Math.cos(th) * (1 - t)), y] });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, tissue({ tex: { stops: [[0, '#8f9c5a'], [0.6, '#96935f'], [1, '#8d6f68']], veins: 5, vein: 'rgba(80,70,40,0.3)' }, glow: 0.06 })), fuzz(kal, 520, -0.035, 0xe9dcae, 'tuyen cam thao'));
  const W = (o = {}) => tissue({ tex: MAU_CAMTHAO, glow: 0.24, trans: 0.65, ...o }), NH = tissue({ tex: { stops: [[0, '#f6eef4'], [0.6, '#e4c3e3'], [1, '#b987c4']], veins: 7, vein: 'rgba(130,60,140,0.22)' }, glow: 0.26, trans: 0.7 });
  b.add({ part: 'canh-co', w: 'C', th: 0, r: 0.1, y: 0.12, ang: 55 }, mesh(petal({ L: 1.45, W: 0.82, claw: 0.3, m: 0.6, e: 0.62, er: 0.28, ek: 2, notch: 0.07, ang: [[0, 0], [0.35, 4], [0.62, 26], [1, 52]], cup: -0.1, fold: 0.22, wave: 0.02, nu: 38, nv: 24 }), W()));
  [90, 270].forEach((th, i) => b.add({ part: 'canh-ben', w: 'C', th, r: 0.085, y: 0.12, ang: 26 }, mesh(petal({ L: 1.22, W: 0.36, claw: 0.22, m: 0.62, e: 0.62, er: 0.32, ek: 2, ang: [[0, 2], [0.4, 9], [1, 4]], cup: 0.36, skew: i ? 0.25 : -0.25, nu: 28, nv: 14, ph: i }), NH)));
  // hai cánh thìa: thẳng, đầu hơi cong lên, ngắn hơn cánh bên
  const path = spine(1.06, [[0, -6], [0.55, -4], [0.8, 14], [1, 40]]), along = (s, u, x) => { const p = path(s), c = Math.cos(p.a), n = Math.sin(p.a); return [x, p.y + 0.12 - n * u, -(p.r + c * u)]; };
  b.add({ part: 'canh-thia', w: 'C', th: 0, n: 2, fused: true, free: true, ang: 30 }, mesh(grid(40, 22, (s, q) => { const f = (q * 2 - 1) * (128 + 44 * smooth(0.35, 0.7, s)) * RAD, h = 0.125 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.86)), 0.6); return along(s, -Math.cos(f) * h, Math.sin(f) * h * 0.66); }), NH));
  const sheath = grid(26, 24, (s, q) => { const f = (q * 2 - 1) * 156 * RAD, r = 0.058 - 0.012 * s; return along(s * 0.6 + 0.02, -Math.cos(f) * r, Math.sin(f) * r); });
  const tip = (k) => { const f = (k - 4) * 34 * RAD, len = k % 2 ? 0.86 : 0.92, at = (s) => along(s, -Math.cos(f) * 0.038, Math.sin(f) * 0.028), a = antherGeo(0.055, 0.025); a.rotateX(-path(len).a); a.translate(...at(len)); return [sweep([0.6, 0.7, 0.79, len].map(at), 0.008, 10, 5), a]; }, t9 = Array.from({ length: 9 }, (_, i) => tip(i));
  b.add({ part: 'nhi-bo', w: 'A', n: 9, fused: true, ang: 30 }, mesh(merge([sheath, ...t9.map((t) => t[0])]), mau(0xf4f3de)), mesh(merge(t9.map((t) => t[1])), mau(0xe3bb45, { rough: 0.9 })));
  const a10 = antherGeo(0.055, 0.025); a10.rotateX(-path(0.9).a); a10.translate(...along(0.9, 0.042, 0));
  b.add({ part: 'nhi-roi', w: 'A', th: 0, n: 1, ang: 30 }, mesh(sweep([0.02, 0.2, 0.4, 0.6, 0.76, 0.9].map((s) => along(s, s > 0.55 ? 0.042 : 0.066, 0)), 0.009, 20, 6), mau(0xf8f8e6)), mesh(a10, mau(0xe3bb45, { rough: 0.9 })));
  const ovg = sweep([0.03, 0.14, 0.28, 0.4, 0.5].map((s) => along(s, 0, 0)), (t) => 0.036 * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.8)), 0.6), 18, 12), sty = sweep([0.49, 0.6, 0.74, 0.86, 0.95].map((s) => along(s, 0, 0)), 0.011, 18, 7);
  b.add({ part: 'nhuy', w: 'G', n: 1, fused: true, ang: 30 }, mesh(ovg, mau(0x9fb765)), fuzz(ovg, 160, 0.03, 0xd8c88e, 'bau cam thao'), mesh(merge([sty, blob(0.018, 0.018, 0.018, along(0.955, 0, 0), 10)]), mau(0xe3e6b2)));
  const P = (s, u) => { const q = along(s, u, 0); return [-q[2], q[1]]; }, S = [0.05, 0.12, 0.2, 0.28, 0.36, 0.43, 0.48], band = (h) => [...S.map((s, i) => P(s, h * (i === 0 || i === 6 ? 0.55 : 1))), ...S.slice().reverse().map((s, i) => P(s, -h * (i === 0 || i === 6 ? 0.55 : 1)))];
  b.cut(cutFace(band(0.034), [band(0.021)], wall(), 0.002), ovulesAt([0.12, 0.2, 0.28, 0.36, 0.43].map((s) => P(s, 0.008)), 0.012));
  return b;
}

Object.assign(FLOWERS, { 'bac-ha': bacHa, 'gung': gung, 'diep-ca': diepCa, 'cam-thao': camThao });
