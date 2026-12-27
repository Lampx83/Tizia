// Lưu, áp dụng và chạy thử prompt của Nhà thuốc 3D (27/12/2026). Phần thuần (bản gốc, kiểm tra, ghép prompt): pharmacy-prompts.js.
// Bảng pharmacy_prompt_version chỉ GHI THÊM: bản mới nhất của mỗi mục là bản đang dùng, body NULL = về bản gốc. Nhờ vậy lịch sử còn đủ.
import express from 'express';
import { db } from './db.js';
import { LLM_MODEL } from './ai.js';
import { SCENARIOS } from '../public/js/pharmacy/scenarios.js';
import { OTC_RUBRIC } from '../public/js/pharmacy/otc-rubric.js';
import { currentTeacher } from './pharmacy-teacher.js';
import { MUC, MA_TIEU_CHI, datDangDung, kiemMuc, kiemNhap, lay } from './pharmacy-prompts.js';

const TINH_HUONG = [['otc01', 'OTC-01, trẻ tiêu chảy'], ['otc02', 'OTC-02, mua Alaxan'], ['gpp', 'OTC-03, xin kháng sinh']];
const banMoiNhat = db.prepare(`SELECT DISTINCT ON (key) id, key, body, created_by, created_at FROM pharmacy_prompt_version ORDER BY key, id DESC`);
const themBan = db.prepare(`INSERT INTO pharmacy_prompt_version (key, body, created_by, created_at) VALUES (?, ?, ?, ?)`);
const lichSu = db.prepare(`SELECT id, body, created_by, created_at FROM pharmacy_prompt_version WHERE key = ? ORDER BY id DESC LIMIT 60`);
const ghiNhatKy = db.prepare(`INSERT INTO pharmacy_teacher_log (username, action, detail, ip, created_at) VALUES (?, ?, ?, ?, ?)`);

let ban = new Map(), soBan = 0;
export async function napPrompt() {
  const rows = await banMoiNhat.all();
  ban = new Map(rows.map((x) => [x.key, x]));
  // bản lưu cũ không còn hợp lệ (mã đổi sau này) thì bỏ qua, dùng bản gốc — không để hỏng cả buổi thực hành
  const dung = new Map(); soBan = 0;
  for (const x of rows) {
    if (x.body == null) continue;
    const k = kiemMuc(x.key, x.body);
    if (k.loi) { console.error(`[pharmacy-prompt] bỏ qua bản lưu ${x.key}#${x.id}: ${k.loi}`); continue; }
    dung.set(x.key, k.gt); soBan = Math.max(soBan, Number(x.id));
  }
  datDangDung(dung);
}
/** Gắn vào tên model của lượt chấm để biết lượt nào chấm bằng prompt đã sửa. */
export const nhanPhienBan = () => (soBan ? ` · prompt #${soBan}` : '');

