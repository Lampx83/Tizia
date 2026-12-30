// Phần dành cho sinh viên đại học trong Lab Vật lý đại cương: ngăn "Công thức" thay số trực tiếp theo núm đang chỉnh,
// và ngăn "Bảng đo" để ghi điểm đo, vẽ đồ thị, khớp đường thẳng, tải về làm báo cáo thí nghiệm. Mặc định gập lại.
import { so, abs, min, max } from './core.js?v=2';
import { congThuc, soKH, hoiQuy } from './cong-thuc.js?v=1';
export { soKH };
const e = (t, c, p, x) => { const q = document.createElement(t); if (c) q.className = c; if (x != null) q.textContent = x; p?.append(q); return q; };
const ngan = (L, ten) => { const d = e('details', 'tn-ngan', L.root.querySelector('.tn-dock')); e('summary', '', d, ten); d.addEventListener('toggle', () => { if (d.open) requestAnimationFrame(() => d.scrollIntoView({ block: 'start', behavior: L.calm ? 'auto' : 'smooth' })); }); return d; };

// ';;' ngắt công thức dài thành nhiều dòng cho vừa bề ngang ngăn
const dong = (s) => s.split(';;').map((x) => `<div>${congThuc(x)}</div>`).join('');

/** ds(): [{ ten, ct, thay: () => công thức đã thay số, y: lời giải thích ngắn, khi: () => có hiện không }] */
export function lyThuyet(L, ds) {
  const d = ngan(L, 'Công thức'), M = ds.map((q) => { const w = e('section', 'tn-ct', d); e('b', '', w, q.ten); e('div', 'tn-mt', w).innerHTML = dong(q.ct); const t = q.thay && e('div', 'tn-mt tn-thay', w); if (q.y) e('p', '', w, q.y); return { q, w, t, cu: '' }; });
  const lam = () => { if (!d.open) return; for (const m of M) { const h = !m.q.khi || m.q.khi(); if (m.w.hidden === h) m.w.hidden = !h; if (!h || !m.t) continue; const s = m.q.thay(); if (s !== m.cu) { m.cu = s; m.t.innerHTML = dong(s); } } };
  d.addEventListener('toggle', lam); const id = setInterval(lam, 250); L.on(window, 'pagehide', () => clearInterval(id)); return { el: d, lam, dung: () => clearInterval(id) };
}

const vach = (a, b, n = 5) => { const k = (b - a) / n, p = 10 ** Math.floor(Math.log10(k)), q = [1, 2, 2.5, 5, 10].find((x) => x * p >= k) * p, r = []; for (let v = Math.ceil(a / q - 1e-9) * q; v <= b + q * 1e-6; v += q) r.push(abs(v) < q * 1e-6 ? 0 : v); return r; };
const gon = (v) => { const a = abs(v); return a === 0 ? '0' : a >= 1e5 || a < 1e-3 ? v.toExponential(1).replace('.', ',') : String(+v.toPrecision(4)).replace('.', ','); }, am = (s) => s.replace('-', '−');
/** Các bài đo. ds: [{ ten, huong, x: [tên, đơn vị, () => số, chữ số], y: [...], sai: sai số tương đối, khoa: () => điều kiện giữ nguyên,
 *  duoc: () => true hoặc lời nhắc, cong: () => (x) => y lí thuyết, tuyen: { x: (x,y) => , y: (x,y) => , tenX, tenY, kq: (a, b, h) => chữ }, khi }] */
