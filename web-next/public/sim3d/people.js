// ─────────────────────────────────────────────────────────────────────────
// Người 3D dựng bằng mã: khối thân được "nặn" từ trường khoảng cách (SDF) rồi
// lấy bề mặt bằng surface nets, nên da, áo, bàn tay liền khối chứ không phải
// hình trụ ghép lại. Đơn vị: mét. Tư thế gốc: đứng, mặt nhìn về +Z, cao 1,68.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sweep } from './botany.js';

const merge = (l) => mergeGeometries(l); // giữ màu theo đỉnh (merge của botany bỏ màu)

const { min, max, abs, sqrt, hypot, sin, cos, ceil } = Math;
const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);
const norm = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (h) => new THREE.Color(h).toArray();

// ── khối cơ bản ── k: độ hoà vào khối trước; cut: khoét đi
/** Ống bầu từ a (bán kính ra) tới b (rb). flat: ép dẹt theo trục z. */
export const cap = (a, b, ra, rb = ra, k = 0.03, o = {}) => ({ t: 0, a, d: sub(b, a), l: 1 / (sub(b, a).reduce((s, v) => s + v * v, 0) || 1), ra, rb, k, ...o, lo: a.map((v, i) => min(v, b[i]) - max(ra, rb)), hi: a.map((v, i) => max(v, b[i]) + max(ra, rb)) });
export const ell = (c, r, k = 0.03, o = {}) => ({ t: 1, c, r, k, ...o, lo: sub(c, r), hi: add(c, r) });

function dist(p, x, y, z) {
  if (p.t === 0) { const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], h = min(1, max(0, (px * p.d[0] + py * p.d[1] + pz * p.d[2]) * p.l)); return hypot(px - p.d[0] * h, py - p.d[1] * h, pz - p.d[2] * h) - (p.ra + (p.rb - p.ra) * h); }
  const px = x - p.c[0], py = y - p.c[1], pz = z - p.c[2], r = p.r, k0 = hypot(px / r[0], py / r[1], pz / r[2]), k1 = hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1;
}
/** Trường khoảng cách của cả danh sách khối. */
export const field = (prims, warp) => (x, y, z) => {
  let d = 1e3;
  for (const p of prims) {
    const e = dist(p, x, y, z), k = p.k;
    if (p.cut) { if (-e > d - k) { const h = max(0, 1 - abs(d + e) / k); d = max(d, -e) + h * h * k * 0.25; } } else if (e < d + k) { const h = max(0, 1 - abs(d - e) / k); d = min(d, e) - h * h * k * 0.25; }
  }
  return warp ? d + warp(x, y, z) : d;
};

