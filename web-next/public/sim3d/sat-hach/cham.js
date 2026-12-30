// Chấm sát hạch theo đúng trình tự bài và mức điểm của thông tư. Không dính đồ hoạ, chạy được trong Node.
// Mức điểm và lời loa nằm ở dữ liệu (collection driving-sat-hach); file này chỉ quyết định khi nào phạm lỗi.
import { toiHop } from './xe.js';
const { sin, cos, abs, min, max, floor, hypot } = Math;
const OTO = { B: 24, D1: 24, D2: 24, C1: 20, C: 20, D: 20 };
export class Thi {
  /** o: { san, xe, hang (spec), luat ('tt12'|'tt108'), loi: Map mã → {ten, tru}, thi: bool, phut, ngau: () => số, nguy: bool } */
  constructor(o) {
    Object.assign(this, { diem: 100, loi: [], tin: [], t: 0, tBai: 0, i: -1, s: 0, xong: false, dat: null, lyDo: '', batDau: false, den: { doc: 'do', ngang: 'do', t: 0 }, nguyBao: null, st: {}, qua: {}, tk: 0, tieng: 0, hong: 0, nguong: 80, daGhep: {}, cocDo: new Set(), vat: { day: false, khan: false, mu: true, guong: false, trai: false, phai: false } }, o);
    const x = this.xe; this.m0 = { chet: x.soLanChet, rung: x.giatLan, chan: x.doChan }; this.L = this.san.L; this.tt8 = this.luat === 'tt108'; this.rv = 0;
    const n = this.san.nguyHiem; if (n && this.nguy !== false) this.sNguy = n[floor(this.ngau() * n.length)];
  }
  get moc() { return this.i >= 0 ? this.san.moc[this.i] : null; }
  bao(loai, o = {}) { this.tin.push({ loai, ...o }); }
  /** trừ điểm; tru = 'X' là đình chỉ */
  pham(ma, them = '') {
    if (this.xong) return; const l = this.loi0(ma), tru = l.tru; const bai = this.moc?.ma || ''; this.loi.push({ ma, ten: l.ten + them, tru, bai, t: this.t });
    if (tru === 'X') { this.bao('loi', { ma, ten: l.ten, tru }); if (this.thi) this.ket(false, l.ten); else this.hong++; return; }
    this.diem -= tru; this.bao('loi', { ma, ten: l.ten, tru }); if (this.thi && this.diem < this.nguong) this.ket(false, 'Điểm dưới ' + this.nguong);
  }
  loi0(ma) { const l = this.bangLoi.get(ma); if (!l) return { ten: ma, tru: 5 }; const t = l.tru; return { ten: l.ten, tru: typeof t === 'object' ? t[this.luat + '-' + this.nhom] ?? t[this.luat] : t }; }
  ket(dat, lyDo = '') { if (this.xong) return; this.xong = true; this.dat = dat && this.diem >= this.nguong && !this.loi.some((l) => l.tru === 'X'); this.lyDo = lyDo; this.bao('ket', { dat: this.dat, lyDo }); }
  /** một lần cho mỗi khoá trong bài đang làm */
  mot(k, ma) { if (!this.qua[k]) { this.qua[k] = 1; this.pham(ma); } }
  cach(v) { const [fx, fy] = this.xe.dauXe; return (v.x - fx) * cos(v.a) + (v.y - fy) * sin(v.a); }
  lenh() { if (this.batDau) return; this.batDau = true; this.tLenh = this.t; this.bao('lenh'); }

