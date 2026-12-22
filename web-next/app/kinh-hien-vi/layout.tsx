import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Kính hiển vi ảo — soi bột dược liệu định danh',
  description:
    'Soi tiêu bản bột dược liệu như trên kính thật: đổi vật kính 10×–40×–100×, lấy nét bằng ốc đại cấp và vi cấp, chỉnh tụ quang và chắn sáng, đo kích thước vi thể bằng thước trắc vi thị kính rồi định danh theo đặc điểm vi học.',
  path: '/kinh-hien-vi',
  keywords: [
    'kính hiển vi ảo',
    'soi bột dược liệu',
    'kiểm nghiệm dược liệu',
    'đặc điểm vi học',
    'calci oxalat cầu gai',
    'hạt tinh bột',
    'tế bào đá',
    'mô phỏng dược',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
