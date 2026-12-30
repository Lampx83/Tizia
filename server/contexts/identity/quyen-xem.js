// Ai được xem dữ liệu học tập của một người: chính người đó, giáo viên đang dạy người đó, hoặc quản trị viên.
// Không kéo CSDL: phần tra "giáo viên có dạy người này không" do nơi gọi truyền vào (daySV), để test được.
export const laNhanSu = (user) => ['teacher', 'admin'].includes(user?.role);
export const laChinhMinh = (user, ten) => !!user && !!ten && [user.display_name, user.username].filter(Boolean).includes(String(ten));

/** daySV(userId, ten) → Promise<boolean>: ten có lượt làm trong lớp mà userId dạy. */
export async function duocXemHocTap(user, ten, daySV) {
  if (!user || !ten) return false;
  if (user.role === 'admin' || laChinhMinh(user, ten)) return true;
  return user.role === 'teacher' && !!(await daySV(user.id, String(ten)));
}

/** vaiTroLop(maLop, userId) → Promise<'chu'|'dong'|null>. */
export async function duocXemLop(user, maLop, vaiTroLop) {
  if (!user || !maLop) return false;
  return user.role === 'admin' || (user.role === 'teacher' && !!(await vaiTroLop(maLop, user.id)));
}
