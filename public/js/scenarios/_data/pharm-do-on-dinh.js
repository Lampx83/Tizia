// ─────────────────────────────────────────────────────────────────────────
// DATA seed source — phòng mô phỏng "Nghiên cứu độ ổn định và tuổi thọ thuốc"
// (trang /do-on-dinh, toà Xưởng Bào chế – GMP của trường Dược).
//
// Nội dung học (chế độ bảo quản, lịch lấy mẫu, hồ sơ chế phẩm, loại bao bì,
// câu ghi nhãn, đề luyện tập) nằm ở ĐÂY và ở DB, KHÔNG hardcode trong
// page.tsx. Trang đọc qua fetchContent('pharm-do-on-dinh').
//
// Mảng gồm nhiều loại bản ghi, phân biệt bằng trường `kind`:
//   dieu-kien    — chế độ bảo quản của nghiên cứu độ ổn định
//   che-pham     — hồ sơ chế phẩm đem theo dõi
//   bao-bi       — loại bao bì và ảnh hưởng tới thấm ẩm, quang phân huỷ
//   nhan         — câu ghi nhãn điều kiện bảo quản
//   quy-tac      — quy tắc suy tuổi thọ và định nghĩa "thay đổi đáng kể"
//   bai-luyen    — đề luyện tập
//
// NGUỒN SỐ LIỆU (đã tra 22/12/2026) — trích thẳng từ hướng dẫn gốc:
//  • Hướng dẫn nghiên cứu độ ổn định của ASEAN (ASEAN Guideline on Stability
//    Study of Drug Product, bản dự thảo 5 kèm hồ sơ ACTD): "Điều kiện chung
//    cho thử nghiệm độ ổn định dài hạn trong khu vực ASEAN là điều kiện vùng
//    IVb (30 °C / 75 % RH)". Bảng điều kiện bảo quản: dài hạn với bao bì sơ
//    cấp bán thấm hơi nước 30 ± 2 °C / 75 ± 5 % RH; bao bì không thấm hơi
//    nước 30 ± 2 °C, độ ẩm không quy định; lão hoá cấp tốc 40 ± 2 °C /
//    75 ± 5 % RH. Lịch lấy mẫu: dài hạn 0, 3, 6, 9, 12, 18, 24 tháng rồi mỗi
//    năm một lần tới hết tuổi thọ đề xuất; cấp tốc 0, 3 và 6 tháng.
//    ⚠️ Bản ASEAN tra được là BẢN DỰ THẢO LẦN 5 do một trang tư vấn hồ sơ
//    đăng ký thuốc đăng lại — nội dung khớp với ICH nhưng số hiệu bản hiện
//    hành ở Việt Nam thì CHƯA XÁC MINH.
//  • ICH Q1A(R2) "Stability Testing of New Drug Substances and Products",
//    mục 2.2.7.1 trường hợp chung cho THÀNH PHẨM: dài hạn 25 ± 2 °C /
//    60 ± 5 % RH hoặc 30 ± 2 °C / 65 ± 5 % RH (tối thiểu 12 tháng số liệu khi
//    nộp hồ sơ); trung gian 30 ± 2 °C / 65 ± 5 % RH (tối thiểu 6 tháng);
//    cấp tốc 40 ± 2 °C / 75 ± 5 % RH (tối thiểu 6 tháng). Nếu chọn
//    30 °C / 65 % RH làm điều kiện dài hạn thì KHÔNG có điều kiện trung gian.
//    Lịch lấy mẫu dài hạn: 3 tháng một lần trong năm đầu, 6 tháng một lần
//    trong năm thứ hai, sau đó mỗi năm một lần. Cấp tốc: tối thiểu 3 mốc kể
//    cả mốc đầu và mốc cuối (ví dụ 0, 3, 6 tháng). Trung gian: tối thiểu 4
//    mốc kể cả mốc đầu và cuối (ví dụ 0, 6, 9, 12 tháng).
//  • ICH Q1A(R2) mục 2.2.9 / ICH Q1E: ước tính tuổi thọ bằng cách tìm thời
//    điểm sớm nhất mà giới hạn tin cậy 95 % một phía của đường hồi quy cắt
//    mức chấp nhận. Chỉ tiêu giảm dần theo thời gian thì dùng cận DƯỚI.
//  • ICH Q1E (qua bản ASEAN): nếu số liệu dài hạn phân tích thống kê được và
//    có phân tích, tuổi thọ đề xuất có thể tới GẤP ĐÔI nhưng KHÔNG QUÁ 12
//    tháng vượt quá khoảng thời gian đã có số liệu dài hạn. Nếu không phân
//    tích thống kê thì tối đa gấp 1,5 lần và không quá 6 tháng vượt quá.
//  • "Thay đổi đáng kể" của thành phẩm (ICH Q1A(R2) 2.2.7.1): hàm lượng đổi
//    5 % so với giá trị ban đầu hoặc không đạt tiêu chuẩn; bất kỳ sản phẩm
//    phân huỷ nào vượt mức chấp nhận; không đạt về hình thức, tính chất vật
//    lý và tính năng; không đạt về pH; không đạt độ hoà tan trên 12 đơn vị.
//
// ⚠️ NGƯỠNG HÀM LƯỢNG ĐỂ SUY TUỔI THỌ là tiêu chuẩn THÀNH PHẨM của từng
//    chuyên luận, không phải một con số chung. Ví dụ worked example của
//    hướng dẫn ASEAN cho viên nén paracetamol dùng 95,0–105,0 % so với hàm
//    lượng ghi nhãn. Con số "còn 90 %" hay được dạy trên lớp là THÔNG LỆ,
//    KHÔNG tra được văn bản nào đặt nó làm ngưỡng chung → trang để sinh viên
//    tự chọn ngưỡng và ghi rõ ngưỡng ấy từ đâu ra.
// ⚠️ Mọi tham số động học (`moPhong`: hằng số tốc độ, năng lượng hoạt hoá,
//    hệ số nhạy ẩm, nhạy sáng) là THAM SỐ DẠY HỌC để máy sinh số liệu, KHÔNG
//    phải số liệu thực nghiệm của chế phẩm thật.
// ─────────────────────────────────────────────────────────────────────────

