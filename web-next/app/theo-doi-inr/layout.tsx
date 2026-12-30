import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Chỉnh liều warfarin theo INR',
  description:
    'Phòng khám chống đông ảo: mỗi tuần chọn liều warfarin, tìm nguyên nhân làm lệch INR, xử trí khi INR quá cao và chấm điểm theo thời gian trong khoảng đích.',
  path: '/theo-doi-inr',
  keywords: [
    'INR',
    'warfarin',
    'phòng khám chống đông',
    'khoảng đích INR',
    'tương tác warfarin',
    'vitamin K',
    'dược lâm sàng',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