  buoc(dt) {
    if (this.xong) return; const x = this.xe, v = this.vat; this.t += this.batDau ? dt : 0;
    if (x.soLanChet > this.m0.chet) { this.m0.chet = x.soLanChet; if (this.batDau) this.pham(this.san.loai === 'duong' ? 'd-chet-may' : 'chet-may'); }
    if (x.giatLan > this.m0.rung) { this.m0.rung = x.giatLan; if (this.batDau && ['b1', 'keo', 'duong'].includes(this.san.loai)) this.pham(this.san.loai === 'duong' ? 'd-rung' : 'rung-giat'); }
    if (x.doChan > this.m0.chan) { this.m0.chan = x.doChan; if (this.batDau && this.i > 0 && !this.choDung()) this.pham('chong-chan'); }
    if (x.do) return this.pham('do-xe'), this.ket(false, 'Đổ xe');
    this.tien(dt); this.chung(dt, v);
    const m = this.moc; if (m && !this.xong) (this['b_' + m.ma.replace(/-/g, '_')] || this.b_hinh).call(this, m, dt);
    this.lx = x.xi;
  }
  /** tiến độ trên đường mẫu và chuyển bài */
  tien() {
    const { san, xe } = this, M = san.moc, m = this.moc; let px = xe.x, py = xe.y;
    if (m?.tuDo) { // trong bài ghép xe: đi thế nào cũng được, xong khi đã ra lại đường
      const g = san.gan(px, py, m.s1 - 6, m.s1 + 14), h = san.tai(g.s); this.s = max(this.s, m.s0);
      if (this.st.vao > 4 && g.d < 2.2 && g.s > m.s1 + (this.st.xong ? -0.6 : 7) && cos(xe.a - h.a) > 0.85) { this.s = g.s; this.roi(m); this.i++; this.vaoBai(); }
      return;
    }
    const lui = this.toi && m?.ma === 'b1-tien'; if (lui) { this.roi(m); this.i++; this.s = san.moc[1].s0; this.vaoBai(); return; }
    const g = san.gan(px, py, this.san.loai === 'b1' && m ? max(m.s0 + 0.02, this.s - 5) : this.s - 5, this.san.loai === 'b1' && m ? min(m.s1 - 0.02, this.s + 9) : this.s + 9); if (g.d < 6 || !this.lech) this.s = g.s; this.lech = g.d;
    if (g.d > 8.5 && this.batDau) { if (this.thi) return this.pham('sai-trinh-tu'); if (!this.qua.lech) { this.qua.lech = 1; this.bao('lech'); } } else if (g.d < 4) this.qua.lech = 0;
    const k = M.findIndex((q, j) => j > this.i && this.s >= q.s0); if (m && this.s > m.s1 && !(k > this.i)) { this.roi(m); this.i += 0.5; }
    if (k > this.i && this.s <= M[k].s1) { if (m) this.roi(m); this.i = k; this.vaoBai(); }
  }
  get moc2() { return this.san.moc[floor(this.i)]; }
  vaoBai() { const m = this.moc; this.st = { vao: 0, dung: [], t0: this.t }; this.qua = { lech: this.qua.lech }; this.tBai = 0; if (m) { this.bao('bai', { ma: m.ma, lan: m.lan, vong: m.vong }); if (m.ma === 'nga-tu') { this.den = { doc: 'do', ngang: 'do', t: 5 + this.ngau() * 6, truc: m.truc }; } if (m.ma === 'd-den') this.den = { doc: 'xanh', ngang: 'do', t: 9 + this.ngau() * 6, truc: 'ngang' }; if (m.ma === 'th-den-do') this.den = { doc: 'do', ngang: 'xanh', t: 6, truc: 'doc' }; } }
  roi(m) { const f = this['r_' + m.ma.replace(/-/g, '_')]; if (f) f.call(this, m); this.bao('qua', { ma: m.ma }); }
  choDung() { const m = this.moc; return !m || m.vach || ['ghep'].includes(m.ma) || this.nguyBao || this.i % 1; }

