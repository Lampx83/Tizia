import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Kết quả thực hành — Pharmacomm", "Kết quả một lượt thực hành tư vấn thuốc.", '/pharmacomm-ket-qua');

const SCRIPTS = [
  {
    src: '/trang/pharmacomm-ket-qua.js',
    module: true
  }
];

export default function Trang() {
  return <TrangCu ma="/pharmacomm-ket-qua" html={HTML} scripts={SCRIPTS} />;
}
