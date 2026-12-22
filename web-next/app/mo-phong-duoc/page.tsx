import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { tiziaFetch } from '@/lib/tizia';
import s from './tuong.module.css';

export const metadata: Metadata = pageMeta({
  title: 'Phòng mô phỏng trường Dược',
  description:
    'Các phòng mô phỏng và công cụ của trường Dược trên Tizia: kiểm nghiệm, bào chế, dược lâm sàng, nhà thuốc GPP, vườn dược liệu và trung tâm mô phỏng OSCE.',
  path: '/mo-phong-duoc',
});

// Danh mục lấy từ DB (collection 'pharm-sim-index'); ảnh chụp từ chính phòng đó
// nằm ở public/sim-thumb/<mã trang>.jpg. Phòng chưa có ảnh thì nằm trong nút "Thêm".
type SimItem = { id: string; name: string; href: string };

// Phòng chủ yếu là chữ và bảng, chưa có hình đáng xem: để trong nút "Thêm".
const CHU = new Set(['chinh-lieu-than', 'soi-don', 'L3-3-tuong-tac', 'sap-xep-hub', 'GC07-osce-championship', 'day-chuyen-lanh', 'do-hoa-tan', 'do-on-dinh', 'theo-doi-inr']);

const maAnh = (href: string) => href.replace(/^\//, '').split('?')[0].replace(/\.html$/, '');
const coFile = (ten: string) => existsSync(join(/* turbopackIgnore: true */ process.cwd(), 'public', 'sim-thumb', ten));
const coAnh = (href: string) => !CHU.has(maAnh(href)) && coFile(`${maAnh(href)}.jpg`);
const duongAnh = (href: string) => `/sim-thumb/${maAnh(href)}${coFile(`${maAnh(href)}@2x.jpg`) ? '@2x' : ''}.jpg`;

export default async function MoPhongDuocPage() {
  const res = await tiziaFetch<{ items: SimItem[] }>('/api/content/pharm-sim-index');
  const items = res.data?.items ?? [];
  const anh = items.filter((x) => coAnh(x.href));
  const khac = items.filter((x) => !coAnh(x.href));
  return (
    <div className={s.trang}>
      <div className={s.dau}>
        <a className={s.ve} href="/school?domain=pharmacy" aria-label="Về trường Dược">←</a>
        <h1>Phòng mô phỏng trường Dược</h1>
        {/* <a> chứ không phải <Link>: nhiều phòng nạp bộ dựng 3D riêng qua importmap */}
        {khac.length ? (
          <details className={s.them}>
            <summary>Thêm {khac.length} phòng</summary>
            <nav>{khac.map((x) => <a key={x.id} href={x.href}>{x.name}</a>)}</nav>
          </details>
        ) : null}
      </div>
      {anh.length ? (
        <div className={s.luoi} style={{ '--cot': Math.ceil(anh.length / 5) } as CSSProperties}>
          {anh.map((x) => (
            <a key={x.id} href={x.href}>
              <img src={duongAnh(x.href)} alt="" loading="lazy" width={512} height={320} />
              <span>{x.name}</span>
            </a>
          ))}
        </div>
      ) : <p className={s.loi}>Chưa tải được danh sách phòng. Thử tải lại trang.</p>}
    </div>
  );
}
