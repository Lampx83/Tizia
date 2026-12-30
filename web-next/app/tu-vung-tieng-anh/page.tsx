import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import TuVungTiengAnhClient from './tu-vung-tieng-anh-client';

// Server Component chỉ giữ metadata SEO; toàn bộ tương tác (flashcard SRS, quiz,
// nghe, viết, chấm câu/bài qua AI) nằm trong client component.
export const metadata: Metadata = pageMeta({
  title: '📚 Từ vựng Tiếng Anh chuyên ngành',
  description:
    'Học từ vựng tiếng Anh chuyên ngành CNTT, Y tế, Giáo dục, Kinh doanh bằng thẻ ghi nhớ có phiên âm, trắc nghiệm, luyện nghe viết và chấm bài bằng AI.',
  path: '/tu-vung-tieng-anh',
});

export default function TuVungTiengAnhPage() {
  return <TuVungTiengAnhClient />;
}
