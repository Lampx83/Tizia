/* Bộ dựng hình 3D dùng chung: gộp khối theo vật liệu, hộp bo góc, nhãn vẽ, hình nộm, robot.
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

/* ---------- HÌNH NỘM VÀ ROBOT ----------
   Không dựng người có mặt, tóc, da: khối đơn giản nhìn không ra người thật. Cần thấy tư thế thì dùng hình nộm huấn
   luyện person(); nhân vật của người học và người đối thoại dùng robot(). Chỉ để trang trí thì không đặt gì. */
const NHUA = '#ece4d8', KHOP = '#59656f', lathe = (pts, n = 28) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(pts.length * 5).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), n);
/** Tay/chân hai khúc, xoay ở khớp: trả [khúc trên, khúc dưới]. */
function chi(body, x, y, len, tren, duoi) {
  const a = new THREE.Group(), f = new THREE.Group(), p = new Batch(), q = new Batch(); a.position.set(x, y, 0); f.position.y = -len; a.add(f); tren(p); duoi(q); p.into(a); q.into(f); body.add(a); return [a, f];
}
/** Dấu tâm hai màu như trên hình nộm thử va chạm. */
const dauTam = (b, r, x, y, z, o = {}) => { for (let i = 0; i < 4; i++) b.geo(new THREE.CircleGeometry(r, 8, i * Math.PI / 2, Math.PI / 2), i % 2 ? '#2b333b' : '#ffc93c', x, y, z, o); return b; };

/** Hình nộm huấn luyện có khớp, cao 1,7 m, mặt về +Z. coat: màu áo; leg: màu quần; skin: màu nhựa. */
export function person({ coat = '#ffffff', leg = '#4a5b6c', skin = NHUA, k = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), t = new Batch(), h = new Batch(); g.add(body); g.userData.body = body; g.userData.head = head;
  t.geo(lathe([[0, .87], [.165, .885], [.189, .97], [.205, 1.1], [.216, 1.21], [.2, 1.355], [.112, 1.435], [0, 1.45]]), coat, 0, 0, 0, { s: [1, 1, .72] });
  t.geo(lathe([[0, .74], [.1, .75], [.172, .82], [.178, .9], [.1, .925], [0, .93]]), leg, 0, 0, 0, { s: [1, 1, .76] });
  t.cyl(.05, .062, .1, KHOP, 0, 1.415, 0, { n: 20 }); t.into(body);
  head.position.y = 1.62; body.add(head);
  h.geo(lathe([[0, -.166], [.062, -.158], [.108, -.105], [.138, -.02], [.15, .06], [.128, .13], [.07, .168], [0, .176]], 34), skin, 0, 0, 0, { s: [.96, 1, 1.02] });
  h.ball(.024, skin, 0, -.022, .139, { s: [.75, 1.5, .8], n: 16, k: 12 });
  for (const s of [-1, 1]) { h.cyl(.034, .034, .02, KHOP, s * .139, 0, 0, { rz: Math.PI / 2, n: 22 }); dauTam(h, .03, s * .1505, .01, 0, { ry: s * Math.PI / 2 }); }
  h.into(head);
  const chan = (x) => chi(body, x, .82, .37, (b) => b.ball(.078, KHOP, 0, -.005, 0, { n: 18 }).geo(new THREE.CapsuleGeometry(.07, .25, 6, 18), leg, 0, -.185, 0),
    (b) => b.ball(.058, KHOP, 0, 0, 0, { n: 18 }).geo(lathe([[0, -.03], [.05, -.045], [.06, -.13], [.05, -.25], [.036, -.34], [0, -.35]], 18), skin, 0, 0, 0).ball(.04, KHOP, 0, -.36, 0).geo(rbox(.1, .075, .22, .034), '#3a454e', 0, -.4, .042));
  const tay = (x) => chi(body, x, 1.32, .25, (b) => b.ball(.06, coat, 0, 0, 0, { n: 18 }).geo(new THREE.CapsuleGeometry(.047, .13, 6, 16), coat, 0, -.1, 0),
    (b) => b.ball(.043, KHOP, 0, 0, 0, { n: 18 }).geo(lathe([[0, -.02], [.036, -.032], [.043, -.09], [.032, -.2], [0, -.215]], 18), skin, 0, 0, 0).ball(.03, KHOP, 0, -.22, 0).geo(new THREE.CapsuleGeometry(.032, .05, 6, 14), skin, 0, -.272, .004, { s: [.72, 1, 1.12] }).geo(new THREE.CapsuleGeometry(.0125, .035, 4, 10), skin, 0, -.255, .038, { rx: -.5 }));
  g.userData.legs = [chan(.085), chan(-.085)]; g.userData.arms = [tay(.235), tay(-.235)];
  g.userData.arms.forEach(([a], i) => { a.rotation.z = i ? -.12 : .12; });
  g.scale.setScalar(k); return g;
}

/** Robot bay thấp, cao khoảng 1,7 m, mặt về +Z. than, vien: màu vỏ; mat: màu mắt sáng; kinh: màu mặt kính;
 *  kieu: 0 ăng-ten, 1 tai nghe, 2 tai mèo, 3 mũ cử nhân, 4 không có gì; yTe: dấu cộng trước ngực (true là xanh, hoặc mã màu). */
