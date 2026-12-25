// ─────────────────────────────────────────────────────────────────────────
// Hoa của 9 họ còn lại mà bài 6 của giáo trình trình bày riêng: Long não, Rau răm,
// Dâu tằm, Cà phê, Nhân sâm, Ráy, Củ nâu, Cau, Lúa.
//
// Số lượng, kiểu dính, vị trí bầu và kích thước theo Flora of China (hoa cau thêm mô tả
// của Đại học Nông nghiệp Kerala). Hướng của vòng hoa so với trục ở long não, hà thủ ô là
// phần dựng hình. Hoa chỉ vài milimet thì dựng theo mm rồi thu về cm ở cuối (hàm mm).
// ─────────────────────────────────────────────────────────────────────────
import { THREE, petal, tube, teeth, lathe, sweep, blob, antherGeo, merge, placed, fuzz, tissue, mesh, twoSided, stamen, cutFace, mirror, spine, rng, grid, luoi, keys, leafMat, smooth, lerp } from './botany.js';
import { Bloom, FLOWERS, green, ring, wall, pith, pedicel, ovulesAt, ovuleMat } from './flowers.js';

const RAD = Math.PI / 180;
/** Hoa nhỏ dựng theo milimet: xong thì thu mọi hình về centimet. */
const mm = (b, k = 0.1) => {
  const G = new Set(), gom = (o) => o.traverse((m) => m.geometry && G.add(m.geometry));
  b.organs.forEach((h) => { h.position.multiplyScalar(k); gom(h); }); gom(b.section); G.forEach((g) => g.scale(k, k, k)); return b;
};
const mau = (c, o = {}) => tissue({ color: c, glow: 0.12, ...o });
/** Đặt hình g (tâm ở gốc) vào đầu chỉ nhị s. */
const dauNhi = (g, s, up = 0, pose = 0) => g.rotateX(-pose * RAD).translate(0, up, 0).rotateX(-s.end.a).translate(0, s.end.y, -s.end.r);
/** Mặt cắt có khoang bầu viền cong mượt. */
const catMat = (o, lo, m, x) => cutFace(o, (lo || []).map((h) => new THREE.CatmullRomCurve3(h.flatMap((q, i) => { const n = h[(i + 1) % h.length]; return q[0] === n[0] ? [q, ...[0.1, 0.5, 0.9].map((t) => [q[0], lerp(q[1], n[1], t)])] : [q]; }).map(([u, y]) => new THREE.Vector3(u, y, 0)), true, 'centripetal').getPoints(48).slice(0, -1).map((q) => [q.x, q.y])), m, x);
/** Phiến ôm quanh bầu theo mặt tròn xoay: prof [[r, y]…], nửa góc ôm half (độ), nhon: độ thuôn của ngọn. */
const om = (prof, half, nhon = 1, ph = 0) => {
  const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return grid(26, 26, (u, v) => { const p = c.getPoint(u), k = (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, u * 1.4) * 0.5)) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.5 * nhon), q = (v - 0.5) * 2, a = q * half * k * RAD, R = p.x + 0.03 * p.x * Math.sin(7 * u + 3 * q + ph) * u + 0.05 * p.x * q * q; return [R * Math.sin(a), p.y, -R * Math.cos(a)]; });
};
/** Cánh dọc ở lưng một phiến cong theo ang, cao nhất h. */
const canhLung = (L, ang, h) => { const sp = spine(L, ang); return grid(24, 5, (u, v) => { const p = sp(u), k = h * v * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.08))), 0.7); return [0, p.y - Math.sin(p.a) * k, -(p.r + Math.cos(p.a) * k)]; }); };

