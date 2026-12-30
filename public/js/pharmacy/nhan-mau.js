// Nhãn vẽ riêng cho từng sản phẩm theo ảnh mẫu giảng viên gửi (25/12/2026): Augmentin 500mg/62,5mg, Hapacol 150, Acemuc 200mg.
// Mỗi mẫu có đủ mặt hộp (trước, sau, hai mặt bên, nắp, đáy) và hai mặt gói.
// Số đăng ký, số lô, ngày sản xuất, hạn dùng, quy cách, mã vạch LUÔN lấy từ danh mục thuốc, không chép từ ảnh mẫu.
// Toạ độ vẽ: chiều cao mặt = 1000, chiều rộng = 1000 × tỷ lệ mặt. Khối chữ dài tự co cỡ và xuống dòng nên không tràn mép.

const F = 'Inter, "Helvetica Neue", Arial, sans-serif';

// ── chữ ──────────────────────────────────────────────────────────────────────
const phong = (s, dam = 400, nghieng = false) => `${nghieng ? 'italic ' : ''}${dam} ${s}px ${F}`;
/** Một dòng chữ, tự co cho vừa bề rộng. Trả về bề rộng thật. */
function chu(c, t, x, y, s, { dam = 400, mau, rong = 1e9, can = 'left', nghieng = false, vien = null, dayVien = 0 } = {}) {
  do { c.font = phong(s, dam, nghieng); if (c.measureText(t).width <= rong) break; s -= 0.5; } while (s > 6);
  c.textAlign = can; if (vien) { c.strokeStyle = vien; c.lineWidth = dayVien; c.lineJoin = 'round'; c.strokeText(t, x, y); }
  if (mau) c.fillStyle = mau; c.fillText(t, x, y); const w = c.measureText(t).width; c.textAlign = 'left'; return w;
}
/** Khối nhiều đoạn trong ô (x, y, w, h). Đoạn = {t: [[chữ, đậm?, màu?]…] | chuỗi, sau, can, ty}. Cỡ chữ giảm dần tới khi vừa ô. Trả về y cuối. */
function khoi(c, doan, x, y, w, h, s, { mau = '#111', gian = 1.28 } = {}) {
  const chay = (co, ve) => {
    let yy = y;
    for (const d of doan) {
      if (!d) continue; const k = co * (d.ty || 1), manh = typeof d.t === 'string' ? [[d.t, d.dam]] : d.t, tu = [];
      manh.forEach(([t, dam, m]) => String(t).split(/[ \n]+/).filter(Boolean).forEach((z) => tu.push([z, dam ? 700 : 400, m || d.mau || mau])));
      c.font = phong(k); const cach = c.measureText(' ').width; let dong = [], dai = 0;
      const xa = () => { let xx = d.can === 'center' ? x + (w - dai) / 2 : x; yy += k * gian; if (ve) for (const [z, dam, m, r] of dong) { c.font = phong(k, dam); c.fillStyle = m; c.fillText(z, xx, yy - k * 0.24); xx += r + cach; } dong = []; dai = 0; };
      for (const [z, dam, m] of tu) { c.font = phong(k, dam); const r = c.measureText(z).width; if (dong.length && dai + cach + r > w) xa(); dai += (dong.length ? cach : 0) + r; dong.push([z, dam, m, r]); }
      if (dong.length) xa(); yy += (d.sau ?? 0.35) * co;
    }
    return yy;
  };
  c.textAlign = 'left'; while (s > 7 && chay(s, false) > y + h) s -= 0.5; return chay(s, true);
}
const da = (c, pts, mau) => { c.fillStyle = mau; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); };
const o = (c, x, y, w, h, mau, r = 0) => { c.fillStyle = mau; c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
const ke = (c, x0, y0, x1, y1, mau, day = 2, dut = []) => { c.save(); c.setLineDash(dut); c.strokeStyle = mau; c.lineWidth = day; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); };
const doc = (c, y0, y1, ...m) => { const g = c.createLinearGradient(0, y0, 0, y1); m.forEach((x, i) => g.addColorStop(i / (m.length - 1), x)); return g; };

// ── mã vạch và mã QR ─────────────────────────────────────────────────────────
const EAN_A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], EAN_L = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
/** Mã EAN-13 vẽ đúng quy tắc vạch, kèm dãy số bên dưới. */
export function veMaVach(c, ma, x, y, w, h, mau = '#111') {
  ma = String(ma || '').replace(/\D/g, ''); if (ma.length !== 13) return false;
  const nb = (z) => [...z].map((k) => (k === '1' ? '0' : '1')).join(''); let b = '101';
  for (let i = 1; i < 7; i++) b += EAN_L[+ma[0]][i - 1] === 'L' ? EAN_A[+ma[i]] : [...nb(EAN_A[+ma[i]])].reverse().join('');
  b += '01010'; for (let i = 7; i < 13; i++) b += nb(EAN_A[+ma[i]]); b += '101';
  const u = w / 95, s = w * 0.105, cao = h - s * 1.05; c.fillStyle = mau; [...b].forEach((z, i) => { if (z === '1') c.fillRect(x + i * u, y, u, cao); });
  chu(c, `${ma[0]} ${ma.slice(1, 7)} ${ma.slice(7)}`, x + w / 2, y + h, s, { mau, can: 'center', rong: w, dam: 500 }); return true;
}
const QR_V = [0, [19, 7], [34, 10], [55, 15], [80, 20], [108, 26]];   // mức sửa lỗi L, một khối: [byte dữ liệu, byte sửa lỗi]
/** Ma trận QR (kiểu byte, mức L, phiên bản 1–5). Chuỗi dài quá 106 byte thì trả null. */
export function maTranQR(chuoi) {
  const by = [...new TextEncoder().encode(chuoi)], v = [1, 2, 3, 4, 5].find((k) => QR_V[k][0] >= by.length + 2); if (!v) return null;
  const [nd, ne] = QR_V[v], bit = []; const them = (g, n) => { for (let i = n - 1; i >= 0; i--) bit.push((g >> i) & 1); };
  them(4, 4); them(by.length, 8); by.forEach((x) => them(x, 8)); them(0, Math.min(4, nd * 8 - bit.length)); while (bit.length % 8) bit.push(0);
  const dl = []; for (let i = 0; i < bit.length; i += 8) dl.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let k = 0; dl.length < nd; k++) dl.push(k % 2 ? 17 : 236);
  const E = [], L = []; for (let i = 0, x = 1; i < 255; i++) { E[i] = x; L[x] = i; x <<= 1; if (x & 256) x ^= 285; } const nhan = (a, b) => (a && b ? E[(L[a] + L[b]) % 255] : 0);
  let g = [1]; for (let i = 0; i < ne; i++) { const m = Array(g.length + 1).fill(0); g.forEach((a, k) => { m[k] ^= a; m[k + 1] ^= nhan(a, E[i]); }); g = m; }
  const du = [...dl, ...Array(ne).fill(0)]; for (let i = 0; i < nd; i++) { const h = du[i]; if (h) g.forEach((a, k) => { du[i + k] ^= nhan(a, h); }); }
  const tat = [...dl, ...du.slice(nd)].flatMap((x) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (x >> i) & 1));
  const n = 17 + 4 * v, M = Array.from({ length: n }, () => Array(n).fill(null)), dat = (y, x, z) => { if (y >= 0 && x >= 0 && y < n && x < n) M[y][x] = z; };
  for (const [a, b] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const t = Math.max(Math.abs(i - 3), Math.abs(j - 3)); dat(a + i, b + j, t === 4 || t === 2 ? 0 : 1); }
  if (v > 1) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) M[n - 7 + i][n - 7 + j] = Math.max(Math.abs(i), Math.abs(j)) === 1 ? 0 : 1;
  for (let i = 8; i < n - 8; i++) { M[6][i] = 1 - (i % 2); M[i][6] = 1 - (i % 2); }
  const dd = 0b111011111000100;   // mức L, mặt nạ 0, đã kèm mã BCH
  for (let i = 0; i < 15; i++) { const z = (dd >> (14 - i)) & 1; M[8][i < 6 ? i : i < 8 ? i + 1 : n - 15 + i] = z; M[i < 7 ? n - 1 - i : i < 9 ? 15 - i : 14 - i][8] = z; } M[n - 8][8] = 1; M[8][n - 8] = (dd >> 7) & 1;
  let k = 0, len = true; for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let q = 0; q < n; q++) { const y = len ? n - 1 - q : q; for (const xx of [x, x - 1]) if (M[y][xx] === null) M[y][xx] = (tat[k++] || 0) ^ ((y + xx) % 2 ? 0 : 1); } len = !len; }
  return M;
}
const khongDau = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
/** QR chứa tên, SĐK, số lô, hạn dùng trong danh mục. */
function veQR(c, d, b, x, y, w, mau) { const M = maTranQR(khongDau(`${d.brand || d.name}|SDK ${b.sdk}|Lo ${b.lot}|HD ${b.exp}`).slice(0, 106)); if (!M) return; const u = w / M.length; c.fillStyle = mau; M.forEach((h, i) => h.forEach((z, j) => { if (z) c.fillRect(x + j * u, y + i * u, u * 1.02, u * 1.02); })); }

