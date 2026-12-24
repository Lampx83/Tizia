// ─────────────────────────────────────────────────────────────────────────
// Thế giới Tizia (/the-gioi): quảng trường ở giữa, mười trường là mười hòn đảo nối bằng cầu.
// Người học điều khiển nhân vật của mình, gặp người khác đang online, tới món đồ nào thì vào phòng 3D đó.
//   createWorld(root, { spaces, ho, luu, cb }) → { dispose }
// Máy chủ: server/contexts/multiplayer/the-gioi.js (WebSocket /ws-thegioi).
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dungDao, dao, TRUONG } from '/campus-proto/dao.js?v=1';
import { Kit, makeTree, mat, signBoard, rnd } from '/campus-proto/buildings-3d.js?v=1';
import { Batch, person, walkPose } from '/js/3d/kit.js?v=1';
import { VAT, THEO_SIM } from '/js/3d/do-vat.js?v=7';

const { PI, sin, cos, min, max, abs, hypot, atan2, round, floor, ceil } = Math, clamp = (v, a, b) => min(b, max(a, v)), lech = (a, b) => atan2(sin(a - b), cos(a - b));
export const THU_TU = ['preschool', 'primary', 'secondary', 'highschool', 'language', 'it', 'pharmacy', 'medicine', 'safety', 'driving'];
export const TEN = { preschool: 'Mầm non', primary: 'Tiểu học', secondary: 'THCS', highschool: 'THPT', language: 'Ngoại ngữ', it: 'CNTT', pharmacy: 'Dược', medicine: 'Y – Điều dưỡng', safety: 'An toàn', driving: 'Lái xe' };
const MAU = { preschool: '#ff9ec1', primary: '#ffc24b', secondary: '#5fd6a4', highschool: '#a9b4ff', language: '#8cc7ff', it: '#6fdcf0', pharmacy: '#6fe0c8', medicine: '#ff9c9c', safety: '#ffb46b', driving: '#ffa27d' };
// Bảng màu nhân vật: chỉ thêm vào cuối, tối đa 12 màu (máy chủ chỉ nhận số từ 0 tới 11).
export const NV = {
  ao: ['#e5484d', '#ff8a3d', '#ffc53d', '#34b36a', '#22b8cf', '#3b82f6', '#8b5cf6', '#ff7fa8', '#ffffff', '#2b3a4d'],
  quan: ['#2b4a72', '#26323f', '#7a5b43', '#5f6d78', '#eef1f4', '#3d6b4f', '#b24c5e'],
  toc: ['#2a1d18', '#5b3a22', '#a9713a', '#e2b84f', '#8a8f98', '#7a3fa0', '#e0567a'],
  da: ['#f7d7bd', '#f0c5a0', '#d9a074', '#b07a4f', '#7d5236'],
  kieu: ['Tóc ngắn', 'Tóc dài', 'Blouse, tóc búi', 'Blouse, tóc dài'],
};
export const CAU = ['Xin chào!', 'Đi cùng mình nhé!', 'Chờ mình với!', 'Phòng này hay lắm!', 'Giỏi quá!', 'Cảm ơn bạn!', 'Tạm biệt!'];
const S = 4.5, RAD = 3.9, R0 = 66, RQ = 18.4, RV = 13.8, CAU_RONG = 2.1, GAN = 2.3;
const nguoiTu = (n) => person({ coat: NV.ao[n[0]] || NV.ao[0], leg: NV.quan[n[1]] || NV.quan[0], hair: NV.toc[n[2]] || NV.toc[0], skin: NV.da[n[3]] || NV.da[0], long: n[4] === 1 || n[4] === 3, doctor: n[4] > 1 });

/** Vị trí các đảo và các phòng trên đảo (không cần three.js, dùng cả cho bản đồ). */
export function boTri(spaces) {
  const co = new Map(spaces.map((x) => [x.domain, x]));
  return THU_TU.map((id, i) => {
    const a = i / THU_TU.length * PI * 2, x = sin(a) * R0, z = -cos(a) * R0, ry = -a, da = new Set(), ds = [];
    for (const s of co.get(id)?.sims || []) if (!da.has(s.sim)) { da.add(s.sim); ds.push(s); }
    const n = ds.length, buoc = min(0.32, (PI - 0.42) / max(1, ceil(n / 2) - 0.45));
    const phong = ds.map((s, j) => { const f = (j % 2 ? -1 : 1) * (0.42 + floor(j / 2) * buoc), lx = sin(f) * RV, lz = cos(f) * RV; return { ...s, d: id, i: j, x: x + lx * cos(ry) + lz * sin(ry), z: z - lx * sin(ry) + lz * cos(ry), ry: ry + f + PI }; });
    return { id, a, x, z, ry, ten: TEN[id], mau: MAU[id], phong };
  });
}