// ── Long não — Lauraceae ──────────────────────────────────────────────────
function longNao() {
  const b = new Bloom({ tilt: 34 }); b.dir = [0.1, 0.42, 1]; pedicel(b, 0.32, 1.8, '#a9bd6a', 0.3);
  const ong = [[0.3, 0], [0.62, 0.3], [0.9, 0.7], [1.04, 1]], long = [[0.94, 1], [0.72, 0.62], [0.42, 0.34], [0, 0.24]], M = tissue({ tex: { stops: [[0, '#93ab57'], [0.5, '#c5d08a'], [1, '#e4e7b4']], veins: 0, vein: 'rgba(0,0,0,0)' }, glow: 0.1 });
  b.add({ part: 'ong-bao-hoa', w: 'R', fixed: true }, mesh(tube({ prof: [...ong, ...long], nu: 40, nv: 48 }), M));
  const T = { stops: [[0, '#cbd68c'], [0.35, '#e9ebbd'], [1, '#f7f4d6']], veins: 5, vein: 'rgba(170,180,90,0.25)' };
  [60, 180, 300, 0, 120, 240].forEach((th, i) => { const g = petal({ L: 2.05, W: i < 3 ? 1.42 : 1.3, claw: 0.72, m: 0.42, e: 0.5, er: 0.32, ek: 1.8, ang: [[0, 34], [0.5, 60], [1, 72]], cup: 0.28, ph: i, nu: 22, nv: 18 }); b.add({ part: 'dai', w: 'K', th, r: i < 3 ? 1.02 : 0.96, y: i < 3 ? 0.94 : 0.99, ang: 58 }, mesh(g, tissue({ tex: T, glow: 0.2 })), fuzz(g, 260, 0.16, 0xffffff, 'ln' + i)); });
  // bao phấn 4 ô xếp hai tầng, mỗi ô mở bằng một nắp bật lên; s = 1: mở vào trong, −1: mở ra ngoài
  const chi = mau(0xe9e6b0, { glow: 0.16 }), bao = mau(0xe8cf5e, { rough: 0.7 }), loO = mau(0xb98a22, { rough: 0.9 }), nap = mau(0xf4e79a, { glow: 0.18 });
  const nhi = (part, th, r, y, L, ang, s, tuyen) => {
    const q = stamen({ L, ang, r: 0.1, aL: 0.8 }), than = blob(0.34, 0.46, 0.13, [0, 0.38, 0], 18), O = [], N = [];
    [[-0.145, 0.54], [0.145, 0.54], [-0.16, 0.24], [0.16, 0.24]].forEach(([x, yy]) => { O.push(blob(0.1, 0.125, 0.05, [x, yy, s * 0.105], 12)); N.push(petal({ L: 0.26, W: 0.19, claw: 0.8, m: 0.5, e: 0.6, er: 0.3, ang: [[0, 24], [1, 62]], cup: 0.15, nu: 8, nv: 8 }).rotateY(s > 0 ? Math.PI : 0).translate(x, yy + 0.11, s * 0.13)); });
    const t = tuyen ? [mesh(merge([-1, 1].flatMap((x) => [blob(0.17, 0.2, 0.15, [x * 0.27, 0.36, 0.02], 14), sweep([[x * 0.08, 0.05, 0], [x * 0.2, 0.14, 0], [x * 0.27, 0.3, 0.02]], 0.05, 8, 7)])), mau(0xe59a2c, { coat: 0.6 }))] : [];
    b.add({ part, w: 'A', th, r, y, ang: 12 }, mesh(q.fil, chi), mesh(dauNhi(than, q), bao), mesh(dauNhi(merge(O), q), loO), mesh(dauNhi(merge(N), q), nap), t);
  };
  [60, 180, 300].forEach((th) => nhi('nhi', th, 0.86, 0.98, 1.15, [[0, 28], [1, 16]], 1));
  [0, 120, 240].forEach((th) => nhi('nhi', th, 0.8, 0.98, 1.1, [[0, 22], [1, 12]], 1));
  [60, 180, 300].forEach((th) => nhi('nhi-tuyen', th, 0.6, 0.72, 1.3, [[0, 4], [1, 0]], -1, true));
  [0, 120, 240].forEach((th) => b.add({ part: 'nhi-lep', w: 'A', th, r: 0.52, y: 0.62, ang: 6 }, mesh(sweep([[0, 0, 0], [0, 0.25, 0], [0, 0.5, 0]], 0.075, 8, 8), chi), mesh(merge([petal({ L: 0.62, W: 0.5, claw: 0.95, m: 0.12, e: 0.05, er: 0.05, ek: 1, ang: 4, cup: 0.2, nu: 14, nv: 10 }).translate(0, 0.42, 0), blob(0.13, 0.26, 0.09, [0, 0.66, 0], 12)]), mau(0xc98f3a, { rough: 0.7 }))));
  const op = [[0.12, 0.26], [0.36, 0.42], [0.45, 0.78], [0.33, 1.14], [0.15, 1.38]];
  b.add({ part: 'nhuy', w: 'G', n: 1, ang: 0, fused: true }, mesh(lathe(op, 32), mau(0xa9c46a, { coat: 0.3 })), mesh(sweep([[0, 1.3, 0], [0, 1.8, 0.02], [0, 2.3, 0]], (t) => 0.13 - 0.02 * t, 14, 12), mau(0xd5df9d)), mesh(lathe([[0, 2.22], [0.2, 2.26], [0.32, 2.36], [0.26, 2.46], [0, 2.44]], 26), mau(0xf3efc6, { rough: 0.9 })));
  const ben = (s) => [[0.3, 0], [0.62, 0.3], [0.9, 0.7], [1.04, 1], [0.94, 1], [0.72, 0.62], [0.42, 0.34], [0, 0.24], [0, 0]].map(([r, y]) => [s * r, y]);
  b.cut(catMat(ben(1), [], pith(), 0.006), catMat(ben(-1), [], pith(), 0.006), catMat(mirror(op), [[[0.02, 0.42], [0.24, 0.52], [0.29, 0.8], [0.18, 1.08], [-0.02, 1.16], [-0.18, 1.08], [-0.29, 0.8], [-0.24, 0.52]]], wall(), 0.012), ovulesAt([[0.0, 0.76, 1.15]], 0.19), mesh(sweep([[0.01, 1.14, 0], [0.01, 1.05, 0.04], [0.01, 0.93, 0.01]], 0.045, 8, 7), ovuleMat()));
  return mm(b);
}

// ── Hà thủ ô đỏ — Polygonaceae ────────────────────────────────────────────
function haThuO() {
  const b = new Bloom({ tilt: 36 }); b.dir = [0.35, 0.34, 1];
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(sweep([[0, 0.05, 0], [0, -1.2, 0], [0, -2.6, 0.3]], (t) => 0.16 - 0.05 * t, 18, 10), mau(0xb4c78a)), mesh(blob(0.15, 0.09, 0.15, [0, -1.25, 0.0], 12), mau(0x9ab06a))); // cuống có một khớp ở giữa
  b.cut(catMat(mirror([[0, -0.12], [0.2, -0.05], [0.34, 0.1], [0.2, 0.2], [0, 0.22]]), [], pith(), 0.004));
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(lathe([[0, -0.12], [0.2, -0.05], [0.34, 0.1], [0.2, 0.2], [0, 0.22]], 24), mau(0xc9d59d)));
  const trong = { stops: [[0, '#c7d58f'], [0.3, '#f0f2dc'], [1, '#fdfdf6']], veins: 5, vein: 'rgba(170,190,120,0.22)' }, ngoai = { stops: [[0, '#a9bf68'], [0.5, '#dfe8bd'], [1, '#f7f8ea']], veins: 5, vein: 'rgba(140,170,80,0.3)' };
  [0, 72, 144, 216, 288].forEach((th, i) => { const lon = th === 0 || th === 144 || th === 216, A = [[0, 36], [0.45, 56], [1, lon ? 40 : 48]], L = lon ? 2.35 : 2; // 3 mảnh ngoài lớn hơn, lưng có cánh
    b.add({ part: lon ? 'dai-canh' : 'dai', w: 'K', th, r: 0.24, y: lon ? 0.02 : 0.1, ang: 50 }, twoSided(petal({ L, W: lon ? 1.5 : 1.35, claw: 0.55, m: 0.52, e: 0.5, er: 0.34, ek: 2, ang: A, cup: 0.42, ph: i, nu: 24, nv: 18 }), { tex: trong, glow: 0.2 }, { tex: ngoai, glow: 0.14 }), lon ? mesh(canhLung(L, A, 0.42), tissue({ tex: ngoai, glow: 0.18, trans: 0.7 })) : null); });
  const nhi = (th, r, L, a) => { const q = stamen({ L, ang: [[0, a], [1, a * 0.35]], r: 0.05, aL: 0.36, aW: 0.3 }), g = sweep([0, 0.2, 0.5, 0.8, 1].map((t) => { const p = spine(L, [[0, a], [1, a * 0.35]])(t); return [0, p.y, -p.r]; }), (t) => 0.045 + 0.1 * Math.pow(1 - t, 3), 18, 9); b.add({ part: 'nhi', w: 'A', th, r, y: 0.18, ang: a * 0.7 }, mesh(g, mau(0xf5f6e2, { glow: 0.2 })), mesh(dauNhi(antherGeo(0.36, 0.3), q, 0, 40), mau(0xe9d9a0, { rough: 0.85 }))); };
  [36, 108, 180, 252, 324].forEach((th) => nhi(th, 0.26, 1.55, 34)); [0, 144, 216].forEach((th) => nhi(th, 0.2, 1.25, 20));
  // bầu 3 cạnh, 3 vòi rất ngắn
  const op = [[0.14, 0.18], [0.36, 0.42], [0.42, 0.75], [0.26, 1.08], [0.06, 1.24]], voi = [0, 120, 240].map((t) => placed(merge([sweep([[0, 0, 0], [0, 0.08, -0.05], [0, 0.13, -0.13]], 0.05, 8, 8), blob(0.12, 0.09, 0.12, [0, 0.17, -0.17], 12)]), t, 0.03, 1.18));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(tube({ prof: op, nu: 24, nv: 60, mod: (t, th, r, y) => [r * (1 + 0.2 * Math.cos(3 * th)), y] }), mau(0xa5c35f, { coat: 0.25 })), mesh(merge(voi), mau(0xf2f2d6)));
  b.cut(catMat([[0.14, 0.18], [0.42, 0.42], [0.5, 0.75], [0.3, 1.08], [0, 1.24], [-0.2, 1.08], [-0.33, 0.75], [-0.29, 0.42], [-0.14, 0.18]], [[[0.08, 0.3], [0.32, 0.48], [0.38, 0.76], [0.2, 1.02], [-0.02, 1.08], [-0.16, 0.98], [-0.24, 0.74], [-0.2, 0.48]]], wall(), 0.012), mesh(merge([blob(0.12, 0.23, 0.16, [0.02, 0.68, -0.05], 16), sweep([[0.012, 0.28, -0.05], [0.012, 0.38, -0.05], [0.012, 0.48, -0.05]], 0.05, 6, 7)]), ovuleMat()));
  return mm(b);
}

