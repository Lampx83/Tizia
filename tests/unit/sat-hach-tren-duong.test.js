// Phòng sát hạch lái xe: người lái mẫu phải thi đạt ở mọi hạng; phạm lỗi thì bị trừ đúng mức của thông tư.
// Chia làm bốn file để node --test chạy song song.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chay } from '../helpers/sat-hach.js';

test('lái mẫu đạt ở các phần còn lại', () => {
  for (const [id, phan, luat, o] of [['B', 'hinh', 'tt108', { tuDong: true }], ['A1', 'hinh', 'tt108'], ['A1', 'tinh-huong', 'tt108'], ['A', 'tinh-huong', 'tt108'], ['B', 'duong', 'tt12'], ['D', 'duong', 'tt12'], ['CE', 'duong', 'tt12'], ['BE', 'duong', 'tt12']]) assert.equal(chay(id, phan, luat, o).dat, true, `${id} ${phan} ${luat}`);
});
