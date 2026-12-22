import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Khu giảng viên — Pharmacomm", "Giảng viên xem kết quả thực hành tư vấn thuốc.", '/pharmacomm-giang-vien');

const SCRIPTS = [
  {
    src: '/js/pharmacy/teacher-ui.js?v=ph1223',
    module: true
  }
];

export default function Trang() {
  return <TrangCu ma="/pharmacomm-giang-vien" html={HTML} scripts={SCRIPTS} />;
}
