// ─────────────────────────────────────────────────────────────────────────
// Hoa TRÊN CÀNH: cách các hoa, nụ, lá sắp xếp trên trục của từng loài.
//
// Kiểu cụm hoa, số hoa, cỡ lá, cách mọc lá theo mô tả chi/loài trong Flora of
// China. Vị trí cụ thể của từng hoa, từng lá là phần dựng hình cho dễ quan sát.
// Trục +Y là chiều mọc của cành; mỗi hoa lấy từ mẫu hoa đơn ở flowers.js, giảm
// lưới, dùng chung hình và chất liệu nên cả cành vẫn nhẹ.
// ─────────────────────────────────────────────────────────────────────────
import { THREE, laCa, laCaMat, petal, tube, teeth, sweep, blob, merge, tissue, mesh, leafMat, rng, lerp, chiTiet, mucChiTiet, thuyLa, uon, laSenMat, lathe, spine, grid, laGuom, laGuomTM, laCai, laCaiMat } from './botany.js';
import { Bloom, FLOWERS, green, sen as hoaSen } from './flowers.js';

const RAD = Math.PI / 180, V = (p) => new THREE.Vector3(...p);
const huong = (th, a) => [Math.sin(th * RAD) * Math.sin(a * RAD), Math.cos(a * RAD), -Math.cos(th * RAD) * Math.sin(a * RAD)]; // góc θ quanh trục, nghiêng a khỏi trục

/** Màu lá trên cành: xanh đậm, gân chìm cùng tông (đo theo ảnh lá thật). sac: hệ số nhân đỏ, lục, lam; non: lá non sáng hơn. */
const laMat = (c, { non, sac = non ? [0.5, 0.76, 0.42] : [0.42, 0.76, 0.35], vein = 'rgba(225,245,190,0.5)', ...o } = {}) => {
  const m = leafMat(c, { lung: 0.24, trans: non ? 0.4 : 0.26, ...o, vein: vein.replace(/[\d.]+\)$/, (x) => (parseFloat(x) * 0.5).toFixed(3) + ')') });
  m.color.setRGB(...sac); m.emissive.setRGB(...sac); return m;
};
/** Thân to chỉ vẽ một đoạn: mờ dần ở hai đầu thay vì cắt phẳng. */
const moDau = (g, y0, y1, tren = 5, duoi = 3) => { const p = g.attributes.position, a = new Float32Array(p.count * 4).fill(1), s = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }; for (let i = 0; i < p.count; i++) a[i * 4 + 3] = Math.min(s((y1 - p.getY(i)) / tren), s((p.getY(i) - y0) / duoi)); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; };
const moMat = (m) => Object.assign(m, { vertexColors: true, transparent: true, side: THREE.FrontSide });
/** Chồi ngọn: vài lá non còn gập đôi, ôm một chồi nhọn; đặt ở đầu cành để ngọn không bị cụt. */
const ngon = (M, { L = 2.4, W = 1.2, n = 3, a = 12, fold = 0.75, r = 0.13, ...o } = {}) => manh([merge([...Array.from({ length: n }, (_, i) => petal({ claw: 0.25, m: 0.42, e: 0.03, er: 0.02, ek: 1, cup: 0.1, crisp: 0.003, wave: 0.03, pleat: 0.002, nu: 30, nv: 12, ph: i, ...o, L: L * [1, 0.76, 0.55, 0.42][i], W: W * [1, 0.76, 0.55, 0.42][i], fold, ang: [[0, a + 8 - i * 4], [0.5, a + 14 - i * 5], [1, a + 34 - i * 10]] }).translate(0, 0, -r * 0.5).rotateY(-i * 144 * RAD)), sweep([[0, -0.1, 0], [0, L * 0.12, 0], [0, L * 0.34, 0]], (t) => r * (1.02 - t * t), 10, 8)]), M]);

/** Lấy một hoa đơn làm khuôn: gộp mọi bộ phận theo chất liệu. */
function khuon(id, k = 0.45) {
  const c0 = mucChiTiet(); chiTiet(k * c0); const b = typeof id === 'function' ? id() : FLOWERS[id](); chiTiet(c0); b.root.updateMatrixWorld(true); const G = new Map();
  b.organs.forEach((o) => { if (o.userData.organ.w === 'S') return; (o.userData.body || o).traverse((m) => { if (!m.isMesh) return; const t = m.material, key = [t.map?.uuid, t.color.getHex(), t.roughness, t.side].join(); if (!G.has(key)) G.set(key, { mat: t, gs: [] }); G.get(key).gs.push(m.geometry.clone().applyMatrix4(m.matrixWorld)); }); });
  return [...G.values()].map(({ mat, gs }) => { mat.emissiveIntensity = Math.max(0.06, mat.emissiveIntensity * 2); return { geo: merge(gs), mat }; }); // hoa che bóng nhau: bù sáng cho cánh khỏi xám
}
const manh = (...ds) => ds.map(([geo, mat]) => ({ geo, mat }));
/** Nụ: các cánh cuộn kín; xoan = độ vặn, khia = rãnh giữa hai cánh. */
function nuHoa({ r, L, m = 0.55, tu = 0.7, xoan = 0, khia = 5, tex, dai, y0 = 0 }) {
  const than = tube({ prof: [[0.01, y0 - L * 0.012], [r * 0.4, y0], [r * 0.86, y0 + L * m * 0.45], [r, y0 + L * m], [r * tu, y0 + L * (m + 1) / 2], ...(tu > 0.8 ? [[r * 0.45, y0 + L * 0.95]] : []), [0.01, y0 + L]], nu: 24, nv: 50, mod: (t, th, q, y) => { const z = ((th / (2 * Math.PI)) * khia + t * xoan) % 1, d = Math.min(z, 1 - z); return [q * (1 - 0.07 * Math.exp(-((d / 0.07) ** 2)) + (xoan ? 0.08 * z : 0)), y]; } });
  const out = [[than, tissue({ tex, glow: 0.25, trans: 0.5, bump: 0.8 })]];
  if (dai) out.push([tube({ prof: dai.prof, edge: teeth(dai.n ?? 5, dai.sau ?? 0.35, dai.k ?? 1), nu: 14, nv: 50 }), dai.mat]);
  return manh(...out);
}

/** Đặt khuôn tại p, trục hoa hướng d; phía lưng hoa (θ = 0) quay lên trên. */
function theDat(p, d, k = 1) {
  const Y = V(d).normalize(); let up = new THREE.Vector3(0, 1, 0); if (Math.abs(Y.y) > 0.98) up = new THREE.Vector3(0, 0, -1);
  const Z = up.addScaledVector(Y, -up.dot(Y)).normalize().negate(), X = new THREE.Vector3().crossVectors(Y, Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(...p).multiply(new THREE.Matrix4().makeScale(k, k, k));
}
/** Gộp nhiều khuôn [khuôn, p, d, k] thành một khuôn: ít lệnh vẽ, máy yếu vẫn mượt. */
function gop(ds) {
  const G = new Map(); ds.forEach(([tpl, p, d, k]) => { const M = theDat(p, d, k); tpl.forEach((t) => { if (!G.has(t.mat)) G.set(t.mat, []); G.get(t.mat).push(t.geo.clone().applyMatrix4(M)); }); });
  return [...G].map(([mat, gs]) => ({ geo: merge(gs), mat }));
}
/** Uốn cong khuôn về phía z (nụ hình liềm). */
const cong = (tpl, k, det = 1) => tpl.map(({ geo, mat }) => { const g = geo.clone(), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) * det); a.setZ(i, a.getZ(i) + k * y * y); } g.computeVertexNormals(); return { geo: g, mat }; });

