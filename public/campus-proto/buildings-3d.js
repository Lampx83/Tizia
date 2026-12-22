// ─────────────────────────────────────────────────────────────────────────
// Nhà, cây, xe, người của khuôn viên 3D, dựng hoàn toàn bằng mã.
// 1 đơn vị = 1 ô lưới của campuses.js (khoảng 7 m). Mặt tiền nhà nhìn về +Z.
// Mỗi nhà gộp thành 2 lưới: khối đặc (màu theo đỉnh) và kính.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos, max, min, abs, round, floor } = Math;
const _c = new THREE.Color();
export const rnd = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const shade = (h, k) => '#' + _c.set(h).multiplyScalar(k).getHexString();
export const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(_c.set(b), t).getHexString();

export const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
export const matHi = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#ffb84d', emissiveIntensity: 0.16 });
export const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.65, envMapIntensity: 1.25 });

/** Bộ gom khối: mọi hàm vẽ đều cộng vào danh sách rồi gộp một lần. y là đáy khối. */
export class Kit {
  constructor() { this.s = []; this.g = []; this.M = null; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry);
    g.translate(x, y, z); if (this.M) g.applyMatrix4(this.M);
    const n = g.attributes.position.count, C = new Float32Array(n * 3); _c.set(color);
    for (let i = 0; i < n; i++) { const k = o.vary ? 1 + (((i / 3 | 0) * 7919 % 97) / 97 - 0.5) * o.vary : 1; C[i * 3] = _c.r * k; C[i * 3 + 1] = _c.g * k; C[i * 3 + 2] = _c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); (o.glass ? this.g : this.s).push(g); return this;
  }
  box(w, h, d, x, y, z, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o); }
  cyl(r, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg || 14), c, x, y + h / 2, z, o); }
  ball(r, x, y, z, c, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 8); if (o.sc) g.scale(...o.sc); return this.add(g, c, x, y, z, o); }
  /** Khối đùn theo trục Z từ mặt cắt [[x,y],…]. */
  ext(pts, d, x, y, z, c, o) { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, o); }
  /** Mái dốc hai phía, nóc chạy theo X. */
  gable(w, h, d, x, y, z, c, o) { const t = 0.05, a = d / 2; return this.ext([[-a, 0], [0, h], [a, 0], [a, t], [0, h + t], [-a, t]], w, x, y, z, c, { ...o, ry: PI / 2 + (o?.ry || 0) }).ext([[-a * 0.94, 0], [0, h * 0.96], [a * 0.94, 0]], w * 0.93, x, y, z, o?.fill || '#f3ead8', { ry: PI / 2 + (o?.ry || 0) }); }
  /** Mái ngói bốn phía. */
  hip(w, h, d, x, y, z, c) {
    const a = w / 2, b = d / 2, r = max(0.02, a - b), P = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-r, h, 0], [r, h, 0]], T = [0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4], v = [];
    for (const i of T) v.push(...P[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    this.add(g, c, x, y + 0.03, z).box(w, 0.035, d, x, y, z, shade(c, 0.8)); this.box(r * 2 + 0.06, 0.035, 0.06, x, y + h, z, shade(c, 0.75));
    const n = round(w / 0.22); for (let i = 1; i < n; i++) { const X = -a + (w * i) / n, top = abs(X) > r ? h * (a - abs(X)) / (a - r) : h, L = Math.hypot(b * top / h, top); for (const s of [1, -1]) this.box(0.018, 0.018, L, x + X, y + top / 2 + 0.03, z + s * (b - b * top / h / 2), shade(c, 0.86), { rx: s * Math.atan2(h, b) }); }
    return this;
  }
  /** Mái vòm chạy theo X. */
  vault(w, h, d, x, y, z, c) { const P = []; for (let i = 0; i <= 14; i++) { const a = PI * i / 14; P.push([cos(a) * d / 2, sin(a) * h]); } this.ext(P, w, x, y, z, c, { ry: PI / 2 }); const n = round(w / 0.4); for (let i = 0; i <= n; i++) this.ext(P.map((p) => [p[0] * 1.02, p[1] * 1.03]), 0.03, x - w / 2 + w * i / n, y, z, shade(c, 0.86), { ry: PI / 2 }); return this; }
  /** Cửa sổ trên mặt f ('f' trước, 'b' sau, 'l' trái, 'r' phải): khung, kính, nẹp. */
  win(w, h, u, y, at, f = 'f', o = {}) {
    const fr = o.frame || '#f4f6f7', gl = o.glass || '#7fa8bb', t = 0.03, X = f === 'l' || f === 'r', s = f === 'f' || f === 'r' ? 1 : -1;
    const B = (a, b, c, uu, yy, off, col, op) => X ? this.box(c, b, a, at + off * s, yy, uu, col, op) : this.box(a, b, c, uu, yy, at + off * s, col, op);
    B(w + 0.05, h + 0.05, t, u, y - 0.025, 0, fr); B(w, h, t, u, y, 0.012, gl, { glass: true });
    if (o.mull !== 0) { const n = o.mull || (w > 0.3 ? 2 : 1); for (let i = 1; i <= n - 1 || (n === 1 && i === 1); i++) B(0.014, h, t, u - w / 2 + (w * i) / (n === 1 ? 2 : n), y, 0.02, fr); }
    if (o.sill) B(w + 0.1, 0.022, 0.06, u, y - 0.045, 0.02, o.sill); return this;
  }
  build() {
    const G = new THREE.Group();
    if (this.s.length) { const m = new THREE.Mesh(mergeGeometries(this.s), mat); m.castShadow = m.receiveShadow = true; G.add(m); G.userData.body = m; }
    if (this.g.length) { const m = new THREE.Mesh(mergeGeometries(this.g), glassMat); m.receiveShadow = true; G.add(m); }
    return G;
  }
}

