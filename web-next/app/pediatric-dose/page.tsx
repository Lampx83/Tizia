import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import LabMount from '../thi-nghiem/[bai]/LabMount';
import '../thi-nghiem/thi-nghiem.css';

export const metadata: Metadata = pageMeta({ title: 'Tính liều cho trẻ em 3D', description: 'Tính liều theo cân nặng của bé rồi kéo pít tông hút đúng số mL thuốc.', path: '/pediatric-dose' });

export default function Page() {
  return <LabMount bai="hut-thuoc" ten="Tính liều cho trẻ em" ve={['pharmacy', 'clinic']} ma="pediatric-dose" />;
}
