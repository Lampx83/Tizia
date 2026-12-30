import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Bảng theo dõi học tập", "Phụ huynh theo dõi việc học của con: streak hằng ngày, tier League tuần, mastery năng lực 207 kỹ năng GDPT 2018.", '/parent/dashboard');

const SCRIPTS = [
  {
    src: '/trang/parent-dashboard.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/parent/dashboard', searchParams);
  return <TrangCu ma="/parent/dashboard" html={HTML} scripts={SCRIPTS} />;
}
