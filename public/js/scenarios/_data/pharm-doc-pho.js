// DATA seed source — Dữ liệu phổ cho phòng "Đọc phổ" (/doc-pho).
// Collection DB: pharm-doc-pho
//
// ⚠️ NGUỒN CỦA TỪNG CON SỐ — không chỗ nào tự nghĩ ra:
//
// 1) Khoảng số sóng hồng ngoại (`ir-bands`): "Table of Characteristic IR
//    Absorptions", bộ môn Hoá hữu cơ, University of Colorado Boulder
//    (orgchemboulder.com/Spectroscopy/specttutor/irchart.pdf), đối chiếu với
//    "Infrared Spectroscopy Absorption Table" của Chemistry LibreTexts.
//
// 2) Cách chia vùng phổ (`ir-regions`): Chemistry LibreTexts, "IR Spectrum and
//    Characteristic Absorption Bands".
//
// 3) Độ dịch chuyển hoá học ¹H (`nmr-shifts`): Chemistry LibreTexts,
//    "Introduction to Organic Spectroscopy — 5.05 Chemical Shift".
//
// 4) Phổ ¹H của chất cụ thể (`nmr-sample`): ĐO THẬT trong CDCl₃ — Gottlieb H.E.,
//    Kotlyar V., Nudelman A., "NMR Chemical Shifts of Common Laboratory Solvents
//    as Trace Impurities", J. Org. Chem. 1997, 62, 7512–7515, Bảng 1 (cột CDCl₃).
//
// 5) λmax tử ngoại của nhóm mang màu (`uv-chromophores`): Chemistry LibreTexts,
//    "Visible and Ultraviolet Spectroscopy" (kèm dung môi).
//
// 6) λmax của benzen và dẫn chất thế (`uv-substituents`): bảng trong Carey,
//    "Organic Chemistry" — phần tóm tắt chương Phenol (benzen 204/256 nm,
//    phenolat 235/287 nm), khớp với bảng giảng dạy của Khoa Dược ĐH Tikrit
//    (phenol 210,5/270 nm, anilin 230/280 nm, anilini 203/254 nm).
//
// ⚠️ VỊ TRÍ ĐỈNH TRONG `ir-sample`: trường `wn` là vị trí TIÊU BIỂU đặt bên trong
// khoảng tra bảng ở `range`, KHÔNG phải số đo từ máy quang phổ. Phổ vẽ trên trang
// là hình vẽ sơ đồ dạy học, không phải phổ thật của chất chuẩn. Mỗi đỉnh đều dẫn
// về đúng một dòng của `ir-bands` qua trường `band`, nên sinh viên luôn kiểm tra
// lại được bằng bảng.

