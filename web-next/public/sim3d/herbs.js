// ─────────────────────────────────────────────────────────────────────────
// 6 cây thuốc của Vườn dược liệu 3D, dựng bằng mã theo hình thái từng loài.
// Gốc toạ độ y = 0 là mặt đất; phần dưới đất (thân rễ, rễ củ) nằm ở y < 0 và
// lộ ra khi cây được nhổ lên. Kích thước theo đơn vị cảnh, KHÔNG theo tỉ lệ
// giữa các cây (cây thấp được phóng lớn cho dễ xem).
// ─────────────────────────────────────────────────────────────────────────
import { THREE, grid, spine, sweep, blob, lathe, merge, placed, mesh, tissue, leafMat, rng, lerp, clamp, petal, teeth, tube } from './botany.js';

const RAD = Math.PI / 180, V3 = THREE.Vector3;

/** Phiến lá có răng cưa / thuỳ / gốc hình tim. Mọc theo +Y, ngả ra −Z, mặt trên quay lên. */
function leaf(o) {
  const { L, W, ang = 60, m = 0.42, base = 0.1, tip = 0.04, heart = 0, serr = 0, sn = 14, lob = 0, ln = 3, cup = 0.12, wave = 0, nu = 22, nv = 10 } = o;
  const sp = spine(L, ang), a0 = (Array.isArray(ang) ? ang[0][1] : ang) * RAD;
  const w = (t) => (t < m ? lerp(base, 1, Math.pow(Math.sin(Math.PI / 2 * t / m), heart ? 0.55 : 0.9)) : lerp(tip, 1, Math.pow(Math.cos(Math.PI / 2 * (t - m) / (1 - m)), heart ? 1.15 : 0.95)));
  return grid(nu, nv, (u, q) => {
    const v = q * 2 - 1, av = Math.abs(v);
    let hw = w(u) * W / 2;
    if (serr) hw *= 1 - serr * ((u * sn) % 1) * av;
    if (lob) hw *= 1 - lob * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u * ln), 1.4) * av * (1 - u * 0.5);
    const t = u - heart * Math.pow(1 - u, 4) * Math.sin(Math.min(1, av * 1.25) * Math.PI / 2), s = sp(Math.max(0, t));
    let r = s.r, y = s.y; if (t < 0) { r += Math.sin(a0) * t * L; y += Math.cos(a0) * t * L; }
    const off = cup * hw * av * 1.2 + wave * Math.sin(u * 16 + v * 2) * av;
    return [v * hw, y + Math.sin(s.a) * off, -(r - Math.cos(s.a) * off)];
  });
}
/** Đặt một hình mọc theo +Y vào điểm p, hướng dir, mặt trên quay về up. */
function aim(g, p, dir, up = new V3(0, 1, 0), s = 1) {
  const y = dir.clone().normalize(), x = new V3().crossVectors(y, up).normalize(), z = new V3().crossVectors(x, y), h = g.clone();
  if (s !== 1) h.scale(s, s, s); h.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p)); return h;
}
const P = (r, th, y) => new V3(r * Math.sin(th * RAD), y, -r * Math.cos(th * RAD));
const bark = (color, dots = 0.25) => tissue({ color, rough: 0.9, sheen: 0, glow: 0.03, bump: 3, tex: { stops: [[0, color], [1, color]], veins: 0, spots: { n: 260, from: 0, to: 1, color: `rgba(60,34,12,${dots})`, r: 7, bump: true } } });
const rootlets = (from, n, len, rnd, r = 0.012) => Array.from({ length: n }, () => { const p = from(), a = rnd() * 6.28, d = 0.35 + rnd() * 0.7; return sweep([p, p.clone().add(new V3(Math.cos(a) * len * d * 0.4, -len * 0.45, Math.sin(a) * len * d * 0.4)), p.clone().add(new V3(Math.cos(a) * len * d * 0.6 + (rnd() - 0.5) * 0.1, -len * (0.8 + rnd() * 0.3), Math.sin(a) * len * d * 0.6))], (t) => r * (1.1 - t), 8, 5); });

