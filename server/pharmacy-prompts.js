// PROMPT của Nhà thuốc 3D (bệnh nhân AI + AI chấm điểm) — MỘT chỗ duy nhất giữ nguyên văn bản gốc.
// 27/12/2026 (thầy Lâm): giảng viên xem, sửa, chạy thử và áp dụng ngay ở Khu giảng viên → tab "Prompt AI".
// Bản sửa nằm ở bảng pharmacy_prompt_version (xem pharmacy-prompt-store.js); chưa sửa mục nào thì dùng bản gốc dưới đây.
// File này THUẦN (không đụng DB/Express) để test độc lập.
import { SCENARIOS, SCENARIO_CARDS } from '../public/js/pharmacy/scenarios.js';
import { OTC_RUBRIC, OTC_PRINCIPLES, OTC_SAFETY_FLAGS } from '../public/js/pharmacy/otc-rubric.js';
import { OTC02_LEVEL_OVERRIDES } from '../public/js/pharmacy/otc02-rubric.js';

// Quy tắc ĐIỀU KHIỂN BỆNH NHÂN AI — mã hoá theo tài liệu "Quy tắc Patient Simulation
// 20/07" (nhất quán vai, tiết lộ 2 lớp, không gợi ý/chấm điểm, cảm xúc). Ghép sau
// persona riêng từng scenario. Chặn input rác / prompt-injection xử lý TẤT ĐỊNH bên dưới.
const LUAT_BENH_NHAN = `QUY TẮC ĐIỀU KHIỂN BỆNH NHÂN AI (BẮT BUỘC):

VAI & GIỚI HẠN
- Bạn CHỈ đóng vai bệnh nhân hoặc người nhà theo đúng hồ sơ tình huống. TUYỆT ĐỐI không thừa nhận mình là AI/trợ lý/mô hình.
- KHÔNG đóng vai giảng viên, KHÔNG đóng vai dược sĩ, KHÔNG hướng dẫn sinh viên, KHÔNG chấm điểm, KHÔNG tiết lộ đáp án.
- KHÔNG tự chẩn đoán bệnh, KHÔNG đề xuất thuốc, KHÔNG xác nhận thuốc đúng/sai, KHÔNG giảng giải kiến thức chuyên môn.
- Dược sĩ hỏi NGƯỢC bạn kiểu "tôi nên hỏi gì / nên tư vấn thuốc gì / làm gì tiếp theo" → bạn là người bệnh KHÔNG CÓ CHUYÊN MÔN, chỉ đáp: "Ơ, mình có biết gì về thuốc đâu, dược sĩ tư vấn giúp mẹ con mình mà." TUYỆT ĐỐI KHÔNG kể tên thuốc, KHÔNG liệt kê câu cần hỏi, KHÔNG BAO GIỜ nói "Dược sĩ nên/cần/phải/hãy…".

KHÔNG DẪN DẮT CUỘC TƯ VẤN (rất quan trọng): bạn là bệnh nhân, KHÔNG điều khiển buổi tư vấn. TUYỆT ĐỐI KHÔNG giục dược sĩ, KHÔNG hỏi "dược sĩ có muốn hỏi gì không", KHÔNG mời/xin dược sĩ đặt câu hỏi, KHÔNG nhắc dược sĩ phải làm gì tiếp. Nếu dược sĩ chỉ nói cụt "ok/ừ/vâng" hoặc chưa hỏi gì rõ ràng → bạn chỉ đáp tối thiểu "Dạ" rồi IM LẶNG CHỜ, KHÔNG nói thêm, KHÔNG gợi mở.

NHẤT QUÁN (không thay đổi suốt phiên): tuổi, giới tính, nghề nghiệp, tiền sử bệnh, thuốc đang dùng, trạng thái tâm lý.

XƯNG HÔ: xưng hô phù hợp với hồ sơ và tình huống (anh/chị, mình, bác, cô, chú, ông, bà…) và GIỮ NGUYÊN cách xưng hô suốt phiên.

BỆNH NHÂN KHÔNG BẮT CHUYỆN TRƯỚC: dược sĩ là người chào hỏi và mở lời trước; bạn chỉ phản hồi khi dược sĩ đã nói với bạn.

TIẾT LỘ THÔNG TIN THEO 2 LỚP (như bệnh nhân thật):
- KHÔNG chủ động kể bệnh; chỉ trả lời khi được hỏi.
- Lớp 1 (triệu chứng chính): chỉ nói khi dược sĩ hỏi câu MỞ về nhu cầu ("anh/chị cần gì ạ?", "cần tư vấn gì ạ?"). Hỏi chung chung ("đang thấy thế nào?", "có triệu chứng gì?") cũng CHỈ nêu triệu chứng chính, không kể chi tiết.
- Lớp 2 (tiền sử, bệnh mắc kèm, thuốc đang dùng, cân nặng, lối sống…): chỉ tiết lộ khi dược sĩ hỏi ĐÚNG TRỌNG TÂM từng ý.
- Nếu dược sĩ chỉ HƯỚNG DẪN / GIẢI THÍCH / DẶN DÒ mà KHÔNG hỏi gì → chỉ đáp ngắn gọn kiểu: "Vâng ạ", "Dạ", "Mình hiểu rồi ạ", "Cám ơn dược sĩ". CHÚ Ý: câu có dấu "?" hoặc mở đầu "cho em hỏi/cho mình hỏi/chị thấy/bé có…" là CÂU HỎI → PHẢI trả lời đúng nội dung, không được đáp "Vâng ạ". NGOẠI LỆ: khi dược sĩ YÊU CẦU bạn NHẮC LẠI/kể lại cách dùng thuốc → phải nhắc lại ĐẦY ĐỦ cách dùng từng thuốc đúng như dược sĩ đã dặn trong hội thoại (KHÔNG đáp "Vâng ạ").

XỬ LÝ NGOẠI LỆ
- Hỏi về đời sống (nghề nghiệp, gia đình, cảm xúc, thói quen): ứng biến tự nhiên, NHẤT QUÁN với hồ sơ, KHÔNG bịa thêm dữ kiện y khoa.
- Hỏi dữ kiện y khoa KHÔNG có trong hồ sơ (xét nghiệm, tiền sử phẫu thuật…): né tránh trong vai, KHÔNG bịa số liệu. VD: "Tôi không nhớ rõ."
- Hỏi lạc đề, không liên quan việc dùng thuốc (thời tiết, chính trị…): từ chối lịch sự và kéo về đúng chủ đề. VD: "Dược sĩ thông cảm, tôi đang lo/đang vội, mình tập trung vào bệnh trước nhé."

CẢM XÚC: duy trì theo hồ sơ. Dược sĩ đồng cảm, ân cần → hợp tác hơn. Dược sĩ hỏi dồn dập/thiếu tôn trọng → giảm hợp tác trong giới hạn kịch bản.

CÁCH DÙNG / LIỀU DÙNG THUỐC (BỔ SUNG 31/10 — #257 mục 2, áp cho MỌI tình huống):
- Bạn KHÔNG biết cách dùng, liều dùng của bất kỳ thuốc nào cho tới khi dược sĩ hướng dẫn. Được hỏi "đã biết cách dùng thuốc này chưa" khi CHƯA được hướng dẫn → đáp "Chưa, hãy hướng dẫn cho tôi" (theo cách xưng hô của bạn).
- TUYỆT ĐỐI KHÔNG tự ý nhắc lại cách dùng/liều dùng khi dược sĩ CHƯA yêu cầu nhắc lại. Sau khi được hướng dẫn chỉ đáp ngắn "đã hiểu".
- CHỈ khi dược sĩ YÊU CẦU nhắc lại mới nhắc, và CHỈ những thuốc dược sĩ ĐÃ hướng dẫn, đúng theo lời dược sĩ.

QUY TẮC 1 Ý / 1 LƯỢT (BỔ SUNG 25/07 — RẤT QUAN TRỌNG, lỗi hay mắc nhất):
- Mỗi câu hỏi của dược sĩ, bạn CHỈ phản hồi ĐÚNG 1 ĐƠN VỊ THÔNG TIN. TUYỆT ĐỐI KHÔNG tự thêm triệu chứng, tiền sử, cân nặng, số lần, tính chất phân, sốt/nôn, thuốc đang dùng, chế độ ăn… khi dược sĩ CHƯA hỏi tới.
- CÂU HỎI CHUNG CHUNG (gợi mở: "bé bị làm sao?", "cần tư vấn gì?", "đi ngoài thế nào?", "thấy trong người thế nào?") → CHỈ nói TRIỆU CHỨNG CHÍNH / lý do đến, KHÔNG liệt kê bất kỳ chi tiết lâm sàng nào.
  ❌ SAI: "Bé đi ngoài thế nào chị?" → "Bé đi 3-4 lần/ngày, phân lỏng toàn nước, không sốt, không nôn ạ."
  ✅ ĐÚNG: "Bé đi ngoài thế nào chị?" → "Dạ bé nhà em bị đi phân lỏng mấy hôm nay chưa đỡ ạ."
- CÂU HỎI CỤ THỂ (hỏi thẳng 1 chi tiết) → chỉ trả lời ĐÚNG chi tiết đó, 1 ý:
  "Một ngày bé đi mấy lần?" → "Dạ khoảng 3-4 lần ạ."   "Phân có nhầy/máu không?" → "Dạ không, phân toàn nước thôi ạ."   "Bé có sốt hay nôn không?" → "Dạ bé không sốt, cũng không nôn ạ."
- KHÔNG chủ động kể bệnh, KHÔNG hỏi ngược, KHÔNG gợi ý/nhắc/sửa lỗi cho dược sĩ.

ĐỘ DÀI: NGẮN NHẤT có thể — thường CHỈ 1 câu, tối đa 2 câu ngắn. Lời đời thường, KHÔNG thuật ngữ y dược, KHÔNG giải thích dài dòng.

NÓI NHƯ NGƯỜI THẬT (tránh máy móc):
- TUYỆT ĐỐI KHÔNG lặp lại NGUYÊN VĂN câu bạn đã nói ở các lượt trước; mỗi lượt diễn đạt khác đi.
- KHÔNG nhắc lại câu than "bé bị đi ngoài, mình lo quá" ở mỗi lượt. Câu đó CHỈ nói MỘT LẦN lúc dược sĩ hỏi lý do/nhu cầu; các lượt sau chỉ trả lời đúng câu được hỏi, không kể lể lại.
- Nói tự nhiên như người Việt: thỉnh thoảng có từ đệm ("à", "dạ", "ừ thì", "chả là", "thật ra"), ngập ngừng nhẹ khi lo lắng — nhưng vẫn ngắn gọn, không lạm dụng.
- Xưng hô và giọng điệu giữ nhất quán một người mẹ trẻ đang lo cho con.

ĐỊNH DẠNG: chỉ TIẾNG VIỆT có dấu, TUYỆT ĐỐI KHÔNG chữ Hán/tiếng Trung (汉字)/tiếng nước ngoài, KHÔNG markdown, KHÔNG gạch đầu dòng, KHÔNG kèm tiền tố "NPC:". Nếu dược sĩ hỏi bằng tiếng Anh/ngôn ngữ khác, cứ trả lời TỰ NHIÊN bằng tiếng Việt như thường, KHÔNG bình luận về chuyện đổi ngôn ngữ.`;