/** Số liệu bắt buộc lấy từ danh mục. */
function soLieu(d, lo) {
  const pack = String(d.pack || d.packaging || '').replace(/[;.]\s*$/, '');
  return { sdk: d.regNo || d.sdk || '—', lot: lo?.lot || d.lot || '—', mfg: d.mfgDate || '—', exp: d.expDate || lo?.exp || lo?.expiry || '—', pack, soGoi: (pack.match(/(\d+)\s*gói/) || [])[1] || '' };
}
const LUU_Y = ['Để xa tầm tay trẻ em.', 'Đọc kỹ hướng dẫn sử dụng trước khi dùng.'];
/** Ba dòng in phun: số lô, NSX, HD. */
function dongLo(c, b, x, y, w, s, mau, song = true) {
  const m = [[song ? 'Số lô SX / Batch Number:' : 'Số lô SX:', b.lot], [song ? 'NSX / Mfg Date:' : 'NSX:', b.mfg], [song ? 'HD / Exp Date:' : 'HD:', b.exp]]; do { c.font = phong(s, 400); if (Math.max(...m.map((z) => c.measureText(z[0]).width)) + c.measureText('00/00/0000 ').width * 1.12 <= w) break; s -= 0.5; } while (s > 8);
  const cot = Math.max(...m.map((z) => c.measureText(z[0]).width)) + s * 0.5; m.forEach(([k, v], i) => { chu(c, k, x, y + i * s * 1.55, s, { mau }); chu(c, v, x + cot, y + i * s * 1.55, s * 1.06, { mau: '#10161d', dam: 700, rong: w - cot }); });
}
/** Mặt đáy chung: mã vạch, QR, ba dòng in phun. */
function dayHop(c, W, H, d, b, mau) {
  o(c, 0, 0, W, H, '#fbfaf8'); const p = H * 0.09, bw = Math.min(W * 0.42, H * 0.95); veMaVach(c, d.barcode, p, p, bw, H * 0.38, mau); const q = H * 0.4; veQR(c, d, b, W - p - q, p, q, mau);
  dongLo(c, b, p, H * 0.64, W - 2 * p, H * 0.088, mau);
}