export const SPECTRA = [
  // ───────────────────────── Bảng tra: vùng phổ hồng ngoại ─────────────────
  {
    id: 'ir-regions',
    kind: 'ir-regions',
    title: 'Bốn vùng của phổ hồng ngoại',
    rows: [
      { from: 2500, to: 4000, label: 'Vùng X–H', desc: 'Dao động hoá trị của N–H, O–H và C–H. Nhìn vùng này trước để biết chất có nhóm OH, NH hay không. O–H của acid carboxylic trải một dải rất tù từ khoảng 3300 xuống tận 2500, đè lên cả các đỉnh C–H.' },
      { from: 2000, to: 2500, label: 'Vùng nối ba', desc: 'C≡N (2210–2260) và C≡C (2100–2260). Vùng này hầu như luôn trống, nên bất kỳ đỉnh nào xuất hiện ở đây cũng là manh mối rất đáng giá.' },
      { from: 1500, to: 2000, label: 'Vùng nối đôi', desc: 'C=O, C=N, C=C. Đỉnh C=O luôn mạnh và nhọn — dấu hiệu dễ thấy nhất của phổ hồng ngoại.' },
      { from: 400, to: 1500, label: 'Vùng vân ngón tay', desc: 'Chằng chịt các dao động biến dạng và C–O, C–N, C–halogen. Không dùng để gán từng nhóm chức, mà để so trùng khớp với phổ chất chuẩn — như vân tay của phân tử.' },
    ],
  },

  // ───────────────────────── Bảng tra: vùng hấp thụ đặc trưng ──────────────
  {
    id: 'ir-bands',
    kind: 'ir-bands',
    title: 'Bảng vùng hấp thụ hồng ngoại đặc trưng',
    rows: [
      { key: 'oh-free', bond: 'O–H hoá trị, hydroxyl tự do', group: 'Alcol, phenol', from: 3610, to: 3640, look: 'mạnh, nhọn' },
      { key: 'oh-hbond', bond: 'O–H hoá trị, có liên kết hydro', group: 'Alcol, phenol', from: 3200, to: 3500, look: 'mạnh, rất tù' },
      { key: 'nh', bond: 'N–H hoá trị', group: 'Amin bậc một, bậc hai; amid', from: 3250, to: 3400, look: 'trung bình (amin bậc một cho hai đỉnh)' },
      { key: 'oh-acid', bond: 'O–H hoá trị', group: 'Acid carboxylic', from: 2500, to: 3300, look: 'trung bình, tù trùm lên cả vùng C–H' },
      { key: 'ch-alkyne', bond: '≡C–H hoá trị', group: 'Alkyn đầu mạch', from: 3270, to: 3330, look: 'mạnh, nhọn' },
      { key: 'ch-ar', bond: 'C–H hoá trị', group: 'Nhân thơm', from: 3000, to: 3100, look: 'mạnh' },
      { key: 'ch-ene', bond: '=C–H hoá trị', group: 'Alken', from: 3000, to: 3100, look: 'trung bình' },
      { key: 'ch-alkane', bond: 'C–H hoá trị', group: 'Alkan', from: 2850, to: 3000, look: 'trung bình' },
      { key: 'ch-cho', bond: 'H–C=O hoá trị', group: 'Aldehyd', from: 2695, to: 2830, look: 'trung bình, thường tách thành hai đỉnh' },
      { key: 'cn-triple', bond: 'C≡N hoá trị', group: 'Nitril', from: 2210, to: 2260, look: 'thay đổi, nhọn' },
      { key: 'cc-triple', bond: 'C≡C hoá trị', group: 'Alkyn', from: 2100, to: 2260, look: 'yếu' },
      { key: 'co-acid', bond: 'C=O hoá trị', group: 'Acid carboxylic', from: 1690, to: 1760, look: 'mạnh' },
      { key: 'co-ester', bond: 'C=O hoá trị', group: 'Ester no mạch hở', from: 1735, to: 1750, look: 'mạnh' },
      { key: 'co-ald', bond: 'C=O hoá trị', group: 'Aldehyd no mạch hở', from: 1720, to: 1740, look: 'mạnh' },
      { key: 'co-ket', bond: 'C=O hoá trị', group: 'Ceton no mạch hở', from: 1705, to: 1725, look: 'mạnh (bảng Boulder ghi đúng một số 1715; bảng LibreTexts ghi 1705–1725)' },
      { key: 'co-conj', bond: 'C=O hoá trị', group: 'Aldehyd, ceton α,β-không no hoặc gắn nhân thơm', from: 1665, to: 1710, look: 'mạnh, lùi về số sóng thấp do liên hợp' },
      { key: 'cc-ene', bond: 'C=C hoá trị', group: 'Alken', from: 1640, to: 1680, look: 'trung bình' },
      { key: 'nh-bend', bond: 'N–H biến dạng', group: 'Amin bậc một', from: 1580, to: 1650, look: 'trung bình' },
      { key: 'cc-ring', bond: 'C–C hoá trị trong vòng', group: 'Nhân thơm', from: 1585, to: 1600, look: 'trung bình (còn một dải nữa ở 1400–1500)' },
      { key: 'no-asym', bond: 'N–O hoá trị bất đối xứng', group: 'Hợp chất nitro', from: 1475, to: 1550, look: 'mạnh' },
      { key: 'ch-bend', bond: 'C–H biến dạng', group: 'Alkan', from: 1450, to: 1470, look: 'trung bình' },
      { key: 'ch-rock', bond: 'C–H lắc', group: 'Alkan (nhóm CH₃)', from: 1350, to: 1370, look: 'trung bình' },
      { key: 'no-sym', bond: 'N–O hoá trị đối xứng', group: 'Hợp chất nitro', from: 1290, to: 1360, look: 'trung bình' },
      { key: 'cn-ar', bond: 'C–N hoá trị', group: 'Amin thơm', from: 1250, to: 1335, look: 'mạnh' },
      { key: 'co-single', bond: 'C–O hoá trị', group: 'Alcol, acid carboxylic, ester, ether', from: 1000, to: 1320, look: 'mạnh' },
      { key: 'cn-ali', bond: 'C–N hoá trị', group: 'Amin mạch hở', from: 1020, to: 1250, look: 'trung bình' },
      { key: 'oh-acid-bend', bond: 'O–H biến dạng', group: 'Acid carboxylic', from: 910, to: 950, look: 'trung bình, tù' },
      { key: 'ch-oop', bond: 'C–H biến dạng ngoài mặt phẳng', group: 'Nhân thơm', from: 675, to: 900, look: 'mạnh — số đỉnh cho biết kiểu thế trên vòng' },
    ],
  },

  // ───────────────────────── Phổ hồng ngoại các chất chưa biết ─────────────
  {
    id: 'ir-x1',
    kind: 'ir-sample',
    code: 'X1',
    formula: 'C₂H₆O',
    answer: 'Ethanol (alcol bậc một)',
    options: ['Ethanol (alcol bậc một)', 'Dimethyl ether', 'Acetaldehyd'],
    why: 'Dải O–H rất tù quanh 3350 cm⁻¹ loại ngay dimethyl ether (ether không có O–H). Không có đỉnh mạnh nào trong vùng 1650–1800 nên không phải aldehyd. Đỉnh C–O mạnh ở khoảng 1050 cm⁻¹ hợp với alcol bậc một.',
    peaks: [
      { id: 'p1', wn: 3350, band: 'oh-hbond', range: [3200, 3500], shape: 'broad', depth: 0.62 },
      { id: 'p2', wn: 2950, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.44 },
      { id: 'p3', wn: 2880, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.34 },
      { id: 'p4', wn: 1455, band: 'ch-bend', range: [1450, 1470], shape: 'sharp', depth: 0.28 },
      { id: 'p5', wn: 1360, band: 'ch-rock', range: [1350, 1370], shape: 'sharp', depth: 0.22 },
      { id: 'p6', wn: 1050, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.66 },
    ],
  },
  {
    id: 'ir-x2',
    kind: 'ir-sample',
    code: 'X2',
    formula: 'C₄H₈O',
    answer: 'Butan-2-on (ceton)',
    options: ['Butan-2-on (ceton)', 'Butanal (aldehyd)', 'Butan-1-ol'],
    why: 'Không có dải O–H tù nên loại butan-1-ol. Không có cặp đỉnh H–C=O ở 2695–2830 cm⁻¹ nên không phải aldehyd. C=O đúng 1715 cm⁻¹ là vị trí bảng ghi cho ceton no mạch hở.',
    peaks: [
      { id: 'p1', wn: 2970, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.42 },
      { id: 'p2', wn: 2930, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.33 },
      { id: 'p3', wn: 1715, band: 'co-ket', range: [1705, 1725], shape: 'sharp', depth: 0.82 },
      { id: 'p4', wn: 1460, band: 'ch-bend', range: [1450, 1470], shape: 'sharp', depth: 0.3 },
      { id: 'p5', wn: 1365, band: 'ch-rock', range: [1350, 1370], shape: 'sharp', depth: 0.26 },
    ],
  },
  {
    id: 'ir-x3',
    kind: 'ir-sample',
    code: 'X3',
    formula: 'C₄H₈O₂',
    answer: 'Ethyl acetat (ester)',
    options: ['Ethyl acetat (ester)', 'Acid butanoic', 'Butan-2,3-diol'],
    why: 'C=O ở 1740 cm⁻¹ nằm trong khoảng 1735–1750 của ester, cao hơn C=O của acid. Nếu là acid carboxylic thì phải thấy dải O–H cực tù kéo từ 3300 xuống 2500 — ở đây không có. Hai đỉnh C–O mạnh (1240 và 1045) là nét quen của ester.',
    peaks: [
      { id: 'p1', wn: 2980, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.38 },
      { id: 'p2', wn: 1740, band: 'co-ester', range: [1735, 1750], shape: 'sharp', depth: 0.88 },
      { id: 'p3', wn: 1460, band: 'ch-bend', range: [1450, 1470], shape: 'sharp', depth: 0.26 },
      { id: 'p4', wn: 1240, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.74 },
      { id: 'p5', wn: 1045, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.6 },
    ],
  },
  {
    id: 'ir-x4',
    kind: 'ir-sample',
    code: 'X4',
    formula: 'C₂H₄O₂',
    answer: 'Acid acetic',
    options: ['Acid acetic', 'Methyl formiat', 'Hydroxyacetaldehyd'],
    why: 'Dải O–H trùm từ 3300 xuống 2500 cm⁻¹, đè lên cả vùng C–H — chỉ acid carboxylic mới cho hình dạng này. Kèm theo là C=O ở 1710 và đỉnh O–H biến dạng tù quanh 935 cm⁻¹.',
    peaks: [
      { id: 'p1', wn: 3000, band: 'oh-acid', range: [2500, 3300], shape: 'veryBroad', depth: 0.56 },
      { id: 'p2', wn: 2940, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.3 },
      { id: 'p3', wn: 1710, band: 'co-acid', range: [1690, 1760], shape: 'sharp', depth: 0.85 },
      { id: 'p4', wn: 1290, band: 'co-single', range: [1000, 1320], shape: 'med', depth: 0.58 },
      { id: 'p5', wn: 935, band: 'oh-acid-bend', range: [910, 950], shape: 'broad', depth: 0.42 },
    ],
  },
  {
    id: 'ir-x5',
    kind: 'ir-sample',
    code: 'X5',
    formula: 'C₇H₆O',
    answer: 'Benzaldehyd',
    options: ['Benzaldehyd', 'Acetophenon', 'Alcol benzylic'],
    why: 'Cặp đỉnh 2820 và 2740 cm⁻¹ là chữ ký của nhóm H–C=O, nên chất là aldehyd chứ không phải ceton hay alcol. C=O lùi xuống 1700 vì liên hợp với nhân thơm. Hai đỉnh C–H ngoài mặt phẳng ở 745 và 690 ứng với vòng benzen một lần thế.',
    peaks: [
      { id: 'p1', wn: 3070, band: 'ch-ar', range: [3000, 3100], shape: 'sharp', depth: 0.3 },
      { id: 'p2', wn: 2820, band: 'ch-cho', range: [2695, 2830], shape: 'sharp', depth: 0.34 },
      { id: 'p3', wn: 2740, band: 'ch-cho', range: [2695, 2830], shape: 'sharp', depth: 0.3 },
      { id: 'p4', wn: 1700, band: 'co-conj', range: [1665, 1710], shape: 'sharp', depth: 0.86 },
      { id: 'p5', wn: 1595, band: 'cc-ring', range: [1585, 1600], shape: 'sharp', depth: 0.4 },
      { id: 'p6', wn: 745, band: 'ch-oop', range: [675, 900], shape: 'sharp', depth: 0.55 },
      { id: 'p7', wn: 690, band: 'ch-oop', range: [675, 900], shape: 'sharp', depth: 0.5 },
    ],
  },
  {
    id: 'ir-x6',
    kind: 'ir-sample',
    code: 'X6',
    formula: 'C₆H₇N',
    answer: 'Anilin (amin thơm bậc một)',
    options: ['Anilin (amin thơm bậc một)', 'N-methylanilin', 'Phenol'],
    why: 'Hai đỉnh N–H sát nhau (3390 và 3320 cm⁻¹) chỉ có ở amin bậc một; amin bậc hai chỉ cho một đỉnh. Phenol thì phải cho dải O–H tù hơn và không có đỉnh N–H biến dạng ở 1620 cm⁻¹.',
    peaks: [
      { id: 'p1', wn: 3390, band: 'nh', range: [3250, 3400], shape: 'med', depth: 0.42 },
      { id: 'p2', wn: 3320, band: 'nh', range: [3250, 3400], shape: 'med', depth: 0.38 },
      { id: 'p3', wn: 3030, band: 'ch-ar', range: [3000, 3100], shape: 'sharp', depth: 0.28 },
      { id: 'p4', wn: 1620, band: 'nh-bend', range: [1580, 1650], shape: 'sharp', depth: 0.55 },
      { id: 'p5', wn: 1595, band: 'cc-ring', range: [1585, 1600], shape: 'sharp', depth: 0.5 },
      { id: 'p6', wn: 1275, band: 'cn-ar', range: [1250, 1335], shape: 'med', depth: 0.6 },
      { id: 'p7', wn: 750, band: 'ch-oop', range: [675, 900], shape: 'sharp', depth: 0.58 },
      { id: 'p8', wn: 690, band: 'ch-oop', range: [675, 900], shape: 'sharp', depth: 0.52 },
    ],
  },
  {
    id: 'ir-x7',
    kind: 'ir-sample',
    code: 'X7',
    formula: 'C₂H₃N',
    answer: 'Acetonitril',
    options: ['Acetonitril', 'Aziridin', 'Acetaldoxim'],
    why: 'Đỉnh nhọn và đơn độc ở 2250 cm⁻¹ nằm trong khoảng 2210–2260 của nối ba C≡N. Vùng 2000–2500 gần như luôn trống, nên bất kỳ đỉnh nào ở đó đều đáng chú ý: nitril hoặc alkyn.',
    peaks: [
      { id: 'p1', wn: 2940, band: 'ch-alkane', range: [2850, 3000], shape: 'sharp', depth: 0.35 },
      { id: 'p2', wn: 2250, band: 'cn-triple', range: [2210, 2260], shape: 'sharp', depth: 0.62 },
      { id: 'p3', wn: 1455, band: 'ch-bend', range: [1450, 1470], shape: 'sharp', depth: 0.25 },
    ],
  },

  // ───────────────────────── Tử ngoại – khả kiến ───────────────────────────
  {
    id: 'uv-substituents',
    kind: 'uv-substituents',
    title: 'Nhóm thế làm dịch chuyển đỉnh hấp thụ của benzen',
    note: 'Hai dải của vòng benzen: dải E2 (cường độ lớn, quanh 200 nm) và dải B — còn gọi là dải benzenoid (cường độ nhỏ, quanh 250–290 nm).',
    rows: [
      { key: 'H', sub: '–H', name: 'Benzen', e2: 204, e2eps: 7900, b: 256, beps: 200, say: 'Mốc so sánh. Cặp electron π của vòng chuyển lên mức phản liên kết.' },
      { key: 'OH', sub: '–OH', name: 'Phenol', e2: 210.5, e2eps: 8200, b: 270, beps: 1450, say: 'Cặp electron chưa chia trên oxy liên hợp vào vòng → cả hai dải lùi về bước sóng dài hơn, dải B mạnh lên gấp 7 lần.' },
      { key: 'O-', sub: '–O⁻', name: 'Ion phenolat (trong môi trường kiềm)', e2: 235, e2eps: 9400, b: 287, beps: 2600, say: 'Mất proton, oxy giàu electron hơn hẳn → dịch chuyển đỏ mạnh nhất trong bảng. Đây là lý do nhiều phép định lượng phenol đo trong NaOH.' },
      { key: 'NH2', sub: '–NH₂', name: 'Anilin', e2: 230, e2eps: 8600, b: 280, beps: 1430, say: 'Nitơ giữ cặp electron lỏng lẻo hơn oxy nên liên hợp tốt hơn: dịch chuyển đỏ nhiều hơn phenol.' },
      { key: 'NH3+', sub: '–NH₃⁺', name: 'Ion anilini (trong môi trường acid)', e2: 203, e2eps: 7500, b: 254, beps: 160, say: 'Proton hoá khoá mất cặp electron của nitơ, vòng trở lại gần như benzen trần — dịch chuyển tím (về bước sóng ngắn).' },
    ],
  },
  {
    id: 'uv-chromophores',
    kind: 'uv-chromophores',
    title: 'λmax của một số nhóm mang màu',
    note: 'Số liệu kèm dung môi; ε là hệ số hấp thụ mol tại λmax.',
    rows: [
      { group: 'C=C', example: 'Eten', trans: 'π → π*', lambda: 171, eps: 15000, solvent: 'hexan' },
      { group: 'C≡C', example: '1-Hexyn', trans: 'π → π*', lambda: 180, eps: 10000, solvent: 'hexan' },
      { group: 'C=O', example: 'Ethanal', trans: 'π → π*', lambda: 180, eps: 10000, solvent: 'hexan' },
      { group: 'C=O', example: 'Ethanal', trans: 'n → π*', lambda: 290, eps: 15, solvent: 'hexan' },
      { group: 'N=O', example: 'Nitromethan', trans: 'π → π*', lambda: 200, eps: 5000, solvent: 'ethanol' },
      { group: 'N=O', example: 'Nitromethan', trans: 'n → π*', lambda: 275, eps: 17, solvent: 'ethanol' },
      { group: 'C–X', example: 'Methyl bromid', trans: 'n → σ*', lambda: 205, eps: 200, solvent: 'hexan' },
      { group: 'C–X', example: 'Methyl iodid', trans: 'n → σ*', lambda: 255, eps: 360, solvent: 'hexan' },
      { group: 'C=C–C=O', example: 'Enon (ceton α,β-không no)', trans: 'π → π*', lambda: 242, eps: 18000, solvent: 'không ghi' },
      { group: 'C=C–C=O', example: 'Enon (ceton α,β-không no)', trans: 'n → π*', lambda: 300, eps: 100, solvent: 'không ghi' },
    ],
  },
  {
    id: 'uv-conjugation-rule',
    kind: 'uv-rule',
    title: 'Quy tắc hệ liên hợp',
    rows: [
      { text: 'Mỗi nối đôi liên hợp thêm vào làm λmax lùi về phía bước sóng dài thêm khoảng 30 nm, đồng thời ε tăng gần gấp đôi.' },
      { text: 'Hệ liên hợp càng dài, khoảng cách giữa mức HOMO và LUMO càng hẹp, nên chỉ cần photon năng lượng thấp hơn — bước sóng dài hơn.' },
      { text: 'Khi hệ liên hợp đủ dài, đỉnh hấp thụ tiến vào vùng khả kiến và chất bắt đầu có màu.' },
      { text: 'Dịch chuyển về bước sóng DÀI gọi là dịch chuyển đỏ (bathochromic); về bước sóng NGẮN gọi là dịch chuyển tím (hypsochromic).' },
    ],
  },

  // ───────────────────────── Cộng hưởng từ hạt nhân proton ─────────────────
  {
    id: 'nmr-shifts',
    kind: 'nmr-shifts',
    title: 'Độ dịch chuyển hoá học ¹H',
    note: 'Mốc 0 ppm là tetramethylsilan (TMS). Giá trị thực của một proton cụ thể có thể lệch khỏi khoảng này tới khoảng 0,5 ppm tuỳ cấu trúc và dung môi.',
    rows: [
      { key: 'ch3', env: 'R–CH₃', vi: 'Methyl của mạch no', from: 0.9, to: 1.0 },
      { key: 'ch2', env: 'R–CH₂–R', vi: 'Methylen của mạch no', from: 1.2, to: 1.7 },
      { key: 'ch', env: 'R₃C–H', vi: 'Methin của mạch no', from: 1.5, to: 2.3 },
      { key: 'nh', env: 'R–NH₂', vi: 'Proton của nhóm amin', from: 1, to: 3 },
      { key: 'arch3', env: 'Ar–CH₃', vi: 'Methyl gắn nhân thơm (benzylic)', from: 2.2, to: 2.4 },
      { key: 'alpha', env: 'C=C–CH hoặc C(=O)–CH', vi: 'Proton cạnh nối đôi hoặc cạnh nhóm carbonyl', from: 2.3, to: 3.0 },
      { key: 'och3', env: 'R–O–CH₃', vi: 'Methyl gắn oxy (ether, ester)', from: 3.2, to: 3.8 },
      { key: 'och', env: 'O–C–H', vi: 'Proton trên carbon mang oxy', from: 3.7, to: 3.9 },
      { key: 'oh', env: 'R–OH', vi: 'Proton của nhóm hydroxy (tù, trao đổi được)', from: 2, to: 5 },
      { key: 'vinyl', env: 'C=C–H', vi: 'Proton trên nối đôi', from: 5.0, to: 6.5 },
      { key: 'ar', env: 'Ar–H', vi: 'Proton trên nhân thơm', from: 6.0, to: 8.0 },
      { key: 'cho', env: 'R–CHO', vi: 'Proton của nhóm aldehyd', from: 9, to: 10 },
      { key: 'cooh', env: 'R–COOH', vi: 'Proton của nhóm acid carboxylic', from: 10, to: 13 },
    ],
  },
  {
    id: 'nmr-ethyl-acetat',
    kind: 'nmr-sample',
    code: 'N1',
    name: 'Ethyl acetat',
    formula: 'CH₃–CO–O–CH₂–CH₃',
    solvent: 'CDCl₃',
    totalH: 8,
    signals: [
      { id: 's1', shift: 4.12, h: 2, mult: 'q', j: 7, assign: '–O–CH₂–CH₃', why: 'Hai proton này vừa gắn oxy vừa ở cạnh nhóm CH₃ ba proton → 3 + 1 = 4 vạch (tứ vạch), và bị oxy kéo electron nên dịch về vùng 3,7–3,9 trở lên.' },
      { id: 's2', shift: 2.05, h: 3, mult: 's', j: 0, assign: 'CH₃–C=O', why: 'Methyl này cạnh carbonyl nhưng carbon kế bên KHÔNG mang proton nào → 0 + 1 = 1 vạch (đơn vạch).' },
      { id: 's3', shift: 1.26, h: 3, mult: 't', j: 7, assign: '–CH₂–CH₃', why: 'Methyl cuối mạch, cạnh nhóm CH₂ hai proton → 2 + 1 = 3 vạch (tam vạch), nằm ở vùng mạch no.' },
    ],
  },
  {
    id: 'nmr-butan-2-on',
    kind: 'nmr-sample',
    code: 'N2',
    name: 'Butan-2-on',
    formula: 'CH₃–CO–CH₂–CH₃',
    solvent: 'CDCl₃',
    totalH: 8,
    signals: [
      { id: 's1', shift: 2.46, h: 2, mult: 'q', j: 7, assign: '–CO–CH₂–CH₃', why: 'Cạnh carbonyl nên về vùng 2,3–3,0; ghép với CH₃ ba proton → tứ vạch.' },
      { id: 's2', shift: 2.14, h: 3, mult: 's', j: 0, assign: 'CH₃–CO–', why: 'Methyl gắn trực tiếp vào carbonyl, không có proton kề → đơn vạch.' },
      { id: 's3', shift: 1.06, h: 3, mult: 't', j: 7, assign: '–CH₂–CH₃', why: 'Methyl cuối mạch, ghép với CH₂ hai proton → tam vạch.' },
    ],
  },
  {
    id: 'nmr-diethyl-ether',
    kind: 'nmr-sample',
    code: 'N3',
    name: 'Diethyl ether',
    formula: 'CH₃–CH₂–O–CH₂–CH₃',
    solvent: 'CDCl₃',
    totalH: 10,
    signals: [
      { id: 's1', shift: 3.48, h: 4, mult: 'q', j: 7, assign: '–O–CH₂– (cả hai bên)', why: 'Phân tử đối xứng nên bốn proton của hai nhóm CH₂ cho chung một tín hiệu; tích phân 4H là manh mối của tính đối xứng.' },
      { id: 's2', shift: 1.21, h: 6, mult: 't', j: 7, assign: '–CH₃ (cả hai bên)', why: 'Sáu proton của hai nhóm methyl cũng tương đương nhau; tỉ lệ tích phân 4 : 6 rút gọn thành 2 : 3.' },
    ],
  },
  {
    id: 'nmr-ethanol',
    kind: 'nmr-sample',
    code: 'N4',
    name: 'Ethanol',
    formula: 'CH₃–CH₂–OH',
    solvent: 'CDCl₃',
    totalH: 5,
    note: 'Bảng nguồn chỉ ghi hai tín hiệu CH₃ và CH₂. Proton của nhóm –OH trao đổi được nên vị trí thay đổi theo nồng độ, nhiệt độ và vết nước; ở đây không ghi một con số cố định.',
    signals: [
      { id: 's1', shift: 3.72, h: 2, mult: 'q', j: 7, assign: '–CH₂–OH', why: 'Gắn oxy nên dịch mạnh về vùng 3,7–3,9; ghép với CH₃ → tứ vạch.' },
      { id: 's2', shift: 1.25, h: 3, mult: 't', j: 7, assign: 'CH₃–', why: 'Methyl mạch no, ghép với CH₂ → tam vạch.' },
    ],
  },
];
