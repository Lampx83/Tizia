// Xếp tủ thuốc của Nhà thuốc thực hành (public/js/tu-thuoc/app.js): không rơi thuốc, không quá sức chứa,
// sản phẩm không phải thuốc luôn ở kệ riêng, tủ trống thì dồn lại.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../public/js/tu-thuoc/app.js', import.meta.url), 'utf8');
const doan = src.slice(src.indexOf('/*XEP-KE*/'), src.indexOf('/*HET-XEP-KE*/'));
const { chiaNgan, xepTu, gopTu } = new Function(doan + '; return { chiaNgan, xepTu, gopTu };')();
const nhom = (g, n) => ({ g, items: Array.from({ length: n }, (_, i) => g + i) });
const SO = [
  { loai: 'otc', nhom: [/GIẢM ĐAU/, /HÔ HẤP/] },
  { loai: 'otc', nhom: [/HISTAMIN/, /VIRUS/, /NẤM/] },
  { loai: 'otc', nhom: [/KHÁNG SINH/] },
  { loai: 'otc', nhom: [/KHÁNG SINH/, /DỊCH TRUYỀN/] },
  { loai: 'khac', nhom: [/THỰC PHẨM/] },
];
const xep = ds => gopTu(xepTu(ds, SO), 5);
const kiem = (ds, tu) => {
  const vao = ds.flatMap(x => x.items).sort(), ra = tu.flatMap(c => c.ngan.flatMap(n => n.flatMap(s => s.items))).sort();
  assert.deepEqual(ra, vao);                                   // mỗi thuốc đúng một chỗ
  tu.forEach(c => { assert.ok(c.ngan.length >= 1 && c.ngan.length <= 5);
    c.ngan.forEach(n => { const k = n.reduce((a, s) => a + s.items.length, 0); assert.ok(k <= (n.every(s => /DỊCH TRUYỀN/.test(s.g)) ? 5 : 4)); }); });
};

test('đủ nhóm: mỗi thuốc nằm đúng một ngăn, không ngăn nào quá sức chứa', () => {
  const ds = [nhom('GIẢM ĐAU', 10), nhom('HÔ HẤP', 4), nhom('HISTAMIN', 10), nhom('VIRUS', 1), nhom('NẤM', 1), nhom('KHÁNG SINH', 26), nhom('DỊCH TRUYỀN', 5), nhom('THỰC PHẨM', 2)];
  kiem(ds, xep(ds));
});
test('sản phẩm không phải thuốc không chung tủ với thuốc', () => {
  const tu = xep([nhom('GIẢM ĐAU', 2), nhom('THỰC PHẨM', 2)]);
  assert.equal(tu.length, 2);
  assert.deepEqual(tu.map(c => c.loai), ['otc', 'khac']);
});
test('mới mở ít nhóm thì dồn vào một tủ', () => {
  const tu = xep([nhom('GIẢM ĐAU', 10), nhom('VIRUS', 1)]);
  assert.equal(tu.length, 1);
});
test('nhóm lạ trong danh mục, nhóm quá dài vẫn được xếp hết', () => {
  const ds = [nhom('NHÓM MỚI', 7), nhom('KHÁNG SINH', 57), nhom('GIẢM ĐAU', 33)];
  kiem(ds, xep(ds));
});
test('chai dịch truyền hẹp: một ngăn đứng được năm chai', () => {
  assert.deepEqual(chiaNgan(Array(5).fill({ g: 'DỊCH TRUYỀN' }), 5, 4, () => 5), [[0, 5]]);
  assert.equal(chiaNgan(Array(21).fill({ g: 'A' }), 5, 4, () => 4), null);
});