// ── chi tiết dùng lại ─────────────────────────────────────────────────────
const F = 0.46; // cao một tầng
const steps = (k, w, x, z, n = 3, c = '#cfc9bd') => { for (let i = 0; i < n; i++) k.box(w - i * 0.02, 0.035, 0.09 * (n - i), x, i * 0.035, z + 0.045 * (n - i), c); };
const door = (k, x, y, z, w = 0.34, h = 0.34, c = '#5a3d2b') => { k.box(w + 0.06, h + 0.04, 0.03, x, y, z, '#f1ede4').box(w, h, 0.03, x, y, z + 0.012, c).box(0.012, h, 0.03, x, y, z + 0.018, shade(c, 0.6)); };
const glassDoor = (k, x, y, z, w = 0.5, h = 0.36, fr = '#3d474f') => k.win(w, h, x, y, z, 'f', { frame: fr, glass: '#8fc1d4', mull: 2 });
const parapet = (k, w, d, y, c, h = 0.09, x = 0, z = 0) => { const t = 0.05; k.box(w, h, t, x, y, z + d / 2 - t / 2, c).box(w, h, t, x, y, z - d / 2 + t / 2, c).box(t, h, d, x - w / 2 + t / 2, y, z, c).box(t, h, d, x + w / 2 - t / 2, y, z, c); };
const roofFlat = (k, w, d, y, c, x = 0, z = 0) => { k.box(w - 0.04, 0.02, d - 0.04, x, y, z, '#a9aca9'); parapet(k, w + 0.04, d + 0.04, y - 0.02, c, 0.12, x, z); };
const ac = (k, x, y, z) => k.box(0.2, 0.13, 0.15, x, y, z, '#dfe3e5').cyl(0.05, 0.012, x, y + 0.13, z, '#6d767c');
const tank = (k, x, y, z) => { for (const [a, b] of [[-0.09, -0.06], [0.09, -0.06], [-0.09, 0.06], [0.09, 0.06]]) k.cyl(0.01, 0.12, x + a, y, z + b, '#7b858c', { seg: 5 }); k.add(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 14), '#c9d3da', x, y + 0.2, z, { rz: PI / 2 }); };
const windows = (k, W, D, y0, floors, o = {}) => { // cửa sổ đều quanh nhà
  const n = o.n || max(2, round(W / 0.52)), m = o.m || max(1, round(D / 0.62)), h = o.h || 0.24, w = o.w || min(0.32, W / n * 0.62);
  for (let f = o.from || 0; f < floors; f++) { const y = y0 + f * F + 0.12; for (let i = 0; i < n; i++) { const u = -W / 2 + W * (i + 0.5) / n; if (!(o.skipF && o.skipF(f, i, n))) k.win(w, h, u, y, D / 2, 'f', o); k.win(w, h, u, y, -D / 2, 'b', o); } if (!o.noSide) for (let i = 0; i < m; i++) { const u = -D / 2 + D * (i + 0.5) / m; k.win(w, h, u, y, W / 2, 'r', o); k.win(w, h, u, y, -W / 2, 'l', o); } }
};
const plinth = (k, W, D, c = '#bdb8ad') => k.box(W + 0.16, 0.06, D + 0.16, 0, 0, 0, c);
const bench = (k, x, z, ry = 0) => k.box(0.3, 0.02, 0.09, x, 0.08, z, '#a7774a', { ry }).box(0.26, 0.08, 0.03, x, 0, z, '#6b7278', { ry });
const parasol = (k, x, z, c) => { k.cyl(0.008, 0.3, x, 0, z, '#e9ecee', { seg: 6 }).cyl(0.18, 0.08, x, 0.28, z, c, { top: 0.005, seg: 8 }).cyl(0.075, 0.012, x, 0.115, z, '#f5f2ea', { seg: 12 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.cyl(0.028, 0.065, x + cos(a) * 0.12, 0, z + sin(a) * 0.12, shade(c, 0.8), { seg: 8 }); } };
export const hedge = (k, w, x, z, d = 0.1, c = '#4d8a3a') => { const n = max(2, round(w / 0.11)); for (let i = 0; i < n; i++) k.ball(0.078, x - w / 2 + w * (i + 0.5) / n, 0.055, z, shade(c, 0.88 + ((i * 37) % 11) / 40), { seg: 7, seg2: 5, sc: [1, 0.95, d / 0.11] }); };
const flowers = (k, w, x, z, cols) => { const n = round(w / 0.055); for (let i = 0; i < n; i++) { const X = x - w / 2 + w * (i + 0.5) / n, Z = z + ((i * 53) % 7 - 3) * 0.008; k.cyl(0.006, 0.05, X, 0, Z, '#4d8a3a', { seg: 4 }).ball(0.02, X, 0.058, Z, cols[i % cols.length], { seg: 6, seg2: 4 }); } };
const cross = (k, s, x, y, z, c, t = 0.03) => k.box(s, s / 3, t, x, y - s / 6, z, c).box(s / 3, s, t, x, y - s / 2, z, c);

// ── các kiểu nhà ── o: {W, D, wall, trim, roof, accent, floors, tag}
const KINDS = {
  /** Dãy phòng học kiểu Việt Nam: hành lang ngoài, lan can, cầu thang đầu hồi. */
  class(k, o) {
    const { W, D, wall, trim, roof, accent } = o, n = o.floors || 3, H = n * F, T = 0.52, w = W - T, x0 = T / 2, c = 0.4, bay = max(2, round(w / 0.62));
    plinth(k, W, D); k.box(w, H, D - c, x0, 0.06, -c / 2, wall); const zf = D / 2 - c;
    for (let f = 0; f < n; f++) {
      const y = 0.06 + f * F; if (f) k.box(w, 0.045, c, x0, y - 0.022, zf + c / 2, trim);
      if (f) { k.box(w, 0.025, 0.03, x0, y + 0.17, D / 2 - 0.02, accent); const q = round(w / 0.09); for (let i = 0; i < q; i++) k.box(0.012, 0.16, 0.012, x0 - w / 2 + w * (i + 0.5) / q, y + 0.02, D / 2 - 0.02, trim); }
      for (let b = 0; b < bay; b++) { const bx = x0 - w / 2 + w * (b + 0.5) / bay, bw = w / bay; k.box(0.13, 0.3, 0.03, bx - bw * 0.3, y + 0.02, zf, accent).win(bw * 0.42, 0.2, bx + bw * 0.12, y + 0.12, zf, 'f', { frame: trim, mull: 3 }).win(bw * 0.62, 0.22, bx, y + 0.12, zf - (D - c), 'b', { frame: trim, mull: 3, sill: trim }); }
      k.win(0.3, 0.2, -c / 2, y + 0.13, x0 + w / 2, 'r', { frame: trim });
    }
    for (let b = 0; b <= bay; b++) k.box(0.05, H, 0.05, x0 - w / 2 + (w - 0.05) * b / bay + 0.025, 0.06, D / 2 - 0.03, trim);
    k.box(T, H + 0.34, D, -W / 2 + T / 2, 0.06, 0, accent).box(0.16, H, 0.03, -W / 2 + T / 2, 0.2, D / 2, '#8fb6c6', { glass: true }); for (let f = 1; f <= n; f++) k.box(0.2, 0.02, 0.05, -W / 2 + T / 2, f * F, D / 2, trim);
    k.box(T + 0.06, 0.04, D + 0.06, -W / 2 + T / 2, H + 0.4, 0, trim).box(0.2, 0.26, 0.03, -W / 2 + T / 2, 0.06, D / 2 + 0.005, '#3f4a50');
    if (o.flat) { roofFlat(k, w, D, H + 0.07, trim, x0); k.box(w, 0.03, D * 0.66, x0, H + 0.34, -0.1, roof, { rx: 0.1 }); for (let i = 0; i < 4; i++) k.box(0.03, 0.26, 0.03, x0 - w / 2 + 0.12 + (w - 0.24) * i / 3, H + 0.08, -0.1, '#8a949a'); }
    else { k.box(w + 0.1, 0.05, D + 0.12, x0, H + 0.05, 0, trim); k.hip(w + 0.2, 0.42, D + 0.24, x0, H + 0.1, 0, roof); }
    hedge(k, w * 0.86, x0, -D / 2 - 0.16); flowers(k, w * 0.7, x0, D / 2 + 0.13, ['#f6c945', '#ee6b5b', '#f7f3ea']);
    return { sign: [x0, H * (n > 2 ? 0.02 : 0) + F * 0.98 + 0.035, D / 2 + 0.01, w * 0.62, 0.1], top: H + 0.6 };
  },
  /** Nhà hiệu bộ: khối giữa nhô cao, hàng cột, đồng hồ, cờ. */
  admin(k, o) {
    const { W, D, wall, trim, roof, accent } = o, H = 2 * F, d = D * 0.72, cw = W * 0.36;
    plinth(k, W, D); k.box(W, H, d, 0, 0.06, -0.1, wall); windows(k, W, d, 0.06, 0); for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) { const u = -W / 2 + W * (i + 0.5) / 6; if (abs(u) > cw / 2) k.win(0.24, 0.26, u, 0.18 + f * F, d / 2 - 0.1, 'f', { frame: trim, sill: trim }); k.win(0.24, 0.26, u, 0.18 + f * F, -d / 2 - 0.1, 'b', { frame: trim, sill: trim }); } for (let f = 0; f < 2; f++) for (const u of [-0.45, 0.2]) k.win(0.24, 0.26, u, 0.18 + f * F, W / 2, 'r', { frame: trim }).win(0.24, 0.26, u, 0.18 + f * F, -W / 2, 'l', { frame: trim });
    k.box(W + 0.12, 0.06, d + 0.12, 0, H + 0.06, -0.1, trim); for (const s of [-1, 1]) k.hip((W - cw) / 2 + 0.16, 0.3, d + 0.16, s * (W / 4 + cw / 4), H + 0.12, -0.1, roof);
    k.box(cw, H + 0.42, d + 0.14, 0, 0.06, -0.06, mixc(wall, '#ffffff', 0.25)); const zf = d / 2 + 0.01; k.box(cw + 0.1, 0.06, 0.62, 0, H * 0.98, zf + 0.22, trim); for (const x of [-0.42, -0.15, 0.15, 0.42]) k.cyl(0.042, H * 0.98 - 0.06, x * cw, 0.06, zf + 0.46, '#f7f4ec').box(0.12, 0.04, 0.12, x * cw, H * 0.98 - 0.04, zf + 0.46, trim).box(0.12, 0.04, 0.12, x * cw, 0.06, zf + 0.46, trim);
    glassDoor(k, 0, 0.07, zf + 0.0, 0.42, 0.36); for (const x of [-0.3, 0, 0.3]) k.win(0.18, 0.24, x * cw * 1.05, F + 0.14, zf, 'f', { frame: trim, mull: 1 });
    k.ext([[-cw / 2 - 0.08, 0], [cw / 2 + 0.08, 0], [0, 0.28]], d + 0.2, 0, H + 0.48, -0.06, roof); k.ext([[-cw / 2 + 0.1, 0.03], [cw / 2 - 0.1, 0.03], [0, 0.2]], 0.02, 0, H + 0.48, d / 2 + 0.05, trim);
    k.cyl(0.1, 0.03, 0, H + 0.2, zf + 0.01, '#ffffff', { rx: PI / 2, seg: 20 }); k.box(0.01, 0.07, 0.01, 0, H + 0.21, zf + 0.04, '#222').box(0.05, 0.01, 0.01, 0.02, H + 0.205, zf + 0.04, '#222'); steps(k, cw * 1.1, 0, zf + 0.5, 3);
    for (const s of [-1, 1]) { hedge(k, W * 0.24, s * W * 0.35, d / 2 + 0.1); flowers(k, W * 0.24, s * W * 0.35, d / 2 + 0.24, [accent, '#ffffff', '#f6c945']); }
    return { sign: [0, H * 0.98 + 0.075, zf + 0.54, cw * 1.1, 0.11], flag: [0, H + 0.76, 0], top: H + 1.1 };
  },
  /** Thư viện: hộp kính có lam đứng, thấy giá sách bên trong. */
  library(k, o) {
    const { W, D, wall, trim, accent } = o, H = 2 * F + 0.1, cols = ['#c0573f', '#d9a441', '#3f7f8c', '#6a8f4e', '#7c5a86'];
    plinth(k, W, D); k.box(W * 0.94, H, D * 0.1, 0, 0.06, -D * 0.42, wall).box(W * 0.1, H, D * 0.9, -W * 0.42, 0.06, 0, wall).box(W * 0.94, 0.04, D * 0.86, 0, 0.06 + F, 0, trim).box(W * 0.94, 0.02, D * 0.86, 0, 0.06, 0, '#b98f63');
    for (let f = 0; f < 2; f++) for (let r = 0; r < 4; r++) { const x = -W * 0.26 + r * W * 0.19; k.box(0.07, 0.3, D * 0.5, x, 0.08 + f * F, -0.1, '#8b6844'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) k.box(0.012, 0.09, D * 0.045, x + s * 0.038, 0.11 + f * F + q * 0.14, -0.1 - D * 0.22 + D * 0.055 * i, cols[(i * 3 + r + q + f) % 5]); }
    for (const [w, d, x, z] of [[W * 0.86, 0.02, 0.04, D * 0.43], [0.02, D * 0.86, W * 0.46, 0]]) k.box(w, 0.015, d, x, 0.07, z, trim);
    const fin = (x, z, ry) => k.box(0.018, H, 0.1, x, 0.06, z, accent, { ry }); for (let i = 0; i <= 14; i++) fin(-W * 0.38 + W * 0.85 * i / 14, D * 0.45, 0); for (let i = 0; i <= 10; i++) fin(W * 0.475, -D * 0.42 + D * 0.86 * i / 10, PI / 2);
    k.box(W * 0.86, H, 0.012, 0.04, 0.06, D * 0.425, '#a9cdd9', { glass: true, }); k.box(W * 1.08, 0.09, D * 1.1, 0.03, H + 0.06, 0.03, trim).box(W * 0.9, 0.03, D * 0.9, 0, H + 0.15, 0, '#9fb29a'); for (let i = 0; i < 5; i++) k.box(W * 0.13, 0.03, D * 0.3, -W * 0.34 + i * W * 0.17, H + 0.24, -D * 0.12, '#2f4a66', { rx: 0.35 });
    glassDoor(k, 0.05, 0.07, D * 0.47, 0.5, 0.36, accent); steps(k, 0.8, 0.05, D / 2 + 0.05, 2); bench(k, W * 0.33, D / 2 + 0.3); hedge(k, W * 0.3, -W * 0.3, D / 2 + 0.12);
    return { sign: [0.03, H + 0.06, D * 0.58 + 0.005, W * 0.7, 0.085], top: H + 0.4 };
  },
  /** Hội trường: mái vòm, sảnh kính, bậc rộng. */
  hall(k, o) {
    const { W, D, wall, trim, roof, accent } = o, H = F * 1.35; plinth(k, W, D); k.box(W, H, D * 0.86, 0, 0.06, -0.08, wall); k.vault(W + 0.1, 0.52, D * 0.94, 0, H + 0.06, -0.08, roof);
    for (let i = 0; i < 6; i++) { const x = -W / 2 + W * (i + 0.5) / 6; k.box(0.06, H, 0.12, x - W / 12, 0.06, D * 0.35 + 0.06, trim); k.win(W / 6 * 0.7, H * 0.7, x, 0.12, D * 0.35, 'f', { frame: accent, glass: '#86b4c6', mull: 2 }); k.win(W / 6 * 0.45, 0.16, x, H - 0.12, -D * 0.51, 'b', { frame: trim }); }
    k.box(W * 1.04, 0.06, 0.42, 0, H * 0.92, D * 0.35 + 0.2, accent); for (const s of [-1, 1]) k.cyl(0.03, H * 0.86, s * W * 0.46, 0.06, D * 0.35 + 0.36, '#e9ecee').win(0.3, 0.3, 0, 0.2, s * W / 2, s > 0 ? 'r' : 'l', { frame: trim }); steps(k, W * 0.9, 0, D / 2 + 0.02, 4);
    k.box(0.3, 0.42, 0.012, -W * 0.36, 0.14, D * 0.35 + 0.13, '#c0392b').box(0.3, 0.42, 0.012, W * 0.36, 0.14, D * 0.35 + 0.13, '#2c6e9b');
    return { sign: [0, H * 0.92 + 0.005, D * 0.35 + 0.415, W * 0.66, 0.075], top: H + 0.7 };
  },
  /** Phòng thí nghiệm: khối trắng, băng cửa kính, ống thải tủ hút trên mái. tag đổi thiết bị mái. */
  lab(k, o) {
    const { W, D, wall, trim, accent, tag } = o, n = o.floors || 2, H = n * F; plinth(k, W, D); k.box(W, H, D, 0, 0.06, 0, wall);
    for (let f = 0; f < n; f++) { const y = 0.06 + f * F; k.win(W * 0.62, 0.2, W * 0.14, y + 0.16, D / 2, 'f', { frame: trim, mull: 7 }).win(W * 0.84, 0.2, 0, y + 0.16, -D / 2, 'b', { frame: trim, mull: 9 }).win(D * 0.7, 0.2, 0, y + 0.16, W / 2, 'r', { frame: trim, mull: 5 }); k.box(W + 0.02, 0.035, D + 0.02, 0, y + F - 0.03, 0, accent); }
    k.box(W * 0.2, H + 0.22, 0.14, -W * 0.34, 0.06, D / 2, accent); glassDoor(k, -W * 0.34, 0.07, D / 2 + 0.075, 0.32, 0.34); k.box(W * 0.28, 0.03, 0.3, -W * 0.34, 0.45, D / 2 + 0.16, trim); roofFlat(k, W, D, H + 0.07, trim);
    const y = H + 0.08;
    if (tag === 'chem') { for (let i = 0; i < 5; i++) k.cyl(0.035, 0.34, -W * 0.1 + i * 0.2, y, -D * 0.18, '#c8d0d5').cyl(0.055, 0.03, -W * 0.1 + i * 0.2, y + 0.34, -D * 0.18, '#8f9aa1', { top: 0.02 }); k.box(1.0, 0.1, 0.14, W * 0.1, y, -D * 0.18, '#aab4ba'); }
    else if (tag === 'phys') { k.cyl(0.24, 0.14, W * 0.18, y, -D * 0.05, trim, { seg: 24 }).add(new THREE.SphereGeometry(0.24, 24, 12, 0, PI * 2, 0, PI / 2), '#dfe6ea', W * 0.18, y + 0.14, -D * 0.05).box(0.05, 0.26, 0.2, W * 0.18, y + 0.16, D * 0.06, '#3a454c', { rx: -0.7 }); k.cyl(0.012, 0.5, -W * 0.2, y, -D * 0.2, '#8a949a', { seg: 6 }).box(0.24, 0.012, 0.012, -W * 0.2, y + 0.42, -D * 0.2, '#8a949a'); }
    else if (tag === 'bio') { k.box(W * 0.44, 0.02, D * 0.6, W * 0.16, y, 0, '#6d4f33'); for (let i = 0; i < 4; i++) hedge(k, W * 0.38, W * 0.16, -D * 0.2 + i * D * 0.13, 0.08, ['#5a9a3f', '#7ab648', '#3f7f3a', '#8cc152'][i]); k.ext([[-0.34 * D, 0], [-0.34 * D, 0.2], [0, 0.36], [0.34 * D, 0.2], [0.34 * D, 0]], 0.012, W * 0.39, y, 0, '#bfe0e6', { ry: PI / 2, glass: true }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.014, 0.014, D * 0.38, -W * 0.06 + i * W * 0.15, y + 0.28, s * D * 0.17, '#eef2f2', { rx: s * 0.43 }).box(0.014, 0.2, 0.014, -W * 0.06 + i * W * 0.15, y, s * D * 0.34, '#eef2f2'); }
    else if (tag === 'qc') { for (let i = 0; i < 3; i++) ac(k, -0.1 + i * 0.32, y, -D * 0.2); k.box(1.0, 0.03, 0.06, 0.1, y + 0.05, -D * 0.05, '#c0c9ce'); }
    else { ac(k, W * 0.1, y, -D * 0.15); ac(k, W * 0.28, y, -D * 0.15); tank(k, -W * 0.14, y, -D * 0.2); }
    hedge(k, W * 0.5, W * 0.18, D / 2 + 0.13); return { sign: [W * 0.14, F + 0.035, D / 2 + 0.02, W * 0.56, 0.085], top: H + 0.5 };
  },
  /** Xưởng sản xuất: mái răng cưa, silo, ống, cửa xuất hàng. */
  factory(k, o) {
    const { W, D, wall, trim, accent } = o, H = F * 1.5, w = W * 0.78, x0 = -W * 0.11; plinth(k, W, D); k.box(w, H, D, x0, 0.06, 0, wall); for (let i = 0; i < 9; i++) k.box(0.02, H, 0.02, x0 - w / 2 + w * (i + 0.5) / 9, 0.06, D / 2, trim); k.box(w + 0.02, 0.1, D + 0.02, x0, 0.1 + H * 0.55, 0, accent);
    const q = 3; for (let i = 0; i < q; i++) { const x = x0 - w / 2 + w * i / q; k.ext([[0, 0], [w / q, 0], [0, 0.32]], D, x, H + 0.06, 0, '#aeb9bf').box(0.012, 0.24, D * 0.9, x + 0.012 - 0.02, H + 0.09, 0, '#9cc4d2', { glass: true }); }
    for (const x of [-0.24, 0.1]) { k.box(0.42, 0.42, 0.03, x0 + x * w * 1.2, 0.08, D / 2 + 0.005, '#7d8890'); for (let i = 0; i < 6; i++) k.box(0.42, 0.008, 0.03, x0 + x * w * 1.2, 0.13 + i * 0.06, D / 2 + 0.012, '#5d686f'); k.box(0.5, 0.08, 0.2, x0 + x * w * 1.2, 0, D / 2 + 0.1, '#8f8a80'); }
    door(k, x0 + w * 0.4, 0.06, D / 2, 0.16, 0.32, '#49657a'); for (let i = 0; i < 3; i++) { const z = -D * 0.32 + i * D * 0.32; k.cyl(0.17, 0.78, W * 0.4, 0.12, z, '#dfe5e8', { seg: 20 }).cyl(0.17, 0.1, W * 0.4, 0.9, z, '#c5ced3', { top: 0.04, seg: 20 }).cyl(0.17, 0.12, W * 0.4, 0.02, z, '#8b969c', { top: 0.17, seg: 6 }); k.box(0.36, 0.03, 0.03, W * 0.4 - 0.2, 0.82 - i * 0.12, z, accent).box(0.35, 0.05, 0.352, W * 0.4, 0.5, z, accent); }
    for (const z of [-D * 0.2, D * 0.1]) k.cyl(0.05, 0.5, x0 - w * 0.1, H + 0.2, z, '#c5ced3').cyl(0.065, 0.03, x0 - w * 0.1, H + 0.7, z, '#8b969c'); return { sign: [x0, 0.1 + H * 0.55 + 0.012, D / 2 + 0.03, w * 0.72, 0.08], top: H + 0.8 };
  },
  /** Nhà kính và luống cây thuốc. */
  green(k, o) {
    const { W, D } = o, w = W * 0.62, d = D * 0.7, x0 = -W * 0.17, z0 = -D * 0.1, h = 0.4, fr = '#f2f6f4'; k.box(W + 0.1, 0.04, D + 0.1, 0, 0, 0, '#c9bfa9'); k.box(w, 0.1, d, x0, 0.04, z0, '#a9774f');
    for (let r = 0; r < 3; r++) hedge(k, w * 0.84, x0, z0 - d * 0.28 + r * d * 0.28, 0.13, ['#4f8f3b', '#7bb547', '#3d7a45'][r]); for (let i = 0; i < 6; i++) k.ball(0.07, x0 - w * 0.36 + i * w * 0.145, 0.24, z0 - d * 0.28, '#5fa246', { seg: 7, seg2: 5 });
    for (let i = 0; i <= 7; i++) { const x = x0 - w / 2 + w * i / 7; for (const s of [-1, 1]) k.box(0.02, h, 0.02, x, 0.12, z0 + s * d / 2, fr).box(0.02, 0.02, d * 0.58, x, 0.12 + h + 0.13, z0 + s * d * 0.25, fr, { rx: s * 0.52 }); } for (const y of [0.12 + h, 0.32]) for (const s of [-1, 1]) k.box(w, 0.02, 0.02, x0, y, z0 + s * d / 2, fr); k.box(w, 0.025, 0.025, x0, 0.12 + h + 0.28, z0, fr);
    for (const s of [-1, 1]) k.box(0.016, 0.016, d, x0 + s * w / 2, 0.12 + h, z0, fr).ext([[-d / 2, 0], [d / 2, 0], [0, 0.28]], 0.008, x0 + s * w / 2, 0.12 + h, z0, '#c4e4e2', { ry: PI / 2, glass: true }); door(k, x0, 0.06, z0 + d / 2 + 0.01, 0.24, 0.36, '#86b7ab');
    for (let i = 0; i < 4; i++) { const z = -D * 0.4 + i * D * 0.26; k.box(W * 0.27, 0.07, D * 0.17, W * 0.34, 0.03, z, '#8b6742').box(W * 0.25, 0.02, D * 0.14, W * 0.34, 0.09, z, '#4d3a28'); for (let j = 0; j < 5; j++) k.ball(0.055, W * 0.24 + j * W * 0.05, 0.14, z, ['#5e9f3f', '#8dbf4d', '#3c7f4b', '#6cab52'][i], { seg: 6, seg2: 5 }).ball(0.022, W * 0.24 + j * W * 0.05, 0.2, z, ['#e67fae', '#f4c542', '#a784d6', '#f3f3f3'][i], { seg: 6, seg2: 4 }); }
    k.box(W * 0.5, 0.13, 0.03, x0, 0.3, D / 2 + 0.03, '#7a5434').box(0.03, 0.32, 0.03, x0 - W * 0.22, 0, D / 2 + 0.03, '#5f4128').box(0.03, 0.32, 0.03, x0 + W * 0.22, 0, D / 2 + 0.03, '#5f4128'); return { sign: [x0, 0.365, D / 2 + 0.05, W * 0.46, 0.1], top: 0.95 };
  },
  /** Bệnh viện hoặc phòng y tế: chữ thập đỏ, sảnh đón xe. */
  clinic(k, o) {
    const { W, D, trim } = o, n = o.floors || 3, H = n * F, wall = '#f7f9f9', a = '#d8433f'; plinth(k, W, D); k.box(W, H, D * 0.72, 0, 0.06, -D * 0.12, wall).box(W * 0.3, H + 0.3, D * 0.8, -W * 0.33, 0.06, -D * 0.06, '#e3edf0'); const zf = D * 0.24;
    for (let f = 0; f < n; f++) { const y = 0.18 + f * F; if (f) k.win(W * 0.56, 0.22, W * 0.16, y, zf, 'f', { frame: '#fff', mull: 6 }); k.win(W * 0.88, 0.22, 0, y, -D * 0.48, 'b', { frame: '#fff', mull: 9 }).win(D * 0.5, 0.22, -D * 0.12, y, W / 2, 'r', { frame: '#fff', mull: 4 }).win(0.14, 0.24, -W * 0.33, y, D * 0.34, 'f', { frame: '#fff', mull: 1 }); k.box(W * 0.72, 0.03, D * 0.74, W * 0.14, 0.06 + (f + 1) * F - 0.03, -D * 0.12, '#79b8c4'); }
    k.box(W * 0.6, 0.06, 0.5, W * 0.16, 0.44, zf + 0.24, a); for (const x of [-0.1, 0.42]) k.cyl(0.025, 0.42, W * x, 0.04, zf + 0.44, '#e9ecee'); glassDoor(k, W * 0.16, 0.07, zf, W * 0.4, 0.34); k.cyl(0.17, 0.02, -W * 0.33, H + 0.1, D * 0.34 + 0.008, '#ffffff', { rx: PI / 2, seg: 24 }); cross(k, 0.2, -W * 0.33, H + 0.11, D * 0.34 + 0.03, a);
    roofFlat(k, W * 0.68, D * 0.72, H + 0.07, trim, W * 0.16, -D * 0.12); if (o.small) { ac(k, W * 0.1, H + 0.09, -D * 0.2); tank(k, W * 0.34, H + 0.09, -D * 0.2); } else k.cyl(0.32, 0.02, W * 0.2, H + 0.09, -D * 0.12, '#5e6b73', { seg: 28 }).box(0.05, 0.006, 0.28, W * 0.2 - 0.09, H + 0.11, -D * 0.12, '#fff').box(0.05, 0.006, 0.28, W * 0.2 + 0.09, H + 0.11, -D * 0.12, '#fff').box(0.18, 0.006, 0.05, W * 0.2, H + 0.11, -D * 0.12, '#fff');
    if (o.small !== 1) carInto(k, W * 0.3, D * 0.44, PI / 2, '#ffffff', 'amb'); return { sign: [W * 0.16, 0.445, zf + 0.495, W * 0.5, 0.055], top: H + 0.6 };
  },
  /** Nhà thuốc hoặc quầy hàng: mặt kính, mái hiên kẻ sọc, biển chữ thập xanh. */
  shop(k, o) {
    const { W, D, wall, trim, accent } = o, H = F * 1.9; plinth(k, W, D); k.box(W, H, D * 0.84, 0, 0.06, -D * 0.06, wall); const zf = D * 0.36; k.box(W * 0.94, 0.34, 0.03, 0, 0.1, zf, '#dff1f4').box(W * 0.9, 0.32, 0.02, 0, 0.11, zf + 0.01, '#9fd0dc', { glass: true }); for (let i = 0; i <= 6; i++) k.box(0.02, 0.34, 0.04, -W * 0.45 + W * 0.9 * i / 6, 0.1, zf + 0.012, '#fff');
    const cols = ['#e05c4b', '#f2b544', '#3a93c4', '#57a95b', '#f4f4f4']; for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) if (abs(i - 7.5) > 1.6) k.box(0.075, 0.07, 0.03, -W * 0.42 + W * 0.84 * i / 15, 0.13 + r * 0.12, zf + 0.026, cols[(i * 2 + r) % 5]); glassDoor(k, 0, 0.07, zf + 0.03, 0.34, 0.34, accent);
    for (let i = 0; i < 12; i++) k.box(W / 12, 0.018, 0.36, -W / 2 + W * (i + 0.5) / 12, 0.5, zf + 0.17, i % 2 ? '#ffffff' : accent, { rx: 0.32 }); windows(k, W, D * 0.84, 0.06, 0); for (const x of [-0.34, -0.12, 0.12, 0.34]) k.win(0.3, 0.2, x * W, F + 0.28, zf, 'f', { frame: trim }).win(0.3, 0.2, x * W, F + 0.28, -D * 0.48, 'b', { frame: trim }); for (const s of [-1, 1]) k.win(0.4, 0.24, -0.1, F * 0.5, s * W / 2, s > 0 ? 'r' : 'l', { frame: trim }).win(0.4, 0.2, -0.1, F + 0.28, s * W / 2, s > 0 ? 'r' : 'l', { frame: trim });
    roofFlat(k, W, D * 0.84, H + 0.07, accent, 0, -D * 0.06); k.box(0.06, 0.5, 0.06, W * 0.36, H + 0.05, zf - 0.1, '#dfe5e8'); cross(k, 0.36, W * 0.36, H + 0.62, zf - 0.1, '#1fa35c', 0.09); ac(k, -W * 0.2, H + 0.09, -D * 0.2); hedge(k, 0.5, -W * 0.36, D / 2 + 0.06); return { sign: [0, F * 1.18 + 0.05, zf + 0.012, W * 0.6, 0.085], top: H + 0.9 };
  },
  /** Trung tâm mô phỏng: khối tròn kính nhiều tầng. */
  studio(k, o) {
    const { W, D, trim, accent, wall } = o, R = min(W, D) * 0.44, n = o.floors || 3, H = n * F; plinth(k, W, D); for (let f = 0; f < n; f++) { const r = R - f * 0.05, y = 0.06 + f * F; k.add(new THREE.CylinderGeometry(r, r, F - 0.12, 36), '#86b8cc', 0, y + F / 2, 0, { glass: true }).add(new THREE.CylinderGeometry(r + 0.07, r + 0.07, 0.06, 36), trim, 0, y + 0.02, 0).add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.06, 36), f === n - 1 ? accent : trim, 0, y + F - 0.03, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; k.box(0.02, F - 0.1, 0.03, cos(a) * r, y + 0.05, sin(a) * r, trim, { ry: -a }); } }
    k.box(W * 0.98, F * 1.1, D * 0.34, 0, 0.06, -D * 0.3, wall); for (let i = 0; i < 5; i++) k.win(0.3, 0.24, -W * 0.38 + i * W * 0.19, 0.2, -D * 0.47, 'b', { frame: trim }); k.box(W, 0.05, D * 0.36, 0, F * 1.1 + 0.06, -D * 0.3, accent); k.cyl(R * 0.4, 0.14, 0, H + 0.08, 0, '#c8d2d7', { seg: 24 }); ac(k, 0.1, H + 0.22, 0.05); k.box(0.7, 0.04, 0.34, 0, 0.46, R + 0.1, accent); glassDoor(k, 0, 0.07, R + 0.005, 0.44, 0.34); steps(k, 0.8, 0, R + 0.16, 2); return { sign: [0, F + 0.0, R + 0.075, R * 1.3, 0.09], top: H + 0.5 };
  },
  /** Căng tin: nhà thấp mở, mái hiên, bàn ghế và dù. */
  canteen(k, o) {
    const { W, D, wall, trim, roof, accent } = o, H = F * 1.05, d = D * 0.56, z0 = -D * 0.2; k.box(W + 0.1, 0.05, D + 0.1, 0, 0, 0, '#d2c4a8'); k.box(W, H, d, 0, 0.05, z0, wall); k.gable(W + 0.2, 0.34, d + 0.34, 0, H + 0.05, z0, roof, { fill: wall }); const zf = z0 + d / 2; for (let i = 0; i < 3; i++) { const x = (i - 1) * W * 0.31; k.box(W * 0.25, 0.22, 0.03, x, 0.17, zf, '#5a4334').box(W * 0.27, 0.03, 0.1, x, 0.15, zf + 0.03, '#e9dcc3'); for (let j = 0; j < 4; j++) k.cyl(0.022, 0.05, x - W * 0.09 + j * W * 0.06, 0.18, zf + 0.04, ['#e3e3e3', '#d65a3c', '#f0c14b', '#6fa854'][j], { seg: 8 }); } for (let i = 0; i < 10; i++) k.box(W / 10, 0.016, 0.3, -W / 2 + W * (i + 0.5) / 10, 0.42, zf + 0.14, i % 2 ? '#fff' : accent, { rx: 0.3 }); for (let i = 0; i < 4; i++) k.win(0.32, 0.2, -W * 0.36 + i * W * 0.24, 0.2, z0 - d / 2, 'b', { frame: trim }); for (const s of [-1, 1]) k.win(0.36, 0.2, z0, 0.2, s * W / 2, s > 0 ? 'r' : 'l', { frame: trim });
    for (let i = 0; i < 4; i++) parasol(k, -W * 0.37 + i * W * 0.245, D * 0.3 + (i % 2) * 0.12, i % 2 ? '#f6f0e2' : accent); k.cyl(0.05, 0.3, W * 0.3, H + 0.2, z0 - 0.15, '#a05a44', { seg: 8 }); return { sign: [0, H - 0.005, zf + 0.012, W * 0.5, 0.09], top: H + 0.6 };
  },
  /** Ký túc xá: ban công từng phòng. */
  dorm(k, o) {
    const { W, D, wall, trim, accent, roof } = o, n = o.floors || 5, h = 0.38, H = n * h, m = 5, d = D * 0.8; plinth(k, W, D); k.box(W, H, d, 0, 0.06, -0.06, wall); const zf = d / 2 - 0.06, pal = [accent, '#e6b24c', '#5fa8b8', '#d97a5b', '#89a95c'];
    for (let f = 0; f < n; f++) for (let i = 0; i < m; i++) { const x = -W / 2 + W * (i + 0.5) / m, y = 0.06 + f * h; k.box(0.13, 0.25, 0.03, x - 0.09, y + 0.02, zf, pal[(i + f * 2) % 5]).win(0.16, 0.15, x + 0.1, y + 0.12, zf, 'f', { frame: trim, mull: 1 }).win(0.26, 0.17, x, y + 0.11, zf - d, 'b', { frame: trim }); if (f) { k.box(W / m - 0.05, 0.03, 0.2, x, y - 0.015, zf + 0.1, trim).box(W / m - 0.05, 0.13, 0.016, x, y + 0.01, zf + 0.195, mixc(wall, '#ffffff', 0.4)); if ((i * 3 + f) % 4 === 0) for (let q = 0; q < 3; q++) k.box(0.05, 0.08, 0.008, x - 0.08 + q * 0.08, y + 0.13, zf + 0.17, pal[(q + i) % 5]); } }
    for (let i = 0; i <= m; i++) k.box(0.035, H, 0.2, -W / 2 + (W - 0.035) * i / m + 0.017, 0.06, zf + 0.1, trim); for (let f = 0; f < n; f++) k.win(0.22, 0.17, -0.06, 0.17 + f * h, W / 2, 'r', { frame: trim }); k.box(W + 0.1, 0.05, d + 0.34, 0, H + 0.06, 0.02, trim).hip(W + 0.16, 0.34, d + 0.3, 0, H + 0.1, 0.0, roof); door(k, 0, 0.06, zf + 0.01, 0.4, 0.3, '#49657a'); return { sign: [0, h + 0.05, zf + 0.205, W * 0.42, 0.09], top: H + 0.7 };
  },
  /** Bảo tàng, nhà truyền thống: hàng cột, trán tường, vòm. */
  museum(k, o) {
    const { W, D, wall, trim, roof } = o, H = F * 1.75, d = D * 0.74; plinth(k, W, D, '#d8cfbd'); steps(k, W * 0.86, 0, D * 0.4, 4, '#d8cfbd'); k.box(W, H, d, 0, 0.12, -D * 0.08, wall).box(W + 0.06, 0.06, d + 0.06, 0, H + 0.1, -D * 0.08, trim); const zf = d / 2 - D * 0.08, zc = zf + 0.24;
    for (let i = 0; i < 6; i++) { const x = -W * 0.36 + W * 0.72 * i / 5; k.cyl(0.055, H - 0.14, x, 0.17, zc, '#fbf6ea', { top: 0.046, seg: 16 }).box(0.15, 0.05, 0.15, x, 0.12, zc, trim).box(0.15, 0.05, 0.15, x, H - 0.0, zc, trim); } k.box(W * 0.84, 0.12, 0.4, 0, H + 0.04, zf + 0.12, trim).ext([[-W * 0.44, 0], [W * 0.44, 0], [0, 0.32]], 0.4, 0, H + 0.16, zf + 0.12, trim).ext([[-W * 0.34, 0.035], [W * 0.34, 0.035], [0, 0.24]], 0.02, 0, H + 0.16, zf + 0.325, wall);
    k.cyl(0.42, 0.18, 0, H + 0.14, -D * 0.14, trim, { seg: 28 }).add(new THREE.SphereGeometry(0.4, 28, 14, 0, PI * 2, 0, PI / 2), roof, 0, H + 0.32, -D * 0.14).cyl(0.03, 0.16, 0, H + 0.7, -D * 0.14, '#d9b45a', { top: 0.004 }); door(k, 0, 0.13, zf + 0.01, 0.34, 0.5, '#6d4a2c'); for (const x of [-0.36, -0.2, 0.2, 0.36]) k.win(0.16, 0.42, x * W, 0.26, zf, 'f', { frame: trim, mull: 1 }); for (let i = 0; i < 6; i++) k.win(0.18, 0.4, -W * 0.4 + i * W * 0.16, 0.28, -d / 2 - D * 0.08, 'b', { frame: trim, mull: 1 }); for (const s of [-1, 1]) for (const z of [-0.5, 0.1]) k.win(0.2, 0.4, z, 0.28, s * W / 2, s > 0 ? 'r' : 'l', { frame: trim, mull: 1 }); return { sign: [0, H + 0.055, zf + 0.325, W * 0.7, 0.09], top: H + 0.95 };
  },
  /** Nhà đa năng: mái vòm lớn, băng kính lấy sáng. */
  gym(k, o) {
    const { W, D, wall, trim, roof, accent } = o, H = F * 1.2; plinth(k, W, D); k.box(W, H, D, 0, 0.06, 0, wall).box(W + 0.02, 0.09, D + 0.02, 0, 0.32, 0, accent); k.vault(W + 0.14, 0.62, D + 0.12, 0, H + 0.06, 0, roof); for (const [f, z] of [['f', D / 2], ['b', -D / 2]]) for (let i = 0; i < 7; i++) k.win(W / 7 * 0.76, 0.13, -W / 2 + W * (i + 0.5) / 7, H - 0.1, z, f, { frame: trim, mull: 0 }); for (const s of [-1, 1]) { k.win(0.9, 0.24, 0, H + 0.14, s * (W / 2 + 0.075), s > 0 ? 'r' : 'l', { frame: trim, mull: 4 }); door(k, s * W * 0.2, 0.06, D / 2, 0.42, 0.24, '#3b5870'); } k.box(W * 0.8, 0.04, 0.26, 0, 0.42, D / 2 + 0.13, trim); return { sign: [0, 0.325, D / 2 + 0.03, W * 0.56, 0.08], top: H + 0.8 };
  },
  /** Khối kính cao tầng. */
  tower(k, o) {
    const { W, D, trim, accent } = o, n = o.floors || 6, w = W * 0.8, d = D * 0.8, h = 0.36, H = n * h; plinth(k, W, D); k.box(W, 0.44, D * 0.94, 0, 0.06, 0, trim); glassDoor(k, 0, 0.07, D * 0.47, 0.6, 0.32, accent); for (const s of [-1, 1]) k.win(W * 0.26, 0.26, s * W * 0.33, 0.14, D * 0.47, 'f', { frame: '#dfe5e8', mull: 4 }).win(D * 0.7, 0.26, 0, 0.14, s * W / 2, s > 0 ? 'r' : 'l', { frame: '#dfe5e8', mull: 5 }); k.win(W * 0.8, 0.26, 0, 0.14, -D * 0.47, 'b', { frame: '#dfe5e8', mull: 7 });
    k.box(w, H, d, 0, 0.5, 0, o.glass || '#6fa3b8', { glass: true }); for (let f = 0; f <= n; f++) k.box(w + 0.05, 0.035, d + 0.05, 0, 0.5 + f * h - 0.017, 0, trim); for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { k.box(0.016, H, 0.03, -w / 2 + w * i / 8, 0.5, s * (d / 2 + 0.01), trim); k.box(0.03, H, 0.016, s * (w / 2 + 0.01), 0.5, -d / 2 + d * i / 8, trim); } k.box(0.12, H + 0.3, d * 0.5, -w / 2 - 0.03, 0.5, 0, accent).box(w * 0.5, 0.2, d * 0.5, 0.1, 0.5 + H, 0, '#aeb8bd'); ac(k, 0.25, 0.7 + H, 0); k.cyl(0.012, 0.5, -0.1, 0.7 + H, 0, '#d64545', { seg: 6 }); return { sign: [0, 0.415, D * 0.47 + 0.02, W * 0.66, 0.08], top: H + 1.1 };
  },
  /** Trung tâm dữ liệu: khối tối, dải đèn, giàn làm mát. */
  data(k, o) {
    const { W, D, accent } = o, H = F * 1.7, c = '#46525c'; plinth(k, W, D); k.box(W, H, D * 0.9, 0, 0.06, 0, c); for (let i = 0; i < 13; i++) k.box(0.03, H, 0.05, -W / 2 + W * (i + 0.5) / 13, 0.06, D * 0.45, shade(c, 0.8)).box(0.03, H, 0.05, -W / 2 + W * (i + 0.5) / 13, 0.06, -D * 0.45, shade(c, 0.8)); for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) if ((i * 5 + r * 3) % 7 > 1) k.box(0.05, 0.022, 0.03, -W / 2 + W * (i + 1) / 13, 0.2 + r * 0.15, D * 0.45 + 0.012, (i + r) % 5 ? accent : '#9be38a', { glass: true }); glassDoor(k, W * 0.3, 0.07, D * 0.475, 0.34, 0.34, accent); for (let i = 0; i < 4; i++) k.box(0.42, 0.2, D * 0.5, -W * 0.36 + i * W * 0.24, H + 0.06, 0, '#c3ccd1').cyl(0.15, 0.04, -W * 0.36 + i * W * 0.24, H + 0.26, D * 0.12, '#37424a', { seg: 18 }).cyl(0.15, 0.04, -W * 0.36 + i * W * 0.24, H + 0.26, -D * 0.12, '#37424a', { seg: 18 }); return { sign: [-W * 0.1, H - 0.12, D * 0.45 + 0.03, W * 0.6, 0.1], top: H + 0.5 };
  },
  /** Nhà hát: tháp sân khấu, mái đua, bảng đèn. */
  theater(k, o) {
    const { W, D, wall, trim, accent, roof } = o, H = F * 1.3; plinth(k, W, D); k.box(W, H, D * 0.84, 0, 0.06, -D * 0.06, wall).box(W * 0.6, H * 1.75, D * 0.36, 0, 0.06, -D * 0.28, shade(wall, 0.92)).box(W * 0.64, 0.05, D * 0.4, 0, H * 1.75 + 0.06, -D * 0.28, roof); roofFlat(k, W, D * 0.84, H + 0.07, trim, 0, -D * 0.06); const zf = D * 0.36; k.add(new THREE.CylinderGeometry(W * 0.4, W * 0.4, 0.13, 32, 1, false, -PI / 2, PI), accent, 0, 0.55, zf).box(W * 0.8, 0.13, 0.03, 0, 0.485, zf, accent); for (let i = 0; i < 15; i++) { const a = PI * i / 14; k.ball(0.018, cos(a) * W * 0.405, 0.5, zf + sin(a) * W * 0.405, '#ffe9a8', { seg: 6, seg2: 4 }); } for (let i = 0; i < 4; i++) glassDoor(k, -W * 0.24 + i * W * 0.16, 0.07, zf, W * 0.13, 0.34, '#7d2f3a'); for (const s of [-1, 1]) k.box(0.3, 0.44, 0.02, s * W * 0.41, 0.14, zf + 0.01, s > 0 ? '#e2b13c' : '#5b7fb5').box(0.24, 0.2, 0.02, s * W * 0.41, 0.3, zf + 0.018, '#f8f2e4'); steps(k, W * 0.7, 0, D * 0.42, 3); return { sign: [0, H - 0.09, zf + 0.012, W * 0.6, 0.11], top: H * 1.75 + 0.3 };
  },
  /** Nhà phố châu Âu: mái dốc, cửa vòm, bồn hoa cửa sổ. */
  euro(k, o) {
    const { W, D, roof, trim } = o, n = o.floors || 3, H = n * F, d = D * 0.82, m = 3, pal = o.pal || ['#f1c9a5', '#cfe0d2', '#f3dc9a']; plinth(k, W, D); for (let i = 0; i < m; i++) { const w = W / m, x = -W / 2 + w * (i + 0.5), hh = H + (i % 2) * 0.18, c = pal[i % pal.length]; k.box(w - 0.01, hh, d, x, 0.06, -0.04, c); k.ext([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0], [w * 0.3, 0.16], [w * 0.12, 0.34], [-w * 0.12, 0.34], [-w * 0.3, 0.16]], 0.05, x, hh + 0.04, d / 2 - 0.06, trim).ext([[-w / 2, 0], [w / 2, 0], [0, 0.34]], d - 0.08, x, hh + 0.04, -0.06, roof); const z = d / 2 - 0.04; for (let f = 1; f < n; f++) for (const s of [-1, 1]) { k.win(0.17, 0.24, x + s * w * 0.23, 0.16 + f * F, z, 'f', { frame: '#fff', mull: 1 }).box(0.05, 0.24, 0.02, x + s * w * 0.23 - 0.13, 0.16 + f * F, z + 0.01, shade(roof, 0.9)).box(0.05, 0.24, 0.02, x + s * w * 0.23 + 0.13, 0.16 + f * F, z + 0.01, shade(roof, 0.9)).box(0.22, 0.04, 0.05, x + s * w * 0.23, 0.1 + f * F, z + 0.03, '#8a5a3a'); for (let q = 0; q < 4; q++) k.ball(0.024, x + s * w * 0.23 - 0.08 + q * 0.053, 0.155 + f * F, z + 0.035, ['#e2556b', '#f3b8c6', '#ffffff', '#e2556b'][q], { seg: 6, seg2: 4 }); } k.win(w * 0.36, 0.28, x - w * 0.2, 0.12, z, 'f', { frame: '#fff', mull: 2 }); door(k, x + w * 0.22, 0.06, z, 0.16, 0.3, ['#7d2f3a', '#2d5a4a', '#2f4f7a'][i]); for (let f = 0; f < n; f++) k.win(0.24, 0.22, x, 0.18 + f * F, z - d, 'b', { frame: '#fff' }); } for (let f = 0; f < n; f++) for (const s of [-1, 1]) for (const z of [-0.5, 0.2]) k.win(0.2, 0.22, z, 0.18 + f * F, s * W / 2, s > 0 ? 'r' : 'l', { frame: '#fff' }); return { sign: [0, F * 0.93, d / 2 - 0.02, W * 0.66, 0.1], top: H + 0.7 };
  },
  /** Lớp mầm non: nhà mái dốc màu kẹo, tháp nhỏ, cửa sổ tròn. */
  cottage(k, o) {
    const { W, D, wall, roof, accent, trim } = o, H = F * 1.35, d = D * 0.78; k.box(W + 0.14, 0.05, D + 0.14, 0, 0, 0, '#f4dfb8'); k.box(W * 0.76, H, d, W * 0.08, 0.05, -0.05, wall); k.gable(W * 0.86, 0.6, d + 0.26, W * 0.08, H + 0.04, -0.05, roof, { fill: wall }); const zf = d / 2 - 0.05; k.cyl(0.36, H + 0.36, -W * 0.33, 0.05, zf - 0.22, accent, { seg: 24 }).cyl(0.48, 0.6, -W * 0.33, H + 0.4, zf - 0.22, roof, { top: 0.01, seg: 24 }).ball(0.05, -W * 0.33, H + 1.02, zf - 0.22, '#f7d154');
    const round_ = (x, y, z, r) => k.cyl(r + 0.03, 0.03, x, y, z, trim, { rx: PI / 2, seg: 20 }).add(new THREE.CylinderGeometry(r, r, 0.03, 20), '#8fcbdc', x, y + 0.015, z + 0.012, { rx: PI / 2, glass: true }); round_(-W * 0.33, H, zf + 0.14, 0.09); for (const x of [0.04, 0.34]) k.win(0.34, 0.28, x * W, 0.2, zf, 'f', { frame: trim, sill: accent }); door(k, W * 0.19, 0.05, zf, 0.26, 0.38, roof); k.gable(0.5, 0.16, 0.3, W * 0.19, 0.46, zf + 0.12, accent, { fill: trim }); for (let i = 0; i < 4; i++) k.win(0.28, 0.24, -W * 0.18 + i * W * 0.17, 0.22, zf - d, 'b', { frame: trim }); round_(W * 0.12, H + 0.2, zf + 0.0, 0.1);
    for (const s of [0.46]) k.win(0.34, 0.26, -0.1, 0.22, W * s, 'r', { frame: trim }); for (let i = 0; i < 16; i++) k.box(0.05, 0.13 + (i % 2) * 0.02, 0.016, -W * 0.48 + i * W * 0.064, 0, D / 2 + 0.05, ['#f2668b', '#f7c948', '#5bbf8a', '#58a7e0'][i % 4]); flowers(k, W * 0.5, W * 0.2, zf + 0.12, ['#f2668b', '#f7c948', '#ffffff', '#a784d6']); return { sign: [W * 0.09, H - 0.03, zf + 0.025, W * 0.5, 0.12], top: H + 1.1 };
  },
  /** Nhà xe: mái tôn cong, xe đạp xếp hàng. */
  shed(k, o) {
    const { W, D, roof, accent } = o; k.box(W + 0.1, 0.03, D, 0, 0, 0, '#a5a7a5'); for (const z of [-D * 0.24, D * 0.24]) { for (let i = 0; i < 5; i++) k.box(0.035, 0.42, 0.035, -W * 0.46 + W * 0.92 * i / 4, 0.03, z, '#6d7980'); k.box(W + 0.06, 0.025, D * 0.5, 0, 0.46, z, z > 0 ? roof : shade(roof, 0.92), { rx: z > 0 ? 0.16 : -0.16 }); for (let i = 0; i < 11; i++) bikeInto(k, -W * 0.44 + i * W * 0.088, z, ['#d94f4f', '#3f86c6', '#f0b93a', '#4ea36a', '#eeeeee'][i % 5]); } k.box(W * 0.5, 0.12, 0.03, 0, 0.5, D / 2 + 0.01, accent); return { sign: [0, 0.56, D / 2 + 0.03, W * 0.46, 0.09], top: 0.8 };
  },
};
/** Xe đạp nhỏ xếp dọc theo z. */
function bikeInto(k, x, z, c) { for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.062, 0.008, 5, 14), '#2c3236', x, 0.095, z + s * 0.095, { ry: PI / 2 }); k.box(0.012, 0.012, 0.19, x, 0.15, z, c).box(0.012, 0.1, 0.012, x, 0.1, z - 0.03, c).box(0.03, 0.012, 0.06, x, 0.2, z - 0.035, '#2c3236').box(0.1, 0.012, 0.012, x, 0.205, z + 0.08, '#8a949a').box(0.012, 0.11, 0.012, x, 0.1, z + 0.085, c); }
/** Xe hơi, quay đầu về +Z trước khi xoay ry. kind: 'amb' cứu thương, 'bus', 'tap' xe tập lái, 'fork'. */
export function carInto(k, x, z, ry = 0, c = '#d94f4f', kind = 'car', y = 0) {
  const old = k.M, m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); k.M = old ? old.clone().multiply(m) : m; const L = kind === 'bus' ? 1.15 : kind === 'amb' ? 0.68 : 0.58, w = kind === 'bus' ? 0.32 : 0.27, g = '#6f95a8';
  if (kind === 'bus') { k.box(w, 0.32, L, 0, 0.07, 0, c).box(w + 0.006, 0.13, L * 0.9, 0, 0.2, -0.02, g, { glass: true }).box(w * 0.86, 0.14, 0.02, 0, 0.19, L / 2, g, { glass: true }).box(w + 0.012, 0.03, L, 0, 0.13, 0, '#ffffff').box(w * 0.8, 0.02, L * 0.7, 0, 0.39, 0, '#f0f2f2'); }
  else if (kind === 'amb') { k.box(w, 0.3, L * 0.66, 0, 0.06, -L * 0.17, c).box(w, 0.14, L * 0.36, 0, 0.06, L * 0.32, c).ext([[-0.08, 0], [0.12, 0], [0.02, 0.13], [-0.08, 0.13]], w * 0.94, 0, 0.2, L * 0.22, g, { ry: -PI / 2, glass: true }).box(w + 0.006, 0.035, L * 0.9, 0, 0.14, -0.02, '#d8433f').box(0.1, 0.03, 0.05, 0, 0.36, 0, '#3f86e0'); for (const s of [-1, 1]) k.box(0.01, 0.03, 0.1, s * (w / 2 + 0.004), 0.255, -L * 0.2, '#d8433f').box(0.01, 0.1, 0.03, s * (w / 2 + 0.004), 0.22, -L * 0.2, '#d8433f'); }
  else { k.ext([[-L / 2, 0], [L / 2, 0], [L / 2, 0.07], [L * 0.28, 0.1], [-L * 0.46, 0.105], [-L / 2, 0.09]], w, 0, 0.05, 0, c, { ry: -PI / 2 }).ext([[-L * 0.4, 0], [L * 0.2, 0], [L * 0.06, 0.095], [-L * 0.28, 0.095]], w * 0.88, 0, 0.15, 0, g, { ry: -PI / 2, glass: true }).box(w * 0.8, 0.012, L * 0.32, 0, 0.243, -L * 0.11, c).box(w * 0.86, 0.022, 0.012, 0, 0.1, L / 2, '#fff6d8').box(w * 0.86, 0.022, 0.012, 0, 0.11, -L / 2, '#b3322d'); if (kind === 'tap') k.box(0.14, 0.05, 0.04, 0, 0.255, -L * 0.1, '#f7d54a'); }
  for (const a of [-1, 1]) for (const b of [-0.32, 0.32]) k.cyl(0.05, 0.045, a * (w / 2 - 0.012) - 0.0, 0.0275, b * L, '#23282b', { rz: PI / 2, seg: 12 }).cyl(0.024, 0.05, a * (w / 2 - 0.012), 0.025, b * L, '#c9ced1', { rz: PI / 2, seg: 8 }); k.M = old; return k;
}

