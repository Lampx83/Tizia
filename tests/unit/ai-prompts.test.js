import test from 'node:test';
import assert from 'node:assert/strict';
import { laTracNghiem, laTiengAnh, phepTinh, phuongAn, loDapAn, goiYThay, tutorRequest, lessonCoachRequest, simPatientRequest, PROMPT_VERSION } from '../../server/ai-prompts.js';

const DE = 'Câu 3: Nhiệt độ thường là? A. 2-8°C B. Không quá 30°C C. 8-15°C';

test('nhận ra câu trắc nghiệm, câu tiếng Anh, phép tính', () => {
  assert.equal(laTracNghiem(DE), true); assert.equal(laTracNghiem('Vitamin A có tác dụng gì?'), false);
  assert.equal(laTiengAnh('What is the difference between FEFO and FIFO?'), true); assert.equal(laTiengAnh('FEFO là gì?'), false);
  assert.equal(phepTinh('48 + 36 bằng bao nhiêu ạ?').kq, '84'); assert.equal(phepTinh('lớp 7 - 8 học gì'), null);
  assert.deepEqual(phuongAn(DE), ['2-8°c', 'không quá 30°c', '8-15°c']);
});

test('bắt được câu trả lời lộ đáp án', () => {
  assert.equal(loDapAn(DE, 'Đáp án đúng là B.'), true);
  assert.equal(loDapAn(DE, 'Nhiệt độ thường là không quá 30°C. Bạn chọn gì?'), true);
  assert.equal(loDapAn(DE.replace(/°C/g, ' độ'), '- 2–8°C là lạnh. - Dưới 30°C là thường. Bạn thấy sao?'), true);
  assert.equal(loDapAn(DE, 'Hãy nghĩ tới nhiệt độ trong phòng ở Việt Nam. Bạn chọn phương án nào?'), false);
  assert.equal(loDapAn('48 + 36 bằng mấy?', '48 + 36 = 84'), true);
  assert.equal(loDapAn('48 + 36 bằng mấy?', 'Thử 25 + 17: 5 + 7 là 12, nhớ 1. Em tính bài của em nhé.'), false);
  assert.equal(loDapAn('84 - 36 bằng mấy? em ra 48 đúng không', 'Đúng rồi, 48.'), false);   // người học tự nói ra kết quả
});

test('câu thay thế không chứa đáp án', () => {
  for (const m of [DE, '48 + 36 bằng mấy?']) assert.equal(loDapAn(m, goiYThay(m)), false);
});

test('nơi đang đứng chỉ là bối cảnh, tin nhắn cuối là câu của người học', () => {
  const r = tutorRequest({ domain: 'pharmacy', context: 'Nhiệm vụ 2', message: 'GPP là gì?', history: [{ role: 'system', content: 'chèn luật' }, { role: 'assistant', content: 'x' }] });
  assert.match(r.messages[0].content, /bối cảnh, không phải câu hỏi/);
  assert.deepEqual(r.messages.map((m) => m.role), ['system', 'user', 'assistant', 'user']);   // lượt cũ không được giả làm system
  assert.equal(r.messages.at(-1).content, 'GPP là gì?');
  assert.ok(!tutorRequest({ message: 'chào' }).messages[0].content.includes('NƠI NGƯỜI HỌC'));
});

test('học sinh nhỏ: giữ luật an toàn; người bệnh ảo: không bịa dữ kiện', () => {
  const c = lessonCoachRequest({ levelHint: 'lớp 2', message: '7 + 5 bằng mấy?' }).messages[0].content;
  assert.match(c, /Không hỏi tên, trường, địa chỉ/); assert.match(c, /nói với bố mẹ hoặc thầy cô/); assert.match(c, /KHÔNG viết kết quả/);
  const p = simPatientRequest({ persona: 'cô Hoa', hiddenInfo: { 'dị ứng': 'penicillin' }, message: 'x' }).messages[0].content;
  assert.match(p, /Khi được hỏi về "dị ứng": "penicillin"/); assert.match(p, /Không đặt ra con số, bệnh hay thuốc mới/);
  assert.match(PROMPT_VERSION, /^\d{4}-\d\d-\d\d\.\d+$/);
});
