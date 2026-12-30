// Mô hình sinh học dùng cho các phòng phổ thông. Thuần số, có kiểm tra tự động.
export const OSM0 = 300, B0 = 0.4;                          // mOsm/L trong tế bào; phần thể tích không phải nước tự do
/** NaCl g/100 mL → mOsm/L, coi muối phân li hoàn toàn. 0,9% ≈ 308. */
export const osmNaCl = (pt) => pt * 10 / 58.44 * 2000;
/** Thể tích tương đối khi cân bằng nước (Boyle – van 't Hoff). */
export const theTichTB = (osm) => B0 + (1 - B0) * OSM0 / Math.max(osm, 1);
export const VO_HC = 1.6;                                   // hồng cầu căng tròn, vượt mức này thì vỡ
export const loaiDD = (osm) => (osm < OSM0 * 0.95 ? 'Nhược trương' : osm > OSM0 * 1.06 ? 'Ưu trương' : 'Đẳng trương');
/** Hodgkin – Huxley (1952), 6,3 °C, điện thế nghỉ −65 mV. */
export function hh() {
  let V = -65, m = 0.0529, h = 0.5961, n = 0.3177; const e = Math.exp, lt = (x, y) => (Math.abs(x / y) < 1e-6 ? y * (1 - x / y / 2) : x / (e(x / y) - 1));
  const o = { get V() { return V; }, get m() { return m; }, get h() { return h; }, get n() { return n; }, gNa: 0, gK: 0,
    buoc(I, dt) { const am = 0.1 * lt(-(V + 40), 10), bm = 4 * e(-(V + 65) / 18), ah = 0.07 * e(-(V + 65) / 20), bh = 1 / (1 + e(-(V + 35) / 10)), an = 0.01 * lt(-(V + 55), 10), bn = 0.125 * e(-(V + 65) / 80); o.gNa = 120 * m * m * m * h; o.gK = 36 * n ** 4; V += dt * (I - o.gNa * (V - 50) - o.gK * (V + 77) - 0.3 * (V + 54.387)); m += dt * (am * (1 - m) - bm * m); h += dt * (ah * (1 - h) - bh * h); n += dt * (an * (1 - n) - bn * n); return V; } }; return o;
}
/** Đỉnh điện thế (mV) khi kích thích bằng các xung [bắt đầu ms, kéo dài ms, µA/cm²]. */
export function dinhXung(xung, T = 25, dt = 0.01, tu = 0) { const s = hh(); let d = -99; for (let t = 0; t < T; t += dt) { const I = xung.reduce((a, [b, k, i]) => a + (t >= b && t < b + k ? i : 0), 0); s.buoc(I, dt); if (t >= tu) d = Math.max(d, s.V); } return d; }
/** Tốc độ lan truyền (m/s) theo đường kính sợi trục (µm): có bao myelin ≈ 6·d, không có ≈ √d. */
export const tocDoXung = (d, myelin) => (myelin ? 6 * d : Math.sqrt(d));

// ── di truyền ── kiểu gen: 'Aa' và 'Bb'; hai gene cùng nhiễm sắc thể, pha dị hợp đều AB/ab, tần số hoán vị f (0,5 = phân li độc lập)
/** Các giao tử và xác suất: [['AB', p], …] */
export function giaoTu(a, b, f = 0.5) { const T = {}, c = (x, y, p) => { if (p > 0) T[x + y] = (T[x + y] || 0) + p; }; c(a[0], b[0], (1 - f) / 2); c(a[1], b[1], (1 - f) / 2); c(a[0], b[1], f / 2); c(a[1], b[0], f / 2); return Object.entries(T); }
const boc = (G, r) => { let x = r(); for (const [g, p] of G) { x -= p; if (x < 0) return g; } return G.at(-1)[0]; };
/** Một hợp tử ngẫu nhiên: [giao tử bố, giao tử mẹ]. */
export const lai = (bo, me, f, r = Math.random) => [boc(giaoTu(...bo, f), r), boc(giaoTu(...me, f), r)];
/** Tỉ lệ kiểu hình [A-B-, aaB-, A-bb, aabb]. */
export function tiLeKH(bo, me, f = 0.5) { const T = [0, 0, 0, 0]; for (const [x, p] of giaoTu(...bo, f)) for (const [y, q] of giaoTu(...me, f)) { const s = x + y; T[(/A/.test(s) ? 0 : 1) + (/B/.test(s) ? 0 : 2)] += p * q; } return T; }
export function khiBinhPhuong(O, tl) { const n = O.reduce((a, b) => a + b, 0); return O.reduce((s, o, i) => s + (tl[i] > 0 ? (o - n * tl[i]) ** 2 / (n * tl[i]) : o ? Infinity : 0), 0); }
export const KBP5 = [0, 3.841, 5.991, 7.815];                // mức tới hạn khi bình phương ở mức ý nghĩa 5% theo bậc tự do

