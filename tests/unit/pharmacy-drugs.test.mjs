// Danh mục nhà thuốc: mỗi thuốc một mã (trùng mã thì bản sau đè bản trước khi nạp vào DB), có chỗ trên kệ, ngày hợp lý.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_DRUGS } from '../../public/js/scenarios/_data/pharmacy-drugs.js';
import PLACE from '../../public/js/pharmacy/drug-placement.js';

test('mã thuốc và mã vạch không trùng nhau', () => {
  for (const k of ['id', 'sku', 'barcode']) assert.equal(new Set(ALL_DRUGS.map((d) => d[k])).size, ALL_DRUGS.length, `trùng ${k}`);
});
test('thuốc kê đơn, không kê đơn đều có chỗ trên kệ', () => {
  assert.deepEqual(ALL_DRUGS.filter((d) => /^(rxk|otc)/.test(d.id) && !PLACE[d.id]).map((d) => d.id), []);
});
test('ngày sản xuất đứng trước hạn dùng và không ở tương lai xa', () => {
  const so = (s) => { const [a, b, c] = s.split('/').map(Number); return c * 10000 + b * 100 + a; };
  for (const d of ALL_DRUGS) if (d.mfgDate && d.expDate) { assert.ok(so(d.mfgDate) < so(d.expDate), d.id); assert.ok(so(d.mfgDate) <= 20261231, `${d.id} sản xuất ${d.mfgDate}`); }
});
