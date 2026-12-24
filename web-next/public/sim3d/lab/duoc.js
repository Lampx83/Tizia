// Trường Dược: đo huyết áp, truyền dịch, hút thuốc cho trẻ, pha loãng, cấp phát thuốc.
// Công thức và mức sai lệch cho phép giữ như các bài 2D trước đây.
import { THREE, PI, sin, cos, abs, min, max, round, floor, V3, clamp, lerp, so } from './core.js?v=2';
import { rbox } from '/js/3d/kit.js?v=2';
import { nguoi, songNguoi } from '../nguoi/nguoi.js?v=1';

const boc = (a) => a[floor(Math.random() * a.length)], F = '"Be Vietnam Pro",Inter,TiziaIcon,system-ui,sans-serif';
const hop = (L, w, h, d, r, m, x, y, z, p) => L.mesh(rbox(w, h, d, r), m, x, y, z, p);
const ban = (L, w = 4.6, d = 2.6, c = '#dfe7ea') => { hop(L, w, 0.12, d, 0.04, L.mat(c, { roughness: 0.4 }), 0, -0.06, 0); hop(L, w - 0.3, 0.9, d - 0.3, 0.04, '#3f8f80', 0, -0.57, 0); };
const the = (L, w, h, ve, x, y, z, p) => { const m = L.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.75 }), x, y, z, p); m.viet = (...a) => { m.material.map?.dispose(); m.material.map = L.tex(round(w * 512), round(h * 512), (c, W, H) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); ve(c, W, H, ...a); }); m.material.needsUpdate = true; }; return m; };
/** phòng bớt chói để thuỷ tinh và dung dịch nổi rõ */
const phong = (L, floor, color = '#b4ced0') => { L.stage('sang', { size: 2.5, floor, color }); L.R.toneMappingExposure = 0.78; L.floor.material.color.set('#a9bcbd'); };
const nut = (L, ds, hien) => ds.forEach((k) => { if (L.ui[k]?.el) L.ui[k].el.hidden = !hien; });

/** cánh tay ngửa đặt dọc trục x, bàn tay ở phía +x */
function canhTay(L, p) {
  const da = L.mat('#e9b994', { roughness: 0.62 }), g = new THREE.Group(); p.add(g);
  const doan = (x0, x1, r0, r1) => { const m = L.mesh(new THREE.CylinderGeometry(r1, r0, x1 - x0, 32), da, (x0 + x1) / 2, 0, 0, g); m.rotation.z = -PI / 2; };
  doan(-1.7, -0.32, 0.225, 0.185); L.ball(0.186, da, -0.32, 0, 0, g); doan(-0.32, 0.92, 0.19, 0.115); const co = L.ball(0.116, da, 0.92, 0, 0, g); co.scale.z = 1.15;
  hop(L, 0.42, 0.13, 0.36, 0.06, da, 1.16, 0, 0, g); for (let i = 0; i < 4; i++) { const n = L.mesh(new THREE.CapsuleGeometry(0.042, [0.24, 0.29, 0.27, 0.2][i], 6, 14), da, 1.49, 0.02, -0.132 + i * 0.088, g); n.rotation.z = -PI / 2 + 0.12; }
  const cai = L.mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 14), da, 1.13, 0.05, -0.25, g); cai.rotation.set(PI / 2 - 0.4, 0, -0.9); const ao = L.mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.55, 32), L.mat('#6fa8d8', { roughness: 0.9 }), -1.6, 0, 0, g); ao.rotation.z = -PI / 2; return g;
}

