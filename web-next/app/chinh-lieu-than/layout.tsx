import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Chỉnh liều thuốc theo chức năng thận',
  description:
    'Tính độ thanh thải creatinin theo Cockcroft–Gault, mức lọc cầu thận theo CKD-EPI 2021, phân giai đoạn bệnh thận mạn rồi chỉnh liều thuốc.',
  path: '/chinh-lieu-than',
  keywords: [
    'Cockcroft-Gault',
    'CKD-EPI 2021',
    'độ thanh thải creatinin',
    'mức lọc cầu thận',
    'chỉnh liều suy thận',
    'dược lâm sàng',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
