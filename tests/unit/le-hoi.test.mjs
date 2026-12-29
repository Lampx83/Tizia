// Màu trang theo dịp lễ: đoạn mã đầu <head> phải cho cùng kết quả với public/le-hoi.js (lịch, nút tắt, ?le=, trang).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { leHoiInit, TRANG_LE_HOI, LICH } from '../../web-next/lib/le-hoi.mjs';

const doc = (p) => fs.readFileSync(new URL(`../../web-next/${p}`, import.meta.url), 'utf8');

function chay({ gio, path = '/', search = '', off = null, khung = false }) {
  const attr = {}, nghe = {};
  const w = {
    location: { pathname: path, search }, localStorage: { getItem: (k) => (k === 'le-hoi-off:/' ? w.off : null) }, off,
    document: { documentElement: { setAttribute: (k, v) => { attr[k] = v; }, removeAttribute: (k) => { delete attr[k]; } }, addEventListener() {} },
    addEventListener: (k, f) => { nghe[k] = f; }, RegExp, Date: class extends Date { static now() { return Date.parse(gio); } constructor(...a) { super(...(a.length ? a : [Date.parse(gio)])); } },
  };
  w.window = w.self = w; w.top = khung ? {} : w;
  vm.runInNewContext(leHoiInit, w);
  return { mua: () => attr['data-mua'], w, nghe };
}
const mua = (o) => chay(o).mua();

test('dưới 1,5 KB và đúng khoảng ngày Noel theo giờ Việt Nam', () => {
  assert.ok(leHoiInit.length < 1536, `${leHoiInit.length} ký tự`);
  assert.equal(mua({ gio: '2026-12-14T23:59:00+07:00' }), undefined);
  assert.equal(mua({ gio: '2026-12-15T00:01:00+07:00' }), 'noel');
  assert.equal(mua({ gio: '2027-01-01T23:59:00+07:00' }), 'noel');
  assert.equal(mua({ gio: '2027-01-02T00:01:00+07:00' }), undefined);
});

test('nút tắt, xem thử, khung nhúng và trang không trang trí', () => {
  const gio = '2026-12-30T10:00:00+07:00', sau = '2027-01-01T10:00:00+07:00';
  assert.equal(mua({ gio, off: 'noel-2026' }), undefined);
  assert.equal(mua({ gio: sau, off: 'noel-2026' }), undefined);
  assert.equal(mua({ gio, off: 'noel-2025' }), 'noel');
  assert.equal(mua({ gio, off: 'noel-2026', search: '?le=noel' }), 'noel');
  assert.equal(mua({ gio, search: '?le=0' }), undefined);
  assert.equal(mua({ gio, search: '?le=tet' }), undefined);
  assert.equal(mua({ gio, khung: true }), undefined);
  for (const p of ['/', '/login', '/kham-pha', '/on-tap', '/teacher/lop']) assert.equal(mua({ gio, path: p }), 'noel', p);
  for (const p of ['/space', '/nhathuocthuchanh', '/thi-nghiem/bien-ap', '/on-tap/lop-3', '/admin']) assert.equal(mua({ gio, path: p }), undefined, p);
});

test('bấm tắt trên thiệp hoặc đổi trang thì gỡ màu, quay lại thì gắn lại', () => {
  const c = chay({ gio: '2026-12-30T10:00:00+07:00' });
  c.w.location.pathname = '/space'; c.w.__mua(); assert.equal(c.mua(), undefined);
  c.w.location.pathname = '/'; c.w.__mua(); assert.equal(c.mua(), 'noel');
  c.w.off = 'noel-2026'; c.nghe.click(); assert.equal(c.mua(), undefined);
});

test('khớp tệp dùng chung và bố cục trang', () => {
  const chung = doc('public/le-hoi.js'), rieng = doc('public/le-hoi-rieng.js'), css = doc('app/le-hoi.css'), layout = doc('app/layout.tsx');
  for (const [id, [a, b]] of Object.entries(LICH)) {
    assert.ok(chung.includes(`{ id: "${id}", when: span(${a}, ${b})`), `lịch ${id} lệch với le-hoi.js`);
    assert.ok(css.includes(`html[data-mua='${id}']`), `thiếu màu ${id}`);
  }
  assert.ok(!/\btrang: *["A-Z]/.test(rieng), 'khóa "trang" làm đổi màu hai lần');
  assert.ok(layout.indexOf('/le-hoi-rieng.js') < layout.indexOf('src="/le-hoi.js"'));
  assert.ok(new RegExp(TRANG_LE_HOI, 'i').test('/login'));
});