  chung(dt, v) {
    const x = this.xe, st = this.st, k = x.kmh, m = this.moc; st.vao = (st.vao || 0) + abs(x.v) * dt; this.tBai += dt;
    const xan = this.den; if (xan.truc) { xan.t -= dt; if (xan.t <= 0) { const c = xan[xan.truc], n = { do: ['xanh', 30], xanh: ['vang', 3], vang: ['do', 14] }[c]; xan[xan.truc] = n[0]; xan.t = n[1]; if (n[0] === 'xanh') st.xanh = this.t; } }
    if (!this.batDau) return;
    if (this.san.loai === 'duong') this.chungDuong(dt); else if (this.san.loai === 'oto') {
      const gh = OTO[this.hang.id]; if (k > gh + 0.5 && m?.ma !== 'doi-so') { this.tk += dt; if (this.tk >= 3) { this.tk = 0; this.pham('qua-toc-do'); } } else this.tk = 0;
      if (x.rpm > 4000 && !this.rv) { this.rv = 1; this.pham('vong-tua'); } else if (x.rpm < 3700) this.rv = 0;
      if (this.t > this.phut * 60) { this.hg = (this.hg || 0) + dt; if (this.hg >= 3) { this.hg = 0; this.pham('qua-gio'); } }
      for (const [px, py] of x.banh()) if (this.san.S(px, py) > 0.24) { if (this.thi) return this.pham('len-via'); if (!this.via) { this.via = 1; this.pham('len-via'); } this.conVia = 0.6; }
      if (this.conVia > 0) this.conVia -= dt; else this.via = 0;
      if (m?.phut && this.tBai > m.phut * 60 * ((st.lanGio || 0) + 1)) { st.lanGio = (st.lanGio || 0) + 1; this.pham('bai-qua-gio'); }
      this.nguyHiem(dt, v);
    } else {
      const q = this.phut * 60, buoc = this.tt8 ? (this.san.loai === 'moto' || this.san.loai === 'b1' ? 15 : 30) : 60; if (this.t > q + buoc * ((this.lanGio || 0) + (this.tt8 ? 1 : 0)) ) { this.lanGio = (this.lanGio || 0) + 1; this.pham('qua-gio-mo'); }
      if (this.san.loai === 'b1' || this.san.loai === 'keo') { if (k > 21) { if (!this.qt) { this.qt = 1; this.pham('qua-toc-do'); } } else this.qt = 0; }
    }
  }
  /** tình huống nguy hiểm ngẫu nhiên: dừng trong 3 giây, bật đèn khẩn cấp trong 5 giây, tắt trước khi đi tiếp */
  nguyHiem(dt, v) {
    if (this.sNguy === undefined) return; const n = this.nguyBao, x = this.xe;
    if (!n) { if (this.s > this.sNguy && !(this.moc) && !this.daNguy) { this.nguyBao = { t: 0 }; this.daNguy = true; this.bao('nguy'); } return; }
    n.t += dt; if (abs(x.v) < 0.06) n.dung = n.dung ?? n.t; if (v.khan) n.nut = n.nut ?? n.t;
    if (!n.dung && n.t > 3 && !n.l1) { n.l1 = 1; this.pham('nguy-khong-phanh'); } if (!n.nut && n.t > 5 && !n.l2) { n.l2 = 1; this.pham('nguy-khong-nut'); }
    if (n.dung && n.nut && !v.khan && n.t > 1) { this.nguyBao = null; this.bao('het-nguy'); return; }
    if (n.t > 5 && n.dung !== undefined && abs(x.v) > 0.5) { if (v.khan) { this.pham('nguy-khong-tat'); this.nguyBao = null; } else if (!n.nut) this.nguyBao = null; } if (n.t > 25) this.nguyBao = null;
  }
  /* ---------- dừng trước vạch ---------- */
  dungVach(m, { xaMa = 'dung-chua-den', quaMa = 'dung-qua-vach', khongMa = 'khong-dung', het = 1.6 } = {}) {
    const st = this.st, d = this.cach(m.vach), dung = abs(this.xe.v) < 0.05; st.d = d;
    if (dung && !st.dangDung) { st.dangDung = true; st.dDung = d; st.tDung = this.t; if (d <= 0.5 && d >= -0.02) { st.ok = true; this.bao('dung-dung'); } else if (d > 0.5 && d < 4) st.xa = true; else if (d < 0 && d > -het) st.lo = true; } if (!dung && abs(this.xe.v) > 0.25) st.dangDung = false;
    if (d < -het && !st.cham) { st.cham = true; if (st.ok) return; if (st.lo) this.pham(quaMa); else if (st.xa) this.pham(xaMa); else this.pham(khongMa); }
  }
  b_xuat_phat(m) {
    const st = this.st, d = this.cach(m.vach), T = this.t - (this.tLenh || 0); st.d = d;
    if (!this.batDau) { if (d < 0) { this.mot('som', 'xi-nhan-xuat-phat'); this.lenh(); } return; }
    if (d < 0 && !st.qua) { st.qua = true; if (!this.vat.day) this.pham('day-an-toan'); if (this.xe.xi !== 1) this.pham('xi-nhan-xuat-phat'); }
    if (!st.qua && T > 20) this.mot('q20', 'xuat-phat-20'); if (!st.qua && T > 30) this.mot('q30', 'xuat-phat-30'); if (d < -5 && this.xe.xi === 1) this.mot('tat', 'khong-tat-xi-nhan');
  }
  b_di_bo(m) { this.dungVach(m); }
  b_duong_sat(m) { this.dungVach(m); }
  b_ngang_doc(m) {
    const st = this.st; this.dungVach(m, { xaMa: 'dung-chua-den', quaMa: 'doc-qua-vach', khongMa: 'doc-khong-dung' });
    if (st.dangDung || st.moc !== undefined) { const p = this.xe.x * cos(m.vach.a) + this.xe.y * sin(m.vach.a); if (st.moc === undefined) st.moc = p; st.moc = max(st.moc, p); if (st.moc - p > 0.5 && !st.cham) this.mot('tut', 'doc-tut'); if (!st.cham && this.t - st.tDung > 30) this.mot('q30', 'doc-qua-30'); }
  }
  /** đè vạch trong hình: trừ ngay, còn đè thì cứ 5 giây trừ tiếp */
  deVach(dt) { const st = this.st; let e = -9; for (const [px, py] of this.xe.banh()) e = max(e, this.san.S(px, py)); st.mep = -e; if (e > 0.02) { st.de = (st.de || 0) + dt; if (!st.dangDe) { st.dangDe = true; st.de = 0; this.pham('de-vach'); } else if (st.de >= 5) { st.de = 0; this.pham('de-vach'); } } else if (e < -0.03) st.dangDe = false; }
  b_vuong_goc(m, dt) {
    this.deVach(dt); const v = m.vet, b = this.xe.banh(), st = this.st, tr = (q) => q[0] > v.x0 && q[0] < v.x1, trong = (q) => q[1] > v.y0 - 0.02 && q[1] < v.y1 + 0.02;
    for (const [k, q] of [['truoc', b[1]], ['sau', b[3]]]) if (tr(q)) { st[k] = st[k] ?? true; if (!trong(q)) st[k] = false; } // xe đi về hướng tây, bánh bên phải ở phía bắc
    if (b[3][0] < v.x0 && !st.vet) { st.vet = 1; if (!(st.truoc && st.sau)) this.pham('khong-qua-vet'); else this.bao('dung-dung'); }
  }
  b_quanh_co(m, dt) { this.deVach(dt); }
  b_nga_tu(m) {
    const st = this.st, d = this.cach(m.vach), den = this.den[m.truc], x = this.xe; st.d = d; const dung = abs(x.v) < 0.05;
    if (dung && d > 0.5 && d < 5 && den === 'do') st.xa = true; if (dung && d <= 0.5 && d >= -0.02) { if (!st.ok) this.bao('dung-dung'); st.ok = true; st.xa = false; } if (dung && d < -0.05 && d > -2 && den === 'do' && !st.lo) { st.lo = true; this.pham('dung-qua-vach'); }
    if (d < -0.05 && !st.qua) { if (den === 'do' && !dung && d < -0.6) { st.qua = true; if (!st.lo) this.pham('vuot-den-do'); } else if (den !== 'do') { st.qua = true; if (st.xa && !st.ok) this.pham('dung-chua-den'); } if (st.qua && x.xi !== (m.re === 'trai' ? 1 : -1)) this.pham('xi-nhan-re'); }
    if (st.xanh && !st.het) { const T = this.t - st.xanh, q = hypot(x.x - m.vach.x, x.y - m.vach.y) > 14; if (q) st.het = 1; else { if (T > 20) this.mot('q20', 'nga-tu-20'); if (T > 30) this.mot('q30', 'nga-tu-30'); } }
  }
  b_doi_so(m) {
    if (this.xe.td) return; const id = this.hang.id, gh = OTO[id], cao = id === 'B' ? 2 : 3, st = this.st, [px] = this.xe.dauXe, [a, b, c] = m.x.map((q) => q.x), so = this.xe.so, k = this.xe.kmh;
    if (px > a && px < b) { if (so >= cao) st.len = true; if (k > gh) st.nhanh = true; } if (px >= b && !st.g1) { st.g1 = 1; if (!st.len) this.pham('doi-so-len'); if (!st.nhanh) this.pham('doi-toc-len'); }
    if (px > b && px < c) { if (so > 0 && so < cao) st.xuong = true; if (k < gh) st.cham = true; } if (px >= c && !st.g2) { st.g2 = 1; if (!st.xuong) this.pham('doi-so-xuong'); if (!st.cham) this.pham('doi-toc-xuong'); }
  }
  /** cả thân xe nằm trong ô */
  trongO(o, i = 0) { return this.xe.goc4(i).every(([px, py]) => px > o.x0 - 0.05 && px < o.x1 + 0.05 && py > o.y0 - 0.05 && py < o.y1 + 0.05); }
  b_ghep(m, dt) {
    this.deVach(dt); const o = m.o, st = this.st, x = this.xe; st.trong = this.trongO(o); const n = x.goc4(), lui = n[2]; const cd = o.day[0] ? o.x1 - max(lui[0], n[3][0]) : o.y1 - max(lui[1], n[3][1]); st.day = cd;
    if (st.trong && cd < 0.6 && !st.xong) { st.xong = true; this.bao('ghep-xong'); } if (!st.xong && st.vaoO && !this.chamO(o)) { st.vaoO = false; if (st.trongLau) { st.trongLau = 0; } } if (this.chamO(o)) st.vaoO = true;
  }
  chamO(o) { const [px, py] = this.xe.diem(-this.xe.sau * 0.6, 0); return px > o.x0 && px < o.x1 && py > o.y0 && py < o.y1; }
  b_ghep_ngang(m, dt) { this.b_ghep(m, dt); }
  b_ghep_doc(m, dt) { this.b_ghep(m, dt); }
  r_ghep_ngang() { if (!this.st.xong) this.pham(this.st.vaoO ? 'ghep-sai' : 'chua-ghep'); }
  r_ghep_doc() { this.r_ghep_ngang(); }
  b_ket_thuc(m) { const d = this.cach(m.vach); this.st.d = d; if (d < 0) { if (this.xe.xi !== -1) this.pham('xi-nhan-ket-thuc'); this.ket(true); } }