// ── AUGMENTIN 500 mg/62,5 mg ─────────────────────────────────────────────────
const AU = { xanh: '#1289d8', dam: '#1b3f9c', luc: '#12a672', lucDam: '#0e9565' };
/** Tên AUGMENTIN chữ A to, hoạt chất ở trên, hai vạch lục và hàm lượng ở dưới. Trả về y đáy. */
function auTen(c, x, y, w, { hl = true } = {}) {
  let s = w * 0.2; const g = doc(c, y, y + s * 1.2, '#2fb2ea', '#0f6fc8'); c.font = phong(s * 1.36, 900); let a = c.measureText('A').width; c.font = phong(s, 900); let r = a * 0.97 + c.measureText('UGMENTIN').width; const k = (w * 0.955) / r; s *= k; a *= k;
  const yc = y + s * 1.36; chu(c, 'AMOXICILLIN - ACID CLAVULANIC', x + w * 0.955, y + s * 0.44, w * 0.043, { dam: 500, mau: AU.dam, can: 'right', rong: w * 0.62 });
  chu(c, 'A', x, yc, s * 1.36, { dam: 900, mau: g }); chu(c, 'UGMENTIN', x + a * 0.97, yc, s, { dam: 900, mau: g }); chu(c, '®', x + w, yc - s * 0.55, w * 0.06, { mau: AU.dam, can: 'right' });
  const yv = yc + s * 0.2; o(c, x + w * 0.31, yv, w * 0.69, s * 0.07, AU.luc); o(c, x + w * 0.31, yv + s * 0.13, w * 0.69, s * 0.07, AU.luc);
  if (!hl) return yv + s * 0.2; const yh = yv + s * 1.2; const r5 = chu(c, '500', x + w * 0.31, yh, s * 1.08, { dam: 500, mau: AU.luc }); chu(c, 'MG/62,5mg', x + w * 0.32 + r5, yh - s * 0.37, s * 0.5, { dam: 500, mau: AU.luc, rong: w * 0.66 - r5 }); return yh;
}
function auTreEm(c, x, y, w, h) { o(c, x, y, w * 0.05, h, AU.lucDam); o(c, x + w * 0.075, y, w * 0.925, h, AU.lucDam); chu(c, 'trẻ em', x + w * 0.54, y + h * 0.72, h * 0.72, { dam: 900, mau: '#fff', can: 'center' }); }
/** Nét gói bột tối giản. */
function auIcon(c, x, y, s, mau) { c.save(); c.translate(x, y); c.rotate(-0.22); c.strokeStyle = mau; c.lineWidth = s * 0.035; c.lineJoin = 'round'; c.beginPath(); c.moveTo(s * 0.2, s); c.lineTo(0, s); c.lineTo(0, 0); c.lineTo(s * 0.82, 0); c.lineTo(s * 0.82, s * 0.86); c.lineTo(s * 0.52, s); c.stroke(); c.fillStyle = mau; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(s * (0.27 + ((i * 7) % 5) * 0.05), s * (0.94 + Math.floor(i / 4) * 0.07), s * 0.015, 0, 7); c.fill(); } c.restore(); }
function gsk(c, x, y, r, mau, chuMau) { c.fillStyle = mau; c.beginPath(); c.moveTo(x - r, y - r * 0.35); c.bezierCurveTo(x - r * 0.9, y - r * 1.05, x + r * 0.9, y - r * 1.05, x + r, y - r * 0.35); c.bezierCurveTo(x + r * 1.05, y + r * 0.55, x + r * 0.2, y + r, x, y + r); c.bezierCurveTo(x - r * 0.2, y + r, x - r * 1.05, y + r * 0.55, x - r, y - r * 0.35); c.fill(); chu(c, 'gsk', x, y + r * 0.22, r * 0.8, { dam: 600, mau: chuMau, can: 'center' }); }
const AU_CT = [{ t: 'Công thức:', dam: 1, sau: 0 }, { t: 'Mỗi gói chứa:', sau: 0 }, { t: '500 mg amoxicillin dạng amoxicillin trihydrate, 62,5 mg acid clavulanic dạng kali clavulanate.', sau: 0 }, { t: 'Chứa aspartame', sau: 1 }];
const AU_NEN = (c, W, H) => { o(c, 0, 0, W, H, '#fff'); o(c, 0, H * 0.44, W, H * 0.56, doc(c, H * 0.44, H, '#ffffff', '#b9d2f0', '#4a86cf', '#1f62b8')); };
const augmentin = {
  co: { w: 0.092, h: 0.125, d: 0.081 }, chinh: AU.xanh, phu: AU.luc, nen: '#ffffff',
  truoc(c, W, H, d, b) {
    AU_NEN(c, W, H); const x = W * 0.09, w = W * 0.84;
    if (d.isRx) { chu(c, 'Rx', x, 82, 66, { dam: 900, mau: '#1b2f9c' }); chu(c, 'Thuốc kê đơn', x + 90, 78, 30, { dam: 700, mau: '#1b2f9c' }); }
    auTen(c, x, 92, w); auTreEm(c, x + w * 0.31, 418, W - x - w * 0.31, 78);
    auIcon(c, W * 0.13, 640, W * 0.27, '#ffffff'); const xt = x + w * 0.42, rt = W * 0.95 - xt;
    chu(c, 'bột pha', xt, 588, 56, { dam: 700, mau: '#3d79c4' }); chu(c, 'hỗn dịch', xt, 650, 56, { dam: 700, mau: '#2c68b6' });
    chu(c, 'Amoxicillin - Acid Clavulanic', xt, 716, 34, { dam: 600, mau: '#fff', rong: rt }); chu(c, 'tỉ lệ: 8/1', xt, 757, 34, { dam: 600, mau: '#fff' });
    o(c, xt, 789, 36, 36, '#ffe600'); chu(c, b.pack.toUpperCase(), xt + 54, 824, 46, { dam: 700, mau: '#fff', rong: rt - 54 });
    gsk(c, x + 34, 906, 36, '#ffffff', '#1f62b8'); chu(c, 'GlaxoSmithKline', x + 84, 918, 34, { dam: 600, mau: '#fff' }); chu(c, 'Dùng đường uống', W * 0.95, 918, 28, { dam: 700, mau: '#fff', can: 'right' });
    chu(c, '© 2002 GlaxoSmithKline group of companies', x, 971, 27, { dam: 600, mau: '#fff', rong: w });
  },
  sau(c, W, H, d, b) {
    o(c, 0, 0, W, H, '#fff'); const x = W * 0.075, w = W - 2 * x; if (d.isRx) chu(c, 'Rx', x, 105, 92, { dam: 900, mau: '#1b2f9c' }); const y = auTen(c, W * 0.33, 34, W * 0.6);
    chu(c, 'Nên uống thuốc trước bữa ăn', W / 2, y + 58, 38, { dam: 700, mau: AU.dam, can: 'center', rong: w });
    khoi(c, [
      { t: [['Thành phần:', 1], ['Mỗi gói chứa amoxicillin (dạng amoxicillin trihydrate) 500 mg, acid clavulanic (dạng kali clavulanate) 62,5 mg.']] },
      { t: [['Dạng bào chế:', 1], [d.form]], sau: 0 }, { t: [['Quy cách:', 1], [b.pack]] },
      { t: [['Chỉ định, cách dùng, chống chỉ định và các thông tin khác:', 1], ['Xin đọc trong tờ hướng dẫn sử dụng.']] },
      { t: [['Bảo quản', 1], ['trong bao bì kín, nơi khô ráo, dưới 30°C.']], sau: 0 }, { t: [['Tiêu chuẩn chất lượng:', 1], ['TCCS']], sau: 0 }, { t: [['SĐK:', 1], [b.sdk, 1]] },
      { t: [[`Số\u00a0lô\u00a0SX:\u00a0${b.lot}`, 1, '#10161d'], [`NSX:\u00a0${b.mfg}`, 1, '#10161d'], [`HD:\u00a0${b.exp}`, 1, '#10161d']] },
      { t: [['Cơ sở sản xuất:', 1], ['Glaxo Wellcome Production, 53100 Mayenne, Pháp.']] },
      { t: 'ĐỌC KỸ HƯỚNG DẪN SỬ DỤNG TRƯỚC KHI DÙNG', dam: 1, sau: 0 }, { t: 'ĐỂ XA TẦM TAY TRẺ EM', dam: 1, sau: 0 },
    ], x, y + 82, w, 1000 - y - 112, 36, { mau: AU.dam });
  },
  phai(c, W, H, d, b) {
    o(c, 0, 0, W, H, '#fff'); const x = W * 0.085, w = W - x; auTen(c, x, 70, W * 0.86); chu(c, `SĐK: ${b.sdk}`, x, 395, 40, { mau: AU.dam, rong: w * 0.9 }); auTreEm(c, x, 430, w, 78);
    const xm = W * 0.66; o(c, xm, 508, W - xm, 492, doc(c, 508, 1000, '#dfeaf8', '#7ba8de', '#1f62b8')); chu(c, 'bột pha', xm + 22, 578, 42, { dam: 700, mau: '#2c68b6', rong: W - xm - 34 }); chu(c, 'hỗn dịch', xm + 22, 628, 42, { dam: 700, mau: '#2c68b6', rong: W - xm - 34 });
    khoi(c, [...AU_CT, { t: 'Uống thuốc đến hết đợt điều trị', dam: 1, sau: 0.8 }, { t: '® Augmentin là nhãn hiệu thương mại đã đăng ký của GlaxoSmithKline group of companies', ty: 0.76 }], x, 540, xm - x - 22, 430, 36, { mau: AU.dam });
  },
  trai(c, W, H, d) {
    o(c, 0, 0, W, H, '#fff'); const x = W * 0.075, w = W - 2 * x; if (d.isRx) chu(c, 'Rx', x, 150, 96, { dam: 900, mau: '#1b2f9c' }); const y = auTen(c, W * 0.34, 70, W * 0.6); chu(c, 'Nên uống thuốc trước bữa ăn', W / 2, y + 84, 42, { dam: 700, mau: AU.dam, can: 'center', rong: w });
    o(c, W * 0.25, y + 128, W * 0.5, 190, doc(c, y + 128, y + 318, '#dfe6ec', '#c3ced8', '#dce4ea'), 22); gsk(c, W * 0.38, y + 214, 52, '#f4f6f8', '#7c8b99'); chu(c, 'GlaxoSmithKline', W * 0.5, y + 296, 26, { mau: '#6d7c8a', can: 'center' });
    khoi(c, [{ t: 'Chỉ định, cách dùng, chống chỉ định và các thông tin khác: Xin đọc trong tờ hướng dẫn sử dụng.', sau: 0.6 }, { t: 'Bảo quản trong bao bì kín, nơi khô ráo, dưới 30°C', dam: 1, sau: 0.6 }, { t: 'ĐỌC KỸ HƯỚNG DẪN SỬ DỤNG TRƯỚC KHI DÙNG', dam: 1 }, { t: 'ĐỂ XA TẦM TAY TRẺ EM', dam: 1 }], x, y + 350, w, 620 - y + 10, 38, { mau: AU.dam });
  },
  nap(c, W, H) { o(c, 0, 0, W, H, '#fff'); const w = Math.min(W * 0.56, H * 0.9); auTen(c, W * 0.38, H * 0.05, w); auIcon(c, W * 0.07, H * 0.24, H * 0.4, AU.dam); auTreEm(c, W * 0.38 + w * 0.31, H * 0.64, W * 0.62 - w * 0.31, H * 0.13); chu(c, 'bột pha hỗn dịch', W * 0.38 + w * 0.31, H * 0.9, H * 0.1, { dam: 700, mau: AU.dam, rong: w * 0.7 }); },
  day(c, W, H, d, b) { dayHop(c, W, H, d, b, AU.dam); },
  goi: {
    tyLe: 0.73,
    truoc(c, W, H) {
      mepGoi(c, W, H, 34, [0, 2]); const x = 66, w = W - 2 * x; auTen(c, x, 52, w); const y = 368, h = 566; o(c, x, y, w, h, '#0b84dd');
      auTreEm(c, x + w * 0.4, y + 14, w * 0.6, 82); auIcon(c, x + 34, y + 118, w * 0.3, '#fff'); const xt = x + w * 0.47;
      o(c, x + w * 0.4, y + 124, 34, 34, '#ffe600'); chu(c, 'bột pha', xt, y + 162, 54, { dam: 700, mau: '#fff' }); chu(c, 'hỗn dịch', xt, y + 222, 54, { dam: 700, mau: '#fff' });
      chu(c, 'Amoxicillin - Acid Clavulanic', x + 30, y + 372, 44, { dam: 700, mau: '#fff', rong: w - 60 }); chu(c, 'tỉ lệ: 8/1', x + 30, y + 420, 38, { dam: 700, mau: '#fff' });
      gsk(c, x + 62, y + 477, 32, '#fff', '#0b84dd'); chu(c, 'GlaxoSmithKline', x + 106, y + 489, 34, { dam: 600, mau: '#fff' }); chu(c, '© 2002 GlaxoSmithKline group of companies', x + 30, y + 544, 28, { dam: 600, mau: '#fff', rong: w - 60 });
    },
    sau(c, W, H, d, b) {
      mepGoi(c, W, H, 34, [0, 2]); const m = '#0a78a8', x = 60, xd = W - 34 - 78, w = xd - 62 - x; veQR(c, d, b, x, 48, 92, '#10202c'); chu(c, `SĐK: ${b.sdk}`, x + 118, 104, 32, { mau: '#10202c', dam: 600 }); ke(c, 34, 164, W - 34, 164, m, 3, [14, 10]);
      khoi(c, [{ t: 'Công thức:', dam: 1, sau: 0 }, { t: 'Mỗi gói chứa: 500mg amoxicillin (dạng amoxicillin trihydrate), 62,5mg acid clavulanic (dạng kali clavulanate)', sau: 0.8 }, { t: 'Hướng dẫn sử dụng:', dam: 1, sau: 0 }, { t: '1. Cắt gói thuốc theo đường kẻ trên nhãn và dốc toàn bộ bột thuốc vào cốc.', sau: 0.1 }, { t: '2. Tráng gói thuốc bằng nước.', sau: 0.1 }, { t: '3. Đổ nước từ gói thuốc vào cốc.', sau: 0.1 }, { t: '4. Khuấy kỹ và uống ngay.', sau: 0.8 }, { t: 'Glaxo Wellcome Production, 53100 Mayenne, Pháp', dam: 1, sau: 0.5, can: 'center' }, { t: 'Augmentin là nhãn hiệu thương mại đã đăng ký của GlaxoSmithKline group of companies', can: 'center', ty: 0.92 }], x, 184, w, 762, 33, { mau: m });
      o(c, xd, 180, 78, 770, '#1d1a1b'); c.save(); c.translate(xd, 942); c.rotate(-Math.PI / 2);
      [['Lot:', b.lot, 8, 236], ['NSX:', b.mfg, 262, 236], ['Exp.:', b.exp, 516, 236]].forEach(([k, v, a, r]) => { chu(c, k, a, -14, 30, { mau: '#10161d', dam: 600 }); chu(c, v, a, 53, 42, { mau: '#fff', dam: 700, rong: r }); }); c.restore();
    },
  },
};

