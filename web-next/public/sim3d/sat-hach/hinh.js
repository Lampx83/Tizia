// Hình học sân sát hạch, tính theo công thức của QCVN 15:2026/BCA từ kích thước xe từng hạng.
// Không dính tới đồ hoạ: chạy được cả trong trình duyệt lẫn trong bài kiểm thử Node.
// Hệ toạ độ: x sang phải, y lên trên, góc a ngược chiều kim đồng hồ, đơn vị mét. Đường đi chính là đường của tâm trục sau.
const { PI, sin, cos, abs, min, max, hypot, atan2, sqrt, tan, floor, ceil, round } = Math;
export const goc = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

/* ---------- khoảng cách có dấu tới các mảng đường (âm = nằm trong) ---------- */
export const hop = (x0, y0, x1, y1) => ({ bb: [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)], loai: 'hop', d(x, y) { const b = this.bb, u = max(b[0] - x, x - b[2]), v = max(b[1] - y, y - b[3]); return u > 0 && v > 0 ? hypot(u, v) : max(u, v); } });
const doan = (px, py, ax, ay, bx, by) => { const ux = bx - ax, uy = by - ay, t = max(0, min(1, ((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy || 1))); return hypot(px - ax - t * ux, py - ay - t * uy); };
/** hộp xoay: tâm, nửa dài, nửa rộng, góc */
export const hopXoay = (cx, cy, h, k, a) => { const c = cos(a), s = sin(a), e = abs(h * c) + abs(k * s), f = abs(h * s) + abs(k * c); return { bb: [cx - e, cy - f, cx + e, cy + f], d(x, y) { const u = abs((x - cx) * c + (y - cy) * s) - h, v = abs(-(x - cx) * s + (y - cy) * c) - k; return u > 0 && v > 0 ? hypot(u, v) : max(u, v); } }; };
/** quạt vành khăn từ góc a0 tới a1 (ngược chiều kim đồng hồ) */
export const quat = (cx, cy, r0, r1, a0, a1) => { const e = 0.6 / (r0 + r1); a0 -= e; a1 += e; return { bb: [cx - r1, cy - r1, cx + r1, cy + r1], d(x, y) {
  const r = hypot(x - cx, y - cy); let t = atan2(y - cy, x - cx) - a0; t -= floor(t / (2 * PI)) * 2 * PI; if (t <= a1 - a0) return max(r0 - r, r - r1);
  return min(...[a0, a1].map((a) => doan(x, y, cx + r0 * cos(a), cy + r0 * sin(a), cx + r1 * cos(a), cy + r1 * sin(a)))); } }; };
/** bo góc vỉa ở chỗ hai đường gặp nhau: góc đảo tại (cx,cy), đảo nằm về phía (sx,sy) */
export const bo = (cx, cy, sx, sy, r) => ({ bb: [min(cx, cx + sx * r) - 1.5, min(cy, cy + sy * r) - 1.5, max(cx, cx + sx * r) + 1.5, max(cy, cy + sy * r) + 1.5], d(x, y) { const u = (x - cx) * sx, v = (y - cy) * sy; return max(-u - 1.5, -v - 1.5, u - r, v - r, r - hypot(u - r, v - r)); } });
export const hopLai = (ds, tru = []) => (x, y) => { let m = 9; for (const p of ds) { const b = p.bb; if (b && (x < b[0] - 4 || x > b[2] + 4 || y < b[1] - 4 || y > b[3] + 4)) continue; const d = p.d(x, y); if (d < m) m = d; } for (const p of tru) { const b = p.bb; if (x < b[0] - 9 || x > b[2] + 9 || y < b[1] - 9 || y > b[3] + 9) continue; m = max(m, -p.d(x, y)); } return m; };

/** đường đồng mức của hàm khoảng cách, trả về các vòng khép kín [[x,y]…] đã rút gọn */
export function vien(S, bb, muc = 0, o = 0.25, gon = 0.02) {
  const nx = ceil((bb[2] - bb[0]) / o) + 1, ny = ceil((bb[3] - bb[1]) / o) + 1, v = new Float32Array(nx * ny), k = (i, j) => j * nx + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = i === 0 || j === 0 || i === nx - 1 || j === ny - 1; v[k(i, j)] = e ? 1 : S(bb[0] + i * o, bb[1] + j * o) - muc || 1e-6; }
  const ke = new Map(), diem = new Map(), them = (a, b) => { ke.set(a, b); };
  const cat = (i, j, h) => { const id = (k(i, j) * 2 + h), a = v[k(i, j)], b = h ? v[k(i, j + 1)] : v[k(i + 1, j)], t = a / (a - b); if (!diem.has(id)) diem.set(id, h ? [bb[0] + i * o, bb[1] + (j + t) * o] : [bb[0] + (i + t) * o, bb[1] + j * o]); return id; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = (v[k(i, j)] < 0 ? 1 : 0) | (v[k(i + 1, j)] < 0 ? 2 : 0) | (v[k(i + 1, j + 1)] < 0 ? 4 : 0) | (v[k(i, j + 1)] < 0 ? 8 : 0); if (!c || c === 15) continue;
    const D = () => cat(i, j, 0), T = () => cat(i, j + 1, 0), L = () => cat(i, j, 1), R = () => cat(i + 1, j, 1); // đi sao cho phần đường luôn ở bên trái
    if (c === 1) them(D(), L()); else if (c === 2) them(R(), D()); else if (c === 3) them(R(), L()); else if (c === 4) them(T(), R()); else if (c === 6) them(T(), D()); else if (c === 7) them(T(), L()); else if (c === 8) them(L(), T()); else if (c === 9) them(D(), T()); else if (c === 11) them(R(), T()); else if (c === 12) them(L(), R()); else if (c === 13) them(D(), R()); else if (c === 14) them(L(), D()); else if (c === 5) { them(D(), R()); them(T(), L()); } else if (c === 10) { them(L(), D()); them(R(), T()); }
  }
  const vong = []; while (ke.size) { const a0 = ke.keys().next().value; let a = a0; const p = []; while (ke.has(a)) { p.push(diem.get(a)); const b = ke.get(a); ke.delete(a); a = b; } if (p.length > 3) vong.push(rutGon(p, gon)); }
  return vong;
}
function rutGon(p, e) { // Douglas–Peucker cho vòng kín
  const n = p.length; let m = 0, im = 0; for (let i = 1; i < n; i++) { const d = hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > m) { m = d; im = i; } }
  const giu = new Uint8Array(n + 1), q = [...p, p[0]]; giu[0] = giu[im] = giu[n] = 1; const st = [[0, im], [im, n]];
  while (st.length) { const [a, b] = st.pop(); let mx = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = doan(q[i][0], q[i][1], q[a][0], q[a][1], q[b][0], q[b][1]); if (d > mx) { mx = d; k = i; } } if (mx > e) { giu[k] = 1; st.push([a, k], [k, b]); } }
  return q.filter((_, i) => i < n && giu[i]);
}
export const dienTich = (v) => { let s = 0; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/* ---------- đường đi ---------- */
/** nut: [x, y, bán kính bo] hoặc { c:[x,y], R, tu, den } (cung tròn, den > tu là ngược chiều kim đồng hồ) */
export function duong(nut, lui = false) {
  const doan0 = []; let s = 0, p = null; const them = (x, y, a, k, len) => { if (len > 1e-6) { doan0.push({ x, y, a, k, len, s }); s += len; } };
  const dau = (n) => (n.c ? [n.c[0] + n.R * cos(n.tu), n.c[1] + n.R * sin(n.tu)] : n);
  for (let i = 0; i < nut.length; i++) {
    const n = nut[i]; if (!p) { p = dau(n); if (!n.c) continue; }
    if (n.c) { const d = dau(n), l = hypot(d[0] - p[0], d[1] - p[1]); if (l > 1e-4) them(p[0], p[1], atan2(d[1] - p[1], d[0] - p[0]), 0, l); const sg = n.den > n.tu ? 1 : -1; them(d[0], d[1], n.tu + sg * PI / 2, sg / n.R, abs(n.den - n.tu) * n.R); p = [n.c[0] + n.R * cos(n.den), n.c[1] + n.R * sin(n.den)]; continue; }
    const kh = nut[i + 1] && dau(nut[i + 1]), a = atan2(n[1] - p[1], n[0] - p[0]), l = hypot(n[0] - p[0], n[1] - p[1]);
    if (!n[2] || !kh) { them(p[0], p[1], a, 0, l); p = [n[0], n[1]]; continue; }
    const q = goc(atan2(kh[1] - n[1], kh[0] - n[0]) - a), r = n[2], t = r * tan(abs(q) / 2); them(p[0], p[1], a, 0, l - t);
    const x = n[0] - t * cos(a), y = n[1] - t * sin(a); them(x, y, a, Math.sign(q) / r, abs(q) * r); p = [n[0] + t * cos(a + q), n[1] + t * sin(a + q)];
  }
  const P = { dai: s, doan: doan0, lui, tai(u) { u = max(0, min(s, u)); let lo = 0, hi = doan0.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (doan0[m].s <= u) lo = m; else hi = m - 1; } const d = doan0[lo], t = u - d.s, a = d.a + d.k * t; return abs(d.k) < 1e-9 ? { x: d.x + t * cos(d.a), y: d.y + t * sin(d.a), a, k: 0 } : { x: d.x + (sin(a) - sin(d.a)) / d.k, y: d.y - (cos(a) - cos(d.a)) / d.k, a, k: d.k }; },
    gan(x, y, tu = 0, den = s, b = 0.5) { let m = 1e9, u = tu; tu = max(0, tu); den = min(s, den); for (let v = tu; v <= den + 1e-6; v += b) { const p = P.tai(v), d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < m) { m = d; u = v; } } for (let h = b / 2; h > 0.01; h /= 2) for (const v of [u - h, u + h]) if (v >= tu && v <= den) { const p = P.tai(v), d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < m) { m = d; u = v; } } const p = P.tai(u); return { s: u, e: (y - p.y) * cos(p.a) - (x - p.x) * sin(p.a), d: sqrt(m), p }; } };
  return P;
}
const PH = PI / 2, D = PI / 180;
export const rSau = (x) => sqrt(max(0.01, x.rqv ** 2 - x.coSo ** 2)) - (x.vet || 0) / 2; // bán kính quay nhỏ nhất của tâm trục sau

