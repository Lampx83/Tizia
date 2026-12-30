// Lắp ráp và sửa máy tính để bàn. Đơn vị: 1 = 10 cm. Lúc lắp, vỏ máy nằm ngang trên bàn, lắp xong thì dựng đứng.
import { THREE, PI, sin, cos, min, max, V3, ease } from './core.js?v=2';
import { Batch, rbox } from '/js/3d/kit.js?v=2';

const DEN = '#1c2127', XAM = '#39424d', BAC = '#c3cad1', VANG = '#e0b04a';

// ── linh kiện: gốc toạ độ là chỗ tiếp xúc với khe cắm ─────────────────────
const tamGiac = (b, x, y, z) => b.geo(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 3), '#ffc02e', x, y, z, { ry: PI / 4 });
function quat(r, day, mau = '#5fd0ff') {                     // quạt quay quanh trục y của nhóm
  const g = new THREE.Group(), v = new Batch(), c = new THREE.Group(), b = new Batch(), a = r * 1.08;
  for (const s of [-1, 1]) v.box(a * 2 + 0.05, day, 0.05, DEN, 0, -day / 2, s * a).box(0.05, day, a * 2 + 0.05, DEN, s * a, -day / 2, 0);
  for (const [x, z] of [[a, a], [a, -a], [-a, a], [-a, -a]]) v.box(r * 0.34, day * 0.96, r * 0.34, '#2a3038', x * 0.88, -day * 0.48, z * 0.88);
  v.geo(new THREE.TorusGeometry(r * 1.04, r * 0.07, 8, 40), DEN, 0, day * 0.38, 0, { rx: PI / 2 }).geo(new THREE.TorusGeometry(r * 1.04, r * 0.07, 8, 40), DEN, 0, -day * 0.38, 0, { rx: PI / 2 }).geo(new THREE.CylinderGeometry(r * 1.08, r * 1.08, day * 0.8, 40, 1, true), '#2a3038', 0, 0, 0);
  for (const s of [0, PI / 2]) v.box(r * 2, 0.012, 0.03, DEN, 0, -day / 2, 0, { ry: s });
  b.cyl(r * 0.3, r * 0.3, day * 0.5, '#2b323b', 0, -day * 0.25, 0, { n: 24 });
  for (let i = 0; i < 9; i++) b.box(r * 0.68, 0.012, r * 0.36, '#4c5864', cos(i * PI / 4.5) * r * 0.62, 0, -sin(i * PI / 4.5) * r * 0.62, { ry: i * PI / 4.5, rx: 0.42 });
  v.into(g); b.into(c); g.add(c);
  const vien = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, r * 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: '#39424d', toneMapped: false })); vien.rotation.x = PI / 2; vien.position.y = day * 0.42; g.add(vien);
  g.userData = { canh: c, vien, mau }; return g;
}
const DUNG = {
  cpu(g) { const b = new Batch().box(0.42, 0.03, 0.42, '#2f7a4f', 0, 0, 0, { r: 0.006 }).box(0.33, 0.03, 0.33, BAC, 0, 0.03, 0, { r: 0.012, m: 'metal' }).box(0.2, 0.004, 0.02, '#7c858e', 0, 0.06, -0.05).box(0.14, 0.004, 0.02, '#7c858e', 0, 0.06, 0.01); tamGiac(b, -0.17, 0.034, 0.17); b.into(g); },
  ram(g) { const b = new Batch().box(0.05, 0.3, 1.3, DEN, 0, 0.05, 0, { r: 0.015, m: 'gloss' }).box(0.055, 0.03, 0.9, '#7f8b97', 0, 0.17, 0, { m: 'metal' }).box(0.012, 0.07, 0.72, VANG, 0, -0.02, -0.29, { m: 'metal' }).box(0.012, 0.07, 0.48, VANG, 0, -0.02, 0.38, { m: 'metal' }); b.into(g); g.userData.led = L0.mesh(new THREE.BoxGeometry(0.035, 0.035, 1.26), L0.glow('#4a545f'), 0, 0.355, 0, g); g.userData.led.castShadow = false; },
  ssd(g) { new Batch().box(0.8, 0.025, 0.22, '#17324a', 0, 0, 0, { r: 0.004 }).box(0.2, 0.03, 0.17, DEN, -0.2, 0.02, 0).box(0.2, 0.03, 0.17, DEN, 0.08, 0.02, 0).box(0.44, 0.004, 0.13, '#e8edf1', -0.06, 0.05, 0).box(0.03, 0.026, 0.2, VANG, 0.41, 0, 0, { m: 'metal' }).cyl(0.03, 0.03, 0.03, BAC, -0.42, 0.02, 0, { m: 'metal' }).into(g); },
  keo(g) { new Batch().cyl(0.075, 0.075, 0.55, '#dfe5ea', 0, 0.16, 0, { m: 'gloss' }).cyl(0.02, 0.06, 0.16, '#8c97a2', 0, 0, 0).cyl(0.05, 0.05, 0.3, '#f2f5f7', 0, 0.71, 0).cyl(0.11, 0.11, 0.03, '#f2f5f7', 0, 1.0, 0).into(g); },
  tan(g) {
    const b = new Batch().box(0.42, 0.08, 0.42, BAC, 0, 0, 0, { r: 0.01, m: 'metal' });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.cyl(0.028, 0.028, 1.4, '#c98a5a', -0.13 + i * 0.09, 0.06, s * (0.2 + (i % 2) * 0.16), { m: 'metal', n: 10 });
    for (let i = 0; i < 22; i++) b.box(0.46, 0.012, 1.2, '#b9c1c8', 0, 0.38 + i * 0.05, 0, { m: 'metal' });
    b.box(0.47, 0.02, 1.21, DEN, 0, 1.48, 0, { r: 0.008 }).into(g);
    const q = quat(0.55, 0.24); q.rotation.z = -PI / 2; q.position.set(0.36, 0.92, 0); g.add(q); g.userData.quat = [q];
  },
  psu(g) { const b = new Batch().box(1.4, 1.5, 0.86, '#23282f', 0, 0, 0, { r: 0.03 }).box(0.02, 0.32, 0.26, '#0c0f12', -0.7, 0.2, 0).box(0.03, 0.16, 0.1, '#c94040', -0.7, 0.68, 0).box(0.02, 0.9, 0.6, '#101317', 0.7, 0.3, 0).box(0.9, 0.5, 0.01, '#e9edf0', 0.05, 0.5, 0.43).box(0.6, 0.06, 0.012, '#d98b1f', -0.05, 0.86, 0.431); for (let i = 0; i < 7; i++) b.box(0.02, 0.05, 0.5, XAM, -0.71, 0.95 + i * 0.07, 0); b.into(g); },
  vga(g) {
    const b = new Batch().box(2.46, 1.02, 0.03, '#15191e', 0.02, 0.06, -0.2).box(0.86, 0.12, 0.016, VANG, -0.55, -0.06, -0.2, { m: 'metal' }).box(2.4, 1.0, 0.34, '#2a3038', 0.04, 0.08, 0, { r: 0.05, m: 'gloss' }).box(0.03, 1.2, 0.44, BAC, -1.22, -0.05, 0, { m: 'metal' });
    for (let i = 0; i < 3; i++) b.box(0.02, 0.13, 0.1, '#0c0f12', -1.24, 0.2 + i * 0.27, 0.02); b.box(0.34, 0.1, 0.16, '#0c0f12', 0.55, 1.03, -0.1); b.into(g);
    g.userData.quat = [-0.58, 0.62].map((x) => { const q = quat(0.42, 0.1, '#ff8a4d'); q.rotation.x = PI / 2; q.position.set(x, 0.58, 0.2); g.add(q); return q; });
  },
  nap(g) { const k = new THREE.MeshStandardMaterial({ color: '#9fb4c0', transparent: true, opacity: 0.07, roughness: 0.3, depthWrite: false }); const m = L0.mesh(new THREE.BoxGeometry(4.2, 0.04, 4.3), k, 0, 0.02, 0, g); m.castShadow = false; const b = new Batch(); for (const s of [-1, 1]) b.box(4.32, 0.05, 0.1, '#dfe5ea', 0, 0, s * 2.17).box(0.1, 0.05, 4.4, '#dfe5ea', s * 2.12, 0, 0); b.into(g); },
};
const phich = (w, d, mau = '#101418') => (g) => { new Batch().box(w, 0.2, d, mau, 0, 0, 0, { r: 0.015 }).box(w * 0.5, 0.08, 0.03, XAM, 0, 0.09, d / 2).into(g); };
Object.assign(DUNG, { d24: phich(0.13, 0.62), d8: phich(0.34, 0.12), dvga: phich(0.32, 0.13), dquat: phich(0.13, 0.1), dnut: phich(0.13, 0.24, '#2b3a55') });
let L0;

