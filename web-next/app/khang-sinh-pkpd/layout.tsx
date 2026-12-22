import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Chỉ số dược động học/dược lực học của kháng sinh — tối ưu chế độ liều',
  description:
    'Vẽ đường cong nồng độ kháng sinh cùng ngưỡng ức chế tối thiểu của vi khuẩn, đo phần trăm thời gian trên ngưỡng, nồng độ đỉnh trên ngưỡng và diện tích dưới đường cong trên ngưỡng; thử truyền kéo dài, dồn liều và theo dõi nồng độ vancomycin trong máu.',
  path: '/khang-sinh-pkpd',
  keywords: [
    'PK/PD kháng sinh',
    'fT>MIC',
    'Cmax/MIC',
    'AUC/MIC',
    'truyền kéo dài beta-lactam',
    'theo dõi nồng độ vancomycin',
    'dược lâm sàng',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
