import test from 'node:test';
import assert from 'node:assert/strict';
const D = '../../web-next/public/sim3d/lab/';
const { dienPhan, F, VMOL } = await import(D + 'pho-thong-hoa.js'), { nhinVat, khoangRo, dauMat, MAT, conLai, xuyenQua } = await import(D + 'pho-thong.js'), S = await import(D + 'pho-thong-sinh.js');
const gan = (a, b, s, m) => assert.ok(Math.abs(a - b) <= s, `${m || ''} ${a} ≠ ${b}`);

test('điện phân: khối lượng đồng theo định luật Faraday', () => { const ne = 2 * 600 / F; gan(dienPhan('cuso4', ne).cu, 63.55 * 2 * 600 / (2 * F), 1e-9); gan(dienPhan('cuso4', ne).o2 * VMOL * 1000, 77.1, 0.1); });
test('điện phân: hết Cu²⁺ thì cực âm thoát H₂, đồng không tăng nữa', () => { const r = dienPhan('cucl2', 0.03); gan(r.cu, 0.6355, 1e-9); gan(r.h2, 0.005, 1e-12); gan(r.cl2, 0.01, 1e-12); gan(r.o2, 0.0025, 1e-12); });
test('điện phân NaCl: H₂ và Cl₂ bằng nhau khi còn Cl⁻; cực dương đồng tan đúng bằng lượng bám', () => { const r = dienPhan('nacl', 0.01); assert.equal(r.h2, r.cl2); assert.equal(r.cu, 0); assert.equal(r.oh, 0.01); const t = dienPhan('tinh', 0.05); assert.equal(t.cu, t.mon); });
test('mắt: khoảng nhìn rõ của bốn kiểu mắt', () => {
  assert.equal(khoangRo('thuong')[1], Infinity); gan(khoangRo('thuong')[0], 0.1, 1e-9); gan(khoangRo('can')[1], 1 / 3, 1e-9); gan(khoangRo('can')[0], 1 / 13, 1e-9); gan(khoangRo('vien')[0], 1 / 7, 1e-9); gan(khoangRo('lao')[0], 1, 1e-9);
  assert.ok(dauMat('can') > dauMat('thuong') && dauMat('vien') < dauMat('thuong')); gan(dauMat('thuong') * 1000, 22.27, 0.01);
});
test('mắt: kính phân kì chữa cận, kính hội tụ chữa lão; ảnh rơi đúng võng mạc', () => {
  assert.ok(nhinVat('can', 50).lech < -2.9); assert.ok(nhinVat('can', 50).anh < dauMat('can')); gan(nhinVat('can', 50, -3).lech, 0, 0.15); assert.ok(khoangRo('can', -3)[1] > 8);
  assert.ok(nhinVat('lao', 0.3).lech > 2); gan(nhinVat('lao', 0.3, 2.5).lech, 0, 1e-9); for (const k in MAT) { const r = nhinVat(k, 0.5, 0); if (Math.abs(r.lech) < 1e-9) gan(r.anh, dauMat(k), 1e-9); }
  // khoảng nhìn rõ khớp với phép tính độ lệch tiêu
  for (const [k, K] of [['can', -2], ['vien', 2], ['lao', 2]]) for (const d of khoangRo(k, K)) if (Number.isFinite(d)) gan(nhinVat(k, d, K).lech, 0, 1e-6, k);
});
test('phóng xạ: chu kì bán rã và khả năng đâm xuyên', () => {
  assert.equal(conLai(800, 16.04, 8.02), 200); assert.equal(xuyenQua('alpha', 'giay', 0.01, 3), 0); assert.equal(xuyenQua('alpha', 'khong', 0, 5), 0); assert.ok(xuyenQua('alpha', 'khong', 0, 3) > 0);
  assert.ok(xuyenQua('beta', 'giay', 0.01, 3) > 0.9 * xuyenQua('beta', 'khong', 0, 3)); assert.equal(xuyenQua('beta', 'nhom', 0.5, 3), 0); gan(xuyenQua('gamma', 'chi', Math.LN2 / 1.25, 5) / xuyenQua('gamma', 'khong', 0, 5), 0.5, 1e-9);
});
test('bảng mã di truyền đủ 64 bộ ba, ba mã kết thúc', () => { const m = {}; for (const a of 'UCAG') for (const b of 'UCAG') for (const c of 'UCAG') { const x = S.maHoa(a + b + c); m[x] = (m[x] || 0) + 1; assert.ok(S.AA[x]); } assert.equal(Object.keys(m).length, 21); assert.equal(m['*'], 3); assert.equal(m.L, 6); assert.equal(m.M, 1); assert.equal(m.W, 1); assert.equal(S.maHoa('UGA'), '*'); });
test('dịch mã đoạn đầu gene beta globin và hậu quả từng đột biến', () => {
  const p = (k) => S.dichMa(S.phienMa(S.DOT_BIEN[k][1](S.GENE))); assert.equal(p('khong'), 'MVHLTPEEKS'); assert.equal(p('liem'), 'MVHLTPVEKS'); assert.equal(p('dongNghia'), p('khong')); assert.equal(p('ketThuc'), 'MVHLTP');
  const h = (k) => S.hauQua(S.GENE, S.DOT_BIEN[k][1](S.GENE)); assert.match(h('liem'), /^Sai nghĩa/); assert.match(h('dongNghia'), /^Đồng nghĩa/); assert.match(h('ketThuc'), /^Vô nghĩa/); assert.match(h('mat'), /^Dịch khung/); assert.match(h('them'), /^Dịch khung/); assert.equal(p('mat'), 'MVHLLLRRSL'); assert.equal(p('them'), 'MVHLYS');
});
