// Mặt bằng nhà máy bằng mét, chỉ có số liệu (không cần three) để bài kiểm thử đọc được.
// Căn cứ: Phụ lục I Thông tư 28/2025/TT-BYT mục 12.10, 12.15, 12.17, 12.22, 12.25, 14.4, 14.19, 14.26, 16.12.
export const CAO = 2.15;
// [x0, x1, z0, z1, cao]
export const MB = {
  kho: [-16, 0, -8.3, 8.3, 6.4], hl: [0, 50, -1.3, 1.3, 2.8],
  thayDo: [0, 7, -8.3, -1.3, 2.8], can: [7, 14, -8.3, -1.3, 2.9], com: [14, 24, -8.3, -1.3, 4.6], tron: [24, 31, -8.3, -1.3, 4.2], dap: [31, 38, -8.3, -1.3, 3.0], nuoc: [38, 50, -8.3, -1.3, 4.2],
  dong: [0, 14, 1.3, 8.3, 3.0], vi: [14, 24, 1.3, 8.3, 3.0], bao: [24, 31, 1.3, 8.3, 3.4], ipc: [31, 38, 1.3, 8.3, 2.9], voTrung: [38, 50, 1.3, 8.3, 3.0],
};
export const tamPhong = (id) => { const [a, b, c, d] = MB[id]; return [(a + b) / 2, (c + d) / 2]; };
// cửa: trục tường, vị trí tường, tâm, rộng, biển. chot: cửa trong của chốt gió hàng; baoVi: cửa thông bao phim sang ép vỉ; raKho: cửa riêng cho thành phẩm
export const CUA = {
  kho: { t: 'x', o: 0, c: 0, r: 1.9, vi: 'KHO NGUYÊN LIỆU', en: 'WAREHOUSE', ap: 10 },
  chot: { t: 'x', o: 3, c: 0, r: 1.9, vi: 'CHỐT GIÓ HÀNG', en: 'MATERIAL AIRLOCK', ap: 10 },
  thayDo: { t: 'z', o: -1.3, c: 5.7, r: 1.0, vi: 'THAY ĐỒ', en: 'GOWNING ROOM', ap: 20 },
  can: { t: 'z', o: -1.3, c: 12.7, r: 1.2, vi: 'CÂN NGUYÊN LIỆU', en: 'WEIGHING & DISPENSING ROOM', ap: 15 },
  com: { t: 'z', o: -1.3, c: 16, r: 1.7, vi: 'DÂY CHUYỀN|LÀM CỐM 120 KG', en: '120 KG GRANULATION LINE', ap: 15 },
  tron: { t: 'z', o: -1.3, c: 25.4, r: 1.7, vi: 'TRỘN HOÀN TẤT', en: 'FINAL BLENDING', ap: 15 },
  dap: { t: 'z', o: -1.3, c: 32.6, r: 1.2, vi: 'DẬP VIÊN', en: 'TABLET COMPRESSION', ap: 15 },
  nuoc: { t: 'z', o: -1.3, c: 39.4, r: 1.2, vi: 'NƯỚC TINH KHIẾT', en: 'PURIFIED WATER SYSTEM', ap: 10 },
  dong: { t: 'z', o: 1.3, c: 12.6, r: 1.7, vi: 'ĐÓNG GÓI CẤP 2', en: 'SECONDARY PACKAGING', ap: 15 },
  vi: { t: 'z', o: 1.3, c: 22.8, r: 1.2, vi: 'ÉP VỈ', en: 'BLISTER PACKING', ap: 15 },
  bao: { t: 'z', o: 1.3, c: 29.8, r: 1.2, vi: 'BAO PHIM', en: 'FILM COATING', ap: 15 },
  baoVi: { t: 'x', o: 24, c: 2.75, r: 1.2, vi: 'SANG ÉP VỈ', en: 'TO BLISTER PACKING' },
  raKho: { t: 'x', o: 0, c: 6.5, r: 1.8, vi: 'RA KHO THÀNH PHẨM', en: 'TO FINISHED GOODS', ap: 10 },
  ipc: { t: 'z', o: 1.3, c: 36.9, r: 1.0, vi: 'KIỂM TRA|TRONG QUÁ TRÌNH', en: 'IN PROCESS CONTROL', ap: 18 },
  voTrung: { t: 'z', o: 1.3, c: 39.2, r: 1.0, vi: 'KHU VÔ TRÙNG', en: 'STERILE AREA', ap: 30 },
};
// lỗ trên tường: [trục, vị trí tường, từ, đến, y dưới, y trên, có kính]
export const LO = [
  ...Object.values(CUA).map((c) => [c.t, c.o, c.c - c.r / 2, c.c + c.r / 2, 0, CAO, 0]),
  ['z', -8.3, 1, 2, 0, CAO, 0],
  ...[[9.6, 1.9], [20.4, 3], [28.6, 2.2], [35.7, 2.6], [45, 3.4]].map(([c, r]) => ['z', -1.3, c - r / 2, c + r / 2, 1, 2.05, 1]),
  ...[[5.5, 4.4], [18.2, 3.4], [26.6, 2.4], [33.6, 2.2], [44.6, 4.6]].map(([c, r]) => ['z', 1.3, c - r / 2, c + r / 2, 1, 2.05, 1]),
  ['x', 14, 2.1, 4.6, 0.95, 2.1, 1], ['x', 14, 4.8, 5.6, 0.72, 1.35, 0], ['x', 14, 5.8, 7.8, 0.95, 2.1, 1], ['x', 31, 3.4, 6.6, 0.95, 2.05, 1], ['x', 31, -7, -4, 0.95, 2.05, 1],
];
/** Hai cửa cuốn của kho: nhận ở phía bắc, xuất ở phía nam. */
export const CUON = [['x', -16, -4.9, -2.3], ['x', -16, 2.1, 4.7]];
/** Ô sàn phải đi qua: [x0, x1, z0, z1]. */
export const O_SAN = { bietTru: [-4.15, -0.65, -7.1, -3.7], layMau: [-2.6, -1.1, -3.3, -1.5], choDuyet: [-4.3, -0.5, 3.1, 5.72] };
/**
 * Đường đi một chiều. Hàng: cửa nhận, biệt trữ, lấy mẫu, chốt gió, từng phòng theo thứ tự công đoạn, thành phẩm chờ duyệt, cửa xuất.
 * Trong hành lang hàng và bao bì chỉ đi về phía đông; bao phim sang ép vỉ, đóng gói rồi về kho đều qua cửa riêng, không quay lại hành lang.
 */
