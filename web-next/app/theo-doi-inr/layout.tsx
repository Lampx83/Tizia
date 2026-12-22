import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Phòng khám chống đông — theo dõi và chỉnh liều warfarin theo INR',
  description:
    'Mô phỏng phòng khám chống đông: mỗi tuần chọn liều warfarin cho bệnh nhân ảo, nhận ra nguyên nhân làm lệch chỉ số đông máu (kháng sinh, thuốc giảm đau, rau xanh, rượu, quên liều), xử trí khi chỉ số quá cao và chấm điểm theo tỷ lệ thời gian trong khoảng đích.',
  path: '/theo-doi-inr',
  keywords: [
    'INR',
    'warfarin',
    'phòng khám chống đông',
    'khoảng đích INR',
    'tương tác warfarin',
    'vitamin K',
    'dược lâm sàng',
  ],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
