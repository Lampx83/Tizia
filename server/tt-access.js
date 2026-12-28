// =====================================================================
// Nhà thuốc thực hành (/nhathuocthuchanh) — ĐĂNG NHẬP THEO DANH SÁCH LỚP + NHẬT KÝ THAO TÁC.
// req #245/#247/#248 (ThS Phạm Thị Hương Lý, Khanh).
//
//  - Giảng viên tải lên danh sách (mã SV, họ tên, lớp). Khi ĐÃ có danh sách, chỉ SV có mã + lớp khớp
//    mới vào được trang; chưa tải danh sách thì trang để mở (ai cũng vào được) để không khoá cả lớp.
//  - Tài khoản thử "test" (mật khẩu cấu hình bằng TT_TEST_PASSWORDS, mặc định 123456 và 12345@ — hai
//    yêu cầu #245/#248 nêu hai mật khẩu khác nhau): vào thẳng nhưng VẪN bị ghi nhật ký (mã TEST).
//  - Giảng viên quản lý (role admin, hoặc tên đăng nhập trong TT_MANAGER_USERS, mặc định huongly) vào
//    thẳng bằng tài khoản Tizia của họ và dùng các route /api/tt/manage/*.
//  - Mọi thao tác ghi vào tt_activity, gắn với phiên (tt_session) do MÁY CHỦ cấp lúc đăng nhập;
//    định danh không nhận từ body của route ghi nhật ký.
//  - req #236: nhiệm vụ 1, 2 luôn mở; nhiệm vụ 3, 4, 5 chỉ mở khi giảng viên mở khoá cho lớp (tt_unlock).
//    Mỗi lượt làm xong 1 nhiệm vụ trang gửi 'mission_result' (số lỗi, số câu hỏi trợ lý AI, mức, có gợi ý
//    hay không) → bảng phân tích xếp bậc Làm được / Làm đúng / Làm thành thạo theo từng nhiệm vụ.
// Xoá module = xoá file này + 1 dòng attachTtAccess trong index.js + 4 bảng tt_* trong schema.sql.
// =====================================================================
import express from 'express';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { db } from './db.js';
import { gradeMission, repeatOrder, TIER_RULE } from './tt-grade.js';
import { isTtChief, isTtManager, cleanEmail, emailKey, MANAGER_EMAILS } from './tt-manager.js';

const now = () => Date.now();
// Phiên bản các file của trang nhà thuốc (public/js/tu-thuoc/phien-ban.json, trang Next cũng đọc file này để gắn ?v=). Trang đang mở trong Messenger / Zalo có thể nằm trong bộ nhớ nhiều giờ
// và vẫn chạy mã cũ dù đã deploy bản sửa; trang so với số này và tự tải lại khi lệch (xem public/js/tt-access.js).
const APPV_FILES = /^(app|m45|quy|ca|gop-y|tt-access|style)\.(js|css)$/;
let appvCache = { at: 0, v: '' };
function appVersion() {
  if (now() - appvCache.at < 30000) return appvCache.v;
  try {
    const ban = JSON.parse(readFileSync(new URL('../public/js/tu-thuoc/phien-ban.json', import.meta.url), 'utf8'));
    const v = Object.entries(ban).filter(([f]) => APPV_FILES.test(f)).map(([f, b]) => f + '=' + b).sort().join(',');
    appvCache = { at: now(), v };
  } catch { appvCache.at = now(); }
  return appvCache.v;
}
const safeJson = (s) => { try { return JSON.parse(s); } catch { return null; } };
const clean = (v, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const TEST_PASSWORDS = (process.env.TT_TEST_PASSWORDS || '123456,12345@').split(',').map((s) => s.trim()).filter(Boolean);
const TEST_CODE = 'TEST', TEACHER_CODE = 'GV_QL';
const SESSION_MS = 12 * 60 * 60 * 1000;

// Quyền quản lý: admin | tên đăng nhập trong TT_MANAGER_USERS | email Google đã xác minh trong TT_MANAGER_EMAILS (xem tt-manager.js).
const lookupVerifiedEmails = async (uid) =>
  (await db.prepare(`SELECT email FROM oauth_identities WHERE user_id = ? AND provider = 'google' AND email IS NOT NULL`).all(uid)).map((r) => r.email);
// Chưa có bảng (bản cài mới chưa chạy schema) thì coi như chưa có đồng giảng viên nào, quản lý chính vẫn vào được.
const lookupCoTeacherEmails = async () =>
  (await db.prepare(`SELECT email FROM tt_dong_giang_vien WHERE removed_at IS NULL`).all().catch(() => [])).map((r) => r.email);
async function isManager(req) {
  if (!req.user) return false;
  if (req._ttMgr === undefined) req._ttMgr = await isTtManager(req.user, { lookupVerifiedEmails, lookupCoTeacherEmails }).catch(() => false);
  return req._ttMgr;
}
const requireManager = async (req, res, next) => (await isManager(req)) ? next() : res.status(403).json({ error: 'Cần quyền giảng viên quản lý.' });
const isChief = async (req) => !!req.user && isTtChief(req.user, { lookupVerifiedEmails }).catch(() => false);
const requireChief = async (req, res, next) => (await isChief(req)) ? next() : res.status(403).json({ error: 'Chỉ giảng viên quản lý chính được thêm hoặc gỡ đồng giảng viên.' });
const userRef = (req) => req.user?.player_name || req.user?.username || null;

const getSess = db.prepare(`SELECT * FROM tt_session WHERE id = ?`);
const insSess = db.prepare(`INSERT INTO tt_session (id, student_code, full_name, class_name, kind, user_ref, created_at, last_seen_at)
  VALUES (@id, @code, @name, @cls, @kind, @ref, @t, @t)`);
const touchSess = db.prepare(`UPDATE tt_session SET last_seen_at = ? WHERE id = ?`);
const insAct = db.prepare(`INSERT INTO tt_activity (session_id, student_code, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)`);
const rosterCount = db.prepare(`SELECT COUNT(*) n FROM tt_roster`);
const rosterOn = async () => Number((await rosterCount.get())?.n || 0) > 0;
// 10/12/2026 (thầy Lâm): sinh viên khai mã SV + lớp ÍT NHẤT 1 LẦN; sau đó tài khoản Tizia đó vào thẳng bằng mã đã khai.
const lastStudentOfUser = db.prepare(`SELECT student_code, full_name, class_name FROM tt_session WHERE user_ref = ? AND kind = 'student' ORDER BY created_at DESC LIMIT 1`);
// Tiền Quỹ kiếm được lúc còn vào bằng tài khoản Tizia (mã TK_…) chuyển sang mã sinh viên, nếu nhiều hơn quỹ đang có.
async function carryAccountQuy(ref, code) {
  const old = await db.prepare(`SELECT data, earned FROM tt_quy WHERE student_code IN (SELECT student_code FROM tt_session WHERE user_ref = ? AND kind = 'account') ORDER BY earned DESC LIMIT 1`).get(ref);
  if (!old) return;
  const cur = await db.prepare(`SELECT earned FROM tt_quy WHERE student_code = ?`).get(code);
  if (cur && Number(cur.earned) >= Number(old.earned)) return;
  await db.prepare(`INSERT INTO tt_quy (student_code, data, earned, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (student_code) DO UPDATE SET data = excluded.data, earned = excluded.earned, updated_at = excluded.updated_at`).run(code, old.data, old.earned, now());
}
// Khoá so họ tên: bỏ tiền tố lớp ("14A28_"), không phân biệt hoa thường và thứ tự họ/tên ("Bảo Yến Nguyễn" = "Nguyễn Bảo Yến"); giữ dấu.
const nameKey = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/^\s*\d{2}[a-z]\d{1,3}[_\-\s]*/, '').replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
const rosterByCode = db.prepare(`SELECT * FROM tt_roster WHERE student_code = ?`);
const GATED = [3, 4, 5];   // nhiệm vụ cần giảng viên mở khoá

