import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import LabMount from '../thi-nghiem/[bai]/LabMount';
import '../thi-nghiem/thi-nghiem.css';

export const metadata: Metadata = pageMeta({ title: 'Tốc độ truyền dịch 3D', description: 'Tính số giọt mỗi phút theo y lệnh rồi vặn khoá lăn cho dịch nhỏ đúng tốc độ.', path: '/iv-infusion' });

export default function Page() {
  return <LabMount bai="truyen-dich" ten="Tốc độ truyền dịch" ve={['pharmacy', 'clinic']} ma="iv-infusion" />;
}
