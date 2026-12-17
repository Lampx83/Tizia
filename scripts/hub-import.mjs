#!/usr/bin/env node
// ============================================================
// Nhập yêu cầu cũ (bảng requests + request_messages) vào Feedback Hub
// ============================================================
// Chạy TRONG container tizia để đọc được DB và thư mục tệp đính kèm:
//
//   thử khô (không gọi hub, không cần khoá — luôn nên chạy trước):
//     docker exec tizia node scripts/hub-import.mjs --dry-run
//
//   nhập thật (khoá operator do quản trị hub cấp; chỉ truyền qua env của lệnh này, đừng lưu vào file):
//     docker exec -e HUB_OPERATOR_KEY=fhk_o_… tizia node scripts/hub-import.mjs
//
// Địa chỉ hub lấy từ FEEDBACK_HUB_URL, mã dự án từ FEEDBACK_HUB_PROJECT (đã có trong .env); đổi bằng
// --hub <url> / --project <slug>. KHÔNG xoá/sửa gì ở bảng cũ: nó là bản sao lưu.
//
// An toàn chạy lại: hub giữ nguyên id cũ và bỏ qua góp ý đã có, tệp đã tải thì bỏ qua → chạy bao nhiêu lần
// cũng không nhân đôi. Nên chạy lại lần cuối ngay trước khi bật hub để bắt phần phát sinh giữa chừng.
//
// Ánh xạ (xem docs/MIGRATION.md của FeedbackHub):
//   type game/theory/lab/skill/other → kind function/content/function/function/other (type cũ giữ nguyên)
//   detail → body · student → reporterName · domain → pagePath "/?domain=<trường>" · votes → votes
//   request_messages: student→user, ai→ai, admin→admin, system→system; chưa có tin nào mà có admin_note thì
//   dựng 1 tin "Ban điều hành AI" từ admin_note (giống cách luồng trao đổi cũ vẫn hiển thị).
//   reporterId: users.id nếu tên hiển thị chỉ khớp ĐÚNG MỘT tài khoản, để người đó thấy lại yêu cầu của mình
//   trong widget. Tên trùng nhiều tài khoản / "Ẩn danh" → "legacy:<tên>": chỉ quản trị thấy, không ai bị
//   gán nhầm (bảng cũ lọc theo tên nên các tài khoản trùng tên từng thấy lẫn của nhau).
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { db } from '../server/db.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');

const { values: opt } = parseArgs({
  options: {
    'dry-run': { type: 'boolean' },
    hub: { type: 'string' },
    project: { type: 'string' },
    uploads: { type: 'string' },
    'no-uploads': { type: 'boolean' },
  },
});

const hub = String(opt.hub || process.env.FEEDBACK_HUB_URL || '').trim().replace(/\/+$/, '');
const project = String(opt.project || process.env.FEEDBACK_HUB_PROJECT || 'tizia').trim();
const key = String(process.env.HUB_OPERATOR_KEY || '').trim();
const uploadsRoot = path.resolve(opt.uploads || path.join(DATA_DIR, 'uploads', 'requests'));
const dry = !!opt['dry-run'] || !hub || !key;

