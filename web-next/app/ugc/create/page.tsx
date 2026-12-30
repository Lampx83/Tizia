import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Tạo nhiệm vụ mới", "Tự soạn thử thách học tập.", '/ugc/create');

const SCRIPTS = [
  {
    src: '/trang/ugc-create.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/ugc/create', searchParams);
  return <TrangCu ma="/ugc/create" html={HTML} scripts={SCRIPTS} />;
}
