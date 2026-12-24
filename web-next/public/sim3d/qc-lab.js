// ─────────────────────────────────────────────────────────────────────────
// Bàn kiểm nghiệm viên nén 3D (/qc-vien-nen): năm máy đặt cạnh nhau.
//   kl cân 20 viên · ra độ rã · dc độ cứng · mm độ mài mòn · hl đồng đều hàm lượng
//
// File này CHỈ VẼ. Mọi con số (khối lượng, phút rã, lực, hàm lượng…) do trang
// tính sẵn rồi đưa vào qua lo(); tiến độ mỗi phép thử đưa vào qua dat(id, 0..1).
// Chỉ vẽ lại khi có gì đổi nên điện thoại không nóng máy lúc đứng yên.
// Kích thước viên và màu viên phóng to cho dễ nhìn, không theo tỉ lệ máy.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rbox } from '/js/3d/kit.js?v=2';

const { PI, sin, cos, abs, min, max, floor, hypot, tan } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const em = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, doan = (t, a, b) => clamp((t - a) / (b - a));
const so = (v, d = 1) => v.toFixed(d).replace('.', ','), FONT = '"Be Vietnam Pro",Inter,system-ui,sans-serif';
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export const TRAM = ['kl', 'ra', 'dc', 'mm', 'hl'];
const CACH = 4.05, X = Object.fromEntries(TRAM.map((k, i) => [k, (i - 2) * CACH]));
const TEN = { kl: 'Cân', ra: 'Độ rã', dc: 'Độ cứng', mm: 'Mài mòn', hl: 'Hàm lượng' };

