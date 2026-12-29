// Công thức điện từ dùng chung cho Lab Vật lý đại cương (không vẽ gì, chạy được cả trong Node để kiểm).
// Đơn vị SI trừ khi ghi khác. Bài kiểm đối chiếu nghiệm giải tích: tests/unit/dien-tu.test.mjs
const { PI, sin, cos, sqrt, log, log10, log2, exp, abs, min, hypot } = Math, TAU = 2 * PI;
export const MU0 = 1.25663706212e-6, C0 = 299792458, EPS0 = 8.8541878128e-12, KB = 1.380649e-23;
/** Tỉ số từ hồi chuyển của proton chia 2π: 42,577 MHz mỗi tesla. */
export const GAMMA = 42.577478518e6;

// ── CUỘN DÂY VÀ CẢM ỨNG ───────────────────────────────────────────────────
/** Hỗ cảm hai vòng dây tròn song song (bán kính a, b; cách nhau d; tâm lệch r), tích phân Neumann. */
export function hoCamVong(a, b, d, r = 0, n = 96) {
  let s = 0;
  if (!r) { for (let i = 0; i < n * 4; i++) { const p = TAU * (i + 0.5) / (n * 4); s += cos(p) / sqrt(a * a + b * b + d * d - 2 * a * b * cos(p)); } return MU0 * a * b / 2 * s * TAU / (n * 4); }
  for (let i = 0; i < n; i++) { const p = TAU * i / n, x = a * cos(p), y = a * sin(p); for (let j = 0; j < n; j++) { const q = TAU * (j + 0.5) / n, u = r + b * cos(q) - x, v = b * sin(q) - y; s += cos(p - q) / sqrt(u * u + v * v + d * d); } }
  return MU0 * a * b / (4 * PI) * s * (TAU / n) ** 2;
}
/** Cuộn dây phẳng: danh sách bán kính từng vòng. */
export const vongDay = (rt, rn, n) => Array.from({ length: n }, (_, i) => rt + (rn - rt) * (i + 0.5) / n);
/** Hỗ cảm hai cuộn phẳng. */
export function hoCam(A, B, d, r = 0, n = 40) { let s = 0; for (const a of A) for (const b of B) s += hoCamVong(a, b, d, r, n); return s; }
/** Tự cảm cuộn phẳng dây tròn bán kính w: tự cảm từng vòng cộng hỗ cảm giữa các vòng. */
export function tuCam(A, w) { let s = 0; A.forEach((a, i) => { s += MU0 * a * (log(8 * a / w) - 1.75); for (let j = 0; j < i; j++) s += 2 * hoCamVong(a, A[j], 0, 0, 200); }); return s; }
/** Cảm ứng từ của một vòng dây tròn (trục y, tâm gốc) tại (ρ, y): [Bρ, By]. */
export function bVong(a, I, rho, y, n = 72) {
  let br = 0, by = 0; const k = MU0 * I * a / (4 * PI) * TAU / n;
  for (let i = 0; i < n; i++) { const c = cos(TAU * (i + 0.5) / n), q = (rho * rho + a * a + y * y - 2 * rho * a * c) ** 1.5; br += y * c / q; by += (a - rho * c) / q; }
  return [br * k, by * k];
}
export const bCuon = (A, I, rho, y, n) => A.reduce((s, a) => { const b = bVong(a, I, rho, y, n); return [s[0] + b[0], s[1] + b[1]]; }, [0, 0]);
/** Đường sức từ trong mặt phẳng chứa trục, bắt đầu từ (rho0, y0), đi hết một vòng hoặc ra khỏi khung. */
export function duongSuc(B, rho0, y0, buoc, xa, toi = 900) {
  const P = [[rho0, y0]]; let r = rho0, y = y0;
  const h = (a, b) => { const v = B(abs(a), b), m = hypot(...v) || 1; return [(a < 0 ? -v[0] : v[0]) / m, v[1] / m]; };
  for (let i = 0; i < toi; i++) {
    const k1 = h(r, y), k2 = h(r + buoc / 2 * k1[0], y + buoc / 2 * k1[1]), k3 = h(r + buoc / 2 * k2[0], y + buoc / 2 * k2[1]), k4 = h(r + buoc * k3[0], y + buoc * k3[1]);
    r += buoc / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += buoc / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); P.push([r, y]);
    if (hypot(r, y) > xa) break; if (i > 8 && hypot(r - rho0, y - y0) < buoc * 0.8) { P.push([rho0, y0]); break; }
  } return P;
}
/** Hiệu suất lớn nhất của hai cuộn cộng hưởng ghép nhau. */
export const hieuSuatMax = (k, q1, q2) => { const x = k * k * q1 * q2; return x / (1 + sqrt(1 + x)) ** 2; };
/** Sạc không dây, bù nối tiếp hai phía, tải Rt ở phía thu. Đế tự tăng dòng tới Imax để giữ đủ công suất P. (dòng, áp: hiệu dụng) */
export function sacKhongDay({ M, w, R1, R2, Rt, P, Imax }) {
  const I2can = sqrt(P / Rt), I1can = M > 0 ? I2can * (Rt + R2) / (w * M) : Infinity, I1 = min(I1can, Imax), e2 = w * M * I1, I2 = e2 / (Rt + R2), Pr = I2 * I2 * Rt, mat1 = I1 * I1 * R1, mat2 = I2 * I2 * R2;
  return { I1, I2, e2, Pr, mat1, mat2, hs: Pr / (Pr + mat1 + mat2) };
}

