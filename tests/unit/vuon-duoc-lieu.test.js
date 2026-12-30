// Vườn dược liệu 3D: dữ liệu, mô hình cây và chỗ trồng phải khớp nhau từng cây.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PHARM_VUON_DUOC_LIEU, KHU } from '../../public/js/scenarios/_data/pharm-vuon-duoc-lieu.js';
import { PHARM_PHAN_TICH_HOA } from '../../public/js/scenarios/_data/pharm-phan-tich-hoa.js';

const doc = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const cay = PHARM_VUON_DUOC_LIEU.filter((x) => !x.id.startsWith('_'));
/** Các khoá của một đối tượng khai báo trong tệp mô hình (tệp dùng three nên không nạp thẳng được). */
const khoa = (src, tu, den) => { const s = src.slice(src.indexOf(tu), src.indexOf(den, src.indexOf(tu))); return new Set([...s.matchAll(/(?:^|[\s{,])'?([a-z][a-z-]*)'?: \[/gm)].map((m) => m[1])); };

test('mọi mẫu của phòng Phân tích hoa đều có trong vườn', () => {
  const co = new Set(cay.map((x) => x.id));
  for (const h of PHARM_PHAN_TICH_HOA.filter((x) => !x.id.startsWith('_'))) assert.ok(co.has(h.id), h.id);
  assert.equal(co.size, cay.length, 'trùng id');
});

test('cây nào cũng có tên khoa học, họ, nơi sống và khu trồng', () => {
  const khu = new Set(KHU.map((k) => k.id));
  for (const h of cay) {
    for (const k of ['ten', 'la', 'ho', 'hoVi', 'noiSong']) assert.ok(h[k], `${h.id}.${k}`);
    assert.match(h.ho, /aceae$/); assert.match(h.hoVi, /^họ /); assert.ok(khu.has(h.khu), h.id);
    if (h.cao) assert.match(h.nguon, /^https:/, `${h.id}: có số đo thì phải có nguồn`);
  }
});

test('cây nào cũng có mô hình và chỗ trồng', () => {
  const mo = khoa(doc('web-next/public/sim3d/vuon-cay.js'), 'const CAY = {', '\n};'), cho = khoa(doc('web-next/public/legacy/herb-garden-3d.js'), 'const CHO = {', '\n};');
  for (const h of cay) { assert.ok(mo.has(h.id), `thiếu mô hình ${h.id}`); assert.ok(cho.has(h.id), `thiếu chỗ trồng ${h.id}`); }
});