/** Lấy bề mặt f = 0 trong hộp lo..hi. paint(x,y,z,n) → [r,g,b] tuyến tính, hoặc màu cố định. */
export function surface(f, lo, hi, step, paint) {
  const n = lo.map((v, i) => ceil((hi[i] - v) / step) + 3), [nx, ny, nz] = n, o = lo.map((v) => v - step), S = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S[at(i, j, k)] = f(o[0] + i * step, o[1] + j * step, o[2] + k * step);
  const pos = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0; for (let q = 0; q < 8; q++) { c[q] = S[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) neg++; }
    if (!neg || neg === 8) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + x / m) * step, o[1] + (j + y / m) * step, o[2] + (k + z / m) * step);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; if (flip) idx.push(a, c2, b, a, d, c2); else idx.push(a, b, c2, a, c2, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = S[at(i, j, k)] < 0;
    if (s !== S[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== S[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== S[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const N = new Float32Array(pos.length), C = new Float32Array(pos.length), e = step * 0.6, fix = Array.isArray(paint) ? paint : null;
  for (let v = 0; v < pos.length; v += 3) {
    const x = pos[v], y = pos[v + 1], z = pos[v + 2], g = norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
    N.set(g, v); C.set(fix || paint(x, y, z, g), v);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx); return g;
}
/** Nặn một danh sách khối thành mặt. */
export function sculpt(prims, step, paint, { pad = 0, warp, lo, hi } = {}) {
  const u = prims.filter((p) => !p.cut), L = [0, 1, 2].map((i) => min(...u.map((p) => p.lo[i])) - pad), H = [0, 1, 2].map((i) => max(...u.map((p) => p.hi[i])) + pad);
  return surface(field(prims, warp), lo ? L.map((v, i) => max(v, lo[i])) : L, hi ? H.map((v, i) => min(v, hi[i])) : H, step, paint);
}
const mat = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.6, ...o });
const add3 = (g, geo, m) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; g.add(q); return q; };

// nhiễu mềm để loang màu da / nếp vải
const noise = (x, y, z) => (sin(x * 1.7 + y * 2.3) * cos(y * 1.9 - z * 2.1) + sin(z * 2.7 + x * 1.3 + 1.7) * cos(x * 2.9 + y * 0.7)) * 0.5;

/** Khớp ở tư thế đứng, tay buông. Ghi đè từng khớp để đổi tư thế. */
export const REST = { hipL: [0.088, 0.9, 0], hipR: [-0.088, 0.9, 0], kneeL: [0.098, 0.48, 0.012], kneeR: [-0.098, 0.48, 0.012], ankleL: [0.1, 0.085, -0.02], ankleR: [-0.1, 0.085, -0.02], shL: [0.172, 1.375, -0.012], shR: [-0.172, 1.375, -0.012], elL: [0.225, 1.1, -0.03], elR: [-0.225, 1.1, -0.03], wrL: [0.245, 0.87, 0.035], wrR: [-0.245, 0.87, 0.035], handL: [0.05, -1, 0.15], handR: [-0.05, -1, 0.15], palmL: [-1, 0, 0.1], palmR: [1, 0, 0.1], toeL: [0.14, 0, 1], toeR: [-0.14, 0, 1] };

/** Thân + tay chân; e: độ dày thêm (áo quần trùm ngoài). */
function trunk(J, e = 0) {
  return [ell([0, 0.94, -0.012], [0.158 + e, 0.125 + e, 0.112 + e], 0.05), ell([0, 1.09, 0], [0.132 + e, 0.16 + e, 0.094 + e], 0.08), ell([0, 1.26, -0.004], [0.158 + e, 0.175 + e, 0.112 + e], 0.08), cap(J.shR, J.shL, 0.052 + e, 0.052 + e, 0.07), ell([0.062, 1.285, 0.068], [0.07 + e, 0.06 + e, 0.045 + e], 0.05), ell([-0.062, 1.285, 0.068], [0.07 + e, 0.06 + e, 0.045 + e], 0.05)];
}
const arm = (J, s, e = 0, to = 1) => { const S = J['sh' + s], L = J['el' + s], W = J['wr' + s]; const a = [cap(S, L, 0.047 + e, 0.036 + e, 0.035), ell(mixv(S, L, 0.12), [0.05 + e, 0.055 + e, 0.05 + e], 0.03)]; if (to > 0) a.push(cap(L, mixv(L, W, to), 0.036 + e, 0.036 + e - (0.012 - e * 0.1) * to, 0.02), ell(mixv(L, W, 0.25), [0.036 + e, 0.05 + e, 0.036 + e], 0.03)); return a; };
const leg = (J, s, e = 0) => { const H = J['hip' + s], K = J['knee' + s], A = J['ankle' + s]; return [cap(H, K, 0.083 + e, 0.05 + e, 0.05), cap(K, A, 0.05 + e, 0.034 + e, 0.03), ell(add(mixv(K, A, 0.28), [0, 0, -0.018]), [0.05 + e, 0.09 + e, 0.05 + e], 0.05)]; };
const foot = (J, s, e = 0) => { const A = J['ankle' + s], t = norm(J['toe' + s]), dn = J.lie ? [0, 0, 0] : [0, -0.045, 0], heel = add(add(A, t, -0.03), dn), ball = add(add(A, t, 0.13), [0, dn[1] * 1.1, 0]); return [cap(A, heel, 0.034 + e, 0.034 + e, 0.03), cap(heel, ball, 0.036 + e, 0.034 + e, 0.03), cap(ball, add(ball, t, 0.055), 0.034 + e, 0.022 + e, 0.03)]; };

/** Bàn tay 5 ngón. curl: 0 xoè … 1 nắm. */
function hand(J, s, e = 0, curl = 0.35) {
  const W = J['wr' + s], d = norm(J['hand' + s]), n = norm(add(J['palm' + s], d, -J['palm' + s].reduce((q, v, i) => q + v * d[i], 0))), sd = cross(d, n).map((v) => v * (s === 'L' ? -1 : 1)), P = (a, b, c) => add(add(add(W, d, a), sd, b), n, c), out = [cap(add(W, d, -0.05), P(0.02, 0, 0), 0.027 + e, 0.026 + e, 0.02), cap(P(0.03, -0.018, 0), P(0.078, -0.024, 0), 0.0175 + e, 0.0155 + e, 0.02), cap(P(0.03, 0.012, 0), P(0.082, 0.02, 0), 0.0185 + e, 0.0155 + e, 0.025), cap(P(0.04, 0, 0), P(0.084, 0, 0), 0.018 + e, 0.015 + e, 0.02)];
  [[-0.032, 0.05, 0.0068], [-0.011, 0.062, 0.0076], [0.0105, 0.067, 0.0079], [0.031, 0.06, 0.0077]].forEach(([b, l, r]) => { const a1 = curl * 0.9, a2 = curl * 1.9, p0 = P(0.085 - abs(b) * 0.12, b, 0), p1 = add(add(p0, d, cos(a1) * l * 0.58), n, sin(a1) * l * 0.58), p2 = add(add(p1, d, cos(a2) * l * 0.62), n, sin(a2) * l * 0.62); out.push(cap(p0, p1, r + 0.0008 + e, r + e, 0.006), cap(p1, p2, r + e, r * 0.82 + e, 0.004)); });
  const t0 = P(0.022, 0.026, 0.004), t1 = P(0.055, 0.05, 0.014 + 0.012 * curl), t2 = P(0.084, 0.056 - 0.012 * curl, 0.022 + 0.022 * curl); out.push(cap(t0, t1, 0.0135 + e, 0.0098 + e, 0.018), cap(t1, t2, 0.0098 + e, 0.0082 + e, 0.004)); return out;
}

/** Đầu + cổ. swell: phù mặt (0…1). */
function headPrims(swell = 0) {
  const m = (x, f) => [f(x), f(-x)], w = swell;
  return [ell([0, 1.597, -0.014], [0.074, 0.081, 0.092], 0.02), ell([0, 1.532, 0.02], [0.055 + 0.005 * w, 0.07, 0.061], 0.035), ...m(1, (s) => cap([0.044 * s, 1.507, 0], [0.011 * s, 1.472, 0.056], 0.0145 + 0.003 * w, 0.0145, 0.022)), ell([0, 1.4685, 0.0685], [0.018, 0.0145, 0.0145], 0.018), ...m(1, (s) => ell([0.036 * s, 1.535, 0.057], [0.022 + 0.004 * w, 0.022 + 0.004 * w, 0.017 + 0.004 * w], 0.028)),
    ...m(1, (s) => cap([0.045 * s, 1.589, 0.062], [0.012 * s, 1.587, 0.079], 0.009, 0.009, 0.02)), ...m(1, (s) => ell([0.031 * s, 1.567, 0.09], [0.018, 0.012, 0.0125], 0.016, { cut: 1 })), ...m(1, (s) => ell([0.031 * s, 1.5665, 0.0672], [0.0165, 0.0115 + 0.002 * w, 0.0135 + 0.003 * w], 0.005)),
    cap([0, 1.58, 0.081], [0, 1.541, 0.0995], 0.006, 0.0085, 0.014), ...m(1, (s) => ell([0.0098 * s, 1.5365, 0.0895], [0.0068, 0.006, 0.009], 0.007)), ell([0, 1.507, 0.066], [0.029, 0.021, 0.0165], 0.02), ...m(1, (s) => ell([0.077 * s, 1.558, -0.012], [0.0075, 0.031, 0.018], 0.008)), ...m(1, (s) => ell([0.0845 * s, 1.56, -0.007], [0.005, 0.02, 0.0105], 0.006, { cut: 1 })),
    cap([0, 1.36, -0.02], [0, 1.52, -0.016], 0.052, 0.046, 0.016), ...m(1, (s) => cap([0.043 * s, 1.52, -0.024], [0.016 * s, 1.4, 0.022], 0.0095, 0.008, 0.02))];
}
const HAIR = lin('#1d1511');
function headGeo({ skin = '#e3b594', flush = 0, swell = 0, eyes = 'mo', step = 0.0042 }) {
  const S = lin(skin), R = lin('#cf6650'), D = lin('#5a2f22'), W = lin('#f4f1ec'), I = lin('#2a1a10'), mask = [0, 0, 0];
  return sculpt(headPrims(swell), step, (x, y, z) => {
    let r = max(0, 1 - hypot((abs(x) - 0.038) / 0.028, (y - 1.53) / 0.026)) * (z > 0.02 ? 0.35 : 0) + max(0, 1 - hypot(x / 0.014, (y - 1.54) / 0.014)) * (z > 0.085 ? 0.35 : 0); r = min(1, r + flush * (0.42 + 0.35 * noise(x * 60, y * 60, z * 60)));
    let c = mixv(S, R, max(0, r)); const ex = abs(x) - 0.031, ey = y - 1.5665;
    if (z > 0.06 && y > 1.55) {
      const e = hypot(ex / 0.0135, ey / 0.0062);
      if (eyes === 'mo') { if (e < 1) { const ir = hypot(ex, ey); c = ir < 0.0058 ? I : W; } else if (e < 1.28 && ey > -0.002) c = D; } else if (abs(ey + 0.0052 - ex * ex * 14) < 0.0022 && abs(ex) < 0.0145) c = D;
      const by = y - 1.5885 + (abs(x) - 0.032) ** 2 * 9; if (abs(by) < 0.0031 && abs(x) > 0.014 && abs(x) < 0.05) c = mixv(c, HAIR, 0.8);
    }
    return c;
  }, { lo: [-1, 1.37, -1] });
}
function hairGeo(step = 0.005, long = false) {
  const p = [ell([0, 1.604, -0.02], [0.0825, 0.087, 0.0985], 0.01), ell([0, 1.55, -0.055], [0.074, 0.075, 0.062], 0.03), ell([0, 1.548, 0.092], [0.0655, 0.098, 0.083], 0.012, { cut: 1 }), ell([0.09, 1.545, 0.006], [0.02, 0.036, 0.026], 0.008, { cut: 1 }), ell([-0.09, 1.545, 0.006], [0.02, 0.036, 0.026], 0.008, { cut: 1 })];
  if (long) p.splice(2, 0, cap([0.055, 1.6, -0.075], [0.1, 1.44, -0.095], 0.05, 0.03, 0.04), cap([-0.055, 1.6, -0.075], [-0.115, 1.46, -0.095], 0.05, 0.028, 0.04), cap([0.1, 1.44, -0.095], [0.13, 1.35, -0.1], 0.03, 0.012, 0.03), cap([-0.115, 1.46, -0.095], [-0.16, 1.39, -0.1], 0.028, 0.01, 0.03)); // tóc dài xoã trên gối
  const a = lin('#2a1f19'); return sculpt(p, step, (x, y, z) => mixv(HAIR, a, 0.5 + 0.5 * sin(x * 420 + noise(x * 30, y * 30, z * 30) * 4)), { warp: (x, y, z) => 0.0012 * sin(x * 260 + noise(x * 22, y * 22, z * 22) * 5) });
}
const wrinkle = (k) => (x, y, z) => k * (noise(x * 14 + 3, y * 9, z * 14) + 0.55 * noise(x * 31, y * 17 + 2, z * 29));

/** Người bệnh nằm ngửa trên cáng: đầu về −X, bụng lên +Y, gốc ở giữa người.
 *  → { g, breathe(0…1), lips: Material, mouth: Vector3, thigh: Vector3 } */
export function patient() {
  const J = { ...REST, lie: true, elL: [0.262, 1.115, -0.03], elR: [-0.262, 1.115, -0.03], wrL: [0.268, 0.875, 0.0], wrR: [-0.268, 0.875, 0.0], palmL: [0, 0, -1], palmR: [0, 0, -1], handL: [0.02, -1, -0.05], handR: [-0.02, -1, -0.05], kneeL: [0.1, 0.49, 0.075], kneeR: [-0.1, 0.49, 0.075], ankleL: [0.115, 0.095, 0.07], ankleR: [-0.115, 0.095, 0.07], toeL: [0.25, -0.25, 1], toeR: [-0.25, -0.25, 1] };
  const inner = new THREE.Group(), S = lin('#e0ae8d'), hive = lin('#d2574a'), welt = lin('#f0c4ae');
  // mày đay: mảng đỏ ranh giới rõ, giữa nhạt hơn
  const hives = (x, y, z) => { let c = S; for (const [k, o] of [[26, 0], [43, 5]]) { const n = noise(x * k + o, y * k, z * k - o); if (n > 0.34) c = mixv(c, n > 0.62 ? welt : hive, min(0.75, (n - 0.34) * 9)); } return c; };
  const skin = mat({ roughness: 0.52, sheen: 0.25, sheenColor: new THREE.Color('#ffb9a0'), sheenRoughness: 0.5 });
  const body = add3(inner, merge([sculpt([...trunk(J), cap([0, 1.36, -0.02], [0, 1.46, -0.018], 0.053, 0.047, 0.03), ...arm(J, 'L'), ...arm(J, 'R')], 0.0095, hives, { lo: [-1, 0.86, -1] }), sculpt([...leg(J, 'L'), ...foot(J, 'L')], 0.0095, hives), sculpt([...leg(J, 'R'), ...foot(J, 'R')], 0.0095, hives), sculpt(hand(J, 'L', 0, 0.45), 0.0042, S), sculpt(hand(J, 'R', 0, 0.45), 0.0042, S)]), skin);
  add3(inner, headGeo({ skin: '#e0ae8d', flush: 0.9, swell: 1, eyes: 'nham' }), skin); add3(inner, hairGeo(0.005, true), mat({ roughness: 0.5, vertexColors: true }));
  const lips = new THREE.MeshPhysicalMaterial({ color: 0xb93a3a, roughness: 0.32, clearcoat: 0.35, envMapIntensity: 0.7 }); // môi phù
  const red = [1, 1, 1]; add3(inner, merge([sculpt([cap([-0.021, 1.5075, 0.0765], [-0.005, 1.5125, 0.0852], 0.0034, 0.0056, 0.006), cap([0.021, 1.5075, 0.0765], [0.005, 1.5125, 0.0852], 0.0034, 0.0056, 0.006)], 0.0018, red), sculpt([cap([-0.02, 1.5045, 0.0765], [0, 1.4985, 0.0828], 0.0036, 0.0072, 0.006), cap([0.02, 1.5045, 0.0765], [0, 1.4985, 0.0828], 0.0036, 0.0072, 0.006)], 0.0018, red)]), lips);
  // áo bệnh nhân: tay lửng, vạt tới giữa đùi (để hở mặt trước–ngoài đùi, chỗ tiêm bắp)
  const G = lin('#a9d5cb'), G2 = lin('#7db5aa'), e = 0.012, gown = add3(inner, sculpt([...trunk(J, e), cap(J.shL, mixv(J.shL, J.elL, 0.72), 0.055, 0.06, 0.04), cap(J.shR, mixv(J.shR, J.elR, 0.72), 0.055, 0.06, 0.04), cap(J.hipL, mixv(J.hipL, J.kneeL, 0.4), 0.1, 0.1, 0.09), cap(J.hipR, mixv(J.hipR, J.kneeR, 0.4), 0.1, 0.1, 0.09), ell([0, 1.435, 0.05], [0.062, 0.085, 0.09], 0.02, { cut: 1 })], 0.0095, (x, y, z) => (y > 1.29 && abs(hypot(x / 0.075, (y - 1.435) / 0.1) - 1) < 0.1 && z > 0 ? G2 : (abs(((x * 42 + 100) % 1) - 0.5) < 0.16 && abs((((y + (Math.floor(x * 42) % 2) * 0.012) * 42 + 100) % 1) - 0.5) < 0.16) ? G2 : G), { warp: wrinkle(0.0045) }), mat({ roughness: 0.92, side: THREE.DoubleSide }));
  // nhịp thở: lồng ngực và bụng nhô về phía trước
  for (const m of [body, gown]) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), w = abs(p.getX(i)) < 0.175 && z > -0.02 ? Math.exp(-(((y - 1.2) / 0.15) ** 2)) * min(1, (z + 0.02) * 14) : 0; a[i * 3 + 2] = w * 0.02; a[i * 3 + 1] = w * 0.004 * n.getY(i); } m.geometry.morphAttributes.position = [new THREE.BufferAttribute(a, 3)]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets(); }
  inner.position.y = -0.85; const g = new THREE.Group(), lay = new THREE.Group(); lay.add(inner); lay.matrixAutoUpdate = false; lay.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)); g.add(lay);
  const W = (p) => new THREE.Vector3(-(p[1] - 0.85), p[2], -p[0]);
  return { g, lips, mouth: W([0, 1.512, 0.085]), thigh: W([-0.135, 0.63, 0.115]), elbow: W([0.262, 1.1, 0.01]), breathe: (k) => { body.morphTargetInfluences[0] = gown.morphTargetInfluences[0] = k; } };
}

