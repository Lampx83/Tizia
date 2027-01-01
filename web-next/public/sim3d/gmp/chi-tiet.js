// Chi tiết cơ khí dùng chung cho các máy: cánh tủ, bu lông, kẹp nối ống, van, đồng hồ áp, đèn tháp, nút dừng khẩn, xi lanh khí, nhãn tình trạng.
// Mọi hàm nhận k (bộ gộp hình) nên không thêm lượt vẽ; riêng nhãn, biển là tấm ảnh nhỏ.
import { THREE, M, cum, tam, anh, vuaChu, CHU, PI, TAU, sin, cos, max, gBo, gTien, gHop } from './vat.js?v=4';
const mk = (c, r = 0.35, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
export const MC = { den: [mk('#d8352c', 0.25, { emissive: '#5a0d08' }), mk('#f0b21c', 0.25, { emissive: '#4a3200' }), mk('#25b964', 0.25, { emissive: '#0c5a2c' })], mat: mk('#fbfbf8', 0.3), khe: mk('#2b3135', 0.9), ron: mk('#e8e6df', 0.7), xanhDam: mk('#1d4f86', 0.4), ongGan: mk('#3a4147', 0.55), pc: M.kinhDam };

/** Cánh tủ máy: tấm nổi trên khe tối, bản lề, khoá xoay. Mặt quay +z, tâm (x, y), z là mặt thân máy. */
export function canh(k, w, h, x, y, z, { le = -1, khoa = 2, lo = 0, mat = M.inox } = {}) {
  k.hop(MC.khe, w, h, 0.003, x, y, z + 0.0015); k.bo(mat, w - 0.012, h - 0.012, 0.016, x, y, z + 0.01, 0.005);
  for (const s of [-1, 1]) k.tru(M.inoxBong, 0.007, 0.06, x + le * (w / 2 - 0.004), y + s * (h / 2 - 0.09), z + 0.018, { seg: 10 });
  for (let i = 0; i < khoa; i++) { const yy = y + (khoa > 1 ? (i - (khoa - 1) / 2) * (h * 0.5) : 0), xx = x - le * (w / 2 - 0.05); k.tru(M.inoxBong, 0.014, 0.006, xx, yy, z + 0.021, { rx: PI / 2, seg: 18 }); k.hop(MC.khe, 0.004, 0.014, 0.002, xx, yy, z + 0.0245); }
  if (lo) for (let i = 0; i < lo; i++) k.bo(MC.khe, w * 0.55, 0.008, 0.004, x, y - h * 0.3 + i * 0.024, z + 0.0185, 0.003);
  return k;
}
/** Vòng bu lông lục giác. truc: 'x' | 'y' | 'z' là trục của vòng. */
export function buLong(k, x, y, z, R, n, truc = 'y', r = 0.008, mat = M.inoxBong) {
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, u = cos(a) * R, v = sin(a) * R, g = new THREE.CylinderGeometry(r, r, r * 1.3, 6); truc === 'y' ? k.g(g, mat, x + u, y, z + v) : truc === 'z' ? k.g(g, mat, x + u, y + v, z, PI / 2) : k.g(g, mat, x, y + u, z + v, 0, 0, PI / 2); } return k;
}
/** Kẹp nối nhanh (tri-clamp) trên ống bán kính r; truc là trục ống. */
export function kepOng(k, x, y, z, r, truc = 'y') {
  const o = truc === 'y' ? {} : truc === 'x' ? { rz: PI / 2 } : { rx: PI / 2 }; k.tru(M.inoxBong, r * 1.42 + 0.006, 0.016, x, y, z, { ...o, seg: 24 }); k.tru(MC.ron, r * 1.3 + 0.004, 0.019, x, y, z, { ...o, seg: 20 });
  const d = r * 1.42 + 0.016; truc === 'z' ? k.bo(M.inoxBong, 0.022, 0.03, 0.014, x + d, y, z, 0.004) : truc === 'x' ? k.bo(M.inoxBong, 0.014, 0.022, 0.03, x, y, z + d, 0.004) : k.bo(M.inoxBong, 0.022, 0.014, 0.03, x, y, z + d, 0.004); return k;
}
/** Van bướm có tay gạt. */
export function van(k, x, y, z, r, truc = 'y', mauTay = MC.xanhDam) {
  kepOng(k, x, y, z, r, truc); const o = truc === 'y' ? {} : truc === 'x' ? { rz: PI / 2 } : { rx: PI / 2 }; k.tru(M.inox, r * 1.3, 0.04, x, y, z, { ...o, seg: 24 }); k.tru(M.inoxBong, 0.008, r + 0.06, x, y + (truc === 'y' ? 0 : r), z + (truc === 'y' ? r : 0), { ...(truc === 'y' ? { rx: PI / 2 } : {}), seg: 10 });
  truc === 'y' ? k.bo(mauTay, 0.14, 0.018, 0.02, x + 0.05, y, z + r + 0.045, 0.006) : k.bo(mauTay, truc === 'x' ? 0.14 : 0.02, 0.018, truc === 'x' ? 0.02 : 0.14, x + (truc === 'x' ? 0.05 : 0), y + r + 0.045, z + (truc === 'z' ? 0.05 : 0), 0.006); return k;
}
/** Đồng hồ áp mặt quay +z. */
export function apKe(k, x, y, z, r = 0.045) { k.tru(M.inoxBong, r, 0.03, x, y, z, { rx: PI / 2, seg: 28 }); k.tru(MC.mat, r * 0.86, 0.002, x, y, z + 0.016, { rx: PI / 2, seg: 28 }); for (let i = 0; i < 9; i++) { const a = PI * (1.25 - 1.5 * i / 8); k.hop(M.den, 0.002, r * 0.16, 0.001, x + cos(a) * r * 0.7, y + sin(a) * r * 0.7, z + 0.0175, 0, 0, a - PI / 2); } k.hop(M.do, 0.0025, r * 0.66, 0.001, x - r * 0.16, y + r * 0.16, z + 0.018, 0, 0, 0.8); k.tru(M.den, r * 0.1, 0.004, x, y, z + 0.018, { rx: PI / 2, seg: 10 }); k.tru(M.inoxBong, 0.008, 0.05, x, y - r - 0.02, z, { seg: 8 }); return k; }
/** Đèn tháp ba màu. */
export function denThap(k, x, y, z) { k.tru(M.inoxBong, 0.01, 0.12, x, y + 0.06, z, { seg: 10 }); k.tru(M.den, 0.034, 0.02, x, y + 0.125, z, { seg: 20 }); [2, 1, 0].forEach((c, i) => { k.tru(MC.den[c], 0.03, 0.052, x, y + 0.163 + i * 0.057, z, { seg: 20 }); k.tru(M.den, 0.032, 0.005, x, y + 0.191 + i * 0.057, z, { seg: 20 }); }); k.tru(M.den, 0.03, 0.014, x, y + 0.312, z, { seg: 20 }); return k; }
/** Nút dừng khẩn cấp trên hộp vàng, mặt quay +z. */
export function dungKhan(k, x, y, z) { k.bo(M.vang, 0.072, 0.072, 0.05, x, y, z + 0.025, 0.008); k.tru(M.inoxBong, 0.018, 0.012, x, y, z + 0.055, { rx: PI / 2, seg: 20 }); k.g(gTien([[0, 0.02], [0.016, 0.018], [0.022, 0.008], [0.02, 0], [0, 0]], 24), M.do, x, y, z + 0.06, PI / 2); return k; }
/** Xi lanh khí nén đứng: thân nhôm, ty bóng, hai đầu ống khí. */
export function xiLanh(k, x, y, z, h = 0.2, r = 0.026) { k.bo(M.nhom, r * 2.1, h, r * 2.1, x, y, z, 0.006); for (const s of [-1, 1]) { k.bo(M.den, r * 2.3, 0.022, r * 2.3, x, y + s * (h / 2 - 0.005), z, 0.004); k.tru(M.nhua, 0.006, 0.02, x + r * 1.25, y + s * (h / 2 - 0.03), z, { rz: PI / 2, seg: 8 }); } k.tru(M.inoxBong, r * 0.42, h * 0.5, x, y - h * 0.7, z, { seg: 12 }); k.ong(M.nhua, [[x + r * 1.4, y + h / 2 - 0.03, z], [x + r * 2.4, y + h / 2 - 0.03, z], [x + r * 2.4, y + h / 2 + 0.12, z - 0.05]], 0.004, 0.03, 6); return k; }
/** Chân máy chỉnh cao thấp. */
export function chan(k, x, z, h = 0.1) { k.tru(M.inox, 0.018, h, x, h / 2, z, { seg: 12 }); k.tien(M.inoxBong, [[0, 0], [0.045, 0], [0.045, 0.01], [0.016, 0.03], [0, 0.03]], x, 0, z, { seg: 22 }); return k; }
/** Ống luồn dây có gân, chạy theo các điểm. */
export const ongGan = (k, ds, r = 0.016) => k.ong(MC.ongGan, ds, r, 0.09, 8);
/** Cột luồn dây từ máy lên trần. */
export function cotDay(k, x, z, y0, y1, w = 0.09) { k.bo(M.inox, w, y1 - y0, w * 0.7, x, (y0 + y1) / 2, z, 0.008); k.bo(M.inoxToi, w * 1.5, 0.03, w * 1.2, x, y1 - 0.02, z, 0.006); return k; }
/** Hàng lỗ thông gió dạng lá sách. */
export function laSach(k, w, n, x, y, z) { for (let i = 0; i < n; i++) { k.hop(MC.khe, w, 0.007, 0.002, x, y + i * 0.022, z + 0.001); k.hop(M.inox, w, 0.009, 0.008, x, y + i * 0.022 + 0.008, z + 0.004, 0, 0.5); } return k; }

