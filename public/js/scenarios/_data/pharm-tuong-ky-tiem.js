/* Nội dung học cho phòng mô phỏng "Pha thuốc tiêm và kiểm tra tương kỵ"
 * (web-next/app/tuong-ky-tiem) — collection DB: `pharm-tuong-ky-tiem`.
 *
 * ⚠️ ĐÂY LÀ NỘI DUNG Y – DƯỢC. Mỗi dung môi và mỗi cặp tương kỵ dưới đây đều
 * dẫn được về tờ hướng dẫn sử dụng hoặc tài liệu tương kỵ thuốc tiêm. Cặp nào
 * không tìm được bằng chứng rõ ràng thì KHÔNG đưa vào — đừng thêm bằng trí nhớ.
 * Thêm thuốc mới thì phải kèm trường `sources` nói rõ căn cứ.
 *
 * Đây là mô phỏng dạy học, KHÔNG thay thế tờ hướng dẫn sử dụng của chính chế
 * phẩm đang pha và hướng dẫn chuyên môn của cơ sở.
 *
 * Schema mỗi phần tử IV_DRUGS:
 *   id, name, short, form, doseMg, doseLabel
 *   reconOk[]      : id dung môi hoàn nguyên chấp nhận được
 *   reconBest      : dung môi nên dùng
 *   reconVolMl     : thể tích hoàn nguyên khuyến cáo (mL)
 *   reconVolRange  : [min, max] cho thanh trượt
 *   infusionOk[]   : id dịch truyền chấp nhận để pha loãng tiếp
 *   infusionBest   : dịch truyền nên dùng
 *   maxConcMgMl    : nồng độ tối đa khi truyền (null = tờ HDSD không nêu)
 *   minInfusionMin : thời gian truyền tối thiểu (phút)
 *   maxRateMgMin   : tốc độ tối đa (mg/phút), null nếu không có
 *   stability      : { roomH, fridgeH, note } — null khi chưa xác minh
 *   alerts[]       : { diluent, level, sign, text, source }
 *   ysite[]        : { with, level, sign, text, source }
 *   storageAfter   : bảo quản sau pha
 *   sources[]      : căn cứ chuyên môn
 *
 * sign: 'tua' (kết tủa) | 'duc' (vẩn đục) | 'mau' (đổi màu)
 *   — KHÔNG có cặp nào ở đây sinh khí; chưa tra được bằng chứng nên bỏ.
 */

export const IV_DILUENTS = [
  {
    id: 'wfi',
    name: 'Nước cất pha tiêm',
    short: 'Nước cất',
    color: '#e2e8f0',
    note: 'Không có chất bảo quản. Dùng để hoàn nguyên, không dùng truyền trực tiếp (nhược trương).',
  },
  {
    id: 'nacl',
    name: 'Natri clorid 0,9%',
    short: 'NaCl 0,9%',
    color: '#bae6fd',
    note: 'Đẳng trương, pH gần trung tính. Dịch pha loãng hay dùng nhất.',
  },
  {
    id: 'glucose',
    name: 'Glucose 5%',
    short: 'Glucose 5%',
    color: '#fde68a',
    note: 'pH acid nhẹ. Một số thuốc kém ổn định hoặc tủa trong glucose.',
  },
  {
    id: 'ringer',
    name: 'Ringer lactat',
    short: 'Ringer lactat',
    hasCalcium: true,
    color: '#fbcfe8',
    note: 'CÓ CALCI. Không dùng với thuốc tạo tủa với calci.',
  },
];

