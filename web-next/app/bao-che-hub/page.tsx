import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { tiziaFetch } from '@/lib/tizia';
import KeThuoc, { type Bai } from './KeThuoc';
import s from './bao-che.module.css';

export const metadata: Metadata = pageMeta({
  title: 'Phòng bào chế: 21 bài thực hành 3D',
  description:
    'Chọn một thành phẩm trên kệ rồi tự tay bào chế trong phòng thí nghiệm 3D: nhũ tương, hỗn dịch, thuốc tiêm, thuốc nhỏ mắt, thuốc mỡ, thuốc đặt, siro, thuốc bột, thuốc cốm, viên nang, viên nén.',
  path: '/bao-che-hub',
});

export default async function BaoCheHubPage() {
  const res = await tiziaFetch<{ items: { id: string; name: string }[] }>('/api/content/baoche-lessons');
  const items: Bai[] = (res.data?.items ?? []).map((x) => ({ id: x.id, ten: x.name.replace(/^Thuốc (nhỏ|đặt|cốm|bột|viên)/, (_, t: string) => t[0].toUpperCase() + t.slice(1)).replace(/ hydroclorid$/, '') }));
  return (
    <div className={s.trang}>
      <div className={s.dau}>
        <a className={s.ve} href="/space?b=gmp&domain=pharmacy" aria-label="Về xưởng bào chế">←</a>
        <h1>Phòng bào chế</h1>
        <a className={s.ban} href="/compounding-lab">Bàn pha chế tự do</a>
      </div>
      <KeThuoc items={items} />
    </div>
  );
}