// ── Dâu tằm (hoa cái) — Moraceae ──────────────────────────────────────────
function dauTam() {
  const b = new Bloom({ tilt: 20 }); b.dir = [0.45, 0.36, 1];
  b.add({ part: 'truc', w: 'S', fixed: true }, mesh(lathe([[0, -0.75], [0.9, -0.7], [1.05, -0.4], [0.6, -0.08], [0, 0.02]], 30), mau(0xa8bf72, { rough: 0.8 }))); // mẩu trục cụm hoa
  const T = { stops: [[0, '#8fae55'], [0.6, '#a9c46c'], [1, '#c6d78f']], veins: 3, vein: 'rgba(225,240,180,0.4)' };
  [0, 180, 90, 270].forEach((th, i) => { const k = i < 2 ? 1.1 : 1, g = om([[0.3, 0], [0.82 * k, 0.45], [0.98 * k, 1.1], [0.78 * k, 1.8], [0.4 * k, 2.35 - i * 0.06]], i < 2 ? 68 : 62, 1, i); b.add({ part: 'dai', w: 'K', th, r: 0, y: 0, ang: 4 }, mesh(g, tissue({ tex: T, glow: 0.1, coat: 0.12 })), fuzz(g, 150, 0.22, 0xffffff, 'dt' + i, (x, y) => y > 1.4)); });
  const op = [[0.12, 0.1], [0.62, 0.5], [0.78, 1.15], [0.56, 1.8], [0.2, 2.16]], rnd = rng('nhu dau'), tay = (s) => { const P = [[0, 2.1, 0], [s * 0.1, 2.5, 0], [s * 0.5, 2.95, 0.04], [s * 1.15, 3.25, 0.1], [s * 1.75, 3.2, 0.12]], c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), out = [sweep(P, (t) => 0.15 - 0.09 * t, 24, 9)]; for (let i = 0; i < 90; i++) { const t = 0.12 + 0.86 * rnd(), p = c.getPoint(t), a = rnd() * 6.283, r = 0.15 - 0.08 * t; out.push(blob(0.032, 0.032, 0.032, [p.x + Math.cos(a) * r * 0.5, p.y + Math.sin(a) * r, p.z + Math.cos(a) * r], 5)); } return out; };
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(tube({ prof: op, nu: 26, nv: 40, mod: (t, th, r, y) => [r * (1 - 0.16 * Math.abs(Math.cos(th))), y] }), mau(0xb7cf78, { coat: 0.3 })), mesh(merge([...tay(1), ...tay(-1)]), mau(0xf6f4df, { rough: 0.85, glow: 0.2 })));
  b.cut(catMat(mirror([[0, -0.75], [0.9, -0.7], [1.05, -0.4], [0.6, -0.08], [0, 0.02]]), [], pith(), 0.004), catMat(mirror(op.map(([r, y]) => [r * 0.84, y])), [[[0.1, 0.42], [0.42, 0.7], [0.48, 1.15], [0.3, 1.66], [0, 1.82], [-0.3, 1.66], [-0.48, 1.15], [-0.42, 0.7], [-0.1, 0.42]]], wall(), 0.012), ovulesAt([[0.0, 1.08, 1.25]], 0.33), mesh(sweep([[0.012, 1.8, 0], [0.012, 1.68, 0.1], [0.012, 1.42, 0.04]], 0.07, 8, 7), ovuleMat()));
  return mm(b);
}

// ── Cà phê — Rubiaceae ────────────────────────────────────────────────────
function caPhe() {
  const b = new Bloom({ tilt: 40 }); b.dir = [0.3, 0.26, 1]; pedicel(b, 0.75, 2, '#6f9a45', 0.1);
  const op = [[0.6, 0], [1.2, 0.5], [1.4, 1.5], [1.25, 2.5], [1.0, 2.9]];
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(tube({ prof: [[1.12, 2.72], [1.3, 2.95], [1.34, 3.35]], edge: teeth(5, 0.35, 0.8), nu: 10, nv: 70 }), green('#7ea653', '#a4c06a')));
  const prof = [[0.82, 3], [0.9, 5], [0.95, 9], [1.15, 12], [1.75, 13.6]], T = { stops: [[0, '#f0f3da'], [0.25, '#fdfdf8'], [1, '#ffffff']], veins: 7, vein: 'rgba(190,200,170,0.22)' };
  const thuy = petal({ L: 14.5, W: 5.6, claw: 0.55, m: 0.46, e: 0.32, er: 0.2, ek: 1.8, ang: [[0, 42], [0.2, 78], [0.7, 92], [1, 104]], twist: 0.06, cup: 0.16, ruf: 0.02, ph: 3, nu: 34, nv: 18 });
  const manh = (from, to) => [mesh(tube({ prof, from, to, nu: 40, nv: 44 }), tissue({ tex: { stops: [[0, '#dfe8bd'], [0.4, '#f6f8ea'], [1, '#ffffff']], veins: 5, vein: 'rgba(180,195,140,0.25)' }, glow: 0.2 })), mesh(merge(ring(5, 36).filter((t) => t > from - 1 && t < to + 1).map((t) => placed(thuy, t, 1.55, 13.4))), tissue({ tex: T, glow: 0.24, sheen: 0.4 }))];
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: manh(30, 330) }, manh(0, 360));
  // nhị đính ở họng, xen kẽ thuỳ tràng, thò ra ngoài; bao phấn dài đính lưng gần gốc
  ring(5, 0).forEach((th) => { const q = stamen({ L: 2.6, ang: [[0, 6], [1, 26]], r: 0.16, aL: 7.4 }); b.nhiRoi('canh', { th, r: 1.45, y: 12.7 }, mesh(q.fil, mau(0xf6f6e6, { glow: 0.2 })), mesh(dauNhi(antherGeo(7.4, 0.95), q, 2.3, 8), mau(0xeadf9f, { rough: 0.85 }))); });
  const tay = (s) => sweep([[0, 23, 0], [0, 24, s * 0.35], [0, 25.6, s * 1.3], [0, 27, s * 2.1]], (t) => 0.34 - 0.18 * t, 16, 9);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(lathe(op, 36), green('#6f9a45', '#93b863', { coat: 0.3 })), mesh(lathe([[0, 2.86], [0.62, 2.88], [0.7, 3.12], [0.42, 3.3], [0, 3.32]], 28), mau(0xd6e08c, { coat: 0.6 })), mesh(sweep([[0, 3.2, 0], [0, 12, 0], [0, 23.2, 0]], 0.27, 26, 10), mau(0xf8f8ea, { glow: 0.2 })), mesh(merge([tay(1), tay(-1)]), mau(0xf3f1d2, { rough: 0.8, glow: 0.18 })));
  const o1 = (s) => [[0.12, 0.6], [0.8, 0.75], [0.98, 1.5], [0.82, 2.25], [0.12, 2.4]].map(([u, y]) => [s * u, y]);
  b.cut(catMat(mirror(op), [o1(1), o1(-1)], wall(), 0.02), ovulesAt([[0.5, 1.5, 1.3], [-0.5, 1.5, 1.3]], 0.36), mesh(merge([1, -1].map((s) => sweep([[0.02, 1.5, -s * 0.1], [0.02, 1.5, -s * 0.2], [0.02, 1.5, -s * 0.32]], 0.1, 5, 7))), ovuleMat()));
  return mm(b);
}

