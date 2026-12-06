// Quy tắc hồ sơ người dùng — logic thuần (không DB) để auth.js, oauth.js và test dùng chung.

// Valid major IDs cho SV — phải khớp DOMAIN_META trong public/js/engine/domain.js
// (chỉ cho phép trường ĐH/CĐ, không cho 'preschool'/'primary'/… vốn dành HS).
// 'driving' (Trường Lái xe) là trường dạy nghề/người lớn — không phải ngành ĐH
// nhưng vẫn cho SV/người lớn chọn để enroll & học, nên xếp chung ở đây.
export const VALID_STUDENT_MAJORS = new Set([
  'pharmacy', 'it', 'economics', 'business', 'finance', 'medicine', 'nursing',
  'law', 'education', 'engineering', 'architecture', 'languages', 'agriculture',
  'tourism', 'arts', 'media', 'social-sciences', 'natural-sciences',
  'logistics', 'public-admin', 'driving',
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
  if (user.role === 'teacher') return '/dashboard.html';
  if (user.role === 'pupil') {
    const g = Number(user.grade);
    if (g >= 1 && g <= 5) return '/school.html?domain=primary';
    if (g >= 6 && g <= 9) return '/school.html?domain=secondary';
    if (g >= 10 && g <= 12) return '/school.html?domain=highschool';
    return '/school.html?domain=preschool'; // chưa khai grade → coi như Mầm non
  }
  if (user.role === 'student' && user.major && VALID_STUDENT_MAJORS.has(user.major)) {
    return `/school.html?domain=${encodeURIComponent(user.major)}`;
  }
  return '/'; // fallback: trang chủ có school selector
}
