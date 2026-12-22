/* NỘI DUNG HỌC — Phòng mô phỏng "Chỉ số dược động học/dược lực học của kháng
 * sinh" (/khang-sinh-pkpd)
 *
 * Collection DB: pharm-khang-sinh-pkpd
 * Trang web-next/app/khang-sinh-pkpd/page.tsx đọc mảng này qua fetchContent().
 * MÔ HÌNH TOÁN (nồng độ theo thời gian, diện tích dưới đường cong, thời gian
 * trên ngưỡng ức chế) nằm trong code của trang — ở đây chỉ có nội dung tra cứu.
 *
 * ⚠️ CÔNG CỤ MÔ PHỎNG DẠY HỌC. Không dùng để quyết định điều trị cho người
 * bệnh thật.
 *
 * ⚠️ VÌ SAO Ở ĐÂY KHÔNG CÓ HẰNG SỐ DƯỢC ĐỘNG HỌC CỦA TỪNG THUỐC
 * (thời gian bán thải, thể tích phân bố): những con số ấy thay đổi rất mạnh
 * theo bệnh nhân — đặc biệt ở người bệnh nặng và người suy thận — nên không có
 * một giá trị "chuẩn" để ghi vào bảng. Trang mô phỏng cho sinh viên TỰ ĐẶT các
 * tham số này bằng thanh trượt, giống như khi đọc kết quả định lượng của một ca
 * cụ thể. Đích PK/PD (các con số trong file này) thì có nguồn rõ ràng.
 *
 * Mỗi phần tử có `id` và `kind`:
 *   kind 'group' — một nhóm chỉ số PK/PD, kèm đích và cách tối ưu liều
 *   kind 'tdm'   — một thuốc có theo dõi nồng độ trong máu (khoảng điều trị hẹp)
 */