// ── bo mạch chủ, vỏ, màn hình ─────────────────────────────────────────────
const KHE = [0.5, 0.61, 0.72, 0.83];
function boMach(L) {
  const g = new THREE.Group(), b = new Batch().box(2.44, 0.04, 3.05, '#1f4550', 0, 0, 0, { r: 0.01 });
  b.box(0.52, 0.06, 0.52, '#d9d3c4', -0.15, 0.04, -0.75, { r: 0.012 }).box(0.44, 0.012, 0.44, '#20262c', -0.15, 0.09, -0.75); tamGiac(b, -0.38, 0.105, -0.52);
  KHE.forEach((x, i) => b.box(0.075, 0.07, 1.42, i % 2 ? '#7a8894' : '#11151a', x, 0.04, -0.75).box(0.03, 0.02, 0.03, '#ff7a59', x, 0.1, -0.75 + 0.105));
  b.box(0.3, 0.32, 1.2, '#8a97a4', -0.68, 0.04, -0.75, { r: 0.03, m: 'metal' }).box(0.85, 0.26, 0.22, '#8a97a4', -0.15, 0.04, -1.3, { r: 0.03, m: 'metal' });
  b.box(0.34, 0.6, 1.25, '#8d98a3', -1.06, 0.04, -0.78, { r: 0.01, m: 'metal' }); for (let i = 0; i < 5; i++) b.box(0.01, 0.14, 0.15, '#10151a', -1.235, 0.2, -1.25 + i * 0.23);
  b.box(0.95, 0.09, 0.09, '#cfd6dc', -0.52, 0.04, 0.36, { m: 'gloss' }).box(0.12, 0.08, 0.1, '#11151a', 0.01, 0.04, 0.36).box(0.95, 0.09, 0.08, '#11151a', -0.52, 0.04, 1.1).box(0.3, 0.09, 0.08, '#11151a', -0.85, 0.04, 0.8);
  b.box(0.62, 0.09, 0.62, '#8a97a4', 0.62, 0.04, 0.72, { r: 0.03, m: 'metal' }).cyl(0.1, 0.1, 0.03, BAC, 0.05, 0.04, 0.8, { n: 24, m: 'metal' });
  b.box(0.14, 0.12, 0.62, '#e6eaee', 1.12, 0.04, -0.25).box(0.34, 0.12, 0.13, '#e6eaee', -0.72, 0.04, -1.44).box(0.12, 0.1, 0.1, '#e6eaee', 0.32, 0.04, -1.45).box(0.12, 0.08, 0.26, '#2b3a55', 1.08, 0.04, 1.36).box(0.09, 0.1, 0.24, '#11151a', -0.43, 0.04, 0.02);
  for (const [x, z] of [[-1.13, -1.44], [1.14, -1.44], [-1.13, 0.1], [1.14, 0.2], [-1.13, 1.44], [0.8, 1.44]]) b.cyl(0.045, 0.045, 0.012, BAC, x, 0.04, z, { m: 'metal' });
  for (let i = 0; i < 14; i++) b.cyl(0.035, 0.035, 0.09, i % 3 ? '#39424d' : '#20262c', -0.45 + (i % 7) * 0.12, 0.04, i < 7 ? -0.36 : -0.24, { n: 10 });
  b.into(g);
  const gat = new THREE.Group(); gat.position.set(0.13, 0.1, -0.95); g.add(gat); new Batch().box(0.02, 0.02, 0.46, BAC, 0, 0, 0.22, { m: 'metal' }).box(0.08, 0.02, 0.03, BAC, 0.03, 0, 0.45, { m: 'metal' }).into(gat);
  const giu = new THREE.Group(); giu.position.set(-0.15, 0.1, -1); g.add(giu); new Batch().box(0.48, 0.015, 0.05, BAC, 0, 0, 0.03, { m: 'metal' }).box(0.48, 0.015, 0.05, BAC, 0, 0, 0.47, { m: 'metal' }).box(0.05, 0.015, 0.4, BAC, -0.215, 0, 0.25, { m: 'metal' }).box(0.05, 0.015, 0.4, BAC, 0.215, 0, 0.25, { m: 'metal' }).into(giu);
  const keo = L.mesh(new THREE.SphereGeometry(0.06, 16, 10), '#a9b2ba', -0.15, 0.175, -0.75, g); keo.scale.set(1, 0.35, 1); keo.visible = false;
  const den = ['CPU', 'RAM', 'HÌNH', 'Ổ'].map((t, i) => { const m = L.mesh(new THREE.SphereGeometry(0.035, 12, 8), L.glow('#3b444e'), 0.98, 0.07, 0.24 + i * 0.09, g); m.castShadow = false; return m; });
  g.userData = { gat, giu, keo, den }; return g;
}
function voMay(L) {
  const g = new THREE.Group(), b = new Batch().box(4.3, 0.06, 4.4, '#cfd6dc', 0, 0, 0).box(0.06, 2.1, 4.4, '#dfe5ea', -2.15, 0, 0).box(4.3, 2.1, 0.06, '#dfe5ea', 0, 0, -2.2).box(0.3, 0.02, 3.6, '#aeb8c1', 0.75, 0.06, -0.3).box(0.16, 0.03, 0.5, '#20262c', 0.75, 0.07, -0.9).box(0.16, 0.03, 0.5, '#20262c', 0.75, 0.07, 0.6);
  for (const [x, z] of [[-1.13, -1.44], [1.14, -1.44], [-1.13, 0.1], [1.14, 0.2], [-1.13, 1.44], [0.8, 1.44]]) b.cyl(0.04, 0.04, 0.1, VANG, x - 0.87, 0.06, z - 0.55, { m: 'metal', n: 6 });
  b.box(0.01, 0.62, 1.28, '#0e1216', -2.115, 0.18, -1.33).box(0.01, 1.1, 0.95, '#0e1216', -2.115, 0.1, 0.25); b.into(g);
  // hai mặt gần người lắp trong mờ để nhìn thấy bên trong, dựng máy lên thì đặc lại
  const mo = new THREE.MeshStandardMaterial({ color: '#dfe5ea', roughness: 0.6, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }); const day = L.mesh(new THREE.BoxGeometry(4.3, 2.1, 0.06), mo, 0, 1.05, 2.2, g), truoc = L.mesh(new THREE.BoxGeometry(0.06, 2.1, 4.4), mo, 2.15, 1.05, 0, g); day.castShadow = truoc.castShadow = false;
  const qs = [-1.25, 0, 1.25].map((z) => { const q = quat(0.55, 0.22); q.rotation.z = PI / 2; q.position.set(1.95, 1.05, z); g.add(q); return q; }), sau = quat(0.55, 0.22); sau.rotation.z = PI / 2; sau.position.set(-1.98, 1.35, -0.62 - 0.72); g.add(sau); qs.push(sau);
  const nut = new THREE.Group(); nut.position.set(1.7, 1.05, -2.24); nut.rotation.x = -PI / 2; g.add(nut); new Batch().cyl(0.17, 0.17, 0.05, BAC, 0, 0, 0, { m: 'metal', n: 32 }).into(nut); const vong = L.mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 32), L.glow('#5b6672'), 0, 0.055, 0, nut); vong.rotation.x = PI / 2; vong.castShadow = false; nut.userData.id = 'nguon';
  g.userData = { mo, qs, nut, vong }; return g;
}
function manHinh(L) {
  const g = new THREE.Group(), t = L.tex(768, 432, (k) => { k.fillStyle = '#0a0d11'; k.fillRect(0, 0, 768, 432); });
  new Batch().box(4.9, 2.85, 0.12, DEN, 0, 0.85, 0, { r: 0.04 }).box(0.3, 1, 0.12, XAM, 0, 0.1, -0.08).box(1.7, 0.06, 1, XAM, 0, 0, 0, { r: 0.03 }).into(g);
  const m = L.mesh(new THREE.PlaneGeometry(4.7, 2.64), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 2.28, 0.066, g); m.castShadow = false;
  let cu = ''; g.userData.ve = (dong, kieu = 'chu') => { const s = kieu + dong.join('|'); if (s === cu) return; cu = s; const k = t.ctx; k.fillStyle = kieu === 'win' ? '#1b4e8c' : '#0a0d11'; k.fillRect(0, 0, 768, 432); if (kieu === 'win') { const q = k.createLinearGradient(0, 0, 768, 432); q.addColorStop(0, '#2b7fc4'); q.addColorStop(1, '#173a78'); k.fillStyle = q; k.fillRect(0, 0, 768, 432); k.fillStyle = 'rgba(255,255,255,.9)'; k.fillRect(0, 392, 768, 40); k.fillStyle = '#fff'; k.font = "700 46px 'Inter',system-ui"; k.textAlign = 'center'; k.fillText(dong[0], 384, 190); k.font = "500 25px 'Inter',system-ui"; k.fillText(dong[1] || '', 384, 240); k.textAlign = 'left'; } else { k.font = "500 27px ui-monospace,Menlo,Consolas,monospace"; dong.forEach((d, i) => { k.fillStyle = d.startsWith('!') ? '#ff8b7a' : i ? '#c9d6e0' : '#7fd4ff'; k.fillText(d.replace(/^!/, ''), 34, 58 + i * 44); }); } t.needsUpdate = true; };
  return g;
}