  /* ---------- mô tô ---------- */
  b_mo_xuat_phat(m) {
    const st = this.st, d = this.cach(m.vach), v = this.vat; st.d = d; if (d < 0 && !st.qua) { st.qua = true; if (!this.batDau) this.lenh(); if (!v.mu) this.pham('mu-bao-hiem'); if (this.tt8) { if (!v.trai || !v.phai) this.pham('khong-quan-sat'); if (!v.guong) this.pham('chinh-guong'); if (!this.xi1) this.pham('xi-nhan'); } }
    if (this.xe.xi === 1) this.xi1 = 1;
  }
  /** hình có hai vạch giới hạn */
  b_hinh(m) {
    const h = m.hinh; if (!h) return; const st = this.st; let n = 0, e = -9; const b = this.xe.banh(); for (const [px, py] of b) { const d = h.S(px, py); e = max(e, d); if (d > 0.02) n++; } st.mep = -e; if (n && !st.dangDe) { st.dangDe = true; this.pham('de-vach-mo'); } else if (!n && e < -0.03) st.dangDe = false; if (n >= 2) this.mot('ra', 'ra-ngoai-hinh');
    if (h.can) h.can.forEach((q, j) => { if (b.some(([px, py]) => abs(px - q.x) < 0.09 && py > q.y0 && py < q.y1)) this.mot('can' + j, 'de-can'); });
  }
  b_so_8(m) { if (this.tt8 && this.st.vao > 3 && this.xe.xi) this.mot('xi', 'xi-nhan'); this.b_hinh(m); }
  xiGiua(ben) { if (!this.tt8) return; if (this.xe.xi === ben) this.xiThay = ben; }
  b_vach_thang(m) { if (this.st.vao < 0.2) this.xiThay = 0; this.b_hinh(m); this.xiGiua(-1); }
  b_vach_can(m) { this.xiKiem(-1); this.b_hinh(m); this.xiGiua(1); }
  b_go_ghe(m) { this.xiKiem(1); this.b_hinh(m); }
  xiKiem(ben) { if (!this.tt8 || this.st.xiK) { if (this.tt8 && this.st.vao > 3 && this.xe.xi === ben) this.mot('xiTat', 'xi-nhan'); return; } this.st.xiK = 1; if (this.xiThay !== ben && this.xe.xi !== ben) this.pham('xi-nhan'); this.xiThay = 0; }
  b_mo_ket_thuc(m) { const d = this.cach(m.vach); this.st.d = d; if (d < 0) this.ket(true); }

