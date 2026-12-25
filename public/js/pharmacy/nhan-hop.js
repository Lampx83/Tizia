// Nhãn in trên vỏ hộp thuốc mô phỏng: mặt trước, mặt sau, mặt bên, nắp. Vẽ đúng tỷ lệ mặt hộp nên chữ không bị kéo dẹt.
// Thông tin bắt buộc trên nhãn giữ nguyên như bản cũ; bỏ các dấu trang trí không có trên hộp thật (MỚI, GMP, ngôi sao, QR giả).
// Bố cục và màu là mô phỏng, không chép bao bì của hãng.
import { quyCach, kieuVien, bamMa } from './quy-cach.js?v=ph1228';

const F = 'Inter, "Helvetica Neue", Arial, sans-serif';
const DO = '#c8202b';
const BANG = [ // [màu chính, màu phụ, màu thân]
  ['#0b5fa5', '#5fb3e6', '#ffffff'], ['#0a7d6c', '#7ed0b8', '#ffffff'], ['#b3261e', '#f0a59a', '#ffffff'], ['#5a3a96', '#b9a3e0', '#ffffff'],
  ['#d06a10', '#f8c37a', '#fffdf8'], ['#1f6f3a', '#9ad08a', '#ffffff'], ['#0f3d6e', '#e2574c', '#ffffff'], ['#a3195b', '#f29cc0', '#ffffff'],
  ['#0d7f9c', '#f3b63f', '#ffffff'], ['#38424f', '#e9893a', '#ffffff'], ['#17529b', '#8fce4b', '#ffffff'], ['#7a4a1e', '#e6c07a', '#fffcf4'],
];
export function mauHop(d) { const [chinh, phu, nen] = BANG[bamMa(d) % BANG.length]; return { chinh, phu, nen }; }

const tach = (s) => String(s || '').split(/;|\s\+\s/).map((x) => x.trim()).filter(Boolean);
function vuaChu(c, t, rong, co, dam = 'bold', nho = 8) { let s = co; do { c.font = `${dam} ${s}px ${F}`; if (c.measureText(t).width <= rong) break; s -= 0.5; } while (s > nho); return s; }
function xuongDong(c, t, rong, toiDa = 9) {
  const ra = []; let l = '';
  for (const w of String(t).split(/\s+/)) { const k = l ? `${l} ${w}` : w; if (l && c.measureText(k).width > rong) { ra.push(l); l = w; } else l = k; }
  if (l) ra.push(l);
  if (ra.length > toiDa) { ra.length = toiDa; let z = ra[toiDa - 1]; while (z && c.measureText(`${z}…`).width > rong) z = z.slice(0, -1); ra[toiDa - 1] = `${z}…`; }
  return ra;
}
function khung(aspect, SS, dienTich = 120000) {
  const H = Math.sqrt(dienTich / aspect), W = H * aspect, cv = document.createElement('canvas');
  cv.width = Math.round(W * SS); cv.height = Math.round(H * SS);
  const c = cv.getContext('2d', { willReadFrequently: true }); c.scale(cv.width / W, cv.height / H); c.textBaseline = 'alphabetic';
  return { cv, c, W, H };
}

