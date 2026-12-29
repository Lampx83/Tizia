// Số liệu và quy tắc phản ứng của kim loại cho phòng Hoá học phổ thông. Thuần số, có kiểm tra tự động.
// E: thế điện cực chuẩn (V) ở 25 °C; H: nhiệt tạo thành chuẩn của ion trong nước (kJ/mol); M: g/mol.
export const KL = {
  K: { ten: 'Kali', M: 39.1, E: -2.93, z: 1, H: -252.4 }, Ca: { ten: 'Calcium', M: 40.08, E: -2.87, z: 2, H: -542.8 }, Na: { ten: 'Sodium', M: 22.99, E: -2.71, z: 1, H: -240.1 }, Mg: { ten: 'Magnesium', M: 24.31, E: -2.37, z: 2, H: -466.9 },
  Al: { ten: 'Nhôm', M: 26.98, E: -1.66, z: 3, H: -538.4 }, Zn: { ten: 'Kẽm', M: 65.38, E: -0.76, z: 2, H: -153.9 }, Fe: { ten: 'Sắt', M: 55.85, E: -0.44, z: 2, H: -89.1 }, Cu: { ten: 'Đồng', M: 63.55, E: 0.34, z: 2, H: 64.8 }, Ag: { ten: 'Bạc', M: 107.87, E: 0.8, z: 1, H: 105.6 },
};
const H_OH = -230, H_H2O = -285.8, uoc = (a, b) => (b ? uoc(b, a % b) : a), so = (n) => (n === 1 ? '' : n);
export const VMOL = 24.79;                                  // lít/mol ở 25 °C, 1 bar (đkc)
export const DD = { nuoc: { ten: 'Nước' }, axit: { ten: 'HCl', ion: null, c: 0.5 }, dong: { ten: 'CuSO₄', ion: 'Cu', c: 0.5 }, bac: { ten: 'AgNO₃', ion: 'Ag', c: 0.1 } };
const MUOI = { axit: { goc: 'Cl', h: 1 }, dong: { goc: 'SO4', h: 2 }, bac: { goc: 'NO3', h: 1 } };
/** Công thức muối của kim loại hoá trị z với gốc hoá trị h. */
export const muoi = (kl, dd) => { const { goc, h } = MUOI[dd], z = KL[kl].z, u = uoc(z, h), a = h / u, b = z / u; return `${kl}${a > 1 ? a : ''}${b > 1 ? (/\d|[A-Z].*[A-Z]/.test(goc) ? `(${goc})${b}` : goc + b) : goc}`; };
/** null nếu không phản ứng; pt: phương trình; kH: kJ trên một mol kim loại; e: [mol kim loại, mol chất trong dung dịch, mol H₂]. */
export function phanUng(kl, dd) {
  const k = KL[kl], z = k.z, manh = kl === 'K' || kl === 'Na' || kl === 'Ca';
  if (dd === 'nuoc') { if (!manh) return null; const a = z === 1 ? 2 : 1; return { loai: 'nuoc', khi: true, pt: `${so(a)}${kl} + 2H2O → ${so(a)}${z > 1 ? `${kl}(OH)2` : `${kl}OH`} + H2`, e: [a, 0, 1], dH: k.H + z * H_OH - z * H_H2O }; }
  if (dd === 'axit') { if (k.E >= 0) return null; const a = z % 2 ? 2 : 1, b = a * z; return { loai: 'axit', nguyHiem: kl === 'K' || kl === 'Na', khi: true, pt: `${so(a)}${kl} + ${so(b)}HCl → ${so(a)}${muoi(kl, dd)} + ${so(b / 2)}H2`, e: [a, b, b / 2], dH: k.H }; }
  const I = DD[dd].ion, n = KL[I]; if (manh) { if (dd !== 'dong') return null; const a = z === 1 ? 2 : 1; return { loai: 'ketTua', khi: true, pt: `${so(a)}${kl} + 2H2O + CuSO4 → Cu(OH)2 + ${muoi(kl, dd)} + H2`, e: [a, 1, 1], dH: k.H + z * H_OH - z * H_H2O }; }
  if (k.E >= n.E) return null; const u = z * n.z / uoc(z, n.z), a = u / z, b = u / n.z, soMuoi = (() => { const m = muoi(kl, dd), t = m.match(new RegExp(`^${kl}(\\d*)`)); return a / (+t[1] || 1); })();
  return { loai: 'muoi', khi: false, bam: I, pt: `${so(a)}${kl} + ${so(b)}${muoi(I, dd)} → ${so(soMuoi)}${muoi(kl, dd)} + ${so(b)}${I}`, e: [a, b, 0], dH: k.H - n.H * b / a };
}
/** Đếm nguyên tử trong một vế để kiểm phương trình đã cân bằng. */
export function dem(ve) {
  const D = {}; for (const c of ve.split('+').map((x) => x.trim())) { const [, h, f] = c.match(/^(\d*)(.+)$/), n = +h || 1; const di = (s, k) => { const r = /\(([^)]+)\)(\d*)|([A-Z][a-z]?)(\d*)/g; let m; while ((m = r.exec(s))) if (m[1]) di(m[1], k * (+m[2] || 1)); else D[m[3]] = (D[m[3]] || 0) + k * (+m[4] || 1); }; di(f, n); } return D;
}
/** Lượng chất phản ứng tối đa (mol kim loại), khí H₂ (mL) và độ tăng nhiệt độ (°C) với m gam kim loại trong V mL dung dịch. */
export function tinh(kl, dd, m, V = 50) {
  const p = phanUng(kl, dd); if (!p) return { p: null, n: 0, khi: 0, dT: 0 }; const nk = m / KL[kl].M, nd = p.e[1] ? (DD[dd].c || 0) * V / 1000 / p.e[1] * p.e[0] : Infinity, n = p.loai === 'ketTua' ? nk : Math.min(nk, nd);
  return { p, n, khi: n / p.e[0] * p.e[2] * VMOL * 1000, dT: -p.dH * n * 1000 / (4.18 * V) };
}
/** Đổi phương trình viết thường sang cú pháp của cong-thuc.js. */
export const vietPT = (s) => s.split('→').map((v) => v.trim().split(' + ').map((c) => { const [, h, f] = c.match(/^(\d*)(.+)$/); return h + f.replace(/[A-Z][a-z]?|\d+|[()]/g, (x) => (/\d/.test(x) ? `_{${x}}` : `\\t{${x}}`)); }).join('+')).join('→');
export const LUA = { Li: ['LiCl', 'đỏ tía', '#e8203a'], Na: ['NaCl', 'vàng', '#ffb400'], K: ['KCl', 'tím nhạt', '#b48cf0'], Ca: ['CaCl₂', 'đỏ cam', '#ff5a1e'], Ba: ['BaCl₂', 'lục vàng', '#a4e04a'], Cu: ['CuCl₂', 'xanh lục', '#20cf9a'] };

