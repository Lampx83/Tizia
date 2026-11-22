'use client';

// Chọn hộp góp ý: Feedback Hub (hub dùng chung + widget) hay hộp "Ban điều hành AI" cũ.
//
// Server quyết định qua GET /api/feedback-config (xem server/contexts/feedback-hub): bật khi .env có đủ
// FEEDBACK_HUB_URL/PROJECT/SECRET. Quyết định lúc CHẠY, không lúc build → bật/tắt chỉ cần restart server,
// không phải build lại Next; có sự cố thì bỏ khoá là quay về hộp cũ ngay.
//
// Giữ nguyên quy tắc hiển thị của nút cũ: chỉ hiện khi người dùng đang TRONG một trường (resolveSchoolDomain),
// kèm domain đó làm ngữ cảnh góp ý. Chưa đăng nhập thì /api/feedback-token trả 401 và widget tự im.

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import SuggestionFab from './SuggestionFab';
import { resolveSchoolDomain } from '@/lib/request-board';

type HubCfg = { enabled: boolean; hub?: string; project?: string };

type FeedbackHubApi = {
  init: (o: Record<string, unknown>) => void;
  open: () => void;
  hideFab: (hidden: boolean) => void;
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
  const domainRef = useRef(domain);
  domainRef.current = domain;

  useEffect(() => {
    const init = () => {
      window.FeedbackHub?.init({
        project,
        hub,
        tokenUrl: '/api/feedback-token',
        position: 'bottom-left', // cùng góc với nút 🏛️ cũ
        locale: 'vi',
        getContext: () => ({ extra: { domain: domainRef.current || null } }),
      });
      window.FeedbackHub?.hideFab(!domainRef.current);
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

  // Ngoài trường thì ẩn nút nổi (queue-safe: widget nhớ trạng thái nếu chưa khởi tạo xong).
  useEffect(() => {
    window.FeedbackHub?.hideFab(!domain);
  }, [domain]);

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
