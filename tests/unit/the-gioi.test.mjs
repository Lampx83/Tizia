import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// CI không cài thư viện: thay 'ws' bằng lớp rỗng, chỉ thử phần lõi.
const src = fs.readFileSync(new URL('../../server/contexts/multiplayer/the-gioi.js', import.meta.url), 'utf8').replace("import { WebSocketServer } from 'ws';", 'class WebSocketServer {}');
const { taoPhong, tenGoi, nhanVat } = await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`);
const phongThu = () => { let t = 0; const P = taoPhong({ gio: () => t }), hop = () => { const a = []; return [a, (o) => a.push(o)]; }; return { P, hop, toi: (ms) => { t += ms; } }; };

test('chỉ gửi tên gọi, không gửi họ tên đầy đủ', () => {
  assert.equal(tenGoi({ display_name: 'Nguyễn Thị Thu Hà' }), 'Hà');
  assert.equal(tenGoi({ display_name: '<b>x</b>' }), 'b');
  assert.equal(tenGoi({ display_name: '' }), 'Bạn');
});
test('ngoại hình sai thì về mặc định', () => {
  assert.deepEqual(nhanVat([1, 2, 99, -1, '3']), [1, 2, 0, 0, 0]);
  assert.deepEqual(nhanVat(null), [0, 0, 0, 0, 0]);
});
test('vào, đi, rời: người khác nhận đúng, mình không nhận tin của mình', () => {
  const { P, hop, toi } = phongThu(), [a, ga] = hop(), [b, gb] = hop();
  const A = P.vao('An', [], ga), B = P.vao('Bình', [], gb, 10, 10);
  assert.equal(b[0].ds.length, 1); assert.equal(a.at(-1).t, 'v'); P.nhip(); a.length = b.length = 0;
  P.nhan(A, { t: 'd', p: [3, 4, 1, 1] }); P.nhip();
  assert.deepEqual(b, [{ t: 'd', ds: [[A.id, 3, 4, 1, 1]] }]); assert.equal(a.length, 0);
  toi(1000); P.ra(B); assert.deepEqual(a.at(-1), { t: 'r', id: B.id }); assert.equal(P.ng.size, 1);
});
test('bỏ qua toạ độ hỏng, kẹp toạ độ quá xa, chặn gửi dồn dập', () => {
  const { P, hop } = phongThu(), [, g] = hop(), A = P.vao('An', [], g);
  P.nhan(A, { t: 'd', p: ['x', 1, 0, 0] }); assert.equal(A.x, 0);
  P.nhan(A, { t: 'd', p: [9999, 1, 0, 0] }); assert.equal(A.x, 160);
  for (let i = 0; i < 40; i++) P.nhan(A, { t: 'd', p: [i, 1, 0, 0] }); assert.ok(A.x < 25);
  P.nhan(A, null); P.nhan(A, { t: 'la' });
});
test('không chuyển lời nói tự do', () => {
  const { P, hop, toi } = phongThu(), [, ga] = hop(), [b, gb] = hop(), A = P.vao('An', [], ga); P.vao('Bình', [], gb); b.length = 0; toi(2000);
  P.nhan(A, { t: 'c', k: 'noi', n: 2, text: 'địa chỉ nhà mình là…' });
  assert.deepEqual(b, [{ t: 'c', id: A.id, k: 'noi', n: 2 }]);
});
test('người ở xa vẫn cập nhật mỗi giây', () => {
  const { P, hop } = phongThu(), [, ga] = hop(), [b, gb] = hop(), A = P.vao('An', [], ga, 0, 0); P.vao('Bình', [], gb, 150, 0); for (let i = 0; i < 10; i++) P.nhip(); b.length = 0;
  P.nhan(A, { t: 'd', p: [1, 1, 0, 1] }); P.nhip(); assert.equal(b.length, 0); for (let i = 0; i < 9; i++) P.nhip(); assert.equal(b.length, 1);
});