// ── Nhân sâm — Araliaceae ─────────────────────────────────────────────────
function nhanSam() {
  const b = new Bloom({ tilt: 34 }); b.dir = [0.3, 0.32, 1]; pedicel(b, 0.2, 3, '#8fb060', 0.25);
  const op = [[0.2, 0], [0.72, 0.42], [1.02, 1.05], [1.02, 1.55], [0.86, 1.72]];
  ring(5, 0).forEach((th) => b.add({ part: 'dai', w: 'K', th, r: 0.98, y: 1.52, ang: 30 }, mesh(petal({ L: 0.42, W: 0.5, claw: 0.98, m: 0.1, e: 0.05, er: 0.05, ek: 1, ang: [[0, 34], [1, 18]], cup: 0.2, nu: 10, nv: 10 }), green('#7ea653', '#a4c06a'))));
  const T = { stops: [[0, '#cddb95'], [0.5, '#edf2d0'], [1, '#fafbee']], veins: 3, vein: 'rgba(160,185,100,0.35)' };
  ring(5, 36).forEach((th, i) => b.add({ part: 'canh', w: 'C', th, r: 0.88, y: 1.62, ang: 80 }, mesh(petal({ L: 1.75, W: 1.2, claw: 0.72, m: 0.36, e: 0.16, er: 0.1, ek: 1.2, ang: [[0, 58], [0.5, 88], [1, 112]], cup: 0.24, ph: i, nu: 20, nv: 16 }), tissue({ tex: T, glow: 0.22 }))));
  ring(5, 0).forEach((th) => { const q = stamen({ L: 1.75, ang: [[0, 48], [0.5, 30], [1, 12]], r: 0.055, aL: 0.62 }); b.add({ part: 'nhi', w: 'A', th, r: 0.8, y: 1.68, ang: 30 }, mesh(q.fil, mau(0xf6f7e6, { glow: 0.2 })), mesh(dauNhi(antherGeo(0.62, 0.42), q, 0.08, 24), mau(0xf6efc4, { rough: 0.8, glow: 0.18 }))); });
  const voi = (s) => sweep([[0, 1.95, s * 0.12], [0, 2.4, s * 0.17], [0, 2.95, s * 0.36], [0, 3.25, s * 0.62]], (t) => 0.13 - 0.06 * t, 16, 9);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(lathe(op, 34), green('#7da352', '#a9c472', { coat: 0.2 })), mesh(lathe([[0.88, 1.7], [0.8, 1.8], [0.5, 1.9], [0.22, 1.98], [0, 1.99]], 34), mau(0xdbe58a, { coat: 0.7 })), mesh(merge([voi(1), voi(-1)]), mau(0xe9efc4, { glow: 0.18 })));
  const o1 = (s) => [[0.09, 0.42], [0.5, 0.58], [0.74, 1.05], [0.68, 1.46], [0.09, 1.56]].map(([u, y]) => [s * u, y]);
  b.cut(catMat(mirror([...op, [0.5, 1.88], [0.22, 1.96]]), [o1(1), o1(-1)], wall(), 0.012), ovulesAt([[0.38, 0.98, 1.55], [-0.38, 0.98, 1.55]], 0.2), mesh(merge([1, -1].map((s) => sweep([[0.012, 1.52, -s * 0.18], [0.012, 1.42, -s * 0.3], [0.012, 1.25, -s * 0.37]], 0.045, 8, 6))), ovuleMat()));
  return mm(b);
}