// ── tốc độ phản ứng, cân bằng ── hằng số tốc độ của đá vôi + axit là minh hoạ; NO₂ ⇌ N₂O₄ dùng số liệu nhiệt động học thật
const RK = 8.314;
/** Hệ số Arrhenius so với 25 °C. */
export const arrhenius = (Ea, T) => Math.exp(-Ea / RK * (1 / T - 1 / 298.15));
export const HAT = { cuc: ['Cục to', 1], hat: ['Hạt nhỏ', 3.2], bot: ['Bột', 12] };
/** Một bước dt (s) của CaCO₃ + 2HCl. s = { m: mol CaCO₃ còn, h: mol HCl còn }, V lít. Tốc độ ∝ diện tích bề mặt × [H⁺]. */
export function buocDaVoi(s, { V = 0.05, hat = 'cuc', T = 298.15, m0 }, dt) { const S = HAT[hat][1] * (s.m / m0) ** (2 / 3), r = 0.0000375 * S * (s.h / V) * arrhenius(45000, T) * dt, d = Math.min(r, s.m, s.h / 2); s.m -= d; s.h -= 2 * d; return d; }
/** Hằng số tốc độ (1/s) phân huỷ H₂O₂: không xúc tác Ea 75 kJ/mol, có MnO₂ Ea 58 kJ/mol. */
export const kH2O2 = (xt, T) => (xt ? 0.02 * arrhenius(58000, T) : 2e-6 * arrhenius(75000, T));
/** N₂O₄ ⇌ 2NO₂: ΔH = 57,2 kJ/mol, ΔS = 175,8 J/(mol·K). Kp theo bar. */
export const kpNO2 = (T) => Math.exp(-57200 / (RK * T) + 175.8 / RK);
export const kcNO2 = (T) => kpNO2(T) / (0.08314 * T);
/** Cân bằng khi có nt mol nguyên tử N trong V lít: { no2, n2o4 } mol/L. */
export function canBangNO2(nt, V, T) { const K = kcNO2(T), c = nt / V, x = (-K + Math.sqrt(K * K + 8 * K * c)) / 4; return { no2: x, n2o4: (c - x) / 2 }; }