export function bangDo(L, ds) {
  const d = ngan(L, 'Bảng đo'), chon = e('div', 'tn-choice', d), huong = e('p', 'tn-huong', d), cv = e('canvas', 'tn-dothi', d), kq = e('p', 'tn-kq', d), nut = e('div', 'tn-nut', d), ghi = e('button', 'tn-btn tn-main', nut, 'Ghi điểm đo'), tai = e('button', 'tn-btn', nut, 'Tải bảng'), xoa = e('button', 'tn-btn', nut, 'Xoá'), bang = e('div', 'tn-bang', d); for (const b of [ghi, tai, xoa]) b.type = 'button'; cv.width = 600; cv.height = 380; const k = cv.getContext('2d'), so_ = new Map(ds.map((q) => [q, []])); let q = ds[0], cu = '';
  const nut2 = ds.map((x) => { const b = e('button', '', chon, x.ten); b.type = 'button'; b.onclick = () => { q = x; ve(true); }; return b; }), P = () => so_.get(q), hop = () => P().filter((p) => p.khoa === q.khoa());
  const nhieu = () => { let s = 0; for (let i = 0; i < 12; i++) s += Math.random(); return s - 6; };
  const ve = (het) => {
    const co = ds.filter((x) => !x.khi || x.khi()); if (!co.length) { d.hidden = true; return; } d.hidden = false; if (!co.includes(q)) q = co[0]; if (!d.open) return;
    const T = q.tuyen, G = hop(), kh = q.khoa(), dau = [ds.indexOf(q), kh, P().length, co.length].join('|'); if (!het && dau === cu) return; cu = dau;
    nut2.forEach((b, i) => { b.setAttribute('aria-pressed', ds[i] === q); b.style.display = co.includes(ds[i]) ? '' : 'none'; }); chon.style.display = co.length > 1 ? '' : 'none'; huong.textContent = q.huong;
    const D = T ? G.map((p) => [T.x(p.x, p.y), T.y(p.x, p.y)]) : G.map((p) => [p.x, p.y]), lt = q.cong?.(), [x0, x1] = q.vung(), LT = []; if (lt) for (let i = 0; i <= 80; i++) { const x = x0 + (x1 - x0) * i / 80, y = lt(x); if (Number.isFinite(y)) LT.push(T ? [T.x(x, y), T.y(x, y)] : [x, y]); }
    const X = [...LT, ...D].map((p) => p[0]), Y = [...LT, ...D].map((p) => p[1]); let a = min(...X), b = max(...X), c = min(...Y), f = max(...Y); if (!(b > a)) b = a + 1; if (!(f > c)) f = c + 1; if (c > 0 && c < f * 0.5) c = 0; if (a > 0 && a < b * 0.3) a = 0; const dy = (f - c) * 0.07; f += dy; if (c) c -= dy;
    const l = 74, r = 588, t = 34, u = 326, U = (v) => l + (v - a) / (b - a) * (r - l), V = (v) => u - (v - c) / (f - c) * (u - t);
    k.clearRect(0, 0, 600, 380); const st = getComputedStyle(L.root), muc = st.getPropertyValue('--ink').trim() || '#14303c', mo = st.getPropertyValue('--soft').trim() || '#53707c'; k.font = "500 19px 'Inter',system-ui,sans-serif"; k.lineWidth = 1.2; k.fillStyle = mo; k.strokeStyle = 'rgba(120,145,155,.32)';
    k.textAlign = 'center'; k.textBaseline = 'top'; for (const v of vach(a, b)) { k.beginPath(); k.moveTo(U(v), t); k.lineTo(U(v), u); k.stroke(); k.fillText(am(gon(v)), U(v), u + 7); } k.textAlign = 'right'; k.textBaseline = 'middle'; for (const v of vach(c, f)) { k.beginPath(); k.moveTo(l, V(v)); k.lineTo(r, V(v)); k.stroke(); k.fillText(am(gon(v)), l - 8, V(v)); }
    k.fillStyle = muc; k.textAlign = 'left'; k.textBaseline = 'top'; k.font = "600 20px 'Inter',system-ui,sans-serif"; k.fillText(T ? T.tenY : `${q.y[0]}${q.y[1] ? ` (${q.y[1]})` : ''}`, 6, 4); k.textAlign = 'right'; k.fillText(T ? T.tenX : `${q.x[0]}${q.x[1] ? ` (${q.x[1]})` : ''}`, r, u + 30);
    k.save(); k.beginPath(); k.rect(l, t, r - l, u - t); k.clip(); if (LT.length) { k.strokeStyle = '#1f8aa8'; k.lineWidth = 3; k.beginPath(); LT.forEach((p) => k.lineTo(U(p[0]), V(p[1]))); k.stroke(); }
    const h = T && D.length > 2 ? hoiQuy(D) : null; if (h) { k.strokeStyle = '#e07b2a'; k.setLineDash([10, 7]); k.lineWidth = 3; k.beginPath(); k.moveTo(U(a), V(h.a * a + h.b)); k.lineTo(U(b), V(h.a * b + h.b)); k.stroke(); k.setLineDash([]); } k.restore();
    for (const p of D) { k.fillStyle = '#e07b2a'; k.beginPath(); k.arc(U(p[0]), V(p[1]), 6.5, 0, 7); k.fill(); }
    const lech = lt && G.length ? Math.sqrt(G.reduce((s, p) => s + (p.y - lt(p.x)) ** 2, 0) / G.length) / max(1e-12, ...G.map((p) => abs(lt(p.x)))) : null; kq.textContent = h ? `${T.kq(h.a, h.b, h)} r² = ${so(h.r2, 4)}.` : G.length && lech != null && !T ? `Lệch so với lí thuyết (đường xanh): ${so(lech * 100, 1)}%.` : T ? `Cần ít nhất 3 điểm để khớp đường thẳng, đã có ${G.length}.` : 'Đường xanh là lí thuyết. Điểm cam là số đo.';
    tai.disabled = xoa.disabled = !P().length; bang.replaceChildren(); if (P().length) { const tb = e('table', '', bang), hd = e('tr', '', e('thead', '', tb)); for (const s of ['Lần', q.x, q.y]) e('th', '', hd, Array.isArray(s) ? `${s[0]}${s[1] ? ` (${s[1]})` : ''}` : s); const bd = e('tbody', '', tb); [...P()].reverse().forEach((p, i) => { const w = e('tr', p.khoa === kh ? '' : 'khac', bd); e('td', '', w, P().length - i); e('td', '', w, am(so(p.x, q.x[3]))); e('td', '', w, am(so(p.y, q.y[3]))); }); }
  };
  ghi.onclick = () => { const ok = q.duoc ? q.duoc() : true; if (ok !== true) { L.say(ok, 4500); return; } const x = q.x[2](), y = q.y[2](); if (!Number.isFinite(x) || !Number.isFinite(y)) return; P().push({ x, y: y * (1 + (q.sai ?? 0.01) * nhieu()), khoa: q.khoa() }); ve(true); };
  xoa.onclick = () => { P().length = 0; ve(true); };
  tai.onclick = () => { const s = (v) => `"${String(v).replace(/"/g, '""')}"`, n = (v) => String(+v.toPrecision(6)).replace('.', ','), R = [[s('Lần'), s(`${q.x[0]}${q.x[1] ? ` (${q.x[1]})` : ''}`), s(`${q.y[0]}${q.y[1] ? ` (${q.y[1]})` : ''}`), s('Điều kiện')].join(';'), ...P().map((p, i) => [i + 1, n(p.x), n(p.y), s(p.khoa)].join(';'))], a = e('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + R.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = `bang-do-${q.tep || 'thi-nghiem'}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  e('p', 'tn-chu', d, `Số đo mô phỏng có cộng sai số ngẫu nhiên khoảng ${so((ds[0].sai ?? 0.01) * 100, 0)}% như dụng cụ thật. Điểm mờ được đo ở điều kiện khác nên không tính vào đồ thị.`);
  d.addEventListener('toggle', () => ve(true)); const id = setInterval(() => ve(), 300); return { el: d, ve, ds, so: so_, dung: () => clearInterval(id) };
}
