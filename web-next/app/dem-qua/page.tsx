import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import DemQuaClient from './dem-qua-client';

// Trang trò chơi tương tác (game loop client). Server component chỉ giữ metadata
// SEO; toàn bộ tương tác nằm trong client component.
export const metadata: Metadata = pageMeta({
  title: '🍎 Đếm Quả Trên Cây',
  description:
    'Trò chơi đếm số cho bé 3–5 tuổi: chạm đúng số quả táo trên cây theo lời cô, tập đếm và nhận biết số lượng ngay trên trình duyệt.',
  path: '/dem-qua',
});

export default function DemQuaPage() {
  return <DemQuaClient />;
}
