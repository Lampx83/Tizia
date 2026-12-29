import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../web-next/public/sim3d/lab/dien-tu.js';
const { PI, sqrt, abs, sin, cos, exp } = Math, gan = (a, b, sai = 1e-3, t = '') => assert.ok(abs(a - b) <= sai * Math.max(abs(b), 1e-30), `${t} ${a} khác ${b}`);
// tích phân elip đầy đủ bằng trung bình cộng nhân
function KE(m) { let a = 1, b = sqrt(1 - m), c = sqrt(m), s = c * c / 2, p = 1; while (abs(c) > 1e-15) { const x = (a + b) / 2; c = (a - b) / 2; b = sqrt(a * b); a = x; s += p * c * c; p *= 2; } const K = PI / (2 * a); return [K, K * (1 - s)]; }

test('hỗ cảm hai vòng dây khớp công thức Maxwell bằng tích phân elip', () => {
  for (const [a, b, d] of [[0.02, 0.02, 0.005], [0.02, 0.015, 0.003], [0.05, 0.02, 0.04]]) { const k2 = 4 * a * b / ((a + b) ** 2 + d * d), k = sqrt(k2), [K, E] = KE(k2); gan(D.hoCamVong(a, b, d), D.MU0 * sqrt(a * b) * ((2 / k - k) * K - 2 / k * E), 1e-4); }
  gan(D.hoCamVong(0.02, 0.018, 0.006, 1e-7), D.hoCamVong(0.02, 0.018, 0.006), 1e-3, 'lệch tâm gần 0');
  gan(D.hoCamVong(0.01, 0.01, 1), D.MU0 * PI * 1e-8 / 2, 1e-3, 'xa: hai lưỡng cực từ');           // μ0·m1·m2/(2πd³) với m = πa²
  gan(D.hoCamVong(0.01, 0.01, 0, 1), -D.MU0 * PI * 1e-8 / 4, 1e-3, 'cùng mặt phẳng: ngược dấu, bằng một nửa');
});
test('từ trường vòng dây: trên trục khớp nghiệm giải tích, không có nguồn (div B = 0)', () => {
  const a = 0.02, I = 1.5; for (const y of [0, 0.01, 0.05]) { const [r, b] = D.bVong(a, I, 0, y); gan(b, D.MU0 * I * a * a / (2 * (a * a + y * y) ** 1.5), 1e-6); assert.ok(abs(r) < 1e-18); }
  const h = 1e-5, f = (r, y) => D.bVong(a, I, r, y, 400), r = 0.012, y = 0.006, div = ((r + h) * f(r + h, y)[0] - (r - h) * f(r - h, y)[0]) / (2 * h * r) + (f(r, y + h)[1] - f(r, y - h)[1]) / (2 * h); assert.ok(abs(div) < 1e-4 * abs(f(r, y)[1]) / a);
  const P = D.duongSuc((q, z) => D.bVong(a, 1, q, z), 0.01, 0, 0.0004, 0.5); assert.deepEqual(P.at(-1), [0.01, 0], 'đường sức phải khép kín');
});
test('cuộn phát tham chiếu của Qi: 20 vòng hai lớp trên ferrite, tự cảm cỡ 24 µH', () => {
  const V = D.vongDay(0.0095, 0.02, 10), kk = D.tuCam([...V], 0.0005) * 4;                                        // hai lớp sát nhau: gần gấp 4 một lớp
  assert.ok(kk * 1e6 > 11 && kk * 1e6 < 24, `trong không khí ${kk * 1e6}`); assert.ok(kk * 2e6 > 24, 'lớp ferrite tăng nhiều nhất gấp đôi');
});
test('sạc không dây: bảo toàn năng lượng, xa thì yếu, một chiều thì không có điện', () => {
  const q = { w: 2 * PI * 130e3, R1: 0.25, R2: 0.3, Rt: 5, P: 5, Imax: 1.6 }, g = D.sacKhongDay({ ...q, M: 9e-6 }), x = D.sacKhongDay({ ...q, M: 1e-6 });
  gan(g.Pr, 5); gan(g.e2, q.w * 9e-6 * g.I1); gan(g.hs * (g.Pr + g.mat1 + g.mat2), g.Pr); assert.ok(x.Pr < 0.4 && x.hs < g.hs); assert.equal(D.sacKhongDay({ ...q, w: 0, M: 9e-6 }).Pr, 0);
  const k = 0.5, Q = 80; assert.ok(D.hieuSuatMax(k, Q, Q) > 0.94 && D.hieuSuatMax(0.01, Q, Q) < 0.2);
});
test('động cơ: cân bằng công suất, từ trường quay 1,5 lần, tốc độ đồng bộ, độ trượt', () => {
  const m = D.dongCo1C({ U: 12, R: 2, K: 0.03, Mc: 0.05 }); gan(12, m.I * 2 + 0.03 * m.w); gan(m.Pdien, m.Pco + m.Pnhiet); gan(D.dongCo1C({ U: 12, R: 2, K: 0.03, Mc: 1 }).I, 6);
  for (let t = 0; t < 7; t += 0.37) { const [x, y] = D.tuTruongQuay(t), [u, v] = D.tuTruongQuay(t, -1); gan(Math.hypot(x, y), 1.5); for (const [p, q] of [[x, 1.5 * cos(t)], [y, 1.5 * sin(t)], [u, 1.5 * cos(t)], [v, -1.5 * sin(t)]]) assert.ok(abs(p - q) < 1e-9); }
  assert.equal(D.tocDoDongBo(50, 2), 1500); assert.equal(D.tocDoDongBo(50, 1), 3000); gan(D.kloss(0.2, 30, 0.2), 30); const s = D.doTruot(12, 30, 0.2); gan(D.kloss(s, 30, 0.2), 12); assert.ok(s < 0.2); assert.equal(D.doTruot(31, 30, 0.2), null);
});
test('máy biến áp và đường dây tải điện', () => {
  gan(D.tuThongMax(220, 50, 1100), 220 / (4.44 * 50 * 1100), 1e-3); assert.ok(D.hThep(1.7) > 10 * D.hThep(1)); gan(D.haoPhi(60e6, 110e3, 6), 0.02975, 1e-3); gan(D.haoPhi(60e6, 500e3, 6), 0.00144, 1e-3); gan(D.haoPhi(60e6, 22e3, 6), 0.7438, 1e-3);
});
test('sóng: bước sóng, suy hao, ăng-ten, tường, mảng ăng-ten', () => {
  gan(D.buocSong(2.4e9), 0.1249, 1e-3); gan(D.suyHaoTuDo(1, 2.4e9), 40.05, 1e-3); gan(D.suyHaoTuDo(2, 5e9) - D.suyHaoTuDo(1, 5e9), 6.0206, 1e-4);
  gan(D.anTenNuaSong(PI / 2), 1); assert.equal(D.anTenNuaSong(0), 0); let s = 0; for (let i = 0; i < 2000; i++) { const t = PI * (i + 0.5) / 2000; s += D.anTenNuaSong(t) ** 2 * sin(t) * PI / 2000; } gan(2 / s, 1.641, 2e-3, 'độ định hướng 2,15 dBi');
  for (const v of Object.keys(D.VAT_LIEU)) { assert.ok(abs(D.suyHaoTuong(v, 1e-9, 5e9)) < 1e-3); assert.ok(D.suyHaoTuong(v, 0.2, 5e9) > 0); } assert.ok(D.suyHaoTuong('beTong', 0.2, 5e9) > D.suyHaoTuong('gach', 0.2, 5e9)); 
  gan(D.heSoMang(8, 0.4, 0.4), 1); assert.ok(D.heSoMang(8, Math.asin(2 / 8), 0) < 1e-9, 'điểm không đầu tiên ở sinθ = 2/N'); gan(D.tapAm(20e6, 0), -100.97, 1e-3);
});
test('điều chế: chòm sao chuẩn hoá, mã Gray, tỉ lệ lỗi mô phỏng khớp lí thuyết', () => {
  let r = 12345; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = () => sqrt(-2 * Math.log(rnd())) * cos(2 * PI * rnd());
  for (const M of [2, 4, 16, 64]) {
    const S = D.chomSao(M); assert.equal(S.length, M); gan(S.reduce((a, p) => a + p.x ** 2 + p.y ** 2, 0) / M, 1); const dm = Math.min(...S.slice(1).map((p) => Math.hypot(p.x - S[0].x, p.y - S[0].y)));
    for (const a of S) for (const b of S) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < dm * 1.01) assert.equal([...a.bit].filter((c, i) => c !== b.bit[i]).length, 1, 'hai điểm kề nhau chỉ khác một bit');
    const snr = 10 ** ({ 2: 4, 4: 8, 16: 14, 64: 20 }[M] / 10), sg = sqrt(1 / (2 * snr)); let sai = 0; const N = 60000; for (let i = 0; i < N; i++) { const p = S[Math.floor(rnd() * M)], x = p.x + g() * sg, y = p.y + g() * sg; let q = p, d = 1e9; for (const t of S) { const e = (t.x - x) ** 2 + (M === 2 ? 0 : (t.y - y) ** 2); if (e < d) { d = e; q = t; } } if (q !== p) sai++; } gan(sai / N, D.loiKyHieu(M, snr), 0.12, `M=${M}`);
  }
  gan(D.tocDoWifi(-40, 20).toc, 143.4, 1e-3); gan(D.tocDoWifi(-40, 80).toc, 600.5, 1e-3); gan(D.tocDoWifi(-81, 20).toc, 8.6, 1e-2); assert.equal(D.tocDoWifi(-83, 20), null);
});
test('cộng hưởng từ: tần số Larmor, xung 90°, T1 T2, lát cắt, Fourier', () => {
  gan(D.larmor(1.5) / 1e6, 63.87, 1e-3); gan(D.larmor(3) / 1e6, 127.73, 1e-3); gan(D.phanCuc(1.5) * 1e6, 4.94, 1e-2);
  const m = D.xungRF([0, 0, 1], PI / 2); gan(m[1], 1); assert.ok(abs(m[2]) < 1e-12); gan(D.hoiPhuc(m, 800, 800, 80)[2], 1 - exp(-1)); gan(D.hoiPhuc(m, 80, 800, 80)[1], exp(-1)); gan(D.beDayLat(2130, 0.01), 0.005, 2e-3);
  const n = 32, re = new Float64Array(n * n), im = new Float64Array(n * n); for (let i = 0; i < n * n; i++) { re[i] = sin(i * 1.7) + (i % 5); } const g = re.slice(), nl = re.reduce((s, v) => s + v * v, 0); D.fft2(re, im, n); gan(re.reduce((s, v, i) => s + v * v + im[i] ** 2, 0) / (n * n), nl, 1e-9, 'Parseval'); D.fft2(re, im, n, true); for (let i = 0; i < n * n; i++) assert.ok(abs(re[i] - g[i]) < 1e-9 && abs(im[i]) < 1e-9);
  const N = 64, a = new Float64Array(N), b = new Float64Array(N); for (let i = 0; i < N; i++) a[i] = cos(2 * PI * 5 * i / N); D.fft(a, b); gan(a[5], N / 2, 1e-9); assert.ok(abs(a[6]) < 1e-9);
});

