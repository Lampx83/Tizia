/* Bộ dựng hình 3D dùng chung: gộp khối theo vật liệu, hộp bo góc, nhãn vẽ, người.
   Dùng ở sơ đồ Nhà thuốc thực hành (js/tu-thuoc/map3d.js) và phòng 3D trong từng toà nhà (js/3d/room.js).
   Sửa file này thì đổi ?v= ở cả hai nơi nạp. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V3 = THREE.Vector3;

/* ---------- gộp hình theo vật liệu cho nhẹ ---------- */
/** hộp bo tròn mọi cạnh */
export function rbox(w, h, d, r) {
  const n = r < .025 ? 3 : 5, g = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), p = g.attributes.position, q = g.attributes.normal, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.sign(v.x), b = Math.sign(v.y), c = Math.sign(v.z); v.normalize(); q.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, a * (w / 2 - r) + v.x * r, b * (h / 2 - r) + v.y * r, c * (d / 2 - r) + v.z * r); }
  return g;
}
export const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .5, ...o });
/** vật liệu dùng chung (màu nằm trong từng đỉnh nên cả cảnh chỉ cần vài vật liệu) */
export const M = {
  matte: std({ roughness: .78 }), gloss: std({ roughness: .28 }), metal: std({ roughness: .34, metalness: .55 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), leaf: std({ roughness: .85, flatShading: true }),
};
export const glass = new THREE.MeshStandardMaterial({ color: '#d5f0f5', transparent: true, opacity: .28, roughness: .08, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), ONE = new V3(1, 1, 1);
export class Batch {
  constructor() { this.p = {}; }
  geo(g, col, x = 0, y = 0, z = 0, o = {}) {
    let n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    n.applyMatrix4(_m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), o.s ? new V3(...o.s) : ONE));
    const c = new Float32Array(n.attributes.position.count * 3); _c.set(col);
    for (let i = 0; i < c.length; i += 3) { c[i] = _c.r; c[i + 1] = _c.g; c[i + 2] = _c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (this.p[o.m || 'matte'] ||= []).push(n); return this;
  }
  /** hộp đặt đáy tại y */
  box(w, h, d, col, x, y, z, o = {}) { return this.geo(o.r ? rbox(w, h, d, Math.min(o.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), col, x, y + h / 2, z, o); }
  cyl(a, b, h, col, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(a, b, h, o.n || 16), col, x, y + h / 2, z, o); }
  ball(r, col, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n || 14, o.k || 10), col, x, y, z, o); }
  into(g, shadow = true) {
    for (const k in this.p) { const m = new THREE.Mesh(mergeGeometries(this.p[k]), M[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = true; g.add(m); }
    return g;
  }
}
let seed = 7; export const reseed = (n) => { seed = n; };
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };

