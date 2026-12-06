// ============================================================
// Feedback Hub — hộp góp ý dùng chung, thay "Ban điều hành AI" tự dựng
// ============================================================
// Hub (repo Lampx83/FeedbackHub) giữ góp ý + hội thoại + việc AI nhận làm. Tizia chỉ còn 3 việc:
//   1. GET  /api/feedback-config        — widget có bật không, hub ở đâu (công khai, không lộ khoá)
//   2. GET  /api/feedback-token         — ký token HS256 (10 phút) từ PHIÊN đăng nhập để widget nói chuyện với hub
//   3. POST /api/webhooks/feedback-hub  — hub báo "có phản hồi / đổi trạng thái" → tạo thông báo (chuông) cho người gửi
//
// BẬT/TẮT bằng biến môi trường — thiếu URL hoặc khoá thì TẮT HẲN và Tizia chạy hộp góp ý cũ y như trước:
//   FEEDBACK_HUB_URL      địa chỉ hub, kèm tiền tố nếu có (vd https://fit.neu.edu.vn/feedbackhub)
//   FEEDBACK_HUB_PROJECT  mã dự án trên hub (mặc định "tizia")
//   FEEDBACK_HUB_SECRET   khoá ký của dự án (hub → Dự án → Khoá & nhúng). CHỈ để ở .env của máy chủ:
//                         repo này công khai, tuyệt đối không commit khoá.
// Quay lại hộp góp ý cũ khi có sự cố: bỏ FEEDBACK_HUB_SECRET rồi restart (bảng requests cũ còn nguyên).
//
// Danh tính: uid = users.id (chuỗi), name = display_name, role = users.role. KHÔNG gửi email (hub không cần).
// Hub tự chặn người không phải quản trị xem góp ý của người khác (adminRoles = ["admin"]) — cùng mô hình
// riêng tư của bảng requests cũ.
// ============================================================

import express from 'express';
import { hubConfig, signHubToken, verifyHubSignature, notificationFor } from './core.js';

export { hubConfig, signHubToken, verifyHubSignature, notificationFor };

// Một lần xử lý có tin nhắn thì hub bắn CẢ status lẫn reply (thứ tự đến không đảm bảo).
// Reply đã mang nội dung nên status đi sau/đi trước trong vài giây thì bỏ, tránh báo đôi.
const recentReply = new Map(); // feedbackId → epoch ms
const STATUS_GRACE_MS = 3000;
const REPLY_WINDOW_MS = 3000; // hub bắn status + reply cách nhau vài ms; khung rộng hơn sẽ nuốt nhầm lần đóng góp ý kế tiếp

function noteReply(id) {
  const now = Date.now();
  recentReply.set(String(id), now);
  for (const [k, t] of recentReply) if (now - t > 60_000) recentReply.delete(k);
}

// db.js nạp LƯỜI: import module này không mở kết nối Postgres (test độc lập được); deps tiêm vào khi test.
async function defaultDeps() {
  const d = await import('../../db.js');
  return { getUserById: d.getUserById, createNotification: d.createNotification };
}

async function notifyOwner(ev, note, deps) {
  const { getUserById, createNotification } = deps || (await defaultDeps());
  const uid = String(ev?.feedback?.reporterId || '');
  // Góp ý nhập từ hệ cũ mà không xác định được chủ (tên trùng) mang reporterId "legacy:…" → không có ai để báo.
  if (!/^\d+$/.test(uid)) return { ok: true, skipped: 'no_user' };
  const user = await getUserById(uid);
  if (!user) return { ok: true, skipped: 'user_gone' };
  const fid = String(ev.feedback.id || '');
  await createNotification({
    user_display_name: user.display_name,
    request_id: /^\d+$/.test(fid) ? Number(fid) : null,
    kind: 'reply',
    title: note.title,
    body: note.body,
    url: '#feedback', // bấm chuông → widget mở ngăn góp ý (xem web-next/components/FeedbackSwitch.tsx)
  });
  return { ok: true, notified: true };
}

/** Webhook: PHẢI mount trước express.json (cần byte gốc để kiểm chữ ký). */
export function attachFeedbackHubWebhook(app, env = process.env, deps = null) {
  app.post(
    '/api/webhooks/feedback-hub',
    express.raw({ type: () => true, limit: '256kb' }),
    async (req, res) => {
      const cfg = hubConfig(env);
      // Tắt hẳn thì giả như route không tồn tại.
      if (!cfg.enabled) return res.status(404).json({ error: 'not_found' });
      const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!verifyHubSignature(cfg.secret, raw, req.get('X-Hub-Signature'))) {
        console.warn(`[feedback-hub] webhook sai chữ ký từ ${req.ip}`);
        return res.status(401).json({ error: 'bad_signature' });
      }
      let ev;
      try { ev = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).json({ error: 'bad_json' }); }
      if (ev?.project !== cfg.project) return res.status(400).json({ error: 'wrong_project' });

      const note = notificationFor(ev);
      if (!note) return res.json({ ok: true, skipped: 'no_notification' });
      const fid = ev?.feedback?.id;
      try {
        if (ev.event === 'feedback.reply') {
          noteReply(fid);
          return res.json(await notifyOwner(ev, note, deps));
        }
        // feedback.status: đợi một chút xem reply có tới cùng lúc không.
        const at = Date.now();
        setTimeout(() => {
          const t = recentReply.get(String(fid)) || 0;
          if (t >= at - REPLY_WINDOW_MS) return;
          notifyOwner(ev, note, deps).catch((e) => console.warn('[feedback-hub] notify status lỗi:', e?.message || e));
        }, STATUS_GRACE_MS);
        return res.json({ ok: true, deferred: true });
      } catch (e) {
        console.warn('[feedback-hub] webhook lỗi:', e?.message || e);
        return res.status(500).json({ error: 'internal' });
      }
    },
  );
}

/** Config công khai + endpoint token (đăng nhập). Mount trên router /api như các context khác. */
export function attachFeedbackHub(r, { requireAuth }, env = process.env) {
  const cfg0 = hubConfig(env);
  console.log(cfg0.enabled
    ? `[feedback-hub] BẬT — dự án "${cfg0.project}" @ ${cfg0.url}`
    : '[feedback-hub] tắt (thiếu FEEDBACK_HUB_URL/SECRET) — dùng hộp góp ý cũ');

  r.get('/api/feedback-config', (_req, res) => {
    const cfg = hubConfig(env);
    res.set('Cache-Control', 'no-store');
    res.json(cfg.enabled ? { enabled: true, hub: cfg.url, project: cfg.project } : { enabled: false });
  });

  r.get('/api/feedback-token', requireAuth, (req, res) => {
    const cfg = hubConfig(env);
    if (!cfg.enabled) return res.status(404).json({ error: 'feedback_hub_disabled' });
    res.set('Cache-Control', 'no-store').json({ token: signHubToken(cfg, req.user) });
  });
}
