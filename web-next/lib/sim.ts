// ─────────────────────────────────────────────────────────────────────────
// Bộ dùng chung cho CÔNG CỤ MÔ PHỎNG của trường Dược.
//
// Mọi phòng mô phỏng (độ hoà tan, kiểm nghiệm viên nén, chỉnh liều theo chức
// năng thận…) đều cần đúng mấy việc: gửi điểm về máy chủ, ghi nhận đã làm xong
// phòng, sinh số liệu "thí nghiệm" lặp lại được, và làm tròn tử tế. Gom vào đây
// để 12 trang không mỗi trang một kiểu.
//
// KHÔNG để nội dung học (danh mục thuốc, ca bệnh, câu hỏi) trong file này —
// nội dung nằm ở DB và lấy qua /api/content/<collection>.
// ─────────────────────────────────────────────────────────────────────────

/** Kết quả một lượt làm bài gửi về POST /api/attempts. */
export type AttemptPayload = {
  /** Mã công cụ, trùng alias trang (vd 'do-hoa-tan'). Dùng để thống kê. */
  version: string;
  score: number;
  correct: number;
  total: number;
  durationMs?: number;
  details?: Record<string, unknown>;
};

/**
 * Gửi điểm về máy chủ. Khách chưa đăng nhập nhận 401 → im lặng bỏ qua, KHÔNG
 * chặn trải nghiệm (cả trường Dược cho khách dùng thử).
 */
export async function submitAttempt(payload: AttemptPayload): Promise<void> {
  try {
    await fetch('/api/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ durationMs: 0, ...payload }),
    });
  } catch {
    /* mất mạng thì thôi, không báo lỗi giữa bài */
  }
}

/** Tiến độ các phòng: { mã phòng: điểm }. Bản cũ có lúc lưu thành mảng mã phòng, đọc được cả hai. */
export function docTienDo(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem('tizia:space:done') || '{}');
    return Array.isArray(v) ? Object.fromEntries(v.map((x) => [String(x), 1])) : v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}

/** Đánh dấu đã hoàn thành một phòng, để bản đồ khuôn viên hiện dấu ✓. */
export function markSpaceDone(id: string): void {
  try {
    const k = 'tizia:space:done';
    const cur = docTienDo();
    if (!cur[id]) localStorage.setItem(k, JSON.stringify({ ...cur, [id]: 1 }));
  } catch {
    /* chế độ riêng tư chặn localStorage */
  }
}

/** Làm tròn tới n chữ số thập phân, trả về SỐ (để còn tính tiếp). */
export function round(x: number, d = 2): number {
  const p = 10 ** d;
  return Math.round(x * p) / p;
}

/** Làm tròn và in ra chuỗi cố định n chữ số (để hiện trên màn hình). */
export function fmt(x: number, d = 2): string {
  if (!Number.isFinite(x)) return '—';
  return x.toFixed(d);
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** Trung bình, độ lệch chuẩn mẫu (n−1) và độ lệch chuẩn tương đối RSD %. */
export function stats(xs: number[]): { n: number; mean: number; sd: number; rsd: number; min: number; max: number } {
  const n = xs.length;
  if (!n) return { n: 0, mean: 0, sd: 0, rsd: 0, min: 0, max: 0 };
  const mean = xs.reduce((s, x) => s + x, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : 0;
  return { n, mean, sd, rsd: mean ? (sd / mean) * 100 : 0, min: Math.min(...xs), max: Math.max(...xs) };
}

/**
 * Bộ sinh số ngẫu nhiên CÓ HẠT GIỐNG (mulberry32).
 *
 * Số liệu thí nghiệm phải lặp lại được: cùng một mã lô thì mọi sinh viên cân ra
 * cùng bộ số, giảng viên chấm lại được, và lần mở sau vẫn ra kết quả cũ. Dùng
 * Math.random() thì mỗi lần vẽ lại canvas là số liệu nhảy.
 */
export function rngOf(seed: number | string): () => number {
  let h = typeof seed === 'number' ? seed >>> 0 : 2166136261 >>> 0;
  if (typeof seed === 'string') {
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
  }
  return function next() {
    h |= 0; h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nhiễu phân phối chuẩn (Box–Muller) — dùng cho sai số phép cân, phép đo. */
export function gauss(rnd: () => number, mean = 0, sd = 1): number {
  const u = Math.max(1e-9, rnd()), v = rnd();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Mã lô ngẫu nhiên kiểu "L24-8317" để làm hạt giống và để hiển thị. */
export function batchCode(rnd: () => number = Math.random): string {
  return 'L' + (24 + Math.floor(rnd() * 3)) + '-' + String(1000 + Math.floor(rnd() * 9000));
}

/** Lấy nội dung học từ DB. Trả mảng rỗng nếu chưa seed hoặc mất mạng. */
export async function fetchContent<T = unknown>(collection: string): Promise<T[]> {
  try {
    const res = await fetch('/api/content/' + encodeURIComponent(collection), { credentials: 'same-origin' });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data) ? data : data?.items;
    return Array.isArray(items) ? (items as T[]) : [];
  } catch {
    return [];
  }
}