/* =====================================================================
   SÂN Ô TÔ: hạng B, C1, C, D1, D2, D
   Chặng = đoạn đi liền một chiều; bài ghép xe chia đường thành nhiều chặng (tiến, lùi, tiến).
   ===================================================================== */
export function sanOto(x) {
  const lon = x.rong > 2.05, w = lon ? 4 : 3.5, h = w / 2, X = 70, Y = 46, rF = lon ? 7 : 5, rc = w + 9, Rm = rSau(x) * 1.05, a = x.dai, b = x.rong, truoc = x.coSo + x.dauXe, sau = a - truoc;
  const P = [], tru = [], vach = [], bien = [], chu = [], moc = [], chang = [], den = [], coc = [];
  // khung đường hai chiều: vành ngoài bo góc, hai trục cắt nhau ở ngã tư giữa sân
  P.push(hop(-X + rc, -Y - w, X - rc, -Y + w), hop(-X + rc, Y - w, X - rc, Y + w), hop(-X - w, -Y + rc, -X + w, Y - rc), hop(X - w, -Y + rc, X + w, Y - rc), hop(-X, -w, X, w), hop(-w, -Y, w, Y));
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, PH], [-1, -1, PI], [1, -1, -PH]]) { P.push(quat(sx * (X - rc), sy * (Y - rc), rc - w, rc + w, a0, a0 + PH)); P.push(bo(sx * w, sy * w, sx, sy, rF)); }
  for (const s of [-1, 1]) { for (const t of [-1, 1]) { P.push(bo(s * w, t * (Y - w), s, -t, rF), bo(s * (X - w), t * w, -s, t, rF)); } }
  const V = (tu, den, rong, mau = 'trang') => vach.push({ tu, den, rong, mau }), sSau = (l) => l; void sSau;
  // vạch dừng: điểm giữa làn và hướng xe tới
  const dung = (px, py, a0, rong = w, r = 0.3) => { const c = cos(a0 + PH), s = sin(a0 + PH), e = r / 2; V([px + e * cos(a0) + c * rong / 2, py + e * sin(a0) + s * rong / 2], [px + e * cos(a0) - c * rong / 2, py + e * sin(a0) - s * rong / 2], r); return { x: px, y: py, a: a0 }; };
  const ngua = (cx, cy, dai, rong, dung0) => { const n = round(rong / 0.9); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * rong - rong / 2; if (dung0) V([cx - dai / 2, cy + t], [cx + dai / 2, cy + t], 0.42); else V([cx + t, cy - dai / 2], [cx + t, cy + dai / 2], 0.42); } };
  // vạch tim đường đứt nét
  const tim = (p, q) => { const l = hypot(q[0] - p[0], q[1] - p[1]), n = floor(l / 4); for (let i = 0; i < n; i++) { const t0 = (i * 4 + 1) / l, t1 = (i * 4 + 3) / l; V([p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0], [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1], 0.12, 'vang'); } };

  /* 1. xuất phát, 2. người đi bộ */
  const xXP = -X + 26, xNB = -17, yb = -Y - h, mXP = dung(xXP, yb, 0), mNB = dung(xNB, yb, 0); chu.push({ x: xXP + 1.6, y: yb, a: 0, t: 'XUẤT PHÁT', cao: 1.0 }); ngua(xNB + 3.2, -Y, 2.6, 2 * w - 0.6, true);
  bien.push({ x: xNB - 0.4, y: -Y - w - 0.9, a: 0, ds: ['dung', 'di-bo'] });
  /* 3. dốc */
  const xD = 13, doc = { x0: xD, x1: xD + 15, x2: xD + 25, x3: xD + 40, y0: -Y - w - 0.4, y1: -Y - 0.12, cao: 1.5 }, xVD = xD + 10, mD = dung(xVD, yb, 0); tru.push(hop(xD - 0.5, -Y - 0.24, xD + 40.5, -Y + 0.24));
  bien.push({ x: xD - 3, y: -Y - w - 0.9, a: 0, ds: ['len-doc'] }, { x: xVD - 0.4, y: -Y - w - 0.9, a: 0, ds: ['dung'], doc: 1 }, { x: xD + 23, y: -Y - w - 0.9, a: 0, ds: ['xuong-doc'], doc: 1 });
  /* 4. vệt bánh xe và đường vuông góc (góc đông nam) */
  const Bv = 2.2 * b, Lv = 2 * a, Sv = 1.5 * a, ye = -w - 3 - Bv / 2 - rF, xs = X - w - rF, xv = xs - (a + 5.5) - Bv / 2, ye2 = ye - Lv, Bvb = x.banhSau + 0.2;
  P.push(hop(xv - Bv / 2, ye - Bv / 2, X - w + 1, ye + Bv / 2), hop(xv - Bv / 2, ye2 - Bv / 2, xv + Bv / 2, ye + Bv / 2), hop(w - 1, ye2 - Bv / 2, xv + Bv / 2, ye2 + Bv / 2), bo(X - w, ye - Bv / 2, -1, -1, rF), bo(X - w, ye + Bv / 2, -1, 1, rF * 0.6), bo(w, ye2 + Bv / 2, 1, 1, rF), bo(w, ye2 - Bv / 2, 1, -1, rF * 0.6));
  const vy1 = ye + Bv / 2 - 0.35, vet = { x0: xs - 1 - a, x1: xs - 1, y0: vy1 - Bvb, y1: vy1 }, lech = (vet.y0 + vet.y1) / 2 - ye - x.vet / 2; V([vet.x0, vet.y0], [vet.x1, vet.y0], 0.1); V([vet.x0, vet.y1], [vet.x1, vet.y1], 0.1);
  /* 5. ngã tư */
  const nt = w + 4.6; for (const [dx, dy, a0] of [[h, -nt, PH], [-h, nt, -PH], [nt, h, PI], [-nt, -h, 0]]) dung(dx, dy, a0); ngua(0, -w - 2.4, 2.4, 2 * w - 0.6, false); ngua(0, w + 2.4, 2.4, 2 * w - 0.6, false); ngua(-w - 2.4, 0, 2.4, 2 * w - 0.6, true); ngua(w + 2.4, 0, 2.4, 2 * w - 0.6, true);
  const lamDen = (px, py, a0, truc) => den.push({ x: px, y: py, a: a0, truc }); lamDen(w + 1, -nt + 0.2, PH, 'doc'); lamDen(-w - 1, nt - 0.2, -PH, 'doc'); lamDen(nt - 0.2, w + 1, PI, 'ngang'); lamDen(-nt + 0.2, -w - 1, 0, 'ngang');
  bien.push({ x: w + 1, y: -nt - 9, a: PH, ds: ['giao-den', 're-trai'] }, { x: nt + 9, y: w + 1, a: PI, ds: ['giao-den', 're-trai'] });
  /* 6. quanh co (góc tây bắc) */
  const Bq = 2.2 * b, Rn = x.rqv + 1.2, Rt = Rn - Bq, Sq = Rn + Rt, Rq = Sq / 2, xo = -X + w + 14, xe = xo + 2 * Rq + Sq * Math.SQRT1_2, yS = w + rF + 2.5, O1 = [xe - Rq, yS], O2 = [O1[0] - Sq * Math.SQRT1_2, yS + Sq * Math.SQRT1_2];
  P.push(hop(xe - Bq / 2, w - 1, xe + Bq / 2, yS + 0.3), quat(O1[0], O1[1], Rt, Rn, 0, 0.75 * PI), quat(O2[0], O2[1], Rt, Rn, -PI, -PI / 4), hop(xo - Bq / 2, O2[1] - 0.3, xo + Bq / 2, Y - w + 1), bo(xe + Bq / 2, w, 1, 1, rF), bo(xe - Bq / 2, w, -1, 1, rF * 0.6), bo(xo + Bq / 2, Y - w, 1, -1, rF), bo(xo - Bq / 2, Y - w, -1, -1, rF * 0.6));
  /* 7. đổi số trên đường bằng (cạnh bắc) */
  const yt = Y - h, xS = [-12.5, 12.5, 37.5]; bien.push({ x: xS[0], y: Y - w - 0.9, a: 0, ds: ['tang-so'] }, { x: xS[1], y: Y - w - 0.9, a: 0, ds: ['giam-so'] }, { x: xS[2], y: Y - w - 0.9, a: 0, ds: ['het-so'] });
  /* 8. đường sắt (cạnh đông, đi xuống) */
  const yR = 19, yVR = yR + 0.72 + 5.1, mR = dung(X - h, yVR, -PH); const ray = { x0: X - w - 5, x1: X + w + 5, y: yR }; bien.push({ x: X - w - 0.9, y: yVR + 0.4, a: -PH, ds: ['dung', 'duong-sat'] }, { x: X - w - 0.9, y: yVR + 9, a: -PH, ds: ['duong-sat-2'] });
  /* 9. ghép ngang (bên phải làn đi về phía tây, nửa đông) */
  let ngang = null; const coNgang = x.ghep.includes('ngang'), coDoc = x.ghep.includes('doc');
  if (coNgang) { const Lg = x.id === 'B' ? 1.5 * a : 5 * a / 3, Rg = 1.25 * b, xb = 36 + Lg / 2; ngang = { x0: xb - Lg, x1: xb, y0: w, y1: w + Rg, sau: PI, day: [1, 0] }; P.push(hop(xb - Lg, w - 1, xb, w + Rg)); bien.push({ x: xb + 1.2, y: w + 0.9, a: PI, ds: ['do-xe'] }); V([xb - Lg, w], [xb - Lg - 0.01, w], 0.1); }
  /* 10. ghép dọc (góc tây nam) */
  let nd = null; if (coDoc) { const Ed = 1.2 * a, Ld = a + 1, Rd = b + 0.6, xk = -w - rF - 2 - Ed - Rd / 2, yp = -Y / 2 - 1.5; nd = { x0: xk - Rd / 2, x1: xk + Rd / 2, y0: yp + Ed / 2, y1: yp + Ed / 2 + Ld, sau: -PH, day: [0, 1], xk, yp, Ed, xc: xk - Rd / 2 - Ed }; P.push(hop(nd.xc, yp - Ed / 2, -w + 1, yp + Ed / 2), hop(nd.x0, nd.y0 - 1, nd.x1, nd.y1), bo(-w, yp + Ed / 2, -1, 1, rF), bo(-w, yp - Ed / 2, -1, -1, rF)); bien.push({ x: nd.x1 + 1, y: nd.y0 + 0.9, a: PI, ds: ['do-xe'] }); }
  /* 11. kết thúc */
  const xKT = -X + 26, mKT = dung(xKT, -Y + h, PI); chu.push({ x: xKT - 1.6, y: -Y + h, a: PI, t: 'KẾT THÚC', cao: 1.0 });
  for (const [p, q] of [[[-X + rc, -Y], [-w - rF, -Y]], [[w + rF, -Y], [xD - 0.5, -Y]], [[-X + rc, Y], [-w - rF, Y]], [[w + rF, Y], [X - rc, Y]], [[-X, -Y + rc], [-X, -w - rF]], [[-X, w + rF], [-X, Y - rc]], [[X, -Y + rc], [X, ye - Bv / 2 - rF]], [[X, w + rF], [X, Y - rc]], [[0, -Y + w + rF], [0, -nt]], [[0, nt], [0, Y - w - rF]], [[-X + w + rF, 0], [-nt, 0]], [[nt, 0], [X - w - rF, 0]]]) tim(p, q);

  /* đường đi mẫu */
  const rl = max(w * 1.9, Rm), rp = max(rF + h, Rm), rg = Rm * 1.03, S = hopLai(P, tru);
  const d1 = [[-X + rc + 2, yb], [X + h, yb, rc + h], [X + h, ye + lech, rF + w], [xv, ye + lech, rg], [xv + 0.4 * b, ye2, rg], [h, ye2, rp], [h, h, rl], [xe, h, rp], { c: O1, R: Rq, tu: 0, den: 0.75 * PI }, { c: O2, R: Rq, tu: -PI / 4, den: -PI }, [xo, yt, rp], [X - h, yt, rc - h], [X - h, h, rp]];
  const them = (nut, o = {}) => { const p = duong(nut, o.lui); chang.push({ p, ...o }); return p; };
  let dauTiep;
  if (coNgang) { // lùi vào rồi ra cùng một đường chữ S
    const r = rg, yP = w + 1.25 * b / 2 + 0.08, xT = ngang.x1 - 0.3 - sau, xP = xT - 0.05 - 0.29 * x.coSo, dy = yP - h, th = Math.acos(1 - dy / (2 * r)), lx = 2 * r * sin(th), xQ = xP - lx - 0.4; ngang.cho = { x: xT, y: yP, a: PI };
    them([...d1, [xQ - 0.4, h]]); const c1 = { c: [xP, yP - r], R: r, tu: PH, den: PH + th }, c2 = { c: [xP - lx, h + r], R: r, tu: PH + th - PI, den: -PH }; // từ ô đỗ đi ra
    them([[xQ - 0.4, h], { c: c2.c, R: r, tu: c2.den, den: c2.tu }, { c: c1.c, R: r, tu: c1.den, den: c1.tu }, [xT, yP]], { lui: true, bai: 'ghep-ngang' }); dauTiep = [[xT, yP], c1, c2];
  } else dauTiep = d1;
  if (coDoc) {
    const r = rg, f = 37 * D, g = PH - f, ym = nd.y0, yc = ym - nd.Ed + x.coSo * sin(g) + x.vet / 2 * cos(g) + r * sin(f) + 0.22, yP = nd.y1 - 0.35 - sau, xk = nd.xk; nd.cho = { x: xk, y: yP, a: -PH };
    const cc = [xk - r + r * cos(f), yc - r * sin(f)], ct = [cc[0] + r * cos(f), cc[1] - r * sin(f)]; // điểm dừng để lùi; tâm cung đánh lái sang trái
    them([...dauTiep, [-h, h, rl], [-h, ct[1] + r, max(rF, Rm)], { c: ct, R: r, tu: PH, den: PH + g }]);
    them([{ c: [xk - r, yc], R: r, tu: -f, den: 0 }, [xk, yP]], { lui: true, bai: 'ghep-doc' });
    const yo = yc - r; dauTiep = [[xk, yP], { c: [xk + r, yc], R: r, tu: -PI, den: -PH }, [-h, yo, max(rF * 0.9, Rm)]]; void yo;
  } else dauTiep = [...dauTiep, [-h, h, rl]];
  them([...dauTiep, [-h, -Y + h, rp], [-X + rc + 1, -Y + h]]);
  const san = { loai: 'oto', P, tru, S, vach, bien, chu, den, chang, doc, vet, ray, ngang, dungCho: nd, w, h, X, Y, rc, bb: [-X - w - 6, -Y - w - 6, X + w + 6, Y + w + 6], xuatPhat: { x: xXP - truoc - 0.6, y: yb, a: 0 }, via: true, coc };
  san.cao = (px, py) => (py < doc.y1 + 0.1 && py > doc.y0 - 1 && px > doc.x0 && px < doc.x3 ? min(1, (px - doc.x0) / 15, (doc.x3 - px) / 15) * doc.cao : 0);
  lapChang(san);
  /* các bài: s tính trên đường mẫu; vùng = đoạn đường của bài */
  const gan = (px, py, tu, den) => san.gan(px, py, tu, den).s, L = san.dai; let s0 = 0; const nua = (px, py) => (s0 = gan(px, py, s0, L));
  const M = (ma, o) => moc.push({ ma, ...o });
  M('xuat-phat', { vach: mXP, s0: 0, s1: nua(xXP + 6, yb) });
  { const s1 = nua(xNB - 14, yb); M('di-bo', { vach: mNB, s0: s1, s1: nua(xNB + 7, yb) }); }
  { const s1 = nua(xD - 3, yb); M('ngang-doc', { vach: mD, s0: s1, s1: nua(xD + 15 + truoc, yb) }); }
  { const s1 = nua(xs + truoc * 0 + 1, ye + lech); M('vuong-goc', { s0: s1, s1: nua(xv - Bv / 2 - Sv + 3, ye2), vet, vachMo: 1, phut: 2 }); }
  { const s1 = nua(h, -nt - 12); M('nga-tu', { vach: { x: h, y: -nt, a: PH }, truc: 'doc', re: 'trai', s0: s1, s1: nua(-w - 4, h), qua: { x: -w - 1.2, y: h, a: PI }, lan: 1 }); }
  { const s1 = nua(xe, w + rF); M('quanh-co', { s0: s1, s1: nua(xo, Y - w - rF + 1), vachMo: 1, phut: 2 }); }
  { const s1 = nua(xS[0] - 12, yt); M('doi-so', { s0: s1, x: xS.map((v) => ({ x: v, y: yt, a: 0 })), s1: nua(xS[2] + truoc, yt), phut: 2 }); }
  { const s1 = nua(X - h, yVR + 12); M('duong-sat', { vach: mR, s0: s1, s1: nua(X - h, yR - 2) }); }
  const cuoi = san.chang;
  if (coNgang) M('ghep-ngang', { s0: gan(ngang.x1 + truoc + 1, h, s0, cuoi[0].s1), s1: (s0 = cuoi[1].s1 + cuoi[2].p.gan(ngang.x0 - sau - 1, h, 0, 60).s), o: ngang, tuDo: 1, vachMo: 1, phut: 2 });
  { const s1 = nua(nt + 12, h); M('nga-tu', { vach: { x: nt, y: h, a: PI }, truc: 'ngang', re: 'trai', s0: s1, s1: nua(-h, -w - 4), qua: { x: -h, y: -w - 1.2, a: -PH }, lan: 2 }); }
  if (coDoc) { const k = cuoi.findIndex((c) => c.bai === 'ghep-doc'); M('ghep-doc', { s0: cuoi[k - 1].p.gan(-w - rF, nd.yp + 1, 0, 1e9).s + cuoi[k - 1].s0, s1: (s0 = cuoi[k + 1].s0 + cuoi[k + 1].p.gan(-w - rF - sau, nd.yp - 1, 0, 60).s), o: nd, tuDo: 1, vachMo: 1, phut: 2 }); }
  M('ket-thuc', { vach: mKT, s0: nua(xKT + 14, -Y + h), s1: L });
  san.moc = moc; san.L = L;
  // chỗ có thể nổ ra tình huống nguy hiểm: ngoài khu vực các bài
  san.nguyHiem = [[-1, yb], [X + h, -Y + rc + 6], [h, -26], [X - h, 12], [-24, -Y + h]].map(([px, py]) => san.gan(px, py, 0, L).s);
  return san;
}
/** nối các chặng thành một trục s chung */
function lapChang(san) { let s = 0; for (const c of san.chang) { c.s0 = s; s += c.p.dai; c.s1 = s; } san.dai = s; san.gan = (x, y, tu, den) => { let m = null; for (const c of san.chang) { if (c.s1 < tu - 0.01 || c.s0 > den + 0.01) continue; const g = c.p.gan(x, y, tu - c.s0, den - c.s0); if (!m || g.d < m.d - 0.02) m = { ...g, s: g.s + c.s0, c }; } return m || { s: tu, e: 99, d: 99 }; }; san.tai = (s) => { const c = san.chang.find((k) => s <= k.s1 + 1e-6) || san.chang.at(-1); return { ...c.p.tai(s - c.s0), lui: c.p.lui }; }; }

