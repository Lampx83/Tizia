// Ngân hàng câu hỏi cho "Học thông minh", lấy từ curriculum_content (hơn 35.000 câu trắc nghiệm đã có sẵn trong DB).
// File này chỉ có hàm thuần (không đụng DB) để test được; phần đọc DB nằm ở index.js cùng thư mục.
//
// Mã môn:  tz:<domain>:<grade|0>:<nhóm môn>      vd tz:primary:3:toan, tz:pharmacy:0:duoc-lam-sang
// Mã câu:  tz:<id bài>#<vị trí>#<hash đề bài>    hash để phát hiện câu đã bị sửa/đổi chỗ giữa lúc phát đề và lúc chấm.
import { createHash } from 'node:crypto';

export const PREFIX = 'tz:';
// Trường có kho câu hỏi phù hợp để luyện từng câu. Mầm non học bằng trò chơi nên không đưa vào.
export const BANK_DOMAINS = {
  pharmacy: 'Dược', primary: 'Tiểu học', secondary: 'THCS', highschool: 'THPT',
};

const K12_LABEL = {
  toan: 'Toán', 'tieng-viet': 'Tiếng Việt', 'ngu-van': 'Ngữ văn', 'tieng-anh': 'Tiếng Anh', tnxh: 'Tự nhiên và Xã hội',
  'khoa-hoc': 'Khoa học', khtn: 'Khoa học tự nhiên', 'lich-su-dia-ly': 'Lịch sử và Địa lí', 'lich-su-dia': 'Lịch sử và Địa lí',
  'lich-su': 'Lịch sử', 'dia-ly': 'Địa lí', 'vat-ly': 'Vật lí', 'hoa-hoc': 'Hoá học', 'sinh-hoc': 'Sinh học',
  'dao-duc': 'Đạo đức', gdcd: 'Giáo dục công dân', gdqp: 'Giáo dục quốc phòng và an ninh', gdtc: 'Giáo dục thể chất',
  'cong-nghe': 'Công nghệ', 'tin-hoc': 'Tin học', 'am-nhac': 'Âm nhạc', 'my-thuat': 'Mĩ thuật', 'nghe-thuat': 'Nghệ thuật',
  hdtn: 'Hoạt động trải nghiệm', 'gd-dia-phuong': 'Giáo dục địa phương',
};

// Kho dùng hai mã cho cùng một môn.
const K12_ALIAS = { htn: 'hdtn' };

// Bên Dược có hơn 60 mã môn, phần lớn chỉ 1 bài → gom thành nhóm cho dễ chọn.
const PHARMACY_GROUPS = [
  ['duoc-lam-sang', 'Dược lâm sàng', ['duoc-lam-sang', 'duoc-bv', 'icu-pharmacy', 'er-pharmacy', 'infectious-diseases', 'internal-medicine',
    'obstetrics', 'oncology', 'pediatrics', 'psychiatry', 'surgical-pharmacy', 'Pain management', 'Pharmaceutical care', 'Point-of-care monitoring']],
  ['duoc-ly', 'Dược lý – Dược động học', ['duoc-ly', 'duoc-dong-hoc', 'drug-ref']],
  ['nha-thuoc', 'Nhà thuốc và tư vấn', ['duoc-cd', 'tu-van-bn', 'osce', 'Kỹ năng giao tiếp dược lâm sàng', 'Smoking cessation',
    'HIV/STI counseling', 'Vaccine và tiêm chủng', 'Y học du lịch', 'Cultural competence', 'Cấp cứu sống cơ bản']],
  ['bao-che', 'Bào chế – Sản xuất', ['bao-che', 'gmp-manufacturing', 'sinh-duoc-hoc']],
  ['hoa-kiem-nghiem', 'Hoá dược – Kiểm nghiệm', ['hoa-duoc', 'hoa-huu-co', 'hoa-ly', 'hoa-phan-tich', 'kiem-nghiem', 'an-toan-lab', 'dung-cu']],
  ['duoc-lieu', 'Dược liệu', ['duoc-lieu']],
  ['co-so', 'Khoa học cơ sở', ['giai-phau-sinh-ly', 'sinh-hoa', 'vi-sinh']],
  ['phap-luat', 'Pháp luật – Quản lý dược', ['phap-luat-duoc', 'dao-duc', 'marketing-duoc', 'pharmacoeconomics', 'career']],
  ['nghien-cuu', 'Nghiên cứu khoa học', ['data-research', 'ebm', 'publishing', 'qualitative', 'quantitative', 'sr-ma', 'thesis']],
  ['dai-cuong', 'Đại cương', ['ngu-van', 'tieng-anh-duoc']],
];
const OTHER = ['khac', 'Chủ đề khác'];
const PHARMACY_BY_CODE = new Map(PHARMACY_GROUPS.flatMap(([id, label, codes]) => codes.map((c) => [c, [id, label]])));

