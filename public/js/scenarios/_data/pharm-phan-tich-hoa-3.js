// Bốn loài thêm để phòng Phân tích hoa khớp với Vườn dược liệu: Bạc hà, Gừng, Diếp cá, Cam thảo bắc.
// pharm-phan-tich-hoa.js gộp vào danh sách chung; quy ước các trường xem ở đầu tệp đó.
// Mục nào không có nguồn nói rõ thì bỏ khoá đó khỏi `dap` (phiếu không hỏi) và ghi ở `luuY`.

const GT = (tr) => `Giáo trình Lý thuyết Thực vật dược, Trường Cao đẳng Y tế Hà Nội, tr. ${tr}`;
const FOT = 'Flora of Taiwan (tai2.ntu.edu.tw)', WD = 'Watson & Dallwitz, The Families of Flowering Plants';
const b = (ten, mo = '') => ({ ten, mo });
const NL = 'lớp Ngọc lan', LH = 'lớp Hành', CUONG = b('Cuống quả'), VO_HAT = b('Vỏ hạt', 'Lớp bọc ngoài cùng của hạt, do vỏ noãn biến đổi thành.');
const LA_MAM = b('Lá mầm', 'Hai lá mầm dày, chứa chất dự trữ nuôi cây mầm.');

export const FLOWER_SPECIMENS_3 = [
  {
    id: 'bac-ha', ten: 'Bạc hà', la: 'Mentha arvensis L.', ho: 'Lamiaceae', hoVi: 'họ Bạc hà', lop: NL, he: 'phân lớp Bạc hà, bộ Bạc hà (Lamiales)', mua: 'Hoa tím nhạt, dài 5–6 mm',
    boPhanDung: 'Phần trên mặt đất (Herba Menthae)',
    canh: { id: 'bac-ha:canh', kieu: 'Xim co ở nách lá', so: 'vong', mo: 'Hoa nhỏ mọc dày thành từng vòng quanh thân, ở nách mỗi đôi lá, các vòng cách xa nhau. Vòng dưới nở trước, vòng gần ngọn còn nụ. Thân vuông, lá mọc đối chéo chữ thập.' },
    canhQua: { id: 'bac-ha:canh-qua', kieu: 'Các vòng đài khô ở nách lá', mo: 'Tràng rụng, đài còn lại ngả nâu, trong mỗi đài có tới 4 hạch nhỏ. Vòng dưới già trước.' },
    bo: {
      dai: b('Đài hoa', 'Hình chuông dài 3–3,5 mm, 5 răng nhọn gần đều, ngắn hơn ống. Mặt ngoài có lông và giọt tinh dầu.'),
      canh: b('Tràng hoa', 'Dài 5–6 mm, chỉ thấy 4 thuỳ gần đều. Thuỳ trên rộng nhất vì do 2 cánh dính liền.'),
      nhi: b('Nhị', '4 nhị rời nhau, gần bằng nhau, đính trên ống tràng và thường thò ra ngoài.'),
      nhuy: b('Bộ nhụy', '2 lá noãn, vách giả chia bầu thành 4 ô, mỗi ô 1 noãn. Vòi đính ở gốc bầu, núm chẻ hai.'),
      dia: b('Đĩa mật', 'Vòng nhỏ dưới chân bầu.'),
    },
    dap: { doiXung: ['khong-deu', 'deu'], gioi: 'luong', K: ['(5)'], C: ['(4)', '(5)'], A: ['4'], G: ['(2)'], bau: 'tren', o: ['4', '2'], dinhNoan: 'day' },
    tkh: 'lop', epi: true,
    so: { bract: true, K: { n: 5, start: 0, dinh: true, kieu: 'van-manh' }, C: { n: 4, start: 0, dinh: true, kieu: 'lop' }, A: { at: [[45, 0], [135, 0], [225, 0], [315, 0]], tren: true }, G: { start: 0 } },
    cat: { n: 2, kieu: 'day', gia: true, noan: 1 },
    dauHieu: ['Thân vuông, lá mọc đối, vò có mùi thơm', 'Tràng 4 thuỳ gần đều, 4 nhị gần bằng nhau', 'Bầu 4 ô do vách giả, vòi đính ở gốc bầu'],
    luuY: ['Hoa thức chung của họ là ↑ K(5) C(5) A4 G(2). Giáo trình ghi: đôi khi 2 thuỳ môi trên dính liền làm tràng chỉ còn 4 thuỳ, đúng như bạc hà. Phiếu nhận cả C(4) và C(5).', 'Tràng gần như đều nên phiếu nhận cả ↑ và *.', 'So với ích mẫu cùng họ: tràng ích mẫu chia hai môi rõ, nhị hai dài hai ngắn.', 'Màu bao phấn, độ lõm của thuỳ trên và tiền khai hoa: chưa xác minh riêng cho loài này.'],
    nguon: [GT('101–103'), 'Flora of New Zealand, Mentha arvensis', `${FOT}, chi Mentha`],
  },
  {
    id: 'gung', ten: 'Gừng', la: 'Zingiber officinale Roscoe', ho: 'Zingiberaceae', hoVi: 'họ Gừng', lop: LH, he: 'phân lớp Thài lài, bộ Gừng (Zingiberales)', mua: 'Hoa lục vàng, cánh môi tím đốm kem',
    boPhanDung: 'Thân rễ (Rhizoma Zingiberis)',
    canh: { id: 'gung:canh', kieu: 'Bông trên cán riêng mọc từ thân rễ', so: 'bong-can', mo: 'Bông hình trứng dài 4–5 cm, đứng trên cán không mang lá, tách khỏi thân có lá. Lá bắc lợp lên nhau, mỗi lúc chỉ một hai hoa nhô ra. Lá xếp hai dãy.' },
    canhQua: { id: 'gung:canh-qua', kieu: 'Bông mang quả trên cán riêng', mo: 'Lá bắc còn lại ôm các quả nang đỏ. Gừng trồng rất hiếm khi ra hoa và hầu như không thấy quả, nên cành này dựng để minh hoạ.' },
    bo: {
      dai: b('Đài hoa', '3 lá đài dính thành ống mỏng dài khoảng 1 cm, xẻ một bên.'),
      canh: b('Tràng hoa', 'Ống dài 2–2,5 cm, 3 thuỳ lục vàng. Thuỳ lưng hình mác, dài khoảng 18 mm, rộng hơn hai thuỳ bên.'),
      'canh-moi': b('Cánh môi', 'Do nhị lép biến thành, không phải cánh hoa. Màu tím có đốm kem, 3 thuỳ: thuỳ giữa dài khoảng 12 mm, hai thuỳ bên nhỏ.'),
      nhi: b('Nhị hữu thụ', 'Chỉ 1 nhị, bao phấn khoảng 9 mm ôm lấy vòi nhụy. Trung đới kéo dài thành mỏ cong tím sẫm, dài khoảng 7 mm.'),
      nhuy: b('Bộ nhụy', '3 lá noãn dính nhau, bầu dưới 3 ô. Vòi rất mảnh, luồn giữa hai ô phấn.'),
      'tuyen-mat': b('Tuyến mật', 'Hai tuyến nhỏ trên đỉnh bầu, sát gốc vòi.'),
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', K: ['(3)'], C: ['(3)'], A: ['1'], G: ['(3)'], bau: 'duoi', o: ['3'], dinhNoan: 'trung-tru' },
    tkh: 'lop', epi: true,
    so: { bract: true, K: { n: 3, start: 60, dinh: true, kieu: 'lop' }, C: { n: 3, start: 0, dinh: true, kieu: 'lop' }, A: { at: [[0, 0]], moi: true }, G: { start: 60 } },
    cat: { n: 3, kieu: 'trung-tru', noan: 2, start: 60 },
    dauHieu: ['Hoa mẫu 3, không đều', 'Chỉ 1 nhị hữu thụ, có cánh môi', 'Bông trên cán riêng, thân rễ thơm cay'],
    luuY: ['So với riềng cùng họ: riềng ra hoa ở ngọn thân có lá, gừng ra hoa trên cán riêng từ thân rễ.', 'Hai thuỳ bên của cánh môi là nhị lép bên dính vào môi.', 'Tiền khai hoa, hình tuyến mật: lấy theo đặc điểm chung của họ, chưa kiểm riêng cho gừng.'],
    nguon: [GT('110–111'), `${FOT}, Zingiber officinale`, 'NParks Flora & Fauna Web, Zingiber officinale', WD],
  },
  {
    id: 'diep-ca', ten: 'Diếp cá', la: 'Houttuynia cordata Thunb.', ho: 'Saururaceae', hoVi: 'họ Lá giấp', lop: NL, he: 'phân lớp Ngọc lan, bộ Hồ tiêu (Piperales)', mua: 'Bông vàng dài 1,5–2,5 cm trên 4 lá bắc trắng',
    boPhanDung: 'Lá',
    canh: { id: 'diep-ca:canh', kieu: 'Bông có 4 lá bắc trắng ở gốc', so: 'bong-bac', mo: 'Cả “bông hoa” là một cụm hoa: 4 lá bắc trắng xoè như cánh hoa, giữa là bông hình trụ kín hoa nhỏ màu vàng. Bông mọc ở ngọn, đối diện với lá. Lá hình tim mọc so le, mặt dưới thường tím.' },
    canhQua: { id: 'diep-ca:canh-qua', kieu: 'Bông mang quả nang nhỏ', mo: 'Lá bắc héo nâu và gập xuống. Mỗi hoa thành một quả nang 2–3 mm, trên đỉnh còn 3 vòi.' },
    bo: {
      'la-bac': b('Lá bắc của hoa', 'Rất nhỏ, hình sợi, nằm dưới từng hoa. Khác với 4 lá bắc trắng lớn ở gốc cả bông.'),
      nhi: b('Nhị', '3 nhị, dài hơn bầu, chỉ nhị dính vào gốc bầu.'),
      nhuy: b('Bộ nhụy', '3 lá noãn dính nhau thành bầu 1 ô, 3 vòi ngắn xoè ra.'),
      cuong: b('Đế hoa', 'Chỗ hoa đính trên trục bông.'),
    },
    vong: { B: 'Lá bắc' },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['0'], C: ['0'], A: ['3'], G: ['(3)'], bau: 'tren', o: ['1'], dinhNoan: 'ben' },
    so: { bract: true, A: { n: 3, start: 60 }, G: { start: 0 } },
    cat: { n: 3, kieu: 'ben', tuong: true, noan: 2, start: 0 },
    dauHieu: ['Hoa trần: không đài, không tràng', '4 lá bắc trắng ở gốc bông, trông như cánh hoa', 'Bầu 1 ô, 3 vòi rời', 'Lá hình tim, vò có mùi tanh'],
    luuY: ['Hoa nhỏ khoảng 2–3 mm, mô hình phóng to để gắp được. Cỡ từng phần của hoa là minh hoạ.', 'Đôi khi gặp hoa có 4 nhị và 4 giá noãn.', 'Họ này được giáo trình nhắc trong bảng phân loại (tr. 91–92), không có hoa thức in sẵn. Hoa thức ở đây lập theo mô tả của Flora of Taiwan.'],
    nguon: [GT('91–92'), `${FOT}, chi Houttuynia`, 'naturelib.net, Houttuynia cordata', WD],
  },
  {
    id: 'cam-thao', ten: 'Cam thảo bắc', la: 'Glycyrrhiza uralensis Fisch.', ho: 'Fabaceae', hoVi: 'họ Đậu', lop: NL, he: 'phân lớp Hoa hồng, bộ Đậu (Fabales), phân họ Đậu (Faboideae)', mua: 'Hoa tím nhạt hình bướm, xếp thành chùm dày',
    boPhanDung: 'Rễ (Radix Glycyrrhizae)',
    canh: { id: 'cam-thao:canh', kieu: 'Chùm ở nách lá', so: 'chum', mo: 'Chùm dày, ngắn hơn lá, hoa nở từ gốc chùm lên ngọn. Lá kép lông chim lẻ, 2–8 đôi lá chét, mọc so le.' },
    canhQua: { id: 'cam-thao:canh-qua', kieu: 'Chùm quả ở nách lá', mo: 'Quả đậu cong hình liềm, phủ dày lông tuyến cứng, chụm lại ở đầu cuống chùm. Chùm dưới chín nâu trước, chùm trên còn xanh.' },
    bo: {
      dai: b('Đài hoa', '5 lá đài dính nhau thành ống, 5 răng, có lông tuyến.'),
      'canh-co': b('Cánh cờ', '1 cánh lớn nhất, nằm phía sau, khi nụ thì bọc ngoài cùng.'),
      'canh-ben': b('Cánh bên', '2 cánh hai bên, hẹp.'),
      'canh-thia': b('Cánh thìa (lườn)', '2 cánh trước ôm lấy nhị và nhụy.'),
      'nhi-bo': b('Bó 9 nhị', '9 chỉ nhị dính thành máng, hở ở phía sau.'),
      'nhi-roi': b('Nhị rời', 'Nhị thứ 10 nằm phía sau, che khe hở của bó 9 nhị.'),
      nhuy: b('Bộ nhụy', '1 lá noãn, bầu 1 ô, có lông tuyến.'),
      cuong: b('Cuống hoa', 'Rất ngắn, nên chùm trông dày.'),
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', K: ['(5)'], C: ['5', '1+2+(2)'], A: ['(9)+1'], G: ['1'], bau: 'tren', o: ['1'], dinhNoan: 'mep' },
    tkh: 'co',
    so: { bract: true, K: { n: 5, start: 36, dinh: true, kieu: 'van-manh' }, C: { co: true }, A: { bo9: true }, G: { start: 0 } },
    cat: { n: 1, kieu: 'mep', noan: 2 },
    dauHieu: ['Tràng hình bướm: 1 cờ, 2 bên, 2 thìa', 'Nhị hai bó (9)+1', 'Lá kép lông chim lẻ', 'Rễ vỏ nâu đỏ, ruột vàng, vị ngọt'],
    luuY: ['Hoa thức và hoa đồ giống đậu ván trắng vì cùng phân họ Đậu. Phân biệt bằng lá kép, quả và rễ.', 'Cỡ hoa là minh hoạ, chưa xác minh.'],
    nguon: [GT('97–99'), 'Trung thảo dược 2013 (bảng so sánh các loài Glycyrrhiza)', 'Useful Temperate Plants, Glycyrrhiza uralensis'],
  },
];

export const FLOWER_FRUITS_3 = {
  'bac-ha': {
    ten: 'Bốn quả hạch nhỏ', mo: 'Mỗi hoa cho tới 4 quả rất nhỏ, thuôn, vân mạng mịn, nằm trong đài còn lại.', hat: 'Vỏ hạt mỏng nằm sát vỏ quả.',
    dap: { loai: ['hach-nho'], vo: ['kho'], mo: ['khong'], soHat: ['1'], laMam: ['2'] },
    bo: { 'hach-nho': b('Quả hạch nhỏ', 'Bầu 2 lá noãn chia thành 4 thuỳ, mỗi thuỳ một quả.'), hat: b('Hạt', 'Mỗi quả nhỏ chứa 1 hạt.'), dai: b('Đài còn lại', 'Hình chuông 5 răng, giữ các quả bên trong.'), cuong: CUONG, 'vo-qua': b('Vỏ quả', 'Nâu, vân mạng mịn.'), 'vo-hat': VO_HAT, 'la-mam': LA_MAM, 'choi-re': b('Rễ mầm', 'Hướng xuống gốc quả.') },
    luuY: ['Cỡ quả trong mô hình là minh hoạ, chưa xác minh.', 'Phần phụ của hạt và nội nhũ không có nguồn nói rõ cho loài này, nên phiếu không hỏi.'], nguon: [GT('71–76, 101–103'), 'Flora of New Zealand, Mentha arvensis', `${FOT}, chi Mentha`],
  },
  gung: {
    ten: 'Quả nang', mo: 'Đỏ, vỏ mỏng, nứt giữa lưng mỗi ô thành 3 mảnh.', hat: 'Đen hoặc nâu sẫm, nằm trong áo hạt trắng hình túi, mép rách.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], phu: ['ao-hat'], noiNhu: ['co'], laMam: ['1'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', '3 mảnh, mỏng.'), vach: b('Vách và trục giữa', 'Chia quả thành 3 ô, đính noãn trung trụ.'), 'ao-hat': b('Áo hạt', 'Túi trắng ôm hạt, mép rách không đều.'), hat: b('Hạt', 'Màu đen, bóng.'), dai: b('Ống đài còn lại', 'Nằm trên đỉnh quả, cho biết bầu dưới.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Đen hoặc nâu sẫm.'), 'ngoai-nhu': b('Ngoại nhũ', 'Mô dự trữ nằm ngoài nội nhũ. Đặc trưng của họ Gừng.'), 'noi-nhu': b('Nội nhũ', 'Lớp mỏng bao quanh phôi.'), phoi: b('Cây mầm (phôi)', 'Hình que, 1 lá mầm.') },
    luuY: ['Gừng trồng rất hiếm khi ra hoa, nên hầu như không gặp quả.', 'Cỡ quả, số hạt và cấu tạo trong của hạt dựng theo mô tả cấp chi, cấp họ; chưa xác minh riêng cho loài.'], nguon: [GT('71–76, 110–111'), `${FOT}, chi Zingiber`, 'NParks Flora & Fauna Web, Zingiber officinale', WD],
  },
  'diep-ca': {
    ten: 'Quả nang', mo: 'Rất nhỏ, 2–3 mm, còn 3 vòi trên đỉnh, nứt ở đỉnh giữa các vòi.', hat: 'Rất nhỏ, nâu nhạt, khá nhiều.',
    dap: { loai: ['nang'], vo: ['kho'], mo: ['co'], soHat: ['nhieu'], noiNhu: ['co'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Nứt từ đỉnh, giữa các vòi.'), voi: b('Vòi còn lại', '3 vòi cong ra, không rụng.'), 'gia-noan': b('Giá noãn', '3 dải chạy dọc vách, mang hạt: đính noãn bên.'), hat: b('Hạt', 'Bám vào giá noãn trên vách quả.'), cuong: CUONG, 'vo-hat': VO_HAT, 'ngoai-nhu': b('Ngoại nhũ', 'Chiếm gần hết lòng hạt, nhiều tinh bột.'), 'noi-nhu': b('Nội nhũ', 'Rất ít, nằm quanh phôi.'), phoi: b('Cây mầm (phôi)', 'Rất nhỏ, ở một đầu hạt.') },
    luuY: ['Nguồn ở cấp họ ghi nội nhũ ít, ngoại nhũ nhiều; Flora of Taiwan lại ghi nội nhũ nhiều. Mô hình theo nguồn cấp họ.', 'Cỡ hạt là minh hoạ, chưa xác minh. Phần phụ của hạt không có nguồn nói rõ nên phiếu không hỏi.'], nguon: [GT('71–76'), `${FOT}, chi Houttuynia`, 'naturelib.net, Houttuynia cordata', WD],
  },
  'cam-thao': {
    ten: 'Quả loại đậu', mo: 'Cong hình liềm, dài 3,1–4,6 cm, vỏ nhăn, phủ dày lông tuyến. Lông rụng còn lại chân cứng như gai.', hat: 'Lục nâu sẫm, 2,3–4,6 mm.',
    dap: { loai: ['dau'], vo: ['kho'], noiNhu: ['khong'], laMam: ['2'] },
    bo: { 'manh-vo': b('Mảnh vỏ quả', 'Quả do 1 lá noãn tạo thành, có đường lưng và đường bụng.'), hat: b('Hạt', 'Đính một hàng trên đường bụng.'), 'cuong-hat': b('Cuống hạt', 'Nối hạt với đường bụng của quả.'), 'mo-qua': b('Mỏ quả', 'Phần vòi nhụy còn lại.'), cuong: CUONG, 'vo-hat': b('Vỏ hạt', 'Lục nâu sẫm, nhẵn.'), 'la-mam': LA_MAM, 'choi-re': b('Chồi mầm và rễ mầm', 'Rễ mầm gập lại, nằm sát rốn hạt.') },
    luuY: ['Số hạt trong mô hình là minh hoạ. Cách mở của quả và phần phụ của hạt chưa có nguồn nói rõ, nên phiếu không hỏi.'], nguon: [GT('71–76, 97–99'), 'Trung thảo dược 2013 (bảng so sánh các loài Glycyrrhiza)'],
  },
};
