// Phần thuần của tích hợp Feedback Hub (dùng được trong component client). Xem docs/feedback-hub.md.

/** Trang làm bài thi / thi đấu: ẩn mục "Góp ý" để người học không bị xao nhãng hay mở khung nhập liệu giữa giờ thi. */
const EXAM_PREFIXES = ['/luyen-de', '/GC07-osce-championship'];
export const isExamPath = (pathname: string) =>
  EXAM_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Ngữ cảnh đính kèm mỗi góp ý để người đọc biết ngay "trang nào, bài nào, trường nào, màn hình cỡ nào" mà không
 * phải hỏi lại. `contentRef` cho trang nội dung ôn tập (/on-tap/<lớp>/<môn>/<bài>) để góp ý "sai đáp án" tìm
 * đúng bản ghi.
 */
export function feedbackContext(pathname: string, domain: string | null, viewport: string) {
  const extra: Record<string, string> = { viewport };
  if (domain) extra.domain = domain;
  let contentRef: string | undefined;
  const m = pathname.match(/^\/on-tap\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?/);
  if (m) {
    const [, grade, subject, slug] = m.map((x) => (x ? decodeURIComponent(x) : x));
    extra.grade = grade!;
    if (subject) extra.subject = subject;
    contentRef = `on-tap:${[grade, subject, slug].filter(Boolean).join('/')}`;
  }
  return { contentRef, extra };
}
