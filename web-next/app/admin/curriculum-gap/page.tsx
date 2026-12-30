import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Độ phủ chương trình học", "Độ phủ nội dung theo môn và lớp.", '/admin/curriculum-gap');

const SCRIPTS = [
  {
    src: '/trang/admin-curriculum-gap.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/admin/curriculum-gap', searchParams);
  return <TrangCu ma="/admin/curriculum-gap" html={HTML} scripts={SCRIPTS} />;
}