function bang(chu, { to = 46, nen = 'rgba(16,30,52,.86)', mau = '#fff', cao = 0.36, dai = 15 } = {}) { // nhãn chữ luôn quay về người xem, tự xuống dòng
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), F = `700 ${to}px "Be Vietnam Pro",Inter,system-ui,sans-serif`, dong = []; c.font = F;
  for (const t of chu.split(' ')) { const d = dong.at(-1); if (d && `${d} ${t}`.length <= dai) dong[dong.length - 1] = `${d} ${t}`; else dong.push(t); }
  const w = max(...dong.map((d) => c.measureText(d).width)) + to * 0.9, lh = to * 1.22, h = dong.length * lh + to * 0.42; cv.width = ceil(w); cv.height = ceil(h); c.font = F; c.fillStyle = nen; c.beginPath(); c.roundRect(0, 0, w, h, min(h / 2, to * 0.62)); c.fill(); c.fillStyle = mau; c.textAlign = 'center'; c.textBaseline = 'middle'; dong.forEach((d, i) => c.fillText(d, w / 2, to * 0.25 + lh * (i + 0.5)));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })), k = cao / lh; s.scale.set(w * k, h * k, 1); s.center.set(0.5, 0); return s;
}
const boSprite = (s) => { if (!s) return; s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); };
const boNguoi = (g) => { g.removeFromParent(); g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); };

