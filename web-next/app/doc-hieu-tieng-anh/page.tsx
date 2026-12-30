import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Đọc hiểu Tiếng Anh chuyên ngành",
  description: "Luyện đọc hiểu tiếng Anh chuyên ngành CNTT: đọc đoạn văn theo chủ đề, chọn đáp án, nộp bài rồi xem đáp án đúng kèm giải thích.",
  path: '/doc-hieu-tieng-anh',
});

const SCRIPTS = [
  {
    src: '/trang/doc-hieu-tieng-anh.js'
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/doc-hieu-tieng-anh', searchParams);
  return <TrangCu ma="/doc-hieu-tieng-anh" html={HTML} scripts={SCRIPTS} />;
}
