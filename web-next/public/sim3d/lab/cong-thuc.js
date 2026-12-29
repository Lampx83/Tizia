// Viết công thức gọn rồi đổi sang MathML để trình duyệt tự dựng (không cần thư viện ngoài).
//   \frac{a}{b}  \sqrt{x}  \vec{B}  \bar{x}  \t{chữ thường}  \sin \cos \ln \lg \max  x_1  x^2  x_1^2  \; khoảng trắng
const THOAT = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }, th = (s) => s.replace(/[&<>]/g, (c) => THOAT[c]), HAM = ['sin', 'cos', 'tan', 'ln', 'lg', 'exp', 'max', 'min'];
export function congThuc(s) {
  let i = 0;
  const nhom = () => { if (s[i] === '{') { i++; const r = day('}'); i++; return r; } return mot(); };
  const mot = () => {
    const c = s[i];
    if (c === '{') return nhom();
    if (c === '\\') {
      i++; if (s[i] === ';') { i++; return '<mspace width="0.3em"></mspace>'; } let t = ''; while (/[a-z]/i.test(s[i] || '')) t += s[i++];
      if (t === 'frac') { const a = nhom(), b = nhom(); return `<mfrac>${a}${b}</mfrac>`; }
      if (t === 'sqrt') return `<msqrt>${nhom()}</msqrt>`;
      if (t === 'vec') return `<mover accent="true">${nhom()}<mo stretchy="false">→</mo></mover>`;
      if (t === 'bar') return `<mover accent="true">${nhom()}<mo stretchy="true">¯</mo></mover>`;
      if (t === 't') { let q = ''; i++; while (s[i] !== '}') q += s[i++]; i++; return `<mtext>${th(q).replace(/^ | $/g, '\u00a0')}</mtext>`; }
      if (HAM.includes(t)) return `<mrow><mi>${t}</mi><mspace width="0.12em"></mspace></mrow>`;
      throw new Error(`Không hiểu \\${t}`);
    }
    if (/\d/.test(c)) { let t = ''; while (/[\d,]/.test(s[i] || '') && !(s[i] === ',' && !/\d/.test(s[i + 1] || ''))) t += s[i++]; return `<mn>${t}</mn>`; }
    i++; if (/\p{L}/u.test(c) || c === '∞') return `<mi>${c}</mi>`;
    return `<mo${'()|[]'.includes(c) ? ' stretchy="false"' : ''}>${th(c)}</mo>`;
  };
  const day = (het) => {
    let r = '', n = 0; while (i < s.length && s[i] !== het) { if (s[i] === ' ') { i++; continue; } let q = mot(), a = null, b = null; const lon = /<mo>[Σ∮∫]<\/mo>$/.test(q); while (s[i] === '_' || s[i] === '^') { const k = s[i++]; if (k === '_') a = nhom(); else b = nhom(); } if (a && b) q = lon && q.includes('Σ') ? `<munderover>${q}${a}${b}</munderover>` : `<msubsup>${q}${a}${b}</msubsup>`; else if (a) q = lon && q.includes('Σ') ? `<munder>${q}${a}</munder>` : `<msub>${q}${a}</msub>`; else if (b) q = `<msup>${q}${b}</msup>`; r += q; n++; }
    return n === 1 ? r : `<mrow>${r}</mrow>`;
  };
  return `<math display="block">${day(undefined)}</math>`;
}
/** Số viết kiểu khoa học khi quá lớn hoặc quá nhỏ: 1,23·10^{-6}. */
export function soKH(v, cs = 3) {
  if (!Number.isFinite(v)) return '0'; if (v === 0) return '0'; const a = Math.abs(v), e = Math.floor(Math.log10(a)); if (e >= -2 && e < 5) return v.toFixed(Math.max(0, cs - 1 - e)).replace('.', ',').replace('-', '−');
  let m = v / 10 ** e, x = e; if (Math.abs(+m.toFixed(cs - 1)) >= 10) { m /= 10; x++; } return `${m.toFixed(cs - 1).replace('.', ',').replace('-', '−')}·10^{${String(x).replace('-', '−')}}`;
}
/** Đường thẳng khớp nhất y = a·x + b theo bình phương tối thiểu, kèm sai số chuẩn của a, b và hệ số xác định r². */
export function hoiQuy(P) {
  const n = P.length; if (n < 2) return null; let sx = 0, sy = 0; for (const [x, y] of P) { sx += x; sy += y; } const mx = sx / n, my = sy / n; let xx = 0, xy = 0, yy = 0; for (const [x, y] of P) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; }
  if (xx < 1e-30 * (1 + mx * mx)) return null; const a = xy / xx, b = my - a * mx; let du = 0; for (const [x, y] of P) du += (y - a * x - b) ** 2; const s2 = n > 2 ? du / (n - 2) : 0;
  return { a, b, sa: Math.sqrt(s2 / xx), sb: Math.sqrt(s2 * (1 / n + mx * mx / xx)), r2: yy > 0 ? 1 - du / yy : 1, n };
}
