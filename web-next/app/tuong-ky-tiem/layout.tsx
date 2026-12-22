import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Pha thuốc tiêm và kiểm tra tương kỵ',
  description:
    'Buồng pha thuốc tiêm ảo: chọn dung môi hoàn nguyên, tính nồng độ, pha loãng vào dịch truyền và phát hiện tương kỵ khi truyền cùng đường.',
  path: '/tuong-ky-tiem',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