export const ANTIBIOTIC_PKPD = [
  // ───────────── Nhóm 1: phụ thuộc THỜI GIAN ─────────────
  {
    id: 'grp-time',
    kind: 'group',
    key: 'time',
    name: 'Phụ thuộc thời gian',
    indexLabel: '%fT > MIC',
    indexVn: 'Phần trăm thời gian giữa hai liều mà nồng độ thuốc tự do trong máu còn cao hơn nồng độ ức chế tối thiểu của vi khuẩn',
    color: '#84cc16',
    idea: 'Diệt khuẩn không nhanh hơn khi nâng nồng độ lên cao. Cái quyết định là thuốc BÁM ĐỦ LÂU trên ngưỡng ức chế. Nâng đỉnh lên gấp đôi gần như không thêm lợi ích; kéo dài thời gian trên ngưỡng thì có.',
    // `index` cho trang biết phải chấm bằng chỉ số nào; `lo`/`hi` là ngưỡng số
    // để máy so sánh (đơn vị theo `index`: 'time' = %, 'conc' và 'auc' = tỷ số).
    targets: [
      { id: 'tgt-pen', drug: 'Nhóm penicillin (ví dụ piperacillin – tazobactam, ampicillin – sulbactam)', value: '50 – 100% fT > MIC', index: 'time', lo: 50, hi: 100 },
      { id: 'tgt-ceph', drug: 'Nhóm cephalosporin (ví dụ cefepim, ceftazidim)', value: '45 – 100% fT > MIC', index: 'time', lo: 45, hi: 100 },
      { id: 'tgt-carb', drug: 'Nhóm carbapenem (ví dụ meropenem, imipenem)', value: '50 – 100% fT > MIC', index: 'time', lo: 50, hi: 100 },
    ],
    optimize: 'Chia nhỏ liều thành nhiều lần trong ngày, hoặc giữ nguyên tổng liều ngày nhưng TRUYỀN KÉO DÀI (thường 3 – 4 giờ mỗi liều) sau một liều nạp, hoặc truyền liên tục 24 giờ.',
    caution: 'Ở bệnh nhân nặng, truyền kéo dài làm tăng rõ tỷ lệ đạt đích PK/PD, nhưng vẫn có tới 38 – 45% bệnh nhân không đạt 100% fT > MIC ngay từ liều đầu, và lợi ích trên kết cục lâm sàng thì các phân tích gộp vẫn chưa kết luận được.',
    source: 'Gavelli F và cộng sự, "Management of sepsis and septic shock in the emergency department", Intern Emerg Med 2021;16(6):1649–61 (bảng đích PK/PD ở bệnh nhân nặng). Phần thận trọng: nghiên cứu đạt đích liều đầu với phác đồ truyền kéo dài, Critical Care 2025 (PMID 40405288) và nghiên cứu đoàn hệ DALI.',
  },

  // ───────────── Nhóm 2: phụ thuộc NỒNG ĐỘ ─────────────
  {
    id: 'grp-conc',
    kind: 'group',
    key: 'conc',
    name: 'Phụ thuộc nồng độ',
    indexLabel: 'Cmax / MIC',
    indexVn: 'Tỷ số giữa nồng độ đỉnh trong máu và nồng độ ức chế tối thiểu của vi khuẩn',
    color: '#38bdf8',
    idea: 'Đỉnh càng cao diệt khuẩn càng nhanh và càng sâu. Thuốc còn có tác dụng hậu kháng sinh kéo dài — vi khuẩn bị ức chế một thời gian cả khi nồng độ đã rơi dưới ngưỡng — nên nồng độ đáy thấp không làm mất hiệu quả, mà còn giúp thận và tai nghỉ ngơi.',
    targets: [
      { id: 'tgt-amg', drug: 'Nhóm aminoglycosid (gentamicin, tobramycin, amikacin)', value: 'Cmax / MIC ≥ 8 – 10', index: 'conc', lo: 8, hi: null },
      { id: 'tgt-amg-auc', drug: 'Gentamicin, tobramycin (chỉ số bổ sung)', value: 'AUC 0–24 giờ / MIC ≥ 110', index: 'auc', lo: 110, hi: null },
    ],
    optimize: 'DỒN CẢ LIỀU NGÀY VÀO MỘT LẦN (chế độ liều một lần mỗi ngày, hay chế độ giãn khoảng cách liều): đỉnh cao nhất có thể, rồi để nồng độ rơi hẳn xuống trước liều sau.',
    caution: 'Ngưỡng độc của amikacin: nồng độ đáy Cmin > 5 mg/L. Khoảng nồng độ đỉnh – đáy tuyệt đối (mg/L) để theo dõi thì mỗi cơ sở điều trị quy định một kiểu, phải theo phác đồ của cơ sở mình chứ không có một con số dùng chung.',
    source: 'Gavelli F và cộng sự, Intern Emerg Med 2021;16(6):1649–61 (bảng đích PK/PD và ngưỡng độc ở bệnh nhân nặng).',
  },

  // ───────────── Nhóm 3: phụ thuộc TỔNG LƯỢNG THUỐC ─────────────
  {
    id: 'grp-auc',
    kind: 'group',
    key: 'auc',
    name: 'Phụ thuộc tổng lượng thuốc',
    indexLabel: 'AUC 0–24 / MIC',
    indexVn: 'Tỷ số giữa diện tích dưới đường cong nồng độ – thời gian trong 24 giờ và nồng độ ức chế tối thiểu của vi khuẩn',
    color: '#f472b6',
    idea: 'Cái quyết định là TỔNG LƯỢNG thuốc mà vi khuẩn phải hứng trong một ngày, chứ không phải đỉnh cao hay thời gian bám ngưỡng. Nên chia liều thế nào cũng được, miễn tổng lượng trong ngày đủ.',
    targets: [
      { id: 'tgt-fq', drug: 'Nhóm quinolon (levofloxacin, ciprofloxacin)', value: 'AUC 0–24 / MIC ≥ 125 – 250; kèm Cmax / MIC ≥ 12', index: 'auc', lo: 125, hi: null, alsoCmaxMic: 12 },
      { id: 'tgt-van', drug: 'Vancomycin (nhiễm khuẩn nặng do tụ cầu vàng kháng methicillin)', value: 'AUC 0–24 / MIC 400 – 600 mg·giờ/L, với giả định nồng độ ức chế tối thiểu đo bằng vi pha loãng trong canh thang là 1 mg/L', index: 'auc', lo: 400, hi: 600 },
    ],
    optimize: 'Bảo đảm đủ TỔNG LIỀU NGÀY. Với quinolon, dồn liều một lần mỗi ngày vừa đạt đích diện tích vừa đẩy nồng độ đỉnh lên cao, giúp hạn chế chọn lọc chủng đề kháng.',
    caution: 'Khi nồng độ ức chế tối thiểu của vi khuẩn > 1 mg/L, phác đồ vancomycin thông thường khó đạt được đích diện tích; nâng liều lên nữa thường chỉ thêm độc tính chứ không thêm hiệu quả.',
    source: 'Gavelli F và cộng sự, Intern Emerg Med 2021;16(6):1649–61 (quinolon). Vancomycin: Rybak MJ và cộng sự, "Therapeutic monitoring of vancomycin for serious MRSA infections: a revised consensus guideline and review", Am J Health Syst Pharm 2020;77(11):835–63 (bản tóm tắt điều hành: Clin Infect Dis 2020;71(6):1361–4).',
  },

  // ───────────── Theo dõi nồng độ thuốc trong máu ─────────────
  {
    id: 'tdm-vancomycin',
    kind: 'tdm',
    name: 'Vancomycin',
    subtitle: 'Theo dõi nồng độ thuốc trong máu cho kháng sinh có khoảng điều trị hẹp',
    indexLabel: 'AUC 0–24 / MIC',
    targetLo: 400,
    targetHi: 600,
    unit: 'mg·giờ/L',
    assumeMic: 1,
    indication: 'Nhiễm khuẩn nặng do tụ cầu vàng kháng methicillin.',
    why: 'Hướng dẫn đồng thuận năm 2020 bỏ cách theo dõi chỉ bằng nồng độ đáy và chuyển hẳn sang theo dõi DIỆN TÍCH dưới đường cong. Lý do: nồng độ đáy dự đoán diện tích rất kém — nhiều người bệnh đã đạt tỷ số diện tích/MIC ≥ 400 mà nồng độ đáy vẫn dưới 15 mg/L — trong khi cách nhắm nồng độ đáy cao lại đi kèm tỷ lệ tổn thương thận cao hơn.',
    toxicity: 'Phác đồ tạo ra diện tích trên 600 mg·giờ/L đi kèm tỷ lệ tổn thương thận cấp cao hơn. Lưu ý một đoàn hệ nhiễm khuẩn huyết còn thấy nguy cơ tổn thương thận tăng dần theo diện tích NGAY TRONG khoảng 400 – 600, nghĩa là 600 không phải một lằn ranh an toàn tuyệt đối.',
    method: 'Cách tính hai điểm: lấy một mẫu đỉnh (sau khi thuốc đã phân bố xong) và một mẫu đáy (ngay trước liều kế tiếp) trong cùng một khoảng liều, suy ra hằng số thải trừ rồi tính diện tích của khoảng liều đó và quy về 24 giờ.',
    source: 'Rybak MJ và cộng sự, Am J Health Syst Pharm 2020;77(11):835–63; tóm tắt điều hành Clin Infect Dis 2020;71(6):1361–4. Phần nguy cơ thận: tổng quan hệ thống PMC9481691 và đoàn hệ nhiễm khuẩn huyết PMC8783632.',
    noteUnverified: 'Nhóm nhi dùng trần diện tích khác (dưới 800 mg·giờ/L) — xem hướng dẫn riêng cho trẻ em, công cụ này chỉ mô phỏng người lớn.',
  },
];

export default ANTIBIOTIC_PKPD;
