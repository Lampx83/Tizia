import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tuHaDoNet } from '../../web-next/public/sim3d/lab/do-net.js';
import { congThuc, soKH, hoiQuy } from '../../web-next/public/sim3d/lab/cong-thuc.js';

const chay = (n, k, ms) => { const r = []; for (let i = 0; i < k; i++) { const v = n.buoc(typeof ms === 'function' ? ms(n.net) : ms); if (v != null) r.push(v); } return r; };

test('độ nét giữ nguyên khi máy chạy mượt', () => {
  const n = tuHaDoNet(2); assert.deepEqual(chay(n, 1000, 16.7), []); assert.equal(n.net, 2);
});
test('độ nét hạ dần khi vẽ chậm, không xuống dưới mức thấp nhất', () => {
  const n = tuHaDoNet(2); chay(n, 2000, (net) => 20 * net * net); assert.ok(n.net < 2 && n.net >= 1);
});
test('hạ nét mà không nhanh hơn thì trả lại như cũ rồi thôi', () => {
  const n = tuHaDoNet(2), r = chay(n, 2000, 40); assert.equal(n.net, 2); assert.equal(r.length, 2);
});
test('bỏ qua khung bị ngắt quãng khi đổi thẻ', () => {
  const n = tuHaDoNet(2); assert.deepEqual(chay(n, 500, 900), []);
});

test('hồi quy trả đúng hệ số của đường thẳng', () => {
  const h = hoiQuy([[0, 1], [1, 3], [2, 5], [5, 11]]);
  assert.ok(Math.abs(h.a - 2) < 1e-12 && Math.abs(h.b - 1) < 1e-12 && Math.abs(h.r2 - 1) < 1e-12 && h.sa < 1e-9);
});
test('hồi quy có sai số chuẩn đúng với bộ số tính tay', () => {
  const h = hoiQuy([[1, 2], [2, 4], [3, 5], [4, 4], [5, 5]]);          // a = 0,6; b = 2,2; tổng bình phương dư 2,4; s² = 0,8; Sxx = 10
  assert.ok(Math.abs(h.a - 0.6) < 1e-12 && Math.abs(h.b - 2.2) < 1e-12); assert.ok(Math.abs(h.sa - Math.sqrt(0.08)) < 1e-9);
});
test('số mũ viết theo kiểu khoa học, dùng dấu phẩy', () => {
  assert.match(soKH(5.13e-6, 3), /5,13·10\^\{−6\}/);
});

test('mọi công thức trong Lab Vật lý đổi được sang MathML đóng mở thẻ đủ', () => {
  let dem = 0;
  for (const f of ['sac-khong-day', 'dong-co', 'bien-ap', 'song', 'mri']) {
    const s = fs.readFileSync(new URL(`../../web-next/public/sim3d/lab/${f}.js`, import.meta.url), 'utf8');
    for (const m of s.matchAll(/ct: ('(?:[^'\\]|\\.)*')/g)) {
      const ct = new Function(`return ${m[1]}`)(), x = congThuc(ct); dem++;
      assert.ok(!x.includes('\\') && !/undefined|NaN/.test(x), `${f}: ${ct}`);
      const mo = []; for (const t of x.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/g)) { if (t[3]) continue; if (!t[1]) mo.push(t[2]); else assert.equal(mo.pop(), t[2], `${f}: ${ct}`); }
      assert.equal(mo.length, 0, `${f}: ${ct}`);
    }
  }
  assert.ok(dem >= 45);
});
