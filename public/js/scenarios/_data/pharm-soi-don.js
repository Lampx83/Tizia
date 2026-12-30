/* Nội dung học cho phòng "Soi đơn thuốc – phát hiện vấn đề dùng thuốc (DRP)"
 * (web-next/app/soi-don) — collection DB: `pharm-soi-don`.
 *
 * ⚠️ NỘI DUNG Y – DƯỢC. Mọi liều, chống chỉ định, tương tác trong file này đều
 * tra được về nguồn ghi ở trường `source` của từng vấn đề. Vấn đề nào không có
 * nguồn đáng tin thì KHÔNG đưa vào. Thêm đơn mới phải kèm nguồn.
 *
 * Người bệnh trong các đơn là NHÂN VẬT HƯ CẤU. Tên là tên Việt Nam thông
 * thường, không lấy thông tin của người thật.
 *
 * Đây là mô phỏng dạy học, không thay thế tờ hướng dẫn sử dụng và hướng dẫn
 * chuyên môn hiện hành.
 */

/* Mười nhóm vấn đề dùng thuốc dùng để sinh viên phân loại. */
export const DRP_TYPES = [
  { id: 'chi-dinh', label: 'Chỉ định không phù hợp', icon: '🎯' },
  { id: 'chong-chi-dinh', label: 'Chống chỉ định hoặc dị ứng', icon: '⛔' },
  { id: 'lieu', label: 'Liều quá cao hoặc quá thấp', icon: '⚖️' },
  { id: 'khoang-cach', label: 'Khoảng cách liều sai', icon: '⏱️' },
  { id: 'trung-lap', label: 'Trùng hoạt chất hoặc trùng nhóm', icon: '👯' },
  { id: 'tuong-tac', label: 'Tương tác thuốc', icon: '🔀' },
  { id: 'thieu-thuoc', label: 'Thiếu thuốc cần thiết', icon: '➕' },
  { id: 'duong-dung', label: 'Đường dùng hoặc dạng bào chế không phù hợp', icon: '💊' },
  { id: 'thoi-diem', label: 'Thời điểm dùng sai', icon: '🕗' },
  { id: 'theo-doi', label: 'Thiếu theo dõi', icon: '🔬' },
];

/* Hướng can thiệp cho dược sĩ chọn sau khi đã bắt được vấn đề. */
export const DRP_ACTIONS = [
  { id: 'ngung', label: 'Đề nghị ngừng thuốc' },
  { id: 'giam-lieu', label: 'Đề nghị giảm liều' },
  { id: 'tang-lieu', label: 'Đề nghị tăng liều' },
  { id: 'gian-khoang-cach', label: 'Giãn khoảng cách giữa các liều' },
  { id: 'doi-thuoc', label: 'Đổi sang thuốc khác an toàn hơn' },
  { id: 'doi-dang', label: 'Đổi dạng bào chế hoặc đường dùng' },
  { id: 'doi-thoi-diem', label: 'Đổi thời điểm uống' },
  { id: 'them-thuoc', label: 'Thêm thuốc còn thiếu' },
  { id: 'them-theo-doi', label: 'Thêm xét nghiệm hoặc dặn dò theo dõi' },
];

/* Yêu cầu HÌNH THỨC của đơn thuốc ngoại trú.
 * Căn cứ: Thông tư 26/2025/TT-BYT về đơn thuốc và kê đơn thuốc hoá dược, sinh
 * phẩm trong điều trị ngoại trú (hiệu lực 01/7/2025, thay Thông tư 52/2017).
 * Số điều, khoản cụ thể của từng mục CHƯA ĐỐI CHIẾU được với bản gốc đăng
 * Công báo — khi dạy chính thức cần tra lại văn bản gốc. */
