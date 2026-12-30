import test from 'node:test';
import assert from 'node:assert/strict';
import { HOP_MO, demLay, ghiHop, tomTatHop, traVeHop, trongHop } from '../../public/js/pharmacy/hop-mo.js';

const goi = { id: 'g', name: 'Gói', form: 'Bột pha hỗn dịch', pack: 'Hộp 12 gói' }, vi = { id: 'v', name: 'Vỉ', form: 'Viên nén', pack: 'Hộp 2 vỉ x 10 viên' };

test('lấy 3 gói trong hộp 12 gói: hộp nhớ còn 9, trả đủ thì hộp như chưa mở', () => {
  const con = trongHop(goi); assert.equal(con.length, 12); assert.equal(tomTatHop(goi), null);
  ghiHop(goi, con.slice(3)); assert.deepEqual([tomTatHop(goi).con, tomTatHop(goi).tu], [9, 'gói']); assert.equal(trongHop(goi).length, 9);
  for (let i = 0; i < 3; i++) traVeHop(goi, [0]);
  assert.equal(HOP_MO.has('g'), false); assert.equal(trongHop(goi).length, 12);
});
test('cắt lẻ 4 viên: phần còn lại nằm đúng vỉ, trả về thì ghép lại vỉ nguyên', () => {
  const [a, b] = trongHop(vi), lay = a.slice(0, 4); ghiHop(vi, [a.slice(4), b]);
  assert.equal(tomTatHop(vi).con, 16); traVeHop(vi, lay); assert.equal(HOP_MO.has('v'), false);
});
test('hai mảnh ghép vừa một vỉ thì tính đủ số viên, không mất viên', () => {
  const [a, b] = trongHop(vi); ghiHop(vi, [a.slice(4)]); traVeHop(vi, b); assert.equal(tomTatHop(vi).con, 16); traVeHop(vi, a.slice(0, 4)); assert.equal(HOP_MO.has('v'), false);
});
test('chữ đếm tách vỉ nguyên và viên lẻ', () => {
  const [a] = trongHop(vi); assert.equal(demLay(goi, [[0], [0]]).chu, '2 gói'); assert.equal(demLay(goi, []).chu, '0 gói');
  assert.equal(demLay(vi, [a, a.slice(0, 4)]).chu, '1 vỉ + 4 viên'); assert.equal(demLay(vi, [a.slice(0, 4)]).chu, '4 viên');
});