/** Gừng: thân khí sinh do bẹ lá ôm nhau, lá hình mác xếp hai dãy, thân rễ phân nhánh có đốt. */
function ginger() {
  const g = new THREE.Group(), rnd = rng('gung'), st = [], lv = [], rz = [], joints = [], buds = [];
  const lf = leaf({ L: 0.95, W: 0.15, ang: [[0, 34], [0.5, 66], [1, 104]], m: 0.4, base: 0.35, tip: 0.02, cup: 0.35, nu: 20, nv: 6 });
  [[-0.34, 0.1, 1.75, 20], [0.02, -0.06, 2.05, -8], [0.36, 0.08, 1.6, 30], [0.12, 0.3, 1.2, 66]].forEach(([x, z, H, a], k) => {
    const lean = new V3((rnd() - 0.5) * 0.35, 0, (rnd() - 0.5) * 0.25), at = (t) => new V3(x + lean.x * t * t, -0.12 + (H + 0.12) * t, z + lean.z * t * t);
    st.push(sweep([0, 0.3, 0.65, 1].map(at), (t) => 0.05 * (1.15 - 0.8 * t), 22, 9));
    const n = Math.round(H * 6.2); for (let i = 0; i < n; i++) { const t = 0.24 + 0.76 * i / (n - 1), p = at(t), h = placed(lf, a + (i % 2) * 180 + (rnd() - 0.5) * 16, 0.02, 0, 0.72 + 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.95)) - (i === n - 1 ? 0.2 : 0)); h.translate(p.x, p.y, p.z); lv.push(h); }
    buds.push(k);
  });
  const knob = (x, y, z, rx, ry, rot, l) => { const b = blob(rx, ry, ry * 0.85, [0, 0, 0], 18); b.rotateZ(rot); b.translate(x, y, z); rz.push(b); for (let i = 1; i <= l; i++) { const t = i / (l + 1) * 2 - 1, q = Math.sqrt(1 - t * t); const tr = new THREE.TorusGeometry(1, 0.045, 6, 26); tr.rotateY(Math.PI / 2); tr.scale(rx * 0.35, ry * q, ry * 0.85 * q); tr.translate(t * rx, 0, 0); tr.rotateZ(rot); tr.translate(x, y, z); joints.push(tr); } };
  knob(0, -0.24, 0, 0.34, 0.15, 0.05, 4); knob(-0.4, -0.22, 0.08, 0.26, 0.13, -0.35, 3); knob(0.4, -0.2, 0.06, 0.27, 0.13, 0.4, 3); knob(0.14, -0.18, 0.24, 0.2, 0.12, 0.9, 2); knob(-0.18, -0.4, 0.05, 0.22, 0.12, 1.1, 2); knob(0.24, -0.42, -0.02, 0.2, 0.11, -0.8, 2); knob(-0.62, -0.1, 0.1, 0.14, 0.095, 0.9, 1); knob(0.62, -0.07, 0.08, 0.13, 0.09, 1.2, 1);
  g.add(mesh(merge(st), tissue({ tex: { stops: [[0, '#c77f6a'], [0.1, '#9db65a'], [1, '#5f9a3a']], veins: 5, parallel: true, vein: 'rgba(230,245,180,.25)' } })), mesh(merge(lv), leafMat('#4f9438', { vein: 'rgba(200,230,150,.5)', n: 16 })), mesh(merge(rz), bark('#c9a067')), mesh(merge(joints), tissue({ color: 0x8d6636, rough: 1, sheen: 0 })), mesh(merge(rootlets(() => new V3((rnd() - 0.5) * 1, -0.34, (rnd() - 0.5) * 0.2), 16, 0.34, rnd)), tissue({ color: 0xd9c19a, rough: 1 })));
  return { g, top: 2.15, depth: 0.78 };
}

