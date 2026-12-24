// Mỗi trường đang mở là một hòn đảo nổi: cảnh 3D của trang chủ (nhúng qua iframe để không vướng importmap).
// Nhà, cây, người lấy từ buildings-3d.js như khuôn viên; ở đây chỉ dựng đảo và vài món đặc trưng mỗi trường.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, makeBuilding, makeTree, makePerson, carInto, animal, hedge, mat, rnd, shade } from './buildings-3d.js?v=1';

const { sin, cos, PI, min, max, abs, round, floor } = Math, qs = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(R.domElement); const cv = R.domElement; cv.setAttribute('aria-hidden', 'true');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 260);
scene.add(new THREE.HemisphereLight('#dfeaff', '#7d6a8a', 1.5));
const sun = new THREE.DirectionalLight('#ffe3b8', 3.1); sun.position.set(-16, 26, 17); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#8fb4ff', 0.9); rim.position.set(14, 6, -18); scene.add(rim);

const mesh = (g, x = 0, y = 0, z = 0, ry = 0, s = 1, m = mat) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o; };

// ── hòn đảo ───────────────────────────────────────────────────────────────
const RAD = 2.5;
function dao(k, seed, co, dat = '#a9785a') {
  const r = rnd(seed * 131 + 7), n = 30, ph = [r() * 6, r() * 6, r() * 6], bk = (a) => 1 + 0.045 * sin(a * 2 + ph[0]) + 0.035 * sin(a * 3 + ph[1]) + 0.02 * sin(a * 5 + ph[2]);
  const vong = (q, y, j) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, d = RAD * bk(a) * q * (1 + (r() - 0.5) * j); return [cos(a) * d, y + (r() - 0.5) * j * 1.4, sin(a) * d]; });
  const noi = (A, B) => { const v = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; v.push(...A[i], ...A[j], ...B[i], ...A[j], ...B[j], ...B[i]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  const e0 = vong(0.97, 0, 0), e1 = vong(1, -0.07, 0), e2 = vong(0.985, -0.26, 0.05), e3 = vong(0.84, -0.75, 0.14), e4 = vong(0.56, -1.35, 0.24), e5 = vong(0.24, -1.95, 0.4), e6 = Array.from({ length: n }, () => [0.05, -2.35, 0.03]);
  const v = []; for (let i = 0; i < n; i++) v.push(0, 0, 0, ...e0[(i + 1) % n], ...e0[i]); const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); top.computeVertexNormals();
  k.add(top, co).add(noi(e0, e1), shade(co, 1.06)).add(noi(e1, e2), shade(co, 0.8), 0, 0, 0, { vary: 0.14 }).add(noi(e2, e3), dat, 0, 0, 0, { vary: 0.2 }).add(noi(e3, e4), shade(dat, 0.82), 0, 0, 0, { vary: 0.24 }).add(noi(e4, e5), shade(dat, 0.66), 0, 0, 0, { vary: 0.24 }).add(noi(e5, e6), shade(dat, 0.55), 0, 0, 0, { vary: 0.2 });
}
const san = (k, w, d, x, z, c, y = 0.012) => k.box(w, 0.012, d, x, y - 0.006, z, c);
const tron = (k, r, x, z, c, y = 0.012) => k.cyl(r, 0.012, x, y - 0.006, z, c, { seg: 32 });

