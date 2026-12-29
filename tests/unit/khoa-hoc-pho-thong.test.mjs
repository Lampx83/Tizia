// Kiểm số liệu các phòng Kim loại, Thấu kính, Màng tế bào, Nơron của chương trình phổ thông.
import test from 'node:test'; import assert from 'node:assert/strict';
import { KL, DD, phanUng, dem, tinh, vietPT } from '../../web-next/public/sim3d/lab/pho-thong-hoa.js';
import { viTriAnh, doPhongDai, vetNhoe } from '../../web-next/public/sim3d/lab/pho-thong.js';
import { osmNaCl, theTichTB, VO_HC, loaiDD, dinhXung, hh, tocDoXung } from '../../web-next/public/sim3d/lab/pho-thong-sinh.js';
const gan = (a, b, s, m) => assert.ok(Math.abs(a - b) <= s, `${m || ''} ${a} khác ${b}`);
test('mọi phương trình của kim loại đều cân bằng', () => {
  let n = 0; for (const dd in DD) for (const k in KL) { const p = phanUng(k, dd); if (!p) continue; n++; const [a, b] = p.pt.split('→'); assert.deepEqual(dem(a), dem(b), p.pt); assert.ok(!/undefined|NaN/.test(vietPT(p.pt))); } assert.ok(n > 20);
});
test('dãy hoạt động hoá học: phản ứng hay không', () => {
  const co = (k, d) => !!phanUng(k, d); for (const k of ['K', 'Na', 'Ca']) assert.ok(co(k, 'nuoc')); for (const k of ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag']) assert.ok(!co(k, 'nuoc'));
  for (const k of ['Mg', 'Al', 'Zn', 'Fe']) assert.ok(co(k, 'axit') && co(k, 'dong') && co(k, 'bac')); assert.ok(!co('Cu', 'axit') && !co('Ag', 'axit') && !co('Cu', 'dong') && !co('Ag', 'dong') && co('Cu', 'bac') && !co('Ag', 'bac')); assert.equal(phanUng('Na', 'dong').loai, 'ketTua');
});
test('nhiệt phản ứng và lượng khí', () => {
  gan(phanUng('Zn', 'dong').dH, -218.7, 0.1); gan(phanUng('Na', 'nuoc').dH, -184, 1); gan(phanUng('K', 'nuoc').dH, -196, 1); gan(phanUng('Cu', 'bac').dH, -146.4, 0.1);
  gan(tinh('Mg', 'axit', 2).khi, 310, 1, 'HCl hết trước'); gan(tinh('Mg', 'axit', 0.1).khi, 0.1 / 24.31 * 24790, 0.1, 'Mg hết trước');
});
test('thấu kính: vị trí ảnh, độ phóng đại, vệt nhoè', () => {
  gan(viTriAnh(30, 12), 20, 1e-9); gan(doPhongDai(18, 12), -2, 1e-9); gan(viTriAnh(8, 12), -24, 1e-9); gan(viTriAnh(30, -12), -60 / 7, 1e-9); assert.equal(viTriAnh(12, 12), Infinity); gan(vetNhoe(10, 30, 12, 20), 0, 1e-9); gan(vetNhoe(10, 30, 12, 30), 5, 1e-9); for (const d of [5, 20, 50]) assert.ok(Math.abs(doPhongDai(d, -12)) < 1);
});
test('tế bào trong nước muối', () => {
  gan(osmNaCl(0.9), 308, 1); assert.equal(loaiDD(osmNaCl(0.9)), 'Đẳng trương'); assert.equal(loaiDD(osmNaCl(0.3)), 'Nhược trương'); assert.equal(loaiDD(osmNaCl(2)), 'Ưu trương'); gan(theTichTB(300), 1, 1e-9); assert.ok(theTichTB(osmNaCl(0.4)) > VO_HC && theTichTB(osmNaCl(0.6)) < VO_HC);
});
test('Hodgkin – Huxley: điện thế nghỉ, ngưỡng, tất cả hoặc không, thời gian trơ', () => {
  const s = hh(); for (let i = 0; i < 3000; i++) s.buoc(0, 0.01); gan(s.V, -65, 0.1); assert.ok(dinhXung([[1, 1, 5]]) < -50); assert.ok(dinhXung([[1, 1, 8]]) > 30); gan(dinhXung([[1, 1, 40]]), dinhXung([[1, 1, 10]]), 3);
  assert.ok(dinhXung([[1, 1, 15], [7, 1, 15]], 30, 0.01, 8.2) < -40); assert.ok(dinhXung([[1, 1, 15], [19, 1, 15]], 40, 0.01, 20) > 30); assert.ok(tocDoXung(10, true) === 60 && tocDoXung(10, false) < 4);
});
