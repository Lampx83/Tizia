import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { canDangNhap, type Tham } from '@/components/trang-cu/can-dang-nhap';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Bảo tàng Công nghệ",
  description: "Bảo tàng Công nghệ tương tác: hành lang tiến hóa (paradigm lập trình, hạ tầng máy chủ→serverless, mạng 1G→6G), tủ kính thành tựu (Transformer, mật mã & blockchain, ưu thế lượng tử), bản đồ khái niệm thuật ngữ mới (AGI, RAG, Edge, DePIN…), và thẻ chuyện kể case study.",
  path: '/bao-tang-cong-nghe',
});

const SCRIPTS = [
  {
    src: '/trang/bao-tang-cong-nghe.js'
  }
];

export default async function Trang({ searchParams }: { searchParams: Tham }) {
  await canDangNhap('/bao-tang-cong-nghe', searchParams);
  return <TrangCu ma="/bao-tang-cong-nghe" html={HTML} scripts={SCRIPTS} />;
}