  /* ---------- B1 ---------- */
  b_b1_tien(m) { const st = this.st; if (this.cach(m.vach) < 0 && !st.qua) { st.qua = 1; if (!this.batDau) this.lenh(); if (this.tt8 && !(this.vat.trai && this.vat.phai)) this.pham('khong-quan-sat'); } this.b1(m); if (this.xe.x > m.het.x + 0.3) st.toi = true; if (st.toi) { this.toi = true; this.bao1('lui', 'b1-lui'); } }
  bao1(k, ma) { if (!this['_' + k]) { this['_' + k] = 1; this.bao('nhac', { ma }); } }
  b1(m) { const h = m.hinh, st = this.st; let e = -9; for (const [px, py] of this.xe.banh()) e = max(e, h.S(px, py)); st.mep = -e; if (e > 0.02 && !st.dangDe) { st.dangDe = true; this.pham('de-vach-b1'); } else if (e < -0.03) st.dangDe = false; if (e > 0.45) this.mot('ra', 'ra-ngoai-hinh'); }
  b_b1_lui(m) { this.b1(m); if (this.xe.dauXe[0] < m.ve.x) this.ket(true); }

  /* ---------- hạng E ---------- */
  coc(ds) { const T = this.xe.than(); for (const c of ds) { if (this.cocDo.has(c)) continue; let d = 9; for (const h of T) d = min(d, toiHop(c.x, c.y, h)); c.d = d; const c1 = ['C1E', 'CE'].includes(this.hang.id); if (d < 0.02) { this.cocDo.add(c); c.do = true; this.bao('coc', { coc: c }); this.pham(c1 ? 'do-coc-c' : 'do-coc'); } else if (d < 0.07 && !c.cham) { c.cham = true; this.pham(c1 ? 'cham-coc-c' : 'cham-coc'); } else if (d > 0.25) c.cham = false; } }
  b_coc_chuan(m) {
    const st = this.st, d = this.cach(m.vach); if (d < 0 && !st.qua) { st.qua = 1; if (!this.batDau) this.lenh(); if (!this.vat.day) this.pham('day-an-toan-e'); if (this.xe.xi !== 1 && this.tt8) this.pham('xi-nhan'); } if (this.tt8 && st.qua && this.s > 26 && this.xe.xi === 1 && this.s < 40) this.mot('tat', 'xi-nhan'); this.coc(this.san.coc.filter((c) => !c.bien));
    if (this.s > m.s1 - 0.4 && this.s < m.s1 + 3 && !st.het) { st.het = 1; if (this.tt8 && this.xe.xi !== -1) this.pham('xi-nhan'); if (this.san.moc.length === 1) this.ket(true); else { this.t = 0; this.lanGio = 0; if (this.tt8) this.phut = 4; } }
  }
  r_coc_chuan() { if (!this.st.het && this.san.moc.length > 1) { this.t = 0; this.lanGio = 0; } }
  b_ghep_doc_mooc(m) { const o = m.o, st = this.st; this.coc(this.san.coc.filter((c) => c.bien)); st.trong = this.trongO(o, 1); const n = this.xe.goc4(1); st.day = o.y1 - max(n[2][1], n[3][1]); if (st.trong && st.day < 1.2 && abs(this.xe.v) < 0.1 && !st.xong) { st.xong = true; this.bao('ghep-xong'); } if (st.xong && this.xe.y < o.y0 - 2 && this.xe.x < o.x0 - 6) this.ket(true); if (!st.xong && st.vaoO && this.xe.mooc().y < o.y0 - 3) { st.vaoO = false; } if (this.xe.mooc().y > o.y0 + 1) st.vaoO = true; }

