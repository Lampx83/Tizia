// Danh mục 2 (nhà thuốc mô phỏng) của Nhà thuốc thực hành: dữ liệu sạch, xếp đúng tủ và ngăn thật, đổi danh mục không mất tiến độ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TU_THUOC_CATALOG as DM1 } from '../../public/js/scenarios/_data/tu-thuoc-catalog.js';
import { TU_THUOC_CATALOG_2 as DM } from '../../public/js/scenarios/_data/tu-thuoc-catalog-2.js';

const src = readFileSync(new URL('../../public/js/tu-thuoc/app.js', import.meta.url), 'utf8');
const doan = (a, b) => src.slice(src.indexOf(`/*${a}*/`), src.indexOf(`/*${b}*/`));
const { xepNganThat, xepTu, gopTu } = new Function(doan('XEP-KE', 'HET-XEP-KE') + '; return { xepNganThat, xepTu, gopTu };')();
const { doiTienDo } = new Function(doan('DOI-DM', 'HET-DOI-DM') + '; return { doiTienDo };')();
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9%.,/]+/g, ' ').trim();
const thuoc = (r) => ['Rx', 'OTC'].includes(r['Rx/OTC']);
const lanh = (r) => /^(bảo quản lạnh|tủ lạnh)/i.test(r['Điều kiện bảo quản'] || '');
const MAN = { rx: (r) => !r['KSĐB'] && !lanh(r) && r['Rx/OTC'] === 'Rx', otc: (r) => !r['KSĐB'] && r['Rx/OTC'] === 'OTC', kt: (r) => !thuoc(r) };
const ngan = (ds) => { const m = new Map(); ds.forEach((r) => { const k = r['Tủ'] + '.' + r['Ngăn']; if (!m.has(k)) m.set(k, { tu: r['Tủ'], ngan: r['Ngăn'], items: [] }); m.get(k).items.push(r); }); return [...m.values()]; };

