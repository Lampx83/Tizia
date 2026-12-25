// Phần QUẢ và HẠT của 15 loài trong phòng "Phân tích hoa"; pharm-phan-tich-hoa.js gộp vào từng mẫu (trường `qua`).
//
// ⚠️ NGUỒN. Tên loại quả, phần phụ của hạt, nội nhũ từng họ: Giáo trình Lý thuyết Thực vật dược, Trường Cao đẳng
// Y tế Hà Nội (GT, tr. 71–76 và bài 6). Kích thước, số hạt: mô tả loài hoặc chi trong Flora of China (FOC). Họ mà GT không nói tới nội nhũ:
// Watson & Dallwitz (WD) ở cấp họ. Nguồn khác ghi ở `nguon`. Mục nào nguồn không nói rõ thì KHÔNG hỏi trong phiếu
// (bỏ khoá đó khỏi `dap`) và ghi ở `luuY`.
//
//   dap  mảng: phần tử đầu là đáp án chính, sau là cách ghi chấp nhận
//        loai · vo kho|nac · mo co|khong · soHat 1|vai|nhieu · phu khong|mong|ao-hat|canh · noiNhu co|khong · laMam 1|2
//   bo   khớp `part` trong web-next/public/sim3d/qua-hat.js

const GT = 'Giáo trình Lý thuyết Thực vật dược, Trường Cao đẳng Y tế Hà Nội, tr. 71–76', FOC = 'Flora of China', WD = 'Watson & Dallwitz, The Families of Flowering Plants';
const b = (ten, mo) => ({ ten, mo });
const VO_HAT = b('Vỏ hạt', 'Lớp bọc ngoài cùng của hạt, do vỏ noãn biến đổi thành.');
const NOI_NHU = b('Nội nhũ', 'Chất dự trữ nuôi cây mầm khi hạt nảy mầm.');
const LA_MAM = b('Lá mầm', 'Hai lá mầm dày, chứa chất dự trữ thay cho nội nhũ.');
const CHOI_RE = b('Chồi mầm và rễ mầm', 'Phần nhỏ nằm kẹp giữa hai lá mầm, sẽ mọc thành cây con.');
const CUONG = b('Cuống quả', 'Do cuống hoa lớn lên.');