// ── ĐO HUYẾT ÁP ───────────────────────────────────────────────────────────
export function doHuyetAp(L) {
  phong(L, -1.02); ban(L); const tay = canhTay(L, L.scene); tay.position.set(0, 0.24, 0.35); hop(L, 2.7, 0.09, 0.7, 0.04, '#8fc9bd', 0.05, 0.035, 0.35);
  const bao = L.mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.66, 40), L.mat('#274b7a', { roughness: 0.85 }), -0.88, 0.24, 0.35); bao.rotation.z = -PI / 2; const day = L.mat('#2b3138', { roughness: 0.5 });
  const mat = L.tex(1024, 1024, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let p = 0; p <= 300; p += 2) { const a = goc(p), l = p % 20 === 0 ? 74 : p % 10 === 0 ? 50 : 26; c.strokeStyle = '#1b2a38'; c.lineWidth = p % 20 === 0 ? 9 : 4; c.beginPath(); c.moveTo(cos(a) * 455, sin(a) * 455); c.lineTo(cos(a) * (455 - l), sin(a) * (455 - l)); c.stroke(); if (p % 20 === 0) { c.fillStyle = '#1b2a38'; c.font = `700 52px ${F}`; c.fillText(p, cos(a) * 330, sin(a) * 330); } } c.font = `600 44px ${F}`; c.fillStyle = '#6a7c89'; c.fillText('mmHg', 0, 190); });
  function goc(p) { return PI * 0.75 + clamp(p, 0, 300) / 300 * PI * 1.5; }
  const dh = new THREE.Group(); dh.position.set(0.35, 1.32, -0.55); L.scene.add(dh); const vo = L.mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.18, 72), L.mat('#33414d', { metalness: 0.6, roughness: 0.3 }), 0, 0, -0.1, dh); vo.rotation.x = PI / 2; L.mesh(new THREE.CircleGeometry(0.91, 72), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.5 }), 0, 0, 0.0, dh);
  const kim = new THREE.Group(); kim.position.z = 0.03; dh.add(kim); L.box(0.74, 0.024, 0.014, '#d8362f', 0.3, 0, 0, kim); const truc = L.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 28), '#22303c', 0, 0, 0.01, kim); truc.rotation.x = PI / 2; L.cyl(0.05, 0.5, '#33414d', 0.35, 0.2, -0.65); L.cyl(0.34, 0.05, '#33414d', 0.35, 0.03, -0.65);
  L.tube([V3(-0.85, 0.48, 0.3), V3(-0.75, 0.75, -0.1), V3(-0.5, 0.45, -0.5), V3(0.1, 0.32, -0.62)], 0.032, day); const bop = L.mesh(new THREE.SphereGeometry(0.2, 32, 24), L.mat('#3a434c', { roughness: 0.45 }), 1.75, 0.2, -0.35); bop.scale.set(1.45, 0.95, 0.95); L.tube([V3(0.6, 0.3, -0.62), V3(1, 0.12, -0.55), V3(1.48, 0.2, -0.35)], 0.032, day);
  const loa = L.cyl(0.12, 0.05, L.mat('#c9d2d8', { metalness: 0.9, roughness: 0.2 }), -0.3, 0.45, 0.42), song = L.mesh(new THREE.RingGeometry(0.13, 0.165, 48), L.glow('#ff5a4a', { transparent: true, opacity: 0, side: 2, depthTest: false }), -0.3, 0.52, 0.42); song.rotation.x = -PI / 2; song.renderOrder = 9; L.tube([V3(-0.3, 0.48, 0.42), V3(-0.35, 0.6, 0.75), V3(-0.8, 0.12, 1.02), V3(-1.7, 0.05, 1.1)], 0.026, day);
  let p = 0, tam = 0, dich = 0, S, D, mS, mD, xa, nhip = 0, dap = 0, bopT = 0, dat = false, xong = false, ac;
  const moi = () => { S = 100 + 2 * floor(Math.random() * 31); D = 60 + 2 * floor(Math.random() * 16); if (S - D < 35) D = S - 40; p = dich = 0; mS = mD = null; xa = false; xong = false; }; moi();
  const tieng = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.17); } catch { /* máy không phát được tiếng thì vẫn còn vòng đỏ */ } };
  const loai = () => (S >= 140 || D >= 90 ? 'Tăng huyết áp' : S >= 120 || D >= 80 ? 'Tiền tăng huyết áp' : 'Huyết áp bình thường');
  return {
    cam: [0.4, 2.25, 5.0], look: [0.1, 0.92, 0], wide: 1.32,
    controls: [{ id: 'bom', type: 'button', label: 'Bơm hơi', main: true }, { id: 'xa', type: 'toggle', label: 'Mở van xả hơi', value: false }, { id: 's', type: 'button', label: 'Bắt đầu nghe tiếng đập' }, { id: 'd', type: 'button', label: 'Hết tiếng đập' }, { id: 'v', type: 'range', label: 'Tốc độ xả', min: 2, max: 8, step: 0.5, value: 4, unit: 'mmHg/s' }, { id: 'n', type: 'button', label: 'Người bệnh khác' }],
    set(k, v) {
      if (k === 'bom') { if (mS !== null || xong) moi(); L.put('xa', false); dich = 180; bopT = 1.4; } else if (k === 'xa') xa = v; else if (k === 'n') { moi(); L.put('xa', false); }
      else if (k === 's' && xa && mS === null) mS = round(p);
      else if (k === 'd' && xa && mS !== null && mD === null) { mD = round(p); xong = true; const a = abs(mS - S), b = abs(mD - D); dat ||= a <= 8 && b <= 8; L.say(a <= 8 && b <= 8 ? `Đúng rồi: ${S}/${D} mmHg. ${loai()}.` : `Số thật là ${S}/${D}. Lệch ${a} và ${b}. Bơm lại và xả chậm hơn.`, 7000); } else if (k === 's' || k === 'd') L.say(k === 'd' && xa ? 'Chờ nghe tiếng đập đầu tiên trước đã.' : 'Bơm hơi rồi mở van xả trước đã.');
    },
    read: () => [['Áp lực', `${round(p)} mmHg`], ['Tâm thu', mS === null ? '…' : `${mS} mmHg`], ['Tâm trương', mD === null ? '…' : `${mD} mmHg`]],
    goals: [{ text: 'Bơm hơi đến 180 mmHg', ok: () => p >= 178 }, { text: 'Mở van. Nghe tiếng đập đầu tiên thì bấm', ok: () => mS !== null }, { text: 'Tiếng đập mất hẳn thì bấm', ok: () => mD !== null }, { text: 'Đo đúng cả hai số, lệch không quá 8 mmHg', ok: () => dat }],
    tick(dt) {
      if (dich) { p = min(dich, p + dt * 95); if (p >= dich) dich = 0; } else if (xa) p = max(0, p - dt * L.v.v); bopT = max(0, bopT - dt); bop.scale.y = 0.95 - (bopT ? 0.22 * abs(sin(bopT * 9)) : 0);
      nhip += dt; const nghe = p > D && p < S && xa; if (nhip > 0.82) { nhip = 0; if (nghe) { dap = 1; tieng(); } } dap = max(0, dap - dt * 2.6); song.material.opacity = dap; song.scale.setScalar(1 + (1 - dap) * 2.2); loa.scale.y = 1 + dap * 0.5;
      tam += (p - tam) * min(1, dt * 14); kim.rotation.z = -goc(tam + (nghe ? dap * 2.2 : 0)); const k = 1 + tam / 180 * 0.16; bao.scale.set(k, 1, k);
    }, dispose() { ac?.close?.(); },
  };
}