// ── cây thoát hơi nước ──
/** Áp suất hơi bão hoà (kPa) theo Tetens. */
export const hoiBaoHoa = (t) => 0.6108 * Math.exp(17.27 * t / (t + 237.3));
/** Độ mở khí khổng 0…1 theo ánh sáng (0…1) và nước trong đất (0…1). */
export const moKhi = (as, nuoc = 1) => (0.06 + 0.94 * as / (as + 0.22) * 1.22) * Math.min(1, Math.max(0.05, nuoc * 1.6 - 0.25));
/** Thoát hơi nước (mmol/m²/s). am: độ ẩm %, gio m/s. Khí khổng nối tiếp với lớp khí sát mặt lá. */
export function thoatHoi({ as, t, am, gio, nuoc = 1 }) { const gs = 0.3 * moKhi(as, nuoc), gb = 0.18 + 0.75 * Math.sqrt(gio), g = gs * gb / (gs + gb); return g * hoiBaoHoa(t) * (1 - am / 100) / 101.3 * 1000; }
/** Đổi sang mL nước mỗi giờ với diện tích lá S (cm²). */
export const mlGio = (E, S) => E * 1e-3 * 18 * S * 1e-4 * 3600;

// ── quần thể trùng đế giày ── r (mỗi ngày) và K theo G. F. Gause, The Struggle for Existence (1934), bảng XI; đơn vị: thể tích một P. caudatum.
export const GAUSE = { a: { r: 1.1244, K: 105 }, c: { r: 0.7944, K: 64 } }, CANH_TRANH = { ac: 1.2, ca: 0.9 };       // ac: một đơn vị caudatum chiếm chỗ bao nhiêu đơn vị aurelia (số minh hoạ)
export const tangTruong = (N, r, K) => r * N * (1 - N / K);
/** Một bước dt ngày. s = { a, c, d } gồm aurelia, caudatum, Didinium. nap: số con mồi ẩn được; lay: phần lấy bớt mỗi ngày; an: hệ số thức ăn. */
export function buocQT(s, { an = 1, lay = 0, nap = 0 }, dt) {
  const A = GAUSE.a, C = GAUSE.c, { a, c, d } = s, lo = Math.max(0, c - nap), no = lo / (lo + 1.55), bat = d > 0 ? 2.35 * no * d : 0;                          // no: mức no của thú săn; các hệ số bắt mồi chỉnh cho khớp ba kết quả của Gause
  s.a = a + dt * (a > 0 ? A.r * a * (1 - (a + CANH_TRANH.ac * c) / (A.K * an)) - lay * a : 0); s.c = c + dt * (c > 0 ? C.r * c * (1 - (c + CANH_TRANH.ca * a) / (C.K * an)) - bat - lay * c : 0); s.d = d + dt * (d > 0 ? 0.34 * bat - 5.5 * (1 - no) * d : 0);
  if (s.a < 0.5) s.a = 0; if (s.c < (d > 0 ? 0.9 : 0.5)) s.c = 0; if (s.d < 0.9) s.d = 0;
}
