// Phòng thực hành sát hạch lái xe: ghép sân (dung-san), xe (dung-xe), vật lý (xe), chấm điểm (cham) với bàn phím, cảm ứng, tay cầm và kính VR.
// Trang React gọi window.TiziaSatHach.create(khung, { onHud, onNhanh, onTin }).
import * as THREE from 'three';
import * as H from './hinh.js';
import { Xe } from './xe.js';
import { Thi } from './cham.js';
import { TaiXe, troCon } from './tai-xe.js';
import { dungSan } from './dung-san.js';
import { dungXe } from './dung-xe.js';
import { canvasTex } from '/js/3d/kit.js?v=2';
const { PI, sin, cos, abs, min, max, round, floor } = Math, kep = (v, a, b) => max(a, min(b, v)), toi = (v, m, d) => (v < m ? min(m, v + d) : max(m, v - d));

/* ---------- âm thanh: máy nổ, xi nhan, còi, chuông báo ---------- */
class Tieng {
  constructor() { this.on = true; }
  mo() { if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.ra = c.createGain(); this.ra.gain.value = this.on ? 0.55 : 0; this.ra.connect(c.destination);
    const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; this.may = c.createGain(); this.may.gain.value = 0; lp.connect(this.may); this.may.connect(this.ra); this.o = [1, 0.5, 2.01].map((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i === 1 ? 'square' : 'sawtooth'; g.gain.value = [0.5, 0.34, 0.12][i]; o.connect(g); g.connect(lp); o.start(); return [o, k]; });
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; this.lan = c.createGain(); this.lan.gain.value = 0; s.connect(f); f.connect(this.lan); this.lan.connect(this.ra); s.start(); }
  bat(v) { this.on = v; if (this.c) this.ra.gain.setTargetAtTime(v ? 0.55 : 0, this.c.currentTime, 0.05); }
  buoc(xe, xy) { if (!this.c) return; const t = this.c.currentTime, f = xe.rpm / 60 * xy; for (const [o, k] of this.o) o.frequency.setTargetAtTime(max(8, f * k), t, 0.03); this.lp.frequency.setTargetAtTime(220 + xe.ga * 900 + xe.rpm * 0.12, t, 0.05); this.may.gain.setTargetAtTime(xe.no ? 0.1 + xe.ga * 0.14 : 0, t, 0.06); this.lan.gain.setTargetAtTime(min(0.12, abs(xe.v) * 0.009), t, 0.1); }
  bip(f, dai, to = 0.2, kieu = 'sine', sau = 0) { if (!this.c) return; const t = this.c.currentTime + sau, o = this.c.createOscillator(), g = this.c.createGain(); o.type = kieu; o.frequency.value = f; g.gain.setValueAtTime(to, t); g.gain.setValueAtTime(to, t + dai * 0.7); g.gain.linearRampToValueAtTime(0, t + dai); o.connect(g); g.connect(this.ra); o.start(t); o.stop(t + dai + 0.02); }
  coi() { this.bip(415, 0.45, 0.22, 'sawtooth'); this.bip(520, 0.45, 0.18, 'sawtooth'); }
  loi() { this.bip(220, 0.32, 0.22, 'square'); } dung() { this.bip(880, 0.12, 0.18); this.bip(1318, 0.2, 0.18, 'sine', 0.12); } nguy() { for (let i = 0; i < 5; i++) { this.bip(960, 0.22, 0.24, 'square', i * 0.5); this.bip(640, 0.22, 0.24, 'square', i * 0.5 + 0.25); } } tach(k) { this.bip(k ? 1900 : 1500, 0.018, 0.09, 'square'); }
  dong() { this.c?.close(); this.c = null; }
}

