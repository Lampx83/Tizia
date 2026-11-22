'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isExamPath } from '@/lib/feedback-hub-paths';

/**
 * Mục "Góp ý cho Tizia" trong menu tài khoản (SiteHeader). Chỉ hiện khi widget Feedback Hub đã nạp xong
 * (server bật hub + người dùng đã đăng nhập) và không ở trang thi. Widget bắt cú bấm qua thuộc tính
 * data-feedbackhub-open (xem FeedbackSwitch). Hub tắt thì mục này không bao giờ hiện — Tizia dùng nút 🏛️ cũ.
 */
export default function FeedbackMenuItem({ onClick }: { onClick?: () => void }) {
  const [ready, setReady] = useState(false);
  const pathname = usePathname() ?? '';
  // Mục nằm trong dropdown nên mỗi lần mở menu mới được dựng lại → đọc trạng thái widget đúng lúc đó.
  useEffect(() => {
    setReady(Boolean((window as unknown as { FeedbackHub?: { __loaded?: boolean } }).FeedbackHub?.__loaded));
  }, []);
  if (!ready || isExamPath(pathname)) return null;
  return (
    <button
      type="button"
      data-feedbackhub-open
      onClick={onClick}
      className="block w-full rounded-md px-3 py-2 text-left transition-colors hover:bg-foreground/5"
    >
      💡 Góp ý cho Tizia
    </button>
  );
}
