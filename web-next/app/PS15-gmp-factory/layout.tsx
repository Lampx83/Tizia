import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Nhà máy GMP 3D: vận hành dây chuyền viên nén',
  description: 'Đi trong nhà máy dược 3D: từ kho, thay đồ, cân, làm cốm, dập viên, bao phim, ép vỉ, đóng gói tới duyệt xuất xưởng. Tự vận hành 14 khu, xem chênh áp và phân cấp phòng sạch.',
  path: '/PS15-gmp-factory',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
