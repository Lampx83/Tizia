'use client';

import { useEffect, useState } from 'react';
import type { Provider } from '@/lib/auth-client';

// Nút "Đăng nhập / Đăng ký bằng …" cho các nhà cung cấp SSO mà server đã cấu hình (/api/auth/providers).
// Chưa cấu hình nhà cung cấp nào thì không vẽ gì — trang đăng nhập/đăng ký giữ nguyên như cũ.
// Dùng chung cho /login và /register. `retQuery` là "?return=…" (đã mã hoá) hoặc chuỗi rỗng.

function GoogleLogo() {
  // Logo "G" 4 màu theo hướng dẫn thương hiệu của Google.
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-[18px] w-[18px]">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function OAuthButtons({ retQuery = '', verb = 'Đăng nhập' }: { retQuery?: string; verb?: string }) {
  const [providers, setProviders] = useState<Provider[]>([]);

  useEffect(() => {
    fetch('/api/auth/providers')
      .then((r) => (r.ok ? r.json() : { providers: [] }))
      .then((d) => setProviders(d.providers || []))
      .catch(() => {});
  }, []);

  if (providers.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="relative py-1 text-center text-xs text-muted-foreground">
        <span className="bg-card px-2">hoặc</span>
        <span className="absolute inset-x-0 top-1/2 -z-10 border-t" />
      </div>
      {providers.map((p) =>
        p.id === 'google' ? (
          // Nút Google: nền trắng, viền xám, chữ tối — đúng hướng dẫn thương hiệu, đọc được trên nền tối của Tizia.
          <a key={p.id} href={`/api/auth/oauth/google/start${retQuery}`}
             className="flex items-center justify-center gap-2.5 rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm font-medium text-[#3c4043] transition hover:bg-[#f8f9fa]">
            <GoogleLogo /> {verb} bằng Google
          </a>
        ) : (
          <a key={p.id} href={`/api/auth/oauth/${p.id}/start${retQuery}`}
             className="flex items-center justify-center rounded-md border px-3 py-2 text-sm font-medium transition hover:bg-secondary">
            {verb} bằng {p.label}
          </a>
        ),
      )}
    </div>
  );
}
