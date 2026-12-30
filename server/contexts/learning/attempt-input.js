// Kiểm tra dữ liệu gửi lên POST /api/attempts. Tách khỏi index.js để test được mà không cần DB.
//
// 22/12/2026: trước đây chỉ nhận một danh sách tên bài viết cứng (12 tên + "L1.1-…"). Mọi lab làm sau đó (bp-measure,
// iv-infusion, PS01-er-anaphylaxis…) và mọi quiz có mã khác "L<n>.<m>" bị trả 400, người học mất kết quả mà không biết.
// Nay nhận mọi mã bài đúng DẠNG; thêm bài mới không phải sửa máy chủ.
const VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

export function isValidVersion(v) {
  return typeof v === 'string' && VERSION_RE.test(v);
}

const int = (...vals) => {
  for (const v of vals) if (Number.isFinite(v)) return Math.floor(v);
  return null;
};

/** Trả { error } hoặc { value } (đã chuẩn hoá). Nhận cả tên trường kiểu cũ (duration_ms, level_n) mà scenario-engine gửi. */
export function parseAttempt(body) {
  const b = body ?? {};
  const version = String(b.version || '');
  if (!isValidVersion(version)) return { error: 'invalid version' };
  const score = int(b.score), correct = int(b.correct), total = int(b.total);
  if (score === null || correct === null || total === null) {
    return { error: 'score, correct, total are required numbers' };
  }
  // scenario-engine gửi details đã là chuỗi JSON: giữ nguyên, stringify lần nữa thì nơi đọc parse ra chuỗi chứ không ra object.
  const details = b.details == null ? null
    : (typeof b.details === 'string' ? b.details : JSON.stringify(b.details)).slice(0, 4000);
  return {
    value: {
      version, score, correct, total, details,
      durationMs: int(b.durationMs, b.duration_ms),
      level: int(b.level, b.level_n),
      classCode: (typeof b.classCode === 'string' && b.classCode.trim()) ? b.classCode.trim().slice(0, 16) : null,
    },
  };
}
