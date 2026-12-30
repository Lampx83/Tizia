// ─────────────────────────────────────────────────────────────────────────
// Mẫu hoa cây thuốc dựng bằng mã (9 loài nữa ở flowers-2.js), kích thước centimet thật.
//
// Số lượng, kiểu dính, vị trí bầu và kích thước theo mô tả loài/chi trong Flora
// of China (và Flora of North America với dâm bụt); hướng của từng vòng so với
// trục theo "The Families of Flowering Plants" (Watson & Dallwitz). Độ cong của
// cánh, độ gợn mép, sắc độ là phần dựng hình cho giống mẫu tươi.
//
// Mỗi builder trả về một Bloom:
//   organs   các bộ phận GỠ RỜI ĐƯỢC (bộ phận dính liền ra thành MỘT mảnh)
//   section  mặt cắt dọc bầu + noãn, chỉ hiện khi bổ dọc hoa
// Mã vòng (w): E đài phụ · B lá bắc/bao chung · K đài · C tràng · P bao hoa ·
//              A nhị · G nhuỵ · D đĩa mật/tuyến mật · R đế hoa
// ─────────────────────────────────────────────────────────────────────────
import {
  THREE, petal, tube, teeth, lathe, sweep, blob, antherGeo, merge, placed, fuzz, petalTex, tissue, mesh, twoSided,
  stamen, phanCong, cutFace, mirror, oval, spine, rng, lerp, smooth, grid, leafMat, luoi,
} from './botany.js';

const RAD = Math.PI / 180;
export const ring = (n, start = 0) => Array.from({ length: n }, (_, i) => (start + (360 / n) * i) % 360);

export class Bloom {
  constructor({ tilt = 0, stem = 3, view } = {}) {
    this.root = new THREE.Group(); this.section = new THREE.Group(); this.section.visible = false;
    this.root.add(this.section); this.organs = []; this.tilt = tilt; this.stem = stem; this.view = view;
  }
  /** Thêm một bộ phận: đính ở góc th, bán kính r, cao y; ang = độ nghiêng trung bình khi nằm trên hoa. */
  add(d, ...objs) {
    const h = new THREE.Group(), body = new THREE.Group(); h.add(body);
    objs.flat().filter(Boolean).forEach((o) => body.add(o));
    const th = d.th ?? 0, r = d.r ?? 0;
    h.position.set(r * Math.sin(th * RAD), d.y ?? 0, -r * Math.cos(th * RAD));
    h.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -th * RAD);
    h.userData.organ = { part: d.part, w: d.w, th, ang: d.ang ?? 45, fused: !!d.fused, lay: d.lay ?? (d.w === 'C' && d.fused && !d.free ? 42 : d.ang ?? 45), n: d.n ?? 1, fixed: !!d.fixed, free: !!d.free, no: d.no, quay: d.quay, on: d.on, o: d.o ?? 1 };
    if (d.open) { const o = new THREE.Group(); d.open.flat().filter(Boolean).forEach((m) => o.add(m)); o.visible = false; h.add(o); h.userData.open = o; h.userData.body = body; }
    this.root.add(h); this.organs.push(h); return h;
  }
  /** Nhị dính nhau, đính trên ống tràng (on): gắp tràng thì cả bộ nhị ở lại quanh vòi. */
  nhiDinh(on, n, ...objs) { return this.add({ part: 'nhi', w: 'A', fused: true, n, ang: 0, on }, ...objs); }
  /** Một nhị rời đính trên ống tràng: mỗi nhị gắp riêng được. */
  nhiRoi(on, d, ...objs) { return this.add({ part: 'nhi', w: 'A', n: 1, ang: 0, on, ...d }, ...objs); }
  cut(...m) { m.flat().forEach((k) => this.section.add(k)); }
}

const GREEN = '#7ea653';
const greenTex = (a = '#5f8f3c', b = '#8fb860') => ({ stops: [[0, a], [1, b]], veins: 5, vein: 'rgba(230,245,190,0.35)' });
export const green = (a, b, o = {}) => tissue({ tex: greenTex(a, b), sheen: 0.25, glow: 0.05, ...o });
export const wall = () => tissue({ color: 0xdcebb0, rough: 0.8, bump: 0.3, glow: 0.22, sheen: 0 });
export const pith = () => tissue({ color: 0xeef3d2, rough: 0.85, bump: 0.3, glow: 0.22, sheen: 0 });
export const ovuleMat = () => tissue({ color: 0xfffbe6, rough: 0.35, coat: 0.5, glow: 0.3 });
export const pedicel = (b, r, len, col = '#6f9a45', bend = 0.25) =>
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(sweep([[0, 0, 0], [0, -len * 0.4, 0], [0, -len * 0.75, bend * 0.4], [0, -len, bend]], (t) => r * (1.15 - 0.2 * t), 16, 12), tissue({ color: col, glow: 0.05 })));
export const ovulesAt = (list, r, mat = ovuleMat()) => mesh(merge(list.map(([u, y, k = 1]) => blob(r * 0.8, r * 1.15 * k, r, [0.001, y, -u], 10))), mat);

// ── 1. Dâm bụt — Malvaceae ────────────────────────────────────────────────
function damBut() {
  const b = new Bloom({ tilt: 60, stem: 3 }); b.dir = [-0.6, 0.14, 1]; pedicel(b, 0.14, 3);
  const deHoa = [[0.0, -0.12], [0.2, -0.08], [0.42, 0.06], [0.4, 0.14], [0.0, 0.16]]; b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(lathe(deHoa), tissue({ color: 0x6f9a45 }))); b.cut(cutFace(mirror(deHoa), [], pith(), 0.001));
  const g1 = green('#4d7f35', '#79aa4c');
  ring(7, 12).forEach((th) => b.add({ part: 'dai-phu', w: 'E', th, r: 0.36, y: 0.02, ang: 40 }, mesh(petal({ L: 1.2, W: 0.22, claw: 0.7, m: 0.3, e: 0.35, er: 0.4, ek: 1, ang: [[0, 62], [1, 26]], cup: 0.2 }), g1)));
  const kal = tube({ prof: [[0.3, 0.02], [0.62, 0.3], [0.8, 1.1], [1.05, 1.8], [1.5, 2.35]], edge: teeth(5, 0.46, 1.15), nv: 100, nu: 34 });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, green('#5b8d3b', '#9cc268')), fuzz(kal, 700, -0.05, 0xe9f2c4, 'k1'));
  const tex = { stops: [[0, '#2a0208'], [0.17, '#5a0410'], [0.3, '#a80a1a'], [0.44, '#d40d1f'], [0.85, '#df1221'], [0.97, '#e41c29'], [1, '#d01522']], veins: 5, vw: 2, vein: 'rgba(255,150,185,0.55)', fade: 0.1, spread: 0.74, crepe: 1,
    halo: [{ from: 0.2, to: 0.66, color: 'rgba(240,120,190,0.36)' }, { from: 0.02, to: 0.5, color: 'rgba(70,0,12,0.34)', w: 7 }] };
  ring(5, 36).forEach((th, i) => { const k = [0, 7, -5, 4, -6][i]; b.add({ part: 'canh', w: 'C', th, r: 0.3, y: 0.18, ang: 55 },
    mesh(petal({ L: 7.3, W: 6, claw: 0.2, m: 0.7, e: 0.74, er: 0.25, ek: 2.2, ang: [[0, 8], [0.2, 24], [0.46, 64 + k], [0.75, 82 + k], [1, 100 + 2 * k]], twist: 0.17, skew: 0.12, cup: -0.02, ruf: 0.36, rn: 2.4, ph: i * 1.7 + 1, crisp: 0.026, wave: 0.045, pleat: 0.004, pn: 7, nu: 60, nv: 50 }), tissue({ tex, bump: 1.8, glow: 0.16, rough: 0.55, sheen: 0.25, sheenColor: 0xff5a5a }))); });
  // ống nhị: toàn bộ chỉ nhị dính thành một ống bao quanh vòi nhuỵ; cả cột hơi cong lên
  const cong = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = Math.max(0, p.getY(i) - 1); p.setZ(i, p.getZ(i) - 0.011 * y * y); } g.computeVertexNormals(); return g; };
  const colTube = cong(lathe([[0.44, 0.1], [0.46, 0.55], [0.36, 1.05], [0.21, 1.6], [0.175, 3], [0.15, 6], [0.12, 8.3]], 24));
  const rnd = rng('hib'), fil = [], ant = [], N = 82;
  for (let i = 0; i < N; i++) { // chỉ nhị mảnh, bao phấn một ô hình thận phủ đầy hạt phấn
    const y = lerp(4.4, 8.2, Math.pow(i / (N - 1), 0.85)), th = i * 137.5 + rnd() * 20, L = 0.62 + rnd() * 0.42, s = stamen({ L, ang: [[0, 70 + rnd() * 20], [1, 34 + rnd() * 30]], r: 0.02, aL: 0.1, aW: 0.1, pose: 60, dy: 0 }), E = s.end, k = [];
    k.push(blob(0.095, 0.075, 0.08, [0, E.y, -E.r], 8));
    for (let j = 0; j < 9; j++) { const u = rnd() * 6.28, q = Math.acos(rnd() * 2 - 1), R = 0.085; k.push(blob(0.034, 0.034, 0.034, [Math.sin(q) * Math.cos(u) * R * 1.15, E.y + Math.cos(q) * R * 0.95, -E.r + Math.sin(q) * Math.sin(u) * R], 5)); }
    fil.push(placed(s.fil, th, 0.13, y)); ant.push(placed(merge(k), th, 0.13, y));
  }
  const cot = { stops: [[0, '#8a0818'], [0.12, '#b80f20'], [0.35, '#de1c2a'], [1, '#ec3a40']], veins: 7, vein: 'rgba(255,140,140,0.16)', parallel: true };
  b.add({ part: 'nhi', w: 'A', fused: true, n: 74, ang: 0 }, mesh(colTube, tissue({ tex: cot, glow: 0.3, rough: 0.45 })), mesh(cong(merge(fil)), tissue({ color: 0xec4a4c, glow: 0.25 })), mesh(cong(merge(ant)), tissue({ color: 0xffb70c, rough: 0.8, glow: 0.24 })));
  const op = [[0.02, 0.08], [0.3, 0.16], [0.36, 0.5], [0.26, 0.95], [0.08, 1.2]];
  const ov = lathe(op), arms = [], st = [];
  ring(5, 0).forEach((th, i) => { const a = spine(0.78, [[0, 6], [0.5, 26 + i * 3], [1, 52]]), p = [0, 0.35, 0.7, 1].map((t) => { const q = a(t); return [0, q.y, -q.r]; }); arms.push(placed(sweep(p, 0.036, 12, 7), th, 0, 8.4)); st.push(placed(blob(0.135, 0.11, 0.135, [0, a(1).y + 0.05, -a(1).r], 16), th, 0, 8.4)); });
  const nuom = cong(merge(st));
  b.add({ part: 'nhuy', w: 'G', n: 5, ang: 0, fused: true }, mesh(ov, tissue({ color: 0xbcd487 })), mesh(cong(merge([sweep([[0, 1.15, 0], [0, 4.5, 0], [0, 8.45, 0]], 0.055, 30, 8), ...arms])), tissue({ color: 0xe8323a, glow: 0.25 })), mesh(nuom, tissue({ color: 0xc00a1e, glow: 0.2, rough: 0.9, sheen: 1, sheenColor: 0xff7a86 })), fuzz(nuom, 900, 0.045, 0xd23a50, 'num'), fuzz(ov, 220, 0.05, 0xffffff, 'h2'));
  b.cut(cutFace(mirror(op), [[[0.05, 0.26], [0.27, 0.3], [0.29, 0.55], [0.2, 0.86], [0.05, 0.92]]], wall(), 0.002), ovulesAt([[0.12, 0.36], [0.12, 0.5], [0.12, 0.64], [0.12, 0.78]], 0.055));
  return b;
}

