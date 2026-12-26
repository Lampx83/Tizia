// ─────────────────────────────────────────────────────────────────────────
// Bộ công cụ dựng hình thực vật bằng Three.js (không dùng file mô hình ngoài).
//
// Dùng chung cho phòng "Phân tích hoa" (flower-lab.js) và "Vườn dược liệu 3D".
// Đơn vị hình học là CENTIMET THẬT của cây; nơi dùng tự phóng to.
//
// Hệ trục của một bông hoa:
//   +Y  dọc trục hoa, từ cuống lên
//   −Z  phía SAU (phía trục cụm hoa)        θ = 0°
//   +X  bên phải                            θ = 90°
//   +Z  phía TRƯỚC (phía lá bắc)            θ = 180°
// Nhìn từ trên xuống thì đúng bằng hoa đồ: trục ở trên, lá bắc ở dưới.
//
// Một bộ phận (cánh, nhị…) luôn được dựng ở θ = 0, gốc đính tại (0,0,0), "ra
// ngoài" là −Z; sau đó nhóm chứa nó mới xoay về đúng góc θ.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE, mergeGeometries };

const RAD = Math.PI / 180;
let CT = 1;
/** Mức chi tiết lưới (1 = hoa đơn xem gần; nhỏ hơn khi vẽ cả cành nhiều hoa). */
export const chiTiet = (k) => { CT = k; };
export const mucChiTiet = () => CT;
export const luoi = (n, min = 4) => Math.max(Math.round(Math.min(n, min)), Math.round(n * CT));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Số ngẫu nhiên có hạt giống: cùng một mẫu thì mọi máy dựng ra y hệt. */
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h |= 0; h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Lưới tham số ──────────────────────────────────────────────────────────
/** Mặt tham số: fn(u∈0..1, v∈0..1) → [x,y,z]. */
export function grid(nu, nv, fn) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
  let p = 0, q = 0;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, r = fn(u, v);
    pos[p++] = r[0]; pos[p++] = r[1]; pos[p++] = r[2];
    uv[q++] = v; uv[q++] = u;
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Hàn pháp tuyến ở đường nối của mặt tròn xoay (tránh vệt sáng dọc ống). */
export function weldSeam(g, nu, nv) {
  const n = g.attributes.normal;
  for (let i = 0; i <= nu; i++) {
    const a = i * (nv + 1), b = a + nv;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

/** Nội suy mượt danh sách mốc [[t, giá trị], …]. */
export function keys(list) {
  return (t) => {
    if (t <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (t <= list[i][0]) {
      const [t0, a] = list[i - 1], [t1, b] = list[i], k = (t - t0) / (t1 - t0 || 1);
      return a + (b - a) * (k * k * (3 - 2 * k));
    }
    return list[list.length - 1][1];
  };
}

/** Đường giữa của cánh: tích phân góc nghiêng (0° = dựng đứng, 90° = nằm ngang ra ngoài). */
export function spine(L, ang, N = 48) {
  const f = Array.isArray(ang) ? keys(ang) : () => ang, r = [0], y = [0];
  for (let i = 0; i < N; i++) {
    const a = f((i + 0.5) / N) * RAD;
    r.push(r[i] + Math.sin(a) * L / N); y.push(y[i] + Math.cos(a) * L / N);
  }
  return (t) => {
    const x = clamp(t, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), k = x - i;
    return { r: lerp(r[i], r[i + 1], k), y: lerp(y[i], y[i + 1], k), a: f(t) * RAD };
  };
}

/**
 * Phiến cánh hoa / lá đài / lá.
 * L, W      dài, rộng (cm)        ang   góc nghiêng theo chiều dài [[t,độ],…]
 * claw      bề rộng ở gốc (tỉ lệ) m     vị trí rộng nhất     e  bề rộng ở ngọn
 * er, ek    độ tròn/nhọn của ngọn (ek=1 nhọn, 2–3 tròn)      notch  khuyết ở đỉnh
 * cup       lòng máng             twist nghiêng quanh gân giữa (tiền khai hoa vặn)
 * ruf, rn   độ và số nếp gợn mép  teeth răng ở ngọn       serr  mép răng cưa
 */
export function petal(o) {
  const { L, W, claw = 0.2, m = 0.6, e = 0.6, er = 0.3, ek = 2.2, notch = 0, thuy, cup = 0.1, twist = 0, skew = 0,
    ruf = 0, rn = 3, ph = 0, teeth = 0, tn = 3, fold = 0, wp = 1, crisp = 0.007, wave = 0.03, pleat = 0.006, pn = 9, serr = 0, sn = 14, st = [0.04, 0.2] } = o; // st: răng cưa bắt đầu và rõ hẳn ở đâu (0 gốc lá, 1 ngọn)
  const nu = luoi((o.nu ?? 26) * 1.35, 8), nv = luoi((o.nv ?? 18) * 1.9, 8);
  const sp = spine(L, o.ang ?? 30), rnd = rng('canh' + ph + L + W), P = Array.from({ length: 16 }, () => rnd() * 6.283);
  const w = (t) => t < m
    ? claw + (1 - claw) * Math.pow(Math.sin((Math.PI / 2) * (t / m)), wp)
    : e + (1 - e) * Math.cos((Math.PI / 2) * ((t - m) / (1 - m)));
  // nhiễu mượt chạy dọc mép: vài sóng lệch pha, không lặp đều
  const ns = (x, f, k) => (Math.sin(x * f + P[k]) + 0.6 * Math.sin(x * f * 1.83 + P[k + 1]) + 0.35 * Math.sin(x * f * 3.1 + P[k + 2])) / 1.95;
  const pos = new Float32Array((nu + 1) * (nv + 1) * 2); let c = 0;
  const g = grid(nu, nv, (u, q) => {
    const v = Math.sin((q - 0.5) * Math.PI), av = Math.abs(v); // điểm lưới dày ở hai mép
    // ek ≤ 1.2: ngọn nhọn; lớn hơn: ngọn tròn, nối mượt vào hai mép bên
    const drop = ek <= 1.2 ? er * Math.pow(av, ek) : er * 1.3 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(av, ek))));
    let edge = 1 - drop - notch * Math.exp(-((v / 0.26) ** 2));
    if (teeth) edge -= teeth * (0.5 - 0.5 * Math.cos((v * 0.5 + 0.5) * tn * 2 * Math.PI)) * 0.9;
    edge -= crisp * (0.5 + ns(v, 7, 0) + 0.35 * (1 + Math.sin(v * 21 + P[3] + 1.5 * Math.sin(v * 5 + P[4]))));
    const t = u * edge, s = sp(t);
    let hw = w(t) * W / 2 * (1 + 1.6 * crisp * ns(t * (v < 0 ? 1 : 1.13) + (v < 0 ? 0 : 3), 11, 5) * smooth(0.25, 0.7, t));
    if (serr) { const z = t * sn - Math.floor(t * sn); hw *= 1 - serr * (z < 0.8 ? 1 - z / 0.8 : (z - 0.8) / 0.2) * smooth(0.5, 1, av) * smooth(st[0], st[1], t); }
    if (thuy) hw *= 1 - thuy[1] * (0.5 - 0.5 * Math.cos(2 * Math.PI * thuy[0] * t)) * smooth(0.02, 0.15, t) * smooth(1, 0.8, t); // lá xẻ thuỳ: [số thuỳ, độ sâu]
    const x = v * hw, fi = Math.atan2(v, (u - 0.2) * 1.3), rim = Math.max(Math.pow(av, 2.6) * smooth(0.12, 0.6, t), Math.pow(u, 5));
    let off = cup * hw * v * v * 1.6 + twist * x
      + ruf * rim * (Math.sin(fi * rn * 1.5 + ph) + 0.7 * ns(fi, rn * 2.6, 8) + 0.35 * ns(fi, rn * 6, 11))
      + wave * W * smooth(0.15, 0.8, t) * (0.6 * Math.sin(v * 2.6 + t * 3 + P[13]) + 0.4 * Math.sin(v * 4.4 - t * 5 + P[14]))
      + pleat * W * smooth(0.12, 0.55, t) * Math.sin(v * pn * 2 + P[15] + 0.8 * Math.sin(t * 6 + P[12]));
    if (fold) off += fold * hw * (av - 0.5);
    pos[c++] = v * 0.5 + 0.5; pos[c++] = u;
    return [x + skew * hw * t, s.y + Math.sin(s.a) * off, -(s.r - Math.cos(s.a) * off)];
  });
  g.setAttribute('uv', new THREE.BufferAttribute(pos, 2)); return g; // vân trải đều theo bề rộng thật
}

/**
 * Ống dính liền (đài hợp, tràng hợp).
 * prof [[bán kính, cao], …]; edge(θ rad) ∈ 0..1 tạo răng/thuỳ; mod chỉnh từng điểm;
 * from/to (độ) để dựng ống ĐÃ RẠCH DỌC.
 */
export function tube(o) {
  const { prof, edge = () => 1, mod, from = 0, to = 360 } = o, nu = luoi(o.nu ?? 30, 8), nv = luoi(o.nv ?? 60, 24);
  const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  const lut = Array.from({ length: 121 }, (_, i) => c.getPointAt(i / 120));
  const at = (t) => { const x = clamp(t, 0, 1) * 120, i = Math.min(119, Math.floor(x)), k = x - i; return [lerp(lut[i].x, lut[i + 1].x, k), lerp(lut[i].y, lut[i + 1].y, k)]; };
  const g = grid(nu, nv, (u, v) => {
    const th = lerp(from, to, v) * RAD, t = u * edge(th);
    let [r, y] = at(t);
    if (mod) [r, y] = mod(t, th, r, y);
    return [r * Math.sin(th), y, -r * Math.cos(th)];
  });
  return to - from >= 360 ? weldSeam(g, nu, nv) : g;
}