/* =====================================================================
   SÂN MÔ TÔ HAI BÁNH: hạng A1, A (hình số 8, vạch thẳng, vạch cản, gồ ghề)
   ===================================================================== */
export function sanMoto(x) {
  const A = x.id === 'A', R1 = A ? 3.4 : 3.0, R0 = A ? 2.5 : 2.3, OO = A ? 6.3 : 5.7, O2 = A ? 5.9 : 5.3, Lt = A ? 27 : 18, kc = A ? 1.7 : 1.5, H = -sqrt(O2 * O2 - OO * OO / 4), rm = A ? 2.82 : 2.52, bL = 0.9, aL = 0.7;
  const vach = [], bien = [], chu = [], V = (tu, den, rong = 0.1) => vach.push({ tu, den, rong, mau: 'trang' }), truoc = x.coSo + 0.3;
  const hh = [{ bb: [-R1, -R1, R1, R1], d: (u, v) => hypot(u, v) - R1 }, { bb: [OO - R1, -R1, OO + R1, R1], d: (u, v) => hypot(u - OO, v) - R1 },
    ...[1, -1].map((g) => ({ bb: [0, g > 0 ? 0 : H, OO, g > 0 ? -H : 0], d: (u, v) => { v *= g; const t = v / -H, l = OO / 2 * t; return max(R0 - hypot(u - OO / 2, v + H), -v, l - u, u - (OO - l)); } })),
    hopXoay(cos(135 * D) * (R1 + 1.4), sin(135 * D) * (R1 + 1.4), 1.6, bL / 2, 135 * D), hop(OO - bL / 2, -R1 - 3, OO + bL / 2, -R0 - 0.2)];
  const s8 = hopLai(hh), tr = (u, v) => max(R0 - hypot(u, v), R0 - hypot(u - OO, v)), S8 = (u, v) => max(s8(u, v), tr(u, v));
  const y2 = -9.5, y3 = -15, y4 = -21, x2 = OO - 4.2, x3 = x2 - Lt, x4 = x2;
  const hinh = [{ ten: 'so-8', S: S8 }];
  // vạch thẳng: hai vạch cách nhau 0,6 m
  V([x2, y2 + 0.35], [x3, y2 + 0.35]); V([x2, y2 - 0.35], [x3, y2 - 0.35]); hinh.push({ ten: 'vach-thang', S: (u, v) => (u > x2 || u < x3 ? -1 : abs(v - y2) - 0.3) });
  // vạch cản: 1,5 m, so le hai bên, cách nhau 4,5 m
  V([x3, y3 + 1.55], [x2, y3 + 1.55]); V([x3, y3 - 1.55], [x2, y3 - 1.55]); const can = []; for (let i = 0; i * 4.5 <= Lt + 0.01; i++) { const u = x3 + i * 4.5, g = i % 2 ? 1 : -1; can.push({ x: u, y0: g > 0 ? y3 : y3 - 1.5, y1: g > 0 ? y3 + 1.5 : y3 }); V([u, can[i].y0], [u, can[i].y1]); } hinh.push({ ten: 'vach-can', S: (u, v) => (u > x2 || u < x3 ? -1 : abs(v - y3) - 1.5), can });
  // gồ ghề: dải cao 5 cm
  const lg = 15; V([x4, y4 + 1.55], [x4 - lg, y4 + 1.55]); V([x4, y4 - 1.55], [x4 - lg, y4 - 1.55]); const go = []; for (let u = 0.75; u < lg - 0.3; u += kc) go.push({ x: x4 - u, y0: y4 - 0.45, y1: y4 + 0.45 }); hinh.push({ ten: 'go-ghe', S: (u, v) => (u > x4 || u < x4 - lg ? -1 : abs(v - y4) - 1.5), go });
  const g0 = 135 * D, dv = [cos(g0), sin(g0)], rx = R1 + aL + 3, mXP = { x: dv[0] * rx, y: dv[1] * rx, a: -PI / 4 }; V([mXP.x + dv[1] * 0.7, mXP.y - dv[0] * 0.7], [mXP.x - dv[1] * 0.7, mXP.y + dv[0] * 0.7], 0.2); chu.push({ x: dv[0] * (rx + 1), y: dv[1] * (rx + 1), a: -PI / 4, t: 'XUẤT PHÁT', cao: 0.45 });
  const xKT = x4 - lg - 2.5, mKT = { x: xKT, y: y4, a: PI }; V([xKT, y4 + 1.5], [xKT, y4 - 1.5], 0.2); chu.push({ x: xKT - 0.9, y: y4, a: PI, t: 'KẾT THÚC', cao: 0.45 });
  const be = Math.acos(2 * rm / OO), psi = Math.acos(OO / 2 / O2), r = 1.5, O = [0, 0], Q = [OO, 0], C = [OO / 2, H], b2 = Math.acos(2 * rm / O2);
  const nut = [[dv[0] * (rx + truoc + 0.6), dv[1] * (rx + truoc + 0.6)], [dv[0] * (rm + 0.62) + 0.1, dv[1] * (rm + 0.62) + 0.1, 1.0], { c: O, R: rm, tu: 158 * D, den: 2 * PI - be }, { c: Q, R: rm, tu: PI - be, den: -PI + be }, { c: O, R: rm, tu: be, den: 2 * PI - psi - b2 }, { c: C, R: rm, tu: PI - psi - b2, den: psi + 0.12 }, [OO, -rm + 0.05, 1.0], [OO, y2, 2.1], [x3 - 0.5, y2], [x3 - 3.4, y2, r], [x3 - 3.4, y3 + 0.6, 2.4], [x3 - 0.8, y3 + 0.55]];
  for (let i = 0; i < can.length; i++) { const g = i % 2 ? -1 : 1; nut.push([can[i].x, y3 + g * 0.62, 2.2]); }
  nut.push([x2 + 3.2, y3 + 0.2, 2.4], [x2 + 3.2, y4, 2.4], [xKT - 4, y4]);
  const san = { loai: 'moto', S: null, vach, bien, chu, den: [], coc: [], hinh, go, chang: [{ p: duong(nut) }], bb: [min(x3, x4 - lg) - 9, y4 - 7, OO + R1 + 6, R1 + 7], xuatPhat: { x: dv[0] * (rx + truoc + 0.45), y: dv[1] * (rx + truoc + 0.45), a: -PI / 4 }, cao: (u, v) => { for (const q of go) if (abs(u - q.x) < 0.1 && v > q.y0 && v < q.y1) return 0.05 * min(1, (0.1 - abs(u - q.x)) / 0.05); return 0; }, vien8: S8, via: false };
  lapChang(san); const L = san.dai; let s0 = 0; const nua = (u, v) => (s0 = san.gan(u, v, s0, L).s); const kt = (ten) => hinh.find((q) => q.ten === ten);
  const s8b = san.gan(dv[0] * (R1 + aL + truoc), dv[1] * (R1 + aL + truoc), 0, 6).s, s8e = san.gan(OO, -R1 - aL, L * 0.2, L).s; s0 = s8e;
  san.moc = [{ ma: 'mo-xuat-phat', vach: mXP, s0: 0, s1: s8b }, { ma: 'so-8', s0: s8b, s1: s8e, hinh: kt('so-8') }];
  { const a = nua(x2 + truoc, y2); san.moc.push({ ma: 'vach-thang', s0: a, s1: nua(x3, y2), hinh: kt('vach-thang') }); } { const a = nua(x3 - truoc, y3 + 0.5); san.moc.push({ ma: 'vach-can', s0: a, s1: nua(x2 + 0.2, y3 + 0.3), hinh: kt('vach-can') }); } { const a = nua(x4 + truoc, y4); san.moc.push({ ma: 'go-ghe', s0: a, s1: nua(x4 - lg, y4), hinh: kt('go-ghe') }); }
  san.moc.push({ ma: 'mo-ket-thuc', vach: mKT, s0, s1: L }); san.L = L; return san;
}

