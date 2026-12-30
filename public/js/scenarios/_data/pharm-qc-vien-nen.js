// ─────────────────────────────────────────────────────────────────────────
// DATA seed source — phòng mô phỏng "Kiểm nghiệm viên nén"
// (trang /qc-vien-nen, toà PTN Kiểm nghiệm của trường Dược).
//
// Nội dung học (danh mục lô viên nén, bảng giới hạn dược điển, danh sách
// nguyên nhân bào chế cho phần luyện tập) nằm ở ĐÂY và ở DB, KHÔNG hardcode
// trong page.tsx. Trang đọc qua fetchContent('pharm-qc-vien-nen').
//
// Mảng gồm nhiều loại bản ghi, phân biệt bằng trường `kind`:
//   lo                  — lô viên nén đem kiểm nghiệm
//   gioi-han-khoi-luong — bảng giới hạn độ đồng đều khối lượng
//   gioi-han-ra         — giới hạn thời gian rã theo loại viên
//   gioi-han-mai-mon    — giới hạn độ mài mòn
//   gioi-han-ham-luong  — hằng số tính giá trị chấp nhận (AV)
//   gioi-han-do-cung    — ngưỡng độ cứng (tiêu chuẩn cơ sở, KHÔNG phải dược điển)
//   thiet-bi            — thông số thiết bị để vẽ hoạt ảnh
//
// NGUỒN SỐ LIỆU (đã tra 22/12/2026) — trích thẳng từ văn bản dược điển:
//  • Ph.Eur. 2.9.5 "Uniformity of mass of single-dose preparations": cân riêng
//    20 đơn vị, Bảng 2.9.5.-1; đạt khi KHÔNG QUÁ 2 viên lệch khỏi khối lượng
//    trung bình quá tỷ lệ ghi trong bảng và KHÔNG viên nào lệch quá gấp đôi
//    tỷ lệ đó.
//  • Ph.Eur. 2.9.7 "Friability of uncoated tablets": viên ≤ 650 mg lấy mẫu
//    gần 6,5 g; viên > 650 mg lấy 10 viên. Trống quay 100 vòng ở 25 ± 1
//    vòng/phút. Mất khối lượng không quá 1,0 % được coi là chấp nhận được
//    với phần lớn chế phẩm.
//  • Ph.Eur. 2.9.8 "Resistance to crushing of tablets": đo trên 10 viên, báo
//    cáo lực trung bình, nhỏ nhất, lớn nhất, tính bằng newton. Chuyên luận
//    KHÔNG đặt giới hạn đạt/không đạt.
//  • Ph.Eur. 2.9.1 / chuyên luận Tablets (bản British Pharmacopoeia): giỏ 6
//    ống, môi trường giữ ở 37 ± 2 °C, nâng hạ 29–32 chu kỳ/phút, hành trình
//    55 ± 2 mm. Thời gian tối đa: viên nén không bao 15 phút; viên bao phim
//    30 phút; viên bao (không phải bao phim) 60 phút; viên bao tan trong ruột
//    2 giờ trong acid hydrocloric 0,1 M (không được rã) rồi 60 phút trong
//    dung dịch đệm phosphat pH 6,8; viên sủi 5 phút trong 200 mL nước ở
//    15–25 °C; viên hoà tan và viên phân tán 3 phút ở 15–25 °C.
//  • USP <905> "Uniformity of dosage units": AV = |M − X̄| + k·s, k = 2,4 khi
//    n = 10 và k = 2,0 khi n = 30; L1 = 15,0 và L2 = 25,0 nếu chuyên luận
//    không quy định khác; M lấy theo ba trường hợp quanh 98,5 % và T.
//
// ⚠️ Dược điển Việt Nam V hài hoà với các chuyên luận trên, nhưng SỐ HIỆU
//    PHỤ LỤC của DĐVN V thì CHƯA XÁC MINH được từ nguồn công khai — trang
//    mô phỏng vì vậy chỉ dẫn số hiệu chuyên luận Ph.Eur./USP.
// ⚠️ Mọi thông số sinh số liệu của từng lô (`mo_phong`) là THAM SỐ DẠY HỌC để
//    máy sinh bộ số, không phải phiếu kiểm nghiệm của lô thuốc thật.
// ─────────────────────────────────────────────────────────────────────────

