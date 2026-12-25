// DATA seed source — 24 mẫu hoa cho phòng "Phân tích hoa" (/phan-tich-hoa).
// Collection DB: pharm-phan-tich-hoa
//
// ⚠️ NGUỒN. CHUẨN là Giáo trình Lý thuyết Thực vật dược, Trường Cao đẳng Y tế Hà Nội (GT):
// hoa thức họ, ký hiệu (bảng 4.1), hoa đồ (mục 1.4.2), tên cụm hoa, loại quả, phần phụ của hạt,
// lớp – phân lớp – bộ (bài 6). Nguồn khác ghi lệch thì theo GT, cách ghi kia để ở phần tử sau
// của `dap` (vẫn tính đúng) và nói rõ ở `luuY`.
// Điều GT không nói tới loài: kích thước, số lượng lấy từ Flora of China (FOC); chi tiết cấp họ
// lấy từ Watson & Dallwitz (WD); dâm bụt thêm Flora of North America. GT không có hoa thức cho
// họ Bông, Trúc đào, Cải, Loa kèn, La dơn, Bí ở bài 6 (Xạ can, họ La dơn, có ở hình 4.4).
//
// Quy ước:
//   mau      bốn mục Cành mang hoa, Hoa, Quả, Hạt; mỗi mục một mô hình ở web-next/public/sim3d (sinh ở cuối tệp)
//   bo       mã bộ phận (khớp `part` trong mô hình) → { ten, mo }
//   dap      đáp án phiếu phân tích; mảng: phần tử ĐẦU là đáp án chính, sau là cách ghi chấp nhận
//   so       hoa đồ: góc theo độ, 0 = phía trục (trên), chạy theo chiều kim đồng hồ
//   cat      mặt cắt ngang bầu
//   qua      quả và hạt (pharm-phan-tich-hoa-qua.js); mô hình '<id>:qua' và '<id>:hat' ở sim3d/qua-hat.js
//   Hoa thức: K đài · C tràng · P bao hoa · A bộ nhị · G bộ nhụy · ( ) dính liền · ∞ trên 10

import { FLOWER_FRUITS } from './pharm-phan-tich-hoa-qua.js';
import { FLOWER_SPECIMENS_2, FLOWER_FRUITS_2 } from './pharm-phan-tich-hoa-2.js'; // 9 loài thêm theo bài 6 của giáo trình

const GT = (tr) => `Giáo trình Lý thuyết Thực vật dược, Trường Cao đẳng Y tế Hà Nội, tr. ${tr}`;
const FOC = 'Flora of China';
const WD = 'Watson & Dallwitz, The Families of Flowering Plants';