// ── ĐỘNG CƠ ───────────────────────────────────────────────────────────────
export const lucTu = (B, I, l, goc = PI / 2) => B * I * l * sin(goc);
/** Mô-men khung dây N vòng, diện tích S; goc là góc giữa pháp tuyến khung và B. */
export const moMenKhung = (N, B, I, S, goc) => N * B * I * S * sin(goc);
/** Động cơ một chiều nam châm vĩnh cửu ở trạng thái ổn định: U = IR + Kω, KI = Mc + bω. */
export function dongCo1C({ U, R, K, Mc = 0, b = 0 }) { let w = (K * U / R - Mc) / (b + K * K / R); if (w < 0) w = 0; const I = (U - K * w) / R; return { w, I, M: K * I, Pdien: U * I, Pco: Mc * w, Pnhiet: I * I * R }; }
export const tocDoDongBo = (f, p) => 60 * f / p;
/** Từ trường tổng của ba cuộn đặt lệch 120°, cấp điện ba pha (thu = -1 khi đảo hai pha). */
export function tuTruongQuay(wt, thu = 1) { let x = 0, y = 0; for (let k = 0; k < 3; k++) { const a = TAU * k / 3, i = cos(wt - thu * a); x += i * cos(a); y += i * sin(a); } return [x, y]; }
/** Công thức Kloss: mô-men theo độ trượt. */
export const kloss = (s, Mmax, sm) => (s === 0 ? 0 : 2 * Mmax / (s / sm + sm / s));
/** Độ trượt cân bằng với mô-men cản Mc (nhánh ổn định); null khi quá tải. */
export function doTruot(Mc, Mmax, sm) { if (Mc <= 0) return 0; if (Mc > Mmax) return null; const q = Mmax / Mc; return sm * (q - sqrt(q * q - 1)); }

// ── MÁY BIẾN ÁP, ĐƯỜNG DÂY ────────────────────────────────────────────────
/** Từ thông cực đại trong lõi: U = 4,44 f N Φ. */
export const tuThongMax = (U, f, N) => U / (TAU / sqrt(2) * f * N);
/** Cường độ từ trường cần cho thép silic đạt cảm ứng từ B: tuyến tính rồi tăng vọt khi gần bão hoà (dạng gần đúng). */
export const hThep = (B, Bb = 1.55) => 60 * B + 25 * (abs(B) / Bb) ** 13 * Math.sign(B) * 12;
/** Tỉ lệ công suất mất trên đường dây: P·R/(U·cosφ)². */
export const haoPhi = (P, U, R, cosphi = 1) => P * R / (U * cosphi) ** 2;