// ── chỗ lắp: [linh kiện, nơi gắn, vị trí, góc xoay, cỡ vùng bấm] ───────────
const CHO = {
  cpu: ['bo', [-0.15, 0.1, -0.75], 0, [0.62, 0.3, 0.62]], ram1: ['bo', [KHE[1], 0.1, -0.75], 0, [0.1, 0.5, 1.45]], ram2: ['bo', [KHE[3], 0.1, -0.75], 0, [0.14, 0.5, 1.45]], ssd: ['bo', [0.02, 0.09, 0.02], PI, [1, 0.25, 0.3]], keo: ['bo', [-0.15, 0.2, -0.75], 0, [0.6, 0.5, 0.6]], tan: ['bo', [-0.15, 0.165, -0.75], 0, [0.7, 1.4, 1.2]], dquat: ['bo', [0.32, 0.12, -1.45], 0, [0.34, 0.34, 0.3]],
  bo: ['vo', [-0.87, 0.16, -0.55], 0, [2.4, 0.3, 3]], psu: ['vo', [-1.4, 0.08, 1.72], 0, [1.4, 1.5, 0.9]], d24: ['bo', [1.12, 0.12, -0.25], 0, [0.34, 0.4, 0.8]], d8: ['bo', [-0.72, 0.12, -1.44], 0, [0.6, 0.4, 0.34]], dnut: ['bo', [1.08, 0.1, 1.36], 0, [0.36, 0.4, 0.42]], vga: ['bo', [0.02, 0.12, 0.56], 0, [2.5, 1.1, 0.5]], dvga: ['bo', [0.57, 1.24, 0.46], 0, [0.6, 0.4, 0.4]], nap: ['vo', [0, 2.1, 0], 0, [4.3, 0.2, 4.4]],
};
const TEN = { cpu: 'CPU', ram1: 'thanh RAM', ram2: 'thanh RAM', ssd: 'ổ SSD M.2', keo: 'keo tản nhiệt', tan: 'tản nhiệt', dquat: 'dây quạt CPU', bo: 'bo mạch chủ', psu: 'bộ nguồn', d24: 'dây nguồn 24 chân', d8: 'dây nguồn CPU 8 chân', dnut: 'dây nút nguồn', vga: 'card đồ hoạ', dvga: 'dây nguồn card đồ hoạ', nap: 'nắp kính' };
const CAN = { cpu: [], ram1: [], ram2: [], ssd: [], keo: ['cpu'], tan: ['keo'], dquat: ['tan'], bo: ['cpu', 'ram1', 'ram2', 'ssd', 'tan', 'dquat'], psu: [], d24: ['bo', 'psu'], d8: ['bo', 'psu'], dnut: ['bo'], vga: ['bo'], dvga: ['vga', 'psu'], nap: ['d24', 'd8', 'dnut', 'dvga'] };
const VISAO = { keo: 'Phải có CPU rồi mới bôi keo.', tan: 'Chưa bôi keo tản nhiệt. Thiếu keo, CPU sẽ rất nóng.', bo: 'Lắp xong CPU, RAM, SSD, tản nhiệt và dây quạt trên bàn trước. Vào trong vỏ sẽ rất chật.', nap: 'Còn dây chưa cắm, chưa đậy nắp được.', vga: 'Card đồ hoạ lắp sau khi bo mạch đã nằm trong vỏ.' };
const XONG = { cpu: 'Hai tam giác vàng trùng góc, CPU tự lọt xuống. Hạ cần khoá lại.', ram1: 'Tách! Hai ngàm khoá đã bật vào.', ram2: 'RAM ở khe 2 và khe 4 chạy kênh đôi, nhanh hơn.', ssd: 'Cắm chéo, ấn xuống rồi vặn ốc.', keo: 'Một chấm cỡ hạt đậu là đủ.', tan: 'Siết ốc theo đường chéo cho lực đều.', dquat: 'Thiếu dây này máy sẽ báo lỗi quạt.', bo: 'Ốc bo mạch bắt vào đúng các trụ đồng.', psu: 'Bốn ốc ở mặt sau giữ bộ nguồn.', d24: 'Dây này nuôi cả bo mạch.', d8: 'Dây này nuôi riêng CPU, rất hay bị quên.', dnut: 'Bây giờ nút trên vỏ máy mới có tác dụng.', vga: 'Khe dài nhất, gần CPU nhất.', dvga: 'Card mạnh cần thêm điện từ bộ nguồn.', nap: 'Dựng máy lên nào.' };

