import test from 'node:test';
import assert from 'node:assert/strict';
import { updateMoodState, patientEmotion } from '../../server/pharmacy-mood.js';
import { SCENARIOS } from '../../public/js/pharmacy/scenarios.js';

const fresh = () => ({ context: {}, messages: [] });

test('cảm xúc gốc theo hồ sơ tình huống', () => {
  assert.equal(patientEmotion(SCENARIOS.otc01, fresh()), 'anxious');
  assert.equal(patientEmotion(SCENARIOS.otc02, fresh()), 'hurried_grumpy');
  assert.equal(patientEmotion(SCENARIOS.gpp, fresh()), 'normal');
  assert.equal(patientEmotion({ emotion: 'shy_embarrassed' }, fresh()), 'shy_embarrassed');
  assert.equal(patientEmotion({ emotion: 'lạ' }, fresh()), 'normal');
});

test('mẹ lo lắng (OTC-01) dịu lại khi dược sĩ trấn an', () => {
  const s = fresh();
  updateMoodState(SCENARIOS.otc01, s, 'Bé bị tiêu chảy mấy ngày rồi chị?');
  assert.equal(s.context.emotion, 'anxious');
  updateMoodState(SCENARIOS.otc01, s, 'Chị yên tâm, tình trạng của bé hiện còn nhẹ ạ.');
  assert.equal(s.context.emotion, 'normal');
});

test('khách vội (OTC-02) chỉ dịu khi vừa đồng cảm vừa giải thích lý do', () => {
  const s = fresh();
  updateMoodState(SCENARIOS.otc02, s, 'Em hiểu anh đang rất đau.');
  assert.equal(s.context.emotion, 'hurried_grumpy');
  updateMoodState(SCENARIOS.otc02, s, 'Em hỏi thêm để chọn đúng thuốc an toàn cho anh ạ.');
  assert.equal(s.context.emotion, 'normal');
});