// ── 2. Dừa cạn — Apocynaceae ──────────────────────────────────────────────
function duaCan() {
  const b = new Bloom({ tilt: 48, stem: 1 }); pedicel(b, 0.055, 0.9, '#86ab58', 0.1);
  ring(5, 0).forEach((th) => b.add({ part: 'dai', w: 'K', th, r: 0.1, y: 0, ang: 14 }, mesh(petal({ L: 0.46, W: 0.085, claw: 0.9, m: 0.2, e: 0.2, er: 0.3, ek: 1, ang: [[0, 28], [0.3, 6], [1, 16]], nu: 12, nv: 6 }), green())));
  const prof = [[0.09, 0.02], [0.095, 0.6], [0.1, 1.7], [0.17, 2.12], [0.175, 2.38], [0.1, 2.68], [0.115, 2.74]];
  const tex = { stops: [[0, '#8e0b36'], [0.1, '#b51a56'], [0.2, '#e46aa8'], [0.6, '#ee8cc0'], [1, '#f3a4cd']], veins: 9, vein: 'rgba(190,40,120,0.22)' };
  const lobe = petal({ L: 1.8, W: 1.5, claw: 0.14, m: 0.8, e: 0.84, er: 0.2, ek: 2.6, notch: -0.04, ang: [[0, 40], [0.1, 86], [1, 95]], twist: 0.09, skew: 0.3, cup: 0.02, ruf: 0.05, nu: 26, nv: 20 });
  const parts = (from, to) => {
    const lobes = ring(5, 36).filter((t) => t > from - 1 && t < to + 1);
    return [mesh(tube({ prof, from, to, nu: 44, nv: 40 }), tissue({ tex: { stops: [[0, '#d9e2b0'], [0.4, '#e7a9c6'], [0.9, '#d4558f'], [1, '#a5164a']], veins: 5, vein: 'rgba(160,30,90,0.2)' } })),
      mesh(merge(lobes.map((t) => placed(lobe, t, 0.095, 2.72))), tissue({ tex, glow: 0.16, sheen: 0.7, sheenColor: 0xffb0dd }))];
  };
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: parts(38, 322) }, parts(0, 360));
  const s = stamen({ L: 0.05, ang: 0, r: 0.012, aL: 0.26, aW: 0.075, dy: 0.55 });
  ring(5, 0).forEach((th) => b.nhiRoi('canh', { th, r: 0.135, y: 2.12 }, mesh(merge([s.fil, s.an]), tissue({ color: 0xf6e08a }))));
  const ov = (s) => blob(0.05, 0.17, 0.045, [0, 0.19, s * 0.047], 14);
  const st = [sweep([[0, 0.33, 0], [0, 1.2, 0], [0, 2.02, 0]], 0.014, 16, 6)];
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(merge([ov(-1), ov(1)]), tissue({ color: 0xa9c96b, coat: 0.2 })), mesh(merge(st), tissue({ color: 0xf0f3cf })), mesh(merge([lathe([[0.012, 2.0], [0.05, 2.03], [0.055, 2.1], [0.03, 2.16], [0.012, 2.2]], 18)]), tissue({ color: 0xd9e8a0, coat: 0.4 })));
  [90, 270].forEach((th) => b.add({ part: 'dia', w: 'D', th, r: 0.066, y: 0.02, ang: 4 }, mesh(petal({ L: 0.42, W: 0.07, claw: 0.9, m: 0.3, e: 0.6, er: 0.3, ang: 2, nu: 8, nv: 6 }), tissue({ color: 0xe8d35a, coat: 0.4 }))));
  const f = (s) => cutFace(oval(s * 0.047, 0.19, 0.044, 0.165), [oval(s * 0.047, 0.19, 0.027, 0.13)], wall(), 0.002);
  b.cut(f(1), f(-1), ovulesAt([0.1, 0.15, 0.2, 0.25].flatMap((y) => [[0.036, y], [-0.036, y]]), 0.016));
  return b;
}

// ── 3. Cà độc dược — Solanaceae ───────────────────────────────────────────
function caDocDuoc() {
  const b = new Bloom({ tilt: 40, stem: 2 }); pedicel(b, 0.24, 1.2, '#5b4a63', 0.1);
  const kal = tube({ prof: [[0.35, 0], [0.85, 0.5], [0.95, 2.6], [0.92, 5], [1.05, 6.6]], edge: teeth(5, 0.16, 1.1), nv: 90, mod: (t, th, r, y) => [r * (1 + 0.05 * Math.cos(5 * th)), y] });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, green('#6f9550', '#93b56a')));
  const prof = [[0.34, 0.15], [0.4, 3], [0.55, 6.5], [0.95, 9.5], [1.75, 12.0], [3.0, 13.9], [4.5, 14.7], [5.6, 14.6]];
  const wave = (th) => { const x = (((th / RAD) / 72) % 1 + 1) % 1; return Math.abs(x < 0.5 ? x : 1 - x) * 2; };
  const parts = (from, to) => {
    const cor = tube({ prof, from, to, nu: 56, nv: 130, edge: (th) => 1 - 0.17 * Math.pow(wave(th), 0.4), mod: (t, th, r, y) => { const k = smooth(0.35, 0.95, t), c = Math.cos(10 * th); return [r * (1 + 0.06 * k * c), y + 0.16 * k * c + 0.5 * smooth(0.93, 1, t) * Math.pow(1 - wave(th), 6)]; } });
    return [mesh(cor, tissue({ tex: { stops: [[0, '#cfe0a4'], [0.35, '#eef2d9'], [0.7, '#fbfbf4'], [1, '#f1f1ea']], veins: 15, vein: 'rgba(150,170,110,0.22)' }, glow: 0.16, sheen: 0.5 }))];
  };
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: parts(46, 314) }, parts(0, 360));
  const s = stamen({ L: 6.4, ang: [[0, 0], [1, 1]], r: 0.045, aL: 1.15, aW: 0.24, dy: 0.45 }), at = ring(5, 36), chan = sweep([[0, -4.3, 0.06], [0, -2, 0.03], [0, 0.05, 0]], (t) => 0.026 + 0.019 * t, 16, 7);
  at.forEach((th) => b.nhiRoi('canh', { th, r: 0.4, y: 5.6 }, mesh(merge([s.fil, chan]), tissue({ color: 0xf3f3da })), mesh(s.an.clone(), tissue({ color: 0xf0e6b0, rough: 0.85 }))));
  const op = [[0.05, 0.05], [0.36, 0.18], [0.42, 0.55], [0.28, 1.05], [0.06, 1.35]], ov = lathe(op, 32), rnd = rng('dat'), bumps = [];
  for (let i = 0; i < 90; i++) { const y = 0.2 + rnd() * 0.95, r = lerp(0.42, 0.22, smooth(0.5, 1.2, y)); bumps.push(placed(blob(0.03, 0.03, 0.055, [0, 0, 0], 6), rnd() * 360, r, y)); }
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(merge([ov, ...bumps]), tissue({ color: 0x9fc06a })), mesh(sweep([[0, 1.25, 0], [0, 6, 0], [0, 12.4, 0]], (t) => 0.05 + 0.02 * t, 24, 8), tissue({ color: 0xeef0cc })), mesh(merge([blob(0.09, 0.3, 0.15, [0, 12.6, -0.09], 14), blob(0.09, 0.3, 0.15, [0, 12.6, 0.09], 14)]), tissue({ color: 0xc9d98a, rough: 0.9 })));
  const hole = (s) => [[s * 0.07, 0.24], [s * 0.3, 0.3], [s * 0.34, 0.58], [s * 0.2, 0.98], [s * 0.07, 1.08]];
  b.cut(cutFace(mirror(op), [hole(1), hole(-1)], wall(), 0.002), [1, -1].map((s) => cutFace(oval(s * 0.13, 0.62, 0.075, 0.3), [], pith(), 0.004)), ovulesAt([1, -1].flatMap((s) => [0.38, 0.5, 0.62, 0.74, 0.86].map((y) => [s * 0.225, y])), 0.045));
  return b;
}

// ── 4. Đậu ván trắng — Fabaceae (Faboideae) ───────────────────────────────
function dauVan() {
  const b = new Bloom({ tilt: 72, stem: 0.5 }); pedicel(b, 0.05, 0.45, '#8bb063', 0.05);
  const bump = (d, c, w) => Math.exp(-(((((d - c + 540) % 360) - 180) / w) ** 2));
  const kal = tube({ prof: [[0.08, 0], [0.24, 0.07], [0.28, 0.3], [0.32, 0.62]], nv: 110, edge: (th) => { const d = (th / RAD + 360) % 360; return 0.56 + 0.3 * Math.min(1, bump(d, 0, 48) * 1.15) + 0.42 * (bump(d, 108, 15) + bump(d, 252, 15) + bump(d, 180, 15)); } });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, green('#7fa858', '#a7c97c')), fuzz(kal, 220, -0.025, 0xf5f7dc, 'kd'));
  const white = { stops: [[0, '#dbe6a6'], [0.16, '#f3f5dc'], [0.4, '#fdfdf8'], [1, '#fffffc']], veins: 9, vein: 'rgba(172,184,128,0.2)', fade: 0.2 }, W = (o = {}) => tissue({ tex: white, glow: 0.5, trans: 0.75, sheen: 0.3, ...o });
  // cánh cờ: tròn rộng, lật ngược, gập nhẹ theo gân giữa thành hai thuỳ; gốc có 2 chai nhỏ
  b.add({ part: 'canh-co', w: 'C', th: 0, r: 0.15, y: 0.16, ang: 60 }, mesh(petal({ L: 1.5, W: 1.72, claw: 0.2, m: 0.5, e: 0.86, er: 0.2, ek: 2.4, notch: 0.13, ang: [[0, 0], [0.22, 8], [0.4, 78], [0.7, 98], [1, 122]], cup: -0.16, fold: 0.26, ruf: 0.03, rn: 2, wave: 0.02, nu: 38, nv: 30 }), W()), mesh(merge([-1, 1].map((d) => blob(0.042, 0.075, 0.03, [d * 0.07, 0.43, -0.075], 10))), tissue({ color: 0xe6edb4, glow: 0.25 })));
  // cánh bên: phiến trứng rộng, trũng lòng, rủ về phía trước và ôm lấy cánh thìa
  [90, 270].forEach((th, i) => { const g = petal({ L: 1.32, W: 1.0, claw: 0.13, m: 0.6, e: 0.8, er: 0.3, ek: 2.2, ang: [[0, 4], [0.28, 24], [0.6, 30], [1, 2]], cup: 0.42, ruf: 0.02, rn: 2, ph: i, wave: 0.02, nu: 30, nv: 22 }), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const y = Math.max(0, a.getY(k)); a.setX(k, a.getX(k) + (i ? -1 : 1) * 0.34 * y * y); } g.computeVertexNormals(); b.add({ part: 'canh-ben', w: 'C', th, r: 0.14, y: 0.16, ang: 30 }, mesh(g, W())); });
  // lòng thuyền: đường trục cong vuông góc về phía sau
  const path = spine(1.42, [[0, -10], [0.42, -20], [0.6, 58], [1, 84]]);
  const along = (s, u, x) => { const p = path(s), c = Math.cos(p.a), n = Math.sin(p.a); return [x, p.y + 0.14 - n * u, -(p.r + c * u)]; };
  const keel = grid(44, 24, (s, q) => { const f = (q * 2 - 1) * (132 + 40 * smooth(0.35, 0.7, s)) * RAD, h = 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.86)), 0.6), wd = h * 0.62; return along(s, -Math.cos(f) * h, Math.sin(f) * wd); });
  b.add({ part: 'canh-thia', w: 'C', th: 0, n: 2, fused: true, free: true, ang: 30 }, mesh(keel, tissue({ tex: { ...white, stops: [[0, '#e4ecc0'], [1, '#fbfdf0']] }, glow: 0.42 })));
  const sheath = grid(26, 26, (s, q) => { const f = (q * 2 - 1) * 158 * RAD, r = 0.085 - 0.02 * s; return along(s * 0.6 + 0.02, -Math.cos(f) * r, Math.sin(f) * r); });
  const tip = (k) => { const f = (k - 4) * 34 * RAD, len = k % 2 ? 0.86 : 0.91, pts = [0.6, 0.7, 0.79, len].map((s, i) => along(s, -Math.cos(f) * 0.055, Math.sin(f) * 0.04)); const e = along(len, -Math.cos(f) * 0.055, Math.sin(f) * 0.04); const a = antherGeo(0.085, 0.036); a.rotateX(-path(len).a); a.translate(...e); return [sweep(pts, 0.011, 10, 5), a]; };
  const t9 = Array.from({ length: 9 }, (_, i) => tip(i));
  b.add({ part: 'nhi-bo', w: 'A', n: 9, fused: true, ang: 30 }, mesh(merge([sheath, ...t9.map((t) => t[0])]), tissue({ color: 0xf4f5de, glow: 0.15 })), mesh(merge(t9.map((t) => t[1])), tissue({ color: 0xe9bf3f, rough: 0.9 })));
  const a10 = antherGeo(0.085, 0.036); a10.rotateX(-path(0.9).a); a10.translate(...along(0.9, 0.06, 0));
  b.add({ part: 'nhi-roi', w: 'A', th: 0, n: 1, ang: 30 }, mesh(sweep([0.02, 0.2, 0.4, 0.6, 0.76, 0.9].map((s) => along(s, s > 0.55 ? 0.062 : 0.095, 0)), 0.013, 20, 6), tissue({ color: 0xf8f8e6, glow: 0.15 })), mesh(a10, tissue({ color: 0xe9bf3f, rough: 0.9 })));
  const ovp = [0.03, 0.15, 0.3, 0.46, 0.58].map((s) => along(s, 0, 0)), ovg = sweep(ovp, (t) => 0.05 * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.8)), 0.6), 18, 12);
  const sty = sweep([0.57, 0.66, 0.76, 0.86, 0.94].map((s) => along(s, 0, 0)), (t) => 0.018 + 0.008 * t, 18, 8);
  b.add({ part: 'nhuy', w: 'G', n: 1, fused: true, ang: 30 }, mesh(ovg, tissue({ color: 0x9cc463 })), mesh(merge([sty, blob(0.03, 0.03, 0.03, along(0.95, 0, 0), 10)]), tissue({ color: 0xdfeaa6 })), fuzz(sty, 60, 0.05, 0xffffff, 'beard', (x, y, z) => -z > 0.35));
  const P = (s, u) => { const q = along(s, u, 0); return [-q[2], q[1]]; }, S = [0.05, 0.13, 0.22, 0.31, 0.4, 0.49, 0.56];
  const band = (h) => [...S.map((s, i) => P(s, h * (i === 0 || i === 6 ? 0.55 : 1))), ...S.slice().reverse().map((s, i) => P(s, -h * (i === 0 || i === 6 ? 0.55 : 1)))];
  b.cut(cutFace(band(0.047), [band(0.03)], wall(), 0.002), ovulesAt([0.13, 0.22, 0.31, 0.4, 0.49].map((s) => P(s, 0.012)), 0.017));
  return b;
}

