/* Nội dung học cho phòng "Bảo quản vắc xin và dây chuyền lạnh"
 * (web-next/app/day-chuyen-lanh) — collection DB: `pharm-day-chuyen-lanh`.
 *
 * ⚠️ NỘI DUNG Y TẾ. Mọi ngưỡng nhiệt độ, cách đọc chỉ thị và cách xử trí dưới
 * đây đều dẫn được về hướng dẫn của Tổ chức Y tế Thế giới hoặc văn bản của Bộ
 * Y tế. Điểm nào không tra được thì bỏ, không suy đoán.
 *
 * Nguồn chính:
 *  - WHO, Immunization in Practice, Module 2: the vaccine cold chain (bản dạy
 *    lại trong học phần Immunization của Open University / chương trình HEAT).
 *  - WHO PQS E006/IN05 — Vaccine Vial Monitor (định nghĩa điểm bắt đầu và điểm
 *    loại bỏ của VVM).
 *  - PAHO, "How to perform the Shake Test" (JA2010-04) và nghiên cứu thẩm định
 *    thử nghiệm lắc trên Bulletin of the WHO 2010.
 *  - Việt Nam: Thông tư 13/2026/TT-BYT về hoạt động tiêm chủng (ban hành
 *    16/5/2026, hiệu lực 01/7/2026), thay Thông tư 34/2018/TT-BYT. ⚠️ Số điều,
 *    khoản cụ thể về bảo quản trong văn bản mới CHƯA ĐỐI CHIẾU được với bản
 *    gốc — khi dạy chính thức phải tra lại Công báo.
 *
 * Đây là mô phỏng dạy học, không thay thế tờ hướng dẫn sử dụng của từng vắc xin
 * và quy trình của cơ sở tiêm chủng.
 */

/* Ngưỡng nhiệt độ dùng chung cho toàn phòng mô phỏng. */
export const COLD_RANGE = {
  minC: 2,
  maxC: 8,
  setPointC: [2, 4],
  freezeC: 0,
  note:
    'Vắc xin bảo quản ở +2 đến +8 °C. Đặt núm chỉnh tủ vào thời điểm lạnh nhất trong ngày, khoảng +2 đến +4 °C. Ghi nhiệt độ ít nhất 2 lần mỗi ngày, cả 7 ngày trong tuần. Dưới 0 °C là đông băng — vắc xin có thể đã hỏng dù nhìn bề ngoài vẫn bình thường.',
};

/* Các vùng trong tủ lạnh chuyên dụng mở cửa trước, giàn lạnh ở ngăn trên. */
export const COLD_ZONES = [
  {
    id: 'ngan-tren',
    label: 'Ngăn trên (sát giàn lạnh)',
    hint: 'Lạnh nhất, dễ xuống dưới 0 °C.',
    accepts: 'Vắc xin đông khô và vắc xin bại liệt uống — nhóm chịu được lạnh sâu.',
  },
  {
    id: 'ngan-giua',
    label: 'Ngăn giữa',
    hint: 'Nhiệt độ ổn định nhất trong tủ.',
    accepts: 'Vắc xin nhạy đông băng (có tá chất nhôm) và vắc xin bại liệt tiêm.',
  },
  {
    id: 'ngan-duoi',
    label: 'Ngăn dưới',
    hint: 'Mát, xa giàn lạnh.',
    accepts: 'Dung môi pha vắc xin đông khô.',
  },
  {
    id: 'sat-thanh',
    label: 'Sát thành tủ hoặc sát đáy',
    hint: 'Chạm trực tiếp bề mặt lạnh — dễ gây đông băng.',
    accepts: 'Không để vắc xin ở đây.',
  },
  {
    id: 'canh-cua',
    label: 'Kệ cánh cửa',
    hint: 'Ấm nhất và dao động nhiều nhất mỗi lần mở cửa.',
    accepts: 'Chỉ để chai nước giữ ổn định nhiệt. Không bao giờ để vắc xin.',
  },
];

