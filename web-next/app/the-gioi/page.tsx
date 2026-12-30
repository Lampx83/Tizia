import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TheGioi from './TheGioi';

export const metadata: Metadata = pageMeta({
  title: 'Thế giới Tizia: vũ trụ học tập 3D',
  description: 'Điều khiển robot của bạn đi giữa mười đảo trường, gặp bạn bè đang học và bước thẳng vào hơn một trăm phòng mô phỏng 3D. Chạy ngay trên trình duyệt, có chế độ kính VR.',
  path: '/the-gioi',
  keywords: ['vũ trụ học tập ảo', 'eduverse', 'metaverse giáo dục', 'thế giới 3D', 'học qua mô phỏng', 'VR giáo dục'],
});

const TRUONG: [string, string][] = [['preschool', 'Mầm non'], ['primary', 'Tiểu học'], ['secondary', 'THCS'], ['highschool', 'THPT'], ['language', 'Ngoại ngữ'], ['it', 'CNTT'], ['pharmacy', 'Dược'], ['medicine', 'Y – Điều dưỡng'], ['economics', 'Kinh tế'], ['safety', 'An toàn – Cứu nạn'], ['driving', 'Lái xe']];

export default function Page() {
  return (
    <>
      <h1 className="sr-only">Thế giới Tizia</h1>
      <TheGioi />
      {/* nút Đề nghị nằm đúng chỗ cần điều khiển trên máy cảm ứng */}
      <style>{'@media (max-width: 720px), (pointer: coarse) { #sgf-fab { display: none !important; } }'}</style>
      <nav className="sr-only" aria-label="Các trường">{TRUONG.map(([d, t]) => <a key={d} href={`/school?domain=${d}`}>{t}</a>)}</nav>
    </>
  );
}