// ── 5. Cải canh — Brassicaceae ────────────────────────────────────────────
function caiCanh() {
  const b = new Bloom({ tilt: 38, stem: 0.7 }); pedicel(b, 0.04, 0.7, '#8db557', 0.08);
  const kt = green('#93b24a', '#c6cf62');
  [[0, 0.075], [180, 0.075], [90, 0.09], [270, 0.09]].forEach(([th, r]) => b.add({ part: th % 180 ? 'dai-ben' : 'dai-giua', w: 'K', th, r, y: 0, ang: 40 }, mesh(petal({ L: 0.55, W: 0.17, claw: 0.8, m: 0.4, e: 0.6, er: 0.3, ek: 1.8, ang: [[0, 30], [1, 52]], cup: 0.5, nu: 14, nv: 8 }), kt)));
  const yel = { stops: [[0, '#c9cf60'], [0.4, '#eec40c'], [1, '#f9d516']], veins: 9, vein: 'rgba(190,140,0,0.28)' };
  ring(4, 45).forEach((th) => b.add({ part: 'canh', w: 'C', th, r: 0.06, y: 0.02, ang: 48 }, mesh(petal({ L: 1.08, W: 0.72, claw: 0.17, m: 0.74, e: 0.8, er: 0.26, ek: 2.3, notch: 0.03, wp: 2.3, ang: [[0, 8], [0.36, 12], [0.54, 82], [1, 90]], cup: 0.05, ruf: 0.015, nu: 30, nv: 18 }), tissue({ tex: yel, glow: 0.2 }))));
  const an = () => tissue({ color: 0xf0c419, rough: 0.9 }), fl = () => tissue({ color: 0xe4e78c });
  const L = stamen({ L: 0.62, ang: [[0, 5], [1, 13]], r: 0.017, aL: 0.18, aW: 0.075, pose: 12 }), Sh = stamen({ L: 0.42, ang: [[0, 40], [0.4, 26], [1, 6]], r: 0.017, aL: 0.18, aW: 0.075, pose: 12 });
  [28, 332, 152, 208].forEach((th) => b.add({ part: 'nhi-dai', w: 'A', th, r: 0.052, y: 0.02, ang: 9 }, mesh(L.fil, fl()), mesh(L.an, an())));
  [90, 270].forEach((th) => b.add({ part: 'nhi-ngan', w: 'A', th, r: 0.06, y: 0.01, ang: 22 }, mesh(Sh.fil, fl()), mesh(Sh.an, an())));
  const op = [[0.012, 0.0], [0.043, 0.03], [0.05, 0.25], [0.046, 0.46], [0.022, 0.54], [0.02, 0.6]];
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(lathe(op, 24), tissue({ color: 0xa7cb5a })), mesh(blob(0.04, 0.026, 0.04, [0, 0.615, 0], 14), tissue({ color: 0xdbe58a, rough: 0.95 })));
  ring(4, 0).forEach((th) => b.add({ part: 'tuyen-mat', w: 'D', th, r: th % 180 ? 0.05 : 0.07, y: 0.005, fixed: true }, mesh(blob(0.022, 0.018, 0.016), tissue({ color: 0x5f9a3c, coat: 0.7 }))));
  b.cut(cutFace(mirror(op), [oval(0, 0.25, 0.031, 0.2)], wall(), 0.002), cutFace(oval(0, 0.25, 0.031, 0.2), [], tissue({ color: 0xffffff, opacity: 0.55, glow: 0.3 }), 0.001), ovulesAt([0.11, 0.16, 0.21, 0.26, 0.31, 0.36, 0.4].flatMap((y) => [[0.021, y], [-0.021, y + 0.015]]), 0.0105));
  return b;
}

// ── 6. Ích mẫu — Lamiaceae ────────────────────────────────────────────────
function ichMau() {
  const b = new Bloom({ tilt: 66, stem: 0.2 });
  const kal = tube({ prof: [[0.06, 0], [0.14, 0.05], [0.17, 0.28], [0.21, 0.5], [0.3, 0.78]], nv: 100, nu: 30, edge: (th) => { const x = (((th / RAD) / 72) % 1 + 1) % 1, d = Math.abs(x < 0.5 ? x : 1 - x) * 2; return 1 - 0.36 * Math.pow(d, 0.42); }, mod: (t, th, r, y) => [r * (1 + 0.025 * Math.cos(5 * th)), y] });
  b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0 }, mesh(kal, tissue({ tex: { stops: [[0, '#7f9c55'], [0.55, '#8a8f5c'], [0.8, '#7a5560'], [1, '#5e3646']], veins: 5, vein: 'rgba(60,30,40,0.35)' }, glow: 0.06 })), fuzz(kal, 260, -0.022, 0xf4f6de, 'ki'));
  const pk = { stops: [[0, '#f6e6ef'], [0.4, '#efc3dd'], [1, '#e39cc9']], veins: 5, vein: 'rgba(170,50,130,0.16)' };
  const moi = { stops: [[0, '#fbeef5'], [0.45, '#f3cfe3'], [0.72, '#dc6fb4'], [1, '#c23c97']], veins: 9, parallel: true, vw: 2.6, vein: 'rgba(168,18,112,0.5)', fade: 0.75 };
  const prof = [[0.045, 0.03], [0.05, 0.25], [0.07, 0.45], [0.115, 0.62]];
  const hood = petal({ L: 0.76, W: 0.52, claw: 0.4, m: 0.58, e: 0.72, er: 0.36, ek: 2.2, ang: [[0, 26], [0.3, 20], [0.7, 0], [1, -44]], cup: 0.7, nu: 24, nv: 18 });
  const mid = petal({ L: 0.62, W: 0.44, claw: 0.42, m: 0.76, e: 0.9, er: 0.12, ek: 2.4, notch: 0.13, ruf: 0.02, ang: [[0, 30], [0.35, 72], [1, 118]], cup: -0.12, nu: 20, nv: 18 });
  const lat = petal({ L: 0.4, W: 0.24, claw: 0.55, m: 0.55, e: 0.7, er: 0.35, ek: 2, ang: [[0, 24], [1, 62]], nu: 14, nv: 10 });
  const S = (y1, reach, sx) => { // chỉ nhị đi từ ống tràng rồi ngả về phía môi trên
    const pts = [[sx * 0.036, 0.06, 0.02], [sx * 0.042, 0.24, 0.022], [sx * 0.06, 0.42, 0.03], [sx * 0.06, 0.66, 0.0], [sx * 0.055, 0.86, -0.09], [sx * 0.05, y1, -reach]];
    const a = antherGeo(0.07, 0.06); a.rotateZ(sx * 0.5); a.rotateX(-0.5); a.translate(...pts[5]); return [sweep(pts, 0.0095, 20, 6), a];
  };
  const parts = (from, to) => {
    const lp = [placed(lat, 112, 0.095, 0.6), placed(lat, 248, 0.095, 0.6)];
    const low = tissue({ tex: moi, glow: 0.16 });
    return [mesh(tube({ prof, from, to, nv: 40 }), tissue({ tex: { stops: [[0, '#fbf2f6'], [1, '#eaa9d0']], veins: 5, vein: 'rgba(130,20,95,0.15)' } })), mesh(placed(hood, 0, 0.09, 0.6), tissue({ tex: pk, glow: 0.34, trans: 0.7, sheen: 0.9 })), fuzz(placed(hood, 0, 0.09, 0.6), 1100, -0.075, 0xffffff, 'hd'),
      mesh(placed(mid, 180, 0.09, 0.6), low), mesh(merge(lp), low)];
  };
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: parts(215, 505) }, parts(0, 360));
  const st = [S(1.12, 0.17, 1), S(1.12, 0.17, -1), S(0.99, 0.15, 1.7), S(0.99, 0.15, -1.7)];
  st.forEach(([chi, bao]) => b.nhiRoi('canh', {}, mesh(chi, tissue({ color: 0xf6dcea })), mesh(bao, tissue({ color: 0x8d5a86, rough: 0.8 }))));
  const lobe = merge(ring(4, 45).map((th) => placed(blob(0.034, 0.05, 0.034, [0, 0.055, 0], 12), th, 0.036, 0)));
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(lobe, tissue({ color: 0x9cc25e, coat: 0.2 })), mesh(merge([sweep([[0, 0.02, 0], [0, 0.45, 0], [0, 0.8, -0.07], [0, 1.1, -0.19]], 0.008, 20, 6), sweep([[0, 1.095, -0.188], [0, 1.14, -0.185], [0, 1.18, -0.16]], 0.006, 6, 5), sweep([[0, 1.095, -0.188], [0, 1.13, -0.21], [0, 1.16, -0.23]], 0.006, 6, 5)]), tissue({ color: 0xf2d8e8 })));
  b.add({ part: 'dia', w: 'D', fixed: true }, mesh(lathe([[0.0, -0.005], [0.07, 0.0], [0.072, 0.014], [0.0, 0.022]], 24), tissue({ color: 0xd7dc7c, coat: 0.6 })));
  b.cut([1, -1].map((s) => cutFace(oval(s * 0.026, 0.055, 0.03, 0.048), [oval(s * 0.026, 0.055, 0.02, 0.036)], wall(), 0.012)), mesh(merge([1, -1].map((s) => blob(0.014, 0.026, 0.014, [0.012, 0.048, -s * 0.026], 10))), ovuleMat()));
  return b;
}