// ── món đặc trưng ─────────────────────────────────────────────────────────
const MON = {
  preschool(k, g) { // cầu trượt, xích đu, thú nhỏ
    tron(k, 0.62, -1.35, 1.25, '#ffd98c'); for (const [x, z] of [[-1.75, 1.05], [-1.45, 1.05], [-1.75, 0.8], [-1.45, 0.8]]) k.cyl(0.025, 0.62, x, 0, z, '#5bbf8a', { seg: 8 });
    k.box(0.36, 0.04, 0.32, -1.6, 0.4, 0.92, '#58a7e0').gable(0.42, 0.18, 0.4, -1.6, 0.62, 0.92, '#f2668b').box(0.24, 0.025, 0.74, -1.6, 0.21, 1.38, '#ffcf3f', { rx: 0.55 }).box(0.025, 0.09, 0.74, -1.73, 0.21, 1.38, '#f2a72e', { rx: 0.55 }).box(0.025, 0.09, 0.74, -1.47, 0.21, 1.38, '#f2a72e', { rx: 0.55 });
    for (const s of [0, 0.75]) k.cyl(0.022, 0.62, 1.1 + s, 0, 1.42, '#f2668b', { seg: 8 }); k.cyl(0.022, 0.8, 1.475, 0.22, 1.42, '#f2668b', { rz: PI / 2, seg: 8 });
    const du = new Kit(); for (const x of [-0.17, 0.17]) { for (const q of [-0.06, 0.06]) du.box(0.008, 0.36, 0.008, x + q, -0.36, 0, '#f7f7f7'); du.box(0.16, 0.02, 0.08, x, -0.38, 0, '#58a7e0'); } const D = du.build(); D.position.set(1.475, 0.62, 1.42); g.add(D);
    animal(k, 'tho', -0.35, 1.55, 0.5); animal(k, 'vit', 0.1, 1.75, -0.6); animal(k, 'vit', 0.3, 1.6, -0.9); animal(k, 'meo', 0.75, 1.75, 0.3);
    return (t) => { D.rotation.x = sin(t * 2.1) * 0.5; };
  },
  primary(k, g) { // nhảy lò cò, bóng bay
    for (let i = 0; i < 7; i++) san(k, 0.22, 0.22, i % 3 === 1 ? -1.42 : i % 3 === 2 ? -1.16 : -1.29, 0.7 + round(i * 0.67) * 0.25, ['#ffd24a', '#ff8d6b', '#6fc3ee', '#8bd46e'][i % 4]);
    const b = new Kit(); ['#ff6b6b', '#ffd24a', '#5bb8f0', '#8bd46e', '#c58bf0'].forEach((c, i) => { const a = i * 1.26, r = i ? 0.15 : 0; b.ball(0.12, cos(a) * r, 0.95 + (i ? 0 : 0.14), sin(a) * r, c, { sc: [1, 1.16, 1] }).box(0.005, 0.62, 0.005, cos(a) * r * 0.5, 0.28, sin(a) * r * 0.5, '#ffffff'); }); const B = b.build(); B.position.set(1.55, 0, 1.2); g.add(B);
    return (t) => { B.rotation.z = sin(t * 0.9) * 0.08; B.rotation.x = cos(t * 0.7) * 0.06; };
  },
  secondary(k, g) { // sân bóng rổ
    san(k, 1.5, 0.95, -0.05, 1.5, '#d9764a'); san(k, 1.42, 0.02, -0.05, 1.5, '#ffffff', 0.02); for (const z of [1.04, 1.96]) san(k, 1.5, 0.025, -0.05, z, '#ffffff', 0.02); tron(k, 0.18, -0.05, 1.5, '#ffffff', 0.022); tron(k, 0.155, -0.05, 1.5, '#d9764a', 0.026);
    k.cyl(0.03, 0.62, -0.95, 0, 1.5, '#4a5568', { seg: 8 }).box(0.03, 0.26, 0.4, -0.86, 0.5, 1.5, '#ffffff').box(0.034, 0.1, 0.14, -0.858, 0.55, 1.5, '#e2553a'); k.add(new THREE.TorusGeometry(0.075, 0.011, 6, 18), '#e2553a', -0.76, 0.56, 1.5, { rx: PI / 2 });
    const b = mesh(new Kit().ball(0.06, 0, 0, 0, '#ef8a3c', { seg: 14, seg2: 10 }).s[0]); g.add(b);
    return (t) => { const p = (t * 0.55) % 1; if (p < 0.6) { const q = p / 0.6; b.position.set(0.35 - 1.1 * q, 0.25 + 1.75 * q - 1.44 * q * q, 1.5); } else { const q = (p - 0.6) / 0.4; b.position.set(-0.75 + 1.1 * q, 0.06 + 0.5 * abs(cos(q * PI * 1.5)) * (1 - q * 0.6), 1.5); } };
  },
  highschool(k, g) { // kính thiên văn, mô hình nguyên tử
    tron(k, 0.5, -1.3, 1.35, '#cfd8e3'); const T = new Kit(); T.cyl(0.075, 0.62, 0, -0.2, 0, '#eef3f8', { top: 0.095, seg: 16 }).cyl(0.1, 0.05, 0, 0.42, 0, '#2f5f95', { seg: 16 }).cyl(0.035, 0.14, 0, -0.34, 0, '#2b3a50', { seg: 10 }); const O = T.build(); O.position.set(-1.3, 0.52, 1.35); O.rotation.set(0.75, 0.5, 0, 'YXZ'); g.add(O);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; k.cyl(0.018, 0.55, -1.3 + cos(a) * 0.12, 0, 1.35 + sin(a) * 0.12, '#4a5a70', { rz: cos(a) * 0.4, rx: -sin(a) * 0.4, seg: 7 }); }
    k.cyl(0.2, 0.3, 1.35, 0, 1.35, '#e8edf3', { top: 0.15, seg: 20 }); const A = new THREE.Group(); A.position.set(1.35, 0.72, 1.35); const q = new Kit(); for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 1 - i / 2.6, r = 0.055; q.ball(0.05, cos(a) * r, y * 0.045, sin(a) * r, i % 2 ? '#ff7a59' : '#4f8df0'); } A.add(q.build()); const vq = []; for (let i = 0; i < 3; i++) { const v = new THREE.Group(); v.rotation.set(1.1, 0, i * PI / 3 * 2); v.add(mesh(new Kit().add(new THREE.TorusGeometry(0.3, 0.009, 6, 40), '#ffffff').s[0])); const e = mesh(new Kit().ball(0.035, 0, 0, 0, '#ffd24a').s[0]); v.add(e); vq.push(e); A.add(v); } g.add(A);
    return (t) => { O.rotation.y = 0.5 + sin(t * 0.35) * 0.7; A.rotation.y = t * 0.5; vq.forEach((e, i) => { const a = t * 2.2 + i * 2.1; e.position.set(cos(a) * 0.3, sin(a) * 0.3, 0); }); };
  },
  pharmacy(k, g) { // cối chày, viên nang, luống dược liệu
    k.cyl(0.24, 0.4, -1.35, 0.05, 1.35, '#f4efe4', { top: 0.36, seg: 26 }).cyl(0.28, 0.07, -1.35, 0, 1.35, '#e2dac8', { seg: 26 }).cyl(0.31, 0.02, -1.35, 0.44, 1.35, '#7fb668', { seg: 26 });
    const P = new Kit().cyl(0.05, 0.62, 0, 0, 0, '#f4efe4', { top: 0.035, seg: 12 }).ball(0.07, 0, 0.02, 0, '#f4efe4').build(); P.position.set(-1.35, 0.44, 1.35); g.add(P);
    const V = new Kit(); V.add(new THREE.CapsuleGeometry(0.13, 0.17, 6, 18), '#ffffff').add(new THREE.CylinderGeometry(0.134, 0.134, 0.12, 18), '#ff6f61', 0, 0.07, 0).add(new THREE.SphereGeometry(0.134, 18, 8, 0, PI * 2, 0, PI / 2), '#ff6f61', 0, 0.12, 0); const C = V.build(); C.position.set(0.05, 0.42, 1.7); g.add(C); tron(k, 0.24, 0.05, 1.7, '#d7efe6'); k.box(0.4, 0.13, 0.08, -0.75, 1.42, 0.2, '#25b07a').box(0.13, 0.4, 0.08, -0.75, 1.285, 0.2, '#25b07a').cyl(0.02, 0.3, -0.75, 1.0, 0.2, '#8a9aa8');
    for (let l = 0; l < 3; l++) { k.box(0.9, 0.05, 0.17, 1.35, 0, 0.95 + l * 0.3, '#7a563c'); for (let i = 0; i < 6; i++) { const x = 0.98 + i * 0.15, z = 0.95 + l * 0.3; k.ball(0.065, x, 0.1, z, ['#5fae4e', '#4a9a5a', '#86bf4d'][l]); if ((i + l) % 2) k.ball(0.03, x, 0.17, z, ['#f6c945', '#c58be0', '#ff8fa3'][l]); } }
    return (t) => { P.rotation.set(0.28 * sin(t * 1.9), 0, 0.28 * cos(t * 1.9)); C.rotation.set(0.35, t * 0.8, 0.5); C.position.y = 0.42 + sin(t * 1.4) * 0.05; };
  },
  it(k, g) { // rô-bốt, chảo thu
    tron(k, 0.55, -1.25, 1.35, '#2b3e52'); tron(k, 0.42, -1.25, 1.35, '#35d0e6', 0.018); tron(k, 0.39, -1.25, 1.35, '#2b3e52', 0.022);
    const r = new Kit(); r.box(0.26, 0.24, 0.18, 0, 0.2, 0, '#f2f6f9').box(0.16, 0.08, 0.01, 0, 0.3, 0.095, '#35d0e6').box(0.22, 0.18, 0.18, 0, 0.47, 0, '#dfe8ee').box(0.18, 0.1, 0.01, 0, 0.51, 0.095, '#13242f').cyl(0.009, 0.1, 0, 0.65, 0, '#8a9aa8').ball(0.028, 0, 0.77, 0, '#ff6f61'); for (const s of [-1, 1]) r.ball(0.02, s * 0.045, 0.565, 0.1, '#5fe3f2').box(0.07, 0.2, 0.09, s * 0.07, 0, 0, '#5b6f82').ball(0.045, s * 0.16, 0.42, 0, '#5b6f82'); const Q = r.build(); Q.position.set(-1.25, 0.02, 1.35); g.add(Q);
    const tay = [-1, 1].map((s) => { const m = new Kit().box(0.05, 0.2, 0.06, 0, -0.2, 0, '#dfe8ee').ball(0.036, 0, -0.21, 0, '#5b6f82').build(); m.position.set(s * 0.175, 0.42, 0); Q.add(m); return m; });
    k.cyl(0.05, 0.4, 1.4, 0, 1.4, '#8a9aa8', { seg: 10 }); const d = new Kit(); const da = new THREE.SphereGeometry(0.34, 24, 8, 0, PI * 2, 0, 1.0); d.add(da, '#f4f7fa', 0, 0.34, 0, { rx: PI }).cyl(0.01, 0.26, 0, 0, 0, '#8a9aa8').ball(0.03, 0, 0.27, 0, '#ff6f61'); const E = d.build(); E.children[0].material = mat2; E.position.set(1.4, 0.5, 1.4); E.rotation.order = 'YXZ'; g.add(E);
    return (t) => { E.rotation.set(0.7, 0.4 + sin(t * 0.4) * 0.8, 0); tay[1].rotation.z = 2.5 + sin(t * 6) * 0.3; tay[0].rotation.x = sin(t * 2) * 0.3; Q.rotation.y = sin(t * 0.6) * 0.4; };
  },
  language(k, g) { // bốt điện thoại, quả địa cầu
    k.box(0.32, 0.06, 0.32, -1.4, 0, 1.3, '#8e2a24').box(0.28, 0.66, 0.28, -1.4, 0.06, 1.3, '#d23a30').box(0.33, 0.07, 0.33, -1.4, 0.72, 1.3, '#b8302a').box(0.2, 0.5, 0.285, -1.4, 0.14, 1.3, '#bfe0ea', { glass: true }).box(0.285, 0.5, 0.2, -1.4, 0.14, 1.3, '#bfe0ea', { glass: true });
    for (let i = 1; i < 4; i++) k.box(0.29, 0.015, 0.29, -1.4, 0.14 + i * 0.125, 1.3, '#d23a30');
    k.cyl(0.16, 0.12, 1.3, 0, 1.4, '#7a5b43', { top: 0.1, seg: 20 }); k.add(new THREE.TorusGeometry(0.36, 0.014, 6, 30, PI), '#d9b25a', 1.3, 0.5, 1.4, { rz: -PI / 2 + 0.4 });
    const q = new Kit().ball(0.32, 0, 0, 0, '#4b9be0', { seg: 26, seg2: 18 }), rr = rnd(5); for (let i = 0; i < 15; i++) { const u = rr() * 1.7 - 0.85, a = rr() * 6.28, s = Math.sqrt(1 - u * u), h = 0.07 + rr() * 0.07; q.ball(h, cos(a) * s * 0.275, u * 0.275, sin(a) * s * 0.275, i % 3 ? '#7cc46a' : '#e8cf8a', { seg: 12 }); } const G = new THREE.Group(), qq = q.build(); G.add(qq); G.position.set(1.3, 0.5, 1.4); G.rotation.z = 0.4; g.add(G);
    return (t) => { qq.rotation.y = t * 0.6; };
  },
  medicine(k, g) { // tượng trái tim đập, xe cứu thương, bồn thuốc nam
    tron(k, 0.5, -1.35, 1.35, '#f4d3d1'); k.cyl(0.24, 0.22, -1.35, 0, 1.35, '#ffffff', { top: 0.2, seg: 26 }); const s = new THREE.Shape(); s.moveTo(0, -0.3); s.bezierCurveTo(-0.5, 0.05, -0.3, 0.4, 0, 0.17); s.bezierCurveTo(0.3, 0.4, 0.5, 0.05, 0, -0.3);
    const h = new Kit().add(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 20 }), '#e5484d', 0, 0, -0.06).build(); h.position.set(-1.35, 0.68, 1.35); g.add(h);
    san(k, 2.3, 0.42, 0.65, 1.68, '#6f777d'); for (let i = 0; i < 5; i++) san(k, 0.2, 0.03, -0.25 + i * 0.45, 1.68, '#f3efe0', 0.02); const x = new Kit(); carInto(x, 0, 0, 0, '#ffffff', 'amb'); const A = x.build(); A.scale.setScalar(1.35); g.add(A); for (let i = 0; i < 5; i++) k.ball(0.07, 1.0 + i * 0.2, 0.06, 1.12, ['#5fae4e', '#ff8fa3', '#86bf4d'][i % 3]);
    return (t) => { const p = t * 1.15 % 1; h.scale.setScalar(1 + 0.1 * Math.exp(-(((p - 0.12) / 0.06) ** 2)) + 0.07 * Math.exp(-(((p - 0.34) / 0.07) ** 2))); h.rotation.y = sin(t * 0.5) * 0.5; const u = t * 0.45, v = cos(u); A.position.set(0.65 + sin(u) * 0.72, 0.02, 1.68); A.rotation.y = (truc ? PI / 2 : 0) + (v > 0 ? 0 : PI); };
  },
  safety(k, g) { // xe chữa cháy phun nước vào đám lửa, phao cứu sinh trên hồ
    san(k, 2.5, 0.46, 0.35, 1.72, '#6f777d'); for (let i = 0; i < 5; i++) san(k, 0.2, 0.03, -0.6 + i * 0.47, 1.72, '#f3efe0', 0.02);
    const x = new Kit(); x.box(0.3, 0.26, 0.24, 0, 0.09, 0.3, '#e0342c').box(0.24, 0.1, 0.02, 0, 0.21, 0.421, '#9fc6d4', { glass: true }).box(0.3, 0.22, 0.52, 0, 0.09, -0.1, '#e0342c').box(0.306, 0.04, 0.78, 0, 0.13, 0.03, '#ffffff').box(0.08, 0.04, 0.05, -0.07, 0.35, 0.3, '#4b9be0').box(0.08, 0.04, 0.05, 0.07, 0.35, 0.3, '#ff5a4a'); for (const s of [-1, 1]) { x.box(0.02, 0.02, 0.72, s * 0.06, 0.36, -0.08, '#dfe5e8'); for (const z of [0.27, -0.2]) x.cyl(0.075, 0.05, s * 0.14, 0.075, z, '#22292e', { seg: 16, rz: PI / 2 }); } for (let i = 0; i < 7; i++) x.box(0.12, 0.015, 0.02, 0, 0.36, -0.4 + i * 0.11, '#dfe5e8');
    const A = x.build(); A.scale.setScalar(1.25); A.position.set(0.55, 0.02, 1.72); A.rotation.y = -PI / 2; g.add(A);
    tron(k, 0.46, 1.55, 1.05, '#e9d9ae'); tron(k, 0.4, 1.55, 1.05, '#4fb4d8', 0.02); const p = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 10, 26), new THREE.MeshStandardMaterial({ color: '#ff7a3d', roughness: 0.5 })); p.rotation.x = -PI / 2; p.position.set(1.55, 0.05, 1.05); p.castShadow = true; g.add(p);
    k.cyl(0.2, 0.05, -1.62, 0, 1.35, '#8a5a34', { seg: 12 }); const lua = ['#ff5a2a', '#ff9d2e', '#ffd95a'].map((c, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17 - i * 0.045, 0.52 - i * 0.12, 12), new THREE.MeshBasicMaterial({ color: c })); m.position.set(-1.62, 0.28 - i * 0.05, 1.35 + i * 0.05); g.add(m); return m; });
    const n = 14, nuoc = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: '#c9f0ff' })); g.add(m); return m; });
    return (t) => { p.position.y = 0.05 + sin(t * 1.6) * 0.012; p.rotation.z = t * 0.3; lua.forEach((m, i) => m.scale.set(1 + sin(t * 9 + i) * 0.08, 0.85 + 0.2 * sin(t * 11 + i * 2), 1)); nuoc.forEach((m, i) => { const u = (t * 0.9 + i / n) % 1; m.position.set(0.1 - 1.65 * u, 0.5 + 0.95 * u - 1.22 * u * u, 1.72 - 0.35 * u); }); };
  },
  driving(k, g) { // đường vòng, ô tô chạy, đèn tín hiệu
    const vo = (r, c, y) => { const s = new THREE.Shape(); s.absellipse(0, 0, 2.05 + r, 1.92 + r, 0, PI * 2); const h = new THREE.Path(); h.absellipse(0, 0, 2.05 - r, 1.92 - r, 0, PI * 2, true); s.holes.push(h); const G = new THREE.ShapeGeometry(s, 40); G.rotateX(-PI / 2); k.add(G, c, 0, y, 0); }; vo(0.27, '#f2f2ee', 0.008); vo(0.24, '#4d555c', 0.014);
    for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; k.box(0.17, 0.004, 0.025, cos(a) * 2.05, 0.015, sin(a) * 1.92, '#ffffff', { ry: -a - PI / 2 }); }
    k.cyl(0.02, 0.7, 0.95, 0, 1.45, '#39434a', { seg: 8 }).box(0.13, 0.32, 0.1, 0.95, 0.62, 1.45, '#22292e'); ['#ff4b3e', '#ffc933', '#3fd06a'].forEach((c, i) => k.ball(0.036, 0.95, 0.88 - i * 0.095, 1.5, c)); for (let i = 0; i < 4; i++) k.cyl(0.05, 0.15, -0.75 + i * 0.24, 0, 1.42, '#ff7a33', { top: 0.01, seg: 12 }).box(0.11, 0.015, 0.11, -0.75 + i * 0.24, 0, 1.42, '#ff7a33').cyl(0.036, 0.03, -0.75 + i * 0.24, 0.06, 1.42, '#ffffff', { top: 0.028, seg: 12 });
    const xe = ['#ffffff', '#ff7a4d', '#4b9be0'].map((c) => { const x = new Kit(); carInto(x, 0, 0, 0, c); const m = x.build(); m.scale.setScalar(1.25); g.add(m); return m; });
    return (t) => xe.forEach((m, i) => { const a = -t * 0.34 + i * 2.1 + 0.6; m.position.set(cos(a) * 2.05, 0.02, sin(a) * 1.92); m.rotation.y = huongXe(a); });
  },
};
const mat2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
let truc = 0; { const x = new Kit(); carInto(x, 0, 0, 0, '#fff'); const g = mergeGeometries(x.s); g.computeBoundingBox(); const b = g.boundingBox; truc = b.max.x - b.min.x > b.max.z - b.min.z ? 0 : PI / 2; } // xe trong bộ dựng dài theo trục nào
const huongXe = (a) => { const dx = 2.05 * sin(a), dz = -1.92 * cos(a); return truc ? Math.atan2(dx, dz) : Math.atan2(-dz, dx); };

