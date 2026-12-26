// Phòng "Phân tích hoa": dữ liệu phải khớp mô hình 3D và khoá định họ phải dẫn tới đủ mọi họ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLOWER_SPECIMENS, FLOWER_KEY } from '../../public/js/scenarios/_data/pharm-phan-tich-hoa.js';

const doc = (f) => readFileSync(new URL(`../../web-next/public/sim3d/${f}.js`, import.meta.url), 'utf8');
const src = doc('flowers'), src2 = doc('flowers-2'), canh2 = doc('canh-2'), quaHat2 = doc('qua-hat-2'), canhQua = doc('canh-qua');
const src3 = doc('flowers-3'), canh3 = doc('canh-3'), quaHat3 = doc('qua-hat-3'); // bốn loài thêm cho khớp Vườn dược liệu

const canh = readFileSync(new URL('../../web-next/public/sim3d/canh.js', import.meta.url), 'utf8');
const quaHat = readFileSync(new URL('../../web-next/public/sim3d/qua-hat.js', import.meta.url), 'utf8');
const figs = readFileSync(new URL('../../web-next/app/phan-tich-hoa/figures.tsx', import.meta.url), 'utf8');

test('mỗi mẫu có mô hình 3D và đủ mục phiếu', () => {
  const models = new Set([...(src.slice(src.indexOf('export const FLOWERS')) + canh.slice(canh.indexOf('Object.assign(FLOWERS')) + [quaHat, src2, canh2, quaHat2, canhQua, src3, canh3, quaHat3].map((x) => x.slice(x.indexOf('Object.assign(FLOWERS'))).join('\n')).matchAll(/'([\w-]+(?::[\w-]+)?)':|\b(rieng|sen|buoi|dao|cau)\b/g)].map((m) => m[1] || m[2]));
  for (const s of FLOWER_SPECIMENS) {
    for (const v of s.mau) assert.ok(models.has(v.id), `thiếu mô hình ${v.id}`);
    assert.deepEqual(s.mau.map((v) => v.ten), ['Cành mang hoa', 'Hoa', 'Cành mang quả', 'Quả', 'Hạt'], `${s.id}: thanh chọn chỉ có năm mục, mỗi mục một mẫu`);
    assert.ok(s.mau.some((v) => v.id === s.canhQua.id) && s.canhQua.kieu && s.canhQua.mo, `${s.id}: thiếu cành mang quả`);
    assert.ok(s.mau.some((v) => v.id === s.canh.id) && s.canh.kieu && s.canh.mo, `${s.id}: thiếu cảnh trên cành`);
    assert.ok(figs.includes(`so === '${s.canh.so}'`), `${s.id}: thiếu sơ đồ cụm hoa ${s.canh.so}`);
    const d = s.dap;
    assert.ok(d.P ? !d.K && !d.C : d.K && d.C, `${s.id}: chỉ dùng P hoặc K+C`);
    for (const k of ['A', 'G', 'o']) assert.ok(d[k].length, `${s.id}: thiếu ${k}`);
    assert.ok(['tren', 'duoi'].includes(d.bau) && s.cat.kieu === d.dinhNoan, `${s.id}: mặt cắt lệch với kiểu đính noãn`);
    assert.ok(s.nguon.length, `${s.id}: thiếu nguồn`);
  }
});

test('khoá định họ dẫn tới đủ các họ, mỗi họ một lần', () => {
  const by = new Map(FLOWER_KEY.buoc.map((b) => [b.id, b]));
  const walk = (id) => [by.get(id).a[1], by.get(id).b[1]].flatMap((d) => (typeof d === 'number' ? walk(d) : [d]));
  assert.equal(FLOWER_SPECIMENS.length, 28);
  assert.deepEqual(walk(1).sort(), [...new Set(FLOWER_SPECIMENS.map((s) => s.ho))].sort());
});

