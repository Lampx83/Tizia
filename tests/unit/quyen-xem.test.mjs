import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { duocXemHocTap, duocXemLop, laNhanSu } from '../../server/contexts/identity/quyen-xem.js';
import { canChaMeXacNhan } from '../../server/contexts/identity/profile.js';

const daySV = async (uid, ten) => uid === 7 && ten === 'Học sinh B';
const vaiTro = async (ma, uid) => ({ 'LOP1:7': 'chu', 'LOP1:8': 'dong' })[`${ma}:${uid}`] || null;

test('dữ liệu học tập: chính mình, giáo viên đang dạy, quản trị viên', async () => {
  const hs = { id: 1, role: 'pupil', display_name: 'Học sinh A', username: 'hsa' };
  const xem = (u, ten) => duocXemHocTap(u, ten, daySV);
  assert.ok(await xem(hs, 'Học sinh A')); assert.ok(await xem(hs, 'hsa'));
  assert.ok(!(await xem(hs, 'Học sinh B'))); assert.ok(!(await xem(null, 'Học sinh A'))); assert.ok(!(await xem(hs, '')));
  assert.ok(!(await xem({ id: 7, role: 'student' }, 'Học sinh B')), 'không phải giáo viên thì không tra lớp');
  assert.ok(await xem({ id: 7, role: 'teacher' }, 'Học sinh B')); assert.ok(!(await xem({ id: 9, role: 'teacher' }, 'Học sinh B')));
  assert.ok(await xem({ id: 2, role: 'admin' }, 'Học sinh B')); assert.ok(!laNhanSu({ role: 'student' }));
});

test('lớp học: chủ lớp, đồng giảng viên, quản trị viên', async () => {
  const xem = (u) => duocXemLop(u, 'LOP1', vaiTro);
  assert.ok(await xem({ id: 7, role: 'teacher' })); assert.ok(await xem({ id: 8, role: 'teacher' })); assert.ok(await xem({ id: 1, role: 'admin' }));
  assert.ok(!(await xem({ id: 9, role: 'teacher' }))); assert.ok(!(await xem({ id: 7, role: 'student' }))); assert.ok(!(await xem(null)));
});

test('dưới 16 tuổi cần cha mẹ xác nhận, tài khoản cũ không bị chặn', () => {
  assert.ok(canChaMeXacNhan({ tuoiMoi: 15 })); assert.ok(canChaMeXacNhan({ tuoiMoi: 12, tuoiCu: 20 }));
  assert.ok(!canChaMeXacNhan({ tuoiMoi: 16 })); assert.ok(!canChaMeXacNhan({ tuoiMoi: 15, daXacNhan: true }));
  assert.ok(!canChaMeXacNhan({ tuoiMoi: 11, tuoiCu: 10 })); assert.ok(!canChaMeXacNhan({ tuoiMoi: null }));
});

test('các tuyến trả dữ liệu học tập của người khác đều có kiểm quyền', () => {
  const goc = new URL('../../server/', import.meta.url), doc = (f) => fs.readFileSync(new URL(f, goc), 'utf8');
  const index = doc('index.js'), gv = doc('contexts/teacher/index.js'), thongKe = doc('contexts/analytics/index.js'), db = doc('db.js');
  const doan = (s, t) => { const i = s.indexOf(t); assert.ok(i > 0, `thiếu tuyến ${t}`); return s.slice(i, i + 900).split('\n});')[0].split('\n  });')[0]; };
  for (const t of ["r.get('/api/players/:name/attempts'", "r.get('/api/achievements'"]) assert.match(doan(index, t), /await duocXemHocTap/, t);
  assert.match(doan(doc('adaptive.js'), "r.get('/api/adaptive/learner/:name'"), /await duocXemHocTap/);
  for (const t of ['members', 'attempts', 'export.csv', 'teachers']) assert.match(doan(index, `r.get('/api/classes/:code/${t}'`), /requireClassTeacher/, t);
  assert.match(doan(index, "r.post('/api/classes',"), /requireStaff/);
  for (const t of ["router.get('/api/teacher/team-quest/active'", "router.get('/api/teacher/class/:code/leaderboard'", "router.post('/api/teacher/team-quest'"]) assert.match(doan(gv, t), /await duocXemLop/, t);
  assert.match(doan(doc('skills.js'), "router.get('/api/skills/child/:child_id'"), /status = 'dong_y'/);
  for (const t of ['listChildrenStmt', 'getParentPlanStmt']) assert.match(db.slice(db.indexOf(`const ${t} =`)).split('`);')[0], /status = 'dong_y'/, t);
  assert.match(doan(index, "r.get('/api/ai-decisions'"), /requireAdmin/);
  for (const t of ['funnel', 'overview']) assert.match(thongKe, new RegExp(`r\\.get\\('/api/analytics/${t}', chiNhanSu,`), t);
});