// ── hình minh hoạ dạng bào chế ───────────────────────────────────────────────
function veVien(c, k, x, y, r, goc = 0) {
  c.save(); c.translate(x, y); c.rotate(goc);
  const bong = (x0, y0, x1, y1, mau) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, mau); g.addColorStop(1, mau); return g; };
  c.shadowColor = 'rgba(20,30,50,.28)'; c.shadowBlur = r * 0.35; c.shadowOffsetY = r * 0.16;
  if (k.kieu === 'nang' || k.kieu === 'dai' || k.kieu === 'mem') {
    const L = r * (k.kieu === 'mem' ? 1.35 : 1.75), R = r * (k.kieu === 'mem' ? 0.86 : 0.66);
    c.fillStyle = bong(0, -R, 0, R, k.mau); c.beginPath(); c.roundRect(-L, -R, 2 * L, 2 * R, R); c.fill(); c.shadowColor = 'transparent';
    if (k.kieu === 'nang') { c.save(); c.beginPath(); c.rect(0, -R * 1.2, L * 1.2, R * 2.4); c.clip(); c.fillStyle = bong(0, -R, 0, R, k.mau2); c.beginPath(); c.roundRect(-L, -R, 2 * L, 2 * R, R); c.fill(); c.restore(); }
  } else {
    c.fillStyle = bong(-r, -r, r * 0.3, r * 0.6, k.mau); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(60,70,90,.16)'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r * 0.86, 0, 7); c.stroke();
    if (k.kieu === 'tron') { c.beginPath(); c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.8, 0); c.stroke(); }
  }
  c.strokeStyle = 'rgba(60,70,90,.18)'; c.lineWidth = Math.max(0.5, r * 0.03); c.restore();
}
function veMinhHoa(c, d, x, y, s, m) {
  const q = quyCach(d), f = String(d.form || '').toLowerCase();
  if (q.loai === 'vi' || /viên|nang|hoàn/.test(f)) { const k = kieuVien(d); veVien(c, k, x - s * 0.42, y + s * 0.08, s * 0.42, -0.5); veVien(c, k, x + s * 0.46, y - s * 0.06, s * 0.42, 0.45); return; }
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.shadowColor = 'rgba(20,30,50,.22)'; c.shadowBlur = s * 0.12; c.shadowOffsetY = s * 0.06;
  const hop = (a, b, w, h, r, mau) => { c.fillStyle = mau; c.beginPath(); c.roundRect(a, b, w, h, r); c.fill(); };
  if (q.loai === 'goi') { c.rotate(-0.12); hop(-s * 0.42, -s * 0.62, s * 0.84, s * 1.24, s * 0.04, '#f3f6f9'); c.shadowColor = 'transparent'; hop(-s * 0.42, -s * 0.36, s * 0.84, s * 0.4, 0, m.chinh); c.fillStyle = m.phu; c.fillRect(-s * 0.42, s * 0.04, s * 0.84, s * 0.07); c.strokeStyle = 'rgba(90,105,125,.4)'; c.lineWidth = s * 0.012; for (const t of [-0.55, 0.55]) { c.beginPath(); c.moveTo(-s * 0.42, s * t); c.lineTo(s * 0.42, s * t); c.stroke(); } }
  else if (q.loai === 'ong') for (const i of [-1, 0, 1]) { c.save(); c.translate(i * s * 0.34, 0); hop(-s * 0.11, -s * 0.3, s * 0.22, s * 0.85, s * 0.05, '#c98b3c'); hop(-s * 0.055, -s * 0.62, s * 0.11, s * 0.34, s * 0.05, '#e6eef4'); c.restore(); }
  else if (/kem|gel|mỡ|tuýp/.test(`${f} ${d.pack}`.toLowerCase())) { c.rotate(-0.35); c.fillStyle = '#f5f7fa'; c.beginPath(); c.moveTo(-s * 0.75, -s * 0.3); c.lineTo(s * 0.5, -s * 0.2); c.lineTo(s * 0.5, s * 0.2); c.lineTo(-s * 0.75, s * 0.3); c.closePath(); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = m.chinh; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.276); c.lineTo(s * 0.2, -s * 0.224); c.lineTo(s * 0.2, s * 0.224); c.lineTo(-s * 0.45, s * 0.276); c.closePath(); c.fill(); hop(s * 0.5, -s * 0.14, s * 0.24, s * 0.28, s * 0.03, m.phu); }
  else if (/nhỏ|mắt|mũi|xịt/.test(f)) { hop(-s * 0.24, -s * 0.1, s * 0.48, s * 0.72, s * 0.08, '#f3f7fa'); hop(-s * 0.13, -s * 0.52, s * 0.26, s * 0.42, s * 0.05, m.chinh); c.shadowColor = 'transparent'; hop(-s * 0.24, s * 0.12, s * 0.48, s * 0.26, 0, m.phu); c.fillStyle = '#5bb8e8'; c.beginPath(); c.moveTo(s * 0.62, -s * 0.28); c.quadraticCurveTo(s * 0.8, s * 0.02, s * 0.62, s * 0.06); c.quadraticCurveTo(s * 0.44, s * 0.02, s * 0.62, -s * 0.28); c.fill(); }
  else if (q.loai === 'lo') { hop(-s * 0.32, -s * 0.24, s * 0.64, s * 0.88, s * 0.09, '#8a4a1c'); hop(-s * 0.17, -s * 0.62, s * 0.34, s * 0.34, s * 0.03, '#f2f4f6'); c.shadowColor = 'transparent'; hop(-s * 0.32, -s * 0.02, s * 0.64, s * 0.42, 0, '#ffffff'); c.fillStyle = m.chinh; c.fillRect(-s * 0.32, s * 0.02, s * 0.64, s * 0.12); }
  c.restore();
}

