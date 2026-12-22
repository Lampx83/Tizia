import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import LabMount from '../thi-nghiem/[bai]/LabMount';
import '../thi-nghiem/thi-nghiem.css';

export const metadata: Metadata = pageMeta({ title: 'Pha loãng dung dịch 3D', description: 'Hút dung dịch gốc, thêm nước đến vạch bình định mức để được nồng độ cần pha.', path: '/dilution' });

export default function Page() {
  return <LabMount bai="pha-loang" ten="Pha loãng dung dịch" ve={['pharmacy', 'lab_qc']} ma="dilution" />;
}
