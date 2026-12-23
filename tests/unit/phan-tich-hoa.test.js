// Phòng "Phân tích hoa": dữ liệu phải khớp mô hình 3D và khoá định họ phải dẫn tới đủ mọi họ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLOWER_SPECIMENS, FLOWER_KEY } from '../../public/js/scenarios/_data/pharm-phan-tich-hoa.js';

const src = readFileSync(new URL('../../web-next/public/sim3d/flowers.js', import.meta.url), 'utf8');

const canh = readFileSync(new URL('../../web-next/public/sim3d/canh.js', import.meta.url), 'utf8');
const figs = readFileSync(new URL('../../web-next/app/phan-tich-hoa/figures.tsx', import.meta.url), 'utf8');

test('mỗi mẫu có mô hình 3D và đủ mục phiếu', () => {
  const models = new Set([...(src.slice(src.indexOf('export const FLOWERS')) + canh.slice(canh.indexOf('Object.assign(FLOWERS'))).matchAll(/'([\w-]+(?::\w+)?)':|\b(rieng|sen|buoi|dao)\b/g)].map((m) => m[1] || m[2]));
  for (const s of FLOWER_SPECIMENS) {
    for (const v of s.mau) assert.ok(models.has(v.id), `thiếu mô hình ${v.id}`);
    assert.ok(s.mau.some((v) => v.id === s.canh.id) && s.canh.kieu && s.canh.mo, `${s.id}: thiếu cảnh trên cành`);
    assert.ok(figs.includes(`so === '${s.canh.so}'`), `${s.id}: thiếu sơ đồ cụm hoa ${s.canh.so}`);
    const d = s.dap;
    assert.ok(d.P ? !d.K && !d.C : d.K && d.C, `${s.id}: chỉ dùng P hoặc K+C`);
    for (const k of ['A', 'G', 'o']) assert.ok(d[k].length, `${s.id}: thiếu ${k}`);
    assert.ok(['tren', 'duoi'].includes(d.bau) && s.cat.kieu === d.dinhNoan, `${s.id}: mặt cắt lệch với kiểu đính noãn`);
    assert.ok(s.nguon.length, `${s.id}: thiếu nguồn`);
  }
});

test('khoá định họ dẫn tới đúng 14 họ, mỗi họ một lần', () => {
  const by = new Map(FLOWER_KEY.buoc.map((b) => [b.id, b]));
  const walk = (id) => [by.get(id).a[1], by.get(id).b[1]].flatMap((d) => (typeof d === 'number' ? walk(d) : [d]));
  assert.deepEqual(walk(1).sort(), FLOWER_SPECIMENS.map((s) => s.ho).sort());
});