/* =====================================================================
   HẠNG B1: hình chữ chi, đi tiến rồi lùi về
   ===================================================================== */
export function sanB1(x) {
  const B = x.rong + 0.6, Lc = 1.5 * x.dai, dai = 4 * Lc, truoc = x.coSo + x.dauXe, vach = [], chu = [], f = (u) => { u = max(0, min(dai, u)); const t = u / Lc, k = floor(t) % 2, z = t - floor(t); return B * (k ? 1 - z : z); };
  const V = (tu, den, rong = 0.1) => vach.push({ tu, den, rong, mau: 'trang' }), ca = cos(atan2(B, Lc)); for (let i = 0; i < 4; i++) for (const g of [-1, 1]) V([i * Lc, f(i * Lc) + g * (B / 2 + 0.05)], [(i + 1) * Lc, f((i + 1) * Lc - 1e-6 * (i === 3 ? 0 : 1)) + g * (B / 2 + 0.05)]);
  const mXP = { x: -3, y: 0, a: 0 }, mKT = { x: dai, y: 0, a: 0 }; V([-3, -B / 2], [-3, B / 2], 0.2); V([dai, -B / 2], [dai, B / 2], 0.1); chu.push({ x: -4, y: 0, a: 0, t: 'XUẤT PHÁT', cao: 0.45 });
  const S = (u, v) => (u < 0 || u > dai ? -1 : (abs(v - f(u)) - B / 2) * ca), h = { ten: 'chu-chi', S }, r = max(rSau(x) * 1.1, 3), nut = [[-3 - truoc - 0.5, 0], [0, 0, 6]]; for (let i = 1; i < 4; i++) nut.push([i * Lc, f(i * Lc) + (i % 2 ? 0.1 : -0.1), r]);
  const tien = [...nut, [dai, 0, 6], [dai + 2.4, 0.0]], san = { loai: 'b1', S: null, vach, chu, bien: [], den: [], coc: [], hinh: [h], chang: [{ p: duong(tien) }, { p: duong([...tien].reverse(), true), bai: 'lui' }], bb: [-13, -9, dai + 11, B + 9], xuatPhat: { x: -3 - truoc - 0.5, y: 0, a: 0 }, cao: () => 0, via: false };
  lapChang(san); const c = san.chang[1]; san.moc = [{ ma: 'b1-tien', vach: mXP, s0: 0, s1: san.chang[0].s1, hinh: h, het: mKT }, { ma: 'b1-lui', s0: c.s0, s1: c.s1, hinh: h, lui: 1, ve: { x: 0, y: 0, a: 0 } }]; san.L = san.dai; return san;
}

