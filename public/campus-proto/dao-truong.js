// Mỗi trường đang mở là một hòn đảo nổi: cảnh 3D của trang chủ (nhúng qua iframe để không vướng importmap).
// Đảo, nhà và món đặc trưng của từng trường nằm ở dao.js (dùng chung với /the-gioi).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, rnd } from './buildings-3d.js?v=1';
import { dungDao, RAD } from './dao.js?v=1';

const { sin, cos, PI, min, max, abs, round, floor } = Math, qs = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(R.domElement); const cv = R.domElement; cv.setAttribute('aria-hidden', 'true');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 260);
scene.add(new THREE.HemisphereLight('#dfeaff', '#7d6a8a', 1.5));
const sun = new THREE.DirectionalLight('#ffe3b8', 3.1); sun.position.set(-16, 26, 17); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#8fb4ff', 0.9); rim.position.set(14, 6, -18); scene.add(rim);


const nhans = [...document.querySelectorAll('#nhan a')], my = qs.get('my'), dao8 = [];
nhans.forEach((a, i) => {
  const id = a.dataset.d, d = dungDao(id, i + 1), g = d.g;
  scene.add(g);
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD * 0.5, 3.4, 12), new THREE.MeshBasicMaterial({ visible: false })); pick.position.y = 0.2; pick.userData.i = i; g.add(pick);
  if (id === my) a.classList.add('my');
  dao8.push({ ...d, id, a, pick, pha: i * 0.9, len: 0, xe: id === 'driving' });
});

// ── bầu trời: sao, mây, tên lửa ───────────────────────────────────────────
const troi = new THREE.Group(); scene.add(troi);
{ const r = rnd(9), n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * 130; p[i * 3 + 1] = r() * 44 - 14; p[i * 3 + 2] = -46 - r() * 20; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); troi.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.85 }))); }
const matMay = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#b9c6ff', emissiveIntensity: 0.28 }), may = [];
for (let i = 0; i < 9; i++) { const r = rnd(40 + i), k = new Kit(); for (let j = 0; j < 6; j++) k.ball(0.5 + r() * 0.45, (j - 2.5) * 0.62, r() * 0.25, (r() - 0.5) * 0.6, '#fff', { seg: 16, seg2: 12, sc: [1.1, 0.72, 0.9] }); const m = new THREE.Mesh(mergeGeometries(k.s), matMay); scene.add(m); may.push({ m, v: 0.12 + r() * 0.14, u: r(), y: r(), s: 0.7 + r() * 0.6 }); }
const lua = new Kit(); lua.cyl(0.24, 0.9, 0, -0.45, 0, '#ffffff', { top: 0.2, seg: 20 }).cyl(0.2, 0.42, 0, 0.45, 0, '#ff6b57', { top: 0.01, seg: 20 }).ball(0.1, 0, 0.15, 0.19, '#5bb8f0').cyl(0.15, 0.1, 0, -0.55, 0, '#5a6880', { top: 0.19, seg: 16 }); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; lua.box(0.26, 0.34, 0.035, cos(a) * 0.3, -0.5, sin(a) * 0.3, '#ff6b57', { ry: -a }); } const TL = lua.build(); const phut = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62, 14), new THREE.MeshBasicMaterial({ color: '#ffc24b' })); phut.rotation.x = PI; phut.position.y = -0.86; TL.add(phut); scene.add(TL);
TL.traverse((o) => { o.castShadow = false; });

// ── xếp đảo cho vừa khung ─────────────────────────────────────────────────
let KG = { x0: -10, x1: 10, z0: -5, z1: 5 }; const v3 = new THREE.Vector3(), EL = 0.5;
function xep() {
  const w = innerWidth, h = innerHeight, dt = w < 641; R.setPixelRatio(min(devicePixelRatio, dt ? 2 : 1.75)); R.setSize(w, h); cam.aspect = w / h;
  const tren = dt ? 172 : min(150, h * 0.17), duoi = dt ? 86 : 34, le = dt ? 6 : 26, N = dao8.length, rong = w / h > 1.25, cot = rong ? (N > 8 ? 5 : 4) : w / h > 0.85 ? 3 : 2, hang = Math.ceil(N / cot), GX = 5.75; cam.fov = cot === 2 ? 9 : 24; cam.far = 900;
  const dat = (GZ) => { dao8.forEach((d, i) => { const r = Math.floor(i / cot), c = i % cot, n = min(cot, N - r * cot), so = rong && N % cot === 0 ? (r % 2 ? 0.25 : -0.25) : 0; d.x = (c - (n - 1) / 2 + so) * GX; d.z = (r - (hang - 1) / 2) * GZ + (rong ? (c % 2 ? 0.55 : -0.55) * (r ? -1 : 1) : cot === 2 ? (c ? 0.8 : -0.8) : 0); d.y = rong ? (c > 0 && c < n - 1 ? -0.1 : 0.25) : 0; }); };
  const bien = () => { let a = 9, b = -9, c = 9, e = -9; for (const d of dao8) for (const [x, y, z] of [[-RAD, 0, 0], [RAD, 0, 0], [0, d.top + 0.25, -0.8], [0, -1.55, RAD * 0.7]]) { v3.set(d.x + x, d.y + y, d.z + z).project(cam); a = min(a, v3.x); b = max(b, v3.x); c = min(c, v3.y); e = max(e, v3.y); } return [(a + b) / 2, (c + e) / 2, (b - a) / 2, (e - c) / 2]; };
  let GZ = 6; cam.clearViewOffset(); let D = cot === 2 ? 160 : 60; const dir = new THREE.Vector3(0, sin(EL), cos(EL)), mucX = (w - 2 * le) / w, mucY = (h - tren - duoi) / h;
  for (let i = 0; i < 9; i++) { dat(GZ); cam.position.copy(dir).multiplyScalar(D); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const [, , bx, by] = bien(); D *= max(bx / mucX, by / mucY); GZ = min(cot === 2 ? 12 : 8.4, max(5.3, GZ * (bx / mucX) / (by / mucY) ** 1)); }
  cam.position.copy(dir).multiplyScalar(D); cam.updateMatrixWorld(); const [cx, cy] = bien(); cam.setViewOffset(w, h, cx * w / 2, (-cy * h / 2) - (tren - duoi) / 2, w, h); cam.updateProjectionMatrix();
  const xs = dao8.map((d) => d.x), zs = dao8.map((d) => d.z); KG = { x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) }; const S = max(KG.x1 - KG.x0, KG.z1 - KG.z0) / 2 + 4; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(-16, 26, 17).multiplyScalar(1.2);
}

