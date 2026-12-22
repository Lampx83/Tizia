// ─────────────────────────────────────────────────────────────────────────
// DATA seed source — phòng mô phỏng "Cân phân tích và pha dung dịch chuẩn"
// (trang /can-phan-tich, toà PTN Kiểm nghiệm của trường Dược).
//
// Nội dung học (danh mục chất chuẩn, dung sai bình định mức, danh sách thao
// tác và lỗi hay gặp, đề luyện tập) nằm ở ĐÂY và ở DB, KHÔNG hardcode trong
// page.tsx. Trang đọc qua fetchContent('pharm-can-phan-tich'); DB chưa seed
// thì trang tự dùng một bộ dự phòng tối thiểu.
//
// Mảng gồm nhiều loại bản ghi, phân biệt bằng trường `kind`:
//   can            — thông số cân phân tích
//   chat-chuan     — chất chuẩn gốc đem cân
//   binh-dinh-muc  — bình định mức và dung sai
//   thao-tac       — thao tác đúng / lỗi hay gặp khi cân
//   bai-luyen      — đề luyện tập
//
// NGUỒN SỐ LIỆU (đã tra 22/12/2026):
//  • USP General Chapter <41> Balances — độ lặp lại đạt khi 2×s chia cho
//    khối lượng tịnh nhỏ nhất ≤ 0,10 %; khối lượng cân tối thiểu
//    m_min = 2000 × s; nếu s < 0,41·d (d = bước chia) thì lấy s = 0,41·d,
//    khi đó m_min = 820 × d. Độ đúng đạt khi số đọc nằm trong 0,10 % giá trị
//    quả cân thử, quả cân thử có khối lượng 5–100 % tải tối đa của cân.
//    (Mettler-Toledo, "How to Comply with the new USP41 Standard", trích
//    nguyên văn yêu cầu của chuyên luận.)
//  • USP <31> Volumetric Apparatus, Bảng dung sai bình định mức loại A.
// ⚠️ Số liệu chất chuẩn dưới đây là BÀI TẬP MÔ PHỎNG (khối lượng cần cân, độ
//    tinh khiết, mức hút ẩm) — không phải phiếu kiểm nghiệm của lô chuẩn thật.
// ─────────────────────────────────────────────────────────────────────────

