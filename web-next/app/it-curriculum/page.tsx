import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Chương trình đào tạo Cử nhân CNTT",
  description: "Chương trình đào tạo Cử nhân Công nghệ thông tin 4 năm: bậc thang tiến trình Năm 1→4, mỗi môn có lý thuyết, ví dụ code và nguồn tài nguyên tự học (w3schools, realpython…).",
  path: '/it-curriculum',
});

const SCRIPTS = [
  {
    src: '/trang/it-curriculum.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/it-curriculum', searchParams);
  return <TrangCu ma="/it-curriculum" html={HTML} scripts={SCRIPTS} />;
}
