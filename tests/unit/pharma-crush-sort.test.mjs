// Pharma Crush, Pharma Sort: kho thuốc lấy từ danh mục thật, màn nào cũng chỉ có một đáp án đúng.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as catalog from '../../public/js/scenarios/_data/tu-thuoc-catalog.js';
import ds from '../../public/js/gpp/ds.js';
import { taoKho, tenNgan, tenBietDuoc, NHOM, CHUONG } from '../../public/js/gpp/kho.js';
import { hinh } from '../../public/js/gpp/vien.js';
import * as G from '../../public/js/gpp/crush.js';
import { sortLevelConfig, cardOfGroup } from '../../public/js/gpp/sort-data.js';
import { cauDo, nhoDung, nhoSai, trongSo, daThuoc, xepChu } from '../../public/js/gpp/tro-choi.js';
import { bangAnh } from '../../scripts/hop-thuoc/ds.mjs';

const dm = Object.values(catalog).find(Array.isArray);
const kho = taoKho(dm, ds);
const motDapAn = (nhom) => {
  assert.ok(!['Kháng sinh', 'Điều trị lao'].every((t) => nhom.some((g) => g.name === t)), 'kháng sinh và thuốc lao chung màn');                                         // không hoạt chất nào nằm ở hai nhóm cùng màn
  const o = new Map(), bo = /^(natri|kali|calci|glucose|magnesi|nhôm)/i;
  for (const g of nhom) for (const d of g.drugs) for (const c of d.chat || []) { if (bo.test(c)) continue; const k = c.toLowerCase(); if (o.has(k)) assert.equal(o.get(k), g.name, k); o.set(k, g.name); }
};