function xuong(L, { mauLap = true } = {}) {
  L0 = L; L.stage('sang', { floor: 0, size: 5, color: '#e9ecee' }); L.floor.material.color.set('#d5c3a8');
  const tham = L.mesh(rbox(10.6, 0.05, 6.6, 0.02), L.mat('#4b7285', { roughness: 0.92 }), 0.1, 0.02, 0.75); tham.castShadow = false;
  const bo = boMach(L), vo = voMay(L), mh = manHinh(L), ho = { bo, vo }; L.scene.add(vo, mh); vo.position.set(2.75, 0.05, -0.1); mh.position.set(-3, 0, -3.5); mh.rotation.y = 0.16;
  const hop = new THREE.Group(); new Batch().box(2.9, 0.16, 3.4, '#b98f5e', 0, 0, 0, { r: 0.02 }).into(hop); hop.position.set(-2.9, 0.05, -0.75); hop.visible = mauLap; L.scene.add(hop);
  const NHA = { bo: [-2.9, 0.22, -0.75], cpu: [-4.9, 0.05, 1.7], ram1: [-4.15, 0.08, 1.85], ram2: [-3.6, 0.08, 1.85], ssd: [-2.75, 0.05, 1.45], keo: [-2.9, 0.13, 2.1], tan: [-1.35, 0.05, 1.75], psu: [0.75, 0.05, 3], vga: [6.3, 0.3, 0.7], nap: [2.4, 2.25, -3.2], dquat: null, d24: null, d8: null, dnut: null, dvga: null };
  const P = {}; for (const id of Object.keys(CHO)) { const g = id === 'bo' ? bo : new THREE.Group(); if (id !== 'bo') DUNG[id.startsWith('ram') ? 'ram' : id](g); g.userData.id = id; P[id] = { id, g, lap: false, xoay: 0 }; L.scene.add(g); }
  const nhaLinhKien = (id) => { const p = P[id], g = p.g; g.rotation.set(0, 0, 0); g.visible = !!NHA[id]; if (NHA[id]) g.position.set(...NHA[id]); if (id.startsWith('ram')) g.rotation.set(0, p.xoay * PI, PI / 2); if (id === 'cpu') g.rotation.y = p.xoay * PI / 2; if (id === 'keo') g.rotation.set(0, 0, -PI / 2); if (id === 'vga') g.rotation.set(-PI / 2, 0, PI / 2); if (id === 'nap') g.rotation.set(PI / 2 - 0.12, 0, 0); };
  // dây: ống mềm từ bộ nguồn (hoặc quạt) tới đầu cắm
  const GOC = { d24: [0.72, 0.9, 0.15], d8: [0.72, 1.2, -0.1], dvga: [0.72, 1.1, 0.2] }, day = {};
  const veDay = (id) => { const p = P[id], w = V3(), a = V3(); if (id === 'dquat') P.tan.g.localToWorld(a.set(0.42, 0.45, -0.5)); else if (id === 'dnut') vo.localToWorld(a.set(1.7, 0.95, -2.12)); else P.psu.g.localToWorld(a.set(...GOC[id])); p.g.localToWorld(w.set(0, 0.2, 0)); const n = V3(0, 1, 0).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion())), d = a.distanceTo(w), out = id === 'dquat' ? 0.12 : 0.35; const vz = (x, y, z) => vo.localToWorld(V3(x, y, z)), theoMep = p.lap && P.bo.lap && { d24: [[0.72, 0.35, 0.95], [0.78, 0.3, 0.1], [0.72, 0.45, -0.62]], d8: [[0.6, 0.3, 1.0], [0.62, 0.22, -1.2], [0.3, 0.3, -2.08], [-1.2, 0.35, -2.1]], dvga: [[0.62, 0.6, 1.05], [0.35, 1.2, 0.5]], dnut: [[1.5, 0.4, -1.6], [0.95, 0.25, 0.2], [0.75, 0.3, 0.78]] }[id];
    const pts = theoMep ? [a, ...theoMep.map((q) => vz(...q)), w.clone().addScaledVector(n, id === 'd8' ? 0.1 : 0.16), w] : [a, a.clone().add(V3(id === 'dnut' ? -0.2 : 0.35, 0, 0).applyQuaternion(vo.quaternion)), a.clone().lerp(w, 0.5).addScaledVector(n, min(0.5, d * 0.16)), w.clone().addScaledVector(n, out), w]; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), 32, { d24: 0.075, d8: 0.05, dvga: 0.05, dquat: 0.018, dnut: 0.022 }[id], 8); if (day[id]) { day[id].geometry.dispose(); day[id].geometry = g; } else day[id] = L.mesh(g, L.mat(id === 'dnut' ? '#5470a5' : '#15191e', { roughness: 0.8 })); day[id].visible = p.g.visible; };
  const hienDay = () => { const s = (id, x, y, z) => { const p = P[id]; if (p.lap || p.g.visible) return; vo.localToWorld(p.g.position.set(x, y, z)); p.g.rotation.set(0, 0, 0); p.g.visible = true; veDay(id); }; if (P.tan.lap && !P.dquat.lap && !P.dquat.g.visible) { P.tan.g.localToWorld(P.dquat.g.position.set(0.95, -0.08, 1.05)); P.dquat.g.visible = true; veDay('dquat'); } if (P.psu.lap) { s('d24', 0.95, 0.1, 0.95); s('d8', 0.5, 0.1, 1.75); s('dvga', 1.3, 0.1, 1.75); } if (P.bo.lap) s('dnut', 1.35, 0.1, 0.35); };
  // vùng bấm ở chỗ lắp
  const vung = {}; for (const [id, [cha, pos, , sz]] of Object.entries(CHO)) { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshBasicMaterial({ color: '#19c28a', transparent: true, opacity: 0, depthWrite: false })); m.position.set(pos[0], pos[1] + sz[1] / 2, pos[2]); m.userData.id = 'cho:' + id; m.layers.mask = 0; ho[cha].add(m); vung[id] = m; }
  [0, 2].forEach((k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 1.45), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(KHE[k], 0.35, -0.75); m.userData.id = 'cho:sai'; m.layers.mask = 0; bo.add(m); vung['sai' + k] = m; });
  const gan = (id) => { const p = P[id], [cha, pos, ry] = CHO[id]; ho[cha].add(p.g); p.g.position.set(...pos); p.g.rotation.set(0, ry, 0); p.lap = true; p.g.visible = id !== 'keo'; if (id === 'cpu') { bo.userData.gat.rotation.x = 0; bo.userData.giu.rotation.x = 0; } if (id === 'keo') bo.userData.keo.visible = true; if (id === 'tan') bo.userData.keo.visible = false; };
  // máy ảnh lướt tới chỗ đang làm
  let bay = null; const nhin = (look, dir, d) => { const k = max(1, 1.45 / (L.cam.aspect || 1.6)); const t = V3(...look), c = V3(...dir).normalize().multiplyScalar(d * k).add(t); bay = { t: 0, a: L.cam.position.clone(), b: c, u: L.ctl.target.clone(), v: t }; L.ctl.minDistance = 1.5; L.ctl.maxDistance = 30; };
  // chạy máy
  const M = { chay: false, t: 0, loi: null, ok: false, hong: 0 };
  const tick = (dt, T) => {
    if (bay) { bay.t = min(1, bay.t + dt / (L.calm ? 0.01 : 0.9)); const e = ease(bay.t); L.cam.position.lerpVectors(bay.a, bay.b, e); L.ctl.target.lerpVectors(bay.u, bay.v, e); if (bay.t >= 1) bay = null; }
    const quay = M.chay && !M.hong; M.toc = (M.toc || 0) + ((quay ? 1 : 0) - (M.toc || 0)) * min(1, dt * 1.6); const qs = [...vo.userData.qs, ...(P.tan.g.userData.quat), ...(P.vga.g.userData.quat)];
    qs.forEach((q, i) => { const cpuQ = q === P.tan.g.userData.quat[0], ng = cpuQ && M.loi === 'dquat', vg = i >= 5 && M.loi === 'dvga'; q.userData.canh.rotation.y += dt * 17 * M.toc * (ng || vg ? 0 : 1); q.userData.vien.material.color.set(quay && !ng && !vg ? q.userData.mau : '#39424d'); });
    ['ram1', 'ram2'].forEach((id, i) => P[id].g.userData.led.material.color.setHSL(quay && M.loi !== 'ram' ? (T * 0.08 + i * 0.12) % 1 : 0.6, quay && M.loi !== 'ram' ? 0.9 : 0.08, quay && M.loi !== 'ram' ? 0.6 : 0.3)); vo.userData.vong.material.color.set(quay ? '#6fe3ff' : M.goi ? (sin(T * 5) > 0 ? '#ffc53d' : '#5b6672') : '#5b6672');
    if (M.chay) M.t += dt;
  };
  return { P, bo, vo, mh, ho, hop, vung, gan, nhaLinhKien, veDay, hienDay, day, nhin, M, tick, NHA };
}
const POST = [[0.8, 'CPU 8 nhân: tốt'], [1.4, 'RAM 2 × 16 GB, kênh đôi: tốt'], [2.0, 'Card đồ hoạ: tốt'], [2.6, 'Ổ SSD M.2 1 TB: tốt'], [3.2, 'Quạt CPU 1 150 vòng/phút, 38 °C']];

