import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { hubConfig, signHubToken, verifyHubSignature, notificationFor } from '../../server/contexts/feedback-hub/core.js';

const SECRET = 'x'.repeat(32);
const ENV = { FEEDBACK_HUB_URL: 'https://hub.example.com/feedbackhub/', FEEDBACK_HUB_PROJECT: 'tizia', FEEDBACK_HUB_SECRET: SECRET };

test('hubConfig: đủ ba biến mới bật, bỏ dấu / cuối địa chỉ', () => {
  const c = hubConfig(ENV);
  assert.equal(c.enabled, true);
  assert.equal(c.url, 'https://hub.example.com/feedbackhub');
});
test('hubConfig: không đặt mã dự án thì mặc định "tizia" (như Limio)', () => {
  const { FEEDBACK_HUB_PROJECT, ...noProject } = ENV;
  assert.equal(hubConfig(noProject).project, 'tizia');
  assert.equal(hubConfig(noProject).enabled, true);
});
test('hubConfig: thiếu khoá / khoá quá ngắn / mã dự án sai / địa chỉ không phải http(s) thì tắt', () => {
  assert.equal(hubConfig({ ...ENV, FEEDBACK_HUB_SECRET: '' }).enabled, false);
  assert.equal(hubConfig({ ...ENV, FEEDBACK_HUB_SECRET: 'ngan' }).enabled, false);
  assert.equal(hubConfig({ ...ENV, FEEDBACK_HUB_PROJECT: 'Tizia!' }).enabled, false);
  assert.equal(hubConfig({ ...ENV, FEEDBACK_HUB_URL: 'ftp://x' }).enabled, false);
  assert.equal(hubConfig({}).enabled, false);
});

test('signHubToken: JWT HS256 đúng claim hub yêu cầu, chữ ký kiểm lại được, không có email', () => {
  const cfg = hubConfig(ENV);
  const user = { id: 42, display_name: 'Nguyễn An', username: 'an', role: 'teacher', email: 'an@example.com' };
  const tok = signHubToken(cfg, user, 1_000_000);
  const [h, p, s] = tok.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'HS256', typ: 'JWT' });
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  assert.deepEqual(claims, { prj: 'tizia', aud: 'feedback-hub', iat: 1_000_000, exp: 1_000_600, uid: '42', name: 'Nguyễn An', role: 'teacher' });
  assert.equal(s, createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url'));
});
test('signHubToken: hạn dùng ≤ 10 phút', () => {
  const [, p] = signHubToken(hubConfig(ENV), { id: 1, role: 'student' }, 500).split('.');
  const c = JSON.parse(Buffer.from(p, 'base64url'));
  assert.ok(c.exp - c.iat <= 600);
});

test('verifyHubSignature: đúng thì qua, sai/thiếu/khác khoá thì chặn', () => {
  const raw = Buffer.from('{"event":"feedback.reply"}');
  const good = 'sha256=' + createHmac('sha256', SECRET).update(raw).digest('hex');
  assert.equal(verifyHubSignature(SECRET, raw, good), true);
  assert.equal(verifyHubSignature(SECRET, raw, good.slice(0, -1) + '0'), false);
  assert.equal(verifyHubSignature(SECRET, Buffer.from('{"event":"x"}'), good), false);
  assert.equal(verifyHubSignature('y'.repeat(32), raw, good), false);
  assert.equal(verifyHubSignature(SECRET, raw, undefined), false);
  assert.equal(verifyHubSignature(SECRET, raw, 'sha256=ngan'), false);
});

const fb = (o) => ({ id: '263', title: 'Dự trù gửi sở y tế', status: 'awaiting_user', reporterId: '7', adminNote: null, ...o });
test('notificationFor: tin trả lời của AI/quản trị tạo chuông kèm nội dung; tin của người gửi thì không', () => {
  const n = notificationFor({ event: 'feedback.reply', feedback: fb(), message: { role: 'ai', body: 'Cô muốn mẫu nào ạ?' } });
  assert.match(n.title, /Phản hồi về “Dự trù gửi sở y tế”/);
  assert.equal(n.body, 'Cô muốn mẫu nào ạ?');
  assert.ok(notificationFor({ event: 'feedback.reply', feedback: fb(), message: { role: 'admin', body: 'ok' } }));
  assert.equal(notificationFor({ event: 'feedback.reply', feedback: fb(), message: { role: 'user', body: 'ok' } }), null);
});
test('notificationFor: chỉ báo các trạng thái người dùng cần biết', () => {
  assert.match(notificationFor({ event: 'feedback.status', feedback: fb({ status: 'done' }) }).title, /đã hoàn thành/);
  assert.match(notificationFor({ event: 'feedback.status', feedback: fb({ status: 'rejected', adminNote: 'Trùng việc' }) }).body, /Trùng việc/);
  assert.match(notificationFor({ event: 'feedback.status', feedback: fb({ status: 'awaiting_user' }) }).title, /cần bạn bổ sung/);
  assert.equal(notificationFor({ event: 'feedback.status', feedback: fb({ status: 'reviewing' }) }), null);
  assert.equal(notificationFor({ event: 'khong-biet', feedback: fb() }), null);
});
test('notificationFor: tiêu đề dài và nội dung dài bị cắt gọn', () => {
  const n = notificationFor({ event: 'feedback.reply', feedback: fb({ title: 'a'.repeat(300) }), message: { role: 'ai', body: 'b'.repeat(2000) } });
  assert.ok(n.title.length < 120);
  assert.ok(n.body.length <= 300);
});
