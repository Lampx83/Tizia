// Bản dự phòng TỐI THIỂU cho phòng Thử độ hoà tan.
//
// Nguồn chính của danh mục chế phẩm là DATABASE (collection
// 'dissolution-products', seed từ public/js/scenarios/_data/pharm-dissolution.js).
// Chỗ này chỉ giữ một chế phẩm để trang còn dựng được khi chưa gọi xong API hoặc
// khi mất mạng — đừng thêm chế phẩm mới vào đây, hãy thêm vào file dữ liệu rồi
// seed lại.

export const DISSOLUTION_PRODUCTS = [
  {
    id: 'paracetamol-500',
    name: 'Viên nén paracetamol 500 mg',
    active: 'Paracetamol',
    dose: 500,
    form: 'Viên nén giải phóng ngay',
    bcs: 'Nhóm III theo hệ phân loại sinh dược học (tan tốt, thấm kém)',
    q: 80,
    qTime: 30,
    apparatus: 2 as const,
    rpm: 50,
    volume: 900,
    medium: 'pbs58',
    timePoints: [5, 10, 15, 20, 30, 45, 60],
    solubility: { hcl: 0.96, acetate45: 0.98, pbs58: 1, pbs68: 1, pbs72: 1, water: 0.95 },
    td: 11,
    shape: 1.15,
    reference: [
      { t: 5, pct: 38 }, { t: 10, pct: 62 }, { t: 15, pct: 77 }, { t: 20, pct: 86 },
      { t: 30, pct: 94 }, { t: 45, pct: 97 }, { t: 60, pct: 98 },
    ],
    note: 'Paracetamol tan khá tốt ở mọi pH sinh lý nên đổi môi trường ít ảnh hưởng; yếu tố chi phối là tốc độ rã của viên.',
    verified: 'Điều kiện thử và chỉ tiêu (đệm phosphat pH 5,8; 900 mL; thiết bị 2; 50 vòng/phút; 30 phút; Q = 80%) tra từ chuyên luận tham khảo USP 35.',
  },
];