/* Hồ sơ từng loại vắc xin phải xếp vào tủ. */
export const VACCINE_LOTS = [
  {
    id: 'vgb',
    name: 'Viêm gan B (đơn giá)',
    short: 'VGB',
    form: 'Dung dịch',
    adjuvant: 'Có tá chất nhôm',
    freezeSensitive: true,
    zoneOk: ['ngan-giua'],
    shakeTestable: true,
    why:
      'Vắc xin có tá chất muối nhôm được mặc định là hỏng khi bị đông băng, trừ khi có thông tin nói khác. Phải để xa ngăn đá, tấm làm lạnh và thành hoặc đáy tủ.',
    source: 'WHO IIP Module 2; bảng ổn định vắc xin của PATH',
  },
  {
    id: 'dpt-vgb-hib',
    name: 'Bạch hầu – ho gà – uốn ván – viêm gan B – Hib (5 trong 1)',
    short: 'DPT–VGB–Hib',
    form: 'Dung dịch',
    adjuvant: 'Có tá chất nhôm',
    freezeSensitive: true,
    zoneOk: ['ngan-giua'],
    shakeTestable: true,
    why:
      'Tài liệu tập huấn của WHO nêu đích danh vắc xin phối hợp 5 thành phần là loại nhạy đông băng, bắt buộc dùng bình tích lạnh đã làm dịu hoặc bình nước mát khi vận chuyển.',
    source: 'WHO IIP Module 2',
  },
  {
    id: 'uon-van',
    name: 'Uốn ván hấp phụ',
    short: 'Uốn ván',
    form: 'Dung dịch',
    adjuvant: 'Có tá chất nhôm',
    freezeSensitive: true,
    zoneOk: ['ngan-giua'],
    shakeTestable: true,
    why: 'Cùng nhóm hấp phụ nhôm, nằm trong danh sách vắc xin nhạy đông băng của WHO.',
    source: 'WHO IIP Module 2',
  },
  {
    id: 'ipv',
    name: 'Bại liệt tiêm (IPV)',
    short: 'IPV',
    form: 'Dung dịch',
    adjuvant: 'Không có tá chất nhôm',
    freezeSensitive: true,
    shakeTestable: false,
    zoneOk: ['ngan-giua'],
    why:
      'IPV nằm trong nhóm vắc xin phải tránh nhiệt độ dưới 0 °C theo tài liệu dây chuyền lạnh của WHO, dù không có tá chất nhôm nên không dùng được thử nghiệm lắc.',
    source: 'WHO IIP Module 2 (nhóm vắc xin nhạy đông băng)',
  },
  {
    id: 'bcg',
    name: 'BCG (đông khô)',
    short: 'BCG',
    form: 'Bột đông khô',
    adjuvant: 'Không',
    freezeSensitive: false,
    shakeTestable: false,
    zoneOk: ['ngan-tren'],
    why:
      'Vắc xin đông khô được mặc định là không hỏng vì đông băng, nên xếp được ở ngăn lạnh nhất. Lưu ý vẫn rất nhạy với nhiệt và ánh sáng. Lọ đã pha thì không được cất lại vào tủ.',
    source: 'Bảng ổn định vắc xin của PATH; WHO IIP Module 2',
  },
  {
    id: 'soi',
    name: 'Sởi (đông khô)',
    short: 'Sởi',
    form: 'Bột đông khô',
    adjuvant: 'Không',
    freezeSensitive: false,
    shakeTestable: false,
    zoneOk: ['ngan-tren'],
    why:
      'Dạng đông khô, xếp cùng nhóm với BCG và vắc xin bại liệt uống ở ngăn lạnh nhất. Lọ đã pha không được cất lại vào tủ.',
    source: 'Bảng ổn định vắc xin của PATH; WHO IIP Module 2',
  },
  {
    id: 'opv',
    name: 'Bại liệt uống (OPV)',
    short: 'OPV',
    form: 'Dung dịch nhỏ giọt',
    adjuvant: 'Không',
    freezeSensitive: false,
    shakeTestable: false,
    zoneOk: ['ngan-tren'],
    why:
      'OPV là vắc xin nhạy nhiệt bậc nhất (nhóm A trong thang nhạy nhiệt của WHO) nhưng chịu được lạnh, nên xếp ở ngăn lạnh nhất.',
    source: 'WHO IIP Module 2 (thang nhạy nhiệt nhóm A–F)',
  },
  {
    id: 'dung-moi',
    name: 'Dung môi pha vắc xin đông khô',
    short: 'Dung môi',
    form: 'Ống dung dịch',
    adjuvant: 'Không',
    freezeSensitive: true,
    shakeTestable: false,
    zoneOk: ['ngan-duoi'],
    why:
      'Dung môi xếp ở ngăn dưới và không được để đông băng (ống thuỷ tinh có thể nứt). Phải làm lạnh dung môi về cùng nhiệt độ với vắc xin trước khi pha.',
    source: 'WHO IIP Module 2 (sắp xếp trong tủ: dung môi ở ngăn dưới)',
  },
  {
    id: 'chai-nuoc',
    name: 'Chai nước giữ ổn định nhiệt',
    short: 'Chai nước',
    form: 'Chai nước đầy',
    adjuvant: 'Không',
    freezeSensitive: false,
    shakeTestable: false,
    zoneOk: ['canh-cua'],
    why:
      'Chai nước là vật đệm nhiệt, đặt ở kệ cánh cửa — nơi ấm nhất và dao động nhiều nhất, tuyệt đối không dùng cho vắc xin.',
    source: 'WHO IIP Module 2 (không để vắc xin ở kệ cửa)',
  },
];

