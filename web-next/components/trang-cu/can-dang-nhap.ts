import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export type Tham = Promise<Record<string, string | string[] | undefined>>;

/** Chưa đăng nhập thì đưa về /login rồi quay lại đúng địa chỉ. Quyền cụ thể (quản trị, giảng viên) do API kiểm. */
export async function canDangNhap(ma: string, tham: Tham) {
  const c = await cookies();
  if (c.has('tizia_sid') || c.has('tizia_admin_sid')) return;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await tham)) for (const x of [v].flat()) if (x != null) q.append(k, x);
  redirect(`/login?return=${encodeURIComponent(ma + (q.size ? `?${q}` : ''))}`);
}