// ── các dòng bắt buộc theo dạng dùng ─────────────────────────────────────────
export function dongLuuY(d) {
  const f = `${d.form || ''} `.toLowerCase(), fp = `${f}${d.pack || d.packaging || ''}`.toLowerCase(), ra = [];
  if (/truyền/.test(f)) ra.push('Tiêm truyền tĩnh mạch'); else if (/tiêm/.test(f)) ra.push('Tiêm bắp, tiêm tĩnh mạch');
  const nho = ['mắt', 'mũi', 'tai'].filter((x) => /nhỏ|xịt|tra/.test(f) && f.includes(x));
  if (nho.length) ra.push(`${/xịt/.test(f) ? 'Thuốc xịt' : 'Thuốc nhỏ'} ${nho.join(', ')}`);
  else if (/dùng ngoài|bôi|kem|gel|mỡ|cao xoa|dán|xức|thoa/.test(f) && !/uống|thụt/.test(f)) ra.push('Thuốc dùng ngoài');
  if (/ống/.test(fp) && /uống/.test(fp)) ra.push('Không được tiêm');
  if (/hỗn dịch|bột pha|cốm pha/.test(f)) ra.push('Lắc kỹ trước khi dùng');
  return ra;
}

// ── mặt trước ────────────────────────────────────────────────────────────────
export function veMatTruoc(d, lo, aspect, SS = 1) {
  const { cv, c, W, H } = khung(aspect, SS), m = mauHop(d), kieu = (bamMa(d) >>> 5) % 6, p = W * 0.065, U = Math.min(W, H * 0.92), tb = quyCach(d).loai === 'thietbi';   // U: đơn vị cỡ chữ, để hộp bè ngang không chồng dòng
  c.fillStyle = m.nen; c.fillRect(0, 0, W, H);
  const ten = String(d.brand || d.name || '').trim(), hl = String(d.strength || '').trim(), hoat = tach(d.activeIngredient || d.generic);
  const coHL = hlGon(hl) && !ten.toLowerCase().includes(hl.toLowerCase());
  const dayChan = H * 0.17, yChan = H - dayChan;
  // nền theo từng kiểu, phần chữ tên thuốc luôn nằm trên mảng một màu
  let yTen = H * 0.2, mauTen = m.chinh, mauPhu = '#4a5666', nenTen = null;
  const cong = (y0, y1, y2, mau) => { c.fillStyle = mau; c.beginPath(); c.moveTo(0, y0); c.bezierCurveTo(W * 0.35, y1, W * 0.6, y2, W, y0 - H * 0.05); c.lineTo(W, yChan); c.lineTo(0, yChan); c.closePath(); c.fill(); };
  if (kieu === 0) { cong(H * 0.66, H * 0.56, H * 0.78, m.phu); cong(H * 0.71, H * 0.62, H * 0.84, m.chinh); }
  else if (kieu === 1) { c.fillStyle = m.chinh; c.fillRect(0, 0, W, H * 0.44); c.fillStyle = m.phu; c.fillRect(0, H * 0.44, W, H * 0.018); mauTen = '#fff'; mauPhu = '#fff'; nenTen = m.chinh; }
  else if (kieu === 2) { c.fillStyle = m.phu; c.beginPath(); c.moveTo(0, H * 0.8); c.lineTo(W, H * 0.5); c.lineTo(W, yChan); c.lineTo(0, yChan); c.fill(); c.fillStyle = m.chinh; c.beginPath(); c.moveTo(0, yChan); c.lineTo(W, H * 0.6); c.lineTo(W, yChan); c.fill(); }
  else if (kieu === 3) { c.fillStyle = m.chinh; c.fillRect(0, 0, W * 0.035, yChan); c.fillStyle = m.phu; c.fillRect(W * 0.035, 0, W * 0.014, yChan); c.globalAlpha = 0.22; c.beginPath(); c.arc(W * 0.98, H * 0.66, W * 0.46, 0, 7); c.fill(); c.globalAlpha = 1; }
  else if (kieu === 4) { c.fillStyle = m.chinh; c.fillRect(0, 0, W, H * 0.03); const g = c.createLinearGradient(0, H * 0.5, 0, yChan); g.addColorStop(0, `${m.phu}00`); g.addColorStop(1, `${m.phu}aa`); c.fillStyle = g; c.fillRect(0, H * 0.5, W, yChan - H * 0.5); }
  else { c.fillStyle = m.chinh; c.fillRect(0, H * 0.455, W, H * 0.045); c.fillStyle = m.phu; c.fillRect(0, H * 0.5, W, H * 0.014); }
  // hàng trên cùng: Rx và quy cách
  const xc = kieu === 3 ? p * 1.25 : p, rc = W - xc - p, yTop = H * 0.075, tr = nenTen ? '#fff' : DO;
  c.textAlign = 'left';
  if (d.isRx) { c.fillStyle = tr; c.font = `900 ${U * 0.085}px Georgia, serif`; c.fillText('Rx', xc, yTop); const x = xc + U * 0.135; c.font = `bold ${U * 0.045}px ${F}`; c.fillText('Thuốc kê đơn', x, yTop - U * 0.008); }
  c.fillStyle = nenTen ? '#fff' : '#4a5666'; c.textAlign = 'right';
  const qc = String(tb ? '' : d.pack || d.packaging || '').replace(/[;.]\s*$/, ''); vuaChu(c, qc, rc * (d.isRx ? 0.52 : 0.9), U * 0.045, '600', 5); c.fillText(qc, W - p, yTop - U * 0.008);
  // tên thuốc: một hoặc hai dòng
  c.textAlign = 'left'; c.fillStyle = mauTen;
  let co = vuaChu(c, ten, rc, U * 0.17, '900', 4), dong = [ten];
  if (co < U * 0.105 && ten.includes(' ')) { const w = ten.split(' '); let tot = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), k = Math.min(vuaChu(c, a, rc, U * 0.14, '900', 4), vuaChu(c, b, rc, U * 0.14, '900', 4)); if (!tot || k > tot.k) tot = { k, d: [a, b] }; } if (tot.k > co) { co = tot.k; dong = tot.d; } }
  c.font = `900 ${co}px ${F}`; let y = Math.max(yTen - (dong.length > 1 ? co * 0.35 : 0), yTop + co * 0.92);
  for (const t of dong) { c.fillText(t, xc, y); y += co * 1.02; }
  y += H * 0.012 - co * 0.25;
  if (coHL) { const s = vuaChu(c, hl, rc * 0.9, U * 0.075, 'bold', 5); const r = c.measureText(hl).width; c.fillStyle = nenTen ? '#fff' : m.chinh; c.beginPath(); c.roundRect(xc, y - s * 0.3, r + s * 0.9, s * 1.4, s * 0.3); c.fill(); c.fillStyle = nenTen ? m.chinh : '#fff'; c.fillText(hl, xc + s * 0.45, y + s * 0.75); y += s * 1.75; }
  // hoạt chất ngay dưới tên khi không quá hai hoạt chất
  if (hoat.length && hoat.length < 3) { c.fillStyle = mauPhu; c.font = `600 ${U * 0.052}px ${F}`; y += U * 0.035; for (const t of hoat.flatMap((h) => xuongDong(c, h, rc, 2)).slice(0, 3)) { if (y > H * (nenTen ? 0.425 : 0.445)) break; c.fillText(t, xc, y); y += U * 0.062; } }
  // hình và dạng bào chế
  const nenToi = kieu === 0, yH = H * (kieu === 1 ? 0.6 : 0.605); veMinhHoa(c, d, W * 0.66, yH, U * 0.2, m);
  const dang = String(tb ? '' : d.form || ''); c.font = `bold ${U * 0.054}px ${F}`; const dd = xuongDong(c, dang, rc * 0.44, 3); let yd = yH - ((dd.length - 1) * U * 0.062) / 2;
  if (nenToi) yd -= H * 0.03; c.fillStyle = '#26313f'; for (const t of dd) { c.fillText(t, xc, yd); yd += U * 0.062; }
  const luu = dongLuuY(d); if (luu.length) { const t = luu[0].toUpperCase(), s = vuaChu(c, t, W * 0.5, U * 0.042, 'bold', 5), r = c.measureText(t).width + s * 1.1, yy = yChan - s * 2.1; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(xc, yy, r, s * 1.65, s * 0.25); c.fill(); c.strokeStyle = DO; c.lineWidth = s * 0.09; c.stroke(); c.fillStyle = DO; c.fillText(t, xc + s * 0.55, yy + s * 1.18); }
  // chân nhãn: số lô, hạn dùng, nhà sản xuất, khuyến cáo
  c.fillStyle = '#ffffff'; c.fillRect(0, yChan, W, dayChan); c.fillStyle = m.chinh; c.fillRect(0, yChan, W, H * 0.006);
  const r1 = W - 2 * p; c.textAlign = 'left'; let yc = yChan + dayChan * 0.27; const s1 = U * 0.045;
  c.fillStyle = '#1c2633'; const t1 = `Số lô SX: ${lo.lot}    HD: ${lo.exp}`; vuaChu(c, t1, r1, s1, 'bold', 5); c.fillText(t1, p, yc); yc += dayChan * 0.23;
  c.fillStyle = '#4a5666'; const nsx = String(d.manufacturer || '').replace(/^[—–-]+$/, '') ? `SX: ${d.manufacturer}` : ''; if (nsx) { c.font = `500 ${U * 0.036}px ${F}`; c.fillText(xuongDong(c, nsx, r1, 1)[0], p, yc); } yc += dayChan * 0.21;
  c.fillStyle = '#26313f'; const t2 = tb ? 'Đọc kỹ hướng dẫn sử dụng trước khi dùng.' : 'Để xa tầm tay trẻ em. Đọc kỹ hướng dẫn sử dụng trước khi dùng.'; vuaChu(c, t2, r1, U * 0.036, '600', 4); c.fillText(t2, p, yc);
  return cv;
}