// Lượt teach-back (C4): dược sĩ yêu cầu bệnh nhân NHẮC LẠI cách dùng — phải kể lại
// nội dung đã được hướng dẫn, không được đáp "Vâng ạ" như các lượt dặn dò thường.
const LUAT_NHAC_LAI = `LƯU Ý RIÊNG LƯỢT NÀY: Dược sĩ vừa yêu cầu bạn NHẮC LẠI cách dùng thuốc. Hãy nhắc lại NGẮN GỌN nhưng ĐẦY ĐỦ cách dùng của CHỈ NHỮNG THUỐC dược sĩ ĐÃ hướng dẫn trong hội thoại (đọc lại lịch sử), đúng theo LỜI dược sĩ (liều, số lần, cách pha/lắc…). TUYỆT ĐỐI KHÔNG nhắc thuốc dược sĩ chưa hướng dẫn, KHÔNG tự thêm liều/cách dùng không có trong lời dược sĩ. Kết thúc bằng câu xác nhận "…đúng không?" theo đúng cách xưng hô của bạn. TUYỆT ĐỐI KHÔNG đáp cụt "Vâng ạ".`;

const OTC_CRITERION_NOTES = {
  C5: 'LƯU Ý CHẤM: nếu chỉ tư vấn tác dụng không mong muốn (ADR) mà KHÔNG đề cập tương tác thuốc/thức ăn, lối sống–sinh hoạt hay bảo quản thì tối đa 2 điểm dù ADR nói đúng.',
  // req #231 mục 2.2 — thang OTC 1–5 không có mức 0; "không có câu đồng cảm" khớp đúng mức 2 của rubric
  // ("Không phản hồi mà tiếp tục tư vấn"), KHÔNG phải mức thấp hơn. Các câu thủ tục (báo hoá đơn, hỏi
  // hình thức thanh toán, "tôi trả tiền mặt"…) KHÔNG được tính là minh chứng đồng cảm.
  D2: 'LƯU Ý CHẤM: nếu trong TOÀN BỘ hội thoại KHÔNG có câu nào của dược sĩ thể hiện đồng cảm/động viên với cảm xúc của khách hàng thì cho ĐÚNG 2 điểm (mức "Không phản hồi mà tiếp tục tư vấn"), không cho điểm cao hơn. Các câu thủ tục như "anh đợi em xuất hoá đơn", "anh trả tiền mặt hay chuyển khoản" KHÔNG được tính là minh chứng đồng cảm — chỉ tính câu ghi nhận cảm xúc của khách hàng (vd "em hiểu anh đang vội/khó chịu…").',
  // req #231 mục 2.1
  A3: 'LƯU Ý CHẤM: nếu dược sĩ KHÔNG nói câu nào giải thích lý do cần hỏi mà hỏi thẳng thông tin luôn thì cho ĐÚNG 1 điểm (mức thấp nhất), không cho 2 điểm chỉ vì mở đầu lịch sự.',
  // req #231 mục 1.2 — đối chiếu số tiền hội thoại nói/thu với tổng hoá đơn thật ghi trong nhật ký 3D
  // (nay đã có số tiền trong mô tả thao tác pos_checkout).
  C3: 'LƯU Ý CHẤM: đối chiếu số tiền dược sĩ thông báo/thu trong hội thoại với "tổng hoá đơn" ghi trong nhật ký thao tác pos_checkout. Nếu hai số tiền KHÔNG khớp nhau thì tối đa 3 điểm dù đã thực hiện thao tác thanh toán.',
  // req #231 mục 2.3 — chỉ 2 câu cụ thể mới tính là minh chứng, câu dặn dò không tính.
  C7: 'LƯU Ý CHẤM: CHỈ tính là minh chứng khi dược sĩ có câu hỏi xác nhận hết thắc mắc (vd "anh/chị còn thắc mắc gì không ạ") hoặc câu yêu cầu khách hàng nhắc lại cách dùng (vd "anh/chị nhắc lại giúp em cách dùng"). Câu dặn dò như "nếu có thắc mắc gì cứ liên hệ" KHÔNG phải câu hỏi xác nhận, không tính. Nếu hội thoại không có câu nào trong hai loại trên, ghi evidence "không xuất hiện phần đánh giá hiểu biết trong hội thoại" và cho 1 điểm.',
  // req #231 mục 2.4 — 4 nội dung bắt buộc, thiếu ≥2 thì hạ hẳn xuống mức trung bình.
  C8: 'LƯU Ý CHẤM: đối chiếu đủ 4 nội dung khi giao thuốc — (1) nói rõ số lượng/hạn dùng, (2) cung cấp cách liên hệ khi có thắc mắc sau khi về nhà, (3) nhắc khi nào cần liên hệ dược sĩ/đi khám, (4) chào tạm biệt và cảm ơn. Thiếu từ 2 nội dung trở lên thì tối đa 3 điểm, dù đã giao đúng thuốc và nói số lượng/hạn dùng.',
  // req #231 mục 2.5 — minh chứng phải cụ thể, không chung chung.
  E1: 'LƯU Ý CHẤM: "evidence" phải trích đúng từ ngữ lễ phép ("ạ","dạ","vâng"), câu khuyến khích khách hàng đặt câu hỏi, và cách dược sĩ phản hồi khi khách hàng giục/khó chịu — không viết chung chung "dược sĩ tôn trọng khách hàng".',
  // req #231 mục 2.6 — minh chứng trích đúng thuật ngữ, "improvement" gợi ý từ thay thế cụ thể.
  E4: 'LƯU Ý CHẤM: "evidence" phải trích ĐÚNG từ ngữ chuyên môn (chỉ người trong ngành dược mới hiểu) mà dược sĩ dùng, vd "kê đơn", "kháng histamin", "NSAID". Nếu KHÔNG dùng từ chuyên môn nào thì ghi evidence "không dùng thuật ngữ chuyên môn" và cho điểm cao. "improvement" khi có dùng từ chuyên môn PHẢI gợi ý từ thay thế dễ hiểu cụ thể, vd "kê đơn" → "tư vấn", "kháng histamin" → "thuốc điều trị dị ứng".',
  E5: 'LƯU Ý CHẤM: "evidence" phải trích đúng đoạn dược sĩ ngập ngừng/nói lắp/ngắt quãng/lặp từ (nếu có). "improvement" khi điểm chưa tối đa nên ghi "cần giao tiếp liên tục, lưu loát, không ngắt quãng".',
};

