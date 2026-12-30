import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Ban điều hành", "Quản trị Tizia.", '/admin');

const SCRIPTS = [
  {
    src: '/js/admin-dashboard.js?v=updatedcol1',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/admin', searchParams);
  return <TrangCu ma="/admin" html={HTML} scripts={SCRIPTS} />;
}
