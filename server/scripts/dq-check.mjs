// Kiểm tra sức khoẻ dữ liệu 24 giờ gần nhất, in ra MỘT dòng JSON chỉ có số gộp (định dạng dq-1).
//   docker exec tizia node server/scripts/dq-check.mjs
// Chỉ đọc. Lỗi thì thoát mã 1 và không in gì ra stdout, để tệp kết quả cũ không bị ghi đè.
import { baoCaoSucKhoe } from '../nghien-cuu/anh-xa.js';
console.log = console.error;   // stdout chỉ dành cho kết quả; lời chào của db.js sang stderr
const { db } = await import('../db.js');

const now = Date.now(), tu = now - 24 * 3600 * 1000;
try {
  const loai = {}; const them = (k, n) => { loai[k] = (loai[k] || 0) + Number(n); };
  const tt = await db.prepare(`SELECT kind, COUNT(*) AS n FROM tt_activity WHERE created_at > ? GROUP BY kind`).all(tu); tt.forEach((r) => them('tt.' + r.kind, r.n));
  const ai = await db.prepare(`SELECT endpoint, COUNT(*) AS n FROM ai_token_usage WHERE created_at > ? AND status <> 'blocked' GROUP BY endpoint`).all(tu); ai.forEach((r) => them('ai.' + String(r.endpoint).replace(/[^\w.-]/g, '_'), r.n));
  const ca = await db.prepare(`SELECT COUNT(*) FILTER (WHERE started_at > ?) AS bd, COUNT(*) FILTER (WHERE completed_at > ?) AS xong FROM pharmacy_practice_session`).get(tu, tu);
  them('pharmacomm.started', ca.bd); them('pharmacomm.completed', ca.xong);
  const moi = await db.prepare(`SELECT GREATEST((SELECT MAX(created_at) FROM tt_activity), (SELECT MAX(created_at) FROM ai_token_usage), (SELECT MAX(started_at) FROM pharmacy_practice_session)) AS t`).get();
  const thieuTt = await db.prepare(`SELECT COUNT(*) AS n FROM tt_activity a LEFT JOIN tt_session s ON s.id = a.session_id WHERE a.created_at > ? AND (s.id IS NULL OR a.student_code = '')`).get(tu);
  const luotAi = await db.prepare(`SELECT COUNT(*) AS n, COUNT(*) FILTER (WHERE user_id IS NULL) AS thieu, COUNT(*) FILTER (WHERE COALESCE(fallback, 0) = 0 AND status = 'ok' AND model IN ('', '-')) AS khong_mo_hinh FROM ai_token_usage WHERE created_at > ? AND status <> 'blocked'`).get(tu);
  const trung = await db.prepare(`SELECT COALESCE(SUM(n - 1), 0) AS n FROM (SELECT COUNT(*) AS n FROM tt_activity WHERE created_at > ? AND kind IN ('mission_result', 'mission_done', 'ca_done') GROUP BY session_id, kind, detail, created_at HAVING COUNT(*) > 1) x`).get(tu);
  const soTt = tt.reduce((a, r) => a + Number(r.n), 0);
  process.stdout.write(JSON.stringify(baoCaoSucKhoe({ now, loai, moiNhat: moi.t == null ? null : Number(moi.t), thieuNguoi: Number(thieuTt.n) + Number(luotAi.thieu), coNguoi: soTt + Number(luotAi.n), aiThieuMoHinh: Number(luotAi.khong_mo_hinh), aiLuot: Number(luotAi.n), trung: Number(trung.n) })) + '\n', () => process.exit(0));
} catch (e) { console.error('[dq-check]', e?.message || e); process.exit(1); }
