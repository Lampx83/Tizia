// =====================================================================
// VIÊN THUỐC của Pharma Crush: mỗi nhóm một màu và một hình trắng, như viên kẹo.
// Thuốc đã tắt gợi ý thì là viên trắng, chỉ còn tên. Màu lấy từ kho.js.
// =====================================================================
import { NHOM } from './kho.js?v=gpp1229f';
import { shade } from './artwork.js?v=gpp1229f';
import { xepChu } from './tro-choi.js?v=gpp1229f';

/* Hình 24×24, tô trắng (F) hoặc nét trắng (N). */
const F = (d) => `<path d="${d}" fill="currentColor"/>`, N = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HINH = {
  'Giảm đau – hạ sốt – NSAID': F('M13.8 1.8 4.6 13.4h5.6L8.6 22.2l10.8-12.8h-6.2z'),
  'Kháng sinh': `<g transform="rotate(-40 12 12)"><rect x="2.5" y="7.6" width="19" height="8.8" rx="4.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7.6h5.1a4.4 4.4 0 0 1 0 8.8H12z" fill="currentColor"/></g>`,
  'Kháng histamin H1': [0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6.2" rx="3.3" ry="4.4" fill="currentColor" transform="rotate(${a} 12 12)"/>`).join('') + '<circle cx="12" cy="12" r="2.3" fill="rgba(0,0,0,.28)"/>',
  'Tiêu hoá': F('M8.2 2.2c0 3.2 2 3.9 1.6 6.4C9.200 11.600 4.600 11.200 4.600 16c0 3.600 3 5.900 6.700 5.900 5.200 0 9.300-3.900 9.300-9.300 0-4.200-2.600-6.300-5.100-6.300-1.900 0-3 .9-3.700 1.700-.5-1.300-.9-2.600-.9-5.800z'),
  'Tim mạch': F('M12 21S2.500 15.200 2.500 8.700A5.200 5.200 0 0 1 12 5.800a5.200 5.200 0 0 1 9.500 2.900C21.500 15.200 12 21 12 21z'),
  'Đái tháo đường': F('M12 2.200s-6.800 7.400-6.800 12.600a6.800 6.800 0 0 0 13.600 0C18.800 9.600 12 2.200 12 2.200z'),
  'Hormon và kháng hormon': N('M12 3l7.600 4.400v8.900L12 20.700l-7.600-4.400V7.400z') + '<circle cx="12" cy="11.900" r="3" fill="currentColor"/>',
  'Rối loạn lipid máu': '<circle cx="8.300" cy="14.800" r="5.700" fill="currentColor"/><circle cx="16.800" cy="9" r="4.300" fill="currentColor"/><circle cx="17.200" cy="18" r="2.600" fill="currentColor"/>',
  'Hô hấp': N('M2.500 9h11.200a3.100 3.100 0 1 0-3-3.900M2.500 14h15.700a3.100 3.100 0 1 1-3 3.900M5 18.700h5.500', 2.6),
  'Điều trị lao': F('M10.700 3h2.600v6.200c2.200.3 3.200-3 4.900-3 2.600 0 3.800 6.300 3.800 10.100 0 2.800-1.200 4.200-3.300 4.200-2.900 0-5-1.700-5-5.300v-3.400l-1.700-.9-1.700.9v3.400c0 3.600-2.100 5.300-5 5.300C3.200 20.500 2 19.100 2 16.300 2 12.500 3.200 6.200 5.800 6.200c1.700 0 2.700 3.300 4.900 3z'),
  'Kháng virus': N('M12 1.800v20.400M1.800 12h20.400M4.800 4.800l14.400 14.400M19.200 4.800 4.800 19.200', 2) + '<circle cx="12" cy="12" r="6.200" fill="currentColor"/>',
  'Thần kinh': F('M11.200 3.200C9 1.900 6.200 3 6 5.400 3.700 6 2.900 8.600 4.200 10.400c-2 1.500-1.700 4.500.5 5.500C4.700 18.600 7 20.300 9.200 19.600c.6 1.200 1.300 1.500 2 1.400z') + F('M12.800 3.200C15 1.900 17.800 3 18 5.400c2.300.6 3.100 3.200 1.800 5 2 1.500 1.700 4.500-.5 5.500 0 2.700-2.300 4.400-4.500 3.700-.6 1.200-1.300 1.500-2 1.400z'),
  'Vitamin và khoáng chất': '<circle cx="12" cy="12" r="4.800" fill="currentColor"/>' + N('M12 1.800v2.400M12 19.800v2.400M1.800 12h2.400M19.800 12h2.400M4.800 4.800l1.700 1.700M17.500 17.500l1.700 1.700M19.200 4.800l-1.700 1.700M6.500 17.500l-1.700 1.700'),
  'Dịch truyền': F('M7 2.500h10a1.500 1.500 0 0 1 1.500 1.500v9.500c0 2-1.500 3.300-3.500 3.500l-1.700.2v2.300h-2.600v-2.300L9 17c-2-.2-3.500-1.500-3.500-3.500V4A1.500 1.500 0 0 1 7 2.500z') + N('M12 20.500v2', 2),
  'Chống nấm': F('M12 2.500c5.700 0 9.700 3.800 9.700 8.300 0 1-.6 1.500-1.500 1.500H3.800c-.9 0-1.500-.5-1.500-1.500 0-4.500 4-8.300 9.700-8.300z') + F('M9.300 13.800h5.400l.6 5.700c.1 1.300-.8 2-1.900 2h-2.800c-1.100 0-2-.7-1.900-2z'),
};
const THEO = Object.fromEntries(NHOM.map((n) => [n.name, n]));
export const hinh = (nhom, w) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true">${HINH[nhom] || HINH['Tim mạch']}</svg>`;
/** Biến màu của viên: sáng ở trên, đậm dần xuống dưới để chữ trắng đọc rõ. */
export const mauVien = (nhom) => { const h = (THEO[nhom] || { hex: '#64748b' }).hex; return `--s:${shade(h, .42)};--m:${shade(h, .06)};--d:${shade(h, -.17)}`; };
/** Ruột một viên cỡ w×h: hình nhóm ở trên, tên thuốc ở dưới. Lớp "trang" ở phần tử ngoài sẽ giấu màu và hình. */
export function ruotVien(c, w, h) {
  const max = w < 80 ? 12.5 : 15; let a = xepChu(c.drug.ten, w - 14, h * .4, max, 11.4), k = .36;
  if (a.px < 10.6) { a = xepChu(c.drug.ten, w - 11, h * .52, max, 11.4); k = .26; }              // tên dài: hình nhỏ lại, nhường chỗ cho ba dòng chữ
  const b = xepChu(c.drug.ten, w - 13, h * .62, w < 80 ? 14.5 : 18, 12.4);
  return `<div class="vt" style="${mauVien(c.group)}"><i>${hinh(c.group, Math.round(h * k))}</i><b class="co" style="font-size:${a.px}px">${a.html}</b><b class="khong" style="font-size:${b.px}px">${b.html}</b></div>`;
}
/** Viên nhỏ chỉ có hình, dùng ở ô mục tiêu. */
export const vienNho = (nhom, w) => `<span class="vt nho" style="${mauVien(nhom)};width:${w}px;height:${w}px">${hinh(nhom, Math.round(w * .62))}</span>`;