export const PHARM_QC_VIEN_NEN = [
  // ── Bảng giới hạn ────────────────────────────────────────────────────
  {
    id: 'gh-khoi-luong',
    kind: 'gioi-han-khoi-luong',
    ten: 'Độ đồng đều khối lượng — viên nén (không bao và bao phim)',
    soVien: 20,
    bang: [
      { id: 'kl-1', mo: 'Từ 80 mg trở xuống', max: 80, bao: 'duoi-bang', phanTram: 10 },
      { id: 'kl-2', mo: 'Trên 80 mg và dưới 250 mg', max: 250, bao: 'giua', phanTram: 7.5 },
      // max: null = không có cận trên (dùng null chứ không dùng Infinity vì
      // bản ghi còn phải đi qua JSON khi seed vào DB).
      { id: 'kl-3', mo: 'Từ 250 mg trở lên', max: null, bao: 'tu-bang', phanTram: 5 },
    ],
    quyTacDat:
      'Không quá 2 viên lệch khỏi khối lượng trung bình quá tỷ lệ trong bảng, và không viên nào lệch quá gấp đôi tỷ lệ đó.',
    nguon: 'Ph.Eur. 2.9.5, Bảng 2.9.5.-1',
  },
  {
    id: 'gh-ra',
    kind: 'gioi-han-ra',
    ten: 'Độ rã theo loại viên',
    soOng: 6,
    nhietDoC: 37,
    nhietDoDungSaiC: 2,
    chuKyMoiPhut: [29, 32],
    hanhTrinhMm: 55,
    bang: [
      {
        id: 'ra-khong-bao',
        loaiVien: 'khong-bao',
        ten: 'Viên nén không bao',
        moiTruong: 'Nước, có đĩa đè',
        phutToiDa: 15,
        giaiDoan: null,
      },
      {
        id: 'ra-bao-phim',
        loaiVien: 'bao-phim',
        ten: 'Viên bao phim',
        moiTruong: 'Nước, có đĩa đè',
        phutToiDa: 30,
        giaiDoan: null,
      },
      {
        id: 'ra-bao-duong',
        loaiVien: 'bao-duong',
        ten: 'Viên bao (không phải bao phim)',
        moiTruong: 'Nước, có đĩa đè; viên nào không đạt thì thử lại 6 viên trong acid hydrocloric 0,1 M',
        phutToiDa: 60,
        giaiDoan: null,
      },
      {
        id: 'ra-tan-ruot',
        loaiVien: 'tan-trong-ruot',
        ten: 'Viên bao tan trong ruột',
        moiTruong: 'Hai giai đoạn: acid rồi đệm',
        phutToiDa: 60,
        giaiDoan: {
          acidPhut: 120,
          acidMoiTruong: 'Acid hydrocloric 0,1 M, không dùng đĩa — viên KHÔNG được rã',
          demPhut: 60,
          demMoiTruong: 'Dung dịch đệm phosphat pH 6,8, có đĩa đè',
        },
      },
      {
        id: 'ra-sui',
        loaiVien: 'sui',
        ten: 'Viên sủi',
        moiTruong: '200 mL nước ở 15–25 °C',
        phutToiDa: 5,
        giaiDoan: null,
      },
      {
        id: 'ra-phan-tan',
        loaiVien: 'phan-tan',
        ten: 'Viên phân tán / viên hoà tan',
        moiTruong: 'Nước ở 15–25 °C',
        phutToiDa: 3,
        giaiDoan: null,
      },
    ],
    quyTacDat: 'Cả 6 viên phải rã hết trong thời gian quy định.',
    nguon: 'Ph.Eur. 2.9.1 và chuyên luận Tablets (bản British Pharmacopoeia)',
  },
  {
    id: 'gh-mai-mon',
    kind: 'gioi-han-mai-mon',
    ten: 'Độ mài mòn viên nén không bao',
    soVongQuay: 100,
    tocDoVongPhut: 25,
    khoiLuongMauG: 6.5,
    nguongKhoiLuongVienMg: 650,
    soVienNeuVienNang: 10,
    gioiHanPhanTram: 1.0,
    quyTacDat:
      'Mất khối lượng không quá 1,0 % được coi là chấp nhận được với phần lớn chế phẩm. Nếu sau khi quay có viên nứt, tách lớp hoặc vỡ thì mẫu không đạt.',
    nguon: 'Ph.Eur. 2.9.7',
  },
  {
    id: 'gh-ham-luong',
    kind: 'gioi-han-ham-luong',
    ten: 'Độ đồng đều hàm lượng — giá trị chấp nhận (AV)',
    congThuc: 'AV = |M − X̄| + k × s',
    kGiaiDoan1: 2.4,
    kGiaiDoan2: 2.0,
    nGiaiDoan1: 10,
    nGiaiDoan2: 30,
    L1: 15.0,
    L2: 25.0,
    mocDuoi: 98.5,
    mocTren: 101.5,
    quyTacM:
      'Nếu T ≤ 101,5 %: X̄ trong 98,5–101,5 % thì M = X̄ (AV = k·s); X̄ < 98,5 % thì M = 98,5 %; X̄ > 101,5 % thì M = 101,5 %. Nếu T > 101,5 % thì mốc trên lấy bằng T.',
    quyTacDat:
      'Giai đoạn 1 thử 10 đơn vị, đạt khi AV ≤ L1 = 15,0. Nếu vượt thì thử thêm 20 đơn vị (tổng 30, k = 2,0), đạt khi AV ≤ L1 và không đơn vị nào nằm ngoài khoảng [(1 − 0,01·L2)·M ; (1 + 0,01·L2)·M].',
    nguon: 'USP <905> Uniformity of dosage units',
  },
  {
    id: 'gh-do-cung',
    kind: 'gioi-han-do-cung',
    ten: 'Độ cứng (lực làm vỡ viên)',
    soVien: 10,
    donVi: 'N',
    coGioiHanDuocDien: false,
    ghiChuDuocDien:
      'Ph.Eur. 2.9.8 chỉ yêu cầu báo cáo lực trung bình, nhỏ nhất và lớn nhất tính bằng newton. Chuyên luận KHÔNG đặt ngưỡng đạt / không đạt.',
    nguon: 'Ph.Eur. 2.9.8',
  },
  {
    id: 'tb-ra',
    kind: 'thiet-bi',
    ten: 'Máy thử độ rã kiểu giỏ — ống nghiệm',
    soOng: 6,
    chuKyMoiPhut: 30,
    hanhTrinhMm: 55,
    nhietDoC: 37,
    nguon: 'Ph.Eur. 2.9.1',
  },

  // ── Các lô viên nén ──────────────────────────────────────────────────
  {
    id: 'lo-para-500',
    kind: 'lo',
    maLo: 'PCM-2601',
    ten: 'Paracetamol 500 mg',
    loaiVien: 'khong-bao',
    khoiLuongTbMg: 560,
    hamLuongNhanMg: 500,
    T: 100,
    loiChiTieu: null,
    moPhong: {
      khoiLuongRsd: 1.6,
      soVienLech: 0,
      raPhutTb: 6.5,
      raPhutSd: 1.1,
      doCungTbN: 92,
      doCungSdN: 8,
      maiMonPhanTram: 0.42,
      hamLuongTb: 99.6,
      hamLuongSd: 1.9,
    },
    tieuChuanCoSoDoCungN: [60, 140],
    ghiChu: 'Lô đối chứng — mọi chỉ tiêu đều trong giới hạn.',
  },
  {
    id: 'lo-amox-500',
    kind: 'lo',
    maLo: 'AMX-2614',
    ten: 'Amoxicilin 500 mg, viên bao phim',
    loaiVien: 'bao-phim',
    khoiLuongTbMg: 640,
    hamLuongNhanMg: 500,
    T: 100,
    loiChiTieu: 'ra',
    moPhong: {
      khoiLuongRsd: 1.9,
      soVienLech: 0,
      raPhutTb: 34,
      raPhutSd: 3.4,
      doCungTbN: 148,
      doCungSdN: 11,
      maiMonPhanTram: 0.18,
      hamLuongTb: 99.1,
      hamLuongSd: 2.2,
    },
    tieuChuanCoSoDoCungN: [70, 150],
    nguyenNhan: [
      { id: 'nn-amx-1', text: 'Lực dập quá lớn, viên quá chắc nên nước khó thấm vào lõi.', dung: true },
      { id: 'nn-amx-2', text: 'Màng bao quá dày hoặc sấy bao quá lâu làm màng kém thấm nước.', dung: true },
      { id: 'nn-amx-3', text: 'Thiếu tá dược rã, hoặc tá dược rã bị trộn ngoài không đủ.', dung: true },
      { id: 'nn-amx-4', text: 'Trộn tá dược trơn magnesi stearat quá lâu, hạt bị bọc kỵ nước.', dung: true },
      { id: 'nn-amx-5', text: 'Chày cối mòn làm viên nhẹ hơn thiết kế.', dung: false },
      { id: 'nn-amx-6', text: 'Hoạt chất bị phân huỷ trong quá trình bảo quản.', dung: false },
    ],
    ghiChu: 'Lô luyện tập: một chỉ tiêu không đạt.',
  },
  {
    id: 'lo-metf-850',
    kind: 'lo',
    maLo: 'MTF-2608',
    ten: 'Metformin 850 mg, viên bao phim',
    loaiVien: 'bao-phim',
    khoiLuongTbMg: 980,
    hamLuongNhanMg: 850,
    T: 100,
    loiChiTieu: 'mai-mon',
    moPhong: {
      khoiLuongRsd: 2.1,
      soVienLech: 1,
      raPhutTb: 12,
      raPhutSd: 2.0,
      doCungTbN: 58,
      doCungSdN: 9,
      maiMonPhanTram: 1.6,
      hamLuongTb: 99.8,
      hamLuongSd: 2.0,
    },
    tieuChuanCoSoDoCungN: [80, 180],
    nguyenNhan: [
      { id: 'nn-mtf-1', text: 'Lực dập quá nhỏ, viên xốp nên mép viên dễ sứt.', dung: true },
      { id: 'nn-mtf-2', text: 'Hạt quá khô (độ ẩm cốm thấp) làm viên giòn.', dung: true },
      { id: 'nn-mtf-3', text: 'Tỷ lệ bột mịn trong cốm cao, liên kết giữa các hạt kém.', dung: true },
      { id: 'nn-mtf-4', text: 'Thiếu tá dược dính trong công thức xát hạt.', dung: true },
      { id: 'nn-mtf-5', text: 'Môi trường thử độ rã để ở 25 °C thay vì 37 °C.', dung: false },
      { id: 'nn-mtf-6', text: 'Hoạt chất không tan trong nước.', dung: false },
    ],
    ghiChu: 'Lô luyện tập: một chỉ tiêu không đạt. Viên nặng trên 650 mg nên lấy 10 viên để thử mài mòn.',
  },
  {
    id: 'lo-levo-50',
    kind: 'lo',
    maLo: 'LVT-2603',
    ten: 'Levothyroxin 50 µg (viên hàm lượng thấp)',
    loaiVien: 'khong-bao',
    khoiLuongTbMg: 92,
    hamLuongNhanMg: 0.05,
    T: 100,
    loiChiTieu: 'ham-luong',
    moPhong: {
      khoiLuongRsd: 2.4,
      soVienLech: 1,
      raPhutTb: 4.2,
      raPhutSd: 0.9,
      doCungTbN: 48,
      doCungSdN: 7,
      maiMonPhanTram: 0.72,
      hamLuongTb: 96.0,
      hamLuongSd: 8.5,
    },
    tieuChuanCoSoDoCungN: [30, 90],
    nguyenNhan: [
      { id: 'nn-lvt-1', text: 'Hoạt chất hàm lượng rất thấp, trộn chưa đều trong khối bột.', dung: true },
      { id: 'nn-lvt-2', text: 'Phân lớp khối bột trong phễu nạp do chênh lệch kích thước và tỷ trọng hạt.', dung: true },
      { id: 'nn-lvt-3', text: 'Không pha loãng hình học hoạt chất trước khi trộn với tá dược độn.', dung: true },
      { id: 'nn-lvt-4', text: 'Hoạt chất bám tĩnh điện vào thành thiết bị trộn.', dung: true },
      { id: 'nn-lvt-5', text: 'Trống mài mòn quay quá số vòng quy định.', dung: false },
      { id: 'nn-lvt-6', text: 'Đĩa đè trong ống thử độ rã bị thiếu.', dung: false },
    ],
    ghiChu:
      'Viên hàm lượng thấp — bắt buộc thử độ đồng đều hàm lượng và tính giá trị chấp nhận AV. Chuyên luận Tablets của Ph.Eur. còn nêu: nếu đã quy định thử độ đồng đều hàm lượng cho mọi hoạt chất thì không bắt buộc thử độ đồng đều khối lượng.',
  },
  {
    id: 'lo-vitc-1000',
    kind: 'lo',
    maLo: 'VTC-2619',
    ten: 'Vitamin C 1000 mg, viên sủi',
    loaiVien: 'sui',
    khoiLuongTbMg: 4200,
    hamLuongNhanMg: 1000,
    T: 100,
    loiChiTieu: 'khoi-luong',
    moPhong: {
      khoiLuongRsd: 4.2,
      soVienLech: 3,
      raPhutTb: 2.6,
      raPhutSd: 0.6,
      doCungTbN: 120,
      doCungSdN: 15,
      maiMonPhanTram: 0.55,
      hamLuongTb: 99.2,
      hamLuongSd: 2.4,
    },
    tieuChuanCoSoDoCungN: [80, 200],
    nguyenNhan: [
      { id: 'nn-vtc-1', text: 'Khối bột chảy kém, lượng bột nạp vào cối thay đổi giữa các lần dập.', dung: true },
      { id: 'nn-vtc-2', text: 'Máy dập chạy quá nhanh, thời gian nạp bột không đủ.', dung: true },
      { id: 'nn-vtc-3', text: 'Bột hút ẩm vón cục trong phễu, nạp không đều.', dung: true },
      { id: 'nn-vtc-4', text: 'Chày trên và chày dưới của một số trạm chỉnh lệch độ sâu.', dung: true },
      { id: 'nn-vtc-5', text: 'Hoạt chất bị oxy hoá trong quá trình bảo quản.', dung: false },
      { id: 'nn-vtc-6', text: 'Cân phân tích chưa chỉnh thăng bằng.', dung: false },
    ],
    ghiChu: 'Lô luyện tập. Viên sủi: độ mài mòn có thể có yêu cầu riêng theo Ph.Eur. 2.9.7.',
  },
  {
    id: 'lo-ome-20',
    kind: 'lo',
    maLo: 'OME-2622',
    ten: 'Omeprazol 20 mg, viên bao tan trong ruột',
    loaiVien: 'tan-trong-ruot',
    khoiLuongTbMg: 310,
    hamLuongNhanMg: 20,
    T: 100,
    loiChiTieu: null,
    moPhong: {
      khoiLuongRsd: 1.7,
      soVienLech: 0,
      raPhutTb: 28,
      raPhutSd: 5.0,
      raGiaiDoanAcidDat: true,
      doCungTbN: 105,
      doCungSdN: 10,
      maiMonPhanTram: 0.24,
      hamLuongTb: 99.4,
      hamLuongSd: 2.6,
    },
    tieuChuanCoSoDoCungN: [70, 160],
    ghiChu:
      'Thử hai giai đoạn: 2 giờ trong acid không được rã, rồi 60 phút trong đệm phosphat pH 6,8.',
  },
];