// Nhiệm vụ đang mở cho 1 phiên: tài khoản thử + giảng viên luôn mở hết; sinh viên theo lớp hoặc '*'.
async function openMissions(s) {
  if (!s || s.kind === 'test' || s.kind === 'teacher') return GATED.slice();
  const rows = await db.prepare(`SELECT class_name, mission FROM tt_unlock`).all();
  const cls = norm(s.class_name);
  return [...new Set(rows.filter((r) => r.class_name === '*' || norm(r.class_name) === cls).map((r) => Number(r.mission)))].sort();
}


// chặn dò mật khẩu / dò mã SV: 10 lần sai / 10 phút / IP
const fails = new Map();
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
function tooMany(ip) { const a = (fails.get(ip) || []).filter((t) => now() - t < 600000); fails.set(ip, a); return a.length >= 10; }
function noteFail(ip) { const a = fails.get(ip) || []; a.push(now()); fails.set(ip, a); }

// CSV đơn giản (có ngoặc kép), tự nhận dấu , ; hoặc tab
function parseCsv(text) {
  const t = String(text || '').replace(/^﻿/, '');
  const first = t.split(/\r?\n/)[0] || '';
  const sep = (first.match(/\t/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim()));
}
// Nhận cột theo tiêu đề (mã / họ tên / lớp); không có tiêu đề thì theo thứ tự mã, tên, lớp.
function rowsToRoster(rows) {
  if (!rows.length) return [];
  const h = rows[0].map(norm);
  const idx = (re) => h.findIndex((x) => re.test(x));
  let ic = idx(/\bma\b|ma sv|ma sinh vien|student|msv/), inm = idx(/ho ten|ho va ten|ten|name/), il = idx(/\blop\b|class/);
  let body = rows;
  if (ic >= 0 && il >= 0) body = rows.slice(1); else { ic = 0; inm = 1; il = 2; }
  return body.map((r) => ({ code: clean(r[ic], 40).toUpperCase().replace(/\s+/g, ''), name: clean(r[inm], 120), cls: clean(r[il], 60) }))
    .filter((x) => x.code && x.cls);
}

