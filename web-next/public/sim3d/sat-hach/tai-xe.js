// Chân ga, chân côn, tay số: "trợ côn" cho người học và người lái mẫu tự làm trọn bài thi.
import { chonLai, kep } from './lai-mau.js';
const { abs, min, max, sqrt, sin, cos, PI } = Math, RPM = 60 / (2 * PI);
const toi = (v, m, d) => (v < m ? min(m, v + d) : max(m, v - d));
/** vận tốc (m/s) khi nhả hết côn ở vòng tua cầm chừng */
export const vCam = (xe, so = xe.so) => { const m = xe.may, i = (so > 0 ? m.so[so - 1] : m.li || 1) * m.cuoi; return m.cc / RPM / i * m.r; };
/** Trợ côn: người lái chỉ dùng ga, phanh và tay số; máy tự đạp, nhả côn. st là bộ nhớ { doi } */
export function troCon(xe, dt, st) {
  if (xe.td || xe.may.tuCon) { if (st.doi !== undefined) { xe.vaoSo(st.doi); st.doi = undefined; } return; }
  if (st.doi !== undefined) { xe.con = toi(xe.con, 1, dt * 6); if (xe.con > 0.95) { xe.vaoSo(st.doi); st.doi = undefined; st.nghi = 0.12; } return; }
  if (st.nghi > 0) { st.nghi -= dt; return; } if (!xe.no || !xe.so) { xe.con = toi(xe.con, xe.no ? 0 : 1, dt * 4); return; }
  const v = abs(xe.v), vc = vCam(xe); let m;
  if (xe.phanh > 0.12 && v < vc * 1.15) m = 1; else if (xe.phanhTay && v < 0.1 && xe.ga < 0.05) m = 1; else if (v > vc * 0.97) m = 0; else if (xe.w * RPM < xe.may.cc * 0.8) m = 0.85; else m = kep(0.6 - 0.35 * xe.ga - 0.35 * v / vc, 0.05, 0.62);
  xe.con = toi(xe.con, m, dt * (m > xe.con ? 6 : v > vc * 0.8 ? 1.6 : 1.1));
}
const VACH_DUNG = new Set(['di-bo', 'duong-sat', 'ngang-doc', 'th-nhanh-chinh', 'th-di-bo', 'th-duong-sat', 'th-nguy-hiem', 'th-den-do']);
/** Người lái mẫu làm trọn bài thi trên sân */
export class TaiXe {
  constructor(xe, san, thi) { Object.assign(this, { xe, san, thi, k: 0, s: 0, u: 0, c: 0, lt: 0, l: 0, xongDung: new Set(), cho: 0, toc: 1 }); this.st = {}; }
  get chang() { return this.san.chang[this.k]; }
  /** dừng ở vạch của bài: trả về quãng đường còn lại tới điểm dừng, hoặc null */
  diemDung() {
    const t = this.thi, m = t.moc; if (t.nguyBao) return { d: 0, nguy: 1 }; if (!m?.vach || this.xongDung.has(t.i)) return null; let d = t.cach(m.vach) - 0.24;
    if (m.ma === 'd-di-bo') { const y = t.nguoiY; return y !== undefined && y > this.san.R - 1 && d > -0.3 && d < 40 ? { d } : null; } if (m.ma === 'nga-tu' || m.ma === 'd-den') { const x = t.den[m.truc]; if (x === 'xanh' || d < -0.4) return null; return { d }; } if (!VACH_DUNG.has(m.ma)) return null;
    if (m.ma === 'th-nguy-hiem') { if (!t.st.bao) return null; d -= 0.5; } if (m.ma === 'th-den-do' && t.st.ok) { return t.den.doc === 'do' ? { d } : null; }
    if (abs(this.xe.v) < 0.04 && d < 0.27 && t.st.ok) { this.cho += this.dt; if (this.cho > 0.9) { this.cho = 0; this.xongDung.add(t.i); return null; } } return { d };
  }
  buoc(dt) {
    this.dt = dt; const { xe, san, thi } = this, q = xe.x0, mo = xe.mo, v = thi.vat, m = thi.moc, ma = m?.ma || '', tt8 = thi.tt8; let c = this.chang;
    if (!xe.no) { if (!xe.td && !xe.may.tuCon) xe.con = 1; if (!xe.noMay()) xe.vaoSo(xe.td ? 'P' : 0); return; }
    /* chuẩn bị và xuất phát */
    if (!thi.batDau) { Object.assign(v, { day: true, mu: true, guong: true, trai: true, phai: true }); xe.xi = 1; if ((this.dau = (this.dau || 0) + dt) > 0.8) thi.lenh(); xe.phanh = 0.4; return; }
    xe.phanhTay = false;
    /* bám đường */
    let px = xe.x, py = xe.y; if (c.mooc) { const r = xe.mooc(); px = r.x; py = r.y; if (!this.vaoMooc) { this.vaoMooc = 1; this.s = c.p.gan(px, py, 0, 30).s; } }
    const g = c.p.gan(px, py, this.s - 0.6, this.s + 2.2, 0.25); this.s = max(this.s, g.s); const con = c.p.dai - this.s;
    if (con < 0.1 && this.k < san.chang.length - 1) { xe.phanh = 0.8; xe.ga = 0; xe.con = xe.td ? 0 : toi(xe.con, 1, dt * 5); if (abs(xe.v) < 0.03) { this.k++; this.s = 0; this.nghi = 0.7; this.moi = true; c = this.chang; const S = c.p.lui ? (xe.td ? 'R' : -1) : xe.td ? 'D' : 1; this.st.doi = S; } return; }
    if (this.nghi > 0) { this.nghi -= dt; xe.phanh = 0.6; xe.ga = 0; if (this.st.doi !== undefined) { if (!xe.td) xe.con = 1; xe.vaoSo(this.st.doi); this.st.doi = undefined; } this.lai(dt, c, 0.2); return; }
    /* tốc độ mong muốn */
    const hep = m?.vachMo || q.baBanh, V = mo ? (ma === 'vach-can' ? 1.7 : ma === 'so-8' ? 2.0 : 2.4) : c.p.lui ? 0.45 : hep ? 0.62 : san.loai === 'keo' ? 1.5 : 3.6; let vt = V;
    if (!mo && !hep) for (const h of [0, 2, 4, 6]) { const k = abs(c.p.tai(this.s + h).k); if (k > 0.02) vt = min(vt, sqrt((q.moocDai ? 0.5 : 0.8) / k)); } vt = min(vt, sqrt(2 * 0.35 * max(0.02, con - 0.05)) + (this.k === san.chang.length - 1 ? 1 : 0));
    let soBuoc = null; if (ma === 'doi-so' && !xe.td) { const [fx] = xe.dauXe, [a, b, e] = m.x.map((p) => p.x), cao = q.id === 'B' ? 2 : 3; if (fx > a - 6 && fx < b + 0.6) { vt = ['B', 'D1', 'D2'].includes(q.id) ? 7.6 : 6.3; soBuoc = fx > a + 0.4 ? cao : cao - 1; } else if (fx >= b + 0.6 && fx < e) { vt = 4.2; soBuoc = cao - 1; } else if (fx <= a) soBuoc = cao - 1; }
    if (san.loai === 'duong') { const T = ma === 'd-tang' ? 10.6 : ma === 'd-giam' ? 6.4 : ma === 'd-ket-thuc' ? max(0, sqrt(2 * 0.8 * max(0, 40 - (thi.s - m.s0)))) : ma === 'd-den' || ma === 'd-di-bo' ? 7 : 8.4; vt = min(T, vt + 9); if (!xe.td) { const n = xe.may.td < 3100 ? 1 : 0, g0 = ma === 'd-xuat-phat' ? 3 : abs(xe.v) < 5.9 ? 2 : (ma === 'd-tang' ? 4 : ma === 'd-giam' ? 2 : 3) + n, i = (s) => abs(xe.v) * xe.may.so[s - 1] * xe.may.cuoi / xe.may.r * RPM; soBuoc = g0; while (soBuoc > 1 && i(soBuoc) < xe.may.cc * (soBuoc > 2 ? 1.25 : 1.4)) soBuoc--; while (soBuoc < 5 && i(soBuoc) > xe.may.td * 0.82) soBuoc++; }
      if (ma === 'd-ket-thuc' && abs(xe.v) < 0.05 && thi.s > m.s0 + 5) { xe.phanh = 0.6; xe.ga = 0; if (!xe.td) xe.con = 1; xe.vaoSo(xe.td ? 'P' : 0); xe.phanhTay = true; xe.xi = -1; return; } }
    if (ma === 'th-vuot-xe' || (ma === 'th-nguy-hiem' && !thi.st.bao)) vt = 6.1; if (ma === 'th-quay-dau' || ma === 'th-re-phai' || ma === 'th-re-trai') vt = min(vt, abs(c.p.tai(this.s + 1).k) > 0.1 ? 1.7 : 3);
    const D = this.diemDung(); if (D) vt = D.nguy ? 0 : min(vt, D.d < 0.02 ? 0 : sqrt(2 * (ma === 'th-nguy-hiem' ? 2.4 : 0.5) * D.d)); if (thi.nguyBao) { v.khan = thi.nguyBao.t > 1.5 && !(thi.nguyBao.dung && thi.nguyBao.t > 4); }
    /* xi nhan */
    let xi = 0; if (san.loai === 'duong') xi = ma === 'd-xuat-phat' ? (thi.s < 25 ? 1 : 0) : ma === 'd-ket-thuc' ? -1 : 0; else if (san.loai === 'oto') { if (ma === 'xuat-phat') xi = thi.cach(m.vach) > -3 ? 1 : 0; else if (ma === 'nga-tu') xi = 1; else if (ma === 'ket-thuc') xi = -1; } else if (san.loai === 'moto' && tt8) { if (ma === 'mo-xuat-phat') xi = thi.cach(m.vach) > -0.4 ? 1 : 0; else if (ma === 'vach-thang') xi = 0; else if (!m && thi.moc2?.ma === 'vach-thang') xi = -1; else if (!m && thi.moc2?.ma === 'vach-can') xi = 1; } else if (san.loai === 'tinh-huong' && m) xi = ma === 'th-xuat-phat' ? (m.vong === 1 && thi.cach(m.vach) > -2 ? 1 : 0) : ma === 'th-ket-thuc' ? -1 : m.re ? (m.re === 'trai' ? 1 : -1) : 0; else if (san.loai === 'keo') xi = thi.s < 22 ? 1 : ma === 'coc-chuan' && m.s1 - thi.s < 14 ? -1 : 0; xe.xi = xi;
    this.chay(dt, vt, c.p.lui, soBuoc, D && D.d < 0.05 && abs(xe.v) < 0.12); this.lai(dt, c, max(0.25, abs(xe.v)));
  }
  /** giữ tốc độ vt bằng ga, côn, phanh */
  chay(dt, vt, lui, soBuoc, dung) {
    const xe = this.xe, m = xe.may, v = abs(xe.v), a = (v - (this.v0 ?? v)) / dt; this.v0 = v; this.am = (this.am || 0) + (a - (this.am || 0)) * 0.3;
    if (dung || vt < 0.02) { xe.ga = 0; xe.phanh = min(1, max(0.45, xe.phanh + dt * 3)); if (!xe.td && !m.tuCon) xe.con = 1; this.u = 0; this.c = 0; return; }
    if (xe.td) { const S = lui ? 'R' : 'D'; if (xe.so !== S) { xe.phanh = 0.5; xe.vaoSo(S); return; } } else {
      let S = lui ? -1 : soBuoc; if (S == null) { S = 1; while (S < 3 && vt * m.so[S - 1] * m.cuoi / m.r * RPM > m.td * (m.tuCon || xe.mo ? 0.62 : 0.4)) S++; if (v < 1.2 && !m.tuCon) S = 1; if (S > 1 && v * m.so[S - 1] * m.cuoi / m.r * RPM < m.cc * 1.15) S = max(1, xe.so); }
      if (S !== xe.so && this.st.doi === undefined && !(this.gan > 0)) { this.st.doi = S; this.gan = this.san.loai === 'duong' ? 0.45 : 0.9; } this.gan = max(0, (this.gan || 0) - dt);
      if (this.st.doi !== undefined) { xe.ga = 0; if (m.tuCon) { xe.vaoSo(this.st.doi); this.st.doi = undefined; } else { xe.con = toi(xe.con, 1, dt * 8); if (xe.con > 0.95) { xe.vaoSo(this.st.doi); this.st.doi = undefined; this.c = 0.25; } } return; }
    }
    const at = kep((vt - v) * 1.5, -2.2, xe.mo ? 2.4 : this.san.loai === 'duong' ? (xe.x0.moocDai ? 1.35 : 1.7) : 1.1), e = at - this.am, vc = xe.td || m.tuCon ? 0 : vCam(xe); if (at < -0.12) xe.phanh = kep(-at / 6.5, 0, 0.5); else xe.phanh = 0;
    if (vc && vt < vc * 1.25 && v < vc * 1.12) { // nhích côn
      this.c = kep(this.c + e * dt * 0.55, 0.08, 0.95); if (at < -0.12) this.c = min(this.c, 0.3); const c0 = xe.w * RPM < m.cc * 0.78 ? 0 : this.c; xe.con = toi(xe.con, 1 - c0, dt * 5); xe.ga = kep(0.06 + 0.35 * max(0, this.c - 0.35), 0, 0.5); this.u = 0.1; return;
    }
    if (vc) { if (v < vc * 0.92) { this.c = kep(this.c + dt * 0.5, 0.3, 0.8); xe.con = toi(xe.con, 1 - this.c, dt * 4); xe.ga = 0.25; this.u = 0.25; return; } xe.con = toi(xe.con, 0, dt * 2.2); this.c = 0.7; }
    this.u = kep(this.u + e * dt * 0.9, 0, 0.95); xe.ga = at < -0.12 ? 0 : kep(this.u + at * 0.05, 0, 1); if (at < -0.12) this.u *= 1 - dt * 2;
  }
  lai(dt, c, toc) {
    const { xe, san, thi } = this, m = thi.moc, q = xe.x0; this.lt -= dt; if (this.lt <= 0) { this.lt = xe.mo ? 0.05 : 0.08; let S = null; if (san.S) S = m?.vachMo ? san.S : (u, w) => san.S(u, w) - 0.2; else if (m?.hinh) S = m.hinh.S; this.l = chonLai(xe, san, c, this.s, { S, toc: max(0.3, toc), coc: san.coc.length ? san.coc.filter((o) => !o.bien) : null, le: xe.mo ? 0.06 : 0.12 }); }
    const r = (xe.mo ? 2.6 : 1.5) * dt; xe.lai = toi(xe.lai, this.l, r); void q; void sin; void cos;
  }
}
