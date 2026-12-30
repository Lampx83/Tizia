import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Bảng theo dõi của giảng viên", "Thống kê lượt chơi, bảng xếp hạng và lỗi thường gặp của lớp.", '/dashboard');

const SCRIPTS = [
  {
    src: '/trang/dashboard.js',
    module: true
  },
  {
    src: '/js/tutor-floating.js',
    data: {
      domain: 'general'
    }
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/dashboard', searchParams);
  return <TrangCu ma="/dashboard" html={HTML} scripts={SCRIPTS} />;
}
