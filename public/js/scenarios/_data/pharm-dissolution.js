// ============================================================
// Nội dung phòng "Thử độ hoà tan" (/do-hoa-tan) — trường Dược.
// ============================================================
// Mỗi phần tử là một CHẾ PHẨM đem thử, kèm điều kiện thử theo chuyên luận và
// hồ sơ hoà tan của thuốc đối chiếu (để so sánh hệ số giống nhau f2).
//
// ⚠️ Chỉ tiêu ghi ở đây trích từ bản chuyên luận THAM KHẢO (USP 35 / USP 32 trên
// drugfuture.com, tra ngày 22/12/2026) và dùng cho mục đích DẠY HỌC. Trước khi
// áp dụng cho mẫu thật phải tra chuyên luận trong dược điển đang hiệu lực.
//
// Trường dữ liệu:
//   q            % hoạt chất phải hoà tan tại thời điểm quy định
//   qTime        thời điểm quy định (phút)
//   apparatus    thiết bị theo chuyên luận (1 = giỏ quay, 2 = cánh khuấy)
//   rpm, volume  tốc độ quay (vòng/phút) và thể tích môi trường (mL)
//   medium       mã môi trường theo chuyên luận (xem MEDIA trong trang)
//   solubility   độ tan tương đối của hoạt chất theo từng môi trường (0–1).
//                Dùng để mô phỏng: chọn sai môi trường thì thuốc hoà tan kém.
//   td, shape    tham số mô hình Weibull (thời gian đạt 63,2% và hệ số hình dạng)
//   reference[]  hồ sơ hoà tan trung bình của thuốc đối chiếu (% theo từng phút)
//   verified     phần chỉ tiêu đã tra được nguồn; phần nào chưa thì nói rõ
// ============================================================

export const DISSOLUTION_PRODUCTS = [
  {
    id: 'paracetamol-500',
    name: 'Viên nén paracetamol 500 mg',
    active: 'Paracetamol',
    dose: 500,
    form: 'Viên nén giải phóng ngay',
    bcs: 'Nhóm III theo hệ phân loại sinh dược học (tan tốt, thấm kém)',
    q: 80,
    qTime: 30,
    apparatus: 2,
    rpm: 50,
    volume: 900,
    medium: 'pbs58',
    timePoints: [5, 10, 15, 20, 30, 45, 60],
    solubility: { hcl: 0.96, acetate45: 0.98, pbs58: 1, pbs68: 1, pbs72: 1, water: 0.95 },
    td: 11,
    shape: 1.15,
    reference: [
      { t: 5, pct: 38 }, { t: 10, pct: 62 }, { t: 15, pct: 77 }, { t: 20, pct: 86 },
      { t: 30, pct: 94 }, { t: 45, pct: 97 }, { t: 60, pct: 98 },
    ],
    note: 'Paracetamol tan khá tốt ở mọi pH sinh lý nên đổi môi trường ít ảnh hưởng; yếu tố chi phối là tốc độ rã của viên.',
    verified: 'Điều kiện thử và chỉ tiêu (đệm phosphat pH 5,8; 900 mL; thiết bị 2; 50 vòng/phút; 30 phút; Q = 80%) tra từ chuyên luận tham khảo USP 35.',
  },
  {
    id: 'ibuprofen-400',
    name: 'Viên nén ibuprofen 400 mg',
    active: 'Ibuprofen',
    dose: 400,
    form: 'Viên nén giải phóng ngay',
    bcs: 'Nhóm II theo hệ phân loại sinh dược học (tan kém, thấm tốt)',
    q: 80,
    qTime: 60,
    apparatus: 2,
    rpm: 50,
    volume: 900,
    medium: 'pbs72',
    timePoints: [10, 15, 20, 30, 45, 60, 90],
    // Ibuprofen là acid yếu (pKa ~4,4): môi trường càng acid càng khó tan.
    solubility: { hcl: 0.08, acetate45: 0.3, pbs58: 0.62, pbs68: 0.88, pbs72: 1, water: 0.35 },
    td: 24,
    shape: 1.4,
    reference: [
      { t: 10, pct: 26 }, { t: 15, pct: 41 }, { t: 20, pct: 54 }, { t: 30, pct: 73 },
      { t: 45, pct: 88 }, { t: 60, pct: 94 }, { t: 90, pct: 97 },
    ],
    note: 'Ibuprofen là acid yếu, gần như không tan trong môi trường acid dạ dày mô phỏng. Thử trong acid hydrocloric 0,1 N sẽ thấy hoà tan rất thấp — đó là tính chất thật, không phải lỗi thao tác.',
    verified: 'Môi trường, thể tích, thiết bị, tốc độ quay và thời điểm (đệm phosphat pH 7,2; 900 mL; thiết bị 2; 50 vòng/phút; 60 phút) tra từ chuyên luận tham khảo USP 32. CHƯA XÁC MINH giá trị Q: bản tra được cắt mất bảng chỉ tiêu, bài đang để Q = 80% — phải tra lại dược điển hiện hành.',
  },
  {
    id: 'ec-naproxen',
    name: 'Viên bao tan trong ruột (bài tập mô phỏng)',
    active: 'Hoạt chất kháng viêm giả định',
    dose: 250,
    form: 'Viên bao tan trong ruột — thuốc giải phóng muộn',
    bcs: 'Hoạt chất giả định dùng cho bài tập hai giai đoạn',
    q: 75,
    qTime: 45,
    apparatus: 2,
    rpm: 50,
    volume: 900,
    medium: 'pbs68',
    timePoints: [15, 30, 45, 60, 90, 120],
    solubility: { hcl: 0.04, acetate45: 0.12, pbs58: 0.55, pbs68: 1, pbs72: 1, water: 0.4 },
    td: 20,
    shape: 1.6,
    delayed: true,
    acidLimit: 10,
    acidHours: 2,
    reference: [
      { t: 15, pct: 31 }, { t: 30, pct: 58 }, { t: 45, pct: 79 }, { t: 60, pct: 89 },
      { t: 90, pct: 95 }, { t: 120, pct: 97 },
    ],
    note: 'Viên bao tan trong ruột thử hai giai đoạn: giai đoạn acid phải giải phóng rất ít (màng bao còn nguyên), sang giai đoạn đệm mới giải phóng nhanh. Bao bị nứt thì giai đoạn acid sẽ lộ ra ngay.',
    verified: 'Đây là chế phẩm GIẢ ĐỊNH dùng cho bài tập, không phải chuyên luận của một thuốc cụ thể. Ngưỡng giai đoạn acid (không quá 10% sau 2 giờ) và chỉ tiêu giai đoạn đệm là mức thường gặp của phép thử thuốc giải phóng muộn — CHƯA XÁC MINH với dược điển hiện hành, không dùng làm tiêu chuẩn thật.',
  },
];
