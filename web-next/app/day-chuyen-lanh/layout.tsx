import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Trang này là Client Component nên KHÔNG tự export được metadata.
// Layout bọc ngoài giữ phần SEO (title, description, canonical, thẻ chia sẻ).
export const metadata: Metadata = pageMeta({
  title: 'Bảo quản vắc xin và dây chuyền lạnh — Ca trực điểm tiêm chủng',
  description:
    'Mô phỏng dây chuyền lạnh vắc xin: xếp vắc xin đúng vị trí trong tủ lạnh chuyên dụng, xử trí sự cố nhiệt độ, đọc chỉ thị nhiệt độ lọ VVM và làm thử nghiệm lắc để phát hiện vắc xin bị đông băng.',
  path: '/day-chuyen-lanh',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
