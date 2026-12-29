import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docSo } from '../../public/js/3d/hoi-so.js';

test('đọc số viết bằng dấu phẩy hoặc dấu chấm', () => {
  assert.equal(docSo('0,55'), 0.55);
  assert.equal(docSo(' 0.55 '), 0.55);
  assert.equal(docSo('1'), 1);
  assert.equal(docSo(',3'), 0.3);
});
test('không phải số thì báo NaN, không đoán', () => {
  for (const s of ['', 'abc', '0,5,5', '0.5x', null]) assert.ok(Number.isNaN(docSo(s)), String(s));
});