// ── 7. Bách hợp — Liliaceae ───────────────────────────────────────────────
/** Hoa chi Lilium. Chỉ nhị, bao phấn phủ phấn, vòi, núm dựng theo ảnh mẫu mổ thật. */
function hoaLy({ T, wO, wN, L, inT, outN, outO, r = 0.3, nhi, voi, songNhi }) {
  const b = new Bloom({ tilt: 60, stem: 3 }); pedicel(b, 0.2, 3, '#5f7f3d', 0.4);
  ring(3, 0).forEach((th, i) => b.add({ part: 'bao-trong', w: 'P', th, r, y: 0.05, ang: 22 }, twoSided(T(L, wN, i), { tex: inT, glow: 0.18 }, { tex: outN, glow: 0.12 })));
  ring(3, 60).forEach((th, i) => b.add({ part: 'bao-ngoai', w: 'P', th, r: r + 0.06, y: 0, ang: 22 }, twoSided(T(L, wO, i + 3), { tex: inT, glow: 0.18 }, { tex: outO, glow: 0.12 })));
  // bao phấn đính lưng, lắc lư: cái đã phủ kín phấn, cái còn thấy vỏ
  ring(6, 0).forEach((th, i) => { const d = [0, 5, -4, 3, -3, 4][i], s = stamen({ L: nhi, ang: [[0, 3], [0.45, 5 + songNhi], [0.8, 12 + d + songNhi], [1, 24 + d]], r: 0.075, aL: 1.7, aW: 0.27, pose: 62 + d * 3, dy: 0.06 * (i % 2 ? 1 : -1) }), g = [s.an];
    { const rnd = rng('phan ly' + i), a = s.an.attributes.position; for (let k = 0; k < 130; k++) { const q = Math.floor(rnd() * a.count), z = 0.02 + rnd() * 0.022; g.push(blob(z, z, z, [a.getX(q), a.getY(q), a.getZ(q)], 5)); } }
    b.add({ part: th % 120 ? 'nhi-ngoai' : 'nhi-trong', w: 'A', th, r, y: 0.1, ang: 8 }, mesh(s.fil, tissue({ color: 0xdfe9ae, glow: 0.12 })), mesh(merge(g), tissue({ color: 0xbf3d1a, rough: 0.95, glow: 0.12 }))); });
  const op = [[0.12, 0.05], [0.26, 0.2], [0.28, 1.8], [0.27, 3.2], [0.2, 3.5], [0.13, 3.62]], ov = tube({ prof: op, nv: 72, mod: (t, th, r, y) => [r * (1 + 0.1 * Math.cos(6 * th) - 0.03 * Math.cos(12 * th)), y] });
  // núm to, chia 3 thuỳ, giữa có khe
  const lob = ring(3, 60).map((th) => placed(blob(0.2, 0.13, 0.2, [0, 0, -0.16], 16), th, 0, voi + 0.05)), rnd = rng('num ly'), ph = Array.from({ length: 70 }, () => { const a = rnd() * 6.283, q = 0.08 + rnd() * 0.26; return blob(0.026, 0.026, 0.026, [Math.sin(a) * q, voi + 0.17 - q * 0.12, Math.cos(a) * q], 5); });
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(ov, tissue({ color: 0xa9c766, coat: 0.15 })), mesh(sweep([[0, 3.5, 0], [0.05, voi * 0.6, -0.12], [0, voi, 0]], (t) => 0.1 + 0.02 * t + 0.09 * Math.pow(t, 9), 30, 12), tissue({ color: 0xc6d978, glow: 0.12 })), mesh(merge(lob), tissue({ color: 0xc3cf7c, coat: 0.5, rough: 0.5 })), mesh(merge(ph), tissue({ color: 0xc4551d, rough: 0.95 })));
  b.cut(cutFace(mirror(op), [[[0.04, 0.35], [0.2, 0.4], [0.21, 1.8], [0.2, 3.1], [0.04, 3.2]]], wall(), 0.002), ovulesAt(Array.from({ length: 17 }, (_, i) => [0.11, 0.5 + i * 0.16]), 0.058));
  return b;
}
function bachHop() {
  return hoaLy({ L: 14.5, wO: 3.2, wN: 4.4, nhi: 11, voi: 12.9, songNhi: 0,
    T: (L, W, i) => petal({ L, W, claw: 0.26, m: 0.68, e: 0.42, er: 0.3, ek: 1.5, ang: [[0, 3], [0.46, 9], [0.64, 30], [0.8, 86 + i % 3 * 3], [0.92, 146], [1, 196]], cup: 0.26, ruf: 0.09, ph: i, nu: 44, nv: 20 }),
    inT: { stops: [[0, '#d7e2a0'], [0.2, '#f7f3d8'], [1, '#f4f2e6']], veins: 9, parallel: true, vein: 'rgba(170,180,120,0.25)' },
    outN: { stops: [[0, '#b7c07a'], [0.3, '#ddc9bf'], [1, '#fbf6ee']], veins: 9, parallel: true, vein: 'rgba(110,40,60,0.38)' },
    outO: { stops: [[0, '#a9b56a'], [0.25, '#a9746f'], [0.6, '#b98487'], [0.85, '#dcc0bb'], [1, '#f3eae0']], veins: 9, parallel: true, vein: 'rgba(110,40,60,0.38)' } });
}
/** Ly hồng (giống lai trồng làm cảnh): theo ảnh mẫu mổ, phiến hồng đậm, gốc và gân giữa lục, mép nhạt lượn sóng. */
function lyHong() {
  const hong = (dam) => ({ stops: [[0, '#a9c25a'], [0.07, '#d5dfa4'], [0.15, dam ? '#e58bb0' : '#ecabc4'], [0.35, dam ? '#d23a78' : '#d95d8f'], [0.72, dam ? '#dc4f88' : '#e07ba4'], [0.92, '#f0b3c8'], [1, '#ecdcae']], veins: 15, parallel: true, vw: 1.3, vein: dam ? 'rgba(150,12,70,0.34)' : 'rgba(170,50,100,0.3)', fade: 0.6, crepe: 0.4, halo: [{ from: 0, to: 0.24, color: 'rgba(140,176,60,0.3)', w: 10 }] });
  return hoaLy({ L: 11, wO: 3.3, wN: 4.9, nhi: 8, voi: 9.6, songNhi: 5,
    T: (L, W, i) => petal({ L: L * (1 - 0.03 * (i % 3)), W, claw: 0.2, m: 0.52, e: 0.3, er: 0.26, ek: 1.35, ang: [[0, 6], [0.25, 26], [0.5, 52], [0.75, 78 + i * 2], [0.92, 100], [1, 118]], cup: 0.24, fold: 0.1, ruf: 0.19, rn: 3.2, ph: i * 1.7, crisp: 0.006, wave: 0.03, nu: 50, nv: 30 }),
    inT: hong(true), outN: hong(false), outO: hong(false) });
}

// ── 8. Riềng — Zingiberaceae ──────────────────────────────────────────────
function rieng() {
  const b = new Bloom({ tilt: 62, stem: 0.6 }); b.stemY = -0.5;
  const ovp = [[0.05, -0.5], [0.17, -0.42], [0.21, -0.22], [0.15, -0.03], [0.09, 0.02]], ov = lathe(ovp, 28);
  const kal = tube({ prof: [[0.1, 0], [0.17, 0.2], [0.21, 0.6], [0.24, 0.95]], edge: teeth(3, 0.18, 1, 60), nv: 60 });
  b.add({ part: 'dai', w: 'K', fused: true, n: 3, ang: 0 }, mesh(kal, tissue({ tex: { stops: [[0, '#d6e2ae'], [1, '#f0ece0']], veins: 7, vein: 'rgba(120,130,80,0.22)' } })), fuzz(kal, 220, -0.025, 0xffffff, 'kr'));
  const ct = { stops: [[0, '#dfe7bf'], [1, '#f8f8ee']], veins: 7, parallel: true, vein: 'rgba(150,160,110,0.25)' };
  b.add({ part: 'canh', w: 'C', fused: true, n: 3, ang: 0 }, mesh(tube({ prof: [[0.08, 0], [0.1, 0.4], [0.14, 0.85]], nv: 30 }), tissue({ tex: ct })),
    mesh(placed(petal({ L: 1.55, W: 0.95, claw: 0.42, m: 0.5, e: 0.55, er: 0.35, ek: 2, ang: [[0, 24], [0.5, 18], [1, -26]], cup: 0.65 }), 0, 0.13, 0.83), tissue({ tex: ct, glow: 0.16 })),
    mesh(merge([120, 240].map((t) => placed(petal({ L: 1.5, W: 0.58, claw: 0.5, m: 0.5, e: 0.5, er: 0.35, ek: 2, ang: [[0, 34], [0.4, 78], [1, 118]], cup: 0.3 }), t, 0.13, 0.83))), tissue({ tex: ct, glow: 0.16 })));
  b.add({ part: 'canh-moi', w: 'A', th: 180, r: 0.1, y: 0.86, n: 0, ang: 48 }, mesh(petal({ L: 2.15, W: 1.75, claw: 0.3, m: 0.52, e: 0.55, er: 0.34, ek: 1.7, ang: [[0, 14], [0.3, 44], [0.75, 72], [1, 98]], cup: 0.16, ruf: 0.12, rn: 4, nu: 36, nv: 26 }), tissue({ tex: { stops: [[0, '#f0c9a0'], [0.25, '#fdeee6'], [0.8, '#faeeea'], [1, '#f2d5d8']], veins: 5, vein: 'rgba(200,120,120,0.12)', streaks: { n: 13, color: 'rgba(168,14,52,0.95)', w: 14, r: 0.56, top: 0.03 } }, glow: 0.18 })));
  [68, 292].forEach((th) => b.add({ part: 'nhi-lep', w: 'A', th, r: 0.1, y: 0.88, n: 0, ang: 40 }, mesh(sweep([[0, 0, 0], [0, 0.14, -0.05], [0, 0.26, -0.14]], (t) => 0.026 * (1.1 - t), 10, 6), tissue({ color: 0xc2314a }))));
  const an = antherGeo(0.62, 0.3); an.rotateX(0.12); an.translate(0, 1.25, 0.03);
  b.add({ part: 'nhi', w: 'A', th: 0, r: 0.09, y: 0.86, n: 1, ang: 8 }, mesh(petal({ L: 1.05, W: 0.17, claw: 0.9, m: 0.4, e: 0.9, er: 0.05, ang: [[0, 12], [1, -4]], cup: 0.5 }), tissue({ color: 0xf7efe0 })), mesh(an, tissue({ color: 0xf1dfa8, rough: 0.85 })));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(ov, tissue({ color: 0x9cb765 })), fuzz(ov, 700, 0.05, 0xf7f3d6, 'or'), mesh(merge([sweep([[0, 0, 0], [0, 0.8, 0], [0, 1.6, -0.06], [0, 2.52, -0.02]], 0.014, 26, 6), lathe([[0.012, 2.48], [0.05, 2.56], [0.035, 2.6], [0.0, 2.58]], 14)]), tissue({ color: 0xeef0cf })));
  b.add({ part: 'tuyen-mat', w: 'D', fixed: true }, mesh(merge([90, 270].map((t) => placed(blob(0.03, 0.09, 0.03, [0, 0.09, 0], 10), t, 0.045, 0.01))), tissue({ color: 0xe5c94a, coat: 0.6 })));
  b.cut(cutFace(mirror(ovp), [[[-0.03, -0.38], [-0.14, -0.34], [-0.165, -0.21], [-0.11, -0.09], [-0.03, -0.08]].map(([u, y]) => [u, y])], wall(), 0.002), ovulesAt([[-0.075, -0.32], [-0.08, -0.24], [-0.075, -0.16]], 0.036));
  return b;
}

