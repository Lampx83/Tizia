import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Sát hạch lái xe 3D — đủ 15 hạng A1 đến DE',
  description:
    'Sân sát hạch lái xe 3D dựng theo QCVN 15:2026/BCA: xe máy, mô tô, ba bánh, ô tô số sàn và số tự động, xe tải, xe khách, xe kéo rơ moóc. Luyện từng bài, thi thử có chấm điểm, xem lái mẫu.',
  path: '/sat-hach-lai-xe',
  keywords: ['sát hạch lái xe', 'thi bằng lái xe', 'mô phỏng lái xe 3D', 'thi sa hình', 'bằng lái xe máy A1', 'bằng lái B', 'ghép xe ngang', 'ghép xe dọc', 'hạng C', 'hạng CE'],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