/** Răng đều quanh miệng ống: n răng, sâu d (tỉ lệ chiều dài), nhọn k. */
export const teeth = (n, d, k = 1, start = 0) => (th) => {
  const x = (((th / RAD - start) / (360 / n)) % 1 + 1) % 1;
  return 1 - d * Math.pow(Math.min(1, Math.abs(x < 0.5 ? x : 1 - x) * 2), k);
};

/** Khối tròn xoay đặc (bầu, đế hoa). */
export function lathe(prof, seg = 40) {
  const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  seg = luoi(seg, 10); const n = luoi(Math.max(18, prof.length * 5), 10);
  return weldSeam(grid(n, seg, (u, v) => {
    const p = c.getPointAt(u), th = -v * 2 * Math.PI, r = Math.max(0, p.x); // −v: pháp tuyến hướng ra ngoài
    return [r * Math.sin(th), p.y, -r * Math.cos(th)];
  }), n, seg);
}

const V = (p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));

/** Quét ống dọc đường cong (chỉ nhị, vòi nhuỵ, cuống). rad: số hoặc hàm(t). */
export function sweep(pts, rad, seg = 20, sides = 8) {
  seg = luoi(seg, 4); sides = luoi(sides, 4); const c = new THREE.CatmullRomCurve3(pts.map(V)), fr = c.computeFrenetFrames(seg, false);
  const rf = typeof rad === 'function' ? rad : () => rad;
  const P = Array.from({ length: seg + 1 }, (_, i) => c.getPointAt(i / seg));
  return weldSeam(grid(seg, sides, (u, v) => {
    const i = Math.round(u * seg), a = v * 2 * Math.PI, r = rf(u), n = fr.normals[i], b = fr.binormals[i], p = P[i];
    const cx = Math.cos(a) * r, sx = Math.sin(a) * r;
    return [p.x + n.x * cx + b.x * sx, p.y + n.y * cx + b.y * sx, p.z + n.z * cx + b.z * sx];
  }), seg, sides);
}

/** Khối bầu dục, tuỳ chọn gồ ghề. */
export function blob(rx, ry, rz, at = [0, 0, 0], seg = 14) {
  seg = luoi(seg, 5); const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.75)));
  g.scale(rx, ry, rz); g.translate(at[0], at[1], at[2]);
  return g;
}

/** Bao phấn hai ô, dài L, rộng w, đặt dọc trục Y, tâm ở gốc toạ độ. */
export function antherGeo(L, w) {
  const one = (s) => sweep([[s * w * 0.27, -L / 2, 0], [s * w * 0.31, -L * 0.2, 0], [s * w * 0.31, L * 0.2, 0], [s * w * 0.24, L / 2, 0]],
    (t) => w * 0.27 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(t, 0.02, 0.98))), 0.45), 12, 8);
  return mergeGeometries([one(-1), one(1), blob(w * 0.16, L * 0.4, w * 0.2, [0, 0, w * 0.08], 8)]);
}

/** Bao phấn dài, cong queo, đã mở và dính hạt phấn; gốc ở (0,0,0), mọc theo +Y rồi cong về −Z. */
export function phanCong(L, w, { k = 0.5, lech = 0, hat = 14, seed = 'phan' } = {}) {
  const rnd = rng(seed), at = (t) => [lech * t * t * L, L * (t - k * 0.32 * t * t), -k * L * t * t * 0.8];
  const o = (s) => sweep([0, 0.25, 0.5, 0.75, 1].map((t) => { const p = at(t); return [p[0] + s * w * 0.25, p[1], p[2]]; }), (t) => w * 0.3 * Math.pow(Math.max(0.02, Math.sin(Math.PI * clamp(0.06 + t * 0.9, 0, 1))), 0.4), 12, 7), out = [o(-1), o(1)];
  for (let i = 0; i < hat; i++) { const p = at(rnd()), a = rnd() * 6.283, r = w * (0.13 + 0.09 * rnd()); out.push(blob(r, r, r, [p[0] + Math.cos(a) * w * 0.42, p[1], p[2] + Math.sin(a) * w * 0.26], 5)); }
  return mergeGeometries(out);
}

/** Gộp nhiều hình (bỏ thuộc tính lệch nhau) để vẽ một lần. */
export function merge(list) {
  return mergeGeometries(list.map((g) => {
    const h = g.index ? g : g.toNonIndexed();
    for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k);
    return h;
  }));
}

/** Đặt một hình đã dựng ở θ=0 vào đúng góc θ (độ), bán kính r, cao y. */
export function placed(g, th = 0, r = 0, y = 0, scale = 1) {
  const h = g.clone(); if (scale !== 1) h.scale(scale, scale, scale);
  h.translate(0, y, -r); h.rotateY(-th * RAD);
  return h;
}

/** Lông phủ: rải n sợi ngắn theo pháp tuyến mặt. */
export function fuzz(geo, n, len, color, seed = 'fuzz', filter) {
  const p = geo.attributes.position, m = geo.attributes.normal, rnd = rng(seed), out = [];
  for (let i = 0, guard = 0; i < n && guard < n * 8; guard++) {
    const k = Math.floor(rnd() * p.count), x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    if (filter && !filter(x, y, z)) continue;
    const j = () => (rnd() - 0.5) * 0.7, l = len * (0.6 + rnd() * 0.7);
    out.push(x, y, z, x + (m.getX(k) + j()) * l, y + (m.getY(k) + j()) * l, z + (m.getZ(k) + j()) * l);
    i++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  const line = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 }));
  line.raycast = () => {};
  return line;
}

// ── Chất liệu và vân ──────────────────────────────────────────────────────
let texCache = new Map(), khoVan = null, VAN = 1;
/** Vân nhỏ, bỏ vân nổi: dùng khi dựng cả vườn (chỉ lấy màu). Kho vân tách riêng, không lẫn với mẫu xem gần. */
export function vanNhe(bat) { if (bat === (VAN < 1)) return; const k = khoVan || new Map(); khoVan = texCache; texCache = k; VAN = bat ? 0.0625 : 1; }
/** Bỏ vân của mẫu cũ (gọi trước khi dựng mẫu mới) để máy yếu không đầy bộ nhớ. */
export function clearTex() { texCache.forEach((t) => { t.map?.dispose(); t.normal?.dispose(); t.bump?.dispose(); }); texCache.clear(); }
const canvas = (S) => { const c = document.createElement('canvas'); c.width = c.height = S * VAN; if (VAN < 1) c.getContext('2d', { willReadFrequently: true }).scale(VAN, VAN); return c; };