/* ---------- NGƯỜI ---------- */
export function person({ coat = '#ffffff', leg = '#2b4a72', hair = '#2a1d18', skin = '#f0c5a0', doctor = false, long = false, k = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.userData.body = body;
  const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 20);
  const t = new Batch();
  t.geo(lathe(doctor ? [[0, .62], [.235, .62], [.225, .8], [.2, 1.0], [.215, 1.2], [.2, 1.36], [.1, 1.45], [0, 1.46]] : [[0, .8], [.19, .8], [.195, 1.0], [.215, 1.2], [.2, 1.36], [.1, 1.45], [0, 1.46]]), coat, 0, 0, 0, { s: [1, 1, .72] });
  t.cyl(.062, .07, .12, skin, 0, 1.42, 0);
  if (doctor) {
    t.box(.1, .3, .02, '#3aa897', 0, 1.13, .135, { rx: -.03 });                                  // áo trong
    t.box(.012, .5, .012, '#c9d6da', 0, .64, .168); t.box(.1, .034, .014, '#17a07f', .105, 1.215, .142); t.box(.034, .1, .014, '#17a07f', .105, 1.182, .143);
    t.box(.1, .09, .012, '#e4eef0', -.12, .82, .15); t.box(.1, .09, .012, '#e4eef0', .12, .82, .15);
  } else t.box(.3, .05, .22, '#33415a', 0, .78, 0, { r: .02 });
  t.into(body);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head); g.userData.head = head;
  const h = new Batch();
  h.ball(.155, skin, 0, 0, 0, { s: [.95, 1.08, .98], n: 20, k: 14 }); h.ball(.03, skin, .148, -.01, 0); h.ball(.03, skin, -.148, -.01, 0); h.ball(.02, '#e3ae86', 0, -.015, .152);
  h.geo(new THREE.SphereGeometry(.17, 20, 12, 0, Math.PI * 2, 0, Math.PI * .56), hair, 0, .022, -.018, { rx: -.38, s: [1, 1.06, 1.02] });
  if (long) h.ball(.15, hair, 0, -.09, -.07, { s: [1.05, 1.2, .72] }); else if (doctor) h.ball(.062, hair, 0, .09, -.17);
  for (const s of [-1, 1]) { h.ball(.018, '#20262e', s * .055, .012, .141); h.box(.045, .009, .01, hair, s * .055, .046, .143); }
  h.geo(new THREE.TorusGeometry(.036, .007, 6, 10, Math.PI), '#b0564a', 0, -.05, .14, { rz: Math.PI });
  if (doctor) { for (const s of [-1, 1]) h.geo(new THREE.TorusGeometry(.038, .006, 6, 16), '#2d5a88', s * .055, .012, .155); }
  h.into(head);
  const limb = (x, y, col, len, r, tip, tipCol) => {                                              // tay/chân 2 khúc, xoay ở khớp
    const a = new THREE.Group(); a.position.set(x, y, 0); const f = new THREE.Group(); f.position.y = -len; a.add(f);
    new Batch().geo(new THREE.CapsuleGeometry(r, len, 4, 10), col, 0, -len / 2, 0).into(a);
    const b = new Batch().geo(new THREE.CapsuleGeometry(r * .88, len - .04, 4, 10), col, 0, -len / 2, 0);
    tip === 'shoe' ? b.box(.1, .075, .21, tipCol, 0, -len - .055, .04, { r: .03 }) : b.ball(.047, tipCol, 0, -len - .02, 0); b.into(f);
    body.add(a); return [a, f];
  };
  g.userData.legs = [limb(.085, .82, leg, .37, .072, 'shoe', '#ffffff'), limb(-.085, .82, leg, .37, .072, 'shoe', '#ffffff')];
  g.userData.arms = [limb(.235, 1.32, coat, .25, .052, 'hand', skin), limb(-.235, 1.32, coat, .25, .052, 'hand', skin)];
  g.userData.arms.forEach(([a], i) => { a.rotation.z = i ? -.12 : .12; });
  g.scale.setScalar(k); return g;
}
export function walkPose(p, ph, amt) {                                                                    // amt 0 = đứng yên
  const { legs, arms, body } = p.userData, s = Math.sin(ph);
  legs.forEach(([a, f], i) => { const q = i ? -s : s; a.rotation.x = -q * .62 * amt; f.rotation.x = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) + 1.9)) * .95 * amt; });
  arms.forEach(([a, f], i) => { const q = i ? s : -s; a.rotation.x = -q * .55 * amt; f.rotation.x = -.18 - .3 * amt; });
  body.position.y = Math.abs(Math.cos(ph)) * .035 * amt; body.rotation.x = .05 * amt; body.rotation.y = s * .06 * amt;
}
export function sitPose(p) {
  p.userData.legs.forEach(([a, f]) => { a.rotation.x = -1.5; f.rotation.x = 1.45; });
  p.userData.arms.forEach(([a, f]) => { a.rotation.x = -.55; f.rotation.x = -.75; }); p.userData.body.position.y = -.36;
}