const TRUONG = {
  safety: { nha: ['clinic', { wall: '#fbf3e4', trim: '#ffffff', roof: '#c9502f', accent: '#f08a24', small: 1, floors: 2 }], co: '#a5c878', cay: ['xanh', 'phuong', 'xanh', 'phuong'], nguoi: [{ shirt: '#f08a24', pants: '#2b3a4d' }, { shirt: '#d8433f', pants: '#2b3a4d', long: 1 }], ten: 'AN TOÀN', bien: ['#c9502f', '#ffffff'] },
  medicine: { nha: ['clinic', { wall: '#f7f9f9', trim: '#ffffff', roof: '#3f7f95', accent: '#d8433f', small: 1, floors: 2 }], co: '#98cb77', cay: ['xanh', 'banglang', 'xanh', 'banglang'], nguoi: [{ shirt: '#ffffff', pants: '#ffffff', long: 1 }, { shirt: '#6cc3b4', pants: '#6cc3b4' }], ten: 'Y KHOA', bien: ['#b3342f', '#ffffff'] },
  preschool: { nha: ['cottage', { wall: '#fff1c9', trim: '#ffffff', roof: '#f2668b', accent: '#58b7a8' }], co: '#a6dc74', cay: ['keo', 'keo', 'xanh', 'keo'], nguoi: [{ shirt: '#f7c948', pants: '#58a7e0', bag: '#f2668b' }, { shirt: '#f2668b', pants: '#ffffff', long: 1, bag: '#5bbf8a' }], nho: 0.8, ten: 'MẦM NON', bien: ['#ffffff', '#d1446b'] },
  primary: { nha: ['class', { wall: '#fff2cf', trim: '#ffffff', roof: '#e2653f', accent: '#3b9ad9', floors: 2 }], co: '#9ed46a', cay: ['bang', 'phuong', 'xanh', 'phuong'], nguoi: [{ shirt: '#ffffff', pants: '#2f64b0', scarf: 1, bag: '#f2b33d' }, { shirt: '#ffffff', pants: '#c23b3b', scarf: 1, long: 1, bag: '#e87aa4' }], nho: 0.88, ten: 'TIỂU HỌC', bien: ['#2b7fc1', '#ffffff'] },
  secondary: { nha: ['class', { wall: '#f6dd9a', trim: '#fff8e6', roof: '#c2573a', accent: '#e39a3b', floors: 3 }], co: '#94c465', cay: ['phuong', 'bang', 'phuong', 'xanh'], nguoi: [{ shirt: '#ffffff', pants: '#263b63', scarf: 1 }, { shirt: '#ffffff', pants: '#263b63', scarf: 1, long: 1 }], ten: 'THCS', bien: ['#b23b2c', '#ffffff'] },
  highschool: { nha: ['class', { wall: '#e9eef2', trim: '#ffffff', roof: '#2f5f95', accent: '#c4683f', flat: 1, floors: 3 }], co: '#9ac56e', cay: ['cau', 'banglang', 'cau', 'banglang'], nguoi: [{ shirt: '#ffffff', pants: '#1f2d49' }, { shirt: '#ffffff', pants: '#f4f4f4', long: 1 }], ten: 'THPT', bien: ['#1f3f6b', '#ffffff'] },
  pharmacy: { nha: ['lab', { wall: '#f4f3ea', trim: '#ffffff', roof: '#2f8f7b', accent: '#2f9e86' }], co: '#8fbf62', cay: ['xanh', 'bang', 'xanh', 'xanh'], nguoi: [{ shirt: '#ffffff', pants: '#3a4b63' }, { shirt: '#ffffff', pants: '#2b2f3a', long: 1 }], ten: 'DƯỢC', bien: ['#0f6b5c', '#ffffff'] },
  it: { nha: ['tower', { wall: '#dfe5ea', trim: '#f7f9fa', roof: '#3d5166', accent: '#16a3b8', flat: 1 }], co: '#83b978', cay: ['cau', 'xanh', 'cau', 'xanh'], nguoi: [{ shirt: '#17a2b8', pants: '#2b2f3a' }, { shirt: '#ef7d4d', pants: '#2b2f3a' }], ten: 'CNTT', bien: ['#13242f', '#5fe3f2'] },
  language: { nha: ['euro', { wall: '#f6e7d2', trim: '#fffaf1', roof: '#a3493f', accent: '#365f9c' }], co: '#8dc27a', cay: ['dao', 'dao', 'xanh', 'dao'], nguoi: [{ shirt: '#c94f4f', pants: '#2c3650', long: 1 }, { shirt: '#4e7fb8', pants: '#2b2f3a', hair: '#c79a55', long: 1 }], ten: 'NGOẠI NGỮ', bien: ['#27406b', '#fdf3dc'] },
  driving: { nha: ['canteen', { wall: '#eef0ee', trim: '#ffffff', roof: '#39434a', accent: '#e2912b' }], co: '#93b974', cay: ['xanh', 'cau', 'xanh', 'cau'], nguoi: [{ shirt: '#e2912b', pants: '#2b2f3a' }], ten: 'LÁI XE', bien: ['#1c4f8c', '#ffffff'] },
};
const cayG = {}, nhans = [...document.querySelectorAll('#nhan a')], my = qs.get('my'), dao8 = [];
nhans.forEach((a, i) => {
  const id = a.dataset.d, T = TRUONG[id], g = new THREE.Group(), k = new Kit(), W = id === 'driving' ? 2.1 : id === 'preschool' ? 2.4 : 2.75;
  dao(k, i + 1, T.co, id === 'it' ? '#8c8792' : '#a9785a');
  const nha = makeBuilding(T.nha[0], { W, D: id === 'driving' ? 1.5 : 1.9, name: T.ten, signBg: T.bien[0], signFg: T.bien[1], ...T.nha[1] }); nha.scale.y = { it: 0.58, language: 0.82 }[id] || 1; nha.position.set(0, 0.005, id === 'driving' ? -0.45 : -0.55); g.add(nha);
  if (id !== 'driving') { san(k, 0.5, 1.3, 0, id === 'secondary' ? 0.55 : 0.95, '#efe3c8', 0.01); }
  const chay = MON[id](k, g); g.add(k.build());
  const cho = id === 'driving' ? [[-1.3, -0.5], [1.32, -0.45], [-0.9, -1.3], [1.0, -1.25]] : [[-1.95, -0.1], [1.98, -0.05], [-1.7, -1.35], [1.72, -1.3]];
  cho.forEach(([x, z], j) => { const t = T.cay[j], key = t + j % 3; g.add(mesh(cayG[key] ??= makeTree(t, j + 1), x, 0, z, j * 1.7, t === 'cau' ? 1.05 : 1.12)); });
  const ng = T.nguoi.map((o, j) => { const p = [0, 1].map((q) => mesh(makePerson(q, o), 0, 0, 0, 0, 1.55 * (T.nho || 1))); p.forEach((m) => g.add(m)); return { p, j }; });
  scene.add(g);
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD * 0.5, 3.4, 12), new THREE.MeshBasicMaterial({ visible: false })); pick.position.y = 0.2; pick.userData.i = i; g.add(pick);
  if (id === my) a.classList.add('my');
  dao8.push({ id, a, g, pick, chay, ng, pha: i * 0.9, len: 0, top: (nha.userData.top || 1.6) * nha.scale.y, xe: id === 'driving' });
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