export const PHARM_DO_ON_DINH = [
  // ── Chế độ bảo quản ──────────────────────────────────────────────────
  {
    id: 'dk-asean-dai-han',
    kind: 'dieu-kien',
    nhom: 'asean',
    ma: 'dai-han',
    ten: 'Dài hạn (ASEAN, vùng khí hậu IVb)',
    nhietDoC: 30,
    nhietDoDungSaiC: 2,
    rh: 75,
    rhDungSai: 5,
    thangToiThieu: 12,
    lichLayMauThang: [0, 3, 6, 9, 12, 18, 24, 36, 48, 60],
    ghiChu:
      'Điều kiện chung cho thử dài hạn trong khu vực ASEAN, áp dụng cho hồ sơ đăng ký thuốc ở Việt Nam. Bao bì sơ cấp không thấm hơi nước thì độ ẩm không cần quy định.',
    nguon: 'Hướng dẫn nghiên cứu độ ổn định của ASEAN (ACTD)',
  },
  {
    id: 'dk-asean-cap-toc',
    kind: 'dieu-kien',
    nhom: 'asean',
    ma: 'cap-toc',
    ten: 'Lão hoá cấp tốc (ASEAN)',
    nhietDoC: 40,
    nhietDoDungSaiC: 2,
    rh: 75,
    rhDungSai: 5,
    thangToiThieu: 6,
    lichLayMauThang: [0, 3, 6],
    ghiChu:
      'Tối thiểu 3 mốc kể cả mốc đầu và mốc cuối của nghiên cứu 6 tháng. Nếu dự đoán kết quả sẽ tiến sát ngưỡng thay đổi đáng kể thì thêm mốc thứ tư.',
    nguon: 'Hướng dẫn nghiên cứu độ ổn định của ASEAN (ACTD); ICH Q1A(R2) 2.2.6',
  },
  {
    id: 'dk-ich-dai-han-25',
    kind: 'dieu-kien',
    nhom: 'ich',
    ma: 'dai-han',
    ten: 'Dài hạn (ICH, trường hợp chung)',
    nhietDoC: 25,
    nhietDoDungSaiC: 2,
    rh: 60,
    rhDungSai: 5,
    thangToiThieu: 12,
    lichLayMauThang: [0, 3, 6, 9, 12, 18, 24, 36],
    ghiChu:
      'Cơ sở đăng ký tự chọn 25 °C/60 % RH hoặc 30 °C/65 % RH làm điều kiện dài hạn. Lịch lấy mẫu: 3 tháng một lần năm đầu, 6 tháng một lần năm thứ hai, sau đó mỗi năm một lần.',
    nguon: 'ICH Q1A(R2) mục 2.2.6 và 2.2.7.1',
  },
  {
    id: 'dk-ich-trung-gian',
    kind: 'dieu-kien',
    nhom: 'ich',
    ma: 'trung-gian',
    ten: 'Trung gian (ICH)',
    nhietDoC: 30,
    nhietDoDungSaiC: 2,
    rh: 65,
    rhDungSai: 5,
    thangToiThieu: 6,
    lichLayMauThang: [0, 6, 9, 12],
    ghiChu:
      'Chỉ dùng khi điều kiện dài hạn là 25 °C/65 % RH và xảy ra thay đổi đáng kể ở điều kiện cấp tốc. Nếu điều kiện dài hạn đã là 30 °C/65 % RH thì KHÔNG có điều kiện trung gian.',
    nguon: 'ICH Q1A(R2) mục 2.2.6 và 2.2.7.1',
  },
  {
    id: 'dk-ich-cap-toc',
    kind: 'dieu-kien',
    nhom: 'ich',
    ma: 'cap-toc',
    ten: 'Lão hoá cấp tốc (ICH)',
    nhietDoC: 40,
    nhietDoDungSaiC: 2,
    rh: 75,
    rhDungSai: 5,
    thangToiThieu: 6,
    lichLayMauThang: [0, 3, 6],
    ghiChu: 'Tối thiểu 3 mốc kể cả mốc đầu và mốc cuối của nghiên cứu 6 tháng.',
    nguon: 'ICH Q1A(R2) mục 2.2.6 và 2.2.7.1',
  },

  // ── Bao bì ───────────────────────────────────────────────────────────
  {
    id: 'bb-vi-nhom',
    kind: 'bao-bi',
    ten: 'Vỉ nhôm – nhôm',
    thamHoiNuoc: 'Gần như không thấm',
    // Hệ số nhân vào tốc độ phân huỷ do ẩm và do ánh sáng (tham số dạy học).
    heSoAm: 0.15,
    heSoSang: 0.2,
    ghiChu:
      'Hai mặt đều là lá nhôm nên chắn cả hơi nước lẫn ánh sáng. Với bao bì không thấm hơi nước, hướng dẫn ASEAN cho phép thử dài hạn ở 30 °C mà không quy định độ ẩm.',
  },
  {
    id: 'bb-vi-pvc',
    kind: 'bao-bi',
    ten: 'Vỉ PVC – nhôm',
    thamHoiNuoc: 'Thấm vừa',
    heSoAm: 1.0,
    heSoSang: 0.8,
    ghiChu: 'Mặt PVC trong suốt cho hơi nước và ánh sáng đi qua một phần.',
  },
  {
    id: 'bb-lo-thuy-tinh-nau',
    kind: 'bao-bi',
    ten: 'Lọ thuỷ tinh nâu, nắp kín',
    thamHoiNuoc: 'Không thấm',
    heSoAm: 0.2,
    heSoSang: 0.15,
    ghiChu: 'Thuỷ tinh nâu chắn tia tử ngoại — lựa chọn quen thuộc cho hoạt chất nhạy ánh sáng.',
  },
  {
    id: 'bb-lo-nhua-hut-am',
    kind: 'bao-bi',
    ten: 'Lọ nhựa HDPE kèm gói hút ẩm',
    thamHoiNuoc: 'Thấm chậm, gói hút ẩm giữ khô bên trong một thời gian',
    heSoAm: 0.45,
    heSoSang: 0.9,
    ghiChu:
      'Gói hút ẩm chỉ có tác dụng tới khi bão hoà; sau đó ẩm trong lọ tăng dần. Nhựa trong không chắn được ánh sáng.',
  },
  {
    id: 'bb-lo-nhua-tran',
    kind: 'bao-bi',
    ten: 'Lọ nhựa HDPE trắng, không gói hút ẩm',
    thamHoiNuoc: 'Thấm',
    heSoAm: 1.2,
    heSoSang: 1.0,
    ghiChu: 'Phương án rẻ nhất, nhưng hoạt chất hút ẩm hoặc nhạy sáng thì xuống cấp nhanh.',
  },

  // ── Chế phẩm theo dõi ────────────────────────────────────────────────
  {
    id: 'cp-amox-vien',
    kind: 'che-pham',
    maLo: 'STB-AMX-01',
    ten: 'Amoxicilin 500 mg, viên bao phim',
    hoatChat: 'Amoxicilin trihydrat',
    hamLuongNhanMg: 500,
    hamLuongBanDau: 100.4,
    specDuoi: 90.0,
    specTren: 110.0,
    tapChatGioiHan: 2.0,
    moPhong: {
      // Hằng số tốc độ phân huỷ bậc nhất ở 30 °C, đơn vị 1/tháng.
      kRef30: 0.0032,
      // Năng lượng hoạt hoá, kJ/mol — dùng cho phương trình Arrhenius.
      EaKjMol: 83,
      nhayAm: 1.0,
      nhayAnhSang: 0.3,
      nhieuSd: 0.55,
    },
    ghiChu: 'Hoạt chất dễ thuỷ phân vòng beta-lactam — rất nhạy với ẩm.',
  },
  {
    id: 'cp-vitc-vien',
    kind: 'che-pham',
    maLo: 'STB-VTC-02',
    ten: 'Vitamin C 500 mg, viên nén',
    hoatChat: 'Acid ascorbic',
    hamLuongNhanMg: 500,
    hamLuongBanDau: 101.2,
    specDuoi: 90.0,
    specTren: 120.0,
    tapChatGioiHan: 3.0,
    moPhong: {
      kRef30: 0.0051,
      EaKjMol: 70,
      nhayAm: 1.2,
      nhayAnhSang: 1.0,
      nhieuSd: 0.7,
    },
    ghiChu: 'Bị oxy hoá dưới tác dụng của ánh sáng, ẩm và oxy; đổi màu vàng khi phân huỷ.',
  },
  {
    id: 'cp-para-vien',
    kind: 'che-pham',
    maLo: 'STB-PCM-03',
    ten: 'Paracetamol 500 mg, viên nén',
    hoatChat: 'Paracetamol',
    hamLuongNhanMg: 500,
    hamLuongBanDau: 99.8,
    specDuoi: 95.0,
    specTren: 105.0,
    tapChatGioiHan: 0.5,
    moPhong: {
      kRef30: 0.0008,
      EaKjMol: 95,
      nhayAm: 0.7,
      nhayAnhSang: 0.2,
      nhieuSd: 0.4,
    },
    ghiChu:
      'Chế phẩm rất bền. Ngưỡng 95,0–105,0 % lấy theo ví dụ minh hoạ viên nén paracetamol trong hướng dẫn ASEAN.',
  },
  {
    id: 'cp-ome-vien',
    kind: 'che-pham',
    maLo: 'STB-OME-04',
    ten: 'Omeprazol 20 mg, viên bao tan trong ruột',
    hoatChat: 'Omeprazol',
    hamLuongNhanMg: 20,
    hamLuongBanDau: 100.1,
    specDuoi: 90.0,
    specTren: 110.0,
    tapChatGioiHan: 1.5,
    moPhong: {
      kRef30: 0.0038,
      EaKjMol: 76,
      nhayAm: 1.3,
      nhayAnhSang: 0.9,
      nhieuSd: 0.8,
    },
    ghiChu:
      'Hoạt chất kém bền trong môi trường acid, ẩm và ánh sáng; thường đóng vỉ nhôm. Đổi bao bì ở bảng dưới để thấy tuổi thọ co lại rất nhanh khi bỏ lớp chắn ẩm.',
  },

  // ── Câu ghi nhãn điều kiện bảo quản ──────────────────────────────────
  {
    id: 'nhan-duoi-30',
    kind: 'nhan',
    text: 'Bảo quản ở nhiệt độ dưới 30 °C, tránh ẩm.',
    hop: ['bb-vi-pvc', 'bb-lo-nhua-hut-am', 'bb-lo-nhua-tran'],
    ghiChu:
      'Hướng dẫn ASEAN nêu ví dụ câu ghi nhãn "Bảo quản dưới 30 °C và tránh ẩm" cho vùng khí hậu IVb.',
  },
  {
    id: 'nhan-duoi-30-tranh-sang',
    kind: 'nhan',
    text: 'Bảo quản ở nhiệt độ dưới 30 °C, tránh ẩm và tránh ánh sáng.',
    hop: ['bb-lo-thuy-tinh-nau', 'bb-vi-nhom'],
    ghiChu: 'Dùng cho hoạt chất nhạy ánh sáng, đi kèm bao bì chắn sáng.',
  },
  {
    id: 'nhan-mat',
    kind: 'nhan',
    text: 'Bảo quản ở nơi mát, nhiệt độ 8–15 °C.',
    hop: [],
    ghiChu: 'Chỉ dùng khi số liệu độ ổn định ở 30 °C không đủ chứng minh tuổi thọ mong muốn.',
  },
  {
    id: 'nhan-nhiet-do-phong',
    kind: 'nhan',
    text: 'Bảo quản ở nhiệt độ phòng.',
    hop: [],
    ghiChu:
      'Câu này KHÔNG dùng được: ICH Q1A(R2) yêu cầu tránh các cụm mơ hồ như "điều kiện môi trường xung quanh" hay "nhiệt độ phòng".',
  },

  // ── Quy tắc suy tuổi thọ ─────────────────────────────────────────────
  {
    id: 'qt-tuoi-tho',
    kind: 'quy-tac',
    ten: 'Suy tuổi thọ từ số liệu độ ổn định',
    buoc: [
      'Vẽ hồi quy hàm lượng theo thời gian trên số liệu của điều kiện DÀI HẠN.',
      'Tính giới hạn tin cậy 95 % một phía quanh đường hồi quy; chỉ tiêu giảm dần thì lấy cận dưới.',
      'Tuổi thọ là thời điểm sớm nhất mà cận đó cắt mức chấp nhận của tiêu chuẩn thành phẩm.',
      'Tuổi thọ đề xuất không vượt quá mức ngoại suy cho phép so với thời gian đã có số liệu dài hạn.',
      'Nếu có thay đổi đáng kể ở điều kiện cấp tốc trong khoảng 3–6 tháng thì tuổi thọ phải dựa hoàn toàn vào số liệu dài hạn.',
    ],
    ngoaiSuy: {
      coPhanTichThongKe: { heSo: 2, toiDaThangVuot: 12 },
      khongPhanTichThongKe: { heSo: 1.5, toiDaThangVuot: 6 },
    },
    nguon: 'ICH Q1A(R2) mục 2.2.9; ICH Q1E (qua hướng dẫn ASEAN)',
  },
  {
    id: 'qt-thay-doi-dang-ke',
    kind: 'quy-tac',
    ten: 'Thay đổi đáng kể của thành phẩm',
    buoc: [
      'Hàm lượng thay đổi 5 % so với giá trị ban đầu, hoặc không đạt tiêu chuẩn hàm lượng.',
      'Bất kỳ sản phẩm phân huỷ nào vượt mức chấp nhận của nó.',
      'Không đạt yêu cầu về hình thức, tính chất vật lý và tính năng (màu, tách pha, vón, độ cứng…).',
      'Không đạt yêu cầu về pH.',
      'Không đạt yêu cầu độ hoà tan trên 12 đơn vị.',
    ],
    nguon: 'ICH Q1A(R2) mục 2.2.7.1; hướng dẫn ASEAN mục 4.10.3.2',
  },

  // ── Đề luyện tập ─────────────────────────────────────────────────────
  {
    id: 'bl-amox',
    kind: 'bai-luyen',
    chePhamId: 'cp-amox-vien',
    baoBiId: 'bb-vi-pvc',
    de: 'Lô amoxicilin đóng vỉ PVC – nhôm đã theo dõi 24 tháng ở điều kiện dài hạn ASEAN. Hãy kết luận tuổi thọ đề xuất và câu ghi nhãn điều kiện bảo quản.',
    thangCoSoLieu: 24,
    nhanDungId: 'nhan-duoi-30',
  },
  {
    id: 'bl-vitc',
    kind: 'bai-luyen',
    chePhamId: 'cp-vitc-vien',
    baoBiId: 'bb-lo-thuy-tinh-nau',
    de: 'Lô vitamin C đóng lọ thuỷ tinh nâu đã theo dõi 18 tháng ở điều kiện dài hạn ASEAN. Hãy kết luận tuổi thọ đề xuất và câu ghi nhãn điều kiện bảo quản.',
    thangCoSoLieu: 18,
    nhanDungId: 'nhan-duoi-30-tranh-sang',
  },
  {
    id: 'bl-ome',
    kind: 'bai-luyen',
    chePhamId: 'cp-ome-vien',
    baoBiId: 'bb-vi-nhom',
    de: 'Lô omeprazol đóng vỉ nhôm – nhôm đã theo dõi 12 tháng ở điều kiện dài hạn ASEAN. Hãy kết luận tuổi thọ đề xuất và câu ghi nhãn điều kiện bảo quản.',
    thangCoSoLieu: 12,
    nhanDungId: 'nhan-duoi-30-tranh-sang',
  },
];
