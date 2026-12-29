import type { Metadata, Viewport } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import '@/components/trang-cu/tro-choi-thuoc.css';

export const metadata: Metadata = pageMeta({
  title: "Pharma Sort · Phân loại thuốc theo nhóm",
  description: "Tủ nào sáng đèn thì chọn đúng hộp thuốc thuộc nhóm dược lý đó. Trò chơi phân loại thuốc cho sinh viên Dược.",
  path: '/pharma-sort',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

const SCRIPTS = [
  {
    src: '/trang/pharma-sort.js?v=1229e',
    module: true
  }
];

export default function Trang() {
  return (
    <TrangCu
      ma="/pharma-sort"
      html={HTML}
      scripts={SCRIPTS}
      tran
      css={['https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap']}
    />
  );
}