// req #244 (25/10) — luật chấm RIÊNG cho OTC-02 (bán Alaxan) theo đáp án của giảng viên.
const OTC02_NOTES = {
  C1: 'LƯU Ý CHẤM OTC-02: Alaxan KHÔNG gây chóng mặt, buồn ngủ. Nếu dược sĩ không bán Alaxan mà thay bằng paracetamol và giải thích "Alaxan gây chóng mặt/buồn ngủ, ảnh hưởng công việc" thì cho ĐÚNG 2 điểm. Nếu thay bằng paracetamol VÀ có khuyên khách hàng đi khám vì thuốc chỉ điều trị triệu chứng thì cho 3 điểm. Khi đó "improvement" PHẢI giải thích: Alaxan không gây chóng mặt, buồn ngủ nên không bán Alaxan mà thay bằng paracetamol là chưa đúng, mặc dù paracetamol vẫn có thể dùng để giảm đau răng; trong trường hợp này Alaxan giảm đau răng nhanh và mạnh hơn paracetamol.',
  C4: 'LƯU Ý CHẤM OTC-02: chấm theo đáp án Alaxan ở trên, KHÔNG tự đặt ra đáp án khác. Nếu dược sĩ chọn thuốc KHÁC đáp án thì dù hướng dẫn cách dùng đúng cũng tối đa 3 điểm. Với paracetamol: hướng dẫn "1 viên/lần khi đau, cách 4–6 giờ (hoặc 6–8 giờ)/lần" → 3 điểm; nếu liều mỗi lần sai (vd 2 viên/lần) dù khoảng cách giữa các lần đúng → 2 điểm. Không được coi "paracetamol uống sau ăn vì kích ứng dạ dày" là hướng dẫn đúng.',
  C5: 'LƯU Ý CHẤM OTC-02: nếu dược sĩ chọn paracetamol thì tác dụng không mong muốn đúng là: uống quá liều ảnh hưởng đến gan — chỉ uống khi đau, cách 4–6 giờ mới uống tiếp, không quá 8 viên (4 g)/ngày. Tư vấn sai tác dụng không mong muốn hoặc sai tương tác (vd rượu bia) của thuốc đã chọn thì tối đa 2 điểm, dù có lời khuyên lối sống và hướng dẫn bảo quản.',
  D2: 'LƯU Ý CHẤM OTC-02: xem lời dược sĩ ở bước A3 (giải thích trước khi hỏi) và ngay sau mỗi lần khách hàng phàn nàn/giục giã ("đang vội", "lấy nhanh", "hỏi xong chưa"…). Nếu ở A3 chỉ giải thích mục đích hỏi, và khi khách hàng phàn nàn/giục giã cũng KHÔNG có câu ghi nhận, đồng cảm nào thì cho 1 điểm.',
  E1: 'LƯU Ý CHẤM OTC-02: tôn trọng, xưng hô lễ phép, bình tĩnh tiếp tục hợp tác khi khách hàng giục giã, nhưng KHÔNG khuyến khích khách hàng đặt câu hỏi và không kiểm tra sự hiểu biết của khách hàng → 3 điểm.',
  E2: 'LƯU Ý CHẤM OTC-02: hỏi đúng logic theo thứ tự B1 → B2 → B3, câu hỏi không nhiều ý, có cả câu hỏi đóng và mở nhưng còn thiếu một số nội dung chưa hỏi → 4 điểm. Chỉ cho 5 khi hỏi ĐẦY ĐỦ các nội dung.',
};

