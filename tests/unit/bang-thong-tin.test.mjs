// Nhà thuốc thực hành, nhiệm vụ 5 bước 2: chấm thông báo người học tự viết lên Bảng thông tin thuốc.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../public/js/tu-thuoc/m45.js', import.meta.url), 'utf8');
const doan = src.slice(src.indexOf('/*BANG-TT*/'), src.indexOf('/*HET-BANG-TT*/'));
const dong = (t) => src.split('\n').find((l) => l.includes(t));
const xet = new Function(dong('const norm =') + '\n' + dong('const pad =') + '\n' + doan + '\nreturn xetThongBao;')();
const x = { brand: 'Zinnat 250NE H10v GSK', strength: 'Cefuroxim 250mg', L1: '234567', L2: '345678', maker: 'Công ty Cổ phần Dược phẩm Hậu Giang' }, hd = '05/03/2028';
const dung = 'THÔNG BÁO THU HỒI THUỐC\nZinnat 250 (cefuroxim 250 mg)\nSố lô 234567, NSX 05/03/2025, HD: 5/3/2028\nCông ty Dược Hậu Giang';

test('viết đủ, không cần đúng thứ tự hay chữ hoa', () => {
  assert.equal(xet(dung, x, hd), '');
  assert.equal(xet(dung.toLowerCase().split('\n').reverse().join('\n'), x, hd), '');
});
test('thiếu hoặc sai từng mục thì nhắc đúng mục đó', () => {
  assert.match(xet('  ', x, hd), /trống/);
  assert.match(xet(dung.replace('THU HỒI', ''), x, hd), /thu hồi/);
  assert.match(xet(dung.replace('Zinnat', ''), x, hd), /tên thuốc/);
  assert.match(xet(dung.replace('cefuroxim', ''), x, hd), /hoạt chất/);
  assert.match(xet(dung.replace('234567', '345678'), x, hd), /số lô/);
  assert.match(xet(dung.replace('5/3/2028', ''), x, hd), /hạn dùng/);           // chỉ có ngày sản xuất thì chưa đủ
  assert.match(xet(dung.replace('Hậu Giang', ''), x, hd), /nhà sản xuất/);       // "Công ty Dược" chưa phải tên nhà sản xuất
});
