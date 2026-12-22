import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Đố vui trực tiếp", "Nhập mã phòng để vào đố vui cùng lớp.", '/live-quiz/join');

const SCRIPTS = [
  {
    src: '/trang/live-quiz-join.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/live-quiz/join', searchParams);
  return <TrangCu ma="/live-quiz/join" html={HTML} scripts={SCRIPTS} />;
}