/** Bạc hà: thân vuông ánh tía, lá mọc đối chéo chữ thập, răng cưa; hoa tím nhạt thành vòng ở nách lá. */
function mint() {
  const g = new THREE.Group(), rnd = rng('bacha'), st = [], lv = [], fl = [], rz = [];
  const lf = leaf({ L: 0.3, W: 0.15, ang: [[0, 48], [0.5, 74], [1, 100]], m: 0.38, base: 0.2, tip: 0.03, serr: 0.16, sn: 11, cup: 0.12, wave: 0.006, nu: 33, nv: 6 }), dot = petal({ L: 0.05, W: 0.035, claw: 0.4, ang: 50, nu: 4, nv: 4 });
  const goc = [[0, 0, 1.75], [-0.42, 0.16, 1.4], [0.4, 0.12, 1.5], [0.1, -0.34, 1.3], [-0.2, 0.42, 1.05], [0.3, 0.42, 1.2], [-0.3, -0.24, 1.55], [0.52, -0.2, 1.1]];
  goc.forEach(([x, z, H], k) => {
    const lx = (rnd() - 0.5) * 0.35, lz = (rnd() - 0.5) * 0.3, at = (t) => new V3(x + lx * t * t, -0.05 + H * t, z + lz * t * t);
    st.push(sweep([0, 0.35, 0.7, 1].map(at), (t) => 0.017 * (1.25 - 0.95 * t), 14, 4));
    const N = Math.round(H * 9.5); for (let i = 1; i <= N; i++) { const t = i / N, p = at(t), s = 1.1 * Math.sin(Math.PI * (0.16 + 0.72 * t)) + 0.08; for (const d of [0, 180]) { const h = placed(lf, k * 37 + (i % 2) * 90 + d, 0.02, 0, s); h.translate(p.x, p.y, p.z); lv.push(h); }
      if (i === N) for (const d of [45, 135, 225, 315]) { const h = placed(lf, k * 37 + d, 0.004, 0, 0.32); h.translate(p.x, p.y - 0.01, p.z); lv.push(h); }
      if (t > 0.45 && t < 0.9) for (let q = 0; q < 26; q++) { const a = q * 137.5, h = placed(dot, a, 0.018 + 0.04 * rnd(), (rnd() - 0.3) * 0.075, 1.15); h.translate(p.x, p.y, p.z); fl.push(h); } }
  });
  goc.slice(1).forEach(([x, z]) => rz.push(sweep([[0, -0.03, 0], [x * 0.45 + 0.03, -0.13, z * 0.45], [x * 0.9, -0.12, z * 0.9], [x, -0.055, z], [x, -0.02, z]], (t) => 0.021 - 0.009 * t ** 3, 18, 7))); // thân ngầm nối các gốc thân
  g.add(mesh(merge(st), tissue({ color: 0x7a5a52, glow: 0.04 })), mesh(merge(lv), leafMat('#3f9a45', { n: 7 })), mesh(merge(fl), tissue({ color: 0xc9a2df, glow: 0.12 })), mesh(merge([...rz, ...rootlets(() => { const [x, z] = goc[1 + Math.floor(rnd() * 7)], u = 0.35 + 0.55 * rnd(); return new V3(x * u + 0.015, -0.125, z * u); }, 34, 0.34, rnd, 0.009)]), tissue({ color: 0xe5dcc0, rough: 1 })));
  return { g, top: 1.85, depth: 0.5 };
}