export async function createWorld(root, { spaces, ho = {}, nv: nv0, luu = null, cb = {} }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cham = matchMedia('(pointer: coarse)').matches, offs = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; let pr = min(devicePixelRatio || 1, cham ? 1.75 : 1.6); R.setPixelRatio(pr);
  const cv = R.domElement; cv.tabIndex = 0; cv.setAttribute('aria-label', 'Thế giới 3D. Dùng phím mũi tên để đi, Enter để vào phòng.'); root.append(cv);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 900), rig = new THREE.Group(); rig.add(cam); scene.add(rig); scene.fog = new THREE.Fog('#cfe4fa', 70, 330);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight('#e6f1ff', '#9c9a86', 0.75)); const sun = new THREE.DirectionalLight('#ffeccb', 2.5), huongNang = new THREE.Vector3(-26, 44, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 120 }); scene.add(sun, sun.target);

  // ── trời, mây ──
  { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); [[0, '#2f74d8'], [0.3, '#6fb0f2'], [0.47, '#cfe4fa'], [0.52, '#ffeeda'], [0.6, '#cfe0f5'], [1, '#8fb4e2']].forEach((q) => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); m.renderOrder = -1; scene.add(m); }
  const may = []; { const r = rnd(31), k = new Kit(); for (let j = 0; j < 7; j++) k.ball(3.2 + r() * 2.6, (j - 3) * 3.6, r() * 1.4, (r() - 0.5) * 4, '#fff', { seg: 14, seg2: 10, sc: [1.15, 0.62, 1] }); const n = 46, m = new THREE.InstancedMesh(mergeGeometries(k.s), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#c4d6f5', emissiveIntensity: 0.42 }), n); m.frustumCulled = false; for (let i = 0; i < n; i++) may.push({ a: r() * PI * 2, d: i < 30 ? 30 + r() * 130 : 130 + r() * 90, y: i < 30 ? -34 - r() * 22 : 8 + r() * 50, s: 0.8 + r() * 1.5, v: 0.004 + r() * 0.006 }); may.m = m; scene.add(m); }
  const O = new THREE.Object3D(); const veMay = (t) => { may.forEach((c, i) => { const a = c.a + t * c.v; O.position.set(sin(a) * c.d, c.y, cos(a) * c.d); O.rotation.set(0, a, 0); O.scale.setScalar(c.s); O.updateMatrix(); may.m.setMatrixAt(i, O.matrix); }); may.m.instanceMatrix.needsUpdate = true; };

  // ── quảng trường ──
  const chayCanh = []; {
    const g = new THREE.Group(), k = new Kit(); dao(k, 4, '#a9d57e', '#a9785a', 4.25); const tron = (r, c, y) => k.cyl(r, 0.02, 0, y - 0.01, 0, c, { seg: 56 }); tron(3.5, '#efe6d2', 0.008); tron(3.42, '#e4d7bd', 0.012); tron(2.5, '#f4ecdb', 0.016); tron(1.32, '#d9ccb2', 0.02);
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.box(0.1, 0.012, 0.95, sin(a) * 2.98, 0.012, -cos(a) * 2.98, MAU[THU_TU[i]], { ry: -a }); k.box(0.86, 0.02, 0.7, sin(a) * 3.85, -0.006, -cos(a) * 3.85, '#efe6d2', { ry: -a }); }
    k.cyl(1.1, 0.1, 0, 0, 0, '#f7f3ea', { seg: 44 }).cyl(1.0, 0.012, 0, 0.1, 0, '#5cc3ea', { seg: 44 }).cyl(0.42, 0.34, 0, 0.1, 0, '#f7f3ea', { top: 0.2, seg: 30 }); // đài nước
    g.add(k.build()); g.scale.setScalar(S); scene.add(g);
    const T = {}, trong = (loai, j, a, d, s) => { const m = new THREE.Mesh(T[loai + j % 3] ??= makeTree(loai, j + 1), mat); m.position.set(sin(a) * d, 0, cos(a) * d); m.rotation.y = j * 1.9; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); };
    for (let i = 0; i < 10; i++) trong(['phuong', 'xanh', 'banglang', 'xanh', 'dao'][i % 5], i, (i + 0.5) / 10 * PI * 2, 16.6, 5);
    const q = new Kit().ball(1, 0, 0, 0, '#3f97e2', { seg: 44, seg2: 30 }), r = rnd(12); for (let i = 0; i < 30; i++) { const u = r() * 1.76 - 0.88, a = r() * 6.28, w = Math.sqrt(1 - u * u), h = 0.16 + r() * 0.2; q.ball(h, cos(a) * w * 0.87, u * 0.87, sin(a) * w * 0.87, ['#7fcb6c', '#66b85c', '#ead392'][i % 3], { seg: 14 }); } const cau = q.build(); cau.scale.setScalar(2.1); cau.position.y = 5.1; cau.rotation.z = 0.35; scene.add(cau);
    const vong = new THREE.Group(); vong.position.y = 5.1; [[3.1, 0.35, 0.2], [3.5, -0.5, 0.9]].forEach(([d, x, z]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(d, 0.045, 8, 90), new THREE.MeshStandardMaterial({ color: '#ffd77a', metalness: 0.5, roughness: 0.3 })); m.rotation.set(PI / 2 + x, z, 0); vong.add(m); }); scene.add(vong);
    const ve = THU_TU.map((id, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 16), new THREE.MeshStandardMaterial({ color: MAU[id], roughness: 0.35 })); m.castShadow = true; scene.add(m); return { m, e: new THREE.Euler(i % 2 ? PI / 2 + 0.35 : PI / 2 - 0.5, i % 2 ? 0.2 : 0.9, 0), d: i % 2 ? 3.1 : 3.5, a: floor(i / 2) * PI * 0.4 }; });
    chayCanh.push((t) => { cau.rotation.y = t * 0.22; ve.forEach((v) => { const a = v.a + t * 0.35; v.m.position.set(cos(a) * v.d, sin(a) * v.d, 0).applyEuler(v.e); v.m.position.y += 5.1; }); });
  }

  // ── cầu, cổng, đảo ──
  const DAO = boTri(spaces), P = DAO.flatMap((d) => d.phong), QT = { x: 0, z: 0 };
  { const L = R0 - 15 - (RQ - 1.6), k = new Kit(); k.box(4.6, 0.24, L, 0, -0.24, 0, '#c99a66'); const n = round(L / 0.62); for (let i = 0; i < n; i++) k.box(4.5, 0.03, 0.54, 0, 0, -L / 2 + (i + 0.5) * L / n, i % 2 ? '#dcb07c' : '#d2a46e'); for (const s of [-1, 1]) { k.box(0.1, 0.1, L, s * 2.28, 0.94, 0, '#f4efe4').box(0.05, 0.05, L, s * 2.28, 0.5, 0, '#f4efe4'); const m = round(L / 3.4); for (let i = 0; i <= m; i++) { const z = -L / 2 + i * L / m; k.box(0.17, 1.08, 0.17, s * 2.28, 0, z, '#ffffff'); if (i % 2 === 0) k.ball(0.15, s * 2.28, 1.2, z, '#ffe29a'); } }
    const G = mergeGeometries(k.s); for (const d of DAO) { const m = new THREE.Mesh(G, mat), q = RQ - 1.6 + L / 2; m.position.set(sin(d.a) * q, 0, -cos(d.a) * q); m.rotation.y = d.ry; m.castShadow = m.receiveShadow = true; scene.add(m); } }
  const nen = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.95, 1.02, 0.1, 36).translate(0, 0.05, 0), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.5 }), P.length), vien = new THREE.InstancedMesh(new THREE.TorusGeometry(0.97, 0.055, 8, 44).rotateX(PI / 2).translate(0, 0.1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), P.length);
  nen.receiveShadow = true; P.forEach((p, i) => { p.n = i; O.position.set(p.x, 0.02, p.z); O.rotation.set(0, p.ry, 0); O.scale.setScalar(1); O.updateMatrix(); nen.setMatrixAt(i, O.matrix); vien.setMatrixAt(i, O.matrix); }); nen.frustumCulled = vien.frustumCulled = false; scene.add(nen, vien);
  const daXong = (p) => ho[p.sim] || ho[`thi-nghiem-${p.sim}`], muc = (p) => (daXong(p) ? 2 : ho[`tham:${p.sim}`] ? 1 : 0), C = new THREE.Color();
  const toVien = () => { P.forEach((p, i) => vien.setColorAt(i, C.set(['#8fb6d8', '#ffc53d', '#2fbf6b'][muc(p)]))); vien.instanceColor.needsUpdate = true; }; toVien();
  for (const [i, d] of DAO.entries()) {
    const m = dungDao(d.id, i + 1, { rad: RAD }); Object.assign(d, m); d.g.scale.setScalar(S); d.g.position.set(d.x, 0, d.z); d.g.rotation.y = d.ry; scene.add(d.g); d.xe = d.id === 'driving'; d.b = { w: d.nha.W * S / 2 + 0.55, z: d.nha.z * S, d: d.nha.D * S / 2 + 0.6, h: d.top * S }; d.g.traverse((o) => { if (o.isMesh) { o.updateMatrix(); } });
    const g = new THREE.Group(), k = new Kit(), q = RQ + 0.6, T = TRUONG[d.id]; for (const s of [-1, 1]) k.box(0.42, 6.2, 0.42, s * 2.75, 0, 0, '#fffaf0').box(0.6, 0.18, 0.6, s * 2.75, 6.2, 0, d.mau).ball(0.26, s * 2.75, 6.58, 0, d.mau); k.box(6.2, 1.16, 0.26, 0, 5.1, 0, T.bien[0]); g.add(k.build()); for (const s of [1, -1]) { const b = signBoard(T.ten, [0, 5.23, 0, 5, 0.9], ...T.bien); b.position.z = s * 0.15; b.rotation.y = s > 0 ? 0 : PI; g.add(b); }
    g.position.set(sin(d.a) * q, 0, -cos(d.a) * q); g.rotation.y = d.ry; scene.add(g);
    d.nhom = new THREE.Group(); scene.add(d.nhom); await new Promise((r) => setTimeout(r)); cb.tien?.((i + 1) / DAO.length);
  }
  // Đồ vật của từng phòng: dựng dần khi người chơi tới gần đảo, để vào trang nhanh.
  const hang = []; function dungVat(p) {
    const g = new THREE.Group(), b = new Batch(); g.position.set(p.x, 0.12, p.z); g.rotation.y = p.ry; g.scale.setScalar(1.18);
    try { p.tick = VAT[THEO_SIM[p.sim] || 'may_tinh'](b, g, { ac: p.d in MAU ? MAU[p.d] : '#22b8cf', img: `/sim-thumb/${p.sim}.jpg` }); b.into(g); } catch (e) { console.warn('[the-gioi]', p.sim, e); }
    DAO.find((d) => d.id === p.d).nhom.add(g); p.g = g; const box = new THREE.Box3().setFromObject(g); p.cao = clamp(box.max.y, 1.2, 3.2);
  }

  // ── đi lại ──
  const trongDao = (d, x, z) => { const dx = x - d.x, dz = z - d.z; return [dx * cos(d.ry) - dz * sin(d.ry), dx * sin(d.ry) + dz * cos(d.ry)]; }, raNgoai = (d, lx, lz) => [d.x + lx * cos(d.ry) + lz * sin(d.ry), d.z - lx * sin(d.ry) + lz * cos(d.ry)];
  const daoGan = (x, z) => DAO.reduce((a, d) => { const q = hypot(x - d.x, z - d.z); return q < a[1] ? [d, q] : a; }, [null, 1e9]);
  function dung(x, z) { // chỗ này đứng được không
    const r = hypot(x, z); if (r < RQ - 0.9) return r > 5.4; const [d, q] = daoGan(x, z), [lx, lz] = trongDao(d, x, z);
    if (q < 15.5) return !(abs(lx) < d.b.w && abs(lz - d.b.z) < d.b.d); return abs(lx) < CAU_RONG && lz > 0 && r > RQ - 1.6;
  }
  const doi = (p) => { for (const o of P) { const dx = p.x - o.x, dz = p.z - o.z, q = hypot(dx, dz); if (q < 1.15 && q > 0.001) { const nx = o.x + dx / q * 1.15, nz = o.z + dz / q * 1.15; if (dung(nx, nz)) { p.x = nx; p.z = nz; } } } };
  const lechX = (Math.random() - 0.5) * 2.6, toi = { x: lechX, z: 9.4 + Math.random() * 1.6, r: PI, y: 0, v: 0, ph: 0, s: 0 }, G = { yaw: 0, pitch: 0.3, d: cham ? 9.5 : 8.6, tay: -9 };
  if (luu && dung(luu.x, luu.z)) { toi.x = luu.x; toi.z = luu.z; G.yaw = luu.yaw || 0; toi.r = G.yaw + PI; }
  let nv = nv0, hinh = nguoiTu(nv), dich = null, bay = null, gan = null, joy = null, dau = true; scene.add(hinh);
  const phim = new Set(), mp = new THREE.Vector2(), ray = new THREE.Raycaster(), vet = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 30).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false })); vet.visible = false; vet.position.y = 0.09; scene.add(vet);
  const luuCho = () => cb.luu?.({ x: round(toi.x * 100) / 100, z: round(toi.z * 100) / 100, yaw: G.yaw });
  const MA = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd', KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd' };
  on(window, 'keydown', (e) => { if (e.target.closest?.('input,textarea,select,[data-bang]') || e.metaKey || e.ctrlKey || e.altKey) return; if (MA[e.code]) { phim.add(MA[e.code]); dich = null; e.preventDefault(); } else if (e.code.startsWith('Shift')) phim.add('ch'); else if (e.code === 'Space' && e.target === cv) { e.preventDefault(); if (!e.repeat) cuChi('nhay'); } else if ((e.code === 'Enter' && e.target === cv) || e.code === 'KeyE') { if (gan) vao(gan); } });
  on(window, 'keyup', (e) => { if (MA[e.code]) phim.delete(MA[e.code]); else if (e.code.startsWith('Shift')) phim.delete('ch'); }); on(window, 'blur', () => phim.clear());
  const ngon = new Map(); let keo = 0, chum = 0; // kéo để xoay, hai ngón hoặc con lăn để xa gần, bấm để đi
  on(cv, 'pointerdown', (e) => { cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); ngon.set(e.pointerId, [e.clientX, e.clientY]); if (ngon.size === 1) keo = 0; else { keo = 99; chum = 0; } });
  on(cv, 'pointermove', (e) => { const q = ngon.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; keo += abs(dx) + abs(dy); if (ngon.size === 2) { const [a, b] = [...ngon.values()], w = hypot(a[0] - b[0], a[1] - b[1]); if (chum) G.d = clamp(G.d * chum / w, 3.5, 17); chum = w; return; } if (keo < 7) return; G.yaw -= dx * 0.0052; G.pitch = clamp(G.pitch + dy * 0.004, -0.05, 1.25); G.tay = dong; });
  const nha = (e) => { if (!ngon.delete(e.pointerId) || e.type !== 'pointerup' || keo > 6) return; const b = cv.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); bam(); }; on(cv, 'pointerup', nha); on(cv, 'pointercancel', nha);
  on(cv, 'wheel', (e) => { e.preventDefault(); G.d = clamp(G.d * (1 + clamp(e.deltaY, -80, 80) * 0.0016), 3.5, 17); }, { passive: false });
  const tru = new THREE.Vector3(), O3 = new THREE.Vector3(), tamCau = new THREE.Sphere();
  function bam() {
    ray.setFromCamera(mp, cam); let hay = null, xa = 60; for (const p of P) { tamCau.center.set(p.x, 1, p.z); tamCau.radius = 1.1; const h = ray.ray.intersectSphere(tamCau, O3); if (h) { const q = h.distanceTo(ray.ray.origin); if (q < xa) { xa = q; hay = p; } } }
    if (hay) { if (hay === gan) { vao(hay); return; } const n = hypot(toi.x - hay.x, toi.z - hay.z) || 1; dich = { x: hay.x + (toi.x - hay.x) / n * 1.5, z: hay.z + (toi.z - hay.z) / n * 1.5 }; }
    else { const o = ray.ray.origin, v = ray.ray.direction; if (v.y > -0.02) return; const t = -o.y / v.y; if (t > 75) return; dich = { x: o.x + v.x * t, z: o.z + v.z * t }; if (!dung(dich.x, dich.z)) { const [, q] = daoGan(dich.x, dich.z); if (q > 17.5 && hypot(dich.x, dich.z) > RQ) dich = null; } }
    if (dich) { vet.position.set(dich.x, 0.12, dich.z); vet.visible = true; dich.ket = 0; if (dau) { dau = false; cb.diDau?.(); } }
  }
  let dangVao = false; function vao(p) {
    if (dangVao) return; dangVao = true; luuCho(); const [u, q] = p.href.split('?'), s = new URLSearchParams(q || ''); s.set('tu', 'the-gioi'); if (u.startsWith('/thi-nghiem/')) { s.set('domain', p.d); s.set('b', p.b); } cb.vao?.(p); R.xr.getSession()?.end().catch(() => {}); location.href = `${u}?${s}`;
  }
  function den(id) { // bay tới sân trường
    const d = DAO.find((x) => x.id === id); let [x, z] = d ? raNgoai(d, (Math.random() - 0.5) * 3.4, 12.3 + Math.random()) : [lechX, 9.4]; dich = null; vet.visible = false; const yaw = d ? d.ry : 0; if (calm) { toi.x = x; toi.z = z; G.yaw = yaw; toi.r = yaw + PI; luuCho(); return; }
    bay = { x0: toi.x, z0: toi.z, x, z, y0: G.yaw, dy: lech(yaw, G.yaw), yaw, t: 0, T: clamp(hypot(x - toi.x, z - toi.z) / 42, 0.9, 2.4) }; if (dau) { dau = false; cb.diDau?.(); }
  }

  // ── cử chỉ, lời nói có sẵn ──
  const noi = (g, chu) => { boSprite(g.userData.noi); const s = bang(chu, { nen: 'rgba(255,255,255,.96)', mau: '#14303c', cao: 0.34, dai: 18 }); s.position.y = 2.42; s.renderOrder = 5; g.add(s); g.userData.noi = s; g.userData.hetNoi = dong + 3.6; };
  const lam = (g, k, n) => { if (k === 'noi') { if (CAU[n]) noi(g, CAU[n]); } else { g.userData.cu = k; g.userData.tuLuc = dong; } };
  const cuChi = (k, n = 0) => { lam(hinh, k, n); gui({ t: 'c', k, n }); };
  function dang(g, ph, amt) { // dáng đi cộng với cử chỉ
    walkPose(g, ph, amt); const u = g.userData, q = dong - (u.tuLuc ?? -9); let y = 0; if (u.cu === 'tay' && q < 2) { const e = min(1, q * 6, (2 - q) * 6); u.arms[0][0].rotation.z = 0.12 + 2.45 * e; u.arms[0][1].rotation.z = sin(dong * 13) * 0.45 * e; } else { u.arms[0][0].rotation.z = 0.12; u.arms[0][1].rotation.z = 0; } if (u.cu === 'nhay' && q < 0.7) y = 4 * 1.05 * (q / 0.7) * (1 - q / 0.7); if (u.noi && dong > u.hetNoi) { boSprite(u.noi); u.noi = null; } return y;
  }

  // ── người khác ──
  const ban = new Map(); let ws = null, id = 0, cho = 1500, tat = false, guiLuc = 0, cu = '', soNguoi = 0, hen = 0;
  const gui = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const them = ([i, ten, n, x, z, r, s]) => { bo(i); const g = nguoiTu(n), t = bang(ten, { cao: 0.27, dai: 30, nen: 'rgba(16,30,52,.72)' }); t.position.y = 2.0; g.add(t); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g); ban.set(i, { g, ten, t, x, z, r, s, ph: 0, v: 0 }); }, bo = (i) => { const b = ban.get(i); if (!b) return; boSprite(b.t); boSprite(b.g.userData.noi); boNguoi(b.g); ban.delete(i); };
  const dem = () => { const n = ban.size + 1; if (n !== soNguoi) { soNguoi = n; cb.soNguoi?.(ws?.readyState === 1 ? n : 0); } };
  function noiMang() {
    if (tat) return; try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws-thegioi`); } catch { return; } const w = ws;
    w.onopen = () => { cho = 1500; gui({ t: 'vao', nv, x: toi.x, z: toi.z }); };
    w.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'chao') { [...ban.keys()].forEach(bo); id = m.id; m.ds.forEach(them); cu = ''; } else if (m.t === 'v') them(m.p); else if (m.t === 'r') bo(m.id);
      else if (m.t === 'd') { for (const [i, x, z, r, s] of m.ds) { const b = ban.get(i); if (b) Object.assign(b, { x, z, r, s }); } } else if (m.t === 'c') { const b = ban.get(m.id); if (b) lam(b.g, m.k, m.n); }
      else if (m.t === 'nv') { const b = ban.get(m.id); if (b) them([m.id, b.ten, m.nv, b.g.position.x, b.g.position.z, b.g.rotation.y, b.s]); } else if (m.t === 'xong') { const p = P.find((q) => q.sim === m.sim); if (p) cb.tin?.(`${m.ten} vừa làm xong phòng ${p.name}`); } dem(); };
    w.onclose = () => { if (w !== ws || tat) return; [...ban.keys()].forEach(bo); soNguoi = 0; cb.soNguoi?.(0); hen = setTimeout(noiMang, cho); cho = min(30000, cho * 2); };
  }
  noiMang(); const giu = setInterval(() => { cu = ''; guiVt(true); }, 20000);
  function guiVt(ep) { if (!ep && dong - guiLuc < 0.11) return; const p = [round(toi.x * 100) / 100, round(toi.z * 100) / 100, round(toi.r * 100) / 100, toi.s], k = p.join(); if (k === cu) return; cu = k; guiLuc = dong; gui({ t: 'd', p }); }

  // ── kính VR: cần trái để đi, cần phải để xoay, cò để vào phòng ──
  let vrOk = false, xoayVr = 0; navigator.xr?.isSessionSupported?.('immersive-vr').then((k) => { vrOk = k; cb.vr?.(k); }).catch(() => {});
  async function vaoVr() { if (!vrOk) return; R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); s.addEventListener('select', () => { if (gan) vao(gan); }); s.addEventListener('end', () => { R.xr.enabled = false; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); hinh.visible = true; co(); }); await R.xr.setSession(s); hinh.visible = false; rig.rotation.y = G.yaw; }
  function dieuVr() { let x = 0, y = 0; for (const i of R.xr.getSession()?.inputSources || []) { const a = i.gamepad?.axes; if (!a) continue; const ax = a[2] ?? a[0] ?? 0, ay = a[3] ?? a[1] ?? 0; if (i.handedness === 'right') { if (abs(ax) > 0.6) { if (!xoayVr) { xoayVr = 1; rig.rotation.y -= Math.sign(ax) * PI / 6; } } else xoayVr = 0; } else if (hypot(ax, ay) > 0.15) { x = ax; y = ay; } } return [x, y]; }

  // ── vòng vẽ ──
  let dong = 0, truoc = 0, cham30 = 0, khung = 0, daoCu = null; const lookAt = new THREE.Vector3();
  function buoc(dt) {
    if (bay) { bay.t = min(1, bay.t + dt / bay.T); const e = bay.t * bay.t * (3 - 2 * bay.t); toi.x = bay.x0 + (bay.x - bay.x0) * e; toi.z = bay.z0 + (bay.z - bay.z0) * e; toi.y = sin(PI * e) * min(16, 5 + bay.T * 5); G.yaw = bay.y0 + bay.dy * e; toi.r = atan2(bay.x - bay.x0, bay.z - bay.z0); toi.s = 2; if (bay.t >= 1) { toi.r = bay.yaw + PI; toi.y = 0; toi.s = 0; bay = null; luuCho(); } return; }
    let ax = (phim.has('d') ? 1 : 0) - (phim.has('a') ? 1 : 0), ay = (phim.has('s') ? 1 : 0) - (phim.has('w') ? 1 : 0), nhanh = phim.has('ch') ? 1.6 : 1, yaw = G.yaw; if (joy) [ax, ay] = joy; const vr = R.xr.isPresenting; if (vr) { [ax, ay] = dieuVr(); yaw = atan2(...(() => { const v = cam.getWorldDirection(tru); return [-v.x, -v.z]; })()); }
    let m = hypot(ax, ay), vx = 0, vz = 0; if (m > 0.12) { dich = null; vet.visible = false; const k = min(1, m) / m; ax *= k; ay *= k; vx = ax * cos(yaw) + ay * sin(yaw); vz = -ax * sin(yaw) + ay * cos(yaw); if (dau) { dau = false; cb.diDau?.(); } }
    else if (dich) { const dx = dich.x - toi.x, dz = dich.z - toi.z, q = hypot(dx, dz); if (q < 0.25) { dich = null; vet.visible = false; luuCho(); } else { vx = dx / q; vz = dz / q; nhanh = q > 14 ? 1.5 : 1; } }
    const muc = hypot(vx, vz), toc = 6.4 * nhanh * (vr ? 0.6 : 1); toi.v += (muc * toc - toi.v) * min(1, dt * 10);
    if (muc > 0.05) { const x0 = toi.x, z0 = toi.z, l = toi.v * dt, nx = toi.x + vx / muc * l, nz = toi.z + vz / muc * l; if (dung(nx, nz)) { toi.x = nx; toi.z = nz; } else if (dung(nx, toi.z)) toi.x = nx; else if (dung(toi.x, nz)) toi.z = nz; else { for (const g of [0.6, -0.6, 1.2, -1.2]) { const a = atan2(vx, vz) + g, X = toi.x + sin(a) * l, Z = toi.z + cos(a) * l; if (dung(X, Z)) { toi.x = X; toi.z = Z; break; } } } doi(toi); if (dich) { if (hypot(toi.x - x0, toi.z - z0) < l * 0.35) { dich.ket = (dich.ket || 0) + dt; if (dich.ket > 0.5) { dich = null; vet.visible = false; } } }
      const h = atan2(vx, vz); toi.r += lech(h, toi.r) * min(1, dt * 11); if (!vr && dong - G.tay > 1.1) G.yaw += clamp(sin(h - G.yaw - PI), -1, 1) * dt * (dich ? 0.9 : 1.15) * (abs(lech(h, G.yaw + PI)) > 2.7 ? 0.25 : 1); }
    toi.s = toi.v > 7.5 ? 2 : toi.v > 0.5 ? 1 : 0; toi.ph += toi.v * dt * 1.75;
  }
  function nhinCam(dt) {
    hinh.position.set(toi.x, toi.y, toi.z); hinh.rotation.y = toi.r; hinh.position.y += dang(hinh, toi.ph, bay ? 0.25 : clamp(toi.v / 5, 0, 1.15)); if (R.xr.isPresenting) { rig.position.set(toi.x, toi.y, toi.z); return; }
    const c = cos(G.pitch), hx = sin(G.yaw) * c, hy = sin(G.pitch), hz = cos(G.yaw) * c, ty = 1.55 + toi.y, dai = innerWidth < innerHeight ? 1.15 : 1; let q = (G.d + toi.y * 0.8) * dai; const [d] = daoGan(toi.x, toi.z); for (let i = 1; i <= 14; i++) { const l = q * i / 14, [lx, lz] = trongDao(d, toi.x + hx * l, toi.z + hz * l); if (abs(lx) < d.b.w && abs(lz - d.b.z) < d.b.d && ty + hy * l < d.b.h) { q = max(1.6, l - q / 14); break; } } G.q = G.q === undefined || q < G.q ? q : G.q + (q - G.q) * min(1, dt * 4);
    cam.position.set(toi.x + hx * G.q, max(0.35, ty + hy * G.q), toi.z + hz * G.q); cam.lookAt(lookAt.set(toi.x, ty + 0.1 - (G.cu && dai > 1 ? 1.75 : 0), toi.z));
  }
  const phongGan = () => { let a = null, q = GAN; for (const p of P) { const l = hypot(p.x - toi.x, p.z - toi.z); if (l < q) { q = l; a = p; } } return bay ? null : a; };
  /** Nhãn phòng: gần thì hiện, cái nào đè lên nhãn gần hơn thì ẩn. */
  function xepNhan() {
    const da = [], f = 1 / Math.tan(cam.fov * PI / 360), ds = P.filter((p) => p.nhan).map((p) => [p, hypot(p.x - toi.x, p.z - toi.z)]).sort((a, b) => a[1] - b[1]);
    for (const [p, q] of ds) { const s = p.nhan, u = s.userData, l = s.position.distanceTo(cam.position), k = clamp(l / 9, 0.45, 1.1); s.scale.set(u.w.x * k, u.w.y * k, 1); let hien = q < 10; if (hien) { O3.copy(s.position).project(cam); const w = u.w.x * k * f / l / cam.aspect, h = u.w.y * k * f / l * 2, b = [O3.x - w, O3.x + w, O3.y, O3.y + h]; hien = O3.z < 1 && !da.some((c) => b[0] < c[1] && b[1] > c[0] && b[2] < c[3] && b[3] > c[2]); if (hien) da.push(b); } u.o += ((hien ? 1 : 0) - u.o) * 0.2; s.visible = u.o > 0.03; s.material.opacity = u.o; }
  }
  function canh(t) {
    veMay(t); chayCanh.forEach((f) => f(t)); const nhin = (x, z) => hypot(x - toi.x, z - toi.z);
    for (const d of DAO) {
      const q = nhin(d.x, d.z), gan2 = q < 48; d.nhom.visible = q < 62; if (gan2 && !d.da) { d.da = true; d.phong.slice().sort((a, b) => nhin(a.x, a.z) - nhin(b.x, b.z)).forEach((p) => hang.push(p)); } if (q > 75 || (calm && t > 1)) continue; d.chay(t);
      for (const { p, j } of d.ng) { const u = t * 0.22 + j * 2.4, x = d.xe ? 0.2 + sin(u) * 0.5 : sin(u) * 0.95 + (j ? 0.15 : -0.1), z = d.xe ? 1.15 : (d.id === 'secondary' ? 0.78 : 0.85) + j * 0.2, v = cos(u), b = floor(t * 4 + j) % 2; p.forEach((m, k) => { m.visible = k === b; m.position.set(x, 0.012, z); m.rotation.y = v > 0 ? PI / 2 : -PI / 2; }); }
    }
    for (const p of P) { if (!p.g) continue; const q = nhin(p.x, p.z); p.g.visible = hypot(p.x - cam.position.x, p.z - cam.position.z) > 2 || q < 1.6; if (p.tick && q < 26 && !calm) p.tick(t + p.i * 1.3); if (q < 10 && !p.nhan) { p.nhan = bang(p.name, { cao: 0.3 }); p.nhan.userData.w = p.nhan.scale.clone(); p.nhan.userData.o = 0; p.nhan.position.set(p.x, p.cao + 0.18, p.z); scene.add(p.nhan); } }
    xepNhan();
    for (const b of ban.values()) { const g = b.g, dx = b.x - g.position.x, dz = b.z - g.position.z, l = hypot(dx, dz), k = l > 14 ? 1 : 0.16; g.position.x += dx * k; g.position.z += dz * k; b.v += ((l > 0.04 ? (b.s === 2 ? 1.1 : 0.9) : 0) - b.v) * 0.2; b.ph += b.v * 0.19; g.rotation.y += lech(b.r, g.rotation.y) * 0.2; g.visible = nhin(g.position.x, g.position.z) < 95; g.position.y = g.visible ? dang(g, b.ph, b.v) : 0; }
  }
  const co = () => { const w = root.clientWidth || 1, h = root.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix(); }; const ro = new ResizeObserver(co); ro.observe(root); offs.push(() => ro.disconnect()); co();
  function vong(ms) {
    const t = ms / 1000; if (document.hidden && !R.xr.isPresenting) { truoc = t; return; } const dt = min(0.05, t - truoc || 0.016), that = t - truoc; truoc = t; dong += dt; khung++;
    if (khung > 90 && khung < 900 && !R.xr.isPresenting) { cham30 += that > 0.034 ? 1 : -0.5; cham30 = max(0, cham30); if (cham30 > 45 && pr > 0.9) { pr = max(0.85, pr * 0.78); R.setPixelRatio(pr); co(); cham30 = 0; if (pr < 1.1) sun.shadow.mapSize.set(1024, 1024), sun.shadow.map?.dispose(), sun.shadow.map = null; } }
    buoc(dt); canh(dong); nhinCam(dt); guiVt(); if (hang.length) dungVat(hang.shift());
    const g = phongGan(); if (g !== gan) { gan = g; cb.gan?.(g ? { sim: g.sim, ten: g.name, muc: muc(g) } : null); } const [d, q] = daoGan(toi.x, toi.z), o = q < 18 ? d.id : null; if (o !== daoCu) { daoCu = o; cb.dao?.(o); }
    sun.target.position.set(toi.x, 0, toi.z); sun.position.copy(sun.target.position).add(huongNang); vet.scale.setScalar(1 + sin(dong * 6) * 0.12); R.render(scene, cam);
  }
  R.compile(scene, cam); R.setAnimationLoop(vong); on(window, 'pagehide', luuCho); on(window, 'pageshow', () => { dangVao = false; });
  const api = {
    dao: DAO, P, toi, G, ban, R, den, cuChi, vaoVr, vao: () => gan && vao(gan), can: (v) => { joy = v; },
    doiNv(n) { nv = n; const u = hinh.userData.noi; if (u) boSprite(u); boNguoi(hinh); hinh = nguoiTu(n); scene.add(hinh); lam(hinh, 'tay'); gui({ t: 'nv', nv: n }); },
    /** Quay ra trước mặt nhân vật để chỉnh ngoại hình, rồi trả góc nhìn cũ. */
    soi(b) { if (b) { G.cu = [G.yaw, G.pitch, G.d]; G.yaw = toi.r; G.pitch = 0.12; G.d = 4.4; } else if (G.cu) { [G.yaw, G.pitch, G.d] = G.cu; G.cu = null; } },
    doiHo(h) { ho = h; toVien(); }, muc, nguoiO: () => { const n = {}; for (const b of ban.values()) { const [d, q] = daoGan(b.x, b.z); const k = q < 18 ? d.id : ''; n[k] = (n[k] || 0) + 1; } return n; },
    dispose() { tat = true; clearInterval(giu); clearTimeout(hen); luuCho(); ws?.close(); R.setAnimationLoop(null); offs.forEach((f) => f()); scene.traverse((o) => { o.geometry?.dispose?.(); }); R.dispose(); R.forceContextLoss(); cv.remove(); },
  }; window.__tg = api; return api;
}