class Canh extends Bloom {
  constructor(o) { super(o); this.lean = o.lean; this.dir = o.dir; }
  /** Tâm và bán kính của thân chính ở cao độ y. Thân cong nên mọi thứ mọc từ thân phải tính theo tâm này, không theo trục thẳng. */
  tam(y) { const c = this.than; if (!c) return [0, 0, 0]; let a = c[0]; for (const p of c) if (Math.abs(p[1] - y) < Math.abs(a[1] - y)) a = p; return [a[0], a[2], a[3]]; }
  /** Dời một bộ phận đã đính ở (góc th, bán kính r, cao y) cho gốc cuống cắm vào thân. */
  bam(h, th, r, y) { const [x, z, R] = this.tam(y); if (!this.than) return; const d = Math.min(r, R * 0.55) - r; h.position.x += x + d * Math.sin(th * RAD); h.position.z += z - d * Math.cos(th * RAD); }
  dat(part, tpl, p, d, k = 1) {
    const g = new THREE.Group(); tpl.forEach((t) => g.add(mesh(t.geo, t.mat))); theDat(p, d, k).decompose(g.position, g.quaternion, g.scale);
    this.add({ part, w: part === 'hoa' ? 'H' : 'N', fixed: true }, g); return this;
  }
  /** Lá xẻ thuỳ hay lá dải: dựng phẳng rồi uốn theo một cung; ang [[t, độ so với trục]…]. */
  laUon(mat, { list, geo, L, ang, pet = 0.3, th = 0, y = 0, r = 0.1, x = 0, z = 0, rp = 0.06, col = 0x86a357, mang = 0.12, nga = 0, song, ...o }) {
    const a = ang[0][1] * RAD, e = [0, pet * Math.cos(a), -pet * Math.sin(a)], g = uon(geo || thuyLa(list, o), L, ang, mang), tr = (ang[0][1] * 0.4 + ang[ang.length >> 1][1] * 0.6) * RAD; if (nga) g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0, Math.cos(tr), -Math.sin(tr)), nga * RAD)); g.translate(...e);
    const h = this.add({ part: 'la', w: 'L', fixed: true, th, r, y }, mesh(g, mat), ...(song ? [mesh(uon(sweep([[0, 0, 0.1], [0, -song * 0.4, -L * 0.35], [0, -song * 0.1, -L * 0.72]], (t) => song * (1.05 - 0.8 * t), 16, 8), L, ang).translate(...e), tissue({ color: '#9dbb74', rough: 0.6 }))] : []), mesh(sweep([[0, 0, 0], [0, e[1] * 0.5, e[2] * 0.5], e], rp, 6, 7), tissue({ color: col }))); if (x || z) { h.position.x += x; h.position.z += z; } else this.bam(h, th, r, y); return this;
  }
  /** Cuống cong từ a tới gốc hoa p, vào hoa theo hướng d. */
  cuong(list, r, mat) { list = list.map(([a, p, d]) => { const [x, z, R] = this.tam(a[1]); return [this.than && Math.hypot(a[0] - x, a[2] - z) < R + 0.6 ? [x, a[1], z] : a, p, d]; }); this.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(list.map(([a, p, d]) => { const l = V(a).distanceTo(V(p)), q = V(p).addScaledVector(V(d).normalize(), -l * 0.35); return sweep([a, V(a).lerp(q, 0.55), q, V(p).addScaledVector(V(d).normalize(), l * 0.02)], r, l > 2 ? 22 : 10, 7); })), mat)); return this; }
  truc(pts, r, mat, sides = 12) { (this.cacTruc ??= []).push(pts); if (!this.than && Math.abs(pts.at(-1)[1] - pts[0][1]) > 5) { const c = new THREE.CatmullRomCurve3(pts.map(V)); this.than = Array.from({ length: 121 }, (_, i) => { const p = c.getPointAt(i / 120); return [p.x, p.y, p.z, typeof r === 'function' ? r(i / 120) : r]; }); } this.add({ part: 'truc', w: 'T', fixed: true }, mesh(sweep(pts, r, 40, sides), mat)); return this; }
  /** Lá có cuống, đính ở góc θ, cao y trên trục đứng. canh: cuống có cánh (họ Cam). */
  la(mat, o) { // lá hướng về phía sau trục thì vểnh hơn, đỡ che hoa; nga: ngả phiến quanh gân giữa (độ), dương là ngả sang phải
    const { L, W, pet = 1, th = 0, y = 0, r = 0.1, a = 50, cong = 38, rp = 0.06, col = 0x86a357, x = 0, z = 0, canh, nga = 0, ...q } = o, e = [0, pet * Math.cos(a * RAD), -pet * Math.sin(a * RAD)];
    const base = { claw: 0.3, m: 0.36, e: 0.12, er: 0.05, ek: 1, cup: 0.1, crisp: 0.003, wave: 0.02, pleat: 0.002, nu: 34, nv: 12, ph: th + y };
    const g = [petal({ ...base, ...q, L, W, ang: [[0, a], [0.5, a + cong * 0.55], [1, a + cong]] })]; if (nga) g[0].applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0, Math.cos((a + cong * 0.4) * RAD), -Math.sin((a + cong * 0.4) * RAD)), nga * RAD)); g[0].translate(...e); if (canh) g.push(petal({ L: pet, W: canh, claw: 0.15, m: 0.75, e: 0.7, er: 0.2, ang: a, cup: 0.1, nu: 14, nv: 10 }));
    const h = this.add({ part: 'la', w: 'L', fixed: true, th, r, y }, mesh(merge(g), mat), mesh(sweep([[0, 0, 0], [0, e[1] * 0.45, e[2] * 0.55], e], rp, 8, 7), tissue({ color: col }))); if (x || z) { h.position.x += x; h.position.z += z; } else this.bam(h, th, r, y); return this;
  }
}
/** Lá kép hay lá xẻ chân vịt, nằm ngang quanh trục +Y: list [góc, dài, rộng, lệch ra]. */
const laXoe = (list, mat, o = {}) => manh([merge(list.map(([th, L, W, off = 0], i) => { const g = petal({ claw: 0.35, m: 0.4, e: 0.15, er: 0.06, ek: 1, cup: 0.1, crisp: 0.004, wave: 0.025, pleat: 0.002, nu: 30, nv: 12, ph: i, ...o, L, W, ang: [[0, 80], [0.5, 90], [1, 108]] }); g.translate(0, 0, -off); g.rotateY(-th * RAD); return g; })), mat], [merge(list.map(([th, , , off = 0]) => sweep([[0, 0, 0], [0, 0.01, -off * 0.5 - 0.05], [0, 0, -off - 0.12]], 0.07, 4, 6).rotateY(-th * RAD))), mat]);
/** Đôi thuỳ đối xứng hai bên gân giữa. */
const doi = (d, th, L, W, o = {}) => [{ d, th, L, W, ...o }, { d, th: -th, L, W, ...o }];
const vang = (stops, vein) => ({ stops, veins: 7, vein });
const xanh = (c, o = {}) => tissue({ color: c, glow: 0.04, ...o });