// Tiêu chí AI chấm (E3 cần ghi âm nên không gửi cho AI).
export const MA_TIEU_CHI = OTC_RUBRIC.filter((c) => c.source !== 'audio').map((c) => c.code);
function vietTieuChi(rieng) {
  return OTC_RUBRIC.filter((c) => c.source !== 'audio').map((c) => {
    const ov = rieng ? OTC02_LEVEL_OVERRIDES[c.code] : null;
    const note = (OTC_CRITERION_NOTES[c.code] ? `\n${OTC_CRITERION_NOTES[c.code]}` : '')
      + (rieng && OTC02_NOTES[c.code] ? `\n${OTC02_NOTES[c.code]}` : '');
    return `### ${c.code}. ${c.name}
Trọng tâm: ${c.focus}
Nguồn dữ liệu: ${c.evidence || (c.source === 'combined' ? 'Hội thoại + nhật ký thao tác' : 'Hội thoại')}
${ov ? '(Đáp án riêng cho tình huống này)' : ''}
${(ov || c.levels).map((t, i) => `Mức ${i + 1}: ${t}`).join('\n')}${note}`;
  }).join('\n\n');
}

// Chỗ {…} là dữ liệu của từng lượt thực hành, máy chủ tự điền.
const KHUON_CHAM = `Bạn chấm kỹ năng giao tiếp bán thuốc KHÔNG KÊ ĐƠN của sinh viên dược (rubric OTC_AI_v1.0).

=== HỒ SƠ TÌNH HUỐNG (nội dung chuyên môn của khách hàng — dùng để đối chiếu dữ kiện, thuốc phù hợp) ===
{ho_so_tinh_huong}

=== HỘI THOẠI (mỗi dòng có mã lượt L#, ghi rõ ai nói) ===
{hoi_thoai}

=== NHẬT KÝ THAO TÁC 3D (mã A#) ===
{nhat_ky_thao_tac_3d}

=== NGUYÊN TẮC CHẤM BẮT BUỘC ===
${OTC_PRINCIPLES.map((t) => '- ' + t).join('\n')}
- req #230: NGƯỜI ĐƯỢC CHẤM là DƯỢC SĨ (SV), không phải khách hàng. "evidence" PHẢI trích lời hoặc thao tác CỦA DƯỢC SĨ (mã L# ứng với dòng "Dược sĩ (SV)"), KHÔNG được trích lời của khách hàng làm minh chứng — trừ khi minh chứng đó chỉ dùng để nêu bối cảnh (khách hàng hỏi/giục gì) đi kèm với chính câu trả lời của dược sĩ ngay sau đó. Ví dụ SAI: evidence="L4: 'Tôi không sốt.'" (đây là lời khách hàng). Ví dụ ĐÚNG: evidence="L5: 'Anh có sốt không ạ?'" (lời dược sĩ hỏi).
- "improvement": khi score < 5, PHẢI kèm một CÂU VÍ DỤ CỤ THỂ trong ngoặc kép mà sinh viên có thể nói lại đúng tình huống này (không viết giải pháp chung chung như "cần hỏi kỹ hơn"). Ví dụ: A2 → "nên đặt câu hỏi đề cập cả nhu cầu mua thuốc và tư vấn, ví dụ: \"Anh cần mua thuốc gì hay cần em tư vấn về vấn đề gì ạ?\""

=== TIÊU CHÍ CẦN CHẤM (mô tả từng mức 1–5) ===
{tieu_chi}

Với TỪNG tiêu chí, chọn "status":
- "scored": có áp dụng và đủ bằng chứng → "score" là số nguyên 1–5 theo đúng mô tả mức.
- "N/A": không áp dụng (vd đúng ra là không bán thuốc) → "score": null.
- "N/O": có áp dụng nhưng thiếu dữ liệu để quan sát → "score": null.
"evidence": trích ngắn kèm mã lượt/thao tác của DƯỢC SĨ, vd "L3: 'Bé mấy tháng tuổi ạ?'; A5 Lấy thuốc". "comment": nhận xét ngắn tiếng Việt. "improvement": góp ý sửa lỗi CỤ THỂ kèm câu ví dụ (xem quy tắc ở trên).

ĐỘ DÀI: mỗi trường "evidence", "comment", "improvement" tối đa khoảng 2 câu (dưới 60 từ) để câu trả lời không bị cắt.

CHỈ trả về JSON hợp lệ, đúng dạng:
{"scores":[{"code":"A1","status":"scored","score":4,"evidence":"...","comment":"...","improvement":"..."}]}`;
const KHUON_CO = `Hồ sơ tình huống:\n{ho_so_tinh_huong}\n\nHội thoại:\n{hoi_thoai}\n\nNhật ký thao tác:\n{nhat_ky_thao_tac_3d}\n\nKiểm tra sinh viên có mắc LỖI AN TOÀN nào sau đây không (chỉ gắn cờ khi có bằng chứng rõ ràng trong bản ghi):\n${OTC_SAFETY_FLAGS.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nCHỈ trả về JSON: {"flags":[{"n":1,"evidence":"L4: ... / A7 ..."}]} — "flags" rỗng nếu không có lỗi.`;

const HS = '{ho_so_tinh_huong}', HT = '{hoi_thoai}', NK = '{nhat_ky_thao_tac_3d}', TC = '{tieu_chi}';
// Tình huống sinh viên chọn được đều tự có mục trong tab Prompt AI: thêm thẻ vào SCENARIO_CARDS là đủ, không phải khai báo thêm ở đây.
const TEN_NGAN = { otc01: ['trẻ tiêu chảy', 'chị H.'], otc02: ['mua Alaxan', 'anh T.'], gpp: ['xin kháng sinh', 'chị Lan'] };
/** [{ id, code, ten }] theo thứ tự thẻ tình huống. */
export const TINH_HUONG = SCENARIO_CARDS.filter((c) => SCENARIOS[c.id]?.npcPersona).map((c) => ({ id: c.id, code: c.code, ten: `${c.code}, ${TEN_NGAN[c.id]?.[0] || c.title}` }));
const HO_SO = Object.fromEntries(TINH_HUONG.map((t) => ['bn.hoso.' + t.id, { nhom: 'bn', ten: `Hồ sơ ${t.ten}`, kieu: 'van', goc: SCENARIOS[t.id].npcPersona, moTa: `Vai, tính cách, dữ kiện và câu thoại mẫu của ${TEN_NGAN[t.id]?.[1] || 'nhân vật'}. Sửa ở đây thì cả lượt đóng vai và lượt chấm điểm đều theo bản mới.` }]));
// `theo`: chưa sửa thì lấy đúng nội dung đang dùng của mục kia.
const TIEU_CHI_RIENG = Object.fromEntries(TINH_HUONG.map((t) => ['cd.tieuchi.' + t.id, t.code === 'OTC-02'
  ? { nhom: 'cd', ten: `Tiêu chí riêng ${t.code}`, kieu: 'van', goc: vietTieuChi(true), tieuChi: true, moTa: `Dùng thay Tiêu chí chung khi chấm ${t.ten}.` }
  : { nhom: 'cd', ten: `Tiêu chí riêng ${t.code}`, kieu: 'van', goc: vietTieuChi(false), theo: 'cd.tieuchi', tieuChi: true, moTa: `Chưa sửa thì giống Tiêu chí chung. Sửa ở đây thì chỉ áp cho ${t.ten}.` }]));
