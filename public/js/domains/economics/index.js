// ============================================================
// Economics domain — Barrel
// ============================================================

import { MODULES as RAW_MODULES } from './modules.js';
import { getExperiencesFor } from './experiences.js';

function augment(m) {
  const exp = getExperiencesFor(m.id);
  return exp.length ? { ...m, experiences: exp } : m;
}

/** @type {import('../../engine/types.js').CourseModule[]} */
export const MODULES = RAW_MODULES.map(augment);

export { SUBJECTS, getSubject } from './subjects.js';
export { ACHIEVEMENTS } from './achievements.js';
export { getExperiencesFor, listModulesWithExperiences } from './experiences.js';

/** Mở từ 12/2026: khuôn viên bảy khu, sáu phòng 3D (SIMS.economics ở scenarios/_data/space-sets.js). */
export const DOMAIN_STATUS = 'preview';

/** @type {import('../../engine/types.js').DomainConfig} */
export const DOMAIN = {
  id: 'economics',
  name: 'Trường Kinh tế',
  shortName: 'Kinh tế',
  icon: '💼',
  yearsTotal: 4,
  yearLabels: [
    'Năm 1 — Đại cương',
    'Năm 2 — Cơ sở ngành',
    'Năm 3 — Chuyên ngành',
    'Năm 4 — Tích hợp + Khoá luận',
  ],
  tagline: 'Chợ cung cầu · kế toán · hoà vốn · lãi kép · chuỗi cung ứng · dây chuyền',
  status: DOMAIN_STATUS,
  enabled: true,
};
