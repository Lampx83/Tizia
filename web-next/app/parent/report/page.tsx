import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Báo cáo tuần", "Báo cáo học tập hằng tuần của con.", '/parent/report');

const SCRIPTS = [
  {
    src: '/trang/parent-report.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/parent/report', searchParams);
  return <TrangCu ma="/parent/report" html={HTML} scripts={SCRIPTS} />;
}