// ── 9. Cúc hoa vàng — Asteraceae ──────────────────────────────────────────
const YEL = { stops: [[0, '#e8b51a'], [0.25, '#fbcf12'], [1, '#ffe024']], veins: 4, parallel: true, vw: 1.4, vein: 'rgba(206,140,0,0.32)' };
const diskCorolla = (from = 0, to = 360) => tube({ prof: [[0.022, 0.15], [0.026, 0.28], [0.05, 0.36], [0.058, 0.46], [0.1, 0.53]], from, to, edge: teeth(5, 0.3, 0.9), nv: 60, nu: 24 });
function cucOng() {
  const b = new Bloom({ tilt: 20, stem: 0.1 }); b.stemY = 0;
  const op = [[0.012, 0], [0.028, 0.02], [0.036, 0.09], [0.03, 0.145], [0.02, 0.155]];
  const parts = (from, to) => {
    return [mesh(diskCorolla(from, to), tissue({ tex: YEL, glow: 0.2 }))];
  };
  b.add({ part: 'canh', w: 'C', fused: true, n: 5, ang: 0, open: parts(40, 320) }, parts(0, 360));
  const an = ring(5, 36), thin = petal({ L: 0.17, W: 0.036, claw: 1, m: 0.4, e: 0.7, er: 0.3, ek: 1, ang: 1, nu: 8, nv: 4 });
  b.nhiDinh('canh', 5, mesh(merge(an.map((t) => placed(sweep([[0, -0.14, 0.008], [0, -0.06, 0.006], [0, 0, 0.002], [0, 0.05, 0.004], [0, 0.1, 0.012]], 0.004, 10, 5), t, 0.02, 0.3))), tissue({ color: 0xf8eda0 })), mesh(merge(an.map((t) => placed(thin, t, 0.029, 0.39))), tissue({ color: 0xe0961a, rough: 0.8, glow: 0.14 })));
  const arm = (s) => sweep([[0, 0.55, 0], [0, 0.6, -s * 0.02], [0, 0.625, -s * 0.06], [0, 0.6, -s * 0.085]], 0.0085, 12, 6);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(tube({ prof: op, nv: 48, mod: (t, th, r, y) => [r * (1 + 0.06 * Math.cos(8 * th)), y] }), tissue({ color: 0xcfd99a })), mesh(merge([sweep([[0, 0.15, 0], [0, 0.35, 0], [0, 0.555, 0]], 0.0075, 14, 6), arm(1).rotateY(1), arm(-1).rotateY(1)]), tissue({ color: 0xf4c93a })));
  b.cut(cutFace(mirror(op), [oval(0, 0.082, 0.019, 0.055)], wall(), 0.002), mesh(blob(0.011, 0.036, 0.013, [0.001, 0.07, 0], 12), ovuleMat()));
  return b;
}
function cucLuoi() {
  const b = new Bloom({ tilt: 0, stem: 0.1 }); b.stemY = 0; b.dir = [0.62, 0.5, -0.5];
  const op = [[0.012, 0], [0.028, 0.02], [0.036, 0.09], [0.03, 0.145], [0.02, 0.155]];
  b.add({ part: 'canh-luoi', w: 'C', fused: true, n: 3, ang: 0 }, mesh(tube({ prof: [[0.022, 0.15], [0.027, 0.24], [0.036, 0.36]], nv: 32 }), tissue({ tex: YEL, glow: 0.2 })), mesh(placed(petal({ L: 1.25, W: 0.32, claw: 0.3, m: 0.42, e: 0.62, er: 0.12, ek: 2.2, teeth: 0.03, tn: 2, crisp: 0.002, wave: 0.008, ang: [[0, 4], [0.1, 14], [0.24, 58], [0.5, 76], [1, 84]], cup: 0.3, nu: 44, nv: 28 }), 180, 0.03, 0.3), tissue({ tex: { ...YEL, veins: 4 }, glow: 0.2 })));
  const arm = (s) => sweep([[0, 0.415, -0.012], [s * 0.02, 0.46, -0.014], [s * 0.055, 0.475, -0.016], [s * 0.075, 0.455, -0.016]], 0.0085, 12, 6);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(tube({ prof: op, nv: 48, mod: (t, th, r, y) => [r * (1 + 0.06 * Math.cos(8 * th)), y] }), tissue({ color: 0xcfd99a })), mesh(merge([sweep([[0, 0.15, 0], [0, 0.3, 0.004], [0, 0.42, -0.012]], 0.0075, 12, 6), arm(1), arm(-1)]), tissue({ color: 0xf4c93a })));
  b.cut(cutFace(mirror(op), [oval(0, 0.082, 0.019, 0.055)], wall(), 0.002), mesh(blob(0.011, 0.036, 0.013, [0.001, 0.07, 0], 12), ovuleMat()));
  return b;
}
/** Hoa hình ống thu nhỏ trong đĩa: no = đã nở (miệng xoè 5 thuỳ) hay còn nụ (chóp tròn 5 khía). */
function ongNho(no) {
  const R = no ? [[0.018, 0.018, 0], [0.026, 0.024, 0.06], [0.038, 0.034, 0.1], [0.064, 0.036, 0.122, 0.108], [0.05, 0.03, 0.128, 0.112]] : [[0.02, 0.02, 0], [0.035, 0.03, 0.045], [0.033, 0.027, 0.08], [0.018, 0.013, 0.1], [0.001, 0.001, 0.1]];
  return grid(R.length - 1, 10, (u, v) => { const [a, b, y, yb = y] = R[Math.round(u * (R.length - 1))], k = Math.round(v * 10), th = -k * Math.PI / 5, q = k % 2 ? b : a; return [q * Math.sin(th), k % 2 ? yb : y, -q * Math.cos(th)]; });
}
function cucDau() {
  const b = new Bloom({ tilt: 48, stem: 1.4 }), rnd = rng('cuc dau'); pedicel(b, 0.055, 1.4, '#7d9a55', 0.15);
  const R = 0.17, H = 0.27, Y0 = 0.27, dome = (r) => Y0 + H * Math.sqrt(Math.max(0, 1 - (r / 0.56) ** 2)); // đế hoa gồ cao
  b.add({ part: 'de', w: 'R', fixed: true }, mesh(lathe([[0.05, 0], [0.32, 0.07], [0.5, 0.22]], 36), green('#8aa657', '#b7c47c')), mesh(lathe([[0.5, 0.22], [0.5, 0.3], [0.4, 0.44], [0.2, 0.52], [0.0, 0.535]], 36), tissue({ color: 0xd99a12, rough: 0.85 })));
  [[8, 0.28, 0.24, 0.16, 0], [10, 0.5, 0.3, 0.2, 18], [13, 0.62, 0.28, 0.26, 8]].forEach(([n, L, W, r, st]) => ring(n, st).forEach((th) => b.add({ part: 'la-bac-tong-bao', w: 'B', th, r, y: 0.03 + r * 0.16, ang: 50 }, mesh(petal({ L, W, claw: 0.8, m: 0.4, e: 0.7, er: 0.34, ang: [[0, 84], [0.5, 62], [1, 40]], cup: 0.3, nu: 12, nv: 10 }), tissue({ tex: { stops: [[0, '#7f9d4e'], [0.7, '#a7b66e'], [0.86, '#d9cfb0'], [1, '#efe7d2']], veins: 3, vein: 'rgba(60,90,30,0.4)' }, glow: 0.06 })))));
  // cúc chi trồng làm thuốc: hoa lưỡi nhiều vòng, vòng ngoài xoè ngang, càng vào trong càng ngắn và dựng; hoa ống còn một đĩa nhỏ ở giữa
  const phien = tissue({ tex: YEL, glow: 0.24 });
  [[23, 0.47, 1.14, 92], [22, 0.43, 1.08, 74], [20, 0.37, 0.98, 57], [17, 0.3, 0.84, 41], [13, 0.23, 0.68, 27], [9, 0.16, 0.5, 14]].forEach(([n, r, L, a], h) => ring(n, h * 9 + 5).forEach((t0, i) => { const th = (t0 + (rnd() - 0.5) * 9 + 360) % 360, xo = a + (h ? 20 : 26) + (rnd() - 0.5) * 22; b.add({ part: 'hoa-luoi', w: 'C', th, r, y: h ? dome(r) - 0.04 : 0.24, ang: a }, mesh(petal({ L: L * (0.92 + rnd() * 0.16), W: 0.27 + rnd() * 0.05, claw: 0.36, m: 0.52, e: 0.84, er: 0.14, ek: 2.6, teeth: 0.014, tn: 2, crisp: 0.004, wave: 0.03, twist: (rnd() - 0.5) * 0.3, skew: (rnd() - 0.5) * 0.24, ph: i + h, ang: [[0, a - 34], [0.25, a - 6], [1, xo]], cup: 0.24, nu: 18, nv: 12 }), phien)); }));
  // hoa ống kín cả đĩa: ngoài đã nở, giữa còn nụ
  const mo = [], nhuy = [], nu = [], N = luoi(30, 18), to = Math.sqrt(30 / N), o = ongNho(true), k = ongNho(false), n0 = blob(0.013, 0.05, 0.013, [0, 0.125, 0], 5), M = new THREE.Matrix4(), q = new THREE.Quaternion(), T = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const r = R * Math.sqrt((i + 0.5) / N), th = i * 137.508 * RAD, y = dome(r), a = Math.min(1.05, Math.atan(H * r / 0.3136 / Math.sqrt(Math.max(0.05, 1 - (r / 0.56) ** 2)))), no = r > 0.1 + (rnd() - 0.5) * 0.06, z = (no ? 1 : lerp(0.72, 1.05, r / 0.1)) * (0.94 + rnd() * 0.12) * to, d = new THREE.Vector3(Math.sin(th) * Math.sin(a), Math.cos(a), -Math.cos(th) * Math.sin(a));
    M.compose(new THREE.Vector3(Math.sin(th) * r, y, -Math.cos(th) * r).addScaledVector(d, -0.05), q.setFromUnitVectors(T, d), new THREE.Vector3(z, z, z));
    if (no) { mo.push(o.clone().applyMatrix4(M)); nhuy.push(n0.clone().applyMatrix4(M)); } else nu.push(k.clone().applyMatrix4(M));
  }
  b.add({ part: 'hoa-ong', w: 'C', fused: true, n: N, ang: 0 }, mesh(merge(mo), tissue({ color: 0xffd424, glow: 0.34, trans: 0.5 })), mesh(merge(nhuy), tissue({ color: 0xf0a010, rough: 0.8, glow: 0.2 })), mesh(merge(nu), tissue({ color: 0xfcc21c, glow: 0.3 })));
  return b;
}

// ── 10. Tiểu hồi — Apiaceae ───────────────────────────────────────────────
const ribbed = (from = 0, to = 360) => tube({ prof: [[0.018, 0], [0.055, 0.03], [0.068, 0.11], [0.055, 0.185], [0.03, 0.205]], from, to, nv: 100, mod: (t, th, r, y) => [r * (1 + 0.13 * Math.pow(0.5 + 0.5 * Math.cos(10 * th), 2)), y] });
const hoiPetal = () => petal({ L: 0.19, W: 0.115, claw: 0.42, m: 0.45, e: 0.3, er: 0.35, ek: 1.6, ang: [[0, 66], [0.35, 34], [0.55, -60], [0.8, -150], [1, -185]], cup: 0.18, nu: 26, nv: 12 });
function tieuHoi() {
  const b = new Bloom({ tilt: 30, stem: 0.5 }); pedicel(b, 0.017, 0.5, '#8fae4a', 0.05);
  const yel = { stops: [[0, '#d3cf3a'], [0.5, '#f1d11f'], [1, '#f7dd3c']], veins: 1, vein: 'rgba(150,120,0,0.55)' };
  ring(5, 36).forEach((th) => b.add({ part: 'canh', w: 'C', th, r: 0.045, y: 0.195, ang: 20 }, mesh(hoiPetal(), tissue({ tex: yel, glow: 0.2 }))));
  ring(5, 0).forEach((th) => { const s = stamen({ L: 0.17, ang: [[0, 72], [0.4, 40], [1, 12]], r: 0.0062, aL: 0.055, aW: 0.05, pose: -30, dy: 0.1 }); b.add({ part: 'nhi', w: 'A', th, r: 0.05, y: 0.195, ang: 40 }, mesh(s.fil, tissue({ color: 0xf0e27a })), mesh(s.an, tissue({ color: 0xe8b31c, rough: 0.9 }))); });
  const sty = [0, 180].flatMap((th) => [placed(lathe([[0.036, 0.0], [0.033, 0.018], [0.012, 0.045], [0.0, 0.05]], 18), th, 0.021, 0.195), placed(sweep([[0, 0.04, 0], [0, 0.056, -0.008], [0, 0.052, -0.026]], 0.0055, 8, 6), th, 0.021, 0.195)]);
  b.add({ part: 'nhuy', w: 'G', n: 2, ang: 0, fused: true }, mesh(ribbed(), tissue({ color: 0x9dbb55, coat: 0.15 })), mesh(merge(sty), tissue({ color: 0xe6e05a, coat: 0.6 })));
  const half = (s) => [[s * 0.009, 0.03], [s * 0.045, 0.045], [s * 0.052, 0.11], [s * 0.042, 0.165], [s * 0.009, 0.18]];
  const op = [[0.018, 0], [0.06, 0.03], [0.076, 0.11], [0.06, 0.185], [0.03, 0.205]];
  b.cut(cutFace(mirror(op), [half(1), half(-1)], wall(), 0.002), ovulesAt([[0.03, 0.115, 2.4], [-0.03, 0.115, 2.4]], 0.017), mesh(merge([1, -1].map((s) => sweep([[0.001, 0.178, -s * 0.013], [0.001, 0.172, -s * 0.022], [0.001, 0.15, -s * 0.029]], 0.003, 6, 5))), ovuleMat()));
  return b;
}
function hoiTan() {
  const b = new Bloom({ tilt: 22, stem: 3 }); pedicel(b, 0.13, 3, '#7ba04c', 0.3);
  const pt = petal({ L: 0.15, W: 0.1, claw: 0.4, m: 0.45, e: 0.3, er: 0.35, ang: [[0, 66], [0.4, 30], [0.65, -80], [1, -170]], nu: 8, nv: 4 });
  const flower = merge([lathe([[0.02, -0.12], [0.05, -0.06], [0.03, 0.0], [0.0, 0.03]], 8), ...ring(5, 0).map((t) => placed(pt, t, 0.035, -0.01))].map((g) => g));
  const rays = 15, rnd = rng('hoi');
  for (let i = 0; i < rays; i++) {
    const inner = i < 5, th = inner ? i * 72 + 20 : (i - 5) * 36, a = inner ? 17 : 38 + (i % 2) * 7, L = 3.4 + rnd() * 1.1, sp = spine(L, [[0, a + 12], [1, a - 8]]), e = sp(1), st = [sweep([0, 0.35, 0.7, 1].map((t) => { const p = sp(t); return [0, p.y, -p.r]; }), (t) => 0.05 - 0.018 * t, 14, 7)], fl = [];
    for (let k = 0; k < 17; k++) { const q = k * 137.5, rr = Math.sqrt((k + 0.4) / 17), aa = rr * 62, l = 0.55, p = spine(l, [[0, aa], [1, aa * 0.7]]), pe = p(1), M = new THREE.Matrix4().makeRotationY(-q * RAD), T = new THREE.Matrix4().makeRotationX(-(a - 8) * 0.6 * RAD).setPosition(0, e.y, -e.r); st.push(sweep([0, 0.5, 1].map((t) => { const w = p(t); return [0, w.y, -w.r]; }), 0.011, 6, 4).applyMatrix4(M).applyMatrix4(T)); fl.push(flower.clone().translate(0, pe.y + 0.1, -pe.r).applyMatrix4(M).applyMatrix4(T)); }
    b.add({ part: 'tan-con', w: 'B', th, r: 0.05, y: 0, ang: a }, mesh(merge(st), tissue({ color: 0x86a94e })), mesh(merge(fl), tissue({ color: 0xf0cf22, glow: 0.18 })));
  }
  return b;
}

