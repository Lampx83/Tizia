// Mỗi phòng thí nghiệm gắn trong toà nhà phải có thật: có khai báo, có tệp dựng cảnh, có ảnh thẻ, có đồ vật trong phòng.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPACE_SETS_ITEMS } from '../../public/js/scenarios/_data/space-sets.js';

const doc = (p) => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const bai = [...new Set(SPACE_SETS_ITEMS.flatMap((x) => x.sims).map((s) => s.href).filter((h) => h.startsWith('/thi-nghiem/')).map((h) => h.slice(12).split('?')[0]))];

test('phòng thí nghiệm trong toà nhà đều được khai báo đủ chỗ', () => {
  const ds = doc('web-next/lib/thi-nghiem.ts'), core = doc('web-next/public/sim3d/lab/core.js'), vat = doc('public/js/3d/do-vat.js'), app = doc('server/contexts/portal-apps/builtin-catalog.js');
  const co = (s, k) => new RegExp(`(^|[\\s{,])(['"]?)${k}\\2\\s*:`, 'm').test(s);
  assert.ok(bai.length > 30);
  for (const k of bai) {
    assert.ok(co(ds, k), `thi-nghiem.ts thiếu ${k}`);
    assert.ok(co(core, k), `core.js thiếu ${k}`);
    assert.ok(co(vat, k), `do-vat.js thiếu ${k}`);
    assert.ok(app.includes(`'/thi-nghiem/${k}'`), `builtin-catalog.js thiếu ${k}`);
    assert.ok(fs.existsSync(new URL(`../../web-next/public/sim-thumb/${k}.jpg`, import.meta.url)), `thiếu ảnh thẻ ${k}`);
  }
});

test('lối vào chỉ có bài đọc hoặc sinh đề không còn nằm trong phòng', () => {
  for (const { domain, spaces } of SPACE_SETS_ITEMS) for (const [k, sp] of Object.entries(spaces)) for (const r of sp.rooms) {
    assert.ok(!/^\/(hoc-thong-minh|ai-quiz-gen|sac-ky-quiz)/.test(r.href || ''), `${domain}/${k}: ${r.href}`);
  }
});