const KIND = { game: 'function', theory: 'content', lab: 'function', skill: 'function', other: 'other', bug: 'bug', question: 'question' };
const STATUS_OK = new Set(['pending', 'reviewing', 'deploying', 'awaiting_user', 'done', 'rejected']);
const ROLE = { student: 'user', user: 'user', ai: 'ai', admin: 'admin', system: 'system' };
const iso = (ms) => new Date(Number(ms) || Date.now()).toISOString();
const cut = (s, n) => (s == null ? null : String(s).slice(0, n));
const parseAtts = (t) => { try { const a = JSON.parse(t || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };

// ── đọc dữ liệu cũ ──
const reqs = await db.prepare(`SELECT id, domain, type, title, detail, student, status, votes, admin_note, created_at, updated_at, attachments
                                 FROM requests ORDER BY id`).all();
const msgs = await db.prepare(`SELECT request_id, role, author_name, body, attachments, created_at
                                 FROM request_messages ORDER BY request_id, created_at, id`).all();
const users = await db.prepare(`SELECT id, display_name FROM users`).all();

const idsByName = new Map();
for (const u of users) {
  const k = String(u.display_name || '').trim();
  if (!idsByName.has(k)) idsByName.set(k, []);
  idsByName.get(k).push(String(u.id));
}
const msgsByReq = new Map();
for (const m of msgs) {
  if (!msgsByReq.has(Number(m.request_id))) msgsByReq.set(Number(m.request_id), []);
  msgsByReq.get(Number(m.request_id)).push(m);
}

const ambiguous = new Map(); // tên → số tài khoản
function reporterOf(student) {
  const name = String(student || '').trim();
  if (!name || name === 'Ẩn danh') return { id: 'legacy:anon', name: 'Ẩn danh' };
  const ids = idsByName.get(name) || [];
  if (ids.length === 1) return { id: ids[0], name };
  if (ids.length > 1) ambiguous.set(name, ids.length);
  return { id: `legacy:${name}`.slice(0, 200), name };
}

/** Tên tệp đính kèm trên hub: giữ tên gốc, trùng trong cùng 1 góp ý thì thêm -2, -3… (ổn định giữa các lần chạy). */
function collectAttachments(r, thread) {
  const seen = new Map();
  const out = [];
  const all = [...parseAtts(r.attachments), ...thread.flatMap((m) => parseAtts(m.attachments))];
  for (const a of all) {
    if (!a?.url) continue;
    const base = path.basename(String(a.name || a.url));
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    const ext = path.extname(base);
    const fileName = n === 1 ? base : `${base.slice(0, base.length - ext.length)}-${n}${ext}`;
    out.push({ fileName, mime: a.mime || 'application/octet-stream', url: String(a.url) });
  }
  return out;
}

function toItem(r) {
  const thread = msgsByReq.get(Number(r.id)) || [];
  const rep = reporterOf(r.student);
  const messages = thread.map((m) => ({
    role: ROLE[m.role] || 'system',
    kind: m.role === 'system' ? 'system' : 'chat',
    authorName: cut(m.author_name || (m.role === 'ai' ? 'Ban điều hành AI' : null), 120),
    body: cut(m.body, 20000) || '',
    createdAt: iso(m.created_at),
  })).filter((m) => m.body);
  if (!messages.length && r.admin_note) {
    messages.push({ role: 'ai', kind: 'chat', authorName: 'Ban điều hành AI', body: cut(r.admin_note, 20000), createdAt: iso(r.updated_at) });
  }
  return {
    id: String(r.id),
    kind: KIND[r.type] || 'other',
    type: cut(r.type, 40),
    title: cut(r.title, 200) || '(không tiêu đề)',
    body: cut(r.detail, 20000),
    status: STATUS_OK.has(r.status) ? r.status : 'pending',
    reporterId: rep.id,
    reporterName: cut(rep.name, 120),
    adminNote: cut(r.admin_note, 500),
    pagePath: r.domain ? cut(`/?domain=${r.domain}`, 200) : null,
    scope: 'page',
    source: 'import',
    votes: Number.isFinite(Number(r.votes)) ? Number(r.votes) : 1,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    messages,
  };
}

const items = reqs.map(toItem);
const attsById = new Map(reqs.map((r) => [String(r.id), collectAttachments(r, msgsByReq.get(Number(r.id)) || [])]));

// ── báo cáo thử khô ──
const count = (arr, f) => arr.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {});
const legacy = items.filter((i) => i.reporterId.startsWith('legacy:'));
const nAtt = [...attsById.values()].reduce((n, a) => n + a.length, 0);
const missingFiles = [...attsById.values()].flat().filter((a) => !fs.existsSync(path.join(uploadsRoot, a.url.replace(/^\/uploads\/requests\//, '')))).length;
console.log(`Đọc ${items.length} yêu cầu, ${items.reduce((n, i) => n + i.messages.length, 0)} tin nhắn, ${nAtt} tệp đính kèm (${missingFiles} tệp không còn trên đĩa).`);
console.log('Theo trạng thái:', JSON.stringify(count(items, (i) => i.status)));
console.log('Theo loại:', JSON.stringify(count(items, (i) => `${i.type}→${i.kind}`)));
console.log(`Gắn đúng tài khoản: ${items.length - legacy.length}; gắn "legacy:" (chỉ quản trị thấy): ${legacy.length}`);
if (ambiguous.size) console.log('  Tên trùng nhiều tài khoản:', JSON.stringify(Object.fromEntries(ambiguous)));
const openLegacy = legacy.filter((i) => ['pending', 'reviewing', 'awaiting_user'].includes(i.status) && i.reporterId !== 'legacy:anon');
if (openLegacy.length) console.log(`  ⚠ ${openLegacy.length} yêu cầu ĐANG MỞ mà không xác định được chủ: #${openLegacy.map((i) => i.id).join(', #')}`);
if (dry) {
  console.log(!hub || !key ? 'Thiếu địa chỉ hub hoặc HUB_OPERATOR_KEY → chỉ chạy thử khô.' : '--dry-run: không gọi hub.');
  if (items[0]) console.log('Mẫu:', JSON.stringify({ ...items[0], messages: items[0].messages.length }));
  process.exit(0);
}

// ── nhập thật ──
async function api(method, p, body, isForm) {
  const res = await fetch(`${hub}${p}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${p} → ${res.status} ${data.error ?? ''}`);
  return data;
}
const q = `project=${encodeURIComponent(project)}`;

let created = 0, skipped = 0;
for (let i = 0; i < items.length; i += 50) {
  const r = await api('POST', `/api/v1/machine/import?${q}`, { items: items.slice(i, i + 50) });
  created += r.created; skipped += r.skipped;
  console.log(`  lô ${i / 50 + 1}: +${r.created}, đã có ${r.skipped}`);
}
console.log(`Nhập xong: tạo ${created}, đã có sẵn ${skipped}.`);

if (!opt['no-uploads']) {
  let up = 0, have = 0, miss = 0;
  for (const [id, atts] of attsById) {
    if (!atts.length) continue;
    const exist = new Set(((await api('GET', `/api/v1/machine/feedback/${encodeURIComponent(id)}?${q}`)).feedback?.attachments || []).map((a) => a.fileName));
    for (const a of atts) {
      if (exist.has(a.fileName)) { have++; continue; }
      const file = path.resolve(uploadsRoot, a.url.replace(/^\/uploads\/requests\//, ''));
      if (!file.startsWith(uploadsRoot + path.sep) || !fs.existsSync(file)) { miss++; continue; }
      const form = new FormData();
      form.append('file', new Blob([fs.readFileSync(file)], { type: a.mime }), a.fileName);
      try { await api('POST', `/api/v1/machine/feedback/${encodeURIComponent(id)}/attachments?${q}`, form, true); up++; }
      catch (e) { miss++; console.warn(`  #${id}: lỗi tải ${a.fileName}: ${e.message}`); }
    }
  }
  console.log(`Tệp đính kèm: tải ${up}, đã có ${have}, thiếu/lỗi ${miss}.`);
}
process.exit(0);
