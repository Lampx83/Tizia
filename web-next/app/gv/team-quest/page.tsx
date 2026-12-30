import type { Metadata } from 'next';
import { privateMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = privateMeta("Nhiệm vụ đội", "Giáo viên tạo thử thách nhóm cho lớp.", '/gv/team-quest');

const SCRIPTS = [
  {
    src: '/trang/gv-team-quest.js',
    module: true
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/gv/team-quest', searchParams);
  return <TrangCu ma="/gv/team-quest" html={HTML} scripts={SCRIPTS} />;
}
