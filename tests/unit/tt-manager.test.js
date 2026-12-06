import test from 'node:test';
import assert from 'node:assert/strict';
import { isTtManager } from '../../server/tt-manager.js';

const cfg = (emailsOf = {}, over = {}) => ({
  users: ['huongly'], emails: ['gv@example.org'],
  lookupVerifiedEmails: async (id) => emailsOf[id] || [],
  ...over,
});

test('không đăng nhập → không phải quản lý', async () => {
  assert.equal(await isTtManager(null, cfg()), false);
});

test('admin và tên đăng nhập trong danh sách → quản lý (không cần email)', async () => {
  assert.equal(await isTtManager({ id: 1, role: 'admin', username: 'x' }, cfg()), true);
  assert.equal(await isTtManager({ id: 2, role: 'student', username: 'HuongLy' }, cfg()), true);
});

test('email đã xác minh (Google) khớp danh sách, không phân biệt hoa thường → quản lý', async () => {
  assert.equal(await isTtManager({ id: 3, role: 'student', username: 'a' }, cfg({ 3: ['GV@Example.org'] })), true);
});

test('email khác danh sách, hoặc không có email xác minh → không phải quản lý', async () => {
  assert.equal(await isTtManager({ id: 4, role: 'student', username: 'b' }, cfg({ 4: ['khac@example.org'] })), false);
  assert.equal(await isTtManager({ id: 5, role: 'student', username: 'c' }, cfg({})), false);
});

test('chỉ tính email do hàm tra cứu trả về — email tự gõ ở hồ sơ (user.email) KHÔNG có tác dụng', async () => {
  assert.equal(await isTtManager({ id: 6, role: 'student', username: 'd', email: 'gv@example.org' }, cfg({})), false);
});

test('chưa cấu hình email thì không tra cứu và không cấp quyền', async () => {
  let called = false;
  const r = await isTtManager({ id: 7, role: 'student', username: 'e' }, { users: [], emails: [], lookupVerifiedEmails: async () => { called = true; return ['gv@example.org']; } });
  assert.equal(r, false); assert.equal(called, false);
});