// ── mặt sau: đủ trường nhãn bao bì ngoài ─────────────────────────────────────
export function veMatSau(d, lo, aspect, SS = 1) {
  const { cv, c, W, H } = khung(aspect, SS), m = mauHop(d), p = W * 0.055, r = W - 2 * p, dau = H * 0.085, cuoi = H * 0.15;
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = m.chinh; c.fillRect(0, 0, W, dau);
  const ten = String(d.brand || d.name || ''); c.fillStyle = '#fff'; c.textAlign = 'left'; const s0 = vuaChu(c, ten, r * (d.isRx ? 0.82 : 1), dau * 0.55, '800', 5); c.fillText(ten, p, dau * 0.5 + s0 * 0.36);
  if (d.isRx) { c.textAlign = 'right'; c.font = `900 ${dau * 0.55}px Georgia, serif`; c.fillText('Rx', W - p, dau * 0.68); c.textAlign = 'left'; }
  const tb = quyCach(d).loai === 'thietbi', nhap = d.country && !/việt\s*nam/i.test(d.country), muc = [
    ['Thành phần', d.activeIngredient || d.generic], ['Dạng bào chế', tb ? '' : d.form], ['Quy cách', tb ? '' : d.packaging || d.pack],
    ['Chỉ định, cách dùng, chống chỉ định', tb ? '' : 'Xem tờ hướng dẫn sử dụng thuốc.'], ['Số giấy đăng ký lưu hành', d.regNo || d.sdk], ['Số lô SX', lo.lot], ['NSX', d.mfgDate], ['HD', lo.exp],
    ['Bảo quản', d.storage || 'Nơi khô, dưới 30°C, tránh ánh sáng.'], ['Cơ sở sản xuất', d.manufacturer], ['Xuất xứ', nhap ? d.country : ''],
  ].filter((x) => String(x[1] || '').trim());
  const ve = (s, that) => { let y = dau + s * 1.5; for (const [k, v] of muc) { c.font = `bold ${s}px ${F}`; const kk = `${k}: `, wk = c.measureText(kk).width; if (that) { c.fillStyle = '#5a6675'; c.fillText(kk, p, y); } c.font = `600 ${s}px ${F}`; c.fillStyle = '#1c2633'; let l = '', dx = wk; for (const w of String(v).split(/\s+/)) { const t = l ? `${l} ${w}` : w; if (l && dx + c.measureText(t).width > r) { if (that) c.fillText(l, p + dx, y); y += s * 1.24; dx = 0; l = w; } else l = t; } if (that) c.fillText(l, p + dx, y); y += s * 1.5; } return y; };
  let s = W * 0.052; while (s > 5 && ve(s, false) > H - cuoi) s -= 0.25; ve(s, true);
  // mã vạch EAN-13 vẽ đúng quy tắc vạch từ mã trong danh mục
  const ma = String(d.barcode || '').replace(/\D/g, ''), yb = H - cuoi * 0.95;
  if (ma.length === 13) { const A = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], cl = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][+ma[0]], nb = (z) => [...z].map((x) => (x === '1' ? '0' : '1')).join(''); let b = '101'; for (let i = 1; i < 7; i++) b += cl[i - 1] === 'L' ? A[+ma[i]] : [...nb(A[+ma[i]])].reverse().join(''); b += '01010'; for (let i = 7; i < 13; i++) b += nb(A[+ma[i]]); b += '101'; const u = (W * 0.4) / 95; c.fillStyle = '#111'; [...b].forEach((z, i) => { if (z === '1') c.fillRect(p + i * u, yb, u, cuoi * 0.42); }); c.font = `600 ${W * 0.034}px ${F}`; c.fillText(ma, p, yb + cuoi * 0.42 + W * 0.036); }
  c.fillStyle = DO; c.textAlign = 'right'; c.font = `bold ${W * 0.036}px ${F}`; let y = yb + W * 0.036; for (const t of ['Để xa tầm tay trẻ em.', 'Đọc kỹ hướng dẫn sử dụng', 'trước khi dùng.']) { c.fillText(t, W - p, y); y += W * 0.045; }
  c.fillStyle = m.chinh; c.fillRect(0, H - cuoi * 0.24, W, cuoi * 0.24); c.fillStyle = '#fff'; c.textAlign = 'center'; const ghiChu = 'Dữ liệu mô phỏng CBS – Chỉ dùng cho đào tạo dược'; vuaChu(c, ghiChu, r, W * 0.034, '600', 4); c.fillText(ghiChu, W / 2, H - cuoi * 0.08);
  return cv;
}

