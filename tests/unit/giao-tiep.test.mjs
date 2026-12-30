import test from 'node:test';
import assert from 'node:assert/strict';
import { GIAO_TIEP_ITEMS } from '../../public/js/scenarios/_data/giao-tiep.js';
import { khopLoi, tach } from '../../web-next/public/sim3d/lab/khop-loi.js';

const hoi = GIAO_TIEP_ITEMS.filter((x) => x.dap);

test('mỗi phòng có đủ lượt, mã không trùng, kết bằng lời chào', () => {
  assert.equal(new Set(GIAO_TIEP_ITEMS.map((x) => x.slug)).size, GIAO_TIEP_ITEMS.length);
  const phong = Map.groupBy ? Map.groupBy(GIAO_TIEP_ITEMS, (x) => x.bai) : GIAO_TIEP_ITEMS.reduce((m, x) => m.set(x.bai, [...(m.get(x.bai) || []), x]), new Map());
  assert.equal(phong.size, 8);
  for (const [bai, l] of phong) { assert.ok(l.length >= 7, bai); assert.ok(l.at(-1).ket, bai); assert.ok(l.slice(0, -1).every((x) => x.viec && (x.dap || x.lam)), bai); }
});
test('mỗi câu hỏi có đúng một câu đúng, câu sai có lời giải thích', () => {
  for (const x of hoi) { assert.equal(x.dap.filter((d) => d.ok).length, 1, x.slug); assert.ok(x.dap.filter((d) => !d.ok).every((d) => d.phan && d.nhac && d.vi), x.slug); }
});
test('đọc đúng câu nào thì nhận ra câu đó', () => {
  for (const x of hoi) x.dap.forEach((d, i) => assert.equal(khopLoi(d.en, x.dap)?.i, i, `${x.slug}: ${d.en}`));
});
test('câu đúng chứa đủ từ khoá của chính nó', () => {
  for (const x of hoi) { const d = x.dap.find((q) => q.ok), a = new Set(tach(d.en)); for (const g of d.khoa) assert.ok(g.some((w) => tach(w).every((q) => a.has(q))), `${x.slug}: ${g}`); }
});
test('nói bằng lời của mình vẫn được nhận, nói lạc đề thì không', () => {
  const lay = (s) => GIAO_TIEP_ITEMS.find((x) => x.slug === s).dap;
  const ok = (s, t) => { const d = lay(s), r = khopLoi(t, d); assert.ok(r && d[r.i].ok, `${s}: ${t}`); };
  ok('giao-tiep-san-bay-1', 'hi I am going to Sydney'); ok('giao-tiep-san-bay-5', 'window please'); ok('giao-tiep-san-bay-7', 'gate 12 at 10:15 right'); ok('giao-tiep-nha-hang-3', 'can I have the salmon please'); ok('giao-tiep-mua-sam-6', "so that's $20"); ok('giao-tiep-khach-san-7', 'what is the wi-fi password'); ok('giao-tiep-lam-quen-7', '6:30 at the station');
  assert.equal(khopLoi('bananas are yellow', lay('giao-tiep-san-bay-1')), null); assert.equal(khopLoi('', lay('giao-tiep-san-bay-1')), null);
});
