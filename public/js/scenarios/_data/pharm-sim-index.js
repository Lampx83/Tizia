// ============================================================
// Danh mục PHÒNG MÔ PHỎNG & CÔNG CỤ của trường Dược (trang /mo-phong-duoc).
// ============================================================
// Gom mọi thứ sinh viên Dược "làm được" trong Tizia về một chỗ, xếp theo toà
// nhà trong khuôn viên trường. Mỗi mục:
//   id     mã, trùng alias trang
//   ic     biểu tượng
//   name   tên hiển thị
//   rd     một câu nói rõ SINH VIÊN LÀM GÌ (không quảng cáo)
//   href   đường dẫn (trang đã chuyển sang Next dùng URL sạch, trang cũ giữ .html)
//   b      mã toà nhà trong khuôn viên (khớp space-sets.js)
//   year   năm học gợi ý trong chương trình 5 năm
//   tag    nhãn ngắn: 'moi' (mới), '3d', 'vr', 'tinh-toan', 'thuc-hanh'
//
// Thêm phòng mới: thêm một mục ở đây rồi seed lại collection 'pharm-sim-index'.
// ============================================================

export const PHARM_SIM_INDEX = [
  // ── PTN Hoá hữu cơ ───────────────────────────────────────
  { id: 'L2-1-titration', ic: '⚗️', name: 'Chuẩn độ acid – base', b: 'lab_org', year: 2, tag: '3d',
    rd: 'Chuẩn độ bằng buret, theo dõi đường cong pH và bắt điểm tương đương.', href: '/L2-1-titration' },
  { id: 'doc-pho', ic: '📉', name: 'Đọc phổ hồng ngoại và tử ngoại', b: 'lab_org', year: 2, tag: 'moi',
    rd: 'Rê lên từng đỉnh phổ, gán nhóm chức rồi chọn đúng cấu trúc của chất chưa biết.', href: '/doc-pho' },
  { id: 'lab-hoa-ao', ic: '🧪', name: 'Lab hoá ảo', b: 'lab_org', year: 1, tag: '' ,
    rd: 'Kéo thả hoá chất vào nhau để xem phản ứng và hiện tượng.', href: '/lab-hoa-ao' },

  // ── PTN Kiểm nghiệm ──────────────────────────────────────
  { id: 'sac-ky-3d', ic: '🧫', name: 'Sắc ký lớp mỏng 3D', b: 'lab_qc', year: 2, tag: '3d',
    rd: 'Chấm mẫu, chạy bản mỏng, soi đèn tử ngoại và tính hệ số di chuyển Rf.', href: '/sac-ky-3d' },
  { id: 'sac-ky-vr-web', ic: '🥽', name: 'Sắc ký bản thực tế ảo', b: 'lab_qc', year: 2, tag: 'vr',
    rd: 'Làm sắc ký bằng tay trong kính thực tế ảo ngay trên trình duyệt.', href: '/sac-ky-vr-web' },
  { id: 'calibration-curve', ic: '📏', name: 'Đường chuẩn tử ngoại – khả kiến', b: 'lab_qc', year: 2, tag: 'tinh-toan',
    rd: 'Dựng đường chuẩn từ dãy dung dịch chuẩn rồi suy nồng độ mẫu thử.', href: '/calibration-curve' },
  { id: 'dilution', ic: '💧', name: 'Pha loãng dung dịch', b: 'lab_qc', year: 1, tag: 'tinh-toan',
    rd: 'Tính thể tích cần lấy theo công thức C₁V₁ = C₂V₂ và tự kiểm bằng bài tập.', href: '/dilution' },
  { id: 'can-phan-tich', ic: '⚖️', name: 'Cân phân tích và pha dung dịch chuẩn', b: 'lab_qc', year: 2, tag: 'moi',
    rd: 'Cân chất chuẩn trên cân phân tích, chuyển định lượng vào bình định mức và tính sai số thật của mình.', href: '/can-phan-tich' },
  { id: 'do-hoa-tan', ic: '🧫', name: 'Thử độ hoà tan', b: 'lab_qc', year: 3, tag: 'moi',
    rd: 'Lắp phép thử, chạy đủ số cốc, xét ba giai đoạn chấp nhận và so hồ sơ hoà tan bằng hệ số f2.', href: '/do-hoa-tan' },
  { id: 'qc-vien-nen', ic: '🔎', name: 'Kiểm nghiệm viên nén', b: 'lab_qc', year: 3, tag: 'moi',
    rd: 'Chạy trọn bộ chỉ tiêu một lô viên nén rồi kết luận đạt hay không đạt.', href: '/qc-vien-nen' },

  // ── PTN Vi sinh ──────────────────────────────────────────
  { id: 'antibiogram-2d', ic: '🦠', name: 'Kháng sinh đồ', b: 'lab_micro', year: 2, tag: '',
    rd: 'Đo vòng vô khuẩn quanh khoanh giấy kháng sinh và phân loại nhạy – trung gian – kháng.', href: '/antibiogram-2d' },

  // ── Xưởng Bào chế – GMP ──────────────────────────────────
  { id: 'bao-che-hub', ic: '🧪', name: 'Bào chế 21 thành phẩm', b: 'gmp', year: 3, tag: '',
    rd: 'Chọn một trong các đơn pha chế rồi vào phòng bào chế làm theo công thức.', href: '/bao-che-hub' },
  { id: 'compounding-lab', ic: '🥣', name: 'Bàn pha chế tự do', b: 'gmp', year: 3, tag: '3d',
    rd: 'Cân hoạt chất, đong dung môi, trộn và đóng gói theo đúng thứ tự thao tác.', href: '/compounding-lab' },
  { id: 'PS15-gmp-factory', ic: '🏭', name: 'Tham quan nhà máy GMP', b: 'gmp', year: 4, tag: '3d',
    rd: 'Đi qua bốn cấp phòng sạch, xem dây chuyền và trả lời các tình huống thực hành tốt sản xuất.', href: '/PS15-gmp-factory' },
  { id: 'do-on-dinh', ic: '🌡️', name: 'Độ ổn định và tuổi thọ thuốc', b: 'gmp', year: 4, tag: 'moi',
    rd: 'Đặt mẫu vào buồng vi khí hậu, tua thời gian rồi suy hạn dùng từ dữ liệu phân huỷ.', href: '/do-on-dinh' },

  // ── Dược lý – Lâm sàng ───────────────────────────────────
  { id: 'L3-3-tuong-tac', ic: '⚠️', name: 'Tương tác thuốc', b: 'clinpharm', year: 3, tag: '',
    rd: 'Ghép cặp thuốc tương tác và chọn cách xử trí phù hợp.', href: '/L3-3-tuong-tac' },
  { id: 'pk-curve', ic: '📈', name: 'Đường cong dược động học', b: 'clinpharm', year: 3, tag: 'tinh-toan',
    rd: 'Chỉnh liều và khoảng cách liều để đưa nồng độ thuốc vào cửa sổ điều trị.', href: '/pk-curve' },
  { id: 'theo-doi-inr', ic: '🩸', name: 'Phòng khám chống đông', b: 'clinpharm', year: 4, tag: 'moi',
    rd: 'Mỗi tuần đọc kết quả đông máu, tìm nguyên nhân làm lệch chỉ số và chỉnh liều cho bệnh nhân ảo.', href: '/theo-doi-inr' },
  { id: 'duoc-soap', ic: '📋', name: 'Viết bệnh án SOAP', b: 'clinpharm', year: 4, tag: '',
    rd: 'Ghi chú dược lâm sàng theo bốn phần: chủ quan, khách quan, nhận định, kế hoạch.', href: '/duoc-soap' },

  // ── BV Thực hành ─────────────────────────────────────────
  { id: 'PS01-er', ic: '🚨', name: 'Cấp cứu phản vệ', b: 'clinic', year: 5, tag: '3d',
    rd: 'Xử trí một ca phản vệ theo phác đồ, nhìn sinh hiệu đổi theo từng quyết định.', href: '/PS01-er' },
  { id: 'pediatric-dose', ic: '👶', name: 'Tính liều cho trẻ em', b: 'clinic', year: 3, tag: 'tinh-toan',
    rd: 'Tính liều theo cân nặng và diện tích da, kiểm tra có vượt liều tối đa không.', href: '/pediatric-dose' },
  { id: 'iv-infusion', ic: '💉', name: 'Tốc độ truyền dịch', b: 'clinic', year: 3, tag: 'tinh-toan',
    rd: 'Tính số giọt mỗi phút và thời gian truyền hết chai dịch.', href: '/iv-infusion' },
  { id: 'chinh-lieu-than', ic: '🫘', name: 'Chỉnh liều theo chức năng thận', b: 'clinic', year: 4, tag: 'moi',
    rd: 'Ước tính chức năng thận bằng hai công thức rồi tra đúng bảng chỉnh liều của từng thuốc.', href: '/chinh-lieu-than' },
  { id: 'khang-sinh-pkpd', ic: '🧬', name: 'Chỉ số PK/PD của kháng sinh', b: 'clinic', year: 4, tag: 'moi',
    rd: 'Chỉnh liều, khoảng cách liều và thời gian truyền để đạt đích của từng nhóm kháng sinh.', href: '/khang-sinh-pkpd' },
  { id: 'tuong-ky-tiem', ic: '🧯', name: 'Pha thuốc tiêm và tương kỵ', b: 'clinic', year: 4, tag: 'moi',
    rd: 'Hoàn nguyên lọ bột, pha vào chai dịch và bắt lỗi tương kỵ trước khi thuốc lên buồng bệnh.', href: '/tuong-ky-tiem' },
  { id: 'bp-measure', ic: '🩺', name: 'Đo huyết áp', b: 'clinic', year: 3, tag: 'thuc-hanh',
    rd: 'Chọn cỡ băng quấn, đặt ống nghe đúng chỗ và nghe tiếng mạch để đọc hai trị số.', href: '/bp-measure' },

  // ── Vườn dược liệu ───────────────────────────────────────
  { id: 'herb-garden-3d', ic: '🌿', name: 'Vườn dược liệu 3D', b: 'garden', year: 2, tag: '3d',
    rd: 'Đi dạo trong vườn, bấm vào từng cây để xem bộ phận dùng và công dụng.', href: '/herb-garden-3d' },
  { id: 'kinh-hien-vi', ic: '🔬', name: 'Kính hiển vi ảo soi bột dược liệu', b: 'garden', year: 2, tag: 'moi',
    rd: 'Đổi vật kính, lấy nét, quét trường nhìn để tìm đặc điểm vi học rồi định danh dược liệu.', href: '/kinh-hien-vi' },
  { id: 'phan-tich-hoa', ic: '🌸', name: 'Phân tích hoa 3D', b: 'garden', year: 1, tag: 'moi',
    rd: 'Xoay hoa 3D, gắp từng vòng, bổ dọc, cắt ngang bầu rồi viết hoa thức và định họ cho 14 cây thuốc.', href: '/phan-tich-hoa' },

  // ── Nhà thuốc GPP ────────────────────────────────────────
  { id: 'nha-thuoc-3d', ic: '🏪', name: 'Nhà thuốc GPP 3D', b: 'gpp', year: 5, tag: '3d',
    rd: 'Đứng sau quầy bán thuốc: nghe khách kể, tra danh mục, tư vấn và bán đúng.', href: '/nha-thuoc-3d' },
  { id: 'tu-thuoc-mo-phong', ic: '💊', name: 'Nhà thuốc thực hành', b: 'gpp', year: 5, tag: 'thuc-hanh',
    rd: 'Làm năm nhiệm vụ nghiệp vụ nhà thuốc: nhận hàng, sắp xếp, phân loại, bán và kiểm kê.', href: '/tu-thuoc-mo-phong.html' },
  { id: 'gpp', ic: '🏬', name: 'Phòng GPP', b: 'gpp', year: 5, tag: 'thuc-hanh',
    rd: 'Thực hành bốn nghiệp vụ của nhà thuốc đạt chuẩn thực hành tốt.', href: '/gpp.html' },
  { id: 'sap-xep-hub', ic: '📦', name: 'Sắp xếp thuốc theo nhóm', b: 'gpp', year: 3, tag: '',
    rd: 'Xếp thuốc vào đúng ngăn theo nhóm điều trị, nhiều phiên bản từ 2D tới thực tế ảo.', href: '/sap-xep-hub' },
  { id: 'dispense', ic: '🧾', name: 'Cấp phát thuốc theo năm đúng', b: 'gpp', year: 4, tag: 'thuc-hanh',
    rd: 'Đọc đơn, lấy đúng thuốc, đúng liều, đúng người và dặn dò người bệnh.', href: '/dispense' },
  { id: 'soi-don', ic: '🔍', name: 'Soi đơn phát hiện vấn đề dùng thuốc', b: 'gpp', year: 5, tag: 'moi',
    rd: 'Bắt vấn đề trên đơn thuốc ảo — kể cả đơn đúng, vì báo bừa cũng bị trừ điểm.', href: '/soi-don' },
  { id: 'day-chuyen-lanh', ic: '❄️', name: 'Dây chuyền lạnh và bảo quản vắc xin', b: 'gpp', year: 5, tag: 'moi',
    rd: 'Xếp tủ lạnh, xử trí sự cố nhiệt độ, đọc chỉ thị lọ và làm thử nghiệm lắc.', href: '/day-chuyen-lanh' },

  // ── TT Mô phỏng – OSCE ───────────────────────────────────
  { id: 'patient-sim', ic: '🗣️', name: 'Bệnh nhân ảo', b: 'sim', year: 5, tag: '',
    rd: 'Hỏi bệnh một bệnh nhân ảo biết trả lời, tập kỹ năng khai thác thông tin.', href: '/patient-sim' },
  { id: 'GC07-osce-championship', ic: '🏆', name: 'Thi OSCE mười trạm', b: 'sim', year: 5, tag: '',
    rd: 'Chạy mười trạm thi kỹ năng có bấm giờ và chấm theo bảng tiêu chí.', href: '/GC07-osce-championship' },
  { id: 'metaverse', ic: '🌐', name: 'Phòng học chung', b: 'sim', year: 5, tag: 'vr',
    rd: 'Vào phòng 3D nhiều người cùng lúc để học và trao đổi theo nhóm.', href: '/metaverse' },
];
