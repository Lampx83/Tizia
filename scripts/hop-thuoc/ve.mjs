// Bộ nét vẽ mặt hộp thuốc mô phỏng (SVG). Khung rộng 600, chữ tự co theo bề rộng tối đa.
const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const RONG = { n: .46, p: .5, s: .5, g: .53 };
/** Chữ. o: b đậm · k rất đậm · i nghiêng · s Times · g Georgia · n Arial Narrow · p Impact · r tròn · m giữa · e cuối */
export function t(x, y, s, c, txt, o = '', max = 0) {
  const f = o.includes('s') ? 'Times New Roman' : o.includes('g') ? 'Georgia' : o.includes('n') ? 'Arial Narrow' : o.includes('p') ? 'Impact' : o.includes('r') ? 'Arial Rounded MT Bold' : 'Arial';
  const kr = RONG[[...o].find((k) => RONG[k])] || .54, k = kr * (/[bk]/.test(o) ? 1.08 : 1) * (txt === txt.toUpperCase() && !o.includes('p') ? 1.2 : 1);
  if (max && txt.length * s * k > max) s = max / (txt.length * k);
  return `<text x="${x}" y="${y}" font-family="${f}" font-size="${s.toFixed(1)}" fill="${c}" ${o.includes('k') ? 'font-weight="900"' : o.includes('b') ? 'font-weight="700"' : ''} ${o.includes('i') ? 'font-style="italic"' : ''} ${o.includes('m') ? 'text-anchor="middle"' : o.includes('e') ? 'text-anchor="end"' : ''}>${X(txt)}</text>`;
}
export const r = (x, y, w, h, f, rx = 0, st = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${st}/>`;
export const p = (d, f = 'none', st = 'none', sw = 0) => `<path d="${d}" fill="${f}" stroke="${st}" stroke-width="${sw}"/>`;
export const o = (x, y, a, f, st = 'none', sw = 0, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${st}" stroke-width="${sw}"/>`;
let _g = 0;
/** Dải chuyển màu: trả về [định nghĩa, url]. doc=true thì chuyển theo chiều dọc. */
export function cm(ds, doc = false) { const id = 'g' + ++_g; return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="${doc ? 0 : 1}" y2="${doc ? 1 : 0}">${ds.map((c, i) => `<stop offset="${i / (ds.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`, `url(#${id})`]; }
/** Dòng chữ nhỏ li ti (thành phần, nơi sản xuất) chỉ để giống hộp thật. */
export function li(x, y, w, n, c = '#777', b = 9) { let s = ''; for (let i = 0; i < n; i++) { let a = x; const het = x + w * (i === n - 1 ? .55 : .88 + (i * 37 % 12) / 100); while (a < het) { const l = 8 + (a * 7 + i * 13) % 22; s += r(a.toFixed(0), y + i * b, l.toFixed(0), 3, c, 1, 'opacity=".62"'); a += l + 4; } } return s; }
/** Loại của hộp đang vẽ ('rx' | 'otc'), dung.mjs đặt theo danh mục trước mỗi hộp. */
export const loai = { nay: 'rx' };
/** Dấu ℞ chỉ in trên hộp thuốc kê đơn; hộp không kê đơn chỉ in dòng chữ dạng bào chế (nếu có). */
export const rx = (x, y, c = '#333', s = 15, txt = '') => loai.nay === 'rx' ? r(x, y - s * .95, s * 1.25, s * 1.2, 'none', 2, `stroke="${c}" stroke-width="1.3"`) + t(x + s * .16, y, s * .85, c, '℞', 'b') + t(x + s * 1.6, y, s, c, 'Thuốc kê đơn' + (txt ? ' · ' + txt : '')) : txt ? t(x, y, s, c, txt) : '';
export const gmp = (x, y, c = '#a03050', s = 13) => r(x, y - s, s * 5.6, s * 1.45, 'none', s * .6, `stroke="${c}" stroke-width="1.2"`) + t(x + s * 2.8, y, s * .85, c, 'GMP-WHO', 'bm');
export const ong = (x, y, h, c = '#5aa', nuoc = '#cfe8f5') => p(`M${x - h * .05},${y - h} q${h * .05},-${h * .06} ${h * .1},0 l${h * .02},${h * .24} q0,${h * .06} ${h * .06},${h * .1} v${h * .6} q0,${h * .05} -${h * .05},${h * .05} h-${h * .16} q-${h * .05},0 -${h * .05},-${h * .05} v-${h * .6} q${h * .06},-${h * .04} ${h * .06},-${h * .1} z`, nuoc, c, 1.6);
export const vien = (x, y, l, a, b, g = 0) => `<g transform="translate(${x},${y}) rotate(${g})">${p(`M0,${-l * .18} H${-l * .32} a${l * .18},${l * .18} 0 0 0 0,${l * .36} H0 z`, a)}${p(`M0,${-l * .18} H${l * .32} a${l * .18},${l * .18} 0 0 1 0,${l * .36} H0 z`, b)}${r(-l * .4, -l * .11, l * .8, l * .06, '#fff', l * .03, 'opacity=".45"')}</g>`;
export const vp = (x, y, s = 34) => p(`M${x},${y - s} l${s * .62},${s * .55} l-${s * .62},${s * .55} l-${s * .62},-${s * .55} z`, '#1c4fa0') + t(x, y - s * .3, s * .42, '#fff', 'VP', 'bm') + t(x, y + s * .42, s * .3, '#c0272d', 'VINPHACO', 'bm');
export const mkp = (x, y, s = 24, c = '#b32020') => p(`M${x},${y - s} q${s},${s * .2} ${s},${s} q-${s * .1},${s * .9} -${s},${s} q-${s * .9},-${s * .1} -${s},-${s} q0,-${s * .8} ${s},-${s} z`, '#fff', c, 2) + t(x, y + s * .28, s * .72, c, 'MKP', 'bm');
export const dhg = (x, y) => r(x, y, 84, 22, '#0b78c4', 2) + t(x + 42, y + 16, 12, '#fff', 'DHG PHARMA', 'm') + r(x + 90, y, 52, 22, 'none', 6, 'stroke="#0b78c4" stroke-width="1.5"') + t(x + 116, y + 16, 12, '#0b78c4', 'GMP', 'bim');
export const stl = (x, y, c = '#d3222a', s = 24) => p(`M${x},${y - s * .75} l${s * .42},${s * .3} l${s * .42},-${s * .3} v${s * .55} l-${s * .42},${s * .32} l-${s * .42},-${s * .32} z`, c) + t(x + s * 1.05, y, s, c, 'STELLA', 'k');
/** Hoa văn dải lượn của hộp Stella (khối bên trái). */
export function luon(x, y, w, h, ds, nen = '#fff', n = 4) { let s = r(x, y, w, h, nen); const b = w / n; for (let i = 0; i < n; i++) { const cx = x + b * (i + .5), a = b * .47, z = b * .13, k = h / 3; let L = `M${cx - (i % 2 ? z : a)},${y}`, R = ''; for (let j = 0; j < 3; j++) { const v = (i + j) % 2 ? a : z, y1 = y + k * (j + 1), y0 = y + k * j; L += ` C${cx - ((i + j) % 2 ? z : a)},${y0 + k * .5} ${cx - v},${y1 - k * .5} ${cx - v},${y1}`; R = ` C${cx + v},${y1 - k * .5} ${cx + ((i + j) % 2 ? z : a)},${y0 + k * .5} ${cx + ((i + j) % 2 ? z : a)},${y0}` + R; } s += p(L + ` H${cx + ((i + 2) % 2 ? a : z)}` + R + ' z', ds[i % ds.length]); } return s; }
export function hinh(x, y, w, h, ds, nen) { let s = r(x, y, w, h, nen); const n = 3, b = w / n, m = Math.ceil(h / b); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const X0 = x + i * b, Y0 = y + j * b, c = ds[(i * 2 + j) % ds.length], k = (i + j * 2) % 4; if (Y0 + b > y + h + 1) continue; s += k === 0 ? o(X0 + b / 2, Y0 + b / 2, b * .46, c) : k === 1 ? p(`M${X0},${Y0} h${b} a${b},${b} 0 0 1 -${b},${b} z`, c) : k === 2 ? p(`M${X0},${Y0 + b} v-${b} a${b},${b} 0 0 1 ${b},${b} z`, c) : p(`M${X0},${Y0} h${b} v${b * .5} h-${b} z`, c); } return s; }
export function zic(x, y, w, h, ds) { let s = ''; const n = 5, b = w / n, k = h / 6; for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) s += p(`M${x + i * b},${y + j * k + k} l${b},-${k * 1.6} v${k * .9} l-${b},${k * 1.6} z`, ds[(i + j) % ds.length]); return s; }
/** Hộp Stella kiểu mới: khối hoa văn trái, tên phải. */
export function stella(ten, mg, hc, qc, ds, nen = '#fff', H = 290, kieu = luon, chu = '#d3222a') {
  const dg = ten.split('|');
  return [600, H, '#fdfcfb', kieu(0, 0, 226, H, ds, nen), rx(252, 34, chu, 13), ...dg.map((d, i) => t(252, 80 + i * 40, 36, chu, d, 'b', 325)),
    t(252, 48 + dg.length * 40 + 24, 24, chu, mg, 'b', 80), r(336, 54 + dg.length * 40, 1.5, 58, chu), t(348, 48 + dg.length * 40 + 20, 17, '#444', hc, 'b', 235), r(348, 80 + dg.length * 40, 228, 1.2, chu), t(348, 100 + dg.length * 40, 14, '#555', qc, '', 230), stl(452, H - 20, chu)];
}
/** Hộp STADA kiểu cũ: nền trắng, dải màu dưới, tên lớn. */
export function stada(ten, mg, qc, c1, c2, H = 330) { const [g, u] = cm(['#fff', '#fff', c2], true); return [600, H, '#fff', g, r(0, 0, 600, H, u), p(`M0,0 H190 Q90,${H * .35} 0,${H * .5} z`, c1), rx(210, 38, '#444', 14), t(300, H * .45, 60, '#c8102e', ten, 'bm', 540), t(300, H * .45 + 50, 34, '#1f3f93', mg, 'bm'), t(24, H - 30, 17, '#444', qc), p(`M455,${H - 44} q60,-18 122,0`, 'none', '#2a5caa', 3), t(516, H - 22, 26, '#1f3f93', 'STADA', 'gm'), li(24, H * .72, 220, 3)]; }
export const V = '#fff';