/* =====================================================================
   HẠNG E: năm cọc chuẩn, vòng trở lại; C1E và CE thêm ghép xe dọc
   ===================================================================== */
export function sanKeo(x) {
  const aE = x.toanBo, Lc = 1.4 * aE, vach = [], chu = [], bien = [], coc = [], P = [], V = (tu, den, rong = 0.1) => vach.push({ tu, den, rong, mau: 'trang' }), Rm = rSau(x) * 1.12, A = x.rong / 2 + 1.35 + aE * 0.02, truoc = x.coSo + x.dauXe;
  for (let i = 0; i < 5; i++) { coc.push({ x: i * Lc, y: 0, ten: 'ABCDE'[i] }); }
  const kh = A * 2 + 1, xXP = -3, mXP = { x: xXP, y: -A, a: 0 }, mKT = { x: xXP, y: A, a: PI }; V([xXP, -A - 1.7], [xXP, -0.5], 0.3); V([xXP, 0.5], [xXP, A + 1.7], 0.3); chu.push({ x: xXP + 1, y: -A - 3, a: 0, t: 'XUẤT PHÁT', cao: 0.7 }, { x: xXP + 1, y: A + 3, a: 0, t: 'KẾT THÚC', cao: 0.7 }); void kh;
  const rn = max(Rm, 6) * 1.7, R = max(Rm * 1.12, A + 0.6), e = sqrt(max(0, R * R - A * A)) * 1.15 + 1.5, dY = [-A, A, -A, A, -A], nut = [[-3 - truoc - 0.6 - x.moocDai - 1, -A], [0.5, -A, rn]];
  for (let i = 1; i < 4; i++) nut.push([i * Lc, dY[i], rn]); nut.push([4 * Lc, -A, rn], [4 * Lc + e * 0.55, -R, R], { c: [4 * Lc + e, 0], R, tu: -PH, den: PH }, [4 * Lc + e * 0.55, R, R], [4 * Lc, A, rn]);
  for (let i = 3; i > 0; i--) nut.push([i * Lc, -dY[i], rn]); nut.push([0.5, A, rn], [-3 - aE - 2, A]);
  const san = { loai: 'keo', S: null, vach, chu, bien, den: [], coc, hinh: [], chang: [{ p: duong(nut) }], cao: () => 0, via: false, bb: [-3 - aE * 2 - 8, -R - 9, 4 * Lc + e + R + 9, R + 9], xuatPhat: { x: -3 - truoc - 0.6, y: -A, a: 0 } };
  const coDoc = x.ghep.includes('doc'); let nd;
  if (coDoc) { // hình 20: vào từ phía tây, ô ghép bên trái, cuối đường bịt kín
    const Ed = 1.5 * aE, Ld = aE + 1, Rd = x.rong + 1, y0 = R + 14 + Ed, xk = 6 + Ed + Rd / 2, xc = xk + Rd / 2 + Ed; P.push(hop(xk - Rd / 2 - Ed, y0 - Ed, xc, y0), hop(xk - Rd / 2, y0 - 1, xk + Rd / 2, y0 + Ld), hop(xk - Rd / 2 - Ed - aE - 14, y0 - Ed, xk - Rd / 2 - Ed + 1, y0));
    const S = hopLai(P); nd = { x0: xk - Rd / 2, x1: xk + Rd / 2, y0, y1: y0 + Ld, sau: -PH, day: [0, 1], xk, Ed, xc }; san.S = (u, v) => (u < xk - Rd / 2 - Ed - aE - 13 || v < y0 - Ed - 4 ? -1 : S(u, v)); san.veVien = S; san.P = P; san.tru = []; san.via = true; san.vungVia = [xk - Rd / 2 - Ed - aE - 16, y0 - Ed - 2, xc + 2, y0 + Ld + 2]; san.dungCho = nd; bien.push({ x: xk - Rd / 2 - 1, y: y0 + 1, a: 0, ds: ['do-xe'] }); for (const [u, v] of [[xk - Rd / 2 - Ed, y0], [xk - Rd / 2 - Ed / 2, y0], [xk - Rd / 2, y0], [xk + Rd / 2, y0], [xk + Rd / 2 + Ed / 2, y0], [xc, y0], [xc, y0 - Ed / 2], [xc, y0 - Ed], ...[1 / 3, 2 / 3, 1].flatMap((t) => [[xk - Rd / 2, y0 + Ld * t], [xk + Rd / 2, y0 + Ld * t]]), ...[0, 1, 2, 3, 4].map((i) => [xk - Rd / 2 - Ed + i * (2 * Ed + Rd) / 5, y0 - Ed])]) coc.push({ x: u, y: v, bien: 1 });
    const rT = max(x.moocCoSo * 1.45, Rm * 1.45), yG = y0 - Ed * 0.54, xv = xk - Rd / 2 - Ed - aE - 6; const c = san.chang[0].p; void c;
    nd.rT = rT; nd.yG = yG; nd.xv = xv; san.bb[3] = y0 + Ld + 8; san.bb[2] = max(san.bb[2], xc + 8); san.bb[0] = min(san.bb[0], xv - 14);
    san.xuatPhat2 = { x: xv, y: yG, a: 0 }; const xQ = min(xk + rT + x.moocDai * 0.55 + truoc * 0.6, xc - truoc - 1.2);
    // sau hình cọc xe sang làn vào ô ghép: người dự thi lái xe tới, đường mẫu nối bằng một vòng rộng
    const k0 = -3 - aE - 2, xL = min(k0 - R, xv - 3 - R); san.chang[0].p = duong([...nut.slice(0, -1), [xL, A, R], [xL, yG, R], [xQ, yG]]); san.bb[0] = min(san.bb[0], xL - R - 8);
    san.chang.push({ p: duong([[xQ, yG], [xk, yG, rT], [xk, y0 + Ld - 0.45 - (x.moocDai - x.moocTruoc - x.moocCoSo)]], true), bai: 'ghep-doc', mooc: 1 }, { p: duong([[xk, y0 + Ld - 0.4 - (aE - truoc)], [xk, yG - 1, max(Rm * 1.3, 8)], [xv - aE - 2, yG - 1]]) });
  }
  lapChang(san); const L = san.dai, c0 = san.chang[0], g = (u, v, tu, den) => san.gan(u, v, tu, den).s;
  const sKT = g(-3 - aE, A, L * 0.2, c0.s1); san.moc = [{ ma: 'coc-chuan', s0: 0, s1: sKT, vach: mXP, ve: mKT }]; if (coDoc) san.moc.push({ ma: 'ghep-doc-mooc', s0: g(nd.xv + 6, nd.yG, sKT, c0.s1), s1: L, o: nd, tuDo: 1, vachMo: 1 }); san.L = L; return san;
}

