import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Vườn dược liệu 3D — Nhận diện cây thuốc Việt Nam',
  description: 'Vườn 28 cây thuốc trồng theo điều kiện sống, đúng tỉ lệ kích thước. Bấm vào cây để phóng to, xoay xem từ ngọn tới rễ, đọc tên khoa học, họ và bộ phận dùng.',
  path: '/herb-garden-3d',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
