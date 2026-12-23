// ─────────────────────────────────────────────────────────────────────────
// Hoa TRÊN CÀNH: cách các hoa, nụ, lá sắp xếp trên trục của từng loài.
//
// Kiểu cụm hoa, số hoa, cỡ lá, cách mọc lá theo mô tả chi/loài trong Flora of
// China. Vị trí cụ thể của từng hoa, từng lá là phần dựng hình cho dễ quan sát.
// Trục +Y là chiều mọc của cành; mỗi hoa lấy từ mẫu hoa đơn ở flowers.js, giảm
// lưới, dùng chung hình và chất liệu nên cả cành vẫn nhẹ.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, petal, tube, teeth, sweep, blob, merge, tissue, mesh, leafMat, rng, lerp, chiTiet } from './botany.js';
import { Bloom, FLOWERS, green } from './flowers.js';

const RAD = Math.PI / 180, V = (p) => new THREE.Vector3(...p);
const huong = (th, a) => [Math.sin(th * RAD) * Math.sin(a * RAD), Math.cos(a * RAD), -Math.cos(th * RAD) * Math.sin(a * RAD)]; // góc θ quanh trục, nghiêng a khỏi trục

/** Lấy một hoa đơn làm khuôn: gộp mọi bộ phận theo chất liệu. */
function khuon(id, k = 0.45) {
  chiTiet(k); const b = FLOWERS[id](); chiTiet(1); b.root.updateMatrixWorld(true); const G = new Map();
  b.organs.forEach((o) => { if (o.userData.organ.w === 'S') return; (o.userData.body || o).traverse((m) => { if (!m.isMesh) return; const t = m.material, key = [t.map?.uuid, t.color.getHex(), t.roughness, t.side].join(); if (!G.has(key)) G.set(key, { mat: t, gs: [] }); G.get(key).gs.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); }); });
  return [...G.values()].map(({ mat, gs }) => { mat.emissiveIntensity = Math.max(0.06, mat.emissiveIntensity * 2); return { geo: merge(gs), mat }; }); // hoa che bóng nhau: bù sáng cho cánh khỏi xám
}
const manh = (...ds) => ds.map(([geo, mat]) => ({ geo, mat }));
/** Nụ: các cánh cuộn kín; xoan = độ vặn, khia = rãnh giữa hai cánh. */
function nuHoa({ r, L, m = 0.55, tu = 0.7, xoan = 0, khia = 5, tex, dai, y0 = 0 }) {
  const than = tube({ prof: [[r * 0.4, y0], [r * 0.86, y0 + L * m * 0.45], [r, y0 + L * m], [r * tu, y0 + L * (m + 1) / 2], ...(tu > 0.8 ? [[r * 0.45, y0 + L * 0.95]] : []), [0.01, y0 + L]], nu: 24, nv: 50, mod: (t, th, q, y) => { const z = ((th / (2 * Math.PI)) * khia + t * xoan) % 1, d = Math.min(z, 1 - z); return [q * (1 - 0.07 * Math.exp(-((d / 0.07) ** 2)) + (xoan ? 0.08 * z : 0)), y]; } });
  const out = [[than, tissue({ tex, glow: 0.25, trans: 0.5, bump: 0.8 })]];
  if (dai) out.push([tube({ prof: dai.prof, edge: teeth(dai.n ?? 5, dai.sau ?? 0.35, dai.k ?? 1), nu: 14, nv: 50 }), dai.mat]);
  return manh(...out);
}