/** Ảnh độ cao xám → normal map (có làm mượt nhẹ để không lộ bậc 8 bit). */
function toNormal(c, k = 3) {
  if (VAN < 1) return null;
  const S = c.width, x = c.getContext('2d'), im = x.getImageData(0, 0, S, S), d = im.data, h = new Float32Array(S * S), f = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
  const at = (a, X, Y) => a[((Y + S) % S) * S + ((X + S) % S)];
  for (let Y = 0, i = 0; Y < S; Y++) for (let X = 0; X < S; X++, i++) f[i] = (4 * h[i] + 2 * (at(h, X - 1, Y) + at(h, X + 1, Y) + at(h, X, Y - 1) + at(h, X, Y + 1)) + at(h, X - 1, Y - 1) + at(h, X + 1, Y - 1) + at(h, X - 1, Y + 1) + at(h, X + 1, Y + 1)) / 16;
  for (let Y = 0, i = 0; Y < S; Y++) for (let X = 0; X < S; X++, i++) {
    const dx = (at(f, X + 1, Y) - at(f, X - 1, Y)) * k, dy = (at(f, X, Y + 1) - at(f, X, Y - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), j = i * 4;
    d[j] = (-dx * l * 0.5 + 0.5) * 255; d[j + 1] = (dy * l * 0.5 + 0.5) * 255; d[j + 2] = (l * 0.5 + 0.5) * 255; d[j + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const rgba = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; } const h = parseInt(c.slice(1), 16); return [h >> 16, (h >> 8) & 255, h & 255, 1]; };

/**
 * Vân cánh hoa vẽ bằng canvas: chuyển màu từ gốc (t=0) tới ngọn (t=1); gân toả
 * quạt từ gốc rồi phân nhánh, mảnh dần; sợi biểu bì chạy theo hướng gân; vệt/đốm.
 * halo {from,to,color}: quầng màu loang theo gân ở gốc. Trả {map, normal}.
 */
export function petalTex(o) {
  const key = JSON.stringify(o); if (texCache.has(key)) return texCache.get(key);
  const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key);
  const g = x.createLinearGradient(0, S, 0, 0); o.stops.forEach(([t, c]) => g.addColorStop(t, c));
  x.fillStyle = g; x.fillRect(0, 0, S, S); z.fillStyle = '#808080'; z.fillRect(0, 0, S, S);
  x.lineCap = z.lineCap = 'round';
  const X = (f) => S * (0.5 + f * 0.5), Y = (t) => S * (1 - t), sp0 = o.parallel ? 0.95 : o.spread ?? 0.8;
  // mảng đậm nhạt loang, kéo dài theo chiều cánh
  for (let i = 0; i < 70; i++) {
    const px = rnd() * S, py = rnd() * S, r = 40 + rnd() * 130, up = rnd() > 0.5, q = x.createRadialGradient(0, 0, 0, 0, 0, r);
    q.addColorStop(0, up ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)'); q.addColorStop(1, up ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
    x.save(); x.translate(px, py); x.scale(0.45, 1.5); x.fillStyle = q; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore();
  }
  // một đường chạy từ gốc lên: f lệch dần, càng lên càng xoè
  const path = (f, t, df, end, wob) => { const p = [[f, t]]; while (t < end && Math.abs(f) < 1.03) { t += 0.025; f += df * 0.025; df = df * 0.95 + (rnd() - 0.5) * wob; p.push([f, t]); } return p; };
  const draw = (c, p, col, al, w0, w1, a1 = 1) => { for (let i = 1; i < p.length; i++) { const k = i / p.length; c.strokeStyle = `rgba(${col},${(al * lerp(1, a1, k)).toFixed(3)})`; c.lineWidth = lerp(w0, w1, k); c.beginPath(); c.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); c.lineTo(X(p[i][0]), Y(p[i][1])); c.stroke(); } };
  // sợi biểu bì mảnh: tạo nếp lụa dọc cánh
  for (let i = 0; i < 420; i++) {
    const f = rnd() * 2 - 1, t0 = rnd() * 0.8 - 0.1, p = path(f * (sp0 + (1 - sp0) * Math.max(0, t0)), t0, f * (1 - sp0) * 1.2, t0 + 0.2 + rnd() * 0.5, 0.012), up = rnd() > 0.5, w = 0.8 + rnd() * 2.6;
    draw(x, p, up ? '255,255,255' : '0,0,0', up ? 0.035 : 0.05, w, w * 0.6, 0.2); draw(z, p, up ? '255,255,255' : '0,0,0', 0.10 + rnd() * 0.12, w * 1.3, w, 0.3);
  }
  if (o.crepe) for (let i = 0; i < 9000; i++) { // da cánh nhăn như giấy lụa: nét ngắn chéo hai chiều
    const px = rnd() * S, py = rnd() * S, l = 8 + rnd() * 22, k = (px / S - 0.5) * 0.9 + (rnd() > 0.5 ? 0.38 : -0.38) + (rnd() - 0.5) * 0.3, up = rnd() > 0.5;
    for (const [c, al] of [[z, 0.17 * o.crepe], [x, 0.045 * o.crepe]]) { c.strokeStyle = `rgba(${up ? '255,255,255' : '0,0,0'},${al})`; c.lineWidth = 1.2 + rnd() * 1.8; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(k) * l, py - Math.cos(k) * l); c.stroke(); }
  }
  for (const h of [o.halo || []].flat()) { const [r, gg, bl, al] = rgba(h.color), n = 70; for (let i = 0; i < n; i++) { const f = (i / (n - 1) * 2 - 1) * sp0 + (rnd() - 0.5) * 0.05, t0 = h.from + rnd() * 0.04; draw(x, path(f, t0, f * 0.3, t0 + (h.to - h.from) * (0.45 + 0.55 * rnd()) * (1 - 0.3 * Math.abs(f)), 0.03), `${r},${gg},${bl}`, al, h.w ?? 14, 3, 0); } }
  const n = o.veins ?? 9, [vr, vg, vb, va] = rgba(o.vein ?? 'rgba(90,0,30,0.25)'), col = `${vr},${vg},${vb}`, light = vr + vg + vb > 450, fade = o.fade ?? 0.35;
  const vein = (f, t, df, w, lv) => {
    const p = path(f, t, df, lv ? Math.min(1, t + 0.25 + rnd() * 0.45) : 0.9 + rnd() * 0.08, 0.02), k0 = [1, 0.75, 0.5, 0.4][lv];
    draw(x, p, col, va * 0.5 * k0, w * 3, w * 1.4, fade * 0.5); draw(x, p, col, Math.min(1, va * 1.5 * k0), w, Math.max(0.7, w * 0.35), fade);
    draw(z, p, light ? '0,0,0' : '255,255,255', 0.3, w * 2.4, w); draw(z, p, light ? '0,0,0' : '255,255,255', 0.3, w * 1.1, w * 0.5);
    if (lv < 2 && !o.parallel) { let d = rnd() > 0.5 ? 1 : -1; for (let i = 9 + Math.floor(rnd() * 5); i < p.length - 3; i += 6 + Math.floor(rnd() * 7)) { vein(p[i][0], p[i][1], d * (0.22 + rnd() * 0.22) + p[i][0] * 0.1, w * lerp(0.62, 0.42, i / p.length), lv + 1); d = -d; } }
  };
  if (n) for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) * 2 - 1 : 0, c = 1 - Math.abs(f); vein(f * sp0 + (o.parallel ? 0 : (rnd() - 0.5) * 0.06), o.parallel ? 0 : 0.02, f * (1 - sp0) * 1.6, o.parallel ? (c > 0.97 ? 4 : 1.7) : (2.2 + 1.8 * c) * (o.vw ?? 1), 0); }
  if (o.streaks) for (let i = 0; i < o.streaks.n; i++) { // vệt màu: nhiều nét chồng nhau, mép nhoè, loang ở ngọn
    const f = i / (o.streaks.n - 1) * 2 - 1, r = o.streaks.r ?? 0.42, w = (o.streaks.w ?? 9) * 2, [sr, sg, sb, sa] = rgba(o.streaks.color);
    for (let k = 0; k < 9; k++) { const j = () => (rnd() - 0.5) * w * 0.9; const p0 = [S / 2 + f * 90, S * 0.94], p1 = [S / 2 + f * S * r * 0.6 + j(), S * 0.6], p2 = [S / 2 + f * S * r + j(), S * ((o.streaks.top ?? 0.2) + rnd() * 0.16) + Math.abs(f) * 170], W0 = w * (0.2 + rnd() * 0.55); draw(x, Array.from({ length: 19 }, (_, q) => { const t = q / 18, m = [0, 1].map((h) => (1 - t) ** 2 * p0[h] + 2 * t * (1 - t) * p1[h] + t * t * p2[h]); return [(m[0] / S - 0.5) * 2, 1 - m[1] / S]; }), `${sr},${sg},${sb}`, sa * 0.42, W0, W0 * 0.35, 0.05); }
  }
  if (o.spots) for (let i = 0; i < o.spots.n; i++) {
    const t = lerp(o.spots.from, o.spots.to, rnd()), px = S * (0.12 + rnd() * 0.76), py = Y(t), r = (o.spots.r ?? 3) * 2 * (0.4 + rnd());
    const q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, o.spots.color); q.addColorStop(0.6, o.spots.color); q.addColorStop(1, `rgba(${rgba(o.spots.color).slice(0, 3)},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r);
    if (o.spots.bump) { z.fillStyle = 'rgba(0,0,0,0.4)'; z.beginPath(); z.arc(px, py, r, 0, 7); z.fill(); }
  }
  const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const res = { map, normal: toNormal(b, 2.6) }; texCache.set(key, res); return res;
}

/** Hạt li ti cho bao phấn, núm nhuỵ, mặt cắt mô: chỉ là normal map lặp lại. */
function grainTex() {
  if (VAN < 1) return null;
  if (texCache.has('hat')) return texCache.get('hat').normal;
  const S = 256, c = canvas(S), z = c.getContext('2d', { willReadFrequently: true }), rnd = rng('hat'); z.fillStyle = '#505050'; z.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const px = rnd() * S, py = rnd() * S, r = 3 + rnd() * 6; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (px + dx < -r || px + dx > S + r || py + dy < -r || py + dy > S + r) continue; const q = z.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r); q.addColorStop(0, 'rgba(255,255,255,0.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); z.fillStyle = q; z.beginPath(); z.arc(px + dx, py + dy, r, 0, 7); z.fill(); } }
  const t = toNormal(c, 3); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); texCache.set('hat', { normal: t }); return t;
}

/**
 * Mô thực vật mỏng: ánh sáng quấn quanh mép và XUYÊN QUA phiến (mặt khuất nắng
 * vẫn sáng màu cánh, đậm hơn). trans 0..1 là độ mỏng.
 */
const CHUNK = 'uniform float uTrans;\n' + THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  /reflectedLight\.indirectDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);/,
  // chỗ khuất: ánh sáng tán qua mô mỏng nên bóng mang màu của cánh, không xám
  'reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * ( 1.0 + 0.55 * uTrans );').replace(
  /reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);/,
  `float nl = dot( geometryNormal, directLight.direction );
	vec3 qua = pow( material.diffuseColor, vec3( 1.3 ) ) * 1.15;
	reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * ( material.diffuseColor * mix( dotNL, saturate( ( nl + 0.3 ) / 1.3 ), uTrans ) + qua * uTrans * 0.75 * saturate( - nl ) );`);
export class TissueMaterial extends THREE.MeshPhysicalMaterial {
  constructor(p = {}) {
    const { trans = 0.4, lung = 0, ...q } = p; super(q); this.trans = trans; this.lung = lung;
    this.onBeforeCompile = (s) => { s.uniforms.uTrans = { value: this.trans }; s.uniforms.uLung = { value: this.lung };
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', CHUNK + '\nuniform float uLung;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n\tif ( ! gl_FrontFacing ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.52, 0.30 ), uLung ); // mặt dưới lá nhạt hơn'); };
    this.customProgramCacheKey = () => 'mo-thuc-vat';
  }
  copy(m) { super.copy(m); this.trans = m.trans; this.lung = m.lung; return this; }
}

/** Chất liệu mô thực vật. glow giữ nghĩa cũ (mức sáng tự thân) và cũng quyết định độ mỏng. */
export function tissue(o = {}) {
  const t = o.tex ? petalTex(o.tex) : null, glow = o.glow ?? 0.1, rough = o.rough ?? 0.58, nm = t ? t.normal : grainTex(), k = t ? (o.bump ?? 1.2) * 0.5 : o.bump ?? (rough >= 0.8 ? 1.0 : 0.07);
  const m = new TissueMaterial({
    color: o.color ?? 0xffffff, map: t ? t.map : null, normalMap: nm, normalScale: new THREE.Vector2(k, k),
    roughness: rough, metalness: 0, side: o.side ?? THREE.DoubleSide, trans: o.trans ?? clamp(glow * 3.6, 0.1, 0.8),
    sheen: (o.sheen ?? 0.35) * 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff),
    clearcoat: o.coat ?? 0, clearcoatRoughness: 0.3,
    transparent: !!o.opacity, opacity: o.opacity ?? 1, envMapIntensity: 0.52,
  });
  if (t) { m.emissiveMap = t.map; m.emissive.set(0xffffff); } else m.emissive.set(o.color ?? 0xffffff);
  m.emissiveIntensity = glow * 0.3;
  return m;
}

export function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
}

/** Phiến hai mặt khác màu (vd bách hợp trắng trong, tím ngoài). */
export function twoSided(geo, inner, outer) {
  // mặt trước của lưới petal() quay vào trục hoa → là mặt trong
  const a = tissue({ ...inner, side: THREE.FrontSide }), b = tissue({ ...outer, side: THREE.BackSide });
  const g = new THREE.Group(); g.add(mesh(geo, a), mesh(geo, b)); g.children[1].castShadow = false; return g;
}

/** Nhị: chỉ nhị cong theo ang, bao phấn ở đầu. pose: độ nghiêng thêm của bao phấn. */
export function stamen(o) {
  const { L, ang = 10, r = 0.03, aL = 0.3, aW = 0.12, pose = 0, dy = 0.4, flat = 1 } = o;
  const sp = spine(L, ang), pts = Array.from({ length: 7 }, (_, i) => { const p = sp(i / 6); return [0, p.y, -p.r]; });
  const fil = sweep(pts, (t) => r * (1.25 - 0.5 * t), 16, 8); if (flat !== 1) fil.scale(flat, 1, 1);
  const an = o.geo ? o.geo.clone() : antherGeo(aL, aW), end = sp(1), a = end.a + pose * RAD;
  an.translate(0, aL * dy, 0); an.rotateX(-a); an.translate(0, end.y, -end.r);
  return { fil, an, end };
}

// ── Mặt cắt dọc (mặt phẳng giữa x = 0) ────────────────────────────────────
/** Mặt cắt đặc: outer [[u,y]…] kín; u>0 là phía SAU. holes tương tự. */
export function cutFace(outer, holes, mat, x = 0) {
  const s = new THREE.Shape(outer.map(([u, y]) => new THREE.Vector2(u, y)));
  (holes || []).forEach((h) => s.holes.push(new THREE.Path(h.map(([u, y]) => new THREE.Vector2(u, y)))));
  const g = new THREE.ShapeGeometry(s); g.rotateY(Math.PI / 2); g.translate(x, 0, 0);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
/** Biên khép kín từ nửa profile [[r,y]…] (đối xứng hai bên). */
export const mirror = (prof) => {
  const c = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getPoints(40).map((p) => [Math.max(0, p.x), p.y]);
  return [...c, ...c.slice().reverse().map(([r, y]) => [-r, y])];
};
export const oval = (cu, cy, ru, ry, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [cu + Math.cos(a) * ru, cy + Math.sin(a) * ry]; });

/** Lá: phiến có gân lông chim + mạng gân nhỏ, thịt lá phồng giữa các gân. */
export function leafTex(base, vein = 'rgba(225,245,190,0.55)', n = 9, goc = 0) { // goc: số đôi gân lớn cùng toả từ gốc lá
  const key = 'leaf' + base + vein + n + (goc ? 'g' + goc : ''); if (texCache.has(key)) return texCache.get(key);
  const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), [r, g, bl, al] = rgba(vein), col = `${r},${g},${bl}`;
  x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#707070'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
  const dab = (c, px, py, R, k0, k1) => { const q = c.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, k0); q.addColorStop(1, k1); c.fillStyle = q; c.fillRect(px - R, py - R, 2 * R, 2 * R); };
  for (let i = 0; i < 260; i++) { const up = rnd() > 0.5; dab(x, rnd() * S, rnd() * S, 20 + rnd() * 90, up ? 'rgba(235,255,160,0.055)' : 'rgba(0,35,10,0.10)', up ? 'rgba(235,255,160,0)' : 'rgba(0,35,10,0)'); }
  for (let i = 0; i < 1500; i++) dab(z, rnd() * S, rnd() * S, 10 + rnd() * 22, 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0)');
  const seg = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const t = i / p.length, w = lerp(w0, w1, t); for (const [c, st, m] of [[x, `rgba(${col},${al * 0.35 * k})`, 2.6], [x, `rgba(${col},${Math.min(1, al * 1.3 * k)})`, 1], [z, `rgba(0,0,0,${0.35 * k})`, 3.4], [z, `rgba(0,0,0,${0.4 * k})`, 1.4]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); } } };
  const curve = (x0, y0, x1, y1, bow, N = 14) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [lerp(x0, x1, t) + (rnd() - 0.5) * 3, lerp(y0, y1, t) - Math.sin(Math.PI * t) * bow * 0.2 + bow * (t - t * t) + (rnd() - 0.5) * 3]; });
  for (let i = 0; i < n; i++) for (const d of [-1, 1]) {
    const y0 = S * ((goc ? 0.68 : 0.97) - i * (goc ? 0.6 : 0.88) / n) - (d > 0 ? S * 0.03 : 0), y1 = y0 - S * 0.21, p = curve(S / 2, y0, S / 2 + d * S * 0.5, y1, S * 0.07); seg(p, 5, 1.6, 1);
    for (let k = 1; k < 9; k++) { const q = p[Math.min(14, 1 + Math.round(k * 1.5))], h = S * 0.88 / n; seg(curve(q[0], q[1], q[0] + d * (10 + rnd() * 26), q[1] - h * (0.7 + rnd() * 0.35), 10, 5), 1.8, 1, 0.42); }
  }
  for (let i = 0; i < goc; i++) for (const d of [-1, 1]) seg(curve(S / 2 + d * 3, S * 0.985, S / 2 + d * S * [0.47, 0.49][i], S * [0.56, 0.8][i], S * 0.12), 7 - 2 * i, 1.8, 1);
  seg(curve(S / 2, S, S / 2, 4, 0, 24), 11, 3, 1);
  const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const res = { map, normal: toNormal(b, 3) }; texCache.set(key, res); return res;
}
/** Lá sen (toạ độ cực: ngang = vòng quanh, dọc = tâm ra mép): gân toả từ rốn lá, chia đôi gần mép. */
export function laSenMat(n = 21) {
  const key = 'lasen' + n; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key);
    const g = x.createLinearGradient(0, S, 0, 0); [[0, '#c3d6a4'], [0.035, '#9fc18c'], [0.09, '#47794a'], [0.55, '#376a42'], [0.95, '#3f7544'], [0.99, '#64904a'], [1, '#9a9054']].forEach(([t, c]) => g.addColorStop(t, c));
    x.fillStyle = g; x.fillRect(0, 0, S, S); z.fillStyle = '#808080'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
    for (let i = 0; i < 240; i++) { const px = rnd() * S, py = rnd() * S, r = 30 + rnd() * 110, up = rnd() > 0.45, q = x.createRadialGradient(px, py, 0, px, py, r), c = up ? '190,232,214' : '10,50,30'; q.addColorStop(0, `rgba(${c},0.09)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); } // lớp phấn sáp loang
    const nhanh = (px, t0, dx, t1, w0, w1, k) => { const N = 16; for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, X = (q) => px + dx * q ** 1.3 + Math.sin(q * 7 + px) * 2, Y = (q) => S * (1 - lerp(t0, t1, q)), w = lerp(w0, w1, u); for (const o of [-S, 0, S]) for (const [c, st, m] of [[x, `rgba(150,192,130,${0.07 * k})`, 3], [x, `rgba(172,208,146,${0.34 * k})`, 1], [z, `rgba(0,0,0,${0.3 * k})`, 3.6], [z, `rgba(0,0,0,${0.4 * k})`, 1.4]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(u) + o, Y(u)); c.lineTo(X(v) + o, Y(v)); c.stroke(); } } };
    const B = S / n; for (let i = 0; i < n; i++) { const px = (i + 0.5) * B, m = 0.56 + rnd() * 0.14; nhanh(px, 0.03, 0, m, 4, 2.2, 1); [-1, 1].forEach((d) => { const e = m + 0.17 + rnd() * 0.06; nhanh(px, m, d * B * 0.2, e, 2, 1.4, 0.7); [-1, 1].forEach((h) => nhanh(px + d * B * 0.2, e, h * B * 0.11, 1, 1.3, 0.8, 0.5)); });
      for (let j = 0; j < 9; j++) { const t = 0.16 + j * 0.085 + rnd() * 0.04, d = j % 2 ? 1 : -1; nhanh(px, t, d * B * (0.42 + rnd() * 0.1), t + 0.07 + rnd() * 0.05, 1.5, 0.9, 0.42); } }
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key);
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.66, side: THREE.DoubleSide, trans: 0.55, lung: 0.5, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xa8dccb), emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.05, envMapIntensity: 0.75 });
}
/** Đường mép nửa phải của lá hình trứng gốc tim, đi từ chỗ đính cuống tới ngọn: [ngang / nửa rộng, dọc / dài]. */
const MEP_TIM = [[0, 0], [0.16, -0.075], [0.42, -0.095], [0.72, -0.03], [0.93, 0.1], [1, 0.25], [0.955, 0.41], [0.8, 0.57], [0.56, 0.725], [0.3, 0.855], [0.12, 0.94], [0, 1]];
/** Lá hình trứng rộng, gốc tim, mép răng cưa, một phiến liền (dâu tằm). Dựng phẳng như thuyLa để uốn bằng uon. */
export function laTrungTim(L, W, { rang = 21, sau = 0.025, lech = 0.07, gon = 0.02, ph = 0 } = {}) {
  const Z = [0, 0.3, 0.55, 0.76], nz = CT < 0.3 ? 2 : 4, N = rang * nz, M = luoi(9, 4), P = new THREE.CatmullRomCurve3(MEP_TIM.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), pos = [], uv = [], idx = [];
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 1 - lech, goc = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const z = i === N ? 0 : nz === 4 ? Z[i % 4] : [0, 0.74][i % 2], t = i === N ? 1 : (Math.floor(i / nz) + z) / rang, p = P.getPoint(t), tg = P.getTangent(t), nx = -tg.y, ny = tg.x, r = sau * Math.min(1, z / 0.74) ** 0.85 * smooth(0.06, 0.2, t) * (1 - 0.55 * smooth(0.8, 1, t));
      const X = (p.x * W / 2 - nx * r * L * (nx < 0 ? 1 : -1) * 1) * k, Y = p.y * L * (s < 0 && p.y < 0 ? 1.25 : 1) + Math.abs(ny) * r * L * 0.4 + r * L * 0.5, m = Math.max(0, Y - 0.62 * X); // răng chĩa về phía ngọn; hàng lưới chạy theo hướng gân bên
      for (let j = 0; j <= M; j++) { const q = j / M, x = s * X * q, y = lerp(m, Y, q); pos.push(x, 0.05 * W * Math.sin(q * Math.PI) * 0.5 + gon * W * q * q * Math.sin(t * 9 + ph + s), -y); uv.push(x / (W * 1.12) + 0.5, (y / L + 0.14) / 1.16); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = goc + i * (M + 1) + j, b = a + M + 1; if (s > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Vân lá dâu tằm vẽ đúng toạ độ của laTrungTim: ba gân toả từ gốc, gân bên chạy tới răng, mạng gân nhỏ; gân vàng nhạt nổi rõ. */
export function laDauMat(base = '#3f7430', opt = {}) {
  const key = 'ladau' + base; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), X = (u) => (u / 2 / 1.12 + 0.5) * S, Y = (v) => (1 - (v + 0.14) / 1.16) * S; // u: ngang / nửa rộng, v: dọc / dài
    x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#8a8a8a'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 90, up = rnd() > 0.5, q = x.createRadialGradient(px, py, 0, px, py, r), c = up ? '214,240,130' : '0,34,10'; q.addColorStop(0, `rgba(${c},0.07)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const net = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const w = lerp(w0, w1, i / p.length); for (const [c, st, m] of [[x, `rgba(20,52,14,${0.2 * k})`, 3.2], [x, `rgba(206,222,138,${0.85 * k})`, 1], [z, `rgba(0,0,0,${0.3 * k})`, 5], [z, `rgba(0,0,0,${0.3 * k})`, 2]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); c.lineTo(X(p[i][0]), Y(p[i][1])); c.stroke(); } } };
    const duong = (u0, v0, u1, v1, bow, N = 12) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [lerp(u0, u1, t) + bow * t * (1 - t), lerp(v0, v1, t) - Math.abs(bow) * 0.5 * t * (1 - t)]; });
    for (const s of [-1, 1]) {
      const G = [[0, 0, 0.94, 0.45, 9], [0, 0, 0.8, 0.02, 4.5], ...[0.2, 0.33, 0.46, 0.58, 0.69, 0.79, 0.88].map((v, i) => [0, v + (s > 0 ? 0.02 : 0), [0.86, 0.7, 0.54, 0.4, 0.29, 0.19, 0.1][i], v + [0.36, 0.33, 0.29, 0.25, 0.2, 0.155, 0.1][i], 6 - i * 0.6])];
      G.forEach(([u0, v0, u1, v1, w], g) => {
        const p = duong(u0, v0, s * u1, v1, s * 0.16); net(p, w, 1.4, 1);
        const nh = g === 0 ? 6 : g === 1 ? 3 : 2; for (let j = 1; j <= nh; j++) { const q = p[Math.round((0.18 + 0.72 * j / nh) * 11)]; net(duong(q[0], q[1], q[0] + s * (g === 0 ? 0.42 - 0.04 * j : 0.17), q[1] - (g === 0 ? 0.03 - 0.035 * j : -0.075), s * 0.06, 6), 2.6, 1, 0.7); } // nhánh phía ngoài chạy ra răng cưa
        for (let j = 1; j < 11; j++) { const q = p[j]; net(duong(q[0], q[1], q[0] + s * 0.015, q[1] + (0.1 - 0.004 * j) * (0.8 + rnd() * 0.4), s * 0.05, 5), 1.3, 0.8, 0.34); }
      });
    }
    for (let i = 0; i < 900; i++) { const u = rnd() * 2 - 1, v = rnd() * 1.1 - 0.1, th = rnd() * 6.28, r = 0.02 + rnd() * 0.02; net([[u, v], [u + Math.cos(th) * r * 1.3, v + Math.sin(th) * r]], 0.9, 0.9, 0.16); }
    net(duong(0, -0.02, 0, 0.995, 0.012, 24), 12, 2.4, 1);
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key), k = opt.bump ?? 0.9;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(k, k), color: opt.color ?? 0xb4d49a, roughness: opt.rough ?? 0.42, side: THREE.DoubleSide, trans: 0.3, lung: 0.3, clearcoat: opt.coat ?? 0.35, clearcoatRoughness: 0.35, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.02, envMapIntensity: 0.8 });
}
// Lá cà phê: bầu dục, đầu có mũi nhọn dài, mép lượn sóng, phiến phồng giữa các gân
const duongMep = (l) => new THREE.CatmullRomCurve3(l.map(([v, w]) => new THREE.Vector3(v, w, 0)));
const CF = { rong: duongMep([[0, 0.03], [0.1, 0.36], [0.26, 0.82], [0.44, 1], [0.62, 0.88], [0.78, 0.53], [0.88, 0.22], [0.94, 0.09], [1, 0]]), gan: 9 };
// Lá chét nhân sâm: bầu dục, rộng nhất quá nửa, gốc hình nêm, đầu có mũi nhọn, răng cưa nhỏ đều
const SAM = { rong: duongMep([[0, 0.03], [0.1, 0.25], [0.28, 0.7], [0.5, 1], [0.66, 0.93], [0.8, 0.56], [0.89, 0.24], [0.95, 0.09], [1, 0]]), gan: 8, rang: 0.045, dam: 1.6 };
const ganLa = (u, v, n) => (v - 0.02 - 0.17 * Math.pow(Math.abs(u), 1.25)) * n / 0.86;
// Lá gừng: dải hẹp, rộng nhất ở một phần ba dưới, thon dài về ngọn; gân bên mảnh, dày
const GUNG = { rong: duongMep([[0, 0.3], [0.05, 0.62], [0.16, 0.92], [0.32, 1], [0.52, 0.86], [0.72, 0.56], [0.88, 0.24], [0.96, 0.08], [1, 0]]), gan: 16, dam: 0.4 };
export const laGung = (L, W, o) => phienLa(GUNG, L, W, { gon: 0.05, phong: 0.012, ...o }), laGungMat = (base = '#3f7a2e', opt) => phienLaMat('gung', GUNG, base, { rough: 0.5, coat: 0.18, bump: 0.45, glow: 0.12, ...opt });
// Lá bạc hà: hình trứng rộng, gốc tròn, đầu hơi nhọn, răng cưa thưa; gân bên ít mà lõm sâu nên phiến phồng giữa các gân
const BACHA = { rong: duongMep([[0, 0.1], [0.05, 0.4], [0.16, 0.78], [0.36, 1], [0.56, 0.93], [0.75, 0.64], [0.9, 0.28], [0.97, 0.08], [1, 0]]), gan: 6, rang: 0.055, buoc: 44, dam: 1.7 };
export const laBacHa = (L, W, o) => phienLa(BACHA, L, W, { gon: 0.02, phong: 0.05, ...o }), laBacHaMat = (base = '#4a8f34', opt) => phienLaMat('bacha', BACHA, base, { rough: 0.62, coat: 0.06, bump: 1.25, glow: 0.13, ...opt });
// Lá gốc cải canh: cuống dài có vài thuỳ nhỏ, thuỳ đầu to tròn, mép lượn răng thưa. Lá thân: bầu dục ngược rồi hẹp dần thành mũi mác
const CAIG = { rong: duongMep([[0, 0.07], [0.12, 0.06], [0.17, 0.2], [0.205, 0.22], [0.235, 0.09], [0.28, 0.12], [0.32, 0.36], [0.365, 0.4], [0.4, 0.2], [0.45, 0.36], [0.54, 0.84], [0.66, 1], [0.79, 0.93], [0.9, 0.62], [0.97, 0.26], [1, 0]]), gan: 8, rang: 0.07, dam: 1.5, lech: 0.12, buoc: 60 };
const CAIT = { rong: duongMep([[0, 0.08], [0.12, 0.14], [0.3, 0.55], [0.55, 1], [0.74, 0.86], [0.9, 0.42], [1, 0]]), gan: 8, rang: 0.05, dam: 1.2 };
const CAIN = { rong: duongMep([[0, 0.12], [0.1, 0.3], [0.3, 0.85], [0.48, 1], [0.7, 0.7], [0.88, 0.28], [1, 0]]), gan: 9, dam: 0.8 };
export const laCai = (k, L, W, o) => phienLa({ g: CAIG, t: CAIT, n: CAIN }[k], L, W, { gon: 0.03, phong: 0.02, ...o }), laCaiMat = (k, base, opt) => phienLaMat('cai' + k, { g: CAIG, t: CAIT, n: CAIN }[k], base, { rough: 0.68, coat: 0.05, bump: 0.8, glow: 0.14, ...opt });
export const laCaPhe = (L, W, o) => phienLa(CF, L, W, o), laSam = (L, W, o) => phienLa(SAM, L, W, { gon: 0.022, phong: 0.03, ...o });
function phienLa(K, L, W, { gon = 0.045, phong = 0.022, ph = 0 } = {}) {
  const n = luoi(K.buoc ?? (K.rang ? 72 : 48), 7), rg = CT < 0.3 ? 0 : K.rang ?? 0, m = luoi(8, 2), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const c = K.rong.getPoint(i / n), v = c.x, w = Math.max(0, c.y) * (i % 2 ? 1 : 1 - rg); for (let j = -m; j <= m; j++) { const u = j / m, a = Math.abs(u), lc = K.lech ? 1 + K.lech * Math.sin(v * 17 + ph + (u > 0 ? 0 : 2.4)) * Math.min(1, v * 4) : 1, h = CT < 0.3 ? 0 : phong * Math.abs(Math.sin(Math.PI * ganLa(u, v, K.gan))) * a * (1 - a * a) * 2.2; pos.push(u * w * lc * W / 2, W * (0.13 * a * w + h + gon * a * a * w * (Math.sin(v * 21 + ph + (u > 0 ? 0 : 2.1)) + 0.4 * Math.sin(v * 37 + ph * 2))), -v * L); uv.push(u * w / 2 / 1.08 + 0.5, (v + 0.04) / 1.06); } }
  const k = 2 * m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * m; j++) { const a = i * k + j; idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const laCaPheMat = (base = '#26562a', opt) => phienLaMat('cf', CF, base, opt), laSamMat = (base = '#32662f', opt) => phienLaMat('sam', SAM, base, { rough: 0.6, coat: 0.08, bump: 0.95, glow: 0.2, ...opt });
function phienLaMat(ten, K, base, opt = {}) {
  const key = 'phien' + ten + base; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), X = (u) => (u / 2 / 1.08 + 0.5) * S, Y = (v) => (1 - (v + 0.04) / 1.06) * S;
    x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#8a8a8a'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
    for (let i = 0; i < 220; i++) { const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 90, q = x.createRadialGradient(px, py, 0, px, py, r), c = rnd() > 0.5 ? '150,190,90' : '0,24,10'; q.addColorStop(0, `rgba(${c},0.06)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const net = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const w = lerp(w0, w1, i / p.length); for (const [c, st, m] of [[x, `rgba(6,30,10,${0.2 * k})`, 3.6], [x, `rgba(160,190,105,${0.62 * k})`, 1], [z, `rgba(0,0,0,${0.2 * k})`, 6], [z, `rgba(0,0,0,${0.3 * k})`, 2]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); c.lineTo(X(p[i][0]), Y(p[i][1])); c.stroke(); } } };
    for (const s of [-1, 1]) for (let g = 0; g < K.gan; g++) { const p = [], v0 = 0.02 + g * 0.86 / K.gan + 0.03; for (let i = 0; i <= 16; i++) { const u = i / 16 * 0.93, v = v0 + 0.17 * Math.pow(u, 1.25) + (u > 0.75 ? (u - 0.75) * 0.22 : 0); p.push([s * u * K.rong.getPoint(Math.min(1, v)).y, v]); } net(p, (4.6 - 0.25 * g) * (K.dam ?? 1), 0.9 * (K.dam ?? 1), 0.85); }
    for (let i = 0; i < 900; i++) { const u = rnd() * 2 - 1, v = rnd(), th = rnd() * 6.28, r = 0.012 + rnd() * 0.02; net([[u, v], [u + Math.cos(th) * r * 1.6, v + Math.sin(th) * r]], 0.8, 0.8, 0.12); }
    net([[0, -0.03], [0.003, 0.5], [0, 0.99]], 10, 2, 1);
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key), k = opt.bump ?? 0.7;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(k, k), color: opt.color ?? 0xffffff, roughness: opt.rough ?? 0.42, side: THREE.DoubleSide, trans: 0.22, lung: 0.4, clearcoat: opt.coat ?? 0.3, clearcoatRoughness: 0.32, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: opt.glow ?? 0.05, envMapIntensity: 0.65 });
}
// Lá bán hạ nam: ba thuỳ dính nhau ở gốc, hai thuỳ bên có tai tròn kéo ngược xuống quá chỗ đính cuống. Đơn vị cm; cuống đính ở (0,0), thuỳ giữa chỉ về +y.
const _cong = (l) => new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(l.length * 5).map((p) => [p.x, p.y]);
const _doi = (l) => l.map(([x, y]) => [-x, y]);
const BH_GIUA = (() => { const p = _cong([[0, -0.05], [1.25, 1.1], [2.3, 3], [3.35, 4.5], [4.15, 6.4], [3.85, 8.5], [2.55, 10.7], [0.95, 12.3], [0, 13.8]]); return [...p, ..._doi(p).reverse().slice(1, -1)]; })();
const BH_BEN = [..._cong([[0, 0], [0.7, 1.7], [2.2, 2.9], [4.3, 4.1], [6.9, 5.6], [9, 6.9], [10.9, 7.9]]), ..._cong([[10.9, 7.9], [10.4, 5.9], [9.5, 3.2], [8, 0.7], [6.7, -1.4], [5.7, -3.6], [4.5, -4.5], [3.3, -3.7], [2.1, -1.7], [1, -0.35], [0, 0]]).slice(1)];
const BH_GAN = [[[0, -0.1], [0, 7], [0, 13.6]], [[0, 0], [2.6, 1.5], [6.2, 4], [10.7, 7.75]], [[1.5, 0.85], [3.2, -0.3], [4.3, -2.2], [4.7, -4.1]]].map(_cong), BH_S = 22.4, BH_U = (x, y) => [(x + 11.2) / BH_S, (y + 5.2) / BH_S];
const _trongVien = (p, x, y) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
const _xaGan = (x, y) => { let m = 1e9; for (const g of BH_GAN) for (let i = 1; i < g.length; i++) { const [ax, ay] = g[i - 1], bx = g[i][0] - ax, by = g[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); m = Math.min(m, Math.hypot(x - ax - t * bx, y - ay - t * by)); } return m; };
/** k: cỡ; ru: đầu thuỳ rủ; gon: mép lượn; ph: pha. Trả về phiến nằm trong mặt XY, mặt trên về +z, đã thu theo k. */
export function laBanHa(k = 1, { ru = 1, gon = 1, ph = 0 } = {}) {
  const pos = [], uv = [], idx = [], M = luoi(12, 3), buoc = CT < 0.3 ? 5 : 1;
  const cao = (x, y) => { const d = _xaGan(Math.abs(x), y), r = Math.hypot(x, y); return 0.3 * d ** 1.15 * (d > 2 ? 1 - 0.08 * (d - 2) : 1) - 3.4 * ru * (r / 12) ** 2.2 + gon * 0.045 * d * d * (Math.sin(x * 0.95 + y * 1.25 + ph) + 0.6 * Math.sin(x * 1.7 - y * 0.9 + ph * 2)); };
  const quat = (vien, [cx, cy], dao) => { const v = vien.filter((_, i) => i % buoc === 0), n = v.length, o = pos.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j <= M; j++) { const t = j / M, x = cx + (v[i][0] - cx) * t, y = cy + (v[i][1] - cy) * t; pos.push(x * k, y * k, cao(x, y) * k); uv.push(...BH_U(x, y)); } for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, b = o + ((i + 1) % n) * (M + 1) + j; if (dao) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  quat(BH_GIUA, [0, 5], true); quat(BH_BEN, [3.5, 1.2], false); quat(_doi(BH_BEN), [-3.5, 1.2], true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function laBanHaMat(base = '#3b7d2c', opt = {}) {
  const key = 'banha' + base; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), X = (p) => BH_U(...p)[0] * S, Y = (p) => (1 - BH_U(...p)[1]) * S;
    x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#8a8a8a'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 80, q = x.createRadialGradient(px, py, 0, px, py, r), c = rnd() > 0.5 ? '150,200,90' : '0,40,10'; q.addColorStop(0, `rgba(${c},0.07)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const net = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const w = lerp(w0, w1, i / p.length); for (const [c, st, m] of [[x, `rgba(6,40,10,${0.18 * k})`, 3.4], [x, `rgba(176,208,120,${0.6 * k})`, 1], [z, `rgba(0,0,0,${0.2 * k})`, 7], [z, `rgba(0,0,0,${0.3 * k})`, 2.2]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(p[i - 1]), Y(p[i - 1])); c.lineTo(X(p[i]), Y(p[i])); c.stroke(); } } };
    const trong = (px, py) => _trongVien(BH_GIUA, px, py) || _trongVien(BH_BEN, px, py), nganhs = [];
    BH_GAN.forEach((g, gi) => { const L = g.length, day = gi === 0 ? 8 : gi === 1 ? 8 : 4; for (const s of [-1, 1]) { const mut = []; for (let i = 0; i < day; i++) { const q = Math.min(L - 2, Math.floor((0.07 + 0.82 * i / day) * L)), [ax, ay] = g[q], [bx, by] = g[q + 1]; let h = Math.atan2(by - ay, bx - ax) + s * 0.95, px = ax, py = ay; const p = [[px, py]]; for (let n = 0; n < 60; n++) { px += Math.cos(h) * 0.2; py += Math.sin(h) * 0.2; h -= s * 0.026; if (!trong(Math.abs(px), py) || (gi && _trongVien(BH_GIUA, px, py) && n > 8)) break; p.push([px, py]); } const c = p.slice(0, Math.max(2, Math.floor(p.length * 0.9))); nganhs.push([c, gi]); mut.push(c[c.length - 1]); } if (mut.length > 2) nganhs.push([_cong(mut), 3]); } }); // gân bên cong lên rồi nối nhau thành gân viền gần mép
    for (const [p, gi] of nganhs) for (const s of gi ? [1, -1] : [1]) net(p.map(([u, v]) => [u * s, v]), gi === 3 ? 1.3 : 3, 1, gi === 3 ? 0.6 : 0.8);
    for (let i = 0; i < 1300; i++) { const u = rnd() * 21 - 10.5, v = rnd() * 19 - 5, th = rnd() * 6.28, r = 0.2 + rnd() * 0.4; net([[u, v], [u + Math.cos(th) * r, v + Math.sin(th) * r]], 0.8, 0.8, 0.12); }
    BH_GAN.forEach((g, i) => (i ? [1, -1] : [1]).forEach((s) => net(g.map(([u, v]) => [u * s, v]), i === 2 ? 5 : 8, 1.6, 1)));
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key), n = opt.bump ?? 0.9;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(n, n), color: 0xffffff, roughness: opt.rough ?? 0.45, side: THREE.DoubleSide, trans: 0.25, lung: 0.35, clearcoat: 0.22, clearcoatRoughness: 0.4, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: opt.glow ?? 0.1, envMapIntensity: 0.65 });
}
// Mép lá cà độc dược: mỗi bên ba, bốn răng to, thưa, nhọn; giữa hai răng lõm vào
const MEP_CA = [[0, 0], [0.26, -0.015], [0.58, 0.035], [0.85, 0.13], [1, 0.26], [0.86, 0.34], [0.8, 0.42], [0.85, 0.53], [0.62, 0.6], [0.53, 0.67], [0.53, 0.76], [0.32, 0.83], [0.2, 0.89], [0.09, 0.95], [0, 1]];
/** Điểm trên mép, t từ 0 (gốc) tới 1 (ngọn); mỗi đoạn hơi võng vào để răng nhọn. */
const mepCa = (t) => { const n = MEP_CA.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, a = MEP_CA[i], b = MEP_CA[i + 1], v = (i > 3 ? -0.016 : 0.02) * Math.sin(k * Math.PI); return [lerp(a[0], b[0], k) + v * 2, lerp(a[1], b[1], k)]; };
/** Lá cà độc dược: hình trứng, gốc lệch, răng thưa. Dựng phẳng để uốn bằng uon. */
export function laCa(L, W, { lech = 0.12, gon = 0.035, ph = 0 } = {}) {
  const nz = CT < 0.3 ? 1 : 4, N = (MEP_CA.length - 1) * nz, M = luoi(10, 2), pos = [], uv = [], idx = [];
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 1 - Math.abs(lech), goc = pos.length / 3, tut = (s > 0) === (lech > 0) ? 0 : 0.045;
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = mepCa(t), X = p[0] * W / 2 * k, Y = (p[1] + tut * Math.sin(Math.min(1, p[0]) * Math.PI) * (1 - p[1])) * L, m = Math.max(0, Y - 0.5 * X);
      for (let j = 0; j <= M; j++) { const q = j / M, y = lerp(m, Y, q); pos.push(s * X * q, W * (0.05 * Math.sin(q * Math.PI) + gon * q * q * (Math.sin(t * 10 + ph + s * 1.7) + 0.4 * Math.sin(t * 23 + ph * 2))), -y); uv.push(s * p[0] * q / 2 / 1.08 + 0.5, (y / L + 0.04) / 1.06); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = goc + i * (M + 1) + j, b = a + M + 1; if (s > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Vân lá cà độc dược: gân giữa to, năm, sáu đôi gân bên chạy ra đầu răng, mạng gân nhỏ. */
export function laCaMat(base = '#3a6733', opt = {}) {
  const key = 'laca' + base; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), X = (u) => (u / 2 / 1.08 + 0.5) * S, Y = (v) => (1 - (v + 0.04) / 1.06) * S;
    x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#8a8a8a'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 90, q = x.createRadialGradient(px, py, 0, px, py, r), c = rnd() > 0.5 ? '180,215,130' : '0,28,14'; q.addColorStop(0, `rgba(${c},0.06)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const net = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const w = lerp(w0, w1, i / p.length); for (const [c, st, m] of [[x, `rgba(14,40,18,${0.16 * k})`, 3.4], [x, `rgba(190,212,140,${0.72 * k})`, 1], [z, `rgba(0,0,0,${0.24 * k})`, 5], [z, `rgba(0,0,0,${0.28 * k})`, 2]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); c.lineTo(X(p[i][0]), Y(p[i][1])); c.stroke(); } } };
    const di = (P, n = 14) => new THREE.CatmullRomCurve3(P.map(([u, v]) => new THREE.Vector3(u, v, 0))).getPoints(n).map((q) => [q.x, q.y]);
    for (const s of [-1, 1]) [[0.03, 0.5, 0.045], [0.06, 0.96, 0.255], [0.21, 0.81, 0.525], [0.4, 0.5, 0.755], [0.57, 0.28, 0.845], [0.71, 0.16, 0.915]].forEach(([v0, u1, v1], g) => {
      const o = s > 0 ? 0.02 : 0, p = di([[0, v0 + o], [s * u1 * 0.5, lerp(v0, v1, 0.42) + o], [s * u1, v1]]); net(p, 6.5 - g * 0.7, 1.2, 0.95);
      for (let j = 3; j < 12; j += 2) { const q = p[j], e = j % 4 === 3 ? 1 : -1; net(di([q, [q[0] + s * 0.07, q[1] + 0.05 * e + 0.015], [q[0] + s * 0.13, q[1] + 0.075 * e + 0.03]], 6), 2.2, 0.8, 0.45); }
    });
    for (let i = 0; i < 1300; i++) { const u = rnd() * 2 - 1, v = rnd(), th = rnd() * 6.28, r = 0.012 + rnd() * 0.02; net([[u, v], [u + Math.cos(th) * r * 1.6, v + Math.sin(th) * r]], 0.9, 0.9, 0.15); }
    net(di([[0, -0.03], [0.004, 0.5], [0, 0.995]], 24), 13, 2, 1);
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key), k = opt.bump ?? 0.8;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(k, k), color: opt.color ?? 0xffffff, roughness: opt.rough ?? 0.6, side: THREE.DoubleSide, trans: 0.26, lung: 0.3, clearcoat: 0.06, clearcoatRoughness: 0.4, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.02, envMapIntensity: 0.75 });
}
const MEP_NAO = [[0, 0], [0.2, 0.015], [0.5, 0.075], [0.8, 0.18], [0.97, 0.3], [1, 0.4], [0.93, 0.53], [0.74, 0.67], [0.48, 0.79], [0.24, 0.885], [0.09, 0.95], [0, 1]];
/** Lá long não: trứng rộng, gốc tròn hay hơi nhọn, mép nguyên lượn sóng, đầu thon thành mũi nhọn. Dựng phẳng để uốn bằng uon. */
export function laLongNao(L, W, { lech = 0.05, gon = 0.05, ph = 0 } = {}) {
  const N = luoi(38, 6), M = luoi(10, 3), P = new THREE.CatmullRomCurve3(MEP_NAO.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), pos = [], uv = [], idx = [];
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 1 - lech, goc = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = P.getPoint(t), X = p.x * W / 2 * k, Y = p.y * L, m = Math.max(0, Y - 0.5 * X);
      for (let j = 0; j <= M; j++) { const q = j / M, y = lerp(m, Y, q), g3 = Math.exp(-(((q - 0.5) / 0.16) ** 2)); pos.push(s * X * q, W * (0.045 * Math.sin(q * Math.PI) - 0.018 * g3 * smooth(0.7, 0.3, t) + gon * q * q * (Math.sin(t * 8.5 + ph + s * 1.3) + 0.4 * Math.sin(t * 19 + ph * 2 + s))), -y); uv.push(s * X * q / k / (W * 1.08) + 0.5, (y / L + 0.02) / 1.04); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = goc + i * (M + 1) + j, b = a + M + 1; if (s > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Vân lá long não: gân giữa và hai gân bên tách ra gần gốc, vàng lục; gân phụ mảnh; mép viền vàng nhạt. */
export function laLongNaoMat(base = '#2f6426', opt = {}) {
  const key = 'lanao' + base; if (!texCache.has(key)) {
    const S = 1024, a = canvas(S), b = canvas(S), x = a.getContext('2d'), z = b.getContext('2d', { willReadFrequently: true }), rnd = rng(key), X = (u) => (u / 2 / 1.08 + 0.5) * S, Y = (v) => (1 - (v + 0.02) / 1.04) * S;
    x.fillStyle = base; x.fillRect(0, 0, S, S); z.fillStyle = '#8a8a8a'; z.fillRect(0, 0, S, S); x.lineCap = z.lineCap = x.lineJoin = 'round';
    for (let i = 0; i < 240; i++) { const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 90, q = x.createRadialGradient(px, py, 0, px, py, r), c = rnd() > 0.5 ? '190,225,110' : '0,30,8'; q.addColorStop(0, `rgba(${c},0.06)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const net = (p, w0, w1, k) => { for (let i = 1; i < p.length; i++) { const w = lerp(w0, w1, i / p.length); for (const [c, st, m] of [[x, `rgba(150,185,80,${0.16 * k})`, 3.4], [x, `rgba(200,214,116,${0.9 * k})`, 1], [z, `rgba(0,0,0,${0.22 * k})`, 5], [z, `rgba(0,0,0,${0.26 * k})`, 2]]) { c.strokeStyle = st; c.lineWidth = w * m; c.beginPath(); c.moveTo(X(p[i - 1][0]), Y(p[i - 1][1])); c.lineTo(X(p[i][0]), Y(p[i][1])); c.stroke(); } } };
    const di = (P, n = 24) => new THREE.CatmullRomCurve3(P.map(([u, v]) => new THREE.Vector3(u, v, 0))).getPoints(n).map((q) => [q.x, q.y]);
    for (const s of [-1, 1]) {
      const l = di([[0, 0.055 + (s > 0 ? 0.015 : 0)], [s * 0.2, 0.15], [s * 0.42, 0.31], [s * 0.5, 0.49], [s * 0.44, 0.66], [s * 0.3, 0.79]]); net(l, 6.5, 1.2, 0.95);
      for (let j = 0; j < 5; j++) { const q = l[3 + j * 4], o = 0.3 - 0.035 * j; net(di([q, [q[0] + s * o * 0.6, q[1] + 0.05], [q[0] + s * o, q[1] + 0.14]], 8), 2, 0.7, 0.5); } // nhánh phía ngoài
      [0.36, 0.48, 0.6, 0.71, 0.81].forEach((v, j) => { const w = 0.4 - 0.065 * j, o = s > 0 ? 0.03 : 0; net(di([[0, v + o], [s * w * 0.55, v + o + 0.06], [s * w, v + o + 0.15]], 9), 3 - j * 0.3, 0.8, 0.6); });
      x.strokeStyle = 'rgba(206,214,120,0.85)'; x.lineWidth = 9; x.beginPath(); di(MEP_NAO.map(([u, v]) => [s * u, v]), 60).forEach(([u, v], i) => (i ? x.lineTo(X(u), Y(v)) : x.moveTo(X(u), Y(v)))); x.stroke();
    }
    for (let i = 0; i < 1100; i++) { const u = rnd() * 2 - 1, v = rnd(), th = rnd() * 6.28, r = 0.012 + rnd() * 0.02; net([[u, v], [u + Math.cos(th) * r * 1.6, v + Math.sin(th) * r]], 0.8, 0.8, 0.12); }
    net(di([[0, -0.02], [0.004, 0.5], [0, 0.995]]), 11, 2, 1);
    const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; texCache.set(key, { map, normal: toNormal(b, 3) });
  }
  const t = texCache.get(key), k = opt.bump ?? 0.6;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(k, k), color: opt.color ?? 0xffffff, roughness: opt.rough ?? 0.36, side: THREE.DoubleSide, trans: 0.24, lung: 0.22, clearcoat: opt.coat ?? 0.55, clearcoatRoughness: 0.28, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.02, envMapIntensity: 0.75 });
}
export function leafMat(base, opt = {}) {
  const t = leafTex(base, opt.vein, opt.n, opt.goc), k = opt.bump ?? 0.7;
  return new TissueMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(k, k), roughness: opt.rough ?? 0.5, side: THREE.DoubleSide, trans: opt.trans ?? 0.35, lung: opt.lung ?? 0.4, clearcoat: opt.coat ?? 0.12, clearcoatRoughness: 0.35, emissive: 0xffffff, emissiveMap: t.map, emissiveIntensity: 0.03, envMapIntensity: 0.8 });
}

/** Lá phẳng (z = −khoảng cách từ gốc) uốn theo gân giữa: ang [[t, độ so với trục đứng]…], mang = độ gấp lòng máng. */
export function uon(g, L, ang, mang = 0) {
  const sp = spine(L, ang), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), d = -p.getZ(i), h = p.getY(i) + mang * Math.abs(x), s = sp(Math.max(0, d) / L), q = Math.max(0, d - L) + Math.min(0, d);
    p.setXYZ(i, x, s.y + Math.sin(s.a) * h + Math.cos(s.a) * q, -(s.r - Math.cos(s.a) * h + Math.sin(s.a) * q));
  }
  g.computeVertexNormals(); return g;
}
/** Lá xẻ thuỳ: mỗi thuỳ { d: đính cách gốc, th: góc toả, L, W, con: [thuỳ phụ], … } là một phiến có gân riêng. */
export function thuyLa(list, o = {}) {
  const out = [];
  const di = (l, M, cap) => l.forEach(({ d = 0, th = 0, L, W, con, ...q }, i) => {
    const T = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.006 * (cap + 1) * (1 + i * 0.4), -d)).multiply(new THREE.Matrix4().makeRotationY(-th * RAD));
    out.push(petal({ claw: 0.4, m: 0.4, e: 0.1, er: 0.05, ek: 1, cup: 0.04, crisp: 0.004, wave: 0.012, pleat: 0.002, nu: 30, nv: 10, ph: i + cap * 7 + d, ...o, ...q, L, W, ang: 90 }).applyMatrix4(T));
    if (con) di(con, T, cap + 1);
  });
  di(list, new THREE.Matrix4(), 0); return merge(out);
}

/** Màu lá lay ơn dọc theo chiều dài: gốc trắng ngà, bẹ lục nhạt, phiến xanh, ngọn ngả vàng. */
export const LAY = [[0, '#e9e2bd'], [0.07, '#ccd096'], [0.17, '#7fa653'], [0.45, '#4b8a3b'], [0.85, '#4f8d3c'], [1, '#8aa650']];
export const laGuomTM = (k = '#ffffff') => ({ color: k, rough: 0.5, coat: 0.1, glow: 0.1, trans: 0.42, bump: 1.1, tex: { stops: LAY, veins: 19, parallel: true, vein: 'rgba(206,226,150,0.3)' } });
/** Lá hình gươm (lay ơn), gốc gấp đôi thành bẹ dẹt, trên là phiến đứng. s bên trái/phải, L dài, W rộng, hs cao bẹ, A độ ngả, rs/rz nửa rộng và nửa dày của bẹ, y0 chỗ bắt đầu, lz lệch lớp, ru độ rủ ngọn, van độ vặn (mét, độ). */
export function laGuom({ s, L, W, hs, A, rs, rz, y0, lz, ru, van }, nu, nv) {
  const N = 60, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, P = [[0, y0]], G = [0]; for (let i = 0; i < N; i++) { const l = (i + 0.5) / N * L, a = (A * ss(hs * 0.45, hs + 0.16, l) + ru * ss(0.55, 1, l / L)) * RAD; P.push([P[i][0] + Math.sin(a) * L / N, P[i][1] + Math.cos(a) * L / N]); G.push(a); }
  return grid(nu, nv, (u, v) => { const l = u * L, k = u * N, i = Math.min(N - 1, Math.floor(k)), f = k - i, cx = lerp(P[i][0], P[i + 1][0], f), cy = lerp(P[i][1], P[i + 1][1], f), a = lerp(G[i], G[i + 1], f), nhon = u < 0.6 ? 1 : 1 - ((u - 0.6) / 0.4) ** 1.9, w = lerp(rs, W / 2, ss(hs * 0.6, hs + 0.2, l)) * Math.max(0.012, nhon), be = 1 - ss(hs * 0.72, hs + 0.045, l), c = 2 * v - 1, q = 1 - 2 * Math.abs(c), dau = c < 0 ? -1 : 1;
    const x = w * q + w * 0.92 * ss(hs * 0.7, hs + 0.05, l), z = dau * (rz * be * Math.sqrt(Math.max(0, 1 - q * q)) + (1 - be) * nhon * (0.00035 * (1 - q ** 4) + 0.0009 * Math.exp(-((q / 0.13) ** 2)) + 0.00022 * Math.cos(q * 22) * (1 - Math.abs(q)))) + lz * (1 - be) + w * q * Math.sin(van * RAD * ss(0.2, 1, u)); return [s * (cx + x * Math.cos(a)), cy - x * Math.sin(a), z]; });
}
/** Giải phóng bộ nhớ GPU của một nhóm (vân dùng chung thì giữ lại). */
export function disposeTree(root) {
  root.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((k) => k.dispose()); });
}
