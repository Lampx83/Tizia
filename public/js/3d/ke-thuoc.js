/* Kệ thành phẩm 3D: mỗi lọ, tuýp, vỉ trên kệ là một bài bào chế, bấm vào là vào pha.
   Danh sách bài lấy từ DB (collection baoche-lessons); ở đây chỉ có hình của từng dạng thuốc. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Batch, canvasTex, glass, M } from './kit.js?v=1';
const P = Math.PI, V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);

/** nhãn cong dán quanh thân chai */
const nhan = (g, r, h, y, mau, chu, z = 0, x = 0) => {
  const t = canvasTex(320, 200, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 320, 200); c.fillStyle = mau; c.fillRect(0, 0, 320, 46); c.fillRect(0, 184, 320, 16); c.fillStyle = '#1c2b3a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 46; const f = () => { c.font = `800 ${s}px "Be Vietnam Pro","Segoe UI",sans-serif`; }; f(); while (c.measureText(chu).width > 290) { s -= 2; f(); } c.fillText(chu, 160, 100); c.fillStyle = '#b9c4cc'; for (const [y0, w] of [[138, 200], [156, 150]]) c.fillRect(160 - w / 2, y0, w, 7); });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true, -.95, 1.9), new THREE.MeshStandardMaterial({ map: t, roughness: .5, envMapIntensity: .4 })); m.position.set(x, y + h / 2, z); g.add(m);
};
const kinh = (g, geo, mau, op = .5, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: mau, transparent: true, opacity: op, roughness: .08, metalness: .05, envMapIntensity: 1.1 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
/** chai: thân, vai, cổ, nắp */
const chai = (b, g, { r = .17, h = .46, than = '#ffffff', nap = '#2f9e86', trong = 0, chu, mau }) => {
  const pts = [[0, 0], [r * .94, 0], [r, .02], [r, h * .74], [r * .82, h * .86], [r * .42, h * .93], [r * .42, h]];
  if (trong) { kinh(g, lathe(pts), than, trong); } else b.geo(lathe(pts), than, 0, 0, 0, { m: 'gloss' });
  b.cyl(r * .5, r * .5, .085, nap, 0, h - .005, 0, { m: 'gloss', n: 24 }); if (chu) nhan(g, r + .003, h * .42, h * .2, mau || nap, chu);
};
const tuyp = (b, g, { than = '#fff', mau = '#2f7fd0', chu, k = 1 }) => {
  const n = 28, v = [], H = .5 * k, R = .125 * k; const ring = (y, t) => Array.from({ length: n }, (_, i) => { const a = i / n * P * 2; return [Math.cos(a) * (R + t * R * .42), y, Math.sin(a) * R * (1 - t * .95)]; });
  const A = [ring(.1 * k, 0), ring(.34 * k, .35), ring(H, 1)]; for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; v.push(...A[q][i], ...A[q + 1][i], ...A[q][j], ...A[q][j], ...A[q + 1][i], ...A[q + 1][j]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); b.geo(geo, than, 0, 0, 0, { m: 'gloss' });
  b.box(R * 2.9, .05 * k, .016, than, 0, H - .01, 0, { m: 'gloss' }); b.cyl(R * .62, R, .045 * k, than, 0, .06 * k, 0, { m: 'gloss', n: 28 }); b.cyl(R * .66, R * .72, .075 * k, mau, 0, 0, 0, { m: 'gloss', n: 24 }); nhan(g, R * 1.1, .2 * k, .13 * k, mau, chu);
};
const hu = (b, g, { than, nap, chu, mau }) => { b.geo(lathe([[0, 0], [.2, 0], [.22, .025], [.22, .24], [.2, .27], [0, .27]]), than, 0, 0, 0, { m: 'gloss' }); b.cyl(.225, .225, .1, nap, 0, .265, 0, { m: 'gloss', n: 36 }); nhan(g, .223, .17, .05, mau || nap, chu); };
const ong = (b, g, x, z, mau, nuoc, vong) => { kinh(g, lathe([[0, 0], [.056, 0], [.06, .015], [.06, .26], [.022, .32], [.026, .35], [.034, .4], [.02, .47], [0, .48]], 20), mau, .42, x, 0, z); kinh(g, new THREE.CylinderGeometry(.05, .05, .2, 18), nuoc, .75, x, .11, z); b.geo(new THREE.TorusGeometry(.025, .005, 6, 18), vong, x, .335, z, { rx: P / 2 }); };
const nhoMat = (b, g, than, nap, chu) => { b.geo(lathe([[0, 0], [.12, 0], [.13, .02], [.13, .25], [.1, .3], [.05, .32], [.05, .36]]), than, 0, 0, 0, { m: 'gloss' }); b.cyl(.035, .062, .15, nap, 0, .345, 0, { m: 'gloss', n: 20 }); nhan(g, .133, .17, .05, nap, chu); };
const goi = (b, x, z, ry, mau, ry2 = 0) => { b.box(.24, .34, .035, '#ffffff', x, 0, z, { ry, rx: -.14, r: .012, m: 'gloss' }); b.box(.242, .13, .037, mau, x, .11, z + .004, { ry, rx: -.14, r: .012, m: 'gloss' }); b.box(.244, .016, .038, '#dfe6ea', x, .315, z - .018, { ry, rx: -.14 }); };

const HINH = {
  'nhu-tuong-dau-parafin': (b, g) => chai(b, g, { than: '#fbf6ea', nap: '#e3a63a', chu: 'Dầu parafin' }),
  'nhu-tuong-giam-dau': (b, g) => { chai(b, g, { than: '#ffe9df', nap: '#e5673f', chu: 'Giảm đau', r: .15 }); b.geo(new THREE.CapsuleGeometry(.03, .1, 4, 12), '#e5673f', .04, .56, 0, { rz: P / 2 - .2, m: 'gloss' }); },
  'hon-dich-antacid': (b, g) => { chai(b, g, { than: '#ffffff', nap: '#3d7fd6', chu: 'Antacid' }); kinh(g, lathe([[0, 0], [.06, 0], [.08, .13]], 24), '#dceefa', .45, .25, 0, .1); b.cyl(.066, .058, .07, '#ffffff', .25, .006, .1); },
  'hon-dich-ho-nuoc': (b, g) => { hu(b, g, { than: '#ffffff', nap: '#e58aa5', chu: 'Hồ nước' }); b.geo(new THREE.CapsuleGeometry(.018, .3, 4, 10), '#e9d8b8', .2, .2, .14, { rz: -.55 }); },
  'thuoc-tiem-lidocain': (b, g) => { for (const x of [-.16, 0, .16]) ong(b, g, x, x ? 0 : .07, '#d8f0fa', '#c6e8f8', '#3b82f6'); b.box(.56, .05, .3, '#ffffff', 0, -.002, .02, { r: .015 }); },
  'thuoc-tiem-vitamin-c': (b, g) => { for (const x of [-.16, 0, .16]) ong(b, g, x, x ? 0 : .07, '#a8561c', '#f0a236', '#fff3c4'); b.box(.56, .05, .3, '#ffffff', 0, -.002, .02, { r: .015 }); },
  'nho-mat-cloramphenicol': (b, g) => nhoMat(b, g, '#ffffff', '#24a27a', 'Cloramphenicol'),
  'nho-mat-natri-diclofenac': (b, g) => { nhoMat(b, g, '#eaf4ff', '#3b6fd6', 'Diclofenac'); b.geo(lathe([[0, .085], [.012, .055], [.026, .025], [.02, .006], [0, 0]], 16), '#7cc4f4', .22, .0, .08, { m: 'gloss' }); },
  'thuoc-mo-kem-cloramphenicol': (b, g) => tuyp(b, g, { mau: '#24a27a', chu: 'Kem 1%' }),
  'thuoc-mo-gel-lidocain': (b, g) => tuyp(b, g, { than: '#cfe9f7', mau: '#2f7fd0', chu: 'Gel lidocain' }),
  'thuoc-dat-truc-trang-paracetamol': (b) => { const dan = lathe([[0, 0], [.055, .005], [.075, .06], [.07, .16], [.05, .27], [.024, .335], [0, .35]], 24); b.box(.62, .05, .3, '#dfe7ec', 0, 0, .02, { r: .02, m: 'metal' }); for (const x of [-.19, 0, .19]) b.geo(dan, '#fdf8ec', x, .05, .02, { m: 'gloss' }); },
  'thuoc-dat-phu-khoa-cloramphenicol': (b) => { b.box(.62, .05, .3, '#e8dff0', 0, 0, .02, { r: .02, m: 'gloss' }); for (const x of [-.19, 0, .19]) b.ball(.09, '#fbf3f6', x, .17, .02, { s: [1, 1.45, 1], m: 'gloss', n: 22, k: 16 }); },
  'dung-dich-pvp-iod-10': (b, g) => chai(b, g, { than: '#6b2412', nap: '#f4f4f4', chu: 'PVP-Iod 10%', mau: '#a63c1e', trong: .92 }),
  'dung-dich-dau-xoa': (b, g) => chai(b, g, { than: '#2f9a4a', nap: '#e9c14b', chu: 'Dầu xoa', mau: '#2f9a4a', trong: .8, r: .13, h: .38 }),
  'siro-dextromethorphan': (b, g) => { chai(b, g, { than: '#8a4a17', nap: '#ffffff', chu: 'Siro ho', mau: '#d9622b', trong: .88, h: .52 }); b.geo(new THREE.SphereGeometry(.055, 18, 8, 0, P * 2, P / 2, P / 2), '#e4ecf0', .26, .07, .1, { m: 'metal' }); b.box(.17, .012, .022, '#e4ecf0', .36, .066, .1, { m: 'metal' }); },
  'thuoc-mo-benzosali': (b, g) => { hu(b, g, { than: '#fff4d8', nap: '#d98a24', chu: 'Benzosali' }); },
  'mo-tra-mat-tetracyclin-hydroclorid': (b, g) => tuyp(b, g, { than: '#fff8df', mau: '#e0a520', chu: 'Tra mắt 1%', k: .82 }),
  'thuoc-bot-pha-hon-dich-amoxicillin': (b, g) => { chai(b, g, { than: '#ffe3ea', nap: '#d94a6e', chu: 'Amoxicillin', trong: .75, r: .15 }); goi(b, .27, .02, -.25, '#d94a6e'); },
  'thuoc-com-sui-bot-paracetamol': (b, g) => { kinh(g, lathe([[0, 0], [.1, 0], [.13, .36], [.122, .36], [.094, .02], [0, .02]], 28), '#dff2fb', .4, -.12); kinh(g, new THREE.CylinderGeometry(.115, .096, .22, 26), '#fff1c4', .7, -.12, .135); const r = [[-.16, .1], [-.09, .17], [-.13, .22], [-.07, .08], [-.17, .19], [-.1, .28], [-.15, .33], [-.08, .36]]; r.forEach(([x, y], i) => b.ball(.013 + (i % 3) * .005, '#ffffff', x, y, .085, { m: 'gloss' })); goi(b, .2, 0, -.2, '#f09a2e'); },
  'thuoc-nang-cung-tetracyclin': (b) => { const v = (x, y, z, rz, ry) => { const c = new THREE.CapsuleGeometry(.062, .15, 8, 20), o = { rz, ry, m: 'gloss' }; b.geo(c, '#f6c733', x, y, z, o); const q = new V3(0, .058, 0).applyEuler(new THREE.Euler(0, ry, rz)); b.geo(new THREE.CapsuleGeometry(.0655, .06, 8, 20), '#d8402f', x + q.x, y + q.y, z + q.z, o); }; v(-.12, .066, .06, P / 2, .35); v(.14, .066, .03, P / 2, -.4); v(0, .185, .03, P / 2 - .06, .05); v(.06, .066, -.12, P / 2, .1); },
  'thuoc-vien-nen-paracetamol': (b) => { b.box(.5, .36, .02, '#cfd8de', -.03, .0, -.06, { rx: -.22, r: .009, m: 'metal' }); for (let i = 0; i < 8; i++) { const x = -.2 + (i % 4) * .113, y = i < 4 ? .1 : .24; b.geo(new THREE.CylinderGeometry(.04, .044, .03, 20), '#ffffff', x, y, -.046 - (y - .18) * .22, { rx: P / 2 - .22, m: 'gloss' }); } for (const [x, z] of [[.12, .15], [.24, .1]]) { b.cyl(.062, .062, .035, '#ffffff', x, 0, z, { n: 26, m: 'gloss' }); b.box(.1, .004, .008, '#cdd6db', x, .035, z); } },
};
const macDinh = (b, g, it) => chai(b, g, { than: '#ffffff', nap: '#2f9e86', chu: it.ten });

export async function moKe({ host, items, xong }) {
  await document.fonts.ready.catch(() => {}); const cv = document.createElement('canvas'); let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; host.prepend(cv);
  const S = new THREE.Scene(); S.background = new THREE.Color('#dfeae7'); const pg = new THREE.PMREMGenerator(R); S.environment = pg.fromScene(new RoomEnvironment(), .04).texture; pg.dispose();
  S.add(new THREE.HemisphereLight('#f4fbff', '#cdb797', .9)); const sun = new THREE.DirectionalLight('#fff1dc', 2); sun.position.set(-3.5, 6, 7.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4; S.add(sun, sun.target);
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 80), CW = 1.12, CH = 1.06, ke = new THREE.Group(); S.add(ke);
  const nut = [...host.querySelectorAll('a[data-id]')], mon = items.map((it, i) => { const g = new THREE.Group(), q = new THREE.Group(), b = new Batch(); (HINH[it.id] || macDinh)(b, q, it); b.into(q); q.scale.setScalar(1.36); g.add(q); S.add(g); return { it, g, q, el: nut[i], h: 0 }; });
  let cot = 0, W = 0, H = 0, hang = 0, vw = 0, vh = 0, dirty = 4, hot = null, vao = null, z0 = 0, mx = 0, cx = 0, last = 0;
  function dung(n) { // tủ kệ theo số cột
    cot = n; hang = Math.ceil(mon.length / n); W = n * CW + .2; H = hang * CH; ke.traverse((m) => m.geometry?.dispose()); ke.clear(); const b = new Batch(), go = '#c8955c', nen = '#f3eadb', D = .78;
    b.box(W + .24, H + .16, .06, nen, 0, -.04, -D / 2 - .03); for (const s of [-1, 1]) b.box(.12, H + .28, D + .06, go, s * (W / 2 + .06), -.06, 0, { r: .02 }); b.box(W + .34, .14, D + .16, go, 0, H + .08, .02, { r: .03 });
    for (let r = 0; r <= hang; r++) { b.box(W, .055, D, go, 0, r * CH - .055, 0, { r: .012 }); if (r < hang) b.box(W - .1, .02, .03, '#fffbe9', 0, (r + 1) * CH - .08, D / 2 - .12, { m: 'glow' }); }
    b.box(W + .34, .5, D + .1, '#3f8f80', 0, -.6, .02, { r: .02 }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * W / n; b.box(W / n - .05, .38, .03, '#4aa292', x, -.54, D / 2 + .08, { r: .012 }); b.box(.2, .03, .04, '#f2e6cf', x, -.3, D / 2 + .11, { r: .01, m: 'gloss' }); }
    b.box(60, 30, .1, '#dfeae7', 0, -9, -1.1); b.box(60, .1, 30, '#c9b08d', 0, -.7, 14); b.into(ke);
    mon.forEach((m, i) => { const r = Math.floor(i / n), c = i % n, k = r === hang - 1 ? mon.length - r * n : n; m.x = (c - (k - 1) / 2) * CW; m.y = (hang - 1 - r) * CH; m.g.position.set(m.x, m.y, .02); });
    Object.assign(sun.shadow.camera, { left: -W / 2 - 1, right: W / 2 + 1, top: H / 2 + 1.6, bottom: -H / 2 - 1.6, near: 1, far: 30 }); sun.position.set(-3.5, H / 2 + 5, 7.5); sun.target.position.set(0, H / 2, 0); sun.shadow.camera.updateProjectionMatrix(); R.shadowMap.needsUpdate = true;
  }
  const v = new V3(); let D = 9; const nhin = new V3();
  function aim(e = 0) { nhin.set(0, H / 2 - .16, 0); cam.position.set(cx * .5, H / 2 + .55, D); if (vao) { const t = new V3(vao.x, vao.y + .35, 0); nhin.lerp(t, e); cam.position.lerp(new V3(vao.x, vao.y + .55, 3.1), e); } cam.lookAt(nhin); cam.updateMatrixWorld(); }
  function dat() { for (const m of mon) { v.set(m.x, m.y - .035, .42).project(cam); const x = (v.x + 1) / 2 * vw, y = (1 - v.y) / 2 * vh; v.set(m.x + CW, m.y - .035, .42).project(cam); const w = (v.x + 1) / 2 * vw - x; v.set(m.x, m.y + CH * .86, .3).project(cam); const t = (1 - v.y) / 2 * vh; m.el.style.cssText = `width:${w.toFixed(1)}px;height:${(y - t + 20).toFixed(1)}px;transform:translate(${(x - w / 2).toFixed(1)}px,${t.toFixed(1)}px)`; } }
  function fit() {
    const r = host.getBoundingClientRect(); if (!r.width) return; vw = r.width; vh = r.height; const n = vw / vh > 1.15 ? 7 : vw / vh > .72 ? 5 : 3; if (n !== cot) dung(n);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.8e6 / (vw * vh)))); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); const t = Math.tan(cam.fov * P / 360); D = Math.max((H + .82) / 2 / t, (W + .3) / 2 / (t * cam.aspect)) + .5; aim(); dat(); dirty = 4;
  }
  mon.forEach((m) => { m.el.addEventListener('mouseenter', () => { hot = m; }); m.el.addEventListener('mouseleave', () => { if (hot === m) hot = null; }); m.el.addEventListener('focus', () => { hot = m; }); m.el.addEventListener('blur', () => { if (hot === m) hot = null; }); m.el.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || vao) return; e.preventDefault(); vao = m; z0 = performance.now(); host.classList.add('ke-vao'); setTimeout(() => { location.href = m.el.href; }, 420); }); });
  host.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { mx = e.clientX / innerWidth * 2 - 1; } });
  addEventListener('pageshow', (e) => { if (e.persisted) { vao = null; host.classList.remove('ke-vao'); aim(); dirty = 4; } });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let song = true;
  const tick = (ms) => { if (!song) return; requestAnimationFrame(tick); if (document.hidden) return; const lech = still ? 0 : (mx - cx) * .07; if (Math.abs(lech) > .0006) { cx += lech; aim(); dat(); dirty = 2; } let doi = dirty > 0 || vao; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms;
    for (const m of mon) { const to = m === hot || m === vao ? 1 : 0; if (Math.abs(to - m.h) > .003 || to) { m.h += (to - m.h) * Math.min(1, dt * 11); m.q.position.set(0, m.h * .05, m.h * .16); m.q.rotation.y = still ? 0 : Math.sin(ms / 420) * .38 * m.h; doi = true; } }
    if (vao) { const u = clamp((ms - z0) / 480, 0, 1); aim(u * u * (3 - 2 * u)); } if (!doi) return; if (dirty) dirty--; R.render(S, cam); };
  const ro = new ResizeObserver(fit); ro.observe(host); fit(); R.shadowMap.needsUpdate = true; R.render(S, cam); host.classList.add('ke-xong'); xong?.(); requestAnimationFrame(tick); window.__ke = { R, S };
  return { stop() { song = false; ro.disconnect(); R.dispose(); cv.remove(); } };
}
