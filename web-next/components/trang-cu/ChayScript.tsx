'use client';

import { useEffect } from 'react';

export type Script = { src: string; module?: boolean; data?: Record<string, string>; khi?: [string, string] }; // khi: chỉ nạp nếu localStorage[khoá] đúng giá trị này

declare global {
  interface Window { __trangCu?: string; __trangCuDaChay?: string }
}

export default function ChayScript({ ma, scripts }: { ma: string; scripts: Script[] }) {
  useEffect(() => {
    if (window.__trangCuDaChay === ma) return; // StrictMode gọi hai lần
    if (window.__trangCu !== ma || window.__trangCuDaChay) { location.reload(); return; }
    window.__trangCuDaChay = ma;
    (async () => {
      for (const s of scripts) {
        if (s.khi && localStorage.getItem(s.khi[0]) !== s.khi[1]) continue;
        await new Promise<void>((xong) => {
          const e = document.createElement('script');
          e.src = s.src;
          if (s.module) e.type = 'module'; else e.async = false;
          for (const [k, v] of Object.entries(s.data ?? {})) e.dataset[k] = v;
          e.onload = () => xong();
          e.onerror = () => { console.error('Không tải được', s.src); xong(); };
          document.body.appendChild(e);
        });
      }
    })();
  }, [ma, scripts]);
  return null;
}