/** Cam thảo: lá kép lông chim lẻ, hoa tím xếp chùm ở nách lá, rễ cọc dài màu nâu đỏ, ruột vàng. */
function licorice() {
  const g = new THREE.Group(), rnd = rng('camthao'), st = [], lv = [], fl = [], rt = [], cut = [];
  const lf = leaf({ L: 0.2, W: 0.125, ang: [[0, 8], [1, 20]], m: 0.5, base: 0.15, tip: 0.08, cup: 0.1, nu: 10, nv: 6 }), bl = petal({ L: 0.075, W: 0.05, claw: 0.4, m: 0.6, ang: [[0, 30], [1, 70]], cup: 0.4, nu: 6, nv: 5 });
  [[0, 0, 1.95], [-0.22, 0.1, 1.55], [0.24, 0.06, 1.65]].forEach(([x, z, H], k) => {
    const lx = (k - 0.6) * 0.3 * (k ? 1 : 0.3), at = (t) => new V3(x + (k === 1 ? -0.35 : k === 2 ? 0.35 : lx) * t * t, -0.05 + H * t, z + (rnd() * 0 + 0.05) * t);
    st.push(sweep([0, 0.35, 0.7, 1].map(at), (t) => 0.036 * (1.2 - 0.85 * t), 16, 8));
    const N = Math.round(H * 5.4); for (let i = 1; i <= N; i++) {
      const t = 0.12 + 0.88 * i / N, o = at(t), th = i * 137.5 + k * 50, len = 0.72 * Math.sin(Math.PI * (0.25 + 0.6 * t)) + 0.1, rs = spine(len, [[0, 48], [1, 86]]), q = (s) => { const w = rs(s); return P(w.r, th, w.y).add(o); };
      st.push(sweep([0, 0.35, 0.7, 1].map(q), 0.0085, 10, 5));
      const pairs = 5; for (let j = 1; j <= pairs; j++) { const s = 0.24 + 0.72 * j / (pairs + 0.6), p = q(s), d = q(Math.min(1, s + 0.04)).sub(q(s - 0.04)).normalize(), side = new V3().crossVectors(d, new V3(0, 1, 0)).normalize(); for (const e of [-1, 1]) lv.push(aim(lf, p, side.clone().multiplyScalar(e).addScaledVector(d, 0.42), new V3(0, 1, 0), 0.8 + 0.3 * len)); }
      lv.push(aim(lf, q(1), q(1).sub(q(0.92)), new V3(0, 1, 0), 0.9 + 0.3 * len));
      if (t > 0.45 && i % 2) { const hl = 0.42, c = (s) => P(0.05 + 0.14 * s, th + 40, hl * s).add(o); st.push(sweep([0, 0.5, 1].map(c), 0.009, 8, 5)); for (let j = 0; j < 30; j++) { const s = 0.3 + 0.7 * j / 30, h = placed(bl, j * 137.5, 0.01, 0, 1.15 - 0.55 * s), w = c(s); h.translate(w.x, w.y, w.z); fl.push(h); } }
    }
  });
  [[-0.22, 0.1], [0.24, 0.06]].forEach(([x, z]) => rt.push(sweep([[0, -0.1, 0], [x * 0.55, -0.13, z * 0.5], [x, -0.05, z], [x, 0.03, z + 0.002]], (t) => 0.052 - 0.007 * t, 14, 10))); // cổ rễ nối các thân
  const tap = (pts, r) => rt.push(sweep(pts.map((p) => new V3(...p)), (t) => r * (1.08 - 0.62 * t) * (1 + 0.05 * Math.sin(t * 40)), 40, 12));
  tap([[0, 0.02, 0], [0.03, -0.35, 0.02], [-0.05, -0.75, 0.05], [0.02, -1.12, 0.02]], 0.085); tap([[0, -0.08, 0], [0.3, -0.2, 0.05], [0.62, -0.26, 0.1]], 0.045); tap([[0, -0.12, 0], [-0.26, -0.32, 0.06], [-0.46, -0.62, 0.05]], 0.05); tap([[0.02, -0.4, 0], [0.2, -0.62, 0.04], [0.32, -0.92, 0]], 0.036);
  const c1 = new THREE.CircleGeometry(0.03, 18); c1.rotateY(Math.PI / 2); c1.translate(0.625, -0.26, 0.1); cut.push(c1);
  g.add(mesh(merge(st), tissue({ color: 0x6f8f45 })), mesh(merge(lv), leafMat('#5b9c3e', { n: 6 })), mesh(merge(fl), tissue({ color: 0x9a6cc8, glow: 0.12 })), mesh(merge(rt), bark('#8a4b2c')), mesh(merge(cut), tissue({ color: 0xf0cf5a, glow: 0.2 })));
  return { g, top: 2.1, depth: 1.25 };
}