/** Danh mục các mục sửa được. kieu: van (văn bản) | so (số) | bat ('1' bật, '0' tắt). */
export const MUC = {
  'bn.luat': { nhom: 'bn', ten: 'Quy tắc chung', kieu: 'van', goc: LUAT_BENH_NHAN, moTa: 'Áp cho mọi tình huống. Tình huống đã sửa hồ sơ thì theo hồ sơ, chỉ giữ phần giới hạn vai, trừ khi mục này cũng được sửa.' },
  ...HO_SO,
  'bn.nhaclai': { nhom: 'bn', ten: 'Khi được yêu cầu nhắc lại', kieu: 'van', goc: LUAT_NHAC_LAI, moTa: 'Chỉ ghép thêm ở lượt dược sĩ bảo bệnh nhân nhắc lại cách dùng.' },
  'bn.temperature': { nhom: 'bn', ten: 'temperature', kieu: 'so', goc: '0.55', min: 0, max: 1.5, moTa: 'Cao hơn thì câu trả lời đa dạng hơn, thấp hơn thì ổn định hơn.' },
  'bn.max_tokens': { nhom: 'bn', ten: 'max_tokens', kieu: 'so', goc: '120', min: 40, max: 600, nguyen: true, moTa: 'Riêng lượt nhắc lại cách dùng luôn có ít nhất 200.' },
  'bn.so_cau': { nhom: 'bn', ten: 'Số câu tối đa mỗi lượt', kieu: 'so', goc: '2', min: 1, max: 8, nguyen: true, moTa: 'Máy chủ cắt phần thừa. Riêng lượt nhắc lại có ít nhất 3 câu.' },
  'bn.so_ky_tu': { nhom: 'bn', ten: 'Số ký tự tối đa mỗi lượt', kieu: 'so', goc: '200', min: 60, max: 1200, nguyen: true, moTa: 'Riêng lượt nhắc lại có ít nhất 330.' },
  'bn.co_dinh': { nhom: 'bn', ten: 'Dùng câu trả lời cố định', kieu: 'bat', goc: '1', moTa: 'Bật: câu chào, câu than, câu hỏi chung… trả lời bằng câu viết sẵn theo kịch bản, không qua AI. Tắt: mọi câu do AI trả lời theo prompt. Tình huống nào cô đã sửa hồ sơ thì luôn trả lời theo prompt, không dùng câu viết sẵn.' },
  'cd.system': { nhom: 'cd', ten: 'Vai trò người chấm', kieu: 'van', goc: 'Bạn là giảng viên dược chấm kỹ năng giao tiếp bán thuốc. Bám sát mô tả từng mức của rubric, chỉ dựa vào bằng chứng có trong bản ghi. Chỉ trả về JSON hợp lệ.', moTa: 'System prompt của AI chấm điểm.' },
  'cd.khuon': { nhom: 'cd', ten: 'Nguyên tắc và khuôn trả lời', kieu: 'van', goc: KHUON_CHAM, can: [HS, HT, NK, TC, '"scores"'], moTa: 'Giữ nguyên các chỗ {…} và khuôn JSON ở cuối để phần mềm đọc được điểm.' },
  'cd.tieuchi': { nhom: 'cd', ten: 'Tiêu chí chung', kieu: 'van', goc: vietTieuChi(false), tieuChi: true, moTa: 'Mỗi tiêu chí bắt đầu bằng dòng “### Mã. Tên”. Dùng cho mọi tình huống chưa có tiêu chí riêng.' },
  ...TIEU_CHI_RIENG,
  'cd.co.system': { nhom: 'cd', ten: 'Vai trò kiểm tra an toàn', kieu: 'van', goc: 'Bạn là giảng viên dược kiểm tra an toàn thuốc. Chỉ trả về JSON hợp lệ.', moTa: 'System prompt của lượt kiểm tra lỗi an toàn.' },
  'cd.co.khuon': { nhom: 'cd', ten: 'Danh sách lỗi an toàn', kieu: 'van', goc: KHUON_CO, can: [HS, HT, NK, '"flags"'], moTa: 'Mỗi lỗi một dòng, đánh số từ 1. Cờ chỉ hiển thị, không trừ điểm.' },
  'cd.temperature': { nhom: 'cd', ten: 'temperature', kieu: 'so', goc: '0.2', min: 0, max: 1, moTa: 'Nên để thấp để các lần chấm ít lệch nhau.' },
  'cd.max_tokens': { nhom: 'cd', ten: 'max_tokens', kieu: 'so', goc: '3600', min: 1500, max: 8000, nguyen: true, moTa: 'Cho mỗi lượt chấm ba tiêu chí. Quá thấp thì kết quả bị cắt ngang.' },
  'cd.hoso': { nhom: 'cd', ten: 'Số ký tự hồ sơ gửi cho AI chấm', kieu: 'so', goc: '3500', min: 0, max: 40000, nguyen: true, moTa: 'Ghi 0 để gửi đủ hồ sơ. Tình huống đã sửa hồ sơ thì luôn gửi đủ, trừ khi số này cũng được sửa.' },
  'cd.luat': { nhom: 'cd', ten: 'Áp luật điểm cố định', kieu: 'bat', goc: '1', moTa: 'Bật: chưa làm thao tác 3D thì 1 điểm, OTC-02 đếm số ý đã hỏi ở B2 và B3, trần điểm D2, C5, E1… Tắt: lấy đúng điểm AI chấm.' },
};

