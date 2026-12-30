// Công thức cho các phòng khoa học tự nhiên phổ thông. Thuần số, không đụng tới 3D nên kiểm tra được bằng node --test.
const { PI, sin, cos, sqrt, hypot, sinh, cosh, floor, max } = Math;
export const G = 9.8, R = 8.314, NA = 6.02214076e23, KB = 1.380649e-23;

// ── con lắc lò xo ──
export const chuKiLoXo = (m, k) => 2 * PI * sqrt(m / k);
/** Một bước Runge–Kutta bậc 4 của m·a = −k(x − Y·sinωt) − b·v. s = [x, v]. */
export function buocLoXo(s, { m, k, b = 0, Y = 0, w = 0 }, t, h) {
  const a = (x, v, q) => (-k * (x - Y * sin(w * q)) - b * v) / m, [x, v] = s, k1 = v, l1 = a(x, v, t), k2 = v + h / 2 * l1, l2 = a(x + h / 2 * k1, k2, t + h / 2), k3 = v + h / 2 * l2, l3 = a(x + h / 2 * k2, k3, t + h / 2), k4 = v + h * l3, l4 = a(x + h * k3, k4, t + h);
  s[0] = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); s[1] = v + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4); return s;
}
/** Biên độ dao động cưỡng bức khi đã ổn định. */
export const bienDoCuongBuc = ({ m, k, b, Y, w }) => k * Y / m / hypot(k / m - w * w, b * w / m);

// ── va chạm một chiều; e: hệ số phục hồi (1 đàn hồi, 0 dính nhau) ──
export const vaCham = (m1, v1, m2, v2, e = 1) => { const p = m1 * v1 + m2 * v2, M = m1 + m2, d = e * (v1 - v2); return [(p - m2 * d) / M, (p + m1 * d) / M]; };

// ── chất khí ──
export const apSuat = (n, T, V) => n * R * T / V;
export const theTich = (n, T, p) => n * R * T / p;
/** Tốc độ căn quân phương của phân tử, M tính theo kg/mol. */
export const tocDoPhanTu = (T, M = 0.029) => sqrt(3 * R * T / M);
export const dongNangPhanTu = (T) => 1.5 * KB * T;
/** Nhiệt độ sau khi nén hay dãn không trao đổi nhiệt. */
export const doanNhiet = (T0, V0, V, g = 1.4) => T0 * (V0 / V) ** (g - 1);

// ── sóng ──
/** Tốc độ sóng dài trên lớp nước nông, h tính bằng mét. */
export const tocDoNuoc = (h) => sqrt(G * h);
/** Số đường cực đại, cực tiểu cắt đoạn nối hai nguồn cùng pha cách nhau a (không kể hai nguồn). */
export const soCucDai = (a, l) => { const q = a / l, n = floor(q - 1e-9); return 2 * max(0, n) + 1; };
export const soCucTieu = (a, l) => 2 * max(0, floor(a / l + 0.5 - 1e-9));
export const bienDoTongHop = (d1, d2, l) => Math.abs(2 * cos(PI * (d2 - d1) / l));
/** Biên độ dây có một đầu rung với biên độ Y, đầu kia cố định, cách đầu rung x. al: tắt dần trên một mét. */
export function bienDoDay(x, { L, f, v, al, Y }) { const k = 2 * PI * f / v, s = (u) => hypot(sin(k * u) * cosh(al * u), cos(k * u) * sinh(al * u)); return Y * s(L - x) / s(L); }
/** Pha của điểm x trên dây so với đầu rung. */
export function phaDay(x, { L, f, v, al }) { const k = 2 * PI * f / v, g = (u) => Math.atan2(-cos(k * u) * sinh(al * u), sin(k * u) * cosh(al * u)); return g(L - x) - g(L); }
export const tocDoDay = (luc, mu) => sqrt(luc / mu);

// ── quang hình ── d, d′, f cùng đơn vị; ảnh thật d′ > 0, ảnh ảo d′ < 0; thấu kính phân kì f < 0
export const viTriAnh = (d, f) => (Math.abs(d - f) < 1e-9 ? Infinity : d * f / (d - f));
export const doPhongDai = (d, f) => -viTriAnh(d, f) / d;
/** Đường kính vệt nhoè trên màn đặt cách thấu kính s, kính rộng D. */
export const vetNhoe = (D, d, f, s) => { const v = viTriAnh(d, f); return Number.isFinite(v) ? D * Math.abs(s - v) / Math.abs(v) : D; };

// ── từ trường ── đơn vị dài: cm; B tính bằng mT. Nam châm và ống dây thay bằng các "từ tích" ở hai mặt đầu.
export const MU0 = 4e-7 * Math.PI, BTD = 0.04;                 // thành phần nằm ngang của từ trường Trái Đất ở Việt Nam ≈ 0,04 mT
/** Cảm ứng từ tại (x,y,z) do các từ tích [x,y,z,q]; q tính bằng mT·cm². */
export const tuTruong = (Q, x, y, z, o = [0, 0, 0]) => { o[0] = o[1] = o[2] = 0; for (const [a, b, c, q] of Q) { const u = x - a, v = y - b, w = z - c, r2 = u * u + v * v + w * w + 0.02, k = q / (r2 * Math.sqrt(r2)); o[0] += k * u; o[1] += k * v; o[2] += k * w; } return o; };
/** Từ tích của một mặt đầu hình chữ nhật (hoặc tròn) vuông góc trục x, tổng q. */
export function matCuc(x, y, z, ry, rz, q, tron = false, n = 5) { const P = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1; if (!tron || u * u + v * v <= 1) P.push([x, y + u * ry, z + v * rz]); } return P.map((p) => [...p, q / P.length]); }
/** Ống dây dài l, bán kính r (cm), N vòng, dòng I (A): B giữa ống (mT). */
export const bGiuaOng = (N, I, l, r) => MU0 * N * I / Math.sqrt((l / 100) ** 2 + 4 * (r / 100) ** 2) * 1000;
/** Từ tích mỗi mặt đầu của ống dây: µ₀·(N/l)·I·S/4π, theo mT·cm². */
export const tuTichOng = (N, I, l, r) => MU0 * N * I / (l / 100) * 1000 * Math.PI * r * r / (4 * Math.PI);

