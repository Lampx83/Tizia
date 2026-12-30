// Quy tắc hồ sơ người dùng — logic thuần (không DB) để auth.js, oauth.js và test dùng chung.

// Valid major IDs cho SV — phải khớp DOMAIN_META trong public/js/engine/domain.js
// (chỉ cho phép trường ĐH/CĐ, không cho 'preschool'/'primary'/… vốn dành HS).
// 'driving' (Trường Lái xe) là trường dạy nghề/người lớn — không phải ngành ĐH
// nhưng vẫn cho SV/người lớn chọn để enroll & học, nên xếp chung ở đây.
export const VALID_STUDENT_MAJORS = new Set([
  'pharmacy', 'it', 'economics', 'business', 'finance', 'medicine', 'nursing',
  'law', 'education', 'engineering', 'architecture', 'languages', 'agriculture',
  'tourism', 'arts', 'media', 'social-sciences', 'natural-sciences',
  'logistics', 'public-admin', 'driving', 'safety',
]);

/** Hồ sơ có bắt buộc khai bổ sung không? KHÔNG — thầy chốt 06/12/2026: không bắt người dùng kê khai thêm (vai trò, tuổi, lớp, ngành).
 *  Đăng nhập xong là vào thẳng; ai cần thì tự điền ở "Chỉnh sửa" trong hồ sơ. defaultRouteForUser vẫn đưa về trường hợp lý
 *  khi có dữ liệu, thiếu thì về trang chủ (có chọn trường). Trước đây: pupil cần grade, student cần major → ép sang /complete-profile. */
export function isProfileComplete(user) {
  return !!user;
}

/** Quyết định URL HS/SV/GV được điều hướng tới sau login. Trả relative path. */
export function defaultRouteForUser(user) {
  if (!user) return '/';
  if (user.role === 'teacher') return '/dashboard';
  if (user.role === 'pupil') {
    const g = Number(user.grade);
    if (g >= 1 && g <= 5) return '/school?domain=primary';
    if (g >= 6 && g <= 9) return '/school?domain=secondary';
    if (g >= 10 && g <= 12) return '/school?domain=highschool';
    return '/school?domain=preschool'; // chưa khai grade → coi như Mầm non
  }
  if (user.role === 'student' && user.major && VALID_STUDENT_MAJORS.has(user.major)) {
    return `/school?domain=${encodeURIComponent(user.major)}`;
  }
  return '/'; // fallback: trang chủ có school selector
}

/** Người dưới 16 tuổi cần cha mẹ hoặc người giám hộ xác nhận. Tài khoản đã khai dưới 16 từ trước (tuoiCu < 16) không bị chặn lại. */
export const TUOI_CAN_CHA_ME = 16;
export const LOI_CHA_ME = 'Bạn dưới 16 tuổi nên cần cha mẹ hoặc người giám hộ xác nhận.';
export function canChaMeXacNhan({ tuoiMoi, tuoiCu = null, daXacNhan = false }) {
  if (tuoiMoi == null || tuoiMoi >= TUOI_CAN_CHA_ME || daXacNhan) return false;
  return tuoiCu == null || tuoiCu >= TUOI_CAN_CHA_ME;
}
