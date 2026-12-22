import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'PK/PD kháng sinh — tối ưu chế độ liều',
  description:
    'Vẽ đường cong nồng độ kháng sinh cùng ngưỡng MIC, đo T>MIC, Cmax/MIC, AUC/MIC; thử truyền kéo dài, dồn liều và theo dõi nồng độ vancomycin.',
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
