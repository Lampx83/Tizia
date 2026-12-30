// Bài học nào mở được phòng 3D nào (/on-tap → /thi-nghiem và các phòng khác).
// Mỗi dòng: [phòng, môn, [khối từ, khối đến], tên bài phải khớp, tên bài phải loại].
// Khối 0 là mầm non. Thà bỏ sót còn hơn dẫn nhầm: chỉ ghép khi phòng dạy đúng nội dung của bài.
// Thêm dòng mới thì chạy tests/unit/bai-3d.test.mjs.

/** Phòng nằm ngoài /thi-nghiem: mã ảnh → tên hiện trên thẻ. */
export const PHONG_KHAC = {
  'phan-tich-hoa': 'Phân tích hoa',
  'kinh-hien-vi': 'Kính hiển vi',
  'lab-hoa-ao': 'Phòng Hoá học',
  'L2-1-titration': 'Chuẩn độ',
  grapher: 'Vẽ đồ thị hàm số',
};

const KH = 'tnxh khoa-hoc khtn sinh-hoc', AT = 'tnxh khoa-hoc dao-duc hdtn htn gdcd gdqp gdtc cong-nghe', TIN = 'tin-hoc cong-nghe', NHAC = 'am-nhac nghe-thuat';

export const LUAT = [
  // Sinh học, khoa học
  ['quang-hop', KH, [4, 12], /quang hợp/i],
  ['cay-lon', KH, [1, 7], /cây cần gì|thực vật cần gì|nảy mầm|sinh trưởng và phát triển ở thực vật/i],
  ['phan-tich-hoa', KH, [5, 12], /thực vật có hoa|sinh sản ở thực vật|khoá lưỡng phân/i],
  ['phan-bao', KH, [6, 12], /phân bào|nguyên phân|giảm phân|sinh sản của tế bào|nhân đôi - phân li/i],
  ['adn', 'khtn sinh-hoc', [9, 12], /\bADN\b|\bDNA\b/],
  ['te-bao', 'khtn sinh-hoc', [6, 12], /tế bào — đơn vị|tế bào nhân thực|nhân tế bào|ti thể|lưới nội chất/i],
  ['kinh-hien-vi', 'khtn', [6, 6], /kính hiển vi/i],
  ['lai-dau', 'khtn sinh-hoc', [9, 12], /menđen|mendel|quy luật phân li|lai một cặp|lai hai cặp|liên kết gene|hoán vị gene|quy luật di truyền/i, /tương tác gene/i],
  ['tong-hop-protein', 'khtn sinh-hoc', [9, 12], /gene? và protein|phiên mã|dịch mã|mã di truyền|đột biến gene?|sinh tổng hợp protein|biểu hiện gene/i],
  ['quan-the', 'khtn sinh-hoc', [8, 12], /quần thể sinh vật|biến động số lượng|quan hệ giữa các loài/i, /di truyền/i],
  ['cay-nuoc', 'khtn sinh-hoc', [7, 11], /thoát hơi nước|trao đổi nước (và|ở)|vận chuyển (các chất|nước).{0,20}(thực vật|cây)/i],
  ['mang-te-bao', 'sinh-hoc', [10, 12], /màng sinh chất|vận chuyển (thụ|chủ) động/i],
  ['mat', 'khtn vat-ly', [8, 12], /giác quan.{0,8}mắt|các tật của mắt|mắt và (tai|kính)|(cận|viễn) thị/i],
  ['xung-than-kinh', 'khtn sinh-hoc', [8, 12], /hệ thần kinh|nơron|cảm ứng ở động vật — khái quát|điện thế (nghỉ|hoạt động)|synap|xináp/i],
  ['nhuom-gram', 'sinh-hoc', [10, 12], /tế bào nhân sơ|vi sinh vật — khái niệm/i],
  ['tim-dap', KH, [3, 12], /hệ tuần hoàn|tuần hoàn máu|tuần hoàn — tim/i, /nhóm máu/i],
  ['giai-phau', KH, [2, 8], /cơ thể người|bộ máy (hô hấp|tiêu hoá)|hệ (tiêu hoá|hô hấp|bài tiết)|tiêu hoá thức ăn|hệ cơ quan/i, /bệnh/i],
  ['rua-tay', KH + ' htn', [1, 5], /rửa tay|vệ sinh tay|vệ sinh thân thể|vệ sinh cá nhân/i],
  // Vật lí
  ['don-bay', 'khtn vat-ly', [8, 10], /đòn bẩy|mômen lực/i],
  ['con-lac', 'vat-ly', [11, 12], /con lắc đơn/i],
  ['con-lac-lo-xo', 'vat-ly', [10, 12], /con lắc lò xo|dao động điều hoà|năng lượng dao động|dao động tắt dần|định luật hooke/i],
  ['va-cham', 'vat-ly', [10, 10], /va chạm|bảo toàn động lượng|định luật I{1,3} newton|chuyển động thẳng (đều|biến đổi đều)|động năng/i],
  ['chat-khi', 'vat-ly', [10, 12], /đẳng nhiệt|đẳng tích|đẳng áp|khí l[ýí] tưởng|nội năng|nhiệt động lực học|động học phân tử/i],
  ['am-thanh', 'khtn vat-ly', [7, 12], /sóng âm|âm thanh|độ cao của âm|nguồn âm/i, /sóng cơ/i],
  ['roi-tu-do', 'vat-ly', [10, 10], /rơi tự do|chuyển động tròn|lực hướng tâm|lực hấp dẫn/i],
  ['song-co', 'vat-ly', [11, 12], /sóng cơ|giao thoa sóng|sóng dừng/i],
  ['nem-xien', 'vat-ly', [10, 10], /ném xiên/i],
  ['phong-xa', 'vat-ly hoa-hoc', [10, 12], /phóng xạ|chu k[ìỳ] bán rã|phân rã/i],
  ['quang-dien', 'vat-ly', [12, 12], /quang điện|lượng tử/i],
  ['mach-dien', 'khoa-hoc khtn vat-ly cong-nghe', [5, 12], /mạch điện đơn giản|mạch điện gia đình đơn giản|định luật (ôm|ohm)|nối tiếp và song song/i],
  ['may-phat-dien', 'khtn vat-ly cong-nghe', [9, 12], /cảm ứng điện từ|máy phát điện|dòng điện xoay chiều$|xoay chiều — đại cương|suất điện động cảm ứng|sản xuất điện năng/i],
  ['dong-co-dien', 'khtn vat-ly cong-nghe', [8, 12], /động cơ điện|lực từ/i],
  ['bien-ap', 'khtn vat-ly cong-nghe', [9, 12], /máy biến áp|biến thế|truyền tải điện/i],
  ['song-dien-tu', 'vat-ly', [11, 12], /sóng điện từ/i],
  ['nam-cham', 'khtn vat-ly', [7, 12], /nam châm|từ trường|từ phổ|đường sức từ/i, /cảm ứng điện từ|máy phát/i],
  ['thau-kinh', 'khtn vat-ly', [7, 12], /định luật phản xạ|gương phẳng|thấu kính/i],
  ['khuc-xa', 'khtn vat-ly', [9, 11], /khúc xạ|thấu kính — khái niệm/i],
  ['the-chat', 'khoa-hoc khtn vat-ly', [4, 10], /ba thể|nóng chảy|bay hơi|cấu tạo chất/i],
  // Hoá học
  ['dien-phan', 'khtn hoa-hoc vat-ly', [9, 12], /điện phân|chất điện phân/i],
  ['nguyen-tu', 'khtn hoa-hoc vat-ly', [7, 12], /cấu tạo nguyên tử|nguyên tử — cấu tạo|mô hình nguyên tử|nguyên tố hoá học|cấu hình electron|hạt nhân nguyên tử — cấu tạo/i],
  ['phan-tu', 'khtn hoa-hoc', [7, 11], /phân tử — đơn chất|liên kết hoá học sơ đẳng|liên kết cộng hoá trị|metan|etilen|benzen(?! và|\))|· ankan|· anken|rượu etylic/i],
  ['lab-hoa-ao', 'khoa-hoc khtn hoa-hoc', [5, 12], /acid \(axit\)|bazơ \(base\)|muối — tính chất|phản ứng hoá học — khái niệm|sự biến đổi hoá học|axit - bazơ - muối|nhận biết một số chất vô cơ|kim loại — tính chất/i],
  ['L2-1-titration', 'hoa-hoc', [11, 11], /\bpH\b/],
  ['tach-chat', 'khtn hoa-hoc', [6, 11], /tách chất|chất tinh khiết|chưng cất/i],
  ['toc-do-phan-ung', 'khtn hoa-hoc', [7, 12], /tốc độ phản ứng|chất xúc tác|cân bằng hoá học|cân bằng hóa học|le chatelier/i],
  ['kim-loai', 'khtn hoa-hoc', [8, 12], /kim loại — tính chất|dãy hoạt động hoá học|đại cương kim loại|kim loại kiềm|ôn tập kim loại|nhôm \(Al\)|sắt \(Fe\) (—|-) tính|đồng \(Cu\)/i],
  ['pin-galvani', 'khtn hoa-hoc', [9, 12], /ăn mòn kim loại|dãy điện hoá|dãy hoạt động hoá học/i],
  // Trái Đất, lịch sử
  ['trai-dat', 'tnxh khtn lich-su-dia dia-ly', [1, 10], /các mùa|bốn mùa|ngày và đêm|ngày – đêm|vận động quanh mặt trời|mặt trời mọc|mặt trời và ban ngày|trái đất hình cầu/i],
  ['he-mat-troi', 'tnxh khtn lich-su-dia dia-ly lam-quen-toan', [0, 10], /hệ mặt trời|trái đất trong vũ trụ|trái đất và vũ trụ/i],
  ['dia-hinh', 'lich-su-dia-ly lich-su-dia dia-ly', [5, 12], /dạng địa hình|địa hình việt nam|nội lực|ngoại lực/i],
  ['dong-dat', 'lich-su-dia gdqp', [6, 12], /động đất|phòng chống thiên tai/i],
  ['bach-dang', 'lich-su-dia-ly lich-su-dia lich-su', [4, 12], /bạch đằng|ngô quyền/i],
  // Toán
  ['phan-so', 'toan', [4, 6], /phân số/i],
  ['dong-ho', 'toan', [1, 3], /đồng hồ|đọc giờ/i],
  ['hinh-khoi', 'toan', [3, 12], /hình lập phương|hộp chữ nhật|hình trụ|hình nón|khối nón|khối trụ|khối lăng trụ|hình không gian$/i],
  ['xep-khoi', 'cong-nghe', [8, 10], /hình chiếu/i, /trục đo/i],
  ['xac-suat', 'toan', [8, 12], /xác suất/i, /có điều kiện|nâng cao/i],
  ['grapher', 'toan', [8, 12], /đồ thị|khảo sát|hàm số bậc|hàm số mũ|hàm số logarit|cực trị|đơn điệu/i],
  // Tin học, công nghệ
  ['lap-may-tinh', TIN, [3, 12], /phần cứng|bộ phận của máy tính|cấu trúc máy tính|bên trong máy tính/i],
  ['sua-may-tinh', TIN, [4, 12], /bảo quản máy tính|bên trong máy tính/i],
  ['lap-mang', TIN, [6, 12], /mạng máy tính|phân loại mạng|mạng LAN/i],
  ['goi-tin', TIN, [3, 12], /mạng máy tính|internet là gì|internet — (cách hoạt động|kết nối)|giao thức mạng/i],
  ['tuong-lua', 'tin-hoc', [9, 12], /OWASP|an toàn dữ liệu/i],
  ['chi-muc', 'tin-hoc', [8, 12], /cơ sở dữ liệu|CSDL|tìm kiếm (nhị phân|tuyến tính)/i, /nghề/i],
  ['sap-xep', 'tin-hoc', [8, 12], /thuật toán sắp xếp|sắp xếp với python/i],
  ['tim-duong', 'tin-hoc', [4, 12], /thuật toán là gì|khái niệm thuật toán|thuật toán trong cuộc sống|thuật toán và biểu diễn|thuật toán — các bước/i],
  ['thap-ha-noi', 'tin-hoc', [5, 12], /thuật toán - lặp|thực hành thuật toán|thuật toán là gì|khái niệm thuật toán/i],
  ['mang-no-ron', 'tin-hoc', [8, 12], /trí tuệ nhân tạo|AI cơ bản|machine learning|AI trong khoa học/i],
  ['san-xuat-chip', 'vat-ly cong-nghe', [11, 12], /bán dẫn|vi mạch|kĩ thuật điện tử$/i],
  ['day-chuyen', 'cong-nghe', [11, 11], /dây chuyền sản xuất/i],
  ['lai-xe', 'cong-nghe', [11, 11], /an toàn khi sử dụng phương tiện/i],
  // Kinh tế
  ['cung-cau', 'gdcd gdktpl', [10, 12], /cung cầu|cung [–-] cầu/i],
  ['hoa-von', 'gdcd gdktpl htn', [10, 12], /kế hoạch kinh doanh|cơ hội kinh doanh|sản xuất kinh doanh|khởi nghiệp/i],
  ['lai-kep', 'gdcd gdktpl htn', [10, 12], /tiết kiệm và đầu tư|tài chính cá nhân|tín dụng/i],
  // An toàn, sơ cứu
  ['qua-duong', AT + ' the-chat lam-quen-toan', [0, 5], /an toàn giao thông|tham gia giao thông|khi đi đường|khi đi học|đi bộ qua đường|đèn tín hiệu|luật giao thông/i, /mũ bảo hiểm/i],
  ['chua-chay', AT, [3, 12], /hoả hoạn|hỏa hoạn|cháy nổ|phòng cháy/i],
  ['thoat-khoi', AT, [3, 12], /hoả hoạn|hỏa hoạn|cháy nổ|phòng cháy/i, /xưởng|chất độc/i],
  ['cuu-duoi', AT, [3, 12], /đuối nước|an toàn dưới nước|bơi an toàn/i],
  ['ep-tim', AT, [8, 12], /sơ cứu cơ bản|sơ cứu nạn nhân/i],
  ['bao-ho', AT, [8, 12], /an toàn lao động/i],
  // Nghệ thuật, thể chất
  ['dan-piano', NHAC, [1, 9], /nốt nhạc|đọc nhạc|nốt (đen|móc)/i],
  ['nan-gom', 'my-thuat nghe-thuat', [1, 9], /đất nặn|nặn đất sét: đồ vật|gốm/i],
  ['nem-ro', 'gdtc', [5, 12], /ném rổ|ném 3 điểm/i],
  // Tiếng Anh
  ['do-vat', 'tieng-anh', [1, 7], /my (house|home)|classroom things|classroom \(2\)|in the classroom/i],
  ['giao-tiep-hoi-duong', 'tieng-anh', [5, 12], /directions/i],
  ['giao-tiep-lam-quen', 'tieng-anh', [3, 7], /greetings|my friends|introductions/i],
  ['giao-tiep-nha-hang', 'tieng-anh', [4, 9], /food|restaurant/i, /recipes/i],
  ['giao-tiep-kham-benh', 'tieng-anh', [5, 9], /at the doctor|health \(vocab/i],
  ['giao-tiep-san-bay', 'tieng-anh', [7, 12], /\btourism/i],
  ['giao-tiep-khach-san', 'tieng-anh', [7, 12], /\btourism/i],
  ['giao-tiep-mua-sam', 'tieng-anh', [4, 9], /clothes|shopping/i],
  ['giao-tiep-phong-van', 'tieng-anh', [9, 12], /career/i],
  // Mầm non
  ['nong-trai', 'lam-quen-toan', [0, 0], /đếm|vật nuôi/i],
].map(([phong, mon, khoi, co, tru]) => ({ phong, mon: mon.split(' '), khoi, co, tru }));