// ── TỐC ĐỘ TRUYỀN DỊCH ────────────────────────────────────────────────────
export function truyenDich(L) {
  phong(L, 0); const thep = L.mat('#b7c2c9', { metalness: 0.85, roughness: 0.25 }), X = -0.35; L.cyl(0.035, 3.5, thep, X, 1.78, -0.35); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; L.rod(V3(X, 0.1, -0.35), V3(X + cos(a) * 0.55, 0.06, -0.35 + sin(a) * 0.55), 0.028, thep); L.ball(0.055, '#2d363d', X + cos(a) * 0.55, 0.05, -0.35 + sin(a) * 0.55); } L.rod(V3(X, 3.45, -0.35), V3(X, 3.4, 0.05), 0.025, thep);
  const tui = hop(L, 0.82, 1.1, 0.26, 0.12, L.glass('#e8f6fb', { opacity: 0.38 }), X, 2.78, 0), nuoc = hop(L, 0.74, 1.0, 0.2, 0.09, L.mat('#8fd0ee', { transparent: true, opacity: 0.62, roughness: 0.1 }), X, 2.76, 0); nuoc.geometry.translate(0, 0.5, 0); nuoc.position.y = 2.26; const nh = the(L, 0.5, 0.36, (c, W, H, a, b) => { c.fillStyle = '#1d6fb8'; c.fillRect(0, 0, W, 46); c.fillStyle = '#13263a'; c.textAlign = 'center'; c.font = `800 62px ${F}`; c.fillText(a, W / 2, 122); c.font = `600 32px ${F}`; c.fillText(b, W / 2, 166); }, X, 2.84, 0.135);
  L.cyl(0.03, 0.14, '#dfe9ee', X, 2.17, 0); const bau = L.cyl(0.17, 0.62, L.glass('#e8f6fb', { opacity: 0.34 }), X, 1.8, 0); L.cyl(0.176, 0.045, '#eef4f6', X, 2.11, 0); L.cyl(0.176, 0.045, '#eef4f6', X, 1.49, 0); L.cyl(0.022, 0.12, thep, X, 2.03, 0); const dong = L.cyl(0.155, 0.2, L.mat('#8fd0ee', { transparent: true, opacity: 0.75, roughness: 0.05 }), X, 1.61, 0); void bau; void dong; void tui;
  const G = Array.from({ length: 8 }, () => { const m = L.ball(0.034, L.mat('#5fb9e6', { roughness: 0.05 }), X, -9, 0); m.scale.y = 1.35; m.t = -1; return m; }), gon = L.mesh(new THREE.RingGeometry(0.03, 0.045, 32), L.glow('#ffffff', { transparent: true, opacity: 0, side: 2 }), X, 1.715, 0); gon.rotation.x = -PI / 2; let gt = 0;
  const ong = L.mat('#cfe8f2', { transparent: true, opacity: 0.85, roughness: 0.2 }); L.tube([V3(X, 1.47, 0), V3(X, 1.1, 0.02), V3(X, 0.75, 0.05), V3(X + 0.1, 0.42, 0.3), V3(0.35, 0.5, 0.62), V3(0.72, 0.8, 0.5), V3(1.06, 0.86, 0.42)], 0.02, ong);
  const khoa = hop(L, 0.17, 0.36, 0.13, 0.04, '#f4f8fa', X, 1.05, 0.03), lan = L.mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 24), '#2f7fd0', X, 1.05, 0.12); lan.rotation.z = PI / 2; void khoa;
  const tay = canhTay(L, L.scene); tay.scale.setScalar(0.72); tay.position.set(0.55, 0.7, 0.4); hop(L, 2.4, 0.14, 0.85, 0.06, '#f3f6f8', 0.55, 0.49, 0.4); hop(L, 2.3, 0.4, 0.75, 0.05, '#7fb8ab', 0.55, 0.22, 0.4); hop(L, 0.16, 0.02, 0.2, 0.008, '#ffffff', 1.12, 0.8, 0.4);
  let y, can = 0, acc = 0, dung = false, xa = 0, lan1 = 0;
  const moi = () => { for (;;) { const V = boc([250, 500, 1000, 1500]), T = boc([4, 6, 8, 12]), f = boc([20, 60]), g = round(V * f / (T * 60)); if (g >= 12 && g <= 125 && (!y || y.V !== V || y.T !== T)) { y = { V, T, f, g }; break; } } dung = false; xa = 0; can = 1; nh.viet(`${y.V} mL`, 'Dịch truyền'); L.showGoal?.(); }; moi();
  const viec = (i) => ({ text: () => `Truyền ${y.V} mL trong ${y.T} giờ`, start: () => { if (i) { moi(); } }, ok: () => dung && can < 0.04 });
  return {
    ...(innerHeight > innerWidth ? { cam: [-0.25, 2.2, 5.35], look: [-0.62, 1.85, 0] } : { cam: [0.75, 2.25, 5.35], look: [0.1, 1.85, 0] }), wide: 0.82,
    controls: [{ id: 'g', type: 'range', label: 'Khoá lăn', min: 0, max: 130, step: 1, value: 60, digits: 0, unit: 'giọt/phút' }, { id: 'k', type: 'button', label: 'Kiểm tra', main: true }],
    set(k) { if (k === 'g') { lan.position.y = 0.95 + L.v.g / 130 * 0.2; lan.rotation.x = L.v.g * 0.12; dung = false; } else if (k === 'k' && !dung) { lan1++; if (abs(L.v.g - y.g) <= 1) { dung = true; xa = 1; L.say(`Đúng. ${y.V} × ${y.f} : ${y.T * 60} phút ≈ ${y.g} giọt/phút.`, 4200); } else L.say(`Chưa đúng, dịch sẽ hết ${L.v.g > y.g ? 'sớm' : 'muộn'} hơn. Số giọt = thể tích × số giọt mỗi mL : số phút.`, 6500); } },
    read: () => [['Cần truyền', `${y.V} mL`], ['Trong', `${y.T} giờ`], ['Bộ dây', `${y.f} giọt/mL`]],
    goals: [viec(0), viec(1), viec(2)],
    tick(dt) {
      if (xa) can = max(0.03, can - dt * 0.36); nuoc.scale.y = can; acc += dt * (xa ? 4 : 1); const r = L.v.g; if (r > 0 && acc >= 60 / r) { acc = 0; const d = G.find((q) => q.t < 0); if (d) d.t = 0; }
      for (const d of G) if (d.t >= 0) { d.t += dt; const q = 1.955 - 0.5 * 5.5 * d.t * d.t; if (q < 1.71) { d.t = -1; d.position.y = -9; gt = 1; } else d.position.y = q; } gt = max(0, gt - dt * 2.4); gon.material.opacity = gt * 0.9; gon.scale.setScalar(1 + (1 - gt) * 2.6);
    },
  };
}

