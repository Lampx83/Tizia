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