// ── mặt bên: chữ chạy dọc như hộp thật ───────────────────────────────────────
export function veMatBen(d, lo, aspect, SS = 1) {
  const { cv, c, W, H } = khung(aspect, SS, 42000), m = mauHop(d);
  c.fillStyle = m.nen; c.fillRect(0, 0, W, H); c.fillStyle = m.chinh; c.fillRect(0, 0, W, H * 0.05); c.fillRect(0, H * 0.95, W, H * 0.05); c.fillStyle = m.phu; c.fillRect(0, H * 0.05, W, H * 0.01);
  c.translate(W / 2, H / 2); c.rotate(-Math.PI / 2); c.textAlign = 'left'; const L = H * 0.84, x = -L / 2;
  const ten = [d.brand || d.name, d.strength && !String(d.brand || d.name).includes(d.strength) ? d.strength : ''].filter(Boolean).join(' ');
  c.fillStyle = m.chinh; vuaChu(c, ten, L, W * 0.26, '900', 5); c.fillText(ten, x, -W * 0.14);
  c.fillStyle = '#4a5666'; c.font = `600 ${W * 0.105}px ${F}`; c.fillText(xuongDong(c, d.activeIngredient || d.generic || '', L, 1)[0] || '', x, W * 0.02);
  c.fillStyle = '#1c2633'; const t = `Số lô SX: ${lo.lot}   NSX: ${d.mfgDate || '—'}   HD: ${lo.exp}`; vuaChu(c, t, L, W * 0.115, 'bold', 4); c.fillText(t, x, W * 0.19);
  const k = `SĐK: ${d.regNo || d.sdk || '—'}`; vuaChu(c, k, L, W * 0.1, '600', 4); c.fillText(k, x, W * 0.34);
  return cv;
}
/** Nắp hộp: tên thuốc và số lô, hạn dùng đóng ở đầu hộp. */
export function veNap(d, lo, aspect, SS = 2) {
  const { cv, c, W, H } = khung(aspect, SS, 30000), m = mauHop(d); c.fillStyle = m.chinh; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.fillStyle = '#fff';
  const ten = String(d.brand || d.name || ''); vuaChu(c, ten, W * 0.88, H * 0.3, '800', 5); c.fillText(ten, W / 2, H * 0.48); const t = `LÔ ${lo.lot}  HD ${lo.exp}`; vuaChu(c, t, W * 0.88, H * 0.16, '600', 5); c.fillText(t, W / 2, H * 0.76);
  return cv;
}

