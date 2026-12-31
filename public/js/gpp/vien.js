// =====================================================================
// VIÊN THUỐC của Pharma Crush: mỗi nhóm một màu và một biểu tượng (artwork.js), như viên kẹo.
// 31/12/2026 (thầy Lâm): biểu tượng là dấu hiệu để sinh viên nhớ nhóm (kháng sinh = cái khiên…), giữ nguyên bộ này, không đổi hình.
// Thuốc đã tắt gợi ý thì là viên trắng, chỉ còn tên. Màu lấy từ kho.js.
// =====================================================================
import { NHOM } from './kho.js?v=gpp1231a';
import { shade, groupIcon } from './artwork.js?v=gpp1231a';
import { xepChu } from './tro-choi.js?v=gpp1231a';

const THEO = Object.fromEntries(NHOM.map((n) => [n.name, n]));
export const hinh = (nhom, w) => groupIcon(nhom, (THEO[nhom] || { hex: '#64748b' }).hex, w, false);
/** Biến màu của viên: sáng ở trên, đậm dần xuống dưới để chữ trắng đọc rõ. */
export const mauVien = (nhom) => { const h = (THEO[nhom] || { hex: '#64748b' }).hex; return `--s:${shade(h, .42)};--m:${shade(h, .06)};--d:${shade(h, -.17)}`; };
/** Ruột một viên cỡ w×h: hình nhóm ở trên, tên thuốc ở dưới. Lớp "trang" ở phần tử ngoài sẽ giấu màu và hình. */
export function ruotVien(c, w, h) {
  const max = w < 80 ? 12.5 : 15; let a = xepChu(c.drug.ten, w - 14, h * .4, max, 11.4), k = .42;
  if (a.px < 10.6) { a = xepChu(c.drug.ten, w - 11, h * .52, max, 11.4); k = .3; }              // tên dài: hình nhỏ lại, nhường chỗ cho ba dòng chữ
  const b = xepChu(c.drug.ten, w - 13, h * .62, w < 80 ? 14.5 : 18, 12.4);
  return `<div class="vt" style="${mauVien(c.group)}"><i>${hinh(c.group, Math.round(h * k))}</i><b class="co" style="font-size:${a.px}px">${a.html}</b><b class="khong" style="font-size:${b.px}px">${b.html}</b></div>`;
}
/** Viên nhỏ chỉ có hình, dùng ở ô mục tiêu. */
export const vienNho = (nhom, w) => `<span class="vt nho" style="${mauVien(nhom)};width:${w}px;height:${w}px">${hinh(nhom, Math.round(w * .74))}</span>`;
