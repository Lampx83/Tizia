import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang mô phỏng là Client Component nên không tự export được metadata.
export const metadata: Metadata = pageMeta({
  title: 'Kiểm nghiệm viên nén 3D — đủ năm chỉ tiêu một lô',
  description:
    'Phòng kiểm nghiệm viên nén 3D: cân 20 viên, thử độ rã, độ cứng, độ mài mòn, độ đồng đều hàm lượng rồi lập phiếu kết luận lô đạt hay không đạt.',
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
