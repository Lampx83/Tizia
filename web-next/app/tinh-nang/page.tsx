import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Tính năng của Tizia",
  description: "Mô phỏng 3D, trợ lý AI, bài học và trò chơi trên Tizia, xem trong một trang.",
  path: '/tinh-nang',
});

export default function Trang() {
  return <TrangCu ma="/tinh-nang" html={HTML} scripts={[]} />;
}
