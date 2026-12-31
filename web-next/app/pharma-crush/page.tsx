import type { Metadata, Viewport } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import '@/components/trang-cu/tro-choi-thuoc.css';
import './pharma-crush.css';

export const metadata: Metadata = pageMeta({
  title: "Pharma Crush · Ghép đúng nhóm – Nhớ đúng thuốc",
  description: "Game ghép 3 học nhóm thuốc: ghép các thuốc CÙNG NHÓM TÁC DỤNG DƯỢC LÝ để ghi điểm. Ôn phân loại thuốc cho sinh viên Dược.",
  path: '/pharma-crush',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

const SCRIPTS = [
  {
    src: '/trang/pharma-crush.js?v=1231a',
    module: true
  }
];

export default function Trang() {
  return (
    <TrangCu
      tieuDe="Pharma Crush: ghép thuốc cùng nhóm tác dụng"
      ma="/pharma-crush"
      html={HTML}
      scripts={SCRIPTS}
      tran
      css={['https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap']}
    />
  );
}