// ── Bán hạ nam (bông mo) — Araceae ────────────────────────────────────────
/** Mo: phần dưới cuộn thành ống, thắt lại ở đỉnh ống; phần trên là phiến rộng. k thu nhỏ, gap: độ hé trước. */
export function moBanHa(k = 1) {
  const ngoai = { stops: [[0, '#8fae5c'], [0.2, '#7f9f55'], [0.6, '#8a8f58'], [1, '#9a7a58']], veins: 11, vein: 'rgba(90,60,60,0.35)', parallel: true }, trong = { stops: [[0, '#c9b38f'], [0.1, '#8a4a55'], [0.2, '#6a1430'], [0.8, '#74152f'], [1, '#5d2a35']], veins: 11, parallel: true, vein: 'rgba(40,4,20,0.4)' };
  const ong = grid(34, 60, (u, v) => { const th = (188 + 372 * v) * RAD, y = 3 * u, r = (0.42 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.06)) + 0.1 * u) * (1 + 0.1 * v); return [r * Math.sin(th) * k, y * k, -r * Math.cos(th) * k]; });
  // phiến: gốc còn ôm nối tiếp ống, giữa mở rộng lõm như lòng thuyền, đầu thon thành đuôi dài hơi xoắn
  const sp = spine(15, [[0, -4], [0.12, 13], [0.45, 23], [0.75, 14], [1, 34]]), RO = keys([[0, 1.95], [0.1, 2.3], [0.22, 3.2], [0.36, 3.7], [0.5, 3.25], [0.64, 2.15], [0.76, 1.05], [0.88, 0.36], [1, 0.03]]), OM = keys([[0, 2.75], [0.1, 1.95], [0.22, 1.35], [0.36, 1.05], [0.6, 0.95], [0.8, 0.8], [1, 0.3]]);
  const phien = grid(luoi(64, 22), luoi(34, 8), (u, v) => { const q = sp(u), w = RO(u), f = OM(u), R = w / f, a = (2 * v - 1) * f, m = Math.abs(1 - 2 * v), mep = m ** 5, x0 = R * Math.sin(a), z0 = R * (1 - Math.cos(a)) - 0.55 * mep * smooth(0.12, 0.3, u) * Math.min(1, w / 2) + 0.1 * mep * w * Math.sin(u * 23 + (v > 0.5 ? 1.8 : 0)), xo = 1.1 * smooth(0.62, 1, u), c = Math.cos(xo), s = Math.sin(xo), x = x0 * c - z0 * s, n = x0 * s + z0 * c; return [(x + 0.5 * smooth(0.6, 1, u)) * k, (2.7 + q.y + n * Math.sin(q.a)) * k, (0.42 + 0.35 - q.r + n * Math.cos(q.a) - 1.15 + 0.0) * k]; });
  if (luoi(100, 1) < 30) return [mesh(ong, mau(0x8aa65a)), mesh(phien, mau(0x7a1733))]; // bản nhẹ trong vườn gộp lưới, không tách được hai mặt mo
  return [twoSided(ong, { tex: { ...trong, stops: [[0, '#d8cba2'], [0.6, '#a86a72'], [1, '#6b1d3c']] }, glow: 0.1 }, { tex: { ...ngoai, stops: [[0, '#9dba6a'], [1, '#86a55a']] }, glow: 0.08 }), twoSided(phien, { tex: trong, glow: 0.1, sheen: 0.7, sheenColor: 0xb06080 }, { tex: ngoai, glow: 0.08 })];
}
/** Trục hoa trên phần cái và phần đực: [phần phụ]. */
const phuBanHa = (k = 1) => lathe([[0.1, 5.05], [0.12, 5.3], [0.3, 5.5], [0.33, 5.9], [0.26, 7.8], [0.17, 10.2], [0.07, 11.9], [0, 12.1]].map(([r, y]) => [r * k, y * k]), 26);
export const trucBanHa = (k = 1) => { // thu gọn cho cảnh cả cây
  const rnd = rng('ban ha nho'), cai = [], num = [], duc = [], soi = [];
  for (let i = 0; i < 44; i++) { const y = 0.14 + 0.78 * i / 44; cai.push(placed(blob(0.09, 0.1, 0.12, [0, 0, 0], 6), i * 137.5, 0.36, y, 1)); num.push(placed(blob(0.05, 0.05, 0.03, [0, 0, 0], 5), i * 137.5, 0.47, y + 0.02)); }
  for (let i = 0; i < 110; i++) duc.push(placed(blob(0.055, 0.05, 0.07, [0, 0, 0], 5), i * 137.5, 0.24, 3.4 + 1.6 * i / 110));
  for (let i = 0; i < 46; i++) { const a = 60 + rnd() * 50; soi.push(placed(sweep([[0, 0, 0], [0, 0.12, -0.3], [0, 0.05 + a * 0.002, -0.62]], (t) => 0.022 * (1.1 - t), 6, 4), i * 137.5, 0.18, 1 + 1.1 * i / 46)); }
  const T = (l) => merge(l).scale(k, k, k);
  return [[T(cai), mau(0xc3cf6a)], [T(num), mau(0x6b2348)], [T(duc), mau(0xe39aa6, { rough: 0.8 })], [T(soi), mau(0xe9dfa0)], [merge([T([sweep([[0, 0, 0], [0, 2.6, 0], [0, 5.3, 0]], (t) => 0.3 - 0.16 * t, 20, 12)])]), mau(0xe8e2b8)], [phuBanHa(k), mau(0x74223f, { coat: 0.5, rough: 0.4 })]];
};
function banHaNam() {
  const b = new Bloom({ tilt: 0 }); b.dir = [0.24, 0.12, 1];
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(sweep([[0, 0.02, 0], [0, -1.4, 0], [0.05, -3, 0]], 0.33, 16, 14), mau(0x8fa95e)));
  b.add({ part: 'mo', w: 'B', ang: 8, th: 0 }, ...moBanHa());
  const Tr = mau(0xe8e2b8), truc = (y0, y1, r0, r1) => mesh(sweep([[0, y0, 0], [0, (y0 + y1) / 2, 0], [0, y1, 0]], (t) => lerp(r0, r1, t), 10, 18), Tr);
  b.add({ part: 'truc', w: 'R', fixed: true }, mesh(sweep([[0, 0, 0], [0, 2.6, 0], [0, 5.2, 0]], (t) => 0.27 - 0.15 * t, 24, 16), Tr));
  // vùng cái: mỗi hoa cái chỉ là một bầu 1 ô với núm hình đĩa không cuống
  const nua = [[], []], num = [[], []]; for (let h = 0; h < 6; h++) for (let i = 0; i < 14; i++) { const th = (i + (h % 2) / 2) * 360 / 14, y = 0.13 + h * 0.135, r = 0.3 - h * 0.012, s = Math.sin(th * RAD) >= -1e-6 && th !== 180 ? 0 : 1; nua[s].push(placed(blob(0.066, 0.068, 0.1, [0, 0, 0], 12), th, r + 0.06, y)); num[s].push(placed(lathe([[0, 0.02], [0.034, 0.018], [0.044, 0], [0, -0.01]], 12).rotateX(-80 * RAD), th, r + 0.155, y + 0.012)); }
  // vùng không sinh sản: nhị lép hình sợi cong ở nửa dưới, nửa trên trần
  const rnd = rng('soi ban ha'), soi = []; for (let i = 0; i < 74; i++) { const y = 1.02 + 1.15 * i / 74, L = 0.75 + rnd() * 0.4, d = rnd() * 0.5 - 0.2; soi.push(placed(sweep([[0, 0, 0], [d * 0.1, 0.2 * L, -0.2 * L], [d * 0.4, 0.42 * L, -0.38 * L], [d * 0.8, 0.5 * L, -0.42 * L], [d * 1.1, 0.4 * L, -0.36 * L]], (t) => 0.024 * (1.1 - 0.8 * t), 12, 6), i * 137.5, 0.2, y)); }
  b.add({ part: 'nhi-lep', w: 'A', n: 74, ang: 0, fused: true, o: 1 }, mesh(merge(soi), mau(0xeadf9c, { glow: 0.16 })), truc(1, 2.3, 0.245, 0.215));
  const duc = [], khe = []; for (let i = 0; i < 260; i++) { const y = 3.42 + 1.6 * i / 260, th = i * 137.508; [-1, 1].forEach((s) => duc.push(placed(blob(0.021, 0.034, 0.05, [s * 0.021, 0, 0], 7), th, 0.2, y))); khe.push(placed(blob(0.008, 0.012, 0.012, [0, 0.022, -0.045], 5), th, 0.2, y)); }
  b.add({ part: 'hoa-duc', w: 'A', n: 260, ang: 0, fused: true }, mesh(merge(duc), mau(0xe6a0a8, { rough: 0.8 })), mesh(merge(khe), mau(0xfaf0c8)), truc(3.38, 5.06, 0.19, 0.16));
  b.add({ part: 'phan-phu', w: 'D', n: 1, ang: 0, fused: true }, mesh(phuBanHa(), tissue({ tex: { stops: [[0, '#8d5560'], [0.12, '#7a2443'], [1, '#5c1733']], veins: 5, vein: 'rgba(30,0,14,0.2)' }, coat: 0.6, rough: 0.35, glow: 0.06 })));
  b.add({ part: 'hoa-cai', w: 'G', n: 84, ang: 0, fused: true }, mesh(merge(nua.flat()), mau(0xc6d06c, { coat: 0.25 })), mesh(merge(num.flat()), mau(0x6d2149, { rough: 0.7 })), truc(0.02, 0.96, 0.285, 0.26));
  // bổ dọc: trục đặc, mỗi bầu một ô, noãn đứng ở đáy ô
  const F = [], ds = [0, 2, 4].map((h) => 0.13 + h * 0.135); [1, -1].forEach((s) => ds.forEach((y, i) => { const c = s * (0.36 - i * 0.024), O = (ru, ry, du = 0) => Array.from({ length: 24 }, (_, j) => { const a = j * Math.PI / 12; return [c + s * du + ru * Math.cos(a), y + ry * Math.sin(a)]; }); F.push(catMat(O(0.1, 0.068), [O(0.066, 0.043, 0.006)], wall(), 0.004)); }));
  b.cut(catMat([[0.285, 0], [0.26, 0.96], [-0.26, 0.96], [-0.285, 0]], [], pith(), 0.002), F, mesh(merge([1, -1].flatMap((s) => ds.map((y, i) => blob(0.02, 0.026, 0.042, [0.005, y, -s * (0.35 - i * 0.024)], 10)))), ovuleMat()));
  return b;
}

