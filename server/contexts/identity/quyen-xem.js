// Ai được xem dữ liệu học tập của một người: chính người đó, giáo viên hoặc quản trị viên. Tách riêng, không kéo CSDL, để test được.
export const laNhanSu = (user) => ['teacher', 'admin'].includes(user?.role);

export function duocXemHocTap(user, ten) {
  if (!user || !ten) return false;
  return laNhanSu(user) || [user.display_name, user.username].filter(Boolean).includes(String(ten));
}
