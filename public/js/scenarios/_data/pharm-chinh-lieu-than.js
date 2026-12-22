/* NỘI DUNG HỌC — Phòng mô phỏng "Chỉnh liều theo chức năng thận" (/chinh-lieu-than)
 *
 * Collection DB: pharm-chinh-lieu-than
 * Trang web-next/app/chinh-lieu-than/page.tsx đọc mảng này qua fetchContent().
 * CÔNG THỨC TOÁN (Cockcroft–Gault, CKD-EPI 2021, cân nặng lý tưởng, diện tích da)
 * nằm trong code của trang, KHÔNG nằm ở đây — ở đây chỉ có nội dung tra cứu.
 *
 * ⚠️ ĐÂY LÀ CÔNG CỤ MÔ PHỎNG DẠY HỌC. Không dùng để quyết định điều trị cho
 * người bệnh thật. Bệnh nhân trong phần luyện tập là nhân vật hư cấu.
 *
 * Mỗi phần tử có `id` và `kind`:
 *   kind 'stage' — một giai đoạn bệnh thận mạn theo mức lọc cầu thận
 *   kind 'drug'  — một thuốc kèm bảng chỉnh liều theo chức năng thận
 *   kind 'avoid' — thuốc chống chỉ định / cần tránh khi chức năng thận giảm
 *   kind 'case'  — một ca luyện tập
 *
 * Mỗi mục đều ghi `source` là tài liệu đã tra. Thuốc nào không tra được bảng
 * chỉnh liều rõ ràng thì KHÔNG đưa vào file này.
 */

