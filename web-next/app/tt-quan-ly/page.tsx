import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Quản lý Nhà thuốc thực hành", "Giảng viên quản lý danh sách lớp và kết quả Nhà thuốc thực hành.", '/tt-quan-ly');

const SCRIPTS = [
  {
    src: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
  },
  {
    src: '/trang/tt-quan-ly.js?v=3'
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/tt-quan-ly', searchParams);
  return <TrangCu ma="/tt-quan-ly" html={HTML} scripts={SCRIPTS} />;
}