// ── Củ mài (hoa cái) — Dioscoreaceae ──────────────────────────────────────
function cuMai() {
  const b = new Bloom({ tilt: 26 }); b.dir = [0.4, 0.3, 1];
  b.add({ part: 'truc', w: 'S', fixed: true }, mesh(sweep([[0, 0.05, 0], [0, -0.35, 0], [0, -0.8, 0.25]], 0.24, 10, 10), mau(0x93ab5c)), mesh(sweep([[-2.2, -0.9, 0.35], [0, -0.8, 0.3], [2.2, -1.1, 0.35]], 0.26, 20, 10), mau(0x93ab5c)));
  b.add({ part: 'la-bac', w: 'B', th: 180, r: 0.25, y: -0.45, ang: 30 }, mesh(petal({ L: 1.5, W: 0.9, claw: 0.9, m: 0.2, e: 0.04, er: 0.04, ek: 1, ang: [[0, 40], [1, 12]], cup: 0.5, nu: 16, nv: 12 }), green('#8aa352', '#b3a870')));
  // bầu dưới dài, ba cạnh nở thành cánh
  const H = 5.2, prof = [[0.24, 0], [0.5, 0.5], [0.72, 2], [0.7, 3.6], [0.5, 4.8], [0.36, H]], goc = (th) => Math.pow(0.5 + 0.5 * Math.cos(3 * th), 2.2);
  const bau = tube({ prof, nu: 40, nv: 120, mod: (t, th, r, y) => [r * (0.72 + 0.85 * goc(th) * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) + 0.1), y] });
  const T = { stops: [[0, '#b9cc7a'], [0.5, '#e0e6b4'], [1, '#efeed0']], veins: 3, vein: 'rgba(130,150,60,0.4)', spots: { n: 26, from: 0.2, to: 0.9, color: 'rgba(120,80,40,0.55)', r: 4 } };
  [60, 180, 300, 0, 120, 240].forEach((th, i) => b.add({ part: i < 3 ? 'bao-ngoai' : 'bao-trong', w: 'P', th, r: i < 3 ? 0.36 : 0.3, y: H + (i < 3 ? 0.02 : 0.08), ang: 42 }, mesh(petal({ L: 1.35, W: i < 3 ? 0.95 : 0.78, claw: 0.85, m: 0.32, e: 0.4, er: 0.3, ek: 1.6, ang: [[0, 58], [0.5, 40], [1, 20]], cup: 0.4, ph: i, nu: 16, nv: 14 }), tissue({ tex: T, glow: 0.14 }))));
  [60, 180, 300, 0, 120, 240].forEach((th) => b.add({ part: 'nhi-lep', w: 'A', th, r: 0.24, y: H + 0.12, ang: 20 }, mesh(merge([sweep([[0, 0, 0], [0, 0.14, -0.05], [0, 0.26, -0.08]], 0.03, 6, 6), blob(0.05, 0.05, 0.05, [0, 0.28, -0.09], 8)]), mau(0xd9cf8a))));
  const voi = [60, 180, 300].map((t) => placed(merge([sweep([[0, 0, 0], [0, 0.35, -0.02], [0, 0.6, -0.12]], 0.08, 10, 8), ...[-1, 1].map((s) => sweep([[0, 0.56, -0.1], [s * 0.1, 0.72, -0.24], [s * 0.2, 0.7, -0.42]], (q) => 0.07 - 0.03 * q, 8, 7))]), t, 0.08, H + 0.05));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(bau, green('#7f9f4c', '#a8c06c', { coat: 0.2 })), mesh(merge(voi), mau(0xeef0cc, { rough: 0.8 })));
  // bổ dọc qua một cánh (phía sau) và một ô (phía trước)
  const sau = (y) => { const k = Math.sin(Math.PI * Math.min(1, 0.06 + y / H * 0.94)); return prof.length && (0.82 + 0.85 * k); }, R0 = (y) => (y < 0.5 ? lerp(0.24, 0.5, y / 0.5) : y < 2 ? lerp(0.5, 0.72, (y - 0.5) / 1.5) : y < 3.6 ? lerp(0.72, 0.7, (y - 2) / 1.6) : y < 4.8 ? lerp(0.7, 0.5, (y - 3.6) / 1.2) : lerp(0.5, 0.36, (y - 4.8) / 0.4)), Y = Array.from({ length: 27 }, (_, i) => i * H / 26);
  b.cut(catMat([...Y.map((y) => [R0(y) * sau(y), y]), ...Y.slice().reverse().map((y) => [-R0(y) * 0.82, y])], [[[-0.1, 0.9], [-0.42, 1.1], [-0.48, 2.4], [-0.4, 4], [-0.1, 4.3]], [[0.1, 0.9], [0.34, 1.1], [0.42, 2.4], [0.34, 4], [0.1, 4.3]]], wall(), 0.012), ovulesAt([[-0.27, 1.9, 1.5], [-0.26, 3.2, 1.5], [0.24, 1.9, 1.5], [0.24, 3.2, 1.5]], 0.17));
  return mm(b);
}

