// Hộp thuốc trong cửa sổ xem chi tiết: xoay xem mọi mặt, mở nắp, lấy từng gói (vỉ, ống, lọ) ra xếp cạnh hộp, đếm, cắt lẻ viên, đóng nắp.
// Làm theo thiết kế của giảng viên 30/12/2026, thay cho bàn ra lẻ riêng. Phần này chỉ lo cảnh 3D; nút và chữ ở simulation.js.
import * as THREE from 'three';
import { quyCach } from './quy-cach.js?v=ph1230';
import { dungMon, dungHop, duongCat, coOng, coVi, coGoi, don } from './mon-ra-le.js?v=ph1230';
import { mauCua } from './nhan-mau.js?v=ph1230';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const em = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const RONG = 0.26;   // bề rộng dành cho hàng gói xếp cạnh hộp (m, chưa phóng)

/**
 * @param {{scene, camera, ctrl, canvas, drug, meta, lo, style, ty:number, khiDoi:()=>void}} o  khiDoi: gọi mỗi khi số đã lấy đổi
 */
export function dungXemHop({ scene, camera, ctrl, canvas, drug: d, meta, lo, style: st, ty, con, khiDoi }) {
  const q = quyCach(d), vi = q.loai === 'vi', goi = q.loai === 'goi', nam = vi || goi;
  const khung = new THREE.Group(); khung.scale.setScalar(ty); scene.add(khung);
  const hop = dungHop(d, lo, st), ruot = new THREE.Group(); hop.add(ruot); khung.add(hop);
  // mặt bàn chỉ hiện bóng đổ khi mở hộp; lúc xem hộp thì hộp lơ lửng để xoay đủ mọi mặt
  const san = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ color: 0x24323b, opacity: 0 })); san.rotation.x = -PI / 2; san.position.y = -st.h / 2 - 0.0004; san.receiveShadow = true; san.visible = false; khung.add(san);
  const giay = new THREE.Mesh(new THREE.PlaneGeometry(st.w * 0.8, st.h * 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide })); giay.position.set(0, -st.h * 0.01, -st.d * 0.46); hop.add(giay);

  // ── món trong hộp ──────────────────────────────────────────────────────────
  // Các món giống nhau dùng chung hình và ảnh nhãn, nên hộp 30 gói vẫn nhẹ.
  const mau = new Map(), lam = (o) => { const g = dungMon(d, lo, st, { o: vi ? o : null, meta }), ud = g.userData; g.userData = {}; return { g, ud }; };   // tách userData ra vì clone() chép nó bằng JSON
  const cung = (o) => { const k = vi ? o.join() : ''; if (!mau.has(k)) mau.set(k, lam(o)); const m = mau.get(k), g = m.g.clone(); g.userData = { ...m.ud }; return g; };
  // Món nằm sát miệng hộp để mở ra là thấy ngay; phần hụt phía dưới bị thành hộp che.
  const cho = (i) => {
    if (nam) { const n = q.soTam, b = Math.min((st.d * 0.8) / n, 0.007), cao = vi ? coVi(d, st).L : coGoi(d, st).h; return V(0, st.h / 2 - 0.005 - cao / 2, (i - (n - 1) / 2) * b - st.d * 0.04); }
    const caoDung = Math.max(...[...mau.values()].map((m) => m.ud.h || 0)), yd = st.h / 2 - 0.004 - caoDung / 2;
    if (q.soTam === 1) return V(0, yd, 0);
    const { nx, nz } = coOng(d, st, q.soTam); return V((i % nx - (nx - 1) / 2) * ((st.w * 0.92) / nx), yd, (Math.floor(i / nx) - (nz - 1) / 2) * ((st.d * 0.88) / nz));
  };
  const huong = vi ? new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))) : goi ? E(PI / 2, 0, 0) : E(0, 0, 0);
  const trong = [], ngoai = [];   // { g, o, cho }
  function gan(m) { m.g.traverse((x) => { x.userData.mon = m; if (x.isMesh && !x.material.transparent) x.castShadow = true; }); return m; }
  function vaoRuot(m) { m.g.position.copy(cho(m.cho)); m.g.quaternion.copy(huong); m.g.scale.setScalar(1); ruot.add(m.g); trong.push(m); trong.sort((a, b) => a.cho - b.cho); }
  con.forEach((o, i) => vaoRuot(gan({ g: cung(o), o: o.slice(), cho: i })));

  // ── chuyển động ────────────────────────────────────────────────────────────
  const tw = [];
  const chay = (khoa, ms, f, xong) => { for (let i = tw.length - 1; i >= 0; i--) if (tw[i].khoa === khoa) tw.splice(i, 1); tw.push({ khoa, t: 0, ms, f, xong }); };
  function bay(m, duong, xong) {   // duong = [[điểm, hướng, ms, vồng]…]
    const [p1, r1, ms, vong = 0] = duong[0], g = m.g, p0 = g.position.clone(), r0 = g.quaternion.clone();
    chay(m, ms, (t) => { const e = em(t); g.position.lerpVectors(p0, p1, e); g.position.y += Math.sin(e * PI) * vong; g.quaternion.slerpQuaternions(r0, r1, e); }, () => (duong.length > 1 ? bay(m, duong.slice(1), xong) : xong?.()));
  }

  // ── chỗ xếp cạnh hộp ───────────────────────────────────────────────────────
  const lui = V(-(RONG / 2 + 0.012), 0, -0.012);   // hộp dịch sang trái và ra sau
  const x0 = () => lui.x + st.w / 2 + 0.03;
  const kt = (() => { if (!mau.size) cung(vi ? Array.from({ length: q.moiTam }, (_, i) => i) : [0]); const u = mau.values().next().value.ud; return vi ? { w: u.luoi.B, h: u.luoi.L, day: u.day } : { w: u.w, h: nam ? u.h : u.day, day: u.day, cao: u.h }; })();
  const luoi = (() => {   // số món mỗi hàng và bước giữa hai món
    if (!nam) { const b = kt.w + 0.006, c = Math.max(1, Math.min(q.soTam, Math.floor(RONG / b))); return { c, b, sau: kt.h + 0.008 }; }
    for (let r = 1; ; r++) { const c = Math.ceil(q.soTam / r), b = c > 1 ? Math.min((RONG - kt.w) / (c - 1), kt.w * 0.42) : 0; if (c === 1 || b >= kt.w * 0.27 || r >= 4) return { c, b, sau: kt.h + 0.008 }; }
  })();
  const soHang = (n) => Math.max(1, Math.ceil(n / luoi.c));
  function choNgoai(i, n) {
    const { c, b, sau } = luoi, k = i % c, h = Math.floor(i / c), z = (h - (soHang(n) - 1) / 2) * sau + 0.01, x = x0() + kt.w / 2 + k * b, y = -st.h / 2;
    if (!nam) return [V(x, y + kt.cao / 2, z), E(0, 0, 0)];
    // món sau gối lên mép món trước, như xoè bài trên bàn
    const day = kt.day * 0.8, a = k ? Math.asin(Math.min(0.6, day / b)) : 0, r = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -a);
    if (vi) r.multiply(E(0, PI / 2, 0));
    return [V(x, y + 0.001 + (kt.w / 2) * Math.sin(a) + (goi ? day * 0.55 : 0), z), r];
  }
  function xep(ms = 320) { ngoai.forEach((m, i) => { const [p, r] = choNgoai(i, ngoai.length); if (m.dangBay) { m.dich = [p, r]; return; } bay(m, [[p, r, ms]]); }); }

  // ── máy quay ───────────────────────────────────────────────────────────────
  let xa = 1; const cau = new THREE.Spherical();
  const tan = () => Math.tan((camera.fov * PI) / 360);
  function quay(dich, r, phi, theta, ms, xong) {
    ctrl.autoRotate = false; ctrl.enabled = false; ctrl.minDistance = 0; ctrl.maxDistance = 9; ctrl.maxPolarAngle = PI;
    const t0 = ctrl.target.clone(); cau.setFromVector3(camera.position.clone().sub(t0)); const a = { r: cau.radius, p: cau.phi, t: cau.theta };
    let dt = (theta - a.t) % (2 * PI); if (dt > PI) dt -= 2 * PI; if (dt < -PI) dt += 2 * PI;
    chay('quay', ms, (t) => { const e = em(t); ctrl.target.lerpVectors(t0, dich, e); camera.position.setFromSpherical(cau.set(a.r + (r - a.r) * e, a.p + (phi - a.p) * e, a.t + dt * e)).add(ctrl.target); camera.lookAt(ctrl.target); }, () => { ctrl.enabled = true; ctrl.minDistance = r * 0.45; ctrl.maxDistance = Math.max(r, xa) * 1.6; ctrl.maxPolarAngle = tt === 'dong' || phi > 1.42 ? PI : 1.42; xong?.(); });
  }
  const vua = (rong, cao, day) => Math.max(cao / 2 / tan(), rong / 2 / (tan() * camera.aspect)) * 1.12 * ty + (day / 2) * ty;
  /** Xoay tới mặt hộp có thông tin cần kiểm. */
  let nhin = null;   // góc đang nhìn, để dựng lại khi khung đổi cỡ
  function xem(mat, ms = 700) {
    nhin = (t) => xem(mat, t);
    const { w, h, d: s } = st, tam = hop.position.clone().multiplyScalar(ty);
    if (mat === 'truoc') return quay(tam, vua(w, h, s), PI / 2, 0, ms);
    // số lô, hạn dùng: hộp có mẫu riêng in ở đáy, hộp khác in trên nắp
    return quay(tam, vua(w, s, h), mauCua(d) ? PI - 0.012 : 0.012, 0, ms);
  }
  function xemHop(ms) { nhin = xemHop; const { w, h, d: s } = st; xa = vua(Math.hypot(w, s), h, Math.hypot(w, s)); quay(V(), xa, 1.42, 0.42, ms); }
  /** Nhìn từ trên xuống khoảng 40°, thấy cả miệng hộp và hàng gói. */
  function xemMo(ms = 620) {
    nhin = xemMo;
    const { w, h, d: s } = st, P = [], y = -h / 2, r = soHang(Math.max(ngoai.length, 1)), x1 = x0() + kt.w + (luoi.c - 1) * luoi.b, z = (r * luoi.sau) / 2;
    for (const a of [-1, 1]) P.push(V(lui.x + (a * w) / 2, y, lui.z + s / 2), V(lui.x + (a * w) / 2, h / 2, lui.z + s / 2), V(lui.x + (a * w) / 2, h / 2 + s * 0.95, lui.z - s * 0.9));
    for (const a of [-1, 1]) P.push(V(x1, y + (nam ? 0 : kt.cao), 0.01 + a * z), V(x0(), y, 0.01 + a * z));
    const phi = PI / 2 - 0.72, th = 0.1, dau = V().setFromSphericalCoords(1, phi, th), phai = V(0, 1, 0).cross(dau).normalize(), len = dau.clone().cross(phai);
    const X = P.map((p) => p.dot(phai)), Y = P.map((p) => p.dot(len)), giua = (a) => (Math.min(...a) + Math.max(...a)) / 2, dich = phai.clone().multiplyScalar(giua(X)).addScaledVector(len, giua(Y));
    let k = 0.2; for (; k < 3; k += 0.01) if (P.every((p) => { const v = p.clone().sub(dich), z1 = k - v.dot(dau); return z1 > 0 && Math.abs(v.dot(phai)) / (z1 * tan() * camera.aspect) < 0.93 && Math.abs(v.dot(len)) / (z1 * tan()) < 0.92; })) break;
    xa = k * ty; quay(dich.multiplyScalar(ty), xa, phi, th, ms);
  }

  // ── thao tác ───────────────────────────────────────────────────────────────
  let tt = 'dong', nap = 0, hangTruoc = 1;
  const quayNap = (den, ms, xong) => { const a = nap; chay('nap', ms, (t) => { nap = a + (den - a) * em(t); hop.userData.mo(nap); }, xong); };
  const dichHop = (p, ms) => { const a = hop.position.clone(); chay('hop', ms, (t) => hop.position.lerpVectors(a, p, em(t))); };
  const moSan = (den, ms) => { const a = san.material.opacity; san.visible = true; chay('san', ms, (t) => { san.material.opacity = a + (den - a) * t; }, () => { san.visible = den > 0; }); };
  function mo() { if (tt === 'mo') return; tt = 'mo'; quayNap(1, 480); dichHop(lui, 480); moSan(0.2, 400); xemMo(); khiDoi(); }
  function lay() {
    if (tt !== 'mo' || !trong.length) return false;
    let m = trong[trong.length - 1]; for (const x of trong) if (x.o.length < m.o.length) m = x;   // dùng vỉ đã cắt dở trước
    trong.splice(trong.indexOf(m), 1); boVet();
    m.g.position.add(hop.position); khung.add(m.g); ngoai.push(m); m.dangBay = true; m.dich = null;
    const n = ngoai.length, [p, r] = choNgoai(n - 1, n), len = m.g.position.clone().setY(st.h * 0.62 + (nam ? kt.h : kt.cao) / 2);
    bay(m, [[len, m.g.quaternion.clone(), 230]], () => { const [p2, r2] = m.dich || [p, r]; bay(m, [[p2, r2, 360, 0.03]], () => { m.dangBay = false; }); });
    if (soHang(n) !== hangTruoc) { hangTruoc = soHang(n); xemMo(420); }
    ngoai.slice(0, -1).length && xep(); khiDoi(); return true;
  }
  function boLai(m = ngoai[ngoai.length - 1]) {
    if (tt !== 'mo' || !m || !ngoai.includes(m)) return false;
    ngoai.splice(ngoai.indexOf(m), 1); boVet(); m.dangBay = false; veHop(m); xep(); khiDoi(); return true;
  }
  function veHop(m) {
    // mảnh cắt ghép lại đúng vỉ cũ nếu vỉ đó đang ở trong hộp
    const ghep = vi && m.o.length < q.moiTam ? trong.find((x) => x.o.length + m.o.length <= q.moiTam && !x.o.some((i) => m.o.includes(i))) : null;
    if (ghep) { m.o = [...m.o, ...ghep.o].sort((a, b) => a - b); m.cho = ghep.cho; trong.splice(trong.indexOf(ghep), 1); ruot.remove(ghep.g); const g = cung(m.o); g.position.copy(m.g.position); g.quaternion.copy(m.g.quaternion); khung.remove(m.g); khung.add(g); m.g = g; gan(m); }
    else if (trong.some((x) => x.cho === m.cho)) { const co = new Set(trong.map((x) => x.cho)); m.cho = Array.from({ length: q.soTam + 4 }, (_, i) => i).find((i) => !co.has(i)); }
    trong.push(m); trong.sort((a, b) => a.cho - b.cho);
    const dich = cho(m.cho).add(hop.position), tren = dich.clone().setY(st.h * 0.62 + (nam ? kt.h : kt.cao) / 2);
    bay(m, [[tren, huong.clone(), 340, 0.02], [dich, huong.clone(), 220]], () => { if (!trong.includes(m)) return; trong.splice(trong.indexOf(m), 1); vaoRuot(m); });
  }

  // cắt lẻ viên trên vỉ lấy ra sau cùng: vạch đỏ là đường cắt, phần còn lại về hộp
  let vet = null;
  const boVet = () => { don(vet); vet = null; };
  const viCat = () => (vi ? [...ngoai].reverse().find((m) => m.o.length > 1) : null);
  function veCat(n) {
    boVet(); const m = viCat(); if (!m) return; const ps = duongCat(m.g, n); vet = new THREE.Group();
    for (let i = 1; i < ps.length; i++) { const [a, b] = [ps[i - 1], ps[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = new THREE.Mesh(new THREE.BoxGeometry(l, 0.0008, 0.0012), new THREE.MeshBasicMaterial({ color: 0xc8202b, depthTest: false })); x.renderOrder = 5; x.position.set((a[0] + b[0]) / 2, m.g.userData.day + 0.0005, (a[1] + b[1]) / 2); x.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); vet.add(x); }
    m.g.add(vet);
  }
  function nhinCat(ms = 480) { const m = viCat(); if (!m) return; nhin = nhinCat; const [p] = choNgoai(ngoai.indexOf(m), ngoai.length); quay(p.clone().multiplyScalar(ty), Math.max(kt.h / tan(), kt.w / (tan() * camera.aspect)) * 0.85 * ty, 0.35, 0, ms); }
  function cat(n) {
    const m = viCat(); if (!m || n < 1 || n >= m.o.length) return false; boVet();
    const a = m.o.slice(0, n), b = m.o.slice(n), i = ngoai.indexOf(m), cu = m.g, [mx, mz] = cu.userData.lech;
    const [A, B] = [a, b].map((o) => { const x = gan({ g: cung(o), o, cho: m.cho }), [ux, uz] = x.g.userData.lech; x.g.quaternion.copy(cu.quaternion); x.g.position.copy(V(ux - mx, 0, uz - mz).applyQuaternion(cu.quaternion).add(cu.position)); khung.add(x.g); return x; });
    khung.remove(cu); ngoai[i] = A; veHop(B); xep(); xemMo(520); khiDoi(); return true;
  }
  /** Đóng nắp. Món đã lấy vẫn nằm cạnh hộp chờ đưa vào khay. */
  function dong(xong) { tt = ngoai.length ? 'xong' : 'dong'; boVet(); quayNap(0, 420, xong); if (!ngoai.length) { dichHop(V(), 420); moSan(0, 300); xemHop(560); } else xemMo(420); khiDoi(); }

  // ── chạm: bấm miệng hộp để lấy, bấm món bên ngoài để bỏ lại ─────────────────
  const ray = new THREE.Raycaster(), tro = new THREE.Vector2(); let xuong = null;
  const trung = (e) => { const r = canvas.getBoundingClientRect(); tro.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(tro, camera); return ray.intersectObjects([hop, ...ngoai.map((m) => m.g)], true)[0]?.object || null; };
  const down = (e) => { xuong = e.isPrimary === false ? null : [e.clientX, e.clientY]; };
  const up = (e) => {
    const x = xuong; xuong = null; if (!x || Math.hypot(e.clientX - x[0], e.clientY - x[1]) > 7 || tt !== 'mo') return;
    const h = trung(e); if (!h) return; const m = h.userData.mon; if (m && ngoai.includes(m)) { if (!m.dangBay) boLai(m); } else lay();
  };
  const move = (e) => { if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = tt === 'mo' && trung(e) ? 'pointer' : ''; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointermove', move);

  function tick(dt) {
    for (const x of tw.slice()) { if (!tw.includes(x)) continue; x.t += dt; const t = Math.min(1, x.t / x.ms); x.f(t); if (t >= 1) { const i = tw.indexOf(x); if (i >= 0) tw.splice(i, 1); x.xong?.(); } }
  }
  function huy() { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointermove', move); canvas.style.cursor = ''; mau.forEach((m) => don(m.g)); don(khung); }
  return {
    hop, tick, xem, xemHop, mo, lay, boLai, cat, veCat, nhinCat, dong, huy, viCat, thoiCat: () => { boVet(); xemMo(420); }, coLai: () => { const quay = ctrl.autoRotate; nhin?.(300); ctrl.autoRotate = quay && tt === 'dong'; },
    get tt() { return tt; }, get dangQuay() { return tw.some((x) => x.khoa === 'quay'); }, get daLay() { return ngoai.map((m) => m.o); }, get trong() { return trong.map((m) => m.o); }, get ban() { return tw.length > 0; },
    /** Tâm miệng hộp và món lấy ra sau cùng trên màn hình (điểm ảnh), để thử chạm. */
    diem: () => [V(0, st.h / 2, 0).applyMatrix4(hop.matrixWorld), ngoai.at(-1)?.g.getWorldPosition(V())].map((p) => { if (!p) return null; const r = canvas.getBoundingClientRect(); p.project(camera); return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height]; }),
    /** Bỏ các món đã vào khay khỏi cảnh. */
    boDaLay: (ds) => { for (const o of ds) { const i = ngoai.findIndex((m) => m.o === o); if (i >= 0) { khung.remove(ngoai[i].g); ngoai.splice(i, 1); } } xep(); khiDoi(); },
  };
}