test('mỗi tên chỉ có một mặt hàng, đủ các cột cần dùng', () => {
  assert.ok(DM.length > 500);
  assert.equal(new Set(DM.map((r) => r.id)).size, DM.length);
  assert.equal(new Set(DM.map((r) => fold(r['Tên biệt dược']))).size, DM.length);
  for (const r of DM) {
    for (const k of ['STT Buổi', 'Tên hoạt chất', 'Tên biệt dược', 'Nhóm dược lý', 'Rx/OTC', 'Tủ', 'Ngăn', 'Thẻ']) assert.ok(r[k], `${r.id} thiếu ${k}`);
    if (thuoc(r)) assert.ok(r['Dạng bào chế'], `${r.id} thiếu dạng bào chế`);
    if (r['Đóng gói']) assert.match(r['Đóng gói'], /^[^|]+\|[^|]+\|[1-9]\d*$/, r.id);
    assert.equal(!!r['Đóng gói'], !!r['Quy cách'], r.id);
  }
});
test('phân loại khớp số đăng ký: chữ số thứ năm là 1 thì kê đơn', () => {
  assert.deepEqual(['New V. rohto', 'Osla'].map((t) => DM.find((r) => r['Tên biệt dược'] === t)['Rx/OTC']), ['Rx', 'OTC']);   // theo nhãn hộp, 31/12/2026
  for (const r of DM) { const s = (r['Số đăng ký'] || '').replace(/\s/g, ''); if (/^893\d{9}$/.test(s) && s[4] === '1') assert.equal(r['Rx/OTC'], 'Rx', r.id); }
});
test('thuốc kiểm soát đặc biệt chỉ ở tủ KSĐB; thuốc kê đơn không lẫn vào tủ khác', () => {
  for (const r of DM) {
    assert.equal(r['Tủ'] === 'KSĐB', !!r['KSĐB'], r.id);
    if (r['KSĐB']) continue;
    assert.equal(['1', '2'].includes(r['Tủ']), r['Rx/OTC'] === 'Rx', r.id);
    if (r['Tủ'] === '4') assert.ok(!thuoc(r), r.id);
  }
});
test('thuốc phụ khoa kê đơn đứng chung một ngăn; loại có chất kiểm soát đặc biệt vẫn ở tủ riêng', () => {
  const pk = xepNganThat(ngan(DM.filter(MAN.rx)), (r) => r['Thẻ']).flatMap((c) => c.ngan).filter((h) => h.some((s) => s.g === 'Phụ khoa'));
  assert.equal(pk.length, 1);
  assert.deepEqual(pk[0].map((s) => s.items.map((r) => r['Tên biệt dược']).sort()), [['Betadine vaginal douche', 'Famiga', 'Metrima', 'Polygynax', 'Vigisup']]);
  for (const t of ['Canvey', 'Gynoternan', 'Menystin', 'Neo-penotran']) assert.equal(DM.find((r) => r['Tên biệt dược'] === t)['Tủ'], 'KSĐB', t);
});
test('tủ kiểm soát đặc biệt: thuốc có chất bị cấm trong một số ngành đứng gọn một tủ', () => {
  const ks = DM.filter((r) => r['Tủ'] === 'KSĐB'), cam = /bị cấm/, so = [{ loai: 'ks', nhom: [/độc/, /phối hợp/] }, { loai: 'ks', nhom: [cam] }];
  const nhom = [...new Set(ks.map((r) => r['KSĐB']))].map((g) => ({ g, items: ks.filter((r) => r['KSĐB'] === g) }));
  const tu = gopTu(xepTu(nhom, so, 5, 5), 5);
  assert.equal(tu.length, 2);
  assert.equal(tu.flatMap((c) => c.ngan.flat(2)).flatMap((s) => s.items).length, ks.length);
  assert.equal(tu.filter((c) => c.ngan.flat().some((s) => cam.test(s.g))).length, 1);
});
test('ảnh dùng lại đúng tên biệt dược của danh mục 1', () => {
  const ten = new Set(DM1.map((r) => r['Tên biệt dược']));
  for (const r of DM) if (r['Ảnh theo']) assert.ok(ten.has(r['Ảnh theo']), r.id);
});
for (const [man, loc] of Object.entries(MAN)) test(`màn ${man}: mọi mặt hàng lên đúng một tủ, giữ thứ tự tủ và ngăn`, () => {
  const ds = DM.filter(loc), tu = xepNganThat(ngan(ds), (r) => r['Thẻ']);
  const ra = tu.flatMap((c) => c.ngan.flatMap((h) => h.flatMap((s) => s.items)));
  assert.deepEqual(ra.map((r) => r.id).sort(), ds.map((r) => r.id).sort());
  const so = ra.map((r) => Number(r['Tủ'] + r['Ngăn'])); assert.deepEqual(so, so.slice().sort((a, b) => a - b));
  tu.forEach((c) => {
    assert.ok(c.ngan.length >= 1 && c.ngan.length <= 5, c.noi);
    c.ngan.forEach((h) => assert.ok(h.reduce((a, s) => a + s.items.length, 0) <= 5, c.noi));
    assert.equal(new Set(c.ngan.flatMap((h) => h.flatMap((s) => s.items.map((r) => r['Tủ'])))).size, 1, c.noi);
  });
});
test('ngăn dài thì xếp 5 hộp một hàng rồi mới tách; ngăn liền nhau cùng nhóm hoặc còn chỗ thì đứng chung', () => {
  const n = (tu, ng, k, g) => ({ tu, ngan: ng, items: Array.from({ length: k }, () => g) });
  const x = (...ds) => xepNganThat(ds, (r) => r).map((c) => [c.noi, c.ngan.length]);
  assert.deepEqual(x(n('1', '1', 25, 'A'), n('1', '2', 4, 'B'), n('1', '3', 8, 'C'), n('2', '1', 4, 'D'), n('2', '2', 0, 'E')),
    [['Tủ 1, ngăn 1', 5], ['Tủ 1, ngăn 2–3', 3], ['Tủ 2, ngăn 1', 1]]);
  assert.deepEqual(x(n('1', '1', 26, 'A')), [['Tủ 1, ngăn 1 (1/2)', 4], ['Tủ 1, ngăn 1 (2/2)', 3]]);
  assert.deepEqual(x(n('3', '3', 6, 'A'), n('3', '4', 13, 'A')), [['Tủ 3, ngăn 3–4', 5]]);
});
test('một nhóm vừa một tủ thì không để ra hai tủ', () => {
  for (const loc of Object.values(MAN)) {
    const o = new Map(), ds = DM.filter(loc);
    xepNganThat(ngan(ds), (r) => r['Thẻ']).forEach((c, i) => c.ngan.flat().forEach((s) => { if (!o.has(s.g)) o.set(s.g, new Set()); o.get(s.g).add(i); }));
    for (const [g, v] of o) {
      if (ds.filter((r) => r['Thẻ'] === g).length <= 25) assert.equal(v.size, 1, g);
      const a = [...v]; assert.equal(Math.max(...a) - Math.min(...a), a.length - 1, `${g}: các tủ phải liền nhau`);
    }
  }
});
test('đổi danh mục: nhiệm vụ dở của mỗi danh mục được cất và lấy lại', () => {
  const K = 'tu-thuoc-mo-phong:', kho = { [K + 'mission1']: 'a', [K + 'm1items']: 'x', [K + 'm1count']: '3' };
  doiTienDo(kho, '1'); assert.equal(kho[K + 'mission1'], 'a');
  doiTienDo(kho, '2'); assert.equal(kho[K + 'mission1'], undefined); assert.equal(kho[K + 'm1count'], '3');
  kho[K + 'mission1'] = 'b'; kho[K + 'mission2'] = 'c';
  doiTienDo(kho, '1'); assert.equal(kho[K + 'mission1'], 'a'); assert.equal(kho[K + 'm1items'], 'x'); assert.equal(kho[K + 'mission2'], undefined);
  doiTienDo(kho, '2'); assert.equal(kho[K + 'mission1'], 'b'); assert.equal(kho[K + 'mission2'], 'c'); assert.equal(kho[K + 'm1items'], undefined);
});

test('biển ngăn ghi đúng cột "Thẻ dán tủ", không kèm Rx hay OTC, không viết lại', () => {
  assert.ok(DM.every((r) => !/\b(Rx|OTC)\b/.test(r['Thẻ'])));
  const src = readFileSync(new URL('../../public/js/tu-thuoc/app.js', import.meta.url), 'utf8');
  assert.match(src, /const theCua = it => it\['Thẻ'\] \|\| nhomMo\(it\);/);
});
test('thuốc bảo quản lạnh: cả hai danh mục đều có, đứng trong tủ lạnh, không bày ở tủ khác', () => {
  for (const ds of [DM1, DM]) assert.ok(ds.filter((r) => lanh(r) && !/độc/i.test(r['KSĐB'] || '')).length >= 2);
  assert.deepEqual(DM.filter(lanh).map((r) => r['Tên biệt dược']).sort(), ['Gynoflor', 'Oculat']);
  assert.match(src, /TU_MODE === 'lanh' \? m1IsCold\(rec\)/);
  assert.match(src, /const bayO = rec => TU_MODE === 'lanh' \|\| \(!m1IsCold\(rec\)/);
  assert.match(src, /const VONG = \['ks','rx','otc','kt','lanh'\]/);
});