// ── SÓNG ĐIỆN TỪ ──────────────────────────────────────────────────────────
export const buocSong = (f) => C0 / f;
/** Giản đồ ăng-ten nửa bước sóng: biên độ theo góc tới trục dây. */
export const anTenNuaSong = (th) => { const s = sin(th); return abs(s) < 1e-9 ? 0 : abs(cos(PI / 2 * cos(th)) / s); };
/** Suy hao trong không gian tự do (dB). */
export const suyHaoTuDo = (d, f) => 20 * log10(4 * PI * d * f / C0);
/** Vật liệu xây dựng theo ITU-R P.2040-3, bảng 3: ε′ = a·f^b, σ = c·f^d (f tính bằng GHz). */
export const VAT_LIEU = { beTong: [5.24, 0, 0.0462, 0.7822], gach: [3.91, 0, 0.0238, 0.16], thachCao: [2.73, 0, 0.0085, 0.9395], go: [1.99, 0, 0.0047, 1.0718], kinh: [6.31, 0, 0.0036, 1.3394] };
/** Suy hao khi sóng vuông góc xuyên qua tấm vật liệu dày d (dB), có tính phản xạ nhiều lần trong tấm. */
export function suyHaoTuong(ten, d, f) {
  const [a, b, c, e] = VAT_LIEU[ten], g = f / 1e9, er = a * g ** b, ei = -17.98 * c * g ** e / g;
  const m = hypot(er, ei), nr = sqrt((m + er) / 2), ni = -sqrt((m - er) / 2);                      // chiết suất phức n = √ε
  const mul = (x, y) => [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]], div = (x, y) => { const q = y[0] ** 2 + y[1] ** 2; return [(x[0] * y[0] + x[1] * y[1]) / q, (x[1] * y[0] - x[0] * y[1]) / q]; };
  const R = div([1 - nr, -ni], [1 + nr, ni]), k = TAU * f / C0 * d, D = exp(k * ni), P = [D * cos(k * nr), -D * sin(k * nr)], R2 = mul(R, R), T = div(mul([1 - R2[0], -R2[1]], P), [1 - mul(R2, mul(P, P))[0], -mul(R2, mul(P, P))[1]]);
  return -20 * log10(hypot(...T));
}
/** Hệ số mảng N ăng-ten cách nhau nửa bước sóng, búp sóng lái tới góc lai (1 khi trúng hướng). */
export function heSoMang(N, goc, lai = 0, cach = 0.5) { const u = PI * cach * (sin(goc) - sin(lai)), m = sin(u); return abs(m) < 1e-9 ? 1 : abs(sin(N * u) / (N * m)); }
/** Tạp âm nhiệt trên băng thông W (dBm), nhiệt độ 290 K, cộng hệ số tạp âm máy thu. */
export const tapAm = (W, NF = 7) => 10 * log10(KB * 290 * W * 1000) + NF;
const erfc = (x) => { const z = abs(x), t = 1 / (1 + z / 2), r = t * exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
export const hamQ = (x) => erfc(x / Math.SQRT2) / 2;
/** Tỉ lệ kí hiệu nhận sai của M-QAM vuông hoặc BPSK theo SNR (Es/N0, không phải dB). */
export const loiKyHieu = (M, snr) => { if (M === 2) return hamQ(sqrt(2 * snr)); const p = 2 * (1 - 1 / sqrt(M)) * hamQ(sqrt(3 * snr / (M - 1))); return 1 - (1 - p) ** 2; };
/** Chòm sao điều chế, mã Gray, công suất trung bình bằng 1: [{x, y, bit}]. */
export function chomSao(M) {
  if (M === 2) return [{ x: -1, y: 0, bit: '0' }, { x: 1, y: 0, bit: '1' }];
  const n = sqrt(M), b = log2(n), k = sqrt(3 / (2 * (M - 1))), g = (i) => (i ^ (i >> 1)).toString(2).padStart(b, '0'), S = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.push({ x: (2 * i - n + 1) * k, y: (2 * j - n + 1) * k, bit: g(i) + g(j) }); return S;
}
/** Wi-Fi 6 (802.11ax), một luồng, khoảng bảo vệ 0,8 µs: [bit mỗi kí hiệu, tỉ lệ mã, độ nhạy tối thiểu ở 20 MHz (dBm)]. */
export const MCS = [[1, 1 / 2, -82], [2, 1 / 2, -79], [2, 3 / 4, -77], [4, 1 / 2, -74], [4, 3 / 4, -70], [6, 2 / 3, -66], [6, 3 / 4, -65], [6, 5 / 6, -64], [8, 3 / 4, -59], [8, 5 / 6, -57], [10, 3 / 4, -54], [10, 5 / 6, -52]];
const SONG_CON = { 20: 234, 40: 468, 80: 980, 160: 1960 };
/** Tốc độ (Mbit/s) và bậc điều chế ứng với mức thu; null khi mất sóng. */
export function tocDoWifi(rssi, W = 20) { const bu = 10 * log10(W / 20); let i = -1; MCS.forEach((m, j) => { if (rssi >= m[2] + bu) i = j; }); return i < 0 ? null : { mcs: i, toc: SONG_CON[W] * MCS[i][0] * MCS[i][1] / 13.6, bit: MCS[i][0] }; }

// ── CỘNG HƯỞNG TỪ ─────────────────────────────────────────────────────────
/** Bz trên trục của cặp vòng dây bán kính r đặt ở ±z0 (chưa nhân μ0·I). */
export const bzCap = (r, z0, z) => r * r / 2 * ((r * r + (z - z0) ** 2) ** -1.5 + (r * r + (z + z0) ** 2) ** -1.5);
/** Dòng của ba cặp cuộn chính để từ trường bằng nhau tại ba điểm Z trên trục, khi đã có cặp cuộn chắn [r, z0, dòng]. Từ trường ở tâm bằng 1. */
export function canCuon(P, chan, Z) {
  const A = Z.map((z) => P.map(([r, q]) => bzCap(r, q, z))), b = Z.map((z) => 1 - chan[2] * bzCap(chan[0], chan[1], z)), d = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  return [0, 1, 2].map((k) => d(A.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)))) / d(A));
}
export const larmor = (B) => GAMMA * B;
/** Tỉ lệ proton dư ra theo chiều B ở nhiệt độ T: tanh(hf/2kT). */
export const phanCuc = (B, T = 310) => Math.tanh(6.62607015e-34 * larmor(B) / (2 * KB * T));
/** Quay vectơ từ hoá quanh trục x (xung RF trong hệ quay). */
export const xungRF = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), -y * sin(a) + z * cos(a)];
/** Hồi phục T1, T2 sau thời gian t (cùng đơn vị). */
export const hoiPhuc = ([x, y, z], t, T1, T2, M0 = 1) => [x * exp(-t / T2), y * exp(-t / T2), M0 + (z - M0) * exp(-t / T1)];
/** Tín hiệu ảnh spin-echo. */
export const tinHieu = ({ pd, T1, T2 }, TR, TE) => pd * (1 - exp(-TR / T1)) * exp(-TE / T2);
/** Bề dày lát cắt (m) theo dải tần xung RF (Hz) và độ mạnh gradient (T/m). */
export const beDayLat = (df, G) => df / (GAMMA * G);
/** Biến đổi Fourier nhanh tại chỗ, độ dài luỹ thừa của 2. */
export function fft(re, im, nguoc = false) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (nguoc ? TAU : -TAU) / l, wr = cos(a), wi = sin(a); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let j = 0; j < l / 2; j++) { const p = i + j, q = p + l / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr]; } } }
  if (nguoc) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
/** FFT hai chiều ảnh n×n (Float64Array), tại chỗ. */
export function fft2(re, im, n, nguoc = false) {
  for (let y = 0; y < n; y++) fft(re.subarray(y * n, y * n + n), im.subarray(y * n, y * n + n), nguoc);
  const a = new Float64Array(n), b = new Float64Array(n); for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { a[y] = re[y * n + x]; b[y] = im[y * n + x]; } fft(a, b, nguoc); for (let y = 0; y < n; y++) { re[y * n + x] = a[y]; im[y * n + x] = b[y]; } }
}