// ── âm thanh ──
export const vAm = (mt, t = 20) => (mt === 'nuoc' ? 1402.4 + 5.01 * t - 0.055 * t * t : mt === 'thep' ? 5100 : 331.3 * Math.sqrt(1 + t / 273.15));   // m/s; thép: thanh dài
/** Mức cường độ âm (dB) ở cách nguồn r mét, biết mức ở 1 m. */
export const mucAm = (L1, r) => L1 - 20 * Math.log10(r);
// ── rơi và quay ──
export const HT = { dat: ['Trái Đất', 9.81, 1.2], trang: ['Mặt Trăng', 1.62, 0], hoa: ['Sao Hoả', 3.71, 0.02] };   // g (m/s²), khối lượng riêng khí quyển (kg/m³)
export const VAT_ROI = { bi: { m: 0.064, A: Math.PI * 0.0125 ** 2, C: 0.47 }, bong: { m: 0.0027, A: Math.PI * 0.02 ** 2, C: 0.47 }, long: { m: 0.0001, A: 0.0008, C: 1.3 } };
/** Một bước rơi có sức cản không khí. s = { y, v } (m, m/s, chiều dương hướng xuống). */
export function buocRoi(s, k, g, rho, dt) { const q = VAT_ROI[k], a = g - 0.5 * rho * q.C * q.A * s.v * Math.abs(s.v) / q.m, v1 = s.v + a * dt; s.y += (s.v + v1) / 2 * dt; s.v = v1; }
export const lucHuongTam = (m, w, r) => m * w * w * r;

// ── mắt thu gọn: một mặt khúc xạ 60 điôp, nhãn cầu chứa đầy môi trường chiết suất 1,336 ──
export const NMAT = 1.336, DMAT = 60, GKINH = 0.012;       // kính đeo cách giác mạc 12 mm
/** Bốn kiểu mắt: tat (điôp, âm là cận), dt: độ điều tiết tối đa (điôp). */
export const MAT = { thuong: ['Mắt bình thường', 0, 10], can: ['Mắt cận', -3, 10], vien: ['Mắt viễn', 3, 10], lao: ['Mắt lão', 0, 1] };
export const dauMat = (k) => NMAT / (DMAT + MAT[k][1]);     // từ giác mạc tới võng mạc (m)
/** Vật cách mắt d (m), kính K điôp. Trả độ điều tiết, chỗ ảnh hội tụ (m sau giác mạc) và độ lệch tiêu còn lại (điôp; dương: ảnh rơi sau võng mạc). */
export function nhinVat(k, d, K = 0) {
  const u = -1 / Math.max(d - GKINH, 0.005) + K, V = K ? u / (1 - GKINH * u) : -1 / d, can = DMAT + MAT[k][1] - DMAT - V, A = Math.min(MAT[k][2], Math.max(0, can));
  return { A, anh: NMAT / (DMAT + A + V), lech: can - A };
}
/** Khoảng nhìn rõ [gần, xa] (m) khi đeo kính K. */
export function khoangRo(k, K = 0) { const f = (A) => { const V = MAT[k][1] - A, u = K ? V / (1 + GKINH * V) - K : V; return u >= -1e-9 ? Infinity : -1 / u + (K ? GKINH : 0); }; return [f(MAT[k][2]), f(0)]; }
/** Đường kính con ngươi (mm) theo độ sáng 0…1. */
export const conNguoi = (s) => 7.5 - 5 * Math.min(1, Math.max(0, s));

// ── phóng xạ ──
/** [kí hiệu, chu kì bán rã (số, đơn vị), loại tia, hạt nhân con] */
export const DONG_VI = { i131: ['¹³¹I', 8.02, 'ngày', 'β⁻', '¹³¹Xe'], rn222: ['²²²Rn', 3.82, 'ngày', 'α', '²¹⁸Po'], co60: ['⁶⁰Co', 5.27, 'năm', 'β⁻', '⁶⁰Ni'], c14: ['¹⁴C', 5730, 'năm', 'β⁻', '¹⁴N'] };
export const conLai = (N0, t, T) => N0 * 2 ** (-t / T);
/** Hệ số suy giảm (1/cm): tia β của ⁹⁰Sr/⁹⁰Y và tia γ 0,662 MeV của ¹³⁷Cs. */
export const SUY_GIAM = { beta: { nhom: 17.9, chi: 75, giay: 5.3 }, gamma: { nhom: 0.202, chi: 1.25, giay: 0.06 } };
/** Phần tia tới được ống đếm: vật liệu dày x (cm), ống cách nguồn r (cm). Tia α dừng sau 3,8 cm không khí hoặc một tờ giấy. */
export function xuyenQua(tia, vl, x, r) {
  const hh = Math.min(1, (2 / r) ** 2); if (tia === 'alpha') return r > 3.8 || (vl !== 'khong' && x > 0) ? 0 : hh;
  if (vl === 'khong') return hh; if (tia === 'beta' && ((vl === 'nhom' && x > 0.41) || (vl === 'chi' && x > 0.1))) return 0; return hh * Math.exp(-SUY_GIAM[tia][vl] * x);
}
