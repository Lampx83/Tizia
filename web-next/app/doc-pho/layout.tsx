import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Đọc phổ — xác định nhóm chức và cấu trúc',
  description:
    'Tập đọc phổ hồng ngoại, tử ngoại và cộng hưởng từ proton: gán từng đỉnh hồng ngoại cho nhóm chức, đổi nhóm thế để xem đỉnh hấp thụ dịch chuyển, đọc độ dịch chuyển hoá học, tích phân và quy tắc n+1, rồi chọn cấu trúc đúng từ dữ liệu phổ.',
  path: '/doc-pho',
  keywords: [
    'đọc phổ hồng ngoại',
    'phổ IR nhóm chức',
    'phổ tử ngoại khả kiến',
    'phổ cộng hưởng từ proton',
    'quy tắc n+1',
    'độ dịch chuyển hoá học',
    'kiểm nghiệm định tính thuốc',
    'mô phỏng dược',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
