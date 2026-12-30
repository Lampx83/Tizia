import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// tt-access.js là script thường (IIFE) nên lấy riêng hàm so phiên bản ra để thử.
const ma = fs.readFileSync(new URL('../../public/js/tt-access.js', import.meta.url), 'utf8');
const m = ma.match(/const banCu = [\s\S]*?\n  \};/);
const banCu = m && new Function(m[0] + ' return banCu;')();
const MAY = 'app.js=dm78,ca.js=4,gop-y.js=5,m45.js=23,quy.js=16,style.css=dm63,tt-access.js=18';
const TRANG = ['/js/tu-thuoc/style.css?v=dm63', '/js/tu-thuoc/app.js?v=dm78', '/js/tu-thuoc/m45.js?v=23', '/js/tt-access.js?v=18'];

test('trang đang có bản mới nhất thì không tải lại', () => {
  assert.ok(banCu, 'không tìm thấy hàm banCu');
  assert.equal(banCu([...TRANG, '/js/tu-thuoc/quy.js?v=16', '/js/tu-thuoc/ca.js?v=4', '/js/tu-thuoc/gop-y.js?v=5'], MAY), false);
  assert.equal(banCu(TRANG, MAY), false, 'ba tệp cuối chưa kịp nạp');
  assert.equal(banCu(['/js/tu-thuoc/style.css?v=dm63', ...TRANG], MAY), false, 'thẻ nạp trước làm tệp xuất hiện hai lần');
  assert.equal(banCu([...TRANG, '/js/tu-thuoc/map3d.js?v=1', '/fonts/tizia-icons.css?v=1'], MAY), false, 'tệp máy chủ không theo dõi');
  assert.equal(banCu(TRANG, ''), false); assert.equal(banCu([], MAY), false);
});

test('trang nằm lâu trong bộ nhớ, còn bản cũ thì phải tải lại', () => {
  assert.equal(banCu(TRANG.map((s) => s.replace('dm78', 'dm77')), MAY), true);
  assert.equal(banCu(TRANG.map((s) => s.replace('dm63', 'dm62')), MAY), true);
});
