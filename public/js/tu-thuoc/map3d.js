/* Sơ đồ nhà thuốc thực hành — CẢNH 3D thay cho ảnh vẽ (22/12/2026).
   Chỉ là LỚP HÌNH: mọi vùng bấm (.pm-zone), đường đi, va chạm, khoá tủ, nhật ký vẫn do app.js lo trên toạ độ
   1180×936 của sơ đồ. Ống kính được tính để sàn 3D trùng khít hình thang sàn cũ, nên không phải dời vùng bấm nào.
   Máy không có WebGL thì không làm gì cả: ảnh sơ đồ cũ vẫn hiện.
   LƯU Ý: không ghi DOM trong vòng vẽ (Safari trên iPhone sẽ bỏ cú chạm) — chỉ ghi khi đổi kích thước. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const map = document.getElementById('pharmacyMap'), stage = document.getElementById('mapStage'), pm = document.getElementById('pmChar');
const screen3 = document.getElementById('mapScreen');
const MW = 1180, MH = 936, V3 = THREE.Vector3;

/* ---------- ỐNG KÍNH: suy từ hình thang sàn (rộng 944 px ở v=168, 1091 px ở v=705) ---------- */
const T = 50 * Math.PI / 180, sT = Math.sin(T), cT = Math.cos(T), CX = 622, CY = 468, W = 12;
const sB = 944 / W, sF = 1091 / W, aB = (168 - CY) / sB, aF = (705 - CY) / sF;
const L = (aF - aB) / sT, F = L * cT / (1 / sB - 1 / sF), A0 = (aB + aF) / 2, D0 = (F / sB + F / sF) / 2;
/** điểm (u,v) trên sơ đồ → điểm trên sàn */
const ground = (u, v) => { const k = (v - CY) / F, z = (k * D0 - A0) / (sT + k * cT); return [(u - CX) * (D0 - z * cT) / F, z]; };
/** số mét ứng với 1 px tại độ sâu z */
const mpp = (z) => (D0 - z * cT) / F;
/** chiều cao để đỉnh vật ở độ sâu z chạm vạch v */
const rise = (v, z) => { const k = (v - CY) / F; return (A0 + z * sT - k * (D0 - z * cT)) / (cT - k * sT); };

/* ---------- gộp hình theo vật liệu cho nhẹ ---------- */
/** hộp bo tròn mọi cạnh */
function rbox(w, h, d, r) {
  const n = r < .025 ? 3 : 5, g = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), p = g.attributes.position, q = g.attributes.normal, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.sign(v.x), b = Math.sign(v.y), c = Math.sign(v.z); v.normalize(); q.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, a * (w / 2 - r) + v.x * r, b * (h / 2 - r) + v.y * r, c * (d / 2 - r) + v.z * r); }
  return g;
}
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .5, ...o });
let M;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), ONE = new V3(1, 1, 1);
class Batch {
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
let seed = 7; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };

const ICON = {
  rx: (x) => { x.font = '900 86px Nunito,sans-serif'; x.fillText('℞', 0, 6); },
  otc: (x) => { x.fillRect(-11, -36, 22, 72); x.fillRect(-36, -11, 72, 22); },
  leaf: (x) => { x.beginPath(); x.moveTo(-32, 32); x.quadraticCurveTo(-42, -30, 34, -34); x.quadraticCurveTo(38, 36, -24, 24); x.fill(); },
  lock: (x) => { rr(x, -28, -8, 56, 42, 8); x.lineWidth = 10; x.beginPath(); x.arc(0, -10, 18, Math.PI, 0); x.stroke(); },
  box: (x) => { rr(x, -34, -14, 68, 46, 5); rr(x, -38, -34, 76, 16, 4); },
  warn: (x, bg) => { x.beginPath(); x.moveTo(0, -36); x.lineTo(40, 32); x.lineTo(-40, 32); x.fill(); x.fillStyle = bg; x.fillRect(-5, -14, 10, 26); x.fillRect(-5, 17, 10, 9); },
  pay: (x, bg) => { rr(x, -38, -26, 76, 52, 8); x.fillStyle = bg; x.fillRect(-38, -12, 76, 12); },
  cold: (x) => { x.lineWidth = 8; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -38); x.moveTo(-11, -34); x.lineTo(0, -22); x.lineTo(11, -34); x.stroke(); } },
  talk: (x) => { rr(x, -38, -30, 58, 40, 12); x.beginPath(); x.moveTo(-22, 4); x.lineTo(-26, 28); x.lineTo(-4, 8); x.fill(); x.globalAlpha = .7; rr(x, -8, -4, 46, 32, 10); },
};
function signMesh(txt, icon, bg, w, h) {
  const H = 160, Wp = Math.round(H * w / h);
  const t = canvasTex(Wp, H, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, Wp, H);
    x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textBaseline = 'middle'; x.lineCap = 'round';
    const sz = Math.min(82, (Wp - 170) / txt.length * 1.92); x.font = `800 ${sz}px "Baloo 2",Nunito,sans-serif`;
    const tw = x.measureText(txt).width, x0 = Math.max(14, (Wp - tw - 104) / 2);
    x.textAlign = 'left'; x.fillText(txt, x0 + 104, H / 2 + sz * .07);
    x.save(); x.translate(x0 + 42, H / 2); x.textAlign = 'center'; ICON[icon](x, bg); x.restore();
  });
  const g = new THREE.Group(), b = new Batch().box(w + .06, h + .06, .06, '#ffffff', 0, -h / 2 - .03, -.035, { r: .03 });
  b.into(g); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); p.position.z = .001; g.add(p);
  g.rotation.x = -.62; return g;                         // ngả về phía người xem cho dễ đọc
}

