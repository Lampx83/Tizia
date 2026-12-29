// Dựng mặt hộp mô phỏng: node scripts/hop-thuoc/dung.mjs <thư mục ra> → <slug>.png (mặt trước phẳng). Sau đó chạy ghep.py để ghép thành hộp ba mặt.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../../web-next/package.json', import.meta.url))('sharp');
import { loai, rx } from './ve.mjs';
const LOAI = JSON.parse(fs.readFileSync(new URL('loai.json', import.meta.url)));   // tên → 'rx' | 'otc', xuất từ danh mục trên hệ thống
export const slug = (n) => n.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// Hộp kê đơn mà mẫu vẽ chưa có dấu ℞: đặt thêm ở chỗ trống [x, y, màu, cỡ]
const THEM_RX = { 'Vit B6 H100ô Vĩnh Phúc': [240, 46, '#fff'], 'Vitamin C 500/5ml TI H100ô Pharbaco': [230, 48, '#444'], 'Dimedrol TI H100ô Vĩnh Phúc': [28, 336, '#333', 14],
  'Alvesin 40 TI L500ml Berlin-Chemie': [44, 282, '#444', 11], 'Glucose 5% L500ml Fresenius Kabi Bidiphar': [50, 316, '#444', 12], 'NaCl 0,9% L500ml Bình Định': [50, 314, '#444', 12],
  'Ringer lactate L500ml Bình Định': [50, 314, '#444', 12], 'Morihepamin TI Túi200ml AY Pharmaceuticals': [92, 144, '#444', 13], 'Newchoice NE H28v Nam Hà': [22, 36, '#fff'],
  'Progestogel 1% TU80g Besins': [26, 20, '#444', 12], 'Progesterone 25mg/1ml TI H10ô Rotexmedica': [270, 62, '#fff'], 'Sustanon 250 TI H1ô Aspen': [74, 48, '#444'],
  'Klamentin 500/62.5 H24g Hậu Giang': [212, 38, '#444', 14], 'Cloramphenicol 0,4% L8ml Thephaco': [14, 82, '#1f3f93', 13], 'Spasmaverine 40NE H60v Sanofi': [120, 40, '#12508f'],
  'Babycanyl L60ml Hà Tây': [16, 66, '#12508f', 13], 'Nystafar 100.000IU G H10g Pharmedic': [20, 60, '#444', 14], 'Griseofulvin 5% TU10g Mekophar': [24, 40, '#444', 14] };
const ra = process.argv[2]; fs.mkdirSync(ra, { recursive: true }); let n = 0;
for (const f of ['mau-1.mjs', 'mau-2.mjs', 'mau-3.mjs', 'mau-4.mjs']) {
  if (!fs.existsSync(new URL(f, import.meta.url))) continue;
  const M = (await import('./' + f)).default;
  for (const [ten, ve] of Object.entries(M)) {
    loai.nay = LOAI[ten]; if (!loai.nay) { console.log('THIẾU PHÂN LOẠI', ten); continue; }
    const [w, h, nen, ...net] = ve(), trong = nen === 'trong';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${trong ? '' : `<rect width="${w}" height="${h}" fill="${nen}"/>`}${net.join('')}${loai.nay === 'rx' && THEM_RX[ten] ? rx(...THEM_RX[ten]) : ''}</svg>`;
    const coRx = /℞|kê đơn/.test(svg); if (coRx !== (loai.nay === 'rx')) console.log(loai.nay === 'rx' ? 'chưa có ℞:' : 'KHÔNG KÊ ĐƠN mà in ℞:', ten);
    try { await sharp(Buffer.from(svg), { density: 72 }).png().toFile(path.join(ra, slug(ten) + '.png')); n++; } catch (e) { console.log('LỖI', ten, e.message); }
  }
}
console.log('đã dựng', n);
