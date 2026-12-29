// Ánh xạ nhật ký có sẵn của Tizia sang lược đồ sự kiện nghiên cứu dùng chung (bản 1.0).
// Tệp THUẦN, không đụng DB: xem docs/du-lieu-nghien-cuu.md.
//
// Ba nguồn, giữ nguyên bảng gốc, không ghi trùng: tt_activity (Nhà thuốc thực hành),
// pharmacy_practice_session (ca tư vấn với người bệnh ảo), ai_token_usage (lượt gọi AI).
// Chỉ xuất người học đại học, cao đẳng đã rõ từ 18 tuổi. Không rõ tuổi thì không xuất.
import { createHmac } from 'node:crypto';

export const SCHEMA_VERSION = '1.0';
export const SYSTEM = 'tizia';

/** Người này có được đưa vào bản xuất nghiên cứu không. */
export const duocXuat = (u) => !!u && u.role === 'student' && u.age != null && Number(u.age) >= 18;

/** real: người học; staff: giảng viên, quản trị; test: tài khoản thử, giảng viên xem thử, khách. */
export function luuLuong({ kind, role }) {
  const k = String(kind || '').toLowerCase();
  if (k === 'test' || k === 'teacher_test' || k === 'guest') return 'test';
  if (k === 'teacher' || k === 'student_view' || role === 'teacher' || role === 'admin') return 'staff';
  return 'real';
}

export function maNguoi(id, muoi) {
  if (!muoi || String(muoi).length < 16) throw new Error('Thiếu muối băm (NGHIEN_CUU_SALT, từ 16 ký tự).');
  return id == null || id === '' ? null : createHmac('sha256', String(muoi)).update(String(id)).digest('hex').slice(0, 32);
}

// Trường được phép đi ra, theo từng loại. Không có ở đây thì bị bỏ: câu hỏi gửi trợ lý (tutor_ask.q),
// chữ gõ vào ô (input), góp ý, lời báo lỗi đều có thể chứa nội dung riêng tư.
const CHO_PHEP = {
  mission_step: ['m', 'from', 'step'], mission_done: ['m', 'tier'], mission_result: ['m', 'errors', 'asks', 'ms', 'hintsOff', 'tier'],
  error: ['id', 'm'], tutor_ask: ['m'], ca_done: ['m'], page_open: [], pos_open: ['m'], pos_close: ['m'], login: [], heartbeat: [],
  click: [], input: [], state: [], quy_card: [], quy_rank: [], quy_buy: [], ca_more: [], feedback: [],
};
export const LOAI_TT = Object.keys(CHO_PHEP);
export function gonChiTiet(kind, detail) {
  let d = detail; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return {}; } }
  const ra = {};
  for (const k of CHO_PHEP[kind] || []) {
    const v = d?.[k];
    if (typeof v === 'number' || typeof v === 'boolean') ra[k] = v;
    else if (typeof v === 'string' && /^[\w.:-]{1,40}$/.test(v)) ra[k] = v;   // chỉ nhận mã ngắn, không nhận câu chữ
  }
  return ra;
}

const iso = (ms) => (ms == null ? null : new Date(Number(ms)).toISOString());
const khung = ({ id, type, at, end, user, traffic, object, payload, muoi, env = 'production' }) => ({
  event_id: id, schema_version: SCHEMA_VERSION, system: SYSTEM, env,
  user_ref: maNguoi(user, muoi), pid: null, pid_status: 'key_missing',
  event_type: type, occurred_at: iso(at), received_at: iso(end ?? at), emitter: 'server',
  object, context: { traffic, is_exam: false }, experiment: null, payload,
  client: null, consent: { version: null }, backfilled: false,
});

/** Một dòng tt_activity (kèm phiên) → sự kiện, hoặc null nếu loại lạ. */
export function tuThucHanh(r, muoi) {
  if (!CHO_PHEP[r.kind]) return null;
  return khung({ id: `tt-${r.id}`, type: `tt.${r.kind}`, at: r.created_at, user: r.user_id, muoi,
    traffic: luuLuong({ kind: r.session_kind, role: r.role }), object: { type: 'gpp_session', id: maNguoi(r.session_id, muoi) }, payload: gonChiTiet(r.kind, r.detail) });
}

/** Một ca tư vấn → một hoặc hai sự kiện (bắt đầu, hoàn thành). */
export function tuCaTuVan(r, muoi) {
  const chung = { user: r.user_id, muoi, traffic: luuLuong({ kind: r.session_kind, role: r.role }), object: { type: 'pharmacomm_case', id: maNguoi(r.session_id, muoi) } };
  const pb = { scenario_code: r.scenario_code, scenario_version: r.scenario_version, rubric_version: r.rubric_version, model_served: r.ai_model_version };
  const ra = [khung({ ...chung, id: `ca-${r.id ?? chung.object.id}-1`, type: 'pharmacomm.started', at: r.started_at, payload: pb })];
  if (r.completed_at) ra.push(khung({ ...chung, id: `ca-${r.id ?? chung.object.id}-2`, type: 'pharmacomm.completed', at: r.completed_at, payload: { ...pb, duration_ms: so(r.duration_ms), total_score: so(r.total_score) } }));
  return ra;
}
const so = (v) => (v == null ? null : Number(v));

/** Một lượt gọi AI → sự kiện. Mô hình hỏng thì model_served = null (câu trả lời là câu mẫu). */
export function tuLuotAi(r, muoi) {
  const hong = r.status !== 'ok' || Number(r.fallback) === 1;
  return khung({ id: `ai-${r.id}`, type: `ai.${String(r.endpoint).replace(/[^\w.-]/g, '_')}`, at: Number(r.created_at) - (so(r.duration_ms) || 0), end: r.created_at, user: r.user_id, muoi,
    traffic: luuLuong({ role: r.role }), object: { type: 'ai_call', id: String(r.id) },
    payload: { model_requested: r.model, model_served: hong ? null : r.model, provider: r.provider, prompt_version: r.prompt_version ?? null, fallback: r.fallback == null ? null : Number(r.fallback) === 1,
      latency_ms: so(r.duration_ms), tokens_in: so(r.prompt_tokens), tokens_out: so(r.completion_tokens), status: r.status } });
}

/** Gộp số cho dq-check, định dạng dq-1. Số nhỏ hơn 5 ghi "<5". */
export function baoCaoSucKhoe({ now, loai, moiNhat, thieuNguoi, coNguoi, aiThieuMoHinh, aiLuot, trung, ttl = [] }) {
  const tong = Object.values(loai).reduce((a, b) => a + b, 0), tyLe = (a, b) => (b ? Math.round((a / b) * 10000) / 10000 : null);
  return {
    format: 'dq-1', system: SYSTEM, generated_at: iso(now), newest_event_at: iso(moiNhat), total_24h: tong,
    events_24h: Object.fromEntries(Object.entries(loai).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, n < 5 ? '<5' : n])),
    missing_user_share: tyLe(thieuNguoi, coNguoi), missing_model_share: tyLe(aiThieuMoHinh, aiLuot),
    duplicates_24h: trung, write_failures_24h: null, ttl_indexes: ttl,
  };
}
