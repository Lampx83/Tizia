import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import LabMount from '../thi-nghiem/[bai]/LabMount';
import '../thi-nghiem/thi-nghiem.css';

export const metadata: Metadata = pageMeta({ title: 'Cấp phát thuốc theo năm đúng 3D', description: 'Đếm đủ số viên theo đơn, so nhãn với đơn trước khi giao thuốc.', path: '/dispense' });

export default function Page() {
  return <LabMount bai="cap-phat" ten="Cấp phát thuốc" ve={['pharmacy', 'gpp']} ma="dispense" />;
}