// ── Hoa đơn độc ở nách lá ──────────────────────────────────────────────────
/** Mấu lá dâm bụt [cao, góc, cỡ]: lá mọc so le, xoắn ốc 2/5 (144°), càng lên ngọn mấu càng sít, lá càng nhỏ và non. */
const MAU_DB = [[-11.6, 100, 1.02], [-8.6, 244, 1.05], [-5.8, 28, 1], [-3.2, 172, 0.95], [-0.8, 316, 0.98], [1.6, 100, 0.92], [3.8, 244, 0.84], [5.7, 28, 0.74], [7.3, 172, 0.56], [8.5, 316, 0.46], [9.4, 100, 0.34], [10, 244, 0.24]];
function damBut() {
  const b = new Canh({ tilt: 8, lean: -7, dir: [0.1, 0.46, 1] }), F = khuon('dam-but', 0.6), la = (c, v, o) => laMat(c, { n: 6, goc: 2, coat: 0.6, rough: 0.34, bump: 1.15, vein: v, ...o }), M = la('#46892a', 'rgba(190,220,120,0.5)'), Mv = la('#5a9c2c', 'rgba(206,230,130,0.5)', { sac: [0.5, 0.8, 0.36] }), Mn = la('#84b834', 'rgba(228,244,160,0.5)', { non: true }), kem = manh([merge([-1, 1].map((s) => sweep([[s * 0.1, 0, 0], [s * 0.22, 0.4, -0.12], [s * 0.42, 0.75, -0.1]], (t) => 0.045 * (1.05 - t), 8, 5))), xanh(0x7fa24a)]);
  b.truc([[0.5, -13.4, 0], [0, -5, 0], [0.12, 4, 0], [0, 10.2, 0]], (t) => 0.33 - 0.25 * t, tissue({ tex: { stops: [[0, '#75694a'], [0.55, '#74784a'], [0.85, '#7f9c48'], [1, '#8fb04e']], veins: 5, vein: 'rgba(60,60,30,0.25)' }, rough: 0.75, glow: 0.03 }));
  // lá hình trứng rộng, gốc tròn, gần gốc mép nguyên, từ khoảng một phần tư trở lên có răng cưa đều; gân toả từ gốc; phiến ngả mặt trên ra sáng
  const rang = { claw: 0.1, wp: 0.62, m: 0.36, e: 0.02, er: 0.01, serr: 0.13, sn: 19, st: [0.2, 0.36], nu: 96, nv: 16 };
  MAU_DB.forEach(([y, th, k], i) => { // lá ở mấu mang hoa rủ xuống dưới hoa
    const non = Math.max(0, (0.6 - k) / 0.36), sau = Math.cos(th * RAD); // lá non dựng và gập, lá già xoè ngang
    b.la(k < 0.5 ? Mn : k < 0.8 ? Mv : M, { ...rang, L: 8.8 * k, W: 7 * k * (1 - 0.25 * non), pet: 3 * k * (1 - 0.3 * non), th, y, r: 0.2 - 0.008 * (y + 11), a: i === 3 ? 122 : (62 - 24 * sau) * (1 - 0.5 * non), cong: 36 - 14 * non, nga: 50 * Math.sin(th * RAD) * (1 - 0.6 * non), fold: 0.12 + 0.4 * non, wave: 0.035, rp: 0.05 + 0.035 * k });
    const h = huong(th, 60), t = b.tam(y); b.dat('la-kem', kem, [t[0] + h[0] * 0.1, y, t[1] + h[2] * 0.1], huong(th, 35), 0.45 + 0.5 * k);
  });
  b.dat('choi-la', ngon(Mn, { ...rang, L: 1.9, W: 1.2, nu: 40, sn: 12 }), [0, 10.15, 0], [0.05, 1, 0.05]);
  const d = [0.3, -0.1, 1], p = [1.3, -2.3, 4.6]; b.dat('hoa', F, p, d);
  const bud = nuHoa({ r: 0.85, L: 4.4, m: 0.5, xoan: 1.6, tex: vang([[0, '#8f0a1a'], [1, '#d81828']], 'rgba(255,150,170,0.25)'), dai: { prof: [[0.3, 0], [0.86, 0.5], [0.98, 1.5], [0.84, 2.6]], sau: 0.45, mat: green('#4c7f30', '#7fab4c') } });
  const n1 = [3.1, 3.9, 1.7], n2 = [-2.6, 6.2, 1.9], n3 = [0.5, 8.6, 1.5]; b.dat('nu', bud, n1, [0.62, 0.7, 0.4], 0.95).dat('nu', bud, n2, [-0.55, 0.85, 0.45], 0.68).dat('nu', bud, n3, [0.15, 1, 0.5], 0.36);
  return b.cuong([[[0.05, -3.1, 0], p, d], [[0.1, 1.7, 0], n1, [0.62, 0.7, 0.4]], [[0.1, 3.9, 0], n2, [-0.55, 0.85, 0.45]], [[0.05, 7.4, 0], n3, [0.15, 1, 0.5]]], 0.12, xanh(0x6f9440));
}
function duaCan() {
  const b = new Canh({ tilt: 14, lean: 6, dir: [0, 0.42, 1] }), F = khuon('dua-can', 0.55), M = laMat('#37621f', { n: 10, coat: 0.45, rough: 0.42, vein: 'rgba(214,228,170,0.4)' }), T = xanh(0x8a9a58);
  b.truc([[0, -9, 0], [0.1, -4, 0], [0, 1.2, 0]], (t) => 0.2 - 0.07 * t, T);
  [[-7.6, 80, 1], [-4.8, 170, 1.05], [-2.2, 80, 0.95], [-0.2, 170, 0.7], [0.9, 80, 0.45]].forEach(([y, th, k]) => [0, 180].forEach((q) => b.la(M, { L: 5.4 * k, W: 2.4 * k, pet: 0.35, th: th + q, y, r: 0.12, a: 52, cong: 42, claw: 0.25, m: 0.6, e: 0.45, er: 0.14, ek: 2 })));
  const d1 = [0.25, 0.75, 0.75], d2 = [-0.75, 0.55, 0.6], d3 = [0.95, 0.5, 0.5], q = [[0.3, 1.6, 0.35], [-1, -0.9, 0.7], [1, -1.2, 0.6]];
  const bud = nuHoa({ r: 0.2, L: 1.3, m: 0.4, xoan: 1.4, y0: 1.7, tex: vang([[0, '#d86aa4'], [1, '#ee9cc6']], 'rgba(180,40,110,0.2)') }); bud.push(...manh([sweep([[0, 0, 0], [0, 1, 0], [0, 1.9, 0]], (t) => 0.07 + 0.06 * t, 12, 10), tissue({ color: 0xdcbfa6 })]));
  b.dat('hoa', F, q[0], d1).dat('hoa', F, q[1], d2, 0.95).dat('nu', bud, q[2], d3);
  return b.cuong([[[0, 1, 0], q[0], d1], [[0, -2.2, 0], q[1], d2], [[0, -2.2, 0], q[2], d3]], 0.05, T);
}
function caDocDuoc() {
  const b = new Canh({ tilt: 4, dir: [0, 0.36, 1] }), F = khuon('ca-doc-duoc', 0.6), M = laCaMat(), Mv = laCaMat('#4d7f3a'), T = xanh(0x65664a, { rough: 0.55 });
  b.truc([[0, -17, 0], [0.2, -8, 0], [0, 0, 0]], (t) => 0.7 - 0.15 * t, T).truc([[0, -0.4, 0], [-3.4, 3, -0.6], [-7.6, 9, -1.4], [-9.4, 13.4, -1.6]], (t) => 0.46 - 0.2 * t, T).truc([[0, -0.4, 0], [3.4, 2.6, -0.8], [7.8, 7.6, -1.8], [10, 12, -2]], (t) => 0.46 - 0.2 * t, T);
  // lá hình trứng, gốc lệch, răng thưa nhọn, cuống dài, phiến hơi rủ
  [[14, 10, 5.4, 240, -8], [13, 9.4, 5, 118, -5], [9, 6.4, 3.4, 185, -1.4], [9.6, 6.8, 3.4, 262, 9, -7.6, -1.4], [9, 6.2, 3.2, 92, 7.6, 7.8, -1.8], [12, 8.6, 4.4, 30, -10.5], [6.4, 4.2, 2, 300, 5.4, -5.4, -1]].forEach(([L, W, pet, th, y, x = 0, z = 0], i) => b.laUon(L < 9.5 ? Mv : M, { geo: laCa(L, W, { ph: i * 1.9, lech: i % 2 ? 0.12 : -0.12 }), L, ang: [[0, 74], [0.4, 92], [1, 118]], nga: 50 * Math.sin(th * RAD), pet, th, y, x, z, r: 0.3, rp: 0.14, col: 0x8a9560, mang: 0.12 }));
  const bud = nuHoa({ r: 0.8, L: 6, m: 0.35, xoan: 1.2, y0: 3.4, tex: vang([[0, '#dbe6b4'], [1, '#f2f1e2']], 'rgba(160,175,120,0.25)'), dai: { prof: [[0.34, 0], [0.82, 0.5], [0.9, 2.6], [0.88, 5.2]], sau: 0.18, mat: green('#6f9550', '#93b56a') } });
  b.dat('hoa', F, [0.2, 0.9, 0.5], [0.04, 1, 0.16]).dat('nu', bud, [-9.4, 14.1, -1.6], [-0.15, 1, 0.15], 0.85).dat('nu', bud, [10, 12.6, -2], [0.2, 1, 0.1], 0.55);
  return b.cuong([[[0, -0.3, 0.1], [0.2, 0.9, 0.5], [0.04, 1, 0.16]], [[-9.3, 13, -1.6], [-9.4, 14.3, -1.6], [-0.15, 1, 0.15]], [[9.9, 11.7, -2], [10, 12.8, -2], [0.2, 1, 0.1]]], 0.26, T);
}
/** Lá mướp đắng: phiến chia thuỳ sâu kiểu chân vịt, gốc phiến ở (0,0,0). Dùng chung với vườn dược liệu. */
const matMuop = () => laMat('#4f7a30', { n: 6, rough: 0.6, coat: 0.05, bump: 1.1, vein: 'rgba(204,222,150,0.4)' });
export function laMuopDang(M = matMuop(), nu = 30, nv = 10) {
  const tk = { serr: 0.2, sn: 4, claw: 0.34, m: 0.56, e: 0.16, er: 0.06, nu, nv }, ph = (L, W) => ({ L, W, ...tk, con: doi(L * 0.42, 40, L * 0.42, W * 0.46, tk) });
  return manh([uon(thuyLa([{ th: 0, ...ph(5.6, 2.5) }, { th: 52, ...ph(5, 2.2) }, { th: -52, ...ph(5, 2.2) }, { th: 104, ...ph(3.8, 1.8) }, { th: -104, ...ph(3.8, 1.8) }, { th: 146, L: 2.2, W: 1.1, ...tk }, { th: -146, L: 2.2, W: 1.1, ...tk }]), 5.6, [[0, 84], [0.5, 92], [1, 112]], 0.05), M]);
}
function muopDang() {
  const b = new Canh({ tilt: 0, dir: [0, 0.05, 1] }), D = khuon('muop-dang:duc', 0.6), C = khuon('muop-dang', 0.6), T = xanh(0x8aae5c), M = matMuop();
  const day = [[-14, -1.6, -1], [-8, 1.6, 0], [0, 0.4, 0.3], [8, 1.8, 0], [14, 0, -1]]; b.truc(day, 0.13, T, 7);
  const la = laMuopDang(M);
  b.dat('choi-la', ngon(M, { L: 1.5, W: 0.8 }), [13.95, 0, -1], [1, -0.25, -0.2]);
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
  const la1 = (L, th) => petal({ L, W: L * 0.26, claw: 0.4, m: 0.45, e: 0.12, er: 0.05, ek: 1, fold: 0.5, cup: 0.2, ang: [[0, 6], [1, 34]], nu: 14, nv: 8 }).translate(0, 0.28, -0.03).rotateY(-th * RAD);
  const choi = manh([blob(0.11, 0.24, 0.11, [0, 0.18, 0], 10), tissue({ color: 0x8d6a54, rough: 0.9 })], [merge([la1(0.9, 0), la1(0.7, 130), la1(0.55, 245)]), tissue({ color: 0x8fb348, glow: 0.12 })]); // chồi lá mới nhú: hoa nở trước lá
  [[-8.4, 95, 1], [-6.2, 250, 1], [-3.8, 178, 1], [-1.4, 60, 1], [0.8, 285, 1], [3, 165, 0.95], [5, 30, 0], [6.4, 250, 0], [7.9, 130, 0], [9.2, 300, 0]].forEach(([y, th, k], i) => {
    const d = huong(th, 62), r = lerp(0.27, 0.14, (y + 10) / 20), p = [Math.sin(th * RAD) * r, y, -Math.cos(th * RAD) * r]; b.dat(k ? 'hoa' : 'nu', k ? F : bud, p, d, k || [1, 0.85, 0.7, 0.5][i - 6]);
    b.dat('choi-la', choi, [Math.sin((th + 38) * RAD) * r, y + 0.1, -Math.cos((th + 38) * RAD) * r], huong(th + 38, 30));
  });
  b.dat('choi-la', choi, [0, 9.9, 0], [0, 1, 0], 1.2); return b;
}
// ── Hoa đơn độc trên cuống dài ─────────────────────────────────────────────
/** Lá sen hình lọng: lòng trũng ở rốn, mép lượn sóng; gap = hai nửa lá gập lên. */
function laSen(R, k, M, { sau = 0.2, song = 0.1, gap = 0 } = {}) {
  return manh([tube({ prof: [[0.02, 0], [R * 0.12, R * 0.02], [R * 0.45, R * sau * 0.42], [R * 0.8, R * sau * 0.92], [R, R * sau]], nu: 30, nv: 130, mod: (t, th, r, h) => {
    const e = t * t * t, w = Math.sin(5 * th + k) + 0.65 * Math.sin(8 * th + 2.3 * k) + 0.42 * Math.sin(13 * th + 3.1 * k), g = Math.cos(21 * th) * 0.006 * Math.sin(Math.PI * t);
    return [r * (1 + e * 0.035 * Math.sin(3 * th + k) - e * 0.02 * w), h + R * (e * song * w * 0.6 + g + gap * t * t * Math.sin(th + k) ** 2)]; } }), M]);
}
function sen() {
  const b = new Canh({ tilt: 0, dir: [0, 0.2, 1] }), rnd = rng('dam sen'), M = laSenMat(), T = xanh(0x84a05a, { rough: 0.7 }), no = khuon('sen', 0.4), he = khuon(() => hoaSen('he'), 0.4), nu = khuon(() => hoaSen('nu'), 0.4), cg = [], cl = [];
  // cuống có gai nhỏ thưa
  const cuong = (list, g, p, r) => { const m = [lerp(g[0], p[0], 0.45) + (rnd() - 0.5) * 2, p[1] * 0.5, lerp(g[2], p[2], 0.5)], c = new THREE.CatmullRomCurve3([V(g), V(m), V(p)]); list.push(sweep([g, m, p], r, 24, 10)); for (let i = 0; i < 46; i++) { const q = c.getPointAt(0.04 + 0.92 * rnd()), a = rnd() * 6.283; list.push(blob(0.07, 0.05, 0.07, [q.x + Math.cos(a) * r, q.y, q.z + Math.sin(a) * r], 5)); } };
  // lá: [gốc cuống x z, tâm lá x y z, hướng mặt lá, bán kính, độ trũng, độ lượn, độ gập]; đều thấp hơn hoa
  [[-15, -4, -19, 17, -6, [-0.2, 1, 0.22], 14.5, 0.24, 0.17, 0.06], [17, -6, 20, 19, -8, [0.24, 1, 0.26], 15, 0.24, 0.15, 0.04], [-10, 8, -14.5, 9.5, 11, [-0.22, 1, 0.36], 13, 0.2, 0.2, 0.1], [13, 9, 17, 8, 11, [0.2, 1, 0.3], 12.5, 0.22, 0.17, 0.04], [2, -16, 1, 21, -17, [0.05, 1, 0.28], 14, 0.28, 0.13, 0.05]].forEach(([gx, gz, x, y, z, d, R, sau, song, gap], i) => {
    b.dat('la', laSen(R, 1 + i * 1.7, M, { sau, song, gap }), [x, y, z], d); cuong(cl, [gx, 0, gz], [x, y + 0.1, z], 0.34);
  });
  b.dat('la', laSen(7.5, 4.4, M, { sau: 0.02, song: 0.012 }), [1.5, 0.25, 17], [0, 1, 0]).dat('la', laSen(5, 2.2, M, { sau: 0.02, song: 0.01 }), [-24, 0.25, 12], [0, 1, 0]); // lá non nổi trên mặt nước
  // giọt nước đọng trên lá: mặt lá không thấm nước
  const giot = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, roughness: 0.04, envMapIntensity: 2.2, clearcoat: 1 }), G = [[0, 0.62, 0], [1, 0.34, 1.1], [-1.3, 0.26, 0.7], [0.6, 0.2, -1.4], [2.4, 0.22, -0.4]].map(([x, r, z]) => blob(r, r * 0.72, r, [x, r * 0.6 + 0.06, z], 14));
  b.dat('giot', manh([merge(G), giot]), [1.5, 0.3, 17], [0, 1, 0]);
  // hoa ở nhiều tuổi: nụ, hé, nở, gương
  [['hoa', he, [-6, 1], [-7.2, 30, 3], [-0.03, 1, 0.1], 1.2], ['hoa', no, [6, 1], [9.4, 31, 3], [0.06, 1, 0.3], 1.22], ['nu', nu, [-20, -9], [-21, 27, -9], [-0.1, 1, 0.06], 0.95], ['nu', nu, [23, -10], [25, 28, -10], [0.12, 1, 0.05], 0.82], ['nu', nu, [-1, 6], [-0.6, 17.5, 7], [0.05, 1, 0.1], 0.5]].forEach(([part, F, g, p, d, k]) => { b.dat(part, F, p, d, k); const u = V(d).normalize(); cuong(cg, [g[0], 0, g[1]], [p[0] + u.x * 0.2, p[1] + 0.15, p[2] + u.z * 0.2], 0.36 * (0.7 + 0.3 * k));
    const de = new THREE.CylinderGeometry(0.95 * k, 0.3 * (0.7 + 0.3 * k), 0.75 * k, 18, 1); de.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u)); de.translate(p[0] + u.x * 0.05, p[1] + u.y * 0.05, p[2] + u.z * 0.05); cg.push(de); }); // đế hoa loe ra ôm gốc cánh
  // gương sen non, xanh, già: canh-qua.js gắn thêm vào đầm
  b.add({ part: 'cuong', w: 'U', fixed: true }, mesh(merge(cg), T)); b.add({ part: 'cuong-la', w: 'U', fixed: true }, mesh(merge(cl), T));
  // mặt nước tan dần vào nền trắng
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, 0.6], [0.45, 0.46], [0.75, 0.16], [1, 0]].forEach(([t, a]) => g.addColorStop(t, `rgba(150,190,196,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const nuoc = new THREE.Mesh(new THREE.CircleGeometry(35, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map, transparent: true, roughness: 0.1, envMapIntensity: 0.5, depthWrite: false })); nuoc.receiveShadow = true;
  b.add({ part: 'mat-nuoc', w: 'S', fixed: true }, nuoc); return b;
}
// ── Chùm: trục chính mang nhiều hoa có cuống, nở từ dưới lên ───────────────
/** Quả đậu dẹt cong hình liềm: hạt gồ thành nốt, hai mép có gờ sần, đầu có mỏ. */
function quaDau(L, W, hat, mat, matMep) {
  const sp = spine(L, [[0, -14], [0.35, 0], [1, 40]]), rong = (s) => W / 2 * Math.min(1, 0.12 + 1.05 * Math.pow(Math.min(1, s / 0.42), 0.75)) * (s < 0.8 ? 1 : 0.07 + 0.93 * Math.cos((Math.PI / 2) * (s - 0.8) / 0.2) ** 0.8);
  const at = (s, u, x) => { const p = sp(s), c = Math.cos(p.a), n = Math.sin(p.a); return [x, p.y - n * u, -(p.r + c * u)]; };
  const than = grid(80, 32, (s, q) => { const f = q * 2 * Math.PI, w = rong(s), g = Math.cos(f); let d = 0.1; for (let i = 0; i < hat; i++) d += 0.13 * Math.exp(-(((s - 0.24 - i * 0.56 / (hat - 1 || 1)) / 0.05) ** 2) - (g / 0.55) ** 2); return at(s, g * w, Math.sin(f) * Math.min(w, d * W / 1.5)); });
  const mep = [-1, 1].flatMap((d) => [sweep(Array.from({ length: 22 }, (_, i) => at(0.03 + i / 22.5, d * rong(0.03 + i / 22.5), 0)), 0.03 * W, 50, 6), ...Array.from({ length: 40 }, (_, i) => { const t = 0.08 + i * 0.022; return blob(0.032 * W, 0.022 * W, 0.022 * W, at(t, d * rong(t) * 1.012, 0), 5); })]);
  const e = at(1, 0, 0), mo = sweep([at(0.97, 0, 0), e, [0, e[1] + 0.12 * L / 6, e[2] - 0.32 * L / 6]], 0.03, 8, 6);
  return { tpl: manh([than, mat], [merge([...mep, mo]), matMep]), e };
}
function dauVan() {
  const b = new Canh({ tilt: 2, dir: [0.1, 0.06, 1] }), rnd = rng('dau van'), F = khuon('dau-van-trang', 0.42), T = xanh(0x86a050), M = laMat('#3f7030', { n: 5, rough: 0.55, vein: 'rgba(186,212,140,0.34)' }), c = [];
  // thân leo quấn vào nhau; lá và chùm hoa cùng mọc ở một mấu
  const day = (k, r) => Array.from({ length: 15 }, (_, i) => { const x = -10 + i * 1.45, a = i * 0.95 + k; return [x, -9.2 + 0.05 * x + Math.sin(a) * r, Math.cos(a) * r - 0.5]; });
  b.truc(day(0, 0.24), 0.17, xanh(0x7d7a4c)).truc(day(Math.PI, 0.24), 0.12, xanh(0x86a050)).truc([[0, -9.1, -0.4], [0.35, -5, 0], [0.1, 0, 0], [0, 5, 0], [0, 8.7, 0]], (t) => 0.17 - 0.09 * t, T);
  b.dat('choi-la', ngon(M, { L: 1.7, W: 0.9 }), day(Math.PI, 0.24)[14], [1, 0.35, 0.1]);
  // lá 3 lá chét hình trứng tam giác, hai lá bên lệch
  const la = (k) => { const P = (o) => petal({ claw: 0.62, m: 0.25, e: 0.03, er: 0.02, ek: 1, cup: 0.14, crisp: 0.003, wave: 0.04, pleat: 0.003, ruf: 0.07, rn: 2, nu: 36, nv: 16, ...o }), g = [P({ L: 8.4, W: 7, ph: k, ang: [[0, 74], [0.4, 86], [1, 104]] }).translate(0, 0.1, -2)];
    [1, -1].forEach((d) => g.push(P({ L: 7.4, W: 6.6, ph: k + d, skew: -0.22 * d, ang: [[0, 84], [0.4, 94], [1, 110]] }).translate(0, 0, -0.35).rotateY(-88 * d * RAD)));
    return manh([merge(g), M], [merge([sweep([[0, 0, 0], [0, 0.12, -1], [0, 0.1, -2.15]], 0.075, 8, 7), ...[1, -1].map((d) => sweep([[0, 0, 0], [d * 0.45, 0, 0]], 0.09, 4, 7))]), T]); };
  [[[0, -9.1, -0.4], [-6.4, -4.4, 0.2], [-0.4, 0.6, 1], 0.8, 1], [[5.8, -8.9, -0.4], [7, -2.4, -0.6], [0.45, 0.62, 1], 0.74, 2], [[-7.2, -9.5, -0.5], [-6.6, 3.4, -3.4], [-0.35, 0.5, 1], 0.52, 3]].forEach(([a, p, d, k, i]) => { b.dat('la', la(i), p, d, k); c.push([a, p, [d[0] * 0.3, 1, 0.1]]); });
  // nụ phồng dẹt, trắng xanh, đài xanh ôm gốc
  const bud = cong(nuHoa({ r: 0.34, L: 1.12, m: 0.6, khia: 2, tex: vang([[0, '#d3e09c'], [0.5, '#edf2d2'], [1, '#fafaf0']], 'rgba(160,176,110,0.25)'), dai: { prof: [[0.07, 0], [0.24, 0.08], [0.33, 0.3], [0.36, 0.56]], n: 4, sau: 0.3, mat: green('#7fa858', '#a7c97c') } }), 0.34, 0.66);
  const non = nuHoa({ r: 0.2, L: 0.56, m: 0.5, khia: 2, tex: vang([[0, '#8fb35f'], [1, '#c6d99a']], 'rgba(110,140,70,0.3)') });
  // quả: hai quả đã lớn ở gốc chùm, hai quả non; đầu còn dính tràng khô
  const vo = tissue({ tex: { stops: [[0, '#b0d47c'], [0.5, '#cbe598'], [1, '#bfdd8a']], veins: 13, vein: 'rgba(120,156,70,0.28)' }, rough: 0.55, glow: 0.2, trans: 0.45 }), bien = xanh(0x93b95c), kho = manh([merge([0, 90, 200, 290].map((th, i) => petal({ L: 0.95, W: 0.8, claw: 0.3, m: 0.6, e: 0.7, er: 0.3, ang: [[0, 20], [0.5, 60 - i * 9], [1, 10]], cup: 0.5, ruf: 0.14, rn: 4, crisp: 0.05, ph: i, nu: 14, nv: 12 }).rotateY(-th * RAD))), tissue({ tex: vang([[0, '#d9c79a'], [1, '#b98f5c']], 'rgba(120,80,40,0.35)'), rough: 0.95, glow: 0.12 })]);
  const lon = quaDau(6.2, 1.6, 4, vo, bien), be = quaDau(3.4, 0.62, 4, vo, bien), qua = (Q) => gop([[Q.tpl, [0, 0, 0], [0, 1, 0], 1], [kho, Q.e, [0, 0.55, -0.8], Q === lon ? 0.85 : 0.9]]);
  const hop = [qua(lon), qua(be)], Y = [-3.4, -2.1, -0.7, 0.75, 2.2, 3.6, 4.85, 5.9, 6.75, 7.4, 7.95, 8.4];
  [[0, 112, 142, 0, 1], [0, 215, 158, 0, 0.88], [1, 60, 116, 1, 1], [1, 285, 112, 1, 0.92]].forEach(([i, th, a, q, k]) => { const d = huong(th, a), h = huong(th, 80), t = b.tam(Y[i]), p = [t[0] + h[0] * 0.55, Y[i], t[1] + h[2] * 0.55]; b.dat('qua', hop[q], p, d, k); c.push([[0, Y[i], 0], p, d]); });
  Y.forEach((y, i) => { // mỗi mấu một cụm nhỏ, nở từ gốc lên ngọn
    if (i < 1) return; const n = [0, 1, 3, 3, 3, 4, 4, 4, 4, 4, 3, 3][i], no = i < 5, [x, z] = b.tam(y);
    for (let j = 0; j < n; j++) { const th = i * 52 + j * 360 / n + (rnd() - 0.5) * 60 + (i === 1 ? 80 : 0), d = huong(th, (no ? 74 : i < 8 ? 52 : 36) + rnd() * 26), R = no ? 0.8 : i < 8 ? 0.42 : 0.2, p = [x + d[0] * R, y + 0.12 + rnd() * 0.15, z + d[2] * R], nho = i > 7;
      b.dat(no ? 'hoa' : 'nu', no ? F : nho ? non : bud, p, d, no ? 0.96 + rnd() * 0.12 : nho ? 1.15 - (i - 8) * 0.17 : 1.02 - (i - 5) * 0.16); c.push([[x, y, z], p, d]); }
  });
  b.add({ part: 'mau', w: 'T', fixed: true }, mesh(merge(Y.map((y, i) => blob(0.24 - i * 0.012, 0.15 - i * 0.006, 0.24 - i * 0.012, [b.tam(y)[0], y, b.tam(y)[1]], 10))), T));
  return b.cuong(c, 0.05, T);
}
/** Lá trên cành cải canh, cùng dáng với cây ở Vườn dược liệu: lá thân hình mũi mác rộng có răng, càng lên ngọn càng hẹp. */
export const laCaiCanh = (b, ds) => { ds.forEach(([k, L, W, th, y, a, c], i) => b.laUon(laCaiMat(k, k === 't' ? '#4d7f3c' : '#5a8d45'), { geo: laCai(k, L, W, { ph: i * 2.3 + 0.7 }), L, ang: [[0, a], [0.45, (a + c) / 2], [1, c]], pet: 0.25, th, y, rp: 0.07, col: 0xa9c084, song: k === 't' ? 0.1 : 0.06, mang: 0.1 })); return b; };
function caiCanh() {
  const b = new Canh({ tilt: 16, dir: [0, 0.14, 1] }), F = khuon('cai-canh', 0.4), T = xanh(0x8db557), c = [], qua = [];
  b.truc([[0.2, -7.6, 0], [0, -3, 0], [0, 0.9, 0]], (t) => 0.13 - 0.06 * t, T);
  laCaiCanh(b, [['t', 7.6, 3, 105, -6.9, 48, 112], ['n', 6, 1.45, 262, -6.1, 40, 96], ['n', 4.2, 0.95, 20, -4.9, 34, 78]]);
  for (let i = 0; i < 6; i++) { const y = -5.6 + i * 0.62, th = i * 137.5 + 60, d = huong(th, 58), e = V(d).multiplyScalar(1.15).add(V([0, y, 0])), L = lerp(2.6, 1, i / 5), u = huong(th, 34), q = V(u).multiplyScalar(L).add(e); c.push([[0, y, 0], e.toArray(), u]); qua.push(sweep([e, e.clone().lerp(q, 0.5), q], (t) => 0.075 * (t < 0.04 ? 0.6 : t > 0.8 ? 0.45 * (1.15 - t) / 0.35 : 1), 18, 8)); }
  b.add({ part: 'qua', w: 'N', fixed: true }, mesh(merge(qua), xanh(0x9dbb5a)));
  for (let i = 0; i < 11; i++) { const y = -1.9 + i * 0.2, th = i * 137.5, a = lerp(64, 34, i / 10), d = huong(th, a), R = 1.55, p = [d[0] * R, y + d[1] * R, d[2] * R]; b.dat('hoa', F, p, huong(th, a * 0.75)); c.push([[0, y, 0], p, huong(th, a * 0.75)]); }
  const bud = nuHoa({ r: 0.14, L: 0.5, m: 0.5, khia: 4, tex: vang([[0, '#a9bf52'], [0.7, '#cfcf50'], [1, '#ecd23a']], 'rgba(120,140,40,0.25)') });
  for (let i = 0; i < 22; i++) { const q = Math.sqrt((i + 0.5) / 22), th = i * 137.5, d = huong(th, 58 * q), p = [d[0] * 0.62 * q, 1.25 + 0.42 * (1 - q * q), d[2] * 0.62 * q]; b.dat('nu', bud, p, d, 0.55 + 0.5 * q); c.push([[0, 0.8, 0], p, d]); }
  return b.cuong(c, 0.033, T);
}
function rieng() {
  const b = new Canh({ tilt: 4, dir: [0.1, 0.28, 1] }), F = khuon('rieng', 0.45), T = xanh(0xa9b06a), M = laMat('#47752a', { n: 16, coat: 0.3, rough: 0.45, vein: 'rgba(200,220,140,0.22)' }), c = [];
  b.truc([[0, -15, 0], [0, -4, 0]], (t) => 0.55 - 0.2 * t, xanh(0x86a557)).truc([[0, -4.2, 0], [0.1, 1, 0], [0, 6.6, 0]], (t) => 0.17 - 0.07 * t, T);
  [[-12.4, 96, 0.95], [-10.8, 276, 1.05], [-9, 90, 1.05], [-7.2, 268, 0.95], [-5.6, 94, 0.8]].forEach(([y, th, k]) => b.la(M, { L: 19 * k, W: 3, pet: 0.3, th, y, r: 0.32, a: 20, cong: 34, claw: 0.34, m: 0.42, e: 0.08, er: 0.05, cup: 0.22, nu: 44 })); // lá mác dựng, xếp hai dãy
  const bud = nuHoa({ r: 0.32, L: 1.5, m: 0.62, khia: 3, tex: vang([[0, '#d9dcae'], [1, '#f8f1e6']], 'rgba(190,150,130,0.2)') }); bud.push(...manh([blob(0.18, 0.2, 0.18, [0, -0.02, 0], 12), tissue({ color: 0xa9c07a })]));
  for (let i = 0; i < 17; i++) { const y = -2.8 + i * 0.56, th = i * 137.5 + 150, open = i < 7, a = open ? 66 : lerp(62, 24, (i - 7) / 9), d = huong(th, a), R = open ? 0.62 : 0.34, p = [d[0] * R, y + d[1] * R, d[2] * R]; b.dat(open ? 'hoa' : 'nu', open ? F : bud, p, d, open ? 1 : lerp(1, 0.5, (i - 7) / 9)); c.push([[0, y, 0], p, d]); }
  return b.cuong(c, 0.09, T);
}
/** Lá bưởi: cuống có cánh hình tim như một lá con nhỏ, nối với phiến lá bằng một khớp; phiến phình về phía đầu, đầu tù, mép gần nguyên. */
function laBuoi(k, { a = 40, cong = 30, lat = 0, ph = 0 } = {}) {
  const Lc = 2.35 * k, notch = 0.13, wa = [[0, a - 8], [1, a + 4]], e = spine(Lc, wa)(1 - notch), pa = [[0, a + 4], [0.5, a + 4 + cong * 0.5], [1, a + 4 + cong]], g0 = { crisp: 0.002, wave: 0.02, pleat: 0.003, pn: 5, fold: 0.1, ph };
  const gan = sweep([[0, 0, 0], [0, e.y * 0.5, -e.r * 0.5], [0, e.y, -e.r]], 0.075 * k, 8, 7), khop = blob(0.11 * k, 0.12 * k, 0.11 * k, [0, e.y, -e.r], 10);
  const P = petal({ ...g0, L: 8.8 * k, W: 4.5 * k, claw: 0.24, m: 0.56, e: 0.46, er: 0.13, ek: 2.1, notch: 0.014, serr: 0.014, sn: 22, cup: 0.14, nu: 60, nv: 24, ang: pa }).translate(0, e.y, -e.r), C = petal({ ...g0, L: Lc, W: 1.65 * k, claw: 0.12, m: 0.76, e: 0.76, er: 0.12, ek: 2.4, notch, cup: 0.1, nu: 26, nv: 20, ang: wa });
  const M = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0, Math.cos(a * RAD), -Math.sin(a * RAD)), lat * RAD); // lật phiến quanh trục lá
  return [merge([P, C]), merge([gan, khop])].map((g) => g.applyMatrix4(M));
}
function buoi() {
  const b = new Canh({ tilt: 4, dir: [0, 0.2, 1] }), F = khuon('buoi', 0.6), T = xanh(0x6f9a3a), M = laMat('#33631f', { n: 8, coat: 0.5, rough: 0.38, vein: 'rgba(186,214,112,0.42)' }), M2 = laMat('#93bf22', { non: true, n: 8, coat: 0.45, rough: 0.4, vein: 'rgba(232,244,150,0.5)' }), c = [], gai = [];
  b.truc([[0.9, -12, -1], [0.5, -7, -0.7], [0, 0, -0.2], [0.1, 1.8, 0]], (t) => 0.34 - 0.16 * t, T);
  // lá mọc cách; mặt trên phiến quay ra phía người xem
  [[-10.4, 78, 0.98, 64, 24, 58, M], [-8.6, 284, 1.06, 62, 26, -56, M], [-6.4, 66, 1, 58, 26, 54, M], [-4.6, 296, 1, 54, 28, -52, M], [-2.8, 46, 0.95, 48, 24, 28, M], [-2.2, 314, 0.86, 40, 24, -28, M2], [-1, 28, 0.86, 26, 22, 14, M2], [-0.4, 343, 0.7, 14, 20, -8, M2]].forEach(([y, th, k, a, cong, lat, mat], i) => {
    const x = lerp(0.1, 0.85, -y / 12), z = lerp(-0.2, -0.95, -y / 12), [la, gan] = laBuoi(k, { a, cong, lat, ph: i * 1.3 }), h = b.add({ part: 'la', w: 'L', fixed: true, th, r: 0.2, y }, mesh(la, mat), mesh(gan, xanh(0x93b84e))); h.position.x += x; h.position.z += z;
    if (i < 4) { const d = huong(th + 34, 58), q = [x + d[0] * 0.2, y + 0.12, z + d[2] * 0.2]; gai.push(sweep([q, [q[0] + d[0] * 0.55, q[1] + d[1] * 0.55, q[2] + d[2] * 0.55], [q[0] + d[0] * 1.15, q[1] + d[1] * 1.15, q[2] + d[2] * 1.15]], (t) => 0.075 * (1.04 - t), 8, 7)); }
  });
  b.add({ part: 'gai', w: 'U', fixed: true }, mesh(merge(gai), xanh(0x8fae4a)));
  const no = [[[-0.45, 0, 2.2], [-0.12, 0.2, 1]], [[0.7, 2.7, 0.5], [0.2, 1, 0.55]], [[2.7, 1.1, 0.4], [0.9, 0.5, 0.55]], [[-2.6, 0.7, 0.2], [-1, 0.22, 0.4]]];
  no.forEach(([p, d], i) => { b.dat('hoa', F, p, d, [1.1, 1, 0.98, 0.94][i]); c.push([[0, [-0.8, 1.5, 0.6, -0.2][i], -0.1], p, d]); });
  const bud = nuHoa({ r: 0.62, L: 1.75, m: 0.52, tu: 0.84, khia: 4, y0: 0.12, tex: vang([[0, '#9fbe34'], [0.28, '#c6d86c'], [0.52, '#f3f3d6'], [0.86, '#fbfaf0'], [1, '#c9d870']], 'rgba(170,185,90,0.25)'), dai: { prof: [[0.15, 0], [0.36, 0.06], [0.48, 0.3]], sau: 0.3, mat: green('#7da82f', '#a9c84c') } });
  const non = nuHoa({ r: 0.62, L: 1.4, m: 0.5, tu: 0.84, khia: 4, y0: 0.12, tex: vang([[0, '#8fb32c'], [0.6, '#b9d150'], [1, '#d3e07c']], 'rgba(120,150,40,0.3)'), dai: { prof: [[0.15, 0], [0.38, 0.06], [0.5, 0.32]], sau: 0.3, mat: green('#7da82f', '#a9c84c') } });
  [[-1.7, 2.1, 0.7, 1], [-0.75, 2.5, 0.9, 1.05], [1.75, 1.7, 1, 0.85], [1.9, 0.75, 1.3, 0.8], [-2.1, -0.5, 1.5, 1.05], [-1.9, -1.5, 0.9, 0.95], [-1.1, -2.3, 1.2, 0.95], [0.05, -2.5, 1.5, 1.05], [1.9, -0.7, 1.7, 1.08], [2.9, -0.7, 0.8, 0.8], [2.6, -1.7, 1, 1], [1.5, -1.8, 1.2, 0.75], [3.3, -0.1, 0.2, 0.9], [-2.4, 1.6, -0.6, 0.8]].forEach(([x, y, z, k], i) => {
    const l = Math.hypot(x, y, z), d = [x / l, y / l + 0.12, z / l], q = 0.8; b.dat('nu', [2, 3, 5, 9, 11, 13].includes(i) ? non : bud, [x * q, y * q, z * q], d, k); c.push([[0.1, y * 0.4 - 0.3, -0.1], [x * q, y * q, z * q], d]);
  });
  return b.cuong(c, 0.12, T);
}
// ── Vòng giả, tán, ngù ─────────────────────────────────────────────────────
/** qua: cành đã kết quả, các vòng chỉ còn đài khô mang quả nhỏ bên trong. */
function ichMau(qua = false) {
  const b = new Canh({ tilt: 2, dir: [0.16, 0.3, 1] }), F = khuon('ich-mau', 0.2), T = xanh(0x8b8570, { rough: 0.75 }), M = laMat('#43693a', { n: 9, rough: 0.7, coat: 0.03, bump: 1.4, lung: 0.55, vein: 'rgba(190,212,160,0.34)' }), rnd = rng('ich mau');
  // thân vuông, bốn mặt có rãnh dọc, ám tím ở góc
  b.truc([[0, -11, 0], [0, -4, 0], [0, 4.6, 0]], (t) => 0.31 - 0.2 * t, T, 4).truc([[0, -11, 0], [0, -4, 0], [0, 4.5, 0]], (t) => (0.31 - 0.2 * t) * 0.82, xanh(0x9aa873, { rough: 0.7 }), 8);
  const tk = { serr: 0.08, sn: 5, claw: 0.42, m: 0.46, e: 0.12, er: 0.05 };
  // lá dưới: 3 thuỳ sâu, mỗi thuỳ lại xẻ; gốc hẹp hình nêm
  const xe = (k, sau) => [{ d: 0, th: 0, L: 3 * k, W: 1.1 * k, claw: 0.1, m: 0.85, e: 0.85 },
    { d: 2 * k, th: 0, L: 5.8 * k, W: 0.98 * k, ...tk, sn: 6, con: [...doi(2.3 * k, 32, 1.7 * k * sau, 0.42 * k, tk), ...doi(3.6 * k, 28, 0.9 * k * sau, 0.32 * k, tk)] },
    ...doi(1.9 * k, 34, 4.7 * k * sau, 0.84 * k, { ...tk, con: [{ d: 2 * k, th: 32, L: 1.5 * k * sau, W: 0.38 * k, ...tk }, { d: 2.5 * k, th: -32, L: 0.9 * k * sau, W: 0.32 * k, ...tk }] })];
  const dai = (L, W, rang) => [{ L, W, claw: 0.3, m: 0.46, e: 0.14, er: 0.04, serr: rang, sn: 6, nu: 40 }]; // lá phần mang hoa: hẹp như dải
  [[-9.6, 20, 'x', 1.06, 1, 58], [-6, 112, 'x', 1, 0.95, 56], [-3.6, 28, 'x', 0.9, 0.85, 54], [-1.9, 116, 'x', 0.78, 0.62, 52], [-0.6, 24, 'd', 6.6, 0.74, 50, 0.3], [0.5, 112, 'd', 6.2, 0.62, 46, 0.22], [1.4, 22, 'd', 5.8, 0.54, 40, 0.12], [2.2, 114, 'd', 5.2, 0.46, 34, 0], [2.9, 24, 'd', 4.6, 0.4, 27, 0], [3.5, 112, 'd', 3.9, 0.34, 20, 0], [4, 22, 'd', 3.1, 0.28, 13, 0]].forEach(([y, th, kieu, k, w, a, rang]) => [0, 180].forEach((q) => {
    const x = kieu === 'x', L = x ? 7.8 * k : k; b.laUon(M, { list: x ? xe(k, w) : dai(k, w, rang), L, ang: x ? [[0, a], [0.4, a + 20], [1, a + 62]] : [[0, a], [0.35, a + 14], [1, a + (a > 30 ? 56 : 30)]], pet: x ? 1.8 * k : 0.12, th: th + q + rnd() * 8, y, r: 0.16, rp: x ? 0.075 : 0.05, col: 0x7f9466, mang: 0.24 });
  }));
  // vòng hoa: quả cầu gai của đài và lá bắc nhọn, mỗi lúc chỉ nở vài hoa
  const nau = tissue({ tex: { stops: qua ? [[0, '#a8976a'], [0.5, '#b09a72'], [1, '#8c6e50']] : [[0, '#8d9a66'], [0.5, '#8a7a62'], [1, '#6f4c52']], veins: 5, vein: 'rgba(60,30,40,0.3)' }, rough: 0.75, glow: 0.05 }), non = tissue({ tex: { stops: [[0, '#8fae5c'], [0.7, '#a3b46e'], [1, '#a87f6c']], veins: 5, vein: 'rgba(80,90,40,0.3)' }, rough: 0.7, glow: 0.06 });
  const dg = tube({ prof: [[0.05, 0], [0.13, 0.08], [0.16, 0.35], [0.27, 0.74]], edge: teeth(5, 0.42, 0.5), nu: 6, nv: 20 }), gai = sweep([[0, 0, 0], [0, 0.3, 0.02], [0, 0.6, -0.02]], (t) => 0.02 * (1.05 - t), 4, 4);
  const hong = tissue({ tex: vang([[0, '#f7e3ee'], [1, '#e7a3cc']], 'rgba(180,60,130,0.2)'), glow: 0.3, trans: 0.6 }), nuH = blob(0.14, 0.2, 0.15, [0, 0.82, -0.02], 9), hachN = qua ? manh([merge([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => blob(0.05, 0.12, 0.05, [x * 0.052, 0.42, z * 0.052], 6))), tissue({ color: 0x5d4028, rough: 0.8 })]) : null;
  [[-6, 1, 6], [-3.6, 1, 3], [-1.9, 1, 7], [-0.6, 0.98, 7], [0.5, 0.92, 6], [1.4, 0.84, 4], [2.2, 0.74, 0], [2.9, 0.64, 0], [3.5, 0.54, 0], [4, 0.44, 0], [4.4, 0.34, 0]].forEach(([y, k, no], v) => {
    if (qua) no = 0; const D = [], H = [], Q = [], m = v > (qua ? 8 : 5) ? non : nau, lech = v * 37; let c = 0;
    [[9, -26, 0], [12, 4, 15], [10, 32, 5], [6, 58, 20]].forEach(([n, len, s], hang) => { for (let i = 0; i < n; i++) {
      const th = s + lech + i * 360 / n + (rnd() - 0.5) * 9, a = 90 - len + (rnd() - 0.5) * 8, d = huong(th, a), p = [d[0] * 0.24, d[1] * 0.3, d[2] * 0.24], mo = hang === 1 || hang === 2 ? (c++ * 7) % 22 < no : false;
      D.push([manh([dg, m]), p, d, 1], [manh([gai, m]), p, huong(th + 13, a + 9), 1]);
      if (qua && (hang === 1 || hang === 2) && v < 9) Q.push([hachN, p, d, 1]);
      if (mo) H.push([F, p.map((q, e) => q + d[e] * 0.3), d, 1.1]); else if (no && hang && (c + i) % 3 === 0) D.push([manh([nuH, hong]), p, d, 1]);
    } });
    b.dat(qua ? 'dai' : 'nu', gop(D), [0, y + 0.3 * k, 0], [0, 1, 0], k); if (Q.length) b.dat('qua-chin', gop(Q), [0, y + 0.3 * k, 0], [0, 1, 0], k); if (H.length) b.dat('hoa', gop(H), [0, y + 0.3 * k, 0], [0, 1, 0], k);
  });
  return b;
}
function bachHop() {
  const b = new Canh({ tilt: 2, dir: [0.05, 0.06, 1] }), F = khuon('bach-hop', 0.5), T = xanh(0x6a8a4a), M = laMat('#476f28', { n: 1, coat: 0.3, rough: 0.45, vein: 'rgba(190,212,130,0.25)' }), c = [];
  b.truc([[0.6, -24, 0], [0, -10, 0], [0, 0, 0]], (t) => 0.5 - 0.16 * t, T);
  for (let i = 0; i < 20; i++) b.la(M, { L: lerp(12.5, 6, i / 19), W: lerp(2.3, 1.5, i / 19), pet: 0.05, th: i * 137.5 + 80, y: -23 + i * 1.12, r: 0.4, a: 44, cong: 54, claw: 0.35, m: 0.35, e: 0.1, er: 0.08 });
  [[[-3.6, 3.4, 1.6], [-1, -0.04, 0.72]], [[3.8, 2.8, 1.4], [1, -0.12, 0.62]], [[0.4, 4.6, 2.6], [0.12, 0.16, 1]]].forEach(([p, d]) => { b.dat('hoa', F, p, d); c.push([[0, -0.1, 0], p, d]); });
  const bud = nuHoa({ r: 1.25, L: 12, m: 0.6, khia: 3, tex: vang([[0, '#a9b56a'], [0.35, '#d6d9a8'], [1, '#efe9dc']], 'rgba(130,60,70,0.3)') }), p = [1.6, 5.4, -1.8], d = [0.35, 0.9, -0.2]; b.dat('nu', bud, p, d); c.push([[0, -0.1, 0], p, d]);
  return b.cuong(c, 0.24, T);
}
/** Đầu hoa cúc kép cho bản nhẹ trong vườn: bốn vòng cánh, mỗi cánh hai tam giác, giữ được hình bông khi nhìn từ xa. */
function cucNhe() {
  const vong = (n, r0, r1, y0, y1, w, lech) => { const P = [], N = [], U = [], I = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + lech, s = Math.sin(a), c = -Math.cos(a), m = lerp(r0, r1, 0.62), ym = lerp(y0, y1, 0.62) + 0.05, o = P.length / 3; [[r0, 0, y0], [m, w, ym], [r1, 0, y1], [m, -w, ym]].forEach(([q, t, y]) => { P.push(s * q + c * t, y, c * q - s * t); N.push(s * 0.5, 0.86, c * 0.5); U.push(0.5, 0.5); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
  const m = (c) => tissue({ color: c, glow: 0.2 }); return [{ geo: vong(10, 0.1, 1.5, 0.3, 0.12, 0.32, 0), mat: m(0xf0c40f) }, { geo: vong(9, 0.08, 1.25, 0.4, 0.62, 0.3, 0.3), mat: m(0xf8d21a) }, { geo: vong(8, 0.05, 0.85, 0.5, 1.0, 0.25, 0.7), mat: m(0xfada28) }, { geo: vong(5, 0.0, 0.42, 0.7, 1.18, 0.18, 0.2), mat: m(0xe9b312) }];
}
/** choNo: ngọn còn toàn nụ xanh, vươn cao hơn các ngọn đang nở. */
function cucHoaVang(choNo) {
  const b = new Canh({ tilt: 24, dir: [0, 0.2, 1] }), nhe = mucChiTiet() < 0.2, F = nhe ? cucNhe() : khuon('cuc-hoa-vang:cum', 0.24), T = xanh(0x7d8f55, { rough: 0.75 }), M = laMat('#3f6b33', { n: 6, rough: 0.74, coat: 0.02, bump: 1.3, lung: 0.55, vein: 'rgba(176,200,140,0.34)' }), nh = [], rnd = rng('cuc canh');
  b.truc([[0.3, -10.5, 0], [0, -5, 0.1], [0, 1.6, 0]], (t) => 0.19 - 0.08 * t, T);
  // lá hình trứng xẻ lông chim nông, thuỳ có răng
  const tk = { serr: 0.13, sn: 3, claw: 0.66, m: 0.46, e: 0.36, er: 0.16 }, la = (k) => [{ d: 0, th: 0, L: 5.6 * k, W: 2.7 * k, ...tk, sn: 7, claw: 0.42 }, ...doi(0.6 * k, 62, 2.3 * k, 1.6 * k, tk), ...doi(1.8 * k, 50, 2.6 * k, 1.6 * k, tk), ...doi(3.2 * k, 38, 1.8 * k, 1.2 * k, tk)];
  [[-9.8, 100, 1.05], [-8.8, 235, 1.1], [-7.8, 10, 1.05], [-6.8, 150, 1.05], [-5.8, 290, 1], [-4.8, 60, 0.95], [-3.9, 195, 0.9], [-3, 330, 0.85], [-2.2, 105, 0.78], [-1.4, 240, 0.7], [-0.6, 20, 0.62], [0.2, 160, 0.52], [0.9, 290, 0.42]].forEach(([y, th, k]) => b.laUon(M, { list: la(k), L: 5.6 * k, ang: [[0, 50], [0.5, 74], [1, 108]], pet: 1.1 * k, th, y, r: 0.12 }));
  const dai = green('#7f9d4e', '#b9bd84'), vay = (n, r, y, L) => Array.from({ length: n }, (_, i) => petal({ L, W: 0.24, claw: 0.8, m: 0.4, e: 0.6, er: 0.3, cup: 0.3, ang: [[0, 70], [1, 8]], nu: 8, nv: 6 }).translate(0, y, -r).rotateY(-(i * 360 / n + y * 90) * RAD)), hoaNu = tissue({ color: 0xf2b81c, glow: 0.25, rough: 0.8 }); // nụ: tổng bao ôm khối hoa vàng
  const hat = []; for (let i = 0; i < 60; i++) { const q = Math.sqrt((i + 0.5) / 60), t = i * 2.4; hat.push(blob(0.045, 0.045, 0.045, [Math.sin(t) * q * 0.32, 0.42 + 0.2 * Math.sqrt(1 - q * q * 0.9), -Math.cos(t) * q * 0.32], 5)); }
  const bud = manh([merge([blob(0.36, 0.26, 0.36, [0, 0.24, 0], 14), ...vay(8, 0.12, 0.02, 0.4), ...vay(11, 0.2, 0.08, 0.5)]), dai], [merge(hat), hoaNu]);
  // các đầu hoa gần như cùng một mặt phẳng dù cuống dài ngắn khác nhau
  // mỗi cành con trong ngọn mang hoa cao thấp khác nhau, gom thành vòm lỏng
  (choNo ? [[0.1, 0, 5.2, 0, 1.2], [1.3, 40, 4.6, 0, 0.8], [1.5, 160, 4.1, 0, 0.4], [1.6, 280, 4.3, 0, 0.2], [2.1, 100, 3, 0, -0.4], [2.2, 220, 2.6, 0, -0.9], [2.3, 340, 2.2, 0, -1.4]] : [[0.1, 0, 5.7, 1, 1.2], [2.7, 25, 4.9, 1, 0.4], [2.9, 98, 5.2, 1, -0.2], [2.7, 168, 4.3, 1, -0.8], [2.9, 235, 5, 1, -1], [2.7, 302, 4.4, 1, 0.1], [4.7, 60, 2.9, 1, -1], [4.8, 128, 2.2, 1, -1.8], [4.6, 200, 1.7, 1, -2.4], [4.8, 266, 2.6, 1, -1.6], [4.6, 335, 2, 1, -0.9], [4.2, 82, 5.4, 0, -0.6], [4.1, 182, 5, 0, -0.9], [6.6, 95, 4, 0, -1.6], [6.4, 235, 3.8, 0, -2]]).forEach(([R, th, y, k, y0], i) => {
    const p = [Math.sin(th * RAD) * R, y, -Math.cos(th * RAD) * R], d = huong(th + (rnd() - 0.5) * 60, R * 9 + rnd() * 18); b.dat(k ? (nhe ? 'hoa-nhe' : 'hoa') : 'nu', k ? F : bud, p, d, k ? 0.92 + rnd() * 0.14 : choNo ? 0.55 + 0.12 * (i % 3) : [1, 0.8, 0.9, 0.7][i - 11]); nh.push([[0, y0, 0], p, d]);
  });
  return b.cuong(nh, 0.06, T);
}

// Tiểu hồi: tán kép ở ngọn, lá xẻ lông chim nhiều lần thành sợi mảnh như chỉ
const tanHoi = FLOWERS['tieu-hoi:cum'];
function tieuHoi() {
  const b = tanHoi(), M = tissue({ color: 0x5f8f43, rough: 0.6, glow: 0.05 }), T = xanh(0x7ba04c); b.dir = [0, 0.16, 1]; b.tilt = 12;
  const soi = (L, r, cap, out, G) => { out.push(sweep([[0, 0, 0], [0, 0, -L * 0.5], [0, 0, -L]], (t) => r * (1 - 0.6 * t), 4, 4).applyMatrix4(G)); if (cap) for (let i = 0; i < [0, 3, 4, 6][cap]; i++) { const t = 0.22 + 0.7 * i / [1, 3, 4, 6][cap]; [-1, 1].forEach((s) => soi(L * (0.52 - 0.26 * t), r * 0.62, cap - 1, out, G.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -L * t)).multiply(new THREE.Matrix4().makeRotationY(-s * (50 - 14 * t) * RAD)).multiply(new THREE.Matrix4().makeRotationZ(s * 0.35)))); } return out; };
  b.add({ part: 'truc', w: 'T', fixed: true }, mesh(sweep([[0, 0, 0], [0, -4, 0], [0.2, -9, 0]], (t) => 0.13 + 0.06 * t, 20, 12), T));
  [[-3.4, 98, 6.4, 40], [-6.6, 268, 8, 48]].forEach(([y, th, L, a]) => { const g = uon(merge(soi(L, 0.05, 3, [], new THREE.Matrix4())), L, [[0, a], [0.5, a + 24], [1, a + 60]]);
    b.add({ part: 'la', w: 'L', fixed: true, th, r: 0.1, y }, mesh(g, M), mesh(petal({ L: 1.7, W: 0.75, claw: 0.9, m: 0.3, e: 0.3, er: 0.2, cup: 1.1, ang: [[0, 4], [1, 26]], nu: 14, nv: 12 }).translate(0, -1.2, 0.08), T)); }); // bẹ lá ôm thân
  return b;
}
// Lay ơn: bông ở ngọn, hoa không cuống, mỗi hoa hai lá bắc, nở từ dưới lên; lá hình gươm xếp hai dãy
function layOn() {
  const b = new Canh({ tilt: 0, dir: [-0.22, 0.05, 1] }), F = khuon('lay-on', 0.36), T = xanh(0x7f9f56);
  b.truc([[0.2, -24, 0], [0, -8, 0], [0.1, 8, 0], [-0.2, 21, 0.2]], (t) => 0.46 - 0.3 * t, T);
  // lá gươm: cùng một hàm dựng với cây ở Vườn dược liệu; bẹ ôm thân, xếp hai dãy, lá trên ngắn và hẹp dần
  [[-1, 31, 3.1, 6, 24, 0.95, 0, 8], [1, 34, 3.4, 8.5, 20, 0.86, 0, -10], [-1, 32, 3.2, 11, 15, 0.78, 0, 6], [1, 30, 2.9, 13.5, 12, 0.7, 0, 12], [-1, 17, 2.1, 6, 15, 0.56, 10.5, -8]].forEach(([s, L, W, hs, A, rs, y, van], i) => { const g = laGuom({ s, L: L / 100, W: W / 100, hs: hs / 100, A, rs: rs / 100, rz: rs * 0.0082, y0: 0, lz: (i - 2) * 0.0011, ru: [16, 5, 10, 3, 6][i], van }, 60, 22), q = g.attributes.uv; for (let k = 0; k < q.count; k++) q.setY(k, 0.16 + 0.84 * q.getY(k)); g.scale(100, 100, 100).translate(0.2 - 0.0125 * y, y - 24.6, 0); b.add({ part: 'la', w: 'L', fixed: true }, mesh(g, tissue(laGuomTM(['#ffffff', '#e4f0dc', '#f7ffe4'][i % 3])))); });
  const xb = tissue({ tex: { stops: [[0, '#7d9f50'], [0.7, '#8fae60'], [1, '#a98f68']], veins: 13, parallel: true, vein: 'rgba(225,238,180,0.28)' }, glow: 0.06 }), bac = (L, W) => merge([[180, L, W], [0, L * 0.86, W * 0.9]].map(([th, l, w]) => petal({ L: l, W: w, claw: 0.7, m: 0.32, e: 0.1, er: 0.05, ek: 1, cup: 0.75, ang: [[0, 14], [0.4, 0], [1, -5]], nu: 18, nv: 10 }).translate(0, 0, -0.3).rotateY(-th * RAD)));
  const mau = tissue({ tex: vang([[0, '#dfe6bd'], [0.3, '#f4c3a6'], [0.7, '#ee8468'], [1, '#d84c48']], 'rgba(180,50,45,0.3)'), glow: 0.22, trans: 0.5, bump: 1 });
  const hoaNu = (L, r) => tube({ prof: [[0.2, 0.6], [r * 0.5, L * 0.35], [r, L * 0.68], [r * 0.72, L * 0.88], [0.02, L]], nu: 26, nv: 50, mod: (t, th, q, y) => { const z = ((th / (2 * Math.PI)) * 3 + t * 0.8) % 1; return [q * (1 + 0.16 * z - 0.12 * Math.exp(-((Math.min(z, 1 - z) / 0.06) ** 2))), y]; } });
  const sap = manh([hoaNu(8, 1.15), mau], [bac(4.8, 2.3), xb]), nho = manh([hoaNu(6, 0.72), mau], [bac(4.6, 2.1), xb]), kin = manh([bac(4.2, 1.9), xb], [blob(0.42, 1.5, 0.42, [0, 1.7, 0], 12), xb]);
  [[-8.4, 150, F, 1], [-4, 212, F, 1], [0.4, 148, F, 0.94], [4.6, 210, F, 0.84], [8.4, 152, sap, 0.9], [11.4, 208, nho, 0.95], [13.8, 156, nho, 0.8], [15.8, 204, kin, 0.86], [17.4, 158, kin, 0.74], [18.8, 200, kin, 0.62], [20, 170, kin, 0.5]].forEach(([y, th, K, k]) => { const d = huong(th, K === F ? 26 : 17), r = lerp(0.36, 0.12, (y + 10) / 32); b.dat(K === F ? 'hoa' : 'nu', K, [Math.sin(th * RAD) * r, y, -Math.cos(th * RAD) * r], d, k); });
  return b;
}
Object.assign(FLOWERS, {
  'tieu-hoi:cum': tieuHoi, 'ich-mau:canh': () => ichMau(),
  'dam-but:canh': damBut, 'dua-can:canh': duaCan, 'ca-doc-duoc:canh': caDocDuoc, 'dau-van-trang:canh': dauVan, 'cai-canh:canh': caiCanh, 'bach-hop:canh': bachHop,
  'rieng:canh': rieng, 'cuc-hoa-vang:canh': () => cucHoaVang(), 'cuc-hoa-vang:canh-nu': () => cucHoaVang(true), 'sen:canh': sen, 'muop-dang:canh': muopDang, 'buoi:canh': buoi, 'dao:canh': dao, 'lay-on:canh': layOn,
});
export { laMat, ngon, moDau, moMat, ichMau, laBuoi, laSen, khuon, manh, nuHoa, gop, cong, Canh, laXoe, doi, vang, xanh, huong, theDat };
