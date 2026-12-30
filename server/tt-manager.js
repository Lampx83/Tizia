// Ai là "giảng viên quản lý" của trang Nhà thuốc thực hành (xem /tt-quan-ly).
//
// Bốn đường vào quyền quản lý:
//   1. role = admin của Tizia;
//   2. tên đăng nhập nằm trong TT_MANAGER_USERS (mặc định huongly);
//   3. email nằm trong TT_MANAGER_EMAILS — nhưng CHỈ tính email đã được Google xác minh (bảng oauth_identities).
//      Không tin cột users.email vì người dùng tự sửa được ở hồ sơ; nếu tin thì ai cũng tự nhận quyền quản lý bằng cách gõ email đó.
//   4. ĐỒNG GIẢNG VIÊN: email do quản lý chính thêm ngay trên trang (bảng tt_dong_giang_vien), cũng chỉ so với email Google đã xác minh.
//
// Đường 1–3 là QUẢN LÝ CHÍNH, được thêm và gỡ đồng giảng viên. Đường 4 dùng được mọi việc khác nhưng không cấp quyền tiếp cho ai.
//
// Hàm thuần theo `lookupVerifiedEmails` truyền vào để test được không cần DB.

const list = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

export const MANAGER_USERS = list(process.env.TT_MANAGER_USERS || 'huongly');
export const MANAGER_EMAILS = list(process.env.TT_MANAGER_EMAILS);

/** Khoá so sánh email. Gmail coi a.b@gmail.com, ab+x@gmail.com và ab@gmail.com là một hộp thư. */
export function emailKey(e) {
  const s = String(e || '').trim().toLowerCase(), i = s.lastIndexOf('@');
  if (i < 1) return '';
  const ten = s.slice(0, i), mien = s.slice(i + 1);
  return mien === 'gmail.com' || mien === 'googlemail.com' ? ten.split('+')[0].replace(/\./g, '') + '@gmail.com' : s;
}
/** Email hợp lệ thì trả về dạng chữ thường, không thì chuỗi rỗng. */
export function cleanEmail(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return s.length <= 200 && /^[^\s@<>"',;]+@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)+$/.test(s) && emailKey(s).indexOf('@') > 0 ? s : '';
}

/**
 * Quản lý chính.
 * @param {{id:number, role?:string, username?:string}|null} user
 * @param {{users?:string[], emails?:string[], lookupVerifiedEmails:(userId:number)=>Promise<string[]>}} cfg
 */
export async function isTtChief(user, { users = MANAGER_USERS, emails = MANAGER_EMAILS, lookupVerifiedEmails }) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (users.includes(String(user.username || '').toLowerCase())) return true;
  if (!emails.length || !lookupVerifiedEmails) return false;
  const mine = (await lookupVerifiedEmails(user.id)).map((e) => String(e || '').toLowerCase());
  return mine.some((e) => emails.includes(e));
}

/**
 * Quản lý chính hoặc đồng giảng viên.
 * @param cfg như isTtChief, thêm `lookupCoTeacherEmails: () => Promise<string[]>` (email đang có hiệu lực)
 */
export async function isTtManager(user, cfg) {
  if (!user) return false;
  if (await isTtChief(user, cfg)) return true;
  if (!cfg.lookupCoTeacherEmails || !cfg.lookupVerifiedEmails) return false;
  const co = new Set((await cfg.lookupCoTeacherEmails()).map(emailKey).filter(Boolean));
  if (!co.size) return false;
  return (await cfg.lookupVerifiedEmails(user.id)).some((e) => co.has(emailKey(e)));
}