// ── 11. Sen — Nelumbonaceae ───────────────────────────────────────────────
/** Hai lá đài (loại 'ngoai') rồi tới các tầng cánh hoa: [số phiến, dài, rộng, độ nghiêng theo chiều dài, loại]. Nụ → hé → nở. */
const TANG_SEN = {
  nu: [[2, 5, 3.3, [[0, 84], [0.25, 28], [1, -20]], 'ngoai'], [4, 7.6, 4.3, [[0, 76], [0.25, 17], [1, -35]], 'vo'], [5, 8.1, 4.1, [[0, 64], [0.25, 12], [1, -36]], 'dam']],
  he: [[2, 4, 2.7, [[0, 104], [0.4, 74], [1, 40]], 'ngoai'], [4, 7.2, 5, [[0, 90], [0.25, 46], [1, 2]], 'vo'], [5, 8.4, 4.9, [[0, 78], [0.25, 32], [1, -12]], 'dam'], [6, 8.8, 4.7, [[0, 62], [0.25, 21], [1, -16]], 'dam'], [5, 8.6, 4.2, [[0, 48], [0.3, 12], [1, -14]], 'dam']],
  no: [[2, 3.6, 2.3, [[0, 118], [0.4, 106], [1, 82]], 'ngoai'], [5, 8.4, 4.5, [[0, 94], [0.35, 82], [1, 36]], 'nhat'], [6, 9.2, 4.8, [[0, 80], [0.35, 62], [1, 18]], 'nhat'], [6, 9.1, 4.6, [[0, 64], [0.35, 45], [1, 4]], 'nhat'], [5, 7.8, 3.7, [[0, 52], [0.35, 32], [1, -4]], 'nhat']],
};
const MAU_SEN = { // [mặt trong, mặt ngoài]
  nhat: [[[0, '#fbf3cf'], [0.16, '#fdeef0'], [0.5, '#f9d3e2'], [0.82, '#f0a0c4'], [1, '#df5f97']], [[0, '#f6ecc6'], [0.2, '#fde6ec'], [0.6, '#f8c4da'], [0.9, '#ee93bb'], [1, '#dc5a92']]],
  dam: [[[0, '#f8e6c4'], [0.25, '#f7b9d0'], [0.7, '#ec6fa4'], [1, '#d43a80']], [[0, '#eddcae'], [0.18, '#f090b6'], [0.6, '#e2468c'], [1, '#bd1f66']]],
  vo: [[[0, '#f0e2b4'], [0.4, '#eda3ba'], [1, '#d14c82']], [[0, '#b9b877'], [0.3, '#cf9d86'], [0.65, '#d0657f'], [1, '#a93a62']]],
  ngoai: [[[0, '#b9c78a'], [0.6, '#d6b3a4'], [1, '#d88fa4']], [[0, '#8fae66'], [0.55, '#b1a878'], [1, '#c47f8a']]],
};
/** Đầu phiến bao hoa sen có một mũi nhỏ dày, hơi tù. */
const muiSen = (L, ang, g) => { const e = spine(L, ang)(0.985), m = blob(0.055, 0.17, 0.05, [0, 0.06, 0], 8); m.rotateX(-e.a); m.translate(0, e.y, -e.r); return merge([g, m]); };
export function sen(kieu = 'no') {
  const b = new Bloom({ tilt: 42, stem: 5 }); pedicel(b, 0.42, 4.5, '#7a9a55', 0.3);
  const G = 137.508; let k = 2;
  const mau = (l) => MAU_SEN[l].map((stops, i) => ({ tex: { stops, veins: 19, parallel: true, vw: 1.2, vein: l === 'ngoai' ? 'rgba(90,110,50,0.3)' : i ? 'rgba(180,24,92,0.3)' : 'rgba(206,60,122,0.34)', fade: 0.9 }, glow: l === 'ngoai' ? 0.08 : l === 'nhat' ? 0.5 : 0.24, trans: 0.8, sheen: 0.5, sheenColor: 0xffc6da }));
  TANG_SEN[kieu].forEach(([n, L, W, ang, loai], q) => {
    const [tr, ng] = mau(loai); for (let i = 0; i < n; i++, k++) { const z = 1 + 0.05 * Math.sin(k * 2.7), d = 5 * Math.sin(k * 1.9) * (kieu === 'no' ? 1 : 0.3); b.add({ part: loai === 'ngoai' ? 'bao-ngoai' : 'bao-hoa', w: loai === 'ngoai' ? 'K' : 'C', th: loai === 'ngoai' ? 90 + i * 180 : (k * G) % 360, r: 0.62, y: 0.02 + q * 0.11, ang: ang[1][1] - 6 }, twoSided(muiSen(L * z, ang.map(([t, a], e) => [t, a + (e ? d : 0)]), petal({ L: L * z, W, claw: 0.36, m: 0.5, e: 0.3, er: 0.24, ek: 1.35, ang: ang.map(([t, a], e) => [t, a + (e ? d : 0)]), cup: kieu === 'no' ? 0.5 : 0.42, ruf: kieu === 'no' ? 0.035 : 0.012, rn: 2, wave: 0.02, ph: k, nu: 30, nv: 20 })), tr, ng)); }
  });
  if (kieu !== 'no') return b; // nụ và hoa hé: nhị, gương còn khuất trong bao hoa
  const nhi = [], rnd = rng('sen');
  // gạo sen: phần phụ trắng ở đầu nhị, thắt ở gốc, phình ở ngọn và gập như móc câu về phía gương
  const gao = [0.3, 0.42, 0.2].map((k) => sweep([[0, 0, 0], [0, 0.16, 0.015], [0, 0.31, k * 0.3], [0, 0.36, k * 0.3 + 0.14], [0, 0.33, k * 0.3 + 0.26]], (t) => 0.018 + 0.052 * smooth(0.25, 0.8, t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 9))), 9, 6));
  for (let i = 0; i < 210; i++) { const th = i * G, L = 1.5 + rnd() * 0.5, a = 52 + rnd() * 34 - (i % 3) * 8, s = stamen({ L, ang: [[0, a], [1, a - 28]], r: 0.026, aL: 1.0, aW: 0.115, pose: -8, dy: 0.5 }); const sp = spine(L, [[0, a], [1, a - 28]])(1), y = 0.35 + (i % 5) * 0.09;
    const aa = sp.a - 8 * RAD; const g = gao[i % 3].clone(); g.rotateX(-aa); g.translate(0, sp.y + Math.cos(aa) * 0.97, -(sp.r + Math.sin(aa) * 0.97)); nhi.push({ th: th % 360, y, xa: sp.r, a: a - 14, g: [sweep([[0, 0, 0], [0, sp.y * 0.55, -sp.r * 0.5], [0, sp.y, -sp.r]], 0.022, 4, 4), s.an, g] }); }
  const mo = [{ color: 0xfbf3cf }, { color: 0xf5c932, rough: 0.9, glow: 0.15 }, { color: 0xfffbea, glow: 0.2 }];
  // nhị sen rời từng cái: tám nhị ngả ra ngoài nhất quanh hoa gắp lẻ được, phần còn lại gắp cả lượt
  const le = Array.from({ length: 8 }, (_, q) => nhi.filter((n) => Math.floor(n.th / 45) === q).sort((m, n) => n.xa - m.xa)[0]), con = nhi.filter((n) => !le.includes(n));
  le.forEach((n) => b.add({ part: 'nhi', w: 'A', fused: true, th: n.th, r: 0.66, y: n.y, ang: 0, lay: n.a }, n.g.map((g, j) => mesh(g, tissue(mo[j])))));
  b.add({ part: 'nhi-con-lai', w: 'A', fused: true, free: true, n: con.length, ang: 0, o: 5 }, mo.map((m, j) => mesh(merge(con.map((n) => placed(n.g[j], n.th, 0.66, n.y))), tissue(m))));
  const rp = [[0.5, 0], [0.6, 0.6], [0.9, 1.6], [1.5, 2.55], [1.62, 2.72], [1.45, 2.8], [0.8, 2.82], [0, 2.82]], rec = lathe(rp, 60);
  const spots = [[0, 0], ...ring(6, 0).map((t) => [0.62, t]), ...ring(11, 8).map((t) => [1.18, t])];
  b.add({ part: 'de', w: 'R', fixed: true }, mesh(rec, tissue({ tex: { stops: [[0, '#7f9a48'], [0.6, '#a9b04a'], [1, '#c2bd58']], veins: 11, parallel: true, vein: 'rgba(120,140,40,0.35)' } })), mesh(merge(spots.map(([r, t]) => placed(new THREE.TorusGeometry(0.17, 0.035, 8, 20).rotateX(Math.PI / 2), t, r, 2.83))), tissue({ color: 0x9fae3c })));
  spots.forEach(([r, t]) => b.add({ part: 'nhuy', w: 'G', th: t, r, y: 2.45, ang: 0 }, mesh(lathe([[0, -0.16], [0.09, -0.13], [0.135, 0], [0.142, 0.2], [0.115, 0.36], [0.05, 0.43]], 18), tissue({ color: 0xf0e88c, coat: 0.35 })), mesh(lathe([[0.05, 0.42], [0.045, 0.47], [0.1, 0.53], [0.105, 0.555], [0.05, 0.55], [0, 0.53]], 18), tissue({ color: 0xeccb35, coat: 0.3 }))));
  // ruột đế xốp, sợi toả từ cuống lên; mặt trên vàng; mỗi lá noãn nằm trong một hốc sâu
  const cav = (u) => [[u - 0.13, 2.81], [u - 0.17, 2.72], [u - 0.18, 2.34], [u - 0.11, 2.2], [u + 0.11, 2.2], [u + 0.18, 2.34], [u + 0.17, 2.72], [u + 0.13, 2.81]];
  const xop = cutFace(mirror(rp), [0, 0.62, -0.62, 1.18, -1.18].map(cav), tissue({ tex: { stops: [[0, '#dfe0b2'], [0.12, '#f0e6cd'], [0.7, '#f7f0d6'], [0.9, '#f4ea9c'], [1, '#e6cb38']], veins: 31, spread: 0.42, vw: 0.9, vein: 'rgba(172,140,96,0.4)', fade: 0.8, crepe: 0.5 }, bump: 2.4, rough: 0.95, glow: 0.2, sheen: 0 }), 0.002), uv = xop.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.4 + 0.5, uv.getY(i) / 2.85);
  const U = [0, 0.62, -0.62, 1.18, -1.18], lo = (u, k) => [[-0.085, 2.3], [-0.14 * k, 2.44], [-0.142 * k, 2.68], [-0.09 * k, 2.84], [-0.04, 2.89], [0.04, 2.89], [0.09 * k, 2.84], [0.142 * k, 2.68], [0.14 * k, 2.44], [0.085, 2.3]].map(([a, y]) => [u + a, y]);
  b.cut(xop, U.map((u) => cutFace(lo(u, 1), [oval(u, 2.6, 0.095, 0.2)], tissue({ color: 0xf0e88c, glow: 0.2 }), 0.004)), ovulesAt(U.map((u) => [u, 2.63, 1.7]), 0.066));
  return b;
}