/* Sự cố nhiệt độ. temps[] = 25 mốc giờ (0h → 24h) để vẽ biểu đồ. */
export const COLD_INCIDENTS = [
  {
    id: 'mat-dien',
    title: 'Mất điện ban đêm',
    brief:
      'Mất điện lúc khoảng 1 giờ sáng, 6 giờ sáng cán bộ trực mở sổ thì nhiệt kế chỉ 12 °C. Chưa ai mở cửa tủ.',
    temps: [5, 5.1, 6.2, 7.5, 8.8, 10.1, 12.0, 11.4, 9.0, 7.2, 6.0, 5.4, 5.1, 5.0, 5.0, 5.1, 5.0, 4.9, 5.0, 5.1, 5.0, 5.0, 4.9, 5.0, 5.0],
    options: [
      { id: 'a', text: 'Chuyển ngay vắc xin sang hòm lạnh hoặc phích vắc xin có bình tích lạnh đã làm dịu', ok: true, why: 'Ưu tiên số một khi mất điện là đưa vắc xin sang thiết bị giữ lạnh.' },
      { id: 'b', text: 'Vặn núm chỉnh tủ sang mức lạnh nhất để bù lại thời gian mất điện', ok: false, why: 'Không chỉnh sang lạnh hơn ngay sau khi mất điện: tủ dễ bị quá lạnh và làm đông vắc xin nhạy đông băng.' },
      { id: 'c', text: 'Đọc chỉ thị nhiệt độ lọ (VVM) của từng lọ trước khi dùng lại', ok: true, why: 'VVM phản ánh tích luỹ nhiệt — đúng loại sự cố này.' },
      { id: 'd', text: 'Ghi sự cố vào bảng theo dõi nhiệt độ và báo người phụ trách', ok: true, why: 'Ghi chép và báo cáo là một phần bắt buộc của quy trình.' },
      { id: 'e', text: 'Mở cửa tủ kiểm tra từng lọ vài phút một lần cho yên tâm', ok: false, why: 'Mỗi lần mở cửa làm mất thêm lạnh. Tủ đóng kín giữ nhiệt lâu hơn nhiều.' },
      { id: 'f', text: 'Huỷ toàn bộ số vắc xin trong tủ', ok: false, why: 'Quá tay. Quyết định phải dựa trên VVM của từng lọ và mức nhiệt độ thực tế, không huỷ cả lô theo cảm tính.' },
    ],
    source: 'WHO IIP Module 2 — xử trí mất điện và sự cố nhiệt độ',
  },
  {
    id: 'cua-mo-lau',
    title: 'Cửa tủ đóng không khít',
    brief:
      'Buổi trưa đông người, cửa tủ bị kê không khít gần 3 giờ. Nhiệt độ lên tới 10,5 °C rồi mới phát hiện.',
    temps: [4.8, 4.9, 5.0, 5.0, 5.1, 5.0, 5.2, 5.1, 5.3, 6.4, 7.8, 9.2, 10.5, 10.2, 8.4, 6.6, 5.6, 5.2, 5.0, 5.0, 5.1, 5.0, 4.9, 5.0, 5.0],
    options: [
      { id: 'a', text: 'Kiểm tra gioăng cửa và lớp đá bám ở giàn lạnh cản luồng khí', ok: true, why: 'Gioăng hỏng và lớp đá dày là hai nguyên nhân cơ học hay gặp nhất.' },
      { id: 'b', text: 'Ghi sự cố vào bảng theo dõi và đọc VVM các lọ', ok: true, why: 'Sự cố nhiệt nóng thì VVM là công cụ đánh giá đúng.' },
      { id: 'c', text: 'Đưa những lọ còn dùng được lên dùng trước trong buổi tiêm gần nhất', ok: true, why: 'Lọ đã chịu nhiệt nhiều thì ưu tiên dùng trước, đúng nguyên tắc VVM sẫm hơn dùng trước.' },
      { id: 'd', text: 'Chỉnh ngay núm sang lạnh hơn khi vừa đóng kín cửa lại', ok: false, why: 'Vừa đóng cửa, tủ đang tự hạ nhiệt. Chỉnh thêm lúc này dễ làm tủ quá lạnh.' },
      { id: 'e', text: 'Dùng thử nghiệm lắc để kiểm tra xem vắc xin có hỏng không', ok: false, why: 'Thử nghiệm lắc chỉ phát hiện hư hại do ĐÔNG BĂNG, không dùng cho sự cố nóng.' },
    ],
    source: 'WHO IIP Module 2 — nhiệt độ quá cao và nguyên nhân cơ học',
  },
  {
    id: 'hong-dieu-nhiet',
    title: 'Hỏng bộ điều nhiệt, tủ quá lạnh',
    brief:
      'Bộ điều nhiệt hỏng, nhiệt độ xuống −1,5 °C suốt đêm. Chỉ thị đông băng trong tủ đã chuyển trạng thái. Một lọ uốn ván đã đông cứng thành đá.',
    temps: [4.6, 3.8, 2.9, 1.8, 0.9, 0.1, -0.6, -1.1, -1.5, -1.4, -1.2, -0.8, 0.4, 1.9, 3.1, 4.0, 4.6, 5.0, 5.1, 5.0, 4.9, 5.0, 5.0, 5.1, 5.0],
    options: [
      { id: 'a', text: 'Vặn núm chỉnh tủ sang số thấp hơn (ấm hơn) rồi theo dõi lại', ok: true, why: 'Nhiệt độ dưới +2 °C thì chỉnh núm sang mức ấm hơn, đo lại khoảng 15 phút một lần cho tới khi ổn định.' },
      { id: 'b', text: 'Làm thử nghiệm lắc cho các vắc xin có tá chất nhôm trong tủ', ok: true, why: 'Đúng chỉ định: chỉ thị đông băng đã chuyển và nhật ký ghi nhiệt độ dưới +2 °C.' },
      { id: 'c', text: 'Bỏ ngay lọ đã đông cứng thành đá, không cần làm thử nghiệm lắc', ok: true, why: 'Lọ đông cứng hoàn toàn thì bỏ luôn, không phải mất công thử.' },
      { id: 'd', text: 'Đọc VVM để xác định vắc xin có bị đông băng hay không', ok: false, why: 'VVM chỉ phản ánh tích luỹ NHIỆT. VVM không phát hiện được việc vắc xin bị đông băng.' },
      { id: 'e', text: 'Vì nhìn bề ngoài lọ vẫn bình thường nên cứ dùng tiếp', ok: false, why: 'Vắc xin có thể đã hỏng do đông băng mà nhìn vẫn như thường. Đó chính là lý do phải có chỉ thị đông băng và thử nghiệm lắc.' },
      { id: 'f', text: 'Ghi sự cố vào bảng theo dõi và báo người phụ trách để sửa thiết bị', ok: true, why: 'Thiết bị hỏng thì phải được sửa, và sự cố phải được ghi lại.' },
    ],
    source: 'WHO IIP Module 2 — nhiệt độ quá thấp, chỉ thị đông băng và thử nghiệm lắc',
  },
  {
    id: 'troi-nong',
    title: 'Nắng nóng, tủ bám đá dày',
    brief:
      'Ngoài trời 39 °C, tủ chạy gần như liên tục, giàn lạnh bám một lớp đá dày. Nhiệt độ trong tủ trôi dần lên 9 °C.',
    temps: [5.2, 5.4, 5.6, 5.9, 6.2, 6.5, 6.9, 7.2, 7.6, 7.9, 8.2, 8.5, 8.8, 9.0, 8.9, 8.7, 8.4, 8.0, 7.6, 7.2, 6.8, 6.4, 6.0, 5.7, 5.4],
    options: [
      { id: 'a', text: 'Chuyển vắc xin sang hòm lạnh rồi xả đá tủ theo quy trình', ok: true, why: 'Lớp đá dày cản luồng khí lạnh; phải xả đá, và trước khi xả thì vắc xin phải có chỗ trú.' },
      { id: 'b', text: 'Kiểm tra nguồn điện và vặn núm sang mức lạnh hơn, đo lại mỗi 15 phút', ok: true, why: 'Với nhiệt độ trên +8 °C thì kiểm tra nguồn rồi chỉnh sang lạnh hơn, đo lại đến khi ổn định.' },
      { id: 'c', text: 'Giảm số lần mở cửa tủ và không xếp quá đầy, chừa khoảng trống cho khí lưu thông', ok: true, why: 'Xếp quá đầy chặn đường khí lạnh. Nên chừa khoảng một nửa thể tích trống.' },
      { id: 'd', text: 'Để thêm chai nước mát vào giữa các hộp vắc xin cho mát nhanh', ok: false, why: 'Chai nước là vật đệm nhiệt đặt ở kệ cửa, không nhồi vào chỗ vắc xin — càng chặn khí lưu thông.' },
      { id: 'e', text: 'Cất thêm nước uống và đá cho nhân viên vào tủ vắc xin cho tiện', ok: false, why: 'Không bao giờ để thức ăn, đồ uống trong tủ vắc xin.' },
    ],
    source: 'WHO IIP Module 2 — nhiệt độ quá cao, xả đá và sắp xếp trong tủ',
  },
];

