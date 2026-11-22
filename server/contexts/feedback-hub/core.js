// Phần LOGIC THUẦN của Feedback Hub (không đụng DB/Express) — tách riêng để test độc lập.
// Xem index.js cho bối cảnh, biến môi trường và các route.
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_TTL_SECONDS = 600;
const PROJECT_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;

/** Đọc cấu hình từ env. enabled=false khi thiếu/sai bất kỳ mục nào. */
export function hubConfig(env = process.env) {
  const url = String(env.FEEDBACK_HUB_URL || '').trim().replace(/\/+$/, '');
  const project = String(env.FEEDBACK_HUB_PROJECT || '').trim() || 'tizia';
  const secret = String(env.FEEDBACK_HUB_SECRET || '');
  const enabled = /^https?:\/\/[^\s]+$/.test(url) && PROJECT_RE.test(project) && secret.length >= 16;
  return { enabled, url, project, secret };
}

/** JWT HS256 theo đúng hợp đồng của hub (docs/INTEGRATION.md): prj, aud, exp, uid, name, role. */
export function signHubToken(cfg, user, nowSec = Math.floor(Date.now() / 1000), ttl = TOKEN_TTL_SECONDS) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = enc({ alg: 'HS256', typ: 'JWT' });
  const body = enc({
    prj: cfg.project,
    aud: 'feedback-hub',
    iat: nowSec,
    exp: nowSec + ttl,
    uid: String(user.id),
    name: String(user.display_name || user.username || 'Người dùng').slice(0, 120),
    role: String(user.role || 'student'),
  });
  const sig = createHmac('sha256', cfg.secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

/** Kiểm X-Hub-Signature = "sha256=" + HMAC-SHA256(thân thô, khoá ký). So sánh thời gian hằng số. */
export function verifyHubSignature(secret, rawBody, header) {
  if (!secret || !header) return false;
  const want = Buffer.from('sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex'));
  const got = Buffer.from(String(header));
  return got.length === want.length && timingSafeEqual(got, want);
}

const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

/** Sự kiện của hub → nội dung chuông. Trả null nếu không cần báo. */
export function notificationFor(ev) {
  const fb = ev?.feedback || {};
  const title = clip(fb.title, 80) || 'góp ý của bạn';
  if (ev?.event === 'feedback.reply') {
    const m = ev.message || {};
    if (m.role !== 'ai' && m.role !== 'admin') return null;
    return {
      title: `💬 Phản hồi về “${title}”`,
      body: clip(m.body, 300) || null,
    };
  }
  if (ev?.event === 'feedback.status') {
    const s = fb.status;
    if (s === 'done') return { title: `✓ “${title}” đã hoàn thành`, body: null };
    if (s === 'rejected') return { title: `“${title}” chưa thực hiện được`, body: clip(fb.adminNote, 300) || null };
    if (s === 'awaiting_user') return { title: `⏳ “${title}” cần bạn bổ sung`, body: clip(fb.adminNote, 300) || null };
  }
  return null;
}