// ── 12. Mướp đắng — Cucurbitaceae (hoa đực, hoa cái) ──────────────────────
const mdTex = { stops: [[0, '#c9c132'], [0.25, '#f1d52c'], [1, '#fbe85e']], veins: 9, vw: 1.7, vein: 'rgba(196,150,10,0.42)', crepe: 0.8 };
const mdPetals = (b, y = 0.1) => ring(5, 36).forEach((th, i) => b.add({ part: 'canh', w: 'C', th, r: 0.2, y, ang: 58 }, mesh(petal({ L: 1.85, W: 1.25, claw: 0.36, m: 0.58, e: 0.72, er: 0.24, ek: 2.3, notch: 0.03, ang: [[0, 34], [0.4, 66], [1, 82]], cup: 0.08, ruf: 0.13, rn: 3.4, ph: i, crisp: 0.016, pleat: 0.012, pn: 6, nu: 30, nv: 24 }), tissue({ tex: mdTex, glow: 0.2, bump: 3 }))));
const mdCalyx = (b, y) => { const k = tube({ prof: [[0.07, y], [0.19, y + 0.03], [0.34, y + 0.1], [0.74, y + 0.24]], edge: teeth(5, 0.62, 0.85), nv: 90 }); b.add({ part: 'dai', w: 'K', fused: true, n: 5, ang: 0, lay: 52 }, mesh(k, green('#6f9a48', '#a9c67a')), fuzz(k, 200, -0.035, 0xf4f7de, 'km')); };
function muopDuc() {
  const b = new Bloom({ tilt: 42, stem: 2.4 }); pedicel(b, 0.055, 2.4, '#8aae5c', 0.2); mdCalyx(b, 0); mdPetals(b);
  b.add({ part: 'la-bac', w: 'B', th: 180, r: 0.05, y: -1.35, ang: 60 }, mesh(petal({ L: 0.75, W: 0.95, claw: 0.75, m: 0.35, e: 0.75, er: 0.3, ang: [[0, 80], [1, 44]], cup: 0.3 }), leafMat('#6d9c46')));
  // bao phấn: ô gập khúc, cong queo — hai nhị kép (2 ô) và một nhị đơn (1 ô)
  const S = (dbl) => { const f = [], c = [];
    f.push(sweep([[0, 0, 0], [0, 0.12, 0.03], [0, 0.22, 0.05]], 0.032, 10, 8));
    const loop = (sx) => sweep([[0.02 * sx, 0.2, 0.06], [0.1 * sx, 0.3, 0.0], [0.13 * sx, 0.4, -0.07], [0.08 * sx, 0.44, -0.13], [0.05 * sx, 0.34, -0.11], [0.1 * sx, 0.24, -0.1], [0.05 * sx, 0.18, -0.06]], 0.03, 34, 7);
    c.push(loop(1)); if (dbl) c.push(loop(-1)); return [merge([...f, blob(dbl ? 0.09 : 0.05, 0.13, 0.05, [dbl ? 0 : 0.04, 0.32, -0.04], 10)]), merge(c)]; };
  [[72, true], [288, true], [180, false]].forEach(([th, d]) => { const [f, a] = S(d); b.add({ part: d ? 'nhi-kep' : 'nhi-don', w: 'A', th, r: 0.12, y: 0.1, n: 1, ang: 0 }, mesh(f, tissue({ color: 0xf2e27a })), mesh(a, tissue({ color: 0xe8871a, rough: 0.85 }))); });
  return b;
}
function muopCai() {
  const b = new Bloom({ tilt: 34, stem: 1.6 }); b.stemY = -2.3;
  b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(sweep([[0, -2.28, 0], [0, -2.8, 0], [0, -3.6, 0.15]], 0.05, 12, 8), tissue({ color: 0x8aae5c })));
  const op = [[0.05, -2.32], [0.2, -2.05], [0.4, -1.4], [0.42, -1.0], [0.24, -0.4], [0.09, -0.08], [0.07, 0]], rnd = rng('md'), w = [];
  const body = tube({ prof: op, nu: 50, nv: 90, mod: (t, th, r, y) => [r * (1 + 0.05 * Math.cos(8 * th)), y] });
  const c = new THREE.CatmullRomCurve3(op.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  for (let i = 0; i < 190; i++) { const p = c.getPointAt(0.08 + rnd() * 0.72), s = 0.03 + rnd() * 0.035; w.push(placed(blob(s, s * 1.5, s * 1.2, [0, 0, 0], 7), rnd() * 360, p.x * 0.99, p.y)); }
  mdCalyx(b, 0); mdPetals(b);
  const st = [sweep([[0, -0.05, 0], [0, 0.2, 0], [0, 0.38, 0]], 0.05, 10, 8)], sg = [];
  ring(3, 0).forEach((t) => [-1, 1].forEach((s) => sg.push(placed(blob(0.055, 0.085, 0.1, [s * 0.05, 0.44, -0.1], 12), t, 0, 0))));
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(merge([body, ...w]), tissue({ color: 0x7fae4c, coat: 0.25 })), mesh(merge(st), tissue({ color: 0xc9d98a })), mesh(merge(sg), tissue({ color: 0x6da23f, rough: 0.9 })));
  b.cut(cutFace(mirror(op.map(([r, y]) => [r, y])), [[[0.05, -2.0], [0.2, -1.75], [0.31, -1.35], [0.32, -1.0], [0.17, -0.5], [0.03, -0.3], [-0.03, -0.3], [-0.17, -0.5], [-0.32, -1.0], [-0.31, -1.35], [-0.2, -1.75], [-0.05, -2.0]]], wall(), 0.002), ovulesAt([-1.75, -1.55, -1.35, -1.15, -0.95, -0.75, -0.58].flatMap((y, i) => [[0.1, y], [-0.1, y + 0.08]]), 0.062));
  return b;
}

// ── 13. Bưởi — Rutaceae ───────────────────────────────────────────────────
function buoi() { // dựng theo ảnh mẫu mổ thật: 4 cánh dày cong xuống, nhị dẹt dính thành dải, núm hình mũ
  const b = new Bloom({ tilt: 30, stem: 1 }); pedicel(b, 0.2, 1.3, '#7fa548', 0.05);
  const rnd = rng('buoi'), san = (th, y) => 0.035 * Math.sin(5 * th + 9 * y) + 0.028 * Math.sin(9 * th - 14 * y + 1) + 0.02 * Math.sin(17 * th + 21 * y);
  // đài hình chén nông, mặt sần vì túi tiết, miệng 4 thuỳ tù
  const k = tube({ prof: [[0.2, -0.08], [0.45, -0.03], [0.68, 0.1], [0.72, 0.3], [0.7, 0.44]], nu: 30, nv: 120, edge: (th) => 1 - 0.15 * (0.5 - 0.5 * Math.cos(4 * th)) - 0.02 * Math.sin(7 * th), mod: (t, th, r, y) => [r * (1 + san(th, y) + 0.05 * Math.cos(4 * th) * t), y] });
  b.add({ part: 'dai', w: 'K', fused: true, n: 4, ang: 0, lay: 52 }, mesh(k, tissue({ tex: { stops: [[0, '#7fa63c'], [0.5, '#9fbe48'], [1, '#bccd62']], veins: 0, vein: 'rgba(0,0,0,0)', spots: { n: 260, from: 0, to: 1, color: 'rgba(92,128,36,0.55)', r: 3, bump: true } }, glow: 0.06, coat: 0.15, bump: 1.6 })), fuzz(k, 120, -0.02, 0xf2f5da, 'kb'));
  const de = [[0.18, -0.06], [0.44, -0.01], [0.62, 0.1], [0.62, 0.2], [0.4, 0.22], [0, 0.22]]; b.add({ part: 'cuong', w: 'S', fixed: true }, mesh(lathe(de, 40), tissue({ color: 0xe9efc4 }))); b.cut(cutFace(mirror(de), [], pith(), 0.001));
  const tr = { stops: [[0, '#eef0cf'], [0.15, '#fbfaf0'], [0.9, '#fdfcf7'], [1, '#f1efd2']], veins: 9, parallel: true, vein: 'rgba(196,196,160,0.2)' };
  const ng = { stops: [[0, '#e4eab4'], [0.2, '#f7f6e6'], [0.9, '#faf8ee'], [1, '#e9e4bd']], veins: 5, parallel: true, vein: 'rgba(190,190,150,0.14)', spots: { n: 330, from: 0.03, to: 0.98, color: 'rgba(176,176,96,0.6)', r: 2.7, bump: true } };
  ring(4, 45).forEach((th, i) => { const d = [0, 9, -7, 4][i]; b.add({ part: 'canh', w: 'C', th, r: 0.56, y: 0.24, ang: 74 }, twoSided(petal({ L: [2.35, 2.2, 2.4, 2.25][i], W: [1.35, 1.25, 1.3, 1.4][i], claw: 0.5, m: 0.5, e: 0.5, er: 0.3, ek: 2, ang: [[0, 44], [0.22, 80 + d], [0.55, 104 + d], [0.85, 112 + d], [1, 74 + d]], cup: 0.42, ruf: 0.05, rn: 2, ph: i * 2, crisp: 0.009, wave: 0.05, pleat: 0.012, pn: 5, nu: 38, nv: 26 }), { tex: tr, glow: 0.22, bump: 1.4 }, { tex: ng, glow: 0.16, bump: 1.6 })); });
  // 25 nhị: chỉ nhị dẹt, trắng, dính nhau từ gốc thành 5 bó; bao phấn mảnh, cong queo
  let q = 0; ring(5, 0).forEach((th) => { const f = [], a = [], W = 5;
    for (let i = 0; i < W; i++, q++) { const da = (i - (W - 1) / 2) * 13.4, L = 1.62 + rnd() * 0.26, ng2 = 2 + rnd() * 5, sp = spine(L, [[0, -2], [0.6, 5], [1, ng2 + 5]]), pts = [0, 0.2, 0.45, 0.7, 0.88, 1].map((t) => { const p = sp(t); return [0, p.y, -p.r]; }), e = sp(1);
      const cn = sweep(pts, (t) => 0.05 * (1.1 - 0.12 * t - 0.62 * smooth(0.86, 1, t)), 20, 10); cn.scale(2.05, 1, 1); f.push(placed(cn, da, 0.56, 0));
      const ph = phanCong(0.36 + rnd() * 0.14, 0.085, { k: 0.3 + rnd() * 0.9, lech: (rnd() - 0.5) * 0.9, hat: 12, seed: 'pb' + q }); ph.translate(0, -0.06, 0); ph.rotateX(-(28 + rnd() * 62) * RAD); ph.rotateY((rnd() - 0.5) * 2.4); ph.translate(0, e.y, -e.r); a.push(placed(ph, da, 0.56, 0)); }
    const dich = (g) => g.translate(0, 0, 0.56); b.add({ part: 'nhi', w: 'A', th, r: 0.56, y: 0.2, n: W, ang: 6 }, mesh(dich(merge(f)), tissue({ color: 0xfbfaf1, glow: 0.2, rough: 0.5 })), mesh(dich(merge(a)), tissue({ color: 0xf2b21a, rough: 0.95, glow: 0.18 }))); });
  b.add({ part: 'dia', w: 'D', fixed: true }, mesh(lathe([[0.0, 0.2], [0.33, 0.2], [0.36, 0.27], [0.3, 0.33], [0.0, 0.33]], 40), tissue({ color: 0xe6ebb6, coat: 0.6 })));
  // bầu hình trứng ngược, phủ lông rất mịn; vòi trắng dày, loe ở đầu; núm dẹt lõm giữa
  const op = [[0.2, 0.3], [0.31, 0.5], [0.385, 0.78], [0.36, 1.0], [0.24, 1.12], [0.16, 1.16]], ov = lathe(op, 44), VT = 2.06;
  const nm = tube({ prof: [[0.15, VT - 0.03], [0.34, VT], [0.425, VT + 0.14], [0.39, VT + 0.29], [0.24, VT + 0.35], [0.1, VT + 0.33], [0.01, VT + 0.29]], nu: 34, nv: 64, mod: (t, th, r, y) => [r * (1 + 0.025 * Math.cos(6 * th) + 0.02 * Math.sin(4 * th + 1)), y + 0.012 * Math.sin(5 * th) * t] });
  b.add({ part: 'nhuy', w: 'G', n: 12, ang: 0, fused: true }, mesh(ov, tissue({ tex: { stops: [[0, '#b9cc52'], [0.6, '#a3c23e'], [1, '#bccf5c']], veins: 0, vein: 'rgba(0,0,0,0)', spots: { n: 260, from: 0, to: 1, color: 'rgba(120,150,40,0.3)', r: 2.4, bump: true } }, glow: 0.08, rough: 0.6 })), fuzz(ov, 900, 0.035, 0xffffff, 'ob'), mesh(sweep([[0, 1.12, 0], [0, 1.55, 0], [0, VT + 0.02, 0]], (t) => 0.165 + 0.01 * t + 0.045 * smooth(0.7, 1, t), 22, 20), tissue({ color: 0xf1f2d4, glow: 0.16 })), mesh(nm, tissue({ tex: { stops: [[0, '#c9d254'], [0.5, '#bccb3c'], [1, '#93ac2e']], veins: 0, vein: 'rgba(0,0,0,0)', spots: { n: 60, from: 0.1, to: 0.95, color: 'rgba(78,88,20,0.6)', r: 2.2 } }, coat: 0.3, rough: 0.55, glow: 0.08 })));
  const o1 = (s) => [[0.05, 0.56], [0.17, 0.6], [0.235, 0.78], [0.2, 0.96], [0.06, 1.0]].map(([u, y]) => [s * u, y]);
  b.cut(cutFace(mirror(op), [o1(1), o1(-1)], wall(), 0.002), ovulesAt([1, -1].flatMap((s) => [0.68, 0.78, 0.88].map((y) => [s * 0.1, y])), 0.042));
  return b;
}

