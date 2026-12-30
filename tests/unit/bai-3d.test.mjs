// Ghép bài học với phòng 3D: phòng phải có thật, có ảnh, và ghép đúng nội dung.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LUAT, PHONG_KHAC, phongCuaBai, phongCuaNhom } from '../../web-next/lib/bai-3d.mjs';

const goc = new URL('../../', import.meta.url), co = (p) => fs.existsSync(new URL(p, goc));
const ds = fs.readFileSync(new URL('web-next/lib/thi-nghiem.ts', goc), 'utf8');
const bai = (subject, title) => ({ subject, title });

test('mọi phòng được ghép đều có thật và có ảnh', () => {
  for (const { phong } of LUAT) {
    const lab = new RegExp(`^  (['"]?)${phong}\\1: \\{ ten:`, 'm').test(ds);
    assert.ok(lab || (PHONG_KHAC[phong] && co(`web-next/app/${phong}/page.tsx`)), `không có phòng ${phong}`);
    assert.ok(co(`web-next/public/sim-thumb/${phong}.jpg`), `thiếu ảnh ${phong}`);
  }
  assert.equal(new Set(LUAT.map((l) => l.phong)).size, LUAT.length, 'một phòng khai báo hai lần');
});

test('ghép đúng nội dung bài', () => {
  const dung = [
    [7, 'khtn', 'Tuần 21 — Trao đổi chất ở thực vật — Quang hợp', ['quang-hop']],
    [8, 'khtn', 'Tuần 14 — Đòn bẩy — Máy cơ đơn giản', ['don-bay']],
    [4, 'lich-su-dia-ly', 'Tuần 21 — Chiến thắng Bạch Đằng năm 938', ['bach-dang']],
    [10, 'tin-hoc', 'Tuần 5 — Mạng máy tính và Internet', ['lap-mang', 'goi-tin']],
    [5, 'tieng-anh', 'Tuần 17 — Giving directions', ['giao-tiep-hoi-duong']],
  ];
  for (const [k, m, t, p] of dung) assert.deepEqual(phongCuaBai(bai(m, t), k), p, t);
});

test('không ghép nhầm bài chỉ trùng chữ', () => {
  const sai = [
    [4, 'khoa-hoc', 'Tuần 3 — Vòng tuần hoàn của nước'],
    [7, 'khtn', 'Tuần 5 — Bảng tuần hoàn các nguyên tố — Cấu trúc'],
    [8, 'toan', 'Tuần 5 — Hiệu hai bình phương — Hiệu/Tổng hai lập phương'],
    [4, 'am-nhac', 'Tuần 20 — Nghe nhạc: “Bốn mùa” – Vivaldi'],
    [6, 'khtn', 'Tuần 7 — Oxygen (Oxi) — vai trò với sự sống và sự cháy'],
    [10, 'tieng-anh', 'Tuần 20 — Unit 10 — Ecotourism · Vocabulary'],
    [7, 'khtn', 'Đề kiểm tra giữa học kì I — Khoa học tự nhiên 7: Quang hợp'],
  ];
  for (const [k, m, t] of sai) assert.deepEqual(phongCuaBai(bai(m, t), k), [], t);
});

test('nhóm bài lấy luân phiên từng môn, không lặp phòng', () => {
  const nhom = [bai('toan', 'Phân số bằng nhau'), bai('khtn', 'Ba thể rắn, lỏng, khí'), bai('khtn', 'Tế bào — đơn vị cơ sở của sự sống (1)'), bai('khtn', 'Tế bào — đơn vị cơ sở của sự sống (2)')];
  assert.deepEqual(phongCuaNhom(nhom, 6), ['the-chat', 'phan-so', 'te-bao']);
  assert.equal(phongCuaNhom(nhom, 6, 2).length, 2);
});
