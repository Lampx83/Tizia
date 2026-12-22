import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Phân tích hoa 3D — thực hành Thực vật dược',
  description:
    'Bàn mổ hoa 3D cho sinh viên Dược: xoay hoa, dùng kẹp tách từng vòng, bổ dọc, cắt ngang bầu, rồi viết hoa thức, chọn hoa đồ và định họ cho 14 cây thuốc như dừa cạn, cà độc dược, ích mẫu, sen, riềng.',
  path: '/phan-tich-hoa',
  keywords: ['phân tích hoa', 'thực vật dược', 'hoa thức', 'hoa đồ', 'thực hành thực vật', 'mô hình hoa 3D', 'định họ thực vật', 'cây thuốc'],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
