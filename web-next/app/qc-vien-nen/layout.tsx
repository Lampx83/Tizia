import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang mô phỏng là Client Component nên không tự export được metadata.
export const metadata: Metadata = pageMeta({
  title: 'Kiểm nghiệm viên nén — Chạy trọn bộ chỉ tiêu một lô',
  description:
    'Mô phỏng kiểm nghiệm viên nén: độ đồng đều khối lượng 20 viên, độ rã trên giỏ 6 ống, độ cứng, độ mài mòn và độ đồng đều hàm lượng với giá trị chấp nhận AV, rồi tổng hợp phiếu kiểm nghiệm đạt hay không đạt.',
  path: '/qc-vien-nen',
  keywords: [
    'kiểm nghiệm viên nén',
    'độ đồng đều khối lượng',
    'độ rã',
    'độ mài mòn',
    'giá trị chấp nhận AV',
    'dược điển',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