/* Bốn mốc đọc VVM.
 * ⚠️ WHO chỉ định nghĩa HAI mốc: điểm bắt đầu và điểm loại bỏ; màu đổi liên tục
 * nên việc chia "4 giai đoạn" là quy ước của tài liệu tập huấn cho dễ dạy.
 * Quy tắc quyết định thì chính xác: ô vuông còn nhạt hơn vòng tròn thì dùng
 * được, bằng hoặc sẫm hơn thì loại bỏ. */
export const VVM_STAGES = [
  {
    id: 'vvm-1',
    stage: 1,
    inner: 0.08,
    label: 'Ô vuông nhạt hơn vòng tròn rõ rệt',
    use: true,
    verdict: 'Dùng được',
    why: 'Mới ở gần điểm bắt đầu, lượng nhiệt tích luỹ còn thấp. Dùng được nếu còn hạn dùng.',
  },
  {
    id: 'vvm-2',
    stage: 2,
    inner: 0.38,
    label: 'Ô vuông đã sẫm lại nhưng vẫn nhạt hơn vòng tròn',
    use: true,
    verdict: 'Dùng được, ưu tiên dùng trước',
    why: 'Chưa tới điểm loại bỏ nên vẫn dùng được, nhưng nên đưa ra dùng trước những lọ còn nhạt hơn.',
  },
  {
    id: 'vvm-3',
    stage: 3,
    inner: 0.72,
    label: 'Ô vuông cùng màu với vòng tròn',
    use: false,
    verdict: 'KHÔNG dùng — đã tới điểm loại bỏ',
    why: 'Khi ô vuông bằng màu vòng tròn là vắc xin đã đạt điểm loại bỏ, phải bỏ dù còn hạn dùng in trên nhãn.',
  },
  {
    id: 'vvm-4',
    stage: 4,
    inner: 0.95,
    label: 'Ô vuông sẫm hơn vòng tròn',
    use: false,
    verdict: 'KHÔNG dùng — đã vượt điểm loại bỏ',
    why: 'Đã vượt quá điểm loại bỏ, chắc chắn không được dùng.',
  },
];

