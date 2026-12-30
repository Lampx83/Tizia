// Nội dung các bài /thi-nghiem cần dữ liệu (seed vào collection "thi-nghiem").
import { GIAO_TIEP_ITEMS } from './giao-tiep.js';
const con = (ma, ten, so) => ({ slug: `nong-trai-con-${ma}`, bai: 'nong-trai', loai: 'con', ma, ten, so });
const viec = (thuTu, c, so, loi) => ({ slug: `nong-trai-viec-${thuTu}`, bai: 'nong-trai', loai: 'viec', thuTu, con: c, so, loi });
const tu = (ma, en, vi) => ({ slug: `do-vat-${ma}`, bai: 'do-vat', ma, en, vi });
export const THI_NGHIEM_ITEMS = [
  con('bo', 'con bò', 2), con('ga', 'con gà', 4), con('vit', 'con vịt', 3), con('lon', 'con lợn', 2), con('cuu', 'con cừu', 3), con('tho', 'con thỏ', 3),
  viec(1, 'bo', 1, 'Bé tìm 1 con bò nhé'), viec(2, 'vit', 2, 'Bé tìm 2 con vịt nhé'), viec(3, 'cuu', 3, 'Bé đếm 3 con cừu nhé'), viec(4, 'tho', 3, 'Bé đếm 3 con thỏ nhé'), viec(5, 'ga', 3, 'Bé đếm 3 con gà nhé'),
  tu('sofa', 'sofa', 'ghế sofa'), tu('cushion', 'cushion', 'gối tựa'), tu('cat', 'cat', 'con mèo'), tu('table', 'table', 'cái bàn'), tu('book', 'book', 'quyển sách'), tu('cup', 'cup', 'cái cốc'), tu('lamp', 'lamp', 'cây đèn'), tu('clock', 'clock', 'đồng hồ treo tường'),
  tu('window', 'window', 'cửa sổ'), tu('flower', 'flowerpot', 'chậu hoa'), tu('door', 'door', 'cửa ra vào'), tu('picture', 'picture', 'bức tranh'), tu('television', 'television', 'ti vi'), tu('cabinet', 'cabinet', 'cái tủ'), tu('chair', 'chair', 'cái ghế'), tu('ball', 'ball', 'quả bóng'), tu('plant', 'plant', 'cây cảnh'), tu('guitar', 'guitar', 'đàn ghi ta'), tu('rug', 'rug', 'tấm thảm'),
  ...GIAO_TIEP_ITEMS,
];
