// Bảng "mã thuốc trong danh mục → [ảnh hộp trên kệ, kê đơn hay không]" cho Pharma Crush và Pharma Sort.
// Lấy đúng quy tắc đang chạy ở public/js/tu-thuoc/app.js nên hai nơi không lệch nhau. Chạy lại mỗi khi thêm thuốc hoặc thêm ảnh:
//   node scripts/hop-thuoc/ds.mjs        → ghi public/js/gpp/ds.js, rồi tăng số ?v= của các tệp gpp
// (để ở dạng .js vì khách chưa đăng nhập không tải được tệp .json)
import fs from 'node:fs';
import * as DM from '../../public/js/scenarios/_data/tu-thuoc-catalog.js';
const goc = new URL('../../', import.meta.url);
export function bangAnh() {
  const src = fs.readFileSync(new URL('public/js/tu-thuoc/app.js', goc), 'utf8');
  const lay = (tu, den) => { const i = src.indexOf(tu), j = src.indexOf(den, i); if (i < 0 || j < 0) throw new Error('không thấy ' + tu); return src.slice(i, j + den.length); };
  const ma = ['const DM2 = false;', lay('const OTC_NAMES', ']);'), lay('const drugClass', '\n};'), lay('const PHOTO_SLUGS', ']);'), lay('const PHOTO_MISMATCH', ']);'), lay('function slugify', '\n}'),
    lay('const MO_PHONG', '\n')].join('\n');
  const f = new Function(ma + '; return { drugClass, PHOTO_SLUGS, PHOTO_MISMATCH, slugify, MO_PHONG };')();
  const out = {};
  for (const r of Object.values(DM).find(Array.isArray)) {
    const bd = String(r['Tên biệt dược'] || '').trim(), ten = String(r['Tên hoạt chất'] || '').trim();
    const that = f.slugify(ten), mp = f.slugify(bd || ten);
    const anh = !f.PHOTO_MISMATCH.has(bd) && f.PHOTO_SLUGS.has(that) ? that : f.MO_PHONG.has(mp) ? mp : '';
    out[r.id] = [anh, f.drugClass({ ...r, _gen: ten })];
  }
  return out;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const b = bangAnh(); fs.writeFileSync(new URL('public/js/gpp/ds.js', goc), '// Sinh bằng scripts/hop-thuoc/ds.mjs, đừng sửa tay. Mã thuốc → [ảnh hộp trên kệ, kê đơn hay không]\nexport default {\n' + Object.entries(b).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n};\n');
  console.log(Object.keys(b).length, 'thuốc, thiếu ảnh:', Object.entries(b).filter(([, v]) => !v[0]).map(([k]) => k));
}