// ── bao bì trực tiếp ─────────────────────────────────────────────────────────
/** Nhãn trên gói, lọ, tuýp, ống. */
export function veTiepXuc(d, lo, aspect, SS = 2, bien = 0) {
  const { cv, c, W, H } = khung(aspect, SS, 70000), m = mauHop(d), p = bien ? W * bien : Math.min(W, H) * 0.08, r = W - 2 * p, dai = H * 0.4;
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = m.chinh; c.fillRect(0, 0, W, dai); c.fillStyle = m.phu; c.fillRect(0, dai, W, H * 0.025);
  const ten = String(d.brand || d.name || ''), hl = String(d.strength || ''); c.textAlign = 'left'; c.fillStyle = '#fff';
  const s = Math.min(vuaChu(c, ten, r, H * 0.2, '900', 5), W * 0.2); c.font = `900 ${s}px ${F}`; c.fillText(ten, p, dai * 0.5);
  if (hl && !ten.toLowerCase().includes(hl.toLowerCase())) { vuaChu(c, hl, r, Math.min(H * 0.09, W * 0.11), '700', 4); c.fillText(hl, p, dai * 0.86); }
  const dong = [[tach(d.activeIngredient || d.generic).slice(0, 3).join('; '), '600'], [d.form, '500'], [`SĐK: ${d.regNo || d.sdk || '—'}`, '500'], [`Số lô: ${lo.lot}   HD: ${lo.exp}`, 'bold'], [d.manufacturer, '500']].filter((x) => x[0]);
  const co = Math.min((H - dai) / 8, W * 0.075); let y = dai + H * 0.025 + co * 1.35; c.fillStyle = '#26313f';
  for (const [t, dam] of dong) { vuaChu(c, t, r, co, dam, co * 0.62); c.fillText(xuongDong(c, t, r, 1)[0], p, y); y += (H - y) / Math.max(1.6, dong.length) > co * 1.2 ? co * 1.32 : co * 1.2; }
  return cv;
}
/** Mặt nhôm của vỉ: tên thuốc in lặp, số lô và hạn dùng dập ở đầu bên phải. */
export function veLungVi(d, lo, aspect, hang = 2, SS = 2) {
  const { cv, c, W, H } = khung(aspect, SS, 130000), m = mauHop(d), dau = W * 0.075;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#dfe4e9'); g.addColorStop(0.5, '#f1f4f6'); g.addColorStop(1, '#d5dbe1'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const ten = joinTen(d), hoat = tach(d.activeIngredient || d.generic).slice(0, 2).join('; '), nsx = String(d.manufacturer || ''), Wn = W - dau, cot = 2, n = Math.max(2, hang + 1), cao = H / n, rong = Wn / cot;
  c.textAlign = 'center';
  for (let j = 0; j < n; j++) for (let i = 0; i < cot; i++) {
    const x = (i + 0.5) * rong, y = j * cao, w = rong * 0.88;
    c.fillStyle = m.chinh; const s = vuaChu(c, ten, w, cao * 0.3, '900', 4); c.fillText(ten, x, y + cao * 0.4);
    c.fillStyle = '#33404f'; if (hoat) { vuaChu(c, hoat, w, Math.min(cao * 0.17, s * 0.8), '600', 4); c.fillText(xuongDong(c, hoat, w, 1)[0], x, y + cao * 0.62); }
    if (nsx) { vuaChu(c, nsx, w, cao * 0.13, '500', 4); c.fillText(xuongDong(c, nsx, w, 1)[0], x, y + cao * 0.82); }
  }
  c.save(); c.translate(W - dau * 0.3, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = '#111a26'; const t = `LÔ ${lo.lot}   HD ${lo.exp}`; vuaChu(c, t, H * 0.92, dau * 0.62, '700', 4); c.fillText(t, 0, 0); c.restore();
  return cv;
}
// Hàm lượng một hoạt chất, ghi gọn được cạnh tên. Thuốc phối hợp thì cột này trống hoặc lẫn tên hoạt chất.
const hlGon = (h) => h && h.length <= 22 && !/[a-zà-ỹ]{5,}/i.test(h);
const joinTen = (d) => { const a = String(d.brand || d.name || '').trim(), b = String(d.strength || '').trim(); if (!hlGon(b) || a.toLowerCase().includes(b.toLowerCase())) return a; const m = a.match(/^(.*\S)\s+(\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|ml)?)$/i), g = (x) => x.toLowerCase().replace(/\s/g, ''); return `${m && g(b).startsWith(g(m[2])) ? m[1] : a} ${b}`; };
/** Tên ghi trên bao ra lẻ: thuốc phối hợp phải kèm từng hoạt chất và hàm lượng. */
const tenNhan = (d) => { const hc = tach(d.activeIngredient || d.generic).join('; '); return hlGon(String(d.strength || '').trim()) || !/\d/.test(hc) ? joinTen(d) : `${joinTen(d)} (${hc.length > 110 ? `${hc.slice(0, 108).replace(/\s\S*$/, '')}…` : hc})`; };
export { joinTen, tenNhan };

