import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeMission, repeatOrder } from '../../server/tt-grade.js';

const run = (o) => ({ hintsOff: true, errors: 0, asks: 0, tier: 0, ...o });

test('chưa làm lượt nào thì chưa có bậc', () => {
  assert.equal(gradeMission([], 0).level, 0);
});
test('bậc 1: đã hoàn thành nhưng còn gợi ý / còn lỗi / còn hỏi AI', () => {
  assert.equal(gradeMission([run({ hintsOff: false }), run({ errors: 2 }), run({ asks: 1 })]).level, 1);
  assert.equal(gradeMission([], 3).level, 1);   // dữ liệu cũ chỉ có mission_done
});
test('bậc 2: 2 lượt tự chủ', () => {
  const g = gradeMission([run({}), run({}), run({ errors: 1 })]);
  assert.deepEqual([g.level, g.solo, g.done], [2, 2, 3]);
});
test('bậc 3: thêm 2 lượt tự chủ ở mức Khó trở lên', () => {
  assert.equal(gradeMission([run({ tier: 3 }), run({ tier: 4 })]).level, 3);
  assert.equal(gradeMission([run({ tier: 3 }), run({ tier: 1 })]).level, 2);
});
test('nhiệm vụ 1: gửi lại đơn cũ không phải một lượt mới', () => {
  const chay = (...b) => b.reduce((p, [from, step, m = 1]) => repeatOrder(p, { m, from, step }), false);
  assert.equal(chay(['supplier', 'order'], ['order', 'done']), false);                    // lượt thật
  assert.equal(chay(['order', 'done'], ['done', 'order'], ['order', 'done']), true);      // gửi lại đơn cũ
  assert.equal(chay(['done', 'order'], ['order', 'done'], ['done', 'dutru'], ['dutru', 'checking']), false);   // luyện lại từ đầu
  assert.equal(chay(['done', 'order'], ['order', 'dutru']), false);                       // bỏ dở rồi làm lại từ đầu
  assert.equal(chay(['done', 'order'], ['order', 'done'], ['dutru', 'checking'], ['supplier', 'order'], ['order', 'done']), false);   // nhật ký thiếu dòng luyện lại
  assert.equal(chay(['done', 'order'], ['done', 'deliver', 2]), true);                    // bước của nhiệm vụ khác không ảnh hưởng
});
