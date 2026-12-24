// Phòng sát hạch lái xe: người lái mẫu phải thi đạt ở mọi hạng; phạm lỗi thì bị trừ đúng mức của thông tư.
// Chia làm bốn file để node --test chạy song song.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chay } from '../helpers/sat-hach.js';

for (const id of ['D1', 'D2', 'D']) {
  test(`lái mẫu hạng ${id} thi trong hình đạt, không mất điểm`, () => { const t = chay(id); assert.equal(t.dat, true, t.lyDo); assert.equal(t.diem, 100, JSON.stringify(t.loi)); });
}