// 'pink' là mã cũ của bao thuốc kiểm soát đặc biệt (đã ghi trong các lượt thực hành); từ 25/12/2026 bao này màu xanh dương.
export const BAO = {
  white: { ten: 'Bao trắng', giay: '#ffffff', hong: '#dfe3e7', vien: '#a9b3bd', chu: '#14191f', dau: '' },
  yellow: { ten: 'Bao vàng', giay: '#ffe45c', hong: '#e6c23a', vien: '#c79a17', chu: '#14191f', dau: 'THUỐC DÙNG NGOÀI', mauDau: '#c8202b' },
  pink: { ten: 'Bao xanh', giay: '#62b8ef', hong: '#3f97d0', vien: '#2a78ac', chu: '#10161d', dau: 'THUỐC PHẢI KIỂM SOÁT ĐẶC BIỆT', mauDau: '#0b2f7a' },
  zip: { ten: 'Túi zip kín', giay: '#ffffff', hong: '#dfe3e7', vien: '#a9b3bd', chu: '#14191f', dau: '' },
};
export const TRUONG = 'Trường Cao đẳng Y tế Hà Nội', LOGO_URL = '/img/gpp/logo-cdyt-hanoi.jpg';
const LOGO = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: LOGO_URL });
/** Logo tròn của trường, tâm (x, y), bán kính r. Ảnh chưa tải xong thì vẽ bù rồi gọi cv.khiCoLogo. */
export function veLogo(c, x, y, r, cv = c.canvas) {
  if (!LOGO) return; const k = r / 93.5, ve = () => { c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip(); c.drawImage(LOGO, x - 112 * k, y - 112.5 * k, 225 * k, 225 * k); c.restore(); };
  if (LOGO.complete && LOGO.naturalWidth) return ve(); const m = c.getTransform(); LOGO.addEventListener('load', () => { c.save(); c.setTransform(m); ve(); c.restore(); cv.khiCoLogo?.(); }, { once: true });
}
/** Mặt trước bao bì ra lẻ theo mẫu của trường: logo, thông tin nhà thuốc, tiêu đề và đúng bốn dòng. nd = {ten, lieu, han, luuY}, null = bao chưa ghi. */
export function veNhanBao(loai, nd, nhathuoc, aspect, SS = 2, cv0 = null) {
  const { cv, c, W, H } = khung(aspect, SS, 110000), b = BAO[loai] || BAO.white, p = W * 0.07, r = W - 2 * p; cv.trong = !nd; nd = nd || {};
  if (cv0) { cv0.width = cv.width; cv0.height = cv.height; } const dich = cv0 || cv, x2 = cv0 ? cv0.getContext('2d') : c; if (cv0) x2.scale(cv.width / W, cv.height / H);
  const k = x2; k.textBaseline = 'alphabetic'; k.fillStyle = b.giay; k.fillRect(0, 0, W, H); k.strokeStyle = b.vien; k.lineWidth = W * 0.008; k.strokeRect(W * 0.004, W * 0.004, W * 0.992, H - W * 0.008);
  const R = W * 0.078, lx = p + R * 0.9, ly = H * 0.045 + R; veLogo(k, lx, ly, R, dich);
  const tx = lx + R * 1.25, tr = W - p * 0.7 - tx, tg = tx + tr / 2; k.fillStyle = b.chu; k.textAlign = 'center';
  [[nhathuoc.name.toUpperCase(), '900', 0.05, -0.62], [TRUONG.toUpperCase(), '900', 0.05, 0.12], [`Số điện thoại: ${nhathuoc.phone}`, '600', 0.043, 0.82]].forEach(([t, d, co, dy]) => { vuaChu(k, t, tr, W * co, d, 5); k.fillText(t, tg, ly + dy * R + W * 0.012); });
  let y = ly + R + H * 0.085; vuaChu(k, 'BAO BÌ RA LẺ', r, W * 0.096, '900', 6); k.fillText('BAO BÌ RA LẺ', W / 2, y); y += H * 0.055;
  if (b.dau) { k.fillStyle = b.mauDau; vuaChu(k, b.dau, r, W * 0.058, '900', 6); k.fillText(b.dau, W / 2, y); } k.textAlign = 'left'; y += H * 0.075;
  const ten = String(nd.ten || ''), muc = [['Tên thuốc, nồng độ/hàm lượng:', nd.ten, 1, ten.length > 90 ? 4 : ten.length > 40 ? 3 : 2], ['- Cách dùng, liều dùng:', nd.lieu, 1, 3], ['- Hạn dùng:', nd.han, 0, 1], ['*Lưu ý:', nd.luuY, 0, 2]];
  const cho = muc.reduce((a, m) => a + (m[2] ? (m[1] ? m[3] : 2) : m[1] ? m[3] : 1), 0), dg = Math.min(H * 0.092, (H * 0.965 - y) / Math.max(1, cho - 0.55)), s = Math.min(dg * 0.62, W * 0.052);
  for (const [nh, v, xuong, td] of muc) {
    k.font = `600 ${s}px ${F}`; k.fillStyle = b.chu; k.fillText(nh, p, y); let x = p + k.measureText(`${nh} `).width; if (xuong) { y += dg; x = p; }
    if (v) { k.font = `${xuong && nh[0] === 'T' ? '900' : '700'} ${s * 1.06}px ${F}`; const ds = xuongDong(k, v, W - p - x, xuong ? td - 1 : td); k.fillStyle = '#0d2350'; ds.forEach((t, i) => k.fillText(t, i ? p : x, y + i * dg)); y += dg * ds.length; }
    else { k.save(); k.fillStyle = b.chu; for (let q = x; q < W - p; q += s * 0.27) { k.beginPath(); k.arc(q, y - s * 0.02, s * 0.062, 0, 7); k.fill(); } k.restore(); y += dg; }
  }
  dich.trong = cv.trong; return dich;
}