test('nam châm MRI: dòng các cuộn được tính để từ trường ở tâm đều dưới 1 phần vạn trong 25 cm', () => {
  const P = [[0.68, 0.16], [0.68, 0.46], [0.68, 0.72]], C = [0.9, 0.6, -1.5], I = D.canCuon(P, C, [0, 0.14, 0.25]), bz = (z) => P.reduce((s, [r, q], k) => s + I[k] * D.bzCap(r, q, z), C[2] * D.bzCap(C[0], C[1], z));
  assert.ok(I.every((x) => x > 0)); for (let z = 0; z <= 0.25; z += 0.01) assert.ok(Math.abs(bz(z) - 1) < 1e-4, `lệch tại ${z}`);
  const a = D.bVong(0.68, 1 / D.MU0, 0, 0.3)[1], b = 0.68 ** 2 / 2 * (0.68 ** 2 + 0.09) ** -1.5; assert.ok(Math.abs(a - b) < 1e-9);
});

test('tương phản ảnh ở 3 T: thiên T1 chất trắng sáng nhất, thiên T2 dịch não tuỷ sáng nhất', () => {
  const tr = { pd: 0.77, T1: 1084, T2: 69 }, xa = { pd: 0.86, T1: 1820, T2: 99 }, di = { pd: 1, T1: 4313, T2: 503 }, s = (m, a, b) => D.tinHieu(m, a, b);
  assert.ok(s(tr, 500, 15) > s(xa, 500, 15) && s(xa, 500, 15) > s(di, 500, 15)); assert.ok(s(di, 4000, 100) > s(xa, 4000, 100) && s(xa, 4000, 100) > s(tr, 4000, 100));
});