/* =====================================================================
   A1, A bài sát hạch số 2: 11 tình huống giả định (hình 5), đi hai vòng: vòng một rẽ phải, vòng hai rẽ trái
   ===================================================================== */
export function sanTinhHuong(x) {
  const P = [hop(0, 6, 55, 9), hop(0, 0, 55, 2), hop(0, 13, 55, 15), hop(0, 0, 3, 15), hop(51, 0, 55, 15), hop(11, 0, 14, 15), hop(21, 1, 23, 14), hop(13, 0, 22, 3.5), hop(13, 11.5, 22, 15)];
  const G = (cx, cy, sx, sy, r = 1) => P.push(bo(cx, cy, sx, sy, r)); for (const g of [0, 1]) { const m = (y) => (g ? 15 - y : y), s = g ? -1 : 1; for (const [cx, cy, sx, sy] of [[3, 2, 1, 1], [3, 6, 1, -1], [11, 6, -1, -1], [14, 6, 1, -1], [14, 3.5, 1, 1], [21, 3.5, -1, 1], [21, 6, -1, -1], [23, 6, 1, -1], [51, 6, -1, -1], [51, 2, -1, 1]]) G(cx, m(cy), sx, sy * s); }
  const S = hopLai(P), vach = [], bien = [], chu = [{ x: 0.9, y: 7.5, a: 0, t: 'XP', cao: 0.6 }, { x: 0.8, y: 1, a: PI, t: 'KT', cao: 0.5 }, { x: 0.8, y: 14, a: PI, t: 'KT', cao: 0.5 }], den = [], V = (tu, den1, rong = 0.2) => vach.push({ tu, den: den1, rong, mau: 'trang' }), truoc = x.coSo + 0.3;
  V([0, 6], [0, 9]); V([10, 6], [10, 9]); V([20, 6], [20, 9]); V([21, 4.7], [23, 4.7]); V([21, 10.3], [23, 10.3]); for (const y of [0, 13]) { V([47.5, y], [47.5, y + 2]); V([14, y], [14, y + 2]); V([7, y], [7, y + 2]); V([0, y], [0, y + 2]); for (const u of [4, 5]) V([u, y], [u, y + 2], 0.1); for (let i = 0; i < 3; i++) V([3.6, y + 0.35 + i * 0.65], [5.4, y + 0.35 + i * 0.65], 0.1); for (let i = 0; i < 3; i++) V([46.6, y + 0.4 + i * 0.6], [47.1, y + 0.4 + i * 0.6], 0.2); }
  for (const u of [10.7, 14.3, 20.6, 23.4]) for (let i = 0; i < 5; i++) V([u - 0.25, 6.3 + i * 0.6], [u + 0.25, 6.3 + i * 0.6], 0.2); for (const y of [5.6, 9.4]) { for (let i = 0; i < 5; i++) V([11.3 + i * 0.6, y - 0.25], [11.3 + i * 0.6, y + 0.25], 0.2); for (let i = 0; i < 3; i++) V([21.4 + i * 0.6, y - 0.25], [21.4 + i * 0.6, y + 0.25], 0.2); }
  const vat = [hop(41.5, 1, 42.5, 2), hop(41.5, 13, 42.5, 14)];
  bien.push({ x: 39, y: 5.4, a: 0, ds: ['v20'] }); for (const [y, a] of [[-0.9, 0], [15.9, 0]]) { void a; bien.push({ x: 27.5, y, a: PI, ds: ['v20'] }, { x: 14, y, a: PI, ds: ['dung'] }, { x: 7, y, a: PI, ds: ['dung', 'duong-sat'] }, { x: 47.5, y, a: PI, ds: ['dung', 'di-bo'] }); }
  den.push({ x: 10.4, y: 5.5, a: 0, truc: 'huong' }, { x: 20.2, y: 5.3, a: 0, truc: 'ngang', nho: 1 }, { x: 23.5, y: 4.9, a: PH, truc: 'doc', nho: 1 }, { x: 20.5, y: 10.1, a: -PH, truc: 'doc', nho: 1 }, { x: 55.7, y: 7.5, a: 0, truc: 'phan-xa' });
  // một vòng: g = 1 đi phía dưới (rẽ phải), g = −1 đi phía trên
  const vong = (g) => { const m = (y) => 7.5 + (y - 7.5) * g; return [[12.3, m(7.2), 1.6], [12.3, m(2.6), 1.6], [22, m(2.6), 1.6], [22, m(7.1), 1.6], [52.9, m(7.2), 2.2], [52.9, m(1), 1.9], [46, m(0.95), 6], [43.6, m(0.5), 4], [40.5, m(0.5), 4], [37, m(1), 6]]; };
  const nut = [[-truoc - 0.5, 7.5], ...vong(1), [1.5, 1, 1.4], [1.5, 7.4, 1.4], ...vong(-1), [-4.5, 14]], san = { loai: 'tinh-huong', S: null, hinh: [{ ten: 'san', S: (u, v) => (u < 0.1 ? -1 : S(u, v)) }], P, tru: [], vach, bien, chu, den, coc: [], vat, chang: [{ p: duong(nut) }], cao: () => 0, via: false, veVien: S, bb: [-9, -6, 61, 21], xuatPhat: { x: -truoc - 0.5, y: 7.5, a: 0 } };
  lapChang(san); const L = san.dai, moc = []; let s0 = 0; const nua = (u, v) => (s0 = san.gan(u, v, s0, min(L, s0 + 36)).s), mu = san.hinh[0];
  for (const g of [1, -1]) { const m = (y) => 7.5 + (y - 7.5) * g, re = g > 0 ? 'phai' : 'trai', nguoc = g > 0 ? 'trai' : 'phai', v = (u, y, a, o = {}) => ({ vach: { x: u, y: m(y), a }, hinh: mu, vong: g > 0 ? 1 : 2, ...o });
    moc.push({ ma: 'th-xuat-phat', ...v(0, 7.5, 0), s0, s1: nua(3.4, 7.5) }); moc.push({ ma: 'th-nhanh-chinh', ...v(10, 7.5, 0), s0, s1: nua(10.2 - 0, 7.5), re }); moc.push({ ma: 'th-re-phai', ...v(0, 0, 0), re, s0, s1: nua(15.5, m(2.6)) }); moc.push({ ma: 'th-re-trai', ...v(0, 0, 0), re: nguoc, s0, s1: nua(19.6, m(2.6)) }); moc.push({ ma: 'th-den-do', ...v(22, 4.7, PH * g), re, truc: 'doc', s0, s1: nua(26, m(7.2)) }); moc.push({ ma: 'th-quay-dau', ...v(0, 0, 0), re, s0, s1: nua(50.4, m(1)) }); moc.push({ ma: 'th-di-bo', ...v(47.5, 1, PI), s0, s1: nua(46.4, m(1)) }); moc.push({ ma: 'th-vuot-xe', ...v(0, 0, 0), re: g > 0 ? 'trai' : 'phai', s0, s1: nua(37, m(1)), vat: 42 }); moc.push({ ma: 'th-nguy-hiem', ...v(14, 1, PI), s0, s1: nua(13.5, m(1)), xv: 27.5 }); moc.push({ ma: 'th-duong-sat', ...v(7, 1, PI), s0, s1: nua(3.6, m(1)) }); moc.push({ ma: 'th-ket-thuc', ...v(0, 1, PI), s0, s1: g > 0 ? nua(1.5, 5) : L }); }
  san.moc = moc; san.L = L; return san;
}