export const IV_DRUGS = [
  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'ceftriaxon',
    name: 'Ceftriaxon 1 g — bột pha tiêm',
    short: 'Ceftriaxon',
    form: 'Bột đông khô',
    doseMg: 1000,
    doseLabel: '1 g',
    reconOk: ['wfi', 'nacl', 'glucose'],
    reconBest: 'wfi',
    reconVolMl: 10,
    reconVolRange: [5, 20],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: 40,
    minInfusionMin: 30,
    maxRateMgMin: null,
    stability: {
      roomH: 6,
      fridgeH: 24,
      note: 'Số giờ này theo tờ HDSD của MỘT chế phẩm (Ceftriaxone-AFT). Chế phẩm khác ghi khác (có nhãn Mỹ ghi 24 giờ ở nhiệt độ phòng, 7 ngày trong tủ lạnh) — luôn đọc tờ HDSD của chính lô đang pha.',
    },
    storageAfter: 'Dùng càng sớm càng tốt sau pha để giảm nguy cơ nhiễm khuẩn. Chưa dùng ngay thì để 2–8 °C.',
    alerts: [
      {
        diluent: 'ringer',
        level: 'bad',
        sign: 'tua',
        text: 'Ceftriaxon tạo tủa ceftriaxon–calci với dung dịch chứa calci. Tờ HDSD cấm dùng Ringer (Hartmann) để hoàn nguyên hoặc pha loãng tiếp.',
        source: 'Tờ HDSD ceftriaxon (FDA/MHRA) · Paediatric Injectable Guidelines (RCH)',
      },
    ],
    ysite: [
      {
        with: 'calci-gluconat',
        level: 'bad',
        sign: 'tua',
        text: 'Không truyền đồng thời ceftriaxon với dung dịch chứa calci qua cùng một đường, kể cả chạc chữ Y hay dinh dưỡng tĩnh mạch. Trẻ ≤ 28 ngày tuổi đang hoặc sắp dùng calci đường tĩnh mạch thì không dùng ceftriaxon. Người trên 28 ngày tuổi có thể dùng nối tiếp nhau nhưng phải tráng sạch dây truyền bằng dịch tương hợp.',
        source: 'Tờ HDSD ceftriaxon (FDA 2009, MHRA Drug Safety Update)',
      },
    ],
    sources: [
      'Tờ hướng dẫn sử dụng ceftriaxon (FDA, MHRA Drug Safety Update: incompatible with solutions containing calcium)',
      'Paediatric Injectable Guidelines, Royal Children\'s Hospital: pha loãng ≤ 40 mg/mL, truyền ≥ 30 phút (sơ sinh 60 phút)',
      'Ceftriaxone-AFT Data Sheet (Medsafe NZ): ổn định 6 giờ ở nhiệt độ phòng, 24 giờ ở 2–8 °C',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'vancomycin',
    name: 'Vancomycin 500 mg — bột pha tiêm',
    short: 'Vancomycin',
    form: 'Bột đông khô',
    doseMg: 500,
    doseLabel: '500 mg',
    reconOk: ['wfi'],
    reconBest: 'wfi',
    reconVolMl: 10,
    reconVolRange: [5, 20],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: 5,
    minInfusionMin: 60,
    maxRateMgMin: 10,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm. Mô phỏng này không đặt mốc giờ vì chưa xác minh.',
    alerts: [],
    ysite: [
      {
        with: 'piperacilin-tazobactam',
        level: 'warn',
        sign: 'tua',
        text: 'Tương hợp hay không PHỤ THUỘC NỒNG ĐỘ và dung môi. Y văn ủng hộ truyền cùng chạc Y khi piperacilin–tazobactam 33,75 mg/mL và vancomycin 4–8 mg/mL, đều pha trong NaCl 0,9%. Ngoài khoảng đó phải coi là tương kỵ: vancomycin 10 mg/mL với piperacilin–tazobactam 112,5 mg/mL tủa ngay khi trộn. Pha trong glucose 5% thì tỉ lệ tương kỵ cao hơn pha trong NaCl 0,9%.',
        source: 'Tổng quan hệ thống 2024 (PubMed 38560538) · nghiên cứu Y-site mô phỏng, Hospital Pharmacy',
      },
    ],
    sources: [
      'Tờ HDSD vancomycin (Pfizer): hoàn nguyên 500 mg với 10 mL nước cất → 50 mg/mL, phải pha loãng tiếp trước khi truyền',
      'Tờ HDSD: pha loãng ≤ 5 mg/mL (500 mg trong ít nhất 100 mL), truyền ≥ 60 phút; tốc độ ≤ 10 mg/phút ít gặp phản ứng liên quan truyền hơn',
      'Tổng quan hệ thống 2024 về tương hợp Y-site vancomycin – piperacilin/tazobactam',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'ampicilin',
    name: 'Ampicilin 1 g — bột pha tiêm',
    short: 'Ampicilin',
    form: 'Bột đông khô',
    doseMg: 1000,
    doseLabel: '1 g',
    reconOk: ['wfi', 'nacl'],
    reconBest: 'wfi',
    reconVolMl: 10,
    reconVolRange: [5, 20],
    infusionOk: ['nacl'],
    infusionBest: 'nacl',
    maxConcMgMl: 30,
    minInfusionMin: 15,
    maxRateMgMin: null,
    stability: {
      roomH: 8,
      fridgeH: null,
      note: 'Con số 8 giờ là cho NaCl 0,9% ở nồng độ tới 30 mg/mL. Pha trong glucose 5% thì bảng ổn định của nhãn chỉ cho 1–2 giờ.',
    },
    storageAfter: 'Pha trong NaCl 0,9%, truyền trong vòng thời hạn ghi ở bảng ổn định của nhãn.',
    alerts: [
      {
        diluent: 'glucose',
        level: 'warn',
        sign: 'duc',
        text: 'Glucose xúc tác mạnh phản ứng thủy phân ampicilin, làm độ ổn định giảm khoảng một nửa so với nước cất hay NaCl 0,9%. Bảng ổn định của nhãn chỉ cho 1–2 giờ trong glucose 5%, so với 8 giờ trong NaCl 0,9%.',
        source: 'Tờ HDSD ampicilin (Pfizer, bảng ổn định) · Handbook on Injectable Drugs',
      },
    ],
    ysite: [],
    sources: [
      'Tờ HDSD ampicilin natri (Pfizer, Pharmacy Bulk Package): bảng ổn định theo dung môi và nồng độ',
      'Handbook on Injectable Drugs: glucose có tác dụng xúc tác mạnh lên thủy phân ampicilin',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'amphotericin-b',
    name: 'Amphotericin B 50 mg (dạng quy ước, deoxycholat)',
    short: 'Amphotericin B',
    form: 'Bột đông khô',
    doseMg: 50,
    doseLabel: '50 mg',
    reconOk: ['wfi'],
    reconBest: 'wfi',
    reconVolMl: 10,
    reconVolRange: [5, 20],
    infusionOk: ['glucose'],
    infusionBest: 'glucose',
    maxConcMgMl: 0.1,
    minInfusionMin: 120,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Chế phẩm không có chất kìm khuẩn. Thời hạn sau pha theo tờ HDSD của chế phẩm — chưa đưa mốc giờ vào mô phỏng.',
    alerts: [
      {
        diluent: 'nacl',
        level: 'bad',
        sign: 'tua',
        text: 'KHÔNG hoàn nguyên hay pha loãng bằng dung dịch muối. Nhãn ghi rõ không hoàn nguyên bằng dung dịch natri clorid; dùng dung môi khác loại khuyến cáo, hoặc dung môi có chất kìm khuẩn (benzyl alcol), có thể làm tủa thuốc.',
        source: 'Tờ HDSD amphotericin B (Fungizone, nhãn Mỹ và chuyên luận Canada)',
      },
      {
        diluent: 'ringer',
        level: 'bad',
        sign: 'tua',
        text: 'Dung dịch điện giải làm tủa hệ keo amphotericin B. Chỉ pha loãng trong glucose 5% có pH trên 4,2.',
        source: 'Tờ HDSD amphotericin B (Fungizone)',
      },
    ],
    ysite: [],
    sources: [
      'Tờ HDSD amphotericin B deoxycholat: hoàn nguyên 10 mL nước cất pha tiêm KHÔNG có chất kìm khuẩn → 5 mg/mL',
      'Nhãn: pha loãng tiếp 1:50 bằng glucose 5% có pH > 4,2 → nồng độ đích 0,1 mg/mL; không hoàn nguyên bằng dung dịch muối',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'phenytoin',
    name: 'Phenytoin natri 250 mg/5 mL — dung dịch đậm đặc',
    short: 'Phenytoin',
    form: 'Dung dịch đậm đặc',
    doseMg: 250,
    doseLabel: '250 mg',
    reconOk: [],
    reconBest: null,
    reconVolMl: 5,
    reconVolRange: [5, 5],
    infusionOk: ['nacl'],
    infusionBest: 'nacl',
    maxConcMgMl: 10,
    minInfusionMin: 20,
    maxRateMgMin: 50,
    stability: null,
    storageAfter: 'KHÔNG để dung dịch đã pha vào tủ lạnh. Chỉ dùng dung dịch trong suốt; thấy vẩn đục hay tủa thì bỏ.',
    alerts: [
      {
        diluent: 'glucose',
        level: 'bad',
        sign: 'tua',
        text: 'Không thêm phenytoin tiêm vào glucose hay dịch có chứa glucose: thuốc kém tan ở pH acid và sẽ tủa dưới dạng acid phenytoin.',
        source: 'Tờ HDSD phenytoin natri tiêm (DailyMed, Dilantin) · SmPC EU/UK',
      },
      {
        diluent: 'ringer',
        level: 'warn',
        sign: 'tua',
        text: 'Tờ HDSD chỉ cho pha loãng trong NaCl 0,9%. Dung môi khác không có dữ liệu, phải coi là không dùng được.',
        source: 'Tờ HDSD phenytoin natri tiêm',
      },
    ],
    ysite: [],
    sources: [
      'Tờ HDSD phenytoin natri tiêm (Dilantin, DailyMed; SmPC UK): pha loãng trong NaCl 0,9%, tránh glucose vì tủa',
      'SmPC UK: nồng độ sau pha không quá 10 mg/mL; chỉ dùng dung dịch trong, không để tủ lạnh',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'furosemid',
    name: 'Furosemid 20 mg/2 mL — ống tiêm',
    short: 'Furosemid',
    form: 'Dung dịch tiêm',
    doseMg: 20,
    doseLabel: '20 mg',
    reconOk: [],
    reconBest: null,
    reconVolMl: 2,
    reconVolRange: [2, 2],
    infusionOk: ['nacl'],
    infusionBest: 'nacl',
    maxConcMgMl: null,
    minInfusionMin: 10,
    maxRateMgMin: 4,
    stability: null,
    storageAfter: 'Giữ dung dịch ở khoảng kiềm nhẹ tới trung tính (pH không dưới 7). Không trộn chung bơm tiêm với thuốc khác.',
    alerts: [
      {
        diluent: 'glucose',
        level: 'warn',
        sign: 'tua',
        text: 'Furosemid là dung dịch kiềm (pH 8,0–9,3) và có thể tủa ở pH dưới 7. Nhà sản xuất cho phép thêm vào NaCl 0,9%, Ringer lactat hoặc glucose 5% SAU KHI đã chỉnh pH dung dịch lên trên 5,5 — điều kiện này không có sẵn ở buồng pha thông thường, nên NaCl 0,9% là lựa chọn an toàn.',
        source: 'SmPC furosemid 10 mg/mL · Handbook on Injectable Drugs',
      },
    ],
    ysite: [
      {
        with: 'ciprofloxacin',
        level: 'bad',
        sign: 'tua',
        text: 'Không trộn furosemid vào, hay bơm vào đường truyền đang chạy, dung dịch có tính acid — kể cả thuốc tiêm khác như ciprofloxacin, labetalol, milrinon. Thuốc sẽ tủa.',
        source: 'Handbook on Injectable Drugs',
      },
      {
        with: 'dobutamin',
        level: 'bad',
        sign: 'tua',
        text: 'Furosemid nằm trong danh mục thuốc tương kỵ với dobutamin của hướng dẫn thuốc sơ sinh. Phải dùng hai đường riêng hoặc tráng dây giữa hai thuốc.',
        source: 'Neonatal Drug Therapy Manual (CHEO) — danh mục tương kỵ của dobutamin',
      },
    ],
    sources: [
      'SmPC furosemid 10 mg/mL: pH 8,0–9,3; không dùng dung dịch acid vì hoạt chất có thể tủa; không trộn chung bơm tiêm',
      'Handbook on Injectable Drugs: furosemid tủa ở pH dưới 7; không bơm vào dây truyền chứa dung dịch acid',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'calci-gluconat',
    name: 'Calci gluconat 10% — ống 10 mL (1 g)',
    short: 'Calci gluconat',
    form: 'Dung dịch tiêm',
    doseMg: 1000,
    doseLabel: '1 g',
    reconOk: [],
    reconBest: null,
    reconVolMl: 10,
    reconVolRange: [10, 10],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'glucose',
    maxConcMgMl: null,
    minInfusionMin: 60,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm.',
    alerts: [],
    ysite: [
      {
        with: 'natri-bicarbonat',
        level: 'bad',
        sign: 'tua',
        text: 'Tủa calci carbonat. Nhãn calci gluconat ghi chế phẩm không tương hợp về mặt lý học với dịch chứa phosphat hoặc bicarbonat. Hướng dẫn điều dưỡng khuyên không truyền calci cùng lúc, cùng đường với natri bicarbonat, và dùng calci cách xa các thuốc chứa phosphat, carbonat, sulfat, tartrat.',
        source: 'Tờ HDSD calci gluconat tiêm · Hướng dẫn điều dưỡng SESLHD (NSW Health)',
      },
      {
        with: 'ceftriaxon',
        level: 'bad',
        sign: 'tua',
        text: 'Cặp đối xứng với cảnh báo của ceftriaxon: tủa ceftriaxon–calci, không truyền đồng thời qua cùng một đường.',
        source: 'Tờ HDSD ceftriaxon (FDA, MHRA)',
      },
    ],
    sources: [
      'Tờ HDSD calci gluconat tiêm: không tương hợp lý học với dịch chứa phosphat hoặc bicarbonat',
      'SESLHD (NSW Health) — hướng dẫn tiêm truyền calci gluconat',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'dobutamin',
    name: 'Dobutamin 250 mg/20 mL — ống đậm đặc',
    short: 'Dobutamin',
    form: 'Dung dịch đậm đặc',
    doseMg: 250,
    doseLabel: '250 mg',
    reconOk: [],
    reconBest: null,
    reconVolMl: 20,
    reconVolRange: [20, 20],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'glucose',
    maxConcMgMl: 5,
    minInfusionMin: 60,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Dung dịch ngả hồng nhạt là do oxy hóa; tài liệu ghi không mất hiệu lực đáng kể trong 24 giờ. Đục nâu hoặc có tủa thì BỎ.',
    alerts: [],
    ysite: [
      {
        with: 'natri-bicarbonat',
        level: 'bad',
        sign: 'duc',
        text: 'Hỗn hợp dobutamin 1 g/L với natri bicarbonat 5% chuyển đục nâu kèm tủa trong vòng 3 giờ ở 25 °C và mất 18% hoạt chất sau 24 giờ. Hướng dẫn thuốc sơ sinh xếp natri bicarbonat vào nhóm tương kỵ với dobutamin.',
        source: 'Bảng tương hợp Handbook on Injectable Drugs · Neonatal Drug Therapy Manual (CHEO)',
      },
    ],
    sources: [
      'Handbook on Injectable Drugs — bảng tương hợp dobutamin với natri bicarbonat 5%',
      'Neonatal Drug Therapy Manual (CHEO) và Davis Drug Guide: màu hồng là dấu hiệu oxy hóa, không mất hiệu lực đáng kể trong 24 giờ',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'natri-bicarbonat',
    name: 'Natri bicarbonat 8,4% — ống 10 mL',
    short: 'Natri bicarbonat',
    form: 'Dung dịch tiêm',
    doseMg: 840,
    doseLabel: '10 mL (8,4%)',
    reconOk: [],
    reconBest: null,
    reconVolMl: 10,
    reconVolRange: [10, 10],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: null,
    minInfusionMin: 30,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm.',
    alerts: [],
    ysite: [
      {
        with: 'calci-gluconat',
        level: 'bad',
        sign: 'tua',
        text: 'Tủa calci carbonat — cặp đối xứng với cảnh báo của calci gluconat.',
        source: 'Tờ HDSD calci gluconat tiêm · SESLHD (NSW Health)',
      },
      {
        with: 'dobutamin',
        level: 'bad',
        sign: 'duc',
        text: 'Đục nâu kèm tủa trong 3 giờ ở 25 °C, mất 18% dobutamin sau 24 giờ.',
        source: 'Handbook on Injectable Drugs',
      },
    ],
    sources: [
      'Tờ HDSD calci gluconat tiêm; Handbook on Injectable Drugs (bảng dobutamin)',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'piperacilin-tazobactam',
    name: 'Piperacilin–tazobactam 4,5 g — bột pha tiêm',
    short: 'Pip–tazo',
    form: 'Bột đông khô',
    doseMg: 4500,
    doseLabel: '4,5 g',
    reconOk: ['wfi', 'nacl'],
    reconBest: 'nacl',
    reconVolMl: 20,
    reconVolRange: [10, 30],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: null,
    minInfusionMin: 30,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm.',
    alerts: [],
    ysite: [
      {
        with: 'vancomycin',
        level: 'warn',
        sign: 'tua',
        text: 'Xem cảnh báo ở vancomycin: tương hợp phụ thuộc nồng độ và dung môi. Chỉ truyền cùng chạc Y trong khoảng nồng độ đã có dữ liệu, cả hai pha trong NaCl 0,9%.',
        source: 'Tổng quan hệ thống 2024 (PubMed 38560538)',
      },
    ],
    sources: [
      'Tổng quan hệ thống 2024 về tương hợp Y-site vancomycin – piperacilin/tazobactam',
    ],
  },

  // ───────────────────────────────────────────────────────────────────────
  {
    id: 'ciprofloxacin',
    name: 'Ciprofloxacin 200 mg/100 mL — chai truyền sẵn',
    short: 'Ciprofloxacin',
    form: 'Dung dịch truyền',
    doseMg: 200,
    doseLabel: '200 mg',
    reconOk: [],
    reconBest: null,
    reconVolMl: 100,
    reconVolRange: [100, 100],
    infusionOk: ['nacl', 'glucose'],
    infusionBest: 'nacl',
    maxConcMgMl: 2,
    minInfusionMin: 60,
    maxRateMgMin: null,
    stability: null,
    storageAfter: 'Theo tờ HDSD của chế phẩm.',
    alerts: [],
    ysite: [
      {
        with: 'furosemid',
        level: 'bad',
        sign: 'tua',
        text: 'Ciprofloxacin là dung dịch có tính acid; furosemid tủa khi gặp pH dưới 7.',
        source: 'Handbook on Injectable Drugs',
      },
    ],
    sources: [
      'Handbook on Injectable Drugs: furosemid không được bơm vào dây truyền chứa dung dịch acid như ciprofloxacin',
    ],
  },
];

/* Mảng gộp để seed vào DB: một collection `pharm-tuong-ky-tiem` chứa cả thuốc
 * lẫn dung môi, phân biệt bằng trường `kind`. Trang đọc collection này rồi tách
 * theo `kind`, nhờ vậy sửa trên admin là đổi được cả danh mục dung môi. */
export const IV_CONTENT = [
  ...IV_DRUGS.map((x) => ({ ...x, kind: 'drug' })),
  ...IV_DILUENTS.map((x) => ({ ...x, kind: 'diluent' })),
];

/* Bảng kiểm thực hành vô khuẩn — nhắc đúng nguyên tắc, không phải "mẹo".
 * Mỗi mục là một việc sinh viên phải xác nhận trước khi coi là pha xong. */
export const ASEPTIC_CHECKS = [
  { id: 've-sinh-tay', text: 'Vệ sinh tay và mang găng trước khi pha' },
  { id: 'sat-khuan-nut', text: 'Sát khuẩn nút cao su của lọ thuốc và cổng chai dịch bằng cồn, để khô tự nhiên' },
  { id: 'kim-moi', text: 'Dùng bơm kim tiêm vô khuẩn, mỗi lọ một kim; không chọc đi chọc lại' },
  { id: 'kiem-cam-quan', text: 'Soi cảm quan dung dịch sau pha: trong, không vẩn đục, không tủa, không đổi màu' },
];

/* Bốn mục bắt buộc trên nhãn túi/chai sau khi pha. */
export const LABEL_FIELDS = [
  { id: 'ten-thuoc', text: 'Tên thuốc và dịch pha loãng' },
  { id: 'nong-do', text: 'Nồng độ (hoặc tổng liều trong tổng thể tích)' },
  { id: 'gio-pha', text: 'Ngày giờ pha và tên người pha' },
  { id: 'han-dung', text: 'Hạn dùng sau pha và điều kiện bảo quản' },
];