// ── 14. Đào — Rosaceae ────────────────────────────────────────────────────
function dao() {
  const b = new Bloom({ tilt: 40, stem: 0.4 }); pedicel(b, 0.09, 0.35, '#7f8f4c', 0);
  const hp = [[0.09, 0], [0.2, 0.08], [0.25, 0.25], [0.3, 0.42]];
  const cup = tube({ prof: [...hp, [0.27, 0.42], [0.2, 0.24], [0.15, 0.1], [0.02, 0.05]], nu: 40, nv: 48 });
  b.add({ part: 'de', w: 'R', fixed: true }, mesh(cup, tissue({ tex: { stops: [[0, '#6f8a45'], [0.3, '#9a6a4e'], [0.5, '#a5483f'], [0.6, '#c98a3a'], [1, '#c9b04a']], veins: 5, vein: 'rgba(120,30,30,0.2)' } })), fuzz(tube({ prof: hp, nv: 40 }), 200, -0.035, 0xf5ead8, 'hd'));
  ring(5, 0).forEach((th) => b.add({ part: 'dai', w: 'K', th, r: 0.29, y: 0.4, ang: 62 }, mesh(petal({ L: 0.45, W: 0.33, claw: 0.85, m: 0.3, e: 0.6, er: 0.34, ek: 2, ang: [[0, 52], [1, 80]], cup: 0.2, nu: 14, nv: 10 }), green('#8b5a4a', '#7f9a55'))));
  const t = { stops: [[0, '#e8618f'], [0.2, '#f49ab9'], [0.7, '#fbc3d6'], [1, '#fdd6e2']], veins: 11, vein: 'rgba(210,60,110,0.26)' };
  ring(5, 36).forEach((th, i) => b.add({ part: 'canh', w: 'C', th, r: 0.29, y: 0.42, ang: 66 }, mesh(petal({ L: 1.6, W: 1.5, claw: 0.17, m: 0.6, e: 0.72, er: 0.24, ek: 2.3, notch: 0.02, ang: [[0, 40], [0.3, 66], [1, 76]], cup: 0.24, ruf: 0.05, ph: i * 2, nu: 28, nv: 22 }), tissue({ tex: t, glow: 0.2, sheen: 0.6, sheenColor: 0xffd6e4 }))));
  const rnd = rng('dao');
  for (let i = 0; i < 25; i++) { const wh = i < 10 ? 0 : i < 20 ? 1 : 2, th = wh === 0 ? i * 36 + 18 : wh === 1 ? (i - 10) * 36 : (i - 20) * 72 + 36, s = stamen({ L: [1.0, 0.8, 0.58][wh] + rnd() * 0.12, ang: [[0, [48, 24, -8][wh]], [1, [30, 16, 0][wh]]], r: 0.015, aL: 0.11, aW: 0.1, pose: 20 }); b.add({ part: 'nhi', w: 'A', th: th % 360, r: 0.28 - wh * 0.025, y: 0.42 - wh * 0.03, ang: 28 }, mesh(s.fil, tissue({ color: 0xf9cfda, glow: 0.15 })), mesh(s.an, tissue({ color: 0x9c2b50, rough: 0.85 }))); }
  const op = [[0.02, 0.06], [0.085, 0.12], [0.095, 0.22], [0.05, 0.33], [0.024, 0.4]], ov = lathe(op, 24);
  b.add({ part: 'nhuy', w: 'G', n: 1, ang: 0, fused: true }, mesh(ov, tissue({ color: 0xa9c46c })), fuzz(ov, 420, 0.05, 0xffffff, 'od'), mesh(sweep([[0, 0.38, 0], [0, 0.8, 0.02], [0, 1.3, 0.02]], 0.021, 16, 8), tissue({ color: 0xe6e9b4 })), mesh(blob(0.05, 0.03, 0.05, [0, 1.31, 0.02], 12), tissue({ color: 0xd9c94a, coat: 0.5 })));
  b.cut(cutFace(mirror(op), [oval(0.0, 0.2, 0.055, 0.09)], wall(), 0.002), ovulesAt([[0.024, 0.215, 1.5]], 0.024));
  // đế hoa hình chén bị bổ đôi: hai vách và đáy
  const side = (s) => [[0.09, 0], [0.2, 0.08], [0.25, 0.25], [0.3, 0.42], [0.27, 0.42], [0.2, 0.24], [0.15, 0.1], [0.0, 0.05], [0, 0]].map(([r, y]) => [s * r, y]);
  b.cut(cutFace(side(1), [], tissue({ color: 0xe9c9a0, glow: 0.2, sheen: 0 }), 0.001), cutFace(side(-1), [], tissue({ color: 0xe9c9a0, glow: 0.2, sheen: 0 }), 0.001));
  return b;
}

/** Bảng mẫu: mã → hàm dựng. Mã trùng `id` (và `variants[].id`) trong dữ liệu. */
// ── 15. Lay ơn — Iridaceae ────────────────────────────────────────────────
/** Uốn phần trên cao độ y0 thành cung tới y1 (nghiêng A độ về phía trước), phần trên nữa đi thẳng theo hướng đó. */
const uonOng = (g, y0, y1, A) => {
  const a1 = A * RAD, R = (y1 - y0) / a1, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y <= y0) continue; const a = Math.min(a1, (y - y0) / R), th = Math.max(0, y - y1); p.setY(i, y0 + R * Math.sin(a) + th * Math.cos(a) - z * Math.sin(a)); p.setZ(i, R * (1 - Math.cos(a)) + th * Math.sin(a) + z * Math.cos(a)); }
  g.computeVertexNormals(); return g;
};
function layOn() { // dựng theo ảnh mẫu mổ thật: ống bao hoa cong, 6 phiến lượn sóng, 3 nhị nép dưới phiến trên
  const b = new Bloom({ tilt: 34, stem: 0 }); b.dir = [-0.42, 0.2, 1]; const H0 = 1.15, H1 = 4, C = (g) => uonOng(g, H0, H1, 34);
  const la = { stops: [[0, '#86a85a'], [0.6, '#7d9c55'], [1, '#a88a68']], veins: 13, parallel: true, vein: 'rgba(225,238,180,0.3)' };
  [[180, 4.6, 2.5, 0.42, 7], [0, 3.8, 1.9, 0.36, 5]].forEach(([th, L, W, r, a]) => b.add({ part: 'la-bac', w: 'B', th, r, y: 0.02, ang: 6 }, mesh(petal({ L, W, claw: 0.72, m: 0.3, e: 0.12, er: 0.05, ek: 1, cup: 0.5, ang: [[0, 2], [0.5, a], [1, a + (th ? 16 : 5)]], crisp: 0.003, nu: 34, nv: 18 }), tissue({ tex: la, glow: 0.07 }))));
  // bao hoa: ống hẹp trắng xanh loe dần, 3 phiến ngoài + 3 phiến trong; phiến trong phía trên lớn nhất
  const ong = tube({ prof: [[0.2, 1.1], [0.23, 1.6], [0.32, 2.6], [0.52, 3.6], [0.78, 4.3]], nu: 40, nv: 60, mod: (t, th, r, y) => [r * (1 + 0.03 * Math.cos(6 * th)), y] });
  const mau = (hong) => ({ stops: [[0, '#dfe6bd'], [0.13, '#f5f0dc'], [hong, '#f8dcc8'], [hong + 0.2, '#f3a083'], [0.86, '#ec7a62'], [0.97, '#dc4f4a'], [1, '#c93a40']], veins: 17, vw: 0.75, spread: 0.5, vein: 'rgba(196,60,50,0.24)', fade: 0.9, crepe: 0.8 });
  const phien = [ // [góc, dài, rộng, họng nhạt, các góc nghiêng]
    [0, 6.6, 4.7, 0.22, [[0, 12], [0.4, 20], [0.75, 30], [1, 52]]], [120, 5.7, 3.7, 0.4, [[0, 14], [0.35, 36], [0.7, 66], [1, 98]]], [240, 5.8, 3.8, 0.4, [[0, 14], [0.35, 34], [0.7, 62], [1, 92]]],
    [60, 6.2, 4, 0.22, [[0, 14], [0.35, 34], [0.7, 58], [1, 88]]], [180, 5.7, 3.6, 0.4, [[0, 16], [0.35, 42], [0.7, 72], [1, 104]]], [300, 6.2, 4.1, 0.22, [[0, 14], [0.35, 32], [0.7, 60], [1, 94]]]];
  const cac = phien.map(([th, L, W, h, ang], i) => { const g = C(placed(petal({ L, W, ang, claw: 0.3, m: 0.62, e: 0.55, er: 0.24, ek: 1.7, cup: 0.18, ruf: 0.24, rn: 3.4, ph: i * 2.1 + 0.6, crisp: 0.022, wave: 0.05, pleat: 0.005, nu: 52, nv: 40 }), th, i < 3 ? 0.62 : 0.72, 3.95)); return twoSided(g, { tex: mau(h), glow: 0.2, bump: 1.4 }, { tex: mau(0.18), glow: 0.16, bump: 1.4 }); });
  // 3 nhị: chỉ nhị dính ở ống, vòng lên nằm song song dưới phiến trên; bao phấn dài, gốc hình mũi tên
  const fil = [], an = [];
  [[60, 0.36], [180, 0], [300, -0.36]].forEach(([th, x], i) => {
    const s = Math.sin(th * RAD) * 0.36, c = -Math.cos(th * RAD) * 0.36, E = [x, 6.55 + (i === 1 ? 0.35 : 0), -0.86 + (i === 1 ? 0.12 : 0)];
    fil.push(C(sweep([[s * 0.42, 1.12, c * 0.42], [s * 0.55, 2, c * 0.55], [s, 2.9, c], [s * 0.9 + x * 0.1, 3.8, c * 0.75 - 0.05], [x * 0.95, 5, -0.42], [x, 5.9, -0.72], E], (t) => 0.03 + 0.045 * smooth(0.1, 0.4, t) - 0.032 * t, 40, 9)));
    const n = (k) => sweep([[k * 0.075, -0.24, 0.02], [k * 0.05, 0.05, 0], [k * 0.05, 0.6, 0], [k * 0.03, 1.12, -0.02], [0, 1.26, -0.03]], (t) => 0.068 * Math.pow(Math.max(0.03, Math.sin(Math.PI * (0.08 + 0.9 * t))), 0.45), 20, 9), a = merge([n(1), n(-1)]);
    a.rotateX(-0.1); a.rotateZ(-x * 0.25); a.translate(E[0], E[1] + 0.04, E[2] + 0.07); an.push(C(a)); });
  const phan = { stops: [[0, '#d9a3bb'], [0.5, '#c07a9e'], [1, '#8c3a72']], veins: 3, parallel: true, vein: 'rgba(90,20,70,0.35)' };
  b.add({ part: 'bao-hoa', w: 'P', fused: true, n: 6, ang: 0 }, mesh(C(ong), tissue({ tex: { stops: [[0, '#c4d59a'], [0.4, '#e3e9c6'], [1, '#f4eedb']], veins: 13, parallel: true, vein: 'rgba(140,160,90,0.3)' }, glow: 0.14 })), cac);
  // nhị là phần riêng: gắp bao hoa ra thì nhị còn lại quanh vòi
  fil.forEach((g, i) => b.nhiRoi('bao-hoa', {}, mesh(g, tissue({ color: 0xf2eddb, glow: 0.18, rough: 0.5 })), mesh(an[i], tissue({ tex: phan, glow: 0.12, rough: 0.7 }))));
  // bầu dưới 3 góc tù, có rãnh; vòi mảnh vượt trên bao phấn, đầu chia 3 nhánh dẹt
  const op = [[0.1, 0], [0.25, 0.06], [0.32, 0.4], [0.31, 0.85], [0.22, 1.1], [0.1, 1.15]], ov = tube({ prof: op, nv: 72, nu: 34, mod: (t, th, r, y) => [r * (1 - 0.09 * Math.cos(3 * th) * Math.sin(Math.PI * t) - 0.035 * Math.cos(6 * th)), y] });
  const V = [0, 7.95, -1.18], nh = [[-0.46, 0.5, 0.12], [0.5, 0.42, 0.2], [0.06, 0.62, -0.3]].map(([x, y, z]) => { const g = sweep([[0, 0, 0], [x * 0.2, y * 0.5, z * 0.3], [x * 0.7, y * 0.98, z], [x * 1.25, y * 1.02, z * 1.25]], (t) => 0.026 + 0.055 * smooth(0.45, 0.95, t), 16, 9); return g.translate(...V); });
  b.add({ part: 'nhuy', w: 'G', n: 3, ang: 0, fused: true }, mesh(ov, tissue({ tex: { stops: [[0, '#6d9a35'], [1, '#93b552']], veins: 7, parallel: true, vein: 'rgba(60,100,30,0.35)' }, coat: 0.2, glow: 0.06 })), mesh(C(sweep([[0, 1.1, 0], [0, 2.6, 0], [0, 4.2, -0.22], [0, 6, -0.86], V], 0.036, 44, 8)), tissue({ color: 0xf0ecdd, glow: 0.2 })), mesh(C(merge(nh)), tissue({ color: 0xe6cfe0, glow: 0.2, rough: 0.8 })));
  const o1 = (s) => [[0.045, 0.18], [0.2, 0.24], [0.245, 0.5], [0.22, 0.88], [0.045, 0.96]].map(([u, y]) => [s * u, y]);
  b.cut(cutFace(mirror(op), [o1(1), o1(-1)], wall(), 0.002), ovulesAt([1, -1].flatMap((s) => [0.28, 0.4, 0.52, 0.64, 0.76, 0.87].map((y) => [s * 0.1, y])), 0.05));
  return b;
}

export const FLOWERS = {
  'dam-but': damBut, 'dua-can': duaCan, 'ca-doc-duoc': caDocDuoc, 'dau-van-trang': dauVan, 'cai-canh': caiCanh,
  'ich-mau': ichMau, 'bach-hop': bachHop, 'bach-hop:hong': lyHong, rieng, 'cuc-hoa-vang': cucOng, 'cuc-hoa-vang:luoi': cucLuoi, 'cuc-hoa-vang:cum': cucDau,
  'tieu-hoi': tieuHoi, 'tieu-hoi:cum': hoiTan, sen: () => sen(), 'muop-dang': muopCai, 'muop-dang:duc': muopDuc, buoi, dao, 'lay-on': layOn,
};

/** Dựng một mẫu; trả về Bloom đã tính sẵn tâm và cỡ (cm) để nơi dùng đặt máy quay. */
export function buildFlower(id) {
  const b = FLOWERS[id]();
  const box = new THREE.Box3(), tmp = new THREE.Box3();
  b.organs.forEach((o) => { if (o.userData.organ.w !== 'S') { o.updateWorldMatrix(true, true); box.union(tmp.setFromObject(o)); } });
  b.box = box; b.size = Math.max(...box.getSize(new THREE.Vector3()).toArray()); b.center = box.getCenter(new THREE.Vector3());
  return b;
}
