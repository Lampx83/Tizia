import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { duocXemHocTap, laNhanSu } from '../../server/contexts/identity/quyen-xem.js';

test('chỉ chính mình, giáo viên, quản trị viên xem được dữ liệu học tập', () => {
  const hs = { role: 'pupil', display_name: 'Học sinh A', username: 'hsa' };
  assert.ok(duocXemHocTap(hs, 'Học sinh A')); assert.ok(duocXemHocTap(hs, 'hsa'));
  assert.ok(!duocXemHocTap(hs, 'Học sinh B')); assert.ok(!duocXemHocTap(null, 'Học sinh A')); assert.ok(!duocXemHocTap(hs, ''));
  assert.ok(!duocXemHocTap({ role: 'student' }, 'undefined'));
  assert.ok(duocXemHocTap({ role: 'teacher' }, 'Học sinh B')); assert.ok(laNhanSu({ role: 'admin' })); assert.ok(!laNhanSu({ role: 'student' }));
});

test('các tuyến trả dữ liệu học tập của người khác đều có kiểm quyền', () => {
  const goc = new URL('../../server/', import.meta.url), index = fs.readFileSync(new URL('index.js', goc), 'utf8'), thichUng = fs.readFileSync(new URL('adaptive.js', goc), 'utf8');
  const doan = (s, t) => { const i = s.indexOf(t); assert.ok(i > 0, `thiếu tuyến ${t}`); return s.slice(i, i + 700).split('\n});')[0]; };
  for (const t of ["r.get('/api/players/:name/attempts'", "r.get('/api/achievements'"]) assert.match(doan(index, t), /duocXemHocTap/, t);
  assert.match(doan(thichUng, "r.get('/api/adaptive/learner/:name'"), /duocXemHocTap/);
  for (const t of ["r.get('/api/classes',", "r.get('/api/classes/:code/members'", "r.get('/api/classes/:code/attempts'", "r.get('/api/classes/:code/export.csv'"]) assert.match(doan(index, t), /requireStaff/, t);
  assert.match(doan(index, "r.get('/api/ai-decisions'"), /requireAdmin/);
  const thongKe = fs.readFileSync(new URL('contexts/analytics/index.js', goc), 'utf8');
  for (const t of ['funnel', 'overview']) assert.match(thongKe, new RegExp(`r\\.get\\('/api/analytics/${t}', chiNhanSu,`), t);
});
