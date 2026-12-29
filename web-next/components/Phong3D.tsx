import Link from 'next/link';
import { THI_NGHIEM } from '@/lib/thi-nghiem';
import { PHONG_KHAC } from '@/lib/bai-3d.mjs';

// Lối vào phòng 3D cùng nội dung với bài đang học: ảnh chụp từ chính phòng đó, bấm là vào.
const ten = (ma: string) => THI_NGHIEM[ma]?.ten ?? (PHONG_KHAC as Record<string, string>)[ma] ?? ma;
// `tu`: trang đang đứng, để nút quay lại trong phòng đưa về đúng bài.
const duong = (ma: string, tu: string) => (THI_NGHIEM[ma] ? `/thi-nghiem/${ma}?tu=${tu}` : `/${ma}`);

export default function Phong3D({ phong, tu, nho = false }: { phong: string[]; tu: string; nho?: boolean }) {
  if (!phong.length) return null;
  const cot = nho ? 'grid-cols-2 sm:grid-cols-4' : phong.length > 1 ? 'grid-cols-2' : 'grid-cols-1';
  return (
    <nav aria-label="Phòng 3D cùng nội dung" className={`grid gap-3 ${cot}`}>
      {phong.map((ma) => (
        <Link key={ma} href={duong(ma, tu)} prefetch={false} className="group block overflow-hidden rounded-xl border bg-card">
          <span className={`block overflow-hidden bg-muted ${nho ? 'aspect-[8/5]' : phong.length > 1 ? 'aspect-[8/5] sm:aspect-[2/1]' : 'aspect-[2/1] sm:aspect-[3/1]'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/sim-thumb/${ma}.jpg`}
              alt=""
              width={512}
              height={320}
              loading={nho ? 'lazy' : 'eager'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
            />
          </span>
          {/* Tên nằm dưới ảnh để không che mô hình */}
          <span className="block px-3 py-2 text-sm font-semibold leading-snug group-hover:text-primary">
            {!nho && phong.length === 1 ? `Vào phòng 3D: ${ten(ma)}` : ten(ma)}
          </span>
        </Link>
      ))}
    </nav>
  );
}