// ── HAPACOL 150 ──────────────────────────────────────────────────────────────
const HA = { do: '#d3202a', lo: '#17a3b1', nhat: '#7fd3dc' };
/** Khối mũi tên đỏ viền trắng mang chữ HAPACOL. (x, y) góc trên trái. */
function haTen(c, x, y, w, h, { vien = h * 0.05, nghieng = 0 } = {}) {
  const mui = h * 0.42, pts = (k) => [[x - 60, y - k], [x + w - mui + k * 0.4, y - k], [x + w + k * 1.2, y + h / 2], [x + w - mui + k * 0.4, y + h + k], [x - 60, y + h + k]]; c.save(); c.transform(1, -nghieng, 0, 1, 0, x * nghieng);
  da(c, pts(vien * 1.5), 'rgba(40,40,40,.35)'); da(c, pts(vien), '#fff'); da(c, pts(0), doc(c, y, y + h, '#ea3a3c', HA.do, '#a8141d')); chu(c, 'HAPACOL', x + w * 0.05, y + h * 0.7, h * 0.62, { dam: 900, nghieng: true, mau: '#fff', rong: w * 0.86 - mui * 0.55 }); c.restore();
}
const HA_TT = ['Hòa tan thuốc vào lượng nước (thích hợp cho bé) đến khi sủi hết bọt.', 'Cách mỗi 6 giờ uống một lần, không quá 5 lần/ngày.', 'Liều uống: trung bình từ 10 - 15 mg/kg thể trọng/lần.', 'Tổng liều tối đa không quá 60 mg/kg thể trọng/24 giờ.', 'Hoặc theo phân liều sau: Trẻ em từ 1 đến 3 tuổi: uống 1 gói/lần.', 'Hoặc theo chỉ dẫn của Thầy thuốc.'];
const HA_SX = [{ t: 'Sản xuất tại:', can: 'center', sau: 0 }, { t: 'CÔNG TY CỔ PHẦN DƯỢC HẬU GIANG - Chi nhánh nhà máy dược phẩm DHG tại Hậu Giang', dam: 1, can: 'center', sau: 0 }, { t: 'Lô B2 - B3, Khu công nghiệp Tân Phú Thạnh - giai đoạn 1, xã Tân Phú Thạnh, huyện Châu Thành A, tỉnh Hậu Giang', can: 'center', ty: 0.9, sau: 0 }];
const haBac = (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); [['#c9ccce', 0], ['#eceeef', 0.3], ['#b9bdc0', 0.55], ['#e3e5e6', 0.8], ['#b4b8bb', 1]].forEach(([m, k]) => g.addColorStop(k, m)); o(c, 0, 0, W, H, g); };
const haTuVan = (c, x, y, w, h) => { c.strokeStyle = HA.lo; c.lineWidth = 3; c.beginPath(); c.roundRect(x, y, w, h, h * 0.25); c.stroke(); chu(c, 'Tư vấn khách hàng', x + w / 2, y + h * 0.38, h * 0.32, { mau: HA.lo, can: 'center', rong: w * 0.9 }); chu(c, '0292.3899000', x + w / 2, y + h * 0.84, h * 0.48, { mau: HA.lo, dam: 800, can: 'center', rong: w * 0.9 }); };
const hapacol = {
  co: { w: 0.134, h: 0.09, d: 0.048 }, chinh: HA.do, phu: HA.lo, nen: '#f3f4f5',
  truoc(c, W, H, d, b) {
    haBac(c, W, H); const g = c.createLinearGradient(0, 0, W * 0.7, H); g.addColorStop(0, '#f6a21c'); g.addColorStop(0.45, '#f7b51f'); g.addColorStop(0.75, '#ef7a1c'); g.addColorStop(1, '#d94a17');
    c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 24; da(c, [[0, 0], [W * 0.62, 0], [W * 0.8, H * 0.32], [W * 0.62, H * 0.62], [W * 0.56, H], [0, H]], g); c.restore();
    haTen(c, 0, 120, W * 0.86, 330); chu(c, 'DHG PHARMA', W * 0.965, 72, 46, { dam: 700, mau: '#12707b', can: 'right' });
    chu(c, '150', 60, 735, 270, { dam: 900, nghieng: true, mau: HA.nhat, vien: '#15181b', dayVien: 26 }); chu(c, '150', 60, 735, 270, { dam: 900, nghieng: true, mau: '#6fd0da' });
    chu(c, 'PARACETAMOL 150 mg', 56, 838, 62, { dam: 600, nghieng: true, mau: '#fff', rong: W * 0.52 }); chu(c, 'THUỐC HẠ SỐT - GIẢM ĐAU CHO TRẺ', 56, 922, 62, { dam: 700, nghieng: true, mau: '#fff', rong: W * 0.5 });
    c.save(); c.translate(W * 0.79, 610); da(c, [[-W * 0.115, 0], [0, -112], [W * 0.115, 0], [0, 112]], '#ffffff'); chu(c, 'VỊ NGỌT', 0, -10, 52, { dam: 900, mau: HA.do, can: 'center', rong: W * 0.13 }); chu(c, 'KHÔNG ĐẮNG', 0, 42, 48, { dam: 900, mau: HA.do, can: 'center', rong: W * 0.15 }); c.restore();
    da(c, [[W * 0.575, 1000], [W * 0.635, 775], [W, 775], [W, 1000]], '#5cc3cd'); const x = W * 0.65, n = b.soGoi ? chu(c, b.soGoi, x, 942, 150, { dam: 900, mau: '#13232b' }) : 0; chu(c, 'gói x 0,9g', x + n + 18, 868, 58, { dam: 700, mau: '#13232b', rong: W * 0.32 - n }); chu(c, 'Thuốc bột sủi bọt', x + n + 18, 934, 56, { dam: 700, mau: '#13232b', rong: W * 0.32 - n });
  },
  sau(c, W, H, d, b) {
    o(c, 0, 0, W, H, '#fbfcfd'); haTen(c, 0, 48, W * 0.4, 130, { vien: 4 }); chu(c, '150', W * 0.45, 160, 128, { dam: 900, nghieng: true, mau: HA.lo }); chu(c, 'DHG PHARMA', W - 60, 98, 44, { dam: 700, mau: HA.lo, can: 'right' }); chu(c, b.pack, W - 60, 158, 40, { dam: 600, mau: '#24323b', can: 'right', rong: W * 0.32 }); ke(c, 60, 218, W - 60, 218, HA.lo, 3);
    const T = (t) => [t, 1, HA.lo], xg = W * 0.62;
    khoi(c, [{ t: [T('THÀNH PHẦN:'), ['Paracetamol 150 mg, tá dược vừa đủ 1 gói.']] }, { t: [T('DẠNG BÀO CHẾ:'), [d.form]] }, { t: [T('CHỈ ĐỊNH, CÁCH DÙNG, CHỐNG CHỈ ĐỊNH VÀ CÁC THÔNG TIN KHÁC:'), ['Xin đọc trong tờ hướng dẫn sử dụng.']] }, { t: [T('BẢO QUẢN:'), ['Nơi khô, nhiệt độ không quá 30°C, tránh ánh sáng.']] }, { t: [T('TIÊU CHUẨN:'), ['TCCS'], T('SĐK:'), [b.sdk, 1]] }, { t: 'ĐỂ XA TẦM TAY TRẺ EM.', dam: 1, mau: HA.do, sau: 0 }, { t: 'ĐỌC KỸ HƯỚNG DẪN SỬ DỤNG TRƯỚC KHI DÙNG.', dam: 1, mau: HA.do }], 60, 240, xg - 95, 715, 44, { mau: '#24323b' });
    ke(c, xg, 250, xg, 950, '#c4dfe3', 3); const xr = xg + 38, wr = W - 60 - xr; dongLo(c, b, xr, 300, wr, 44, HA.lo, false); khoi(c, HA_SX, xr, 480, wr, 300, 34, { mau: '#24323b' }); haTuVan(c, xr + wr * 0.1, 820, wr * 0.8, 120);
  },
  phai(c, W, H, d, b) {
    o(c, 0, 0, W, H, '#fbfcfd'); const x = W * 0.075, w = W - 2 * x;
    khoi(c, [{ t: 'ĐỂ XA TẦM TAY TRẺ EM.', dam: 1, can: 'center', mau: HA.lo, sau: 0 }, { t: 'ĐỌC KỸ HƯỚNG DẪN SỬ DỤNG TRƯỚC KHI DÙNG.', dam: 1, can: 'center', mau: HA.lo, sau: 0 }, { t: 'ĐIỀU KIỆN BẢO QUẢN: NƠI KHÔ, NHIỆT ĐỘ KHÔNG QUÁ 30°C, TRÁNH ÁNH SÁNG.', dam: 1, can: 'center', mau: HA.lo, sau: 0.7 }, { t: [['CHỈ ĐỊNH:', 1, HA.lo], ['Hạ sốt, giảm đau cho trẻ trong các trường hợp: cảm, cúm, sốt xuất huyết, nhiễm khuẩn, nhiễm siêu vi, mọc răng, sau khi tiêm chủng, sau phẫu thuật,...']] }, { t: [['CHỐNG CHỈ ĐỊNH:', 1, HA.lo], ['Xin đọc trong tờ hướng dẫn sử dụng.']] }, { t: 'LIỀU DÙNG VÀ CÁCH DÙNG:', dam: 1, mau: HA.lo, sau: 0 }, ...HA_TT.map((t) => ({ t, sau: 0.1 }))], x, 24, w, 640, 34, { mau: '#24323b' });
    veMaVach(c, d.barcode, W * 0.24, 684, W * 0.52, 118, '#111'); khoi(c, HA_SX, x, 816, w, 165, 26, { mau: '#24323b' });
  },
  trai(c, W, H, d, b) {
    haBac(c, W, H); da(c, [[0, 0], [W, 0], [W, H * 0.62], [0, H * 0.8]], doc(c, 0, H * 0.8, '#f7b51f', '#ef7a1c')); o(c, 0, H * 0.86, W, H * 0.14, '#5cc3cd'); c.save(); c.translate(W * 0.36, H * 0.82); c.rotate(-Math.PI / 2); haTen(c, 0, -W * 0.27, H * 0.76, W * 0.4); const r = 50 + chu(c, '150', 20, W * 0.48, W * 0.32, { dam: 900, nghieng: true, mau: '#6fd0da', vien: '#15181b', dayVien: 14 }); chu(c, 'PARACETAMOL 150 mg', r, W * 0.33, 46, { dam: 700, nghieng: true, mau: '#fff', rong: H * 0.76 - r }); chu(c, 'HẠ SỐT - GIẢM ĐAU CHO TRẺ', r, W * 0.46, 46, { dam: 700, nghieng: true, mau: '#fff', rong: H * 0.76 - r }); c.restore();
    chu(c, b.pack, W / 2, H * 0.947, 60, { dam: 800, mau: '#13232b', can: 'center', rong: W * 0.88 });
  },
  nap(c, W, H) { haBac(c, W, H); da(c, [[0, 0], [W * 0.6, 0], [W * 0.68, H * 0.5], [W * 0.6, H], [0, H]], doc(c, 0, H, '#f7b51f', '#ef7a1c')); haTen(c, 0, H * 0.16, W * 0.44, H * 0.44); chu(c, '150', W * 0.47, H * 0.55, H * 0.36, { dam: 900, nghieng: true, mau: '#6fd0da', vien: '#15181b', dayVien: 22 }); chu(c, 'PARACETAMOL 150 mg', 50, H * 0.86, H * 0.13, { dam: 700, nghieng: true, mau: '#fff', rong: W * 0.4 }); o(c, W * 0.7, H * 0.62, W * 0.3, H * 0.38, '#5cc3cd'); chu(c, 'HẠ SỐT - GIẢM ĐAU CHO TRẺ', W * 0.85, H * 0.85, H * 0.11, { dam: 700, mau: '#13232b', can: 'center', rong: W * 0.27 }); chu(c, 'DHG PHARMA', W * 0.965, H * 0.36, H * 0.15, { dam: 700, mau: '#12707b', can: 'right', rong: W * 0.23 }); },
  day(c, W, H, d, b) { dayHop(c, W, H, d, b, '#24323b'); },
  goi: {
    tyLe: 0.715,
    truoc(c, W, H) {
      mepGoi(c, W, H, 46, [0, 1, 2, 3]); const k = 84, x = 104, y = 128, w = W - 2 * x, h = H - 2 * y + 20; c.strokeStyle = '#9aa3aa'; c.lineWidth = 2; c.strokeRect(k, y - 22, W - 2 * k, h + 44); o(c, x, y, w, h, doc(c, y, y + h, '#a9dfe6', '#c3e8ee'));
      chu(c, 'DHG PHARMA', x + 34, y + 72, 32, { dam: 600, mau: HA.do }); const by = y + 112, bh = 152; da(c, [[x, by], [x + w - 100, by], [x + w - 44, by + bh / 2], [x + w - 100, by + bh], [x, by + bh]], HA.do); chu(c, 'HAPACOL', x + 32, by + 103, 90, { dam: 900, nghieng: true, mau: '#fff', rong: w - 150 });
      chu(c, '150', W / 2 + 8, by + bh + 168, 176, { dam: 900, nghieng: true, mau: '#1fb3bd', can: 'center', vien: '#fff', dayVien: 26 }); let t = by + bh + 232; chu(c, 'PARACETAMOL 150 mg', x + 32, t, 34, { dam: 700, nghieng: true, mau: HA.do, rong: w - 60 }); chu(c, 'THUỐC HẠ SỐT', x + 32, t + 46, 42, { dam: 800, nghieng: true, mau: HA.do }); chu(c, 'GIẢM ĐAU CHO TRẺ', x + 32, t + 94, 42, { dam: 800, nghieng: true, mau: HA.do, rong: w - 60 });
      const wy = y + h - 122; c.fillStyle = '#20b4b8'; c.beginPath(); c.moveTo(x, wy - 4); c.quadraticCurveTo(x + w * 0.45, wy - 26, x + w, wy + 12); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); chu(c, 'MÙI CAM • VỊ NGỌT', W / 2, wy + 56, 40, { dam: 900, mau: '#fff', can: 'center', rong: w - 50 }); chu(c, 'Gói 0,9g • Thuốc bột sủi bọt', W / 2, wy + 100, 32, { nghieng: true, dam: 500, mau: '#fff', can: 'center', rong: w - 50 });
    },
    sau(c, W, H, d, b) {
      mepGoi(c, W, H, 46, [0, 1, 2, 3]); const k = 84, m = '#12939f', y = 106, x = k + 18, xl = W - k - 112; c.strokeStyle = '#9aa3aa'; c.lineWidth = 2; c.strokeRect(k, y, W - 2 * k, H - 2 * y);
      khoi(c, [{ t: 'THÀNH PHẦN:', dam: 1, sau: 0 }, { t: 'Paracetamol .......... 150 mg', sau: 0 }, { t: 'Tá dược vừa đủ ....... 1 gói' }, { t: [['CHỈ ĐỊNH:', 1], ['Thuốc dùng điều trị triệu chứng đau từ nhẹ đến vừa và/hoặc sốt. Dạng bào chế và hàm lượng này phù hợp cho trẻ em có cân nặng từ 8 - 30 kg (khoảng từ 6 tháng đến 11 tuổi).']] }, { t: [['CÁCH DÙNG - CHỐNG CHỈ ĐỊNH VÀ CÁC THÔNG TIN KHÁC:', 1], ['Xem trong tờ hướng dẫn sử dụng thuốc kèm theo.']] }, { t: [['TIÊU CHUẨN:', 1], ['TCCS.'], ['SĐK:', 1], [b.sdk, 1]], sau: 0.6 }, { t: 'BẢO QUẢN: NƠI KHÔ, NHIỆT ĐỘ KHÔNG QUÁ 30°C, TRÁNH ÁNH SÁNG.', dam: 1 }], x, y + 16, xl - x - 14, 478, 27, { mau: m });
      haTuVan(c, W / 2 - 150, 612, 300, 70); khoi(c, [{ t: 'Cơ sở sản xuất:', can: 'center', sau: 0 }, HA_SX[1], { ...HA_SX[2], t: `${HA_SX[2].t}, Việt Nam` }], x, 694, W - 2 * x, 190, 27, { mau: m });
      c.save(); c.translate(xl + 24, 590); c.rotate(-Math.PI / 2); [[`Số lô SX: ${b.lot}`, 6], [`NSX: ${b.mfg}`, 40], [`HD: ${b.exp}`, 74]].forEach(([t, yy]) => chu(c, t, 0, yy, 31, { mau: '#0c5a63', dam: 700, rong: 450 })); c.restore();
    },
  },
};