/** Người làm việc trong nhà máy, mặc đúng cấp sạch D / C / B / A. pose: ghi đè khớp. */
export function worker(cls, pose = {}) {
  const J = { ...REST, ...pose }, g = new THREE.Group(), white = lin('#eef1f3'), seam = lin('#c3cbd1'), skinC = lin('#dba884'), glove = lin(cls === 'D' ? '#e9eef0' : cls === 'C' ? '#4f8fd0' : '#d9e3ea'), cloth = mat({ roughness: 0.8, side: THREE.DoubleSide }), shiny = mat({ roughness: 0.42, clearcoat: 0.25 });
  const zip = (x, y, z) => (z > 0 && abs(x) < 0.0045 && y > 0.86 ? seam : white);
  for (const s of ['L', 'R']) add3(g, sculpt(hand(J, s, 0.0012, pose.curl ?? 0.55), 0.0048, glove), shiny);
  add3(g, headGeo({ skin: '#dba884', step: 0.0052 }), mat({ roughness: 0.55 }));
  if (cls === 'D') { // blouse, quần, mũ trùm tóc, khẩu trang y tế, giày bảo hộ
    const navy = lin('#3d4d63'), shoe = lin('#22262b');
    add3(g, sculpt([...leg(J, 'L', 0.012), ...leg(J, 'R', 0.012)], 0.012, navy, { warp: wrinkle(0.004) }), cloth);
    add3(g, sculpt([...trunk(J, 0.022), ...arm(J, 'L', 0.015, 0.95), ...arm(J, 'R', 0.015, 0.95), cap([0.055, 0.92, 0], [0.075, 0.62, 0.005], 0.125, 0.115, 0.09), cap([-0.055, 0.92, 0], [-0.075, 0.62, 0.005], 0.125, 0.115, 0.09), ell([0, 1.45, 0.045], [0.05, 0.075, 0.075], 0.02, { cut: 1 })], 0.0095, (x, y, z) => (z > 0 && (abs(x) < 0.003 || (abs(abs(x) - 0.1) < 0.045 && abs(y - 0.93) < 0.003))) ? seam : white, { warp: wrinkle(0.0045) }), cloth);
    add3(g, sculpt([...foot(J, 'L', 0.008), ...foot(J, 'R', 0.008)], 0.008, shoe), shiny);
    add3(g, sculpt([ell([0, 1.615, -0.022], [0.098, 0.09, 0.112], 0.02), ell([0, 1.525, 0.075], [0.078, 0.083, 0.085], 0.015, { cut: 1 })], 0.006, lin('#a9cfe6'), { warp: (x, y, z) => 0.003 * sin(Math.atan2(x, z) * 26) }), cloth);
  } else { // áo liền quần có mũ trùm, ủng/bao giày
    const boot = cls === 'C' ? lin('#7fa6c9') : white;
    add3(g, sculpt([...trunk(J, 0.026), ...leg(J, 'L', 0.021), ...leg(J, 'R', 0.021), ...arm(J, 'L', 0.017, 0.97), ...arm(J, 'R', 0.017, 0.97), cap([0, 1.36, -0.018], [0, 1.46, -0.012], 0.075, 0.075, 0.04)], 0.0115, zip, { warp: wrinkle(0.011) }), cloth);
    add3(g, sculpt([...foot(J, 'L', 0.012), ...foot(J, 'R', 0.012), cap(J.ankleL, mixv(J.ankleL, J.kneeL, 0.55), 0.052, 0.066, 0.03), cap(J.ankleR, mixv(J.ankleR, J.kneeR, 0.55), 0.052, 0.066, 0.03)], 0.0095, boot, { warp: wrinkle(0.002) }), shiny);
    add3(g, sculpt([ell([0, 1.6, -0.016], [0.093, 0.098, 0.111], 0.02), cap([0, 1.42, -0.012], [0, 1.53, -0.008], 0.092, 0.08, 0.05), ell([0, 1.548, 0.1], [0.062, 0.058 + (cls === 'A' ? -0.022 : 0), 0.062], 0.012, { cut: 1 })], 0.0062, white, { warp: wrinkle(0.003) }), cloth);
  }
  // khẩu trang
  const mk = cls === 'D' ? lin('#7db4d8') : lin('#f3f5f4'), n95 = cls !== 'D';
  add3(g, sculpt([ell([0, 1.517, 0.055], [n95 ? 0.05 : 0.058, n95 ? 0.044 : 0.047, n95 ? 0.062 : 0.052], 0.01), cap([0, 1.55, 0.09], [0, 1.52, 0.1], 0.012, 0.012, 0.03), ell([0, 1.515, 0.005], [0.075, 0.09, 0.052], 0.01, { cut: 1 })], 0.0045, mk, { warp: n95 ? undefined : (x, y) => 0.0011 * sin(y * 420) }), cloth);
  if (cls === 'B' || cls === 'A') { // kính bảo hộ kín
    add3(g, sculpt([cap([-0.036, 1.568, 0.078], [0.036, 1.568, 0.078], 0.027, 0.027, 0.01), ell([0, 1.568, 0.02], [0.083, 0.05, 0.068], 0.004, { cut: 1 })], 0.0048, (x, y, z) => (hypot(max(0, abs(x) - 0.036), y - 1.568) > 0.0205 ? lin('#dfe5e8') : lin('#4a6675'))), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.2 }));
    add3(g, new THREE.TorusGeometry(0.1, 0.006, 6, 40).rotateX(Math.PI / 2).scale(0.97, 1.6, 1.12).translate(0, 1.572, -0.012), new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.7 }));
  }
  return g;
}

/** Mặt nạ thở oxy có túi dự trữ, đặt theo hệ của người nằm; gốc ở miệng. */
export function oxygenMask() {
  const g = new THREE.Group(), clear = new THREE.MeshPhysicalMaterial({ color: 0xdff3f0, transparent: true, opacity: 0.42, roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), W = [1, 1, 1];
  const shell = sculpt([ell([0, 0, -0.01], [0.042, 0.052, 0.05], 0.01), ell([0, 0, -0.045], [0.06, 0.075, 0.045], 0.01, { cut: 1 })], 0.004, W); add3(g, shell, clear);
  const strap = sweep([[0.04, 0.008, 0], [0.07, 0.02, -0.05], [0.082, 0.028, -0.1]], 0.0022, 12, 5), s2 = strap.clone().scale(-1, 1, 1); add3(g, merge([strap, s2]), new THREE.MeshStandardMaterial({ color: 0x4ea36b, side: THREE.DoubleSide }));
  add3(g, sculpt([ell([0, -0.115, 0.035], [0.036, 0.062, 0.013], 0.01), cap([0, -0.035, 0.03], [0, -0.07, 0.035], 0.009, 0.009, 0.01)], 0.005, W, { warp: wrinkle(0.0025) }), clear); return g;
}
