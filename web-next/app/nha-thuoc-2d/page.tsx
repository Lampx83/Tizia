import type { Metadata, Viewport } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "An Tâm Pharma · Nhà thuốc Thực hành 2D",
  description: "Nhà thuốc thực hành 2D An Tâm Pharma — mô phỏng trực quan mặt tiền và nội thất chuẩn GPP: quầy chữ L, hệ tủ Rx/OTC/sản phẩm không phải thuốc, bấm để xem danh mục.",
  path: '/nha-thuoc-2d',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

const SCRIPTS = [
  {
    src: '/trang/nha-thuoc-2d.js'
  }
];

export default function Trang() {
  return <TrangCu tieuDe="Nhà thuốc 2D" ma="/nha-thuoc-2d" html={HTML} scripts={SCRIPTS} tran />;
}
