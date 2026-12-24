// Quy cách đóng gói, giá lẻ, giá hộp: đối chiếu trên toàn bộ danh mục thuốc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_DRUGS } from '../../public/js/scenarios/_data/pharmacy-drugs.js';
import { quyCach, luoiVi, giaLe, heSoHop, baoDung } from '../../public/js/pharmacy/quy-cach.js';

const q = (pack, form = 'Viên nén') => { const x = quyCach({ pack, form, brand: 'X' }); return [x.loai, x.soTam, x.moiTam]; };
test('đọc đúng quy cách', () => {
  assert.deepEqual(q('Hộp 5 vỉ x 12 viên'), ['vi', 5, 12]);
  assert.deepEqual(q('Hộp 3 gói x 6 vỉ x 10 viên'), ['vi', 18, 10]);
  assert.deepEqual(q('Hộp 02 vỉ x 10 ống x 05ml', 'Hỗn dịch uống'), ['ong', 20, 1]);
  assert.deepEqual(q('Hộp 20 gói x 15ml', 'Hỗn dịch uống'), ['goi', 20, 1]);
  assert.deepEqual(q('Hộp 28 Viên'), ['vi', 1, 28]);
  assert.deepEqual(q('Hộp 1 ống hít 120 liều', 'Thuốc bột hít phân liều'), ['lo', 1, 1]);
  assert.deepEqual(q('Hộp 1 tuýp x 10g', 'Kem bôi da'), ['lo', 1, 1]);
});
test('lưới vỉ đủ ô cho mọi thuốc', () => { for (const d of ALL_DRUGS) { const { moiTam } = quyCach(d), [c, r] = luoiVi(moiTam); assert.ok(c * r >= moiTam && (c - 1) * r < moiTam, `${d.brand}: ${moiTam} viên, lưới ${c}×${r}`); } });
test('giá hộp bằng giá lẻ nhân số đơn vị bán, không nhân số ml hay gam', () => {
  const lech = ALL_DRUGS.filter((d) => d.retailUnitPrice && d.unitPrice !== d.retailUnitPrice * heSoHop(d)).map((d) => d.id);
  assert.deepEqual(lech, ['otck-098']);   // Enterogermina: hai cột giá trong danh mục gốc không khớp nhau, chờ giảng viên xác nhận
});
test('bán lẻ cả hộp ra đúng giá hộp', () => { for (const d of ALL_DRUGS) { if (d.id === 'otck-098' || !d.unitPrice) continue; const x = quyCach(d), t = giaLe(d, x.moiTam) * x.soTam; assert.ok(Math.abs(t - d.unitPrice) <= x.soTam, `${d.brand}: ${t} khác ${d.unitPrice}`); } });
test('giá vỉ và viên cắt', () => { const d = { pack: 'Hộp 5 vỉ x 12 viên', form: 'Viên nén', retailUnit: '1 viên', retailUnitPrice: 1500, unitPrice: 90000 }; assert.equal(giaLe(d, 12), 18000); assert.equal(giaLe(d, 3), 4500); });
test('thuốc dùng ngoài dùng bao vàng', () => { assert.equal(baoDung({ form: 'Kem bôi da' }), 'yellow'); assert.equal(baoDung({ form: 'Viên nén đặt âm đạo' }), 'yellow'); assert.equal(baoDung({ form: 'Hỗn dịch uống' }), 'white'); assert.equal(baoDung({ form: 'Viên nén bao phim' }), 'white'); });