// ── LẮP RÁP MÁY TÍNH ──────────────────────────────────────────────────────
export function lapMayTinh(L) {
  const X = xuong(L), { P, vung, M } = X; L.may = X; const THU = ['cpu', 'ram1', 'ram2', 'ssd', 'keo', 'tan', 'dquat', 'psu', 'bo', 'd24', 'd8', 'dnut', 'vga', 'dvga', 'nap']; let cam = null, bay = [], sai = 0, dung = 0, giai = '';
  P.cpu.xoay = 1 + Math.floor(Math.random() * 3); P.ram1.xoay = Math.random() < 0.5 ? 1 : 0; P.ram2.xoay = 1 - P.ram1.xoay; Object.keys(P).forEach(X.nhaLinhKien);
  const bo = X.bo.userData, xoayDuoc = (id) => id === 'cpu' || id.startsWith('ram');
  const huong = (p) => { const [, , ry] = CHO[p.id]; p.g.rotation.set(0, ry + (p.id === 'cpu' ? p.xoay * PI / 2 : p.id.startsWith('ram') ? p.xoay * PI : 0), 0); if (p.id === 'keo') p.g.rotation.z = 0; };
  const nhac = (id) => { if (cam) tra(); const p = P[id]; cam = p; X.nhin; p.tu = p.g.position.clone(); huong(p); p.dich = p.tu.clone(); p.dich.y = max(1.1, p.tu.y + 0.9); if (id === 'cpu') { p.moKhoa = 1; } nutXoay(); };
  const tra = () => { if (!cam) return; const p = cam; cam = null; if (X.NHA[p.id]) X.nhaLinhKien(p.id); else { p.g.position.copy(p.tu); X.veDay(p.id); } nutXoay(); };
  const nutXoay = () => { const b = L.ui.xoay?.el; if (b) { b.disabled = !(cam && xoayDuoc(cam.id)); b.style.opacity = b.disabled ? 0.4 : 1; } };
  const thieu = (id) => CAN[id].find((k) => !P[k].lap);
  const dat = (id) => {
    const p = cam; if (!p) return; const cung = (a, b) => a === b || (a.startsWith('ram') && b.startsWith('ram'));
    if (id === 'sai' && p.id.startsWith('ram')) { loi('Hai thanh RAM lắp khe 2 và khe 4 (khe màu xám) để chạy kênh đôi.'); return; }
    if (id === 'sai' || !cung(p.id, id)) { loi(`Chỗ này không phải của ${TEN[p.id]}.`); return; }
    if (P[id].lap && p.id !== id) return; const t = thieu(p.id); if (t) { loi(VISAO[p.id] || `Cần lắp ${TEN[t]} trước.`); return; }
    if (p.id === 'cpu' && p.xoay % 4) { loi('Tam giác vàng trên CPU chưa trùng góc với tam giác trên đế. Xoay lại, đừng ép: chân sẽ cong.'); return; }
    if (p.id.startsWith('ram') && p.xoay % 2) { loi('Khuyết trên thanh RAM chưa khớp gờ trong khe. Xoay ngược thanh RAM lại.'); return; }
    // hai thanh RAM giống nhau: đặt vào khe nào thì nhận khe đó
    if (p.id !== id) { const q = P[id]; P[id] = p; P[p.id] = q; const c = p.id; p.id = id; q.id = c; p.g.userData.id = id; q.g.userData.id = c; const n = X.NHA[id]; X.NHA[id] = X.NHA[c]; X.NHA[c] = n; }
    cam = null; nutXoay(); vung[p.id].updateWorldMatrix(true, false); const [cha, pos, ry] = CHO[p.id], b = X.ho[cha].localToWorld(V3(...pos)); huong(p); bay.push({ p, a: p.g.position.clone(), b, t: 0, r0: p.g.rotation.y, r1: ry });
  };
  const loi = (t) => { sai++; L.say(t, 5200); };
  const xong = (p) => {
    X.gan(p.id); dung++; L.say(XONG[p.id], 4200); if (day(p.id)) X.veDay(p.id); X.hienDay();
    if (p.id === 'bo') { ['dquat'].forEach(X.veDay); }
    if (p.id === 'nap') { dungLen = 0.001; X.hop.visible = false; X.nhin([0.25, 2, -0.9], [0.06, 0.3, 1], 12.6); }
    else if (p.id === 'dquat' && !P.psu.lap) X.nhin([1.4, 0.3, 0.7], [0, 1.35, 1], 9.6); else if (p.id === 'psu' || p.id === 'bo') { if (P.psu.lap && P.bo.lap) X.nhin([2.95, 0.4, 0.3], [-0.05, 1.8, 1], 8.8); }
  };
  const day = (id) => id[0] === 'd'; let dungLen = 0, gachDo = 0;
  const batNguon = () => {
    if (!P.nap.lap || dungLen < 1) { const t = THU.find((k) => !P[k].lap); L.say(t ? `Chưa bật được: còn thiếu ${TEN[t]}.` : 'Chờ dựng máy lên đã.', 3600); return; }
    M.chay = !M.chay; M.t = 0; M.goi = false; if (!M.chay) X.mh.userData.ve([]);
  };
  // kéo thả: giữ linh kiện rồi kéo vào chỗ lắp
  const mp = new THREE.Vector2(), mat = new THREE.Plane(V3(0, 1, 0), -1.25), q3 = V3(); let keo = false;
  const tia = (e) => { const r = L.R.domElement.getBoundingClientRect(); mp.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); L.ray.setFromCamera(mp, L.cam); };
  const roi = () => Object.values(P).filter((p) => !p.lap && p !== cam && p.g.visible && !bay.some((b) => b.p === p));
  // bấm vào món đã gắn trên bo mạch rời thì tính là bấm vào bo mạch
  const goc = (id) => (id && P[id]?.lap && !P.bo.lap && CHO[id][0] === 'bo' ? 'bo' : id), trung = (ds) => { let o = L.ray.intersectObjects(ds, true)[0]?.object; while (o && o.userData.id === undefined) o = o.parent; return goc(o?.userData.id); };
  // các vùng lắp chồng lên nhau: ưu tiên vùng của linh kiện đang cầm
  const choNao = () => { const ds = L.ray.intersectObjects(choTrong(), true).map((h) => h.object.userData.id.slice(4)); return ds.find((k) => cam && (k === cam.id || (k.startsWith('ram') && cam.id.startsWith('ram')))) || ds[0]; };
  L.on(L.root, 'pointerdown', (e) => { if (e.target !== L.R.domElement) return; tia(e); const id = trung(roi().map((p) => p.g)); if (id && !(cam && trung(choTrong()))) { keo = [e.clientX, e.clientY, id, false]; L.ctl.enabled = false; } }, true);
  L.on(window, 'pointermove', (e) => { if (e.target !== L.R.domElement && !keo) return; if (keo && !keo[3] && Math.hypot(e.clientX - keo[0], e.clientY - keo[1]) > 9) { keo[3] = true; if (!cam || cam.id !== keo[2]) nhac(keo[2]); } if (!cam || (e.pointerType === 'touch' && !keo)) return; tia(e); if (L.ray.ray.intersectPlane(mat, q3)) { cam.dich.set(max(-6, min(6.5, q3.x)), 1.25, max(-3.4, min(4, q3.z))); } });
  L.on(window, 'pointerup', (e) => { L.ctl.enabled = true; if (keo && keo[3] && cam) { tia(e); const id = choNao(); if (id) dat(id); else tra(); } keo = false; }); L.on(window, 'pointercancel', () => { L.ctl.enabled = true; keo = false; tra(); });
  L.on(window, 'keydown', (e) => { if (e.key === 'r' || e.key === 'R') xoay(); if (e.key === 'Escape') tra(); });
  const xoay = () => { if (cam && xoayDuoc(cam.id)) { cam.xoay = (cam.xoay + 1) % (cam.id === 'cpu' ? 4 : 2); huong(cam); } };
  const choTrong = () => Object.entries(vung).filter(([k]) => k.startsWith('sai') ? cam?.id.startsWith('ram') : !P[k].lap).map(([, m]) => m);
  const VIEC = { cpu: 'Đặt CPU vào đế, tam giác vàng trùng góc', ram1: 'Cắm hai thanh RAM vào khe 2 và khe 4', ram2: 'Cắm nốt thanh RAM còn lại', ssd: 'Cắm ổ SSD M.2', keo: 'Chấm keo tản nhiệt lên CPU', tan: 'Đặt tản nhiệt lên CPU', dquat: 'Cắm dây quạt vào bo mạch', psu: 'Đưa bộ nguồn vào đáy vỏ máy', bo: 'Đưa cả bo mạch vào vỏ máy', d24: 'Cắm dây nguồn 24 chân (đầu to nhất)', d8: 'Cắm dây nguồn CPU 8 chân, ở mép trên bo mạch', dnut: 'Cắm dây nút nguồn, ở góc dưới bo mạch', vga: 'Cắm card đồ hoạ vào khe dài nhất', dvga: 'Cắm dây nguồn cho card đồ hoạ', nap: 'Đậy nắp kính' };
  return {
    cam: [-2.3, 6.9, 6.3], look: [-2.6, 0, 0.45], wide: 1.45, far: 4,
    controls: [{ id: 'che', type: 'toggle', label: 'Chỉ chỗ lắp', value: true }, { id: 'xoay', type: 'button', label: 'Xoay linh kiện (R)' }, { id: 'nguon', type: 'button', label: 'Bấm nút nguồn', main: true }],
    set(k) { if (k === 'xoay') xoay(); if (k === 'nguon') batNguon(); nutXoay(); },
    read: () => [['Đã lắp', `${THU.filter((k) => P[k].lap).length}/${THU.length}`], ['Đặt sai', `${sai} lần`]],
    goals: [...THU.map((id) => ({ text: VIEC[id], ok: () => P[id].lap })), { text: 'Bấm nút nguồn', start() { M.goi = true; }, ok: () => M.chay && M.t > 5 }],
    picks: () => (cam ? [...choTrong(), ...roi().map((p) => p.g)] : [...roi().map((p) => p.g), X.vo.userData.nut]),
    pick(o) { if (!o) { return; } const id = goc(o.userData.id); if (id === 'nguon') return batNguon(); if (cam && choNao()) return dat(choNao()); if (P[id] && !P[id].lap) { nhac(id); if (!X.goi1) { X.goi1 = 1; L.say(`Đang cầm ${TEN[id]}. Bấm vào chỗ lắp.`, 2600); } else L.say(`Đang cầm ${TEN[id]}.`, 1600); } },
    tick(dt, T) {
      X.tick(dt, T); nutXoay._ || (nutXoay._ = 1, nutXoay());
      const mo = cam?.id === 'cpu' || bay.some((b) => b.p.id === 'cpu'); bo.gat.rotation.x += ((mo ? -1.9 : 0) - bo.gat.rotation.x) * min(1, dt * 7); bo.giu.rotation.x += ((mo ? -1.75 : 0) - bo.giu.rotation.x) * min(1, dt * 7);
      if (cam) { cam.g.position.lerp(cam.dich, min(1, dt * 12)); if (day(cam.id)) X.veDay(cam.id); }
      for (let i = bay.length - 1; i >= 0; i--) { const b = bay[i], h = b.p.id === 'bo' || b.p.id === 'psu' ? 2.6 : b.p.id === 'nap' ? 3 : 1.1; b.t = min(1, b.t + dt / 0.75); const e = ease(min(1, b.t / 0.6)), f = ease(max(0, (b.t - 0.6) / 0.4)); b.p.g.position.set(b.a.x + (b.b.x - b.a.x) * e, b.a.y + (b.b.y + h - b.a.y) * e - h * f, b.a.z + (b.b.z - b.a.z) * e); b.p.g.rotation.y = b.r0 + (b.r1 - b.r0) * e; if (b.p.id === 'bo') X.veDay('dquat'); if (day(b.p.id)) X.veDay(b.p.id); if (b.t >= 1) { bay.splice(i, 1); xong(b.p); } }
      if (dungLen > 0 && dungLen < 1) { dungLen = min(1, dungLen + dt / 1.6); const e = ease(dungLen); X.vo.rotation.x = e * PI / 2; X.vo.position.set(2.75, 0.05 + e * 2.25 + sin(e * PI) * 0.3, -0.1 - e * 1.4); X.vo.userData.mo.opacity = 0.22 + e * 0.72; X.vo.userData.mo.depthWrite = e > 0.5; ['d24', 'd8', 'dvga', 'dquat', 'dnut'].forEach(X.veDay); }
      const ke = L.v.che && THU.find((k) => !P[k].lap), gk = cam ? cam.id : null; Object.entries(vung).forEach(([k, m]) => { m.layers.mask = cam && (k.startsWith('sai') || !P[k].lap) ? 1 : 0; m.material.opacity = L.v.che && gk === k && !P[k].lap ? 0.26 + 0.14 * sin(T * 5) : 0; });
      Object.values(P).forEach((p) => { if (p.g.visible && !p.lap && p !== cam && !bay.some((b) => b.p === p) && X.NHA[p.id]) { const n = X.NHA[p.id][1]; p.g.position.y = n + (p.id === ke && !cam ? 0.06 + 0.06 * sin(T * 4) : 0); } });
      if (M.chay) { const d = ['Kiểm tra khi khởi động', ...POST.filter(([t]) => M.t > t).map(([, x]) => x)]; if (M.t < 4.2) X.mh.userData.ve(d); else X.mh.userData.ve(['Máy đã chạy', sai ? `Bạn đặt sai ${sai} lần` : 'Bạn lắp đúng ngay từ lần đầu'], 'win'); }
    },
  };
}