export const RX_FORM_CHECKS = [
  { id: 'ho-ten', label: 'Họ tên người bệnh' },
  { id: 'tuoi', label: 'Ngày tháng năm sinh hoặc tuổi' },
  { id: 'can-nang', label: 'Cân nặng (bắt buộc với trẻ dưới 72 tháng tuổi)' },
  { id: 'so-dinh-danh', label: 'Số định danh cá nhân, căn cước công dân hoặc hộ chiếu' },
  { id: 'dia-chi', label: 'Nơi thường trú hoặc tạm trú' },
  { id: 'chan-doan', label: 'Chẩn đoán' },
  { id: 'ham-luong', label: 'Mỗi thuốc ghi đủ tên và nồng độ hoặc hàm lượng' },
  { id: 'so-luong', label: 'Số lượng hoặc thể tích của mỗi thuốc' },
  { id: 'lieu-dung', label: 'Liều mỗi lần và số lần dùng trong ngày' },
  { id: 'duong-dung', label: 'Đường dùng của mỗi thuốc' },
  { id: 'thoi-diem', label: 'Thời điểm dùng của mỗi thuốc' },
  { id: 'so-ngay', label: 'Số ngày dùng của mỗi thuốc' },
  { id: 'nguoi-ke', label: 'Họ tên và chữ ký của người kê đơn' },
];

