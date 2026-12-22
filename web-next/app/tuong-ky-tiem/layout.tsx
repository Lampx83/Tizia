import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Pha thuốc tiêm và kiểm tra tương kỵ — Buồng pha khoa Dược bệnh viện',
  description:
    'Mô phỏng buồng pha thuốc tiêm: chọn dung môi hoàn nguyên, tính nồng độ sau pha, pha loãng vào dịch truyền, phát hiện tương kỵ dung môi và tương kỵ khi truyền cùng đường.',
  path: '/tuong-ky-tiem',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