  /* ---------- trên đường (Thông tư 12/2025) ---------- */
  chungDuong(dt) {
    const x = this.xe, k = x.kmh, b = x.banh(), m = this.moc; if (x.rpm > 4000 && !this.rv) { this.rv = 1; this.pham('d-vong-tua'); } else if (x.rpm < 3700) this.rv = 0;
    if (!x.td && x.so >= 3 && k < 20 && x.con < 0.5) { this.sc = (this.sc || 0) + dt; if (this.sc >= 3) { this.sc = 0; this.pham('d-so-cao'); } } else this.sc = 0;
    if (k > this.san.gd + 2) { this.nh = (this.nh || 0) + dt; if (this.nh > 2 && !this.nhanh) { this.nhanh = 1; this.pham('d-quy-tac', ': chạy quá ' + this.san.gd + ' km/h'); } } else { this.nh = 0; if (k < this.san.gd - 2) this.nhanh = 0; }
    const g = this.san.gan(x.x, x.y, this.s - 5, this.s + 9), trai = Math.max(...b.map(([px, py]) => { const p = this.san.gan(px, py, this.s - 5, this.s + 12); return p.e; })); if (trai > 2.4 + 0.35) { if (!this.lan) { this.lan = 1; this.pham('d-lan'); } } else if (trai < 2.2) this.lan = 0; void g;
    if (b.some(([px, py]) => this.san.S(px, py) > 0.24)) { if (!this.via) { this.via = 1; this.pham('d-lan', ': lên lề'); } } else this.via = 0; void m;
  }
  b_d_xuat_phat() {
    const st = this.st, x = this.xe, di = st.vao; if (!this.batDau) return; const T = this.t - (this.tLenh || 0); if (di < 2 && T > 30) this.mot('q30', 'd-30');
    if (di > 0.6 && !st.qua) { st.qua = 1; if (!this.vat.day) this.pham('d-day'); if (x.xi !== 1) this.pham('d-xi-trai'); if (x.phanhTay) this.pham('d-phanh-tay'); } if (!x.td && di > 15 && !st.l3) { if (x.so >= 3) st.l3 = 1; else if (di > 17) { st.l3 = 1; this.pham('d-15m'); } }
  }
  soTuong() { return this.xe.td ? this.xe.tuSo : this.xe.so; }
  b_d_tang(m) { const st = this.st; if (st.so0 === undefined) { st.so0 = this.soTuong(); st.k0 = this.xe.kmh; } if (this.soTuong() > st.so0 || this.xe.td) st.so = 1; if (this.xe.kmh >= st.k0 + 5) st.toc = 1; if (st.so && st.toc && !st.ok) { st.ok = 1; this.bao('dung-dung'); } if (this.s > m.s0 + 100 && !st.ok) this.mot('sai', 'd-tang'); }
  b_d_giam(m) { const st = this.st; if (st.so0 === undefined) { st.so0 = this.soTuong(); st.k0 = this.xe.kmh; } if ((this.xe.so > 0 && this.soTuong() < st.so0) || this.xe.td) st.so = 1; if (this.xe.kmh <= st.k0 - 5) st.toc = 1; if (st.so && st.toc && !st.ok) { st.ok = 1; this.bao('dung-dung'); } if (this.s > m.s0 + 100 && !st.ok) this.mot('sai', 'd-giam'); }
  b_d_den(m) { const st = this.st, d = this.cach(m.vach); st.d = d; if (d < -0.4 && !st.qua) { st.qua = 1; if (this.den.ngang === 'do') this.pham('d-quy-tac', ': vượt đèn đỏ'); } }
  b_d_di_bo(m, dt) { // người bắt đầu sang đường khi xe còn cách khoảng 40 m
    const st = this.st, d = this.cach(m.vach); st.d = d; if (d < 42 && this.nguoi === undefined) this.nguoi = 0; if (this.nguoi !== undefined && this.nguoi < 14) this.nguoi += dt * 1.25; const y = this.san.R + this.san.W + 1.2 - (this.nguoi || 0); this.nguoiY = y;
    if (d < -0.6 && !st.qua && d > -4) { st.qua = 1; if (y > this.san.R - 0.6 && y < this.san.R + this.san.W) this.pham('d-quy-tac', ': không nhường người đi bộ'); } if (this.nguoi !== undefined && this.xe.than().some((h) => toiHop(m.xB, y, h) < 0.3)) this.mot('dam', 'd-tai-nan');
  }
  b_d_ket_thuc(m) {
    const st = this.st, x = this.xe; if (x.xi === -1) st.xi = 1; if (this.s > m.s0 + 8 && !st.xi) this.mot('xi', 'd-xi-phai'); if (abs(x.v) < 0.04) { st.dung = (st.dung || 0) + 1 / 60; const n = x.td ? x.so === 'P' || x.so === 'N' : x.so === 0; if ((n && x.phanhTay) || st.dung > 9) { if (!n) this.pham('d-ve-0'); if (!x.phanhTay) this.pham('d-keo-phanh'); this.ket(true); } } else st.dung = 0;
    if (this.s > m.s0 + 110) this.mot('khong', 'd-hieu-lenh');
  }