export const FLOWER_SPECIMENS = [
  {
    id: 'dam-but', ten: 'Dâm bụt', la: 'Hibiscus rosa-sinensis L.', ho: 'Malvaceae', hoVi: 'họ Bông', lop: 'lớp Ngọc lan', he: 'phân lớp Sổ, bộ Bông (Malvales)', mua: 'Hoa đỏ, rộng khoảng 10 cm',
    boPhanDung: 'Hoa, lá, vỏ rễ (kinh nghiệm dân gian)',
    canh: { id: 'dam-but:canh', kieu: 'Hoa đơn độc ở nách lá', so: 'don-nach', mo: 'Mỗi nách lá gần ngọn cành mang một hoa, thường rủ xuống. Lá mọc cách.' },
    bo: {
      'dai-phu': { ten: 'Đài phụ', mo: '6–7 mảnh hẹp, dính nhau ở gốc, nằm ngoài đài chính.' },
      dai: { ten: 'Đài hoa', mo: 'Dài 2–3 cm, 5 lá đài dính nhau thành hình chuông, phủ lông.' },
      canh: { ten: 'Cánh hoa', mo: '5 cánh rời nhau, nhưng gốc dính vào chân ống nhị. Tiền khai hoa vặn: mép này đè mép kia theo một chiều.' },
      nhi: { ten: 'Bộ nhị một bó', mo: 'Chỉ nhị dính thành một ống bao quanh vòi nhụy, dài 6,5–11,5 cm; bao phấn mọc ở nửa trên.' },
      nhuy: { ten: 'Bộ nhụy', mo: '5 lá noãn dính nhau. Vòi chui trong ống nhị rồi chia 5 nhánh, mỗi nhánh một núm hình đầu.' },
      cuong: { ten: 'Cuống hoa', mo: 'Phần nối hoa với cành.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['(5)'], C: ['5', '(5)'], A: ['(∞)'], G: ['(5)'], bau: 'tren', o: ['5'], dinhNoan: 'trung-tru' },
    tkh: 'van', phu: { E: '6–7' },
    so: { bract: true, E: { n: 7, start: 12 }, K: { n: 5, start: 0, dinh: true, kieu: 'van-manh' }, C: { n: 5, start: 36, kieu: 'van' }, A: { n: 20, vong: 2, dinh: true, motO: true }, G: { start: 0 } },
    cat: { n: 5, kieu: 'trung-tru', noan: 2 },
    dauHieu: ['Có đài phụ', 'Nhị nhiều, chỉ nhị dính thành một ống', 'Bầu trên 5 ô, đính noãn trung trụ'],
    luuY: ['Bảng 4.2 của giáo trình viết C(5) vì các cánh dính nhau ở chân ống nhị. Phiếu chấp nhận cả C5 và C(5).', 'Số mảnh đài phụ: FOC ghi 6–7, có nguồn ghi 6–9.', 'Hoa trồng làm cảnh hay có dạng cánh kép (nhị biến thành cánh), không dùng để viết hoa thức.'],
    nguon: [GT('65, 69–70, 96'), `${FOC}, Malvaceae`, 'Flora of North America, Hibiscus rosa-sinensis', WD],
  },
  {
    id: 'dua-can', ten: 'Dừa cạn', la: 'Catharanthus roseus (L.) G.Don', ho: 'Apocynaceae', hoVi: 'họ Trúc đào', lop: 'lớp Ngọc lan', he: 'phân lớp Bạc hà, bộ Cà phê (Rubiales)', mua: 'Hoa hồng, mắt hoa sẫm, rộng 3–4 cm',
    boPhanDung: 'Lá, phần trên mặt đất (nguyên liệu chiết vinblastin, vincristin)',
    canh: { id: 'dua-can:canh', kieu: 'Hoa đơn độc hoặc xim 2–3 hoa', so: 'xim', mo: 'Hoa ở ngọn và ở nách lá. Lá mọc đối chéo chữ thập.' },
    bo: {
      dai: { ten: 'Lá đài', mo: '5 lá đài hẹp, dài 2–6 mm, chia gần tới gốc.' },
      canh: { ten: 'Tràng hoa hình đinh', mo: '5 cánh dính thành ống dài 2,5–3 cm, họng thắt và có lông; thuỳ dài 1,2–2 cm, vặn. Nhị dính ở mặt trong ống tràng.' },
      nhi: { ten: 'Nhị', mo: '5 nhị rời nhau, mỗi nhị đính riêng ở chỗ ống tràng phình ra, không thò ra ngoài, xếp xen kẽ thuỳ tràng.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn: hai bầu rời nhau, vòi chung một sợi, núm nhụy phình to.' },
      dia: { ten: 'Đĩa mật', mo: '2 vảy hẹp, xếp xen kẽ với 2 bầu.' },
      cuong: { ten: 'Cuống hoa', mo: 'Rất ngắn, hoa mọc ở kẽ lá.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['5', '(5)'], C: ['(5)'], A: ['5'], G: ['2', '(2)'], bau: 'tren', o: ['1', '2'], dinhNoan: 'mep' },
    tkh: 'van', epi: true,
    so: { bract: true, K: { n: 5, start: 0, kieu: 'lop' }, C: { n: 5, start: 36, dinh: true, kieu: 'van' }, A: { n: 5, start: 0, tren: true }, D: [90, 270], G: { start: 0 } },
    cat: { n: 2, kieu: 'mep', roi: true, noan: 2 },
    dauHieu: ['Nhựa mủ trắng (thấy khi bẻ thân, lá)', 'Tràng hình đinh, tiền khai hoa vặn', 'Hai bầu rời, vòi chung'],
    luuY: ['Hai bầu rời nên có tài liệu viết G2, có tài liệu viết G(2) vì vòi dính. Phiếu chấp nhận cả hai.', 'Số ô: mỗi bầu 1 ô.'],
    nguon: [GT('100'), `${FOC}, Apocynaceae`, WD],
  },
  {
    id: 'ca-doc-duoc', ten: 'Cà độc dược', la: 'Datura metel L.', ho: 'Solanaceae', hoVi: 'họ Cà', lop: 'lớp Ngọc lan', he: 'phân lớp Bạc hà, bộ Cà (Solanales)', mua: 'Hoa trắng hình phễu, dài 14–20 cm',
    boPhanDung: 'Lá, hoa, hạt (cây độc, chứa atropin, scopolamin, hyoscyamin)',
    canh: { id: 'ca-doc-duoc:canh', kieu: 'Hoa đơn độc ở chạc cành', so: 'chac', mo: 'Hoa đứng thẳng, nằm giữa chỗ cành chia đôi hoặc ở nách lá.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: 'Hình ống dài 4–9 cm, 5 lá đài dính nhau, miệng 5 răng.' },
      canh: { ten: 'Tràng hoa hình phễu', mo: 'Dài 14–20 cm, miệng rộng 6–10 cm, xếp nếp, 5 thuỳ có mũi nhọn.' },
      nhi: { ten: 'Nhị', mo: '5 nhị rời nhau, đính trên ống tràng, không thò ra ngoài; bao phấn dài 1–1,2 cm.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn dính nhau, bầu có gai mềm, đặt lệch so với mặt phẳng trước sau của hoa; vòi dài, núm hai mảnh.' },
      cuong: { ten: 'Cuống hoa', mo: 'Ngắn, thường ánh tím.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['(5)'], C: ['(5)'], A: ['5'], G: ['(2)'], bau: 'tren', o: ['4', '2'], dinhNoan: 'trung-tru' },
    tkh: 'van', epi: true,
    so: { bract: false, K: { n: 5, start: 0, dinh: true, kieu: 'van-manh' }, C: { n: 5, start: 36, dinh: true, kieu: 'van' }, A: { n: 5, start: 0, tren: true }, G: { start: 45 } },
    cat: { n: 2, kieu: 'trung-tru', gia: true, noan: 5, xien: 45 },
    dauHieu: ['Đài và tràng đều dính, tràng xếp nếp', '5 nhị dính trên ống tràng', '2 lá noãn đặt xiên so với mặt phẳng giữa'],
    luuY: ['Bầu gốc 2 ô, vách giả chia thành 4 ô. Phiếu chấp nhận cả hai cách ghi.'],
    nguon: [GT('100, 102'), `${FOC}, Solanaceae`, WD],
  },
  {
    id: 'dau-van-trang', ten: 'Đậu ván trắng', la: 'Lablab purpureus (L.) Sweet', ho: 'Fabaceae', hoVi: 'họ Đậu', lop: 'lớp Ngọc lan', he: 'phân lớp Hoa hồng, bộ Đậu (Fabales), phân họ Đậu (Faboideae)', mua: 'Hoa trắng hình bướm, cỡ 1,5 cm',
    boPhanDung: 'Hạt (Bạch biển đậu)',
    canh: { id: 'dau-van-trang:canh', kieu: 'Chùm ở nách lá', so: 'chum-mau', mo: 'Trục chùm có các mấu phồng, mỗi mấu mang 2–5 hoa. Hoa nở từ gốc chùm lên ngọn, nên gốc chùm đã có quả dẹt cong hình liềm.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: 'Dài khoảng 6 mm; 2 răng trên dính hẳn vào nhau, 3 răng dưới gần đều.' },
      'canh-co': { ten: 'Cánh cờ', mo: '1 cánh lớn nhất, nằm phía sau, khi nụ thì bọc ngoài cùng.' },
      'canh-ben': { ten: 'Cánh bên', mo: '2 cánh hai bên, dài khoảng 10 mm.' },
      'canh-thia': { ten: 'Cánh thìa (lườn)', mo: '2 cánh trước dính nhau ở mép dưới thành hình thuyền, ôm lấy nhị và nhụy, đầu cong vuông góc.' },
      'nhi-bo': { ten: 'Bó 9 nhị', mo: '9 chỉ nhị dính thành máng, hở ở phía sau.' },
      'nhi-roi': { ten: 'Nhị rời', mo: 'Nhị thứ 10 nằm phía sau, che khe hở của bó 9 nhị.' },
      nhuy: { ten: 'Bộ nhụy', mo: '1 lá noãn, bầu dẹt, vòi cong, phía trong vòi có lông.' },
      cuong: { ten: 'Cuống hoa', mo: 'Ngắn, hoa xếp thành chùm.' },
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', K: ['(5)'], C: ['5', '1+2+(2)'], A: ['(9)+1'], G: ['1'], bau: 'tren', o: ['1'], dinhNoan: 'mep' },
    tkh: 'co',
    so: { bract: true, K: { n: 5, start: 36, dinh: true, kieu: 'van-manh' }, C: { co: true }, A: { bo9: true }, G: { start: 0 } },
    cat: { n: 1, kieu: 'mep', noan: 2 },
    dauHieu: ['Tràng hình bướm: 1 cờ, 2 bên, 2 thìa', 'Nhị hai bó (9)+1', '1 lá noãn, sau thành quả đậu'],
    luuY: ['Giáo trình viết C5 cho phân họ Đậu. Viết rõ từng loại cánh 1+2+(2) vẫn được tính đúng.', 'Tiền khai hoa cờ: cánh cờ phủ ngoài hai cánh bên, cánh bên phủ ngoài cánh thìa.'],
    nguon: [GT('97–99'), `${FOC}, Fabaceae`, WD],
  },
  {
    id: 'cai-canh', ten: 'Cải canh', la: 'Brassica juncea (L.) Czern.', ho: 'Brassicaceae', hoVi: 'họ Cải', lop: 'lớp Ngọc lan', mua: 'Hoa vàng, 4 cánh chữ thập, rộng khoảng 1,5 cm',
    boPhanDung: 'Hạt (Giới tử)',
    canh: { id: 'cai-canh:canh', kieu: 'Chùm ở ngọn, không có lá bắc', so: 'chum-ngan', mo: 'Hoa nở từ dưới lên: quả non ở dưới, hoa nở ở giữa, nụ ở đỉnh. Trục dài ra khi kết quả.' },
    bo: {
      'dai-giua': { ten: 'Lá đài vòng ngoài', mo: '2 lá đài phía trước và phía sau, dài 4–6 mm, toả ra.' },
      'dai-ben': { ten: 'Lá đài vòng trong', mo: '2 lá đài ở hai bên.' },
      canh: { ten: 'Cánh hoa', mo: '4 cánh rời xếp chữ thập, dài 8–11 mm, gốc thắt thành móng.' },
      'nhi-dai': { ten: 'Nhị dài', mo: '4 nhị vòng trong, dài hơn.' },
      'nhi-ngan': { ten: 'Nhị ngắn', mo: '2 nhị ngoài, ở hai bên, ngắn hơn. Bốn dài hai ngắn gọi là bộ nhị bốn trội.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn dính nhau, bầu hình trụ, có vách giả ở giữa.' },
      'tuyen-mat': { ten: 'Tuyến mật', mo: '4 tuyến nhỏ màu lục ở gốc nhị.' },
      cuong: { ten: 'Cuống hoa', mo: 'Hoa xếp thành chùm ở ngọn, không có lá bắc.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['2+2', '4'], C: ['4'], A: ['2+4'], G: ['(2)'], bau: 'tren', o: ['2', '1'], dinhNoan: 'ben' },
    tkh: 'lop',
    so: { bract: false, K: { at: [[0, 1], [180, 1], [90, 0], [270, 0]] }, C: { n: 4, start: 45, kieu: 'lop' }, A: { at: [[90, 1], [270, 1], [28, 0], [152, 0], [208, 0], [332, 0]] }, G: { start: 90 } },
    cat: { n: 2, kieu: 'ben', gia: true, noan: 1 },
    dauHieu: ['4 cánh xếp chữ thập', '6 nhị: 4 dài, 2 ngắn', 'Bầu có vách giả, đính noãn bên'],
    luuY: ['Bầu gốc 1 ô, vách giả chia làm 2. Phiếu chấp nhận cả hai cách ghi.'],
    nguon: [GT('73, 76'), `${FOC}, Brassicaceae`, WD],
  },
  {
    id: 'ich-mau', ten: 'Ích mẫu', la: 'Leonurus japonicus Houtt.', ho: 'Lamiaceae', hoVi: 'họ Bạc hà', lop: 'lớp Ngọc lan', he: 'phân lớp Bạc hà, bộ Bạc hà (Lamiales)', mua: 'Hoa hồng tím hai môi, dài 1–1,2 cm',
    boPhanDung: 'Phần trên mặt đất; quả (Sung uý tử)',
    canh: { id: 'ich-mau:canh', kieu: 'Xim co ở nách lá', so: 'vong', mo: 'Các nhánh rất ngắn nên hoa mọc sát nhau. Lá mọc đối nên trông như hoa mọc vòng quanh thân. Càng gần ngọn các vòng càng sít nhau. Thân vuông; lá dưới xẻ 3 thuỳ sâu, lá phần mang hoa hẹp như dải.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: 'Hình ống chuông dài 6–8 mm, 5 răng nhọn như gai.' },
      canh: { ten: 'Tràng hoa hai môi', mo: 'Dài 1–1,2 cm. Môi trên (2 cánh) thẳng, lõm, có lông; môi dưới (3 cánh) có thuỳ giữa hình tim ngược.' },
      nhi: { ten: 'Nhị', mo: '4 nhị rời nhau, đính trên ống tràng, hai dài hai ngắn; đôi phía trước dài hơn.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn, vách giả chia bầu thành 4 ô, mỗi ô 1 noãn. Vòi đính ở gốc bầu, giữa các thuỳ; núm chẻ hai.' },
      dia: { ten: 'Đĩa mật', mo: 'Vòng nhỏ dưới chân bầu.' },
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', K: ['(5)'], C: ['(5)', '(2+3)'], A: ['4', '2+2'], G: ['(2)'], bau: 'tren', o: ['4', '2'], dinhNoan: 'day' },
    tkh: 'lop', epi: true,
    so: { bract: true, K: { n: 5, start: 0, dinh: true, kieu: 'van-manh' }, C: { n: 5, start: 36, dinh: true, kieu: 'lop', moi: true }, A: { at: [[72, 0], [288, 0], [144, 1], [216, 1]], tren: true, lep: [0] }, G: { start: 0 } },
    cat: { n: 2, kieu: 'day', gia: true, noan: 1 },
    dauHieu: ['Thân vuông, lá mọc đối', 'Tràng hai môi, 4 nhị hai dài hai ngắn', 'Bầu 4 ô do vách giả, vòi đính ở gốc bầu'],
    luuY: ['Mỗi ô có 1 noãn đính gốc; về sau trong đài còn lại có 4 quả hạch nhỏ.'],
    nguon: [GT('101–103'), `${FOC}, Lamiaceae`, WD],
  },
  {
    id: 'bach-hop', ten: 'Bách hợp', la: 'Lilium brownii F.E.Br. ex Miellez', ho: 'Liliaceae', hoVi: 'họ Loa kèn', lop: 'lớp Hành', he: 'phân lớp Hành, bộ Loa kèn (Liliales)', mua: 'Hoa trắng hình phễu, dài 13–18 cm',
    boPhanDung: 'Vảy thân hành',
    canh: { id: 'bach-hop:canh', kieu: 'Đơn độc hoặc vài hoa gần như tán', so: 'tan', mo: 'Các cuống hoa toả ra gần cùng một chỗ ở ngọn thân. Lá mọc rải rác quanh thân.' },
    bo: {
      'bao-ngoai': { ten: 'Phiến bao hoa vòng ngoài', mo: '3 phiến dài 13–18 cm, rộng 2–4,3 cm, mặt ngoài phớt tía, đầu cong ra.' },
      'bao-trong': { ten: 'Phiến bao hoa vòng trong', mo: '3 phiến rộng hơn, 3,4–5 cm, gốc có tuyến mật.' },
      'nhi-ngoai': { ten: 'Nhị vòng ngoài', mo: '3 nhị đối diện với 3 phiến ngoài. Chỉ nhị dài 10–13 cm, bao phấn đính lưng, lắc lư được.' },
      'nhi-trong': { ten: 'Nhị vòng trong', mo: '3 nhị đối diện với 3 phiến trong.' },
      nhuy: { ten: 'Bộ nhụy', mo: '3 lá noãn dính nhau, bầu hình trụ; vòi dài 8,5–11 cm, núm 3 thuỳ.' },
      cuong: { ten: 'Cuống hoa', mo: 'Hoa đơn độc hoặc vài hoa ở ngọn.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', P: ['3+3'], A: ['3+3'], G: ['(3)'], bau: 'tren', o: ['3'], dinhNoan: 'trung-tru' },
    tkh: 'lop',
    so: { bract: true, P: [{ n: 3, start: 60 }, { n: 3, start: 0 }], A: { at: [[60, 1], [180, 1], [300, 1], [0, 0], [120, 0], [240, 0]] }, G: { start: 60 } },
    cat: { n: 3, kieu: 'trung-tru', noan: 2, start: 60 },
    dauHieu: ['Hoa mẫu 3, đài và tràng giống nhau nên gọi chung là bao hoa', '6 nhị xếp hai vòng', 'Bầu trên 3 ô'],
    luuY: ['Hoa mẫu 3 có 5 vòng: 2 vòng bao hoa, 2 vòng nhị, 1 vòng nhụy.'],
    nguon: [GT('76, 107'), `${FOC}, Liliaceae`, WD],
  },
  {
    id: 'rieng', ten: 'Riềng', la: 'Alpinia officinarum Hance', ho: 'Zingiberaceae', hoVi: 'họ Gừng', lop: 'lớp Hành', he: 'phân lớp Thài lài, bộ Gừng (Zingiberales)', mua: 'Hoa trắng, cánh môi sọc đỏ, cỡ 3 cm',
    boPhanDung: 'Thân rễ (Cao lương khương)',
    canh: { id: 'rieng:canh', kieu: 'Chùm ở ngọn', so: 'chum', mo: 'Chùm đứng thẳng, cuống hoa rất ngắn, nở từ dưới lên. Lá xếp hai dãy.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: '3 lá đài dính thành ống ngắn, có lông, miệng 3 răng.' },
      canh: { ten: 'Tràng hoa', mo: 'Ống tràng ngắn, 3 thuỳ dài khoảng 1,5 cm, thuỳ giữa hình mũ.' },
      'canh-moi': { ten: 'Cánh môi', mo: 'Do nhị lép biến thành, không phải cánh hoa. Dài khoảng 2 cm, trắng có sọc đỏ.' },
      'nhi-lep': { ten: 'Nhị lép bên', mo: 'Rất nhỏ hoặc không có, dính ở gốc cánh môi.' },
      nhi: { ten: 'Nhị hữu thụ', mo: 'Chỉ có 1 nhị sinh sản, nằm phía sau; bao phấn khoảng 6 mm, hai ô phấn kẹp lấy vòi nhụy.' },
      nhuy: { ten: 'Bộ nhụy', mo: '3 lá noãn dính nhau, bầu dưới có lông; vòi mảnh, luồn giữa hai ô phấn.' },
      'tuyen-mat': { ten: 'Tuyến mật', mo: 'Hai tuyến nhỏ trên đỉnh bầu.' },
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', K: ['(3)'], C: ['(3)'], A: ['1'], G: ['(3)'], bau: 'duoi', o: ['3'], dinhNoan: 'trung-tru' },
    tkh: 'lop', epi: true,
    so: { bract: true, K: { n: 3, start: 60, dinh: true, kieu: 'lop' }, C: { n: 3, start: 0, dinh: true, kieu: 'lop' }, A: { at: [[0, 0]], lepBen: [68, 292], moi: true }, G: { start: 60 } },
    cat: { n: 3, kieu: 'trung-tru', noan: 2, start: 60 },
    dauHieu: ['Hoa mẫu 3, không đều', 'Chỉ 1 nhị hữu thụ, có cánh môi', 'Bầu dưới; cây có tinh dầu thơm'],
    luuY: ['FOC in chiều dài đài là 8–10 cm, nhiều khả năng nhầm đơn vị vì cả hoa chỉ khoảng 3 cm; mô hình dựng đài khoảng 1 cm.', 'Hai tuyến mật trên đỉnh bầu là đặc điểm chung của họ Gừng, chưa kiểm riêng cho loài này.'],
    nguon: [GT('110–111'), `${FOC}, Zingiberaceae`, WD],
  },
  {
    id: 'cuc-hoa-vang', ten: 'Cúc hoa vàng', la: 'Chrysanthemum indicum L.', ho: 'Asteraceae', hoVi: 'họ Cúc', lop: 'lớp Ngọc lan', he: 'phân lớp Cúc, bộ Cúc (Asterales)', mua: 'Cụm hoa đầu màu vàng, rộng 3–4 cm',
    boPhanDung: 'Cụm hoa (Flos Chrysanthemi indici)',
    canh: { id: 'cuc-hoa-vang:canh', kieu: 'Ngù đầu', so: 'ngu', mo: 'Mỗi “bông” là một cụm hoa đầu. Cuống dài ngắn khác nhau nên các đầu nằm gần ngang nhau.' },
    bo: {
      canh: { ten: 'Tràng hình ống', mo: '5 cánh dính thành ống, miệng 5 thuỳ nhỏ.' },
      nhi: { ten: 'Nhị dính bao phấn', mo: '5 nhị: chỉ nhị rời, dính trên ống tràng; bao phấn dính nhau thành ống quanh vòi.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn dính nhau, bầu dưới 1 ô 1 noãn; vòi chẻ hai. Loài này không có mào lông trên đỉnh bầu.' },
      cuong: { ten: 'Cuống cụm hoa', mo: '' },
    },
    dap: { doiXung: ['deu', 'khong-deu'], gioi: 'luong', K: ['0', '∞'], C: ['(5)'], A: ['(5)'], G: ['(2)'], bau: 'duoi', o: ['1'], dinhNoan: 'day' },
    tkh: 'van-manh', epi: true,
    so: { bract: false, C: { n: 5, start: 36, dinh: true, kieu: 'van-manh' }, A: { n: 5, start: 0, dinhBao: true, tren: true }, G: { start: 0 } },
    cat: { n: 2, kieu: 'day', motO: true, noan: 1 },
    dauHieu: ['Cụm hoa đầu có tổng bao lá bắc', '5 bao phấn dính thành ống quanh vòi', 'Bầu dưới, 1 noãn đính gốc'],
    luuY: ['Phiếu phân tích dùng hoa hình ống. Hoa hình lưỡi là hoa cái, không đều: ↑ ♀ C(5) A0 G(2), bầu dưới.', 'Giáo trình viết hoa thức chung của họ là ↑ ⚥ K∞ C(5) A(5) G(2), vì đài thường biến thành mào lông. Loài này không có mào lông và hoa hình ống thì đều, nên đáp án ghi * và K0; viết ↑ và K∞ theo hoa thức họ vẫn được tính đúng.', 'Trên cành, các hoa hình lưỡi xếp ở rìa đầu, hoa hình ống ở giữa.'],
    nguon: [GT('104–106'), `${FOC}, Asteraceae`, WD],
  },
  {
    id: 'tieu-hoi', ten: 'Tiểu hồi', la: 'Foeniculum vulgare Mill.', ho: 'Apiaceae', hoVi: 'họ Hoa tán', lop: 'lớp Ngọc lan', he: 'phân lớp Cúc, bộ Hoa tán (Apiales)', mua: 'Tán kép, hoa vàng rất nhỏ (vài mm)',
    boPhanDung: 'Quả',
    canh: { id: 'tieu-hoi:cum', kieu: 'Tán kép', so: 'tan-kep', mo: 'Các tia toả ra từ một điểm, đầu mỗi tia lại mang một tán con. Lá xẻ nhiều lần thành sợi mảnh.' },
    bo: {
      canh: { ten: 'Cánh hoa', mo: '5 cánh rời màu vàng, đầu gập vào trong.' },
      nhi: { ten: 'Nhị', mo: '5 nhị rời, xen kẽ cánh hoa.' },
      nhuy: { ten: 'Bộ nhụy', mo: '2 lá noãn dính nhau, bầu dưới có gờ dọc; ở gốc vòi có đĩa tuyến mật hình nón, hai vòi rời, rất ngắn.' },
      cuong: { ten: 'Cuống', mo: '' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['5', '0'], C: ['5'], A: ['5'], G: ['(2)'], bau: 'duoi', o: ['2'], dinhNoan: 'noc' },
    tkh: 'lop',
    so: { bract: false, K: { n: 5, start: 0, tieu: true }, C: { n: 5, start: 36, kieu: 'lop' }, A: { n: 5, start: 0 }, G: { start: 0 } },
    cat: { n: 2, kieu: 'noc', noan: 1 },
    dauHieu: ['Cụm hoa tán kép', 'Bầu dưới 2 ô, gốc vòi có đĩa tuyến mật', 'Cây có tinh dầu thơm mùi hồi'],
    luuY: ['Giáo trình viết K5 cho họ này. Ở tiểu hồi răng đài rất nhỏ, gần như không thấy, nên K0 vẫn được tính đúng.', 'Kiểu đính noãn: nguồn cấp họ ghi noãn treo, "trung trụ hoặc nóc". Phiếu lấy đính nóc.'],
    nguon: [GT('103–104'), `${FOC}, Apiaceae`, WD],
  },
  {
    id: 'sen', ten: 'Sen', la: 'Nelumbo nucifera Gaertn.', ho: 'Nelumbonaceae', hoVi: 'họ Sen', lop: 'lớp Ngọc lan', he: 'phân lớp Hoàng liên, bộ Sen (Nelumbonales)', mua: 'Hoa hồng, rộng 10–23 cm',
    boPhanDung: 'Hạt, tâm sen, tua nhị, gương sen, lá, thân rễ',
    canh: { id: 'sen:canh', kieu: 'Hoa đơn độc trên cuống dài', so: 'don-ngon', mo: 'Mỗi hoa đứng một mình, cuống mọc từ nách lá trên thân rễ dưới bùn và cao hơn cuống lá. Lá hình lọng.' },
    bo: {
      'bao-ngoai': { ten: 'Lá đài', mo: '2 lá đài nhỏ, hơi lục, sớm rụng.' },
      'bao-hoa': { ten: 'Cánh hoa', mo: 'Nhiều cánh rời, dài 5–10 cm, rộng 3–5 cm, xếp xoắn.' },
      nhi: { ten: 'Nhị (tua sen)', mo: 'Khoảng 200–400 nhị rời, trung đới kéo dài thành phần phụ màu trắng, cong như móc, gọi là gạo sen.' },
      'nhi-con-lai': { ten: 'Các nhị còn lại', mo: 'Cũng là nhị rời từng cái như các nhị vòng ngoài; ở đây gắp cả lượt cho nhanh.' },
      nhuy: { ten: 'Lá noãn', mo: 'Các lá noãn rời hình lọ, cổ thắt, núm nhụy dẹt; mỗi cái nằm chìm trong một hốc của đế hoa, chứa 1 noãn.' },
      de: { ten: 'Đế hoa (gương sen)', mo: 'Hình nón ngược, xốp.' },
      cuong: { ten: 'Cuống hoa', mo: 'Dài, có gai nhỏ, vươn khỏi mặt nước.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['2'], C: ['∞'], A: ['∞'], G: ['∞'], bau: 'tren', o: ['1'], dinhNoan: 'noc' },
    tkh: 'lop',
    so: { bract: false, K: { at: [[90, 2], [270, 2]] }, C: { xoan: 16 }, A: { xoan: 40 }, G: { roi: 12 } },
    cat: { n: 1, kieu: 'noc', noan: 1 },
    dauHieu: ['Cánh hoa và nhị nhiều, xếp xoắn', 'Lá noãn rời, chìm trong đế hoa hình nón ngược', 'Cây thuỷ sinh'],
    luuY: ['Hoa thức theo giáo trình: K2 C∞ A∞ G∞. Có tài liệu không phân biệt đài với cánh, gọi chung là bao hoa (P∞).', 'Số lá noãn: FOC ghi 2–30, nguồn khác ghi 12–40. Mô hình có 18.', 'Mô hình vẽ 210 nhị cho nhẹ máy, ít hơn hầu hết hoa thật.'],
    nguon: [GT('93–94'), `${FOC}, Nelumbonaceae`, WD],
  },
  {
    id: 'muop-dang', ten: 'Mướp đắng', la: 'Momordica charantia L.', ho: 'Cucurbitaceae', hoVi: 'họ Bí', lop: 'lớp Ngọc lan', he: 'phân lớp Sổ, bộ Bí (Cucurbitales)', mua: 'Hoa vàng, đơn tính cùng gốc',
    boPhanDung: 'Quả, hạt',
    canh: { id: 'muop-dang:canh', kieu: 'Hoa đơn độc ở nách lá, đơn tính cùng gốc', so: 'don-tinh', mo: 'Hoa đực có lá bắc ở giữa cuống. Hoa cái có lá bắc ở gốc cuống và bầu sần dưới bao hoa. Tua cuốn mọc cạnh lá.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: '5 lá đài dính nhau ở gốc, thuỳ dài 4–6 mm.' },
      canh: { ten: 'Cánh hoa', mo: '5 thuỳ tràng màu vàng, dài 1,5–2 cm, chia gần tới gốc nên gỡ ra được từng mảnh.' },
      nhuy: { ten: 'Bộ nhụy', mo: '3 lá noãn dính nhau; bầu dưới hình thoi, nhiều u; 3 núm, mỗi núm chẻ đôi.' },
      cuong: { ten: 'Cuống hoa', mo: '' },
    },
    dap: { doiXung: 'deu', gioi: 'cai', K: ['(5)', '5'], C: ['(5)', '5'], A: ['0'], G: ['(3)'], bau: 'duoi', o: ['1', '3'], dinhNoan: 'ben' },
    tkh: 'lop',
    so: { bract: false, K: { n: 5, start: 0, dinh: true, kieu: 'van-manh' }, C: { n: 5, start: 36, dinh: true, kieu: 'lop' }, G: { start: 0 } },
    cat: { n: 3, kieu: 'ben', noan: 4 },
    dauHieu: ['Dây leo có tua cuốn', 'Hoa đơn tính', 'Bầu dưới 3 lá noãn, đính noãn bên'],
    luuY: ['Phiếu phân tích dùng hoa cái. Hoa đực: * ♂ K(5) C(5) A3 G0; 3 nhị gồm hai nhị kép và một nhị đơn, coi như từ 5 nhị.', 'Hình noãn trong mặt cắt là sơ đồ, số noãn thật nhiều hơn.'],
    nguon: [GT('73, 95'), `${FOC}, Cucurbitaceae`, WD],
  },
  {
    id: 'buoi', ten: 'Bưởi', la: 'Citrus maxima (Burm.) Merr.', ho: 'Rutaceae', hoVi: 'họ Cam', lop: 'lớp Ngọc lan', he: 'phân lớp Hoa hồng, bộ Cam (Rutales)', mua: 'Hoa trắng thơm, cánh dày, rộng khoảng 4 cm',
    boPhanDung: 'Vỏ quả, hoa, lá (tinh dầu)',
    canh: { id: 'buoi:canh', kieu: 'Chùm hoặc hoa đơn độc', so: 'chum-ngan', mo: 'Nhiều hoa và nụ chụm trên một trục ngắn. Lá mọc cách; cuống lá có cánh hình tim, nối với phiến bằng một khớp; phiến dày, đầu tù. Lá non vàng lục.' },
    bo: {
      dai: { ten: 'Đài hoa', mo: 'Hình chén dày, 3–5 thuỳ tù. Mẫu này 4 thuỳ.' },
      canh: { ten: 'Cánh hoa', mo: '4–5 cánh rời, dày, dài khoảng 2 cm, cong úp xuống, có chấm túi tinh dầu. Mẫu này 4 cánh.' },
      nhi: { ten: 'Bó nhị', mo: '25–35 nhị. Chỉ nhị trắng, dẹt, dính nhau thành nhiều bó, đứng thành ống quanh bầu.' },
      dia: { ten: 'Đĩa mật', mo: 'Vòng dày nằm giữa nhị và bầu.' },
      nhuy: { ten: 'Bộ nhụy', mo: '10–15 lá noãn dính nhau, mỗi lá noãn một ô (sau là một múi); vòi trắng, to; núm dẹt, rộng hơn vòi.' },
      cuong: { ten: 'Cuống hoa', mo: '' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['(4)', '4', '(5)', '5'], C: ['4', '5'], A: ['(∞)', '∞'], G: ['(∞)', '(12)'], bau: 'tren', o: ['10–15'], dinhNoan: 'trung-tru' },
    tkh: 'lop', phuG: '10–15',
    so: { bract: true, K: { n: 4, start: 0, dinh: true, kieu: 'lop' }, C: { n: 4, start: 45, kieu: 'lop' }, A: { boNhieu: 5, moi: 5 }, D: 'vong', G: { start: 0 } },
    cat: { n: 12, kieu: 'trung-tru', noan: 1 },
    dauHieu: ['Lá và cánh có túi tiết tinh dầu', 'Đĩa mật nằm trong vòng nhị', 'Bầu nhiều ô, đính noãn trung trụ'],
    luuY: ['Số nhị: FOC ghi 25–35, nguồn khác ghi 16–30. Mô hình có 25 nhị chia 5 bó.', 'Số ô: 10–15, có khi tới 19. Mô hình 12 ô.', 'Mô hình dựng theo một hoa mổ thật có 4 cánh. Hoa 5 cánh, đài 5 thuỳ cũng thường gặp, ghi K(5) C5 vẫn được tính đúng.', 'Giáo trình viết K4-5 (rời) cho họ Cam. Đài bưởi dính thành hình chén nên đáp án ghi K(4); viết K4 hay K5 vẫn được tính đúng.'],
    nguon: [GT('67, 97–99'), `${FOC}, Rutaceae`, WD],
  },
  {
    id: 'dao', ten: 'Đào', la: 'Prunus persica (L.) Batsch', ho: 'Rosaceae', hoVi: 'họ Hoa hồng', lop: 'lớp Ngọc lan', he: 'phân lớp Hoa hồng, bộ Hoa hồng (Rosales)', mua: 'Hoa hồng nhạt, rộng khoảng 3 cm',
    boPhanDung: 'Nhân hạt (Đào nhân)',
    canh: { id: 'dao:canh', kieu: 'Hoa đơn độc, cuống rất ngắn', so: 'don-cuong-ngan', mo: 'Hoa đính sát dọc cành và nở trước khi ra lá.' },
    bo: {
      dai: { ten: 'Lá đài', mo: '5 lá đài đính trên miệng đế hoa.' },
      canh: { ten: 'Cánh hoa', mo: '5 cánh rời, hồng hoặc trắng, đính trên miệng đế hoa.' },
      nhi: { ten: 'Nhị', mo: '20–30 nhị rời, bao phấn đỏ tía, đính quanh miệng đế hoa.' },
      nhuy: { ten: 'Bộ nhụy', mo: '1 lá noãn, bầu có lông, nằm tự do ở đáy chén đế hoa; 1 ô, 2 noãn.' },
      de: { ten: 'Đế hoa hình chén', mo: 'Dài 3–5 mm, có lông. Đài, tràng, nhị đính ở miệng chén.' },
      cuong: { ten: 'Cuống hoa', mo: 'Rất ngắn, hoa nở trước lá.' },
    },
    dap: { doiXung: 'deu', gioi: 'luong', K: ['5', '(5)'], C: ['5'], A: ['∞'], G: ['1'], bau: 'tren', o: ['1'], dinhNoan: 'mep' },
    tkh: 'lop',
    so: { bract: false, K: { n: 5, start: 0, kieu: 'lop' }, C: { n: 5, start: 36, kieu: 'lop' }, A: { at: [...Array.from({ length: 10 }, (_, i) => [i * 36 + 18, 2]), ...Array.from({ length: 10 }, (_, i) => [i * 36, 1]), ...Array.from({ length: 5 }, (_, i) => [i * 72 + 36, 0])] }, G: { start: 180 } },
    cat: { n: 1, kieu: 'mep', noan: 2 },
    dauHieu: ['Đế hoa lõm hình chén, đài tràng nhị đính ở miệng chén', 'Nhị nhiều, rời', '1 lá noãn, quả hạch'],
    luuY: ['Bầu không dính vào đế hoa nên vẫn là bầu trên, dù nằm thấp trong chén.', 'Đính noãn mép suy ra từ bầu 1 lá noãn có 2 noãn, chưa đối chiếu mô tả riêng của loài.'],
    nguon: [GT('97–98'), `${FOC}, Rosaceae`, WD],
  },
  {
    id: 'lay-on', ten: 'Lay ơn', la: 'Gladiolus × gandavensis Van Houtte', ho: 'Iridaceae', hoVi: 'họ La dơn', lop: 'lớp Hành', he: 'phân lớp Hành, bộ La dơn (Iridales)', mua: 'Hoa hình phễu, nhiều màu; mẫu này màu san hô, rộng khoảng 10 cm',
    boPhanDung: 'chưa xác minh, cây trồng làm cảnh',
    canh: { id: 'lay-on:canh', kieu: 'Xim 1 ngả hình đinh ốc', so: 'dinh-oc', mo: 'Hoa không cuống, mọc so le trái phải, mỗi hoa có hai lá bắc xanh ở gốc, cùng quay về một phía và nở từ dưới lên. Lá hình gươm xếp hai dãy.' },
    bo: {
      'la-bac': { ten: 'Lá bắc', mo: '2 lá bắc màu lục ôm lấy bầu và gốc ống bao hoa.' },
      'bao-hoa': { ten: 'Bao hoa', mo: '6 phiến màu như cánh hoa, xếp 2 vòng, gốc dính thành ống hẹp hơi cong. Phiến phía trên lớn nhất, che bộ nhị.' },
      nhi: { ten: 'Nhị', mo: '3 nhị rời nhau, đính trên ống bao hoa, cùng nghiêng về một phía dưới phiến trên. Bao phấn dài, tím hồng, gốc hình mũi tên.' },
      nhuy: { ten: 'Bộ nhụy', mo: '3 lá noãn dính nhau. Bầu dưới, 3 góc tù; vòi mảnh, dài hơn nhị, đầu chia 3 nhánh dẹt.' },
    },
    dap: { doiXung: 'khong-deu', gioi: 'luong', P: ['(3+3)'], A: ['3'], G: ['(3)'], bau: 'duoi', o: ['3'], dinhNoan: 'trung-tru' },
    tkh: 'lop', epi: true,
    so: { bract: true, P: [{ n: 3, start: 60, dinh: true }, { n: 3, start: 0, dinh: true }], A: { at: [[60, 1], [180, 1], [300, 1]], tren: true }, G: { start: 60 } },
    cat: { n: 3, kieu: 'trung-tru', noan: 2, start: 60 },
    dauHieu: ['Hoa mẫu 3, bao hoa dính thành ống ở gốc', 'Chỉ có 3 nhị', 'Bầu dưới 3 ô, vòi chia 3 nhánh', 'Lá hình gươm xếp hai dãy'],
    luuY: ['Còn gọi là La dơn. Hoa thức giống Xạ can cùng họ (hình 4.4 của giáo trình).', 'Giáo trình xếp cụm hoa La dơn là xim 1 ngả hình đinh ốc; nhiều tài liệu nước ngoài gọi là bông.', 'Mô hình dựng theo một hoa mổ thật; số đo là ước lượng từ ảnh.', '3 nhị ứng với vòng nhị ngoài của hoa mẫu 3, vòng trong không còn.', 'Các giống lay ơn trồng là cây lai, hình dạng và màu hoa rất khác nhau.', 'Nguồn đã tra chỉ ghi công dụng làm cảnh. Chưa xác minh công dụng làm thuốc.'],
    nguon: [GT('68, 70, 108'), 'Flora of North America, chi Gladiolus và họ Iridaceae', 'iPlant 植物智, Gladiolus × gandavensis', WD],
  },
];

FLOWER_SPECIMENS.push(...FLOWER_SPECIMENS_2);

for (const s of FLOWER_SPECIMENS) { // bốn mục, mỗi mục một mô hình; mẫu phân tích là 'Hoa' (mã trùng id của loài)
  s.qua = FLOWER_FRUITS[s.id] || FLOWER_FRUITS_2[s.id];
  s.mau = [{ id: s.canh.id, ten: 'Cành mang hoa' }, { id: s.id, ten: 'Hoa' }, { id: `${s.id}:${s.qua.mau || 'qua'}`, ten: 'Quả' }, { id: `${s.id}:hat`, ten: 'Hạt' }];
}

// Khoá lưỡng phân định họ — chỉ dùng cho 24 mẫu của phòng này.
export const FLOWER_KEY = {
  id: '_khoa', loai: 'khoa',
  buoc: [
    { id: 1, goi: 'Mỗi "bông" là một hoa, hay nhiều hoa nhỏ chung một đế?', a: ['Hoa tụ thành cụm hoa đầu, bao phấn dính thành ống quanh vòi', 'Asteraceae'], b: ['Không như vậy', 15] },
    { id: 2, goi: 'Đếm số mảnh ở từng vòng.', a: ['Hoa mẫu 3', 17], b: ['Hoa mẫu 4, mẫu 5 hoặc nhiều', 4] },
    { id: 3, goi: 'Đếm nhị, rồi bổ dọc hoa xem bầu nằm trên hay dưới.', a: ['6 nhị, hoa đều, bầu trên', 'Liliaceae'], b: ['1 hoặc 3 nhị, bầu dưới', 14] },
    { id: 4, goi: 'Bổ dọc hoa: bầu nằm trên hay dưới chỗ đính đài, tràng?', a: ['Bầu dưới', 5], b: ['Bầu trên', 20] },
    { id: 5, goi: 'Có đủ cả nhị và nhụy không? Đếm số lá noãn.', a: ['Hoa đơn tính, 3 lá noãn, dây leo có tua cuốn', 'Cucurbitaceae'], b: ['Hoa lưỡng tính, 2 lá noãn', 21] },
    { id: 6, goi: 'Gắp hết cánh và nhị: các lá noãn rời nhau hay dính nhau?', a: ['Nhiều lá noãn rời, vùi trong đế hoa hình nón ngược', 'Nelumbonaceae'], b: ['Không như vậy', 7] },
    { id: 7, goi: 'Gắp bộ nhị: ra nguyên một ống hay ra từng phần? Ngoài đài còn vòng đài phụ không?', a: ['Tất cả chỉ nhị dính thành một ống bao quanh vòi, có đài phụ', 'Malvaceae'], b: ['Không như vậy', 8] },
    { id: 8, goi: 'Gắp tràng: ra cả khối hay ra từng cánh?', a: ['Tràng liền: các cánh hoa dính nhau thành ống', 9], b: ['Tràng rời, hoặc chỉ dính 2 cánh', 11] },
    { id: 9, goi: 'Nhìn từ trên: tràng chia hai môi hay xoè đều? Đếm nhị.', a: ['Tràng hai môi, 4 nhị, bầu 4 ô do vách giả', 'Lamiaceae'], b: ['Tràng đều, 5 nhị', 10] },
    { id: 10, goi: 'Gắp tràng rồi nhìn bầu: một bầu hay hai bầu rời?', a: ['Hai bầu rời, chung một vòi', 'Apocynaceae'], b: ['Một bầu do 2 lá noãn dính nhau', 'Solanaceae'] },
    { id: 11, goi: 'Đếm cánh, đếm nhị, so chiều dài các nhị.', a: ['4 cánh xếp chữ thập, 6 nhị: 4 dài 2 ngắn', 'Brassicaceae'], b: ['Không như vậy', 12] },
    { id: 12, goi: 'Các cánh giống nhau, hay có cánh cờ, cánh bên, cánh thìa?', a: ['Tràng hình bướm, nhị (9)+1', 'Fabaceae'], b: ['Hoa đều, nhị nhiều', 13] },
    { id: 14, goi: 'Đếm số nhị có bao phấn.', a: ['3 nhị, không có cánh môi', 'Iridaceae'], b: ['1 nhị hữu thụ, có cánh môi', 'Zingiberaceae'] },
    { id: 13, goi: 'Bổ dọc hoa xem đế hoa; cắt ngang bầu đếm số ô.', a: ['Có đĩa mật, bầu nhiều ô, cánh có túi tinh dầu', 'Rutaceae'], b: ['Đế hoa hình chén, 1 lá noãn', 'Rosaceae'] },
    { id: 15, goi: 'Tìm lá đài và cánh hoa quanh nhị, nhụy.', a: ['Không có đài, không có tràng: hoa trần hoặc chỉ có mày', 16], b: ['Có đài, có tràng hoặc có bao hoa', 2] },
    { id: 16, goi: 'Cái gì bọc bên ngoài hoa?', a: ['Bông mo nạc, không phân nhánh, một mo lớn bao ngoài', 'Araceae'], b: ['Bông nhỏ, mỗi hoa nằm giữa các mày', 'Poaceae'] },
    { id: 17, goi: 'Có đủ cả nhị mang phấn và nhụy không?', a: ['Hoa đơn tính', 18], b: ['Hoa lưỡng tính', 19] },
    { id: 18, goi: 'Bổ dọc hoa: bầu nằm trên hay dưới chỗ đính bao hoa?', a: ['Bầu dưới, dây leo bằng thân quấn', 'Dioscoreaceae'], b: ['Bầu trên, thân cột, bông mo phân nhánh', 'Arecaceae'] },
    { id: 19, goi: 'Đếm nhị rồi phóng to bao phấn.', a: ['9 nhị, bao phấn mở bằng lỗ có nắp', 'Lauraceae'], b: ['Không quá 6 nhị, bao phấn không có nắp', 3] },
    { id: 20, goi: 'Gắp lần lượt: có cánh hoa ở trong đài không?', a: ['Chỉ có đài, không có cánh hoa', 23], b: ['Có đủ đài và cánh hoa', 6] },
    { id: 21, goi: 'Gắp tràng: ra cả khối hay ra từng cánh?', a: ['Tràng liền, lá mọc đối có lá kèm', 'Rubiaceae'], b: ['Tràng rời, cụm hoa tán', 22] },
    { id: 22, goi: 'Xem Cành mang hoa và Quả.', a: ['Tán đơn, quả mọng', 'Araliaceae'], b: ['Tán kép, quả đóng đôi', 'Apiaceae'] },
    { id: 23, goi: 'Có đủ cả nhị và nhụy không? Bầu có cạnh không?', a: ['Hoa đơn tính, đài 4', 'Moraceae'], b: ['Hoa lưỡng tính, bầu 3 cạnh', 'Polygonaceae'] },
  ],
};

export const PHARM_PHAN_TICH_HOA = [...FLOWER_SPECIMENS, FLOWER_KEY];
