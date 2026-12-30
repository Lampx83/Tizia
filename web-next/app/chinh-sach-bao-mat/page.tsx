import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

// Cập nhật ngày này mỗi khi sửa nội dung bên dưới.
const UPDATED = '31/12/2026';
const CONTACT_EMAIL = 'phamxuanlam@gmail.com';

export const metadata: Metadata = pageMeta({
  title: 'Chính sách riêng tư',
  description:
    'Tizia thu thập những dữ liệu nào, dùng để làm gì, chia sẻ với ai, giữ bao lâu, và quyền của người dùng — kể cả trẻ em và cha mẹ — đối với dữ liệu của mình.',
  path: '/chinh-sach-bao-mat',
  keywords: ['chính sách riêng tư Tizia', 'bảo mật dữ liệu học sinh', 'dữ liệu cá nhân trẻ em'],
});

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <h2 className="border-b border-border pb-2 text-lg font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[15px] leading-relaxed text-foreground/90">{children}</p>
);
const UL = ({ children }: { children: React.ReactNode }) => (
  <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-foreground/90">{children}</ul>
);

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-9 py-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Chính sách riêng tư của Tizia</h1>
        <p className="text-sm text-muted-foreground">Cập nhật lần cuối: {UPDATED}</p>
        <P>
          Tizia là nơi học và luyện tập cho học sinh, sinh viên Việt Nam. Trang này nói rõ, bằng lời dễ hiểu, Tizia giữ
          những dữ liệu nào của bạn, dùng vào việc gì, và bạn có những quyền gì. Nếu bạn là học sinh nhỏ tuổi, hãy đọc
          cùng cha mẹ hoặc người giám hộ.
        </P>
      </header>

      <Section id="ai-van-hanh" title="1. Ai vận hành Tizia?">
        <P>
          Tizia do <b>Phạm Xuân Lâm</b> phát triển và vận hành. Mọi câu hỏi hoặc yêu cầu về dữ liệu cá nhân, xin gửi về{' '}
          <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </P>
      </Section>

      <Section id="du-lieu-thu-thap" title="2. Tizia thu thập những dữ liệu nào?">
        <P><b>Khi bạn tạo tài khoản và hoàn thiện hồ sơ:</b></P>
        <UL>
          <li>Tên tài khoản, tên hiển thị, vai trò (học sinh, sinh viên, giáo viên) và tuổi.</li>
          <li>Lớp (với học sinh) hoặc ngành, khoá, trường (với sinh viên); phần trường là không bắt buộc.</li>
          <li>Mật khẩu: Tizia chỉ lưu bản đã được mã hoá một chiều, không ai đọc lại được mật khẩu gốc.</li>
          <li>Email, nếu bạn đăng nhập bằng Google hoặc tự khai.</li>
        </UL>
        <P><b>Khi bạn đăng nhập bằng Google:</b> Tizia nhận từ Google tên, địa chỉ email (đã được Google xác minh), ảnh đại
          diện và mã định danh tài khoản Google của bạn. Tizia <b>không</b> xem được mật khẩu Google, danh bạ, thư hay tệp
          của bạn.</P>
        <P><b>Khi bạn học và luyện tập:</b> câu trả lời, điểm số, tiến độ bài học, kỹ năng đã đạt, điểm kinh nghiệm,
          xu, chuỗi ngày học, thành tích, thẻ ôn tập, kết quả các bài thực hành mô phỏng, và các bài code bạn nộp.</P>
        <P><b>Khi bạn dùng trợ lý AI:</b> nội dung bạn nhập vào ô hỏi. Tizia lưu lại lượt hỏi (kèm mã tài khoản và vai
          trò) để lọc nội dung không phù hợp và giữ chất lượng.</P>
        <P><b>Khi bạn gửi góp ý:</b> nội dung góp ý, trang bạn đang xem, cỡ màn hình, ảnh chụp trang và tệp bạn đính kèm.
          Hãy đừng gửi mật khẩu hay thông tin nhạy cảm của người khác trong góp ý.</P>
        <P><b>Dữ liệu kỹ thuật:</b> địa chỉ IP, loại trình duyệt, đường dẫn các trang đã xem và thời điểm truy cập, dùng để
          vận hành, chống lạm dụng và thống kê.</P>
      </Section>

      <Section id="muc-dich" title="3. Tizia dùng dữ liệu để làm gì?">
        <UL>
          <li>Cho bạn đăng nhập và giữ tiến độ học của bạn.</li>
          <li>Đưa bạn vào đúng trường, đúng lớp, đúng lộ trình; gợi ý bài ôn phù hợp.</li>
          <li>Chấm điểm, tính điểm thưởng và bảng xếp hạng.</li>
          <li>Đọc góp ý và sửa lỗi, cải thiện Tizia.</li>
          <li>Giữ Tizia an toàn: phát hiện đăng nhập bất thường, chặn nội dung không phù hợp với trẻ em.</li>
          <li>Thống kê chung để biết phần nào của Tizia được dùng nhiều.</li>
        </UL>
        <P>Tizia <b>không bán</b> dữ liệu cá nhân của bạn và <b>không dùng</b> dữ liệu đó để chạy quảng cáo.</P>
      </Section>

      <Section id="chia-se" title="4. Tizia chia sẻ dữ liệu với ai?">
        <P>Tizia chỉ chia sẻ khi cần để dịch vụ chạy được, và chỉ phần cần thiết:</P>
        <UL>
          <li>
            <b>Google</b>: để bạn đăng nhập bằng Google, và để thống kê lượt dùng bằng Google Analytics. Với thống kê,
            Tizia gửi sự kiện như “đã nộp bài”, “đã mở khoá huy hiệu” kèm mã số tài khoản (một con số), không kèm tên hay
            email.
          </li>
          <li>
            <b>Codelab</b>: hệ thống chấm bài lập trình mà Tizia kết nối khi bạn làm bài code. Codelab nhận mã nguồn bạn nộp
            và mã số tài khoản của bạn.
          </li>
          <li>
            <b>Dịch vụ đọc to (giọng đọc)</b>: khi tính năng giọng đọc nâng cao được bật, câu chữ cần đọc có thể được gửi
            tới nhà cung cấp giọng đọc (FPT.AI) để chuyển thành âm thanh. Văn bản gửi đi không kèm thông tin tài khoản.
          </li>
          <li>
            <b>OpenAI</b>: chỉ khi bạn chủ động chọn mô hình GPT ở Nhà thuốc 3D (xem ngay bên dưới danh sách này).
          </li>
          <li>
            <b>Công cụ AI hỗ trợ bên vận hành</b>: góp ý của người dùng có thể được đọc và phân loại với sự hỗ trợ của
            trợ lý AI (hiện là Claude của Anthropic) để xử lý nhanh hơn. Vì vậy, đừng đưa thông tin nhạy cảm vào góp ý.
          </li>
          <li>
            <b>Cơ quan nhà nước có thẩm quyền</b>, khi pháp luật Việt Nam yêu cầu bằng văn bản.
          </li>
        </UL>
        <P>
          Phần lớn tính năng AI của Tizia chạy bằng mô hình ngôn ngữ do bên vận hành quản lý, nội dung hỏi không rời khỏi
          hệ thống đó. Ngoại lệ duy nhất: ở Nhà thuốc 3D, nếu bạn <b>tự chọn</b> mô hình GPT, nội dung cuộc trò chuyện đó
          sẽ được gửi tới OpenAI để trả lời. Bạn không chọn thì không có gì được gửi.
        </P>
      </Section>

      <Section id="cookie" title="5. Cookie và bộ nhớ trên trình duyệt">
        <UL>
          <li><b>Cần để Tizia chạy</b>: cookie đăng nhập (tizia_sid, giữ tối đa 30 ngày), cookie chống giả mạo yêu cầu
            (tizia_csrf), cookie trong lúc đăng nhập Google (tizia_oauth, 10 phút), cookie nhớ trường bạn đang vào.</li>
          <li><b>Thống kê</b>: cookie định danh ẩn danh của Tizia (tizia_anon_id, 1 năm). Google Analytics được đặt ở chế
            độ <b>từ chối lưu cookie phân tích và quảng cáo</b>, nên Tizia không dùng cookie của Google để theo dõi bạn
            qua các trang web khác.</li>
          <li>Tizia cũng lưu lựa chọn giao diện (sáng/tối) ngay trong trình duyệt của bạn.</li>
        </UL>
        <P>Bạn có thể xoá cookie bất kỳ lúc nào trong cài đặt trình duyệt; khi đó bạn sẽ phải đăng nhập lại.</P>
      </Section>

      <Section id="tre-em" title="6. Trẻ em">
        <P>
          Tizia có phần dành cho trẻ mầm non, tiểu học và trung học. Theo pháp luật Việt Nam, người dưới 16 tuổi là trẻ em
          và việc xử lý dữ liệu cá nhân của trẻ cần có sự đồng ý của <b>cha mẹ hoặc người giám hộ</b>.
        </P>
        <UL>
          <li>Nếu bạn dưới 16 tuổi, hãy đăng ký và dùng Tizia khi đã được cha mẹ hoặc người giám hộ đồng ý.</li>
          <li>Khi người dưới 16 tuổi đăng ký, Tizia yêu cầu cha mẹ hoặc người giám hộ xác nhận và lưu thời điểm xác nhận.</li>
          <li>Tizia chỉ hỏi những thông tin cần cho việc học (tuổi, lớp) và không yêu cầu địa chỉ nhà, số điện thoại hay
            giấy tờ tuỳ thân của trẻ.</li>
          <li>Cha mẹ hoặc người giám hộ có thể yêu cầu xem, sửa hoặc xoá toàn bộ dữ liệu của con bằng cách gửi email tới
            địa chỉ ở mục 1; vui lòng nêu tên tài khoản của con.</li>
          <li>Nếu phát hiện một trẻ đã dùng Tizia mà chưa được cha mẹ đồng ý, chúng tôi sẽ xoá tài khoản đó khi được báo.</li>
        </UL>
      </Section>

      <Section id="luu-tru" title="7. Dữ liệu được giữ bao lâu và bảo vệ thế nào?">
        <UL>
          <li>Dữ liệu tài khoản và học tập được giữ khi tài khoản còn hoạt động, để bạn không mất tiến độ.</li>
          <li>Phiên đăng nhập tự hết hạn sau 30 ngày.</li>
          <li>Tizia có bản sao lưu định kỳ trên máy chủ để phòng sự cố. Dữ liệu đã xoá có thể còn nằm trong các bản sao
            lưu này một thời gian ngắn cho tới khi bản sao lưu cũ bị thay thế.</li>
          <li>Khi tài khoản bị xoá, Tizia xoá hồ sơ, tiến độ học, điểm, thông báo, yêu cầu góp ý (kèm tệp đính kèm) và các
            lịch sử gắn với tài khoản. Với các bài thực hành nghiên cứu (như Nhà thuốc), chúng tôi gỡ liên kết với tài khoản;
            nếu bạn cũng muốn xoá cả tên hay mã sinh viên đã tự gõ trong bài, hãy nêu rõ trong email yêu cầu ở mục 8.</li>
          <li>Kết nối tới Tizia dùng HTTPS. Mật khẩu được mã hoá một chiều. Chỉ quản trị viên được giao quyền, và giáo
            viên đối với học sinh trong lớp của mình, mới xem được dữ liệu người dùng; các thao tác quản trị có ghi nhật ký.</li>
        </UL>
        <P>
          Không hệ thống nào an toàn tuyệt đối. Nếu xảy ra sự cố làm lộ dữ liệu cá nhân, chúng tôi sẽ thông báo cho người
          bị ảnh hưởng và cơ quan có thẩm quyền theo quy định của pháp luật.
        </P>
      </Section>

      <Section id="quyen" title="8. Quyền của bạn">
        <P>Bạn (hoặc cha mẹ, người giám hộ nếu bạn là trẻ em) có quyền:</P>
        <UL>
          <li>Biết Tizia đang giữ dữ liệu nào của bạn và xin một bản sao.</li>
          <li>Sửa dữ liệu chưa đúng (tên hiển thị, tuổi, lớp, ngành, email…).</li>
          <li>Yêu cầu xoá tài khoản và dữ liệu gắn với tài khoản, hoặc hạn chế việc dùng dữ liệu.</li>
          <li>Rút lại sự đồng ý đã cho, kể cả sự đồng ý của cha mẹ hoặc người giám hộ đối với tài khoản của trẻ.</li>
          <li>Khiếu nại với cơ quan có thẩm quyền nếu cho rằng dữ liệu của mình bị xử lý sai.</li>
        </UL>
        <P>
          Hãy gửi yêu cầu về{' '}
          <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, nêu tên tài khoản
          và việc bạn cần. Chúng tôi có thể hỏi thêm để chắc rằng đúng người dùng tài khoản đó yêu cầu, và sẽ trả lời sớm
          nhất có thể, không quá 15 ngày.
        </P>
      </Section>

      <Section id="thay-doi" title="9. Khi chính sách thay đổi">
        <P>
          Khi có thay đổi quan trọng, chúng tôi sẽ cập nhật ngày ở đầu trang này và thông báo trên Tizia. Nếu bạn vẫn tiếp
          tục dùng Tizia sau khi chính sách mới có hiệu lực, nghĩa là bạn đã đọc và chấp nhận nội dung mới.
        </P>
      </Section>

      <p className="border-t border-border pt-4 text-sm text-muted-foreground">
        <Link href="/" className="text-primary hover:underline">← Về trang chủ Tizia</Link>
      </p>
    </div>
  );
}