/** Nhân sâm: một thân, vòng lá kép chân vịt 5 lá chét, tán quả đỏ ở giữa, rễ củ phân nhánh hình người. */
function ginseng() {
  const g = new THREE.Group(), rnd = rng('sam'), st = [], lv = [], be = [], rt = [], rg = [];
  const H = 0.95, o = new V3(0, H, 0), lf = leaf({ L: 0.62, W: 0.27, ang: [[0, 2], [0.5, 10], [1, 30]], m: 0.52, base: 0.08, tip: 0.02, serr: 0.12, sn: 15, cup: 0.1, nu: 45, nv: 6 });
  st.push(sweep([[0, -0.08, 0], [0.02, 0.4, 0.01], [0, H, 0]], 0.034, 14, 10));
  for (let i = 0; i < 5; i++) { const th = i * 72 + 12, sp = spine(0.55, [[0, 42], [1, 72]]), q = (s) => { const w = sp(s); return P(w.r, th, w.y).add(o); }; st.push(sweep([0, 0.5, 1].map(q), 0.017, 10, 7));
    const e = q(1); [[0, 1], [38, 0.9], [-38, 0.9], [76, 0.56], [-76, 0.56]].forEach(([d, s]) => { const dir = P(1, th + d, -0.1 - 0.12 * Math.abs(d) / 76); lv.push(aim(lf, e, dir, new V3(0, 1, 0), s)); }); }
  st.push(sweep([[0, H, 0], [0.01, H + 0.3, 0.01], [0, H + 0.56, 0]], 0.013, 10, 7));
  for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + 0.5) / 34 * 0.86, a = i * 137.5, r = Math.sqrt(1 - y * y), p = P(0.17 * r, a, H + 0.56 + 0.17 * y); st.push(sweep([[0, H + 0.56, 0], p], 0.004, 2, 4)); be.push(blob(0.045, 0.038, 0.045, p.toArray(), 12)); }
  const R = (pts, r, k = 0.8) => rt.push(sweep(pts.map((p) => new V3(...p)), (t) => r * (1 - k * Math.pow(t, 1.3)) * (0.86 + 0.14 * Math.min(1, t * 8)), 34, 14));
  R([[0, -0.16, 0], [0.01, -0.4, 0.01], [0.0, -0.66, 0]], 0.145, 0.25); R([[0.02, -0.58, 0], [0.12, -0.86, 0.02], [0.17, -1.2, 0]], 0.09, 0.9); R([[-0.02, -0.58, 0], [-0.13, -0.84, 0.03], [-0.14, -1.14, 0.02]], 0.095, 0.9); R([[0.09, -0.3, 0], [0.32, -0.42, 0.03], [0.42, -0.72, 0.02]], 0.055, 0.88); R([[-0.09, -0.32, 0], [-0.3, -0.46, 0.04], [-0.44, -0.66, 0.03]], 0.052, 0.88);
  rt.push(sweep([[0.02, -0.02, 0], [-0.03, -0.09, 0], [0.01, -0.18, 0]], (t) => 0.05 + 0.018 * Math.sin(t * 26), 24, 10)); // cổ rễ có vết sẹo thân
  for (let i = 0; i < 9; i++) { const t = new THREE.TorusGeometry(0.139 - (i > 5 ? 0.006 * (i - 5) : 0), 0.005, 5, 32); t.rotateX(Math.PI / 2 + (rnd() - 0.5) * 0.12); t.translate(0.004, -0.24 - i * 0.035, 0.005); rg.push(t); }
  const tips = [[0.17, -1.12, 0], [-0.14, -1.05, 0.02], [0.41, -0.68, 0.02], [-0.42, -0.62, 0.03], [0.1, -0.9, 0.02], [-0.1, -0.86, 0.03]];
  g.add(mesh(merge(st), tissue({ color: 0x7f9a4a })), mesh(merge(lv), leafMat('#3f8a3a', { n: 8 })), mesh(merge(be), tissue({ color: 0xd3202a, coat: 0.8, rough: 0.35, glow: 0.12 })), mesh(merge(rt), bark('#e2c99a', 0.12)), mesh(merge(rg), tissue({ color: 0xa98652, rough: 1 })), mesh(merge(rootlets(() => new V3(...tips[Math.floor(rnd() * 6)]), 26, 0.3, rnd, 0.011)), tissue({ color: 0xdcc394, rough: 1 })));
  return { g, top: 1.75, depth: 1.45 };
}