/** Mã môn trong DB → [mã nhóm, tên hiển thị]. */
export function subjectGroup(domain, subject) {
  if (domain === 'pharmacy') return PHARMACY_BY_CODE.get(subject) || OTHER;
  const code = K12_ALIAS[subject] || subject;
  return code ? [code, K12_LABEL[code] || code] : OTHER;
}

export const subjectId = (domain, grade, group) => `${PREFIX}${domain}:${grade || 0}:${group}`;
export function parseSubjectId(id) {
  const m = /^tz:([a-z-]+):(\d{1,2}):([a-z-]+)$/.exec(String(id || ''));
  return m && BANK_DOMAINS[m[1]] ? { domain: m[1], grade: Number(m[2]) || null, group: m[3] } : null;
}

const stemHash = (stem) => createHash('sha1').update(String(stem)).digest('hex').slice(0, 8);
export const questionId = (scenarioId, i, stem) => `${PREFIX}${scenarioId}#${i}#${stemHash(stem)}`;
export function parseQuestionId(id) {
  const m = /^tz:(.{1,120})#(\d{1,4})#([0-9a-f]{8})$/.exec(String(id || ''));
  return m ? { scenarioId: m[1], index: Number(m[2]), hash: m[3] } : null;
}

const usable = (q) => q && typeof q.stem === 'string' && q.stem.trim() && Array.isArray(q.choices) && q.choices.length >= 2
  && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length;

/** Độ khó ban đầu khi câu chưa ai làm: difficulty 1–5 của bài → b từ −1 đến 1. */
export const priorB = (difficulty) => (Number.isFinite(difficulty) ? Math.max(-1, Math.min(1, (difficulty - 3) * 0.5)) : 0);

/** 1 bài (scenario JSON) → danh sách câu nội bộ, CÒN đáp án: không gửi thẳng cho trình duyệt. */
export function flattenScenario(sc) {
  return (Array.isArray(sc?.questions) ? sc.questions : []).flatMap((q, i) => (usable(q)
    ? [{ id: questionId(sc.id, i, q.stem), b0: priorB(sc.difficulty), stem: q.stem, choices: q.choices, lesson: sc.title || '' }] : []));
}

/** Bản gửi cho người học: không có đáp án, không có lời giải. */
export function publicQuestion(q) {
  return {
    id: q.id, question: q.stem, question_type: 'mcq_single', lesson: q.lesson,
    answers: q.choices.map((text, i) => ({ id: String(i), text: String(text) })),
  };
}

/** Chấm 1 câu từ nội dung bài hiện có trong DB. Trả null nếu không còn câu đó hoặc đề đã đổi. */
export function gradeAnswer(sc, parsed, answer) {
  const q = sc?.questions?.[parsed.index];
  if (!usable(q) || stemHash(q.stem) !== parsed.hash) return null;
  const pick = Array.isArray(answer) ? answer[0] : answer;
  return {
    correct: String(pick) === String(q.answer), correctId: String(q.answer),
    correctText: String(q.choices[q.answer]), explanation: q.explanation || null, b0: priorB(sc.difficulty),
  };
}

/**
 * Chọn câu kế tiếp: bỏ câu vừa gặp và câu đã làm đúng, rồi bốc ngẫu nhiên trong nhóm `near` câu có độ khó gần θ nhất
 * (không lấy đúng 1 câu gần nhất, vì lúc đầu mọi câu có cùng độ khó thì ai cũng gặp cùng một dãy câu).
 * Làm đúng hết rồi thì cho ôn lại từ đầu thay vì báo hết câu.
 */
export function pickQuestion(pool, { theta = 0, bOf = () => undefined, exclude = new Set(), mastered = new Set(), near = 12, rnd = Math.random } = {}) {
  let list = pool.filter((q) => !exclude.has(q.id) && !mastered.has(q.id));
  if (!list.length) list = pool.filter((q) => !exclude.has(q.id));
  if (!list.length) list = pool;
  if (!list.length) return null;
  const ranked = list.map((q) => ({ q, b: bOf(q.id) ?? q.b0, r: rnd() }))
    .sort((x, y) => Math.abs(x.b - theta) - Math.abs(y.b - theta) || x.r - y.r).slice(0, near);
  const hit = ranked[Math.min(ranked.length - 1, Math.floor(rnd() * ranked.length))];
  return { question: hit.q, b: hit.b };
}
