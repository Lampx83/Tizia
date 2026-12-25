// Bàn ra lẻ 3D: mở nắp hộp, lấy vỉ (gói, ống, lọ) ra, cầm lên xem hai mặt, cắt viên, đóng bao bì có nhãn, cất phần còn lại.
// Hộp đã mở được nhớ trong phiên (HOP_MO): số còn lại đúng tới từng viên, có ngày mở.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { quyCach, giaLe, baoDung } from './quy-cach.js?v=ph1228';
import { BAO, joinTen, tenNhan, veNhanBao } from './nhan-hop.js?v=ph1228';
import { dungMon, dungHop, dungBao, dungKeo, duongCat, coOng, coVi, coGoi, don, CO_BAO } from './mon-ra-le.js?v=ph1228';

/** drugId → { con: [[ô còn lại]…], ngay } */
export const HOP_MO = new Map();
const homNay = () => { const t = new Date(); return [t.getDate(), t.getMonth() + 1].map((x) => String(x).padStart(2, '0')).join('/') + '/' + t.getFullYear(); };
const demVien = (d, con) => con.reduce((a, o) => a + (quyCach(d).loai === 'vi' ? o.length : 1), 0);
function moiHop(d) { const q = quyCach(d); return Array.from({ length: q.soTam }, () => (q.loai === 'vi' ? Array.from({ length: q.moiTam }, (_, i) => i) : [0])); }
/** Trả một món từ khay về hộp đã mở. */
export function traVeHop(d, o) { const s = HOP_MO.get(d.id); if (!s) return; ghepLai(d, s, o); }
function ghepLai(d, s, o) {
  // mảnh cắt ra từ vỉ nào thì về đúng vỉ đó (hai mảnh không trùng ô, cộng lại không quá một vỉ)
  if (quyCach(d).loai === 'vi' && o.length < quyCach(d).moiTam) { const k = s.con.find((x) => x.length + o.length <= quyCach(d).moiTam && !x.some((i) => o.includes(i))); if (k) { k.push(...o); k.sort((a, b) => a - b); return; } }
  s.con.push(o.slice());
}
export function tomTatHop(d) { const s = HOP_MO.get(d.id); if (!s) return null; const q = quyCach(d); return { ngay: s.ngay, con: demVien(d, s.con), tu: q.loai === 'vi' ? 'viên' : q.tu, dayDu: demVien(d, s.con) === demVien(d, moiHop(d)) }; }

const CSS = `
.rl{position:fixed;inset:0;z-index:9000;background:#e8edf0;color:#17212c;font-family:Inter,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.rl canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;border-radius:0}
.rl-ten{position:absolute;left:max(18px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));right:76px;pointer-events:none}
.rl-ten b{display:block;font-size:20px;font-weight:800;line-height:1.2}.rl-ten span{font-size:14px;color:#4c5b6b}
.ghi .rl-ten{display:none}
.rl-x{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:46px;height:46px;border-radius:50%;border:0;background:#fff;color:#17212c;font-size:20px;cursor:pointer;box-shadow:0 1px 6px #0b1f3322}
.rl-nut{position:absolute;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;padding:0 14px;pointer-events:none}
.rl button.n{pointer-events:auto;min-height:46px;padding:0 20px;border-radius:12px;border:1px solid #c9d3db;background:#fff;color:#17212c;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
.rl button.n.ch{background:#0b7a70;border-color:#0b7a70;color:#fff}.rl button.n:disabled{opacity:.45;cursor:default}
.rl button:focus-visible,.rl input:focus-visible,.rl textarea:focus-visible{outline:3px solid #0b7a7099;outline-offset:2px}
.rl-so{pointer-events:auto;display:flex;align-items:center;background:#fff;border:1px solid #c9d3db;border-radius:12px;overflow:hidden}
.rl-so button{width:46px;height:46px;border:0;background:none;color:#17212c;font-size:22px;cursor:pointer}.rl-so b{min-width:76px;text-align:center;font-size:16px}
.rl-bao{position:absolute;right:0;top:0;bottom:0;width:min(400px,44%);background:#fff;padding:70px 22px 20px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;overflow:auto;touch-action:pan-y;box-shadow:-8px 0 30px #0b1f331a}
.rl-bao label{font-size:13px;font-weight:700;color:#3d4b5a;display:block}
.rl-bao input,.rl-bao textarea{width:100%;box-sizing:border-box;margin-top:4px;padding:9px 11px;border:1px solid #c0cbd4;border-radius:9px;background:#fff;color:#17212c;font:500 16px Inter,system-ui,sans-serif;resize:none;user-select:text;-webkit-user-select:text}
.rl-doi{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rl-cuoi{display:flex;gap:10px;margin-top:auto;padding-top:6px}.rl-cuoi .ch{flex:1}
.rl-tb{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(16px,env(safe-area-inset-bottom)) + 62px);max-width:min(560px,90vw);width:max-content;background:#17212c;color:#fff;border-radius:10px;padding:10px 16px;font-size:14px;line-height:1.4;text-align:center;opacity:0;transition:opacity .2s;pointer-events:none}.rl-tb.h{opacity:1}
@media (max-width:700px),(max-aspect-ratio:1/1){.rl-bao{top:auto;left:0;width:100%;height:60%;padding:16px 16px max(14px,env(safe-area-inset-bottom));border-radius:18px 18px 0 0}.rl-ten b{font-size:17px}.rl button.n{padding:0 14px}}
@media (max-height:640px) and (min-aspect-ratio:1/1){.rl-bao{padding:14px 20px;gap:7px}.rl-bao input,.rl-bao textarea{padding:7px 10px}.rl-x{z-index:2}.rl-bao .rl-dau{padding-right:56px}}
`;
let _env = null;

