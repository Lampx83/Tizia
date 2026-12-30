'use client';

import { useCallback, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export type FamilyChild = {
  id: number;
  username: string;
  display_name: string;
  role?: string;
  grade: number | null;
  school_name: string | null;
  plan?: string;
  plan_expires_at?: number | null;
};

export type FamilyLinkWait = { id: number; username: string; status: 'cho' | 'tu_choi' };
export type FamilyParent = { id: number; username: string; display_name: string; status: 'cho' | 'dong_y' | 'tu_choi' };

export type FamilyMe = {
  children?: FamilyChild[];
  pending?: FamilyLinkWait[];
  parents?: FamilyParent[];
  can_be_parent: boolean;
  parent_plan?: string;
  message?: string;
};

// Nhãn gói giữ nguyên bản gốc.
const PLAN_LABEL: Record<string, string> = {
  guest: 'Khách',
  free: 'Miễn phí',
  plus: 'Plus',
  pro: 'Pro',
};

function gradeLabel(grade: number | null): string {
  if (grade == null) return '—';
  if (grade === 0) return 'Mầm non';
  return 'Lớp ' + grade;
}

export default function FamilyClient({ initial }: { initial: FamilyMe }) {
  const [data, setData] = useState<FamilyMe>(initial);
  const [username, setUsername] = useState('');
  const [addMsg, setAddMsg] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/family/me', { credentials: 'same-origin' });
      const d: FamilyMe = await r.json();
      setData(d);
    } catch {
      /* giữ dữ liệu cũ nếu lỗi mạng */
    }
  }, []);

  const unlinkChild = useCallback(
    async (childId: number) => {
      if (!confirm('Bỏ link tài khoản con này? Gói sẽ ngừng chia sẻ.')) return;
      await fetch('/api/family/unlink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ childId }),
      });
      refresh();
    },
    [refresh],
  );

  const respond = useCallback(
    async (linkId: number, accept: boolean) => {
      await fetch('/api/family/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ linkId, accept }),
      });
      refresh();
    },
    [refresh],
  );

  const onAdd = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const uname = username.trim();
      setAddMsg(null);
      setBusy(true);
      try {
        const r = await fetch('/api/family/link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ childUsername: uname }),
        });
        const d: {
          child?: { username: string };
          message?: string;
          error?: string;
        } = await r.json();
        if (r.ok && d.child) {
          setAddMsg({
            text: `Đã gửi yêu cầu tới @${d.child.username}. Khi con đồng ý, bạn mới xem được kết quả học.`,
            kind: 'ok',
          });
          setUsername('');
          refresh();
        } else {
          setAddMsg({ text: '⚠️ ' + (d.message || d.error || ''), kind: 'err' });
        }
      } catch {
        setAddMsg({ text: '⚠️ Lỗi mạng. Thử lại.', kind: 'err' });
      } finally {
        setBusy(false);
      }
    },
    [username, refresh],
  );

  const planName = `Gói ${PLAN_LABEL[data.parent_plan ?? ''] || data.parent_plan || 'Miễn phí'}`;
  const planSub = data.can_be_parent
    ? data.message
    : 'Tài khoản Học sinh không thể làm phụ huynh. Đổi vai trò sang Sinh viên hoặc Giảng viên.';

  const children = data.children ?? [];
  const pending = data.pending ?? [];
  const parents = data.parents ?? [];

  return (
    <>
      {/* Thẻ gói: chỉ người có thể làm phụ huynh mới cần. */}
      {data.can_be_parent && (
      <div
        className="rounded-xl px-6 py-5 text-white"
        style={{ background: 'linear-gradient(135deg, #0ea5e9, #22c55e)' }}
      >
        <div className="text-[22px] font-extrabold">{planName}</div>
        <div className="mt-1 text-sm opacity-90">{planSub}</div>
      </div>
      )}

      {/* Người muốn làm phụ huynh của tôi: tôi quyết định ai được xem. */}
      {(parents.length > 0 || !data.can_be_parent) && (
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-base font-semibold">Phụ huynh của tôi</h3>
            {parents.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ai liên kết.</p>}
            {parents.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-2 border-b border-border py-3 last:border-0">
                <div className="min-w-0 flex-1 text-sm">
                  <b>{p.display_name}</b> @{p.username}
                  <div className="text-muted-foreground">
                    {p.status === 'dong_y' ? 'Đang xem được kết quả học của bạn' : p.status === 'cho' ? 'Muốn xem kết quả học của bạn' : 'Bạn đã từ chối'}
                  </div>
                </div>
                {p.status !== 'dong_y' && <Button type="button" onClick={() => respond(p.id, true)}>Đồng ý</Button>}
                {p.status !== 'tu_choi' && (
                  <Button type="button" variant="outline" onClick={() => respond(p.id, false)}>
                    {p.status === 'dong_y' ? 'Ngừng cho xem' : 'Từ chối'}
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Thêm con — ẩn khi không thể làm phụ huynh (như bản gốc). */}
      {data.can_be_parent && (
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-3 text-base font-semibold">Thêm con</h3>
            <form className="flex gap-2" onSubmit={onAdd}>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Tên đăng nhập tài khoản con (vd: lampx-con1)"
                required
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={busy}
                className="font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #0ea5e9, #22c55e)' }}
              >
                + Link
              </Button>
            </form>
            {addMsg && (
              <div
                className={
                  'mt-2 text-sm ' +
                  (addMsg.kind === 'ok' ? 'text-green-600' : 'text-red-600')
                }
              >
                {addMsg.text}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Danh sách con đã link. */}
      {data.can_be_parent && (
      <Card>
        <CardContent className="p-5">
          <h3 className="mb-3 text-base font-semibold">Con đã link</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Tên hiển thị', 'Tài khoản', 'Lớp', 'Trường', ''].map((h, i) => (
                    <th
                      key={i}
                      className="border-b border-border px-2 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {!data.can_be_parent ? (
                  <tr>
                    <td colSpan={5} className="px-2 py-6 text-center italic text-muted-foreground">
                      —
                    </td>
                  </tr>
                ) : children.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-2 py-6 text-center italic text-muted-foreground">
                      Chưa link con nào.
                    </td>
                  </tr>
                ) : (
                  children.map((c) => (
                    <tr key={c.id}>
                      <td className="border-b border-border px-2 py-3">
                        <b>{c.display_name}</b>
                      </td>
                      <td className="border-b border-border px-2 py-3">@{c.username}</td>
                      <td className="border-b border-border px-2 py-3">{gradeLabel(c.grade)}</td>
                      <td className="border-b border-border px-2 py-3">{c.school_name || '—'}</td>
                      <td className="border-b border-border px-2 py-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-auto border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => unlinkChild(c.id)}
                        >
                          Bỏ link
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {pending.map((c) => (
            <div key={c.id} className="flex items-center gap-2 border-t border-border py-3 text-sm">
              <span className="flex-1">
                @{c.username}: {c.status === 'cho' ? 'đang chờ con đồng ý' : 'con đã từ chối'}
              </span>
              {c.status === 'cho' && (
                <Button type="button" variant="outline" size="sm" onClick={() => unlinkChild(c.id)}>Huỷ yêu cầu</Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      )}
    </>
  );
}
