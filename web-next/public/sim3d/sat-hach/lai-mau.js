// Người lái mẫu: thử trước nhiều cách đánh lái trong vài mét tới, chọn cách bám đường và không đè vạch.
// Dùng cho chế độ "Xem lái mẫu" và để kiểm thử rằng mọi hình sát hạch đều đi được.
import { goc } from './hinh.js';
import { toiHop } from './xe.js';
const { sin, cos, tan, abs, min, max, ceil, atan } = Math, kep = (v, a, b) => max(a, min(b, v));
/** lùi có rơ moóc: từ độ lệch của trục moóc suy ra góc gập cần có, rồi đánh lái để giữ góc gập đó */
function luiMooc(xe, c, s) {
  const q = xe.x0, Lt = q.moocCoSo, n = q.moocNoi, f = goc(xe.a - xe.am), r = c.p.tai(s), m = xe.mooc(), e = (m.y - r.y) * cos(r.a) - (m.x - r.x) * sin(r.a), eh = goc(xe.am + Math.PI - r.a);
  const kd = -(c.p.tai(s + Lt * 0.32).k - 0.16 * e - 0.75 * sin(eh)), kt = (p) => { const k = sin(p) / (Lt - n * cos(p)); return k / (cos(p) - n * k * sin(p)); };
  let lo = -0.85, hi = 0.85; for (let i = 0; i < 22; i++) { const g = (lo + hi) / 2; if (kt(g) < kd) lo = g; else hi = g; } const fd = (lo + hi) / 2;
  const k = (sin(f) / Lt + 0.9 * (f - fd)) / (1 - n * cos(f) / Lt); xe._J = abs(e); return kep(atan(k * xe.L) / xe.goc, -1, 1);
}
/** chọn góc lái (−1…1) để bám chặng c tại vị trí s (tính trong chặng) */
export function chonLai(xe, san, c, s, { S = null, le = 0.1, toc = 1.2, tam, coc = null } = {}) {
  if (c.p.lui && xe.x0.moocDai) return luiMooc(xe, c, s);
  const q = xe.x0, lui = c.p.lui, dir = lui ? -1 : 1, H = tam || (xe.mo ? 1.9 : max(3.6, q.coSo * 1.5) + toc * 0.6), ds = xe.mo ? 0.17 : H / 13, n = max(2, min(ceil(H / ds), ceil((c.p.dai - s) / ds))), dlai = (xe.mo ? 2.6 : 1.5) * ds / max(0.6, toc), hb = q.vet / 2, L = xe.L, gm = xe.goc;
  // góc lái cơ bản lấy theo độ cong của đường mẫu, rồi thử thêm bớt quanh đó
  const thu = [0, -0.04, 0.04, -0.1, 0.1, -0.18, 0.18, -0.3, 0.3, -0.5, 0.5, -0.85, 0.85], ref = [], co = [], bu = (k) => kep(atan(k * dir * L) / gm, -1, 1), som = 0.33 * toc; for (let i = 1; i <= n; i++) { ref.push(c.p.tai(s + i * ds)); co.push(bu(c.p.tai(s + (i - 1) * ds + som).k)); }
  let tot = 1e18, ra = xe.lai;
  for (const u1 of thu) for (const u2 of thu) {
    let x = xe.x, y = xe.y, a = xe.a, am = xe.am, l = xe.lai, J = 0.02 * abs(u1) + 0.01 * abs(u2);
    for (let i = 0; i < n; i++) {
      const m = kep(co[i] + (i < n * 0.42 ? u1 : u2), -1, 1); l += kep(m - l, -dlai, dlai); const k = tan(l * gm) / L, d = dir * ds; a += k * d / 2; x += d * cos(a); y += d * sin(a); a += k * d / 2;
      if (q.moocDai) { const p = a - am; am += (d * sin(p) + q.moocNoi * d * k * cos(p)) / q.moocCoSo; if (abs(a - am) > 0.95) J += 60 * (abs(a - am) - 0.95); }
      const r = ref[i], ca = cos(a), sa = sin(a);
      const e = (y - r.y) * cos(r.a) - (x - r.x) * sin(r.a), eh = goc(a - r.a - (lui ? Math.PI : 0)); J += (e * e * (xe.mo ? 9 : 15) + eh * eh * (xe.mo ? 0.7 : 3)) * (i === n - 1 ? 2.5 : 1);
      if (S) { const w = xe.mo ? [[x, y], [x + L * ca, y + L * sa]] : q.baBanh ? [[x + L * ca, y + L * sa], [x - hb * sa, y + hb * ca], [x + hb * sa, y - hb * ca]] : [[x - hb * sa, y + hb * ca], [x + hb * sa, y - hb * ca], [x + L * ca - hb * sa, y + L * sa + hb * ca], [x + L * ca + hb * sa, y + L * sa - hb * ca]]; if (q.moocDai) { const hx = x + q.moocNoi * ca, hy = y + q.moocNoi * sa, tx = hx - q.moocCoSo * cos(am), ty = hy - q.moocCoSo * sin(am); w.push([tx - hb * sin(am), ty + hb * cos(am)], [tx + hb * sin(am), ty - hb * cos(am)]); } for (const [u, v] of w) { const g = S(u, v) + le; if (g > 0) J += 30 * g + 1500 * g * g + (g > le ? 25 : 0); } }
      if (coc && !(i % 2)) { const f = (xe.truoc - xe.sau) / 2, R = [[x + f * ca, y + f * sa, q.dai / 2, q.rong / 2, a]]; if (q.moocDai) { const hx = x + q.moocNoi * ca, hy = y + q.moocNoi * sa, u = q.moocTruoc - q.moocDai / 2; R.push([hx + u * cos(am), hy + u * sin(am), q.moocDai / 2, q.moocRong / 2, am]); } for (const o of coc) for (const h of R) { const g = 0.45 - toiHop(o.x, o.y, h); if (g > 0) J += 30 * g * g + 6 * g; } }
      if (J > tot) break;
    }
    if (J < tot) { tot = J; ra = kep(co[0] + u1, -1, 1); }
  }
  xe._J = tot; return ra;
}
export { kep, atan };
