// Nhà máy GMP làm viên nén bao phim: đi trong nhà máy, vận hành từng khu. Mở bằng moNhaMay(root, { xong }).
import { THREE, M, Xay, V3, PI, TAU, sin, cos, min, max, abs, floor, kep, muot, ng, moiTruong, tam, anh, CHU } from './vat.js?v=2';
import { MB, CUA, tamPhong, vo, bongSan, cua } from './nha.js?v=2';
import * as M1 from './may-1.js?v=2';
import * as M2 from './may-2.js?v=2';
import { nguoi, songNguoi, voi, banTay } from '../nguoi/nguoi.js?v=3';
import { tuHaDoNet } from '../lab/do-net.js?v=1';
import { CAM_UNG, nheMay } from '/js/3d/may-doc.js?v=2';
import { TRAM } from './tram.js?v=2';
const DUNG = { ...M1, ...M2 }, NAM = (id) => MB[id][2] >= 1, IT = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const h = (the, lop, con, thuoc = {}) => { const e = document.createElement(the); if (lop) e.className = lop; for (const [k, v] of Object.entries(thuoc)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v); for (const c of [con].flat()) if (c !== undefined && c !== null) e.append(c); return e; };

export async function moNhaMay(root, { xong: xongHet = () => {} } = {}) {
  root.replaceChildren(); const cho = h('div', 'gm-cho', 'Đang mở nhà máy…'); root.append(cho);
  // ── khung giao diện
  const khung = h('div', 'gm-khung'), lopNhan = h('div', 'gm-lop'), ten = h('h2', 'gm-ten'), viecE = h('p', 'gm-viec', undefined, { role: 'status', 'aria-live': 'polite' }), dk = h('div', 'gm-dk'), bao = h('div', 'gm-bao', undefined, { role: 'status', 'aria-live': 'polite' });
  const lui = h('button', 'gm-nut nho', '‹', { type: 'button', 'aria-label': 'Khu trước', onclick: () => toi(st.i - 1) }), sau = h('button', 'gm-nut nho', '›', { type: 'button', 'aria-label': 'Khu sau', onclick: () => toi(st.i + 1) }), nutSoDo = h('button', 'gm-nut', 'Sơ đồ', { type: 'button', onclick: () => (st.soDo ? toi(st.i) : soDo()) });
  const cham = TRAM.map((t, i) => h('button', 'gm-cham', undefined, { type: 'button', 'aria-label': `${i + 1}. ${t.ten}`, title: t.ten, onclick: () => toi(i) })), dau = h('div', 'gm-dau', ten), chan = h('nav', 'gm-chan', [lui, h('div', 'gm-chuoi', cham), sau, nutSoDo], { 'aria-label': 'Các khu trong nhà máy' }), dock = h('section', 'gm-dock', [viecE, bao, dk], { 'aria-label': 'Bảng thao tác' });
  root.append(khung, lopNhan, dau, dock, chan);
  // ── cảnh
  const dpr = nheMay(THREE, 1.75), R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; khung.append(R.domElement);
  const S = new THREE.Scene(); S.background = new THREE.Color('#d3dbdf'); S.environment = moiTruong(R); const den = new THREE.DirectionalLight('#ffffff', 1.25); den.castShadow = true; den.shadow.mapSize.setScalar(CAM_UNG ? 1024 : 2048); den.shadow.bias = -0.0004; den.shadow.normalBias = 0.03; S.add(den, den.target);
  const cam = new THREE.PerspectiveCamera(56, 1, 0.06, 160), P = {}, D = {}, nen = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#b9c3bd', roughness: 1 })); nen.rotation.x = -PI / 2; nen.position.set(17, -0.13, 0); nen.visible = false; S.add(nen);
  for (const id in CUA) { D[id] = cua(id); S.add(D[id]); }
  function phong(id) {   // dựng phòng khi cần tới
    if (P[id]) return P[id]; const [cx, cz] = tamPhong(id), g = new THREE.Group(), v = vo(id), r = new THREE.Group(), k = new Xay(); r.position.set(cx, 0, cz); g.add(v.nhom, r);
    const H = DUNG[id](k, r) || {}; k.xong(r); const q = r.rotation.y ? -1 : 1; g.add(bongSan(id, k.chan.map(([a, b, ...e]) => [a * q + cx, b * q + cz, ...e]))); g.visible = false; S.add(g); r.updateMatrixWorld(true); return (P[id] = { g, r, H, tran: v.tran, nguoi: [], id });
  }
  const st = { i: 0, soDo: false, di: null, loi: {}, xong: {}, t0: performance.now(), may: { tron: 0.9, dap: null }, gui: false };
  // ── người: nạp khi bước vào phòng
  function them(p, o) {
    const n = nguoi(o.trang === 2 ? 'vo-trung' : o.nu ? 'xuong-nu' : 'xuong-nam', { k: o.k || 0.94 }); n.userData.xoanTay = 0.6; n.userData.ngon = [0.3, 0.3]; n.position.set(o.x, o.y || 0, o.z); n.rotation.y = o.ry || 0; p.r.add(n); p.nguoi.push(n); n.o = o; n.lop = {};
    n.userData.xong.then(() => { n.traverse((e) => { if (e.isMesh || e.isSkinnedMesh) { const t = e.name.replace('m_', ''); n.lop[t] = e; e.material.envMapIntensity = 0.6; } }); if (!o.thay) for (const t of ['than', 'tay']) if (n.lop[t]) n.lop[t].visible = false; if (o.trang) for (const t of ['ao', 'mu']) if (n.lop[t]) { n.lop[t].material = n.lop[t].material.clone(); n.lop[t].material.color.set(o.trang === 1 && t === 'mu' ? '#8fbbe0' : '#ffffff'); } o.xong?.(n); bongMoi(); }); return n;
  }
  const v1 = V3(), v2 = V3(); let bongT = 0; const bongMoi = () => { R.shadowMap.needsUpdate = true; };
  function song(p, t) { for (const n of p.nguoi) { n.tT = n.tN; n.tN = t; songNguoi(n, t, { vui: 0 }); const o = n.o; if (o.dau) n.userData.head.rotation.set(o.dau[0] + 0.03 * sin(t * 0.6 + o.x), o.dau[1] + 0.1 * sin(t * 0.37 + o.x), 0); if (n.dich && !n.buoc) { v1.set(...n.dich); const s = min(1.9 * min(0.05, max(0, t - (n.tT ?? t))), v1.distanceTo(n.position)); v2.subVectors(v1, n.position); if (v2.length() > 0.03) { n.position.addScaledVector(v2.normalize(), s * 0.6); n.rotation.y = Math.atan2(v2.x, v2.z); const a = sin(t * 7) * 0.45; n.userData.legs.forEach(([d, c], i) => { d.rotation.x = i ? a : -a; c.rotation.x = max(0, i ? -a : a) * 0.9; }); n.userData.arms.forEach(([d], i) => { d.rotation.x = i ? -a * 0.6 : a * 0.6; }); } else { n.dich = null; n.userData.legs.forEach(([d, c]) => { d.rotation.x = c.rotation.x = 0; }); n.userData.arms.forEach(([d]) => { d.rotation.x = 0; }); if (n.ve !== undefined) n.rotation.y = n.ve; n.den?.(); n.den = null; } } else if (o.tay && !n.nghi) o.tay.forEach((q, i) => { if (q) { v1.set(q[0] / n.scale.x, (q[1] + 0.016 * sin(t * 1.7 + i * 2 + o.x)) / n.scale.y, q[2] / n.scale.z); n.localToWorld(v1); voi(n, i, v1, { xoay: q[3] ?? 0.3 }); const s = i ? 1 : -1, cham = q[1] > 1.17; banTay(n, i, v1.set(s * (cham ? 0.12 : 0.22), cham ? 0.3 : -0.12, 1).transformDirection(n.matrixWorld), v2.set(s * 0.2, cham ? -0.35 : -1, cham ? 0.9 : 0.1).transformDirection(n.matrixWorld)); n.userData.ngon[i] = cham ? 0.18 : 0.4; } }); } }
  // ── máy quay: xoay quanh điểm nhìn, luôn nằm trong phòng
  const q = { T: V3(), r: 4, a: 0, b: 1.4, a0: 0, hop: null, rMin: 0.35, rMax: 9 }, bay = { on: false };
  const W = (p, a) => p.r.localToWorld(V3(...a)), tuCam = (C, T) => { v1.subVectors(C, T); q.T.copy(T); q.r = v1.length(); q.b = Math.acos(kep(v1.y / q.r, -1, 1)); q.a = Math.atan2(v1.x, v1.z); };
  function hop(id) { const [a, b, c, d, y] = MB[id]; q.hop = [a + 0.3, b - 0.3, c + 0.25, d - 0.25, 0.35, min(y - 0.25, 3.4)]; }
  function datCam() { q.b = kep(q.b, 0.75, 1.9); cam.position.set(q.T.x + q.r * sin(q.b) * sin(q.a), q.T.y + q.r * cos(q.b), q.T.z + q.r * sin(q.b) * cos(q.a)); const H = q.hop; if (H) { cam.position.x = kep(cam.position.x, H[0], H[1]); cam.position.y = kep(cam.position.y, H[4], H[5]); cam.position.z = kep(cam.position.z, H[2], H[3]); } cam.lookAt(q.T); }
  /** Lia tới một góc nhìn (toạ độ thế giới). */
  function lia(C, T, giay = 1.8, het) { bay.on = true; bay.t = 0; bay.g = IT ? 0.01 : giay * 1.6; bay.C0 = cam.position.clone(); bay.C1 = C.clone(); bay.T0 = q.T.clone(); bay.T1 = T.clone(); bay.het = het; }
  function khop() { const w = khung.clientWidth || 1, hh = khung.clientHeight || 1; R.setSize(w, hh, false); cam.aspect = w / hh; const rong = st.soDo ? 1.2 : TRAM[st.i].rong || 1.25, t = Math.tan(56 * PI / 360) * max(1, rong / cam.aspect); cam.fov = min(st.soDo ? 62 : 78, 2 * Math.atan(t) * 180 / PI); cam.updateProjectionMatrix(); veLai = true; if (st.soDo) gocSoDo(); }
  let veLai = true; const ro = new ResizeObserver(khop); ro.observe(khung);

  // ── đi lại
  const cuaCua = (id) => { const c = CUA[id === 'hl' ? 'dap' : id]; return id === 'kho' ? [[-1.6, 0], [1.2, 0]] : [[c.c, c.o + Math.sign(c.o) * 1.3], [c.c, c.o * 0.15]]; };
  function hien(ds, tran = true) { for (const id in P) { P[id].g.visible = ds.includes(id); P[id].tran.visible = tran; } nen.visible = !tran; }
  function chieu(id) { const [a, b, , , y] = MB[id], [cx, cz] = tamPhong(id), n = max(b - a, 7.5) / 2 + 0.6; den.position.set(cx + 1.4, y + 7, cz + 2.2); den.target.position.set(cx, 0, cz); const s = den.shadow.camera; s.left = s.bottom = -min(n, 9.5); s.right = s.top = min(n, 9.5); s.near = 0.5; s.far = 18; s.updateProjectionMatrix(); bongMoi(); }
  function veBang(i) { const T = TRAM[i]; ten.textContent = T.ten; cham.forEach((c, j) => { c.classList.toggle('on', j === i && !st.soDo); c.classList.toggle('ok', !!st.xong[TRAM[j].id]); if (j === i) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current'); }); lui.disabled = i <= 0; sau.disabled = i >= TRAM.length - 1; nutSoDo.textContent = st.soDo ? 'Vào phòng' : 'Sơ đồ'; nutSoDo.setAttribute('aria-pressed', st.soDo); }
  let A = null;   // khu đang làm
  function roi() { if (A) { A.ra?.(); for (const n of A.diemE) n.remove(); A = null; } dk.replaceChildren(); bao.textContent = ''; bao.className = 'gm-bao'; }
  function toi(i, ngay = false) {
    if (i < 0 || i >= TRAM.length) return; const T = TRAM[i], id = T.phong, cu = st.soDo ? null : TRAM[st.i]; roi(); st.i = i; const tuSoDo = st.soDo; st.soDo = false; root.dataset.che = 'phong'; lopNhan.replaceChildren(); nhanSD = null; const p = phong(id); phong('hl'); st.di = null; veBang(i); viecE.textContent = ''; khop();
    if (!p.nguoi.length) for (const o of T.nguoi || []) them(p, o);
    const C = W(p, T.cam), N = W(p, T.nhin), toiNoi = () => { hien([id, 'hl', ...(T.ke || [])]); for (const k in D) D[k].mo(0); hop(id); tuCam(C, N); q.a0 = q.a; q.rMax = max(q.r + 1.2, 4); datCam(); chieu(id); if (R.shadowMap.enabled) bongMoi(); vaoViec(T, p); };
    for (const k of T.ke || []) phong(k);
    if (ngay || tuSoDo || !cu || IT) { bay.on = false; if (tuSoDo && !IT) { hien(Object.keys(P), false); q.hop = null; lia(C, N, 1.5, toiNoi); } else toiNoi(); return; }
    if (cu.phong === id) { hop(id); hien([id, 'hl', ...(T.ke || [])]); lia(C, N, 1.5, toiNoi); return; }
    // đường đi: ra cửa phòng cũ, dọc hành lang, vào cửa phòng mới
    const a = cu.phong === 'hl' ? [] : cuaCua(cu.phong), b = id === 'hl' ? [] : cuaCua(id).slice().reverse(), ds = [cam.position.clone(), ...a.map(([x, z]) => V3(x, 1.62, z)), ...b.map(([x, z]) => V3(x, 1.62, z)), C]; if (a.length && b.length && abs(ds[2].x - ds[3].x) < 0.6) ds.splice(3, 1);
    const dg = new THREE.CatmullRomCurve3(ds, false, 'centripetal', 0.5), L = dg.getLength(); hien(CAM_UNG ? [cu.phong, id, 'hl'] : Object.keys(P)); q.hop = null; chieu('hl'); const hd = cam.getWorldDirection(V3());
    st.di = { dg, t: 0, g: kep(L / 1.6 + 1, 3.5, 20), L, nhanh: 1, N, yaw: Math.atan2(hd.x, hd.z), ng: Math.asin(kep(hd.y, -1, 1)), w: 0, cham: 0.3, cua: [cu.phong, id].filter((x) => D[x]), het: toiNoi }; viecE.textContent = 'Chạm vào màn hình để đi nhanh hơn.';
  }
  /** Đi bộ: nhấc chân, đi đều, chậm lại rồi dừng. f: phần đường thời gian dùng để lấy đà. */
  const nhipDi = (t, f) => { const v = 1 / (1 - f); return t < f ? v * t * t / (2 * f) : t > 1 - f ? 1 - v * (1 - t) * (1 - t) / (2 * f) : v * (t - f / 2); };
  function buocDi(dt) {
    const d = st.di; d.t = min(1, d.t + dt * d.nhanh * d.cham / d.g); const u = nhipDi(d.t, min(0.3, 1.1 / d.g)); d.dg.getPointAt(u, cam.position); cam.position.y += 0.008 * sin(u * d.L * 4.4) * min(1, 8 * u, 8 * (1 - u)); d.dg.getTangentAt(min(0.999, u + min(0.12, 1.1 / d.L)), v1); v1.y *= 0.3; v1.normalize(); if (u > 0.72) { v2.subVectors(d.N, cam.position).normalize(); v1.lerp(v2, muot((u - 0.72) / 0.28)).normalize(); }
    // quay người từ từ: tối đa 90 độ mỗi giây, đang quay nhiều thì bước chậm lại
    const g0 = Math.atan2(v1.x, v1.z), c0 = Math.asin(kep(v1.y, -1, 1)); let e0 = (g0 - d.yaw) % TAU; if (e0 > PI) e0 -= TAU; if (e0 < -PI) e0 += TAU; d.w += (kep(e0 * 3.2, -1.57, 1.57) * d.nhanh - d.w) * min(1, dt * 7); d.yaw += d.w * dt; d.ng += (c0 - d.ng) * min(1, dt * 3 * d.nhanh); d.cham += (kep(1.25 - abs(e0) * 0.85, 0.12, 1) - d.cham) * min(1, dt * 5);
    v2.set(sin(d.yaw) * cos(d.ng), sin(d.ng), cos(d.yaw) * cos(d.ng)).add(cam.position); cam.lookAt(v2); for (const id of d.cua) { const e = D[id], k = Math.hypot(cam.position.x - e.position.x, cam.position.z - e.position.z); e.mo(muot(kep((3.4 - k) / 1.9, 0, 1))); } if (d.t >= 1 && abs(e0) < 0.012 && abs(c0 - d.ng) < 0.012) { st.di = null; d.het(); }
  }
  // ── sơ đồ bỏ mái
  let nhanSD = null, dungDan = [];
  function gocSoDo() {   // lùi máy quay vừa đủ để cả nhà máy nằm trong khung
    const doc = cam.aspect < 0.95, T = V3(17, 0, doc ? 0 : 0.4), huong = doc ? V3(-0.12, 1, 0) : V3(0, 0.88, 0.48), goc = []; for (const x of [-16, 50]) for (const z of [-8.6, 8.6]) goc.push(V3(x, 0, z), V3(x, 3, z)); q.hop = null; let d = 18; cam.up.set(doc ? 1 : 0, doc ? 0 : 1, 0);
    for (; d < 150; d += 1) { cam.position.copy(T).addScaledVector(huong, d); cam.lookAt(T); cam.updateMatrixWorld(); if (goc.every((p) => { v1.copy(p).project(cam); return abs(v1.x) < 0.95 && v1.y < 0.8 && v1.y > -0.93; })) break; }
    cam.up.set(0, 1, 0); q.T.copy(T); veLai = true; datNhan();
  }
  function soDo() { roi(); st.soDo = true; st.di = null; bay.on = false; root.dataset.che = 'sodo'; veBang(st.i); ten.textContent = 'Nhà máy viên nén bao phim'; viecE.textContent = 'Chạm một khu để vào.'; for (const k in D) { D[k].mo(0); } dungDan = Object.keys(MB).filter((x) => !P[x]); hien(Object.keys(P), false); den.position.set(10, 40, 18); den.target.position.set(17, 0, 0); khop(); nhanSD = TRAM.map((t, i) => h('button', `gm-sd${st.xong[t.id] ? ' ok' : ''}${i === st.i ? ' on' : ''}`, [h('b', '', String(i + 1)), h('span', '', t.ngan || t.ten)], { type: 'button', onclick: () => toi(i) })); lopNhan.replaceChildren(...nhanSD); gocSoDo(); }
  function datNhan() { if (!nhanSD) return; const w = khung.clientWidth, hh = khung.clientHeight; TRAM.forEach((t, i) => { const [a, b] = tamPhong(t.phong); v1.set(t.phong === 'hl' ? (cam.aspect < 0.95 ? (tamPhong('kho')[0] + tamPhong('thayDo')[0]) / 2 : 44) : a, 1.2, t.phong === 'hl' ? 0 : b + Math.sign(b) * (cam.aspect < 0.95 ? 5 : 1.5)).project(cam); nhanSD[i].style.transform = `translate(${((v1.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v1.y) / 2 * hh).toFixed(1)}px) translate(-50%, -50%)`; }); }

  // ── bảng thao tác của một khu
  function vaoViec(T, p) {
    const d0 = [], api = {
      H: p.H, p, st, D, THREE, W: (a) => W(p, a), nguoi: p.nguoi, them: (o) => them(p, o), bong: bongMoi, loiSo: 0,
      viec: (s) => { viecE.textContent = s; }, bao: (s, loai = '') => { bao.textContent = s; bao.className = `gm-bao ${s ? loai : ''}`; },
      sai: (s) => { st.loi[T.id] = (st.loi[T.id] || 0) + 1; api.bao(s, 'loi'); },
      nhin: (c, n, g) => lia(W(p, c), W(p, n), g ?? 1, () => { tuCam(W(p, c), W(p, n)); q.a0 = q.a; datCam(); }), veCho: () => api.nhin(T.cam, T.nhin),
      dk: (...ds) => { dk.replaceChildren(...ds.flat().filter(Boolean)); },
      truot: (ten2, a, b, buoc, v, don, fn) => { const o = h('output', '', ''), i = h('input', '', undefined, { type: 'range', min: a, max: b, step: buoc, 'aria-label': ten2 }), s = () => { const x = +i.value; o.textContent = `${x.toLocaleString('vi-VN')} ${don}`; i.style.setProperty('--p', `${(x - a) / (b - a) * 100}%`); return x; }; i.value = v; i.addEventListener('input', () => fn(s())); s(); return h('label', 'gm-truot', [h('span', '', [ten2, o]), i]); },
      nut: (chu, fn, chinh = false) => h('button', `gm-nut${chinh ? ' chinh' : ''}`, chu, { type: 'button', onclick: fn }),
      giu: (chu, fn) => { const b = h('button', 'gm-nut', chu, { type: 'button' }), bat = (e) => { e.preventDefault(); b.classList.add('on'); fn(true); }, tat = () => { if (b.classList.contains('on')) { b.classList.remove('on'); fn(false); } }; b.addEventListener('pointerdown', (e) => { b.setPointerCapture?.(e.pointerId); bat(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(k, tat); b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) bat(e); }); b.addEventListener('keyup', tat); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b; },
      hang: (...ds) => h('div', 'gm-hang', ds), so: (ds) => { const e = ds.map(([a, id]) => { const b = h('b', '', '–'); b.dataset.id = id; return h('div', 'gm-so', [h('span', '', a), b]); }), g = h('div', 'gm-cacso', e); g.dat = (o) => { for (const c of g.querySelectorAll('b')) if (o[c.dataset.id] !== undefined && c.textContent !== o[c.dataset.id]) c.textContent = o[c.dataset.id]; }; return g; },
      doThi: (o) => { const c = h('canvas', 'gm-dothi', undefined, { 'aria-label': o.ten, role: 'img' }), W2 = 560, H2 = 210; c.width = W2; c.height = H2; const k = c.getContext('2d'); c.ve = (ds) => { k.clearRect(0, 0, W2, H2); const X = (x) => 8 + (x - o.x[0]) / (o.x[1] - o.x[0]) * (W2 - 16), Y = (y) => H2 - 28 - (kep(y, o.y[0], o.y[1]) - o.y[0]) / (o.y[1] - o.y[0]) * (H2 - 40); if (o.vung) { k.fillStyle = 'rgba(35,154,87,.16)'; k.fillRect(8, Y(o.vung[1]), W2 - 16, Y(o.vung[0]) - Y(o.vung[1])); } k.strokeStyle = '#c3cfd5'; k.lineWidth = 2; k.beginPath(); k.moveTo(8, H2 - 27); k.lineTo(W2 - 8, H2 - 27); k.stroke(); k.fillStyle = '#4b6472'; k.font = `600 20px ${CHU}`; k.textBaseline = 'alphabetic'; k.textAlign = 'left'; k.fillText(o.ten, 10, 22); if (o.cot) { const w = (W2 - 40) / ds.length; ds.forEach((y, i) => { k.fillStyle = o.vung && (y < o.vung[0] || y > o.vung[1]) ? '#cf2b26' : '#2670ae'; k.fillRect(20 + i * w + 3, Y(y), w - 6, H2 - 28 - Y(y)); }); } else if (o.diem) ds.forEach(([x, y]) => { k.fillStyle = o.vung && (y < o.vung[0] || y > o.vung[1]) ? '#cf2b26' : '#2670ae'; k.beginPath(); k.arc(X(x), Y(y), 5, 0, TAU); k.fill(); }); else { k.strokeStyle = '#2670ae'; k.lineWidth = 4; k.lineJoin = 'round'; k.beginPath(); ds.forEach(([x, y], i) => (i ? k.lineTo(X(x), Y(y)) : k.moveTo(X(x), Y(y)))); k.stroke(); } }; c.ve([]); return c; },
      hinh: (ve, w, hh, chu) => { const c = h('canvas', 'gm-hinh', undefined, { role: 'img', 'aria-label': chu }); c.width = w; c.height = hh; ve(c.getContext('2d'), w, hh); return c; },
      xong: (s) => { const moi = !st.xong[T.id]; st.xong[T.id] = true; veBang(st.i); api.bao(s, 'dat'); const het = TRAM.every((t) => st.xong[t.id]); api.dk(st.i < TRAM.length - 1 ? api.nut(`Sang ${TRAM[st.i + 1].ten.toLowerCase()}`, () => toi(st.i + 1), true) : null, api.nut('Làm lại khu này', () => { roi(); vaoViec(T, p); })); if (moi) xongKhu(het); },
    };
    A = T.vao(api) || {}; A.diemE = []; A.api = api; A.p = p; A.T = T;
    for (const [x, y, z, ten2, chu, gan = 1.5] of T.diem || []) { const e = h('button', 'gm-diem', [h('i'), h('span', '', [h('b', '', ten2), chu ? h('em', '', chu) : null])], { type: 'button', 'aria-label': ten2, onclick: () => { const mo2 = e.classList.contains('mo'); for (const o of A.diemE) o.classList.remove('mo'); if (mo2) { api.veCho(); return; } e.classList.add('mo'); v1.subVectors(cam.position, e.v).setY(0).normalize(); const C = e.v.clone().addScaledVector(v1, gan); C.y = kep(e.v.y + 0.28, 0.6, 3); const H2 = q.hop; C.x = kep(C.x, H2[0], H2[1]); C.z = kep(C.z, H2[2], H2[3]); lia(C, e.v, 0.9, () => { tuCam(C, e.v); q.a0 = q.a; datCam(); }); } }); e.v = W(p, [x, y, z]); A.diemE.push(e); lopNhan.append(e); }
  }
  const diem = () => Math.round(TRAM.reduce((s, t) => s + (st.xong[t.id] ? max(40, 100 - 15 * (st.loi[t.id] || 0)) : 0), 0) / TRAM.length);
  function xongKhu(het) { if (het && !st.gui) { st.gui = true; const s = diem(); xongHet({ score: s, correct: TRAM.filter((t) => !st.loi[t.id]).length, total: TRAM.length, durationMs: Math.round(performance.now() - st.t0), loi: { ...st.loi } }); A?.api.bao(`Đã đi hết ${TRAM.length} khu. Điểm: ${s}/100.`, 'dat'); } }

  // ── chạm, kéo, phóng
  const tay = new Map(), ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let keo = 0, cach = 0; const el = R.domElement; el.tabIndex = 0; el.setAttribute('aria-label', 'Cảnh nhà máy, kéo để nhìn quanh');
  const trung = (e) => { if (!A?.bam) return null; const b = el.getBoundingClientRect(); nd.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(nd, cam); let kq = null, gan = 1e9; for (const o of A.bam()) { const x = ray.intersectObject(o, true)[0]; if (x && x.distance < gan) { gan = x.distance; kq = o; } } return kq; };
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); tay.set(e.pointerId, [e.clientX, e.clientY]); keo = 0; cach = 0; });
  el.addEventListener('pointermove', (e) => { const c = tay.get(e.pointerId); if (!c) { if (!CAM_UNG && A?.bam) el.style.cursor = trung(e) ? 'pointer' : 'grab'; return; } const dx = e.clientX - c[0], dy = e.clientY - c[1]; c[0] = e.clientX; c[1] = e.clientY; keo += abs(dx) + abs(dy); if (st.soDo || st.di || bay.on) return; if (tay.size > 1) { const [a, b] = [...tay.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (cach) q.r = kep(q.r * cach / d, q.rMin, q.rMax); cach = d; } else if (keo > 5) { const k = 2.6 / max(320, khung.clientWidth); q.a = kep(q.a - dx * k, q.a0 - 1.25, q.a0 + 1.25); q.b -= dy * k * 0.8; } datCam(); });
  const nha = (e) => { if (!tay.has(e.pointerId)) return; tay.delete(e.pointerId); cach = 0; if (st.di && keo < 8 && e.type === 'pointerup') st.di.nhanh = 4; if (keo < 8 && e.type === 'pointerup' && !st.di && !bay.on) { const o = trung(e); if (o) A.cham(o); } }; el.addEventListener('pointerup', nha); el.addEventListener('pointercancel', nha);
  el.addEventListener('wheel', (e) => { e.preventDefault(); if (st.soDo || st.di || bay.on) return; q.r = kep(q.r * Math.exp(e.deltaY * 0.0011), q.rMin, q.rMax); datCam(); }, { passive: false });
  const phim = (e) => { if (e.target.closest?.('input, button')) return; if (e.key === 'ArrowRight') toi(st.i + 1); else if (e.key === 'ArrowLeft') toi(st.i - 1); }; window.addEventListener('keydown', phim);

  // ── vòng vẽ
  const net = tuHaDoNet(dpr); let truoc = 0, raf = 0, T0 = 0, k2 = 0;
  function khungHinh(ms) {
    raf = requestAnimationFrame(khungHinh); const dt = min(0.05, (ms - truoc) / 1000 || 0.016), g = net.buoc(ms - truoc); truoc = ms; if (document.hidden) return; if (g) { R.setPixelRatio(g); khop(); } T0 += dt;
    if (st.soDo) { if (dungDan.length) { const id = dungDan.shift(); phong(id); hien(Object.keys(P), false); veLai = true; } if (veLai) { veLai = false; R.render(S, cam); } return; }
    if (st.di) buocDi(dt); else if (bay.on) { bay.t = min(1, bay.t + dt / bay.g); const u = muot(bay.t); cam.position.lerpVectors(bay.C0, bay.C1, u); q.T.lerpVectors(bay.T0, bay.T1, u); cam.lookAt(q.T); if (bay.t >= 1) { bay.on = false; bay.het?.(); } }
    if (A) { A.tick?.(dt, T0); song(A.p, T0); if (!CAM_UNG && ++k2 % 8 === 0) bongMoi(); const w = khung.clientWidth, hh = khung.clientHeight, an = bay.on; for (const e of A.diemE) { v1.copy(e.v).project(cam); const ok = v1.z < 1 && abs(v1.x) < 0.98 && abs(v1.y) < 0.98; e.style.display = ok && !(an && !e.classList.contains('mo')) ? '' : 'none'; if (ok) { e.style.transform = `translate(${((v1.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v1.y) / 2 * hh).toFixed(1)}px)`; e.classList.toggle('trai', v1.x > 0.35); } } }
    R.render(S, cam);
  }
  phong('hl'); const mo = max(0, TRAM.findIndex((t) => t.id === new URLSearchParams(location.search).get('khu'))); toi(mo, true); R.compile(S, cam); cho.remove(); raf = requestAnimationFrame(khungHinh);
  const api = { toi, soDo, st, cam, R, P, q, TRAM, get A() { return A; }, dispose() { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', phim); S.traverse((o) => { o.geometry?.dispose(); }); R.dispose(); root.replaceChildren(); } }; window.__gmp = api; return api;
}
