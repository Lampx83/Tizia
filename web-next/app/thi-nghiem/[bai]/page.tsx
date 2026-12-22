import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMeta } from '@/lib/seo';
import { THI_NGHIEM } from '@/lib/thi-nghiem';
import LabMount from './LabMount';

type P = { params: Promise<{ bai: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(THI_NGHIEM).map((bai) => ({ bai }));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { bai } = await params; const b = THI_NGHIEM[bai]; if (!b) return {};
  return pageMeta({ title: `${b.ten} — thí nghiệm 3D`, description: `${b.mo} Thí nghiệm ${b.nhom} 3D chạy ngay trên trình duyệt, miễn phí.`, path: `/thi-nghiem/${bai}`, keywords: [b.ten.toLowerCase(), 'thí nghiệm ảo', 'mô phỏng 3D', b.nhom.toLowerCase()] });
}

export default async function Page({ params }: P) {
  const { bai } = await params; const b = THI_NGHIEM[bai]; if (!b) notFound();
  return <><h1 className="sr-only">{b.ten}: thí nghiệm {b.nhom} 3D</h1><p className="sr-only">{b.mo}</p><LabMount bai={bai} ten={b.ten} ve={b.ve} noiDung={!!b.noiDung} /></>;
}