/* Ca thử nghiệm lắc (shake test).
 * Chuẩn bị lọ đối chứng: cùng loại, cùng lô, cùng hãng; làm đông ít nhất 10 giờ
 * ở −10 °C rồi để tan hoàn toàn, đánh dấu rõ để không tiêm nhầm. Lắc mạnh hai
 * lọ 10–15 giây rồi đặt cạnh nhau, soi sáng, quan sát tối đa 30 phút. */
export const SHAKE_CASES = [
  {
    id: 'shake-1',
    vaccine: 'DPT–VGB–Hib',
    adsorbed: true,
    frozenSolid: false,
    scene: 'Chỉ thị đông băng đã chuyển trạng thái. Lọ nghi ngờ lắng cặn CHẬM hơn hẳn lọ đối chứng đã làm đông.',
    settle: { suspect: 'cham', control: 'nhanh' },
    answerId: 'dung',
    options: [
      { id: 'dung', text: 'Chưa bị đông băng — dùng được', why: 'Lắng chậm hơn rõ rệt so với lọ đối chứng nghĩa là tá chất nhôm chưa bị vón, vắc xin còn dùng được.' },
      { id: 'bo', text: 'Đã hỏng — bỏ', why: 'Chưa đúng. Lắng chậm hơn là dấu hiệu TỐT.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc cho loại này', why: 'Không đúng — đây là vắc xin hấp phụ nhôm, chính là loại dùng được thử nghiệm lắc.' },
    ],
  },
  {
    id: 'shake-2',
    vaccine: 'Viêm gan B',
    adsorbed: true,
    frozenSolid: false,
    scene: 'Nhật ký tủ ghi nhiệt độ xuống −1 °C qua đêm. Lọ nghi ngờ lắng nhanh ngang lọ đối chứng, có cặn lợn cợn như vảy.',
    settle: { suspect: 'nhanh', control: 'nhanh' },
    answerId: 'bo',
    options: [
      { id: 'dung', text: 'Chưa bị đông băng — dùng được', why: 'Không đúng. Tốc độ lắng tương đương lọ đối chứng là dấu hiệu đã bị đông băng.' },
      { id: 'bo', text: 'Nhiều khả năng đã bị đông băng — bỏ và báo cáo', why: 'Lắng ngang hoặc nhanh hơn lọ đối chứng thì coi như vắc xin đã hỏng. Kết quả thử nghiệm phải được báo lên tuyến trên hoặc đơn vị cung ứng để quyết định cuối cùng.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc cho loại này', why: 'Không đúng — viêm gan B là vắc xin hấp phụ nhôm.' },
    ],
  },
  {
    id: 'shake-3',
    vaccine: 'Sởi (đông khô)',
    adsorbed: false,
    frozenSolid: false,
    scene: 'Nghi ngờ lô sởi đông khô đã bị đông băng sau sự cố điều nhiệt.',
    settle: null,
    answerId: 'khong-ap-dung',
    options: [
      { id: 'dung', text: 'Lắc rồi so với lọ đối chứng, lắng chậm thì dùng', why: 'Không đúng. Thử nghiệm lắc dựa trên hiện tượng vón tá chất nhôm — vắc xin đông khô không có cơ chế này.' },
      { id: 'bo', text: 'Bỏ toàn bộ lô vì nghi bị đông', why: 'Quá tay. Vắc xin đông khô được mặc định là không hỏng vì đông băng, trừ khi tờ hướng dẫn sử dụng nói khác.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc — đây là vắc xin đông khô', why: 'Đúng. Thử nghiệm lắc chỉ dùng cho vắc xin dung dịch có tá chất nhôm. Với vắc xin đông khô thì cần đọc VVM và tờ hướng dẫn sử dụng.' },
    ],
  },
  {
    id: 'shake-4',
    vaccine: 'Uốn ván hấp phụ',
    adsorbed: true,
    frozenSolid: true,
    scene: 'Một lọ uốn ván lấy ra còn đông cứng thành đá, lắc không nghe tiếng dịch.',
    settle: null,
    answerId: 'bo',
    options: [
      { id: 'dung', text: 'Để tan rồi lắc thử, lắng chậm thì dùng', why: 'Không cần và không nên. Lọ đã đông cứng hoàn toàn thì bỏ luôn.' },
      { id: 'bo', text: 'Bỏ ngay, không cần làm thử nghiệm lắc', why: 'Đúng. Lọ đông cứng hoàn toàn, hoặc lọ có cặn trắng bám thành thuỷ tinh không tan khi lắc, đều phải bỏ mà không cần thử.' },
      { id: 'khong-ap-dung', text: 'Không áp dụng thử nghiệm lắc cho loại này', why: 'Loại vắc xin thì áp dụng được, nhưng ở đây không cần thử vì lọ đã đông cứng — cứ bỏ.' },
    ],
  },
];

