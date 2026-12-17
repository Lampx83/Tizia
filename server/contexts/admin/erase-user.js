// Xoá sạch dữ liệu của MỘT tài khoản (quyền xoá dữ liệu cá nhân — xem /chinh-sach-bao-mat, mục 7-8).
//
// DELETE FROM users chỉ tự dọn được 32 bảng có khoá ngoại ON DELETE CASCADE (xem schema). Còn lại có ba nhóm:
//   A. khoá theo user_id nhưng KHÔNG có khoá ngoại  → xoá thẳng
//   B. khoá theo TÊN HIỂN THỊ (chuỗi)                → xoá, nhưng CHỈ khi tên đó là của riêng người này
//   C. bảng thực hành/nghiên cứu có cột user_ref     → gỡ liên kết với tài khoản, báo lại để người phụ trách xem xét
//
// Vì sao nhóm B phải thận trọng: tên hiển thị của Tizia KHÔNG duy nhất (7 tên bị trùng trên prod). Nếu xoá theo tên khi
// tên bị trùng thì xoá nhầm dữ liệu của người khác. Tên trùng → KHÔNG đụng vào nhóm B, trả về số dòng cần xử lý tay.
//
// Hàm thuần theo db + fs truyền vào để test được không cần Postgres.

import path from 'node:path';
import fsDefault from 'node:fs/promises';

// A — theo user_id, không có khoá ngoại. [bảng, cột]
export const BY_USER_ID = [
  ['codelab_submissions', 'user_id'],
  ['ai_prompt_log', 'user_id'],
  ['ai_token_usage', 'user_id'],
  ['exposures', 'user_id'],
  ['portal_agents', 'owner_id'],
  ['subscriptions', 'user_id'],
  ['sessions', 'user_id'],
  ['oauth_identities', 'user_id'],
];

// B — theo tên hiển thị. [bảng, cột]. `requests` xử lý riêng (kèm tin nhắn + tệp đính kèm).
export const BY_DISPLAY_NAME = [
  ['attempts', 'player_name'],
  ['achievements', 'player_name'],
  ['notifications', 'user_display_name'],
  ['learning_events', 'learner'],
  ['adaptive_state', 'learner'],
  ['ai_lesson_content', 'student'],
  ['lesson_comments', 'author'],
];

// C — gỡ liên kết tài khoản khỏi dữ liệu thực hành/nghiên cứu. [bảng, cột user_ref]
export const UNLINK_USER_REF = ['gpp_participant', 'pharmacy_practice_session', 'tt_session'];

const URL_PREFIX = '/uploads/requests/';

/** Lấy danh sách URL tệp đính kèm từ cột JSON (chuỗi) — chịu được null/JSON hỏng. */
export function attachmentUrls(json) {
  if (!json) return [];
  try {
    const a = JSON.parse(json);
    return Array.isArray(a) ? a.map((x) => x && x.url).filter((u) => typeof u === 'string' && u.startsWith(URL_PREFIX)) : [];
  } catch { return []; }
}

/** Đường dẫn tuyệt đối trên đĩa của một URL đính kèm; null nếu thoát khỏi thư mục uploads (path traversal). */
export function diskPathFor(uploadsDir, url) {
  if (typeof url !== 'string' || !url.startsWith(URL_PREFIX)) return null;
  const root = path.resolve(uploadsDir);
  const p = path.resolve(root, url.slice(URL_PREFIX.length));
  return p.startsWith(root + path.sep) ? p : null;
}

/**
 * Xoá dữ liệu của `user` ({id, username, display_name}). Toàn bộ thao tác DB nằm trong MỘT transaction, kể cả việc xoá
 * dòng `users`; tệp trên đĩa chỉ xoá sau khi transaction thành công.
 * @returns {Promise<{deleted:Record<string,number>, unlinked:Record<string,number>, files:{removed:number,missing:number},
 *            ambiguousName:boolean, needsManual:Record<string,number>, notes:string[]}>}
 */
