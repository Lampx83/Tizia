import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Thực hành nghiệp vụ nhà thuốc GPP",
  description: "Thực hành 4 nghiệp vụ nhà thuốc đạt chuẩn GPP: phân loại, kiểm nhập, bảo quản và sắp xếp, kiểm kê và thu hồi. Đề tài NCKH Trường CĐ Y tế Hà Nội.",
  path: '/gpp',
});

const SCRIPTS = [
  {
    src: '/js/gpp/app.js?v=gpp0906a',
    module: true
  }
];

export default function Trang() {
  return <TrangCu tieuDe="Thực hành nghiệp vụ nhà thuốc GPP" ma="/gpp" html={HTML} scripts={SCRIPTS} />;
}