export const RENAL_DOSING = [
  // ───────────────────────── Giai đoạn bệnh thận mạn ─────────────────────────
  // Ngưỡng mức lọc cầu thận (mL/phút/1,73 m²) theo KDIGO 2024.
  // Lưu ý KDIGO: chỉ riêng G1 hay G2 thì CHƯA đủ để gọi là bệnh thận mạn —
  // còn phải có bằng chứng tổn thương thận (albumin niệu, hình ảnh, mô bệnh học).
  {
    id: 'stage-g1', kind: 'stage', code: 'G1', from: 90, to: null,
    label: 'Bình thường hoặc cao', tone: 'ok', color: '#22c55e',
    note: 'Mức lọc ≥ 90. Chỉ gọi là bệnh thận mạn khi có thêm bằng chứng tổn thương thận.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },
  {
    id: 'stage-g2', kind: 'stage', code: 'G2', from: 60, to: 90,
    label: 'Giảm nhẹ', tone: 'ok', color: '#84cc16',
    note: 'Mức lọc 60–89. "Giảm nhẹ" là so với người trẻ khoẻ mạnh. Cũng cần bằng chứng tổn thương thận mới gọi là bệnh thận mạn.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },
  {
    id: 'stage-g3a', kind: 'stage', code: 'G3a', from: 45, to: 60,
    label: 'Giảm nhẹ đến vừa', tone: 'warn', color: '#facc15',
    note: 'Mức lọc 45–59. Bắt đầu phải rà lại toàn bộ đơn thuốc thải qua thận.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },
  {
    id: 'stage-g3b', kind: 'stage', code: 'G3b', from: 30, to: 45,
    label: 'Giảm vừa đến nặng', tone: 'warn', color: '#fb923c',
    note: 'Mức lọc 30–44. Nhiều thuốc phải giảm liều hoặc giãn khoảng cách liều.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },
  {
    id: 'stage-g4', kind: 'stage', code: 'G4', from: 15, to: 30,
    label: 'Giảm nặng', tone: 'bad', color: '#ef4444',
    note: 'Mức lọc 15–29. Xuất hiện nhiều chống chỉ định.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },
  {
    id: 'stage-g5', kind: 'stage', code: 'G5', from: 0, to: 15,
    label: 'Suy thận', tone: 'bad', color: '#b91c1c',
    note: 'Mức lọc < 15. Cần xét điều trị thay thế thận; liều thuốc phụ thuộc phương thức lọc.',
    source: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD',
  },

  // ───────────────────────────── Bảng chỉnh liều ─────────────────────────────
  {
    id: 'drug-enoxaparin',
    kind: 'drug',
    name: 'Enoxaparin',
    subtitle: 'Heparin trọng lượng phân tử thấp — chống đông tiêm dưới da',
    group: 'Chống đông',
    // 'crcl' = tra theo độ thanh thải creatinin (Cockcroft–Gault, mL/phút)
    // 'egfr' = tra theo mức lọc cầu thận ước tính (mL/phút/1,73 m²)
    basis: 'crcl',
    strategy: 'Giãn khoảng cách liều (12 giờ → 24 giờ), giữ nguyên mg/kg mỗi lần',
    normalDose: 'Điều trị huyết khối tĩnh mạch sâu: 1 mg/kg mỗi 12 giờ. Dự phòng ở bệnh nhân nội khoa nằm lâu hoặc sau mổ: 40 mg mỗi 24 giờ (mổ bụng, thay khớp háng – gối theo phác đồ riêng).',
    rows: [
      { id: 'enox-r1', from: 50, to: null, label: 'ClCr ≥ 50 mL/phút', action: 'Không cần chỉnh liều.', tone: 'ok' },
      { id: 'enox-r2', from: 30, to: 50, label: 'ClCr 30 – < 50 mL/phút', action: 'Không cần chỉnh liều, nhưng theo dõi sát dấu hiệu chảy máu.', tone: 'warn' },
      { id: 'enox-r3', from: 0, to: 30, label: 'ClCr < 30 mL/phút', action: 'Điều trị huyết khối tĩnh mạch sâu (phối hợp warfarin): 1 mg/kg tiêm dưới da mỗi 24 giờ. Dự phòng sau mổ bụng, sau thay khớp háng – gối, hoặc ở bệnh nhân nội khoa nằm lâu: 30 mg tiêm dưới da mỗi 24 giờ.', tone: 'bad' },
    ],
    teaching: 'Enoxaparin thải chủ yếu qua thận nên tích luỹ khi mức lọc thấp. Nhà sản xuất chọn cách GIÃN KHOẢNG CÁCH (mỗi 24 giờ thay vì mỗi 12 giờ) chứ không cắt đôi liều mỗi lần, để nồng độ đỉnh vẫn đủ chống đông.',
    source: 'Tờ thông tin kê đơn Lovenox (enoxaparin natri), DailyMed — mục 2.3 (bảng liều theo chức năng thận) và mục 8.7.',
  },
  {
    id: 'drug-levofloxacin',
    kind: 'drug',
    name: 'Levofloxacin',
    subtitle: 'Kháng sinh nhóm quinolon',
    group: 'Kháng sinh',
    basis: 'crcl',
    strategy: 'Giữ liều đầu (liều nạp) rồi giảm liều duy trì và giãn khoảng cách',
    normalDose: 'Tuỳ chỉ định: 750 mg mỗi 24 giờ, 500 mg mỗi 24 giờ hoặc 250 mg mỗi 24 giờ.',
    rows: [
      { id: 'levo-r1', from: 50, to: null, label: 'ClCr ≥ 50 mL/phút', action: 'Không cần chỉnh liều với cả ba phác đồ.', tone: 'ok' },
      {
        id: 'levo-r2', from: 20, to: 50, label: 'ClCr 20 – 49 mL/phút', tone: 'warn',
        action: 'Phác đồ 750 mg/24 giờ → 750 mg mỗi 48 giờ. Phác đồ 500 mg/24 giờ → liều đầu 500 mg, sau đó 250 mg mỗi 24 giờ. Phác đồ 250 mg/24 giờ → không chỉnh.',
      },
      {
        id: 'levo-r3', from: 10, to: 20, label: 'ClCr 10 – 19 mL/phút', tone: 'bad',
        action: 'Phác đồ 750 mg → liều đầu 750 mg, sau đó 500 mg mỗi 48 giờ. Phác đồ 500 mg → liều đầu 500 mg, sau đó 250 mg mỗi 48 giờ. Phác đồ 250 mg → 250 mg mỗi 48 giờ (riêng nhiễm khuẩn tiết niệu không biến chứng thì không chỉnh).',
      },
      {
        id: 'levo-r4', from: 0, to: 10, label: 'ClCr < 10 mL/phút — thẩm phân máu hoặc thẩm phân phúc mạc liên tục ngoại trú', tone: 'bad',
        action: 'Phác đồ 750 mg → liều đầu 750 mg, sau đó 500 mg mỗi 48 giờ. Phác đồ 500 mg → liều đầu 500 mg, sau đó 250 mg mỗi 48 giờ. Phác đồ 250 mg → nhãn thuốc chưa có khuyến cáo. Không cần liều bù sau buổi lọc vì cả hai phương thức đều không thải được levofloxacin đáng kể.',
      },
    ],
    teaching: 'Đây là ví dụ điển hình của chiến lược "giữ liều nạp — hạ liều duy trì". Liều đầu vẫn phải đủ lớn để đạt nồng độ diệt khuẩn ngay; chỉ phần duy trì mới giảm theo mức thải.',
    source: 'Nhãn levofloxacin viên nén bao phim, DailyMed — mục 2.3 (bảng chỉnh liều ở người lớn suy thận) và mục 8.6.',
  },
  {
    id: 'drug-gabapentin',
    kind: 'drug',
    name: 'Gabapentin',
    subtitle: 'Thuốc chống động kinh, điều trị đau thần kinh',
    group: 'Thần kinh',
    basis: 'crcl',
    strategy: 'Vừa giảm tổng liều ngày vừa giảm số lần dùng',
    normalDose: '900 – 3600 mg mỗi ngày, chia 3 lần.',
    rows: [
      { id: 'gaba-r1', from: 60, to: null, label: 'ClCr ≥ 60 mL/phút', action: 'Tổng 900 – 3600 mg/ngày, chia 3 lần (300, 400, 600, 800 hoặc 1200 mg mỗi lần).', tone: 'ok' },
      { id: 'gaba-r2', from: 30, to: 60, label: 'ClCr > 30 – 59 mL/phút', action: 'Tổng 400 – 1400 mg/ngày, chia 2 lần (200, 300, 400, 500 hoặc 700 mg mỗi lần).', tone: 'warn' },
      { id: 'gaba-r3', from: 15, fromEx: true, to: 30, label: 'ClCr > 15 – 29 mL/phút', action: 'Tổng 200 – 700 mg/ngày, dùng 1 lần (200, 300, 400, 500 hoặc 700 mg).', tone: 'warn' },
      { id: 'gaba-r4', from: 14, to: 15, toInc: true, label: 'ClCr = 15 mL/phút (nhãn thuốc ghi đúng mốc 15; công cụ này nhận khoảng 14 – 15)', action: 'Tổng 100 – 300 mg/ngày, dùng 1 lần (100, 125, 150, 200 hoặc 300 mg).', tone: 'bad' },
      { id: 'gaba-r5', from: 0, to: 14, label: 'ClCr < 15 mL/phút', action: 'Giảm tổng liều ngày theo tỉ lệ thuận với độ thanh thải: ví dụ người có ClCr 7,5 mL/phút dùng một nửa tổng liều ngày của người có ClCr 15 mL/phút.', tone: 'bad' },
      { id: 'gaba-r6', from: null, to: null, label: 'Đang thẩm phân máu', action: 'Dùng liều duy trì theo bảng trên, cộng thêm một liều bù sau mỗi 4 giờ lọc máu (125, 150, 200, 250 hoặc 350 mg, chọn theo mức liều duy trì).', tone: 'bad' },
    ],
    teaching: 'Gabapentin gần như không chuyển hoá, thải nguyên vẹn qua thận, nên bảng liều bám rất sát mức lọc. Chú ý: ở mức lọc thấp, thuốc không chỉ giảm mg mỗi lần mà còn giảm SỐ LẦN trong ngày.',
    source: 'Tờ thông tin kê đơn NEURONTIN (gabapentin), Pfizer — bảng liều theo chức năng thận.',
  },
  {
    id: 'drug-sitagliptin',
    kind: 'drug',
    name: 'Sitagliptin',
    subtitle: 'Thuốc hạ đường huyết, nhóm ức chế enzym DPP-4',
    group: 'Đái tháo đường',
    basis: 'egfr',
    strategy: 'Giảm liều, giữ nguyên 1 lần mỗi ngày',
    normalDose: '100 mg uống 1 lần mỗi ngày.',
    rows: [
      { id: 'sita-r1', from: 45, to: null, label: 'Mức lọc ≥ 45 mL/phút/1,73 m²', action: '100 mg mỗi ngày — không chỉnh liều.', tone: 'ok' },
      { id: 'sita-r2', from: 30, to: 45, label: 'Mức lọc 30 – < 45 mL/phút/1,73 m²', action: '50 mg mỗi ngày.', tone: 'warn' },
      { id: 'sita-r3', from: 0, to: 30, label: 'Mức lọc < 30 mL/phút/1,73 m², kể cả bệnh thận giai đoạn cuối đang thẩm phân máu hoặc thẩm phân phúc mạc', action: '25 mg mỗi ngày. Uống được vào bất kỳ giờ nào, không phụ thuộc giờ lọc máu.', tone: 'bad' },
    ],
    teaching: 'Ví dụ của chiến lược "chỉ giảm liều, không đổi nhịp dùng" — vẫn uống 1 lần mỗi ngày cho dễ tuân thủ. Nhãn Hoa Kỳ tra theo MỨC LỌC (mL/phút/1,73 m²), khác với enoxaparin hay gabapentin tra theo độ thanh thải Cockcroft–Gault.',
    source: 'Nhãn JANUVIA (sitagliptin), DailyMed — mục liều dùng cho người suy thận.',
  },

  // ─────────────────── Thuốc chống chỉ định / cần tránh ───────────────────
  {
    id: 'avoid-metformin',
    kind: 'avoid',
    name: 'Metformin',
    subtitle: 'Thuốc hạ đường huyết nhóm biguanid',
    basis: 'egfr',
    rows: [
      { id: 'met-r1', from: 45, to: null, label: 'Mức lọc ≥ 45 mL/phút/1,73 m²', action: 'Dùng được.', tone: 'ok' },
      { id: 'met-r2', from: 30, to: 45, label: 'Mức lọc 30 – 45 mL/phút/1,73 m²', action: 'KHÔNG khởi đầu metformin mới. Người đang dùng mà mức lọc tụt xuống dưới 45 thì phải cân nhắc lại lợi ích và nguy cơ của việc dùng tiếp.', tone: 'warn' },
      { id: 'met-r3', from: 0, to: 30, label: 'Mức lọc < 30 mL/phút/1,73 m²', action: 'CHỐNG CHỈ ĐỊNH. Phải ngừng metformin.', tone: 'bad' },
    ],
    why: 'Metformin thải qua thận; khi ứ lại thuốc làm tăng nguy cơ nhiễm toan lactic — biến chứng hiếm nhưng tỷ lệ tử vong cao.',
    extra: 'Trước khi chụp chiếu có thuốc cản quang chứa i-ốt: đo lại mức lọc sau 48 giờ, chỉ dùng lại metformin khi chức năng thận đã ổn định.',
    source: 'FDA Drug Safety Communication (4/2016): "FDA revises warnings regarding use of the diabetes medicine metformin in certain patients with reduced kidney function".',
  },
  {
    id: 'avoid-nitrofurantoin',
    kind: 'avoid',
    name: 'Nitrofurantoin',
    subtitle: 'Kháng sinh đường tiết niệu',
    basis: 'crcl',
    rows: [
      { id: 'nitro-r1', from: 60, to: null, label: 'ClCr ≥ 60 mL/phút', action: 'Dùng được theo chỉ định.', tone: 'ok' },
      { id: 'nitro-r2', from: 45, to: 60, label: 'ClCr 45 – < 60 mL/phút', action: 'Nhãn Hoa Kỳ: CHỐNG CHỈ ĐỊNH (ngưỡng ClCr < 60 mL/phút). Cơ quan quản lý dược Anh lại cho phép thận trọng tới mức lọc 45 — hai hướng dẫn khác nhau, phải theo hướng dẫn mà cơ sở của mình áp dụng.', tone: 'warn' },
      { id: 'nitro-r3', from: 30, to: 45, label: 'Mức lọc 30 – 44 mL/phút/1,73 m²', action: 'Cơ quan quản lý dược Anh: có thể dùng một đợt NGẮN, thận trọng. Nhãn Hoa Kỳ vẫn là chống chỉ định.', tone: 'bad' },
      { id: 'nitro-r4', from: 0, to: 30, label: 'Mức lọc < 30 mL/phút/1,73 m², vô niệu hoặc thiểu niệu', action: 'CHỐNG CHỈ ĐỊNH theo cả hai hướng dẫn.', tone: 'bad' },
    ],
    why: 'Nitrofurantoin phải được lọc qua cầu thận rồi cô đặc trong nước tiểu mới diệt được vi khuẩn. Mức lọc thấp vừa làm thuốc không đủ nồng độ trong nước tiểu (mất hiệu quả), vừa làm thuốc ứ trong máu (tăng độc tính thần kinh ngoại biên và phổi).',
    extra: 'Đây là ví dụ hiếm: thuốc mất tác dụng VÌ thận yếu, chứ không chỉ là chuyện tích luỹ.',
    source: 'Nhãn Macrobid (nitrofurantoin) — mục chống chỉ định; MHRA Drug Safety Update: "Nitrofurantoin now contraindicated in most patients with an eGFR of less than 45 mL/min/1.73 m²".',
  },

  // ───────────────────────────── Ca luyện tập ─────────────────────────────
  // Bệnh nhân HƯ CẤU. Đáp số đúng do trang tự tính từ công thức, không ghi sẵn
  // ở đây, để không bao giờ lệch giữa dữ liệu và công thức.
  {
    id: 'case-01', kind: 'case',
    patient: 'Bà Nguyễn Thị Hoà',
    age: 78, sex: 'F', weightKg: 52, heightCm: 152, scrMgDl: 1.4,
    story: 'Bà Hoà 78 tuổi, nhập viện vì huyết khối tĩnh mạch sâu chân phải. Bác sĩ muốn dùng enoxaparin điều trị, phối hợp warfarin. Creatinin huyết thanh 1,4 mg/dL.',
    drugId: 'drug-enoxaparin',
    ask: 'Tính độ thanh thải creatinin theo Cockcroft–Gault (dùng cân nặng thực) rồi chọn chế độ liều enoxaparin đúng.',
    hint: 'Người cao tuổi, nhẹ cân: tử số (140 − tuổi) × cân nặng nhỏ, lại nhân thêm 0,85 vì là nữ — rất dễ rơi xuống dưới ngưỡng 30 mL/phút.',
  },
  {
    id: 'case-02', kind: 'case',
    patient: 'Ông Trần Văn Bình',
    age: 64, sex: 'M', weightKg: 96, heightCm: 168, scrMgDl: 1.9,
    story: 'Ông Bình 64 tuổi, cao 1,68 m, nặng 96 kg, đái tháo đường týp 2 nhiều năm. Creatinin huyết thanh 1,9 mg/dL. Bác sĩ hỏi có tiếp tục được metformin không.',
    drugId: 'avoid-metformin',
    ask: 'Tính mức lọc cầu thận theo CKD-EPI 2021 rồi kết luận về metformin.',
    hint: 'Metformin tra theo MỨC LỌC (CKD-EPI), không tra theo Cockcroft–Gault. Chú ý ông Bình thừa cân — nếu lấy cân nặng thực đưa vào Cockcroft–Gault thì kết quả sẽ cao hơn mức lọc thật khá nhiều.',
  },
  {
    id: 'case-03', kind: 'case',
    patient: 'Chị Lê Thị Mai',
    age: 45, sex: 'F', weightKg: 58, heightCm: 158, scrMgDl: 2.6,
    story: 'Chị Mai 45 tuổi, bệnh thận mạn, đang đau thần kinh sau zona và được kê gabapentin. Creatinin huyết thanh 2,6 mg/dL.',
    drugId: 'drug-gabapentin',
    ask: 'Tính độ thanh thải creatinin theo Cockcroft–Gault (cân nặng thực) rồi chọn khoảng liều gabapentin đúng.',
    hint: 'Nhớ là gabapentin giảm cả tổng liều ngày lẫn số lần dùng trong ngày.',
  },
  {
    id: 'case-04', kind: 'case',
    patient: 'Ông Phạm Quốc Dũng',
    age: 71, sex: 'M', weightKg: 61, heightCm: 165, scrMgDl: 2.2,
    story: 'Ông Dũng 71 tuổi, viêm phổi mắc phải ở cộng đồng, được chỉ định levofloxacin 750 mg mỗi 24 giờ. Creatinin huyết thanh 2,2 mg/dL.',
    drugId: 'drug-levofloxacin',
    ask: 'Tính độ thanh thải creatinin theo Cockcroft–Gault (cân nặng thực) rồi chọn chế độ liều levofloxacin đúng.',
    hint: 'Với levofloxacin, liều ĐẦU TIÊN thường vẫn giữ nguyên; chỉ phần duy trì mới đổi.',
  },
];

export default RENAL_DOSING;
