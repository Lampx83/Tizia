// Kiểm số liệu các phòng Kim loại, Thấu kính, Màng tế bào, Nơron của chương trình phổ thông.
import test from 'node:test'; import assert from 'node:assert/strict';
import { KL, DD, phanUng, dem, tinh, vietPT, buocDaVoi, kH2O2, kpNO2, kcNO2, canBangNO2, arrhenius, hoiRuou, phaRuou, theTichRuou, doRuou, catRuou } from '../../web-next/public/sim3d/lab/pho-thong-hoa.js';
import { viTriAnh, doPhongDai, vetNhoe, tuTruong, matCuc, tuTichOng, bGiuaOng, vAm, buocRoi, lucHuongTam, HT } from '../../web-next/public/sim3d/lab/pho-thong.js';
import { osmNaCl, theTichTB, VO_HC, loaiDD, dinhXung, hh, tocDoXung, giaoTu, lai, tiLeKH, khiBinhPhuong, KBP5, hoiBaoHoa, moKhi, thoatHoi, mlGio, GAUSE, tangTruong, buocQT } from '../../web-next/public/sim3d/lab/pho-thong-sinh.js';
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
test('từ trường: ống dây khớp công thức, nam châm thẳng đối xứng và giảm theo khoảng cách', () => {
  const N = 300, I = 2, l = 10, r = 2, q = tuTichOng(N, I, l, r), Q = [...matCuc(l / 2, 0, 0, r, r, q, true, 9), ...matCuc(-l / 2, 0, 0, r, r, -q, true, 9)], b = tuTruong(Q, 0, 0, 0)[0] + 4 * Math.PI * q / (Math.PI * r * r);
  gan(b, bGiuaOng(N, I, l, r), 0.05, 'giữa ống'); gan(bGiuaOng(300, 2, 1000, 0.01), 4e-7 * Math.PI * 300 * 2 / 10 * 1000, 1e-4, 'ống dài');
  const M = [...matCuc(4, 0, 0, 0.5, 1, 260), ...matCuc(-4, 0, 0, 0.5, 1, -260)], B = (x, z) => [...tuTruong(M, x, 0, z)]; assert.ok(B(6, 0)[0] > 0 && B(-6, 0)[0] > 0 && B(0, 5)[0] < 0); gan(B(6, 0)[0], B(-6, 0)[0], 1e-9); const xa = (x) => Math.hypot(...B(x, 0)); gan(xa(60) / xa(120), 8, 0.2, 'xa thì giảm theo lập phương');
});
test('di truyền: tỉ lệ kiểu hình, liên kết, khi bình phương', () => {
  const D = ['Aa', 'Bb']; assert.deepEqual(tiLeKH(D, D).map((x) => x * 16), [9, 3, 3, 1]); assert.deepEqual(tiLeKH(D, ['aa', 'bb']).map((x) => x * 4), [1, 1, 1, 1]); tiLeKH(D, D, 0).forEach((x, i) => gan(x, [0.75, 0, 0, 0.25][i], 1e-12)); assert.deepEqual(tiLeKH(['AA', 'BB'], ['aa', 'BB']), [1, 0, 0, 0]);
  for (const f of [0, 0.1, 0.5]) gan(giaoTu(...D, f).reduce((s, [, p]) => s + p, 0), 1, 1e-12); let x = 7; const r = () => (x = (x * 16807) % 2147483647) / 2147483647, O = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const s = lai(D, D, 0.5, r).join(''); O[(/A/.test(s) ? 0 : 1) + (/B/.test(s) ? 0 : 2)]++; } assert.ok(khiBinhPhuong(O, tiLeKH(D, D)) < 16.27, O.join()); gan(khiBinhPhuong([315, 108, 101, 32].map(Number), [9 / 16, 3 / 16, 3 / 16, 1 / 16]), 0.47, 0.01, 'số liệu của Mendel'); assert.ok(KBP5[1] < KBP5[3]);
});
test('tốc độ phản ứng: lượng khí cuối không đổi, chỉ nhanh chậm khác nhau', () => {
  const chay = (hat, c, T, giay) => { const s = { m: 0.003, h: c * 0.05 }; let n = 0; for (let t = 0; t < giay; t += 0.05) n += buocDaVoi(s, { hat, T, m0: 0.003 }, 0.05); return n; }; for (const a of [['cuc', 1, 298], ['bot', 1, 298], ['cuc', 2, 318]]) gan(chay(...a, 4000), 0.003, 1e-5); assert.ok(chay('bot', 1, 298, 5) > chay('hat', 1, 298, 5) && chay('hat', 1, 298, 5) > chay('cuc', 1, 298, 5)); gan(chay('cuc', 2, 298, 1) / chay('cuc', 1, 298, 1), 2, 0.05); assert.ok(kH2O2(true, 298) > 1000 * kH2O2(false, 298)); const g = arrhenius(45000, 308.15); assert.ok(g > 1.7 && g < 1.9);
});
test('cân bằng NO₂ – N₂O₄', () => {
  gan(kpNO2(298.15), 0.145, 0.005); for (const T of [273, 298, 353]) for (const V of [0.06, 0.2, 0.3]) { const q = canBangNO2(0.004, V, T); gan(q.no2 ** 2 / q.n2o4, kcNO2(T), 1e-9); gan((q.no2 + 2 * q.n2o4) * V, 0.004, 1e-12, 'bảo toàn N'); } const t = (V, T) => canBangNO2(0.004, V, T).no2 * V; assert.ok(t(0.06, 298) < t(0.3, 298), 'nén thì ít NO₂ hơn'); assert.ok(t(0.2, 353) > t(0.2, 273), 'nóng thì nhiều NO₂ hơn');
});
test('cây thoát hơi nước', () => {
  gan(hoiBaoHoa(25), 3.17, 0.01); gan(hoiBaoHoa(100), 101.3, 6); assert.ok(moKhi(0) < 0.1 && moKhi(1) > 0.9 && moKhi(1) <= 1.01); const m = { as: 0.8, t: 25, am: 60, gio: 0 }, E = (o) => thoatHoi({ ...m, ...o }); assert.equal(E({ am: 100 }), 0); assert.ok(E({ gio: 2 }) > E({}) && E({ t: 35 }) > E({}) && E({ as: 0 }) < E({}) / 4); const v = mlGio(E({}), 300); assert.ok(v > 1 && v < 10, v);
});
test('chưng cất rượu: hơi giàu rượu hơn lỏng, điểm đẳng phí, bảo toàn chất', () => {
  for (const x of [0.02, 0.1, 0.4, 0.8]) assert.ok(hoiRuou(x).y > x); gan(hoiRuou(0.8943).y, 0.8943, 1e-9); gan(hoiRuou(0).T, 100, 1e-9); let T = 101; for (let x = 0; x < 0.89; x += 0.01) { const t = hoiRuou(x).T; assert.ok(t < T); T = t; }
  const b = phaRuou(100, 20), h = { e: 0, n: 0 }, e0 = b.e; gan(doRuou(b), 20, 1e-9); for (let i = 0; i < 150; i++) catRuou(b, h, 0.1); gan(theTichRuou(h), 15, 1e-6); gan(theTichRuou(h) + theTichRuou(b), 100, 1e-6); gan(b.e + h.e, e0, 1e-12); assert.ok(doRuou(h) > 60 && doRuou(b) < 13);
});
test('tốc độ âm, rơi tự do, lực hướng tâm', () => {
  gan(vAm('kk', 20), 343.2, 0.1); gan(vAm('nuoc', 20), 1482, 3); assert.ok(vAm('thep') > vAm('nuoc') && vAm('nuoc') > vAm('kk'));
  const roi = (k, noi, rho) => { const s = { y: 0, v: 0 }; let t = 0; while (s.y < 1.5) { buocRoi(s, k, HT[noi][1], rho, 0.0005); t += 0.0005; } return t; }; for (const k of ['bi', 'bong', 'long']) for (const n of ['dat', 'trang', 'hoa']) gan(roi(k, n, 0), Math.sqrt(3 / HT[n][1]), 0.001); assert.ok(roi('long', 'dat', 1.2) > 2 * roi('bi', 'dat', 1.2) && roi('bong', 'dat', 1.2) > roi('bi', 'dat', 1.2)); gan(lucHuongTam(0.1, 4, 0.3), 0.48, 1e-12);
});
test('quần thể theo Gause: sức chứa, cạnh tranh loại trừ, ba kết cục thú săn – con mồi', () => {
  const chay = (s, o, n, them) => { const K = []; for (let i = 0; i < n * 200; i++) { if (them && i && i % 600 === 0) { s.c++; s.d++; } buocQT(s, o, 0.005); if (i % 200 === 199) K.push({ ...s }); } return K; };
  gan(chay({ a: 2, c: 0, d: 0 }, {}, 20).at(-1).a, GAUSE.a.K, 0.5); gan(chay({ a: 0, c: 2, d: 0 }, {}, 25).at(-1).c, GAUSE.c.K, 0.5); gan(chay({ a: 0, c: 64, d: 0 }, { lay: 0.4 }, 60).at(-1).c, 64 * (1 - 0.4 / GAUSE.c.r), 0.5); assert.ok(tangTruong(32, 0.8, 64) > tangTruong(16, 0.8, 64) && tangTruong(64, 0.8, 64) === 0);
  const h = chay({ a: 2, c: 2, d: 0 }, {}, 40).at(-1); assert.ok(h.c === 0 && h.a > 100); const s = chay({ a: 0, c: 20, d: 3 }, {}, 14).at(-1); assert.ok(s.c === 0 && s.d === 0); const n = chay({ a: 0, c: 20, d: 3 }, { nap: 6 }, 28).at(-1); assert.ok(n.d === 0 && n.c > 60);
  const t = chay({ a: 0, c: 20, d: 3 }, {}, 40, true).map((q) => q.c), dinh = t.filter((x, i) => i && x > 25 && x > t[i - 1] && x >= t[i + 1]); assert.ok(dinh.length >= 3, 'thả thêm thì dao động');
});