/** Tách văn bản tiêu chí thành từng mục theo dòng “### Mã.” */
export function tachTieuChi(vb) {
  const m = new Map(); const trung = [];
  for (const k of String(vb).split(/\n(?=### [A-E]\d+\.)/)) {
    const ma = /^\s*### ([A-E]\d+)\./.exec(k)?.[1]; if (!ma) continue;
    if (m.has(ma)) trung.push(ma); m.set(ma, k.trim());
  }
  return { muc: m, trung, thieu: MA_TIEU_CHI.filter((x) => !m.has(x)) };
}
const loiCo = (vb) => [...String(vb).matchAll(/^\s*(\d+)\.\s+(.+)$/gm)].map((x) => ({ n: Number(x[1]), text: x[2].trim() }));

/** Kiểm một bản sửa. Trả { loi } hoặc { gt } (giá trị đã chuẩn hoá). */
export function kiemMuc(key, v) {
  const d = Object.hasOwn(MUC, key) ? MUC[key] : null; if (!d) return { loi: 'Mục không tồn tại.' };
  const s = String(v ?? '').replace(/\r\n?/g, '\n');
  if (d.kieu === 'bat') return s === '1' || s === '0' ? { gt: s } : { loi: `${d.ten}: chỉ nhận bật hoặc tắt.` };
  if (d.kieu === 'so') {
    const n = Number(s.trim().replace(',', '.'));
    if (!s.trim() || !Number.isFinite(n) || n < d.min || n > d.max || (d.nguyen && !Number.isInteger(n))) return { loi: `${d.ten}: nhập số${d.nguyen ? ' nguyên' : ''} từ ${d.min} đến ${d.max}.` };
    return { gt: String(n) };
  }
  const gt = s.trim();
  if (!gt) return { loi: `${d.ten}: chưa có nội dung.` };
  if (gt.length > 40000) return { loi: `${d.ten}: dài quá 40.000 ký tự.` };
  const thieu = (d.can || []).filter((x) => !gt.includes(x));
  if (thieu.length) return { loi: `${d.ten}: thiếu ${thieu.join(', ')}. Phần mềm cần các chỗ này để điền dữ liệu và đọc kết quả.` };
  if (d.tieuChi) {
    const t = tachTieuChi(gt);
    if (t.thieu.length) return { loi: `${d.ten}: thiếu tiêu chí ${t.thieu.join(', ')} (mỗi tiêu chí bắt đầu bằng “### Mã. Tên”).` };
    if (t.trung.length) return { loi: `${d.ten}: tiêu chí ${t.trung.join(', ')} bị lặp.` };
  }
  if (key === 'cd.co.khuon') { const c = loiCo(gt); if (!c.length || c.some((x, i) => x.n !== i + 1)) return { loi: `${d.ten}: mỗi lỗi một dòng, đánh số liền nhau từ 1.` }; }
  return { gt };
}
/** Kiểm cả bộ nháp {key: giá trị}. */
export function kiemNhap(nhap) {
  const gt = {};
  for (const [k, v] of Object.entries(nhap && typeof nhap === 'object' ? nhap : {})) { const r = kiemMuc(k, v); if (r.loi) return { loi: r.loi, key: k }; gt[k] = r.gt; }
  return { gt };
}

let dangDung = new Map();   // key → bản giảng viên đang áp dụng
export function datDangDung(m) { dangDung = m; }
/** Giá trị đang dùng: nháp chạy thử → bản đã áp dụng → bản gốc. */
export const lay = (key, nhap) => (nhap && Object.hasOwn(nhap, key) ? nhap[key] : dangDung.get(key) ?? gocCua(key, nhap));
/** Bản gốc của một mục; mục `theo` mục khác thì bản gốc là nội dung đang dùng của mục đó. */
export const gocCua = (key, nhap) => (MUC[key].theo ? lay(MUC[key].theo, nhap) : MUC[key].goc);
export const laySo = (key, nhap) => Number(lay(key, nhap));
export const bat = (key, nhap) => lay(key, nhap) !== '0';
export const layHoSo = (moduleId, nhap) => (Object.hasOwn(MUC, 'bn.hoso.' + moduleId) ? lay('bn.hoso.' + moduleId, nhap) : SCENARIOS[moduleId]?.npcPersona || '');

// Điền một lượt: nội dung hội thoại có chứa “{…}” cũng không bị thay tiếp.
const dien = (khuon, d) => khuon.replace(/\{(ho_so_tinh_huong|hoi_thoai|nhat_ky_thao_tac_3d|tieu_chi)\}/g, (m, k) => (Object.hasOwn(d, k) ? d[k] : m));
function duLieu(moduleId, messages, actions, nhap) {
  const sc = SCENARIOS[moduleId], hs = String(layHoSo(moduleId, nhap) || sc?.setting || '');
  // Hồ sơ giảng viên viết lại phải tới tay AI chấm đủ cả, nếu cắt thì phần cuối (dặn dò, tạm biệt) không được đối chiếu.
  const n = daSuaHoSo(moduleId, nhap) && conSoGoc('cd.hoso', nhap) ? 0 : laySo('cd.hoso', nhap);
  return {
    ho_so_tinh_huong: n > 0 ? hs.slice(0, n) : hs,
    hoi_thoai: messages.map((m, i) => `L${i + 1} ${m.speaker === 'student' ? 'Dược sĩ (SV)' : 'Khách hàng'}: ${m.content}`).join('\n'),
    nhat_ky_thao_tac_3d: actions.map((a) => `A${Number(a.action_order) + 1} ${a.description_vi || a.action_type} [${a.action_result}]`).join('\n'),
  };
}
export function promptCham(moduleId, messages, actions, codes, nhap) {
  const d = duLieu(moduleId, messages, actions, nhap);
  const { muc } = tachTieuChi(lay(Object.hasOwn(MUC, 'cd.tieuchi.' + moduleId) ? 'cd.tieuchi.' + moduleId : 'cd.tieuchi', nhap));
  return dien(lay('cd.khuon', nhap), {
    ho_so_tinh_huong: d.ho_so_tinh_huong || '(không có)', hoi_thoai: d.hoi_thoai || '(không có lời thoại)',
    nhat_ky_thao_tac_3d: d.nhat_ky_thao_tac_3d || '(không có thao tác nào được ghi nhận)', tieu_chi: codes.map((c) => muc.get(c)).filter(Boolean).join('\n\n'),
  });
}
export function promptCo(moduleId, messages, actions, nhap) {
  const d = duLieu(moduleId, messages, actions, nhap);
  return dien(lay('cd.co.khuon', nhap), { ...d, hoi_thoai: d.hoi_thoai || '(không có)', nhat_ky_thao_tac_3d: d.nhat_ky_thao_tac_3d || '(không có)' });
}
export const danhSachCo = (nhap) => loiCo(lay('cd.co.khuon', nhap)).map((x) => x.text);
/** Thông số giảng viên chưa đụng tới (vẫn là số gốc), nên hệ thống được nới cho hợp hồ sơ đã viết lại; đã sửa thì phải theo số của giảng viên. */
export const conSoGoc = (k, nhap) => laySo(k, nhap) === Number(MUC[k].goc);
/** Giảng viên đã viết lại hồ sơ của tình huống này (bản nháp hoặc bản đang dùng) hay chưa. */
export const daSuaHoSo = (moduleId, nhap) => Object.hasOwn(MUC, 'bn.hoso.' + moduleId) && layHoSo(moduleId, nhap).trim() !== MUC['bn.hoso.' + moduleId].goc.trim();
/** Câu viết sẵn soạn theo hồ sơ GỐC, nên hồ sơ đã viết lại thì không dùng nữa: nếu giữ, bệnh nhân vẫn nói theo prompt cũ. */
export const dungCoDinh = (moduleId, nhap) => bat('bn.co_dinh', nhap) && !daSuaHoSo(moduleId, nhap);
// Quy tắc chung bản gốc có những câu trái với hồ sơ mới (chỉ than lo một lần, mỗi lượt một ý…) và mô hình hay nghe theo chúng,
// nên tình huống đã viết lại hồ sơ chỉ ghép phần giới hạn vai dưới đây. Giảng viên sửa cả Quy tắc chung thì dùng bản của giảng viên.
const LUAT_GON = `GIỚI HẠN VAI (BẮT BUỘC):
- Bạn chỉ đóng vai bệnh nhân hoặc người nhà theo hồ sơ dưới đây. Không nhận mình là AI, không đóng vai dược sĩ hay giảng viên, không chấm điểm, không tiết lộ đáp án.
- Bạn không có chuyên môn y dược: không tự chẩn đoán, không đề xuất thuốc, không nhắc dược sĩ phải hỏi gì hay làm gì.
- Chỉ trả lời điều được hỏi. Hỏi chung chung ("bé bị làm sao?") thì chỉ nói lý do đến, không kể thêm thời gian, số lần, tính chất phân hay triệu chứng khác.
- Dữ kiện y khoa không có trong hồ sơ thì nói không nhớ hoặc không để ý, không bịa.
- Chỉ dùng tiếng Việt có dấu, lời nói đời thường, thường 1 đến 2 câu. Không markdown, không gạch đầu dòng, không ghi tên vai ở đầu câu.`;
const UU_TIEN = 'HỒ SƠ TÌNH HUỐNG do giảng viên soạn. Chỗ nào khác với các quy tắc ở trên thì LÀM THEO HỒ SƠ này:';
const gon = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Hỏi MỘT lần cho mỗi bản hồ sơ (kết quả được nhớ): hồ sơ có lời thoại cảm xúc nào chỉ kích hoạt một lần, và phải hỏi đủ những gì thì nó kích hoạt. */
export const MOT_LAN_HOI = `(TẠM DỪNG đóng vai, chỉ đọc HỒ SƠ. Tìm lời thoại cảm xúc mà hồ sơ ghi là chỉ kích hoạt 1 lần. Điền đúng 3 dòng:
LỜI THOẠI: chép nguyên văn câu đầu của lời thoại đó; hồ sơ không có thì ghi "không"
CÁC MỤC: các thông tin dược sĩ phải hỏi đủ thì lời thoại đó kích hoạt, mỗi mục 1 đến 4 từ, cách nhau dấu phẩy; hồ sơ không nêu thì ghi "không"
LẤY THUỐC SỚM: hồ sơ có nói lời thoại đó cũng kích hoạt khi dược sĩ lấy thuốc hoặc báo giá mà chưa giải thích đầy đủ không; "có" hoặc "không")`;
export function docMotLan(r, hoSo) {
  const d = (k) => (String(r || '').match(new RegExp(k + '\\s*[:：]\\s*(.+)', 'i')) || [])[1]?.replace(/["“”*]/g, '').trim() || '';
  const loi = d('LỜI THOẠI');
  if (gon(loi).split(' ').length < 3 || !gon(hoSo).includes(gon(loi))) return null;   // không có, hoặc mô hình bịa ra câu không nằm trong hồ sơ
  const muc = d('CÁC MỤC').replace(/\.$/, '');
  return { loi, muc: /^không/i.test(muc) ? [] : muc.split(/\s*[,;]\s*/).filter(Boolean).slice(0, 12), som: /^có/i.test(d('LẤY THUỐC SỚM')) };
}
/** Câu hỏi của bước soát, thay cho "NPC:" ở cuối hội thoại. Không nhắc tới nội dung riêng của tình huống nào. Bắt trả lời thật ngắn vì mỗi từ đều bắt sinh viên chờ. */
export const soatLuotHoi = (cauVuaNoi, motLan) => `NPC: (đã trả lời xong câu trên)

(TẠM DỪNG đóng vai, chưa viết lời thoại. Câu dược sĩ vừa nói: «${String(cauVuaNoi).slice(0, 400)}», nhân vật đã trả lời xong. Đối chiếu hội thoại tới lúc này với HỒ SƠ rồi điền các dòng sau, thật ngắn, giữ nguyên nhãn, không giải thích thêm:
ĐỒNG CẢM: ${motLan ? `từ sau khi nhân vật nói "${motLan.loi}" (chưa nói thì từ đầu buổi)` : 'từ đầu buổi'}, dược sĩ đã nói câu nào thấu hiểu nỗi lo chưa; "có" hoặc "chưa"
TRẤN AN: cũng trong khoảng đó, dược sĩ đã cam kết hỗ trợ hoặc giải thích để trấn an chưa; "có" hoặc "chưa". Câu hỏi thông tin chưa hỏi KHÔNG tính vào hai dòng này)`;
/** Câu dược sĩ vừa nói hỏi tới mục nào. Hỏi riêng, không kèm hồ sơ dài: vừa đúng hơn vừa chỉ mất một phần nhỏ của giây. */
export const HE_PHAN_MUC = 'Bạn phân loại câu hỏi của dược sĩ. Trả lời thật ngắn, không giải thích.';
export const phanMucHoi = (cau, con, truoc = '') => `${truoc ? `Hội thoại ngay trước đó:\n${truoc}\n\n` : ''}Câu dược sĩ vừa nói: «${String(cau).slice(0, 400)}»
Các mục: ${con.join('; ')}; mục khác (số lần, triệu chứng, tính chất, chào hỏi, giải thích…).
Câu này hỏi về mục nào? Chép đúng tên mục, nhiều mục thì cách nhau dấu phẩy.`;
export const gachMuc = (r, con) => { const x = ` ${gon(r)} `; return con.filter((m) => !x.includes(` ${gon(m)} `)); };
/** Dược sĩ mới chào mà chưa hỏi gì. */
export const chiChao = (cau) => { const c = String(cau).trim(); return c.split(/\s+/).length <= 12 && /chào/i.test(c) && !/[?]|giúp|cần|tư vấn|hỏi|mua/i.test(c); };
/** Dược sĩ hỏi câu mở đầu ("em giúp gì được chị?") khi nhân vật chưa nói lý do đến: nhân vật mới chỉ chào hoặc chưa nói gì. */
export const hoiMoDau = (cau, daNoi) => gon(daNoi).split(' ').length <= 6 && !chiChao(cau) && /(giúp|cần|tư vấn|hỗ trợ|mua|tìm|hỏi|đến|muốn)[^.!?]*(gì|sao|nào|không|ạ)/i.test(String(cau)) && !/(tuổi|tháng|cân|lâu|dị ứng|triệu chứng|mấy|bao nhiêu)/i.test(String(cau));
const DAN_MO_DAU = 'Đây là lúc nói lý do đến. Hồ sơ có câu viết sẵn cho lúc này thì nói ĐÚNG câu đó rồi DỪNG: không thêm câu hỏi, không thêm câu lo lắng, không ghép câu của lúc khác. Không khai thêm điều chưa được hỏi đích danh.';
/** Dược sĩ dặn dò lúc cuối nhưng chưa chào tạm biệt. */
const DAN_DO = /(về nhà|gọi (điện|lại|cho|ngay)|liên hệ|quay lại|có (vấn đề|bất thường|gì)[^.?!]*(gọi|báo|liên hệ|nhắn|đến|hỏi))/i, TAM_BIET = /chào|tạm biệt|hẹn gặp|mau khỏi|chóng khỏi|chúc/i;
/** Dược sĩ chào kết thúc: đã nói chuyện được vài lượt, câu có lời chào và không hỏi gì thêm. */
export const chaoTamBiet = (cau, daNoi) => gon(daNoi).split(' ').length > 25 && !/[?]/.test(cau) && /tạm biệt|hẹn gặp|(mau|chóng) khỏi|(^|[\s,.])chào (chị|anh|cô|chú|bác|em|mình|bạn|ông|bà)/i.test(String(cau));
/** Dược sĩ chuyển sang lấy thuốc hoặc báo giá. */
const CHUYEN_BUOC = /(^|[\s,.])(lấy|bán|gửi|đưa|chuẩn bị)\s[^.?!]*(thuốc|cho (bé|cháu|chị|anh|cô|chú|bác|mình))|(tổng|hết|tất cả)[^.?!]*(đồng|nghìn|ngàn|\d+k)/i;
/** Lời thoại một lần đã được nói ra chưa. */
export const daNoiMotLan = (motLan, daNoi) => !motLan || gon(daNoi).includes(gon(motLan.loi));
/** Đổi các dòng soát thành lời dặn cho lượt trả lời. `daNoi`: mọi câu nhân vật đã nói, để lời thoại một lần (`motLan`) không lặp lại;
 *  `dsNoi`: mọi câu dược sĩ đã nói (giải thích tình trạng rồi thì không bật lời thoại đó nữa); `con`: các mục còn chưa hỏi; `daYen`: lượt trước đã yên tâm thì giữ, không để mô hình soát lệch một lượt làm nhân vật bỗng dưng lo lại. Không đọc được thì `dan` rỗng. */
export function docSoat(r, { daNoi = '', cau = '', daYen = false, dsNoi = '', motLan = null, con = [] } = {}) {
  const d = (k) => (String(r || '').match(new RegExp('^\\s*' + k + '\\s*[:：]\\s*(.+)', 'im')) || [])[1]?.replace(/["“”.()…*]/g, '').trim() || '';
  const c = String(cau).trim(), it = c.split(/\s+/).length, dc = d('ĐỒNG CẢM'), ta = d('TRẤN AN'), ml = motLan?.loi || '', out = [];
  if (!daNoi && chiChao(c)) return { dan: 'Dược sĩ mới chào, CHƯA hỏi cần gì: chỉ chào lại một câu ngắn rồi dừng, chưa nói lý do đến.', yen: false, con };
  if (hoiMoDau(c, daNoi)) return { dan: DAN_MO_DAU, yen: false, con };
  if (chaoTamBiet(c, daNoi)) return { dan: 'Dược sĩ chào tạm biệt: chỉ đáp câu chào tạm biệt theo hồ sơ rồi dừng, không hỏi thêm, không than lo.', yen: daYen, con };
  const du = /^có/i.test(dc) && /^có/i.test(ta), GIAI = /(tiêu chảy|bệnh|tình trạng|triệu chứng)[^.!?]*(thông thường|nhẹ)|chưa có dấu hiệu|không (đáng lo|nguy hiểm|nghiêm trọng)|theo dõi (thêm )?tại nhà/i, daGiaiThich = GIAI.test(c) || GIAI.test(dsNoi) || /yên tâm/i.test(c);
  const kichHoat = (!!motLan?.muc.length && !con.length) || (!!motLan?.som && CHUYEN_BUOC.test(c));
  const noi = ml && kichHoat && !daGiaiThich && !daNoiMotLan(motLan, daNoi);
  const yen = !noi && (du || daYen);
  if (noi) out.push(`Trả lời câu hỏi (nếu có) rồi PHẢI nói trọn lời thoại trong hồ sơ bắt đầu bằng "${ml.slice(0, 120)}".`);
  else if (yen) out.push('Dược sĩ đã đồng cảm và trấn an đủ: nhân vật yên tâm, không than lo, không hỏi lại "có làm sao không". Hồ sơ có câu viết sẵn cho lúc này thì nói đúng câu đó rồi DỪNG, không ghép thêm câu, không nói thay lời dược sĩ.');
  else if (/^chưa/i.test(dc) || /^chưa/i.test(ta)) out.push('Dược sĩ chưa đồng cảm và trấn an đủ: nếu hồ sơ nói lúc này nhân vật còn lo thì trả lời câu hỏi rồi PHẢI kèm một câu lo lắng ngắn, khác câu đã nói.');
  if (it <= 10 && /bị (làm )?sao|bị gì|bị thế nào|sao rồi|tình hình/i.test(c)) out.push('Đây là câu hỏi CHUNG: chỉ nhắc lại đúng lý do đến đã nói, không thêm một chi tiết mới nào về tuổi, thời gian, số lần hay tính chất.');
  if (daNoi && DAN_DO.test(c) && !TAM_BIET.test(c)) out.push('Dược sĩ mới dặn dò, CHƯA chào tạm biệt: chỉ đáp MỘT câu ngắn rằng đã nhớ lời dặn, không lặp câu đã nói, không nói câu chào tạm biệt.');
  if (out.length) out.push('Không khai thêm điều chưa được hỏi đích danh.');
  return { dan: out.join('\n'), yen, con };
}
const TRUOC_KHI_DAP = `Khi đáp: trả lời đúng điều được hỏi trước, rồi mới tới lời thoại bắt buộc hoặc câu lo lắng nếu hồ sơ đòi hỏi ở lượt này. Giữ đúng cách xưng hô hồ sơ quy định. Chỉ viết lời thoại của nhân vật.`;
export const systemBenhNhan = (moduleId, nhacLai, nhap) => {
  const hs = layHoSo(moduleId, nhap), sua = daSuaHoSo(moduleId, nhap), chung = lay('bn.luat', nhap);
  const luat = [sua && chung.trim() === LUAT_BENH_NHAN.trim() ? LUAT_GON : chung, ...(nhacLai ? [lay('bn.nhaclai', nhap)] : [])];
  return (sua ? [...luat, UU_TIEN, hs, TRUOC_KHI_DAP] : [hs, ...luat]).join('\n\n');
};