export function attachTtAccess(r) {
  const J = express.json({ limit: '2mb' });

  // Trạng thái cho màn đăng nhập: danh sách lớp (cho ô chọn) + có đang bật chế độ danh sách không.
  r.get('/api/tt/config', async (req, res) => {
    try {
      const n = Number((await rosterCount.get())?.n || 0);
      const classes = n ? (await db.prepare(`SELECT class_name c FROM tt_roster GROUP BY class_name ORDER BY class_name`).all()).map((x) => x.c) : [];
      res.json({ rosterOn: n > 0, classes, isManager: await isManager(req), appv: appVersion() });
    } catch (e) { console.error('[tt] config:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });

  // Đăng nhập vào trang: sinh viên theo danh sách | tài khoản test | giảng viên quản lý.
  r.post('/api/tt/enroll', J, async (req, res) => {
    try {
      const b = req.body || {}; const ip = ipOf(req);
      if (tooMany(ip)) return res.status(429).json({ error: 'Nhập sai quá nhiều lần, vui lòng thử lại sau ít phút.' });
      let who;
      if (b.mode === 'teacher') {
        if (!(await isManager(req))) return res.status(403).json({ error: 'Tài khoản này không phải giảng viên quản lý.' });
        who = { code: TEACHER_CODE, name: clean(req.user.display_name || req.user.username, 120), cls: 'Giảng viên', kind: 'teacher' };
      } else if (b.mode === 'account') {
        // Giảng viên quản lý vào thẳng. Sinh viên đã khai mã SV một lần thì vào thẳng bằng mã đó;
        // chưa khai (và giảng viên đã tải danh sách lớp) → trả needStudent để trang hiện ô nhập mã SV + lớp.
        if (!req.user) return res.status(401).json({ error: 'Cần đăng nhập Tizia.' });
        const uname = clean(req.user.username, 40);
        const dname = clean(req.user.display_name || req.user.username, 120);
        if (await isManager(req)) who = { code: TEACHER_CODE, name: dname, cls: 'Giảng viên', kind: 'teacher' };
        else {
          const old = userRef(req) ? await lastStudentOfUser.get(userRef(req)) : null;
          if (old) {
            const row = await rosterByCode.get(old.student_code);   // lấy họ tên, lớp mới nhất trong danh sách
            who = { code: old.student_code, name: row?.full_name || old.full_name, cls: row?.class_name || old.class_name, kind: 'student' };
          } else if (await rosterOn()) return res.status(409).json({ error: 'Nhập mã sinh viên và lớp (chỉ cần một lần).', needStudent: true });
          else who = { code: ('TK_' + uname).toUpperCase().replace(/\s+/g, '').slice(0, 40), name: dname, cls: 'Tài khoản Tizia', kind: 'account' };
        }
      } else if (b.mode === 'test') {
        const okUser = clean(b.username, 40).toLowerCase() === 'test';
        if (!okUser || !TEST_PASSWORDS.includes(String(b.password ?? ''))) { noteFail(ip); return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }); }
        who = { code: TEST_CODE, name: 'Tài khoản thử', cls: 'Thử nghiệm', kind: 'test' };
      } else {
        const code = clean(b.studentCode, 40).toUpperCase().replace(/\s+/g, ''), name = clean(b.studentName, 120), cls = clean(b.className, 60);
        if (!code || !name || !cls) return res.status(400).json({ error: 'Vui lòng nhập đủ mã sinh viên, họ tên và chọn lớp.' });
        if ([TEST_CODE, TEACHER_CODE, 'KHACH'].includes(code)) { noteFail(ip); return res.status(400).json({ error: 'Mã sinh viên này không dùng được.' }); }
        let fullName = name;
        if (await rosterOn()) {
          const row = await rosterByCode.get(code);
          if (!row || norm(row.class_name) !== norm(cls)) {
            noteFail(ip);
            return res.status(403).json({ error: 'Mã sinh viên hoặc lớp không có trong danh sách của giảng viên. Kiểm tra lại, hoặc liên hệ giảng viên.' });
          }
          fullName = row.full_name || name;
        }
        who = { code, name: fullName, cls, kind: 'student' };
      }
      const id = randomUUID();
      if (who.kind === 'student' && userRef(req)) await carryAccountQuy(userRef(req), who.code);
      await insSess.run({ id, code: who.code, name: who.name, cls: who.cls, kind: who.kind, ref: userRef(req), t: now() });
      await insAct.run(id, who.code, 'login', JSON.stringify({ kind: who.kind }), now());
      res.json({ sessionId: id, identity: { code: who.code, name: who.name, className: who.cls, kind: who.kind },
        open: await openMissions({ kind: who.kind, class_name: who.cls }) });
    } catch (e) { console.error('[tt] enroll:', e.message); res.status(500).json({ error: 'Không đăng nhập được, thử lại sau.' }); }
  });

  // Kiểm tra phiên còn hiệu lực (trang gọi khi mở lại).
  r.get('/api/tt/me', async (req, res) => {
    try {
      const s = await getSess.get(String(req.query.sessionId || ''));
      if (!s || now() - Number(s.created_at) > SESSION_MS) return res.status(401).json({ error: 'Phiên đã hết hạn.' });
      // 08/12/2026: phiên gắn với tài khoản Tizia đã tạo ra nó. Người khác đăng nhập Tizia trên cùng máy thì không dùng lại phiên cũ
      // (trang tự vào lại bằng tài khoản mới) — vì nút "Đổi người dùng" nay chỉ còn cho giảng viên.
      const me = userRef(req);
      if (s.user_ref && me && s.user_ref !== me) return res.status(401).json({ error: 'Phiên thuộc tài khoản khác.' });
      // phiên cũ chưa khai mã SV → đăng nhập lại để khai
      if (s.kind === 'account' && await rosterOn()) return res.status(401).json({ error: 'Cần nhập mã sinh viên.' });
      res.json({ identity: { code: s.student_code, name: s.full_name, className: s.class_name, kind: s.kind }, open: await openMissions(s) });
    } catch { res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });

  // Ghi nhật ký theo lô. Định danh lấy từ phiên máy chủ, không từ body.
  r.post('/api/tt/log', J, async (req, res) => {
    try {
      const b = req.body || {};
      const s = await getSess.get(String(b.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ.' });
      const evs = Array.isArray(b.events) ? b.events.slice(0, 60) : [];
      for (const e of evs) {
        const kind = clean(e?.kind, 40); if (!kind) continue;
        let detail = null; try { detail = e.detail == null ? null : JSON.stringify(e.detail).slice(0, 2000); } catch {}
        const t = Math.min(now(), Math.max(now() - 24 * 3600000, Number(e.t) || now()));
        await insAct.run(s.id, s.student_code, kind, detail, t);
      }
      await touchSess.run(now(), s.id);
      res.json({ ok: true, n: evs.length });
    } catch (e) { console.error('[tt] log:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });

  // 08/12/2026: Quỹ nhà thuốc (public/js/tu-thuoc/quy.js). Định danh lấy từ phiên máy chủ; trang là nơi tính thưởng
  // (mô phỏng chạy ở trình duyệt), máy chủ chỉ lưu để đổi máy không mất. Giữ bản có earned lớn hơn để tab cũ không ghi đè bản mới.
  const getQuy = db.prepare(`SELECT data, earned FROM tt_quy WHERE student_code = ?`);
  const putQuy = db.prepare(`INSERT INTO tt_quy (student_code, data, earned, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (student_code) DO UPDATE SET data = excluded.data, earned = excluded.earned, updated_at = excluded.updated_at`);
  // Mọi giảng viên quản lý cùng mã GV_QL → quỹ tách theo tài khoản Tizia của từng người.
  const quyKey = (s) => (s.kind === 'teacher' && s.user_ref ? `${TEACHER_CODE}:${String(s.user_ref).slice(0, 60)}` : s.student_code);
  r.get('/api/tt/quy', async (req, res) => {
    try {
      const s = await getSess.get(String(req.query.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ.' });
      const row = await getQuy.get(quyKey(s));
      res.json({ data: row ? safeJson(row.data) : null });
    } catch (e) { console.error('[tt] quy get:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  r.post('/api/tt/quy', J, async (req, res) => {
    try {
      const b = req.body || {};
      const s = await getSess.get(String(b.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ.' });
      if (s.kind === 'student_view') return res.json({ ok: true, skipped: true });   // giảng viên xem thử dưới dạng SV: không ghi
      const d = b.data && typeof b.data === 'object' ? b.data : null;
      const txt = d ? JSON.stringify(d) : '';
      if (!d || txt.length > 200000) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
      const earned = Math.max(0, Math.min(1e12, Math.round(Number(d.earned) || 0)));
      const cur = await getQuy.get(quyKey(s));
      if (cur && Number(cur.earned) > earned) return res.json({ ok: false, newer: safeJson(cur.data) });
      await putQuy.run(quyKey(s), txt, earned, now());
      res.json({ ok: true });
    } catch (e) { console.error('[tt] quy put:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });

  // ---------------- khu quản lý (giảng viên) ----------------
  // Tải danh sách lớp: { rows:[{code,name,cls}] } hoặc { csv:"…" }. mode: 'replace' (mặc định) | 'append'.
  r.post('/api/tt/manage/roster', requireManager, J, async (req, res) => {
    try {
      const b = req.body || {};
      const list = Array.isArray(b.rows)
        ? b.rows.map((x) => ({ code: clean(x.code, 40).toUpperCase().replace(/\s+/g, ''), name: clean(x.name, 120), cls: clean(x.cls, 60) })).filter((x) => x.code && x.cls)
        : rowsToRoster(parseCsv(b.csv));
      if (!list.length) return res.status(400).json({ error: 'Không đọc được dòng nào. File cần có 3 cột: mã sinh viên, họ tên, lớp.' });
      if (list.length > 5000) return res.status(400).json({ error: 'Tối đa 5000 sinh viên mỗi lần tải.' });
      if (b.mode !== 'append') await db.prepare(`DELETE FROM tt_roster`).run();
      const ins = db.prepare(`INSERT INTO tt_roster (student_code, full_name, class_name, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (student_code) DO UPDATE SET full_name = EXCLUDED.full_name, class_name = EXCLUDED.class_name, uploaded_by = EXCLUDED.uploaded_by`);
      for (const x of list) await ins.run(x.code, x.name, x.cls, userRef(req), now());
      const n = Number((await rosterCount.get())?.n || 0);
      res.json({ ok: true, imported: list.length, total: n });
    } catch (e) { console.error('[tt] roster:', e.message); res.status(500).json({ error: 'Không lưu được danh sách.' }); }
  });
  r.get('/api/tt/manage/roster', requireManager, async (_req, res) => {
    const rows = await db.prepare(`SELECT student_code code, full_name name, class_name cls FROM tt_roster ORDER BY class_name, student_code`).all();
    res.json({ rows });
  });
  r.delete('/api/tt/manage/roster', requireManager, async (_req, res) => {
    await db.prepare(`DELETE FROM tt_roster`).run();
    res.json({ ok: true });
  });

  // Giảng viên xem trang Nhà thuốc "với tư cách" một sinh viên (để hỗ trợ/kiểm tra những gì sinh viên đó thấy).
  // Phiên loại 'student_view': thấy đúng như sinh viên (tên, lớp → nhiệm vụ mở theo lớp, cửa vẫn khoá) nhưng nhật ký ghi dưới mã GV_QL của
  // giảng viên, KHÔNG ghi vào mã của sinh viên → không làm sai số liệu phân tích của sinh viên đó.
  // 28/12/2026 (thầy Lâm): cô quản lý tự thêm, gỡ đồng giảng viên bằng email. Gỡ chỉ đánh dấu removed_at, không xoá dòng.
  r.get('/api/tt/manage/co-teachers', requireManager, async (req, res) => {
    try {
      const rows = await db.prepare(`SELECT id, email, full_name, added_by, created_at t FROM tt_dong_giang_vien WHERE removed_at IS NULL ORDER BY created_at DESC`).all();
      const daVao = rows.length ? new Set((await db.prepare(`SELECT email FROM oauth_identities WHERE provider = 'google' AND email IS NOT NULL`).all()).map((x) => emailKey(x.email))) : new Set();
      res.set('Cache-Control', 'no-store').json({ canEdit: await isChief(req), rows: rows.map((x) => ({ id: Number(x.id), email: x.email, name: x.full_name || '', by: x.added_by || '', t: Number(x.t), joined: daVao.has(emailKey(x.email)) })) });
    } catch (e) { console.error('[tt] co-teachers:', e.message); res.status(500).json({ error: 'Chưa tải được danh sách đồng giảng viên.' }); }
  });
  r.post('/api/tt/manage/co-teachers', requireChief, J, async (req, res) => {
    try {
      const email = cleanEmail(req.body?.email), key = emailKey(email), name = clean(req.body?.name, 80);
      if (!email) return res.status(400).json({ error: 'Email chưa đúng. Ví dụ: ten@gmail.com' });
      if (MANAGER_EMAILS.some((e) => emailKey(e) === key)) return res.status(409).json({ error: 'Email này đã là giảng viên quản lý chính.' });
      const cu = await db.prepare(`SELECT removed_at FROM tt_dong_giang_vien WHERE email_key = ?`).get(key);
      if (cu && cu.removed_at == null) return res.status(409).json({ error: 'Email này đã có trong danh sách.' });
      if (Number((await db.prepare(`SELECT COUNT(*) n FROM tt_dong_giang_vien WHERE removed_at IS NULL`).get())?.n || 0) >= 50) return res.status(400).json({ error: 'Danh sách đã đủ 50 người. Gỡ bớt trước khi thêm.' });
      await db.prepare(`INSERT INTO tt_dong_giang_vien (email_key, email, full_name, added_by, created_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (email_key) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, added_by = EXCLUDED.added_by, created_at = EXCLUDED.created_at, removed_at = NULL, removed_by = NULL`)
        .run(key, email, name || null, userRef(req), now());
      res.json({ ok: true, email });
    } catch (e) { console.error('[tt] co-teacher add:', e.message); res.status(500).json({ error: 'Chưa thêm được, thử lại sau.' }); }
  });
  r.delete('/api/tt/manage/co-teachers/:id', requireChief, async (req, res) => {
    try {
      const id = Number(req.params.id); if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Không tìm thấy người này.' });
      await db.prepare(`UPDATE tt_dong_giang_vien SET removed_at = ?, removed_by = ? WHERE id = ? AND removed_at IS NULL`).run(now(), userRef(req), id);
      res.json({ ok: true });
    } catch (e) { console.error('[tt] co-teacher remove:', e.message); res.status(500).json({ error: 'Chưa gỡ được, thử lại sau.' }); }
  });
  r.post('/api/tt/manage/impersonate', requireManager, J, async (req, res) => {
    try {
      const code = clean(req.body?.code, 40).toUpperCase().replace(/\s+/g, '');
      if (!code || [TEST_CODE, TEACHER_CODE].includes(code)) return res.status(400).json({ error: 'Chọn một sinh viên cụ thể.' });
      let st = await rosterByCode.get(code);
      if (st) st = { name: st.full_name, cls: st.class_name };
      else {
        const old = await db.prepare(`SELECT full_name name, class_name cls FROM tt_session WHERE student_code = ? AND kind = 'student' ORDER BY created_at DESC LIMIT 1`).get(code);
        if (old) st = old;
      }
      if (!st) return res.status(404).json({ error: 'Không tìm thấy sinh viên này trong danh sách lớp hay trong lịch sử đăng nhập.' });
      const id = randomUUID();
      const name = clean(st.name, 120) || code, cls = clean(st.cls, 60);
      await insSess.run({ id, code: TEACHER_CODE, name, cls, kind: 'student_view', ref: userRef(req), t: now() });
      await insAct.run(id, TEACHER_CODE, 'login', JSON.stringify({ kind: 'student_view', as: code }), now());
      res.json({ sessionId: id, identity: { code: TEACHER_CODE, name, className: cls, kind: 'student_view', viewAs: code },
        open: await openMissions({ kind: 'student_view', class_name: cls }) });
    } catch (e) { console.error('[tt] impersonate:', e.message); res.status(500).json({ error: 'Không đăng nhập với tư cách sinh viên được.' }); }
  });

  // Bảng phân tích: mỗi người học 1 dòng. Thời gian hoạt động = tổng các khoảng cách giữa 2 thao tác liên tiếp < 5 phút.
  r.get('/api/tt/manage/summary', requireManager, async (_req, res) => {
    try {
      const acts = await db.prepare(`SELECT a.student_code code, a.kind, a.created_at t, a.session_id sid,
          CASE WHEN a.kind IN ('mission_done','mission_result','mission_step') THEN a.detail END detail
        FROM tt_activity a ORDER BY a.student_code, a.created_at, a.id`).all();
      // thao tác ghi dưới tài khoản Tizia (TK_…) gộp vào mã SV mà tài khoản đó đã khai
      const links = await db.prepare(`SELECT a.student_code acc, s.student_code code, MAX(s.created_at) t FROM tt_session a
        JOIN tt_session s ON s.user_ref = a.user_ref AND s.kind = 'student' WHERE a.kind = 'account' GROUP BY a.student_code, s.student_code ORDER BY t`).all();
      if (links.length) {
        const to = new Map(links.map((x) => [x.acc, x.code]));
        for (const a of acts) a.code = to.get(a.code) || a.code;
        acts.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : Number(a.t) - Number(b.t)));
      }
      const sess = await db.prepare(`SELECT student_code code, full_name name, class_name cls, kind FROM tt_session WHERE kind <> 'student_view' ORDER BY created_at DESC`).all();
      const info = new Map(); for (const s of sess) if (!info.has(s.code)) info.set(s.code, s);
      const by = new Map();
      for (const a of acts) {
        let u = by.get(a.code);
        if (!u) { u = { code: a.code, sessions: new Set(), events: 0, activeMs: 0, first: Number(a.t), last: Number(a.t), missionsDone: 0, errors: 0, tutorQuestions: 0, posOpens: 0, done: {}, results: {}, repeat: false }; by.set(a.code, u); }
        const t = Number(a.t);
        if (u.events && t - u.last < 300000) u.activeMs += t - u.last;
        u.last = t; u.events++; u.sessions.add(a.sid);
        if (a.kind === 'mission_step') u.repeat = repeatOrder(u.repeat, safeJson(a.detail));
        else if (a.kind === 'mission_done') {
          u.missionsDone++;
          const m = Number(safeJson(a.detail)?.m) || 0; if (m && !(m === 1 && u.repeat)) u.done[m] = (u.done[m] || 0) + 1;
        } else if (a.kind === 'mission_result') {
          const d = safeJson(a.detail) || {}; const m = Number(d.m) || 0;
          if (m && !(m === 1 && u.repeat)) (u.results[m] = u.results[m] || []).push({ hintsOff: !!d.hintsOff, errors: Number(d.errors) || 0, asks: Number(d.asks) || 0, tier: Number(d.tier) || 0 });
        }
        else if (a.kind === 'error') u.errors++;
        else if (a.kind === 'tutor_ask') u.tutorQuestions++;
        else if (a.kind === 'pos_open') u.posOpens++;
      }
      const students = [...by.values()].map(({ done, results, repeat, ...u }) => ({ ...u, sessions: u.sessions.size, name: info.get(u.code)?.name || '', cls: info.get(u.code)?.cls || '', kind: info.get(u.code)?.kind || '',
          tiers: Object.fromEntries([1, 2, 3, 4, 5].map((m) => [m, gradeMission(results[m] || [], done[m] || 0)])) }))
        .sort((a, b) => String(a.cls).localeCompare(String(b.cls)) || String(a.code).localeCompare(String(b.code)));
      // Quỹ nhà thuốc: tổng tiền đã kiếm, bậc, số tủ, số thẻ đã thuộc
      const quy = new Map((await db.prepare(`SELECT student_code code, data, earned FROM tt_quy`).all()).map((q) => [q.code, q]));
      for (const st of students) {
        const q = quy.get(st.code); const d = q ? safeJson(q.data) || {} : null;
        st.quy = d ? { earned: Number(q.earned) || 0, rank: clean(d.rankName, 60), cabs: (Number(d.cabs?.rx) || 0) + (Number(d.cabs?.otc) || 0), cards: Object.keys(d.cards || {}).length } : null;
      }
      // 10/12/2026: người đã đăng nhập Tizia vào thẳng nên không khai lớp. Tài khoản nào có họ tên trùng khớp DUY NHẤT một
      // sinh viên trong danh sách thì xếp vào lớp đó (đánh dấu matched để giảng viên biết là ghép theo tên).
      const roster = await db.prepare(`SELECT student_code code, full_name name, class_name cls FROM tt_roster ORDER BY class_name, student_code`).all();
      const byName = new Map(); for (const x of roster) { const k = nameKey(x.name); if (k) byName.set(k, byName.has(k) ? null : x); }
      const seen = new Set();
      for (const st of students) {
        if (st.kind === 'student') seen.add(st.code);
        if (st.kind !== 'account') continue;
        const m = byName.get(nameKey(st.name));
        if (m) { st.cls = m.cls; st.matched = m.code; seen.add(m.code); }
      }
      const absent = roster.filter((x) => !seen.has(x.code));
      res.json({ students, absent, rosterN: roster.length, tierRule: TIER_RULE });
    } catch (e) { console.error('[tt] summary:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  // Dòng thời gian của 1 người học
  r.get('/api/tt/manage/activity', requireManager, async (req, res) => {
    const code = clean(req.query.code, 40).toUpperCase();
    const rows = await db.prepare(`SELECT session_id sid, kind, detail, created_at t FROM tt_activity WHERE student_code = ?
      OR student_code IN (SELECT a.student_code FROM tt_session a JOIN tt_session s ON s.user_ref = a.user_ref AND s.kind = 'student' WHERE a.kind = 'account' AND s.student_code = ?)
      ORDER BY created_at DESC LIMIT 1000`).all(code, code);
    res.json({ rows });
  });
  // Mở / khoá nhiệm vụ 3–5 theo lớp. cls = '*' áp cho mọi lớp.
  r.get('/api/tt/manage/unlocks', requireManager, async (_req, res) => {
    try {
      const rows = await db.prepare(`SELECT class_name cls, mission FROM tt_unlock ORDER BY class_name, mission`).all();
      const classes = (await db.prepare(`SELECT class_name c FROM tt_roster GROUP BY class_name
        UNION SELECT class_name c FROM tt_session WHERE kind = 'student' AND class_name IS NOT NULL GROUP BY class_name ORDER BY c`).all()).map((x) => x.c);
      res.json({ missions: GATED, classes, rows });
    } catch (e) { console.error('[tt] unlocks:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  r.post('/api/tt/manage/unlock', requireManager, J, async (req, res) => {
    try {
      const b = req.body || {}; const cls = b.cls === '*' ? '*' : clean(b.cls, 60); const m = Number(b.mission);
      if (!cls || !GATED.includes(m)) return res.status(400).json({ error: 'Thiếu lớp hoặc nhiệm vụ không hợp lệ.' });
      if (b.on) await db.prepare(`INSERT INTO tt_unlock (class_name, mission, unlocked_by, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT (class_name, mission) DO NOTHING`).run(cls, m, userRef(req), now());
      else await db.prepare(`DELETE FROM tt_unlock WHERE class_name = ? AND mission = ?`).run(cls, m);
      res.json({ ok: true });
    } catch (e) { console.error('[tt] unlock:', e.message); res.status(500).json({ error: 'Không lưu được.' }); }
  });
  r.get('/api/tt/manage/export.csv', requireManager, async (_req, res) => {
    const rows = await db.prepare(`SELECT a.created_at t, a.student_code code, s.full_name name, s.class_name cls, a.kind, a.detail
      FROM tt_activity a LEFT JOIN tt_session s ON s.id = a.session_id ORDER BY a.created_at`).all();
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const out = ['Thời điểm,Mã SV,Họ tên,Lớp,Thao tác,Chi tiết', ...rows.map((x) => [new Date(Number(x.t)).toISOString(), x.code, x.name, x.cls, x.kind, x.detail].map(q).join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nhat-ky-thao-tac.csv"');
    res.send('﻿' + out.join('\n'));
  });
  // ---------------- 08/12/2026 (thầy Lâm): góp ý của học viên về mô phỏng nhà thuốc ----------------
  // Học viên gửi từ trang luyện tập (định danh lấy từ phiên máy chủ); giảng viên xem + thống kê ở /tt-quan-ly.
  const FB_CATS = { loi: 'Báo lỗi / sai nội dung', kho: 'Khó hiểu, khó thao tác', y: 'Đề xuất cải tiến', khac: 'Khác' };
  const FB_STATUS = { new: 'Mới', seen: 'Đã xem', fixed: 'Đã sửa', skip: 'Không xử lý' };
  r.post('/api/tt/feedback', J, async (req, res) => {
    try {
      const b = req.body || {};
      const s = await getSess.get(String(b.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ — tải lại trang rồi gửi lại.' });
      const msg = String(b.message ?? '').replace(/\r\n/g, '\n').trim().slice(0, 2000);
      if (msg.length < 5) return res.status(400).json({ error: 'Viết nội dung góp ý (ít nhất vài chữ).' });
      const cat = FB_CATS[b.category] ? b.category : 'khac';
      const m = Number(b.mission); const mission = Number.isInteger(m) && m >= 1 && m <= 5 ? m : 0;
      const n = Number((await db.prepare(`SELECT COUNT(*) n FROM tt_feedback WHERE student_code = ? AND created_at > ?`).get(s.student_code, now() - 86400000))?.n || 0);
      if (n >= 30) return res.status(429).json({ error: 'Hôm nay bạn đã gửi nhiều góp ý, mai gửi tiếp nhé.' });
      let ctx = null; try { ctx = b.context && typeof b.context === 'object' ? JSON.stringify(b.context).slice(0, 2000) : null; } catch {}
      const ins = await db.prepare(`INSERT INTO tt_feedback (session_id, student_code, full_name, class_name, kind, category, mission, message, context, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?) RETURNING id`).get(s.id, s.student_code, s.full_name, s.class_name, s.kind, cat, mission, msg, ctx, now(), now());
      await insAct.run(s.id, s.student_code, 'feedback', JSON.stringify({ category: cat, mission }), now());
      res.json({ ok: true, id: ins ? Number(ins.id) : null });
    } catch (e) { console.error('[tt] feedback:', e.message); res.status(500).json({ error: 'Chưa gửi được, thử lại sau.' }); }
  });
  // 27/12/2026 (thầy Lâm): người góp ý phải nhận được trạng thái và lời trả lời. Chỉ trả góp ý của đúng mã học viên trong phiên;
  // ghi chú riêng của giảng viên (teacher_note) KHÔNG gửi ra đây.
  const FB_SHOW = { new: 'Đã nhận', seen: 'Đã xem', fixed: 'Đã sửa', skip: 'Chưa xử lý được' };
  r.get('/api/tt/feedback/mine', async (req, res) => {
    try {
      const s = await getSess.get(String(req.query.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ.' });
      const rows = await db.prepare(`SELECT id, message, status, reply, reply_at, seen_at, created_at t FROM tt_feedback WHERE student_code = ? ORDER BY created_at DESC LIMIT 20`).all(s.student_code);
      res.set('Cache-Control', 'no-store').json({ rows: rows.map((x) => ({ id: Number(x.id), message: x.message, status: x.status, label: FB_SHOW[x.status] || 'Đã nhận', reply: x.reply || '', t: Number(x.t),
        moi: Number(x.reply_at || 0) > Number(x.seen_at || 0) })) });
    } catch (e) { console.error('[tt] feedback mine:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  r.post('/api/tt/feedback/seen', J, async (req, res) => {
    try {
      const s = await getSess.get(String(req.body?.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ.' });
      await db.prepare(`UPDATE tt_feedback SET seen_at = ? WHERE student_code = ? AND reply_at IS NOT NULL`).run(now(), s.student_code);
      res.json({ ok: true });
    } catch (e) { console.error('[tt] feedback seen:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  // Ảnh đính kèm góp ý: client gửi từng ảnh (JPEG đã nén, data URL ≤ ~56KB) sau khi tạo góp ý; chỉ chủ góp ý được thêm, tối đa 3 ảnh.
  const FB_IMG_MAX = 3, FB_IMG_LEN = 60000;
  r.post('/api/tt/feedback/:id/image', J, async (req, res) => {
    try {
      const b = req.body || {};
      const s = await getSess.get(String(b.sessionId || ''));
      if (!s) return res.status(401).json({ error: 'Phiên không hợp lệ — tải lại trang rồi gửi lại.' });
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Góp ý không hợp lệ.' });
      const fb = await db.prepare(`SELECT id, student_code, created_at FROM tt_feedback WHERE id = ?`).get(id);
      if (!fb || fb.student_code !== s.student_code) return res.status(404).json({ error: 'Không tìm thấy góp ý của bạn.' });
      if (now() - Number(fb.created_at) > 15 * 60000) return res.status(400).json({ error: 'Đã quá thời gian đính kèm ảnh cho góp ý này.' });
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ''));
      if (!m || m[1].length > FB_IMG_LEN) return res.status(400).json({ error: 'Ảnh không hợp lệ hoặc quá lớn.' });
      const buf = Buffer.from(m[1], 'base64');
      if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) return res.status(400).json({ error: 'Ảnh phải là JPEG.' });
      const n = Number((await db.prepare(`SELECT COUNT(*) n FROM tt_feedback_img WHERE feedback_id = ?`).get(id))?.n || 0);
      if (n >= FB_IMG_MAX) return res.status(400).json({ error: `Mỗi góp ý đính kèm tối đa ${FB_IMG_MAX} ảnh.` });
      const row = await db.prepare(`INSERT INTO tt_feedback_img (feedback_id, student_code, data, created_at) VALUES (?, ?, ?, ?) RETURNING id`).get(id, s.student_code, m[1], now());
      res.json({ ok: true, id: row ? Number(row.id) : null });
    } catch (e) { console.error('[tt] feedback img:', e.message); res.status(500).json({ error: 'Chưa gửi được ảnh, thử lại sau.' }); }
  });
  r.get('/api/tt/manage/feedback/image/:imgId', requireManager, async (req, res) => {
    try {
      const row = await db.prepare(`SELECT data FROM tt_feedback_img WHERE id = ?`).get(Number(req.params.imgId) || 0);
      if (!row) return res.status(404).end();
      res.set({ 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400', 'Content-Security-Policy': "default-src 'none'" });
      res.send(Buffer.from(row.data, 'base64'));
    } catch (e) { console.error('[tt] feedback img get:', e.message); res.status(500).end(); }
  });
  r.get('/api/tt/manage/feedback', requireManager, async (_req, res) => {
    try {
      const rows = (await db.prepare(`SELECT id, student_code code, full_name name, class_name cls, kind, category, mission, message, context, status, teacher_note note, reply, created_at t
        FROM tt_feedback ORDER BY created_at DESC LIMIT 2000`).all()).map((x) => ({ ...x, id: Number(x.id), mission: Number(x.mission) || 0, t: Number(x.t), context: safeJson(x.context) }));
      const imgs = {};
      for (const i of await db.prepare(`SELECT id, feedback_id FROM tt_feedback_img ORDER BY id`).all()) (imgs[Number(i.feedback_id)] ||= []).push(Number(i.id));
      rows.forEach((x) => { x.imgs = imgs[x.id] || []; });
      res.json({ rows, cats: FB_CATS, statuses: FB_STATUS });
    } catch (e) { console.error('[tt] feedback list:', e.message); res.status(500).json({ error: 'Lỗi máy chủ.' }); }
  });
  r.post('/api/tt/manage/feedback/:id', requireManager, J, async (req, res) => {
    try {
      const id = Number(req.params.id); const b = req.body || {};
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Mã góp ý không hợp lệ.' });
      const cur = await db.prepare(`SELECT id FROM tt_feedback WHERE id = ?`).get(id);
      if (!cur) return res.status(404).json({ error: 'Không thấy góp ý này.' });
      // mỗi lệnh chỉ ghi đúng trường được gửi — 2 yêu cầu (trạng thái + ghi chú) đến cùng lúc không đè nhau
      if (FB_STATUS[b.status]) await db.prepare(`UPDATE tt_feedback SET status = ?, updated_at = ?, reply_at = ? WHERE id = ?`).run(b.status, now(), now(), id);
      if (b.reply !== undefined) await db.prepare(`UPDATE tt_feedback SET reply = ?, updated_at = ?, reply_at = ? WHERE id = ?`).run(clean(b.reply, 1000), now(), now(), id);
      if (b.note !== undefined) await db.prepare(`UPDATE tt_feedback SET teacher_note = ?, updated_at = ? WHERE id = ?`).run(clean(b.note, 1000), now(), id);
      res.json({ ok: true });
    } catch (e) { console.error('[tt] feedback upd:', e.message); res.status(500).json({ error: 'Không lưu được.' }); }
  });
}