export async function eraseUserData({ db, user, uploadsDir, fs = fsDefault, tableExists }) {
  const uid = Number(user.id);
  const name = user.display_name || '';
  const report = { deleted: {}, unlinked: {}, files: { removed: 0, missing: 0 }, ambiguousName: false, needsManual: {}, notes: [] };
  const urls = [];

  const exists = tableExists || (async (t) =>
    !!(await db.prepare(`SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name = ?`).get(t)));
  const count = async (sql, ...p) => Number((await db.prepare(sql).get(...p))?.c || 0);
  const del = async (table, sql, ...p) => {
    const n = (await db.prepare(sql).run(...p)).changes || 0;
    if (n) report.deleted[table] = (report.deleted[table] || 0) + n;
    return n;
  };

  const tx = db.transaction(async () => {
    // Tên hiển thị có bị người khác dùng chung không? (so khớp đúng như các bảng nhóm B so khớp: trùng chuỗi).
    report.ambiguousName = !name || (await count(`SELECT COUNT(*) c FROM users WHERE display_name = ? AND id <> ?`, name, uid)) > 0;

    // ── A. theo user_id ─────────────────────────────────────────────────────
    for (const [t, col] of BY_USER_ID) {
      if (await exists(t)) await del(t, `DELETE FROM ${t} WHERE ${col} = ?`, uid);
    }
    // Sự kiện thống kê: xoá theo tài khoản và theo mã ẩn danh của trình duyệt đã dùng tài khoản này.
    if (await exists('analytics_events')) {
      await del('analytics_events',
        `DELETE FROM analytics_events WHERE anon_id IN (SELECT DISTINCT anon_id FROM analytics_events WHERE user_id = ? AND anon_id IS NOT NULL)`, uid);
      await del('analytics_events', `DELETE FROM analytics_events WHERE user_id = ?`, uid);
    }

    // ── B. theo tên hiển thị (chỉ khi tên là của riêng người này) ───────────
    if (!report.ambiguousName) {
      for (const [t, col] of BY_DISPLAY_NAME) {
        if (await exists(t)) await del(t, `DELETE FROM ${t} WHERE ${col} = ?`, name);
      }
      if (await exists('requests')) {
        const rows = await db.prepare(`SELECT id, attachments FROM requests WHERE student = ?`).all(name);
        for (const r of rows) {
          urls.push(...attachmentUrls(r.attachments));
          const msgs = await db.prepare(`SELECT attachments FROM request_messages WHERE request_id = ?`).all(r.id);
          for (const m of msgs) urls.push(...attachmentUrls(m.attachments));
          await del('request_messages', `DELETE FROM request_messages WHERE request_id = ?`, r.id);
          if (await exists('ai_decisions')) await del('ai_decisions', `DELETE FROM ai_decisions WHERE request_id = ?`, r.id);
        }
        await del('requests', `DELETE FROM requests WHERE student = ?`, name);
      }
    } else {
      report.notes.push(name
        ? 'Tên hiển thị đang trùng với tài khoản khác nên KHÔNG xoá các bản ghi khoá theo tên (để khỏi xoá nhầm dữ liệu của người khác).'
        : 'Tài khoản không có tên hiển thị nên không có bản ghi khoá theo tên để xoá.');
      if (name) {
        for (const [t, col] of [...BY_DISPLAY_NAME, ['requests', 'student']]) {
          if (!(await exists(t))) continue;
          const n = await count(`SELECT COUNT(*) c FROM ${t} WHERE ${col} = ?`, name);
          if (n) report.needsManual[t] = n;
        }
      }
    }

    // ── C. gỡ liên kết tài khoản khỏi dữ liệu thực hành / nghiên cứu ────────
    for (const t of UNLINK_USER_REF) {
      if (!(await exists(t))) continue;
      const n = (await db.prepare(`UPDATE ${t} SET user_ref = NULL WHERE user_ref = ? OR lower(user_ref) = lower(?)`)
        .run(String(uid), user.username || '')).changes || 0;
      if (n) {
        report.unlinked[t] = n;
        // Các dòng này còn tên + mã sinh viên do người dùng khai trong bài thực hành → cần người phụ trách module xem xét.
        report.needsManual[`${t} (còn tên/mã SV)`] = n;
      }
    }

    // ── Cuối cùng: dòng người dùng; các bảng có khoá ngoại CASCADE tự dọn theo ──
    await del('users', `DELETE FROM users WHERE id = ?`, uid);
  });
  await tx();

  // Tệp đính kèm trên đĩa — sau khi DB đã commit. Lỗi từng tệp không làm hỏng việc xoá.
  for (const u of new Set(urls)) {
    const p = diskPathFor(uploadsDir, u);
    if (!p) { report.files.missing++; continue; }
    try { await fs.unlink(p); report.files.removed++; }
    catch (e) { if (e && e.code === 'ENOENT') report.files.missing++; else report.notes.push(`Không xoá được tệp ${u}: ${e?.code || e}`); }
  }
  if (Object.keys(report.needsManual).length) {
    report.notes.push('Còn dữ liệu cần xử lý tay — xem needsManual. Yêu cầu đã đồng bộ sang Feedback Hub (nếu bật) cũng phải xoá ở đó.');
  }
  return report;
}