// Mỗi câu của khoá viết lại thành điều kiện trên đáp án phiếu: đi theo đặc điểm thật của loài phải ra đúng họ của loài đó.
test('khoá định họ: đặc điểm của từng loài dẫn tới đúng họ của nó', () => {
  const co = (v, ...x) => (v || []).some((y) => x.includes(y)), mau3 = (d) => co(d.P, '3+3', '(3+3)') || co(d.K, '(3)', '3', '3+3');
  const HOI = {
    1: (d) => d.A[0] === '(5)' && d.bau === 'duoi', 2: mau3, 3: (d) => d.A[0] === '3+3' && d.doiXung === 'deu' && d.bau === 'tren',
    4: (d) => d.bau === 'duoi', 5: (d) => d.gioi !== 'luong' && d.G[0] === '(3)', 6: (d) => d.G[0] === '∞', 7: (d, s) => d.A[0] === '(∞)' && !!s.bo['dai-phu'],
    8: (d) => /^\(/.test(d.C[0]), 9: (d) => [d.doiXung].flat()[0] === 'khong-deu' && d.A[0] === '4' && d.o[0] === '4', 10: (d) => d.G[0] === '2',
    11: (d) => d.C[0] === '4' && d.A[0] === '2+4', 12: (d) => d.A[0] === '(9)+1', 13: (d, s) => !!s.bo.dia && d.G[0] !== '1', 14: (d) => d.A[0] === '3',
    15: (d) => d.K?.[0] === '0' && d.C[0] === '0', 16: (d, s) => !!s.bo.mo, 17: (d) => d.gioi !== 'luong', 18: (d) => d.bau === 'duoi', 19: (d) => d.A[0] === '3+3+3',
    20: (d) => d.C[0] === '0', 21: (d) => d.C[0] === '(5)', 22: (d, s) => s.canh.so === 'tan' && s.qua.dap.loai[0] === 'mong', 23: (d) => d.gioi !== 'luong',
    24: (d, s) => s.canh.so === 'bong-bac',
  };
  const by = new Map(FLOWER_KEY.buoc.map((b) => [b.id, b]));
  assert.deepEqual(Object.keys(HOI).map(Number).sort((a, b) => a - b), [...by.keys()].sort((a, b) => a - b));
  for (const s of FLOWER_SPECIMENS) { let d = 1; while (typeof d === 'number') d = by.get(d)[HOI[d](s.dap, s) ? 'a' : 'b'][1]; assert.equal(d, s.ho, `${s.ten}: khoá ra ${d}`); }
});

// Hoa thức họ in trong Giáo trình Lý thuyết Thực vật dược (Cao đẳng Y tế Hà Nội), bài 6 và hình 4.4: cách viết đó luôn phải được tính đúng.
test('hoa thức theo giáo trình được phiếu chấp nhận', () => {
  const GT = {
    Nelumbonaceae: ['deu', { K: '2', C: '∞', A: '∞', G: '∞' }, 'tren'], Rosaceae: ['deu', { K: '5', C: '5', A: '∞', G: '1' }, 'tren'],
    Fabaceae: ['khong-deu', { K: '(5)', C: '5', A: '(9)+1', G: '1' }, 'tren'], Rutaceae: ['deu', { K: '4', C: '4', A: '(∞)', G: '(∞)' }, 'tren'],
    Solanaceae: ['deu', { K: '(5)', C: '(5)', A: '5', G: '(2)' }, 'tren'], Lamiaceae: ['khong-deu', { K: '(5)', C: '(5)', A: '4', G: '(2)' }, 'tren'],
    Apiaceae: ['deu', { K: '5', C: '5', A: '5', G: '(2)' }, 'duoi'], Asteraceae: ['khong-deu', { K: '∞', C: '(5)', A: '(5)', G: '(2)' }, 'duoi'],
    Zingiberaceae: ['khong-deu', { K: '(3)', C: '(3)', A: '1', G: '(3)' }, 'duoi'], Iridaceae: ['khong-deu', { P: '(3+3)', A: '3', G: '(3)' }, 'duoi'],
    Lauraceae: ['deu', { K: '3+3', C: '0', A: '3+3+3+3', G: '1' }, 'tren'], Polygonaceae: ['deu', { K: '5', C: '0', A: '8', G: '(3)' }, 'tren'],
    Moraceae: ['deu', { K: '4', C: '0', A: '0', G: '(2)' }, 'tren'], Rubiaceae: ['deu', { K: '5', C: '(5)', A: '5', G: '(2)' }, 'duoi'],
    Araliaceae: ['deu', { K: '5', C: '5', A: '5', G: '(2)' }, 'duoi'], Araceae: ['deu', { K: '0', C: '0', G: '(2)' }, 'tren'],
    Dioscoreaceae: ['deu', { P: '(3+3)', A: '0', G: '(3)' }, 'duoi'], Arecaceae: ['deu', { P: '3+3', A: '0', G: '3' }, 'tren'],
    Poaceae: ['khong-deu', { K: '3', C: '2', A: '3', G: '(2)' }, 'tren'],
  };
  for (const [ho, [dx, ct, bau]] of Object.entries(GT)) {
    for (const { id, dap } of FLOWER_SPECIMENS.filter((s) => s.ho === ho)) {
      assert.ok([dap.doiXung].flat().includes(dx) && dap.bau === bau, `${id}: đối xứng hoặc vị trí bầu`);
      for (const [k, v] of Object.entries(ct)) assert.ok(dap[k]?.includes(v), `${id}: ${k}${v} chưa được chấp nhận`);
    }
  }
});

test('mỗi loài có quả và hạt, mọi bộ phận trong mô hình đều có tên', () => {
  const LUA = { loai: ['dai', 'nang', 'dau', 'cai', 'be', 'be-doi', 'hach-nho', 'cam', 'bi', 'hach', 'tu', 'mong', 'thoc', 'kep'], vo: ['kho', 'nac'], mo: ['co', 'khong'], soHat: ['1', '2', 'vai', 'nhieu'], phu: ['khong', 'mong', 'ao-hat', 'canh'], noiNhu: ['co', 'khong'], laMam: ['1', '2'] };
  // tên bộ phận của từng hàm dựng: khoi('…') hoặc part: '…'; các hạt dựng bằng hat({…}) có thêm vỏ hạt, nội nhũ, lá mầm, phôi
  const than = (ten) => {
    for (const t of [quaHat, quaHat2, quaHat3]) {
      let i = t.indexOf(`function ${ten}(`); if (i >= 0) return t.slice(i, t.indexOf('\n}', i));
      i = t.indexOf(`const ${ten} = () =>`); if (i >= 0) return t.slice(i, t.indexOf('\n', i));
    }
    assert.fail(`không thấy hàm dựng ${ten}`);
  };
  const HAM = Object.fromEntries([...[quaHat, quaHat2, quaHat3].map((t) => t.slice(t.indexOf('Object.assign(FLOWERS'))).join('\n').matchAll(/'([\w-]+:[\w-]+)': (\w+)/g)].map((m) => [m[1], m[2]]));
  for (const s of FLOWER_SPECIMENS) {
    const q = s.qua; assert.ok(q?.ten && q.mo && q.hat && q.nguon.length, `${s.id}: thiếu mô tả quả, hạt`);
    for (const k of ['loai', 'laMam']) assert.ok(q.dap[k]?.length, `${s.id}: thiếu ${k}`);
    for (const [k, v] of Object.entries(q.dap)) v.forEach((x) => assert.ok(LUA[k]?.includes(x), `${s.id}: ${k}=${x} không có trong lựa chọn`));
    assert.equal(q.dap.laMam[0], s.lop === 'lớp Hành' ? '1' : '2', `${s.id}: số lá mầm lệch với lớp`);
    for (const v of [q.mau || 'qua', 'hat']) {
      const src = than(HAM[`${s.id}:${v}`]), parts = [...src.matchAll(/khoi\('([\w-]+)'|part: '([\w-]+)'|haiNua\(b, '([\w-]+)'|, '(la-mam)'\]/g)].map((m) => m[1] || m[2] || m[3] || m[4]);
      if (/\.cuong\(/.test(src)) parts.push('cuong'); if (/hat\(\{/.test(src)) { parts.push('vo-hat'); if (/nhu: /.test(src)) parts.push('noi-nhu'); if (/phoi: /.test(src)) parts.push('phoi'); if (/la: /.test(src)) parts.push('la-mam'); if (/truc: /.test(src)) parts.push('choi-re'); }
      assert.ok(parts.length, `${s.id}:${v}: không đọc được bộ phận`);
      parts.forEach((x) => assert.ok(q.bo[x], `${s.id}:${v}: bộ phận ${x} chưa có tên`));
    }
  }
});

test('hoa của các loài thêm: mọi bộ phận gắp được đều có tên', () => {
  for (const [src2, ds] of [[doc('flowers-2'), FLOWER_SPECIMENS.slice(15, 24)], [src3, FLOWER_SPECIMENS.slice(24)]]) {
  const HAM = Object.fromEntries([...src2.slice(src2.indexOf('Object.assign(FLOWERS')).matchAll(/'?([\w-]+)'?: (\w+)/g)].map((m) => [m[1], m[2]]));
  for (const s of ds) {
    const i = src2.indexOf(`function ${HAM[s.id] || s.id}(`); assert.ok(i >= 0, `${s.id}: không thấy hàm dựng`);
    const t = src2.slice(i, src2.indexOf('\n}', i)), parts = new Set([...t.matchAll(/part: (?:[^',{}]*\? )?'([\w-]+)'(?: : '([\w-]+)')?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean)); if (/nhiRoi\(/.test(t)) parts.add('nhi');
    assert.ok(parts.size > 2, `${s.id}: không đọc được bộ phận`); parts.forEach((x) => assert.ok(s.bo[x], `${s.id}: bộ phận ${x} chưa có tên`));
  }
  }
});

test('gắp bao hoa hay tràng không kéo theo nhị: nhị luôn là phần riêng', () => {
  assert.ok(!/b\.sub\(|userData\.sub = /.test(src + src2 + src3), 'còn mẫu ghép nhị vào bộ phận khác');
  assert.equal([...src.matchAll(/b\.nhiDinh\('/g)].length, 1, 'chỉ cúc có bao phấn dính nhau trên ống tràng');
  assert.equal([...src.matchAll(/b\.nhiRoi\('/g)].length, 4, 'dừa cạn, cà độc dược, ích mẫu, lay ơn: nhị rời, gắp từng cái');
});

test('mọi bộ phận trên cành của bốn loài thêm đều có nhãn', () => {
  const trang = readFileSync(new URL('../../web-next/app/phan-tich-hoa/page.tsx', import.meta.url), 'utf8'), nhan = trang.slice(trang.indexOf('const TREN_CANH:'), trang.indexOf('const LUA:'));
  const parts = new Set([...canh3.matchAll(/part: '([\w-]+)'/g), ...canh3.matchAll(/\bdat\('([\w-]+)'/g)].map((m) => m[1]));
  assert.ok(parts.size > 8); parts.forEach((x) => assert.ok(nhan.includes(`'${x}': '`) || nhan.includes(` ${x}: '`), `thiếu nhãn ${x}`));
});