class Canh extends Bloom {
  constructor(o) { super(o); this.lean = o.lean; this.dir = o.dir; }
  /** Đặt khuôn tại p, trục hoa hướng d; phía lưng hoa (θ = 0) quay lên trên. */
  dat(part, tpl, p, d, k = 1) {
    const Y = V(d).normalize(); let up = new THREE.Vector3(0, 1, 0); if (Math.abs(Y.y) > 0.98) up = new THREE.Vector3(0, 0, -1);
    const Z = up.addScaledVector(Y, -up.dot(Y)).normalize().negate(), X = new THREE.Vector3().crossVectors(Y, Z), g = new THREE.Group();
    tpl.forEach((t) => g.add(mesh(t.geo, t.mat))); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.position.set(...p); g.scale.setScalar(k);
    this.add({ part, w: part === 'hoa' ? 'H' : 'N', fixed: true }, g); return this;
  }
  /** Cuống cong từ a tới gốc hoa p, vào hoa theo hướng d. */
  cuong(list, r, mat) { this.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(list.map(([a, p, d]) => { const l = V(a).distanceTo(V(p)), q = V(p).addScaledVector(V(d).normalize(), -l * 0.35); return sweep([a, V(a).lerp(q, 0.55), q, V(p).addScaledVector(V(d).normalize(), l * 0.02)], r, 10, 7); })), mat)); return this; }
  truc(pts, r, mat, sides = 12) { this.add({ part: 'truc', w: 'T', fixed: true }, mesh(sweep(pts, r, 40, sides), mat)); return this; }
  /** Lá có cuống, đính ở góc θ, cao y trên trục đứng. canh: cuống có cánh (họ Cam). */
  la(mat, o) { // lá hướng về phía sau trục thì vểnh hơn, đỡ che hoa
    const { L, W, pet = 1, th = 0, y = 0, r = 0.1, a = 50, cong = 38, rp = 0.06, col = 0x86a357, x = 0, z = 0, canh, ...q } = o, e = [0, pet * Math.cos(a * RAD), -pet * Math.sin(a * RAD)];
    const base = { claw: 0.3, m: 0.36, e: 0.12, er: 0.05, ek: 1, cup: 0.1, crisp: 0.003, wave: 0.02, pleat: 0.002, nu: 34, nv: 12, ph: th + y };
    const g = [petal({ ...base, ...q, L, W, ang: [[0, a], [0.5, a + cong * 0.55], [1, a + cong]] }).translate(...e)]; if (canh) g.push(petal({ L: pet, W: canh, claw: 0.15, m: 0.75, e: 0.7, er: 0.2, ang: a, cup: 0.1, nu: 14, nv: 10 }));
    const h = this.add({ part: 'la', w: 'L', fixed: true, th, r, y }, mesh(merge(g), mat), mesh(sweep([[0, 0, 0], [0, e[1] * 0.45, e[2] * 0.55], e], rp, 8, 7), tissue({ color: col }))); h.position.x += x; h.position.z += z; return this;
  }
}
/** Lá kép hay lá xẻ chân vịt, nằm ngang quanh trục +Y: list [góc, dài, rộng, lệch ra]. */
const laXoe = (list, mat, o = {}) => manh([merge(list.map(([th, L, W, off = 0], i) => { const g = petal({ claw: 0.35, m: 0.4, e: 0.15, er: 0.06, ek: 1, cup: 0.1, crisp: 0.004, wave: 0.025, pleat: 0.002, nu: 30, nv: 12, ph: i, ...o, L, W, ang: [[0, 80], [0.5, 90], [1, 108]] }); g.translate(0, 0, -off); g.rotateY(-th * RAD); return g; })), mat], [merge(list.map(([th, , , off = 0]) => sweep([[0, 0, 0], [0, 0.01, -off * 0.5 - 0.05], [0, 0, -off - 0.12]], 0.07, 4, 6).rotateY(-th * RAD))), mat]);
const vang = (stops, vein) => ({ stops, veins: 7, vein });
const xanh = (c, o = {}) => tissue({ color: c, glow: 0.04, ...o });

