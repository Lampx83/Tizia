'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { loginRequest } from '@/lib/auth-client';
import OAuthButtons from '@/components/OAuthButtons';
import { Eye, EyeOff, LogIn } from 'lucide-react';

function LoginForm() {
  const params = useSearchParams();
  const ret = params.get('return');
  const retQuery = ret ? `?return=${encodeURIComponent(ret)}` : '';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const oauthExpired = params.get('err') === 'oauth_expired';

  // Hay gặp nhất: đã đăng nhập Google xong rồi bấm Quay lại hoặc tải lại. Khi đó đã có phiên → vào thẳng, khỏi đăng nhập lần nữa.
  useEffect(() => {
    if (!oauthExpired) return;
    let on = true;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!on) return;
        if (d?.user) window.location.replace('/');
        else setErr('Lượt đăng nhập Google đã hết hạn. Bạn bấm nút Google để thử lại nhé.');
      })
      .catch(() => { if (on) setErr('Lượt đăng nhập Google đã hết hạn. Bạn bấm nút Google để thử lại nhé.'); });
    return () => { on = false; };
  }, [oauthExpired]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const res = await loginRequest(username.trim(), password);
    if (res.ok) {
      // Trục 1: server tính redirectTo theo role/grade/major. ?return= ưu tiên.
      // Chỉ nhận đường dẫn nội bộ: chặn link đăng nhập độc hại dạng ?return=https://... hoặc javascript:...
      const safeRet = ret && /^\/(?![\/\\])/.test(ret) ? ret : null;
      window.location.replace(safeRet || res.redirectTo || '/');
    } else {
      setErr(res.error || 'Đăng nhập thất bại');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader className="text-center">
          <div className="text-4xl">🌌</div>
          <h1 className="text-2xl font-semibold leading-none tracking-tight">Đăng nhập Tizia</h1>
          <CardDescription>Vào trường học ảo của bạn</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium">Tài khoản</label>
              <Input id="username" autoComplete="username" required minLength={3} maxLength={32}
                     placeholder="ví dụ: minhanh2010" value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">Mật khẩu</label>
              <div className="relative">
                <Input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password"
                       required minLength={6} placeholder="≥ 6 ký tự" value={password}
                       onChange={(e) => setPassword(e.target.value)} className="pr-11" />
                <button type="button" onClick={() => setShowPw((s) => !s)}
                        className="absolute right-0 top-1/2 flex h-10 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {err && <p className="rounded-md bg-destructive/15 px-3 py-2 text-sm text-destructive">{err}</p>}

            <Button type="submit" className="w-full" disabled={busy}>
              <LogIn className="mr-2 h-4 w-4" /> {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </Button>
            <Button type="button" variant="secondary" className="w-full"
                    onClick={() => window.location.replace('/')}>
              👤 Tiếp tục với tài khoản khách
            </Button>
          </form>

          <div className="mt-4"><OAuthButtons retQuery={retQuery} /></div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Chưa có tài khoản?{' '}
            <Link href={`/register${retQuery}`} className="font-medium text-primary hover:underline">Đăng ký</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<h1 className="py-16 text-center text-2xl font-semibold">Đăng nhập Tizia</h1>}>
      <LoginForm />
    </Suspense>
  );
}