// ── chọn, bấm ─────────────────────────────────────────────────────────────
const ray = new THREE.Raycaster(), mp = new THREE.Vector2(); let hot = -1, di = false;
const sang = (i) => { if (i === hot) return; hot = i; nhans.forEach((a, j) => a.classList.toggle('on', i === j)); cv.style.cursor = i >= 0 ? 'pointer' : ''; };
const trung = (e) => { mp.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(mp, cam); const h = ray.intersectObjects(dao8.map((d) => d.pick))[0]; return h ? h.object.userData.i : -1; };
const vao = (i) => { if (di) return; di = true; sang(i); setTimeout(() => { di = false; (window.top || window).location.href = nhans[i].href; }, calm ? 0 : 260); };
cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') sang(trung(e)); }); cv.addEventListener('pointerleave', () => sang(-1)); cv.addEventListener('click', (e) => { const i = trung(e); if (i >= 0) vao(i); });
nhans.forEach((a, i) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') sang(i); }); a.addEventListener('pointerleave', () => sang(-1)); a.addEventListener('focus', () => sang(i)); a.addEventListener('blur', () => sang(-1)); });

// ── vòng vẽ (30 hình/giây là đủ, đỡ tốn pin) ──────────────────────────────
function canh(t) {
  for (const d of dao8) {
    const i = dao8.indexOf(d); d.len += ((i === hot ? 1 : 0) - d.len) * 0.16; d.g.position.set(d.x, d.y + (calm ? 0 : sin(t * 0.7 + d.pha) * 0.1) + d.len * 0.35, d.z); d.g.rotation.y = calm ? 0 : sin(t * 0.32 + d.pha) * 0.07; d.g.scale.setScalar(1 + d.len * 0.07); d.chay(t);
    for (const { p, j } of d.ng) { const u = t * 0.3 + j * 2.4 + d.pha, x = d.xe ? 0.2 + sin(u) * 0.5 : sin(u) * 0.95 + (j ? 0.15 : -0.1), z = d.xe ? 1.15 : (d.id === 'secondary' ? 0.78 : 0.85) + j * 0.2, v = cos(u), b = floor(t * 4 + j) % 2; p.forEach((m, q) => { m.visible = q === b; m.position.set(x, 0.012, z); m.rotation.y = v > 0 ? PI / 2 : -PI / 2; }); }
  }
  const L = (KG.x1 - KG.x0) + 22; for (const c of may) { const u = (c.u + t * c.v / L) % 1; c.m.position.set(KG.x0 - 11 + u * L, -3.4 - c.y * 2.2, KG.z0 - 3 + c.y * (KG.z1 - KG.z0 + 4)); c.m.scale.setScalar(c.s); }
  const a = t * 0.16 + 0.9, rx = (KG.x1 - KG.x0) / 2 + 3.5; TL.position.set(cos(a) * rx, 3.6 + sin(a * 2) * 0.8, KG.z0 - 1.5 + sin(a) * 4); v3.set(-sin(a) * rx, cos(a * 2) * 1.6, cos(a) * 4).normalize(); TL.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3); phut.scale.y = 0.85 + sin(t * 26) * 0.2;
}
function nhan() { const w = innerWidth, h = innerHeight; for (const d of dao8) { v3.set(d.x, d.g.position.y - 0.62, d.z + RAD * 0.98).project(cam); const W = d.a.offsetWidth || 136, x = round(min(w - W - 4, max(4, (v3.x + 1) * w / 2 - W / 2)) * 2) / 2, y = round(((1 - v3.y) * h / 2 - 8) * 2) / 2; const s = `translate(${x}px,${y}px)`; if (s !== d.s) { d.s = s; d.a.style.transform = s; } } }
let seen = true, last = 0, id = 0; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(cv);
const ve = (t) => { canh(t); nhan(); R.render(scene, cam); };
xep(); ve(1.2); document.body.classList.add('xong'); parent.postMessage({ type: 'dao-xong' }, '*'); window.__dao = { dao8, cam, R };
addEventListener('resize', () => { xep(); ve(performance.now() / 1000); });
const vong = (ms) => { id = requestAnimationFrame(vong); if (!seen || document.hidden || ms - last < 30) return; last = ms; ve(ms / 1000 + 1.2); };
if (!calm) id = requestAnimationFrame(vong); else [...nhans].forEach((a) => ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((n) => a.addEventListener(n, () => { for (let i = 0; i < 20; i++) canh(1.2); ve(1.2); })));