// ── Hoa đơn độc ở nách lá ──────────────────────────────────────────────────
function damBut() {
  const b = new Canh({ tilt: 4, lean: -10, dir: [0.1, 0.34, 1] }), F = khuon('dam-but', 0.6), M = leafMat('#33591f', { n: 6, coat: 0.45, rough: 0.45, vein: 'rgba(180,204,116,0.3)' });
  b.truc([[0.4, -13, 0], [0, -5, 0], [0.1, 4, 0], [0, 12.5, 0]], (t) => 0.32 - 0.18 * t, xanh(0x7d7a4e, { rough: 0.8 }));
  [[-11, 100, 1], [-7.5, 244, 1.05], [-4, 28, 1], [-0.5, 172, 0.55], [3, 296, 0.95], [6.2, 80, 0.85], [9, 224, 0.7], [11, 10, 0.5], [12.2, 150, 0.35]].forEach(([y, th, k]) => b.la(M, { L: 8.6 * k, W: 5.4 * k, pet: 1.8 * k, th, y, r: 0.2, a: 52, cong: 50, serr: 0.1, sn: 12, rp: 0.08 }));
  const d = [0.32, -0.12, 1], p = [1.6, -0.4, 4.4]; b.dat('hoa', F, p, d);
  const bud = nuHoa({ r: 0.85, L: 4.4, m: 0.5, xoan: 1.6, tex: vang([[0, '#8f0a1a'], [1, '#d81828']], 'rgba(255,150,170,0.25)'), dai: { prof: [[0.3, 0], [0.86, 0.5], [0.98, 1.5], [0.84, 2.6]], sau: 0.45, mat: green('#5b8d3b', '#8fb95c') } });
  const n1 = [-3.4, 5.6, 2.4], n2 = [2.2, 9.2, 1.6], n3 = [-1.2, 11.6, 1]; b.dat('nu', bud, n1, [-0.6, 0.6, 0.55], 0.95).dat('nu', bud, n2, [0.5, 0.9, 0.4], 0.6).dat('nu', bud, n3, [-0.4, 1, 0.4], 0.4);
  return b.cuong([[[0, -0.5, 0], p, d], [[0, 3, 0], n1, [-0.6, 0.6, 0.55]], [[0, 6.2, 0], n2, [0.5, 0.9, 0.4]], [[0, 9, 0], n3, [-0.4, 1, 0.4]]], 0.12, xanh(0x7ea04c));
}
function duaCan() {
  const b = new Canh({ tilt: 14, lean: 6, dir: [0, 0.42, 1] }), F = khuon('dua-can', 0.55), M = leafMat('#37621f', { n: 10, coat: 0.45, rough: 0.42, vein: 'rgba(214,228,170,0.4)' }), T = xanh(0x8a9a58);
  b.truc([[0, -9, 0], [0.1, -4, 0], [0, 1.2, 0]], (t) => 0.2 - 0.07 * t, T);
  [[-7.6, 80, 1], [-4.8, 170, 1.05], [-2.2, 80, 0.95], [-0.2, 170, 0.7], [0.9, 80, 0.45]].forEach(([y, th, k]) => [0, 180].forEach((q) => b.la(M, { L: 5.4 * k, W: 2.4 * k, pet: 0.35, th: th + q, y, r: 0.12, a: 52, cong: 42, claw: 0.25, m: 0.6, e: 0.45, er: 0.14, ek: 2 })));
  const d1 = [0.25, 0.75, 0.75], d2 = [-0.75, 0.55, 0.6], d3 = [0.95, 0.5, 0.5], q = [[0.3, 1.6, 0.35], [-1, -0.9, 0.7], [1, -1.2, 0.6]];
  const bud = nuHoa({ r: 0.2, L: 1.3, m: 0.4, xoan: 1.4, y0: 1.7, tex: vang([[0, '#d86aa4'], [1, '#ee9cc6']], 'rgba(180,40,110,0.2)') }); bud.push(...manh([sweep([[0, 0, 0], [0, 1, 0], [0, 1.9, 0]], (t) => 0.07 + 0.06 * t, 12, 10), tissue({ color: 0xdcbfa6 })]));
  b.dat('hoa', F, q[0], d1).dat('hoa', F, q[1], d2, 0.95).dat('nu', bud, q[2], d3);
  return b.cuong([[[0, 1, 0], q[0], d1], [[0, -2.2, 0], q[1], d2], [[0, -2.2, 0], q[2], d3]], 0.05, T);
}
function caDocDuoc() {
  const b = new Canh({ tilt: 4, dir: [0, 0.36, 1] }), F = khuon('ca-doc-duoc', 0.6), M = leafMat('#49672d', { n: 5, rough: 0.6, vein: 'rgba(196,206,150,0.3)' }), T = xanh(0x5d4766, { rough: 0.5 });
  b.truc([[0, -17, 0], [0.2, -8, 0], [0, 0, 0]], (t) => 0.7 - 0.15 * t, T).truc([[0, -0.4, 0], [-3.4, 3, -0.6], [-7.6, 9, -1.4], [-9.4, 13.4, -1.6]], (t) => 0.46 - 0.2 * t, T).truc([[0, -0.4, 0], [3.4, 2.6, -0.8], [7.8, 7.6, -1.8], [10, 12, -2]], (t) => 0.46 - 0.2 * t, T);
  const o = { crisp: 0.03, wave: 0.03, claw: 0.4, rp: 0.14, col: 0x7a6a72, cong: 52 };
  b.la(M, { ...o, L: 13, W: 8.6, pet: 4, th: 240, y: -8, a: 58 }).la(M, { ...o, L: 12, W: 8, pet: 3.6, th: 118, y: -5, a: 60 }).la(M, { ...o, L: 9, W: 5.6, pet: 2.6, th: 185, y: -1.4, r: 0.3, a: 78 })
    .la(M, { ...o, L: 9, W: 5.4, pet: 2.4, th: 262, y: 9, x: -7.6, z: -1.4, a: 46 }).la(M, { ...o, L: 8.4, W: 5, pet: 2.2, th: 92, y: 7.6, x: 7.8, z: -1.8, a: 48 });
  const bud = nuHoa({ r: 0.8, L: 6, m: 0.35, xoan: 1.2, y0: 3.4, tex: vang([[0, '#dbe6b4'], [1, '#f2f1e2']], 'rgba(160,175,120,0.25)'), dai: { prof: [[0.34, 0], [0.82, 0.5], [0.9, 2.6], [0.88, 5.2]], sau: 0.18, mat: green('#6f9550', '#93b56a') } });
  b.dat('hoa', F, [0.2, 0.9, 0.5], [0.04, 1, 0.16]).dat('nu', bud, [-9.4, 14.1, -1.6], [-0.15, 1, 0.15], 0.85).dat('nu', bud, [10, 12.6, -2], [0.2, 1, 0.1], 0.55);
  return b.cuong([[[0, -0.3, 0.1], [0.2, 0.9, 0.5], [0.04, 1, 0.16]], [[-9.3, 13, -1.6], [-9.4, 14.3, -1.6], [-0.15, 1, 0.15]], [[9.9, 11.7, -2], [10, 12.8, -2], [0.2, 1, 0.1]]], 0.26, T);
}
function muopDang() {
  const b = new Canh({ tilt: 0, dir: [0, 0.05, 1] }), D = khuon('muop-dang:duc', 0.6), C = khuon('muop-dang', 0.6), T = xanh(0x8aae5c), M = leafMat('#4f7a30', { n: 6, rough: 0.55, vein: 'rgba(204,222,150,0.35)' });
  const day = [[-14, -1.6, -1], [-8, 1.6, 0], [0, 0.4, 0.3], [8, 1.8, 0], [14, 0, -1]]; b.truc(day, 0.13, T, 7);
  const la = laXoe([[0, 5.4, 3], [58, 4.8, 2.7], [-58, 4.8, 2.7], [114, 3.4, 2.2], [-114, 3.4, 2.2]], M, { thuy: [2.5, 0.28], claw: 0.5, m: 0.5, e: 0.3, er: 0.12 });
  const c = [], N = [[-8, 1.6, 0], [0, 0.4, 0.3], [8, 1.8, 0]];
  [[-9.4, 6.2, 1], [1.6, 5.2, 1.4], [10, 6, 0.6]].forEach((p, i) => { const d = [[-0.3, 0.5, 1], [0.1, 0.55, 1], [0.35, 0.5, 1]][i]; b.dat('la', la, p, d, [1, 0.95, 0.85][i]); c.push([N[i], p, d]); });
  const pd = [1.9, -4.2, 2.6], dd = [0.25, 0.35, 1], pc = [-12.2, -3.8, 2.2], dc = [-0.8, -0.34, 0.5]; // hoa đực có lá bắc giữa cuống; hoa cái cuống dài, bầu dưới lộ rõ
  b.dat('hoa-duc', D, pd, dd).dat('hoa-cai', C, pc, dc); c.push([N[1], pd, dd]); const g = V(dc).normalize().multiplyScalar(-2.3).add(V(pc)); c.push([N[0], g.toArray(), dc]);
  b.dat('la-bac', manh([petal({ L: 0.9, W: 1.15, claw: 0.75, m: 0.4, e: 0.7, er: 0.25, ang: [[0, 60], [1, 85]], cup: 0.25 }), M]), [0.72, -2, 0.9], [0.4, 0.6, 0.6]);
  b.dat('la-bac', manh([petal({ L: 0.8, W: 1, claw: 0.75, m: 0.4, e: 0.7, er: 0.25, ang: [[0, 60], [1, 85]], cup: 0.25 }), M]), [-7.7, 0.7, 0.35], [0.5, 0.5, 0.7]); // hoa cái: lá bắc ở gốc cuống
  const bud = nuHoa({ r: 0.32, L: 0.95, m: 0.5, xoan: 0.8, tex: vang([[0, '#c8cf5a'], [1, '#efce30']], 'rgba(170,140,20,0.25)'), dai: { prof: [[0.08, 0], [0.3, 0.12], [0.35, 0.5]], sau: 0.6, mat: green('#6f9a48', '#a9c67a') } }), pn = [9.4, -1.6, 1.8], dn = [0.3, 0.3, 1]; b.dat('nu', bud, pn, dn); c.push([N[2], pn, dn]);
  const tua = N.map(([x, y, z], k) => { const s = k === 1 ? -1 : 1; return sweep(Array.from({ length: 46 }, (_, i) => { const t = i / 45, w = Math.max(0, t - 0.45) / 0.55, a = w * 26; return [x + s * (0.4 + t * 4.4) + Math.sin(a) * 0.4 * Math.min(1, w * 5), y - 0.4 - t * 1.4 + 1.6 * Math.sin(t * 2) + (1 - Math.cos(a)) * 0.4 * Math.min(1, w * 5), z + 0.8 * t]; }), (t) => 0.055 - 0.025 * t, 170, 6); });
  b.add({ part: 'tua-cuon', w: 'T', fixed: true }, mesh(merge(tua), T));
  return b.cuong(c, 0.07, T);
}
function dao() {
  const b = new Canh({ tilt: 0, lean: -38, dir: [0, 0.05, 1] }), F = khuon('dao', 0.5), V0 = tissue({ tex: { stops: [[0, '#5c3a2c'], [0.6, '#7a4a38'], [1, '#8a5a40']], veins: 9, parallel: true, vein: 'rgba(40,20,12,0.3)', spots: { n: 160, from: 0, to: 1, color: 'rgba(214,180,150,0.6)', r: 3, bump: true } }, rough: 0.6, glow: 0.03 });
  b.truc([[0.3, -10, 0], [-0.1, -4, 0], [0.15, 3, 0], [0, 10, 0]], (t) => 0.3 - 0.17 * t, V0);
  const bud = nuHoa({ r: 0.42, L: 1.1, m: 0.55, xoan: 0.9, y0: 0.3, tex: vang([[0, '#d64a7c'], [1, '#f08fb2']], 'rgba(190,40,90,0.25)'), dai: { prof: [[0.09, 0], [0.24, 0.1], [0.36, 0.42], [0.4, 0.8]], sau: 0.45, k: 0.9, mat: green('#8b4a3f', '#a86a54') } });
  const choi = manh([blob(0.11, 0.26, 0.11, [0, 0.2, 0], 10), tissue({ color: 0x8d6a54, rough: 0.9 })]); // chồi lá chưa mở: hoa nở trước lá
  [[-8.4, 95, 1], [-6.2, 250, 1], [-3.8, 178, 1], [-1.4, 60, 1], [0.8, 285, 1], [3, 165, 0.95], [5, 30, 0], [6.4, 250, 0], [7.9, 130, 0], [9.2, 300, 0]].forEach(([y, th, k], i) => {
    const d = huong(th, 62), r = lerp(0.27, 0.14, (y + 10) / 20), p = [Math.sin(th * RAD) * r, y, -Math.cos(th * RAD) * r]; b.dat(k ? 'hoa' : 'nu', k ? F : bud, p, d, k || [1, 0.85, 0.7, 0.5][i - 6]);
    b.dat('choi-la', choi, [Math.sin((th + 38) * RAD) * r, y + 0.1, -Math.cos((th + 38) * RAD) * r], huong(th + 38, 30));
  });
  b.dat('choi-la', choi, [0, 9.9, 0], [0, 1, 0], 1.2); return b;
}
// ── Hoa đơn độc trên cuống dài ─────────────────────────────────────────────
function sen() {
  const b = new Canh({ tilt: 12, dir: [0, 0.08, 1] }), F = khuon('sen', 0.4), T = xanh(0x7a9a55), M = tissue({ tex: { stops: [[0, '#a9bf80'], [0.1, '#5d8646'], [0.85, '#4d7a3f'], [1, '#76964f']], veins: 22, parallel: true, spread: 1, vein: 'rgba(200,222,168,0.4)', fade: 0.4 }, rough: 0.62, glow: 0.06, bump: 1.2 });
  const la = (R, k, up) => manh([tube({ prof: [[0.05, 0], [R * 0.3, 0.12 * up], [R * 0.7, 0.55 * up], [R, 0.4 * up]], nu: 24, nv: 90, mod: (t, th, r, h) => [r * (1 + 0.02 * Math.sin(5 * th + k)), h + up * t * t * R * (0.02 * Math.sin(3 * th + k) + 0.012 * Math.sin(7 * th))] }), M]);
  const S = [[[-19, 0, -5], [-18, 19, -4], [-0.18, 1, 0.42], la(14, 1, 3)], [[18, 0, -7], [18.5, 13, -6], [0.2, 1, 0.5], la(13, 2, 3)], [[5, 0, 15], [5, 0.3, 15], [0, 1, 0], la(10, 3, 0.25)]];
  S.forEach(([g, p, d, t]) => { b.dat('la', t, p, d); if (p[1] > 1) b.add({ part: 'cuong-la', w: 'U', fixed: true }, mesh(sweep([g, [lerp(g[0], p[0], 0.4) - 0.6, p[1] * 0.5, g[2]], [p[0], p[1], p[2]]], 0.36, 20, 10), T)); });
  const bud = nuHoa({ r: 2.5, L: 8.6, m: 0.42, xoan: 0.7, khia: 4, tex: vang([[0, '#c9cf9a'], [0.4, '#f0a9c0'], [1, '#d9527f']], 'rgba(190,50,100,0.22)') });
  b.dat('hoa', F, [0, 29, 0], [0.05, 1, 0.42]).dat('nu', bud, [9.5, 23, -3], [0.12, 1, 0.1]);
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge([sweep([[0, 0, 0], [-0.7, 15, 0], [-0.2, 26, -1.2], [0, 29.2, 0]], 0.42, 24, 10), sweep([[8, 0, -3], [8.7, 12, -3], [9.5, 23.2, -3]], 0.34, 20, 10)]), T));
  const nuoc = new THREE.Mesh(new THREE.CircleGeometry(33, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xbfdde6, transparent: true, opacity: 0.5, roughness: 0.12, envMapIntensity: 0.6 })); nuoc.receiveShadow = true;
  b.add({ part: 'mat-nuoc', w: 'S', fixed: true }, nuoc); return b;
}
// ── Chùm: trục chính mang nhiều hoa có cuống, nở từ dưới lên ───────────────
function dauVan() {
  const b = new Canh({ tilt: 2, dir: [0.1, 0.05, 1] }), F = khuon('dau-van-trang', 0.4), T = xanh(0x8a9a5c), M = leafMat('#4a7330', { n: 6, rough: 0.55, vein: 'rgba(200,218,146,0.32)' }), c = [];
  b.truc([[-7, -8.6, -1], [-2, -7.4, -0.4], [3, -8, 0], [8, -6.4, -0.6]], 0.2, xanh(0x85705f)).truc([[0, -7.7, -0.2], [0.3, -3, 0], [0, 4, 0], [0, 8.25, 0]], (t) => 0.17 - 0.08 * t, T);
  const la = laXoe([[0, 7.4, 6.6, 1.6], [96, 6.6, 6, 0.2], [-96, 6.6, 6, 0.2]], M, { claw: 0.55, m: 0.24, e: 0.12 }); b.dat('la', la, [-5.4, -5, 1.4], [-0.35, 0.55, 1], 0.72).dat('la', la, [6.2, -4, 0.6], [0.4, 0.6, 1], 0.6); c.push([[-2, -7.4, -0.4], [-5.4, -5, 1.4], [-0.35, 0.55, 1]], [[3, -8, 0], [6.2, -4, 0.6], [0.4, 0.6, 1]]);
  const bud = nuHoa({ r: 0.36, L: 1.05, m: 0.55, khia: 2, tex: vang([[0, '#dfe8b8'], [1, '#f6f5e8']], 'rgba(170,180,120,0.25)'), dai: { prof: [[0.07, 0], [0.24, 0.08], [0.33, 0.3], [0.35, 0.55]], n: 4, sau: 0.3, mat: green('#7fa858', '#a7c97c') } });
  for (let i = 0; i < 9; i++) for (let j = 0; j < (i < 4 ? 3 : 3); j++) { // mỗi mấu mang một cụm nhỏ 2–5 hoa
    const y = -2.4 + i * 1.32, th = i * 60 + j * 120 + 30, open = i < 4, d = huong(th, open ? 78 : 50), R = open ? 0.75 : 0.45, p = [d[0] * R, y + 0.15, d[2] * R]; b.dat(open ? 'hoa' : 'nu', open ? F : bud, p, d, open ? 1 : 1.02 - (i - 4) * 0.16); c.push([[0, y, 0], p, d]);
  }
  const mau = Array.from({ length: 9 }, (_, i) => blob(0.2 - i * 0.01, 0.13, 0.2 - i * 0.01, [0.1 * Math.sin(i), -2.4 + i * 1.32, 0], 10)); b.add({ part: 'mau', w: 'T', fixed: true }, mesh(merge(mau), T));
  return b.cuong(c, 0.045, T);
}
function caiCanh() {
  const b = new Canh({ tilt: 16, dir: [0, 0.14, 1] }), F = khuon('cai-canh', 0.4), T = xanh(0x8db557), c = [], qua = [];
  b.truc([[0.2, -7, 0], [0, -3, 0], [0, 0.9, 0]], (t) => 0.13 - 0.06 * t, T);
  for (let i = 0; i < 6; i++) { const y = -5.6 + i * 0.62, th = i * 137.5 + 60, d = huong(th, 58), e = V(d).multiplyScalar(1.15).add(V([0, y, 0])), L = lerp(2.6, 1, i / 5), u = huong(th, 34), q = V(u).multiplyScalar(L).add(e); c.push([[0, y, 0], e.toArray(), u]); qua.push(sweep([e, e.clone().lerp(q, 0.5), q], (t) => 0.075 * (t < 0.04 ? 0.6 : t > 0.8 ? 0.45 * (1.15 - t) / 0.35 : 1), 18, 8)); }
  b.add({ part: 'qua', w: 'N', fixed: true }, mesh(merge(qua), xanh(0x9dbb5a)));
  for (let i = 0; i < 11; i++) { const y = -1.9 + i * 0.2, th = i * 137.5, a = lerp(64, 34, i / 10), d = huong(th, a), R = 1.55, p = [d[0] * R, y + d[1] * R, d[2] * R]; b.dat('hoa', F, p, huong(th, a * 0.75)); c.push([[0, y, 0], p, huong(th, a * 0.75)]); }
  const bud = nuHoa({ r: 0.14, L: 0.5, m: 0.5, khia: 4, tex: vang([[0, '#a9bf52'], [0.7, '#cfcf50'], [1, '#ecd23a']], 'rgba(120,140,40,0.25)') });
  for (let i = 0; i < 22; i++) { const q = Math.sqrt((i + 0.5) / 22), th = i * 137.5, d = huong(th, 58 * q), p = [d[0] * 0.62 * q, 1.25 + 0.42 * (1 - q * q), d[2] * 0.62 * q]; b.dat('nu', bud, p, d, 0.55 + 0.5 * q); c.push([[0, 0.8, 0], p, d]); }
  return b.cuong(c, 0.033, T);
}
function rieng() {
  const b = new Canh({ tilt: 4, dir: [0.1, 0.28, 1] }), F = khuon('rieng', 0.45), T = xanh(0xa98262), M = leafMat('#456f28', { n: 14, coat: 0.3, rough: 0.45, vein: 'rgba(200,220,140,0.22)' }), c = [];
  b.truc([[0, -13, 0], [0, -4, 0]], (t) => 0.55 - 0.2 * t, xanh(0x86a557)).truc([[0, -4.2, 0], [0.1, 1, 0], [0, 6.6, 0]], (t) => 0.17 - 0.07 * t, T);
  [[-11, 98, 1], [-9.2, 276, 1.05], [-7.2, 86, 1], [-5.4, 262, 0.9]].forEach(([y, th, k]) => b.la(M, { L: 17 * k, W: 2.1, pet: 0.3, th, y, r: 0.3, a: 22, cong: 74, claw: 0.4, m: 0.4, e: 0.1, er: 0.08 })); // lá xếp hai dãy
  const bud = nuHoa({ r: 0.32, L: 1.5, m: 0.62, khia: 3, tex: vang([[0, '#d9dcae'], [1, '#f8f1e6']], 'rgba(190,150,130,0.2)') }); bud.push(...manh([blob(0.18, 0.2, 0.18, [0, -0.02, 0], 12), tissue({ color: 0xa9c07a })]));
  for (let i = 0; i < 17; i++) { const y = -2.8 + i * 0.56, th = i * 137.5 + 150, open = i < 7, a = open ? 66 : lerp(62, 24, (i - 7) / 9), d = huong(th, a), R = open ? 0.62 : 0.34, p = [d[0] * R, y + d[1] * R, d[2] * R]; b.dat(open ? 'hoa' : 'nu', open ? F : bud, p, d, open ? 1 : lerp(1, 0.5, (i - 7) / 9)); c.push([[0, y, 0], p, d]); }
  return b.cuong(c, 0.09, T);
}
function buoi() {
  const b = new Canh({ tilt: 8, lean: -14, dir: [0, 0.06, 1] }), F = khuon('buoi', 0.6), T = xanh(0x6f9a3a), M = leafMat('#33591d', { n: 9, coat: 0.45, rough: 0.42, vein: 'rgba(176,200,104,0.28)' }), c = [];
  b.truc([[0.8, -6.4, -0.8], [0.3, -3.6, -0.4], [0, 0, -0.2], [0.1, 1.8, 0]], (t) => 0.3 - 0.12 * t, T);
  const lo = { canh: 1.5, claw: 0.5, m: 0.45, e: 0.3, er: 0.14, ek: 2, cup: 0.14 };
  b.la(M, { ...lo, L: 7.4, W: 4.4, pet: 2, th: 286, y: -3.4, z: -0.4, a: 58, cong: 30 }).la(M, { ...lo, L: 7, W: 4.2, pet: 1.9, th: 62, y: -2.6, z: -0.4, a: 62, cong: 34 });
  const no = [[[-0.45, 0, 2.2], [-0.12, 0.2, 1]], [[0.7, 2.7, 0.5], [0.2, 1, 0.55]], [[2.7, 1.1, 0.4], [0.9, 0.5, 0.55]], [[-2.6, 0.7, 0.2], [-1, 0.22, 0.4]]];
  no.forEach(([p, d], i) => { b.dat('hoa', F, p, d, [1.1, 1, 0.98, 0.94][i]); c.push([[0, [-0.8, 1.5, 0.6, -0.2][i], -0.1], p, d]); });
  const bud = nuHoa({ r: 0.62, L: 1.75, m: 0.52, tu: 0.84, khia: 5, y0: 0.12, tex: vang([[0, '#9fbe34'], [0.28, '#c6d86c'], [0.52, '#f3f3d6'], [0.86, '#fbfaf0'], [1, '#c9d870']], 'rgba(170,185,90,0.25)'), dai: { prof: [[0.15, 0], [0.36, 0.06], [0.48, 0.3]], sau: 0.3, mat: green('#7da82f', '#a9c84c') } });
  const non = nuHoa({ r: 0.62, L: 1.4, m: 0.5, tu: 0.84, khia: 5, y0: 0.12, tex: vang([[0, '#8fb32c'], [0.6, '#b9d150'], [1, '#d3e07c']], 'rgba(120,150,40,0.3)'), dai: { prof: [[0.15, 0], [0.38, 0.06], [0.5, 0.32]], sau: 0.3, mat: green('#7da82f', '#a9c84c') } });
  [[-1.7, 2.1, 0.7, 1], [-0.75, 2.5, 0.9, 1.05], [1.75, 1.7, 1, 0.85], [1.9, 0.75, 1.3, 0.8], [-2.1, -0.5, 1.5, 1.05], [-1.9, -1.5, 0.9, 0.95], [-1.1, -2.3, 1.2, 0.95], [0.05, -2.5, 1.5, 1.05], [1.9, -0.7, 1.7, 1.08], [2.9, -0.7, 0.8, 0.8], [2.6, -1.7, 1, 1], [1.5, -1.8, 1.2, 0.75], [3.3, -0.1, 0.2, 0.9], [-2.4, 1.6, -0.6, 0.8]].forEach(([x, y, z, k], i) => {
    const l = Math.hypot(x, y, z), d = [x / l, y / l + 0.12, z / l], q = 0.8; b.dat('nu', [2, 3, 5, 9, 11, 13].includes(i) ? non : bud, [x * q, y * q, z * q], d, k); c.push([[0.1, y * 0.4 - 0.3, -0.1], [x * q, y * q, z * q], d]);
  });
  return b.cuong(c, 0.12, T);
}
// ── Vòng giả, tán, ngù ─────────────────────────────────────────────────────
function ichMau() {
  const b = new Canh({ tilt: 4, dir: [0.12, 0.42, 1] }), F = khuon('ich-mau', 0.34), T = xanh(0x86a05a), M = leafMat('#4d7632', { n: 5, rough: 0.6, vein: 'rgba(200,218,150,0.35)' });
  b.truc([[0, -7.4, 0], [0, -1, 0], [0, 6.2, 0]], (t) => 0.27 - 0.1 * t, T, 4); // thân vuông
  const la = (k) => laXoe([[0, 4.6 * k, 1.5 * k], [30, 3.8 * k, 1.2 * k], [-30, 3.8 * k, 1.2 * k]], M, { thuy: [2.5, 0.45], claw: 0.55, m: 0.5, e: 0.3, er: 0.12 });
  const dai = manh([tube({ prof: [[0.06, 0], [0.15, 0.08], [0.18, 0.35], [0.28, 0.78]], edge: teeth(5, 0.36, 0.42), nu: 14, nv: 40 }), green('#6c9348', '#a3bf72')], [blob(0.13, 0.22, 0.13, [0, 0.55, 0], 10), tissue({ color: 0xd99ac4 })]);
  [[-5, 1.1, 1], [-1.4, 1, 1], [2, 0.85, 1], [4.7, 0.6, 0.72]].forEach(([y, kl, k], q) => {
    [0, 180].forEach((t) => { const th = q * 90 + 70 + t, d = huong(th, 60), o = [Math.sin(th * RAD) * 1.1 * kl, y + 0.25, -Math.cos(th * RAD) * 1.1 * kl]; const g = la(kl)[0], m = mesh(g.geo.clone().rotateX(0.12), g.mat); b.add({ part: 'la', w: 'L', fixed: true, th, r: 0.9 * kl, y: y - 0.1 }, m, mesh(sweep([[0, 0, 0.9 * kl], [0, 0.02, 0.4], [0, 0, 0]], 0.07, 6, 6), T)); });
    for (let i = 0; i < 14; i++) { const th = i * (360 / 14) + q * 11, tren = i % 2, open = q < 3 && (i * 5 + q) % 7 < 4, d = huong(th, tren ? 52 : 72), R = 0.26; b.dat(open ? 'hoa' : 'nu', open ? F : dai, [Math.sin(th * RAD) * R, y + (tren ? 0.24 : -0.02), -Math.cos(th * RAD) * R], d, k); }
  });
  for (let i = 0; i < 7; i++) b.dat('nu', dai, [0, 6.1, 0], huong(i * 51, i ? 38 : 0), 0.5);
  return b;
}
function bachHop() {
  const b = new Canh({ tilt: 2, dir: [0.05, 0.06, 1] }), F = khuon('bach-hop', 0.5), T = xanh(0x6a8a4a), M = leafMat('#476f28', { n: 1, coat: 0.3, rough: 0.45, vein: 'rgba(190,212,130,0.25)' }), c = [];
  b.truc([[0.6, -24, 0], [0, -10, 0], [0, 0, 0]], (t) => 0.5 - 0.16 * t, T);
  for (let i = 0; i < 13; i++) b.la(M, { L: lerp(12, 7, i / 12), W: 1.9, pet: 0.1, th: i * 137.5 + 80, y: -22 + i * 1.62, r: 0.4, a: 48, cong: 58, claw: 0.35, m: 0.35, e: 0.1, er: 0.08 });
  [[[-3.6, 3.2, 1.6], [-1, 0.18, 0.62]], [[3.6, 2.6, 1.4], [1, 0.08, 0.55]], [[0.4, 4.4, 2.6], [0.12, 0.35, 1]]].forEach(([p, d]) => { b.dat('hoa', F, p, d); c.push([[0, -0.1, 0], p, d]); });
  const bud = nuHoa({ r: 1.25, L: 12, m: 0.6, khia: 3, tex: vang([[0, '#a9b56a'], [0.35, '#d6d9a8'], [1, '#efe9dc']], 'rgba(130,60,70,0.3)') }), p = [1.6, 5.4, -1.8], d = [0.35, 0.9, -0.2]; b.dat('nu', bud, p, d); c.push([[0, -0.1, 0], p, d]);
  return b.cuong(c, 0.24, T);
}
function cucHoaVang() {
  const b = new Canh({ tilt: 26, dir: [0, 0.16, 1] }), F = khuon('cuc-hoa-vang:cum', 0.34), T = xanh(0x7d9a55), M = leafMat('#557a35', { n: 5, rough: 0.6, vein: 'rgba(196,214,146,0.32)' }), nh = [];
  b.truc([[0.2, -10, 0], [0, -5, 0], [0, 1.4, 0]], (t) => 0.2 - 0.08 * t, T);
  [[-9, 110, 1], [-7, 250, 1], [-5, 30, 0.95], [-3.4, 165, 0.8], [-1.8, 290, 0.65], [-0.4, 75, 0.5]].forEach(([y, th, k]) => b.la(M, { L: 5.8 * k, W: 4.2 * k, pet: 1.3 * k, th, y, r: 0.12, a: 52, cong: 46, thuy: [3.5, 0.42], serr: 0.08, sn: 14, claw: 0.5, m: 0.45, e: 0.3, er: 0.12, nu: 46, nv: 14 }));
  const bud = manh([blob(0.55, 0.42, 0.55, [0, 0.42, 0], 18), green('#7f9d4e', '#a7b66e')], [blob(0.36, 0.2, 0.36, [0, 0.72, 0], 14), tissue({ color: 0xe6c02c, rough: 0.9 })]);
  // các đầu hoa gần như cùng một mặt phẳng dù cuống dài ngắn khác nhau
  [[0, 0, 5.4, 1, 1.2], [3.5, 20, 5.1, 1, 0.2], [3.7, 95, 4.9, 1, -0.6], [3.6, 172, 4.8, 1, -1.2], [3.7, 245, 4.9, 1, -2], [3.4, 310, 5.2, 1, -0.2], [2.1, 60, 4.4, 0, 0.2], [2.2, 210, 4.2, 0, -1], [5.4, 135, 4.2, 0, -1.4]].forEach(([R, th, y, k, y0], i) => {
    const p = [Math.sin(th * RAD) * R, y, -Math.cos(th * RAD) * R], d = huong(th, R * 6); b.dat(k ? 'hoa' : 'nu', k ? F : bud, p, d, k ? 1 : [0.9, 0.75, 0.8][i - 6]); nh.push([[0, y0, 0], p, d]);
  });
  return b.cuong(nh, 0.085, T);
}

Object.assign(FLOWERS, {
  'dam-but:canh': damBut, 'dua-can:canh': duaCan, 'ca-doc-duoc:canh': caDocDuoc, 'dau-van-trang:canh': dauVan, 'cai-canh:canh': caiCanh, 'ich-mau:canh': ichMau, 'bach-hop:canh': bachHop,
  'rieng:canh': rieng, 'cuc-hoa-vang:canh': cucHoaVang, 'sen:canh': sen, 'muop-dang:canh': muopDang, 'buoi:canh': buoi, 'dao:canh': dao,
});
