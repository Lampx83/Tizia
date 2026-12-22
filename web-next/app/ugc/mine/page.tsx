import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Nhiệm vụ của tôi", "Các thử thách em đã tạo.", '/ugc/mine');

const SCRIPTS = [
  {
    src: '/trang/ugc-mine.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/ugc/mine', searchParams);
  return <TrangCu ma="/ugc/mine" html={HTML} scripts={SCRIPTS} />;
}