export const DRP_PRESCRIPTIONS = [
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-01',
    title: 'Trẻ 4 tuổi, viêm họng cấp',
    clinic: 'Phòng khám Nhi — Trung tâm Y tế huyện',
    date: '12/3',
    clean: false,
    patient: {
      name: 'Nguyễn Minh Khôi',
      sex: 'Nam',
      ageText: '4 tuổi (48 tháng)',
      weightKg: null,
      idNo: '',
      address: 'Xã Tân Lập',
      dx: 'Viêm họng cấp',
      allergies: 'Không ghi nhận',
      kidney: 'Chưa làm xét nghiệm',
      comorbid: [],
      currentMeds: [],
      story:
        'Bé ho, chảy mũi trong, khàn tiếng 2 ngày, sốt nhẹ 37,8 °C. Khám: họng đỏ, không có mủ, không hạch góc hàm, không làm test nhanh liên cầu.',
    },
    items: [
      { id: 'r1', name: 'Amoxicilin 500 mg', form: 'Viên nang', dose: '1 viên × 3 lần/ngày', qty: '21 viên', route: 'Uống', timing: 'Sau ăn', days: 7 },
      { id: 'r2', name: 'Aspirin 325 mg', form: 'Viên nén', dose: '1 viên khi sốt trên 38,5 °C', qty: '10 viên', route: 'Uống', timing: 'Sau ăn', days: 5 },
      { id: 'r3', name: 'Paracetamol 500 mg', form: 'Viên nén', dose: '1 viên mỗi 3 giờ khi sốt, tối đa 6 lần/ngày', qty: '20 viên', route: 'Uống', timing: 'Khi sốt', days: 5 },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1'], type: 'chi-dinh', fix: 'ngung',
        title: 'Kháng sinh cho viêm họng hướng căn nguyên virus',
        why: 'Bệnh cảnh ho, chảy mũi trong, khàn tiếng, họng đỏ không mủ nghiêng về virus. Không có test nhanh kháng nguyên hay cấy họng dương tính thì chưa có căn cứ chẩn đoán viêm họng do liên cầu nhóm A để dùng kháng sinh.',
        source: 'CDC — Group A strep pharyngitis (chẩn đoán xác định bằng test nhanh kháng nguyên hoặc cấy họng); Hướng dẫn IDSA về viêm họng do liên cầu nhóm A',
      },
      {
        id: 'i2', itemIds: ['r1'], type: 'duong-dung', fix: 'doi-dang',
        title: 'Viên nang 500 mg cho trẻ 4 tuổi',
        why: 'Trẻ 4 tuổi khó nuốt viên nang, và liều ở trẻ phải tính theo cân nặng. Dạng bột pha hỗn dịch cho phép đong đúng số mg/kg.',
        source: 'Hướng dẫn IDSA/CDC: amoxicilin dạng hỗn dịch, liều theo cân nặng ở trẻ em',
      },
      {
        id: 'i3', itemIds: ['r2'], type: 'chong-chi-dinh', fix: 'ngung',
        title: 'Aspirin cho trẻ nhỏ đang nhiễm virus',
        why: 'Aspirin chống chỉ định ở trẻ dưới 16 tuổi vì nguy cơ hội chứng Reye, nhất là khi đang có nhiễm virus. Cơ quan quản lý dược Anh khẳng định lại chống chỉ định này; cơ quan quản lý Mỹ khuyến cáo không dùng aspirin cho người dưới 19 tuổi khi đang sốt.',
        source: 'MHRA Drug Safety Update 2009; NHS — Reye\'s syndrome; FDA',
      },
      {
        id: 'i4', itemIds: ['r3'], type: 'lieu', fix: 'giam-lieu',
        title: 'Paracetamol vượt xa liều tối đa theo cân nặng',
        why: 'Bé khoảng 15 kg. Liều thường dùng là 10–15 mg/kg mỗi lần, tổng không quá 60 mg/kg trong 24 giờ, tức khoảng 900 mg/ngày. Đơn cho tới 6 × 500 mg = 3000 mg/ngày, gấp hơn ba lần giới hạn.',
        source: 'Tổng quan Pain and Therapy 2015: 10–15 mg/kg mỗi 4–6 giờ, tối đa 60 mg/kg/ngày',
      },
      {
        id: 'i5', itemIds: ['r3'], type: 'khoang-cach', fix: 'gian-khoang-cach',
        title: 'Khoảng cách 3 giờ là quá dày',
        why: 'Paracetamol dùng cách nhau 4–6 giờ và không quá 5 lần trong 24 giờ. Khoảng cách 3 giờ làm tổng liều ngày vọt lên nhanh.',
        source: 'Tổng quan Pain and Therapy 2015; tờ hướng dẫn liều paracetamol cho trẻ em',
      },
    ],
    formIssues: ['can-nang', 'so-dinh-danh'],
    debrief:
      'Đơn này gộp ba kiểu sai hay gặp nhất ở phòng khám nhi: dùng kháng sinh khi chưa có bằng chứng vi khuẩn, bẻ thuốc người lớn cho trẻ, và cộng dồn liều hạ sốt. Thiếu cân nặng trên đơn khiến không ai kiểm lại được liều.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-02',
    title: 'Nữ 68 tuổi, đái tháo đường type 2 và suy thận',
    clinic: 'Phòng khám Nội tiết — Bệnh viện đa khoa tỉnh',
    date: '04/4',
    clean: false,
    patient: {
      name: 'Trần Thị Hạnh',
      sex: 'Nữ',
      ageText: '68 tuổi',
      weightKg: 54,
      idNo: '0010680xxxxx',
      address: 'Phường Hoà Bình',
      dx: 'Đái tháo đường type 2; Tăng huyết áp; Thoái hoá khớp gối hai bên',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 24 mL/phút/1,73 m² (bệnh thận mạn giai đoạn 4)',
      comorbid: ['Tăng huyết áp 8 năm', 'Thoái hoá khớp gối'],
      currentMeds: [],
      story: 'Người bệnh đau gối nhiều hơn một tháng nay. Xét nghiệm gần nhất: creatinin tăng, eGFR 24 mL/phút/1,73 m².',
    },
    items: [
      { id: 'r1', name: 'Metformin 1000 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Ngay sau ăn', days: 30 },
      { id: 'r2', name: 'Enalapril 10 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi sáng', days: 30 },
      { id: 'r3', name: 'Furosemid 40 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi sáng', days: 30 },
      { id: 'r4', name: 'Diclofenac 50 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Sau ăn', days: 30 },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1'], type: 'chong-chi-dinh', fix: 'ngung',
        title: 'Metformin khi eGFR dưới 30',
        why: 'Metformin chống chỉ định khi eGFR dưới 30 mL/phút/1,73 m² vì nguy cơ nhiễm toan lactic. Người bệnh đang ở mức 24. Cơ quan quản lý dược Mỹ còn yêu cầu cân nhắc lợi ích – nguy cơ ngay từ khi eGFR xuống dưới 45 và ngừng hẳn khi dưới 30.',
        source: 'FDA Drug Safety Communication 2016 về metformin và chức năng thận; EMA',
      },
      {
        id: 'i2', itemIds: ['r4'], type: 'tuong-tac', fix: 'ngung',
        title: 'Bộ ba thuốc kháng viêm – ức chế men chuyển – lợi tiểu',
        why: 'Phối hợp thuốc chống viêm không steroid với thuốc tác động hệ renin–angiotensin và lợi tiểu (hay gọi là bộ ba "triple whammy") làm tăng nguy cơ tổn thương thận cấp. Nguy cơ cao nhất trong 30 ngày đầu, và cao hơn nữa ở người trên 75 tuổi hoặc đã có suy thận — đúng hoàn cảnh người bệnh này.',
        source: 'Nghiên cứu bệnh – chứng lồng ghép (RR 1,31; KTC 95% 1,12–1,53); tổng quan Advances in Therapy 2021; Medsafe New Zealand',
      },
      {
        id: 'i3', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không hẹn kiểm tra creatinin và kali máu',
        why: 'Người bệnh thận mạn giai đoạn 4 dùng cùng lúc thuốc ức chế men chuyển và lợi tiểu quai cần được theo dõi creatinin và kali máu. Đơn 30 ngày mà không có chỉ định xét nghiệm hay hẹn tái khám là bỏ trống khâu an toàn.',
        source: 'EMA 2014 về chẹn kép hệ renin–angiotensin (yêu cầu theo dõi chức năng thận, điện giải, huyết áp); Medsafe New Zealand',
      },
    ],
    formIssues: [],
    debrief:
      'Hình thức đơn này đủ mục — và đó chính là bài học: đơn trình bày đẹp vẫn có thể nguy hiểm. Chức năng thận là thông tin phải đọc trước khi soi bất kỳ dòng thuốc nào.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-03',
    title: 'Nam 52 tuổi, tăng huyết áp trên nền hen phế quản',
    clinic: 'Phòng khám Tim mạch — Bệnh viện đa khoa khu vực',
    date: '19/5',
    clean: false,
    patient: {
      name: 'Lê Văn Tuấn',
      sex: 'Nam',
      ageText: '52 tuổi',
      weightKg: 70,
      idNo: '',
      address: 'Phường Trung Sơn',
      dx: 'Tăng huyết áp độ 2',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 76 mL/phút/1,73 m²',
      comorbid: ['Hen phế quản từ nhỏ, hiện dùng salbutamol xịt khi khó thở'],
      currentMeds: ['Salbutamol xịt định liều, dùng khi khó thở'],
      story: 'Huyết áp đo tại phòng khám 162/98 mmHg. Khoảng hai tháng nay mỗi tháng lên cơn khó thở một lần, phải xịt thuốc cắt cơn.',
    },
    items: [
      { id: 'r1', name: 'Propranolol 40 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Sáng và tối', days: 30 },
      { id: 'r2', name: 'Enalapril 10 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi sáng', days: 30 },
      { id: 'r3', name: 'Losartan 50 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi tối', days: 30 },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1'], type: 'chong-chi-dinh', fix: 'doi-thuoc',
        title: 'Thuốc chẹn beta không chọn lọc ở người hen phế quản',
        why: 'Propranolol chẹn cả thụ thể beta2 nên gây co thắt phế quản. Tờ thông tin sản phẩm liệt kê tiền sử hen phế quản hoặc co thắt phế quản vào phần chống chỉ định, và từng có ca tử vong do hen sau khi kê nhầm.',
        source: 'SmPC propranolol (emc, mục chống chỉ định); thư của nhà sản xuất đăng trên BMJ 1996',
      },
      {
        id: 'i2', itemIds: ['r2', 'r3'], type: 'trung-lap', fix: 'ngung',
        title: 'Chẹn kép hệ renin–angiotensin',
        why: 'Enalapril (ức chế men chuyển) và losartan (chẹn thụ thể angiotensin) cùng tác động một hệ. Cơ quan Quản lý Dược phẩm châu Âu kết luận không khuyến cáo phối hợp này ở bất kỳ người bệnh nào vì làm tăng nguy cơ tăng kali máu, tổn thương thận và tụt huyết áp so với dùng một thuốc.',
        source: 'EMA 2014 — hạn chế phối hợp các thuốc tác động hệ renin–angiotensin (khuyến nghị PRAC được CHMP thông qua)',
      },
      {
        id: 'i3', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không hẹn xét nghiệm kali máu và creatinin',
        why: 'Khi đã dùng thuốc tác động hệ renin–angiotensin thì phải theo dõi kali máu và chức năng thận, nhất là trong trường hợp phối hợp. Đơn không có chỉ định xét nghiệm nào.',
        source: 'EMA 2014 — yêu cầu theo dõi chức năng thận, điện giải và huyết áp',
      },
    ],
    formIssues: ['so-dinh-danh'],
    debrief:
      'Hai lỗi ở đây đều xuất phát từ việc không đọc phần bệnh kèm: tiền sử hen nằm ngay trong hồ sơ, và hai thuốc hạ áp lại cùng một cơ chế. Đơn cũng thiếu số định danh cá nhân.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-04',
    title: 'Nam 60 tuổi, viêm phổi cộng đồng trên nền rối loạn lipid máu',
    clinic: 'Phòng khám Nội tổng hợp — Bệnh viện đa khoa tỉnh',
    date: '02/6',
    clean: false,
    patient: {
      name: 'Phạm Quốc Dũng',
      sex: 'Nam',
      ageText: '60 tuổi',
      weightKg: 78,
      idNo: '0010600xxxxx',
      address: 'Phường Đông Hải',
      dx: 'Viêm phổi mắc phải cộng đồng mức độ nhẹ; Rối loạn lipid máu; Tăng huyết áp',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 71 mL/phút/1,73 m²',
      comorbid: ['Rối loạn lipid máu 3 năm', 'Tăng huyết áp 5 năm'],
      currentMeds: ['Simvastatin 40 mg, uống buổi tối', 'Amlodipin 10 mg, uống buổi sáng'],
      story: 'Ho có đờm, sốt 38,5 °C ba ngày. Người bệnh mang theo hộp thuốc đang dùng hằng ngày.',
    },
    items: [
      { id: 'r1', name: 'Clarithromycin 500 mg', form: 'Viên nén bao phim', dose: '1 viên × 2 lần/ngày', qty: '14 viên', route: 'Uống', timing: 'Sau ăn', days: 7 },
      { id: 'r2', name: 'Simvastatin 40 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi tối', days: 30 },
      { id: 'r3', name: 'Paracetamol 500 mg', form: 'Viên nén', dose: '1–2 viên khi sốt, tối đa 6 viên/ngày', qty: '20 viên', route: 'Uống', timing: 'Khi sốt, cách nhau ít nhất 4 giờ', days: 5 },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1', 'r2'], type: 'tuong-tac', fix: 'doi-thuoc',
        title: 'Clarithromycin phối hợp với simvastatin',
        why: 'Clarithromycin ức chế mạnh CYP3A4, làm nồng độ simvastatin tăng vọt và kéo theo nguy cơ bệnh cơ, tiêu cơ vân. Cơ quan quản lý xếp clarithromycin vào nhóm chống chỉ định dùng cùng simvastatin. Nếu bắt buộc dùng kháng sinh này thì hướng dẫn thực hành đề nghị tạm ngừng statin trong đợt điều trị ngắn, hoặc chọn kháng sinh khác.',
        source: 'MHRA Drug Safety Update — Simvastatin: updated advice on drug interactions; nhãn simvastatin của FDA',
      },
      {
        id: 'i2', itemIds: ['r2'], type: 'lieu', fix: 'giam-lieu',
        title: 'Simvastatin 40 mg khi đang dùng amlodipin',
        why: 'Khi dùng cùng amlodipin hoặc diltiazem, liều simvastatin tối đa khuyến cáo là 20 mg/ngày. Dữ liệu cảnh giác dược ghi nhận số báo cáo tiêu cơ vân với simvastatin 40 mg kèm amlodipin cao hơn hẳn so với mức 20 mg.',
        source: 'MHRA Drug Safety Update — Simvastatin: dose limitations with concomitant amlodipine or diltiazem',
      },
      {
        id: 'i3', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không dặn dấu hiệu tổn thương cơ',
        why: 'Người bệnh đang ở tình huống nguy cơ bệnh cơ cao nhưng đơn không dặn báo ngay khi đau cơ, yếu cơ hay nước tiểu sẫm màu, cũng không hẹn kiểm tra lại.',
        source: 'MHRA Drug Safety Update về tương tác của simvastatin; tờ hướng dẫn sử dụng simvastatin',
      },
    ],
    formIssues: [],
    debrief:
      'Vấn đề của đơn này nằm ở chỗ giao nhau giữa thuốc mới kê và thuốc người bệnh đang dùng sẵn. Không hỏi "bác đang uống thuốc gì" thì không thể bắt được cả hai lỗi.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-05',
    title: 'Nữ 61 tuổi, suy giáp và loãng xương',
    clinic: 'Phòng khám Nội tiết — Bệnh viện đa khoa thành phố',
    date: '21/7',
    clean: false,
    patient: {
      name: 'Hoàng Thị Mai',
      sex: 'Nữ',
      ageText: '61 tuổi',
      weightKg: 58,
      idNo: '0010610xxxxx',
      address: 'Phường Quang Trung',
      dx: 'Suy giáp đang chỉnh liều; Loãng xương sau mãn kinh',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 79 mL/phút/1,73 m²',
      comorbid: [],
      currentMeds: [],
      story: 'Người bệnh quen uống tất cả thuốc một lượt sau bữa sáng cho dễ nhớ.',
    },
    items: [
      { id: 'r1', name: 'Levothyroxin 75 mcg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Sau ăn sáng, uống cùng các thuốc khác', days: 30 },
      { id: 'r2', name: 'Calci carbonat 500 mg + vitamin D3 400 IU', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Sau ăn sáng', days: 30 },
      { id: 'r3', name: 'Alendronat 70 mg', form: 'Viên nén', dose: '1 viên × 1 lần/tuần', qty: '4 viên', route: 'Uống', timing: 'Sau ăn tối, uống với sữa', days: null },
    ],
    issues: [
      {
        id: 'i1', itemIds: ['r1', 'r2'], type: 'thoi-diem', fix: 'doi-thoi-diem',
        title: 'Levothyroxin uống sau ăn và cùng lúc với calci',
        why: 'Levothyroxin hấp thu tốt nhất khi bụng đói, uống ít nhất 30–60 phút trước bữa sáng. Uống cùng chế phẩm calci hoặc sắt làm giảm hấp thu, nên khuyến cáo cách nhau ít nhất 4 giờ. Một báo cáo ghi nhận calci carbonat dùng trong vòng 4 giờ làm giảm hấp thu levothyroxin gần một phần ba.',
        source: 'Drugs.com — hướng dẫn dùng levothyroxin cùng thuốc khác; báo cáo ca về calci carbonat (PeaceHealth tổng hợp, mức bằng chứng còn hạn chế)',
      },
      {
        id: 'i2', itemIds: ['r3'], type: 'thoi-diem', fix: 'doi-thoi-diem',
        title: 'Alendronat uống sau ăn tối và uống với sữa',
        why: 'Tờ hướng dẫn sử dụng yêu cầu uống alendronat khi vừa ngủ dậy, chỉ với nước lọc, ít nhất 30 phút trước thức ăn, đồ uống hay thuốc khác, và không nằm xuống trong ít nhất 30 phút. Sữa, trà, cà phê, nước khoáng đều không được dùng để uống thuốc này.',
        source: 'Nhãn alendronat natri (DailyMed); chuyên luận alendronat (Drugs.com)',
      },
      {
        id: 'i3', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không hẹn xét nghiệm TSH',
        why: 'Người bệnh đang trong giai đoạn chỉnh liều hormon giáp nhưng đơn không có chỉ định xét nghiệm TSH để đánh giá và hiệu chỉnh liều.',
        source: 'Thực hành chỉnh liều levothyroxin dựa trên TSH (hướng dẫn chuyên khoa nội tiết)',
      },
    ],
    formIssues: ['so-ngay'],
    debrief:
      'Cả ba thuốc trong đơn đều đúng chỉ định và đúng liều. Sai nằm ở thời điểm uống — kiểu lỗi mà chỉ dược sĩ cấp phát mới bắt được khi hỏi người bệnh uống thuốc thế nào. Đơn cũng không ghi số ngày dùng của alendronat.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-06',
    title: 'Nữ 45 tuổi, đái tháo đường type 2 mới chẩn đoán',
    clinic: 'Phòng khám Nội tiết — Bệnh viện đa khoa thành phố',
    date: '08/8',
    clean: true,
    patient: {
      name: 'Vũ Thị Lan',
      sex: 'Nữ',
      ageText: '45 tuổi',
      weightKg: 62,
      idNo: '0010450xxxxx',
      address: 'Phường Bạch Đằng',
      dx: 'Đái tháo đường type 2 mới chẩn đoán; Rối loạn lipid máu',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 82 mL/phút/1,73 m²',
      comorbid: [],
      currentMeds: [],
      story: 'Người bệnh không dùng thuốc nào khác, không có bệnh gan, không có thai.',
    },
    items: [
      { id: 'r1', name: 'Metformin 500 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Ngay sau ăn sáng và sau ăn tối', days: 30 },
      { id: 'r2', name: 'Atorvastatin 20 mg', form: 'Viên nén bao phim', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Buổi tối', days: 30 },
      { id: 'r3', name: 'Paracetamol 500 mg', form: 'Viên nén', dose: '1 viên khi đau đầu, tối đa 6 viên/ngày', qty: '10 viên', route: 'Uống', timing: 'Khi đau, cách nhau ít nhất 4 giờ', days: 5 },
    ],
    issues: [],
    formIssues: [],
    debrief:
      'Đơn này không có vấn đề. Chức năng thận cho phép dùng metformin, liều khởi đầu thấp uống sau ăn để giảm tác dụng phụ tiêu hoá, atorvastatin không bị giới hạn liều bởi thuốc nào trong đơn, paracetamol ghi rõ khoảng cách và mức tối đa dưới 4 g/ngày. Kết luận "không có vấn đề" cũng là một kết luận chuyên môn — báo bừa một vấn đề ở đây là làm phiền bác sĩ và làm người bệnh mất tin tưởng.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-07',
    title: 'Nam 70 tuổi, thoái hoá khớp gối, tiền sử xuất huyết tiêu hoá',
    clinic: 'Phòng khám Cơ xương khớp — Bệnh viện đa khoa tỉnh',
    date: '15/9',
    clean: false,
    patient: {
      name: 'Đỗ Văn Bình',
      sex: 'Nam',
      ageText: '70 tuổi',
      weightKg: 66,
      idNo: '',
      address: 'Xã Nam Phong',
      dx: 'Thoái hoá khớp gối hai bên',
      allergies: 'Không ghi nhận',
      kidney: 'eGFR 64 mL/phút/1,73 m²',
      comorbid: ['Xuất huyết tiêu hoá do loét dạ dày cách đây 2 năm', 'Nhồi máu cơ tim cũ 3 năm'],
      currentMeds: ['Aspirin 81 mg, uống 1 viên/ngày (dự phòng sau nhồi máu cơ tim)'],
      story: 'Người bệnh đau gối khi lên xuống cầu thang, xin thuốc uống dài ngày.',
    },
    items: [
      { id: 'r1', name: 'Meloxicam 15 mg', form: 'Viên nén', dose: '1 viên × 1 lần/ngày', qty: '30 viên', route: 'Uống', timing: 'Sau ăn', days: 30 },
      { id: 'r2', name: 'Prednisolon 5 mg', form: 'Viên nén', dose: '1 viên × 2 lần/ngày', qty: '60 viên', route: 'Uống', timing: 'Sau ăn sáng và sau ăn trưa', days: 30 },
      { id: 'r3', name: 'Glucosamin sulfat 500 mg', form: 'Viên nang', dose: '1 viên × 3 lần/ngày', qty: '90 viên', route: 'Uống', timing: 'Sau ăn', days: 30 },
    ],
    issues: [
      {
        id: 'i1', itemIds: [], type: 'thieu-thuoc', fix: 'them-thuoc',
        title: 'Thiếu thuốc bảo vệ dạ dày',
        why: 'Người bệnh có tiền sử biến chứng loét là xuất huyết tiêu hoá, trên 65 tuổi, đang dùng thuốc chống kết tập tiểu cầu — đủ nhiều yếu tố nguy cơ tiêu hoá. Y văn khuyến cáo dự phòng bằng thuốc ức chế bơm proton trước khi kê thuốc chống viêm không steroid cho nhóm này.',
        source: 'Tổng quan về dự phòng biến chứng loét do thuốc chống viêm không steroid (PubMed 19240698, 26775657)',
      },
      {
        id: 'i2', itemIds: ['r1'], type: 'tuong-tac', fix: 'ngung',
        title: 'Meloxicam cộng thêm vào aspirin đang dùng',
        why: 'Dùng đồng thời thuốc chống viêm không steroid với thuốc chống kết tập tiểu cầu là một trong những yếu tố nguy cơ loét và biến chứng loét được liệt kê rõ. Trên người đã từng xuất huyết tiêu hoá, phối hợp này phải được cân nhắc lại thay vì kê 30 ngày.',
        source: 'Tổng quan về dự phòng biến chứng loét do thuốc chống viêm không steroid (yếu tố nguy cơ: tuổi trên 65, tiền sử loét, dùng kèm thuốc chống kết tập tiểu cầu, corticoid, chống đông)',
      },
      {
        id: 'i3', itemIds: ['r2'], type: 'tuong-tac', fix: 'ngung',
        title: 'Corticoid uống kèm thuốc chống viêm không steroid',
        why: 'Corticoid dùng kèm cũng nằm trong danh sách yếu tố nguy cơ loét. Cộng corticoid uống 30 ngày vào meloxicam và aspirin là chồng ba yếu tố nguy cơ tiêu hoá lên cùng một người bệnh đã từng xuất huyết.',
        source: 'Tổng quan về dự phòng biến chứng loét do thuốc chống viêm không steroid',
      },
      {
        id: 'i4', itemIds: [], type: 'theo-doi', fix: 'them-theo-doi',
        title: 'Không dặn dấu hiệu cảnh báo xuất huyết tiêu hoá',
        why: 'Đơn dài 30 ngày nhưng không dặn người bệnh ngừng thuốc và đi khám ngay khi đi ngoài phân đen, nôn ra máu, đau thượng vị tăng; cũng không hẹn tái khám.',
        source: 'Hướng dẫn thực hành: dùng liều thấp nhất có hiệu lực, thời gian ngắn nhất và rà soát định kỳ yếu tố nguy cơ',
      },
    ],
    formIssues: ['so-dinh-danh'],
    debrief:
      'Đây là đơn điển hình của việc "chỉ nhìn khớp gối". Toàn bộ nguy cơ nằm ở tiền sử tiêu hoá và thuốc tim mạch đang dùng. Vấn đề nặng nhất lại là một thuốc KHÔNG có trong đơn.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'don-08',
    title: 'Trẻ 5 tuổi, viêm họng do liên cầu nhóm A',
    clinic: 'Phòng khám Nhi — Trung tâm Y tế thành phố',
    date: '27/10',
    clean: true,
    patient: {
      name: 'Trần Gia Hân',
      sex: 'Nữ',
      ageText: '5 tuổi (60 tháng)',
      weightKg: 18,
      idNo: '0010180xxxxx',
      address: 'Phường Hùng Vương',
      dx: 'Viêm họng cấp do liên cầu nhóm A (test nhanh kháng nguyên dương tính)',
      allergies: 'Không dị ứng penicilin',
      kidney: 'Không có dấu hiệu bất thường',
      comorbid: [],
      currentMeds: [],
      story: 'Bé sốt 39 °C, đau họng, amidan có mủ, hạch góc hàm sưng đau, không ho. Test nhanh kháng nguyên liên cầu nhóm A dương tính.',
    },
    items: [
      { id: 'r1', name: 'Amoxicilin bột pha hỗn dịch 250 mg/5 mL', form: 'Hỗn dịch uống', dose: '9 mL (450 mg) × 2 lần/ngày', qty: '2 lọ 60 mL', route: 'Uống', timing: 'Sáng và tối', days: 10 },
      { id: 'r2', name: 'Paracetamol hỗn dịch 250 mg/5 mL', form: 'Hỗn dịch uống', dose: '5 mL (250 mg) khi sốt từ 38,5 °C, tối đa 4 lần/ngày', qty: '1 lọ 60 mL', route: 'Uống', timing: 'Khi sốt, cách nhau ít nhất 6 giờ', days: 5 },
    ],
    issues: [],
    formIssues: [],
    debrief:
      'Đơn này không có vấn đề. Chẩn đoán có bằng chứng vi sinh nên kháng sinh là đúng chỉ định; amoxicilin 25 mg/kg × 2 lần/ngày trong 10 ngày đúng phác đồ khuyến cáo cho viêm họng liên cầu nhóm A ở trẻ không dị ứng penicilin (tối đa 500 mg mỗi lần). Paracetamol 250 mg mỗi lần ≈ 14 mg/kg, tổng 1000 mg/ngày ≈ 56 mg/kg/ngày, nằm dưới mốc 60 mg/kg/24 giờ, khoảng cách 6 giờ hợp lệ. Cân nặng được ghi đúng theo yêu cầu với trẻ dưới 72 tháng tuổi.',
    sources: [
      'IDSA — Clinical Practice Guideline for Group A Streptococcal Pharyngitis: amoxicilin 50 mg/kg × 1 lần/ngày (tối đa 1000 mg) hoặc 25 mg/kg × 2 lần/ngày (tối đa 500 mg), 10 ngày',
      'CDC — Group A Strep Pharyngitis (phác đồ và chẩn đoán xác định)',
    ],
  },
];
