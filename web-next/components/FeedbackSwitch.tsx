'use client';

// Chọn hộp góp ý: Feedback Hub (hub dùng chung + widget) hay hộp "Ban điều hành AI" cũ.
//
// Server quyết định qua GET /api/feedback-config (xem server/contexts/feedback-hub): bật khi .env có
// FEEDBACK_HUB_URL + FEEDBACK_HUB_SECRET (mã dự án mặc định "tizia"). Quyết định lúc CHẠY, không lúc build → bật/tắt
// chỉ cần tạo lại container, không phải build lại Next; có sự cố thì bỏ khoá là quay về hộp cũ ngay.
//
// Làm giống Limio: KHÔNG có nút nổi. Widget mở từ mục "Góp ý cho Tizia" trong menu tài khoản (FeedbackMenuItem,
// gắn data-feedbackhub-open) cho mọi người đã đăng nhập; mỗi góp ý tự kèm trang, nội dung (contentRef), trường và
// cỡ màn hình. Chưa đăng nhập thì /api/feedback-token trả 401 và widget tự im.

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import SuggestionFab from './SuggestionFab';
import { resolveSchoolDomain } from '@/lib/request-board';
import { feedbackContext } from '@/lib/feedback-hub-paths';

type HubCfg = { enabled: boolean; hub?: string; project?: string };

type FeedbackHubApi = {
  init: (o: Record<string, unknown>) => unknown;
  open: () => void;
};

declare global {
  interface Window {
    FeedbackHub?: FeedbackHubApi;
  }
}

function HubWidget({ hub, project }: { hub: string; project: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const domain = resolveSchoolDomain(pathname, params.get('domain'));
  // getContext được widget gọi lúc gửi, nên đọc domain qua ref để luôn là giá trị của trang hiện tại.
  // (resolveSchoolDomain còn ghi nhớ trường đang vào trong phiên — giữ gọi để hành vi đó không mất.)
  const domainRef = useRef(domain);
  domainRef.current = domain;

  useEffect(() => {
    const init = () => {
      Promise.resolve(window.FeedbackHub?.init({
        project,
        hub,
        tokenUrl: '/api/feedback-token',
        fab: false, // không nút nổi — mở từ mục menu (FeedbackMenuItem)
        trigger: '[data-feedbackhub-open]',
        locale: 'vi',
        getContext: () =>
          feedbackContext(location.pathname, domainRef.current, `${window.innerWidth}x${window.innerHeight}`),
      })).then((ok) => {
        // Chưa đăng nhập thì widget không dựng: giữ ẩn các nút mở hộp góp ý nằm sẵn trong trang.
        if (ok) document.querySelectorAll<HTMLElement>('[data-feedbackhub-open][hidden]').forEach((b) => { b.hidden = false; });
      });
    };
    if (window.FeedbackHub) {
      init();
      return;
    }
    const s = document.createElement('script');
    s.src = `${hub}/widget.js`;
    s.async = true;
    s.onload = init;
    // Hub không tải được thì thôi — trang vẫn chạy bình thường (widget "hỏng thì im lặng").
    document.head.appendChild(s);
  }, [hub, project]);

  // Chuông thông báo trỏ tới "#feedback" → mở ngăn góp ý ngay trên trang đang xem.
  const openFromHash = useCallback(() => {
    if (location.hash !== '#feedback') return;
    history.replaceState(null, '', location.pathname + location.search);
    window.FeedbackHub?.open();
  }, []);
  useEffect(() => {
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [openFromHash]);

  return null;
}

export default function FeedbackSwitch() {
  const [cfg, setCfg] = useState<HubCfg | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/feedback-config', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .catch(() => ({ enabled: false }))
      .then((c: HubCfg) => alive && setCfg(c));
    return () => {
      alive = false;
    };
  }, []);

  // Chờ server trả lời rồi mới vẽ — tránh nháy nút cũ rồi đổi sang widget.
  if (!cfg) return null;
  if (cfg.enabled && cfg.hub && cfg.project) return <HubWidget hub={cfg.hub} project={cfg.project} />;
  return <SuggestionFab />;
}