/* ---------- NGƯỜI ---------- */
function person({ coat = '#ffffff', leg = '#2b4a72', hair = '#2a1d18', skin = '#f0c5a0', doctor = false, long = false, k = 1 } = {}) {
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
function walkPose(p, ph, amt) {                                                                    // amt 0 = đứng yên
  const { legs, arms, body } = p.userData, s = Math.sin(ph);
  legs.forEach(([a, f], i) => { const q = i ? -s : s; a.rotation.x = -q * .62 * amt; f.rotation.x = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) + 1.9)) * .95 * amt; });
  arms.forEach(([a, f], i) => { const q = i ? s : -s; a.rotation.x = -q * .55 * amt; f.rotation.x = -.18 - .3 * amt; });
  body.position.y = Math.abs(Math.cos(ph)) * .035 * amt; body.rotation.x = .05 * amt; body.rotation.y = s * .06 * amt;
}
function sitPose(p) {
  p.userData.legs.forEach(([a, f]) => { a.rotation.x = -1.5; f.rotation.x = 1.45; });
  p.userData.arms.forEach(([a, f]) => { a.rotation.x = -.55; f.rotation.x = -.75; }); p.userData.body.position.y = -.36;
}

function start() {
  const cv = document.createElement('canvas'); cv.id = 'map3d'; cv.setAttribute('aria-hidden', 'true');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return; }
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .98;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  M = {
    matte: std({ roughness: .78 }), gloss: std({ roughness: .28 }), metal: std({ roughness: .34, metalness: .55 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), leaf: std({ roughness: .85, flatShading: true }),
  };
  const S = new THREE.Scene(); S.background = new THREE.Color('#a9cf86');
  const pg = new THREE.PMREMGenerator(R); S.environment = pg.fromScene(new RoomEnvironment(), .04).texture; pg.dispose();
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(MH / 2 / F) * 180 / Math.PI, MW / MH, 5, 90);
  cam.position.set(0, A0 * cT + D0 * sT, D0 * cT - A0 * sT); cam.rotation.x = -T;
  const sun = new THREE.DirectionalLight('#fff1d8', 2.1); sun.position.set(-7, 13, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 2, far: 34 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  S.add(sun, new THREE.HemisphereLight('#e8f4ff', '#c9b999', .55));
  const st = {};                                                                                    // vùng → {el, g, cx, cz}
  const zB = -L / 2, zD = ground(620, 752)[1], X = W / 2;

  /* ---------- sàn, tường ---------- */
  const tile = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#eef0ee'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = ['#f3f4f1', '#eef0ed', '#f0efe9', '#f6f6f3'][(i * 3 + j * 5) % 4]; x.fillRect(i * 128 + 1.5, j * 128 + 1.5, 125, 125); }
    x.strokeStyle = 'rgba(160,170,176,.16)'; for (let i = 0; i < 26; i++) { x.beginPath(); const a = rnd(512), b = rnd(512); x.moveTo(a, b); x.bezierCurveTo(a + rnd(-60, 60), b + rnd(-60, 60), a + rnd(-90, 90), b + rnd(-90, 90), a + rnd(-140, 140), b + rnd(-140, 140)); x.stroke(); }
  }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(5, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, zD - zB + .56), new THREE.MeshStandardMaterial({ map: tile, roughness: .32, metalness: .02, envMapIntensity: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, .004, (zD + zB - .56) / 2); floor.receiveShadow = true; S.add(floor);
  { // hoạ tiết sàn: viền xanh và chữ thập giữa sảnh
    const k = 1024, inlay = canvasTex(k, k, (x) => {
      x.translate(k / 2, k / 2); x.fillStyle = '#d5ebe6'; x.beginPath(); x.arc(0, 0, 500, 0, 7); x.fill(); x.fillStyle = '#f6faf8'; x.beginPath(); x.arc(0, 0, 440, 0, 7); x.fill();
      x.strokeStyle = '#7cc9bb'; x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 468, 0, 7); x.stroke(); x.fillStyle = '#8fd3c5'; rr(x, -78, -250, 156, 500, 40); rr(x, -250, -78, 500, 156, 40);
      x.fillStyle = '#c7e7e0'; for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); rr(x, -8, -412, 16, 58, 8); }
    });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.MeshStandardMaterial({ map: inlay, transparent: true, roughness: .4, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -1 }));
    const [fx, fz] = ground(612, 545); f.rotation.x = -Math.PI / 2; f.position.set(fx, .008, fz); f.receiveShadow = true; S.add(f);
  }
  const wall = new Batch(), WH = 2.75, TR = '#1f8f86', OFF = '#f7f9f7';
  wall.box(W + .3, WH, .14, '#e3efec', 0, 0, zB - .5); wall.box(W + .34, .09, .2, TR, 0, WH, zB - .5, { m: 'gloss' });
  for (const s of [-1, 1]) {
    const len = zD - zB + .5, zc = (zD + zB - .5) / 2;
    wall.box(.14, WH, len, OFF, s * (X + .07), 0, zc); wall.box(.22, .09, len + .1, TR, s * (X + .07), WH, zc, { m: 'gloss' }); wall.box(.03, .14, len, TR, s * (X - .015), 0, zc);
    for (let i = 0; i < 4; i++) { const z = zB + 1.2 + i * 2.05; wall.box(.03, 1.12, 1.3, '#ffffff', s * (X - .012), 1.1, z); wall.box(.034, .98, .56, '#a8dbea', s * (X - .014), 1.17, z - .31, { m: 'glow' }); wall.box(.034, .98, .56, '#bfe7f1', s * (X - .014), 1.17, z + .31, { m: 'glow' }); }
    const d0 = ground(s < 0 ? 482 : 758, 752)[0], w = X - Math.abs(d0) + .1, x = s * (X + Math.abs(d0)) / 2 + s * .05;
    wall.box(w, .5, .16, OFF, x, 0, zD); wall.box(w + .04, .08, .24, TR, x, .5, zD, { m: 'gloss' });
    wall.box(.2, 1.02, .24, TR, d0, 0, zD, { m: 'gloss', r: .03 });
  }
  const wg = new THREE.Group(); wall.into(wg); S.add(wg);

  /* ---------- trạm theo vùng bấm ---------- */
  const Z = (cls) => map.querySelector('.z-' + cls);
  function station(cls, build) {
    const el = Z(cls); if (!el) return;
    const r = { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) };
    const [cx, cz] = ground(r.x + r.w / 2, r.y + r.h), g = new THREE.Group(); g.position.set(cx, 0, cz);
    build(new Batch(), g, r.w * mpp(cz), (d) => rise(r.y, cz - d), r); S.add(g); st[cls] = { el, g, cx, cz, r, k: 1 };
  }
  const PAL = { rx: ['#ffffff', '#dfeaf7', '#5b8def', '#2f63c9', '#f4f6fa', '#e8543f', '#9cc3f5', '#f6c445'], otc: ['#ffffff', '#e4f5e6', '#3fae6a', '#f29f3d', '#f7f7f2', '#e8543f', '#8fd3a5', '#ffd860'] };
  const shelf = (kind, col, dark, sign, icon) => (b, g, w, top) => {
    const d = .5, H = top(.1) - .02, sh = .5, bh = H - sh + .1, n = 4, y0 = .52, step = (bh - y0) / n, wi = w - .1; w -= .07;
    b.box(w, bh, .04, '#fbfdfd', 0, 0, -d + .02); b.box(w, y0, d - .02, col, 0, 0, -d / 2, { r: .03, m: 'gloss' }); b.box(w + .03, .06, d + .02, dark, 0, 0, -d / 2);
    for (const x of [-w / 2 + .025, 0, w / 2 - .025]) b.box(.05, bh, d, col, x, 0, -d / 2, { m: 'gloss' });
    for (let i = 0; i < 4; i++) { const x = -w / 2 + w * (i + .5) / 4; b.box(w / 4 - .03, y0 - .1, .02, '#ffffff', x, .07, .002, { r: .01 }); b.box(.025, .13, .025, dark, x + (i % 2 ? -1 : 1) * (w / 8 - .06), .22, .02, { m: 'metal' }); }
    for (let s = 0; s < n; s++) {
      const y = y0 + s * step; b.box(w, .03, d - .04, '#ffffff', 0, y, -d / 2 + .01); b.box(w, .045, .015, dark, 0, y - .008, 0); b.box(wi, .018, .03, '#fffbe6', 0, y + step - .03, -.06, { m: 'glow' });
      for (let x = -wi / 2 + .05; x < wi / 2 - .12;) {
        if (Math.abs(x + .05) < .06) { x += .1; continue; }
        const a = rnd(.08, .15), h = rnd(.42, .74) * step, c = kind === 'non' ? pick(['#f48fb1', '#8f7be8', '#ffd27a', '#7fd0e6', '#ffffff', '#b98be0', '#ff9d76']) : pick(PAL[kind]);
        if (kind === 'non' && rnd() < .62) { b.cyl(a * .42, a * .46, h * .8, c, x + a / 2, y + .03, -.13, { m: 'gloss', n: 10 }); b.cyl(a * .2, a * .24, h * .2, '#ffffff', x + a / 2, y + .03 + h * .8, -.13, { n: 8 }); }
        else { b.box(a, h, .16, c, x + a / 2, y + .03, -.13); b.box(a * .82, h * .22, .004, c === '#ffffff' || c === '#f7f7f2' || c === '#f4f6fa' ? dark : '#ffffff', x + a / 2, y + .03 + h * .52, -.046); }
        x += a + rnd(.008, .03);
      }
    }
    b.box(w, .06, d, col, 0, bh, -d / 2, { m: 'gloss' }); b.into(g);
    const s = signMesh(sign, icon, dark, w - .06, sh - .04); s.position.set(0, bh + .22, -.16); g.add(s);
  };
  station('rx', shelf('rx', '#4f97ea', '#1c62c4', 'Thuốc kê đơn', 'rx'));
  station('otc', shelf('otc', '#5cc07b', '#1f8a48', 'Thuốc không kê đơn', 'otc'));
  station('nondrug', shelf('non', '#a583e6', '#6a3fc0', 'Không phải thuốc', 'leaf'));
  station('special', (b, g, w, top) => {
    const H = top(.1), bh = H - .42; w -= .08;
    b.box(w, bh, .5, '#b9c3cc', 0, 0, -.25, { r: .03, m: 'metal' }); b.box(w + .03, .08, .53, '#4a5868', 0, 0, -.25);
    for (let i = 0; i < 3; i++) { const x = -w / 2 + w * (i + .5) / 3; b.box(w / 3 - .04, bh - .2, .025, '#dbe2e7', x, .13, .008, { r: .012, m: 'metal' }); b.box(.05, .2, .035, '#26384f', x + w / 6 - .11, bh * .52, .03, { r: .01, m: 'gloss' }); b.ball(.024, '#ff4d4d', x + w / 6 - .11, bh * .52 + .3, .025, { m: 'glow', n: 8 }); for (let j = 0; j < 3; j++) b.box(w / 6, .014, .01, '#8996a3', x - .03, bh - .32 - j * .05, .024); }
    b.into(g); const s = signMesh('Kiểm soát đặc biệt', 'lock', '#26384f', w - .04, .42); s.position.set(0, bh + .22, -.16); g.add(s);
  });
  const rack = (sign, icon, col, red) => (b, g, w, top, r) => {
    const d = .62, H = top(.25) - .1, bh = H - .36, n = 3; w -= .1;
    for (const x of [-w / 2, w / 2]) for (const z of [-.03, -d]) b.box(.055, bh, .055, '#5b7f9d', x, 0, z, { m: 'metal' });
    for (let s = 0; s < n; s++) {
      const y = .12 + s * (bh - .14) / (n - 1) * .92; b.box(w, .045, d, '#cdd7de', 0, y, -d / 2, { m: 'metal' });
      const room = s < n - 1 ? (bh - .14) / (n - 1) * .92 - .1 : .3; let x = -w / 2 + .1;
      while (x < w / 2 - .4) {
        const a = rnd(.42, .56), h = Math.min(room, rnd(.26, .36)), bin = red ? rnd() < .55 : rnd() < .38;
        if (bin) { const c = red && rnd() < .6 ? '#d9372c' : '#2467c9'; b.box(a, h * .8, .42, c, x + a / 2, y + .045, -d / 2 + .02, { r: .03, m: 'gloss' }); b.box(a + .03, .04, .45, c, x + a / 2, y + .045 + h * .74, -d / 2 + .02, { m: 'gloss' }); b.box(.16, .07, .01, '#ffffff', x + a / 2, y + .1, .001 - .08); }
        else { b.box(a, h, .42, pick(['#cf9b62', '#d9a86f', '#c48f57']), x + a / 2, y + .045, -d / 2 + .02, { r: .01 }); b.box(a + .002, .012, .422, '#ecd3a6', x + a / 2, y + .045 + h * .99 - .008, -d / 2 + .02); b.box(.07, h, .424, '#ecd3a6', x + a / 2, y + .045, -d / 2 + .02); }
        x += a + .05;
      }
    }
    b.into(g); const s = signMesh(sign, icon, col, w + .02, .4); s.position.set(0, bh + .3, -.3); g.add(s);
  };
  station('receive', rack('Chờ kiểm nhập', 'box', '#1c70d6', false));
  station('process', rack('Chờ xử lý', 'warn', '#d6322b', true));
  let screenTex, screens = [];
  station('cashier', (b, g, w) => {
    const d = 1.05, sh = (e, r) => { const s = new THREE.Shape(), a = w / 2 - .04 + e, z = d + e; s.moveTo(-a, z); s.lineTo(-a, r); s.quadraticCurveTo(-a, -e, -a + r, -e); s.lineTo(a - r, -e); s.quadraticCurveTo(a, -e, a, r); s.lineTo(a, z); s.closePath(); return s; };
    const ex = (s, h, bv) => new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: !!bv, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 14 });
    const up = { rx: -Math.PI / 2 };
    b.geo(ex(sh(-.05, .55), .1), '#1f8f86', 0, 0, 0, up); b.geo(ex(sh(0, .6), .78), '#ffffff', 0, .1, 0, { ...up, m: 'gloss' }); b.geo(ex(sh(.05, .62), .05, .015), '#e2b77e', 0, .9, 0, up);
    for (let i = 0; i < 26; i++) { const x = -w / 2 + .75 + i * (w - 1.5) / 25; if (Math.abs(x) > .95) b.box(.05, .6, .03, '#dba96b', x, .2, .006, { r: .01 }); }
    b.box(w - 1.4, .025, .02, '#9ff3e2', 0, .13, .012, { m: 'glow' });
    for (const x of [-.95, .95]) { b.box(.62, .4, .035, '#1c2530', x, 1.12, -.55, { r: .012, m: 'gloss', rx: .1 }); b.box(.06, .16, .05, '#1c2530', x, .96, -.58); b.box(.26, .018, .18, '#1c2530', x, .95, -.58, { r: .008 }); b.box(.42, .02, .14, '#2c3846', x, .95, -.86); }
    b.box(.32, .17, .26, '#2b3440', 0, .95, -.62, { r: .03, m: 'gloss' }); b.box(.2, .12, .006, '#ffffff', 0, 1.08, -.52, { rx: -.35 });              // máy in hoá đơn
    b.box(.15, .06, .24, '#24303c', 1.62, .95, -.42, { r: .02, rx: .12 }); b.box(.1, .008, .08, '#7fe3c8', 1.62, 1.012, -.46, { m: 'glow', rx: .12 });  // máy thẻ
    b.box(.3, .012, .4, '#ffffff', -1.6, .95, -.5, { ry: .12 }); b.box(.22, .004, .02, '#2f7fd8', -1.6, .963, -.6, { ry: .12 });
    b.cyl(.045, .05, .17, '#dff3f7', -.52, .95, -.35, { m: 'gloss' }); b.cyl(.018, .018, .06, '#2f7fd8', -.52, 1.12, -.35);
    for (let i = 0; i < 5; i++) b.box(.09, .13, .05, pick(PAL.otc), .36 + i * .1, .95, -.3, { ry: -.1 });
    b.box(.56, .05, .12, '#2f8f86', .56, .93, -.3);
    b.into(g); const s = signMesh('Thu ngân', 'pay', '#1c62c4', 1.55, .42); s.rotation.x = -.06; s.position.set(0, .52, .05); g.add(s);
    screenTex = canvasTex(256, 160, () => {}); 
    const sm = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), sg = new THREE.PlaneGeometry(.52, .32);       // màn hình phụ quay về phía khách
    const p = new THREE.Mesh(sg, sm); p.position.set(.95, 1.335, -.529); p.rotation.x = .1; const q = p.clone(); q.position.x = -.95; g.add(p, q); screens.push(p, q);
    [-1, 1].forEach((k) => { const t = plant(.34); t.position.set(k * (w / 2 - .42), .95, -.35); g.add(t); });
  });
  station('fridge', (b, g, w, top) => {
    const H = top(.2), bh = H - .34, d = .62; w -= .06;
    b.box(w, bh, .05, '#8fb7cd', 0, 0, -d, { m: 'metal' }); for (const s of [-1, 1]) b.box(.06, bh, d, '#7ea9c2', s * (w / 2 - .03), 0, -d / 2, { m: 'metal' });
    b.box(w, .24, d, '#6b99b5', 0, 0, -d / 2, { m: 'metal' }); b.box(w, .1, d, '#7ea9c2', 0, bh - .1, -d / 2, { m: 'metal' }); b.box(w - .14, bh - .36, .02, '#dff6ff', 0, .25, -d + .05, { m: 'glow' });
    for (let s = 0; s < 4; s++) { const y = .26 + s * (bh - .4) / 4; b.box(w - .14, .02, d - .12, '#ffffff', 0, y, -d / 2); for (let x = -w / 2 + .14; x < w / 2 - .14; x += .115) { const c = pick(['#ffffff', '#ff8fa3', '#7cc7ff', '#b79bff', '#8fe0c0']); if (rnd() < .5) { b.cyl(.034, .034, .13, c, x, y + .02, -.2, { n: 10, m: 'gloss' }); b.cyl(.022, .022, .04, '#4b6a8a', x, y + .15, -.2, { n: 8 }); } else b.box(.08, .17, .1, c, x, y + .02, -.2); } }
    b.box(.05, bh - .34, .04, '#5b8aa6', 0, .24, .005, { m: 'metal' }); for (const s of [-1, 1]) b.box(.02, .5, .04, '#e8f1f5', s * .06, .8, .035, { m: 'metal' });
    b.box(.16, .06, .01, '#0b2a3d', w / 2 - .2, bh - .08, .006); b.box(.1, .03, .012, '#6dffb0', w / 2 - .2, bh - .065, .008, { m: 'glow' });
    b.into(g); const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, bh - .34), glass); gl.position.set(0, .24 + (bh - .34) / 2, 0); g.add(gl);
    const s = signMesh('Tủ lạnh', 'cold', '#1c7fd6', w, .36); s.position.set(0, bh + .18, -.2); g.add(s);
  });
  station('fire', (b, g) => {
    b.box(.86, .1, .4, '#d6322b', .12, 0, -.3, { r: .02 }); b.box(.86, 1.15, .05, '#ffffff', .12, .1, -.48, { r: .02 }); b.box(.7, .26, .012, '#d6322b', .12, .92, -.452);
    for (const x of [-.08, .32]) { b.cyl(.115, .115, .56, '#e0281f', x, .1, -.3, { m: 'gloss' }); b.ball(.115, '#e0281f', x, .66, -.3, { m: 'gloss', s: [1, .6, 1] }); b.cyl(.035, .045, .1, '#22262b', x, .7, -.3); b.box(.17, .025, .05, '#22262b', x + .04, .8, -.3, { rz: .25 }); b.geo(new THREE.TorusGeometry(.12, .018, 6, 14, 2.4), '#22262b', x + .1, .62, -.26, { rz: -1 }); b.box(.13, .16, .01, '#ffffff', x, .32, -.186); }
    b.into(g);
  });
  station('wait', (b, g, w) => {
    const x0 = -w / 2 + .15, sw = 2.35, cx = x0 + sw / 2, c = '#2fa26b', c2 = '#38b97b';
    b.box(sw, .2, .72, '#1f7a4e', cx, .1, -.42, { r: .05 }); b.box(sw, .62, .2, c, cx, .28, -.72, { r: .08 });
    for (const s of [-1, 1]) b.box(.2, .46, .78, c, cx + s * (sw / 2 + .02), .12, -.42, { r: .08 });
    for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * .75; b.box(.72, .18, .58, c2, x, .28, -.34, { r: .06 }); b.box(.7, .42, .16, c2, x, .44, -.6, { r: .07, rx: -.12 }); }
    b.cyl(.26, .26, .045, '#e2b77e', x0 + sw + .42, .46, -.4, { n: 24 }); b.cyl(.03, .05, .46, '#b98850', x0 + sw + .42, 0, -.4); b.box(.22, .02, .16, '#e85d75', x0 + sw + .4, .505, -.36, { ry: .4 });
    b.into(g);
    const a = person({ coat: '#ef8a5b', leg: '#5a6f94', long: true }), e = person({ coat: '#5b87d9', leg: '#4d4a58', hair: '#77706c' });
    sitPose(a); sitPose(e); a.position.set(cx - .74, .03, -.3); e.position.set(cx + .74, .03, -.3); a.rotation.y = .25; e.rotation.y = -.35; g.add(a, e); seated.push(a, e);
  });

  /* phòng tư vấn */
  const at = (u, v) => ground(u, v);
  {
    const g = new THREE.Group(), b = new Batch(), [xl, zt] = at(866, 440), zm = at(866, 612)[1], zf = at(866, 700)[1], xr0 = at(985, 700)[0];
    b.box(X - xl, .95, .07, '#e6f0f0', (X + xl) / 2, 0, zt); b.box(X - xl + .05, .06, .13, TR, (X + xl) / 2, .95, zt, { m: 'gloss' });
    b.box(.07, .32, zm - zt, '#e6f0f0', xl, 0, (zm + zt) / 2); b.box(.13, .06, zm - zt + .06, TR, xl, 1.1, (zm + zt) / 2, { m: 'gloss' }); b.box(.12, 1.16, .12, TR, xl, 0, zm, { m: 'gloss' });
    b.box(X - xr0, .3, .07, '#e6f0f0', (X + xr0) / 2, 0, zf); b.box(X - xr0, .06, .13, TR, (X + xr0) / 2, .92, zf, { m: 'gloss' }); b.box(.12, .98, .12, TR, xr0, 0, zf, { m: 'gloss' });
    const [dx, dz] = at(1000, 516); b.box(1.62, .06, .62, '#e8c08a', dx, .7, dz - .3, { r: .02 }); b.box(.42, .7, .54, '#d9ab70', dx + .56, 0, dz - .3, { r: .015 }); b.box(.05, .7, .54, '#d9ab70', dx - .77, 0, dz - .3);
    for (let i = 0; i < 3; i++) b.box(.36, .18, .015, '#f2d3a4', dx + .56, .08 + i * .2, dz - .024);
    b.box(.62, .4, .035, '#1c2530', dx - .1, .88, dz - .42, { r: .012, m: 'gloss' }); b.box(.24, .12, .12, '#1c2530', dx - .1, .76, dz - .44); b.box(.4, .02, .14, '#ffffff', dx - .1, .76, dz - .16); b.box(.14, .015, .2, '#2f7fd8', dx - .55, .765, dz - .2, { ry: .3 });
    b.box(.5, .32, .008, '#9fe0f0', dx - .1, .92, dz - .4, { m: 'glow' }); b.box(.5, .1, .01, '#5cb874', dx - .1, .92, dz - .399, { m: 'glow' });
    const [kx, kz] = at(1112, 512); b.box(.46, 1.25, .32, '#d9ab70', kx, 0, kz - .2); for (let i = 0; i < 3; i++) { b.box(.4, .34, .02, '#8a6238', kx, .08 + i * .39, kz - .035); for (let j = 0; j < 5; j++) b.box(.06, .28, .1, pick(['#2f7fd8', '#e8543f', '#3fae6a', '#f6c445']), kx - .14 + j * .07, .09 + i * .39, kz - .01); }
    for (const [u, v] of [[1020, 606], [1075, 566]]) { const [x, z] = at(u, v); b.cyl(.17, .17, .07, '#2f7fd8', x, .43, z - .08, { m: 'gloss' }); b.cyl(.025, .025, .43, '#aab6bf', x, 0, z - .08, { m: 'metal' }); b.cyl(.15, .17, .025, '#aab6bf', x, 0, z - .08, { m: 'metal' }); }
    b.into(g);
    const pane = (w, h, x, y, z, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); };
    pane(zm - zt, .8, xl, .72, (zm + zt) / 2, Math.PI / 2); pane(X - xr0, .62, (X + xr0) / 2, .61, zf);
    const s = signMesh('Tư vấn', 'talk', '#1c62c4', 1.18, .36); s.rotation.x = -.3; s.position.set((X + xr0) / 2, .66, zf + .06); g.add(s);
    S.add(g); const el = Z('consult'), [cx, cz] = at(1073, 692); st.consult = { el, g, cx, cz, r: { x: 978, y: 542, w: 190, h: 150 }, k: 1 };
  }

  /* cửa kính trượt + thảm */
  const doors = [];
  {
    const g = new THREE.Group(), b = new Batch(), xa = at(482, 752)[0], xb = at(758, 752)[0], c = (xa + xb) / 2, w = xb - xa;
    for (const s of [-1, 1]) b.box(.09, 1.02, .12, TR, c + s * w * .31, 0, zD, { m: 'gloss' });
    const [mx, mz] = at(620, 838); const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .95), new THREE.MeshStandardMaterial({ roughness: .9, transparent: true, map: canvasTex(384, 240, (x) => { x.fillStyle = '#178058'; rr(x, 0, 0, 384, 240, 26); x.strokeStyle = '#8fe0bd'; x.lineWidth = 6; x.beginPath(); x.roundRect(14, 14, 356, 212, 18); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(192, 34); x.lineTo(240, 92); x.lineTo(210, 92); x.lineTo(210, 126); x.lineTo(174, 126); x.lineTo(174, 92); x.lineTo(144, 92); x.fill(); x.font = '800 62px "Baloo 2",Nunito,sans-serif'; x.textAlign = 'center'; x.fillText('Lối vào', 192, 200); }) }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(mx, .012, mz - .45); mat.receiveShadow = true; g.add(mat); b.into(g);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * .19, .82), glass); p.position.set(c + s * w * .405, .42, zD); g.add(p);
      const d = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(w * .31, .92), glass); q.position.y = .47; d.add(q); const e = new Batch(); e.box(w * .31, .04, .04, '#dfe9ea', 0, 0, 0, { m: 'metal' }); e.box(w * .31, .04, .04, '#dfe9ea', 0, .93, 0, { m: 'metal' }); e.box(.03, .5, .06, '#c9a15f', -s * w * .115, .25, .03, { m: 'metal' }); e.into(d); d.position.set(c + s * w * .155, 0, zD + .05); d.userData = { x: c + s * w * .155, s, w }; g.add(d); doors.push(d); }
    S.add(g); st.entrance = { el: Z('entrance'), g: new THREE.Group(), cx: mx, cz: mz, r: { x: 470, y: 672, w: 300, h: 190 }, k: 1 };
  }

  /* ---------- cây trong nhà ---------- */
  function plant(k = 1) {
    const b = new Batch(), h = .34; b.cyl(.17, .13, h, '#ffffff', 0, 0, 0, { m: 'gloss' }); b.cyl(.15, .15, .02, '#5b4130', 0, h - .015, 0);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, t = .35 + (i % 5) * .2, l = .4 - (i % 4) * .04; b.geo(new THREE.SphereGeometry(.5, 7, 5), pick(['#3f9b4f', '#57b765', '#2f8744', '#6cc777']), Math.sin(a) * Math.sin(t) * l * .55, h + .06 + Math.cos(t) * l * .75, Math.cos(a) * Math.sin(t) * l * .55, { s: [.12, l * .95, .05], rx: Math.cos(a) * t, rz: -Math.sin(a) * t, ry: 0 }); }
    const g = new THREE.Group(); b.into(g); g.scale.setScalar(k); return g;
  }
  for (const [u, v, k] of [[322, 302, 1], [324, 494, 1], [118, 560, 1.15], [404, 690, 1.1], [1040, 330, 1], [1140, 686, .95], [500, 798, 1.15], [742, 798, 1.15], [330, 160, .9], [846, 160, .9]]) { const [x, z] = at(u, v), p = plant(k); p.position.set(x, 0, z - .12); S.add(p); }

  /* ---------- ngoài trời ---------- */
  {
    const b = new Batch(), g = new THREE.Group(), pave = canvasTex(256, 256, (x) => { x.fillStyle = '#d9d2c4'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { x.fillStyle = pick(['#e2dccf', '#ddd5c6', '#e7e1d5']); x.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); if (j % 2) x.fillRect(-31, j * 32 + 1, 62, 30); } });
    pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(26, 3.2);
    const flat = (w, d, x, z, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); };
    flat(90, 50, 0, 0, -.02, new THREE.MeshStandardMaterial({ color: '#8fc470', roughness: 1 }));
    flat(60, 4.2, 0, zD + 2.18, .001, new THREE.MeshStandardMaterial({ map: pave, roughness: .9 }));
    flat(60, 5, 0, zD + 6.9, -.01, new THREE.MeshStandardMaterial({ color: '#5d6570', roughness: .95 })); b.box(60, .1, .18, '#f1efe8', 0, -.03, zD + 4.32);
    for (let i = -12; i < 13; i++) b.box(1.1, .01, .12, '#f7f3df', i * 2.3, -.008, zD + 6.6);
    const flower = (x, z, w) => { b.box(w, .2, .7, '#efe9dc', x, 0, z, { r: .04 }); b.box(w - .12, .04, .56, '#6a4a34', x, .18, z); for (let i = 0; i < w * 9; i++) { const fx = x - w / 2 + .15 + rnd(w - .3), fz = z + rnd(-.22, .22), r = rnd(.09, .16); b.geo(new THREE.IcosahedronGeometry(r, 1), pick(['#4fa95a', '#66bd6c', '#3d9350']), fx, .24 + r * .5, fz, { m: 'leaf' }); if (i % 2) b.ball(rnd(.035, .055), pick(['#ff7f9f', '#ffd35c', '#ffffff', '#ff9d5c', '#c792ff']), fx + .04, .3 + r, fz + .05, { n: 7, k: 5 }); } };
    flower(-4.3, zD + .62, 3.9); flower(4.4, zD + .62, 3.9);
    const tree = (x, z, k) => { const h = 1.1 * k; b.cyl(.07 * k, .11 * k, h, '#8a6244', x, 0, z, { n: 8 }); for (let i = 0; i < 6; i++) { const a = i * 1.9; b.geo(new THREE.IcosahedronGeometry((.52 - i * .035) * k, 1), pick(['#5fb45f', '#4ba353', '#78c86c', '#3f9650']), x + Math.sin(a) * .36 * k * (i ? 1 : 0), h + .3 * k + i * .13 * k, z + Math.cos(a) * .34 * k * (i ? 1 : 0), { m: 'leaf', ry: a }); } };
    const bush = (x, z, k) => { for (let i = 0; i < 3; i++) b.geo(new THREE.IcosahedronGeometry(rnd(.22, .34) * k, 1), pick(['#5fb45f', '#4ba353', '#78c86c']), x + (i - 1) * .3 * k, .2 * k, z + rnd(-.1, .1), { m: 'leaf' }); };
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) bush(s * (X + .75), zB + .4 + i * 1.5, 1.05);
      for (let c = 0; c < 6; c++) for (let i = 0; i < 5; i++) tree(s * (X + 2.1 + c * 2.1 + rnd(-.4, .4)), zB - .4 + i * 2.15 + rnd(-.45, .45) + (c % 2) * .9, rnd(.85, 1.35));
      b.cyl(.04, .06, 2.4, '#33475c', s * 8.6, 0, zD + 1.1, { m: 'metal' }); b.ball(.17, '#fff3c4', s * 8.6, 2.5, zD + 1.1, { m: 'glow' });
      b.box(1.5, .07, .42, '#c98f56', s * 10.6, .42, zD + 1, { r: .02 }); b.box(1.5, .34, .06, '#c98f56', s * 10.6, .6, zD + .8, { r: .02, rx: -.15 }); for (const k of [-.6, .6]) b.box(.06, .42, .4, '#33475c', s * 10.6 + k, 0, zD + 1);
    }
    // xe máy dựng trước cửa
    const bike = (x, z, col, ry) => { const q = new Batch(); for (const k of [-.52, .52]) { q.geo(new THREE.TorusGeometry(.2, .065, 8, 18), '#23272d', k, .26, 0); q.cyl(.09, .09, .06, '#c5ced6', k, .23, 0, { rx: Math.PI / 2, m: 'metal', n: 12 }); } q.box(.62, .2, .24, col, -.28, .4, 0, { r: .08, m: 'gloss' }); q.box(.36, .08, .24, '#3a3f47', .12, .27, 0, { r: .03 }); q.box(.12, .62, .3, col, .44, .3, 0, { r: .05, rz: .25, m: 'gloss' }); q.box(.62, .1, .24, '#2a2d33', -.24, .6, 0, { r: .05 }); q.box(.06, .05, .56, '#2a2d33', .36, .95, 0, { r: .02 }); q.ball(.07, '#fff6d0', .52, .78, 0, { m: 'glow' }); const w = new THREE.Group(); q.into(w); w.position.set(x, 0, z); w.rotation.y = ry; g.add(w); };
    bike(-7.2, zD + 1.5, '#e8543f', 1.25); bike(-7.95, zD + 1.5, '#3f7fd8', 1.25); bike(7.1, zD + 1.5, '#f1c232', 1.9);
    b.into(g); S.add(g);
  }

  /* ---------- nhân vật ---------- */
  const me = person({ doctor: true, k: 1.06 }); S.add(me);
  const blobT = canvasTex(64, 64, (x) => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(20,35,50,.5)'); q.addColorStop(1, 'rgba(20,35,50,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
  const blob = (s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; return m; };
  me.add(blob(.95));
  const folk = [['#f2b134', '#3d4f73', '#30221c', 1, 0, true], ['#6cc3a0', '#59463c', '#111827', -1, 9, false]].map(([coat, leg, hair, dir, off, long]) => { const p = person({ coat, leg, hair, long }); p.add(blob(.9)); p.userData.w = { dir, off }; p.rotation.y = dir * Math.PI / 2; S.add(p); return p; });
  const sleep = (o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); [me, ...folk].forEach(sleep);

  /* mũi tên "làm tiếp ở đây" + quầng sáng */
  const arrows = Array.from({ length: 3 }, () => { const g = new THREE.Group(); new Batch().geo(new THREE.ConeGeometry(.2, .34, 4), '#ffb300', 0, .17, 0, { rx: Math.PI, m: 'glow' }).box(.13, .24, .13, '#ffb300', 0, .3, 0, { m: 'glow' }).into(g, false); g.visible = false; S.add(g); return g; });
  const haloT = canvasTex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 20, 64, 64, 64); q.addColorStop(0, 'rgba(255,196,40,.75)'); q.addColorStop(1, 'rgba(255,196,40,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloT, transparent: true, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .02; halo.visible = false; S.add(halo);
  const state = { next: [], hot: null }; let hover = null;
  const readZones = () => { state.next = []; state.hot = null; for (const k in st) { const c = st[k].el && st[k].el.classList; if (!c) continue; if (c.contains('m1-next')) state.next.push(st[k]); if (c.contains('here') || c.contains('lg-hover')) state.hot = st[k]; } dirty = true; };
  const mo = new MutationObserver(readZones); for (const k in st) if (st[k].el) mo.observe(st[k].el, { attributes: true, attributeFilter: ['class'] });
  if (matchMedia('(hover: hover)').matches) for (const k in st) st[k].el?.addEventListener('mouseenter', () => { hover = st[k]; dirty = true; }), st[k].el?.addEventListener('mouseleave', () => { if (hover === st[k]) hover = null; dirty = true; });

  /* ---------- khung vẽ: phủ hết bề ngang, vẫn khớp toạ độ sơ đồ ---------- */
  let key = '', dirty = true, shown = false;
  function fit() {
    const a = map.getBoundingClientRect(), o = stage.getBoundingClientRect(), wide = innerWidth > 980; if (!a.width) return;
    const box = screen3.getBoundingClientRect(), s = { left: box.left, top: wide ? Math.min(box.top, a.top) : a.top };             // phủ từ mép này sang mép kia màn hình
    const q = a.width / map.offsetWidth, w = Math.round(document.documentElement.clientWidth - Math.max(0, box.left)), h = Math.round(wide ? innerHeight - s.top : a.height), k = [w, h, a.left - s.left, a.top - s.top, a.width].map((v) => Math.round(v * 2)).join();
    if (k === key) return; key = k;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h)))); R.setSize(w, h, false);
    cv.style.cssText = `position:absolute;left:${s.left - o.left}px;top:${s.top - o.top}px;width:${w}px;height:${h}px;z-index:0;pointer-events:none`;
    cam.setViewOffset(MW, MH, 590 - CX - (a.left - s.left) / q - 4, -(a.top - s.top) / q - 4, w / q, h / q); cam.updateProjectionMatrix(); dirty = true;
  }
  function drawScreen(t) {
    const x = screenTex.image.getContext('2d'), n = Math.floor(t / 4) % 3; x.fillStyle = ['#0f7f74', '#1c62c4', '#7a49c9'][n]; x.fillRect(0, 0, 256, 160); x.fillStyle = '#fff';
    if (n === 0) { x.fillRect(116, 40, 24, 80); x.fillRect(88, 68, 80, 24); } else if (n === 1) { x.save(); x.translate(128, 80); x.rotate(.6); rr(x, -56, -20, 112, 40, 20); x.fillStyle = '#ffb347'; rr(x, 0, -20, 56, 40, 20); x.restore(); } else { x.beginPath(); x.moveTo(128, 122); x.bezierCurveTo(50, 70, 86, 22, 128, 58); x.bezierCurveTo(170, 22, 206, 70, 128, 122); x.fill(); }
    screenTex.needsUpdate = true;
  }
  let last = 0, ph = 0, amt = 0, face = Math.PI, px = null, pz = null, scr = -1, frame = 0, dop = 0;
  const visible = () => document.body.classList.contains('view-map') && !document.hidden;
  function tick(ms) {
    requestAnimationFrame(tick); if (!visible()) { last = 0; return; }
    if (frame++ % 12 === 0) fit();
    const u = parseFloat(pm.style.left) || 588, v = parseFloat(pm.style.top) || 690, [x, z] = ground(u + 17, v + 30);
    const moved = px !== null && Math.hypot(x - px, z - pz) > .002, wait = moved || amt > .02 || dirty ? 0 : 30;       // đứng yên thì vẽ thưa cho mát máy
    if (last && ms - last < wait) return; const dt = Math.min(.06, (ms - (last || ms)) / 1000 || .016), t = ms / 1000; last = ms; dirty = false;
    if (px === null || Math.hypot(x - px, z - pz) > 1.5) { px = x; pz = z; }
    const vx = x - px, vz = z - pz, sp = Math.hypot(vx, vz) / dt; px = x; pz = z;
    if (moved) { let d = Math.atan2(vx, vz) - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * Math.min(1, dt * 12); } 
    amt += ((moved ? 1 : 0) - amt) * Math.min(1, dt * 10); ph += Math.min(sp, 2.6) * dt * 4.4;
    me.position.set(x, 0, z); me.rotation.y = face; walkPose(me, ph, amt); if (amt < .05) { me.userData.body.position.y = Math.sin(t * 2) * .006; me.userData.head.rotation.y = Math.sin(t * .7) * .25; } else me.userData.head.rotation.y = 0;
    folk.forEach((p, i) => { const { dir, off } = p.userData.w, sx = ((t * .95 + off) % 34) - 17; p.position.set(sx * dir, 0, zD + 2.05 + i * .4); walkPose(p, t * 5 + i, .85); });
    seated.forEach((p, i) => { p.userData.head.rotation.y = Math.sin(t * .5 + i * 2) * .45; p.userData.head.rotation.x = Math.sin(t * .31 + i) * .12; });
    dop += ((z > zD - 1.5 && Math.abs(x) < 1.7 ? 1 : 0) - dop) * Math.min(1, dt * 5); doors.forEach((d) => { d.position.x = d.userData.x + d.userData.s * d.userData.w * .27 * dop; });
    const sc = Math.floor(t / 4); if (sc !== scr) { scr = sc; drawScreen(t); }
    const hot = hover || state.hot; for (const k in st) { const o = st[k]; o.k += ((o === hot ? 1.045 : 1) - o.k) * Math.min(1, dt * 9); if (k !== 'consult') o.g.scale.setScalar(o.k); }
    halo.visible = !!hot; if (hot) { halo.position.set(hot.cx, .02, hot.cz + (hot === st.entrance ? -.5 : .05)); halo.scale.set(hot.r.w * mpp(hot.cz) * 1.35, 1.5, 1); }
    arrows.forEach((a, i) => { const o = state.next[i]; a.visible = !!o; if (o) { a.position.set(o.cx, rise(Math.max(70, o.r.y + 8), o.cz + .35) + Math.abs(Math.sin(t * 3)) * .22, o.cz + .35); a.rotation.y = t * 2; } });
    R.render(S, cam);
    if (!shown) { shown = true; stage.classList.add('m3d'); }
  }
  R.compile(S, cam); R.shadowMap.needsUpdate = true;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage.classList.remove('m3d'); shown = false; });
  cv.addEventListener('webglcontextrestored', () => { R.shadowMap.needsUpdate = true; dirty = true; });
  stage.prepend(cv); readZones(); addEventListener('resize', () => { key = ''; }); requestAnimationFrame(tick);
  window.__map3d = { S, R, cam, ground, st };
}
const seated = [];
const glass = new THREE.MeshStandardMaterial({ color: '#d5f0f5', transparent: true, opacity: .28, roughness: .08, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
if (map && stage && pm) (document.fonts?.ready || Promise.resolve()).then(() => { try { start(); } catch (e) { console.warn('[map3d]', e); stage.classList.remove('m3d'); } });
