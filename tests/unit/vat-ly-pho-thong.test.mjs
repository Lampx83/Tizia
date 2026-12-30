import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../web-next/public/sim3d/lab/pho-thong.js';
const gan = (a, b, s = 1e-6) => assert.ok(Math.abs(a - b) <= s * Math.max(1, Math.abs(b)), `${a} khác ${b}`);

test('con lắc lò xo: chu kì đo từ phép tính số bằng 2π√(m/k), không phụ thuộc biên độ', () => {
  for (const A of [0.01, 0.07]) {
    const q = { m: 0.2, k: 20 }, s = [A, 0], h = 1 / 960; let t = 0, z = []; while (z.length < 5) { const x = s[0]; P.buocLoXo(s, q, t, h); t += h; if (x < 0 && s[0] >= 0) z.push(t - h * s[0] / (s[0] - x)); }
    gan((z[4] - z[0]) / 4, P.chuKiLoXo(0.2, 20), 1e-6);
  }
});
test('con lắc lò xo: cơ năng giữ nguyên khi không có lực cản, giảm khi có', () => {
  const E = (s, q) => q.m * s[1] ** 2 / 2 + q.k * s[0] ** 2 / 2, chay = (b) => { const q = { m: 0.1, k: 30, b }, s = [0.05, 0]; for (let i = 0; i < 9600; i++) P.buocLoXo(s, q, i / 960, 1 / 960); return E(s, q) / E([0.05, 0], q); };
  gan(chay(0), 1, 1e-6); gan(chay(0.05), Math.exp(-0.05 / 0.1 * 10), 0.02);
});
test('dao động cưỡng bức: biên độ ổn định khớp công thức', () => {
  for (const f of [0.8, 1.55, 2.6]) { const q = { m: 0.2, k: 20, b: 0.22, Y: 0.003, w: 2 * Math.PI * f }, s = [0, 0]; let t = 0, A = 0; for (let i = 0; i < 960 * 40; i++) { P.buocLoXo(s, q, t, 1 / 960); t += 1 / 960; if (t > 36) A = Math.max(A, Math.abs(s[0])); } gan(A, P.bienDoCuongBuc(q), 2e-3); }
});
test('va chạm: luôn bảo toàn động lượng; đàn hồi giữ động năng; dính nhau thì cùng vận tốc', () => {
  const dn = (m, v, M, V) => m * v * v + M * V * V; for (const [a, v, b, V] of [[0.2, 0.5, 0.2, 0], [0.2, 0.5, 0.8, -0.3], [0.7, 0.8, 0.3, 0]]) for (const e of [0, 0.5, 1]) { const [x, y] = P.vaCham(a, v, b, V, e); gan(a * x + b * y, a * v + b * V, 1e-12); gan(y - x, e * (v - V), 1e-12); if (e === 1) gan(dn(a, x, b, y), dn(a, v, b, V), 1e-12); if (!e) gan(x, y, 1e-12); }
  assert.deepEqual(P.vaCham(0.2, 0.5, 0.2, 0, 1).map((q) => +q.toFixed(9)), [0, 0.5]);
});
test('khí lí tưởng: 1 mol ở 273,15 K và 101325 Pa chiếm 22,4 lít', () => {
  gan(P.theTich(1, 273.15, 101325) * 1000, 22.41, 1e-3); gan(P.apSuat(1, 273.15, 0.02241), 101325, 1e-3); gan(P.tocDoPhanTu(300), 508, 2e-3); gan(P.dongNangPhanTu(300), 6.21e-21, 1e-22);
});
test('nén cách nhiệt: công nhận được bằng độ tăng nội năng', () => {
  const n = 0.12, T0 = 300; let W = 0, V = 3e-3; const N = 200000, d = 2e-3 / N; for (let i = 0; i < N; i++) { const Vm = V - d / 2; W += P.apSuat(n, P.doanNhiet(T0, 3e-3, Vm), Vm) * d; V -= d; } gan(W, 2.5 * n * P.R * (P.doanNhiet(T0, 3e-3, 1e-3) - T0), 2e-3);
});
test('giao thoa: số cực đại, cực tiểu giữa hai nguồn cùng pha', () => {
  assert.equal(P.soCucDai(8, 2.42), 7); assert.equal(P.soCucTieu(8, 2.42), 6); assert.equal(P.soCucDai(8, 2), 7); assert.equal(P.soCucTieu(8, 2), 8); assert.equal(P.soCucDai(1, 3), 1); assert.equal(P.soCucTieu(1, 3), 0);
  gan(P.bienDoTongHop(5, 5, 2), 2); gan(P.bienDoTongHop(5, 6, 2), 0); gan(P.tocDoNuoc(0.01), 0.313, 2e-3);
});
test('sóng dừng: biên độ lớn nhất ở f = n·v/2l, đầu cố định là nút, đầu rung giữ biên độ Y', () => {
  const q = { L: 1.2, v: 48, al: 0.08 / 1.2, Y: 0.004 }, dinh = (f) => { let m = 0; for (let i = 0; i <= 240; i++) m = Math.max(m, P.bienDoDay(i / 200, { ...q, f })); return m; };
  for (const n of [1, 2, 3, 5]) { assert.ok(dinh(n * 20) > 6 * dinh(n * 20 + 10)); gan(P.bienDoDay(1.2, { ...q, f: n * 20 }), 0, 1e-9); gan(P.bienDoDay(0, { ...q, f: n * 20 }), 0.004, 1e-9); }
  gan(P.tocDoDay(0.98, 4.25e-4), 48, 2e-3);
});
