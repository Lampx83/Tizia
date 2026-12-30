import test from 'node:test';
import assert from 'node:assert/strict';
import { MUC, MA_TIEU_CHI, kiemMuc, kiemNhap, datDangDung, lay, laySo, layHoSo, promptCham, promptCo, danhSachCo, systemBenhNhan, dungCoDinh, TINH_HUONG } from '../../server/pharmacy-prompts.js';
import { SCENARIOS, SCENARIO_CARDS } from '../../public/js/pharmacy/scenarios.js';

const msg = [{ speaker: 'patient', content: 'Tôi đau răng {tieu_chi} $&' }, { speaker: 'student', content: 'Anh đau lâu chưa ạ?' }];

test('mọi bản gốc đều qua được bước kiểm tra', () => {
  for (const [k, d] of Object.entries(MUC)) assert.equal(kiemMuc(k, d.goc).loi, undefined, k);
});
test('chặn bản sửa làm hỏng chấm điểm', () => {
  assert.match(kiemMuc('cd.khuon', MUC['cd.khuon'].goc.replace('{hoi_thoai}', '')).loi, /hoi_thoai/);
  assert.match(kiemMuc('cd.tieuchi', MUC['cd.tieuchi'].goc.replace('### B2.', 'B2.')).loi, /B2/);
  assert.match(kiemMuc('cd.co.khuon', MUC['cd.co.khuon'].goc.replace('\n3. ', '\n7. ')).loi, /đánh số/);
  assert.ok(kiemMuc('bn.luat', '   ').loi);
  assert.ok(kiemMuc('constructor', 'x').loi);
});
test('thông số có giới hạn, nhận dấu phẩy thập phân', () => {
  assert.deepEqual(kiemMuc('bn.temperature', '0,7'), { gt: '0.7' });
  for (const v of ['9', '', 'abc']) assert.ok(kiemMuc('bn.temperature', v).loi, v);
  assert.ok(kiemMuc('bn.max_tokens', '120.5').loi);
  assert.equal(kiemNhap({ 'bn.temperature': '9' }).key, 'bn.temperature');
});
test('lời thoại chứa {…} không bị điền tiếp', () => {
  const p = promptCham('otc02', msg, [], ['A1', 'A2']);
  assert.ok(p.includes('Khách hàng: Tôi đau răng {tieu_chi} $&'));
  assert.ok(p.includes('### A1.') && p.includes('### A2.') && !p.includes('### A3.'));
});
test('nháp chỉ áp cho lượt thử, bản đã áp dụng dùng cho mọi lượt', () => {
  const nhap = { 'bn.luat': 'LUẬT NHÁP', 'cd.hoso': '0' };
  assert.ok(systemBenhNhan('otc01', false, nhap).endsWith('LUẬT NHÁP'));
  assert.ok(!systemBenhNhan('otc01', false).includes('LUẬT NHÁP'));
  assert.ok(promptCo('otc01', msg, [], nhap).includes(layHoSo('otc01')));
  assert.ok(!promptCo('otc01', msg, []).includes(layHoSo('otc01')));
  datDangDung(new Map([['cd.temperature', '0.4']]));
  assert.equal(laySo('cd.temperature'), 0.4); assert.equal(lay('cd.temperature', { 'cd.temperature': '0.1' }), '0.1');
  datDangDung(new Map());
});
test('đủ 20 tiêu chí AI chấm và 5 lỗi an toàn', () => { assert.equal(MA_TIEU_CHI.length, 20); assert.equal(danhSachCo().length, 5); });
test('hồ sơ đã viết lại thì được ưu tiên và không dùng câu viết sẵn của kịch bản gốc', () => {
  const nhap = { 'bn.hoso.otc01': 'HỒ SƠ MỚI CỦA CÔ' }, vb = systemBenhNhan('otc01', false, nhap);
  assert.ok(vb.indexOf('HỒ SƠ MỚI CỦA CÔ') > vb.indexOf('LÀM THEO HỒ SƠ') && vb.startsWith('GIỚI HẠN VAI') && !vb.includes('QUY TẮC ĐIỀU KHIỂN'));
  assert.ok(systemBenhNhan('otc01', false, { ...nhap, 'bn.luat': 'LUẬT CỦA CÔ' }).startsWith('LUẬT CỦA CÔ')); assert.ok(systemBenhNhan('otc02', false, nhap).includes('QUY TẮC ĐIỀU KHIỂN'));
  assert.equal(dungCoDinh('otc01', nhap), false); assert.equal(dungCoDinh('otc02', nhap), true); assert.equal(dungCoDinh('otc01'), true);
  assert.equal(dungCoDinh('otc01', { 'bn.hoso.otc01': MUC['bn.hoso.otc01'].goc + '\n' }), true); assert.equal(dungCoDinh('hospital'), true);
  datDangDung(new Map(Object.entries(nhap))); assert.equal(dungCoDinh('otc01'), false); datDangDung(new Map());
});
test('tình huống nào sinh viên chọn được thì tự có hồ sơ và tiêu chí trong tab Prompt AI', () => {
  assert.equal(TINH_HUONG.length, SCENARIO_CARDS.length);
  for (const c of SCENARIO_CARDS) { assert.equal(MUC['bn.hoso.' + c.id].goc, SCENARIOS[c.id].npcPersona); assert.ok(MUC['cd.tieuchi.' + c.id], c.id); }
});
test('tiêu chí riêng: chưa sửa thì theo Tiêu chí chung, sửa rồi thì chỉ áp cho tình huống đó', () => {
  const chung = MUC['cd.tieuchi'].goc.replace('### A1. ', '### A1. CHUNG '), rieng = MUC['cd.tieuchi'].goc.replace('### A1. ', '### A1. RIÊNG ');
  const p = (id, nhap) => promptCham(id, msg, [], ['A1'], nhap);
  assert.ok(p('otc01', { 'cd.tieuchi': chung }).includes('A1. CHUNG')); assert.ok(!p('otc02', { 'cd.tieuchi': chung }).includes('A1. CHUNG'));
  assert.ok(p('otc01', { 'cd.tieuchi': chung, 'cd.tieuchi.otc01': rieng }).includes('A1. RIÊNG')); assert.ok(p('gpp', { 'cd.tieuchi': chung, 'cd.tieuchi.otc01': rieng }).includes('A1. CHUNG'));
});
test('hồ sơ đã viết lại thì AI chấm nhận đủ, trừ khi giảng viên tự đặt giới hạn', () => {
  const nhap = { 'bn.hoso.otc01': 'x'.repeat(9000) + ' PHẦN CUỐI' };
  assert.ok(promptCham('otc01', msg, [], ['A1'], nhap).includes('PHẦN CUỐI')); assert.ok(promptCo('otc01', msg, [], nhap).includes('PHẦN CUỐI'));
  assert.ok(!promptCham('otc01', msg, [], ['A1'], { ...nhap, 'cd.hoso': '4000' }).includes('PHẦN CUỐI'));
});
