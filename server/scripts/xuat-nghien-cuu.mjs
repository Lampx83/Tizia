// Xuất sự kiện nghiên cứu (mỗi dòng một JSON) ra stdout. Chỉ đọc; tệp xuất ở lại máy chủ.
//   docker exec -e NGHIEN_CUU_SALT tizia node server/scripts/xuat-nghien-cuu.mjs [từ ngày] [đến ngày] > tep.ndjson
// Chỉ người học đại học, cao đẳng đã khai từ 18 tuổi; bỏ tài khoản thử, giảng viên, khách. Không có tên, email, mã sinh viên.
import { duocXuat, tuThucHanh, tuCaTuVan, tuLuotAi, maNguoi } from '../nghien-cuu/anh-xa.js';
console.log = console.error;   // stdout chỉ dành cho kết quả; lời chào của db.js sang stderr
const { db } = await import('../db.js');

const muoi = process.env.NGHIEN_CUU_SALT, ms = (s, d) => (s ? Date.parse(s) : d);
const tu = ms(process.argv[2], 0), den = ms(process.argv[3], Date.now()), BUOC = 5000;
try {
  maNguoi('thu', muoi);
  const nguoi = new Map(), theoTen = new Map();
  for (const u of await db.prepare(`SELECT id, username, display_name, role, age FROM users`).all()) {
    if (duocXuat(u)) nguoi.set(Number(u.id), u);
    // Phiên thực hành ghi tên tài khoản. Tên trùng giữa hai người thì bỏ cả hai, để không gán nhầm người dưới 18 tuổi.
    for (const t of new Set([u.username, u.display_name])) if (t) theoTen.set(t, theoTen.has(t) ? null : duocXuat(u) ? u : null);
  }
  let n = 0; const ghi = (e) => { if (e && e.user_ref && e.context.traffic === 'real') { process.stdout.write(JSON.stringify(e) + '\n'); n++; } };
  for (let cuoi = 0; ;) {
    const ds = await db.prepare(`SELECT a.id, a.session_id, a.kind, a.detail, a.created_at, s.kind AS session_kind, s.user_ref FROM tt_activity a JOIN tt_session s ON s.id = a.session_id WHERE a.id > ? AND a.created_at BETWEEN ? AND ? ORDER BY a.id LIMIT ?`).all(cuoi, tu, den, BUOC);
    if (!ds.length) break; cuoi = Number(ds[ds.length - 1].id);
    for (const r of ds) { const u = theoTen.get(r.user_ref); if (u) ghi(tuThucHanh({ ...r, user_id: u.id, role: u.role }, muoi)); }
  }
  for (const r of await db.prepare(`SELECT session_id, scenario_code, scenario_version, rubric_version, ai_model_version, started_at, completed_at, duration_ms, total_score, user_ref, session_kind FROM pharmacy_practice_session WHERE started_at BETWEEN ? AND ? ORDER BY started_at`).all(tu, den)) { const u = theoTen.get(r.user_ref); if (u) tuCaTuVan({ ...r, user_id: u.id, role: u.role }, muoi).forEach(ghi); }
  for (const r of await db.prepare(`SELECT id, user_id, provider, model, endpoint, prompt_tokens, completion_tokens, duration_ms, status, created_at, prompt_version, fallback FROM ai_token_usage WHERE created_at BETWEEN ? AND ? AND status <> 'blocked' ORDER BY id`).all(tu, den)) { const u = nguoi.get(Number(r.user_id)); if (u) ghi(tuLuotAi({ ...r, role: u.role }, muoi)); }
  console.error(`[xuat-nghien-cuu] ${n} sự kiện`); process.stdout.write('', () => process.exit(0));
} catch (e) { console.error('[xuat-nghien-cuu]', e?.message || e); process.exit(1); }