export function attachPharmacyPrompt(r, { taoPhienThu, scoreOtc }) {
  const J = express.json({ limit: '512kb' }), G = '/api/pharmacy/teacher/prompts';
  napPrompt().catch((e) => console.error('[pharmacy-prompt] chưa nạp được bản đã sửa, dùng bản gốc:', e.message));

  // Giảng viên Pharmacomm hoặc quản trị Tizia. Chặn ở máy chủ, không chỉ ẩn nút.
  async function quyen(req, res, next) {
    const t = await currentTeacher(req);
    const ten = t?.username || (req.user?.role === 'admin' ? req.user.username || 'admin' : null);
    if (!ten) return res.status(403).json({ error: 'Không có quyền truy cập.' });
    req.nguoiSua = ten; next();
  }
  const boc = (fn) => async (req, res) => {
    try { await fn(req, res); } catch (e) { console.error('[pharmacy-prompt]', e.message); if (!res.headersSent) res.status(500).json({ error: 'Máy chủ gặp lỗi, thử lại sau.' }); }
  };
  const xuat = () => ({
    model: LLM_MODEL, tinhHuong: TINH_HUONG.map(([id, ten]) => ({ id, ten })),
    tieuChi: OTC_RUBRIC.filter((c) => MA_TIEU_CHI.includes(c.code)).map((c) => ({ code: c.code, ten: c.name })),
    muc: Object.entries(MUC).map(([key, d]) => {
      const x = ban.get(key), hienTai = lay(key);
      return { key, nhom: d.nhom, ten: d.ten, kieu: d.kieu, moTa: d.moTa, min: d.min, max: d.max, goc: d.goc, hienTai, daSua: hienTai.trim() !== d.goc.trim(), ai: x?.created_by || null, luc: x ? Number(x.created_at) : null };
    }),
  });

  r.get(G, quyen, boc(async (_req, res) => { await napPrompt(); res.set('Cache-Control', 'no-store').json(xuat()); }));

  // Lưu và áp dụng ngay. thay = { key: nội dung | null (về bản gốc) }
  r.post(G, J, quyen, boc(async (req, res) => {
    const thay = req.body?.thay; if (!thay || typeof thay !== 'object') return res.status(400).json({ error: 'Chưa có thay đổi nào.' });
    const veGoc = Object.keys(thay).filter((k) => thay[k] === null);
    if (veGoc.some((k) => !Object.hasOwn(MUC, k))) return res.status(400).json({ error: 'Mục không tồn tại.' });
    const k = kiemNhap(Object.fromEntries(Object.entries(thay).filter(([, v]) => v !== null)));
    if (k.loi) return res.status(400).json({ error: k.loi, key: k.key });
    const ghi = [...veGoc.map((x) => [x, null]), ...Object.entries(k.gt)]
      .map(([key, v]) => [key, v === null || v === MUC[key].goc.trim() ? null : v])
      .filter(([key, v]) => (v === null ? ban.get(key)?.body != null : v !== lay(key).trim()));
    const t = Date.now();
    for (const [key, v] of ghi) await themBan.run(key, v, req.nguoiSua, t);
    await napPrompt();
    if (ghi.length) await ghiNhatKy.run(req.nguoiSua, 'prompt_changed', ghi.map(([key, v]) => MUC[key].ten + (v === null ? ' (về bản gốc)' : '')).join('; ').slice(0, 500), null, t);
    res.json({ ok: true, soMuc: ghi.length, ...xuat() });
  }));

  r.get(G + '/lich-su', quyen, boc(async (req, res) => {
    const key = String(req.query.key || ''); if (!Object.hasOwn(MUC, key)) return res.status(400).json({ error: 'Mục không tồn tại.' });
    res.set('Cache-Control', 'no-store').json({ rows: (await lichSu.all(key)).map((x) => ({ id: Number(x.id), body: x.body ?? MUC[key].goc, goc: x.body == null, ai: x.created_by, luc: Number(x.created_at) })) });
  }));

  // Chat thử: tạo phiên mang bản nháp rồi client nói chuyện qua đúng route /api/pharmacy/chat của sinh viên. Không lưu DB.
  r.post(G + '/chat-thu', J, quyen, boc(async (req, res) => {
    const m = String(req.body?.moduleId || ''); if (!TINH_HUONG.some(([id]) => id === m)) return res.status(400).json({ error: 'Chọn tình huống.' });
    const k = kiemNhap(req.body?.nhap); if (k.loi) return res.status(400).json({ error: k.loi, key: k.key });
    res.json({ sessionId: taoPhienThu(m, k.gt).id });
  }));

  // Hội thoại để chấm thử: chỉ lấy lượt GIẢNG VIÊN chạy thử, không lấy bài của sinh viên.
  r.get(G + '/hoi-thoai-mau', quyen, boc(async (_req, res) => {
    const rows = await db.prepare(`SELECT s.session_id id, s.scenario_code ma, s.started_at t, s.total_score diem, COUNT(m.session_id) n
      FROM pharmacy_practice_session s JOIN pharmacy_practice_message m ON m.session_id = s.session_id
      WHERE s.session_kind = 'TEACHER_TEST' GROUP BY s.session_id, s.scenario_code, s.started_at, s.total_score HAVING COUNT(m.session_id) >= 4 ORDER BY s.started_at DESC LIMIT 20`).all();
    res.json({ rows: rows.map((x) => ({ id: x.id, moduleId: TINH_HUONG.map(([id]) => id).find((id) => (SCENARIOS[id].code || id) === x.ma) || null, t: Number(x.t), diem: x.diem, n: Number(x.n) })).filter((x) => x.moduleId) });
  }));

  // Chấm thử bằng bản nháp, KHÔNG lưu điểm. Client gọi từng nhóm tối đa 3 tiêu chí để không bị proxy cắt giữa chừng.
  r.post(G + '/cham-thu', J, quyen, boc(async (req, res) => {
    const b = req.body || {}; let m = String(b.moduleId || ''), messages, actions = [];
    const k = kiemNhap(b.nhap); if (k.loi) return res.status(400).json({ error: k.loi, key: k.key });
    if (b.mauId) {
      const s = await db.prepare(`SELECT session_id, scenario_code FROM pharmacy_practice_session WHERE session_id = ? AND session_kind = 'TEACHER_TEST'`).get(String(b.mauId));
      if (!s) return res.status(404).json({ error: 'Không thấy lượt chạy thử này.' });
      m = TINH_HUONG.map(([id]) => id).find((id) => (SCENARIOS[id].code || id) === s.scenario_code);
      messages = await db.prepare(`SELECT speaker, content FROM pharmacy_practice_message WHERE session_id = ? ORDER BY message_order`).all(s.session_id);
      actions = await db.prepare(`SELECT action_order, action_type, description_vi, action_result FROM pharmacy_practice_action WHERE session_id = ? ORDER BY action_order`).all(s.session_id);
    } else messages = (Array.isArray(b.messages) ? b.messages : []).slice(0, 200).map((x) => ({ speaker: x?.speaker === 'student' ? 'student' : 'patient', content: String(x?.content || '').slice(0, 1000) }));
    if (!TINH_HUONG.some(([id]) => id === m)) return res.status(400).json({ error: 'Chọn tình huống.' });
    if (messages.length < 2) return res.status(400).json({ error: 'Hội thoại còn quá ngắn để chấm.' });
    const codes = (Array.isArray(b.codes) ? b.codes : []).filter((c) => MA_TIEU_CHI.includes(c)).slice(0, 3);
    const o = await scoreOtc({ scenario_code: SCENARIOS[m].code || m }, messages, actions, { nhap: k.gt, codes, co: !!b.co });
    res.json({ rows: o.rows.map((x) => ({ code: x.crit.code, ten: x.crit.name, status: x.status, score: x.score, evidence: x.evidence, comment: x.comment, improvement: x.improvement })), flags: o.flags });
  }));
}
