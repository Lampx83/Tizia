import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Sửa khuôn viên", "Chỉnh bố cục khuôn viên các trường.", '/admin/campus-editor');

const SCRIPTS = [
  {
    src: '/trang/admin-campus-editor.js',
    module: true
  },
  {
    src: '/trang/admin-campus-editor-2.js'
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/admin/campus-editor', searchParams);
  return <TrangCu ma="/admin/campus-editor" html={HTML} scripts={SCRIPTS} />;
}