/* Mảng gộp để seed vào DB: một collection `pharm-day-chuyen-lanh` chứa cả bốn
 * nhóm nội dung, phân biệt bằng trường `kind`. Trang đọc collection này rồi tách
 * theo `kind` — nhờ vậy sửa nội dung trên admin là đổi được toàn bộ ca trực. */
export const COLD_CHAIN_CONTENT = [
  ...VACCINE_LOTS.map((x) => ({ ...x, kind: 'lot' })),
  ...COLD_INCIDENTS.map((x) => ({ ...x, kind: 'incident' })),
  ...VVM_STAGES.map((x) => ({ ...x, kind: 'vvm' })),
  ...SHAKE_CASES.map((x) => ({ ...x, kind: 'shake' })),
];

/* Hậu quả của quyết định sai — hiện ở phần tổng kết. */
export const CONSEQUENCES = {
  usedSpoiled:
    'Tiêm một liều vắc xin đã hỏng thì người được tiêm không có miễn dịch bảo vệ nhưng lại tưởng mình đã được bảo vệ. Lỗi này không gây triệu chứng gì ngay, nên chỉ lộ ra khi dịch bùng phát — hoặc không bao giờ lộ ra. Vắc xin hấp phụ nhôm bị đông băng còn làm tăng phản ứng tại chỗ.',
  discardedGood:
    'Bỏ vắc xin còn dùng được làm lãng phí ngân sách và có thể gây thiếu vắc xin cho buổi tiêm — cũng là một sai sót, chỉ là ít nguy hiểm hơn.',
};
