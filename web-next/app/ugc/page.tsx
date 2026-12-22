import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Kho nhiệm vụ tự tạo",
  description: "Khám phá quest do GV và HS tự tạo — chơi, like, hoặc tự làm quest mới. Creator được trả coin từ player.",
  path: '/ugc',
});

const SCRIPTS = [
  {
    src: '/trang/ugc.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/ugc', searchParams);
  return <TrangCu ma="/ugc" html={HTML} scripts={SCRIPTS} />;
}
