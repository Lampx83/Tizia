// Mặt hộp mô phỏng danh mục 2 (tiếp): hai thuốc bảo quản lạnh thêm 31/12/2026, dựng theo ảnh hộp thật. Cách dùng như nt-1.mjs.
import { t, r, p, o, V } from './ve.mjs';
const X = '#0a1a5e', C = '#f0662a';
export default {
  'Oculat': () => [250, 580, '#fdfdfe', r(0, 0, 250, 78, X), r(0, 516, 250, 14, C), r(0, 530, 250, 50, X), t(125, 104, 15, '#222', '℞ Thuốc kê đơn', 'm'), t(125, 156, 52, X, 'OCULAT', 'bm', 196), t(125, 188, 23, '#1a1a1a', '(Latanoprost)', 'bm', 186), t(125, 222, 22, '#1a1a1a', '0.005%', 'bm'),
    p('M62,306 Q125,240 188,306 Q125,372 62,306z', 'none', C, 7), o(125, 306, 25, C), t(125, 390, 17, '#1a1a1a', 'DUNG DỊCH', 'bm'), t(125, 412, 17, '#1a1a1a', 'THUỐC NHỎ MẮT', 'bm'), r(76, 426, 98, 78, X), t(125, 472, 21, V, 'Remington', 'sim', 84)],
  'Gynoflor': () => [600, 252, '#eef3f0', o(520, 176, 150, '#d3e6bd'), o(392, 4, 48, 'none', '#7cc142', 24), o(530, 116, 92, '#c08bbf', '#c0309a', 46), o(436, 178, 48, '#d9ecc6', '#7cc142', 28),
    t(20, 32, 17, '#1a1a1a', '℞ Thuốc bán theo đơn', 'b'), t(18, 88, 58, '#1a1a1a', 'Gynoflor', 'i', 252), t(276, 58, 18, '#1a1a1a', '®'), t(20, 124, 15, '#333', '100 triệu Lactobacillus acidophilus sống'), t(20, 142, 15, '#333', '0,03 mg Estriol'), t(20, 176, 19, '#1a1a1a', '1 vỉ x 6 viên đặt âm đạo', 'b'), t(24, 230, 20, '#555', '∷ medinova', ''), t(56, 244, 8, '#777', 'SWITZERLAND')],
};