/* =====================================================================
   ĐƯỜNG GIAO THÔNG: một vòng khoảng 2 km, hai chiều, có ngã tư đèn và chỗ người qua đường
   ===================================================================== */
export function sanDuong() {
  const A = 410, R = 60, W = 5.5, Lr = R + 2.4, n = 14, P = [hop(-A - 1, -R - W, A + 1, -R + W), hop(-A - 1, R - W, A + 1, R + W), quat(A, 0, R - W, R + W, -PH, PH), quat(-A, 0, R - W, R + W, PH, 3 * PH)], vach = [], bien = [], chu = [], den = [], xN = 262, xB = 250;
  P.push(hop(xN - 4, -R - 60, xN + 4, -R), hop(xN - 4, -R, xN + 4, -R + 40), bo(xN - 4, -R - W, -1, -1, n / 2), bo(xN + 4, -R - W, 1, -1, n / 2), bo(xN - 4, -R + W, -1, 1, n / 2), bo(xN + 4, -R + W, 1, 1, n / 2));
  const V = (tu, den1, rong, mau = 'trang') => vach.push({ tu, den: den1, rong, mau }), S = hopLai(P);
  for (const y of [-R, R]) { for (let u = -A; u < A; u += 8) if (y > 0 || abs(u + 2 - xN) > 26) V([u, y], [u + 4, y], 0.14, 'vang'); for (const e of [-1, 1]) for (let u = -A; u < A; u += 20) if (!(y < 0 && abs(u + 10 - xN) < 24)) V([u, y + e * (W - 0.9)], [u + 20, y + e * (W - 0.9)], 0.12); }
  for (const cx of [A, -A]) for (let i = 0; i < 30; i++) { const a0 = (cx > 0 ? -PH : PH) + (i + 0.1) * PI / 30, a1 = a0 + 0.6 * PI / 30, q = (r, a) => [cx + r * cos(a), r * sin(a)]; V(q(R, a0), q(R, a1), 0.14, 'vang'); for (const r of [R - W + 0.9, R + W - 0.9]) V(q(r, a0 - 0.1 * PI / 30), q(r, a0 + 0.9 * PI / 30), 0.12); }
  V([xN - 26, -R], [xN - 9, -R], 0.16, 'vang'); V([xN + 9, -R], [xN + 26, -R], 0.16, 'vang'); const mD = { x: xN - 11.5, y: -Lr, a: 0 }, mB = { x: xB + 4.2, y: Lr, a: PI }; V([mD.x, -R - 0.1], [mD.x, -R - W + 0.9], 0.3); V([mB.x, R + 0.1], [mB.x, R + W - 0.9], 0.3);
  for (let i = 0; i < 10; i++) { V([xN - 10.3, -R - W + 1 + i * 1.02], [xN - 7.7, -R - W + 1 + i * 1.02], 0.45); V([xB - 1.5, R - W + 1 + i * 1.02], [xB + 1.5, R - W + 1 + i * 1.02], 0.45); }
  den.push({ x: mD.x + 0.4, y: -R - W - 0.8, a: 0, truc: 'ngang' }); bien.push({ x: mD.x - 45, y: -R - W - 0.9, a: 0, ds: ['giao-den'] }, { x: xB + 3, y: R + W + 0.9, a: PI, ds: ['di-bo'] }, { x: -A + 60, y: -R - W - 0.9, a: 0, ds: ['v50'] }, { x: A - 40, y: R + W + 0.9, a: PI, ds: ['v50'] });
  const x0 = -A + 20, nut = [[x0, -Lr], { c: [A, 0], R: Lr, tu: -PH, den: PH }, { c: [-A, 0], R: Lr, tu: PH, den: 3 * PH }, [x0 + 260, -Lr]], san = { loai: 'duong', P, tru: [], S, vach, bien, chu, den, coc: [], chang: [{ p: duong(nut) }], cao: () => 0, via: true, o: 0.5, bb: [-A - R - 14, -R - 64, A + R + 14, R + 14], xuatPhat: { x: x0, y: -Lr - 1.1, a: 0 }, R, A, W, Lr, xB };
  lapChang(san); const L = san.dai, sB = san.gan(xB, Lr, 1000, 1400).s, sN = san.gan(xN, -Lr, 300, 900).s, M = (ma, s0, s1, o = {}) => ({ ma, s0, s1, ...o });
  san.moc = [M('d-xuat-phat', 0, 60), M('d-tang', 130, 235), M('d-giam', 330, 435), M('d-den', sN - 70, sN + 8, { vach: mD, truc: 'ngang' }), M('d-di-bo', sB - 60, sB + 4, { vach: mB, xB }), M('d-tang', 1330, 1435), M('d-giam', 1540, 1645), M('d-ket-thuc', 2045, L)]; san.L = L; san.gd = 50; return san;
}