/** Cúc hoa: thân phân nhánh, lá xẻ thuỳ có răng, nhiều cụm hoa đầu vàng. */
function chrysanth() {
  const g = new THREE.Group(), rnd = rng('cuc'), st = [], lv = [], ray = [], dk = [], cup = [];
  const lf = leaf({ L: 0.52, W: 0.4, ang: [[0, 46], [0.5, 72], [1, 96]], m: 0.5, base: 0.12, tip: 0.18, lob: 0.62, ln: 2.6, serr: 0.1, sn: 16, cup: 0.12, nu: 48, nv: 10 });
  const rp = petal({ L: 0.21, W: 0.062, claw: 0.35, m: 0.45, e: 0.8, er: 0.12, teeth: 0.04, ang: [[0, 50], [0.4, 78], [1, 94]], cup: 0.15, nu: 8, nv: 6 }), rp2 = petal({ L: 0.16, W: 0.055, claw: 0.35, m: 0.45, e: 0.8, er: 0.12, ang: [[0, 34], [0.4, 60], [1, 76]], cup: 0.2, nu: 8, nv: 6 });
  const head = (p, d, s) => { const put = (q) => aim(q, p, d, new V3(0.01, 0.02, 1), s), r = [], k = []; for (let i = 0; i < 17; i++) r.push(placed(rp, i * 360 / 17, 0.07, 0.035)); for (let i = 0; i < 13; i++) r.push(placed(rp2, i * 360 / 13 + 9, 0.06, 0.045)); for (let i = 0; i < 70; i++) { const q = Math.sqrt((i + 0.5) / 70); k.push(placed(blob(0.0085, 0.02, 0.0085, [0, 0, 0], 5), i * 137.508, 0.075 * q, 0.062 + 0.022 * (1 - q * q))); } ray.push(put(merge(r))); dk.push(put(merge(k))); cup.push(put(lathe([[0.012, -0.02], [0.05, -0.012], [0.082, 0.02], [0.076, 0.05], [0, 0.066]], 18))); };
  [[0, 0, 1.3], [-0.22, 0.12, 1.1], [0.25, 0.08, 1.2], [0.04, -0.25, 1.15]].forEach(([x, z, H], k) => {
    const lx = x * 1.1, lz = z * 1.1, at = (t) => new V3(x + lx * t * t, -0.05 + H * t, z + lz * t * t);
    st.push(sweep([0, 0.35, 0.7, 1].map(at), (t) => 0.035 * (1.2 - 0.6 * t), 14, 8));
    const N = Math.round(H * 8); for (let i = 1; i <= N; i++) { const t = 0.1 + 0.84 * i / N, p = at(t), h = placed(lf, i * 137.5 + k * 80, 0.02, 0, 1.02 - 0.5 * t); h.translate(p.x, p.y, p.z); lv.push(h); }
    for (let i = 0; i < 5; i++) { const o = at(0.72 + i * 0.07), a = i * 137.5 + k * 60, e = i === 4 ? at(1).add(new V3(0, 0.2, 0)) : P(0.3 + rnd() * 0.12, a, 0.3 + rnd() * 0.14).add(o), mid = o.clone().lerp(e, 0.5).add(new V3(0, -0.05, 0)); st.push(sweep([o, mid, e], 0.012, 8, 6)); head(e, e.clone().sub(mid).normalize().add(new V3(0, 0.9, 0.35)), 0.9 + rnd() * 0.3); }
  });
  g.add(mesh(merge(st), tissue({ color: 0x6b8a44 })), mesh(merge(lv), leafMat('#4c8b45', { n: 5 })), mesh(merge(ray), tissue({ tex: { stops: [[0, '#d9a91a'], [0.4, '#f6c81c'], [1, '#ffdc3a']], veins: 3, parallel: true, vein: 'rgba(180,120,0,.25)' }, glow: 0.16 })), mesh(merge(dk), tissue({ color: 0xd99a14, glow: 0.1 })), mesh(merge(cup), tissue({ color: 0x7d9a55 })), mesh(merge(rootlets(() => P(0.12 * rnd(), rnd() * 360, -0.03), 40, 0.45, rnd, 0.013)), tissue({ color: 0xc9ac80, rough: 1 })));
  return { g, top: 1.85, depth: 0.6 };
}

