import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../../web-next/public/sim3d/gmp/quy-trinh.js';
import * as B from '../../web-next/public/sim3d/gmp/mat-bang.js';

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

// ── đường đi một chiều: Phụ lục I Thông tư 28/2025/TT-BYT mục 12.10, 12.17, 12.25, 14.4, 14.26
const doan = (ds) => ds.slice(1).map((b, i) => [ds[i], b]);
const phongCua = (x, z) => Object.keys(B.MB).find((id) => { const [a, b, c, d] = B.MB[id]; return x > a && x < b && z > c && z < d; });
const rai = (ds, b = 0.05) => doan(ds).flatMap(([p, q]) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / b); return Array.from({ length: n }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, Math.sign(q[0] - p[0])]); });
const cat = ([p, q], [r, s]) => { const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return d(p, q, r) * d(p, q, s) < 0 && d(r, s, p) * d(r, s, q) < 0; };
const hang = B.DUONG.find((d) => d.id === 'hang').ds;
test('hàng đi qua các phòng đúng thứ tự công đoạn, mỗi phòng một lần', () => {
  const kq = []; for (const [x, z] of rai(hang)) { const p = phongCua(x, z); if (p && p !== 'hl' && p !== kq.at(-1)) kq.push(p); }
  assert.deepEqual(kq, ['kho', 'can', 'com', 'tron', 'dap', 'bao', 'vi', 'dong', 'kho']);
});
test('hàng vào ô biệt trữ rồi lấy mẫu trước khi cân, thành phẩm vào ô chờ duyệt trước khi xuất', () => {
  const q = rai(hang), vao = (o) => q.findIndex(([x, z]) => { const [a, b, c, d] = B.O_SAN[o]; return x > a && x < b && z > c && z < d; }), can = q.findIndex(([x, z]) => phongCua(x, z) === 'can'), dong = q.findIndex(([x, z]) => phongCua(x, z) === 'dong');
  assert.ok(vao('bietTru') > 0 && vao('bietTru') < vao('layMau') && vao('layMau') < can); assert.ok(vao('choDuyet') > dong);
});
test('trong hành lang hàng và bao bì chỉ đi một hướng; viên nhân chỉ băng ngang sang phòng bao phim', () => {
  for (const d of B.DUONG.filter((x) => x.id === 'hang' || x.id === 'baoBi')) for (const [x, z, h] of rai(d.ds)) if (phongCua(x, z) === 'hl' && h < 0) assert.ok(x > 29.5 && x <= 33, `đi ngược ở x = ${x}`);
});
test('các đường không cắt nhau và không tự cắt', () => {
  const t = B.DUONG.flatMap((d, i) => doan(d.ds).map((s, j) => ({ i, j, s, ten: d.id }))); for (const a of t) for (const b of t) if (a.i < b.i || a.i === b.i && a.j + 1 < b.j) assert.ok(!cat(a.s, b.s), `${a.ten} ${JSON.stringify(a.s)} cắt ${b.ten} ${JSON.stringify(b.s)}`);
});
test('đường chỉ xuyên tường ở chỗ có cửa', () => {
  const tuong = Object.values(B.MB).flatMap(([a, b, c, d]) => [['x', a, c, d], ['x', b, c, d], ['z', c, a, b], ['z', d, a, b]]), lo = [...B.LO.filter((l) => l[4] < 0.8), ...B.CUON];
  for (const d of B.DUONG) for (const [p, q] of doan(d.ds)) for (const [t, o, u, v] of tuong) { const k = t === 'x' ? 0 : 1, a = p[k], b = q[k]; if ((a - o) * (b - o) >= 0) continue; const m = p[1 - k] + (q[1 - k] - p[1 - k]) * (o - a) / (b - a); if (m < u || m > v) continue; assert.ok(lo.some((l) => l[0] === t && Math.abs(l[1] - o) < 0.01 && m > l[2] && m < l[3]), `${d.id} xuyên tường ${t} = ${o} ở ${m}`); }
});