export const FLOWER_FRUITS = {
  'dam-but': {
    ten: 'Quả nang', mo: 'Hình trứng, dài khoảng 2,5 cm, nhẵn, đầu có mỏ. Khi khô nứt thành 5 mảnh.', hat: 'Hình thận, có phôi cong nằm trong nội nhũ.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], noiNhu: ['co'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Mỗi ô nứt ở giữa lưng nên quả tách thành 5 mảnh.'), vach: b('Vách và trục giữa', '5 vách chia quả thành 5 ô, hạt đính vào góc trong của ô (đính noãn trung trụ).'), hat: b('Hạt', 'Xếp trong từng ô.'), dai: b('Đài còn lại', 'Đài và đài phụ không rụng, ôm gốc quả.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Có lông.'), 'noi-nhu': NOI_NHU, phoi: b('Cây mầm (phôi)', 'Cong, hai lá mầm gập lại.') },
    luuY: ['Dâm bụt trồng làm cảnh ít khi thấy quả.', 'Flora of China không tả hạt của riêng loài này. Hạt ở đây dựng theo mô tả cấp chi (hình thận, có lông hoặc có mụn), số hạt mỗi ô là minh hoạ.'], nguon: [GT, `${FOC}, Malvaceae`, WD],
  },
  'dua-can': {
    ten: 'Hai quả đại', mo: 'Mỗi hoa cho 2 quả hình trụ dài 2–3,8 cm, rộng khoảng 3 mm, chín thì nứt theo đường mép lá noãn.', hat: 'Đen, thuôn, vỏ nhăn, không có mào lông.',
    dap: { loai: ['dai', 'tu'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], phu: ['khong'], noiNhu: ['co'], laMam: ['2'] },
    bo: { 'qua-dai': b('Quả đại', 'Mỗi quả do một lá noãn rời tạo thành. Quả bên này còn kín, quả bên kia đã nứt.'), hat: b('Hạt', 'Nhiều hạt nhỏ xếp dọc mép lá noãn.'), dai: b('Đài còn lại', '5 lá đài hẹp ở gốc quả.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Đen, nhăn; có rốn hạt ở mặt bên.'), 'noi-nhu': b('Nội nhũ', 'Lớp mỏng, ít.'), phoi: b('Cây mầm (phôi)', 'Thẳng, hai lá mầm dẹt, ngắn hơn rễ mầm.') },
    luuY: ['Hai lá noãn rời nên mỗi lá noãn cho một quả đại riêng; gọi là quả tụ gồm hai đại cũng được tính đúng.', 'Nhiều cây cùng họ có hạt mang mào lông, dừa cạn thì không.'], nguon: [GT, `${FOC}, Apocynaceae`, 'Plaizier 1981 (hạt Catharanthus)', WD],
  },
  'ca-doc-duoc': {
    ten: 'Quả nang', mo: 'Gần hình cầu, rủ xuống, đường kính khoảng 3 cm, mặt ngoài có u gai, nứt không đều thành 4 mảnh. Mẫu này còn xanh.', gia: { ten: 'Quả chín', mo: 'Vỏ khô màu rơm, nứt không đều, để lộ hạt nâu chen kín quanh giá noãn.' }, hat: 'Nâu nhạt, hình thận dẹt, khoảng 3 mm.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], noiNhu: ['co'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Mang gai ngắn, gốc phình, dài ngắn không đều. Khi chín vỏ khô, mặt trong trắng.'), vach: b('Vách và giá noãn', '2 lá noãn, có vách giả nên cắt ngang thấy 4 ngăn. Giá noãn phồng to mang hạt.'), hat: b('Hạt', 'Rất nhiều, chen kín các ngăn.'), dai: b('Gốc đài còn lại', 'Phần dưới của ống đài không rụng, tạo thành vành ở gốc quả.'), cuong: b('Cuống quả', 'Cong xuống nên quả rủ.'), 'vo-hat': b('Vỏ hạt', 'Nâu nhạt, sần.'), 'noi-nhu': NOI_NHU, phoi: b('Cây mầm (phôi)', 'Hình que, cong theo dáng hạt.') },
    luuY: ['Toàn cây độc, nhất là hạt.', 'Loài Datura stramonium có quả đứng thẳng, nứt đều 4 mảnh và hạt đen.'], nguon: [GT, `${FOC}, Solanaceae`, WD],
  },
  'dau-van-trang': {
    ten: 'Quả loại đậu', mo: 'Dẹt, hơi cong hình liềm, 5–7 × 1,4–1,8 cm, đầu có mỏ. Nứt theo hai đường, thành 2 mảnh.', hat: 'Thuôn, hơi dẹt; mồng trắng chạy dọc rốn hạt.', dung: 'Hạt (Bạch biển đậu)',
    dap: { loai: ['dau'], vo: ['kho'], mo: ['co'], soHat: ['vai'], phu: ['mong', 'ao-hat'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Một lá noãn nứt theo cả đường lưng và đường bụng nên được 2 mảnh.'), hat: b('Hạt', '3–5 hạt, đính trên đường bụng.'), 'ao-hat': b('Mồng', 'Phần phụ sùi lên thành dải trắng dọc rốn hạt. Dấu hiệu nhận ra Bạch biển đậu.'), 'mo-qua': b('Mỏ quả', 'Phần vòi nhụy còn lại.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Trắng ngà, nhẵn. Giống khác có hạt tím hoặc đen.'), 'la-mam': LA_MAM, 'choi-re': b('Chồi mầm và rễ mầm', 'Rễ mầm gập lại, nằm sát rốn hạt.') },
    luuY: ['Flora of China gọi dải trắng là áo hạt (aril); tài liệu dược liệu thường gọi là mồng.'], nguon: [GT, `${FOC}, Fabaceae`, WD],
  },
  'cai-canh': {
    ten: 'Quả loại cải', mo: 'Dài 3–5 cm, rộng 3–4 mm. Chín thì mở theo bốn kẽ nứt dọc hai bên, còn lại khung mang hạt dính với cuống.', hat: 'Hình cầu, 1–1,7 mm, nâu, vỏ có vân mạng.', dung: 'Hạt (Giới tử)',
    dap: { loai: ['cai'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], phu: ['khong'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', '2 mảnh, có gân giữa rõ, bong từ dưới lên.'), 'vach-gia': b('Khung và vách giả', 'Màng mỏng ngăn quả thành 2 ô. Còn lại trên cây sau khi hai mảnh vỏ rụng.'), hat: b('Hạt', 'Mỗi ô 6–15 hạt.'), 'mo-qua': b('Mỏ quả', 'Đoạn hình nón dài 5–10 mm, không có hạt.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Nâu, có vân mạng rất nhỏ.'), 'la-mam': b('Lá mầm', 'Hai lá mầm gập đôi theo chiều dọc, lá ngoài ôm lá trong.'), 'choi-re': b('Rễ mầm', 'Nằm trong lòng hai lá mầm gập.') },
    luuY: ['Theo giáo trình, nội nhũ bị phôi hấp thu hết trong lúc hạt lớn lên.'], nguon: [GT, `${FOC}, Brassicaceae`, WD],
  },
  'ich-mau': {
    ten: 'Bốn quả hạch nhỏ', mo: 'Mỗi hoa cho 4 quả nhỏ dài khoảng 2,5 mm, nâu, có 3 cạnh, nằm trong đài còn lại.', hat: 'Vỏ hạt mỏng nằm sát vỏ quả.', dung: 'Quả (Sung uý tử)',
    dap: { loai: ['hach-nho'], vo: ['kho'], mo: ['khong'], soHat: ['1'], phu: ['khong'], laMam: ['2'] },
    bo: { 'hach-nho': b('Quả hạch nhỏ', 'Gốc hình nêm, đầu cụt, 3 cạnh. Bầu 2 lá noãn chia thành 4 thuỳ, mỗi thuỳ một quả.'), hat: b('Hạt', 'Mỗi quả nhỏ chứa 1 hạt.'), dai: b('Đài còn lại', '5 răng nhọn như gai, giữ 4 quả bên trong.'), cuong: CUONG, 'vo-qua': b('Vỏ quả', 'Nâu, cứng.'), 'vo-hat': VO_HAT, 'la-mam': LA_MAM, 'choi-re': b('Rễ mầm', 'Hướng xuống gốc quả.') },
    luuY: ['Nhiều tài liệu gọi là quả bế tư. Phiếu chấp nhận một tên chung.', 'Nội nhũ: các nguồn ghi khác nhau (có rất ít hoặc không có), nên phiếu không hỏi.'], nguon: [GT, `${FOC}, Lamiaceae`, WD],
  },
  'bach-hop': {
    ten: 'Quả nang', mo: 'Dài 4,5–6 cm, rộng khoảng 3,5 cm, nứt giữa lưng mỗi ô thành 3 mảnh.', hat: 'Dẹt, có cánh hẹp quanh mép, xếp chồng như xếp đồng xu.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], phu: ['canh'], noiNhu: ['co'], laMam: ['1'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', '3 mảnh, mỗi mảnh mang một vách ở giữa.'), vach: b('Vách và trục giữa', 'Chia quả thành 3 ô.'), hat: b('Hạt', 'Mỗi ô có hai chồng hạt.'), cuong: CUONG, 'canh-hat': b('Cánh hạt', 'Viền mỏng quanh hạt, giúp hạt bay theo gió.'), 'vo-hat': VO_HAT, 'noi-nhu': b('Nội nhũ', 'Chiếm gần hết lòng hạt, chứa dầu.'), phoi: b('Cây mầm (phôi)', 'Hình que nhỏ, 1 lá mầm.') },
    luuY: ['Số hạt trong mô hình là minh hoạ; Flora of China chỉ ghi nhiều.'], nguon: [GT, `${FOC}, Liliaceae`, WD],
  },
  rieng: {
    ten: 'Quả nang', mo: 'Hình cầu, đỏ, đường kính khoảng 1 cm, không nứt hoặc nứt không đều, còn ống đài khô ở đỉnh.', hat: 'Có góc cạnh, bọc trong áo hạt trắng.',
    dap: { loai: ['nang'], phu: ['ao-hat'], noiNhu: ['co'], laMam: ['1'] },
    bo: { 'vo-qua': b('Vỏ quả', 'Đỏ. Quả không nứt hoặc nứt không đều.'), vach: b('Vách và trục giữa', 'Chia quả thành 3 ô, đính noãn trung trụ.'), 'ao-hat': b('Áo hạt', 'Lớp mềm màu trắng bọc quanh hạt.'), hat: b('Hạt', 'Có góc do chen nhau trong ô.'), dai: b('Ống đài còn lại', 'Nằm trên đỉnh quả, cho biết bầu dưới.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Sẫm màu, cứng.'), 'ngoai-nhu': b('Ngoại nhũ', 'Mô dự trữ nhiều tinh bột, nằm ngoài nội nhũ. Đặc trưng của họ Gừng.'), 'noi-nhu': b('Nội nhũ', 'Lớp mỏng bao quanh phôi.'), phoi: b('Cây mầm (phôi)', 'Hình que thẳng, 1 lá mầm.') },
    luuY: ['Vỏ quả khô hay nạc, số hạt mỗi ô: Flora of China chỉ tả ở cấp chi và để cả hai khả năng, nên phiếu không hỏi.', 'Cấu tạo trong của hạt dựng theo mô tả cấp họ.'], nguon: [GT, `${FOC}, Zingiberaceae`, WD, 'Chinese Medicine 2014, 9:10 (vi phẫu hạt Alpinia)'],
  },
  'cuc-hoa-vang': {
    ten: 'Quả đóng', mo: 'Rất nhỏ, dài 1,5–1,8 mm, có gờ dọc mờ, không có mào lông.', hat: 'Một hạt, vỏ hạt mỏng, rời khỏi vỏ quả.',
    dap: { loai: ['be'], vo: ['kho'], mo: ['khong'], soHat: ['1'], phu: ['khong'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'vo-qua': b('Vỏ quả', 'Khô, có 5–8 gờ mờ, không dính vào hạt.'), hat: b('Hạt', 'Một hạt, đính ở đáy.'), dia: b('Vết đính tràng', 'Vành nhỏ ở đỉnh. Chi Cúc không có mào lông.'), 'vo-hat': b('Vỏ hạt', 'Rất mỏng.'), 'la-mam': LA_MAM, 'choi-re': b('Rễ mầm', 'Hướng xuống gốc quả.') },
    luuY: ['Quả đóng còn gọi là quả bế.', 'Nhiều cây họ Cúc có mào lông trên quả, chi này thì không.'], nguon: [GT, `${FOC}, Asteraceae`, WD],
  },
  'tieu-hoi': {
    ten: 'Quả đóng đôi', mo: 'Dài 4–6 mm (có khi tới 10), rộng 1,5–2,2 mm. Chín thì tách thành 2 phần quả treo trên một trục chẻ đôi.', hat: 'Mỗi phần quả 1 hạt, vỏ hạt sát vỏ quả.', dung: 'Quả (Tiểu hồi)',
    dap: { loai: ['be-doi'], vo: ['kho'], mo: ['khong'], soHat: ['2'], noiNhu: ['co'], laMam: ['2'] },
    bo: { 'phan-qua': b('Phần quả', 'Lưng có 5 sống dọc, mặt trong phẳng.'), 'ong-dau': b('Ống tiết tinh dầu', 'Mỗi rãnh giữa hai sống có 1 ống, mặt trong có 2 ống: mỗi phần quả 6 ống. Cắt ngang thấy các chấm nâu.'), 'noi-nhu': b('Nội nhũ', 'Chiếm gần hết lòng quả, chứa dầu béo.'), phoi: b('Cây mầm (phôi)', 'Rất nhỏ, nằm gần đỉnh; 2 lá mầm.'), 'chan-voi': b('Chân vòi', 'Hai u nhỏ mang hai vòi nhụy ngắn còn lại ở đỉnh.'), 'truc-qua': b('Trục quả', 'Sợi chẻ đôi tới gốc, giữ hai phần quả.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Lớp mỏng dính sát vỏ quả, vẽ dày hơn thật.') },
    luuY: ['Còn gọi là quả bế đôi. Tách thành 2 phần quả nhưng từng phần không nứt nên hạt vẫn nằm kín bên trong.'], nguon: [GT, `${FOC}, Apiaceae`, WD],
  },
  sen: {
    ten: 'Quả tụ', mo: 'Mỗi lá noãn rời cho một quả bế vỏ cứng, dài 1–2 cm, nằm trong một ổ của gương sen. Mẫu này là gương tươi, quả còn xanh.', gia: { ten: 'Gương già', mo: 'Miệng ổ mở rộng, quả tím xám nằm lỏng trong ổ. Có ổ quả bị lép, có ổ đã rụng quả.' }, hat: 'Hai lá mầm dày màu trắng ôm tâm sen xanh.', dung: 'Hạt (Liên nhục), tâm sen (Liên tâm), gương sen (Liên phòng)',
    dap: { loai: ['tu', 'be'], vo: ['kho'], mo: ['khong'], soHat: ['1'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { de: b('Gương sen', 'Đế hoa lớn lên, xốp, mặt trên phẳng rộng 5–10 cm, mép lượn sóng. Không phải là quả.'), 'qua-be': b('Quả bế', 'Lúc non xanh, đỉnh có chấm nâu là vết núm nhụy. Chín thì vỏ sẫm màu và rất cứng. Dân gian vẫn gọi là hạt sen.'), hat: b('Hạt', 'Mỗi quả 1 hạt.'), 'qua-lep': b('Quả lép', 'Lá noãn không phát triển thành quả chắc, còn nhỏ, không có hạt.'), 'tam-sen': b('Tâm sen', 'Chồi mầm xanh với các lá non gập xuống, vị đắng.'), cuong: CUONG, 'vo-qua': b('Vỏ quả', 'Dày và cứng.'), 'vo-hat': b('Vỏ hạt', 'Màng mỏng màu nâu đỏ.'), 'la-mam': b('Lá mầm', 'Hai lá dày, nhiều tinh bột. Phần ăn được.') },
    luuY: ['Cả gương sen là một quả tụ, sinh ra từ một hoa có nhiều lá noãn rời; mỗi quả nhỏ là một quả bế (quả đóng). Phiếu chấp nhận cả hai cách gọi; số hạt tính cho một quả nhỏ.', 'Flora of China in cỡ quả là 1,0–2,0 × 7–15 cm, có vẻ nhầm đơn vị ở số sau; mô hình dựng dài 1,7 cm, rộng 1,2 cm.', 'Nội nhũ có rất ít lúc đầu; hạt chín dự trữ trong lá mầm.'], nguon: [GT, `${FOC}, Nelumbonaceae`, WD],
  },
  'muop-dang': {
    ten: 'Quả loại bí', mo: 'Hình thoi, dài 10–20 cm, mặt sần sùi. Chín màu cam, nứt từ ngọn thành 3 mảnh.', hat: 'Dẹt, mép có khía, bọc trong áo hạt đỏ.', dung: 'Quả (Khổ qua), hạt',
    dap: { loai: ['bi'], vo: ['nac'], mo: ['co'], soHat: ['nhieu'], phu: ['ao-hat'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Có gờ và u dọc quả. Khi chín 3 mảnh cong ra từ ngọn.'), 'ao-hat': b('Áo hạt', 'Đỏ, mềm, bọc kín hạt.'), hat: b('Hạt', 'Dẹt, màu nâu nhạt.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Cứng, có vân nổi, mép khía.'), 'la-mam': LA_MAM, 'choi-re': CHOI_RE },
    luuY: ['Quả xanh thường dùng làm rau có ruột trắng; áo hạt chỉ đỏ khi chín.', 'Cỡ hạt mỗi nguồn một khác: Kew ghi dài 8–11 mm, Flora of China ghi 15–20 × 10–15 (in đơn vị là cm, có vẻ nhầm từ mm). Mô hình theo số lớn.', 'Số hạt trong mô hình là minh hoạ.'], nguon: [GT, `${FOC}, Cucurbitaceae`, 'Kew, Plants of the World Online', 'Flora Malesiana', WD],
  },
  buoi: {
    ten: 'Quả loại cam', mo: 'Đường kính trên 10 cm. Vỏ ngoài nhiều túi tinh dầu, vỏ giữa trắng xốp, trong là các múi chứa tép.', hat: 'To, có gờ dọc rõ, một phôi; lá mầm trắng sữa.', dung: 'Vỏ quả, hạt',
    dap: { loai: ['cam'], vo: ['nac'], mo: ['khong'], soHat: ['nhieu'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'vo-ngoai': b('Vỏ quả ngoài', 'Lớp mỏng xanh vàng, chấm nhỏ là túi tinh dầu.'), 'cui-trang': b('Vỏ quả giữa (cùi)', 'Trắng, xốp, dày.'), mui: b('Múi (vỏ quả trong)', 'Mỗi múi là một ô của bầu. Màng múi mang các lông mọng nước gọi là tép.'), hat: b('Hạt', 'Đính ở góc trong của múi.'), loi: b('Lõi', 'Trục giữa, nơi hạt đính (đính noãn trung trụ).'), cuong: CUONG, 'vo-hat': b('Vỏ hạt ngoài', 'Trắng ngà, có gờ dọc.'), 'vo-hat-trong': b('Vỏ hạt trong', 'Màng mỏng màu nâu.'), 'la-mam': b('Lá mầm', 'Hai lá màu trắng sữa.'), 'choi-re': CHOI_RE },
    luuY: ['Số múi 10–15, có khi tới 19; số hạt từ không có tới khoảng 200 tuỳ giống. Mô hình vẽ 14 múi.', 'Nội nhũ: theo giáo trình, hạt họ Cam không có nội nhũ.'], nguon: [GT, `${FOC}, Rutaceae`, WD],
  },
  dao: {
    ten: 'Quả hạch một hạt', mo: 'Gần hình cầu, 5–7 cm, phủ lông tơ, có rãnh dọc rõ. Vỏ quả trong hoá đá thành hạch.', hat: 'Một hạt hình trứng dẹt, vỏ nâu có vân dọc, vị đắng.', dung: 'Nhân hạt (Đào nhân)',
    dap: { loai: ['hach'], vo: ['nac'], mo: ['khong'], soHat: ['1'], phu: ['khong'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'vo-ngoai': b('Vỏ quả ngoài', 'Mỏng, phủ lông tơ.'), thit: b('Vỏ quả giữa (thịt)', 'Mọng nước, trắng, vàng hoặc đỏ. Phần ăn được.'), hach: b('Hạch (vỏ quả trong)', 'Hoá đá, mặt có rãnh và hố. Đây là vỏ quả, không phải vỏ hạt.'), hat: b('Hạt (Đào nhân)', 'Nằm trong hạch.'), cuong: b('Cuống quả', 'Rất ngắn, nằm trong hõm.'), 'vo-hat': b('Vỏ hạt', 'Mỏng, nâu đỏ, có vân dọc.'), 'la-mam': b('Lá mầm', 'Hai lá dày, nhiều dầu.'), 'choi-re': CHOI_RE },
    luuY: ['Bầu có 2 noãn nhưng thường chỉ 1 thành hạt.', 'Nhân hạt có amygdalin, ăn sống nhiều có thể ngộ độc.'], nguon: [GT, `${FOC}, Rosaceae`, WD],
  },
  'lay-on': {
    ten: 'Quả nang', mo: 'Hình bầu dục hoặc trứng ngược, 3 ô, chín thì nứt thành 3 mảnh.', hat: 'Dẹt, có cánh mỏng bao quanh.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], phu: ['canh'], noiNhu: ['co'], laMam: ['1'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', '3 mảnh, mỗi mảnh mang một vách ở giữa.'), vach: b('Vách và trục giữa', 'Chia quả thành 3 ô.'), hat: b('Hạt', 'Nhiều hạt dẹt xếp chồng trong mỗi ô.'), cuong: b('Trục cụm hoa', 'Đoạn trục mang quả; hoa và quả không có cuống riêng.'), 'canh-hat': b('Cánh hạt', 'Màng mỏng quanh hạt, giúp hạt bay theo gió.'), 'vo-hat': VO_HAT, 'noi-nhu': NOI_NHU, phoi: b('Cây mầm (phôi)', 'Hình que nhỏ, 1 lá mầm.') },
    luuY: ['Kích thước quả, hạt và số hạt trong mô hình là minh hoạ, chưa có số đo từ nguồn.', 'Lay ơn cắt cành thường không kịp kết quả.'], nguon: [GT, 'iPlant 植物智, Gladiolus × gandavensis (quả, hạt)', WD],
  },
};
