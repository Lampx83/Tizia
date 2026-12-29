import test from 'node:test';
import assert from 'node:assert/strict';
import { docMotLan, docSoat, gachMuc, phanMucHoi, soatLuotHoi } from '../../server/pharmacy-prompts.js';

const r = (dc, ta) => `ĐỒNG CẢM: ${dc}\nTRẤN AN: ${ta}`;
const LOI = 'Tôi chưa gặp chuyện này bao giờ', motLan = { loi: LOI, muc: ['tuổi', 'cân nặng'], som: true }, con = ['cân nặng'];

test('mới chào thì chỉ chào lại, chưa kể lý do đến', () => {
  assert.match(docSoat(r('chưa', 'chưa'), { cau: 'Chào chị' }).dan, /chỉ chào lại/);
  assert.doesNotMatch(docSoat(r('chưa', 'chưa'), { cau: 'Em chào chị, em giúp gì được ạ?' }).dan, /chỉ chào lại/);
  assert.doesNotMatch(docSoat(r('có', 'có'), { cau: 'Em chào chị ạ', daNoi: 'Ừ' }).dan, /chỉ chào lại/);
});
test('thiếu một trong hai vế thì còn lo, đủ cả hai thì yên tâm', () => {
  assert.match(docSoat(r('có', 'chưa'), { cau: 'Bé mấy tháng?' }).dan, /câu lo lắng/);
  const du = docSoat(r('có', 'có'), { cau: 'Bé mấy tháng?' });
  assert.ok(du.yen); assert.match(du.dan, /yên tâm/);
});
test('đã yên tâm thì soát lệch một lượt không làm lo lại', () => {
  const x = docSoat(r('chưa', 'chưa'), { cau: 'Bé nặng bao nhiêu?', daYen: true });
  assert.ok(x.yen); assert.doesNotMatch(x.dan, /câu lo lắng/);
});
test('lời thoại một lần: đủ điều kiện thì nói, rồi hết yên tâm; nói rồi hoặc vừa được trấn an thì thôi', () => {
  const x = docSoat(r('có', 'có'), { motLan, con: [], cau: 'Có dùng thuốc gì không?', daYen: true });
  assert.match(x.dan, /PHẢI nói trọn/); assert.equal(x.yen, false);
  assert.doesNotMatch(docSoat(r('có', 'có'), { motLan, con: [], cau: 'Ừ', daNoi: 'Thôi. Tôi chưa gặp chuyện này bao giờ, lo quá.' }).dan, /PHẢI nói trọn/);
  assert.doesNotMatch(docSoat(r('có', 'có'), { motLan, con: [], cau: 'Bé chưa có dấu hiệu nguy hiểm, theo dõi tại nhà nhé' }).dan, /PHẢI nói trọn/);
});
test('lấy thuốc khi chưa giải thích thì kích hoạt nếu hồ sơ có nói; mới chỉ hỏi thì chưa', () => {
  const noi = (cau, ml = motLan) => /PHẢI nói trọn/.test(docSoat(r('có', 'có'), { motLan: ml, con, cau }).dan);
  for (const c of ['Em lấy thuốc cho bé nhé', 'Chắc do ăn dặm, em lấy Smecta với Oresol cho bé nhé.', 'Tổng tiền của chị hết 85 nghìn ạ']) assert.ok(noi(c), c);
  for (const c of ['Bé nặng bao nhiêu?', 'Chị đã cho bé dùng thuốc gì ở nhà chưa?', 'Bé chưa có dấu hiệu nguy hiểm, em lấy thuốc cho bé nhé']) assert.ok(!noi(c), c);
  assert.ok(!noi('Em lấy thuốc cho bé nhé', { ...motLan, som: false }));
});
test('mục đã hỏi thì gạch khỏi danh sách', () => {
  assert.deepEqual(gachMuc('Cân nặng, tuổi.', ['tuổi', 'cân nặng', 'ăn dặm']), ['ăn dặm']);
  assert.deepEqual(gachMuc('mục khác', ['tuổi', 'thuốc']), ['tuổi', 'thuốc']);
  assert.match(phanMucHoi('Bé mấy tháng?', ['tuổi']), /«Bé mấy tháng\?»[\s\S]*tuổi/);
});
test('dược sĩ giải thích tình trạng rồi thì không bật lời thoại một lần ở các lượt sau', () => {
  assert.doesNotMatch(docSoat(r('có', 'có'), { motLan, con: [], cau: 'Chị đợi em nhé', dsNoi: 'Bé chưa có dấu hiệu nguy hiểm đâu chị' }).dan, /PHẢI nói trọn/);
});
test('đọc lời thoại một lần từ hồ sơ; câu không có trong hồ sơ thì bỏ', () => {
  const hs = 'Kích hoạt 1 lần: *"Tôi chưa gặp chuyện này bao giờ. Lo quá!"*';
  assert.deepEqual(docMotLan('LỜI THOẠI: "Tôi chưa gặp chuyện này bao giờ."\nCÁC MỤC: tuổi, cân nặng\nLẤY THUỐC SỚM: có', hs), { loi: 'Tôi chưa gặp chuyện này bao giờ.', muc: ['tuổi', 'cân nặng'], som: true });
  assert.equal(docMotLan('LỜI THOẠI: Tôi bịa ra câu này\nCÁC MỤC: tuổi', hs), null);
  assert.equal(docMotLan('LỜI THOẠI: không\nCÁC MỤC: không', hs), null);
});
test('mô hình trả lời lạc đề thì bỏ qua, không dặn gì', () => {
  assert.deepEqual(docSoat('xin lỗi', { cau: 'Bé mấy tháng?' }), { dan: '', yen: false, con: [] });
  assert.deepEqual(docSoat(null), { dan: '', yen: false, con: [] });
});
test('câu hỏi soát chép câu vừa nói và cắt câu quá dài', () => {
  assert.match(soatLuotHoi('Bé mấy tháng?'), /«Bé mấy tháng\?»/);
  assert.ok(soatLuotHoi('a'.repeat(5000)).length < 2500);
});
