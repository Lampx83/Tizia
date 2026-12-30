// Trường Y – Điều dưỡng. Nội dung chính nằm trong các phòng 3D (xem SIMS.medicine ở scenarios/_data/space-sets.js).

/** @type {import('../../engine/types.js').CourseModule[]} */
export const MODULES = [
  {
    id: 'medicine-giai-phau', code: 'Y01', title: 'Cơ thể người', subjectId: 'anatomy',
    summary: 'Đặt 12 cơ quan vào đúng chỗ trong cơ thể.', estimatedMinutes: 15, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/giai-phau', label: 'Vào phòng' }],
  },
  {
    id: 'medicine-tim', code: 'Y02', title: 'Tim và điện tim', subjectId: 'physiology',
    summary: 'Buồng tim, van tim và các sóng điện tim.', estimatedMinutes: 15, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/tim-dap', label: 'Vào phòng' }],
  },
  {
    id: 'medicine-nghe', code: 'Y03', title: 'Nghe tim, nghe phổi', subjectId: 'exam',
    summary: 'Đặt ống nghe đúng chỗ, nhận ra tiếng bất thường.', estimatedMinutes: 20, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/nghe-tim-phoi', label: 'Vào phòng' }],
  },
  {
    id: 'medicine-rua-tay', code: 'Y04', title: 'Rửa tay sáu bước', subjectId: 'nursing',
    summary: 'Sáu động tác rửa tay thường quy.', estimatedMinutes: 10, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/rua-tay', label: 'Vào phòng' }],
  },
];

export const SUBJECTS = [
  { id: 'anatomy', name: 'Giải phẫu', icon: '🫀' },
  { id: 'physiology', name: 'Sinh lý', icon: '💓' },
  { id: 'exam', name: 'Khám bệnh', icon: '🩺' },
  { id: 'nursing', name: 'Điều dưỡng', icon: '💉' },
];
export const getSubject = (id) => SUBJECTS.find((s) => s.id === id) || null;
export const ACHIEVEMENTS = [
  { id: 'first-lesson', icon: '🩺', title: 'Ca trực đầu tiên', desc: 'Hoàn thành quiz đầu tiên tại Trường Y – Điều dưỡng', trigger: { quizzesPassed: 1 } },
];