  /* ---------- 11 tình huống giả định ---------- */
  xiRe(m, ben) { if (this.xe.xi === (ben === 'trai' ? 1 : -1)) this.st.xi = 1; }
  het(m, f) { const k = 'r_' + m.ma.replace(/-/g, '_'); void k; if (this.s > m.s1 - 0.6 && !this.st.het) { this.st.het = 1; f(); } }
  b_th_xuat_phat(m) { this.b_hinh(m); const st = this.st, v = this.vat; if (this.cach(m.vach) < 0 && !st.qua) { st.qua = 1; if (m.vong === 1) { if (!this.batDau) this.lenh(); if (!v.trai || !v.phai) this.pham('khong-quan-sat'); if (!v.guong) this.pham('chinh-guong'); if (this.xe.xi !== 1) this.pham('xi-nhan'); } } if (this.cach(m.vach) < -3 && this.xe.xi === 1) this.mot('tat', 'xi-nhan'); }
  dungTh(m) { this.dungVach(m, { xaMa: 'th-khong-dung', quaMa: 'th-khong-dung', khongMa: 'th-khong-dung', het: 0.5 }); }
  b_th_nhanh_chinh(m) { this.b_hinh(m); this.dungTh(m); }
  b_th_re_phai(m) { this.b_hinh(m); this.xiRe(m, m.re); this.het(m, () => { if (!this.st.xi) this.pham('xi-nhan'); }); }
  b_th_re_trai(m) { this.b_th_re_phai(m); }
  b_th_den_do(m) { this.b_hinh(m); const st = this.st, d = this.cach(m.vach); st.d = d; if (abs(this.xe.v) < 0.05 && d >= 0 && d <= 0.5) { if (!st.ok) this.bao('dung-dung'); st.ok = 1; } this.xiRe(m, m.re); if (d < -0.1 && !st.qua) { st.qua = 1; if (this.den.doc === 'do' || !st.ok) this.pham('th-khong-dung'); } this.het(m, () => { if (!st.xi) this.pham('xi-nhan'); }); }
  b_th_quay_dau(m) { this.b_th_re_phai(m); }
  b_th_di_bo(m) { this.b_hinh(m); this.dungTh(m); }
  b_th_vuot_xe(m) { this.b_hinh(m); this.xiRe(m, m.re); if (this.xe.kmh > 20) this.st.nhanh = 1; if (this.san.vat?.some((q) => this.xe.banh().some(([px, py]) => q.d(px, py) < 0.05))) this.mot('dam', 'dam-vat'); this.het(m, () => { if (!this.st.xi) this.pham('xi-nhan'); if (!this.st.nhanh) this.pham('khong-dat-20'); }); }
  b_th_nguy_hiem(m) { this.b_hinh(m); const st = this.st, d = this.cach(m.vach); st.d = d; if (this.xe.dauXe[0] < m.xv && !st.bao) { st.bao = 1; if (this.xe.kmh < 19.5) this.pham('khong-dat-20'); this.bao('nguy'); } if (abs(this.xe.v) < 0.05 && d >= 0 && d <= 2) { if (!st.ok) this.bao('het-nguy'); st.ok = 1; } if (d < -0.1 && !st.qua) { st.qua = 1; if (!st.ok) this.pham('th-khong-dung'); } }
  b_th_duong_sat(m) { this.b_hinh(m); this.dungTh(m); }
  b_th_ket_thuc(m) { this.b_hinh(m); this.xiRe(m, 'phai'); if (m.vong === 2) { if (this.cach(m.vach) < 0) { if (!this.st.xi) this.pham('xi-nhan'); this.ket(true); } } else this.het(m, () => { if (!this.st.xi) this.pham('xi-nhan'); }); }
}
