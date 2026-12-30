// Phòng sát hạch lái xe: người lái mẫu phải thi đạt ở mọi hạng; phạm lỗi thì bị trừ đúng mức của thông tư.
// Chia làm bốn file để node --test chạy song song.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chay, hangs, SAT_HACH } from '../helpers/sat-hach.js';

test('đủ 15 hạng, mỗi hạng có thời gian thi ở cả hai thông tư', () => {
  assert.equal(hangs.length, 15);
  for (const l of SAT_HACH.filter((d) => d.kind === 'luat')) for (const h of hangs) assert.ok(l.phut[h.id] > 0, `${l.luat} ${h.id}`);
});
for (const id of ['A1', 'A', 'B1', 'BE', 'C1E', 'CE', 'D1E', 'D2E', 'DE']) {
  test(`lái mẫu hạng ${id} thi trong hình đạt, không mất điểm`, () => { const t = chay(id); assert.equal(t.dat, true, t.lyDo); assert.equal(t.diem, 100, JSON.stringify(t.loi)); });
}
test('không thắt dây an toàn khi xuất phát bị trừ 5 điểm', () => {
  const t = chay('B', 'hinh', 'tt12', { pha: (xe, thi) => { thi.vat.day = false; } });
  assert.equal(t.loi[0].ma, 'day-an-toan'); assert.equal(t.loi[0].tru, 5); assert.equal(t.diem, 95);
});
test('lên vỉa hè bị đình chỉ', () => {
  const t = chay('B', 'hinh', 'tt12', { pha: (xe, thi) => { if (thi.s > 30) xe.lai = -1; } });
  assert.equal(t.dat, false); assert.equal(t.loi.at(-1).ma, 'len-via');
});
test('vượt đèn đỏ trên đường bị trừ 10 điểm', () => {
  const t = chay('B', 'duong', 'tt12', { pha: (xe, thi) => { if (thi.moc?.ma === 'd-den') { xe.ga = 0.5; xe.phanh = 0; xe.con = 0; } } });
  assert.ok(t.loi.some((l) => l.ma === 'd-quy-tac' && l.tru === 10), JSON.stringify(t.loi));
});
