// Phòng 3D gắn với từng học phần của Trường Kinh tế (các phòng ở /thi-nghiem).

/** @typedef {import('../../engine/types.js').ExperienceMode} ExperienceMode */

const phong = (id, label, desc) => ({ mode: 'lab', icon: '🧊', label, tech: 'Phòng 3D', url: `/thi-nghiem/${id}`, desc, specs: [] });
const CHO = phong('cung-cau', 'Chợ cung cầu', 'Kéo giá lên xuống, tìm giá không thiếu không ế.');
const CAN = phong('can-ke-toan', 'Cân kế toán', 'Ghi từng việc lên cân để tài sản bằng nợ cộng vốn.');
const QUAN = phong('hoa-von', 'Quán cà phê hoà vốn', 'Đặt giá bán, tìm cốc hoà vốn.');
const LAI = phong('lai-kep', 'Lãi đơn, lãi kép', 'Kéo thời gian và lãi suất, xem tiền lớn lên.');
const CHUOI = phong('chuoi-cung-ung', 'Chuỗi cung ứng', 'Đặt hàng trước để không thiếu, không ứ.');
const MAY = phong('day-chuyen', 'Dây chuyền may', 'Tìm điểm nghẽn, thêm máy đúng chỗ.');
const XS = phong('xac-suat', 'Xác suất', 'Gieo xúc xắc hàng trăm lần, so với lí thuyết.');

/** @type {Record<string, ExperienceMode[]>} */
const MODULE_PAGES = {
  'E1.1': [CHO], 'E1.2': [LAI], 'E1.3': [CAN],
  'E2.1': [CHO], 'E2.2': [XS], 'E2.3': [LAI], 'E2.4': [MAY], 'E2.5': [CHO],
  'E3.2': [LAI, QUAN], 'E3.3': [QUAN, CAN], 'E3.4': [CAN], 'E3.6': [CHUOI, MAY],
  'E4.2': [QUAN], 'E4.3': [CAN],
  'EP01': [MAY, CHUOI], 'EP03': [QUAN], 'EC01': [CAN], 'EC02': [LAI], 'EG03': [QUAN, MAY],
};

export function getExperiencesFor(moduleId) {
  return MODULE_PAGES[moduleId] || [];
}

export function listModulesWithExperiences() {
  return Object.keys(MODULE_PAGES);
}