// ── Cau: một hoa cái kèm hai hoa đực ở gốc nhánh — Arecaceae ──────────────
/** Hoa đực: 3 lá đài nhỏ, 3 cánh cứng, 6 nhị, bầu lép. Trả [hình, chất liệu]. */
export const cauDuc = () => {
  const c = petal({ L: 3.1, W: 1.5, claw: 0.75, m: 0.35, e: 0.06, er: 0.05, ek: 1, ang: [[0, 40], [0.5, 30], [1, 24]], cup: 0.35, nu: 18, nv: 14 }), k = petal({ L: 1.1, W: 0.95, claw: 0.95, m: 0.1, e: 0.05, er: 0.05, ek: 1, ang: [[0, 60], [1, 34]], cup: 0.3, nu: 8, nv: 8 });
  const s = stamen({ L: 0.7, ang: 12, r: 0.09, aL: 1.5 }), A = dauNhi(antherGeo(1.5, 0.42), s, 0.55, 4);
  return [[merge(ring(3, 60).map((t) => placed(k, t, 0.35, 0))), mau(0xc9d58a)], [merge(ring(3, 0).map((t) => placed(c, t, 0.32, 0.1))), mau(0xf6f3dc, { glow: 0.22 })], [merge(ring(6, 30).map((t) => placed(s.fil, t, 0.24, 0.16))), mau(0xfafae8)], [merge(ring(6, 30).map((t) => placed(A, t, 0.24, 0.16))), mau(0xf3e4a4, { rough: 0.85 })], [merge(ring(3, 60).map((t) => placed(sweep([[0, 0, 0], [0, 0.5, 0], [0, 0.9, -0.1]], 0.08, 8, 6), t, 0.07, 0.16))), mau(0xdfe5b0)]];
};
function cau() {
  const b = new Bloom({ tilt: 12 }); b.dir = [0.16, 0.24, 1];
  const Tr = mau(0xc9d08a, { rough: 0.7 }); b.add({ part: 'truc', w: 'S', fixed: true }, mesh(sweep([[-13, -1.2, 0.4], [-6, -1.7, 0], [0, -1, 0], [6, -1.9, 0], [13, -1.2, 0.4]], 1.35, 44, 14), Tr), mesh(lathe([[2.6, -1.5], [3.2, -0.7], [3, -0.1], [0, 0.1]], 34), Tr));
  const T1 = { stops: [[0, '#a9bf62'], [0.5, '#c9d58c'], [1, '#e4e5b4']], veins: 13, parallel: true, vein: 'rgba(120,150,60,0.25)' }, T2 = { stops: [[0, '#cdd993'], [0.4, '#eceebf'], [1, '#f8f4d8']], veins: 13, parallel: true, vein: 'rgba(160,170,90,0.25)' };
  // 3 mảnh ngoài lợp nhau, ôm sát; 3 mảnh trong dài hơn
  [60, 180, 300].forEach((th, i) => b.add({ part: 'bao-ngoai', w: 'P', th, r: 0, y: -0.2 - i * 0.05, ang: 4 }, mesh(om([[2.2, 0], [3.3, 1.2], [3.75, 3.2], [3.6, 5.4], [3.1, 7.4]], 74, 1.1, i), tissue({ tex: T1, glow: 0.2, coat: 0.2 }))));
  [0, 120, 240].forEach((th, i) => b.add({ part: 'bao-trong', w: 'P', th, r: 2.05, y: 0, ang: 6 }, mesh(petal({ L: 10.6, W: 6.8, claw: 0.72, m: 0.36, e: 0.14, er: 0.1, ek: 1.2, ang: [[0, 40], [0.25, 12], [0.7, -5], [1, -12]], cup: 0.62, ph: i + 4, nu: 28, nv: 22 }), tissue({ tex: T2, glow: 0.28, coat: 0.15 }))));
  ring(6, 0).forEach((th) => b.add({ part: 'nhi-lep', w: 'A', th, r: 1.85, y: 0.25, ang: 6 }, mesh(petal({ L: 1.5, W: 0.8, claw: 0.9, m: 0.2, e: 0.05, er: 0.05, ek: 1, ang: [[0, 20], [1, 0]], cup: 0.2, nu: 8, nv: 6 }), mau(0xf0ebc2, { glow: 0.18 }))));
  const op = [[1.2, 0.1], [2.1, 1], [2.35, 3], [1.8, 5.4], [1.15, 6.6]], num = ring(3, 60).map((t) => placed(merge([blob(0.62, 1, 0.5, [0, 0.4, 0], 14), petal({ L: 1.6, W: 0.9, claw: 0.9, m: 0.3, e: 0.2, er: 0.1, ang: [[0, 20], [1, 70]], cup: 0.3, nu: 12, nv: 10 })]), t, 0.5, 6.8));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(lathe(op, 40), green('#a3bf5c', '#d5dd98', { coat: 0.3 })), mesh(merge(num), mau(0xe9e6bb, { rough: 0.85 })));
  // hai hoa đực ở hai bên, mỗi hoa gắp ra nguyên cả hoa
  [-9.2, 9.2].forEach((x) => { const h = b.add({ part: 'hoa-duc', w: 'C', th: x < 0 ? 270 : 90, r: 9.2, y: -0.4, ang: 0, fused: true, lay: 0, n: 1 }, cauDuc().map(([g, m]) => mesh(g.scale(1.25, 1.25, 1.25), m))); h.rotateZ(0); });
  // ba ô, chỉ ô phía trước có noãn lớn lên; hai ô kia tiêu giảm
  b.cut(catMat(mirror([[2.6, -1.5], [3.2, -0.7], [3, -0.1], [0, 0.1]]), [], pith(), 0.02), catMat(mirror(op), [[[0.15, 1], [-0.9, 0.95], [-1.65, 1.6], [-1.75, 3], [-1.2, 4.6], [-0.3, 4.9], [0.15, 3.4]], [[0.75, 2], [1.05, 2.3], [1.05, 3.3], [0.75, 3.5], [0.6, 2.7]]], wall(), 0.04), mesh(merge([blob(0.5, 1.25, 0.72, [0.05, 2.45, 0.78], 20), blob(0.1, 0.32, 0.1, [0.05, 2.6, -0.85], 8)]), ovuleMat()));
  return mm(b);
}

