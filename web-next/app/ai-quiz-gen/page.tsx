import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import AiQuizGenClient from './AiQuizGenClient';

export const metadata: Metadata = pageMeta({
  title: 'Tạo câu hỏi trắc nghiệm bằng AI',
  description:
    'Nhập chủ đề, chọn lớp và môn, AI soạn từ 3 đến 15 câu hỏi trắc nghiệm có đáp án. Thầy cô xem trước rồi đăng lên kho bài chung của Tizia.',
  path: '/ai-quiz-gen',
});

export default function AiQuizGenPage() {
  return (
    <div className="space-y-6">
      <AiQuizGenClient />
      <section className="max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">Cách tạo một bộ câu hỏi</h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Gõ chủ đề càng cụ thể càng tốt, ví dụ “Phép cộng hai chữ số có nhớ trong phạm vi 100” thay vì “Toán lớp 2”.</li>
          <li>Chọn lớp, môn, độ khó, ngôn ngữ và số câu, từ 3 đến 15 câu.</li>
          <li>Đọc lại từng câu và đáp án đã đánh dấu, sửa tiêu đề và mô tả rồi mới đăng.</li>
        </ol>
        <h2 className="pt-2 text-base font-semibold text-foreground">Dùng bộ câu hỏi ở đâu</h2>
        <p>Đăng lên kho bài chung để học sinh tự luyện, hoặc mở Live Quiz để cả lớp cùng trả lời trong giờ học.</p>
        <p>AI có thể sai đáp án. Thầy cô nên kiểm tra với sách giáo khoa trước khi giao cho học sinh.</p>
      </section>
    </div>
  );
}
