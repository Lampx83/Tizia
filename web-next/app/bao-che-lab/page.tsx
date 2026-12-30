import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu, { THREE_MAP } from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Phòng Bào chế — Thực hành theo giáo trình",
  description: "Thực hành bào chế 21 thành phẩm trong phòng thí nghiệm 3D theo giáo trình.",
  path: '/bao-che-lab',
});

const SCRIPTS = [
  {
    src: '/js/pharmacy/baoche/lab.js?v=9',
    module: true
  }
];

export default function Trang() {
  return <TrangCu ma="/bao-che-lab" html={HTML} scripts={SCRIPTS} tran importmap={THREE_MAP} />;
}
