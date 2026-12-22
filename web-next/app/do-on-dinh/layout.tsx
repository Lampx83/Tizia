import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang mô phỏng là Client Component nên không tự export được metadata.
export const metadata: Metadata = pageMeta({
  title: 'Độ ổn định và tuổi thọ thuốc — Mô phỏng buồng vi khí hậu',
  description:
    'Đặt mẫu vào buồng vi khí hậu ở điều kiện dài hạn, trung gian và lão hoá cấp tốc, tua thời gian, vẽ hồi quy hàm lượng theo thời gian và suy tuổi thọ bằng cận dưới khoảng tin cậy 95 % một phía.',
  path: '/do-on-dinh',
  keywords: [
    'độ ổn định thuốc',
    'tuổi thọ thuốc',
    'buồng vi khí hậu',
    'vùng khí hậu IVb',
    'Arrhenius',
    'ICH Q1A',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