// ── ACEMUC 200 mg ────────────────────────────────────────────────────────────
const AC = { xanh: '#0d3b6e', dam: '#104a93', cam: '#f58220' };
/** Nền vàng, nêm trắng và hai dải xanh toả từ điểm sáng bên phải. */
function acNen(c, W, H, cam = false) {
  const g = c.createLinearGradient(0, 0, W, H); if (cam) { g.addColorStop(0, '#f9b31a'); g.addColorStop(0.55, '#f8a81a'); g.addColorStop(1, '#ee7414'); } else { g.addColorStop(0, '#ffd21a'); g.addColorStop(0.6, '#ffc80a'); g.addColorStop(1, '#fbb80a'); } o(c, 0, 0, W, H, g);
  const X = W * 0.9, Y = H * 0.27; c.save(); c.globalAlpha = 0.16; for (const [a, b] of [[0.62, 0.78], [0.86, 1.02]]) da(c, [[X, Y], [W * a, H], [W * b, H]], '#fff'); c.restore();
  da(c, [[X, Y], [W * 0.02, 0], [0, 0], [0, H * 0.84]], '#fbfaf7'); const q = (x0, y0) => { const r = c.createLinearGradient(x0, y0, X, Y); r.addColorStop(0, AC.dam); r.addColorStop(0.42, '#1670c4'); r.addColorStop(0.78, '#a9d2ef'); r.addColorStop(1, '#ffffff'); return r; };
  da(c, [[X, Y], [W * 0.06, 0], [W * 0.27, 0]], q(W * 0.15, 0)); da(c, [[X, Y], [0, H * 0.78], [0, H], [W * 0.17, H]], q(0, H * 0.95));
  const s = c.createRadialGradient(X, Y, 0, X, Y, H * 0.3); s.addColorStop(0, '#ffffff'); s.addColorStop(0.3, 'rgba(255,255,255,.85)'); s.addColorStop(1, 'rgba(255,255,255,0)'); o(c, X - H * 0.3, Y - H * 0.3, H * 0.6, H * 0.6, s);
}
function phoi(c, x, y, r) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 1.1, 0, 7); c.fill(); c.fillStyle = AC.cam; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(x, y, r * 0.96, 0, 7); c.clip(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - r * 0.42, r * 0.27, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - r * 0.72, y - r * 0.06, r * 1.44, r * 1.4, r * 0.4); c.fill(); c.fillStyle = AC.cam; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * r * 0.29, y + r * 0.45, r * 0.19, r * 0.34, k * -0.18, 0, 7); c.fill(); } c.fillRect(x - r * 0.035, y - r * 0.02, r * 0.07, r * 0.36); c.restore(); }
function acTruoc(c, W, H, quyCach, cam) {
  const R = cam ? 0.935 : 0.965, len = cam ? 30 : 0;   // gói: chừa mép ép bên phải và bên dưới
  acNen(c, W, H, cam); const r = chu(c, 'Acemuc', W * 0.045, 372, 178, { dam: 900, mau: AC.xanh, rong: W * 0.5 }); chu(c, '®', W * 0.05 + r, 270, 44, { mau: AC.xanh }); chu(c, 'Acetylcysteine 200 mg', W * 0.05, 440, 56, { mau: '#26313f', dam: 500, rong: W * 0.44 });
  da(c, [[W * 0.61, 520], [W, 520], [W, 714], [W * 0.495, 714]], '#f47c20'); chu(c, 'HO CÓ ĐÀM', W * R, 648, 78, { dam: 900, mau: '#fff', can: 'right', rong: W * (R - 0.595) }); phoi(c, W * (R - 0.065), 468, 82);
  ['Long đàm', 'Tiêu nhầy', 'Giảm ho'].forEach((t, i) => { const y = (cam ? 756 : 772) + i * (cam ? 47 : 52); chu(c, t, W * (R - 0.03), y, 46, { dam: 700, mau: AC.xanh, can: 'right' }); da(c, [[W * R, y - 28], [W * R, y - 4], [W * (R - 0.015), y - 16]], cam ? '#c8430a' : '#f47c20'); });
  chu(c, quyCach, W * R, 926 - len, 34, { mau: AC.xanh, dam: 600, can: 'right', rong: W * 0.44 }); chu(c, 'sanofi', W * R, 978 - len, 52, { dam: 700, mau: '#23004c', can: 'right' });
}
const AC_SX = [{ t: 'Sản xuất tại:', dam: 1, sau: 0 }, { t: 'CÔNG TY CỔ PHẦN SANOFI VIỆT NAM', dam: 1, sau: 0 }, { t: 'Lô I-8-2, Đường D8, Khu Công nghệ cao, Phường Long Thạnh Mỹ, TP. Thủ Đức, TP. Hồ Chí Minh, Việt Nam.' }];
const acemuc = {
  co: { w: 0.128, h: 0.092, d: 0.068 }, chinh: AC.dam, phu: '#ffc80a', nen: '#f7f5f1',
  truoc(c, W, H, d, b) { acTruoc(c, W, H, /cốm/i.test(b.pack) ? b.pack : `${b.pack} thuốc cốm`, false); },
  sau(c, W, H, d, b) {
    o(c, 0, 0, W, H, '#f7f5f1'); o(c, 0, 0, W, 14, '#ffc80a'); const x = 70, w = W - 2 * x, m = AC.xanh, y = 60, h = 220, xg = x + w * 0.46; c.strokeStyle = m; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); ke(c, xg, y, xg, y + h, m, 2.5);
    khoi(c, [{ t: 'THÀNH PHẦN:', dam: 1, sau: 0 }, { t: 'Acetylcysteine 200mg', sau: 0 }, { t: 'Tá dược vừa đủ 1 g/gói', sau: 0 }], x + 28, y + 28, xg - x - 50, h - 40, 42, { mau: m }); khoi(c, [{ t: '• Bảo quản nơi khô, tránh ánh sáng, nhiệt độ không quá 30°C', sau: 0.15 }, { t: `• ${LUU_Y[0].replace('.', '')}`, dam: 1, sau: 0 }], xg + 26, y + 28, x + w - xg - 46, h - 40, 42, { mau: m });
    khoi(c, [{ t: 'CHỈ ĐỊNH, CÁCH DÙNG, CHỐNG CHỈ ĐỊNH VÀ CÁC THÔNG TIN KHÁC:', dam: 1, sau: 0 }, { t: 'Xin đọc trong tờ hướng dẫn sử dụng.', sau: 0 }, { t: LUU_Y[1], dam: 1, sau: 0 }, { t: 'Tiêu chuẩn chất lượng: TCCS', sau: 0 }, { t: [['SĐK:', 1], [b.sdk, 1]], sau: 0 }], x, 300, w, 330, 42, { mau: m }); ke(c, x, 648, x + w, 648, m, 2.5);
    khoi(c, AC_SX, x, 662, w, 200, 40, { mau: m }); ke(c, x, 884, x + w, 884, m, 2.5); khoi(c, [{ t: [['Số\u00a0lô\u00a0SX:'], [`${b.lot}\u2003`, 1, '#10161d'], ['NSX:'], [`${b.mfg}\u2003`, 1, '#10161d'], ['HD:'], [b.exp, 1, '#10161d']] }], x, 902, w, 70, 44, { mau: m });
  },
  phai(c, W, H) { o(c, 0, 0, W, H, '#ffc80a'); da(c, [[0, 0], [W, 0], [W, H * 0.3], [0, H * 0.56]], '#fbfaf7'); da(c, [[0, H * 0.56], [W, H * 0.3], [W, H * 0.4], [0, H * 0.7]], AC.dam); chu(c, 'Acemuc', W * 0.08, 210, 160, { dam: 900, mau: AC.xanh, rong: W * 0.8 }); chu(c, 'Acetylcysteine 200 mg', W * 0.085, 282, 52, { mau: '#26313f', dam: 500, rong: W * 0.8 }); o(c, W * 0.2, 640, W * 0.8, 130, '#f47c20'); chu(c, 'HO CÓ ĐÀM', W * 0.93, 730, 74, { dam: 900, mau: '#fff', can: 'right', rong: W * 0.68 }); chu(c, 'Long đàm • Tiêu nhầy • Giảm ho', W * 0.93, 836, 44, { dam: 700, mau: AC.xanh, can: 'right', rong: W * 0.84 }); chu(c, 'sanofi', W * 0.93, 940, 64, { dam: 700, mau: '#23004c', can: 'right' }); },
  trai(c, W, H, d, b) { o(c, 0, 0, W, H, '#f7f5f1'); o(c, 0, 0, W, 14, '#ffc80a'); const x = W * 0.08, w = W - 2 * x; chu(c, 'Acemuc', x, 150, 120, { dam: 900, mau: AC.xanh, rong: w }); khoi(c, [{ t: [['Dạng bào chế:', 1], [d.form]], sau: 0.2 }, { t: [['Quy cách:', 1], [b.pack]], sau: 0.2 }, { t: [['Thành phần:', 1], ['Acetylcysteine 200mg, tá dược vừa đủ 1 g/gói']], sau: 0.6 }, { t: LUU_Y[0], dam: 1, sau: 0.1 }, { t: LUU_Y[1], dam: 1 }], x, 190, w, 420, 46, { mau: AC.xanh }); dongLo(c, b, x, 690, w, 48, AC.xanh, false); chu(c, `SĐK: ${b.sdk}`, x, 940, 48, { dam: 700, mau: AC.xanh, rong: w }); },
  nap(c, W, H) { o(c, 0, 0, W, H, '#ffc80a'); da(c, [[0, 0], [W * 0.7, 0], [W * 0.52, H], [0, H]], '#fbfaf7'); da(c, [[W * 0.7, 0], [W * 0.8, 0], [W * 0.59, H], [W * 0.52, H]], AC.dam); chu(c, 'Acemuc', W * 0.045, H * 0.58, H * 0.34, { dam: 900, mau: AC.xanh, rong: W * 0.46 }); chu(c, 'Acetylcysteine 200 mg', W * 0.05, H * 0.76, H * 0.11, { dam: 500, mau: '#26313f', rong: W * 0.44 }); chu(c, 'HO CÓ ĐÀM', W * 0.965, H * 0.5, H * 0.14, { dam: 900, mau: '#d8570c', can: 'right', rong: W * 0.24 }); chu(c, 'sanofi', W * 0.965, H * 0.82, H * 0.14, { dam: 700, mau: '#23004c', can: 'right' }); },
  day(c, W, H, d, b) { dayHop(c, W, H, d, b, AC.xanh); },
  goi: {
    tyLe: 1.35,
    truoc(c, W, H) { acTruoc(c, W, H, 'Gói 1g thuốc cốm', true); ganMep(c, W, H, 58, [1, 3]); ganMep(c, W, H, 26, [0, 2]); },
    sau(c, W, H, d, b) {
      mepGoi(c, W, H, 58, [1, 3]); ganMep(c, W, H, 26, [0, 2]); const m = AC.xanh, x = 104, w = W - 2 * x; o(c, W - 58, 40, 58, 78, AC.dam); o(c, 0, H - 118, 58, 78, AC.dam);
      const y1 = khoi(c, [{ t: 'LIỀU VÀ CÁCH DÙNG:', dam: 1, sau: 0 }, { t: '- Trẻ em từ 2 - 7 tuổi: 1 gói/lần, ngày 2 lần', sau: 0 }, { t: '- Người lớn và trẻ em trên 7 tuổi: 1 gói/lần, ngày 3 lần', sau: 0 }, { t: 'Hòa tan thuốc trong nửa ly nước.', dam: 1, sau: 0.2 }], x, 56, w, 270, 48, { mau: m }); ke(c, x, y1 + 6, x + w, y1 + 6, m, 3, [10, 8]);
      const y2 = khoi(c, AC_SX, x, y1 + 22, w, 280, 46, { mau: m }); veQR(c, d, b, x, y2 + 26, 210, m); const xl = x + 270; dongLo(c, b, xl, y2 + 72, x + w - xl, 50, m); chu(c, `SĐK: ${b.sdk}`, xl, y2 + 72 + 50 * 4.65, 46, { mau: m, dam: 600, rong: x + w - xl });
    },
  },
};