// ── SỬA MÁY TÍNH: nhìn triệu chứng, đoán chỗ hỏng ─────────────────────────
const BENH = [
  { id: 'd24', t: 'Bấm nguồn, máy im lìm: không quạt, không đèn', man: null, cho: ['d24'], xong: 'Dây 24 chân bị lỏng nên bo mạch không có điện.', goi: 'Không có chút điện nào. Đi tìm dây nuôi cả bo mạch.' },
  { id: 'ram', t: 'Quạt quay, màn hình đen, loa kêu bíp liên tục', man: [], den: 1, bip: 1, cho: ['ram1', 'ram2'], xong: 'Thanh RAM chưa vào hết khe. Ấn tới khi hai ngàm bật lại.', goi: 'Có điện rồi, nhưng máy không qua được bước thử bộ nhớ. Nhìn đèn báo trên bo mạch.' },
  { id: 'dquat', t: 'Vào được màn hình rồi báo lỗi, CPU nóng dần và tự tắt', man: ['Kiểm tra khi khởi động', '!Lỗi quạt CPU: 0 vòng/phút', '!Nhiệt độ CPU'], nong: 1, cho: ['dquat', 'tan'], xong: 'Dây quạt CPU chưa cắm, quạt đứng yên nên CPU quá nóng.', goi: 'Tìm chiếc quạt đang đứng yên.' },
  { id: 'd8', t: 'Quạt quay, màn hình đen, không có tiếng bíp', man: [], den: 0, cho: ['d8', 'cpu'], xong: 'CPU không có điện vì thiếu dây 8 chân.', goi: 'Đèn CPU trên bo mạch đang đỏ. CPU cần đường điện riêng.' },
  { id: 'ssd', t: 'Màn hình báo không tìm thấy ổ để khởi động', man: ['Kiểm tra khi khởi động', 'CPU 8 nhân: tốt', 'RAM 2 × 16 GB: tốt', '!Không tìm thấy ổ khởi động'], den: 3, cho: ['ssd'], xong: 'Ổ SSD bị bật khỏi khe vì thiếu ốc giữ.', goi: 'Máy chạy được, chỉ thiếu nơi chứa hệ điều hành.' },
  { id: 'dvga', t: 'Quạt vỏ quay, quạt card đồ hoạ đứng yên, không có hình', man: ['!Hãy cắm dây nguồn cho card đồ hoạ'], den: 2, cho: ['dvga', 'vga'], xong: 'Card đồ hoạ thiếu dây nguồn riêng.', goi: 'Thông báo trên màn hình đã nói rõ.' },
];
export function suaMayTinh(L) {
  const X = xuong(L, { mauLap: false }), { P, M } = X; L.may = X; let ca = 0, doan = 0, tong = 0, am = null, bip = 0, sua = null, lan = 0; for (const id of ['cpu', 'keo', 'ram1', 'ram2', 'ssd', 'tan', 'bo', 'psu', 'vga', 'dquat', 'd24', 'd8', 'dnut', 'dvga']) X.gan(id); P.nap.g.visible = false;
  X.vo.rotation.x = PI / 2; X.vo.position.set(1.75, 2.3, -0.6); X.mh.position.set(-3, 0, -1.6); X.vo.userData.mo.opacity = 0.35; L.scene.updateMatrixWorld(true); const DAYS = ['d24', 'd8', 'dvga', 'dquat', 'dnut'];
  const cu = {}; Object.values(P).forEach((p) => { cu[p.id] = [p.g.position.clone(), p.g.rotation.clone()]; });
  const roiRa = (id, k = 1) => { const f = { d24: ['d24', 0.32, 0.16, 0.3, 0.5], ram: ['ram1', 0, 0.12, 0, 0.09], dquat: ['dquat', 0.24, 0.32, -0.1, 0.8], d8: ['d8', 0.1, 0.42, -0.12, 0.7], ssd: ['ssd', 0.12, 0.05, 0, 0.32], dvga: ['dvga', 0.22, 0.3, 0.12, 0.6] }[id], p = P[f[0]].g, [a, r] = cu[f[0]]; p.position.copy(a).add(V3(f[1], f[2], f[3]).multiplyScalar(k)); p.rotation.set(r.x + (id === 'ram' ? f[4] * k : 0), r.y, r.z + (id === 'ram' ? 0 : f[4] * k)); DAYS.forEach(X.veDay); };
  const bo = X.bo.userData, dat = (i) => { ca = i; doan = 0; M.chay = false; M.t = 0; M.hong = 0; M.loi = BENH[i].id; M.ok = false; M.goi = true; sua = null; X.mh.userData.ve([]); L.ui.nguon?.('Bấm nút nguồn'); roiRa(BENH[i].id); };
  const keu = () => { try { am ||= new (window.AudioContext || window.webkitAudioContext)(); const o = am.createOscillator(), g = am.createGain(); o.frequency.value = 880; o.type = 'square'; g.gain.value = 0.04; o.connect(g).connect(am.destination); o.start(); o.stop(am.currentTime + 0.18); } catch { /* máy không có loa */ } };
  const bam = () => { M.chay = !M.chay; M.t = 0; M.goi = false; M.hong = M.chay && M.loi === 'd24' ? 1 : 0; lan++; L.ui.nguon(M.chay ? 'Tắt máy' : 'Bấm nút nguồn'); if (!M.chay) X.mh.userData.ve([]); else if (M.loi) L.say(BENH[ca].t, 5000); };
  L.on(window, 'keydown', (e) => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); bam(); } });
  return {
    cam: [0.3, 3.6, 11.2], look: [-0.55, 2.05, -0.6], wide: 1.62, far: 1.6, near: 0.25,
    controls: [{ id: 'nguon', type: 'button', label: 'Bấm nút nguồn', main: true }, { id: 'goi', type: 'button', label: 'Gợi ý' }, { id: 'gan', type: 'toggle', label: 'Nhìn gần vào máy', value: false }],
    set(k, v) { if (k === 'nguon') bam(); if (k === 'goi') { tong++; L.say(BENH[ca].goi, 5200); } if (k === 'gan') (v ? X.nhin([1.3, 2.75, -0.3], [-0.12, 0.12, 1], 5.6) : X.nhin([-0.55, 2.05, -0.6], [0.08, 0.14, 1], 11.4)); },
    read: () => [['Máy hỏng', `${min(ca + 1, BENH.length)}/${BENH.length}`], ['Đoán sai', `${tong} lần`]],
    goals: BENH.map((b, i) => ({ text: () => `Máy ${i + 1}: bật nguồn xem triệu chứng, rồi bấm vào chỗ hỏng`, start: () => dat(i), ok: () => M.ok && M.chay && M.t > 3.4 })),
    picks: () => [...Object.values(P).filter((p) => p.id !== 'nap' && p.id !== 'keo').map((p) => p.g), X.vo.userData.nut],
    pick(o) {
      if (!o) return; const id = o.userData.id; if (id === 'nguon') return bam(); if (!M.loi || sua) return; if (!lan) { L.say('Bấm nút nguồn để xem triệu chứng trước đã.'); return; }
      if (BENH[ca].cho.includes(id)) { if (M.chay && M.loi !== 'd24') { L.say('Đúng chỗ rồi. Nhưng phải tắt máy trước khi chạm vào bên trong.', 4200); return; } sua = { t: 0 }; L.say(BENH[ca].xong, 5600); }
      else { doan++; tong++; L.say(doan > 1 ? BENH[ca].goi : `${TEN[id][0].toUpperCase() + TEN[id].slice(1)} vẫn cắm chắc.`, 4200); }
    },
    hover(o) { L.R.domElement.title = o && TEN[o.userData.id] ? TEN[o.userData.id] : ''; },
    tick(dt, T) {
      X.tick(dt, T); const b = BENH[ca];
      if (sua) { sua.t = min(1, sua.t + dt / 0.7); roiRa(M.loi, 1 - ease(sua.t)); if (sua.t >= 1) { sua = null; M.loi = null; M.ok = true; M.chay = false; M.hong = 0; M.goi = true; L.ui.nguon('Bấm nút nguồn'); } }
      bo.den.forEach((d, i) => d.material.color.set(M.chay && !M.hong && M.loi && b.den === i && sin(T * 6) > -0.4 ? '#ff4338' : M.chay && M.ok && M.t < 2.4 && Math.floor(M.t * 1.7) === i ? '#ffd257' : '#3b444e'));
      if (!M.chay) return; if (M.ok) { X.mh.userData.ve(M.t < 2.6 ? ['Kiểm tra khi khởi động', ...POST.filter(([t]) => M.t > t * 0.75).map(([, x]) => x)] : ['Máy đã chạy', 'Sửa xong'], M.t < 2.6 ? 'chu' : 'win'); return; }
      if (b.bip && M.t - bip > 0.55) { bip = M.t; keu(); } if (M.t < bip) bip = 0;
      if (b.nong) { const n = min(105, 42 + M.t * 9); X.mh.userData.ve([b.man[0], b.man[1], `${b.man[2]} ${Math.round(n)} °C`]); if (n >= 105) { M.chay = false; X.mh.userData.ve([]); L.ui.nguon('Bấm nút nguồn'); L.say('CPU quá nóng, máy tự tắt để khỏi cháy.', 4200); } } else if (b.man && M.t > 0.8) X.mh.userData.ve(b.man);
    },
  };
}