/** Diếp cá: lá hình tim mọc so le, bông hoa vàng nhạt với 4 lá bắc trắng như cánh hoa, thân rễ bò. */
function fishmint() {
  const g = new THREE.Group(), rnd = rng('diepca'), st = [], lv = [], br = [], sp = [], rz = [];
  const lf = leaf({ L: 0.44, W: 0.42, ang: [[0, 58], [0.6, 82], [1, 104]], m: 0.24, base: 0.55, tip: 0.02, heart: 0.2, cup: 0.1, nu: 22, nv: 14 }), bc = petal({ L: 0.17, W: 0.11, claw: 0.35, m: 0.55, e: 0.6, er: 0.25, ang: [[0, 74], [1, 92]], cup: 0.12, nu: 10, nv: 8 });
  for (let k = 0; k < 9; k++) {
    const a = k * 137.5, r = 0.2 + 0.09 * k, b = P(k ? r : 0, a, 0), H = 0.62 + rnd() * 0.36, lean = P(0.16, a + 30, 0), at = (t) => b.clone().addScaledVector(lean, t * t).setY(-0.06 + H * t);
    st.push(sweep([0, 0.35, 0.7, 1].map(at), (t) => 0.024 * (1.2 - 0.5 * t), 12, 8));
    for (let i = 1; i <= 5; i++) { const t = 0.2 + 0.72 * i / 5, p = at(t), th = a + i * 180 + (rnd() - 0.5) * 60, pe = spine(0.17, [[0, 30], [1, 58]]), q = (s) => { const w = pe(s); return P(w.r, th, w.y).add(p); }; st.push(sweep([0, 0.5, 1].map(q), 0.0095, 6, 5)); const e = q(1), h = placed(lf, th, 0, 0, 1.08 - 0.42 * t); h.translate(e.x, e.y, e.z); lv.push(h); }
    if (k % 2 === 0) { const t = at(1), u = t.clone().add(new V3(0, 0.17, 0)); st.push(sweep([t, u], 0.011, 3, 6)); for (let i = 0; i < 4; i++) { const h = placed(bc, i * 90 + a, 0.012, 0); h.translate(u.x, u.y, u.z); br.push(h); } for (let i = 0; i < 80; i++) { const y = i / 80, c = blob(0.0105, 0.0105, 0.0105, [0, 0, 0], 5), w = P(0.024 * (1 - 0.35 * y), i * 137.5, 0.015 + 0.17 * y); c.translate(u.x + w.x, u.y + w.y, u.z + w.z); sp.push(c); } }
    if (k) rz.push(sweep([P(0, a, -0.08), P(r * 0.5, a + 14, -0.14), P(r * 0.95, a, -0.08), b.clone().setY(-0.02), b.clone().setY(0.02)], 0.021, 20, 7));
  }
  g.add(mesh(merge(st), tissue({ color: 0x9a5a4e })), mesh(merge(lv), leafMat('#4d9348', { vein: 'rgba(235,190,170,.5)', n: 4 })), mesh(merge(br), tissue({ color: 0xf6f5ea, glow: 0.16 })), mesh(merge(sp), tissue({ color: 0xe6d977, glow: 0.1 })), mesh(merge([...rz, ...rootlets(() => { const k = 1 + Math.floor(rnd() * 8), u = 0.1 + 0.8 * rnd(); return P((0.2 + 0.09 * k) * u, k * 137.5 + 14 * Math.sin(Math.PI * u), -0.08 - 0.055 * Math.sin(Math.PI * u)); }, 40, 0.28, rnd, 0.009)]), tissue({ color: 0xeee3c8, rough: 1 })));
  return { g, top: 1.25, depth: 0.45 };
}

const HERBS = { ginger, mint, licorice, ginseng, chrysanth, fishmint };
/** → { g: Group (mặt đất ở y = 0), top: chiều cao, depth: phần dưới đất } */
export const buildHerb = (id) => HERBS[id]();

/** Lá cỏ rải ngẫu nhiên (InstancedMesh, một lần vẽ). keep(x,z) quyết định chỗ được mọc. */
export function grass(n, keep, seed = 'co') {
  const blade = grid(4, 1, (u, v) => [(v - 0.5) * 0.035 * (1 - u), u * 0.24, -0.1 * u * u]), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.5 });
  const im = new THREE.InstancedMesh(blade, mat, n), rnd = rng(seed), M = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n;) { const r = 2 + 17 * Math.pow(rnd(), 0.6), a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!keep(x, z)) continue; M.position.set(x, 0, z); M.rotation.set(0, rnd() * 6.28, 0); M.scale.setScalar(0.6 + rnd() * 0.9); M.updateMatrix(); im.setMatrixAt(i, M.matrix); im.setColorAt(i, c.setHSL(0.24 + rnd() * 0.06, 0.45 + rnd() * 0.15, 0.24 + rnd() * 0.14)); i++; }
  im.receiveShadow = true; im.raycast = () => {}; return im;
}

/** Vân đất / cỏ / gỗ vẽ bằng canvas. */
export function groundTex(kind, rx = 1, ry = 1) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), rnd = rng(kind), pal = { dat: ['#5b3d27', ['#3f2816', '#7a5638', '#8e6a48', '#2f1d10']], co: ['#5b8a3c', ['#4b7a31', '#6f9d48', '#3f6b2a', '#83ab57']], go: ['#8d6a45', ['#7a5936', '#a07c54', '#6b4c2d', '#94714b']] }[kind];
  x.fillStyle = pal[0]; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { x.fillStyle = pal[1][Math.floor(rnd() * 4)]; x.globalAlpha = 0.25 + rnd() * 0.5; const px = rnd() * S, py = rnd() * S; if (kind === 'go') x.fillRect(px, py, 30 + rnd() * 130, 1 + rnd() * 1.6); else if (kind === 'co') x.fillRect(px, py, 1.5, 4 + rnd() * 9); else { x.beginPath(); x.arc(px, py, 1 + rnd() * 5 * rnd(), 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
