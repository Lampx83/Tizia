import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang mô phỏng là Client Component nên không tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Cân phân tích và pha dung dịch chuẩn — Mô phỏng kiểm nghiệm',
  description:
    'Tập cân chính xác trên cân phân tích 4 số lẻ và pha dung dịch chuẩn gốc: chỉnh thăng bằng, trừ bì, khối lượng cân tối thiểu theo USP <41>, tráng cốc, đọc mặt khum ngang tầm mắt và tính sai số nồng độ.',
  path: '/can-phan-tich',
  keywords: [
    'cân phân tích',
    'khối lượng cân tối thiểu',
    'bình định mức',
    'dung dịch chuẩn gốc',
    'kiểm nghiệm thuốc',
    'mô phỏng dược',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
