import test from 'node:test';
import assert from 'node:assert/strict';
import { isTtManager, isTtChief, cleanEmail, emailKey } from '../../server/tt-manager.js';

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

const co = (list, emailsOf) => cfg(emailsOf, { lookupCoTeacherEmails: async () => list });

test('đồng giảng viên: đúng email Google thì vào được, nhưng không phải quản lý chính', async () => {
  const u = { id: 8, role: 'student', username: 'f' }, c = co(['dong.gv@gmail.com'], { 8: ['DongGV@gmail.com'] });
  assert.equal(await isTtManager(u, c), true);
  assert.equal(await isTtChief(u, c), false);
});

test('đồng giảng viên: email khác, chưa đăng nhập Google, hoặc đã bị gỡ thì không vào được', async () => {
  assert.equal(await isTtManager({ id: 9, username: 'g' }, co(['a@neu.example'], { 9: ['b@neu.example'] })), false);
  assert.equal(await isTtManager({ id: 9, username: 'g', email: 'a@neu.example' }, co(['a@neu.example'], {})), false);
  assert.equal(await isTtManager({ id: 9, username: 'g' }, co([], { 9: ['a@neu.example'] })), false);
});

test('email: chỉ Gmail bỏ dấu chấm và phần +; chặn chuỗi sai', () => {
  assert.equal(emailKey('A.b+lop@Gmail.com'), 'ab@gmail.com');
  assert.equal(emailKey('a.b@truong.edu.vn'), 'a.b@truong.edu.vn');
  assert.equal(cleanEmail('  Ten.GV@Gmail.com '), 'ten.gv@gmail.com');
  for (const x of ['', 'abc', 'a@b', 'a b@c.vn', 'a@b.vn,c@d.vn', '<a@b.vn>', 'a@b..vn', '+x@gmail.com', null]) assert.equal(cleanEmail(x), '', String(x));
});
