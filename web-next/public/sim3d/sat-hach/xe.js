// Vật lý xe sát hạch: động cơ, côn, hộp số, phanh, dốc, quay vòng, rơ moóc. Không dính đồ hoạ, chạy được trong Node.
// Gốc xe là tâm trục sau; góc a ngược chiều kim đồng hồ; lai > 0 là đánh sang trái.
const { PI, sin, cos, tan, abs, min, max, hypot, sign, atan } = Math, G = 9.81;
const kep = (v, a, b) => max(a, min(b, v)), RPM = 60 / (2 * PI);
/* m khối lượng, T mô men lớn nhất, cc vòng tua cầm chừng, td vòng tua tối đa, r bán kính bánh, cuoi truyền lực cuối, so tỉ số truyền, li số lùi, J quán tính máy */
export const MAY = {
  con4: { m: 1280, T: 140, cc: 800, td: 6000, r: 0.3, cuoi: 4.1, so: [3.55, 1.95, 1.3, 0.97, 0.78], li: 3.4, J: 0.16 },
  tai1: { m: 4800, T: 320, cc: 700, td: 3600, r: 0.38, cuoi: 5.1, so: [5.0, 2.9, 1.65, 1.0, 0.78], li: 4.7, J: 0.5 },
  tai2: { m: 9500, T: 660, cc: 650, td: 2900, r: 0.48, cuoi: 5.4, so: [6.4, 3.85, 2.35, 1.5, 1.0], li: 6.0, J: 1.3 },
  bus1: { m: 3600, T: 340, cc: 750, td: 3900, r: 0.36, cuoi: 4.4, so: [4.9, 2.7, 1.55, 1.0, 0.79], li: 4.6, J: 0.45 },
  bus2: { m: 7200, T: 560, cc: 680, td: 3000, r: 0.42, cuoi: 4.9, so: [5.8, 3.4, 2.0, 1.3, 1.0], li: 5.4, J: 1.0 },
  bus3: { m: 12500, T: 860, cc: 600, td: 2600, r: 0.5, cuoi: 5.1, so: [6.3, 3.7, 2.3, 1.5, 1.0], li: 5.9, J: 1.9 },
  keo: { m: 13000, T: 950, cc: 600, td: 2600, r: 0.5, cuoi: 4.9, so: [6.9, 4.1, 2.45, 1.55, 1.0], li: 6.4, J: 2.0 },
  xeso: { m: 175, T: 8.6, cc: 1400, td: 9000, r: 0.29, cuoi: 1, so: [33, 20.5, 15, 12], li: 0, J: 0.012, tuCon: 1 },
  mo250: { m: 250, T: 23, cc: 1300, td: 9500, r: 0.31, cuoi: 1, so: [27, 18.5, 14, 11.3, 9.6], li: 0, J: 0.02 },
  baBanh: { m: 420, T: 13, cc: 1200, td: 8000, r: 0.3, cuoi: 1, so: [40, 24, 16, 12], li: 38, J: 0.02 },
};
export class Xe {
  constructor(spec, { tuDong = false } = {}) {
    this.x0 = spec; this.may = MAY[spec.may]; this.td = !!(tuDong && !spec.haiBanh); this.goc = atan(spec.coSo / (Math.sqrt(max(0.05, spec.rqv ** 2 - spec.coSo ** 2)) - (spec.vet || 0) / 2)); this.L = spec.coSo; this.truoc = spec.coSo + spec.dauXe; this.sau = spec.dai - this.truoc;
    this.kl = this.may.m + (spec.moocKl || 0); this.mo = !!spec.haiBanh; this.soMax = this.may.so.length; this.dat({ x: 0, y: 0, a: 0 });
  }
  /** đặt xe vào chỗ, kể cả rơ moóc thẳng hàng */
  dat({ x, y, a }, { no = false, so } = {}) {
    Object.assign(this, { x, y, a, v: 0, lai: 0, w: no ? this.may.cc / RPM : 0, no, so: so ?? (this.td ? 'P' : 0), con: 0, ga: 0, phanh: 0, phanhTay: !this.mo, k: 0, gia: 0, lan: 0, nghieng: 0, chan: false, doChan: 0, do: false, am: a, tuSo: 1, giatLan: 0, soLanChet: 0, quayBanh: 0, doc: 0, _con: 1, yeu: 0, xocN: 0 });
    this.xi = 0; this.coi = 0;
  }
  get kmh() { return abs(this.v) * 3.6; } get rpm() { return this.w * RPM; }
  get dauXe() { return this.diem(this.truoc, 0); }
  /** điểm trên xe: f mét về phía trước trục sau, l mét sang trái */
  diem(f, l = 0) { const c = cos(this.a), s = sin(this.a); return [this.x + f * c - l * s, this.y + f * s + l * c]; }
  /** tâm vết các bánh: xe con, xe tải 4 bánh; mô tô 2; ba bánh 3; cộng bánh rơ moóc */
  banh() {
    const q = this.x0, t = q.vet / 2; if (this.mo) return [this.diem(this.L), this.diem(0)]; const b = q.baBanh ? [this.diem(this.L), this.diem(0, t), this.diem(0, -t)] : [this.diem(this.L, t), this.diem(this.L, -t), this.diem(0, t), this.diem(0, -t)];
    if (q.moocDai) { const m = this.mooc(); b.push([m.x - sin(this.am) * t, m.y + cos(this.am) * t], [m.x + sin(this.am) * t, m.y - cos(this.am) * t]); } return b;
  }
  /** trục rơ moóc: điểm nối cách trục sau moocNoi mét (âm là phía sau trục) */
  mooc() { const q = this.x0, [hx, hy] = this.diem(q.moocNoi, 0); return { hx, hy, x: hx - q.moocCoSo * cos(this.am), y: hy - q.moocCoSo * sin(this.am) }; }
  /** các hình chữ nhật thân xe [tâm x, tâm y, nửa dài, nửa rộng, góc] */
  than() { const q = this.x0, c = this.diem((this.truoc - this.sau) / 2), r = [[c[0], c[1], q.dai / 2, q.rong / 2, this.a]]; if (q.moocDai) { const m = this.mooc(), t = q.moocTruoc, s = q.moocDai - t; const u = (t - s) / 2; r.push([m.hx + (u - 0) * cos(this.am) , m.hy + (u) * sin(this.am), q.moocDai / 2, q.moocRong / 2, this.am]); } return r; }
  goc4(i = 0) { const [x, y, h, k, a] = this.than()[i], c = cos(a), s = sin(a); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [x + u * h * c - v * k * s, y + u * h * s + v * k * c]); }
  /** nổ máy: phải đạp côn hoặc về số 0 (số tự động: P hoặc N, chân phanh) */
  noMay() { if (this.no) return true; const ok = this.td ? this.so === 'P' || this.so === 'N' : this.so === 0 || this.con > 0.8 || this.may.tuCon; if (ok) { this.no = true; this.w = this.may.cc / RPM * 1.15; } return ok; }
  tatMay() { this.no = false; }
  /** vào số; trả về false nếu chưa đạp côn */
  vaoSo(s) {
    if (this.td) { if (abs(this.v) > 1 && (s === 'P' || (s === 'R' && this.v > 0) || (s === 'D' && this.v < 0))) return false; this.so = s; return true; }
    if (s === this.so) return true; if (s === -1 && (!this.may.li || this.v > 0.6)) return false; if (s > this.soMax || s < -1) return false; if (!this.may.tuCon && this.con < 0.6 && this.no) return false; this.so = s; return true;
  }
  tiSo() { const m = this.may; if (this.td) { if (this.so === 'R') return -m.li * m.cuoi; if (this.so !== 'D') return 0; const v = this.kmh, len = [0, 17, 34, 52, 74, 999]; if (v > len[this.tuSo] + 2) this.tuSo = min(5, this.tuSo + 1); else if (this.tuSo > 1 && v < len[this.tuSo - 1] - 4) this.tuSo--; return m.so[this.tuSo - 1] * m.cuoi; } return this.so > 0 ? m.so[this.so - 1] * m.cuoi : this.so < 0 ? -m.li * m.cuoi : 0; }
  /** một bước mô phỏng; cao(x,y) là độ cao mặt đường */
  buoc(dt, cao) {
    const n = max(1, Math.ceil(dt / 0.004)), h = dt / n, m = this.may; const v0 = this.v;
    if (cao) { const [fx, fy] = this.diem(this.L), z1 = cao(fx, fy), z0 = cao(this.x, this.y); this.doc = this.mo ? 0 : atan((z1 - z0) / this.L); if (this.mo && abs(z1 - (this._z1 || 0)) > 0.02) this.xocN = 1; this._z1 = z1; }
    for (let i = 0; i < n; i++) this.nho(h);
    this.gia = (this.v - v0) / dt; this.xocN *= 1 - min(1, dt * 7);
    // mô tô: xe chậm quá thì người lái phải chống chân
    if (this.mo) { this.nghieng += (atan(this.v * this.v * this.k / G) - this.nghieng) * min(1, dt * 8); if (this.no && abs(this.v) < 0.55) this.yeu += dt; else this.yeu = 0; const c = this.yeu > 0.7 || (abs(this.v) < 0.05); if (c && !this.chan) { this.chan = true; this.doChan++; } if (abs(this.v) > 0.9) this.chan = false; if (abs(this.v * this.v * this.k) > 7.2 && !this.do) this.do = true; }
    if (this.do) { this.v *= max(0, 1 - dt * 6); this.no = false; this.nghieng += (1.35 * (sign(this.nghieng) || 1) - this.nghieng) * min(1, dt * 6); }
    this.rung = max(0, (this.rung || 0) - dt); void m;
  }
  nho(h) {
    const m = this.may, i = this.tiSo(), wB = this.v / m.r, wr = wB * i, cc = m.cc / RPM, T = m.T; let Tm = 0, Tc = 0;
    if (this.no) { const u = this.w / (m.td / RPM), hinh = kep(0.62 + 1.5 * u - 1.35 * u * u, 0, 1); Tm = this.ga * T * hinh * (this.w > m.td / RPM ? 0 : 1); if (this.w < cc * 1.08) Tm += kep((cc * 1.02 - this.w) / cc * 5, 0, 0.42) * T; Tm -= T * (0.05 + 0.1 * u); } else Tm = -sign(this.w) * T * 0.25;
    const kC = m.J / h * 0.45;
    if (this.td) { if (i) { const kf = T / (260 * 260) * 2.4, w = this.w; Tc = this.no ? (wr < w ? kf * (w * w - max(0, wr) * w) : -kf * 0.5 * (wr - w) * w) : 0; Tc = kep(Tc, -T * 0.5, T * 1.8); } }
    else if (i) { let c = m.tuCon ? kep((this.w - 160) / 110, 0, 1) : 1 - this.con; if (m.tuCon && wr > 170) c = 1; const cap = c * c * T * 1.7; Tc = kep(kC * (this.w - wr), -cap, cap); }
    const w1 = this.w; this.w = max(0, this.w + (Tm - Tc) / m.J * h);
    if (this.no && !this.td && !m.tuCon) { if (i && abs(this.v) > 0.15 && this.w < cc * 0.72 && this.con < 0.7 && !this.rung && w1 > this.w) { this.rung = 1.5; this.giatLan++; } if (this.w < cc * 0.42 && i && this.con < 0.95) { this.no = false; this.soLanChet++; this.w = 0; } }
    const F = Tc * i * 0.92 / m.r - this.kl * G * sin(this.doc), can = this.phanh * this.kl * 7.2 + (this.phanhTay ? this.kl * 3 : 0) + (this.td && this.so === 'P' ? this.kl * 4 : 0) + this.kl * G * 0.013 + 0.45 * this.v * this.v * (this.mo ? 0.6 : 1.5);
    const q = this.kl + (i ? m.J * i * i / m.r / m.r * (this.td ? 0 : (1 - this.con) * 0) : 0); let v = this.v + F / q * h; const g = can / q * h; v = abs(v) <= g ? 0 : v - sign(v) * g; this.v = v;
    // quay vòng (mô hình xe đạp), mô tô nghiêng nên bẻ lái ít dần khi nhanh
    const gm = this.goc * (this.mo ? min(1, 5.5 / (abs(v) * abs(v) * tan(this.goc) / this.L + 1e-6)) : 1), d = kep(this.lai, -1, 1) * gm; this.goclai = d; this.k = tan(d) / this.L; const da = v * this.k * h; this.x += v * cos(this.a + da / 2) * h; this.y += v * sin(this.a + da / 2) * h; this.a += da; this.quayBanh += v / m.r * h;
    if (this.x0.moocDai) { const p = this.a - this.am, w = v * this.k; this.am += (v * sin(p) + this.x0.moocNoi * w * cos(p)) / this.x0.moocCoSo * h; const lech = this.a - this.am, mx = 1.45; if (abs(lech) > mx) { this.am = this.a - sign(lech) * mx; this.v *= 0.9; this.gap = true; } else this.gap = false; }
  }
}
/** khoảng cách từ điểm tới hình chữ nhật xoay (âm = ở trong) */
export const toiHop = (px, py, [x, y, h, k, a]) => { const c = cos(a), s = sin(a), u = abs((px - x) * c + (py - y) * s) - h, v = abs(-(px - x) * s + (py - y) * c) - k; return u > 0 && v > 0 ? hypot(u, v) : max(u, v); };