/** Dựng một toà. Trả {g, top, flag}. sign: [x, y đáy, z, rộng, cao] cho biển tên. */
export function makeBuilding(kind, o) {
  const k = new Kit(), r = (KINDS[kind] || KINDS.class)(k, o), g = k.build(); g.userData.top = r.top; g.userData.flag = r.flag;
  if (r.sign && o.name) g.add(signBoard(o.name, r.sign, o.signBg || '#ffffff', o.signFg || '#1d3a4a')); return g;
}
const FONT = "700 54px 'Inter','Be Vietnam Pro',system-ui,sans-serif";
export function signBoard(text, [x, y, z, w, h], bg, fg, back) {
  const cv = document.createElement('canvas'), H = 96; const c = cv.getContext('2d'); c.font = FONT; const tw = c.measureText(text).width + 44, W = max(H * w / h * 0.4, tw); cv.width = Math.ceil(W); cv.height = H; c.font = FONT; c.fillStyle = bg; c.fillRect(0, 0, cv.width, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cv.width / 2, H / 2 + 4);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const ww = min(w, h * 1.25 * cv.width / H), hh = ww * H / cv.width, m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: back ? THREE.DoubleSide : THREE.FrontSide })); m.position.set(x, y + h / 2, z + 0.02); return m;
}