const TROI = () => { const t = canvasTex(1024, 512, (x, W, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4f93d6'); g.addColorStop(0.36, '#9cc9ee'); g.addColorStop(0.5, '#e6f1f6'); g.addColorStop(0.52, '#c9d6c4'); g.addColorStop(1, '#a9bd98'); x.fillStyle = g; x.fillRect(0, 0, W, h); for (let q = 0; q < 3; q++) { x.fillStyle = ['#b9cfd8', '#a5c0b8', '#8fb08f'][q]; x.beginPath(); x.moveTo(0, h * 0.53); for (let u = 0; u <= W; u += 8) { const w = u / W * 2 * PI; x.lineTo(u, h * (0.497 + q * 0.006) - (3 - q) * (7 + 4 * sin(w * (3 + q)) + 3 * sin(w * (7 + 2 * q) + q))); } x.lineTo(W, h * 0.53); x.fill(); } for (let i = 0; i < 26; i++) { const cx = (i * 197) % W, cy = 100 + (i * 53) % 110, r = 16 + (i * 31) % 26; for (let k = 0; k < 9; k++) { const u = cx + (k - 4) * r * 0.62, v = cy - abs(sin(k * 1.7 + i)) * r * 0.4, q = r * (0.55 + 0.45 * sin(k * 2.3 + i) ** 2), a = x.createRadialGradient(u, v, 0, u, v, q); a.addColorStop(0, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = a; x.fillRect(u - q, v - q, 2 * q, 2 * q); } } }); t.mapping = THREE.EquirectangularReflectionMapping; return t; };

function create(el, cb = {}) {
  const nhe = Math.min(innerWidth, innerHeight) < 560 || (navigator.hardwareConcurrency || 8) < 5, R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(min(devicePixelRatio || 1, nhe ? 1.5 : 1.8)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'; el.appendChild(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.08, 900), gio = new THREE.Group(); S.background = TROI(); S.fog = new THREE.Fog('#dbe8ec', 130, 620); S.add(gio); gio.add(cam);
  const troi = new THREE.HemisphereLight('#dcecff', '#8b9a72', 1.55), nang = new THREE.DirectionalLight('#fff1d8', 2.5); nang.castShadow = true; nang.shadow.mapSize.setScalar(nhe ? 1024 : 2048); nang.shadow.bias = -0.0006; nang.shadow.normalBias = 0.04; S.add(troi, nang, nang.target);
  /* mũi tên dẫn đường */
  const mt = new THREE.Shape([[-0.42, -0.2], [0.1, -0.2], [0.1, -0.46], [0.62, 0], [0.1, 0.46], [0.1, 0.2], [-0.42, 0.2]].map((p) => new THREE.Vector2(...p))), mg = new THREE.ShapeGeometry(mt); mg.rotateX(-PI / 2); const NM = 12, dan = new THREE.InstancedMesh(mg, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), NM); dan.frustumCulled = false; dan.renderOrder = 3; S.add(dan);
  const vung = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#21d07a', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); vung.renderOrder = 2; S.add(vung);

  const am = new Tieng(), nut = { ga: 0, phanh: 0, con: 0, trai: 0, phai: 0, ntrai: 0, nphai: 0 }; let T = null, nhin = 'trong', chay = true, last = performance.now(), du = 0, t = 0, chop = 0, vlTay = null, tro = true, hienDan = true, nhanh = 1, hudCu = '', dem = 0, huy = false, laiA = 0, xoay = { a: 0, e: 0 }, dangKeo = null, khung = 0, manCu = '', dongCu = '', thu = 1;
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(); let moiCam = true;

  /** mở một bài: o = { hang, phan: 'hinh'|'tinh-huong'|'duong', luat, bang, bai, phut, tuDong, che: 'luyen'|'thi'|'mau', tu } */
  function mo(o) {
    if (T) { S.remove(T.canh.g, T.hinh.g); if (T.hinh.mooc) S.remove(T.hinh.mooc); T.hinh.huy(); T.canh.huy(); }
    const h = o.hang , san = o.phan === 'duong' ? H.sanDuong() : h.haiBanh ? (o.phan === 'tinh-huong' ? H.sanTinhHuong(h) : H.sanMoto(h)) : h.baBanh ? H.sanB1(h) : h.toanBo ? H.sanKeo(h) : H.sanOto(h);
    const kE = o.phan === 'duong' && h.toanBo, nhom = o.phan === 'duong' ? (kE ? 'duong-e' : 'duong') : h.haiBanh ? 'moto' : h.baBanh ? 'b1' : h.toanBo ? 'keo' : 'oto', xe = new Xe(h, { tuDong: !!o.tuDong }), canh = dungSan(san, { nhe }), hinh = dungXe(h); S.add(canh.g, hinh.g); if (hinh.mooc) S.add(hinh.mooc);
    const thi = new Thi({ san, xe, hang: h, luat: o.luat, nhom, bangLoi: o.bang, thi: o.che !== 'luyen', phut: o.phut, ngau: Math.random, nguong: kE ? 15 : 80, ...(kE ? { diem: 20 } : {}) });
    T = { o, san, xe, thi, canh, hinh, st: {}, tx: o.che === 'mau' ? new TaiXe(xe, san, thi) : null, ck: 0, cs: 0, hen: null, diem0: kE ? 20 : 100 }; xe.dat(san.xuatPhat);
    if (o.tu > 0) { const m = san.moc[o.tu], s = max(san.moc[o.tu - 1].s1 + 0.3, m.s0 - (o.phan === 'duong' ? 60 : 9)), p = san.tai(s); xe.dat({ x: p.x, y: p.y, a: p.a }); thi.i = o.tu - 0.5; thi.s = s; thi.vaoBai(); thi.tin.length = 0; thi.batDau = true; thi.tLenh = 0; thi.qua = {}; Object.assign(thi.vat, { day: true, mu: true, guong: true, trai: true, phai: true }); const c = san.chang.findIndex((q) => s <= q.s1); T.ck = c; T.cs = s - san.chang[c].s0; if (o.phan === 'duong') { xe.phanhTay = false; xe.no = true; xe.w = 200; xe.v = 7.5; if (xe.td) xe.so = 'D'; else { xe.so = 3; } } else { xe.phanhTay = false; xe.noMay(); } }
    if (o.phan === 'duong') { S.fog.near = 90; S.fog.far = 430; } else { S.fog.near = 150; S.fog.far = 560; }
    const k = Object.keys(nut); for (const q of k) nut[q] = 0; laiA = 0; vlTay = null; du = 0; nhanh = 1; moiCam = true; hudCu = ''; manCu = dongCu = ''; xoay.a = xoay.e = 0; thu = 1; canh.datDen(thi.den, 0); datNhin(nhin); veHud(true);
    el.dataset.san = san.loai;
  }

  /* ---------- người học điều khiển ---------- */
  function tayCam() { const g = navigator.getGamepads?.()?.[0]; if (!g || !g.connected) return null; const x = abs(g.axes[0]) > 0.06 ? g.axes[0] : 0, a = { lai: -x, ga: g.buttons[7]?.value || 0, phanh: g.buttons[6]?.value || 0, con: g.buttons[4]?.value || 0 }; return a.lai || a.ga || a.phanh || a.con ? a : null; }
  function vr() { const s = R.xr.getSession?.(); if (!s) return null; const r = { lai: 0, ga: 0, phanh: 0, con: 0 }; for (const i of s.inputSources) { const g = i.gamepad; if (!g) continue; if (i.handedness === 'left') { r.lai = -(g.axes[2] || 0); r.phanh = g.buttons[0]?.value || 0; r.con = g.buttons[1]?.value || 0; } else r.ga = g.buttons[0]?.value || 0; } return r; }
  function dieuKhien(dt) {
    const { xe, san } = T, p = vr() || tayCam(), cham0 = san.loai !== 'duong'; let g = nut.ga, ph = nut.phanh, c = nut.con;
    if (p) { g = max(g, p.ga); ph = max(ph, p.phanh); c = max(c, p.con); }
    let tran = cham0 ? (xe.doc > 0.02 ? 0.9 : 0.62) : 1; if (tro && cham0 && xe.doc < 0.02 && !['doi-so', 'th-vuot-xe'].includes(T.thi.moc?.ma)) tran *= kep((15 - xe.kmh) / 6, 0, 1); // trợ côn: chân ga nhẹ để đi chậm trong hình xe.ga = toi(xe.ga, g * tran, dt * (g * tran > xe.ga ? 0.8 : 4)); xe.phanh = toi(xe.phanh, ph, dt * (ph > xe.phanh ? 2.4 : 6));
    if (p && abs(p.lai) > 0.02) laiA = p.lai; else if (vlTay !== null) laiA = toi(laiA, vlTay, dt * 3.2); else { const m = nut.trai - nut.phai, v = abs(xe.v); if (m) laiA = kep(laiA + m * dt * (cham0 ? (laiA * m < 0 ? 1.7 : 0.95) : 0.55), -1, 1); else laiA = toi(laiA, 0, dt * min(1.3, v * (cham0 ? 0.3 : 0.2))); }
    xe.lai = san.loai === 'duong' ? laiA * kep(6 / max(6, abs(xe.v)), 0.35, 1) : laiA;
    if (tro || xe.may.tuCon || xe.td) troCon(xe, dt, T.st); else xe.con = toi(xe.con, c, dt * (c > xe.con ? 6 : 0.85));
  }
  function vaoSo(s) {
    if (!T || T.tx) return; const { xe } = T; am.mo(); if (s === '+' || s === '-') { const th = xe.td ? ['P', 'R', 'N', 'D'] : [-1, 0, 1, 2, 3, 4, 5], i = th.indexOf(xe.so) + (s === '+' ? 1 : -1); if (!th[i] && th[i] !== 0) return; s = th[i]; }
    if (xe.td) { if (!xe.vaoSo(s)) tin('nhac', 'Dừng hẳn rồi mới đổi số'); return; } if (s > xe.soMax || (s < 0 && !xe.may.li)) return; if (s === -1 && xe.v > 0.5) return tin('nhac', 'Dừng hẳn rồi mới vào số lùi');
    if (tro) T.st.doi = s; else if (!xe.vaoSo(s)) tin('nhac', 'Đạp hết côn rồi mới vào số');
  }
  function lenh(k, v) {
    if (!T) return; const { xe, thi } = T, q = thi.vat; am.mo();
    if (k === 'so') return vaoSo(v); if (k === 'coi') return am.coi(); if (k === 'nhin') return datNhin(v || { trong: 'sau', sau: 'tren', tren: 'trong' }[nhin]); if (k === 'am') return am.bat(v); if (k === 'dan') { hienDan = v; return; } if (k === 'tro') { tro = v; return; } if (k === 'nhanh') { nhanh = v; return; } if (T.tx) return;
    if (k === 'may') { if (xe.no) xe.tatMay(); else { if (tro && !xe.td && !xe.may.tuCon) xe.con = 1; if (!xe.noMay()) tin('nhac', xe.td ? 'Về P rồi đề máy' : 'Đạp côn hoặc về số 0 rồi đề máy'); else am.bip(90, 0.35, 0.25, 'sawtooth'); } } else if (k === 'day') q.day = !q.day; else if (k === 'khan') { q.khan = !q.khan; chop = 0; } else if (k === 'xi-trai') { xe.xi = xe.xi === 1 ? 0 : 1; chop = 0; } else if (k === 'xi-phai') { xe.xi = xe.xi === -1 ? 0 : -1; chop = 0; } else if (k === 'phanh-tay') { if (!xe.mo) xe.phanhTay = !xe.phanhTay; } else if (k === 'guong') { q.guong = true; tin('nhac', 'Đã chỉnh gương'); } else if (k === 'san-sang') { if (!thi.batDau && !T.hen) { if (!xe.no) return tin('nhac', 'Đề máy trước đã'); T.hen = 1.6; } } veHud();
  }
  const tin = (loai, ten, o = {}) => cb.onTin?.({ loai, ten, ...o });
  const PHIM = { ArrowLeft: 'trai', a: 'trai', ArrowRight: 'phai', d: 'phai', ArrowUp: 'ga', w: 'ga', ArrowDown: 'phanh', s: 'phanh', ' ': 'phanh', c: 'con', Shift: 'con', q: 'ntrai', e: 'nphai' }, LENH = { i: 'may', b: 'day', h: 'khan', z: 'xi-trai', x: 'xi-phai', p: 'phanh-tay', v: 'nhin', k: 'coi', g: 'guong', Enter: 'san-sang' };
  const phim = (e, xuong) => { if (huy || !T || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (PHIM[k]) { nhan(PHIM[k], xuong ? 1 : 0); e.preventDefault(); return; } if (!xuong || e.repeat) return; if (k === 'Enter' && e.target?.tagName === 'BUTTON') return; if (LENH[k]) { lenh(LENH[k]); e.preventDefault(); } else if (/^[0-5]$/.test(k)) vaoSo(T.xe.td ? { 0: 'N', 1: 'D' }[k] : +k); else if (k === 'r') vaoSo(T.xe.td ? 'R' : -1); else if (k === 'n') vaoSo(T.xe.td ? 'N' : 0); else if (k === 'f') vaoSo('+'); else if (k === 'j') vaoSo('-'); };
  const kd = (e) => phim(e, true), ku = (e) => phim(e, false), bo = () => { for (const k in nut) nut[k] = 0; };
  function nhan(k, v) { if (k === 'vl') { vlTay = v; return; } nut[k] = v; if (v) { am.mo(); if (T && (k === 'ntrai' || k === 'nphai')) { T.thi.vat[k === 'ntrai' ? 'trai' : 'phai'] = true; } } }
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', bo);
  const dc = R.domElement; dc.addEventListener('pointerdown', (e) => { dangKeo = [e.clientX, e.clientY, xoay.a, xoay.e]; dc.setPointerCapture(e.pointerId); am.mo(); }); dc.addEventListener('pointermove', (e) => { if (!dangKeo) return; xoay.a = dangKeo[2] - (e.clientX - dangKeo[0]) * 0.006; xoay.e = kep(dangKeo[3] + (e.clientY - dangKeo[1]) * 0.004, -0.5, 0.9); }); const tha = () => { dangKeo = null; }; dc.addEventListener('pointerup', tha); dc.addEventListener('pointercancel', tha); dc.addEventListener('wheel', (e) => { thu = kep(thu * (1 + e.deltaY * 0.001), 0.45, 2.4); e.preventDefault(); }, { passive: false });

  function datNhin(v) { nhin = v; if (!T) return; const { hinh } = T, tr = v === 'trong'; hinh.vo.visible = !(tr && hinh.trong); if (hinh.trong) for (const b of hinh.banh) if (b.h) b.h.visible = !tr; if (hinh.trong) hinh.trong.g.visible = tr; if (hinh.nguoi) hinh.nguoi.visible = !tr; moiCam = true; xoay.a = xoay.e = 0; veHud(); }

  /* ---------- một bước mô phỏng ---------- */
  function buoc(dt) {
    const { xe, thi, san, tx } = T; if (thi.xong && !T.het) T.het = 0; if (thi.xong) { T.het += dt; xe.ga = 0; xe.phanh = 1; if (tro || tx) xe.con = 1; xe.buoc(dt, san.cao); return; }
    if (tx) tx.buoc(dt); else dieuKhien(dt); if (T.hen !== null && T.hen !== undefined) { T.hen -= dt; if (T.hen <= 0) { T.hen = null; thi.lenh(); } }
    xe.buoc(dt, san.cao); thi.buoc(dt);
    const c = san.chang[T.ck]; let px = xe.x, py = xe.y; if (c.mooc) { const r = xe.mooc(); px = r.x; py = r.y; } const g = c.p.gan(px, py, T.cs - 2.5, T.cs + 5); if (g.d < 5) T.cs = g.s; if (c.p.dai - T.cs < 0.3 && T.ck < san.chang.length - 1 && abs(xe.v) < 0.12) { T.ck++; T.cs = 0; }
    for (const q of thi.tin.splice(0)) { const b = q.loai; if (b === 'loi') am.loi(); else if (b === 'dung-dung' || b === 'ghep-xong') am.dung(); else if (b === 'nguy') am.nguy(); else if (b === 'coc') am.bip(140, 0.2, 0.3, 'triangle'); else if (b === 'ket') (q.dat ? am.dung() : am.loi()); cb.onTin?.(q); }
  }

  /* ---------- đưa trạng thái lên hình ---------- */
  const A = (o, p, a, y = 0) => { o.position.set(p[0], y, -p[1]); o.rotation.y = a; };
  function dungHinh(dt) {
    const { xe, hinh, san, thi, canh } = T, z = san.cao(xe.x, xe.y), g = hinh.g; g.position.set(xe.x, z, -xe.y); g.rotation.order = 'YZX'; g.rotation.set(xe.mo ? -xe.nghieng : 0, xe.a, xe.mo ? 0 : xe.doc);
    if (!xe.mo) { hinh.than.rotation.z += (kep(xe.gia, -5, 4) * 0.0065 - hinh.than.rotation.z) * min(1, dt * 7); hinh.than.rotation.x += (kep(xe.v * xe.v * xe.k, -5, 5) * 0.008 - hinh.than.rotation.x) * min(1, dt * 6); }
    if (hinh.mooc) { const m = xe.mooc(); A(hinh.mooc, [m.hx, m.hy], xe.am); }
    for (const b of hinh.banh) { if (b.lai) b.h.rotation.y = xe.goclai || 0; b.q.rotation.z = -xe.quayBanh * xe.may.r / b.r; } if (hinh.taylai) hinh.taylai.rotation.y = (xe.goclai || 0) * 0.9; if (hinh.trong) hinh.trong.vl.rotation.x = -xe.lai * 8;
    const c0 = chop % 0.76 < 0.38, khan = thi.vat.khan, co = khan || xe.xi; chop += dt; if (co && c0 !== T.c0) am.tach(c0); T.c0 = c0; hinh.datDen('t', c0 && (khan || xe.xi === 1)); hinh.datDen('p', c0 && (khan || xe.xi === -1)); hinh.datDen('phanh', xe.phanh > 0.04); hinh.datDen('lui', xe.so === -1 || xe.so === 'R');
    hinh.datNoc(thi.xong ? (thi.dat ? ['xanh'] : ['do']) : thi.nguyBao ? ['do'] : thi.batDau ? ['xanh'] : ['vang']); canh.datDen(thi.den, thi.nguyBao && t % 0.5 < 0.25); canh.buoc(dt, thi, t);
    if (hinh.nguoi && xe.mo) { const [l, r] = hinh.nguoi.userData.legs; for (const [q, i] of [[l, 0], [r, 1]]) if (i === 0) { q[0].rotation.z += ((xe.chan ? 0.55 : 0.16) - q[0].rotation.z) * min(1, dt * 8); q[1].rotation.x += ((xe.chan ? 0.35 : 1.25) - q[1].rotation.x) * min(1, dt * 8); q[0].rotation.x += ((xe.chan ? -0.35 : -1.12) - q[0].rotation.x) * min(1, dt * 8); } }
    /* mũi tên dẫn */
    const hd = hienDan && T.o.che === 'luyen' && !thi.xong; dan.visible = hd; if (hd) { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), K = new THREE.Vector3(), C = new THREE.Color(), dg = san.loai === 'duong', b = dg ? 5 : xe.mo ? 1.1 : 1.6, c = san.chang[T.ck], s0 = Math.ceil((T.cs + (c.p.lui ? 0 : xe.truoc) + 0.2) / b) * b; for (let i = 0; i < NM; i++) { let s = s0 + i * b, k = 1; if (s > c.p.dai) { s = c.p.dai; k = 0; } const p = c.p.tai(s), lui = c.p.lui; K.setScalar(k * (dg ? 1.5 : xe.mo ? 0.55 : 0.8) * (1 - i / NM * 0.45)); M.compose(new THREE.Vector3(p.x, san.cao(p.x, p.y) + 0.03, -p.y), Q.setFromAxisAngle(U, p.a + (lui ? PI : 0)), K); dan.setMatrixAt(i, M); dan.setColorAt(i, C.set(lui ? '#ff8a1f' : '#1fae6b')); } dan.instanceMatrix.needsUpdate = true; dan.instanceColor.needsUpdate = true; }
    /* ô dừng xe trước vạch: 0,5 m cuối */
    const m = thi.moc, v = m?.vach, hv = hd && v && !['th-re-phai', 'th-re-trai', 'b1-tien', 'coc-chuan', 'mo-xuat-phat', 'th-xuat-phat', 'xuat-phat'].includes(m.ma) && thi.st.d > -0.3; vung.visible = !!hv; if (hv) { vung.scale.set(0.5, 1, 2.6); vung.rotation.set(0, v.a, 0); const u = v.x - cos(v.a) * 0.25, w = v.y - sin(v.a) * 0.25; vung.position.set(u, san.cao(u, w) + 0.022, -w); vung.rotation.z = m.ma === 'ngang-doc' ? xe.doc : 0; }
    const q = san.loai === 'duong' ? 60 : 34; nang.position.set(xe.x + 26, 46, -xe.y + 20); nang.target.position.set(xe.x, 0, -xe.y); const sc = nang.shadow.camera; if (sc.right !== q) { sc.left = -q; sc.right = q; sc.top = q; sc.bottom = -q; sc.near = 1; sc.far = 130; sc.updateProjectionMatrix(); }
  }
  function mayQuay(dt) {
    const { xe, hinh, san } = T, a = xe.a, m = hinh.mat, d = xe.x0, dai = d.dai + (d.moocDai ? d.moocDai * 0.85 : 0), dt2 = dangKeo ? 0 : dt; if (!dangKeo && nhin !== 'tren') { const k = min(1, dt2 * (abs(xe.v) > 0.5 ? 1.2 : 0)); xoay.a -= xoay.a * k; xoay.e -= xoay.e * k; }
    const ng = (nut.ntrai - nut.nphai) * 1.25; hinhGoc += (ng - hinhGoc) * min(1, dt * 7); if (R.xr.isPresenting) { hinh.g.updateMatrixWorld(true); const p = hinh.g.localToWorld(new THREE.Vector3(m.f, 0, -m.l)); gio.position.copy(p); gio.rotation.set(0, a - PI / 2, 0); return; } gio.position.set(0, 0, 0); gio.rotation.set(0, 0, 0);
    if (nhin === 'trong') {
      hinh.g.updateMatrixWorld(true); const p = hinh.than.localToWorld(new THREE.Vector3(m.f - (m.mo ? 0.3 : 0), m.h, -m.l)); cam.position.copy(p); cam.rotation.order = 'YXZ'; cam.rotation.set(-(m.mo ? 0.36 : m.to ? 0.26 : 0.19) + xoay.e * -0.6 + (m.mo ? 0 : xe.doc), a - PI / 2 + xoay.a + hinhGoc + xe.goclai * (m.mo ? 0.25 : 0.16), m.mo ? xe.nghieng * 0.55 : 0); dat(cam.aspect < 1.1 ? 80 : min(66, 2 * Math.atan(Math.tan(0.96) / cam.aspect) * 180 / PI), 0.08);
    } else if (nhin === 'sau') {
      const r = (dai * 1.05 + 3.4) * thu * (cam.aspect < 1 ? 1.25 : 1), ga = a + xoay.a + hinhGoc, e = 0.36 + xoay.e, tx = xe.x + cos(a) * (d.moocDai ? -d.moocDai * 0.25 : d.coSo * 0.4), ty = xe.y + sin(a) * (d.moocDai ? -d.moocDai * 0.25 : d.coSo * 0.4), z = san.cao(xe.x, xe.y); const P = new THREE.Vector3(tx - cos(ga) * r * cos(e), z + 1 + r * sin(e), -(ty - sin(ga) * r * cos(e))), L = new THREE.Vector3(tx + cos(a) * 1.5, z + 0.9, -(ty + sin(a) * 1.5)); const k = moiCam ? 1 : min(1, dt * 7); camP.lerp(P, k); camL.lerp(L, moiCam ? 1 : min(1, dt * 12)); cam.position.copy(camP); cam.up.set(0, 1, 0); cam.lookAt(camL); dat(52, 0.3);
    } else { const h = (san.loai === 'duong' ? 46 : max(17, dai * 2.1)) * thu * (cam.aspect < 1 ? 1.35 : 1), L = new THREE.Vector3(xe.x + cos(a) * d.coSo * 0.5, 0, -(xe.y + sin(a) * d.coSo * 0.5)); camL.lerp(L, moiCam ? 1 : min(1, dt * 8)); cam.position.set(camL.x, h, camL.z + 0.01); cam.up.set(0, 0, -1); cam.lookAt(camL); dat(50, 1); }
    moiCam = false;
  }
  let hinhGoc = 0; const dat = (f, n) => { if (abs(cam.fov - f) > 0.1 || cam.near !== n) { cam.fov = f; cam.near = n; cam.updateProjectionMatrix(); } };
  /** gương hai bên: mỗi khung hình vẽ một bên */
  function guong() { const k = T.hinh.trong; if (!k || nhin !== 'trong') return; khung++; if (khung % 2) return; const i = (khung >> 1) % 2, xr = R.xr.enabled, sh = R.shadowMap.autoUpdate; R.xr.enabled = false; R.shadowMap.autoUpdate = false; T.hinh.vo.visible = true; k.g.visible = false; for (const b of T.hinh.banh) if (b.h) b.h.visible = true; T.hinh.than.updateMatrixWorld(true); R.setRenderTarget(k.rt[i]); R.render(S, k.cam[i]); R.setRenderTarget(null); T.hinh.vo.visible = false; k.g.visible = true; for (const b of T.hinh.banh) if (b.h) b.h.visible = false; R.xr.enabled = xr; R.shadowMap.autoUpdate = sh; }
  /** đồng hồ và màn hình chấm điểm trong xe */
  function trongXe(cham0) {
    const k = T.hinh.trong; if (!k || nhin !== 'trong') return; const { xe, thi } = T, so = xe.td ? xe.so : xe.so < 0 ? 'R' : xe.so || 'N', c0 = T.c0, x = k.dh.x, kh = round(xe.kmh), key = [kh, round(xe.rpm / 60), so, xe.xi && c0 ? xe.xi : 0, thi.vat.khan && c0, xe.phanhTay, thi.vat.day, xe.no].join();
    if (key !== dongCu) { dongCu = key; x.fillStyle = '#0c1116'; x.fillRect(0, 0, 512, 224); const kim = (cx, v, mx, nhan, buocS) => { x.lineWidth = 5; x.strokeStyle = '#55626d'; x.beginPath(); x.arc(cx, 126, 86, PI * 0.8, PI * 2.2); x.stroke(); x.fillStyle = '#e9eef2'; x.font = '600 17px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let q = 0; q <= mx; q += buocS) { const a = PI * (0.8 + 1.4 * q / mx); x.fillText(q, cx + cos(a) * 66, 126 + sin(a) * 66); } const a = PI * (0.8 + 1.4 * min(1, v / mx)); x.strokeStyle = '#ff5a3c'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, 126); x.lineTo(cx + cos(a) * 76, 126 + sin(a) * 76); x.stroke(); x.fillStyle = '#9fb0bc'; x.font = '15px system-ui'; x.fillText(nhan, cx, 178); }; kim(112, xe.rpm / 1000, xe.may.td > 5000 ? 7 : 4, 'x1000 v/ph', 1); kim(400, xe.kmh, 100, 'km/h', 20); x.font = '800 54px system-ui'; x.fillStyle = '#fff'; x.fillText(so, 256, 96); x.font = '700 26px system-ui'; x.fillText(kh, 400, 150); const tr = (px, on, v) => { x.fillStyle = on ? '#31e07f' : '#24303a'; x.beginPath(); x.moveTo(px + v * 18, 30); x.lineTo(px - v * 6, 14); x.lineTo(px - v * 6, 46); x.fill(); }; tr(226, c0 && (xe.xi === 1 || thi.vat.khan), -1); tr(286, c0 && (xe.xi === -1 || thi.vat.khan), 1); x.font = '700 17px system-ui'; x.fillStyle = xe.phanhTay ? '#ff4d43' : '#24303a'; x.fillText('(P)', 226, 160); x.fillStyle = !thi.vat.day ? '#ff4d43' : '#24303a'; x.fillText('DÂY', 286, 160); x.fillStyle = !xe.no ? '#ffb224' : '#24303a'; x.fillText('MÁY', 256, 196); k.dh.t.needsUpdate = true; }
    if (!cham0) return; const y = k.mh.x, tg = floor(thi.t), kk = [thi.diem, tg, tin0, !!thi.nguyBao, thi.xong, thi.loi.length].join(); if (kk === manCu) return; manCu = kk; y.fillStyle = thi.nguyBao ? '#b3141a' : '#0b2c4d'; y.fillRect(0, 0, 512, 320); y.fillStyle = '#fff'; y.textBaseline = 'middle'; y.textAlign = 'left'; y.font = '700 30px system-ui'; y.fillText('Hạng ' + T.o.hang.hang, 24, 36); y.textAlign = 'right'; y.fillText(`${String(floor(tg / 60)).padStart(2, '0')}:${String(tg % 60).padStart(2, '0')}`, 488, 36); y.textAlign = 'center'; y.font = '800 120px system-ui'; y.fillStyle = thi.diem < T.diem0 ? '#ffd257' : '#5df0a0'; y.fillText(thi.diem, 256, 142); y.font = '700 32px system-ui'; y.fillStyle = '#fff'; y.fillText(thi.nguyBao ? 'NGUY HIỂM' : thi.xong ? (thi.dat ? 'ĐẠT' : 'KHÔNG ĐẠT') : tin0, 256, 232, 470); const l = thi.loi.at(-1); y.font = '500 25px system-ui'; y.fillStyle = '#ffc9b8'; if (l) y.fillText(`${l.ten}${l.tru === 'X' ? '' : '  −' + l.tru}`, 256, 284, 480); k.mh.t.needsUpdate = true;
  }
  let tin0 = '';
  function veHud(ep) {
    if (!T) return; const { xe, thi, san } = T, m = thi.moc, st = thi.st || {}; tin0 = cb.tenBai?.(m?.ma) || (thi.batDau ? 'Đi tiếp theo đường' : 'Chờ hiệu lệnh');
    const canD = m && m.vach && st.d !== undefined && st.d > -1.8 && st.d < 12 && !['xuat-phat', 'th-xuat-phat', 'mo-xuat-phat', 'b1-tien', 'coc-chuan'].includes(m.ma), truc = m?.truc || thi.den.truc, den = (m?.ma === 'nga-tu' || m?.ma === 'd-den' || m?.ma === 'th-den-do') && (thi.den[truc] || thi.den.doc);
    const h = { bai: m?.ma || '', toiBai: san.moc[floor(thi.i) + 1]?.ma || '', stt: floor(thi.i), diem: thi.diem, tg: floor(thi.t), batDau: thi.batDau, hen: !!T.hen, xong: thi.xong, no: xe.no, day: thi.vat.day, khan: thi.vat.khan, guong: thi.vat.guong, trai: thi.vat.trai, phai: thi.vat.phai, phanhTay: xe.phanhTay, xi: xe.xi, so: xe.so, tuSo: xe.td ? xe.tuSo : 0, d: canD ? round(st.d * 20) / 20 : null, den: den || '', nguy: !!thi.nguyBao, nhin, lui: !!san.chang[T.ck].p.lui, ghep: m?.tuDo ? (st.xong ? 2 : 1) : 0, nhanh, rung: xe.rung > 1 };
    const j = JSON.stringify(h); if (ep || j !== hudCu) { hudCu = j; cb.onHud?.(h); } cb.onNhanh?.(xe.kmh, xe.rpm, xe.con, xe.phanh, xe.ga, laiA);
  }
  /* ---------- vòng lặp ---------- */
  function ve(now) {
    if (huy) return; const dt = min(0.05, (now - last) / 1000); last = now; if (!T || !chay || document.hidden) return; t += dt; du += dt * (T.tx ? nhanh : 1); let n = 0; while (du >= 1 / 60 && n < 12) { buoc(1 / 60); du -= 1 / 60; n++; } if (n === 12) du = 0;
    dungHinh(dt); mayQuay(dt); am.buoc(T.xe, T.xe.mo ? 0.5 : 2); dem += dt; if (dem > 0.1) { dem = 0; veHud(); trongXe(true); } else trongXe(false); guong(); R.render(S, cam);
  }
  const co = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }, ro = new ResizeObserver(co); ro.observe(el); co(); R.setAnimationLoop(ve);
  /* kính VR: ngồi trong buồng lái, cần trái đánh lái, cò phải là ga, cò trái là phanh */
  let vrOk = false; navigator.xr?.isSessionSupported?.('immersive-vr').then((k) => { vrOk = k; cb.onVr?.(k); }).catch(() => {});
  async function vaoVr() { if (!vrOk) return; R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); datNhin('trong'); if (T?.hinh.trong) { T.hinh.trong.g.visible = true; } await R.xr.setSession(s); s.addEventListener('end', () => { R.xr.enabled = false; co(); moiCam = true; }); }
  return {
    soLieu: () => ({ ...R.info.render, ...R.info.memory }), mo, lenh, nhan, vaoVr, tam(v) { chay = v; last = performance.now(); if (!v) { bo(); am.may && (am.may.gain.value = 0); } }, get trang() { return T; }, ketQua: () => T && { diem: T.thi.diem, dat: T.thi.dat, lyDo: T.thi.lyDo, t: T.thi.t, loi: T.thi.loi, toiDa: T.diem0 },
    anh: () => { R.render(S, cam); return R.domElement.toDataURL('image/jpeg', 0.9); }, dispose() { huy = true; R.setAnimationLoop(null); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', bo); if (T) { T.canh.huy(); T.hinh.huy(); } am.dong(); R.dispose(); R.domElement.remove(); },
  };
}
window.TiziaSatHach = { create }; window.dispatchEvent(new Event('tizia-sat-hach'));
