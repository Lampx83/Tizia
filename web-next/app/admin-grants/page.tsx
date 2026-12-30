import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Cấp quyền vào trường", "Admin cấp quyền vào trường khoá cho user cụ thể: chọn user → chọn trường → grant. Override status/plan check.", '/admin-grants');

const SCRIPTS = [
  {
    src: '/trang/admin-grants.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/admin-grants', searchParams);
  return <TrangCu ma="/admin-grants" html={HTML} scripts={SCRIPTS} />;
}