/**
 * @param {{drug, meta, lo:{lot,exp}, style:{w,h,d}, renderer, canvas, nhathuoc, khayDu:()=>number,
 *   vaoKhay:(mon:{unitKind:string, soVien:number, o:number[], build:()=>THREE.Object3D})=>boolean,
 *   vaoBao:(x:{packageType:string, formType:string, label:object, qty:number, soVien:number, mon:number[][]})=>boolean,
 *   log:(ten:string, dl:object)=>void, dong:()=>void}} o
 */
export function moBanRaLe({ drug: d, meta, lo, style: st, renderer, canvas, nhathuoc, vaoKhay, vaoBao, log, dong }) {
  if (!document.getElementById('rl-css')) { const s = document.createElement('style'); s.id = 'rl-css'; s.textContent = CSS; document.head.appendChild(s); }
  const q = quyCach(d), vi = q.loai === 'vi', tu = q.tu, S = HOP_MO.get(d.id) || { con: moiHop(d), ngay: null };
  const goc = document.createElement('div'); goc.className = 'rl'; goc.setAttribute('role', 'dialog'); goc.setAttribute('aria-label', `Ra lẻ ${d.brand}`);
  goc.innerHTML = '<div class="rl-ten"><b></b><span></span></div><div class="rl-nut"></div><div class="rl-tb" role="status"></div><button class="rl-x" type="button" aria-label="Đóng">✕</button>';
  goc.prepend(canvas); document.body.appendChild(goc);
  const $ = (s) => goc.querySelector(s), nut = $('.rl-nut'), tb = $('.rl-tb'); $('.rl-ten b').textContent = joinTen(d);
  let htb = 0; const bao = (t, ms = 3600) => { tb.textContent = t; tb.classList.add('h'); clearTimeout(htb); htb = setTimeout(() => tb.classList.remove('h'), ms); };

  // ── cảnh ───────────────────────────────────────────────────────────────────
  const cu = { bong: renderer.shadowMap.enabled, tm: renderer.toneMapping }; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe8edf0);
  if (!_env) { const p = new THREE.PMREMGenerator(renderer); _env = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); } scene.environment = _env;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.02, 6), nang = new THREE.DirectionalLight(0xffffff, 1.6); nang.position.set(0.16, 0.8, 0.7); nang.castShadow = true; nang.shadow.mapSize.set(1024, 1024); Object.assign(nang.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.1, far: 2 }); nang.shadow.bias = -0.0004; nang.shadow.normalBias = 0.001; nang.shadow.radius = 5; scene.add(nang);
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0xd3dce1, roughness: 0.9, envMapIntensity: 0.42 })); ban.rotation.x = -Math.PI / 2; ban.receiveShadow = true; scene.add(ban);
  const tham = (() => { const c = document.createElement('canvas'); c.width = 768; c.height = 560; const x = c.getContext('2d'); x.fillStyle = '#5c8f88'; x.fillRect(0, 0, 768, 560); x.strokeStyle = '#ffffff30'; x.lineWidth = 1.5; for (let i = 32; i < 768; i += 32) { x.beginPath(); x.moveTo(i, 16); x.lineTo(i, 544); x.stroke(); } for (let i = 24; i < 560; i += 32) { x.beginPath(); x.moveTo(16, i); x.lineTo(752, i); x.stroke(); } x.strokeStyle = '#ffffff70'; x.lineWidth = 3; x.strokeRect(16, 16, 736, 528); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.BoxGeometry(1, 0.002, 1), [0, 0, 1, 0, 0, 0].map((k) => new THREE.MeshStandardMaterial(k ? { map: t, roughness: 0.9, envMapIntensity: 0.42 } : { color: 0x4d7d76 }))); })();
  tham.position.y = 0.001; tham.receiveShadow = true; scene.add(tham);
  const hop = dungHop(d, lo, st); scene.add(hop);
  // tem ngày mở trên hộp đã ra lẻ
  let tem = null;
  function dinhTem() { don(tem); tem = null; if (!S.ngay) return; const c = document.createElement('canvas'); c.width = 420; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#fff6c9'; x.fillRect(0, 0, 420, 150); x.strokeStyle = '#b88a16'; x.lineWidth = 6; x.strokeRect(3, 3, 414, 144); x.fillStyle = '#4a3405'; x.textAlign = 'center'; x.font = '800 40px Inter,Arial'; x.fillText(`Mở hộp ${S.ngay}`, 210, 60, 390); x.font = '700 38px Inter,Arial'; x.fillText(`Còn ${demVien(d, S.con)} ${vi ? 'viên' : tu}`, 210, 116, 390); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const w = st.w * 0.62; tem = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * 150) / 420), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); tem.position.set(st.w * 0.15, -st.h * 0.27, st.d / 2 + 0.0008); tem.userData.hop = true; hop.add(tem); }

  // các món còn trong hộp: chỉ thấy phần đầu nên dựng đơn giản
  const ruot = new THREE.Group(); hop.add(ruot);
  const matLoai = { vi: new THREE.MeshStandardMaterial({ color: 0xb4bdc6, metalness: 0.15, roughness: 0.42, envMapIntensity: 0.5 }), giay: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.42 }) };
  const cho = (i) => { // vị trí món thứ i trong hộp
    if (vi || q.loai === 'goi') { const n = q.soTam, b = Math.min((st.d * 0.8) / n, 0.007); return new THREE.Vector3(0, 0, (i - (n - 1) / 2) * b - st.d * 0.04); }
    if (q.soTam === 1) return new THREE.Vector3(0, -st.h * 0.05, 0); const { nx, nz } = coOng(d, st, q.soTam), a = (st.w * 0.92) / nx, b = (st.d * 0.88) / nz; return new THREE.Vector3((i % nx - (nx - 1) / 2) * a, -st.h * 0.05, (Math.floor(i / nx) - (nz - 1) / 2) * b);
  };
  const qDung = new THREE.Quaternion(), qVi = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))), qGoi = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const huong = vi ? qVi : q.loai === 'goi' ? qGoi : qDung;
  function veRuot() {
    [...ruot.children].forEach((x) => { if (x.userData.rieng) don(x); else { ruot.remove(x); x.geometry.dispose(); } });
    const to = new THREE.Mesh(new THREE.PlaneGeometry(st.w * 0.8, st.h * 0.9), matLoai.giay); to.position.set(0, -st.h * 0.01, -st.d * 0.46); ruot.add(to);
    S.con.forEach((o, i) => {
      if (vi) { const { C, L, B } = coVi(d, st), a = L / C, nc = new Set(o.map((k) => Math.floor(k / coVi(d, st).R))).size, m = new THREE.Mesh(new THREE.BoxGeometry(B, nc * a, Math.min(0.004, (st.d * 0.7) / q.soTam)), matLoai.vi); m.position.copy(cho(i)); m.position.y = -st.h / 2 + 0.002 + (nc * a) / 2 + (st.h * 0.94 - L) * 0.6; ruot.add(m); }
      else { const m = dungMon(d, lo, st, { meta }); m.userData.rieng = true; m.quaternion.copy(huong); m.position.copy(cho(i)); if (q.loai === 'goi') m.position.y = -st.h / 2 + 0.002 + coGoi(d, st).h / 2; ruot.add(m); }
    });
    ruot.traverse((x) => { x.userData.hop = true; });
  }
  veRuot(); dinhTem();

  // ── bố cục theo khung hình ─────────────────────────────────────────────────
  const loai = ['white', 'yellow', 'pink', 'zip'], NH = nhathuoc, trong = (k) => veNhanBao(k, null, NH, CO_BAO.w / CO_BAO.h, 2), khay = [];
  for (const k of loai) { const b = dungBao(k, trong(k), { mo: true }); b.userData.k = k; b.traverse((x) => { x.userData.baoRef = b; }); scene.add(b); khay.push(b); }
  let doc = false, B = null; const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  function boCuc() {
    const W = goc.clientWidth, H = goc.clientHeight, a = W / H; doc = a < 1; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false); cam.aspect = a;
    const mw = 0.27, mh = 0.19;
    B = doc ? { hop: V(-0.05, st.h / 2 + 0.001, -0.095), goc: 0.22, tham: V(0, 0, 0.055), mw: 0.25, mh: 0.17, bao: (i) => [V(-0.072 + i * 0.048, 0.012 + i * 0.004, 0.232), E(-1.45, 0, 0)] }
      : { hop: V(-0.235, st.h / 2 + 0.001, -0.02), goc: 0.3, tham: V(-0.005, 0, 0.035), mw, mh, bao: (i) => [V(0.205 + (i % 4) * 0.066, 0.07, -0.03 + i * 0.012), E(-0.36, -0.28, 0)] };
    tham.scale.set(B.mw, 1, B.mh); tham.position.set(B.tham.x, 0.001, B.tham.z); hop.position.copy(B.hop); hop.rotation.y = B.goc;
    khay.forEach((b, i) => { if (b !== chon) { const [p, r] = B.bao(i); b.position.copy(p); b.quaternion.copy(r); } b.userData.nha = B.bao(i); });
    // lùi máy ảnh đến khi mọi vật nằm trọn trong khung, chừa chỗ cho tên ở trên và nút ở dưới
    const nh = doc ? V(0, 0.02, 0.03) : V(0.045, 0.045, 0.01), huongNhin = (doc ? V(0, 1.5, 1) : V(0, 0.82, 1)).normalize(), diem = [];
    for (const x of [-1, 1]) for (const y of [0, st.h + st.d * 1.3]) diem.push(B.hop.clone().setY(y).add(V(x * st.w * 0.7, 0, 0)));
    for (const x of [-1, 1]) for (const z of [-1, 1]) diem.push(V(B.tham.x + (x * B.mw) / 2, 0, B.tham.z + (z * B.mh) / 2)); for (const i of [0, 3]) for (const y of [0, 0.15]) for (const x of [-0.05, 0.05]) diem.push(V(B.bao(i)[0].x + x, doc ? 0 : y, B.bao(i)[0].z + (doc ? (y ? 0.075 : -0.075) : 0)));
    const tren = 1 - (2 * (doc ? 84 : 78)) / H, duoi = -1 + (2 * 78) / H; let r = 0.3; for (; r < 2.4; r += 0.02) { cam.position.copy(nh).addScaledVector(huongNhin, r); cam.lookAt(nh); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (diem.every((p) => { const n = p.clone().project(cam); return Math.abs(n.x) < 0.97 && n.y < tren && n.y > duoi; })) break; }
    B.r = r; mon.forEach((m, i) => { if (m !== cam1) datCho(m, i, 0); }); if (cam1) cam1.g.position.copy(viTriCam()); if (chon) { const [p, r2] = choBao(); chon.position.copy(p); chon.quaternion.copy(r2); }
  }

  // ── chuyển động ────────────────────────────────────────────────────────────
  const tw = []; const em = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function di(g, p, r, ms = 520, { vong = 0, xong, ty } = {}) { for (let i = tw.length - 1; i >= 0; i--) if (tw[i].g === g) tw.splice(i, 1); const x = { g, p0: g.position.clone(), p1: p.clone(), r0: g.quaternion.clone(), r1: (r || g.quaternion).clone(), s0: g.scale.x, s1: ty ?? g.scale.x, t: 0, ms, vong, xong }; if (!ms) { ket(x); return; } tw.push(x); }
  function ket(x) { x.g.position.copy(x.p1); x.g.quaternion.copy(x.r1); x.g.scale.setScalar(x.s1); x.xong?.(); }
  function chay(ms, f, xong) { tw.push({ t: 0, ms, f, xong }); }

  // ── món trên bàn ───────────────────────────────────────────────────────────
  const mon = []; let cam1 = null, cat = 0, chon = null, tt = S.ngay ? 'mo' : 'dong', ban1 = false, keo = null;
  const chan = new THREE.Vector3();
  function choDat(m, i) {
    const g = m.g, n = g.userData.dung, w = n ? g.userData.w : g.userData.w, h = n ? g.userData.h : g.userData.h, cot = Math.max(1, Math.floor((B.mw - 0.012) / (w + 0.008))), hang = Math.max(1, Math.floor((B.mh - 0.01) / (h + 0.008))), k = i % (cot * hang), lop = Math.floor(i / (cot * hang));
    const dc = Math.min(mon.length, cot), dh = Math.min(hang, Math.ceil(mon.length / cot)); return [V(B.tham.x + ((k % cot) - (dc - 1) / 2) * (w + 0.008), 0.0026 + (n ? g.userData.day / 2 : 0) + lop * (g.userData.day + 0.0012), B.tham.z + (Math.floor(k / cot) - (dh - 1) / 2) * (h + 0.008)), n ? E(-Math.PI / 2, 0, 0) : E(0, 0, 0)];
  }
  function datCho(m, i, ms = 420) { const [p, r] = choDat(m, i); m.lat = false; bong(m.g, true); di(m.g, p, r, ms, { vong: 0.02, ty: 1 }); }
  const xep = () => mon.forEach((m, i) => { if (m !== cam1) datCho(m, i); });
  function them(o) { const g = dungMon(d, lo, st, { o: vi ? o : null, meta }), m = { g, o }; g.traverse((x) => { x.userData.mon = m; }); scene.add(g); mon.push(m); return m; }
  function boRa(m) { const i = mon.indexOf(m); if (i >= 0) mon.splice(i, 1); if (cam1 === m) cam1 = null; }
  const truocMat = (ndcX, ndcY, cao, ty = 0.62) => { const r = cao / (2 * Math.tan((cam.fov * Math.PI) / 360) * ty), v = V(ndcX, ndcY, 0.5).unproject(cam).sub(cam.position).normalize(), n = cam.getWorldDirection(chan.clone()); return cam.position.clone().addScaledVector(v, r / v.dot(n)); };
  function viTriCam() { const u = cam1.g.userData, rong = u.w, cao = u.h; return truocMat(0, 0.06, Math.max(cao, (rong / cam.aspect) * 1.06), doc ? 0.86 : 0.56); }
  const bong = (g, co) => g.traverse((x) => { if (x.isMesh && !x.material.transparent) x.castShadow = co; });
  const huongCam = (m) => { const r = cam.quaternion.clone(); if (!m.g.userData.dung) r.multiply(qGoi); if (m.xoay) r.multiply(m.xoay); if (m.lat) r.multiply(E(vi ? Math.PI : 0, m.g.userData.dung ? Math.PI : 0, !vi && !m.g.userData.dung ? Math.PI : 0)); return r; };
  function camLen(m) { if (cam1 && cam1 !== m) datCho(cam1, mon.indexOf(cam1)); cam1 = m; bong(m.g, false); m.lat = false; m.xoay = null; cat = 0; di(m.g, viTriCam(), huongCam(m), 460); veNut(); }
  function datXuong() { if (!cam1) return; const m = cam1; cam1 = null; cat = 0; toSang(); datCho(m, mon.indexOf(m)); veNut(); }

  function moNap() { if (ban1) return; ban1 = true; chay(720, (t) => hop.userData.mo(em(t)), () => { ban1 = false; tt = 'mo'; veNut(); }); log('open_box_unit', { drugId: d.id, unit: tu }); }
  function dongNap(xong) { chay(560, (t) => hop.userData.mo(1 - em(t)), () => { tt = 'dong'; xong?.(); }); }
  function lay() {
    if (ban1 || !S.con.length) return; if (mon.length >= 12) return bao('Bàn đã đầy. Đóng gói hoặc cất bớt trước khi lấy thêm.');
    let i = S.con.length - 1; S.con.forEach((o, k) => { if (o.length < S.con[i].length) i = k; });   // dùng vỉ đã cắt dở trước
    const p = cho(i), o = S.con.splice(i, 1)[0]; if (!S.ngay) { S.ngay = homNay(); HOP_MO.set(d.id, S); }
    veRuot(); dinhTem(); const m = them(o), g = m.g; hop.updateMatrixWorld(); g.position.copy(hop.localToWorld(p.clone())); g.quaternion.copy(hop.quaternion).multiply(huong); ban1 = true;
    di(g, g.position.clone().add(V(0, st.h * 1.02, 0)), g.quaternion.clone(), 420, { xong: () => { ban1 = false; xep(); veNut(); } }); veNut();
  }
  function cat1(m, xong) { boRa(m); ban1 = true; const p = hop.position.clone().add(V(0, st.h * 1.05, 0)); di(m.g, p, hop.quaternion.clone().multiply(huong), 460, { ty: 1, vong: 0.03, xong: () => di(m.g, hop.position.clone(), m.g.quaternion.clone(), 300, { xong: () => { don(m.g); ghepLai(d, S, m.o); if (demVien(d, S.con) === demVien(d, moiHop(d))) { S.ngay = null; HOP_MO.delete(d.id); } veRuot(); dinhTem(); ban1 = false; xep(); veNut(); xong?.(); } }) }); veNut(); }

  // cắt viên: phần viền sáng là phần sẽ lấy
  let vet = null; function toSang() { don(vet); vet = null; if (!cam1 || !cat) return; const ps = duongCat(cam1.g, cat), g = new THREE.Group(); for (let i = 1; i < ps.length; i++) { const [a, b] = [ps[i - 1], ps[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.004)); for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(l / n * 0.6, 0.0006, 0.0011), new THREE.MeshBasicMaterial({ color: 0xc8202b })); m.position.set(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, 0.0014, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(m); } } cam1.g.add(g); vet = g; }
  function datCat(n) { const t = cam1.o.length; cat = Math.max(1, Math.min(t - 1, n)); toSang(); veNut(); }
  function cat2() {
    const m = cam1, n = cat, ps = duongCat(m.g, n); ban1 = true; veNut(); keo = keo || dungKeo(); const g = m.g; g.add(keo); keo.visible = true; const doan = []; let tong = 0; for (let i = 1; i < ps.length; i++) { const l = Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]); doan.push([ps[i - 1], ps[i], tong, l]); tong += l; }
    chay(1300, (t) => { const s = t * tong, x = doan.find((k) => s <= k[2] + k[3] + 1e-9) || doan[doan.length - 1], k = x[3] ? (s - x[2]) / x[3] : 0, r = -Math.atan2(x[1][1] - x[0][1], x[1][0] - x[0][0]); keo.rotation.set(0, r, 0); keo.position.set(x[0][0] + (x[1][0] - x[0][0]) * k, g.userData.day + 0.002, x[0][1] + (x[1][1] - x[0][1]) * k).add(V(-0.03, 0, 0).applyAxisAngle(V(0, 1, 0), r)); keo.userData.ha(0.05 + 0.3 * Math.abs(Math.sin(t * Math.PI * 4))); }, () => {
      g.remove(keo); don(vet); vet = null; const a = m.o.slice(0, n), b = m.o.slice(n), i = mon.indexOf(m), vt = g.position.clone(), r = g.quaternion.clone(), [mx, mz] = g.userData.lech; mon.splice(i, 1); don(g); cam1 = null; cat = 0;
      const A = them(a), C = them(b); for (const x of [A, C]) { const [ux, uz] = x.g.userData.lech; x.g.quaternion.copy(r); x.g.position.copy(V(ux - mx, 0, uz - mz).applyQuaternion(r).add(vt)); }
      bao(`Đã cắt ${n} viên. Phần còn lại giữ số lô, hạn dùng và được cất vào hộp.`); setTimeout(() => cat1(C), 350);
    });
  }

  // ── bao bì ─────────────────────────────────────────────────────────────────
  const choBao = () => { const p = doc ? truocMat(0, 0.6, CO_BAO.h, 0.36) : truocMat(-0.42, 0, CO_BAO.h, 0.8); return [p, cam.quaternion.clone()]; };
  const phongCho = () => Math.min(0.011, 0.002 + mon.reduce((a, m) => a + m.g.userData.day, 0) * 0.45), dongMon = () => mon.map((m) => m.o), soVien = () => mon.reduce((a, m) => a + (vi ? m.o.length : 1), 0), chan1 = (m) => vi && m.o.length === q.moiTam;
  const cauSL = () => { const n = mon.filter(chan1).length, l = mon.filter((m) => !chan1(m)).reduce((a, m) => a + m.o.length, 0); return vi ? [n && `${n} vỉ × ${q.moiTam} viên`, l && `${l} viên`].filter(Boolean).join(' + ') : `${mon.length} ${tu}`; };
  function chonBao(b) {
    if (ban1 || chon) return; if (cam1) datXuong(); if (!mon.length) return bao(tt === 'dong' ? 'Mở nắp hộp và lấy thuốc ra trước.' : `Lấy ${tu} ra bàn trước, rồi chọn bao bì.`);
    const k = b.userData.k, dung = baoDung(d); if (k !== 'zip' && k !== dung) return bao(dung === 'pink' ? 'Đây là thuốc phải kiểm soát đặc biệt, cần bao xanh.' : dung === 'yellow' ? 'Đây là thuốc dùng ngoài, cần bao vàng để không nhầm với thuốc uống.' : k === 'yellow' ? 'Bao vàng dành cho thuốc dùng ngoài. Thuốc này dùng bao trắng.' : 'Bao xanh dành cho thuốc phải kiểm soát đặc biệt. Thuốc này dùng bao trắng.', 4600);
    chon = b; ban1 = true; bong(b, false); goc.classList.add('ghi'); tb.classList.remove('h'); veNut(); log('pack_retail', { drugId: d.id, packageType: k, formType: vi && !mon.every(chan1) ? 'vien' : q.loai, qty: vi && !mon.every(chan1) ? soVien() : mon.length });
    const [p, r] = choBao(); di(b, p, r, 520, { xong: () => { const len = V(0, 1, 0).applyQuaternion(r), ds = mon.slice(); b.userData.phong(phongCho()); let con = ds.length; ds.forEach((m, i) => setTimeout(() => di(m.g, p.clone().addScaledVector(len, 0.15), r.clone().multiply(m.g.userData.dung ? qDung : vi ? qVi : qGoi), 380, { ty: 0.86, xong: () => di(m.g, p.clone(), m.g.quaternion.clone(), 260, { xong: () => { m.g.visible = false; if (!--con) { ban1 = false; if (b.userData.nap) chay(320, (t) => b.userData.nap(1 - t)); bieuMau(k); } } }) }), i * 130)); } });
  }
  let form = null;
  function bieuMau(k) {
    const f = document.createElement('form'); form = f; f.className = 'rl-bao'; const ngoai = k === 'yellow';
    f.innerHTML = `<label class="rl-dau">Tên thuốc, nồng độ/hàm lượng<input name="ten"></label><label>Cách dùng, liều dùng<textarea name="lieu" rows="2" placeholder="${ngoai ? 'Ví dụ: bôi lớp mỏng, 2 lần/ngày' : 'Ví dụ: uống 1 viên, 2 lần/ngày, sau ăn'}"></textarea></label><label>Hạn dùng<input name="han"></label><label>Lưu ý<input name="luuY"></label><div class="rl-cuoi"><button type="button" class="n">Bỏ ra</button><button class="n ch">Đưa vào khay</button></div>`;
    const v = f.elements; v.ten.value = tenNhan(d); v.han.value = lo.exp; v.luuY.value = ngoai ? 'Không được uống.' : ''; goc.appendChild(f); $('.rl-x').style.zIndex = 2;
    const nd = () => ({ ten: v.ten.value, dang: d.form, sl: cauSL(), lieu: v.lieu.value, han: v.han.value, luuY: v.luuY.value }); let h = 0;
    const ve = () => { const t = chon.userData.tx; veNhanBao(k, nd(), NH, CO_BAO.w / CO_BAO.h, 3, t.image); if (chon.userData.nhan) chon.userData.nhan.visible = true; t.dispose(); t.needsUpdate = true; }; ve(); f.addEventListener('input', () => { clearTimeout(h); h = setTimeout(ve, 160); });
    f.querySelector('[type=button]').onclick = () => { f.remove(); form = null; huyBao(); };
    f.onsubmit = (e) => {
      e.preventDefault(); if (!v.ten.value.trim()) return v.ten.focus(); if (!v.lieu.value.trim()) { bao('Ghi cách dùng, liều dùng trước khi giao thuốc.'); return v.lieu.focus(); } clearTimeout(h);
      const le = vi && !mon.every(chan1), formType = le ? 'vien' : q.loai, sl = le ? soVien() : mon.length, label = { drugId: d.id, packageType: k, formType, drugText: v.ten.value, form: d.form, dose: v.lieu.value, lot: lo.lot, exp: v.han.value, note: v.luuY.value, sl: cauSL(), issuedAt: Date.now() };
      const ok = vaoBao({ packageType: k, formType, label, qty: sl, soVien: soVien(), mon: dongMon() }); if (!ok) return bao('Khay bán hàng đã đầy.');
      log('retail_split', { drugId: d.id, unit: le ? 'viên' : tu, qty: sl }); log('pack_label', { ...label, qty: sl }); f.remove(); form = null; ban1 = true;
      di(chon, chon.position.clone().add(V(0, 0.45, 0)), chon.quaternion.clone(), 420, { xong: () => { mon.splice(0).forEach((m) => don(m.g)); ban1 = false; traBao(); bao('Đã đưa bao thuốc vào khay bán hàng.'); veNut(); } });
    };
    if (!matchMedia('(pointer: coarse)').matches) v.lieu.focus();
  }
  function traBao() { goc.classList.remove('ghi'); const b = chon, i = khay.indexOf(b); chon = null; const m = dungBao(b.userData.k, trong(b.userData.k), { mo: true }); m.userData.k = b.userData.k; m.traverse((x) => { x.userData.baoRef = m; }); don(b); khay[i] = m; const [p, r] = B.bao(i); m.position.copy(p); m.quaternion.copy(r); m.userData.nha = B.bao(i); scene.add(m); }
  function huyBao() { traBao(); mon.forEach((m) => { m.g.visible = true; }); xep(); veNut(); }
  function thang() {
    const ds = mon.slice(); let n = 0, sv = 0; for (const m of ds) { const le = vi && !chan1(m), o = m.o.slice(); if (!vaoKhay({ unitKind: le ? 'vien' : q.loai, soVien: vi ? o.length : 1, o, build: () => dungMon(d, lo, st, { o: vi ? o : null, meta }) })) break; n++; sv += vi ? o.length : 1; const g = m.g; boRa(m); di(g, g.position.clone().add(V(0, 0.4, 0)), g.quaternion.clone(), 380, { xong: () => don(g) }); }
    if (!n) return bao('Khay bán hàng đã đầy.'); const le = ds.slice(0, n).some((m) => vi && !chan1(m)); log('retail_split', { drugId: d.id, unit: le ? 'viên' : tu, qty: le ? sv : n }); bao(le ? 'Đã vào khay. Viên cắt lẻ cần bao bì ghi tên, hàm lượng, cách dùng và hạn dùng.' : `Đã đưa ${n} ${tu} vào khay.`); xep(); veNut();
  }

  // ── nút và chữ ─────────────────────────────────────────────────────────────
  function veNut() {
    const c = S.con.length, le = vi ? demVien(d, S.con) : 0; $('.rl-ten span').textContent = c ? `Hộp: ${c} ${tu}${vi ? `, ${le} viên` : ''}` : 'Hộp đã hết'; if (mon.length) $('.rl-ten span').textContent += `. Bàn: ${cauSL()}`; nut.textContent = '';
    if (chon) return; const them1 = (t, f, ch, tatNut) => { const b = document.createElement('button'); b.type = 'button'; b.className = `n${ch ? ' ch' : ''}`; b.textContent = t; b.disabled = !!tatNut; b.onclick = f; nut.appendChild(b); return b; };
    if (cam1 && cat) { const s = document.createElement('div'); s.className = 'rl-so'; s.innerHTML = '<button type="button" aria-label="Bớt một viên">−</button><b></b><button type="button" aria-label="Thêm một viên">+</button>'; s.children[1].textContent = `${cat} viên`; s.children[0].onclick = () => !ban1 && datCat(cat - 1); s.children[2].onclick = () => !ban1 && datCat(cat + 1); nut.appendChild(s); them1('Cắt', cat2, 1, ban1); them1('Thôi', () => { cat = 0; toSang(); veNut(); }, 0, ban1); return; }
    if (cam1) { them1('Lật mặt sau', () => { cam1.lat = !cam1.lat; cam1.xoay = null; di(cam1.g, viTriCam(), huongCam(cam1), 480); }); if (vi && cam1.o.length > 1) them1('Cắt viên', () => { cam1.lat = false; cam1.xoay = null; di(cam1.g, viTriCam(), huongCam(cam1), 300); datCat(Math.min(cam1.o.length - 1, Math.max(1, coVi(d, st).R))); }, 1); them1('Cất vào hộp', () => { const m = cam1; cam1 = null; cat1(m); }); them1('Đặt xuống', datXuong); return; }
    if (tt === 'dong') { them1('Mở nắp hộp', moNap, 1, ban1); return; }
    if (c) them1(mon.length ? `Lấy thêm ${tu}` : `Lấy ${tu}`, lay, !mon.length, ban1);
    if (mon.length) { const t = mon.reduce((a, m) => a + giaLe(d, vi ? m.o.length : 1), 0); them1(`Vào khay${t ? `: ${t.toLocaleString('vi')} đ` : ''}`, thang, 1, ban1); }
  }

  // ── chạm và xoay ───────────────────────────────────────────────────────────
  const ray = new THREE.Raycaster(), tro = new THREE.Vector2(); let xuong = null;
  const trung = (e, ds) => { const r = canvas.getBoundingClientRect(); tro.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(tro, cam); return ray.intersectObjects(ds, true); };
  const down = (e) => { xuong = { x: e.clientX, y: e.clientY, keo: false }; canvas.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (!xuong) { if (e.pointerType === 'mouse' && !ban1) canvas.style.cursor = trung(e, [hop, ...khay, ...mon.map((m) => m.g)]).length ? 'pointer' : 'default'; return; }
    const dx = e.clientX - xuong.x, dy = e.clientY - xuong.y; if (!xuong.keo && Math.hypot(dx, dy) < 7) return; xuong.keo = true;
    if (cam1 && !cat && !ban1) { const g = cam1.g, X = V(1, 0, 0).applyQuaternion(cam.quaternion), Y = V(0, 1, 0).applyQuaternion(cam.quaternion); g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, dx * 0.011)).premultiply(new THREE.Quaternion().setFromAxisAngle(X, dy * 0.011)); xuong.x = e.clientX; xuong.y = e.clientY; }
    else if (!cam1 && !chon) { hop.rotation.y += dx * 0.01; xuong.x = e.clientX; xuong.y = e.clientY; }
  };
  const up = (e) => {
    const x = xuong; xuong = null; if (!x || x.keo || ban1 || form) return;
    if (cam1) { const h = trung(e, [cam1.g])[0]; if (!h) return datXuong(); if (cat || (vi && h.instanceId !== undefined)) { const i = h.instanceId ?? -1; if (i >= 0 && cam1.o.length > 1) datCat(i + 1); } return; }
    const h = trung(e, [hop, ...khay, ...mon.map((m) => m.g)])[0]; if (!h) return; const u = h.object.userData; if (u.mon) camLen(u.mon); else if (u.baoRef) chonBao(u.baoRef); else if (tt === 'dong') moNap(); else lay();
  };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up);
  const phim = (e) => { if (e.key !== 'Escape') return; e.stopPropagation(); if (form) { form.remove(); form = null; huyBao(); } else if (cam1) datXuong(); else thoat(); };
  document.addEventListener('keydown', phim, true); const coDoi = () => boCuc(); window.addEventListener('resize', coDoi);

  // ── vòng vẽ ────────────────────────────────────────────────────────────────
  let chayNua = true, truoc = performance.now();
  function khungHinh(now) {
    if (!chayNua) return; const dt = Math.min(60, now - truoc); truoc = now;
    for (const x of tw.slice()) { x.t += dt; const t = Math.min(1, x.t / x.ms); if (x.f) x.f(t); else { const e = em(t); x.g.position.lerpVectors(x.p0, x.p1, e); if (x.vong) x.g.position.y += Math.sin(e * Math.PI) * x.vong; x.g.quaternion.slerpQuaternions(x.r0, x.r1, e); x.g.scale.setScalar(x.s0 + (x.s1 - x.s0) * e); } if (t >= 1) { const i = tw.indexOf(x); if (i >= 0) tw.splice(i, 1); if (x.f) x.xong?.(); else ket(x); } }
    renderer.render(scene, cam); requestAnimationFrame(khungHinh);
  }
  let daDong = false;
  function thoat() {
    if (daDong) return; daDong = true; for (const m of mon) ghepLai(d, S, m.o); if (S.ngay && demVien(d, S.con) === demVien(d, moiHop(d))) { S.ngay = null; HOP_MO.delete(d.id); }
    if (tt === 'mo') log('close_box_unit', { drugId: d.id, unit: tu }); chayNua = false; clearTimeout(htb); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); document.removeEventListener('keydown', phim, true); window.removeEventListener('resize', coDoi);
    canvas.style.cursor = ''; scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); renderer.shadowMap.enabled = cu.bong; renderer.toneMapping = cu.tm; renderer.renderLists?.dispose?.(); goc.remove(); dong?.();
  }
  $('.rl-x').onclick = thoat; boCuc(); if (tt === 'mo') hop.userData.mo(1); veNut(); requestAnimationFrame(khungHinh);
  const api = { thoat, moNap, lay, camLen: (i) => camLen(mon[i]), datCat, cat2, chonBao: (k) => chonBao(khay[loai.indexOf(k)]), get mon() { return mon; }, S, renderer }; if (typeof window !== 'undefined') window.__raLe = api; return api;
}