export function robot({ than = '#ffffff', vien = '#2f86c9', mat = '#7ff0ff', kinh = '#16222e', kieu = 0, yTe = false, k = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), t = new Batch(), h = new Batch(), P = Math.PI; g.add(body); Object.assign(g.userData, { body, head, robot: true });
  t.geo(lathe([[0, .4], [.1, .41], [.2, .5], [.268, .68], [.275, .85], [.235, 1.02], [.13, 1.12], [0, 1.135]], 36), than, 0, 0, 0, { s: [1, 1, .88], m: 'gloss' });
  t.geo(new THREE.TorusGeometry(.262, .02, 10, 44), vien, 0, .63, 0, { rx: P / 2, s: [1, .89, 1], m: 'gloss' });
  t.geo(lathe([[0, .3], [.07, .31], [.12, .36], [.135, .42], [0, .43]], 28), vien, 0, 0, 0, { m: 'gloss' }).geo(new THREE.TorusGeometry(.085, .016, 8, 30), mat, 0, .305, 0, { rx: P / 2, m: 'glow' });
  t.cyl(.055, .07, .08, KHOP, 0, 1.1, 0, { n: 20 });
  if (yTe) t.geo(rbox(.13, .042, .02, .008), typeof yTe === 'string' ? yTe : '#17a07f', 0, .87, .243).geo(rbox(.042, .13, .02, .008), typeof yTe === 'string' ? yTe : '#17a07f', 0, .87, .243); else t.geo(new THREE.CylinderGeometry(.042, .042, .02, 26), vien, 0, .88, .24, { rx: P / 2, m: 'gloss' }).geo(new THREE.CylinderGeometry(.024, .024, .024, 22), mat, 0, .88, .241, { rx: P / 2, m: 'glow' });
  t.into(body);
  head.position.y = 1.39; body.add(head);
  h.geo(rbox(.56, .43, .44, .17), than, 0, 0, 0, { m: 'gloss' }).geo(rbox(.455, .3, .1, .049), kinh, 0, -.005, .183, { m: 'gloss' });
  for (const s of [-1, 1]) h.geo(new THREE.CylinderGeometry(.075, .085, .05, 26), vien, s * .285, 0, 0, { rz: P / 2, m: 'gloss' });
  if (kieu === 0) h.cyl(.011, .011, .13, KHOP, 0, .205, 0).ball(.034, mat, 0, .355, 0, { m: 'glow' });
  else if (kieu === 1) { h.geo(new THREE.TorusGeometry(.3, .022, 10, 40, P), vien, 0, 0, 0, { s: [1.03, .88, 1], m: 'gloss' }); for (const s of [-1, 1]) h.geo(rbox(.07, .2, .2, .034), KHOP, s * .315, 0, 0); }
  else if (kieu === 2) for (const s of [-1, 1]) h.geo(new THREE.ConeGeometry(.085, .15, 4, 1), than, s * .165, .245, 0, { rz: -s * .22, ry: P / 4, m: 'gloss' }).geo(new THREE.ConeGeometry(.05, .1, 4, 1), vien, s * .163, .235, .035, { rz: -s * .22, ry: P / 4 });
  else if (kieu === 3) h.cyl(.175, .2, .09, '#26323f', 0, .185, 0, { n: 30 }).box(.5, .022, .5, '#26323f', 0, .272, 0, { ry: P / 4, r: .008 }).ball(.018, '#ffc93c', 0, .3, 0).geo(new THREE.CylinderGeometry(.007, .007, .15, 8), '#ffc93c', .23, .215, .09).ball(.024, '#ffc93c', .23, .135, .09, { s: [1, 1.6, 1] });
  h.into(head);
  const nhom = (f) => { const b = new Batch(), q = new THREE.Group(); f(b); b.into(q, false); head.add(q); return q; };
  const matG = nhom((b) => { for (const s of [-1, 1]) b.geo(new THREE.CapsuleGeometry(.03, .036, 6, 16), mat, s * .1, 0, 0, { s: [1, 1, .22] }); }); matG.position.set(0, .03, .235);
  const mieng = nhom((b) => b.geo(new THREE.TorusGeometry(.044, .009, 8, 22, P), mat, 0, 0, 0, { rz: P, s: [1, .75, .5] })); mieng.position.set(0, -.062, .235); Object.assign(g.userData, { mat: matG, mieng });
  const tay = (x) => chi(body, x, 1.0, .2, (b) => b.ball(.062, vien, 0, 0, 0, { n: 20, m: 'gloss' }).geo(new THREE.CapsuleGeometry(.038, .1, 6, 16), KHOP, 0, -.1, 0),
    (b) => b.geo(lathe([[0, .03], [.045, .02], [.06, -.06], [.066, -.16], [.05, -.19], [0, -.195]], 22), than, 0, 0, 0, { m: 'gloss' }).ball(.048, KHOP, 0, -.215, 0, { n: 16 }));
  g.userData.arms = [tay(.3), tay(-.3)]; g.userData.arms.forEach(([a], i) => { a.rotation.z = i ? -.2 : .2; });
  g.userData.legs = [0, 1].map(() => { const a = new THREE.Group(), f = new THREE.Group(); a.add(f); body.add(a); return [a, f]; });               // không có chân, giữ chỗ cho walkPose
  g.scale.setScalar(k); return g;
}
/** Robot chớp mắt và bập bềnh nhẹ; gọi mỗi khung hình, sau walkPose. */
export function robotSong(p, t) { const { mat, body } = p.userData, c = t % 4.1; mat.scale.y = c < .14 ? .12 : 1; body.position.y += Math.sin(t * 2.2) * .018; }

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

