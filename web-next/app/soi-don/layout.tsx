import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Soi đơn thuốc — Phát hiện vấn đề dùng thuốc (DRP)',
  description:
    'Mô phỏng soi đơn thuốc ngoại trú tại nhà thuốc GPP: đọc hồ sơ người bệnh, đánh dấu từng vấn đề dùng thuốc theo 10 nhóm DRP, đề xuất can thiệp và kiểm cả yêu cầu hình thức của đơn.',
  path: '/soi-don',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
