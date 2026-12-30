import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang là Client Component nên không tự export metadata được; layout giữ phần SEO.
export const metadata: Metadata = pageMeta({
  title: 'Thử độ hoà tan — Mô phỏng phép thử giải phóng hoạt chất',
  description: 'Lắp phép thử độ hoà tan (thiết bị, môi trường, tốc độ quay), chạy đủ số cốc, xét ba giai đoạn chấp nhận và so hồ sơ hoà tan với thuốc đối chiếu bằng hệ số f2.',
  path: '/do-hoa-tan',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