// ── HÚT THUỐC CHO TRẺ ─────────────────────────────────────────────────────
const THUOC = { paracetamol: ['Paracetamol', 15, 1000, 24, '120 mg / 5 mL', '#e4572e'], ibuprofen: ['Ibuprofen', 10, 400, 20, '100 mg / 5 mL', '#f0a030'], amoxicillin: ['Amoxicillin', 25, 500, 50, '250 mg / 5 mL', '#d94a6e'] };
export function hutThuoc(L) {
  phong(L, -1.02); ban(L, 4.9, 2.2); let q, dung = false, mau = null, be = null, tV = 0;
  const can = new THREE.Group(); can.position.set(-1.6, 0, 0); L.scene.add(can); hop(L, 0.95, 0.12, 0.8, 0.05, '#eef3f5', 0, 0.06, 0, can); const so1 = the(L, 0.5, 0.24, (c, W, H, t) => { c.fillStyle = '#0f2a22'; c.fillRect(0, 0, W, H); c.fillStyle = '#5dffb0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 82px Menlo,monospace'; c.fillText(t, W / 2, H / 2 + 6); }, 0, 0.15, 0.47, can); so1.rotation.x = -0.35; hop(L, 0.58, 0.3, 0.05, 0.02, '#33414d', 0, 0.14, 0.44, can).rotation.x = -0.35;
  const lo = new THREE.Group(); lo.position.set(-0.35, 0, -0.1); L.scene.add(lo); const than = L.mat('#8a4a17', { transparent: true, opacity: 0.9, roughness: 0.12 }); L.mesh(new THREE.LatheGeometry([[0, 0], [0.36, 0], [0.38, 0.03], [0.38, 0.95], [0.3, 1.1], [0.16, 1.18], [0.16, 1.32]].map((a) => new THREE.Vector2(...a)), 40), than, 0, 0, 0, lo); const nap = L.cyl(0.19, 0.2, '#ffffff', 0.62, 0.1, 0.55, lo); void nap;
  const nh = L.mesh(new THREE.CylinderGeometry(0.384, 0.384, 0.62, 40, 1, true, -1.15, 2.3), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 0, 0.5, 0, lo);
  // ống hút: vạch 0–10 mL, đầu nhỏ quay xuống
  const o = new THREE.Group(); o.position.set(1.15, 0.42, 0.1); L.scene.add(o); const H = 2.0, Rr = 0.235; L.cyl(Rr, H, L.glass('#e6f5fa', { opacity: 0.3 }), 0, H / 2, 0, o); L.cyl(0.05, 0.2, L.glass('#e6f5fa', { opacity: 0.5 }), 0, -0.1, 0, o, 0.11); L.cyl(0.35, 0.05, L.glass('#e6f5fa', { opacity: 0.55 }), 0, H, 0, o);
  const v0 = L.mat('#13263a'); for (let i = 0; i <= 50; i++) { const y = i / 50 * H * 0.94 + 0.01, dai = i % 5 === 0; const m = L.mesh(new THREE.CylinderGeometry(Rr + 0.004, Rr + 0.004, dai ? 0.011 : 0.006, 20, 1, true, -0.12, dai ? 0.75 : 0.42), v0, 0, y, 0, o); m.castShadow = false; if (dai && i % 10 === 0) L.label(String(i / 5), 0.13, { x: 0.38, y, z: 0.1, parent: o, bg: null }); }
  const dich = L.mesh(new THREE.CylinderGeometry(Rr - 0.02, Rr - 0.02, 1, 32), L.mat('#e4572e', { transparent: true, opacity: 0.82, roughness: 0.1 }), 0, 0, 0, o), pit = new THREE.Group(); o.add(pit); L.cyl(Rr - 0.012, 0.1, '#2b343b', 0, 0.05, 0, pit); L.box(0.1, H + 0.05, 0.1, '#f2f6f8', 0, H / 2 + 0.1, 0, pit); L.cyl(0.24, 0.06, '#f2f6f8', 0, H + 0.14, 0, pit); hop(L, 0.8, 0.07, 0.6, 0.03, '#b9c8cf', 1.15, 0.035, 0.1); L.cyl(0.04, 1.7, '#b9c8cf', 1.15, 0.85, -0.32); L.box(0.12, 0.08, 0.35, '#b9c8cf', 1.15, 1.35, -0.2);
  const moi = () => { for (;;) { const k = boc(Object.keys(THUOC)), w = 8 + floor(Math.random() * 18), t = THUOC[k], lieu = min(t[1] * w, t[2]), ml = lieu / t[3]; if (ml <= 10 && (!q || q.k !== k)) { q = { k, w, t, lieu, ml, qua: t[1] * w > t[2] }; break; } }
    dung = false; mau = q.t[5]; dich.material.color.set(mau); so1.viet(`${q.w} kg`); nh.material.map?.dispose(); nh.material.map = L.tex(768, 420, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 768, 420); c.fillStyle = mau; c.fillRect(0, 0, 768, 84); c.fillStyle = '#13263a'; c.textAlign = 'center'; c.font = `800 92px ${F}`; c.fillText(q.t[0], 384, 212); c.font = `700 66px ${F}`; c.fillText(q.t[4], 384, 320); }); nh.material.needsUpdate = true;
    if (be) can.remove(be); be = nguoi('be-trai', { k: (0.52 + q.w / 25 * 0.36) * 1.2 }); be.position.y = 0.12; can.add(be); if (L.v.ml) L.put('ml', 0); L.showGoal?.(); };
  setTimeout(moi); q = { w: 0, t: THUOC.paracetamol, ml: 1 };
  const viec = (i) => ({ text: () => `Hút đủ một lần uống cho bé ${q.w} kg`, start: () => { if (i) moi(); }, ok: () => dung });
  return {
    cam: [0.5, 1.95, 5.9], look: [-0.05, 1.12, 0], wide: 1.32,
    controls: [{ id: 'ml', type: 'range', label: 'Kéo pít tông', min: 0, max: 10, step: 0.1, value: 0, unit: 'mL' }, { id: 'k', type: 'button', label: 'Kiểm tra', main: true }],
    set(k) { if (k !== 'k' || dung) return; const d = abs(L.v.ml - q.ml); if (d <= max(0.2, q.ml * 0.05)) { dung = true; L.say(`Đúng. ${so(q.lieu, 0)} mg : ${q.t[3]} mg/mL = ${so(q.ml)} mL.`, 4500); } else L.say(q.qua && abs(L.v.ml - q.t[1] * q.w / q.t[3]) < 0.4 || q.qua ? `Chưa đúng. Nhớ liều tối đa một lần là ${q.t[2]} mg.` : 'Chưa đúng. Lấy số mg cần uống chia cho số mg trong 1 mL.', 6000); },
    read: () => [['Cân nặng', `${q.w} kg`], ['Liều một lần', `${q.t[1]} mg/kg`], ['Tối đa một lần', `${q.t[2]} mg`], ['Trong 1 mL', `${q.t[3]} mg`]],
    goals: [viec(0), viec(1), viec(2)],
    tick(dt, T) { tV += ((L.v.ml || 0) - tV) * min(1, dt * 12); const h = tV / 10 * H * 0.94 + 0.01; dich.scale.y = max(0.002, h); dich.position.y = h / 2; dich.visible = tV > 0.03; pit.position.y = h; if (be) songNguoi(be, T, { vui: 0.6 }); if (be && !L.calm) be.rotation.y = sin(T * 0.9) * 0.18; },
  };
}

