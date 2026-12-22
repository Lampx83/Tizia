import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Đố vui trực tiếp: người dẫn", "Mở phòng đố vui trực tiếp cho lớp.", '/live-quiz/host');

const SCRIPTS = [
  {
    src: '/trang/live-quiz-host.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/live-quiz/host', searchParams);
  return <TrangCu ma="/live-quiz/host" html={HTML} scripts={SCRIPTS} />;
}
