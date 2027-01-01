import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../../web-next/public/sim3d/gmp/quy-trinh.js';

test('cấp sạch theo EU GMP Annex 1 (2022), hạt ≥ 0,5 µm', () => {
  assert.deepEqual([Q.HAT.A.nghi, Q.HAT.A.chay], [3520, 3520]); assert.deepEqual([Q.HAT.B.nghi, Q.HAT.B.chay], [3520, 352000]);
  assert.deepEqual([Q.HAT.C.nghi, Q.HAT.C.chay], [352000, 3520000]); assert.deepEqual([Q.HAT.D.nghi, Q.HAT.D.chay], [3520000, null]);
});
test('kho: chỉ lấy lô đạt, hết hạn trước xuất trước', () => { const k = Q.KIEN.find((x) => x.id === Q.chonKien(Q.KIEN)); assert.equal(k.tt, 'dat'); for (const x of Q.KIEN.filter((y) => y.tt === 'dat')) { const s = (h) => { const [m, y] = h.split('/'); return +y * 12 + +m; }; assert.ok(s(k.hd) <= s(x.hd)); } });
test('chênh áp: hành lang phải cao hơn phòng bụi từ 10 Pa', () => { assert.equal(Q.xetChenhAp(30, 15).bui, 'giu'); assert.equal(Q.xetChenhAp(14, 24).bui, 'ra'); assert.equal(Q.xetChenhAp(20, 14).bui, 'yeu'); });
test('cân: sai số 0,5 %', () => { assert.ok(Q.canDat(3.6) && Q.canDat(3.617) && Q.canDat(3.583)); assert.ok(!Q.canDat(3.62) && !Q.canDat(3.58)); });
test('làm cốm và sấy đi được tới khoảng đạt', () => {
  assert.equal(Q.hatUot(10), 'kho'); assert.equal(Q.hatUot(18.5), 'dat'); assert.equal(Q.hatUot(24), 'nhao');
  let a = Q.SAY.dau, p = 0; while (a > 2 && p < 120) { a = Q.say(a, 60, 60, 0.1).am; p += 0.1; } assert.ok(Q.sayDat(a) && p > 10 && p < 60, `${a} ${p}`);
});
test('dập viên: thông số chuẩn đạt cả bốn phép, lực nén thấp thì mềm và mòn', () => {
  const t = Q.ipc({ sau: 10, luc: 15, tocDo: 25, tron: 0.9 }); assert.ok(t.dat); assert.ok(Math.abs(t.kl - 600) < 6);
  const x = Q.ipc({ sau: 10, luc: 3, tocDo: 25, tron: 0.8 }); assert.ok(!x.dat && x.cung < 70 && x.mon > 1);
});
test('trộn trơn quá lâu làm viên mềm đi', () => assert.ok(Q.doCung(15, Q.bonTron(200)) < Q.doCung(15, Q.bonTron(36))));
test('bao phim và ép vỉ có vùng làm việc đạt', () => {
  assert.equal(Q.xetBao(60, 150, 8), 'dat'); assert.equal(Q.xetBao(60, 150, 14), 'me'); assert.equal(Q.xetBao(60, 150, 4), 'loang'); assert.equal(Q.xetBao(50, 200, 8), 'dinh'); assert.equal(Q.xetBao(78, 150, 8), 'san');
  assert.deepEqual([Q.xetVi(125, 165, 30).hinh, Q.xetVi(125, 165, 30).kin], ['dat', 'dat']); assert.equal(Q.xetVi(125, 140, 30).kin, 'ho');
});
test('điểm trạm không âm', () => { for (const n of [0, 1, 5, 50]) assert.ok(Q.diemTram(n) >= 0 && Q.diemTram(n) <= 100); });
test('cân: năm muỗng đầy vẫn còn thiếu, phần còn lại rắc được trong vài giây và dừng kịp trong sai số', () => {
  const nam = Q.MUONG.slice(0, 5).reduce((a, b) => a + b, 0); assert.ok(nam < Q.CAN.dich && !Q.canDat(nam)); assert.ok(!Q.canDat(nam + Q.MUONG[5]));
  let kg = nam, t = 0; while (!Q.canDat(kg) && t < 20) { kg += Q.tocRac(t) * 0.05; t += 0.05; } assert.ok(t < 8, `${t}`); assert.ok(Q.tocRac(0) * 0.3 < Q.CAN.dich * 0.005 * 2);
});
test('kiểm cân trước khi dùng bằng quả chuẩn 2 kg', () => { assert.ok(Q.canChuanDat(2) && Q.canChuanDat(2.002) && Q.canChuanDat(1.998)); assert.ok(!Q.canChuanDat(2.01) && !Q.canChuanDat(1.99)); });
test('đối chiếu hộp đã in: tìm ra đúng số hộp còn thiếu, tìm thấy thì khớp', () => { const d = Q.thieuHop(Q.HOP); assert.equal(d, 7); assert.equal(Q.thieuHop({ ...Q.HOP, hong: Q.HOP.hong + d }), 0); });
test('duyệt xuất xưởng: đủ năm hồ sơ và sai lệch đã khép mới được ký', () => { assert.ok(Q.duocXuat(Q.HO_SO, true)); assert.ok(!Q.duocXuat(Q.HO_SO, false)); for (const k of Q.HO_SO) assert.ok(!Q.duocXuat(Q.HO_SO.filter((x) => x !== k), true)); });
test('thay đồ: cất đồ cá nhân trước, rửa tay rồi mới đeo găng', () => { const v = (k) => Q.MAC.indexOf(k); assert.equal(v('do'), 0); assert.ok(v('rua') > v('ghe') && v('rua') < v('gang')); });
test('nhãn kiện đủ các mục tối thiểu', () => { for (const k of Q.KIEN) for (const m of ['ten', 'ma', 'lo', 'ks', 'hd', 'tt']) assert.ok(k[m], `${k.id} thiếu ${m}`); });
