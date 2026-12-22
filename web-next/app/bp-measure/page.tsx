import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import LabMount from '../thi-nghiem/[bai]/LabMount';
import '../thi-nghiem/thi-nghiem.css';

export const metadata: Metadata = pageMeta({ title: 'Đo huyết áp 3D', description: 'Bơm bao đo, xả từ từ, nghe tiếng đập Korotkoff để xác định huyết áp tâm thu và tâm trương.', path: '/bp-measure' });

export default function Page() {
  return <LabMount bai="do-huyet-ap" ten="Đo huyết áp" ve={['pharmacy', 'clinic']} ma="bp-measure" />;
}
