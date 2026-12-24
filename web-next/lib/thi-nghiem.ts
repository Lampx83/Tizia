// Danh sách bài của Phòng thí nghiệm 3D (/thi-nghiem/<bài>).
// Mô hình nằm ở public/sim3d/lab/*.js; nội dung câu hỏi hay từ vựng (nếu có) lấy
// ở DB collection "thi-nghiem". Ở đây chỉ có tên và mô tả để làm tiêu đề trang.
export type BaiThiNghiem = { ten: string; mo: string; nhom: string; ve: [string, string]; noiDung?: boolean };

export const THI_NGHIEM: Record<string, BaiThiNghiem> = {
  'con-lac': { ten: 'Con lắc đơn', nhom: 'Vật lí', mo: 'Đổi chiều dài dây, khối lượng, góc thả và nơi làm thí nghiệm, đo chu kì dao động.', ve: ['highschool', 'lab_phys'] },
  'nem-xien': { ten: 'Ném xiên', nhom: 'Vật lí', mo: 'Chỉnh góc và vận tốc để bắn trúng đích, có hoặc không có lực cản không khí.', ve: ['highschool', 'lab_phys'] },
  'quang-dien': { ten: 'Hiện tượng quang điện', nhom: 'Vật lí', mo: 'Chiếu ánh sáng vào kim loại, tìm bước sóng làm electron bật ra và hiệu điện thế hãm.', ve: ['highschool', 'lab_phys'] },
  'mach-dien': { ten: 'Mạch điện', nhom: 'Vật lí', mo: 'Mắc hai đèn nối tiếp hoặc song song, tháo đèn, đo dòng điện và hiệu điện thế.', ve: ['secondary', 'lab'] },
  'khuc-xa': { ten: 'Khúc xạ ánh sáng', nhom: 'Vật lí', mo: 'Chiếu tia laze qua nước, thuỷ tinh, kim cương; tạo phản xạ toàn phần.', ve: ['secondary', 'lab'] },
  'phan-tu': { ten: 'Hình dạng phân tử', nhom: 'Hoá học', mo: 'Xoay mô hình 3D của nước, methane, ammonia, benzene và nhiều phân tử khác, đo góc liên kết.', ve: ['highschool', 'lab_chem'] },
  'nguyen-tu': { ten: 'Lắp nguyên tử', nhom: 'Hoá học', mo: 'Thêm proton, neutron, electron để tạo ra các nguyên tố, ion và đồng vị.', ve: ['secondary', 'lab'] },
  'the-chat': { ten: 'Ba thể của chất', nhom: 'Hoá học', mo: 'Đun nóng, làm lạnh và nhìn các hạt chuyển động khi chất rắn chảy ra rồi bay hơi.', ve: ['secondary', 'lab'] },
  'te-bao': { ten: 'Tế bào', nhom: 'Sinh học', mo: 'Mở tế bào động vật và thực vật, bấm vào từng bào quan để xem.', ve: ['highschool', 'lab_bio'] },
  adn: { ten: 'Phân tử ADN', nhom: 'Sinh học', mo: 'Tách hai mạch ADN rồi ghép nucleotide đúng cặp để nhân đôi.', ve: ['highschool', 'lab_bio'] },
  'cay-lon': { ten: 'Cây lớn lên', nhom: 'Khoa học', mo: 'Gieo hạt, tưới nước, che nắng và xem cây đậu lớn lên từng ngày.', ve: ['primary', 'science'] },
  'trai-dat': { ten: 'Ngày, đêm và bốn mùa', nhom: 'Trái Đất', mo: 'Quay Trái Đất, đi quanh Mặt Trời để thấy ngày đêm và bốn mùa sinh ra thế nào.', ve: ['secondary', 'grade6'] },
  'he-mat-troi': { ten: 'Hệ Mặt Trời', nhom: 'Vũ trụ', mo: 'Bay qua tám hành tinh, xem tốc độ quay quanh Mặt Trời của từng hành tinh.', ve: ['primary', 'science'] },
  'hinh-khoi': { ten: 'Cắt và trải hình khối', nhom: 'Toán', mo: 'Trải hình lập phương, hình trụ, hình nón ra mặt phẳng; cắt khối để xem thiết diện.', ve: ['highschool', 'grade12'] },
  'goi-tin': { ten: 'Gói tin đi trong mạng', nhom: 'Tin học', mo: 'Gửi gói tin qua các bộ định tuyến, làm đứt dây và xem mạng tìm đường khác.', ve: ['it', 'netlab'] },
  'mang-no-ron': { ten: 'Mạng nơ-ron học thế nào', nhom: 'Tin học', mo: 'Huấn luyện một mạng nơ-ron nhỏ ngay trên máy và nhìn ranh giới phân loại đổi dần.', ve: ['it', 'ailab'] },
  'lap-may-tinh': { ten: 'Lắp ráp máy tính', nhom: 'Tin học', mo: 'Tự tay lắp CPU, RAM, SSD, tản nhiệt, bộ nguồn, card đồ hoạ, cắm dây rồi bật máy.', ve: ['it', 'hardware'] },
  'sua-may-tinh': { ten: 'Sửa máy tính', nhom: 'Tin học', mo: 'Sáu máy hỏng: bật nguồn, nhìn triệu chứng và tìm ra chỗ hỏng.', ve: ['it', 'hardware'] },
  'san-xuat-chip': { ten: 'Sản xuất chip bán dẫn', nhom: 'Tin học', mo: 'Đi hết 11 công đoạn từ phôi silic, quang khắc, ăn mòn, cấy ion tới con chip đóng gói.', ve: ['it', 'chipfab'] },
  'lap-mang': { ten: 'Lắp mạng máy tính', nhom: 'Tin học', mo: 'Nối dây, đặt địa chỉ IP, cổng ra và DNS, rồi theo gói tin đi từ máy tính tới máy chủ web.', ve: ['it', 'netlab'] },
  'sap-xep': { ten: 'Thuật toán sắp xếp', nhom: 'Tin học', mo: 'Tự xếp các cột bằng tay rồi cho hai thuật toán đua nhau, đếm số lần so sánh và đổi chỗ.', ve: ['it', 'algolab'] },
  'tim-duong': { ten: 'Thuật toán tìm đường', nhom: 'Tin học', mo: 'Tự xây tường, đổ bùn rồi xem robot tìm đường theo BFS, DFS, Dijkstra và A*.', ve: ['it', 'algolab'] },
  'thap-ha-noi': { ten: 'Tháp Hà Nội', nhom: 'Tin học', mo: 'Chuyển chồng đĩa sang cột khác với ít bước nhất, rồi xem cách máy giải bằng đệ quy.', ve: ['it', 'algolab'] },
  'nong-trai': { ten: 'Nông trại đếm số', nhom: 'Mầm non', mo: 'Đếm và bấm vào các con vật trong nông trại theo lời cô giáo.', ve: ['preschool', 'mam'], noiDung: true },
  'do-vat': { ten: 'Từ vựng trong căn phòng', nhom: 'Ngoại ngữ', mo: 'Bấm vào đồ vật trong phòng 3D để nghe tên, rồi tìm đúng đồ vật theo từ nghe được.', ve: ['language', 'main-hall'], noiDung: true },
  'lai-xe': { ten: 'Tập lái trong sa hình', nhom: 'Lái xe', mo: 'Lái ô tô qua các bài sa hình: xuất phát, dừng nhường đường, dừng ngang dốc, ghép xe vào nơi đỗ.', ve: ['driving', 'sim-room'] },
};
