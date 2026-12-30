// Hộp thuốc đã mở trong phiên: còn những vỉ, gói, ống nào, đúng tới từng viên. Thuần dữ liệu (tests/unit/hop-mo.test.mjs).
import { quyCach } from './quy-cach.js?v=ph1230';

/** drugId → { con: [[ô còn lại]…], ngay } */
export const HOP_MO = new Map();
const homNay = () => { const t = new Date(); return [t.getDate(), t.getMonth() + 1].map((x) => String(x).padStart(2, '0')).join('/') + '/' + t.getFullYear(); };
const laVi = (d) => quyCach(d).loai === 'vi';
export const demVien = (d, con) => con.reduce((a, o) => a + (laVi(d) ? o.length : 1), 0);
export function moiHop(d) { const q = quyCach(d); return Array.from({ length: q.soTam }, () => (q.loai === 'vi' ? Array.from({ length: q.moiTam }, (_, i) => i) : [0])); }
/** Những món đang nằm trong hộp (hộp chưa mở thì đủ như mới). */
export const trongHop = (d) => HOP_MO.get(d.id)?.con || moiHop(d);

function ghepLai(d, con, o) {
  // mảnh cắt ra từ vỉ nào thì về đúng vỉ đó (hai mảnh không trùng ô, cộng lại không quá một vỉ)
  const moi = quyCach(d).moiTam;
  if (laVi(d) && o.length < moi) { const k = con.find((x) => x.length + o.length <= moi && !x.some((i) => o.includes(i))); if (k) { k.push(...o); k.sort((a, b) => a - b); return; } }
  con.push(o.slice());
}
/** Ghi lại số còn trong hộp sau khi lấy ra. Còn đủ như mới thì coi như chưa mở. */
export function ghiHop(d, con) {
  if (con.length <= quyCach(d).soTam && demVien(d, con) === demVien(d, moiHop(d))) { HOP_MO.delete(d.id); return; }
  HOP_MO.set(d.id, { con: con.map((o) => o.slice()), ngay: HOP_MO.get(d.id)?.ngay || homNay() });
}
/** Trả một món về hộp đã mở. */
export function traVeHop(d, o) { const s = HOP_MO.get(d.id); if (!s) return; const con = s.con.map((x) => x.slice()); ghepLai(d, con, o); ghiHop(d, con); }
export function tomTatHop(d) { const s = HOP_MO.get(d.id); if (!s) return null; return { ngay: s.ngay, con: demVien(d, s.con), tu: laVi(d) ? 'viên' : quyCach(d).tu }; }
/** Đếm số đã lấy: vỉ nguyên tách khỏi viên cắt lẻ. ds = [[ô]…] */
export function demLay(d, ds) {
  const q = quyCach(d), vi = q.loai === 'vi', le = vi ? ds.filter((o) => o.length < q.moiTam) : [], n = ds.length - le.length, v = le.reduce((a, o) => a + o.length, 0);
  return { nguyen: n, vien: v, chu: [(n || !v) && `${n} ${q.tu}`, v && `${v} viên`].filter(Boolean).join(' + ') };
}
