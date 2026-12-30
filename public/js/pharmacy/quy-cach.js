// Quy cách đóng gói → bên trong hộp có gì (vỉ, gói, ống, lọ), bao nhiêu, và giá bán lẻ từng phần.
// Thuần dữ liệu, không dùng Three.js, để kiểm tra được bằng node (tests/unit/quy-cach.test.mjs).

const bo = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/×|\*/g, 'x').trim();
const so = (d) => { let h = 2166136261; for (const c of String(d.sku || d.id || d.name || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const bamMa = so;

/** @returns {{loai:'vi'|'goi'|'ong'|'lo'|'thietbi', soTam:number, moiTam:number, chiaLe:boolean, tu:string}}
 *  soTam = số vỉ/gói/ống/lọ trong một hộp; moiTam = số viên mỗi vỉ (loại khác luôn là 1). */
export function quyCach(d) {
  const p = bo(d.pack || d.packaging), f = bo(d.form), ten = bo(`${d.brand || d.name} ${d.category}`);
  const ra = (loai, soTam, moiTam = 1) => ({ loai, soTam: Math.max(1, soTam | 0), moiTam: Math.max(1, moiTam | 0),
    chiaLe: loai !== 'thietbi' && (loai !== 'lo' || soTam > 1), tu: { vi: 'vỉ', goi: 'gói', ong: 'ống', lo: 'lọ', thietbi: 'món' }[loai] });
  if (/dụng cụ|thiết bị|nhiệt kế|khẩu trang|bơm tiêm|que thử|băng|gạc|bông y tế|máy đo/.test(`${ten} ${f}`)) return ra('thietbi', 1);
  let m = p.match(/(?:(\d+)\s*(?:gói|túi)\s*x\s*)?(\d+)\s*vỉ\s*,?\s*x\s*(\d+)\s*(viên|ống|gói)?/);
  if (m) {
    const vi = (+m[1] || 1) * +m[2], moi = +m[3];
    if (m[4] === 'ống') return ra('ong', vi * moi);
    if (m[4] === 'gói') return ra('goi', vi * moi);
    return ra('vi', vi, moi);
  }
  if (/ống hít|bình xịt/.test(p)) return ra('lo', 1);
  if ((m = p.match(/(\d+)\s*gói/))) return ra('goi', +m[1]);
  if ((m = p.match(/(\d+)\s*ống/))) return ra('ong', +m[1]);
  if ((m = p.match(/(\d+)\s*tuýp/)) && +m[1] > 1) return ra('lo', +m[1]);
  if (/lọ|chai|tuýp|hộp x/.test(p)) return { ...ra('lo', 1), tu: /tuýp/.test(p) ? 'tuýp' : /chai|hộp x/.test(p) ? 'chai' : 'lọ' };
  if ((m = p.match(/(\d+)\s*x\s*(\d+)\s*viên/))) return ra('vi', +m[1], +m[2]);
  if ((m = p.match(/(\d+)\s*viên/))) return ra('vi', 1, +m[1]);
  return /viên|nang|nén/.test(f) ? ra('vi', 1, 10) : ra('lo', 1);
}

/** Một hộp bằng mấy lần đơn vị ghi ở cột giá bán. Số ml, số gam, số liều không phải số đơn vị bán. */
export function heSoHop(d) {
  const q = quyCach(d), dv = bo(d.retailUnit);
  if (/^1 hộp/.test(dv)) return 1;
  if (/^1 vỉ$/.test(dv)) return q.soTam;
  if (/viên/.test(dv)) return q.loai === 'vi' ? q.soTam * q.moiTam : +(bo(d.pack || d.packaging).match(/(\d+)\s*viên/)?.[1] || 1);
  return q.soTam;
}

/** Lưới bầu trên một vỉ: [cột, hàng], cột chạy theo chiều dài. */
export function luoiVi(n) {
  const b = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 4: [2, 2], 5: [5, 1], 6: [3, 2], 7: [7, 1], 8: [4, 2], 9: [3, 3], 10: [5, 2], 12: [6, 2], 14: [7, 2], 15: [5, 3], 16: [4, 4], 20: [5, 4], 21: [7, 3], 24: [6, 4], 25: [5, 5], 28: [7, 4], 30: [6, 5] };
  if (b[n]) return b[n];
  const h = Math.max(1, Math.round(Math.sqrt(n / 1.6))); return [Math.ceil(n / h), h];
}

/** Tiền bán lẻ. soVien chỉ dùng cho vỉ (vỉ nguyên hay mảnh cắt đều tính theo số viên). */
export function giaLe(d, soVien = 1) {
  const q = quyCach(d), ca = q.soTam * q.moiTam, hop = +d.unitPrice || 0, le = +d.retailUnitPrice || 0, dv = bo(d.retailUnit);
  const n = q.loai === 'vi' ? soVien : 1;
  if (q.loai === 'lo' && q.soTam === 1) return hop;
  if (le && ((q.loai === 'vi' && /(^|\/ )1 viên/.test(dv)) || (q.loai === 'goi' && /^1 gói/.test(dv)) || (q.loai === 'ong' && /^1 ống/.test(dv)))) return Math.round(le * n);
  if (le && q.loai === 'vi' && /^1 vỉ/.test(dv)) return Math.round((le * n) / q.moiTam);
  return Math.round((hop * n) / ca);
}

/** Dạng viên và màu mô phỏng. Màu lấy theo mã thuốc cho dễ phân biệt, KHÔNG phải màu viên thật. */
export function kieuVien(d) {
  const f = bo(d.form), h = so(d), chon = (a) => a[(h >>> 6) % a.length];
  if (/nang mềm/.test(f)) return { kieu: 'mem', mau: chon(['#e8a33a', '#d9822b', '#f0c04a', '#c4552e']) };
  if (/nang|ngang cứng/.test(f)) { const [mau, mau2] = chon([['#d9473f', '#f6e7c9'], ['#2f7fc1', '#f3f5f7'], ['#3a9a6b', '#f4efdc'], ['#e58a2e', '#f7f2e6'], ['#8a4fa3', '#efe6f3'], ['#c9ced6', '#f6f7f9']]); return { kieu: 'nang', mau, mau2 }; }
  if (/hoàn/.test(f)) return { kieu: 'hoan', mau: '#4a3324' };
  if (/đặt/.test(f)) return { kieu: 'dai', mau: '#f7f4ec' };
  if (/bao|dài/.test(f)) return { kieu: h & 64 ? 'dai' : 'tron', mau: chon(['#f3b8c0', '#f5d778', '#f2efe8', '#a9cfe8', '#e9a26b', '#b7dcb5', '#f2efe8']) };
  if (/sủi/.test(f)) return { kieu: 'tron', mau: '#f6f3ea' };
  return { kieu: 'tron', mau: chon(['#f8f7f3', '#f8f7f3', '#f8f7f3', '#f6e9b8', '#f4d3c4']) };
}

/** Bao bì ra lẻ đúng loại: thuốc dùng ngoài phải đựng trong bao dễ phân biệt với thuốc uống. */
export function baoDung(d) {
  if (d.cabinetId === 'side_herbal') return 'pink';   // tủ thuốc kiểm soát đặc biệt: bao xanh
  const f = bo(`${d.form} ${d.category}`);
  if (/kem|gel|mỡ|bôi|dùng ngoài|nhỏ mắt|nhỏ mũi|xịt|đặt âm đạo|thụt|dán/.test(f) && !/uống/.test(bo(d.form))) return 'yellow';
  return 'white';
}