// ── cây ───────────────────────────────────────────────────────────────────
const leafBall = (k, r, x, y, z, c, R) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); const s = m[key] ??= 0.84 + R() * 0.3; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.82, p.getZ(i) * s); } g.computeVertexNormals(); k.add(g, c, x, y, z, { vary: 0.16 }); };
export function makeTree(type, seed = 1) {
  const k = new Kit(), R = rnd(seed * 977), t = (h, r = 0.045, c = '#7a5b43') => k.cyl(r, h, 0, 0, 0, c, { top: r * 0.6, seg: 7 });
  if (type === 'phuong') { t(0.5, 0.05, '#7d6a5a'); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.cyl(0.022, 0.44, cos(a) * 0.13, 0.42, sin(a) * 0.13, '#7d6a5a', { top: 0.008, seg: 5, rz: -cos(a) * 0.85, rx: sin(a) * 0.85 }); } for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.12 + 0.036 * i; leafBall(k, 0.17, cos(a) * r, 0.83 - r * 0.24 + R() * 0.05, sin(a) * r, i % 3 === 0 ? '#5d9a3c' : '#e24a2c', R); } }
  else if (type === 'banglang') { t(0.42); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.05 + 0.03 * i; leafBall(k, 0.18, cos(a) * r, 0.62 + (i % 3) * 0.12, sin(a) * r, i % 2 ? '#5c9a45' : '#a873cc', R); } }
  else if (type === 'dao') { t(0.36, 0.04, '#6b4a3c'); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.05 + 0.032 * i; leafBall(k, 0.17, cos(a) * r, 0.56 + (i % 3) * 0.11, sin(a) * r, i % 4 ? '#f4a9c0' : '#fbd6e0', R); } }
  else if (type === 'bang') { t(0.95, 0.045, '#75604b'); for (let l = 0; l < 3; l++) { const r = 0.42 - l * 0.11, n = 8 - l * 2; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + l; leafBall(k, 0.13, cos(a) * r * 0.75, 0.52 + l * 0.22, sin(a) * r * 0.75, ['#5f9f42', '#70b04c', '#82bf56'][l], R); } leafBall(k, 0.16, 0, 0.54 + l * 0.23, 0, '#69a848', R); } }
  else if (type === 'cau') { k.cyl(0.032, 1.05, 0, 0, 0, '#a9a294', { top: 0.024, seg: 8 }).cyl(0.032, 0.16, 0, 1.0, 0, '#6fa651', { top: 0.02, seg: 8 }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, up = i % 2; let x = 0, y = 1.14, d = up ? 0.75 : 0.35; for (let s = 0; s < 5; s++) { const L = 0.1; const nx = x + cos(d) * L, ny = y + sin(d) * L; k.box(L * 1.08, 0.01, 0.1 * sin(PI * (s + 0.9) / 6), cos(a) * (x + nx) / 2, (y + ny) / 2, sin(a) * (x + nx) / 2, s % 2 ? '#4f9440' : '#5da24a', { rz: d, ry: -a }); x = nx; y = ny; d -= 0.42; } } }
  else if (type === 'keo') { t(0.42, 0.04, '#f0e2cf'); const c = ['#f7a8c4', '#9ad9c4', '#f8d573', '#a9c8f2'][seed % 4]; k.ball(0.27, 0, 0.62, 0, c, { seg: 18, seg2: 12 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, v = 1 - 2 * (i + 0.5) / 14, r = Math.sqrt(1 - v * v); k.ball(0.028, cos(a) * r * 0.265, 0.62 + v * 0.265, sin(a) * r * 0.265, '#ffffff', { seg: 6, seg2: 4 }); } }
  else { t(0.4); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.05 + 0.03 * i; leafBall(k, 0.19, cos(a) * r, 0.58 + (i % 3) * 0.13, sin(a) * r, ['#6fb04a', '#83c058', '#5fa044'][i % 3], R); } }
  return mergeGeometries(k.s);
}