// ── PHA LOÃNG ─────────────────────────────────────────────────────────────
export function phaLoang(L) {
  phong(L, -1.02); ban(L, 4.9, 2.2); const nen = new THREE.Color('#eaf6fb'), dam = new THREE.Color('#1f4fd0'); let q, v1 = 0, nuoc = 0, dung = false, hienV = 0, hienN = 0, dang = 0;
  // màu theo định luật hấp thụ: loãng đi thì nhạt dần, không nhạt đều theo đường thẳng
  const mauC = (c) => nen.clone().lerp(dam, 1 - Math.exp(-3.2 * c / (q?.c1 || 1))); const chat = () => L.mat('#1f4fd0', { transparent: true, opacity: 0.86, roughness: 0.08 });
  const goc = new THREE.Group(); goc.position.set(-1.55, 0, 0); L.scene.add(goc); L.mesh(new THREE.CylinderGeometry(0.42, 0.4, 1.0, 40, 1, true), L.glass('#e6f5fa', { opacity: 0.3 }), 0, 0.5, 0, goc); const gN = L.cyl(0.38, 0.72, chat(), 0, 0.37, 0, goc); const gL = L.label('Gốc', 0.17, { y: 1.22, parent: goc });
  // bình định mức: thân quả lê, co dài, vạch mức
  const DM = [[0, 0], [0.34, 0], ...new THREE.SplineCurve([[0.34, 0], [0.5, 0.08], [0.58, 0.3], [0.52, 0.54], [0.34, 0.75], [0.16, 0.92], [0.098, 1.08], [0.095, 1.3]].map((a) => new THREE.Vector2(...a))).getPoints(48).slice(1).map((v) => [v.x, v.y]), [0.095, 1.9], [0.12, 1.94]], binh = new THREE.Group(); binh.position.set(0.25, 0, 0); L.scene.add(binh); L.mesh(new THREE.LatheGeometry(DM.map((a) => new THREE.Vector2(...a)), 48), L.glass('#e6f5fa', { opacity: 0.32 }), 0, 0, 0, binh); const muc = L.mesh(new THREE.TorusGeometry(0.099, 0.006, 8, 40), L.glow('#d8362f'), 0, 1.5, 0, binh); muc.rotation.x = PI / 2; const bL = L.label('', 0.17, { y: 2.12, parent: binh });
  // thể tích → chiều cao trong bình, tính từ chính biên dạng bình
  const Bg = []; { let V = 0, y0 = 0; const rAt = (y) => { for (let i = 1; i < DM.length; i++) if (y <= DM[i][1]) { const [a, b] = [DM[i - 1], DM[i]]; return b[1] === a[1] ? b[0] : lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return 0.095; }; for (let i = 0; i <= 150; i++) { const y = i / 100; V += PI * rAt(y) ** 2 * (y - y0); y0 = y; Bg.push([V, y, rAt(y)]); } Bg.forEach((b) => { b[0] /= V; }); }
  const bN = L.mesh(new THREE.BufferGeometry(), chat(), 0, 0, 0, binh), dungNuoc = (f) => { bN.visible = f > 0.003; if (!bN.visible) return; const P = [new THREE.Vector2(0, 0.012)]; for (const b of Bg) { P.push(new THREE.Vector2(max(0.004, b[2] - 0.02), max(0.012, b[1]))); if (b[0] >= f) break; } P.push(new THREE.Vector2(0, P[P.length - 1].y)); bN.geometry.dispose(); bN.geometry = new THREE.LatheGeometry(P, 40); };
  const mauG = new THREE.Group(); mauG.position.set(1.65, 0, 0); L.scene.add(mauG); L.mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.86, 36, 1, true), L.glass('#e6f5fa', { opacity: 0.3 }), 0, 0.43, 0, mauG); const mN = L.cyl(0.215, 0.7, chat(), 0, 0.36, 0, mauG); L.label('Màu cần đạt', 0.17, { y: 1.06, parent: mauG });
  const pip = new THREE.Group(); L.scene.add(pip); L.cyl(0.035, 0.9, L.glass('#e6f5fa', { opacity: 0.45 }), 0, 0.55, 0, pip); L.ball(0.1, L.glass('#e6f5fa', { opacity: 0.4 }), 0, 1.05, 0, pip); L.cyl(0.03, 0.25, '#d8362f', 0, 1.28, 0, pip); const pN = L.cyl(0.028, 0.8, chat(), 0, 0.52, 0, pip);
  const moi = () => { for (;;) { const c1 = boc([50, 100, 200, 250]), f = boc([2, 4, 5, 10]), V2 = boc([100, 200, 250, 500]); if (!q || q.f !== f) { q = { c1, f, c2: c1 / f, V2, v: V2 / f }; break; } } dung = false; v1 = nuoc = 0; gN.material.color.copy(mauC(q.c1)); pN.material.color.copy(mauC(q.c1)); mN.material.color.copy(mauC(q.c2)); gL.text(`Gốc ${so(q.c1, 0)} mg/mL`); bL.text(`${q.V2} mL`); L.showGoal?.(); };
  const cc = () => (v1 + nuoc ? q.c1 * v1 / (v1 + nuoc) : 0), viec = (i) => ({ text: () => `Pha ${q.V2} mL dung dịch ${so(q.c2, q.c2 % 1 ? 1 : 0)} mg/mL`, start: () => { if (i) { moi(); L.put('v', 0); } }, ok: () => dung }); moi();
  return {
    cam: [0.4, 1.9, 5.7], look: [0.05, 0.98, 0], wide: 1.4,
    controls: [{ id: 'v', type: 'range', label: 'Lấy dung dịch gốc', min: 0, max: 100, step: 0.5, value: 0, fmt: (x) => so(x / 100 * q.V2, 1), unit: 'mL' }, { id: 'hut', type: 'button', label: 'Hút sang bình', main: true }, { id: 'nuoc', type: 'button', label: 'Thêm nước đến vạch' }, { id: 'do', type: 'button', label: 'Đổ đi, làm lại' }],
    set(k) {
      if (k === 'hut' && !dang && !nuoc && L.v.v > 0) { dang = 0.001; } else if (k === 'do') { v1 = nuoc = 0; } else if (k === 'nuoc') { if (!v1 || dang) return L.say('Hút dung dịch gốc vào bình trước đã.'); if (nuoc) return; nuoc = max(0, q.V2 - v1); setTimeout(() => { if (abs(v1 - q.v) <= max(0.5, q.v * 0.03)) { dung = true; L.say(`Đúng. Lấy ${so(q.v, q.v % 1 ? 1 : 0)} mL gốc và ${so(q.V2 - q.v, q.v % 1 ? 1 : 0)} mL nước.`, 4200); } else L.say(`${v1 > q.v ? 'Đặc' : 'Loãng'} quá: ${so(cc(), 1)} mg/mL. Đổ đi rồi tính lại: C₁V₁ = C₂V₂.`, 6500); }, 1500); }
    },
    read: () => [['Cần đạt', `${so(q.c2, q.c2 % 1 ? 1 : 0)} mg/mL`], ['Trong bình', `${so(v1 + nuoc, 1)} mL`], ['Nồng độ bây giờ', v1 ? `${so(cc(), 1)} mg/mL` : '…']],
    goals: [viec(0), viec(1), viec(2)],
    tick(dt) {
      if (dang) { dang += dt * 0.75; if (dang >= 1) { v1 = min(q.V2, v1 + L.v.v / 100 * q.V2); dang = 0; } } const u = dang; // hút, nhấc, sang bình, thả
      const a = [[0, -1.55, 0.12], [0.25, -1.55, 0.12], [0.42, -1.55, 1.7], [0.62, 0.25, 1.9], [0.7, 0.25, 1.62], [0.9, 0.25, 1.62], [1, -0.65, 1.2]]; let x = -0.75, y = 0.05; if (u) { let i = 1; while (a[i][0] < u) i++; const t = (u - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); x = lerp(a[i - 1][1], a[i][1], t); y = lerp(a[i - 1][2], a[i][2], t); } pip.position.set(x, y, 0.02); const day = u ? (u < 0.25 ? u / 0.25 : u < 0.7 ? 1 : max(0, 1 - (u - 0.7) / 0.2)) : 0; pN.visible = day > 0.02; pN.scale.y = max(0.02, day); pN.position.y = 0.12 + 0.4 * day;
      hienV += (v1 - hienV) * min(1, dt * 7); hienN += (nuoc - hienN) * min(1, dt * 2.6); const f = (hienV + hienN) / q.V2; if (abs(f - (bN.f ?? -1)) > 0.0015) { bN.f = f; dungNuoc(min(1, f)); } if (hienV + hienN > 0.1) bN.material.color.copy(mauC(q.c1 * hienV / (hienV + hienN)));
    },
  };
}

