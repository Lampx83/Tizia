import test from 'node:test';
import assert from 'node:assert/strict';
import { duocXuat, luuLuong, maNguoi, gonChiTiet, tuThucHanh, tuCaTuVan, tuLuotAi, baoCaoSucKhoe } from '../../server/nghien-cuu/anh-xa.js';

const MUOI = 'muoi-chi-dung-trong-test';

test('chỉ xuất sinh viên đã rõ từ 18 tuổi', () => {
  assert.equal(duocXuat({ role: 'student', age: 18 }), true);
  for (const u of [{ role: 'student', age: 17 }, { role: 'student', age: null }, { role: 'student' }, { role: 'pupil', age: 20 }, { role: 'teacher', age: 40 }, null]) assert.equal(duocXuat(u), false);
});

test('tách tài khoản thử và giảng viên khỏi người học', () => {
  assert.equal(luuLuong({ kind: 'student', role: 'student' }), 'real');
  assert.equal(luuLuong({ kind: 'STUDENT', role: 'student' }), 'real');
  for (const kind of ['test', 'GUEST', 'TEACHER_TEST']) assert.equal(luuLuong({ kind }), 'test');
  for (const x of [{ kind: 'teacher' }, { kind: 'student_view' }, { kind: 'account', role: 'teacher' }, { role: 'admin' }]) assert.equal(luuLuong(x), 'staff');
});

test('mã người đổi theo muối, không có muối thì dừng', () => {
  assert.equal(maNguoi(7, MUOI), maNguoi('7', MUOI));
  assert.notEqual(maNguoi(7, MUOI), maNguoi(7, MUOI + 'x'));
  assert.throws(() => maNguoi(7, '')); assert.equal(maNguoi(null, MUOI), null);
});

test('không để lọt nội dung người học gõ', () => {
  assert.deepEqual(gonChiTiet('tutor_ask', '{"m":2,"q":"mẹ em bị đau dạ dày"}'), { m: 2 });
  assert.deepEqual(gonChiTiet('input', '{"id":"ten","v":"Nguyễn Văn A"}'), {});
  assert.deepEqual(gonChiTiet('error', '{"id":"sai-ngan","msg":"Bạn đặt nhầm"}'), { id: 'sai-ngan' });
  assert.deepEqual(gonChiTiet('mission_step', '{"m":1,"step":"câu chữ tự do","from":3}'), { m: 1, from: 3 });
  assert.deepEqual(gonChiTiet('click', 'hỏng'), {});
});

test('ba nguồn ra cùng một khung, chưa ghép người giữa các hệ thống', () => {
  const a = tuThucHanh({ id: 5, session_id: 's1', kind: 'mission_result', detail: '{"m":2,"errors":1,"ms":900}', created_at: 1e12, session_kind: 'student', user_id: 7, role: 'student' }, MUOI);
  const b = tuCaTuVan({ session_id: 'c1', scenario_code: 'OTC-01', started_at: 1e12, completed_at: 1e12 + 5000, duration_ms: '5000', total_score: 80, session_kind: 'STUDENT', user_id: 7, role: 'student' }, MUOI);
  const c = tuLuotAi({ id: 9, user_id: 7, role: 'student', provider: 'vllm', model: 'm', endpoint: 'tutor-chat', prompt_tokens: 10, completion_tokens: 20, duration_ms: 1500, status: 'ok', created_at: 1e12, prompt_version: 'v2', fallback: 0 }, MUOI);
  for (const e of [a, ...b, c]) {
    assert.deepEqual([e.schema_version, e.system, e.pid, e.pid_status, e.consent.version, e.context.traffic, e.context.is_exam], ['1.0', 'tizia', null, 'key_missing', null, 'real', false]);
    assert.equal(e.user_ref, maNguoi(7, MUOI)); assert.ok(!JSON.stringify(e).includes('s1'));
  }
  assert.deepEqual(b.map((e) => e.event_type), ['pharmacomm.started', 'pharmacomm.completed']); assert.equal(new Set(b.map((e) => e.event_id)).size, 2);
  assert.equal(c.payload.model_served, 'm'); assert.equal(c.payload.latency_ms, 1500);
  assert.equal(tuThucHanh({ kind: 'la' }, MUOI), null);
});

test('câu mẫu khi mô hình hỏng không được ghi là mô hình đã trả lời', () => {
  const r = { id: 1, endpoint: 'tutor-chat', model: 'm', status: 'ok', created_at: 1e12, fallback: 1 };
  assert.equal(tuLuotAi(r, MUOI).payload.model_served, null); assert.equal(tuLuotAi(r, MUOI).payload.fallback, true);
  assert.equal(tuLuotAi({ ...r, fallback: null }, MUOI).payload.fallback, null);
});

test('báo cáo sức khoẻ đúng định dạng dq-1, số nhỏ được che', () => {
  const d = baoCaoSucKhoe({ now: 1e12, moiNhat: 1e12 - 5, loai: { 'tt.click': 100, 'tt.login': 3, 'ai.x': 0 }, thieuNguoi: 1, coNguoi: 100, aiThieuMoHinh: 0, aiLuot: 0, trung: 0 });
  assert.deepEqual(d.events_24h, { 'tt.click': 100, 'tt.login': '<5' });
  assert.deepEqual([d.format, d.system, d.total_24h, d.missing_user_share, d.missing_model_share, d.write_failures_24h], ['dq-1', 'tizia', 103, 0.01, null, null]);
});
