import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TrangCu from '@/components/trang-cu/TrangCu';
import { HTML } from './noi-dung';
import './trang.css';

export const metadata: Metadata = pageMeta({
  title: "Thực hành nghiệp vụ nhà thuốc GPP",
  description: "Mô phỏng 2D thực hành 4 nghiệp vụ nhà thuốc đạt chuẩn GPP: nhận biết & phân loại, kiểm nhập, bảo quản – sắp xếp, kiểm kê & thu hồi. Đề tài NCKH Trường CĐ Y tế Hà Nội.",
  path: '/gpp',
});

const SCRIPTS = [
  {
    src: '/js/gpp/app.js?v=gpp0906a',
    module: true
  }
];

export default function Trang() {
  return <TrangCu ma="/gpp" html={HTML} scripts={SCRIPTS} />;
}