// ── CẤP PHÁT THUỐC ────────────────────────────────────────────────────────
const DON = [['Amoxicillin', '500 mg', 1, 3, 7, 'Ampicillin', '#e0533d', '#f6d24a'], ['Paracetamol', '500 mg', 2, 3, 5, 'Piracetam', '#ffffff', '#ffffff'], ['Cetirizin', '10 mg', 1, 1, 10, 'Cimetidin', '#cfe6ff', '#cfe6ff'], ['Omeprazol', '20 mg', 1, 2, 14, 'Esomeprazol', '#8b4fc2', '#e9b6d8'], ['Metformin', '500 mg', 1, 2, 15, 'Metronidazol', '#f7f4ea', '#f7f4ea']];
export function capPhat(L) {
  phong(L, -1.02); ban(L, 4.9, 2.4, '#e9dfcf'); let d, n = 0, pha = 'dem', nhan = null, xong1 = false, xong2 = false, vong = 0, nap = 0;
  const viet = (c, W, ds, mau, dau) => { c.fillStyle = mau; c.fillRect(0, 0, W, 78); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = `800 46px ${F}`; c.fillText(dau, 28, 55); ds.forEach(([a, b], i) => { const y = 142 + i * 74; c.fillStyle = '#41525f'; c.font = `600 42px ${F}`; c.fillText(a, 28, y); c.fillStyle = '#13263a'; let s = 56; do { c.font = `800 ${s}px ${F}`; s -= 2; } while (c.measureText(b).width > W - 300); c.textAlign = 'right'; c.fillText(b, W - 28, y); c.textAlign = 'left'; }); };
  const bang = (x) => [['Thuốc', x.t], ['Hàm lượng', x.h], ['Mỗi lần', `${x.l} viên`], ['Mỗi ngày', `${x.g} lần`], ['Số ngày', `${x.s} ngày`]];
  const bien = (dau, mau, vien) => { const g = new THREE.Group(); L.scene.add(g); const t = the(L, 1.5, 1.0, (c, W, H, x) => viet(c, W, bang(x), mau, dau), 0, 0.98, 0, g); t.rotation.x = -0.1; hop(L, 1.62, 1.12, 0.05, 0.02, vien, 0, 0.98, -0.035, g).rotation.x = -0.1; const chan = new THREE.Group(); g.add(chan); L.rod(V3(-0.5, 0.02, -0.5), V3(-0.5, 0.95, -0.08), 0.03, vien, chan); L.rod(V3(0.5, 0.02, -0.5), V3(0.5, 0.95, -0.08), 0.03, vien, chan); hop(L, 1.4, 0.05, 0.3, 0.02, vien, 0, 0.42, 0.05, chan); g.viet = t.viet; g.chan = chan; return g; };
  const don = bien('Đơn thuốc', '#1d6fb8', '#a97b4f'), nh = bien('Nhãn đã in', '#1d8f6a', '#dfe8ec'), doc = () => L.root.clientHeight > L.root.clientWidth;
  const xep = () => { const d1 = doc(); [[don, -1], [nh, 1]].forEach(([g, k]) => { g.scale.setScalar(d1 ? 0.92 : 1.28); g.position.set(d1 ? k * 0.79 : k * 1.62, d1 ? 1.32 : 0, d1 ? -0.5 : -0.35); g.chan.visible = !d1; }); };
  const lo = new THREE.Group(); lo.position.set(0.02, 0, 0.1); L.scene.add(lo); L.mesh(new THREE.LatheGeometry([[0, 0], [0.44, 0], [0.47, 0.04], [0.47, 1.12], [0.4, 1.24], [0.36, 1.3], [0.36, 1.42]].map((a) => new THREE.Vector2(...a)), 48), L.glass('#ffd9a0', { opacity: 0.3 }), 0, 0, 0, lo); const nap3 = L.cyl(0.41, 0.2, '#ffffff', 0, 3, 0, lo); const dem = L.label('0 viên', 0.2, { y: 1.68, parent: lo });
  const N = 60, g1 = new THREE.CapsuleGeometry(0.078, 0.09, 6, 14), nua = (s) => { const g = g1.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) * s < 0) p.setY(i, 0); g.computeVertexNormals(); return g; }, A = new THREE.InstancedMesh(nua(1), L.mat('#fff', { roughness: 0.25 }), N), B = new THREE.InstancedMesh(nua(-1), L.mat('#fff', { roughness: 0.25 }), N); A.frustumCulled = B.frustumCulled = false; A.castShadow = B.castShadow = true; lo.add(A, B);
  const cho = Array.from({ length: N }, (_, i) => { const lop = floor(i / 9), k = i % 9, a = k * 2.399 + lop, r = k === 8 ? 0 : 0.17 + (k % 2) * 0.17; return { x: cos(a) * r, z: sin(a) * r, y: 0.1 + lop * 0.155, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, a * 3)), roi: 0 }; }), M4 = new THREE.Matrix4(), s1 = V3(1, 1, 1);
  const bay = () => { const p = pha === 'dem'; nut(L, ['c1', 'c5', 'b1', 'xoa', 'phat'], p); nut(L, ['khop', 'sai'], pha === 'nhan'); nh.visible = !p; };
  const moi = () => { const o = boc(DON.filter((x) => x !== d)); d = o; const x = { t: o[0], h: o[1], l: o[2], g: o[3], s: o[4] }; d.tong = o[2] * o[3] * o[4]; don.viet(x); const y = { ...x }, sai = vong === 0 ? Math.random() < 0.5 : !nhan.loi; let loi = null; if (sai) { loi = boc(['tên thuốc', 'số viên mỗi lần', 'số lần mỗi ngày', 'số ngày']); if (loi === 'tên thuốc') y.t = o[5]; else if (loi === 'số viên mỗi lần') y.l += y.l > 1 && Math.random() < 0.5 ? -1 : 1; else if (loi === 'số lần mỗi ngày') y.g += y.g > 1 && Math.random() < 0.5 ? -1 : 1; else y.s += Math.random() < 0.5 ? 2 : -2; } nhan = { loi }; nh.viet(y); vong++; n = 0; pha = 'dem'; xong1 = xong2 = false; cho.forEach((c) => { c.roi = 0; }); A.material.color.set(o[6]); B.material.color.set(o[7]); bay(); }; setTimeout(moi); d = DON[0];
  return {
    cam: [0.1, 1.7, 5.6], look: [0, 0.92, 0], get wide() { return doc() ? 0.98 : 1.5; }, resize: xep,
    controls: [{ id: 'c5', type: 'button', label: 'Thêm 5 viên' }, { id: 'c1', type: 'button', label: 'Thêm 1 viên' }, { id: 'b1', type: 'button', label: 'Bớt 1 viên' }, { id: 'xoa', type: 'button', label: 'Đổ hết ra' }, { id: 'phat', type: 'button', label: 'Đậy nắp', main: true }, { id: 'khop', type: 'button', label: 'Nhãn khớp, giao thuốc', main: true }, { id: 'sai', type: 'button', label: 'Nhãn có sai sót' }],
    set(k) {
      if (pha === 'dem') { if (k === 'c1') n = min(N, n + 1); if (k === 'c5') n = min(N, n + 5); if (k === 'b1') n = max(0, n - 1); if (k === 'xoa') n = 0; if (k === 'phat') { if (n === d.tong) { pha = 'nhan'; xong1 = true; bay(); L.say(`Đủ ${n} viên. Giờ so nhãn với đơn.`, 3500); } else L.say(n > d.tong ? `Thừa ${n - d.tong} viên. Đếm lại theo đơn.` : `Thiếu ${d.tong - n} viên.`, 4500); } }
      else if (pha === 'nhan' && (k === 'khop' || k === 'sai')) { const dungR = (k === 'sai') === !!nhan.loi; L.say(dungR ? (nhan.loi ? `Đúng, nhãn sai ${nhan.loi}. In lại nhãn rồi mới giao.` : 'Đúng, nhãn khớp đơn. Giao thuốc an toàn.') : nhan.loi ? 'Khoan đã, nhãn có một chỗ khác đơn. Nhìn lại từng dòng.' : 'Nhãn này khớp đơn cả năm dòng. Nhìn lại nhé.', 5000); if (dungR) { pha = 'xong'; xong2 = true; bay(); } }
    },
    read: () => [],
    goals: [{ text: 'Đếm đủ số viên theo đơn rồi đậy nắp', ok: () => xong1 }, { text: 'So từng dòng trên nhãn với đơn', ok: () => xong2 }, { text: 'Đơn tiếp theo: đếm đủ rồi đậy nắp', start: () => moi(), ok: () => xong1 }, { text: 'So từng dòng trên nhãn với đơn', ok: () => xong2 }],
    tick(dt) {
      nap += ((pha === 'dem' ? 0 : 1) - nap) * min(1, dt * 7); nap3.position.y = lerp(2.9, 1.42, nap); nap3.visible = nap > 0.03; dem.text(`${n} viên`);
      for (let i = 0; i < N; i++) { const c = cho[i]; c.roi = clamp(c.roi + (i < n ? dt * 3.2 : -9), 0, 1); const y = c.roi ? lerp(2.1, c.y, c.roi * c.roi) : -50; M4.compose(V3(c.x * (0.4 + 0.6 * c.roi), y, c.z * (0.4 + 0.6 * c.roi)), c.q, s1); A.setMatrixAt(i, M4); B.setMatrixAt(i, M4); } A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true;
    },
  };
}