export const DUONG = [
  { id: 'hang', ten: 'Nguyên liệu → thành phẩm', mau: '#e8761a', ds: [[-18.2, -3.6], [-14.9, -3.6], [-14.9, -5.05], [-1.5, -5.05], [-1.5, -4.2], [-5.2, -4.2], [-5.2, -2.3], [-1.9, -2.3], [-1.9, -0.5],
    [12.35, -0.5], [12.35, -3.4], [13.05, -3.4], [13.05, -0.5], [15.6, -0.5], [15.6, -3.9], [21.6, -3.9], [21.6, -2.6], [16.4, -2.6], [16.4, -0.5], [25, -0.5], [25, -3.6], [25.8, -3.6], [25.8, -0.5], [32.25, -0.5], [32.25, -3.4], [33, -3.4], [33, 0.35],
    [29.8, 0.35], [29.8, 4.3], [27, 4.3], [27, 2.85], [19.4, 2.85], [19.4, 4.15], [15, 4.15], [15, 5.2], [1.1, 5.2], [1.1, 6.5], [-1, 6.5], [-1, 3.6], [-18.4, 3.6]] },
  { id: 'baoBi', ten: 'Bao bì', mau: '#1f8a5b', ds: [[-1.5, 2.25], [-1.5, 0.5], [22.8, 0.5], [22.8, 1.85]] },
  { id: 'baoBi', ten: 'Bao bì', mau: '#1f8a5b', ds: [[12.3, 0.62], [12.6, 0.9], [12.6, 3.4], [8.7, 3.4], [8.7, 4.2]] },
  { id: 'nguoi', ten: 'Người vào', mau: '#2670ae', ds: [[1.5, -9.8], [1.5, -5], [5.7, -5], [5.7, -1.05]] },
  { id: 'mau', ten: 'Mẫu kiểm', mau: '#7a3fb0', ds: [[33.35, 0.35], [36.9, 0.35], [36.9, 2.9]] },
];
