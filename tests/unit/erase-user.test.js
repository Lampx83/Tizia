import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { eraseUserData, attachmentUrls, diskPathFor } from '../../server/contexts/admin/erase-user.js';

// DB giả: ghi lại mọi câu SQL; trả số dòng theo cấu hình. Đủ để kiểm tra LOGIC (xoá gì, khi nào, theo khoá nào).
function fakeDb({ dupName = false, requests = [], msgs = {}, counts = {}, changes = 1, failOn } = {}) {
  const log = []; let committed = false, rolledBack = false;
  const run = (sql, p) => {
    if (failOn && sql.includes(failOn)) throw new Error('boom');
    log.push({ sql: sql.replace(/\s+/g, ' ').trim(), p }); return { changes };
  };
  const db = {
    log,
    get committed() { return committed; }, get rolledBack() { return rolledBack; },
    prepare(sql) {
      return {
        run: (...p) => run(sql, p),
        get: (...p) => {
          if (/FROM users WHERE display_name/.test(sql)) return { c: dupName ? 1 : 0 };
          const m = sql.match(/FROM (\w+) WHERE/); return { c: counts[m?.[1]] || 0 };
        },
        all: (...p) => {
          if (/FROM requests WHERE student/.test(sql)) return requests;
          if (/FROM request_messages/.test(sql)) return msgs[p[0]] || [];
          return [];
        },
      };
    },
    transaction(fn) { return async (...a) => { try { const r = await fn(...a); committed = true; return r; } catch (e) { rolledBack = true; throw e; } }; },
  };
  return db;
}
const U = { id: 7, username: 'lan', display_name: 'Lan Nguyễn' };
const all = async () => true;
const sqls = (db) => db.log.map((l) => l.sql);

test('tên duy nhất: xoá cả nhóm user_id lẫn nhóm theo tên, users xoá CUỐI CÙNG', async () => {
  const db = fakeDb();
  const rep = await eraseUserData({ db, user: U, uploadsDir: '/u', tableExists: all, fs: { unlink: async () => {} } });
  const s = sqls(db);
  assert.ok(s.some((x) => x.startsWith('DELETE FROM codelab_submissions WHERE user_id')));
  assert.ok(s.some((x) => x.startsWith('DELETE FROM attempts WHERE player_name')));
  assert.ok(s.some((x) => x.startsWith('DELETE FROM notifications WHERE user_display_name')));
  assert.equal(rep.ambiguousName, false);
  assert.match(s[s.length - 1], /^DELETE FROM users WHERE id/);
  assert.ok(db.committed);
});

test('tên bị trùng với người khác: KHÔNG xoá gì theo tên, chỉ báo lại số dòng cần xử lý tay', async () => {
  const db = fakeDb({ dupName: true, counts: { attempts: 12, requests: 2 } });
  const rep = await eraseUserData({ db, user: U, uploadsDir: '/u', tableExists: all });
  const s = sqls(db);
  for (const t of ['attempts', 'achievements', 'notifications', 'learning_events', 'requests', 'lesson_comments']) {
    assert.ok(!s.some((x) => x.startsWith(`DELETE FROM ${t} `)), `không được xoá ${t} theo tên`);
  }
  assert.ok(s.some((x) => x.startsWith('DELETE FROM codelab_submissions')), 'nhóm user_id vẫn xoá');
  assert.ok(s.some((x) => x.startsWith('DELETE FROM users')));
  assert.equal(rep.ambiguousName, true);
  assert.equal(rep.needsManual.attempts, 12);
  assert.equal(rep.needsManual.requests, 2);
});

test('không có tên hiển thị: coi như mơ hồ, không bao giờ xoá WHERE col = \'\'', async () => {
  const db = fakeDb();
  const rep = await eraseUserData({ db, user: { id: 9, username: 'x', display_name: '' }, uploadsDir: '/u', tableExists: all });
  assert.equal(rep.ambiguousName, true);
  assert.ok(!sqls(db).some((x) => x.startsWith('DELETE FROM attempts')));
});

test('bảng không tồn tại thì bỏ qua, không lỗi', async () => {
  const db = fakeDb();
  await eraseUserData({ db, user: U, uploadsDir: '/u', tableExists: async (t) => t === 'attempts' });
  const s = sqls(db);
  assert.ok(s.some((x) => x.startsWith('DELETE FROM attempts')));
  assert.ok(!s.some((x) => x.startsWith('DELETE FROM codelab_submissions')));
});