// ── Đại mạch: một bông nhỏ — Poaceae ──────────────────────────────────────
/** Núm nhuỵ hình lông chim. */
const longChim = (s, k = 1) => { const P = [[0, 0, 0], [s * 0.06, 0.12, 0.01], [s * 0.16, 0.26, 0.02], [s * 0.3, 0.38, 0.02]].map((p) => p.map((q) => q * k)), c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), out = [sweep(P, (t) => 0.012 * k * (1.1 - 0.7 * t), 16, 6)]; for (let i = 0; i < 90; i++) { const t = 0.15 + 0.85 * i / 90, p = c.getPoint(t), a = i * 2.4, L = 0.1 * k * (0.5 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.75))); out.push(sweep([[p.x, p.y, p.z], [p.x + Math.cos(a) * L * 0.5, p.y + L * 0.3, p.z + Math.sin(a) * L * 0.5], [p.x + Math.cos(a) * L, p.y + L * 0.45, p.z + Math.sin(a) * L]], 0.0028 * k, 3, 3)); } return merge(out); };
function daiMach() {
  const b = new Bloom({ tilt: 0 }); b.dir = [1, 0.62, 0.3];
  b.add({ part: 'truc', w: 'S', fixed: true }, mesh(sweep([[0, 0.02, 0], [0, -0.12, 0], [0, -0.45, -0.08]], (t) => 0.05 + 0.03 * t, 12, 10), mau(0xa9bb68)));
  const la = (a, b2, v = 5) => tissue({ tex: { stops: [[0, a], [1, b2]], veins: v, parallel: true, vein: 'rgba(236,244,196,0.55)' }, glow: 0.08, rough: 0.6 });
  // 2 mày bông: hẹp như dải, đầu kéo thành râu ngắn
  [-1, 1].forEach((s) => b.add({ part: 'may-bong', w: 'B', th: 180 + s * 38, r: 0.12, y: -0.06, ang: 10 }, mesh(merge([petal({ L: 0.55, W: 0.085, claw: 0.85, m: 0.3, e: 0.2, er: 0.1, ek: 1, ang: [[0, 26], [1, 14]], cup: 0.3, nu: 16, nv: 8 }), sweep([[0, 0.5, -0.17], [0, 0.95, -0.27], [0, 1.45, -0.36]], (t) => 0.012 * (1.1 - t), 12, 5)]), la('#8fae5a', '#b4c47a', 3))));
  // mày hoa dưới (có râu dài, ở đây cắt ngắn) và mày hoa trên, mở ra lúc hoa nở
  const duoi = petal({ L: 1.15, W: 0.78, claw: 0.55, m: 0.42, e: 0.1, er: 0.08, ek: 1, ang: [[0, 58], [0.3, 40], [0.75, 24], [1, 16]], cup: 0.5, nu: 32, nv: 24 }), sp = spine(1.15, [[0, 58], [0.3, 40], [0.75, 24], [1, 16]])(1), rau = []; for (let i = 0; i < 14; i++) { const y = sp.y + 0.05 + i * 0.075; rau.push(sweep([[0, y, -sp.r - (y - sp.y) * 0.24], [(i % 2 ? 1 : -1) * 0.02, y + 0.03, -sp.r - (y - sp.y) * 0.24]], 0.003, 2, 3)); }
  b.add({ part: 'may-hoa-duoi', w: 'E', th: 180, r: 0.05, y: 0, ang: 18 }, mesh(duoi, la('#86a852', '#b6c878')), mesh(merge([sweep([[0, sp.y - 0.06, -sp.r + 0.01], [0, sp.y + 0.5, -sp.r - 0.13], [0, sp.y + 1.1, -sp.r - 0.27]], (t) => 0.026 * (1.08 - 0.35 * t), 20, 7), ...rau]), la('#a9bd6a', '#c9cf86', 1)));
  b.add({ part: 'may-hoa-tren', w: 'E', th: 0, r: 0.05, y: 0.02, ang: 5 }, mesh(petal({ L: 1.08, W: 0.55, claw: 0.5, m: 0.45, e: 0.25, er: 0.1, ek: 1.4, notch: 0.05, ang: [[0, 20], [0.3, 6], [1, 2]], cup: 0.7, nu: 28, nv: 20 }), la('#a3bd6c', '#d3dba4', 2)));
  [-1, 1].forEach((s) => b.add({ part: 'may-cuc-nho', w: 'C', th: 180 + s * 42, r: 0.075, y: 0.03, ang: 16 }, mesh(merge([petal({ L: 0.2, W: 0.12, claw: 0.7, m: 0.35, e: 0.1, er: 0.1, ek: 1, ang: [[0, 34], [1, 8]], cup: 0.4, nu: 12, nv: 10 }), blob(0.035, 0.03, 0.025, [0, 0.03, -0.01], 8)]), mau(0xf3f3dc, { glow: 0.25 }))));
  // 3 nhị: chỉ nhị mảnh dài, bao phấn đính lưng treo lủng lẳng
  [[180, 0.92, [[0, 14], [0.5, 34], [1, 96]]], [60, 0.98, [[0, 12], [0.55, 30], [1, 118]]], [300, 0.95, [[0, 14], [0.5, 32], [1, 108]]]].forEach(([th, L, ang], i) => { const q = stamen({ L, ang, r: 0.009, aL: 0.34 }), g = antherGeo(0.34, 0.075); g.rotateX((i - 1) * 0.2).translate(0, q.end.y - 0.05, -q.end.r); b.add({ part: 'nhi', w: 'A', th, r: 0.045, y: 0.06, ang: 40 }, mesh(q.fil, mau(0xf6f6e6, { glow: 0.25 })), mesh(g, mau(0xe8d25c, { rough: 0.85 }))); });
  const op = [[0.03, 0.03], [0.095, 0.09], [0.11, 0.18], [0.08, 0.26], [0.03, 0.29]], ov = lathe(op, 26);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(ov, mau(0xdde6b0)), fuzz(ov, 260, 0.05, 0xffffff, 'dm', (x, y) => y > 0.23), mesh(merge([longChim(1), longChim(-1)]).translate(0, 0.28, 0), mau(0xffffff, { glow: 0.3 })));
  b.cut(catMat(mirror(op), [[[0.02, 0.07], [0.065, 0.11], [0.078, 0.18], [0.05, 0.24], [-0.05, 0.24], [-0.078, 0.18], [-0.065, 0.11], [-0.02, 0.07]]], wall(), 0.002), ovulesAt([[0.012, 0.158, 1.1]], 0.05));
  return b;
}

Object.assign(FLOWERS, { 'long-nao': longNao, 'ha-thu-o': haThuO, 'dau-tam': dauTam, 'ca-phe': caPhe, 'nhan-sam': nhanSam, 'ban-ha-nam': banHaNam, 'cu-mai': cuMai, cau, 'dai-mach': daiMach });