/** Người nhỏ, hai dáng bước (pose 0 hoặc 1). */
export function makePerson(pose, o = {}) {
  const k = new Kit(), s = pose ? 1 : -1, skin = '#e8b48f', a = 0.42; for (const q of [-1, 1]) { k.add(new THREE.CapsuleGeometry(0.014, 0.085, 2, 6), o.pants || '#2d3e5c', q * 0.017, 0.062, q * s * 0.022, { rx: -q * s * a }).box(0.024, 0.014, 0.042, q * 0.017, 0, q * s * 0.042, '#33302e').add(new THREE.CapsuleGeometry(0.0105, 0.07, 2, 5), o.shirt || '#ffffff', q * 0.043, 0.155, -q * s * 0.016, { rx: q * s * a, rz: q * 0.12 }).ball(0.012, q * 0.049, 0.105, -q * s * 0.036, skin, { seg: 6, seg2: 5 }); }
  k.add(new THREE.CapsuleGeometry(0.031, 0.058, 3, 10), o.shirt || '#ffffff', 0, 0.152, 0).ball(0.031, 0, 0.243, 0, skin, { seg: 12, seg2: 9, sc: [0.92, 1.06, 0.96] }).ball(0.034, 0, 0.25, -0.006, o.hair || '#2a211d', { seg: 12, seg2: 8, sc: [0.95, 1, 0.95] }).box(0.046, 0.06, 0.024, 0, 0.125, -0.036, o.bag || '#d9584a'); if (o.long) k.box(0.05, 0.07, 0.02, 0, 0.17, -0.026, o.hair || '#2a211d'); if (o.scarf) k.box(0.05, 0.014, 0.045, 0, 0.2, 0.004, '#e03a2f').box(0.014, 0.036, 0.01, 0, 0.165, 0.03, '#e03a2f'); return mergeGeometries(k.s);
}
/** Con vật nhỏ ở vườn trẻ. */
export function animal(k, kind, x, z, ry = 0) {
  const old = k.M; k.M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); const b = (r, X, Y, Z, c, sc) => k.ball(r, X, Y, Z, c, { seg: 10, seg2: 7, sc });
  if (kind === 'tho') { b(0.07, 0, 0.07, 0, '#f6f3ee', [0.85, 0.9, 1.15]); b(0.046, 0, 0.135, 0.07, '#f6f3ee'); for (const s of [-1, 1]) { b(0.034, s * 0.02, 0.2, 0.055, '#f6f3ee', [0.4, 1.3, 0.3]); b(0.007, s * 0.022, 0.145, 0.108, '#222'); } b(0.024, 0, 0.08, -0.085, '#ffffff'); }
  else if (kind === 'vit') { b(0.065, 0, 0.06, 0, '#ffd84d', [0.85, 0.8, 1.2]); b(0.042, 0, 0.135, 0.05, '#ffd84d'); k.box(0.036, 0.012, 0.03, 0, 0.122, 0.1, '#f0862e'); for (const s of [-1, 1]) b(0.006, s * 0.02, 0.145, 0.085, '#222'); }
  else if (kind === 'rua') { k.add(new THREE.SphereGeometry(0.085, 14, 8, 0, PI * 2, 0, PI / 2), '#4f8a45', 0, 0.03, 0); b(0.034, 0, 0.05, 0.1, '#8fc46a'); for (const s of [-1, 1]) for (const q of [-1, 1]) b(0.024, s * 0.06, 0.02, q * 0.05, '#8fc46a'); }
  else { b(0.06, 0, 0.075, 0, '#e9a354', [0.8, 0.9, 1.3]); b(0.045, 0, 0.14, 0.075, '#e9a354'); for (const s of [-1, 1]) { k.cyl(0.016, 0.03, s * 0.024, 0.17, 0.07, '#d98d3f', { top: 0.001, seg: 5 }); b(0.006, s * 0.018, 0.15, 0.115, '#222'); for (const q of [-1, 1]) k.cyl(0.013, 0.05, s * 0.026, 0, q * 0.05, '#e9a354', { seg: 6 }); } k.cyl(0.01, 0.12, 0, 0.08, -0.09, '#e9a354', { rx: -0.6, seg: 6 }); } k.M = old;
}