export const PHARM_CAN_PHAN_TICH = [
  // ── Cân phân tích ────────────────────────────────────────────────────
  {
    id: 'can-4-so',
    kind: 'can',
    ten: 'Cân phân tích 4 số lẻ',
    moTa: 'Cân hiển thị tới 0,1 mg, có cửa chắn gió ba mặt và bọt thuỷ chỉnh thăng bằng.',
    // d = bước chia (mg); sd = độ lặp lại điển hình nhà sản xuất công bố (mg).
    buocChiaMg: 0.1,
    doLapLaiMg: 0.035,
    taiToiDaG: 220,
    // Hai mốc theo USP <41>: m_min = 2000×s, và sàn 820×d khi s < 0,41·d.
    // Ở cân này s = 0,035 mg < 0,41 × 0,1 mg = 0,041 mg nên phải thay s bằng
    // 0,041 mg, m_min = 2000 × 0,041 = 82 mg.
    ghiChuGioiHan:
      'USP <41>: khối lượng cân tối thiểu m_min = 2000 × s. Nếu s < 0,41 × d thì thay s = 0,41 × d, khi đó m_min = 820 × d (với d = 0,1 mg thì m_min = 82 mg).',
    nguon: 'USP General Chapter <41> Balances',
  },

  // ── Chất chuẩn gốc ───────────────────────────────────────────────────
  {
    id: 'cc-paracetamol',
    kind: 'chat-chuan',
    ten: 'Paracetamol chuẩn',
    dang: 'Bột kết tinh trắng',
    doTinhKhiet: 99.7,
    // Mức hút ẩm khi để hở ngoài không khí (mg tăng thêm mỗi phút trên 100 mg
    // chất) — tham số mô phỏng để sinh viên thấy hậu quả của việc để lâu.
    hutAmMgPhut: 0.02,
    khoiLuongCanMg: 100,
    binhDinhMucMl: 100,
    dungMoi: 'Methanol',
    nongDoDanhNghia: 1.0, // mg/mL
    donViNongDo: 'mg/mL',
    ghiChu: 'Ít hút ẩm. Dùng làm chuẩn gốc cho định lượng bằng đo quang và HPLC.',
  },
  {
    id: 'cc-acid-salicylic',
    kind: 'chat-chuan',
    ten: 'Acid salicylic chuẩn',
    dang: 'Tinh thể hình kim trắng',
    doTinhKhiet: 99.5,
    hutAmMgPhut: 0.015,
    khoiLuongCanMg: 50,
    binhDinhMucMl: 100,
    dungMoi: 'Ethanol 96 %',
    nongDoDanhNghia: 0.5,
    donViNongDo: 'mg/mL',
    ghiChu: 'Dễ bay hơi nhẹ khi sấy nóng; cân ở nhiệt độ phòng.',
  },
  {
    id: 'cc-natri-clorid',
    kind: 'chat-chuan',
    ten: 'Natri clorid chuẩn',
    dang: 'Tinh thể lập phương trắng',
    doTinhKhiet: 99.9,
    hutAmMgPhut: 0.09,
    khoiLuongCanMg: 150,
    binhDinhMucMl: 250,
    dungMoi: 'Nước cất',
    nongDoDanhNghia: 0.6,
    donViNongDo: 'mg/mL',
    ghiChu: 'HÚT ẨM MẠNH. Mở lọ ra là phải cân ngay, cân xong đậy nắp ngay.',
  },
  {
    id: 'cc-cafein',
    kind: 'chat-chuan',
    ten: 'Cafein khan chuẩn',
    dang: 'Bột trắng mịn, dễ bay bụi',
    doTinhKhiet: 99.8,
    hutAmMgPhut: 0.03,
    khoiLuongCanMg: 25,
    binhDinhMucMl: 50,
    dungMoi: 'Nước cất',
    nongDoDanhNghia: 0.5,
    donViNongDo: 'mg/mL',
    ghiChu:
      'Bột rất nhẹ, dễ bị gió cuốn — bắt buộc đóng cửa chắn gió trước khi đọc số.',
  },
  {
    id: 'cc-kali-dicromat',
    kind: 'chat-chuan',
    ten: 'Kali dicromat chuẩn',
    dang: 'Tinh thể da cam',
    doTinhKhiet: 99.9,
    hutAmMgPhut: 0.01,
    khoiLuongCanMg: 60,
    binhDinhMucMl: 1000,
    dungMoi: 'Dung dịch acid sulfuric 0,005 M',
    nongDoDanhNghia: 60,
    donViNongDo: 'µg/mL',
    ghiChu:
      'Dùng kiểm tra độ đúng bước sóng và độ hấp thụ của máy đo quang tử ngoại.',
  },

  // ── Bình định mức (dung sai loại A theo USP <31>) ────────────────────
  {
    id: 'bdm-10',
    kind: 'binh-dinh-muc',
    dungTichMl: 10,
    dungSaiMl: 0.02,
    dungSaiPhanTram: 0.2,
    duongKinhCoMm: 7,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-25',
    kind: 'binh-dinh-muc',
    dungTichMl: 25,
    dungSaiMl: 0.03,
    dungSaiPhanTram: 0.12,
    duongKinhCoMm: 9,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-50',
    kind: 'binh-dinh-muc',
    dungTichMl: 50,
    dungSaiMl: 0.05,
    dungSaiPhanTram: 0.1,
    duongKinhCoMm: 10,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-100',
    kind: 'binh-dinh-muc',
    dungTichMl: 100,
    dungSaiMl: 0.08,
    dungSaiPhanTram: 0.08,
    duongKinhCoMm: 12,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-250',
    kind: 'binh-dinh-muc',
    dungTichMl: 250,
    dungSaiMl: 0.12,
    dungSaiPhanTram: 0.05,
    duongKinhCoMm: 14,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-500',
    kind: 'binh-dinh-muc',
    dungTichMl: 500,
    dungSaiMl: 0.2,
    dungSaiPhanTram: 0.04,
    duongKinhCoMm: 17,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },
  {
    id: 'bdm-1000',
    kind: 'binh-dinh-muc',
    dungTichMl: 1000,
    dungSaiMl: 0.3,
    dungSaiPhanTram: 0.03,
    duongKinhCoMm: 20,
    nguon: 'USP <31> Volumetric Apparatus — bình định mức loại A',
  },

  // ── Thao tác đúng và lỗi hay gặp ─────────────────────────────────────
  {
    id: 'tt-thang-bang',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Chỉnh thăng bằng',
    moTa: 'Vặn chân cân cho bọt khí vào đúng vòng tròn ở bọt thuỷ.',
    hauQuaNeuSai:
      'Cân nghiêng thì lực đặt lên cảm biến không thẳng đứng, số đọc lệch một chiều cố định và không tự hết.',
  },
  {
    id: 'tt-cua-chan-gio',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Đóng cửa chắn gió',
    moTa: 'Đóng cả cửa trượt hai bên và cửa trên trước khi đọc số.',
    hauQuaNeuSai:
      'Luồng gió và chênh lệch nhiệt làm số đọc nhảy liên tục, độ lệch chuẩn tăng gấp nhiều lần.',
  },
  {
    id: 'tt-coc-can',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Đặt giấy cân hoặc cốc cân',
    moTa:
      'Giấy cân nhẹ, tiện cho bột không hút ẩm. Cốc cân có nắp mới giữ được chất hút ẩm mạnh.',
    hauQuaNeuSai:
      'Dùng giấy cân cho chất hút ẩm mạnh thì khối lượng tăng dần trong lúc cân.',
  },
  {
    id: 'tt-tru-bi',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Trừ bì',
    moTa: 'Đặt vật đựng lên đĩa, đóng cửa, chờ ổn định rồi bấm trừ bì để về 0.',
    hauQuaNeuSai:
      'Không trừ bì thì số đọc gồm cả vật đựng. Khối lượng cân tối thiểu của USP <41> tính trên khối lượng TỊNH, không tính bì.',
  },
  {
    id: 'tt-cho-on-dinh',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Chờ số ổn định rồi mới đọc',
    moTa: 'Chờ ký hiệu ổn định hiện lên; mỗi lần thêm chất lại phải chờ lại.',
    hauQuaNeuSai: 'Đọc sớm thì lấy phải giá trị cân đang trên đường hội tụ, thường thấp hơn giá trị thật.',
  },
  {
    id: 'tt-khong-cham-tay',
    kind: 'thao-tac',
    nhom: 'can',
    nhan: 'Không chạm tay trần vào cốc cân',
    moTa: 'Dùng kẹp hoặc găng. Mồ hôi tay và tĩnh điện đều làm sai số.',
    hauQuaNeuSai: 'Vân tay và hơi ẩm bám vào cốc làm khối lượng tăng thêm vài phần mười miligam.',
  },
  {
    id: 'tt-trang-coc',
    kind: 'thao-tac',
    nhom: 'chuyen',
    nhan: 'Tráng cốc cân',
    moTa:
      'Tráng cốc bằng chính dung môi rồi dồn hết vào bình định mức, lặp lại vài lần.',
    hauQuaNeuSai: 'Không tráng đủ thì một phần chất chuẩn ở lại trong cốc, nồng độ thực thấp hơn danh nghĩa.',
  },
  {
    id: 'tt-ngang-tam-mat',
    kind: 'thao-tac',
    nhom: 'chuyen',
    nhan: 'Nhìn đáy mặt khum ngang tầm mắt',
    moTa: 'Đáy đường cong lõm của chất lỏng phải chạm đúng vạch, mắt ngang vạch.',
    hauQuaNeuSai:
      'Nhìn từ trên xuống thì thêm thiếu dung môi, nhìn từ dưới lên thì thêm thừa — sai số thể tích do nhìn lệch.',
  },
  {
    id: 'tt-lac-dao',
    kind: 'thao-tac',
    nhom: 'chuyen',
    nhan: 'Đậy nắp và lắc đảo',
    moTa: 'Đậy nắp, lật ngược bình rồi dựng lại, lặp lại ít nhất 10 lần cho đều.',
    hauQuaNeuSai: 'Dung dịch phân lớp, mỗi lần hút mẫu ra một nồng độ khác nhau.',
  },

  // ── Đề luyện tập ─────────────────────────────────────────────────────
  {
    id: 'bl-para-1',
    kind: 'bai-luyen',
    chatChuanId: 'cc-paracetamol',
    de: 'Pha 100 mL dung dịch chuẩn gốc paracetamol nồng độ 1,000 mg/mL trong methanol.',
    nongDoYeuCau: 1.0,
    donVi: 'mg/mL',
    theTichMl: 100,
    saiSoChoPhepPhanTram: 1.0,
    ghiChu: 'Ngưỡng sai số 1,0 % là ngưỡng BÀI TẬP để chấm điểm, không phải giới hạn dược điển.',
  },
  {
    id: 'bl-nacl-1',
    kind: 'bai-luyen',
    chatChuanId: 'cc-natri-clorid',
    de: 'Pha 250 mL dung dịch chuẩn natri clorid nồng độ 0,600 mg/mL trong nước cất.',
    nongDoYeuCau: 0.6,
    donVi: 'mg/mL',
    theTichMl: 250,
    saiSoChoPhepPhanTram: 1.0,
    ghiChu: 'Chất hút ẩm mạnh — chú ý thời gian để hở.',
  },
  {
    id: 'bl-cafein-1',
    kind: 'bai-luyen',
    chatChuanId: 'cc-cafein',
    de: 'Pha 50 mL dung dịch chuẩn cafein nồng độ 0,500 mg/mL trong nước cất.',
    nongDoYeuCau: 0.5,
    donVi: 'mg/mL',
    theTichMl: 50,
    saiSoChoPhepPhanTram: 1.2,
    ghiChu: 'Khối lượng cân chỉ 25 mg — kiểm tra lại khối lượng cân tối thiểu của cân.',
  },
];
