/* Mặt tiền Nhà thuốc thực hành — CẢNH 3D thay cho hình vẽ phẳng (22/12/2026).
   Chỉ là LỚP HÌNH: khoá cửa, nhiệm vụ, giao hàng vẫn do app.js lo; cảnh này đọc trạng thái qua class của <body>
   (has-key, doors-open, m2-enter) và phần tử #m2Delivery. Máy không có WebGL thì hình vẽ SVG cũ vẫn hiện.
   LƯU Ý: không ghi DOM trong vòng vẽ (Safari trên iPhone sẽ bỏ cú chạm). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Batch, canvasTex, glass, person, pick, reseed, rnd, rr, sitPose, walkPose } from '/js/3d/kit.js?v=1';

const man = document.getElementById('facadeScreen'), body = document.body;
const TR = '#1f8f86', DK = '#12665f', OFF = '#f7f9f7', FONT = '"Baloo 2",Nunito,sans-serif';
const W = 11.4, H = 3.15, SH = 1.5, D = 4.2, HP = Math.PI / 2;                 // bề ngang, cao tầng trệt, cao biển, sâu

function start() {
  const cv = document.createElement('canvas'); cv.id = 'mat3d'; cv.setAttribute('aria-hidden', 'true');
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return; }
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  reseed(11);
  const S = new THREE.Scene();
  S.background = canvasTex(4, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5fb4e8'); g.addColorStop(.55, '#b5e0f4'); g.addColorStop(1, '#f3f6e6'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); });
  const pg = new THREE.PMREMGenerator(R); S.environment = pg.fromScene(new RoomEnvironment(), .04).texture; pg.dispose();
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, .5, 120);
  const sun = new THREE.DirectionalLight('#fff0d2', 2.5); sun.position.set(-8, 13, 13); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -9, near: 2, far: 46 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  S.add(sun, new THREE.HemisphereLight('#dff0ff', '#cdbf9f', .6));
  const den = new THREE.PointLight('#fff3d6', 26, 11, 1.7); den.position.set(0, 2.8, -1.7); S.add(den);
  const add = (b, g = S, bong = true) => { const q = new THREE.Group(); b.into(q, bong); g.add(q); return q; };
  const tam = (w, h, map, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: !!o.t }));
  const nen = (w, d, x, z, y, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ roughness: .92, envMapIntensity: .5, ...o })); m.rotation.x = -HP; m.position.set(x, y, z); m.receiveShadow = true; S.add(m); return m; };

  /* ---------- đường phố ---------- */
  const gach = canvasTex(256, 256, (x) => { x.fillStyle = '#cfc6b5'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = pick(['#e6dfd1', '#ded6c6', '#eae4d8', '#e2d9c8']); x.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); } });
  gach.wrapS = gach.wrapT = THREE.RepeatWrapping; gach.repeat.set(36, 1.7); gach.anisotropy = 8;
  nen(90, 26, 0, 23.5, -.05, { map: gach.clone() });
  nen(90, 60, 0, -30, -.03, { color: '#8fc470' }); nen(80, 3.3, 0, 1.55, 0, { map: gach }); nen(80, 7.4, 0, 6.85, -.1, { color: '#59616c' });
  const pho = new Batch();
  pho.box(80, .14, .2, '#f3f0e8', 0, -.1, 3.22);
  for (let i = -12; i < 13; i++) pho.box(1.4, .01, .12, '#fbf6df', i * 3.1 + .6, -.1, 5.5);
  for (let i = 0; i < 6; i++) pho.box(.42, .01, 1.7, '#ffffff', 7.4 + i * .78, -.1, 4.35);                    // vạch sang đường
  const la = ['#5fb45f', '#4ba353', '#78c86c', '#69bd62'];
  const cay = (x, z, k) => { const h = 1.9 * k; pho.cyl(.08 * k, .13 * k, h, '#8a6244', x, 0, z, { n: 8 }); pho.box(1, .08, 1, '#b9ad97', x, 0, z); pho.box(.84, .1, .84, '#6a4a34', x, 0, z); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .55 * k : 0; pho.geo(new THREE.IcosahedronGeometry((.78 - i * .03) * k, 2), pick(la), x + Math.cos(a) * r, h + (.35 + (i % 3) * .42) * k, z + Math.sin(a) * r * .8, { m: 'leaf' }); } };
  cay(-7.15, 1.95, 1.05); cay(7.05, 1.95, 1); cay(-13.6, 2, 1.1); cay(14.4, 2, 1.1);
  const bon = (x, z, w) => { pho.box(w, .34, .56, '#ffffff', x, 0, z, { r: .05 }); pho.box(w - .1, .03, .46, '#5d4231', x, .33, z); for (let i = 0; i < w * 10; i++) { const fx = x - w / 2 + .12 + rnd(w - .24), fz = z + rnd(-.16, .16), r = rnd(.09, .16); pho.geo(new THREE.IcosahedronGeometry(r, 1), pick(la), fx, .38 + r * .5, fz, { m: 'leaf' }); if (i % 2) pho.ball(.045, pick(['#ff7aa2', '#ffd166', '#ffffff', '#ff9d5c', '#c58bff']), fx + rnd(-.06, .06), .5 + r, fz + .07, { n: 7, k: 5 }); } };
  bon(-3.75, .5, 3.3); bon(3.75, .5, 3.3);
  for (const s of [-1, 1]) {                                                                                   // cột đèn, ghế
    const x = s * 9.6; pho.cyl(.05, .08, 3.5, '#2f4456', x, 0, 2.75, { m: 'metal' }); pho.box(.9, .06, .06, '#2f4456', x - s * .4, 3.45, 2.75, { m: 'metal' }); pho.box(.42, .07, .2, '#fff6cf', x - s * .72, 3.38, 2.75, { m: 'glow' });
  }
  pho.box(1.7, .07, .44, '#c98f56', -9.1, .44, 1.1, { r: .02 }); pho.box(1.7, .36, .06, '#c98f56', -9.1, .62, .9, { r: .02, rx: -.15 }); for (const k of [-.7, .7]) pho.box(.07, .44, .42, '#2f4456', -9.1 + k, 0, 1.1);
  add(pho);

  /* ---------- nhà hàng xóm (nhà ống) ---------- */
  const nha = new Batch();
  const ong = (x, w, tang, mau, vien, mai) => {
    const h = tang * 2.65 + .4; nha.box(w - .06, h, 4, mau, x, 0, -2.15); nha.box(w + .1, .16, 4.2, vien, x, h, -2.12);
    nha.box(w - .5, 1.95, .05, '#59707d', x, .1, -.13); for (let i = 0; i < 7; i++) nha.box(w - .5, .015, .06, '#48606d', x, .35 + i * .25, -.125);     // cửa cuốn
    nha.box(w - .1, .1, 1.1, mai, x, 2.3, .32, { rx: .22 }); for (let i = 0; i < 5; i += 2) nha.box((w - .1) / 5, .104, 1.11, '#ffffff', x - (w - .1) / 2 + (i + .5) * (w - .1) / 5, 2.3, .32, { rx: .22 });
    for (let t = 1; t < tang; t++) {
      const y = t * 2.65 + .3; nha.box(w - .3, .12, .8, vien, x, y - .15, .15); for (let i = 0; i <= 8; i++) nha.box(.03, .62, .03, '#ffffff', x - (w - .4) / 2 + i * (w - .4) / 8, y - .03, .5); nha.box(w - .34, .05, .06, '#ffffff', x, y + .58, .5);
      for (const k of [-1, 1]) { nha.box(.92, 1.62, .06, '#ffffff', x + k * .58, y, -.13); nha.box(.78, 1.46, .07, '#8cc3d6', x + k * .58, y + .08, -.125, { m: 'gloss' }); nha.box(.04, 1.46, .08, '#ffffff', x + k * .58, y + .08, -.12); }
      for (let i = 0; i < 4; i++) nha.geo(new THREE.IcosahedronGeometry(rnd(.14, .22), 1), pick(la), x + rnd(-.9, .9), y + .16, .3, { m: 'leaf' });
    }
  };
  ong(-7.75, 3.4, 3, '#f7d9a8', '#ffffff', '#e8794f'); ong(-11.4, 3.6, 2, '#bfe0d8', '#ffffff', '#4d9f8f'); ong(-15.2, 3.7, 3, '#f3c4bd', '#ffffff', '#d9626a');
  ong(7.75, 3.4, 2, '#f6c9b7', '#ffffff', '#d9626a'); ong(11.4, 3.6, 3, '#cfdcf2', '#ffffff', '#5b83c9'); ong(15.2, 3.7, 2, '#f5e3a9', '#ffffff', '#e0a339');
  for (let i = 0; i < 16; i++) nha.geo(new THREE.IcosahedronGeometry(rnd(1.3, 2.1), 1), pick(la), -6 + i * .8, 3.6 + rnd(1.3), -7.4 + rnd(-.8, .8), { m: 'leaf' });   // hàng cây sau nhà
  add(nha);

  /* ---------- nhà thuốc: khung ---------- */
  const tiem = new Batch(), X = W / 2, SX = 1.5;                                                              // SX: nửa khoang cửa
  tiem.box(W, .1, D + .3, '#ece7dc', 0, 0, -D / 2 + .1); tiem.box(W, H, .12, '#e9f3f0', 0, .1, -D);
  for (const s of [-1, 1]) { tiem.box(.34, H + .1, D, OFF, s * (X - .17), 0, -D / 2); tiem.box(.4, H, .4, TR, s * (X - .19), .1, -.12, { r: .05, m: 'gloss' }); }
  tiem.box(W, .12, D, '#ffffff', 0, H, -D / 2);
  tiem.box(W + .36, SH, .46, TR, 0, H + .05, -.1, { r: .08, m: 'gloss' }); tiem.box(W + .5, .12, .62, '#ffffff', 0, H + SH + .03, -.1, { r: .03 }); tiem.box(W + .5, .1, .62, '#ffffff', 0, H - .02, -.1, { r: .03 });
  tiem.box(W + .2, .05, .05, '#fff3c4', 0, H - .03, .2, { m: 'glow' }); tiem.box(W, .5, D - .3, OFF, 0, H + .1, -D / 2 - .2);
  for (let i = 0; i < 34; i++) tiem.geo(new THREE.IcosahedronGeometry(rnd(.16, .3), 1), pick(la), -X + .3 + i * (W - .6) / 33, H + SH + .24, -.42 + rnd(-.1, .1), { m: 'leaf' });   // vườn mái
  for (const s of [-1, 1]) {                                                                                   // vách kính cố định
    const w = X - .36 - SX, cx = s * (SX + w / 2);
    tiem.box(w, .42, .12, '#ffffff', cx, .1, -.1, { r: .02 }); tiem.box(w, .08, .14, TR, cx, .5, -.1); tiem.box(w, .1, .14, TR, cx, H - .02, -.1);
    for (let i = 0; i < 3; i++) tiem.box(.08, H - .1, .14, TR, s * (SX + i * w / 2), .1, -.1, { m: 'gloss' });
    const k = new THREE.Mesh(new THREE.PlaneGeometry(w, H - .6), glass); k.position.set(cx, .58 + (H - .6) / 2, -.1); S.add(k);
    // mái hiên sọc
    for (let i = 0; i < 9; i++) tiem.box(w / 9 + .003, .05, .92, i % 2 ? '#ffffff' : '#35a99c', cx - w / 2 + (i + .5) * w / 9, H - .32, .4, { rx: .36 });
    for (let i = 0; i < 9; i++) tiem.box(w / 9 + .003, .17, .03, i % 2 ? '#ffffff' : '#35a99c', cx - w / 2 + (i + .5) * w / 9, H - .6, .82, { r: .012 });
    // chậu cây hai bên cửa
    tiem.cyl(.24, .18, .46, '#ffffff', s * 1.92, .02, .55, { m: 'gloss' }); for (let i = 0; i < 9; i++) tiem.geo(new THREE.IcosahedronGeometry(.26 - i * .014, 1), pick(la), s * 1.92 + Math.cos(i * 2.4) * .1, .58 + i * .12, .55 + Math.sin(i * 2.4) * .1, { m: 'leaf' });
    tiem.cyl(.045, .045, .62, '#dfe7e8', s * 1.32, .1, -.02 + .1, { m: 'metal' });
  }
  tiem.box(SX * 2 + .1, .16, .2, TR, 0, H - .3, -.1, { m: 'gloss' }); tiem.box(SX * 2, .06, .9, '#d9dedb', 0, 0, .28);
  for (const s of [-1, 1]) tiem.box(.1, H - .2, .2, TR, s * SX, .1, -.1, { m: 'gloss' });

  add(tiem);

  /* ---------- bên trong ---------- */
  const o = new Batch(), mauHop = ['#ffffff', '#dfeaf7', '#5b8def', '#2f63c9', '#f4f6fa', '#e8543f', '#9cc3f5', '#f6c445', '#3fae6a', '#f29f3d', '#8fd3a5', '#b98be0'];
  const ke = (cx, w, mau, z = -D + .36) => {
    o.box(w, 2.5, .05, '#ffffff', cx, .1, z - .22); o.box(w, .5, .46, mau, cx, .1, z, { r: .02, m: 'gloss' }); for (const k of [-1, 1]) o.box(.05, 2.5, .44, mau, cx + k * w / 2, .1, z, { m: 'gloss' });
    for (let t = 0; t < 4; t++) { const y = .66 + t * .48; o.box(w, .03, .42, '#ffffff', cx, y, z); o.box(w - .1, .02, .03, '#fffbe6', cx, y + .43, z + .16, { m: 'glow' }); for (let x = cx - w / 2 + .07; x < cx + w / 2 - .14;) { const a = rnd(.09, .18), h = rnd(.2, .36), c = pick(mauHop); o.box(a, h, .18, c, x + a / 2, y + .03, z + .04); if (rnd() < .5) o.box(a * .8, h * .25, .005, c === '#ffffff' ? '#2f63c9' : '#ffffff', x + a / 2, y + .03 + h * .5, z + .133); x += a + .015; } }
    o.box(w, .3, .4, mau, cx, 2.6, z, { m: 'gloss' });
  };
  ke(-3.75, 2.7, '#2f7fd8'); ke(0, 2.3, '#1f8f86'); ke(3.75, 2.7, '#2f9d58');
  o.box(4.6, .92, .62, '#ffffff', 0, .1, -2.35, { r: .05, m: 'gloss' }); o.box(4.8, .06, .74, '#e2b77e', 0, 1.02, -2.35, { r: .02 }); o.box(4.5, .5, .02, '#35a99c', 0, .3, -2.03, { r: .01 });
  o.box(.6, .4, .03, '#1c2530', -1.35, 1.22, -2.4, { r: .01, m: 'gloss', ry: .2 }); o.box(.06, .16, .06, '#1c2530', -1.35, 1.08, -2.42); o.box(.3, .16, .24, '#2b3440', 1.35, 1.08, -2.4, { r: .03 });
  for (const s of [-1, 1]) { o.box(1.5, .5, .06, '#8ad0c6', s * 3.5, .1, -1.15); o.box(1.5, .09, .5, '#35a99c', s * 3.5, .48, -1.0, { r: .03 }); o.box(1.5, .5, .08, '#35a99c', s * 3.5, .6, -1.25, { r: .03 }); }
  for (const x of [-3.6, 0, 3.6]) o.box(2.2, .04, .34, '#fffdf0', x, H - .06, -1.7, { m: 'glow' });
  add(o, S, false);
  const ds = person({ doctor: true }); ds.position.set(.35, .1, -2.95); S.add(ds); ds.traverse((m) => { m.castShadow = false; });

  /* ---------- biển hiệu ---------- */
  const bien = canvasTex(2048, 256, () => {}), vebien = (logo) => {
    const x = bien.image.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#259d92'); g.addColorStop(1, '#167269'); x.fillStyle = g; x.fillRect(0, 0, 2048, 256);
    x.fillStyle = '#ffffff'; rr(x, 34, 20, 216, 216, 26); if (logo) x.drawImage(logo, 44, 30, 196, 196);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '10px'; x.fillStyle = '#ffffff'; x.font = `800 128px ${FONT}`; x.fillText('NHÀ THUỐC', 1016, 94); x.letterSpacing = '14px'; x.fillStyle = '#ffe9a6'; x.font = `800 74px ${FONT}`; x.fillText('THỰC HÀNH', 1016, 200);
    x.letterSpacing = '0px'; x.fillStyle = '#ffd766'; x.beginPath(); x.arc(1900, 128, 108, 0, 7); x.fill(); x.fillStyle = '#12665f'; x.beginPath(); x.arc(1900, 128, 97, 0, 7); x.fill();
    x.fillStyle = '#ffffff'; x.font = `800 29px ${FONT}`; x.fillText('ĐẠT CHUẨN', 1900, 88); x.fillStyle = '#ffd766'; x.font = `800 84px ${FONT}`; x.fillText('GPP', 1900, 152); bien.needsUpdate = true;
  };
  vebien(); const anh = new Image(); anh.onload = () => vebien(anh); anh.src = '/img/gpp/logo-cdyt-hanoi.jpg';
  bien.anisotropy = 8; const tb = tam(W - .1, (W - .1) / 8, bien); tb.position.set(0, H + .05 + SH / 2, .136); S.add(tb);
  const thap = new THREE.Group(); { const b = new Batch(); b.box(.6, .08, .08, '#dfe7e8', -.3, .1, 0, { m: 'metal' }); b.box(.34, 1, .16, '#2fd08f', .3, -.36, 0, { r: .06, m: 'glow' }); b.box(1, .34, .165, '#2fd08f', .3, -.03, 0, { r: .06, m: 'glow' }); b.into(thap); } thap.position.set(X + .3, H - .62, .45); S.add(thap);   // chữ thập xanh
  // tờ dán kính
  const to = (w, h, ve, x, y) => { const m = tam(w, h, canvasTex(Math.round(w * 300), Math.round(h * 300), ve)); m.position.set(x, y, -.08); S.add(m); };
  const the = (mau, dong) => (x, a, b) => { x.fillStyle = '#fff'; rr(x, 0, 0, a, b, 18); x.fillStyle = mau; rr(x, 9, 9, a - 18, b - 18, 12); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; dong.forEach(([t, cỡ, y]) => { x.font = `800 ${cỡ}px ${FONT}`; x.fillText(t, a / 2, b * y); }); };
  to(.8, .8, the('#2f7fd8', [['Tư vấn', 52, .36], ['dùng thuốc', 40, .66]]), -4.55, 1.6); to(.8, .8, the('#e8794f', [['MỞ CỬA', 50, .34], ['7:00 – 21:00', 36, .66]]), 4.55, 1.6);

  /* ---------- cửa trượt ---------- */
  const canh = [-1, 1].map((s) => {
    const g = new THREE.Group(), w = SX - .02, b = new Batch(), c = s * w / 2;
    for (const k of [-1, 1]) b.box(.07, H - .42, .06, '#eef4f3', c + k * (w / 2 - .035), .1, 0, { m: 'metal' }); b.box(w, .08, .06, '#eef4f3', c, .1, 0, { m: 'metal' }); b.box(w, .08, .06, '#eef4f3', c, H - .4, 0, { m: 'metal' });
    b.box(.045, .8, .07, '#ffffff', s * .16, 1.02, .07, { r: .02, m: 'gloss' }); b.into(g); const k = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, H - .55), glass); k.position.set(c, .15 + (H - .5) / 2, 0); g.add(k);
    const d = tam(.62, .62, canvasTex(192, 192, (x) => { x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(96, 96, 92, 0, 7); x.fill(); x.fillStyle = '#1f9d74'; rr(x, 78, 34, 36, 124, 8); rr(x, 34, 78, 124, 36, 8); }), { t: true }); d.position.set(c, 1.72, .03); g.add(d);
    g.position.set(s * .01, 0, -.02); g.userData = { x: s * .01, s }; S.add(g); return g;
  });
  const khoa = new THREE.Group(); { const b = new Batch(); b.box(.34, .3, .12, '#f2b632', 0, 0, 0, { r: .05, m: 'gloss' }); b.geo(new THREE.TorusGeometry(.12, .032, 8, 20, Math.PI), '#aab6bf', 0, .3, 0, { m: 'metal' }); b.cyl(.035, .035, .02, '#6a4a10', 0, .16, .06, { rx: HP }); b.into(khoa); } khoa.position.set(0, 1.08, .16); S.add(khoa);
  const tham = nen(2.3, 1, 0, .95, .012, { transparent: true, map: canvasTex(460, 200, (x) => { x.fillStyle = '#178058'; rr(x, 0, 0, 460, 200, 26); x.strokeStyle = '#bff0da'; x.lineWidth = 6; x.beginPath(); x.roundRect(14, 14, 432, 172, 18); x.stroke(); x.fillStyle = '#fff'; x.font = `800 62px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('XIN CHÀO', 230, 106); }) });

  /* ---------- bảng hai trò chơi (trước khi có chìa khoá) ---------- */
  const bang = new THREE.Group(), BW = 2.7, BH = 1.5;
  { const b = new Batch(); b.box(BW + .14, BH + .14, .08, '#e08c14', 0, .2, -.05, { r: .05 }); for (const k of [-1, 1]) b.box(.09, .5, .5, '#8a5a1a', k * 1.05, 0, -.1); b.into(bang);
    const t = canvasTex(1080, 600, (x) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 1080, 600); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1f3b63'; x.font = `800 74px ${FONT}`; x.fillText('SẢNH TIỀN THỰC HÀNH GPP', 540, 104); 
      [['#ffc93c', '#4a3200', 'Pharma', 'Crush', 44], ['#4fbe6b', '#ffffff', 'Pharma', 'Sort', 552]].forEach(([m, c, a, b2, l]) => { x.fillStyle = m; rr(x, l, 196, 484, 358, 40); x.fillStyle = c; x.font = `800 66px ${FONT}`; x.fillText(a, l + 242, 304); x.font = `800 128px ${FONT}`; x.fillText(b2, l + 242, 428); }); });
    t.anisotropy = 8; const m = tam(BW, BH, t); m.position.set(0, .27 + BH / 2, 0); bang.add(m); bang.userData.mat = m; bang.position.set(-3.7, 0, 2.05); bang.rotation.set(-.08, .1, 0); S.add(bang); }

  /* ---------- xe cộ, người đi đường ---------- */
  const bongT = canvasTex(64, 64, (x) => { const q = x.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(15,28,40,.55)'); q.addColorStop(1, 'rgba(15,28,40,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
  const bong = (g, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: bongT, transparent: true, depthWrite: false })); m.rotation.x = -HP; m.position.y = .015; g.add(m); };
  const tat = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); return g; };
  const banh = (b, x, z, r = .3) => { b.cyl(r, r, .2, '#23272d', x, r - .1, z, { rx: HP, n: 18 }); b.cyl(r * .55, r * .55, .21, '#d5dce2', x, r - .105, z, { rx: HP, n: 14, m: 'metal' }); };
  const oto = (mau, taxi) => {                                                                                 // đầu xe hướng +x
    const g = new THREE.Group(), b = new Batch(); b.box(3.7, .56, 1.56, mau, 0, .28, 0, { r: .2, m: 'gloss' }); b.box(2.05, .56, 1.38, mau, -.2, .78, 0, { r: .2, m: 'gloss' });
    b.box(1.8, .36, 1.4, '#24394a', -.2, .87, 0, { r: .1, m: 'gloss' }); b.box(2.09, .3, 1.2, '#24394a', -.2, .87, 0, { r: .1, m: 'gloss' }); b.box(.08, .4, 1.42, mau, -.2, .85, 0);
    for (const x of [-1.15, 1.15]) for (const z of [-.72, .72]) banh(b, x, z); for (const z of [-.52, .52]) { b.box(.05, .14, .3, '#fff6cf', 1.83, .56, z, { m: 'glow' }); b.box(.05, .12, .3, '#e8433a', -1.83, .58, z, { m: 'glow' }); }
    b.box(3.5, .06, 1.6, '#39434d', 0, .3, 0); if (taxi) b.box(.5, .16, .22, '#ffffff', -.2, 1.34, 0, { r: .04, m: 'glow' }); b.into(g); bong(g, 4.6, 2.5); return tat(g);
  };
  const van = () => {
    const g = new THREE.Group(), b = new Batch(); b.box(4.4, 1.5, 1.72, '#ffffff', -.15, .32, 0, { r: .2, m: 'gloss' }); b.box(1, .8, 1.68, '#ffffff', 2.05, .32, 0, { r: .24, m: 'gloss' }); b.box(.86, .62, 1.6, '#24394a', 1.68, 1.02, 0, { r: .16, m: 'gloss' });
    b.box(4.3, .2, 1.75, TR, -.1, .62, 0, { r: .02, m: 'gloss' }); b.box(1.5, 1.12, .03, '#2b333c', -.95, .5, .86); for (const x of [-1.5, 1.6]) for (const z of [-.8, .8]) banh(b, x, z, .34); for (const z of [-.55, .55]) b.box(.05, .16, .3, '#fff6cf', 2.53, .7, z, { m: 'glow' }); b.into(g);
    const t = tam(1.35, .42, canvasTex(420, 130, (x) => { x.fillStyle = '#12665f'; x.font = `800 66px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GIAO HÀNG', 210, 70); }), { t: true }); t.position.set(.72, 1.3, .868); g.add(t);
    const h = new THREE.Group(); thung(h, .74); h.position.set(-.95, .56, .74); g.add(h); g.userData.thung = h; bong(g, 5.4, 2.7); return tat(g);
  };
  function thung(g, k) { const b = new Batch(); b.box(k, k * .8, k * .7, '#cf9b62', 0, 0, 0, { r: .02 }); b.box(k * .16, k * .805, k * .705, '#ecd3a6', 0, 0, 0); b.box(k * .3, k * .2, .01, '#ffffff', -k * .28, k * .42, k * .352); b.into(g); }
  const xeMay = (mau, ao, hop) => {
    const g = new THREE.Group(), b = new Batch(); for (const x of [-.6, .62]) banh(b, x, 0, .27); b.box(1, .2, .32, mau, -.12, .34, 0, { r: .09, m: 'gloss' }); b.box(.62, .22, .34, mau, -.42, .5, 0, { r: .1, m: 'gloss' }); b.box(.72, .09, .3, '#22262b', -.3, .72, 0, { r: .04 });
    b.box(.14, .72, .3, mau, .5, .3, 0, { r: .06, rz: .28, m: 'gloss' }); b.cyl(.025, .025, .46, '#c5ced6', .5, .72, 0, { rz: .28, m: 'metal' }); b.box(.05, .05, .56, '#22262b', .4, 1.1, 0); b.ball(.08, '#fff6cf', .56, .98, 0, { m: 'glow' }); b.into(g);
    const p = person({ coat: ao, leg: '#34435c', k: .95 }); sitPose(p); p.rotation.y = HP; p.position.set(-.2, .32, 0); p.userData.legs.forEach(([a]) => { a.rotation.x = -1.2; }); p.userData.arms.forEach(([a, f]) => { a.rotation.x = -.95; f.rotation.x = -.35; }); g.add(p);
    const m = new Batch(); m.geo(new THREE.SphereGeometry(.19, 18, 10, 0, 7, 0, 1.75), mau, 0, .03, -.005, { m: 'gloss' }); m.into(p.userData.head);
    if (hop) { const h = new THREE.Group(); thung(h, .56); h.position.set(-.78, .74, 0); g.add(h); g.userData.thung = h; } bong(g, 2, 1); return tat(g);
  };
  const cho = () => { const g = new THREE.Group(), b = new Batch(); b.box(.42, .2, .18, '#c98f56', 0, .2, 0, { r: .08 }); b.box(.2, .19, .18, '#c98f56', .28, .32, 0, { r: .07 }); b.box(.1, .08, .1, '#8a5a34', .4, .33, 0, { r: .03 }); for (const x of [-.14, .14]) for (const z of [-.06, .06]) b.box(.05, .22, .05, '#c98f56', x, 0, z); b.box(.04, .2, .04, '#c98f56', -.24, .32, 0, { rz: .5 }); b.into(g); bong(g, .8, .5); return tat(g); };
  const DV = [];                                                                                              // diễn viên: {g, z, v, L}
  const them = (g, z, v, x, L = 13, di) => { g.position.set(x, z > 3.3 ? -.1 : 0, z); g.rotation.y = di ? (v > 0 ? HP : -HP) : v > 0 ? 0 : Math.PI; S.add(g); DV.push({ g, v, L, di }); return g; };
  them(oto('#e2574c'), 4.35, 3.6, -3, 19); them(xeMay('#3f7fd8', '#f1c232'), 4.55, 4.4, -17, 19); them(oto('#ffd34d', true), 6.7, -3.9, 9, 19); them(xeMay('#e8543f', '#6cc3a0'), 6.5, -4.6, -8, 19);
  const ng = (opt, z, v, x) => { const p = person(opt); bong(p, .95, .95); tat(p); return them(p, z, v, x, 13, true); };
  ng({ coat: '#4f86d9', leg: '#33445c' }, 2.45, .95, -6); ng({ coat: '#e0689a', leg: '#6a3553', hair: '#3a2418', long: true }, 1.7, -.85, 7.5); const be = ng({ coat: '#f0a63a', leg: '#3d6b8a', k: .68 }, 2.1, .7, 4.2); const cun = them(cho(), 2.35, .7, 5, 13); cun.userData.theo = be;
  const xeGiao = { van: van(), may: xeMay('#2a9df4', '#e67e22', true) }; for (const k in xeGiao) { xeGiao[k].visible = false; xeGiao[k].position.set(30, -.1, 4.35); xeGiao[k].rotation.y = Math.PI; if (k === 'van') { xeGiao[k].rotation.y = 0; } S.add(xeGiao[k]); }
  const mayTroi = [[-9, 9.6, -24, 1], [6, 11, -27, 1.3], [17, 8.6, -25, .9]].map(([x, y, z, k]) => { const b = new Batch(); for (const [a, c, r] of [[-1.5, 0, .8], [-.5, .35, 1.1], [.7, .2, 1], [1.7, -.05, .7]]) b.ball(r, '#ffffff', a, c, 0, { m: 'glow', s: [1, .72, .6] }); const g = add(b, S, false); g.position.set(x, y, z); g.scale.setScalar(k); return g; });

  /* mũi tên chỉ cửa */
  const ten = new THREE.Group(); new Batch().geo(new THREE.ConeGeometry(.26, .42, 4), '#ffb300', 0, .2, 0, { rx: Math.PI, m: 'glow' }).box(.17, .32, .17, '#ffb300', 0, .38, 0, { m: 'glow' }).into(ten, false); ten.position.set(0, 2.5, .7); S.add(ten);

  /* ---------- khung nhìn ---------- */
  const goc = { y: 2.35, z: 17 }; let mx = 0, my = 0, sx = 0, sy = 0, mo = 0, shown = false, last = 0;
  function fit() {
    const w = man.clientWidth, h = man.clientHeight; if (!w || !h) return; const a = w / h;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w * h)))); R.setSize(w, h, false); cam.aspect = a;
    goc.z = a < 1 ? 27 : 17; const can = a < 1 ? 12.9 : 17.4, cao = 8.5;                                                             // bề ngang và bề cao tối thiểu phải thấy ở mặt tiền
    const f = Math.max(cao, can / a) / 2 / goc.z; cam.fov = Math.min(62, 2 * Math.atan(f) * 180 / Math.PI); goc.y = a < 1 ? .2 : 2.3; cam.updateProjectionMatrix();
  }
  const tia = new THREE.Raycaster(), P = new THREE.Vector2();
  const vungCua = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2 + .5, H + .2)); vungCua.position.set(0, H / 2, .3); vungCua.updateMatrixWorld();
  const cham = (e) => {
    const r = cv.getBoundingClientRect(); P.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); tia.setFromCamera(P, cam);
    if (bang.visible) { const t = tia.intersectObject(bang.userData.mat)[0]; if (t) return t.uv.y < .72 ? (t.uv.x < .5 ? 'crush' : 'sort') : 'bang'; }
    return tia.intersectObject(vungCua)[0] ? 'cua' : '';
  };
  cv.addEventListener('click', (e) => { const k = cham(e); if (k === 'cua') window.enterThroughDoors?.(); else if (k === 'crush' || k === 'sort') location.href = '/pharma-' + k; });
  let tro = ''; if (matchMedia('(hover: hover)').matches) man.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; const k = e.target === cv ? cham(e) : '', c = k && k !== 'bang' ? 'pointer' : ''; if (c !== tro) cv.style.cursor = tro = c; });

  let key = false, gh = null, ghOld = null;
  const doc = () => { key = body.classList.contains('has-key'); bang.visible = !key; khoa.visible = !key; ten.visible = key && (body.classList.contains('m2-enter') || body.classList.contains('key-fresh'));
    const d = document.getElementById('m2Delivery'); gh = d ? { k: d.querySelector('[aria-label^="Xe máy"]') ? 'may' : 'van', roi: d.classList.contains('leaving') } : null; };
  const mob = new MutationObserver(doc); mob.observe(body, { attributes: true, attributeFilter: ['class'] }); mob.observe(man, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  const visible = () => body.classList.contains('view-facade') && !document.hidden;
  function tick(ms) {
    requestAnimationFrame(tick); if (!visible()) { last = 0; return; }
    const dt = Math.min(.05, (ms - (last || ms)) / 1000 || .016), t = ms / 1000; last = ms;
    const dungXe = gh && !gh.roi;
    for (const a of DV) {
      if (a.g.userData.theo) { a.g.position.x = a.g.userData.theo.position.x + .75; a.g.position.y = Math.abs(Math.sin(t * 6)) * .03; continue; }
      const gan = !a.di && a.g.position.z < 5 && dungXe;                                                      // làn sát vỉa hè nhường chỗ xe giao hàng
      if (a.g.position.x * Math.sign(a.v) > a.L) { if (gan) continue; a.g.position.x = -Math.sign(a.v) * (a.L + rnd(6)); }
      a.g.position.x += a.v * dt * (gan ? 2.6 : 1);
      if (a.di) walkPose(a.g, t * Math.abs(a.v) * 5.2, .8);
    }
    for (const k in xeGiao) {
      const g = xeGiao[k], co = gh && gh.k === k; if (co && ghOld !== gh && !g.visible) { g.visible = true; g.position.x = -16; }
      if (!g.visible) continue; if (k === 'may') g.rotation.y = 0;
      const dich = co && !gh.roi ? 0 : 20, d = dich - g.position.x; g.position.x += dich ? 7 * dt : d * Math.min(1, dt * 1.9); if (g.position.x > 18) g.visible = false;
      const h = g.userData.thung; if (co && Math.abs(d) < .3) { const n = 1 + Math.abs(Math.sin(t * 3.4)) * .16; h.scale.setScalar(n); } else h.scale.setScalar(1);
    }
    ghOld = gh;
    mo += ((body.classList.contains('doors-open') ? 1 : 0) - mo) * Math.min(1, dt * 4.6); canh.forEach((c) => { c.position.x = c.userData.x + c.userData.s * (SX - .12) * mo; });
    ds.userData.arms[0][0].rotation.x = -2.5; ds.userData.arms[0][0].rotation.z = .35 + Math.sin(t * 5) * .22; ds.userData.head.rotation.y = Math.sin(t * .6) * .2;
    thap.rotation.y = Math.sin(t * .8) * .5; ten.position.y = 2.35 + Math.abs(Math.sin(t * 3)) * .28; ten.rotation.y = t * 2; khoa.rotation.y = Math.sin(t * 1.6) * .35;
    mayTroi.forEach((c, i) => { c.position.x += dt * (.12 + i * .04); if (c.position.x > 24) c.position.x = -24; });
    sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
    cam.position.set(sx * 1.6 * (1 - mo), 3.5 - sy * .6 - mo * 1.6, goc.z * (1 - mo * .53)); cam.lookAt(sx * .3, goc.y - mo * .4, 0);
    R.render(S, cam); if (!shown) { shown = true; man.classList.add('mt3d'); }
  }
  R.compile(S, cam); R.shadowMap.needsUpdate = true;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); man.classList.remove('mt3d'); shown = false; });
  cv.addEventListener('webglcontextrestored', () => { R.shadowMap.needsUpdate = true; });
  man.prepend(cv); doc(); fit(); new ResizeObserver(fit).observe(man); requestAnimationFrame(tick);
  window.__mat3d = { S, R, cam };
}
if (man) (document.fonts?.load ? Promise.race([document.fonts.load(`800 40px ${FONT}`, 'NHÀ THUỐC'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => {}).then(() => { try { start(); } catch (e) { console.warn('[mat3d]', e); man.classList.remove('mt3d'); } });
