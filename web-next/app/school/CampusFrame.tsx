'use client';

import { useEffect, useState } from 'react';

// Khung iframe khuôn viên 3D — tài nguyên do Express phục vụ,
// truy cập qua đường tuyệt đối /campus-proto/... (Next fallback proxy sang :8041/:8042).
// Port lại hành vi inline <script> của public/school.html:99-134:
//   • src = campus-proto/campus-3d.html?domain=<dom> (bản 2.5D b-iso-canvas.html nay chỉ dùng cho trình sửa)
//   • GA4 school_enter khi vào trang + campus_building_click khi bấm toà nhà
//   • banner cảnh báo khi truy cập qua HTTP IP LAN (webcam bị chặn)

declare global {
  interface Window {
    tiziaTrack?: (event: string, params?: Record<string, unknown>) => void;
  }
}

export default function CampusFrame({ domain }: { domain: string }) {
  const [lanWarning, setLanWarning] = useState<string | null>(null);

  useEffect(() => {
    // Banner nếu không phải secure context (LAN HTTP) — webcam modes won't work.
    if (
      !window.isSecureContext &&
      location.hostname !== 'localhost' &&
      location.hostname !== '127.0.0.1'
    ) {
      setLanWarning(location.host);
    }

    // GA4: vào trang trường (school_enter là 1 bước trong funnel mặc định).
    try {
      window.tiziaTrack?.('school_enter', { domain });
    } catch {}

    function onMessage(e: MessageEvent) {
      const d = e.data as { type?: string; building?: string; id?: string } | null;
      if (!d || (d.type !== 'campus-enter' && d.type !== 'campus-building')) return;
      // Bấm vào toà nhà trong khuôn viên.
      try {
        window.tiziaTrack?.('campus_building_click', {
          domain,
          building: String(d.building || d.id || '').slice(0, 40),
        });
      } catch {}
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [domain]);

  return (
    <>
      {lanWarning && (
        <div
          style={{
            position: 'absolute',
            zIndex: 40,
            left: 16,
            right: 16,
            top: 64,
            background: '#4a3208',
            border: '1px solid #fbbf24',
            color: '#fde68a',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          ⚠️ <b>Đang truy cập qua HTTP IP LAN</b> ({lanWarning}). Chrome chặn webcam ngoài
          HTTPS/localhost — các mode webcam tự chuyển sang chuột/touch.
        </div>
      )}
      <div
        id="campus-frame-wrap"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
        }}
      >
        <iframe
          id="campus-frame"
          title="Khuôn viên trường"
          loading="lazy"
          src={`/campus-proto/campus-3d.html?domain=${encodeURIComponent(domain)}`}
          style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
        />
      </div>
    </>
  );
}
