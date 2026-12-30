import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Sửa nội dung học", "Sửa câu hỏi và lý thuyết của các môn học.", '/admin-curriculum');

const SCRIPTS = [
  {
    src: '/trang/admin-curriculum.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/admin-curriculum', searchParams);
  return <TrangCu ma="/admin-curriculum" html={HTML} scripts={SCRIPTS} />;
}