// ── mép gói ──────────────────────────────────────────────────────────────────
/** Gân ép nhiệt vẽ mờ trên các mép: 0 trên, 1 phải, 2 dưới, 3 trái. */
function ganMep(c, W, H, m, canh) {
  for (const k of canh) for (let i = 0; i < 5; i++) { const q = (m / 5) * (i + 0.5), n = k === 1 ? W - q : k === 2 ? H - q : q; for (const [lech, mau] of [[0, 'rgba(70,85,100,.2)'], [1.8, 'rgba(255,255,255,.55)']]) (k % 2 ? ke(c, n + lech, 0, n + lech, H, mau, 1.8) : ke(c, 0, n + lech, W, n + lech, mau, 1.8)); }
}
/** Nền màng nhôm cán mờ trắng có gân ép ở các mép. */
function mepGoi(c, W, H, m, canh) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f7f9fb'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#eef1f4'); o(c, 0, 0, W, H, g); ganMep(c, W, H, m, canh); }

// ── tra cứu ──────────────────────────────────────────────────────────────────
export const MAU = { 'rxk-037': augmentin, 'otck-028': hapacol, 'otck-041': acemuc };
export const mauCua = (d) => (d && MAU[d.id]) || null;
/** Vẽ một mặt hộp lên canvas mới. mat = truoc | sau | phai | trai | nap | day. */
export function veMatMau(d, lo, mat, SS = 1) {
  const M = mauCua(d); if (!M) return null; const { w, h, d: s } = M.co, ty = mat === 'truoc' || mat === 'sau' ? w / h : mat === 'phai' || mat === 'trai' ? s / h : w / s;
  const cao = Math.sqrt(120000 / (w / h)) * SS * (mat === 'nap' || mat === 'day' ? s / h : 1), cv = document.createElement('canvas'); cv.height = Math.round(cao); cv.width = Math.round(cao * ty);
  const c = cv.getContext('2d', { willReadFrequently: true }); c.scale(cv.width / (1000 * ty), cv.height / 1000); c.textBaseline = 'alphabetic'; M[mat](c, 1000 * ty, 1000, d, soLieu(d, lo)); return cv;
}
/** Một mặt gói, luôn 1024×1024 (co theo tỷ lệ khi dán lên mặt túi). */
export function veGoiMau(d, lo, mat) {
  const G = mauCua(d)?.goi; if (!G) return null; const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'), W = 1000 * G.tyLe; c.scale(1024 / W, 1.024); c.textBaseline = 'alphabetic'; G[mat](c, W, 1000, d, soLieu(d, lo)); return cv;
}