test('yêu cầu: xoá tin nhắn + quyết định AI + tệp đính kèm trên đĩa (của yêu cầu và của tin nhắn)', async () => {
  const db = fakeDb({
    requests: [{ id: 5, attachments: JSON.stringify([{ url: '/uploads/requests/2026-11-01/a.docx' }]) }],
    msgs: { 5: [{ attachments: JSON.stringify([{ url: '/uploads/requests/2026-11-02/b.png' }]) }] },
  });
  const removed = [];
  const rep = await eraseUserData({ db, user: U, uploadsDir: '/data/uploads/requests', tableExists: all, fs: { unlink: async (p) => { removed.push(p); } } });
  assert.deepEqual(removed.sort(), ['/data/uploads/requests/2026-11-01/a.docx', '/data/uploads/requests/2026-11-02/b.png']);
  assert.equal(rep.files.removed, 2);
  const s = sqls(db);
  assert.ok(s.some((x) => x.startsWith('DELETE FROM request_messages')));
  assert.ok(s.some((x) => x.startsWith('DELETE FROM ai_decisions')));
  assert.ok(s.some((x) => x.startsWith('DELETE FROM requests WHERE student')));
});

test('tệp đã mất → đếm missing; lỗi khác → ghi chú, không làm hỏng việc xoá', async () => {
  const db = fakeDb({ requests: [{ id: 1, attachments: JSON.stringify([{ url: '/uploads/requests/d/a' }, { url: '/uploads/requests/d/b' }]) }] });
  const rep = await eraseUserData({
    db, user: U, uploadsDir: '/u', tableExists: all,
    fs: { unlink: async (p) => { const e = new Error('x'); e.code = p.endsWith('a') ? 'ENOENT' : 'EACCES'; throw e; } },
  });
  assert.equal(rep.files.missing, 1);
  assert.ok(rep.notes.some((n) => n.includes('EACCES')));
});

test('chống path traversal: URL thoát khỏi thư mục uploads không bị xoá', async () => {
  assert.equal(diskPathFor('/data/uploads/requests', '/uploads/requests/../../../etc/passwd'), null);
  assert.equal(diskPathFor('/data/uploads/requests', '/etc/passwd'), null);
  assert.equal(diskPathFor('/data/uploads/requests', '/uploads/requests/'), null);
  assert.equal(diskPathFor('/data/uploads/requests', '/uploads/requests/d/a.pdf'), path.resolve('/data/uploads/requests/d/a.pdf'));
  const db = fakeDb({ requests: [{ id: 1, attachments: JSON.stringify([{ url: '/uploads/requests/../../x' }]) }] });
  const removed = [];
  await eraseUserData({ db, user: U, uploadsDir: '/data/uploads/requests', tableExists: all, fs: { unlink: async (p) => removed.push(p) } });
  assert.deepEqual(removed, []);
});

test('attachmentUrls chịu được null / JSON hỏng / không phải mảng', () => {
  assert.deepEqual(attachmentUrls(null), []);
  assert.deepEqual(attachmentUrls('{hỏng'), []);
  assert.deepEqual(attachmentUrls('{"url":"/uploads/requests/a"}'), []);
  assert.deepEqual(attachmentUrls('[null,{"url":5},{"url":"https://evil/x"},{"url":"/uploads/requests/a"}]'), ['/uploads/requests/a']);
});

test('gỡ liên kết user_ref ở bảng thực hành và báo cần xem xét', async () => {
  const db = fakeDb();
  const rep = await eraseUserData({ db, user: U, uploadsDir: '/u', tableExists: all });
  assert.ok(sqls(db).some((x) => /^UPDATE gpp_participant SET user_ref = NULL/.test(x)));
  assert.equal(rep.unlinked.tt_session, 1);
  assert.ok(Object.keys(rep.needsManual).some((k) => k.startsWith('gpp_participant')));
});

test('lỗi giữa chừng → rollback, tệp trên đĩa KHÔNG bị xoá', async () => {
  const db = fakeDb({ failOn: 'DELETE FROM users', requests: [{ id: 1, attachments: JSON.stringify([{ url: '/uploads/requests/d/a' }]) }] });
  const removed = [];
  await assert.rejects(eraseUserData({ db, user: U, uploadsDir: '/u', tableExists: all, fs: { unlink: async (p) => removed.push(p) } }), /boom/);
  assert.ok(db.rolledBack); assert.deepEqual(removed, []);
});
