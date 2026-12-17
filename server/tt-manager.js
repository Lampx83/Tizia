// Ai là "giảng viên quản lý" của trang Nhà thuốc thực hành (xem /tt-quan-ly.html).
//
// Ba đường vào quyền quản lý:
//   1. role = admin của Tizia;
//   2. tên đăng nhập nằm trong TT_MANAGER_USERS (mặc định huongly);
//   3. email nằm trong TT_MANAGER_EMAILS — nhưng CHỈ tính email đã được Google xác minh (bảng oauth_identities).
//      Không tin cột users.email vì người dùng tự sửa được ở hồ sơ; nếu tin thì ai cũng tự nhận quyền quản lý bằng cách gõ email đó.
//
// Hàm thuần theo `lookupVerifiedEmails` truyền vào để test được không cần DB.

const list = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

export const MANAGER_USERS = list(process.env.TT_MANAGER_USERS || 'huongly');
export const MANAGER_EMAILS = list(process.env.TT_MANAGER_EMAILS);

/**
 * @param {{id:number, role?:string, username?:string}|null} user
 * @param {{users?:string[], emails?:string[], lookupVerifiedEmails:(userId:number)=>Promise<string[]>}} cfg
 */
export async function isTtManager(user, { users = MANAGER_USERS, emails = MANAGER_EMAILS, lookupVerifiedEmails }) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (users.includes(String(user.username || '').toLowerCase())) return true;
  if (!emails.length || !lookupVerifiedEmails) return false;
  const mine = (await lookupVerifiedEmails(user.id)).map((e) => String(e || '').toLowerCase());
  return mine.some((e) => emails.includes(e));
}