test('bảng ảnh ds.js khớp danh mục và ảnh đang có', async () => {
  assert.deepEqual(ds, await bangAnh());
  for (const g of kho) for (const d of g.drugs) assert.ok(fs.existsSync(new URL('../../public' + d.anh.split('?')[0], import.meta.url)), d.anh);
});
test('kho có đủ 15 nhóm, tên không còn quy cách đóng gói', () => {
  assert.equal(kho.length, NHOM.length);
  const all = kho.flatMap((g) => g.drugs); assert.ok(all.length > 200); assert.equal(new Set(all.map((d) => d.id)).size, all.length);
  for (const d of all) { assert.ok(d.ten.length > 1); assert.doesNotMatch(d.bd, /\bH\d+|\d(NE|NA)\b/, d.bd); assert.doesNotMatch(d.ten, / {2}|vinpocetin|tyrothricin/i); }
  assert.equal(tenBietDuoc('Augmentin 1gNE tím H14v GSK'), 'Augmentin 1g'); assert.equal(tenBietDuoc('Decolgen ND H120v United'), 'Decolgen ND'); assert.equal(tenBietDuoc('Alaxan4v NE H100v United'), 'Alaxan');
  assert.equal(tenNgan('Metoprolol tartrat 50mg'), 'Metoprolol');
  for (const c of CHUONG) for (const t of c) assert.ok(NHOM.some((n) => n.name === t), t);
});
test('Pharma Crush: 40 màn đều dựng được, một đáp án, các nhóm cùng màn khác màu', () => {
  G.setGrid(5, 5);
  for (let l = 1; l <= 40; l++) for (const k of [kho, G.buildGroups()]) {
    const c = G.levelConfig(l, k); motDapAn(c.pool); assert.ok(c.pool.length >= 3 && c.pool.length <= 5); c.pool.forEach((g) => assert.ok(g.drugs.length >= 2, g.name));
    assert.equal(new Set(c.pool.map((g) => g.hex)).size, c.pool.length, 'trùng màu ở màn ' + l);
    const b = G.newBoard(c.pool); assert.ok(G.hasValidMove(b)); assert.equal(G.findMatches(b).size, 0); assert.ok(c.moves >= 16 && c.goals.every((g) => g.need > 0 && c.pool.some((x) => x.name === g.group)));
  }
  G.setGrid(5, 5);
});
test('gợi ý màu và hình giảm dần, thuốc nhớ tốt mất gợi ý trước', () => {
  for (const l of [1, 2, 3]) assert.equal(G.levelConfig(l, kho).trang.size, 0);
  const tiLe = (l) => { const c = G.levelConfig(l, kho); return c.trang.size / c.pool.reduce((a, g) => a + g.drugs.length, 0); };
  assert.ok(tiLe(4) > 0 && tiLe(4) < .3); assert.ok(tiLe(8) > tiLe(4)); assert.ok(tiLe(14) > tiLe(8)); assert.ok(tiLe(19) > tiLe(14)); assert.equal(tiLe(24), 1);
  const nho = {}, c = G.levelConfig(9, kho, undefined, (d) => (nho[d.id] ??= Math.random()));
  for (const g of c.pool) { const t = g.drugs.filter((d) => c.trang.has(d.id)), m = g.drugs.filter((d) => !c.trang.has(d.id)); for (const a of t) for (const b of m) assert.ok(nho[a.id] >= nho[b.id]); }
});
test('viên nổ: ghép bốn thì được một viên, nổ vùng 3×3 và nổ dây chuyền', () => {
  G.setGrid(3, 5); const o = (g, sp = null) => ({ group: g, drug: { ten: g }, sp });
  const b = [[o('A'), o('A'), o('A'), o('A'), o('B')], [o('B'), o('C'), o('B'), o('C'), o('B')], [o('C'), o('B'), o('C'), o('B'), o('C')]], p = G.planMatches(b, { r: 0, c: 1 });
  assert.equal(p.clear.size, 4); assert.deepEqual(p.creates.map((x) => [x.r, x.c, x.sp]), [[0, 1, 'no']]);
  b[1][1].sp = 'no'; assert.equal(G.triggerSpecial(b, 1, 1).size, 9); b[1][2].sp = 'no'; assert.equal(G.triggerSpecial(b, 1, 1).size, 12); assert.equal(G.triggerSpecial(b, 0, 0), null); G.setGrid(5, 5);
});
test('nhóm nào cũng có biểu tượng riêng, cố định để nhớ nhóm: kháng sinh là cái khiên', () => {
  const h = NHOM.map((n) => hinh(n.name, 24).replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/#[gh]i\d+/g, '').replace(/#[0-9a-f]{6}/g, '')); assert.equal(new Set(h).size, NHOM.length);
  assert.ok(h[NHOM.findIndex((n) => n.name === 'Kháng sinh')].includes('M20 4.5l12.5 4.6v10.4c0 8.2-5.6 13.3-12.5 16'));
});
test('Pharma Sort: năm tủ, số lượt dư, cứ ba màn có một màn băng chuyền', () => {
  for (let l = 1; l <= 40; l++) for (const k of [kho, G.buildGroups()]) {
    const c = sortLevelConfig(l, k); assert.equal(c.lanes.length, 5, 'màn ' + l); assert.equal(new Set(c.lanes.map((g) => g.hex)).size, 5, 'trùng màu ở màn ' + l); motDapAn(c.lanes); assert.ok(c.moves >= c.target + 5); assert.equal(c.kieu, l % 3 ? 'quay' : 'bang'); assert.equal(cardOfGroup(c.lanes[0]).group, c.lanes[0].name);
  }
});
test('chỉ ghi nhầm khi hộp rơi vào cạnh một cặp khác nhóm', () => {
  G.setGrid(3, 3); const o = (g) => ({ group: g, drug: { ten: g } }), b = [[o('A'), o('B'), o('C')], [o('D'), o('E'), o('A')], [o('C'), o('B'), o('E')]];
  assert.equal(G.nghiNham(b, { r: 0, c: 0 }, { r: 0, c: 1 }), null);
  const d = [[o('X'), o('K'), o('K')], [o('D'), o('E'), o('A')], [o('C'), o('B'), o('E')]], n = G.nghiNham(d, { r: 1, c: 0 }, { r: 0, c: 0 });
  assert.deepEqual([n.nhom, n.voi], ['D', 'K']); G.setGrid(5, 5);
});
test('câu đố có đúng một đáp án; thuốc hay nhầm được gặp nhiều hơn', () => {
  const st = { nho: {}, nham: {} }, pool = G.levelConfig(13, kho).pool, d = pool[0].drugs[0];
  for (let i = 0; i < 200; i++) { const q = cauDo(pool, st); assert.equal(q.chon.filter((c) => c.ma === q.dung).length, 1); assert.equal(new Set(q.chon.map((c) => c.ma)).size, 4); if (q.kieu === 'hop') assert.equal(q.chon.filter((c) => c.thuoc.nhom === q.nhom.name).length, 1); }
  const t0 = trongSo(d, st); nhoSai(d, st); assert.ok(trongSo(d, st) > t0);
  nhoDung(d, 3, st); assert.equal(nhoDung(d, 3, st), true); assert.ok(daThuoc(d, st)); assert.equal(st.nham[d.id], undefined);
});
test('nhãn không bao giờ cắt cụt tên thuốc', () => {
  for (const g of kho) for (const d of g.drugs) { const r = xepChu(d.ten, 60, 24, 13.5); assert.equal(r.html.replace(/-?<br>/g, '').replace(/ /g, ''), d.ten.replace(/ /g, '')); assert.ok(r.px >= 6, d.ten + ' ' + r.px); }
});
