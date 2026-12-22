import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Thực hành viết trang web",
  description: "Viết HTML, CSS, JavaScript và xem kết quả ngay trên trình duyệt.",
  path: '/it-web-playground',
});

const SCRIPTS = [
  {
    src: '/trang/it-web-playground.js'
  },
  {
    src: '/js/engine/state-sync.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/it-web-playground', searchParams);
  return <TrangCu ma="/it-web-playground" html={HTML} scripts={SCRIPTS} />;
}
