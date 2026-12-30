import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Thực hành SQL",
  description: "Viết và chạy câu lệnh SQL ngay trên trình duyệt với dữ liệu mẫu.",
  path: '/it-sql-playground',
});

const SCRIPTS = [
  {
    src: '/trang/it-sql-playground.js'
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/it-sql-playground', searchParams);
  return <TrangCu ma="/it-sql-playground" html={HTML} scripts={SCRIPTS} />;
}
