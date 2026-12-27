import type { Metadata, Viewport } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Pharma Sort · Phân loại thuốc theo nhóm",
  description: "Mỗi lượt một nhóm dược lý sáng lên — tìm trong lưới những thuốc thuộc nhóm đó và kéo vào cột. Trò chơi phân loại thuốc cho sinh viên Dược.",
  path: '/pharma-sort',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false };

const SCRIPTS = [
  {
    src: '/trang/pharma-sort.js?v=2',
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
      css={['https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@700;800;900&display=swap']}
    />
  );
}