export function createQc(root, { onPick, onLost } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });      // ném lỗi nếu máy không có WebGL
  R.setPixelRatio(min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.92; root.append(R.domElement); R.domElement.style.touchAction = 'none';
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9dbcc0'); scene.fog = new THREE.Fog('#9dbcc0', 30, 70);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(R), 0.04).texture; pm.dispose();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 120), ctl = new OrbitControls(cam, R.domElement);
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.1, enablePan: false, minPolarAngle: 0.7, maxPolarAngle: 1.5 });

  // ── vật liệu dùng chung ──
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, envMapIntensity: 0.55, ...o });
  const m = {
    vo: mat('#f1f4f4', { roughness: 0.42 }), xam: mat('#c3cdd1'), den: mat('#2a343c', { roughness: 0.4 }), nhan: mat('#0f7f8c', { roughness: 0.45 }),
    thep: mat('#c9d1d6', { roughness: 0.26, metalness: 0.75 }), ban: mat('#51646c', { roughness: 0.42 }), tu: mat('#d8dfdf', { roughness: 0.6 }), go: mat('#c9a57a', { roughness: 0.7 }),
    kinh: new THREE.MeshStandardMaterial({ color: '#dff3f6', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }),
    vien: new THREE.LineBasicMaterial({ color: '#e6f6f8', transparent: true, opacity: 0.8 }),
  };
  const mesh = (g, mt, x = 0, y = 0, z = 0, p = scene) => { const e = new THREE.Mesh(g, mt); e.position.set(x, y, z); if (!mt.transparent) e.castShadow = e.receiveShadow = true; p.add(e); return e; };
  /** hộp bo góc, đáy đặt tại y */
  const hop = (w, h, d, mt, x, y, z, p, r = 0.05) => mesh(rbox(w, h, d, min(r, w / 2.01, h / 2.01, d / 2.01)), mt, x, y + h / 2, z, p);
  const tru = (r, h, mt, x, y, z, p, n = 40, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, n), mt, x, y + h / 2, z, p);
  const nhom = (x = 0, y = 0, z = 0, p = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  /** tấm kính có viền để thấy cạnh */
  const tamKinh = (w, h, p) => { const g = new THREE.PlaneGeometry(w, h), e = mesh(g, m.kinh, 0, 0, 0, p); e.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), m.vien)); return e; };
  /** màn hình máy: chỉ vẽ lại khi nội dung đổi */
  const man = (w, h, x, y, z, p, rx = 0, px = 300) => {
    const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const e = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), x, y, z, p); e.castShadow = false; e.rotation.x = rx; let cu = null;
    e.ve = (khoa, fn) => { if (khoa === cu) return; cu = khoa; k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#0c2229'; k.fillRect(0, 0, c.width, c.height); fn(k, c.width, c.height); t.needsUpdate = true; };
    e.chu = (to, nho, mau = '#8df0e0') => e.ve(`${to}|${nho}|${mau}`, (q, W, H) => { q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = mau; q.font = `700 ${H * 0.42}px ${FONT}`; while (q.measureText(to).width > W * 0.92) q.font = `700 ${parseFloat(q.font.split(' ')[1]) * 0.94}px ${FONT}`; q.fillText(to, W / 2, H * 0.4); q.fillStyle = '#b9d2d6'; q.font = `600 ${H * 0.21}px ${FONT}`; q.fillText(nho, W / 2, H * 0.8); });
    return e;
  };
  const den = (x, y, z, p, r = 0.045) => { const e = mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: '#93a4a9', toneMapped: false }), x, y, z, p); e.castShadow = false; return e; };
  const MAU = { cho: '#93a4a9', chay: '#f0b429', dat: '#23b07a', canh: '#f0b429', hong: '#e0483e' };

  // ── phòng ──
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8b09c', 0.55));
  const key = new THREE.DirectionalLight('#fff6e8', 2.1); key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.normalBias = 0.02; key.shadow.radius = 4; scene.add(key, key.target);
  const bong = (hep) => { Object.assign(key.shadow.camera, { left: -hep, right: hep, top: 4, bottom: -4, near: 1, far: 24 }); key.shadow.camera.updateProjectionMatrix(); }; bong(4);
  hop(23.4, 0.14, 3, m.ban, 0, -0.14, 0, scene, 0.05); hop(23, 1.9, 2.6, m.tu, 0, -2.1, -0.05, scene, 0.04);
  for (let i = 0; i < 10; i++) { hop(2.14, 1.62, 0.05, mat('#eef1f0', { roughness: 0.5 }), -10.3 + i * 2.29, -1.98, 1.27, scene, 0.03); hop(0.6, 0.05, 0.05, m.thep, -10.3 + i * 2.29, -0.62, 1.32, scene, 0.02); }
  const san = mesh(new THREE.PlaneGeometry(80, 30), mat('#b9c6c8', { roughness: 0.7 }), 0, -2.1, 8); san.rotation.x = -PI / 2;
  const tuong = mesh(new THREE.PlaneGeometry(80, 16), mat('#a3c3c6', { roughness: 0.95 }), 0, 5.9, -2.3); tuong.castShadow = false;
  hop(30, 1.05, 0.05, mat('#7fa9ae', { roughness: 0.35 }), 0, 0, -2.24, scene, 0.02);                                      // ốp chân tường
  { // kệ chai lọ trên tường
    const r = rng(11), mauChai = ['#8a4b22', '#8a4b22', '#e8eef0', '#2f7f8b', '#d9a441'].map((c) => mat(c, { roughness: 0.3 })), nap = mat('#f4f4f2'), nhanChai = mat('#fbfbf7', { roughness: 0.8 });
    const thanGeo = new THREE.CylinderGeometry(1, 1, 1, 20), dat = mauChai.map(() => []), naps = [], nhans = [];
    for (const [x0, n] of [[-9.6, 15], [1.6, 18]]) { hop(n * 0.46 + 0.3, 0.08, 0.62, m.go, x0 + n * 0.23 - 0.2, 2.62, -1.95, scene, 0.02);
      for (let i = 0; i < n; i++) { if (r() < 0.14) continue; const a = 0.11 + r() * 0.06, h = 0.34 + r() * 0.34, x = x0 + i * 0.46, z = -1.95 + r() * 0.1; dat[floor(r() * 5)].push([x, 2.7 + h / 2, z, a, h]); naps.push([x, 2.7 + h + 0.045, z, a * 0.62, 0.09]); nhans.push([x, 2.7 + h * 0.45, z, a * 1.03, h * 0.42]); } }
    const nhieu = (ds, mt) => { const im = new THREE.InstancedMesh(thanGeo, mt, ds.length), o = new THREE.Object3D(); ds.forEach(([x, y, z, a, h], i) => { o.position.set(x, y, z); o.scale.set(a, h, a); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; scene.add(im); };
    dat.forEach((d, i) => d.length && nhieu(d, mauChai[i])); nhieu(naps, nap); nhieu(nhans, nhanChai);
  }

  // ── viên thuốc ──
  const tietDien = (() => { const p = [[0, -0.42], [0.5, -0.38], [0.86, -0.27], [0.98, -0.2], [1, -0.14], [1, 0.14], [0.98, 0.2], [0.86, 0.27], [0.5, 0.38], [0, 0.42]].map((q) => new THREE.Vector2(...q)); return p; })();
  const geoVien = new THREE.LatheGeometry(tietDien, 32), geoManh = [0, 1, 2, 3, 4, 5].map((i) => new THREE.CylinderGeometry(1, 1, 0.62, 5, 1, false, i * PI / 3, PI / 3 - 0.06)), matVien = mat('#fbfaf5', { roughness: 0.6 });
  let co = V(0.12, 0.12, 0.12);                                                                                    // tỉ lệ viên của lô đang chọn
  const vien = (p) => mesh(geoVien, matVien, 0, 0, 0, p), doi = [];                                                // doi: hàm chỉnh lại khi đổi lô
  const D = { d: null, p: Object.fromEntries(TRAM.map((k) => [k, 0])) };
  const cung = (a, b, cao, t) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t) + sin(t * PI) * cao, lerp(a.z, b.z, t));

  const G = Object.fromEntries(TRAM.map((k) => [k, nhom(X[k])])), buoc = {};

  // ── 1. CÂN PHÂN TÍCH ─────────────────────────────────────────────────────
  {
    const g = G.kl; g.userData.id = 'kl';
    hop(1.5, 0.3, 1.7, m.vo, 0, 0, 0.05, g, 0.08); hop(1.5, 1.55, 0.3, m.vo, 0, 0.2, -0.68, g, 0.08); hop(1.5, 0.05, 0.05, m.nhan, 0, 0.33, 0.62, g, 0.02);
    tru(0.36, 0.05, m.thep, 0, 0.43, 0, g); tru(0.08, 0.14, m.thep, 0, 0.3, 0, g, 20); tru(0.5, 0.02, m.xam, 0, 0.3, 0, g);
    for (const x of [-0.68, 0.68]) { const k = tamKinh(1.1, 1.2, g); k.rotation.y = PI / 2; k.position.set(x, 0.92, 0.02); } { const k = tamKinh(1.36, 1.2, g); k.position.set(0, 0.92, 0.57); } hop(1.44, 0.06, 0.06, m.xam, 0, 1.5, 0.57, g, 0.02); for (const x of [-0.69, 0.69]) hop(0.06, 0.06, 1.2, m.xam, x, 1.5, 0, g, 0.02);
    const mh = man(0.98, 0.3, 0, 0.2, 0.905, g, -0.12);
    const khay = (x) => { hop(1.02, 0.07, 1.34, m.nhan, x, 0, 0.1, g, 0.03); const lo = []; for (let i = 0; i < 20; i++) lo.push(V(x - 0.36 + (i % 4) * 0.24, 0.075, -0.42 + floor(i / 4) * 0.26)); lo.forEach((q) => { const e = tru(0.1, 0.012, m.vo, q.x, 0.068, q.z, g, 24); e.castShadow = false; }); return lo; };
    const vao = khay(-1.42), ra = khay(1.42), dia = V(0, 0.48, 0), vs = vao.map(() => vien(g)), vong = ra.map((q) => { const e = mesh(new THREE.TorusGeometry(0.104, 0.014, 8, 28), new THREE.MeshBasicMaterial({ color: MAU.cho, toneMapped: false }), q.x, 0.088, q.z, g); e.rotation.x = PI / 2; e.castShadow = false; return e; });
    const kep = nhom(0, 0, 0, g); for (const s of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(0.022, 0.008, 1, 10), m.thep, s * 0.06, 0.5, 0, kep); e.rotation.z = s * 0.075; } hop(0.2, 0.1, 0.07, m.thep, 0, 0.95, 0, kep, 0.03); kep.rotation.set(0.25, 0, -0.3);
    buoc.kl = (p) => {
      const d = D.d, n = d.khoiLuong.length, i = min(n - 1, floor(p * n)), f = p >= 1 ? 1 : p * n - i, s = Math.min(1, 0.1 / max(co.x, co.z)); kep.visible = p > 0 && p < 1 && (f < 0.34 || f > 0.66);
      vs.forEach((v, j) => { v.visible = j < n; const cao = co.y * 0.42 * s; let q; if (p <= 0 || j > i) q = vao[j].clone(); else if (p >= 1 || j < i) q = ra[j].clone(); else q = f < 0.34 ? cung(vao[j], dia, 1.5, em(f / 0.3)) : f < 0.66 ? dia.clone() : cung(dia, ra[j], 1.5, em((f - 0.66) / 0.34)); q.y += cao; v.position.copy(q); v.scale.copy(co).multiplyScalar(s); if (j === i) kep.position.copy(q); });
      vong.forEach((v, j) => v.material.color.set(p >= 1 ? [MAU.dat, MAU.canh, MAU.hong][d.klMuc[j]] : j < i ? '#6cc7c0' : MAU.cho));
      const len = clamp((f - 0.32) / 0.12), can = p <= 0 ? 0 : p >= 1 ? d.klTb : f < 0.32 || f > 0.7 ? 0 : d.khoiLuong[i] * (len < 1 ? len * (1 + 0.04 * sin(len * 14)) : 1);
      mh.chu(`${so(can, 1)} mg`, p >= 1 ? `trung bình ${n} viên` : `viên ${p > 0 ? i + 1 : 0}/${n}`);
    };
  }

  // ── 2. MÁY THỬ ĐỘ RÃ ────────────────────────────────────────────────────
  {
    const g = G.ra; g.userData.id = 'ra';
    hop(2.1, 0.42, 1.7, m.vo, 0, 0, -0.05, g, 0.08); hop(0.42, 2.75, 0.4, m.vo, 0, 0.3, -0.78, g, 0.08); hop(0.36, 0.2, 1.05, m.vo, 0, 2.72, -0.42, g, 0.06); hop(1.86, 1.95, 0.08, mat('#17434f', { roughness: 0.75 }), 0, 0.4, -0.74, g, 0.03); hop(2.1, 0.05, 0.05, m.nhan, 0, 0.4, 0.76, g, 0.02);
    const mh = man(0.98, 0.29, -0.42, 0.21, 0.805, g, -0.04), leds = [0, 1, 2, 3, 4, 5].map((i) => den(0.32 + (i % 3) * 0.24, 0.29 - floor(i / 3) * 0.15, 0.81, g, 0.05));
    const coc = V(0, 0.42, 0.02), r0 = 0.72; tru(r0 + 0.06, 0.04, m.den, 0, 0.42, 0.02, g);
    const thanh = mesh(new THREE.CylinderGeometry(r0, r0, 1.5, 48, 1, true), m.kinh, coc.x, coc.y + 0.79, coc.z, g); thanh.renderOrder = 5; for (const y of [0.05, 1.54]) { const e = mesh(new THREE.TorusGeometry(r0, 0.014, 8, 56), new THREE.MeshStandardMaterial({ color: '#c8e2e6', roughness: 0.1, transparent: true, opacity: 0.8 }), coc.x, coc.y + y, coc.z, g); e.rotation.x = PI / 2; }
    const mNuoc = new THREE.MeshStandardMaterial({ color: '#5bb8dc', transparent: true, opacity: 0.34, roughness: 0.08, depthWrite: false }), nuoc = mesh(new THREE.CylinderGeometry(r0 - 0.02, r0 - 0.02, 1.2, 48), mNuoc, coc.x, coc.y + 0.65, coc.z, g); nuoc.renderOrder = 4;
    const mMat = new THREE.MeshStandardMaterial({ color: '#a7dcea', transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false }), mat1 = mesh(new THREE.CircleGeometry(r0 - 0.02, 48), mMat, coc.x, coc.y + 1.25, coc.z, g); mat1.rotation.x = -PI / 2; mat1.renderOrder = 6;
    const gio = nhom(coc.x, 0, coc.z, g); tru(0.03, 1.25, m.thep, 0, 0.98, 0, gio, 16); for (const y of [0, 0.86]) { const e = tru(0.58, 0.035, new THREE.MeshStandardMaterial({ color: '#e7f1f2', transparent: true, opacity: 0.75, roughness: 0.2 }), 0, y, 0, gio, 48); e.renderOrder = 2; } for (let i = 0; i < 3; i++) tru(0.014, 0.86, m.thep, cos(i * PI * 2 / 3 + PI / 6) * 0.53, 0, sin(i * PI * 2 / 3 + PI / 6) * 0.53, gio, 10);
    const ong = [0, 1, 2, 3, 4, 5].map((i) => { const a = i * PI / 3 + PI / 2, x = cos(a) * 0.34, z = sin(a) * 0.34, t = mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.88, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#eefcff', transparent: true, opacity: 0.24, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }), x, 0.45, z, gio); t.renderOrder = 3; const v = vien(gio), de = tru(0.125, 0.07, new THREE.MeshStandardMaterial({ color: '#9fb7c4', transparent: true, opacity: 0.85, roughness: 0.3 }), x, 0, z, gio, 24), luoi = tru(0.14, 0.012, m.thep, x, 0.034, z, gio, 24); luoi.castShadow = false; return { x, z, v, de }; });
    const N = 330, hat = new Float32Array(N * 3).fill(-9), hd = [...Array(N)].map(() => ({ s: 0 })), hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hat, 3)); const mh2 = new THREE.PointsMaterial({ color: '#ffffff', size: 0.035, transparent: true, opacity: 0.9, depthWrite: false }), pts = new THREE.Points(hg, mh2); pts.frustumCulled = false; pts.renderOrder = 7; g.add(pts); let hi = 0; const rr = rng(5);
    const can = mesh(new THREE.SphereGeometry(r0 - 0.06, 32, 12, 0, PI * 2, 0, PI / 2), matVien, coc.x, coc.y + 0.05, coc.z, g); can.scale.y = 0.001;
    let pha = 0;
    doi.push(() => { hat.fill(-9); hd.forEach((h) => { h.s = 0; }); hg.attributes.position.needsUpdate = true; mh2.color.copy(matVien.color); });
    buoc.ra = (p, dt) => {
      const d = D.d, chay = p > 0 && p < 1, acid = d.acid && p > 0 && p < d.pAcid, phut = d.phut(p), s = min(1, 0.12 / max(co.x, co.z)); if (chay) pha += dt * 5.6; const y = coc.y + 0.36 + (p > 0 ? sin(pha) * 0.13 : 0.62); gio.position.y = p > 0 ? lerp(coc.y + 0.98, y, em(p * 14)) : coc.y + 0.98; if (p >= 1) gio.position.y = coc.y + 0.36;
      let tan = 0; ong.forEach((o, i) => { const tr = d.raPhut[i], con = p <= 0 || acid ? 1 : clamp(1 - phut / tr), xong = con <= 0; tan += 1 - con; const k = s * (0.45 + 0.55 * con); o.v.visible = !xong; o.v.scale.copy(co).multiplyScalar(k); o.v.scale.y *= 0.6 + 0.4 * con; const nay = chay ? abs(sin(pha + i)) * 0.05 : 0; o.v.position.set(o.x, 0.046 + o.v.scale.y * 0.42 + nay, o.z); o.de.visible = d.dia && !acid; o.de.position.y = xong ? 0.09 : 0.075 + o.v.scale.y * 0.84 + nay; leds[i].material.color.set(p <= 0 ? MAU.cho : !xong ? MAU.chay : tr <= d.raGioiHan ? MAU.dat : MAU.hong);
        if (chay && !acid && con < 0.97 && !xong) for (let q = 0; q < 2; q++) { const h = hd[hi]; h.s = 1; h.v = 0.12 + rr() * 0.3; h.vx = (rr() - 0.5) * 0.12; h.vz = (rr() - 0.5) * 0.12; hat.set([coc.x + o.x + (rr() - 0.5) * 0.18, gio.position.y + 0.03, coc.z + o.z + (rr() - 0.5) * 0.18], hi * 3); hi = (hi + 1) % N; } });
      for (let i = 0; i < N; i++) if (hd[i].s) { const h = hd[i]; hat[i * 3] += h.vx * dt; hat[i * 3 + 1] -= h.v * dt; hat[i * 3 + 2] += h.vz * dt; const cx = hat[i * 3] - coc.x, cz = hat[i * 3 + 2] - coc.z, q = hypot(cx, cz); if (q > 0.64) { hat[i * 3] = coc.x + cx * 0.64 / q; hat[i * 3 + 2] = coc.z + cz * 0.64 / q; } if (hat[i * 3 + 1] < coc.y + 0.07) { h.s = 0; if (p >= 1) hat[i * 3 + 1] = -9; } } hg.attributes.position.needsUpdate = true;
      const duc = p > 0 ? tan / 6 : 0; can.visible = duc > 0.02; can.scale.y = 0.001 + duc * 0.07; mNuoc.color.set(acid ? '#e6c57a' : '#5bb8dc').lerp(matVien.color, duc * 0.5); mNuoc.opacity = 0.34 + duc * 0.16; mMat.color.set(acid ? '#f0dba0' : '#a7dcea');
      mh.chu(acid ? `${Math.round(p / d.pAcid * d.acid)} phút` : `${so(phut, 1)} phút`, d.acid ? (acid ? 'giai đoạn acid' : p > 0 ? 'giai đoạn đệm pH 6,8' : 'acid rồi đệm') : `${d.nhietDo} °C · ${d.chuKy} lần/phút`);
    };
  }

  // ── 3. MÁY ĐO ĐỘ CỨNG ───────────────────────────────────────────────────
  {
    const g = G.dc; g.userData.id = 'dc';
    hop(2.3, 0.5, 1.25, m.vo, 0, 0, -0.15, g, 0.09); hop(2.3, 0.05, 0.05, m.nhan, 0, 0.36, 0.47, g, 0.02); const mang = hop(1.7, 0.04, 0.5, m.den, 0, 0.49, 0.02, g, 0.02); mang.castShadow = false;
    const th = nhom(0, 0.42, -0.62, g); hop(1.6, 1.08, 0.22, m.vo, 0, 0, 0, th, 0.08); const mh = man(1.36, 0.78, 0, 0.6, 0.115, th, 0, 260);
    hop(0.34, 0.26, 0.44, m.thep, 0.53, 0.52, 0.02, g, 0.03); const ma = nhom(0, 0, 0, g); hop(0.24, 0.24, 0.4, m.thep, 0, 0.53, 0.02, ma, 0.03); const ti = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 20), m.thep, -0.4, 0.65, 0.02, ma); ti.rotation.z = PI / 2; hop(0.4, 0.34, 0.5, m.xam, -0.95, 0.5, 0.02, g, 0.05);
    hop(2.1, 0.06, 0.36, m.nhan, 0, 0, 0.9, g, 0.03); const cho = [...Array(10)].map((_, i) => V(-0.9 + i * 0.2, 0.06, 0.9)), vs = cho.map(() => vien(g));
    const khay = nhom(1.55, 0, 0.2, g); hop(0.62, 0.05, 0.8, m.xam, 0, 0, 0, khay, 0.02); for (const [w, d, x, z] of [[0.62, 0.04, 0, 0.4], [0.62, 0.04, 0, -0.4], [0.04, 0.8, 0.31, 0], [0.04, 0.8, -0.31, 0]]) hop(w, 0.16, d, m.xam, x, 0, z, khay, 0.015);
    const r = rng(23), manh = cho.map(() => geoManh.map((q) => { const e = mesh(q, matVien, 0, 0, 0, g); e.den = V(1.55 + (r() - 0.5) * 0.44, 0.06 + r() * 0.1, 0.2 + (r() - 0.5) * 0.6); e.xoay = V(r() * 3, r() * 6, r() * 3); return e; }));
    buoc.dc = (p) => {
      const d = D.d, n = d.doCung.length, i = min(n - 1, floor(p * n)), f = p >= 1 ? 1 : p * n - i, w = co.x, mk = 0.36, cho0 = V(mk - w, 0.53, 0.02), nghi = -0.38;
      const cham = mk - 2 * w - 0.12, ep = doan(f, 0.24, 0.34), vo = f >= 0.68; ma.position.x = p <= 0 || p >= 1 ? nghi : lerp(nghi, cham, em(ep)) + (f > 0.34 && !vo ? 0.012 * doan(f, 0.34, 0.68) : 0) - (vo ? (cham - nghi) * em(doan(f, 0.74, 0.96)) - 0.05 : 0);
      vs.forEach((v, j) => { const dang = p > 0 && p < 1 && j === i, cao = co.y * 0.42; v.visible = j < n && (p <= 0 || j > i || (dang && !vo)); v.scale.copy(co).multiplyScalar(dang ? 1 : min(1, 0.095 / co.x)); const q = dang ? cung(cho[j], cho0, 0.55, em(f / 0.22)) : cho[j]; v.position.set(q.x, q.y + (dang ? cao : cao * v.scale.x / co.x), q.z); });
      manh.forEach((ds, j) => ds.forEach((e, k) => { const xong = p >= 1 || j < i, dang = j === i && vo && p < 1; e.visible = p > 0 && j < n && (xong || dang); if (!e.visible) return; const t = xong ? 1 : doan(f, 0.68, 0.78), bay = xong ? 1 : em(doan(f, 0.82, 1)), a = k * PI / 3 + PI / 6, no = 0.09 * t; e.scale.copy(co); const x = cho0.x + sin(a) * no, z = cho0.z + cos(a) * no, y = cho0.y + co.y * 0.34; e.position.set(lerp(x, e.den.x, bay), lerp(y, e.den.y, bay) + sin(bay * PI) * 0.35, lerp(z, e.den.z, bay)); e.rotation.set(e.xoay.x * bay, e.xoay.y * bay + t * 0.2, e.xoay.z * bay); }));
      const luc = p <= 0 ? 0 : p >= 1 ? d.dcTb : d.doCung[i] * (f < 0.34 ? 0 : f < 0.68 ? doan(f, 0.34, 0.68) : 1), kh = `${Math.round(luc)}|${i}|${p > 0}|${p >= 1}`;
      mh.ve(kh + d.maLo, (c, W, H) => { c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#8df0e0'; c.font = `700 ${H * 0.3}px ${FONT}`; c.fillText(`${Math.round(luc)} N`, W * 0.06, H * 0.23); c.textAlign = 'right'; c.fillStyle = '#b9d2d6'; c.font = `600 ${H * 0.12}px ${FONT}`; c.fillText(p >= 1 ? 'trung bình' : `viên ${p > 0 ? i + 1 : 0}/${n}`, W * 0.94, H * 0.23); const x0 = W * 0.06, bw = W * 0.88 / n, day = H * 0.92, cao = H * 0.46; for (let j = 0; j < n; j++) { const da = p >= 1 || j < i || (j === i && vo); c.fillStyle = da ? '#3fc3b4' : j === i && p > 0 ? '#f0b429' : '#1d3f48'; const v = da ? d.doCung[j] : j === i && p > 0 ? luc : 0, h = max(3, cao * v / d.lucMax); c.fillRect(x0 + j * bw + 3, day - h, bw - 6, h); } });
    };
  }

  // ── 4. TRỐNG THỬ MÀI MÒN ────────────────────────────────────────────────
  {
    const g = G.mm; g.userData.id = 'mm'; const cy = 1.42, Rt = 0.92, sau = 0.36;
    hop(2, 0.4, 1.5, m.vo, 0, 0, -0.1, g, 0.08); hop(2, 0.05, 0.05, m.nhan, 0, 0.32, 0.64, g, 0.02); hop(1, 1.5, 0.5, m.vo, 0, 0.3, -0.72, g, 0.1); hop(2, 2, 0.08, mat('#17434f', { roughness: 0.75 }), 0, 0.42, -0.42, g, 0.04); const mh = man(1.2, 0.27, 0, 0.18, 0.655, g, -0.02);
    const truc = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 20), m.thep, 0, cy, -0.2, g); truc.rotation.x = PI / 2;
    const tr = nhom(0, cy, 0.08, g), vanh = new THREE.MeshStandardMaterial({ color: '#bfe0e4', roughness: 0.15, transparent: true, opacity: 0.85 }); { const e = mesh(new THREE.CylinderGeometry(Rt, Rt, sau, 64, 1, true), m.kinh, 0, 0, 0, tr); e.rotation.x = PI / 2; e.renderOrder = 4; } for (const z of [-sau / 2, sau / 2]) { mesh(new THREE.TorusGeometry(Rt, 0.026, 10, 72), vanh, 0, 0, z, tr); const e = mesh(new THREE.CircleGeometry(Rt, 64), m.kinh, 0, 0, z, tr); e.renderOrder = z > 0 ? 6 : 1; }
    const bac = mesh(new THREE.CylinderGeometry(0.13, 0.13, sau + 0.1, 28), m.nhan, 0, 0, 0, tr); bac.rotation.x = PI / 2;
    const canh = new THREE.CatmullRomCurve3([[0.12, 0.02], [0.36, 0.2], [0.62, 0.22], [0.82, 0.08], [0.9, -0.08]].map(([x, y]) => V(x, y, 0))); { const k = canh.getPoints(24), v = [], id = []; k.forEach((q, i) => { v.push(q.x, q.y, -sau / 2 + 0.02, q.x, q.y, sau / 2 - 0.02); if (i) { const a = i * 2; id.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.setIndex(id); gg.computeVertexNormals(); mesh(gg, mat('#e9b949', { side: THREE.DoubleSide, roughness: 0.4 }), 0, 0, 0, tr); }
    const MAX = 80, im = new THREE.InstancedMesh(geoVien, matVien, MAX); im.castShadow = true; im.frustumCulled = false; g.add(im); const o = new THREE.Object3D(), r = rng(41), it = [...Array(MAX)].map(() => ({ a: r(), b: r(), c: r(), d: r() }));
    const bui = mesh(new THREE.SphereGeometry(1, 28, 10), matVien, 0, cy - Rt + 0.035, 0.08, g); bui.scale.setScalar(0.001);
    const VONG = 12;
    buoc.mm = (p) => {
      const d = D.d, n = min(MAX, d.soVienMm), goc = p * VONG * PI * 2, u0 = p * VONG, rv = max(co.x, co.z); tr.rotation.z = goc - PI / 2 - 0.45 * PI * 2; im.count = n;
      const cot = max(3, Math.ceil(Math.sqrt(n * 1.6)));
      for (let i = 0; i < n; i++) { const q = it[i], tre = q.a * 0.09, u = ((u0 - tre) % 1 + 1) % 1; const nam = (i % cot) / max(1, cot - 1) - 0.5, tang = floor(i / cot), ra = Rt - 0.03 - co.y * 0.45 - tang * co.y * 0.72, a0 = -PI / 2 + nam * min(1.5, cot * rv * 1.9 / Rt); const aTha = PI * (0.18 + q.b * 0.14); let x, y, xo; const z = (q.c - 0.5) * max(0, sau - 2 * rv - 0.04);
        const cuon = p > 0 && p < 1; if (!cuon || u < 0.45) { const lac = cuon ? sin(u * 20 + q.d * 6) * 0.03 : 0; x = cos(a0 + lac) * ra; y = sin(a0 + lac) * ra; xo = a0 + PI / 2; } else if (u < 0.82) { const t = (u - 0.45) / 0.37, a = lerp(a0, aTha, t * t * (2 - t)); x = cos(a) * ra; y = sin(a) * ra; xo = a + PI / 2; } else { const t = (u - 0.82) / 0.18, x0 = cos(aTha) * ra, y0 = sin(aTha) * ra, x1 = cos(a0) * ra, y1 = sin(a0) * ra; x = lerp(x0, x1, t); y = lerp(y0, y1, t * t); xo = aTha + PI / 2 + t * (4 + q.d * 5); }
        o.position.set(x, cy + y, 0.08 + z); o.rotation.set(0, 0, xo); o.scale.copy(co); if (co.x > co.z) o.scale.set(co.z, co.y, co.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
      im.instanceMatrix.needsUpdate = true; const bm = p > 0 ? min(1, d.matPhanTram / 2) * p : 0; bui.visible = bm > 0.01; bui.scale.set(0.1 + bm * 0.38, 0.012 + bm * 0.05, 0.13);
      mh.chu(`${Math.round(p * d.vong)}/${d.vong} vòng`, `${d.soVienMm} viên · ${d.tocDo} vòng/phút`);
    };
  }

  // ── 5. ĐỒNG ĐỀU HÀM LƯỢNG ───────────────────────────────────────────────
  {
    const g = G.hl; g.userData.id = 'hl';
    hop(1.75, 0.09, 1.02, m.nhan, -0.95, 0, 0.3, g, 0.03); const binh = new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.15, 0.03], [0.15, 0.13], [0.11, 0.23], [0.045, 0.3], [0.04, 0.56], [0.055, 0.58]].map((q) => new THREE.Vector2(...q)), 28), dich = new THREE.LatheGeometry([[0, 0.012], [0.12, 0.012], [0.138, 0.035], [0.138, 0.128], [0.1, 0.222], [0.036, 0.3], [0.033, 0.4], [0, 0.4]].map((q) => new THREE.Vector2(...q)), 24), mBinh = new THREE.MeshStandardMaterial({ color: '#e4f6f8', transparent: true, opacity: 0.34, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false });
    const bs = [...Array(10)].map((_, i) => { const x = -1.6 + (i % 5) * 0.325, z = 0.08 + floor(i / 5) * 0.44; const e = mesh(binh, mBinh, x, 0.09, z, g); e.renderOrder = 4; const l = mesh(dich, new THREE.MeshStandardMaterial({ color: '#cfeaf2', transparent: true, opacity: 0.6, roughness: 0.1 }), x, 0.09, z, g); l.renderOrder = 3; return { x, z, l, v: vien(g) }; });
    hop(1.75, 0.06, 0.28, m.xam, -0.95, 0, 1.02, g, 0.02); const cho = bs.map((_, i) => V(-1.68 + i * 0.163, 0.06, 1.02));
    hop(1.75, 0.34, 1.25, m.vo, 1.0, 0, -0.1, g, 0.07); hop(1.75, 0.05, 0.05, m.nhan, 1.0, 0.26, 0.52, g, 0.02); hop(1.75, 1.5, 0.3, m.vo, 1.0, 0.3, -0.5, g, 0.08); const mh = man(1.56, 1.16, 1.0, 1.08, -0.345, g, 0, 260); const khe = hop(0.5, 0.16, 0.05, m.den, 1.0, 0.07, 0.53, g, 0.02); khe.castShadow = false;
    const lo2 = nhom(1.0, 0.34, 0.24, g); { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16), new THREE.MeshStandardMaterial({ color: '#bfe3ee', transparent: true, opacity: 0.75, roughness: 0.1 }), 20), q = new THREE.Object3D(); for (let i = 0; i < 20; i++) { q.position.set(-0.68 + (i % 10) * 0.151, 0.13, -0.1 + floor(i / 10) * 0.2); q.updateMatrix(); im.setMatrixAt(i, q.matrix); } lo2.add(im); hop(1.6, 0.05, 0.46, m.nhan, 0, 0, 0, lo2, 0.02); } lo2.visible = false;
    buoc.hl = (p) => {
      const d = D.d, n = d.hl1.length, i = min(n - 1, floor(p * n)), f = p >= 1 ? 1 : p * n - i; lo2.visible = !!d.gd2;
      bs.forEach((b, j) => { const roi = p >= 1 || j < i ? 1 : j === i && p > 0 ? f : 0, mieng = V(b.x, 0.74, b.z), s = min(1, 0.075 / co.x); b.v.visible = j < n && roi < 0.62; b.v.scale.copy(co).multiplyScalar(roi > 0.3 ? min(s, 0.036 / co.z) : s); const q = roi < 0.36 ? cung(cho[j], mieng, 0.4, em(roi / 0.36)) : V(b.x, lerp(0.74, 0.16, em(doan(roi, 0.36, 0.6))), b.z); q.y += b.v.scale.y * 0.42; b.v.position.copy(q); b.l.material.color.set('#cfeaf2').lerp(new THREE.Color('#5fb6d8'), em(doan(roi, 0.55, 1))); });
      const da = p >= 1 ? n : p <= 0 ? 0 : i + (f > 0.8 ? 1 : 0), kq = [...d.hl1.slice(0, da), ...(d.gd2 ? d.hl2 : [])];
      mh.ve(`${da}|${d.gd2}|${d.maLo}`, (c, W, H) => { const y = (v) => H * 0.55 - (clamp(v, 70, 130) - 100) / 30 * H * 0.38, x0 = W * 0.12, w = W * 0.84, tong = d.gd2 ? 30 : n; c.fillStyle = 'rgba(63,195,180,.16)'; c.fillRect(x0, y(115), w, y(85) - y(115)); c.strokeStyle = '#3fc3b4'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y(100)); c.lineTo(x0 + w, y(100)); c.stroke(); c.fillStyle = '#b9d2d6'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.font = `600 ${H * 0.062}px ${FONT}`; for (const v of [85, 100, 115]) c.fillText(v, x0 - 8, y(v)); c.textAlign = 'left'; c.font = `700 ${H * 0.085}px ${FONT}`; c.fillStyle = '#8df0e0'; c.fillText(`${kq.length}/${tong} đơn vị`, x0, H * 0.08); c.textAlign = 'right'; c.fillStyle = '#b9d2d6'; c.font = `600 ${H * 0.062}px ${FONT}`; c.fillText('% so với nhãn', x0 + w, H * 0.08); kq.forEach((v, j) => { const x = x0 + (j + 0.5) / tong * w; c.strokeStyle = 'rgba(141,240,224,.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y(100)); c.lineTo(x, y(v)); c.stroke(); c.fillStyle = v < 85 || v > 115 ? '#f0b429' : '#8df0e0'; c.beginPath(); c.arc(x, y(v), H * 0.02, 0, 7); c.fill(); }); });
    };
  }

  // ── nhãn tên máy, chỉ hiện khi nhìn cả bàn ──
  const nhanMay = TRAM.map((k, i) => { const c = document.createElement('canvas'); c.width = 520; c.height = 110; const q = c.getContext('2d'); q.fillStyle = '#0d3f49'; q.beginPath(); q.roundRect(4, 4, 512, 102, 51); q.fill(); q.fillStyle = '#fff'; q.font = `700 56px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`${i + 1} · ${TEN[k]}`, 260, 59); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(2.9, 0.613, 1); s.position.set(X[k], 3.5, 0); s.renderOrder = 20; s.visible = false; scene.add(s); return s; });

  // ── khung nhìn ──
  const GOC = { kl: [0.25, 1.05, 3.9, 2.0, 0.72], ra: [0.2, 1.24, 2.4, 2.75, 1.4], dc: [-0.12, 1.02, 3.9, 2.1, 0.68], mm: [0.24, 1.26, 2.5, 2.6, 1.2], hl: [-0.16, 1.08, 4.1, 2.2, 0.8], all: [0, 1.2, 20, 4.4, 1.25] };
  let che = 'all', dich = null, ban = 30, chayTong = 0; const ve = (n = 2) => { ban = max(ban, n); };
  const TREN = 60, hep = () => cam.aspect < 1.7;
  const muc = (id) => { const [az, po, rong, cao, y] = GOC[id], tn = tan(cam.fov * PI / 360); let x = id === 'all' ? 0 : X[id], w = rong; if (id === 'all' && hep()) { w = 7.5; x = lerp(X.kl + 1.6, X.hl - 1.6, em(chayTong)); } const H = root.clientHeight || 1, xa = max(cao / 2 / tn * H / max(120, H - TREN), w / 2 / tn / cam.aspect) * 1.03 + 1, t = V(x, y, 0); return { t, p: t.clone().add(V(sin(az) * sin(po), cos(po), cos(az) * sin(po)).multiplyScalar(xa)), xa }; };
  const toi = (id, nhay) => { const q = muc(id); che = id; ctl.minDistance = q.xa * 0.45; ctl.maxDistance = q.xa * 1.35; ctl.minAzimuthAngle = GOC[id][0] - 1; ctl.maxAzimuthAngle = GOC[id][0] + 1; nhanMay.forEach((s) => { s.visible = id === 'all'; }); if (nhay || calm) { cam.position.copy(q.p); ctl.target.copy(q.t); dich = null; } else dich = { p0: cam.position.clone(), t0: ctl.target.clone(), q, t: 0 }; bong(id === 'all' ? 12 : 4); den1(q.t.x); ve(3); };
  const den1 = (x) => { key.position.set(x + 3.5, 8.5, 7); key.target.position.set(x, 0, 0); key.target.updateMatrixWorld(); };
  const fit = () => { const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.setViewOffset(w, h, 0, -TREN / 2, w, h); toi(che, true); }; const ro = new ResizeObserver(fit);
  ctl.addEventListener('change', () => ve(2)); ctl.addEventListener('start', () => { dich = null; });

  // ── chạm vào máy ──
  const ray = new THREE.Raycaster(), mp = new THREE.Vector2(); let dn = null;
  const trung = (e) => { const b = R.domElement.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(mp, cam); let q = ray.intersectObjects(TRAM.map((k) => G[k]), true)[0]?.object; while (q && !q.userData.id) q = q.parent; return q?.userData.id; };
  R.domElement.addEventListener('pointerdown', (e) => { dn = [e.clientX, e.clientY]; });
  R.domElement.addEventListener('pointerup', (e) => { if (!dn || hypot(e.clientX - dn[0], e.clientY - dn[1]) > 9) return; const id = trung(e); if (id) onPick?.(id); });
  R.domElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || e.buttons) return; R.domElement.style.cursor = trung(e) ? 'pointer' : 'grab'; });
  R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost?.(); });

  let raf = 0, last = 0, seen = true; const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) ve(2); }); io.observe(root);
  const canVe = new Set();
  const frame = (ms) => {
    raf = requestAnimationFrame(frame); const dt = min(0.05, (ms - last) / 1000 || 0); last = ms; if (!seen || document.hidden || !D.d) return;
    if (dich) { dich.t = min(1, dich.t + dt / 0.9); const k = em(dich.t); cam.position.lerpVectors(dich.p0, dich.q.p, k); ctl.target.lerpVectors(dich.t0, dich.q.t, k); ve(2); if (dich.t >= 1) dich = null; } else if (che === 'all' && hep() && chayTong > 0 && chayTong < 1) { const q = muc('all'); cam.position.copy(q.p); ctl.target.copy(q.t); den1(q.t.x); }
    ctl.update(); for (const k of canVe) { buoc[k](D.p[k], dt); if (D.p[k] <= 0 || D.p[k] >= 1) canVe.delete(k); ve(2); }
    if (ban > 0) { ban--; R.render(scene, cam); }
  };

  const api = {
    /** Nạp lô: d gồm số liệu đã tính, viên {dai, r, mau, bong}. Đặt lại cả năm phép thử. */
    lo(d) {
      D.d = d; const { r, kieu, mau, bong: bg } = d.vien; co = kieu === 'dai' ? V(r * 1.35, r * 0.95, r * 0.72) : kieu === 'sui' ? V(r, r * 0.62, r) : V(r, r, r); matVien.color.set(mau); matVien.roughness = bg ? 0.25 : 0.68;
      doi.forEach((f) => f()); TRAM.forEach((k) => { D.p[k] = 0; canVe.add(k); }); chayTong = 0; ve(4);
    },
    /** Tiến độ một phép thử, 0 chưa làm, 1 xong. */
    dat(k, p) { if (D.p[k] === p) return; D.p[k] = p; chayTong = TRAM.reduce((a, q) => a + D.p[q], 0) / 5; canVe.add(k); },
    gd2(mo) { if (!D.d) return; D.d.gd2 = mo; canVe.add('hl'); },
    nhin: (id) => toi(id), canvas: R.domElement, _: { scene, cam, ctl, R },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ctl.dispose(); scene.traverse((q) => { q.geometry?.dispose(); [].concat(q.material || []).forEach((w) => { w.map?.dispose(); w.dispose(); }); }); scene.environment?.dispose(); R.dispose(); R.domElement.remove(); },
  };
  ro.observe(root); fit(); raf = requestAnimationFrame(frame); return api;
}
