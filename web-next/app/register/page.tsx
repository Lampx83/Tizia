'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { registerRequest } from '@/lib/auth-client';
import { UserPlus } from 'lucide-react';
import OAuthButtons from '@/components/OAuthButtons';
import ChaMeXacNhan, { canChaMe } from '@/components/ChaMeXacNhan';

const ROLES = [
  { id: 'pupil', label: '🎒 Học sinh (K-12)' },
  { id: 'student', label: '🎓 Sinh viên' },
];

function RegisterForm() {
  const params = useSearchParams();
  const ret = params.get('return');
  const retQuery = ret ? `?return=${encodeURIComponent(ret)}` : '';

  const [f, setF] = useState({ username: '', displayName: '', password: '', role: 'student', age: '' });
  const [chaMe, setChaMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const res = await registerRequest({
      username: f.username.trim(), displayName: f.displayName.trim() || f.username.trim(),
      password: f.password, role: f.role, age: Number(f.age),
      ...(canChaMe(f.age) ? { parentConfirm: chaMe } : {}),
    });
    if (res.ok) {
      // Sau đăng ký thường vào /complete-profile (khai ngành/lớp) — trang này còn ở
      // vanilla (fallback), redirect vẫn chạy bình thường qua cửa Next.
      window.location.replace(res.redirectTo || ret || '/');
    } else {
      setErr(res.error || 'Đăng ký thất bại');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader className="text-center">
          <div className="text-4xl">🌌</div>
          <h1 className="text-2xl font-semibold leading-none tracking-tight">Tạo tài khoản Tizia</h1>
          <CardDescription>Chọn vai trò để vào đúng vũ trụ học tập của bạn</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((r) => (
                <button key={r.id} type="button" onClick={() => set('role', r.id)}
                        className={cn('rounded-md border px-2 py-2 text-xs font-medium transition',
                          f.role === r.id ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground')}>
                  {r.label}
                </button>
              ))}
            </div>
            <p className="-mt-2 text-xs text-muted-foreground">Giáo viên, giảng viên: tài khoản do quản trị Tizia cấp, không tự đăng ký.</p>
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium">Tài khoản</label>
              <Input id="username" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={32} placeholder="a-z, 0-9, _ . -"
                     value={f.username} onChange={(e) => set('username', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="text-sm font-medium">Tên hiển thị</label>
              <Input id="displayName" autoComplete="nickname" placeholder="Tên bạn muốn hiện" value={f.displayName} onChange={(e) => set('displayName', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium">Mật khẩu</label>
                <Input id="password" autoComplete="new-password" type="password" required minLength={6} placeholder="≥ 6 ký tự"
                       value={f.password} onChange={(e) => set('password', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="age" className="text-sm font-medium">Tuổi</label>
                <Input id="age" inputMode="numeric" type="number" required min={3} max={100} placeholder="3–100"
                       value={f.age} onChange={(e) => set('age', e.target.value)} />
              </div>
            </div>

            {canChaMe(f.age) && <ChaMeXacNhan v={chaMe} on={setChaMe} />}

            {err && <p className="rounded-md bg-destructive/15 px-3 py-2 text-sm text-destructive">{err}</p>}

            <p className="text-xs text-muted-foreground">
              Bằng việc tạo tài khoản, bạn xác nhận đã đọc{' '}
              <Link href="/chinh-sach-bao-mat" className="text-primary hover:underline">Chính sách riêng tư</Link>. Người dưới
              16 tuổi cần cha mẹ hoặc người giám hộ xác nhận.
            </p>

            <Button type="submit" className="w-full" disabled={busy}>
              <UserPlus className="mr-2 h-4 w-4" /> {busy ? 'Đang tạo…' : 'Tạo tài khoản'}
            </Button>
          </form>

          <div className="mt-4"><OAuthButtons retQuery={retQuery} verb="Đăng ký" /></div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Đã có tài khoản?{' '}
            <Link href={`/login${retQuery}`} className="font-medium text-primary hover:underline">Đăng nhập</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<h1 className="py-16 text-center text-2xl font-semibold">Tạo tài khoản Tizia</h1>}>
      <RegisterForm />
    </Suspense>
  );
}
