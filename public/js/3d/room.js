/* Phòng 3D bên trong từng toà nhà (/space). Vào toà nhà là đứng ngay trong phòng; mọi thứ bấm được là một món đồ:
     • đồ vật trên sàn  = phòng mô phỏng, hoạt động có thao tác
     • sách trên giá    = môn học / trang khác
     • tranh trên tường = bài đọc ngắn
     • bảng phấn        = câu hỏi ôn tập
   Mỗi món có một nút hoặc liên kết thật (DOM) nằm đúng chỗ, nên bàn phím, trình đọc màn hình và máy cảm ứng dùng được.
   Không ghi DOM trong vòng vẽ, chỉ ghi khi đổi góc nhìn (Safari trên iPhone sẽ bỏ cú chạm nếu DOM đổi liên tục). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Batch, canvasTex, glass, person, pick, reseed, rnd, rr, walkPose } from './kit.js?v=1';
import { VAT, THEO_SIM, THEO_HINH } from './do-vat.js?v=7';

const V3 = THREE.Vector3, P = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KIDS = ['preschool', 'primary'];
/** không khí của phòng: tường, sàn, hoạ tiết theo trường và loại toà nhà */
function theme(dom, id, accent) {
  const t = { wall: '#eef3f1', side: '#dfe9e6', trim: accent, floor: 'wood', mural: 'plain', bg: '#dfe9ee', lamp: '#fff6e0' };
  if (dom === 'preschool') Object.assign(t, { wall: '#d8f1ff', side: '#ffe9c9', floor: 'foam', mural: 'hills', bg: '#cfeaf7' });
  else if (dom === 'primary') Object.assign(t, { wall: '#fff3d9', side: '#d9f0e4', floor: 'wood', mural: 'kids', bg: '#e6f0e2' });
  if (/^lab|health|medical|clin|first-aid|gmp|gpp|science/.test(id)) Object.assign(t, { wall: '#eaf4f6', side: '#d6e8ec', floor: 'tile', mural: 'lab', bg: '#d8e6ea' });
  if (/garden/.test(id)) Object.assign(t, { wall: '#cfeefc', side: '#bfe5c4', floor: 'grass', mural: 'forest', bg: '#c7e6c0' });
  if (/library|museum|tradition|lecture|drama/.test(id)) Object.assign(t, { wall: '#efe3cf', side: '#e2d2b8', floor: 'wood', mural: 'panel', bg: '#e6dccb' });
  if (dom === 'it' && !/canteen|dorm|lecture|library/.test(id) || /sim-room|startup/.test(id)) Object.assign(t, { wall: '#1d2b4a', side: '#182440', floor: 'dark', mural: 'cyber', bg: '#111a2e', dark: true });
  if (/canteen|cafe|dorm/.test(id)) Object.assign(t, { wall: '#ffe9d6', side: '#f7dcc4', mural: 'plain', floor: 'tile', bg: '#f3e3d3' });
  if (/gym|bike/.test(id)) Object.assign(t, { floor: 'court', wall: '#e6eef6', side: '#d4e2ef' });
  return t;
}
const floorTex = (kind) => canvasTex(512, 512, (x) => {
  if (kind === 'wood') { for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { x.fillStyle = pick(['#d8ae7c', '#dfb788', '#d2a571', '#e3bf93']); x.fillRect(j * 256 + (i % 3) * 85, i * 64, 254, 62); } x.fillStyle = 'rgba(120,75,35,.22)'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 64 + 62, 512, 2); }
  else if (kind === 'foam') { const c = ['#ffd36b', '#8fd9c8', '#ff9fb2', '#9cc8ff']; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = c[i * 2 + j]; x.fillRect(i * 256, j * 256, 256, 256); x.fillStyle = 'rgba(255,255,255,.32)'; rr(x, i * 256 + 10, j * 256 + 10, 236, 236, 26); } }
  else if (kind === 'grass') { x.fillStyle = '#9bcf7b'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { x.fillStyle = pick(['#8cc56c', '#a8d98a', '#84bd66']); x.fillRect(rnd(512), rnd(512), 3, 10); } }
  else if (kind === 'dark') { x.fillStyle = '#223253'; x.fillRect(0, 0, 512, 512); x.strokeStyle = 'rgba(110,190,255,.28)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.strokeRect(-2, i * 128, 516, 128); x.strokeRect(i * 128, -2, 128, 516); } }
  else if (kind === 'court') { x.fillStyle = '#d99b62'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 16; i += 2) x.fillRect(i * 32, 0, 32, 512); }
  else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = pick(['#f1f4f3', '#e9eeed', '#f6f8f7']); x.fillRect(i * 128, j * 128, 126, 126); x.fillStyle = '#cfd9d8'; x.fillRect(i * 128 + 126, j * 128, 2, 128); x.fillRect(i * 128, j * 128 + 126, 128, 2); }
});
function wallTex(t, w, h) {
  const k = 150, W = Math.min(2400, Math.round(w * k)), H = Math.round(h * k * W / (w * k));
  return canvasTex(W, H, (x) => {
    const u = W / w; x.fillStyle = t.wall; x.fillRect(0, 0, W, H);
    if (t.mural === 'hills' || t.mural === 'forest') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.mural === 'forest' ? '#a9dcf5' : '#a8dcff'); g.addColorStop(1, '#eefaff'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (t.mural === 'hills') ['#ff8f9c', '#ffc466', '#fff08a', '#a5e39a', '#8ec9ff', '#c5a8ff'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = .12 * u; x.beginPath(); x.arc(W * .5, H * .98, (2.6 - i * .12) * u, P, 0); x.stroke(); });
      for (let i = 0; i < 7; i++) { const cx = W * (i + .4) / 7, cy = H * (.12 + (i % 3) * .1); x.fillStyle = 'rgba(255,255,255,.9)'; for (const [a, b, r] of [[0, 0, .2], [.2, .05, .16], [-.2, .06, .15], [.06, -.09, .15]]) { x.beginPath(); x.arc(cx + a * u, cy + b * u, r * u, 0, 7); x.fill(); } }
      [['#b7e3a1', .62], ['#93d183', .74], ['#74c06b', .87]].forEach(([c, y], n) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 40; i++) x.lineTo(W * i / 40, H * y + Math.sin(i * (.5 + n * .22) + n * 2) * .17 * u); x.lineTo(W, H); x.fill(); });
      if (t.mural === 'forest') for (let i = 0; i < 26; i++) { const cx = W * rnd(), s = rnd(.5, 1.05) * u, by = H * rnd(.8, 1); x.fillStyle = '#7a5a3c'; x.fillRect(cx - s * .05, by - s * .6, s * .1, s * .6); x.fillStyle = pick(['#5aa85a', '#6fbb67', '#4a9a52']); x.beginPath(); x.arc(cx, by - s * .9, s * .42, 0, 7); x.arc(cx - s * .25, by - s * .66, s * .28, 0, 7); x.arc(cx + s * .25, by - s * .66, s * .28, 0, 7); x.fill(); }
    } else if (t.mural === 'cyber') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16223d'); g.addColorStop(1, '#263a63'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineWidth = .014 * u;
      for (let i = 0; i < 46; i++) { let a = rnd() * W, b = rnd() * H; x.strokeStyle = pick(['rgba(76,201,255,.35)', 'rgba(140,120,255,.35)', 'rgba(80,255,200,.22)']); x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 3; j++) { j % 2 ? (b += rnd(-.6, .6) * u) : (a += rnd(-1.2, 1.2) * u); x.lineTo(a, b); } x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(a, b, .03 * u, 0, 7); x.fill(); }
    } else if (t.mural === 'panel') { x.fillStyle = '#c79f6d'; x.fillRect(0, H * .68, W, H); x.fillStyle = '#d8b384'; const n = Math.round(w / .8); for (let i = 0; i < n; i++) rr(x, W * i / n + .06 * u, H * .73, W / n - .12 * u, H * .22, .04 * u); x.fillStyle = '#a97f4f'; x.fillRect(0, H * .67, W, .06 * u); }
    else {
      if (t.mural === 'kids') { for (let i = 0; i < w * 5; i++) { x.fillStyle = pick(['rgba(255,143,120,.3)', 'rgba(255,196,80,.35)', 'rgba(110,200,170,.3)', 'rgba(120,170,255,.28)']); x.beginPath(); x.arc(rnd() * W, rnd() * H * .7, rnd(.03, .09) * u, 0, 7); x.fill(); } }
      if (t.mural === 'lab') { x.strokeStyle = 'rgba(60,150,170,.17)'; x.lineWidth = .02 * u; for (let i = 0; i < w * 1.4; i++) { const cx = rnd() * W, cy = rnd() * H * .7, r = rnd(.1, .24) * u; x.beginPath(); for (let j = 0; j < 7; j++) x.lineTo(cx + Math.cos(j * P / 3) * r, cy + Math.sin(j * P / 3) * r); x.stroke(); } }
      x.fillStyle = t.side; x.fillRect(0, H * .7, W, H); x.fillStyle = t.trim; x.globalAlpha = .75; x.fillRect(0, H * .69, W, .05 * u); x.globalAlpha = 1;
    }
  });
}
const mix = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(k < 0 ? '#0b1626' : '#ffffff'), Math.abs(k)).getHexString();
const HUES = ['#3b82f6', '#ef6a5b', '#22a884', '#f0a030', '#8b5cf6', '#e05a9b', '#16a3b8', '#6aa83a', '#d9603b', '#4f6fd6'];
function lines(x, txt, max, n) { const o = ['']; for (const w of txt.split(' ')) { const t = (o[o.length - 1] + ' ' + w).trim(); if (x.measureText(t).width > max && o[o.length - 1]) o.push(w); else o[o.length - 1] = t; } if (o.length > n) { o.length = n; o[n - 1] = o[n - 1].replace(/\s*\S*$/, '') + '…'; } return o; }
/** bìa sách / tranh: một biểu tượng lớn, một tên ngắn */
const cover = (it, c, w, h, frame) => canvasTex(w, h, (x) => {
  const g = x.createLinearGradient(0, 0, w * .6, h); g.addColorStop(0, mix(c, .16)); g.addColorStop(1, mix(c, -.18)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.arc(w * .82, h * .16, w * .44, 0, 7); x.fill(); x.beginPath(); x.arc(w * .1, h * .72, w * .3, 0, 7); x.fill();
  if (!frame) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, w * .07, h); }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${w * .44}px TiziaIcon, sans-serif`; x.fillText(it.ic, w * .52, h * .36);
  const s = w * (frame ? .125 : .135); x.font = `800 ${s}px "Be Vietnam Pro","Segoe UI",system-ui,sans-serif`; const L = lines(x, it.short, w * .82, 3); L.forEach((l, i) => x.fillText(l, w * .52, h * .8 + (i - (L.length - 1) / 2) * s * 1.18));
});
const short = (n) => n.replace(/^[^\p{L}\p{N}]+/u, '').split(/\s+[—–:·|]\s+|\s*[(:]/)[0].replace(/\s+/g, ' ').trim();

export async function mountRoom({ host, dom, id, accent, items, onReady }) {
  await Promise.all([document.fonts.load('40px TiziaIcon', '🧪'), document.fonts.ready]).catch(() => {});
  const cv = document.createElement('canvas'); let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  reseed(11 + id.length * 97); const kids = KIDS.includes(dom), th = theme(dom, id, accent), S = new THREE.Scene(); S.background = new THREE.Color(th.bg);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = th.dark ? 1.1 : 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const pg = new THREE.PMREMGenerator(R); S.environment = pg.fromScene(new RoomEnvironment(), .04).texture; pg.dispose();
  cv.className = 'r3-cv'; host.append(cv); const layer = document.createElement('div'); layer.className = 'r3-lop'; host.append(layer);

  /* ---------- chia chỗ: sàn / giá / tường ---------- */
  const floor = [], books = [], pics = []; let board = null;
  for (const it of items) { it.short = short(it.short || it.name); it.vat = it.sim ? (THEO_SIM[it.sim] || 'may_tinh') : it.board ? 'hop_thu' : it.soTay ? 'sach' : it.quiz ? null : THEO_HINH[it.ic]; }
  // tên rút gọn bị trùng thì lấy phần nói rõ hơn ở sau dấu ngăn
  const dem = {}; items.forEach((it) => { dem[it.short] = (dem[it.short] || 0) + 1; });
  for (const it of items) if (dem[it.short] > 1) { const p = it.name.split(/\s+[—–:·|]\s+|:\s+|\s*\(/).map((q) => q.replace(/\)$/, '').trim()).filter(Boolean); if (p[1]) it.short = p[1].length < 9 ? `${p[0]}: ${p[1]}` : p[1].length > 26 ? short(p[1].split(/[,;+]/)[0]) : p[1]; }
  const used = new Set(), khac = { dia_cau: 'he_mat_troi', bien_bao: 'o_to', tablet: 'the_bai', hoa_chat: 'ba_the', ma_lenh: 'ro_bot', may_tinh: 'tablet', nguyen_tu: 'phan_tu', khoi_chu: 'sach', cup: 'la_co', vien_thuoc: 'coi_chay', khang_sinh_do: 'kinh_hien_vi', kinh_hien_vi: 'adn', bong_den: 'lang_kinh', tu_thuoc: 'cap_phat', micro: 'tai_nghe' };
  for (const it of items) if (it.sim || it.board || it.act || it.soTay) { floor.push(it); it.vat ||= 'tablet'; if (used.has(it.vat) && khac[it.vat] && !used.has(khac[it.vat])) it.vat = khac[it.vat]; used.add(it.vat); }
  for (const it of items) {
    if (it.quiz) { board = it; continue; } if (floor.includes(it)) continue;
    if (it.vat && !used.has(it.vat) && floor.length < 9 && !(it.mon && items.filter((q) => q.mon).length > 5)) { used.add(it.vat); floor.push(it); } else (it.href ? books : pics).push(it);
  }
  if (books.length < 3) pics.unshift(...books.splice(0));
  const nR = floor.length > 5 ? 2 : 1, perRow = Math.ceil(floor.length / nR), bookCols = books.length > 5 ? Math.ceil(books.length / 2) : books.length, picCols = pics.length > 3 ? Math.ceil(pics.length / 2) : pics.length;
  const shelfW = books.length ? bookCols * .74 + .2 : 0, picW = picCols * 1.02, brdW = board ? 1.9 : 0;
  const W = Math.max(floor.length > 3 ? 9.6 : 8.2, shelfW + picW + brdW + 1.8, perRow * 1.95 + 1.3), WH = 3.35, zB = -2.7, zS = books.length ? 1 : .55, zF = nR > 1 ? 3 : 1.75 + zS;

  /* ---------- vỏ phòng ---------- */
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .55, ...o });
  const plane = (w, h, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; S.add(m); return m; };
  const ft = floorTex(th.floor); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set((W + 8) / 2.4, (zF - zB + 4) / 2.4);
  plane(W + 8, zF - zB + 4, std({ map: ft, roughness: th.floor === 'grass' ? 1 : .45 }), 0, 0, (zF + zB + 4) / 2, -P / 2);
  plane(W + .02, WH, std({ map: wallTex(th, W, WH) }), 0, WH / 2, zB);
  const shell = new Batch(), deco = new Batch();
  for (const s of [-1, 1]) {
    shell.box(.12, WH, zF - zB + .3, th.side, s * (W / 2 + .06), 0, (zF + zB) / 2); shell.box(.03, .12, zF - zB, mix(th.trim, -.1), s * (W / 2 - .015), 0, (zF + zB) / 2);
    for (const z of [zB + 1.3, zB + 3.4]) { shell.box(.05, 1.6, 1.5, '#ffffff', s * (W / 2 - .02), 1.05, z, { r: .02 }); for (const k of [-.36, .36]) shell.box(.052, 1.46, .66, th.dark ? '#5fa8ff' : '#cdeefb', s * (W / 2 - .024), 1.12, z + k, { m: 'glow' }); shell.box(.2, .05, 1.6, '#ffffff', s * (W / 2 - .1), 1.02, z, { r: .015 }); }
  }
  shell.box(W, .12, .03, mix(th.trim, -.1), 0, 0, zB + .015); shell.box(W + .24, .1, .16, mix(th.trim, -.05), 0, WH, zB + .02, { m: 'gloss' });
  for (const s of [-1, 1]) shell.box(.16, .1, zF - zB + .3, mix(th.trim, -.05), s * (W / 2 + .06), WH, (zF + zB) / 2, { m: 'gloss' });
  // đèn thả và dây cờ trang trí
  const nl = Math.max(3, Math.round(W / 3)); for (let i = 0; i < nl; i++) { const x = (i - (nl - 1) / 2) * W / nl; shell.cyl(.008, .008, .5, '#8a97a3', x, WH - .42, zB + 1.1, { n: 6 }); if (kids) shell.ball(.15, HUES[i % 6], x, WH - .5, zB + 1.1, { m: 'gloss' }); else shell.cyl(.06, .2, .16, mix(accent, -.05), x, WH - .56, zB + 1.1, { m: 'gloss' }); shell.ball(.07, th.lamp, x, WH - (kids ? .64 : .57), zB + 1.1, { m: 'glow' }); }
  if (kids) for (let i = 0; i < W * 2.4; i++) { const u = i / (W * 2.4), y = WH - .2 - Math.abs(Math.sin(u * P * 4)) * .22; shell.geo(new THREE.ConeGeometry(.09, .19, 3), HUES[i % 7], -W / 2 + u * W + .2, y - .08, zB + .1, { rx: P, s: [1, 1, .15] }); }
  const pot = (x, z, k) => { deco.cyl(.2 * k, .15 * k, .36 * k, '#ffffff', x, 0, z, { m: 'gloss' }); for (let i = 0; i < 14; i++) { const a = i * 2.4, t = .3 + (i % 5) * .17, l = .75 * k; deco.geo(new THREE.SphereGeometry(.5, 7, 5), pick(['#3f9b4f', '#57b765', '#2f8744']), x + Math.sin(a) * Math.sin(t) * l * .5, .4 * k + Math.cos(t) * l * .62, z + Math.cos(a) * Math.sin(t) * l * .5, { s: [.13 * k, l * .9, .05 * k], rx: Math.cos(a) * t, rz: -Math.sin(a) * t }); } };
  // giá sách trang trí ở hai góc phòng đọc, văn phòng; phòng khác đặt chậu cây
  const free = (W - (shelfW + picW + brdW + .6)) / 2, gia = /library|lecture|admin|hall|museum|tradition|drama|english|exam|test|theory|film|youth/.test(id) && free > 1.5;
  for (const s of [-1, 1]) {
    if (!gia) { pot(s * (W / 2 - .45), zB + .5, 1.15); continue; }
    const w = Math.min(1.7, free - .3), x = s * (W / 2 - w / 2 - .12), c = th.dark ? '#3b4c74' : '#b98a55'; deco.box(w, 2.3, .05, mix(c, -.25), x, 0, zB + .05); for (const k of [-1, 1]) deco.box(.06, 2.3, .34, c, x + k * w / 2, 0, zB + .19, { r: .015 }); deco.box(w + .1, .06, .37, c, x, 2.3, zB + .19, { r: .015 });
    for (let j = 0; j < 5; j++) { deco.box(w, .04, .32, c, x, .08 + j * .45, zB + .19); let u = -w / 2 + .07; while (u < w / 2 - .1) { const t = rnd(.035, .07); if (rnd() < .1) u += .12; else deco.box(t, rnd(.24, .37), .2, pick(HUES), x + u + t / 2, .12 + j * .45, zB + .2, { r: .006 }); u += t + .006; } }
    pot(s * (W / 2 - w - .5), zB + .45, .8);
  }
  shell.into(S, false); deco.into(S);
  // thảm
  const rug = canvasTex(512, 256, (x) => { x.fillStyle = mix(accent, .55); rr(x, 0, 0, 512, 256, 80); x.fillStyle = mix(accent, .75); rr(x, 14, 14, 484, 228, 70); x.strokeStyle = mix(accent, .3); x.lineWidth = 5; x.beginPath(); x.roundRect(28, 28, 456, 200, 58); x.stroke(); });
  if (th.floor !== 'foam' && th.floor !== 'grass') plane(W * .82, zF - zB - 1.5, std({ map: rug, transparent: true, roughness: .95, opacity: th.dark ? .35 : .9 }), 0, .006, (zF + zB) / 2 + .35, -P / 2);

  /* ---------- ánh sáng ---------- */
  const sun = new THREE.DirectionalLight(th.dark ? '#cfe0ff' : '#fff0d6', th.dark ? 1.5 : 2.1); sun.position.set(-4.5, 8.5, 7); sun.target.position.set(0, 0, -.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -W / 2 - 1, right: W / 2 + 1, top: 6, bottom: -5, near: 1, far: 24 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; S.add(sun, sun.target, new THREE.HemisphereLight('#f2f8ff', '#d8c6a8', th.dark ? .5 : .62));

  /* ---------- các món đồ ---------- */
  const obs = [], ticks = [];
  const reg = (it, g, box, label) => { const o = { it, g, box, k: 1, base: g.position.clone(), label }; obs.push(o); return o; };
  const colOf = (i) => HUES[(i * 3 + id.length) % HUES.length];
  floor.forEach((it, i) => {
    const row = nR > 1 && i >= Math.ceil(floor.length / 2) ? 0 : 1, a = nR > 1 ? (row ? i : i - Math.ceil(floor.length / 2)) : i, n = nR > 1 ? (row ? Math.ceil(floor.length / 2) : Math.floor(floor.length / 2)) : floor.length;
    const step = Math.min(2.5, (W - 1.7) / Math.max(1, n)), g = new THREE.Group(); g.position.set((a - (n - 1) / 2) * step + (nR > 1 && n === Math.ceil(floor.length / 2) && floor.length % 2 === 0 ? (row ? -step / 4 : step / 4) : 0), 0, nR > 1 ? (row ? 1.65 : -.75) : zS);
    const b = new Batch(), c = it.sim ? accent : mix(colOf(i), .1), k = n <= 4 ? 1.22 : 1.06; b.cyl(.8, .86, .07, '#ffffff', 0, 0, 0, { n: 40, m: 'gloss' }); b.cyl(.74, .74, .012, mix(c, .55), 0, .068, 0, { n: 40 }); b.geo(new THREE.TorusGeometry(.8, .018, 8, 48), c, 0, .07, 0, { rx: P / 2, m: 'glow' }); b.into(g);
    const inner = new THREE.Group(), ib = new Batch(); inner.position.y = .08; inner.scale.setScalar(k); g.add(inner); inner.userData.redraw = () => { dirty = 3; };
    const tk = VAT[it.vat](ib, inner, { ac: accent, img: it.sim ? `/sim-thumb/${it.sim}.jpg` : null }); ib.into(inner); if (tk) ticks.push([tk, i * 1.3]);
    inner.rotation.y = -g.position.x * .035; S.add(g); reg(it, g, [1.7, 1.75 * k, 0], true);
  });
  let cx = -(shelfW + picW + brdW + (books.length && pics.length ? .3 : 0) + (board && (books.length || pics.length) ? .3 : 0)) / 2;
  if (books.length) {
    const rows = books.length > 5 ? 2 : 1, h0 = rows > 1 ? .75 : 1.15, rh = 1.0, b = new Batch(), wood = th.dark ? '#3b4c74' : '#c79660', x0 = cx + shelfW / 2, H = h0 + rows * rh + .1;
    b.box(shelfW, H, .05, mix(wood, .35), x0, 0, zB + .06); b.box(shelfW, h0 - .05, .34, wood, x0, 0, zB + .2, { r: .02 }); for (const s of [-1, 1]) b.box(.07, H, .36, wood, x0 + s * shelfW / 2, 0, zB + .2, { r: .02 }); b.box(shelfW + .1, .07, .38, wood, x0, H, zB + .2, { r: .02 });
    for (let r = 0; r < rows; r++) { b.box(shelfW, .05, .34, wood, x0, h0 + r * rh, zB + .2); b.box(shelfW - .1, .02, .02, '#fff3cf', x0, h0 + (r + 1) * rh - .03, zB + .3, { m: 'glow' }); }
    const dr = Math.max(2, Math.round(shelfW / 1)); for (let i = 0; i < dr; i++) { b.box(shelfW / dr - .06, h0 - .22, .02, mix(wood, .18), x0 - shelfW / 2 + shelfW * (i + .5) / dr, .08, zB + .375, { r: .008 }); b.ball(.022, '#f4e6c8', x0 - shelfW / 2 + shelfW * (i + .5) / dr, h0 * .62, zB + .4, { m: 'gloss' }); }
    b.into(S);
    books.forEach((it, i) => { const r = rows > 1 ? (i < bookCols ? 1 : 0) : 0, a = rows > 1 ? i % bookCols : i, n = rows > 1 && r === 0 ? books.length - bookCols : bookCols, g = new THREE.Group(), c = colOf(i); g.position.set(x0 + (a - (n - 1) / 2) * .74, h0 + r * rh + .05, zB + .27);
      new Batch().box(.62, .84, .07, mix(c, -.12), 0, 0, 0, { r: .012 }).box(.59, .81, .055, '#ffffff', .022, .014, 0).into(g); const f = new THREE.Mesh(new THREE.PlaneGeometry(.62, .84), new THREE.MeshStandardMaterial({ map: cover(it, c, 248, 336), roughness: .5, envMapIntensity: .5 })); f.position.set(0, .42, .0362); g.add(f); g.rotation.x = -.09; S.add(g); reg(it, g, [.66, .88, 0]); });
    cx += shelfW + .3;
  }
  if (board) {
    const g = new THREE.Group(), b = new Batch(); g.position.set(cx + brdW / 2, 1.15, zB + .06); b.box(1.86, 1.3, .05, '#c79660', 0, 0, 0, { r: .02 }); b.box(1.86, .05, .14, '#c79660', 0, -.03, .06, { r: .015 }); b.box(.12, .025, .03, '#ffffff', -.4, .02, .09); b.box(.1, .025, .03, '#ffd36b', -.24, .02, .09); b.box(.2, .06, .07, '#5b7bd6', .5, .02, .09, { r: .01 }); b.into(g);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.16), new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .3, map: canvasTex(516, 348, (x) => { x.fillStyle = '#23594a'; x.fillRect(0, 0, 516, 348); for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 26; x.beginPath(); x.moveTo(rnd(516), rnd(348)); x.lineTo(rnd(516), rnd(348)); x.stroke(); } x.fillStyle = x.strokeStyle = '#f5fff9'; x.textAlign = 'center'; x.font = '800 76px "Be Vietnam Pro",system-ui,sans-serif'; x.fillText('Ôn tập', 258, 118); x.lineWidth = 7; x.lineCap = 'round'; [0, 1, 2].forEach((i) => { x.beginPath(); x.arc(136 + i * 122, 226, 40, 0, 7); x.stroke(); }); x.strokeStyle = '#ffd36b'; x.lineWidth = 11; x.beginPath(); x.moveTo(236, 226); x.lineTo(254, 246); x.lineTo(286, 200); x.stroke(); x.font = '800 50px system-ui'; x.fillText('A', 136, 244); x.fillText('C', 380, 244); }) })); f.position.set(0, .66, .027); g.add(f); S.add(g); reg(board, g, [1.9, 1.34, 0]); cx += brdW + .3;
  }
  pics.forEach((it, i) => {
    const rows = pics.length > 3 ? 2 : 1, r = rows > 1 ? (i < picCols ? 1 : 0) : 0, a = rows > 1 ? i % picCols : i, n = rows > 1 && r === 0 ? pics.length - picCols : picCols, g = new THREE.Group(), c = colOf(i + 4), fr = th.dark ? '#5a76b8' : kids ? HUES[(i + 2) % 8] : '#ffffff';
    g.position.set(cx + picW / 2 + (a - (n - 1) / 2) * 1.02, rows > 1 ? .98 + r * 1.12 : 1.4, zB + .05); new Batch().box(.88, 1.02, .06, fr, 0, 0, 0, { r: .024, m: 'gloss' }).into(g);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.78, .92), new THREE.MeshStandardMaterial({ map: cover(it, c, 256, 302, true), roughness: .45, envMapIntensity: .4 })); f.position.set(0, .51, .0315); g.add(f); S.add(g); reg(it, g, [.9, 1.04, 0]);
  });

  /* ---------- người ---------- */
  const uni = { preschool: ['#ffd36b', '#4f8fe0'], primary: ['#ffffff', '#2b4a8a'], secondary: ['#ffffff', '#26406e'], highschool: ['#ffffff', '#1f3558'], pharmacy: ['#ffffff', '#3a5a7a'], medicine: ['#ffffff', '#4a8f9e'], safety: ['#f08a24', '#2b3a4d'] }[dom] || ['#ff9d6b', '#3b4a6b'];
  const folk = [0, 1].map((i) => { const p = person({ coat: i && dom !== 'pharmacy' && dom !== 'medicine' ? (kids ? '#ff9fb2' : '#8fd3c5') : uni[0], leg: uni[1], hair: i ? '#3a2418' : '#1e1512', long: !!i, doctor: (dom === 'pharmacy' || dom === 'medicine') && !i, k: dom === 'preschool' ? .62 : dom === 'primary' ? .74 : .96 }); S.add(p); p.traverse((m) => { if (m.isMesh) m.castShadow = false; }); return p; });
  const walkZ = nR > 1 ? .45 : -.95;

  /* ---------- ống kính: thấy trọn phòng trên màn ngang; màn dọc thì kéo ngang ---------- */
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 60), tilt = nR > 1 ? .37 : books.length ? .4 : .3; let vw = 0, vh = 0, dist = 10, panX = 0, maxPan = 0, dirty = 3, focus = null, z0 = 0, ly = 1.42;
  const look = new V3(), pos = new V3();
  function aim(x, zoom) {
    look.set(x, ly, -.6); pos.set(x * .86, look.y + Math.sin(tilt) * dist, look.z + Math.cos(tilt) * dist);
    if (focus) { const t = new V3(focus.base.x, focus.g.position.y + focus.box[1] * .5, focus.base.z), q = new V3(t.x, t.y + .7, t.z + 3.8), e = zoom * zoom * (3 - 2 * zoom); look.lerp(t, e); pos.lerp(q, e); }
    cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld();
  }
  const pr = new V3();
  const px = (x, y, z) => { pr.set(x, y, z).project(cam); return [(pr.x + 1) / 2 * vw, (1 - pr.y) / 2 * vh]; };
  function place() {
    for (const o of obs) {
      const [w, h] = o.box, p = o.base, z = p.z + (o.label ? .3 : .05), a = px(p.x - w / 2, p.y + h, z), c = px(p.x + w / 2, p.y + h, z), d = px(p.x, p.y - (o.label ? .02 : 0), o.label ? p.z + .8 : z);
      const L = (a[0]), wd = c[0] - a[0], T = a[1], hd = d[1] - a[1]; o.el.style.cssText = `transform:translate(${L.toFixed(1)}px,${T.toFixed(1)}px);width:${wd.toFixed(1)}px;height:${hd.toFixed(1)}px`;
    }
  }
  function fit() {
    const r = host.getBoundingClientRect(); if (!r.width || (r.width === vw && r.height === vh)) return; vw = r.width; vh = r.height;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (vw * vh)))); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.fov = 30; cam.updateProjectionMatrix();
    // tìm khoảng cách và độ cao nhìn sao cho mép trên tường và nhãn hàng đầu đều nằm trong khung
    const t = Math.tan(cam.fov * P / 360), zL = (nR > 1 ? 1.65 : zS) + .82, bot = 1 - 62 / vh, half = Math.max(...obs.filter((o) => o.label).map((o) => Math.abs(o.base.x) + .95), 3);
    const span = () => { aim(0, 0); pr.set(0, WH + .1, zB).project(cam); const a = pr.y; pr.set(0, 0, zL).project(cam); return [a, pr.y]; };
    const level = () => { let q; for (let i = 0; i < 8; i++) { q = span(); ly += ((q[0] + q[1]) / 2 - (1 - bot) / 2) * t * dist; } return q; };
    for (let i = 0; i < 8; i++) { const [a, c] = level(); dist *= (a - c) / 2 / ((1 + bot) / 2); }
    const dH = dist, needW = Math.max(half / (t * cam.aspect) + zL + .6, (W / 2 - .3) / (t * cam.aspect) + zB + .6); dist = clamp(needW, dH, dH * 1.22); level();
    const seen = t * cam.aspect * dist * 2; maxPan = Math.max(0, needW > dist + .05 ? (W - seen) / 2 + .9 : 0); panX = clamp(panX, -maxPan, maxPan); host.classList.toggle('r3-keo', maxPan > .3); aim(panX, 0); place(); dirty = 3;
  }

  /* ---------- nút bấm thật ---------- */
  let hot = null; const mouse = matchMedia('(hover: hover)').matches;
  const open = (o, e) => {
    if (o.it.href && (e.metaKey || e.ctrlKey || e.shiftKey || e.button)) return; e.preventDefault(); if (moved || focus) return;
    focus = o; z0 = performance.now(); layer.classList.add('r3-an'); setTimeout(() => { if (o.it.href) location.href = o.it.href; else o.it.open(); }, 430);
  };
  obs.forEach((o) => {
    const el = document.createElement(o.it.href ? 'a' : 'button'); if (o.it.href) el.href = o.it.href; else el.type = 'button'; el.className = 'r3-nut' + (o.label ? ' r3-co-ten' : ''); el.setAttribute('aria-label', o.it.name); el.draggable = false;
    if (o.label) { const s = document.createElement('span'); s.textContent = o.it.short; el.append(s); }
    el.addEventListener('click', (e) => open(o, e)); if (mouse) { el.title = o.it.name; el.addEventListener('mouseenter', () => { hot = o; }); el.addEventListener('mouseleave', () => { if (hot === o) hot = null; }); }
    el.addEventListener('focus', () => { hot = o; if (maxPan > .3 && el.matches(':focus-visible')) { panX = clamp(o.base.x, -maxPan, maxPan); aim(panX, 0); place(); } }); el.addEventListener('blur', () => { if (hot === o) hot = null; }); o.el = el;
  });
  [...obs].sort((a, b) => a.base.z - b.base.z).forEach((o) => layer.append(o.el));

  /* kéo ngang khi phòng rộng hơn màn hình */
  let sx = null, sp = 0, moved = false, vel = 0;
  host.addEventListener('pointerdown', (e) => { sx = e.clientX; sp = panX; moved = false; vel = 0; });
  addEventListener('pointermove', (e) => { if (sx === null || maxPan <= .05) return; const d = e.clientX - sx; if (Math.abs(d) > 8) moved = true; if (moved) { const q = clamp(sp - d * (2 * Math.tan(cam.fov * P / 360) * cam.aspect * dist) / vw, -maxPan, maxPan); vel = q - panX; panX = q; aim(panX, 0); place(); dirty = 3; } });
  const up = () => { sx = null; setTimeout(() => { moved = false; }, 30); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  host.addEventListener('wheel', (e) => { if (maxPan > .05 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); panX = clamp(panX + e.deltaX * .01, -maxPan, maxPan); aim(panX, 0); place(); dirty = 3; } }, { passive: false });

  /* ---------- vòng vẽ ---------- */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = 0, alive = true, first = true;
  function tick(ms) {
    if (!alive) return; requestAnimationFrame(tick); if (document.hidden || !cv.isConnected) return; if (!focus && !dirty && !hot && (still || ms - last < 30)) return;
    const dt = Math.min(.06, (ms - last) / 1000 || .016), T = ms / 1000; last = ms; if (dirty) dirty--;
    if (!still) ticks.forEach(([f, o]) => f(T + o));
    folk.forEach((p, i) => { const L = W / 2 - 1, per = L * 4 / .75, u = ((T + i * per * .42) % per) / per, go = u < .5 ? -L + u * 4 * L : L - (u - .5) * 4 * L; p.position.set(still ? (i ? L : -L) * .9 : go, 0, walkZ + i * .22); p.rotation.y = still ? 0 : (u < .5 ? 1 : -1) * P / 2; walkPose(p, T * 5.4 + i, still ? 0 : .8); });
    for (const o of obs) { const to = o === hot || o === focus ? 1 : 0; o.h = (o.h || 0) + (to - (o.h || 0)) * Math.min(1, dt * 12); if (o.label) o.g.children[o.g.children.length - 1].scale.setScalar((o.s0 ||= o.g.children[o.g.children.length - 1].scale.x) * (1 + o.h * .09)); else { o.g.position.z = o.base.z + o.h * .16; o.g.scale.setScalar(1 + o.h * .05); } }
    if (focus) aim(panX, clamp((performance.now() - z0) / 520, 0, 1));
    R.render(S, cam); if (first) { first = false; host.classList.add('r3-ready'); onReady?.(); }
  }
  new ResizeObserver(fit).observe(host); fit(); R.compile(S, cam); R.shadowMap.needsUpdate = true;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { R.shadowMap.needsUpdate = true; dirty = 3; });
  addEventListener('pageshow', (e) => { if (e.persisted) back(); });
  function back() { focus = null; hot = null; layer.classList.remove('r3-an'); aim(panX, 0); place(); dirty = 3; }
  requestAnimationFrame(tick); window.__room = { S, R, obs, W, floor, books, pics };
  return { back, stop() { alive = false; R.dispose(); R.forceContextLoss(); cv.remove(); layer.remove(); } };
}
