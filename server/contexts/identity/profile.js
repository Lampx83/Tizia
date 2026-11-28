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

/** Profile đã đủ thông tin để vào app chưa? Teacher luôn đủ; pupil cần grade;
 *  student cần major. school_name + cohort là tuỳ chọn (không chặn). */
export function isProfileComplete(user) {
  if (!user) return false;
  if (user.role === 'teacher') return true;
  if (user.role === 'pupil') return Number.isFinite(user.grade) && user.grade >= 1 && user.grade <= 12;
  if (user.role === 'student') return !!user.major && VALID_STUDENT_MAJORS.has(user.major);
  return true; // role lạ → để qua, không chặn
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
