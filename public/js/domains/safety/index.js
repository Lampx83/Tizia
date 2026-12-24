// Trường An toàn – Cứu nạn. Nội dung chính nằm trong các phòng 3D (xem SIMS.safety ở scenarios/_data/space-sets.js).

/** @type {import('../../engine/types.js').CourseModule[]} */
export const MODULES = [
  {
    id: 'safety-thoat-khoi', code: 'AT01', title: 'Thoát khỏi nhà có khói', subjectId: 'fire',
    summary: 'Đi trong khói, chọn lối thoát hoặc trú an toàn.', estimatedMinutes: 10, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/thoat-khoi', label: 'Vào phòng' }],
  },
  {
    id: 'safety-cuu-duoi', code: 'AT02', title: 'Cứu đuối', subjectId: 'rescue',
    summary: 'Cứu người từ trên bờ, thoát dòng chảy xa bờ.', estimatedMinutes: 15, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/cuu-duoi', label: 'Vào phòng' }],
  },
  {
    id: 'safety-dong-dat', code: 'AT03', title: 'Động đất', subjectId: 'quake',
    summary: 'Cúi, che, giữ và chỗ đứng an toàn.', estimatedMinutes: 10, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/dong-dat', label: 'Vào phòng' }],
  },
  {
    id: 'safety-bao-ho', code: 'AT04', title: 'Bảo hộ lao động', subjectId: 'work',
    summary: 'Chọn đồ bảo hộ theo từng việc.', estimatedMinutes: 10, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/bao-ho', label: 'Vào phòng' }],
  },
  {
    id: 'safety-hoc-di-vat', code: 'AT05', title: 'Cứu người hóc dị vật', subjectId: 'firstaid',
    summary: 'Vỗ lưng, ấn bụng, ấn ngực đúng chỗ.', estimatedMinutes: 10, level: 'beginner',
    experiences: [{ kind: 'page', url: '/thi-nghiem/hoc-di-vat', label: 'Vào phòng' }],
  },
];

export const SUBJECTS = [
  { id: 'fire', name: 'Phòng cháy', icon: '🔥' },
  { id: 'rescue', name: 'Cứu hộ dưới nước', icon: '🛟' },
  { id: 'quake', name: 'Động đất', icon: '🏚️' },
  { id: 'work', name: 'An toàn lao động', icon: '🦺' },
  { id: 'firstaid', name: 'Sơ cứu', icon: '🩹' },
];
export const getSubject = (id) => SUBJECTS.find((s) => s.id === id) || null;
export const ACHIEVEMENTS = [
  { id: 'first-lesson', icon: '🧯', title: 'Người cứu nạn', desc: 'Hoàn thành quiz đầu tiên tại Trường An toàn – Cứu nạn', trigger: { quizzesPassed: 1 } },
];