/**
 * Mã các phòng 3D dạy đúng nội dung của bài (nhiều nhất `toiDa`).
 * @param {{ subject: string, title: string }} bai
 * @param {number} khoi
 * @returns {string[]}
 */
export function phongCuaBai(bai, khoi, toiDa = 2) {
  const ten = String(bai.title || '').normalize('NFC');
  if (/^đề /i.test(ten)) return [];
  return LUAT.filter((l) => khoi >= l.khoi[0] && khoi <= l.khoi[1] && l.mon.includes(bai.subject) && l.co.test(ten) && !l.tru?.test(ten)).slice(0, toiDa).map((l) => l.phong);
}

// Môn có nhiều phòng thí nghiệm đứng trước khi chỉ còn vài chỗ để hiện.
const UU_TIEN = ['khtn', 'khoa-hoc', 'tnxh', 'sinh-hoc', 'vat-ly', 'hoa-hoc', 'lam-quen-toan', 'toan', 'tin-hoc', 'lich-su-dia', 'lich-su-dia-ly', 'lich-su', 'dia-ly'];
const hangMon = (m) => (UU_TIEN.indexOf(m) + 1 || 99);

/**
 * Các phòng 3D của một nhóm bài, lấy luân phiên từng môn để không môn nào chiếm hết chỗ.
 * @param {{ subject: string, title: string }[]} ds
 * @param {number} khoi
 * @returns {string[]}
 */
export function phongCuaNhom(ds, khoi, toiDa = 4) {
  const theoMon = new Map();
  for (const b of ds) for (const p of phongCuaBai(b, khoi)) { const s = theoMon.get(b.subject) || new Set(); s.add(p); theoMon.set(b.subject, s); }
  const hang = [...theoMon].sort((a, b) => hangMon(a[0]) - hangMon(b[0])).map(([, s]) => [...s]), ra = new Set();
  for (let i = 0; ra.size < toiDa && hang.some((h) => i < h.length); i++) for (const h of hang) if (i < h.length && ra.size < toiDa) ra.add(h[i]);
  return [...ra];
}