// ── nhãn
const MAUTT = { hc: ['ĐÃ HIỆU CHUẨN', '#1f9a52', '#fff'], sach: ['ĐÃ VỆ SINH', '#1f9a52', '#fff'], chay: ['ĐANG SẢN XUẤT', '#1c66b4', '#fff'], cho: ['CHỜ VỆ SINH', '#f0b21c', '#1d1d1d'] };
/** Ảnh nhãn tình trạng máy: tình trạng, tên máy, sản phẩm, số lô, công đoạn (mục 16.6, 16.12). */
export const anhTT = (tt, may, ds) => anh(360, 256, (c) => { const [s, n, m] = MAUTT[tt]; c.fillStyle = '#fff'; c.fillRect(0, 0, 360, 256); c.fillStyle = n; c.fillRect(0, 0, 360, 72); c.fillStyle = m; c.textAlign = 'center'; c.textBaseline = 'middle'; vuaChu(c, s, 330, 42, 800); c.fillText(s, 180, 38); c.fillStyle = '#111'; vuaChu(c, may, 336, 32); c.fillText(may, 180, 102); ds.forEach((d, i) => { vuaChu(c, d, 336, 27, 600); c.fillText(d, 180, 146 + i * 40); }); c.strokeStyle = '#555'; c.lineWidth = 4; c.strokeRect(2, 2, 356, 252); });
/** Tấm nhãn tình trạng treo trên máy; .tt(tình trạng, các dòng) để đổi. */
export function nhanMay(g, may, x, y, z, ry = 0, tt = 'sach', ds = ['Lô PA-0127', 'Còn hạn vệ sinh'], w = 0.2) { const m = tam(anhTT(tt, may, ds), w, w * 256 / 360, g, x, y, z, ry); m.tt = (t, d) => { m.trangThai = t; m.material.map.dispose(); m.material.map = anhTT(t, may, d); }; m.trangThai = tt; return m; }
const tamNho = new Map(); const mot = (k, w, h, ve) => { if (!tamNho.has(k)) tamNho.set(k, anh(w, h, ve)); return tamNho.get(k); };
/** Biển tên máy: nền xanh đậm chữ trắng. */
export const tenMay = (g, ma, ten, x, y, z, ry = 0, w = 0.26) => tam(anh(384, 112, (c) => { c.fillStyle = '#173a63'; c.fillRect(0, 0, 384, 112); c.fillStyle = '#fff'; c.textBaseline = 'middle'; vuaChu(c, ma, 350, 48, 800); c.fillText(ma, 18, 38); vuaChu(c, ten, 350, 28, 500); c.fillText(ten, 18, 84); }), w, w * 112 / 384, g, x, y, z, ry);
/** Tam giác cảnh báo điện. */
export const giat = (g, x, y, z, ry = 0, w = 0.07) => tam(mot('dien', 96, 96, (c) => { c.clearRect(0, 0, 96, 96); c.fillStyle = '#111'; c.beginPath(); c.moveTo(48, 4); c.lineTo(94, 88); c.lineTo(2, 88); c.fill(); c.fillStyle = '#f5c400'; c.beginPath(); c.moveTo(48, 14); c.lineTo(85, 82); c.lineTo(11, 82); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.moveTo(52, 30); c.lineTo(36, 58); c.lineTo(47, 58); c.lineTo(42, 78); c.lineTo(60, 50); c.lineTo(49, 50); c.fill(); }), w, w, g, x, y, z, ry, { transparent: true, alphaTest: 0.4 });
/** Nhãn ống: tên chất bên trong và mũi tên chiều chảy (mục 13.3). trai: chảy sang −x khi nhìn từ +z. */
export const nhanOng = (g, chu, x, y, z, { trai = false, nen = '#1f8a4c', w = 0.46, ry = 0, rz = 0 } = {}) => { const m = tam(anh(512, 96, (c) => { c.fillStyle = nen; c.fillRect(0, 0, 512, 96); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; vuaChu(c, chu, 360, 48); c.fillText(chu, trai ? 290 : 222, 50); c.beginPath(); const s = trai ? -1 : 1, x0 = trai ? 74 : 438; c.moveTo(x0 + s * 52, 48); c.lineTo(x0, 14); c.lineTo(x0, 36); c.lineTo(x0 - s * 34, 36); c.lineTo(x0 - s * 34, 60); c.lineTo(x0, 60); c.lineTo(x0, 82); c.fill(); }), w, w * 96 / 512, g, x, y, z, ry); m.rotation.z = rz; return m; };
export { cum, gBo, gHop, max, sin };
