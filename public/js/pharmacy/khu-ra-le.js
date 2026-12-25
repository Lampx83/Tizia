// Khu ra lẻ trên mặt quầy (theo mẫu của giảng viên 24/12): hộp kính ra lẻ và khay bốn loại bao bì.
// Chữ và nhãn in ở cả hai mặt, vì khách đứng một bên quầy còn dược sĩ đứng bên kia.
import * as THREE from 'three';
import { veNhanBao, BAO } from './nhan-hop.js?v=ph1228';

const vl = (mau, them = {}) => new THREE.MeshStandardMaterial({ color: mau, roughness: 0.6, envMapIntensity: 0.5, ...them });
const kinh = (o) => new THREE.MeshStandardMaterial({ color: 0xe4f1f4, transparent: true, opacity: 0.16, roughness: 0.05, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide, ...o });
const hopChuNhat = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
// Đèn phía khách (+Z) mạnh hơn phía dược sĩ, nên mặt quay ra khách phải sẫm bớt thì màu giấy và chữ mới đúng.
const haiMat = (o) => [[0xf2f2f2, 0.62], [0xffffff, 1]].map(([color, envMapIntensity]) => new THREE.MeshStandardMaterial({ color, envMapIntensity, ...o }));
const F = 'Inter, "Helvetica Neue", Arial, sans-serif';

/** Ảnh chữ đen nền trắng, tự co cỡ chữ cho vừa. */
function bienChu(dong, w, h, { co = 0.5, px = 1024, vien = '#c9ced4' } = {}) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.strokeStyle = vien; c.lineWidth = px * 0.006; c.strokeRect(0, 0, W, H);
  let s = H * co; do { c.font = `800 ${s}px ${F}`; s -= 1; } while (s > 8 && dong.some((t) => c.measureText(t).width > W * 0.92));
  c.fillStyle = '#11161c'; c.textAlign = 'center'; c.textBaseline = 'middle'; dong.forEach((t, i) => c.fillText(t, W / 2, H / 2 + (i - (dong.length - 1) / 2) * s * 1.22 + s * 0.04));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Khay đếm thuốc nông, bo góc, và gạt đếm; để trống. */
function khayDem(w, d) {
  const g = new THREE.Group(), nhua = vl(0xb9c8d6, { roughness: 0.32, metalness: 0.15 }), bo = (a, b, r) => { const s = new THREE.Shape(), x = a / 2, y = b / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const day = new THREE.ExtrudeGeometry(bo(w - 0.02, d - 0.02, 0.014), { depth: 0.003, bevelEnabled: false }); day.rotateX(-Math.PI / 2); g.add(new THREE.Mesh(day, nhua));
  // thành khay xoè nhẹ ra ngoài, mép gờ
  const N = 64, vong = (a, b, r) => bo(a, b, r).getSpacedPoints(N), v0 = vong(w - 0.02, d - 0.02, 0.014), v1 = vong(w - 0.004, d - 0.004, 0.018), v2 = vong(w + 0.008, d + 0.008, 0.02), pos = [], idx = [];
  [[v0, 0.002], [v1, 0.02], [v2, 0.021]].forEach(([v, y]) => v.forEach((p) => pos.push(p.x, y, -p.y))); const n = v0.length;
  for (let k = 0; k < 2; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(idx); t.computeVertexNormals(); g.add(new THREE.Mesh(t, vl(0xa9bac9, { roughness: 0.3, metalness: 0.15, side: THREE.DoubleSide })));
  // gạt đếm: lưỡi phẳng vát, cán dài
  const s = new THREE.Shape(); s.moveTo(-0.075, -0.005); s.lineTo(0.02, -0.0045); s.lineTo(0.034, -0.014); s.lineTo(0.07, -0.014); s.lineTo(0.07, 0.014); s.lineTo(0.034, 0.014); s.lineTo(0.02, 0.0045); s.lineTo(-0.075, 0.005); s.quadraticCurveTo(-0.082, 0, -0.075, -0.005);
  const gat = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 1 }), vl(0x8c9aa8, { roughness: 0.28, metalness: 0.45 })); gat.rotation.set(-Math.PI / 2, 0, 0.42); gat.position.set(w / 2 + 0.034, 0.003, 0.03); gat.rotation.z = 1.25; g.add(gat);
  g.position.x = -0.03; return g;
}

/** Hộp ra lẻ: khung viền xám dày, kính trong, bên trong chỉ có khay đếm và gạt đếm để trống. */
export function dungHopRaLe({ w = 0.42, h = 0.25, d = 0.32 } = {}) {
  const g = new THREE.Group(), khung = vl(0x7d8791, { roughness: 0.38, metalness: 0.35 }), e = 0.019, K = kinh(), X = w / 2 - e / 2, Z = d / 2 - e / 2;
  for (const x of [-X, X]) for (const z of [-Z, Z]) g.add(hopChuNhat(e, h, e, khung, x, h / 2, z));
  for (const y of [e / 2, h - e / 2]) { for (const z of [-Z, Z]) g.add(hopChuNhat(w - 2 * e, e, e, khung, 0, y, z)); for (const x of [-X, X]) g.add(hopChuNhat(e, e, d - 2 * e, khung, x, y, 0)); }
  g.add(hopChuNhat(w - 2 * e, 0.004, d - 2 * e, vl(0xdfe5e9, { roughness: 0.4 }), 0, 0.004, 0));
  const o = 0.003; for (const z of [-Z, Z]) g.add(hopChuNhat(w - 2 * e, h - 2 * e, o, K, 0, h / 2, z)); for (const x of [-X, X]) g.add(hopChuNhat(o, h - 2 * e, d - 2 * e, K, x, h / 2, 0)); g.add(hopChuNhat(w - 2 * e, o, d - 2 * e, K, 0, h - e / 2, 0));
  const kd = khayDem(0.24, 0.14); kd.position.set(-0.035, 0.007, 0.055); g.add(kd);
  // biển tên gập đôi đặt trên nóc
  const bw = 0.25, bh = 0.078, ng = 0.36, tx = bienChu(['HỘP RA LẺ'], bw, bh, { co: 0.56 }), mb = haiMat({ map: tx, roughness: 0.85, side: THREE.DoubleSide });
  for (const k of [0, 1]) { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mb[k]); m.position.y = -bh / 2; m.rotation.x = 0; p.add(m); p.position.y = h + bh * Math.cos(ng); const q = new THREE.Group(); q.rotation.y = k * Math.PI; p.rotation.x = -ng; q.add(p); g.add(q); }
  g.traverse((m) => { if (m.isMesh && !m.material.transparent) m.castShadow = true; }); g.userData.cao = h; return g;
}

/** Túi giấy đáy đứng: mặt trước, mặt sau in nhãn; hai hông xếp nếp; miệng gập lại. */
function tuiGiay(loai, nhathuoc, w, h, d, SS) {
  const g = new THREE.Group(), b = BAO[loai], cv = veNhanBao(loai, null, nhathuoc, w / h, SS), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; cv.khiCoLogo = () => { tx.needsUpdate = true; };
  const mat = haiMat({ map: tx, roughness: 0.92 }), giay = vl(b.hong, { roughness: 0.92, side: THREE.DoubleSide }), ng = Math.atan2(d / 2, h), hx = Math.hypot(h, d / 2);
  for (const k of [0, 1]) { const q = new THREE.Group(), x = new THREE.PlaneGeometry(w, hx, 10, 12), p = x.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2), v = p.getY(i) / (hx / 2); p.setZ(i, 0.004 * (1 - u * u) * (1 - v * v)); } x.computeVertexNormals(); const m = new THREE.Mesh(x, mat[k]); m.position.set(0, h / 2, d / 4 + 0.0004); m.rotation.x = -ng; q.rotation.y = k * Math.PI; q.add(m); g.add(q); }
  const X = w / 2, v = []; for (const s of [-1, 1]) { const a = [s * X, h, 0], t = [s * X, 0, d / 2], u = [s * X, 0, -d / 2], n = [s * (X - d * 0.22), h * 0.52, 0], q = [s * X * 0.985, 0, 0]; for (const tam of [[a, t, n], [a, n, u], [t, q, n], [q, u, n]]) for (const p of tam) v.push(...p); }
  const hong = new THREE.BufferGeometry(); hong.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); hong.computeVertexNormals(); g.add(new THREE.Mesh(hong, giay));
  g.add(hopChuNhat(w, 0.004, 0.004, giay, 0, h, 0)); return g;
}

/** Túi zip trong suốt, để trơn, thanh khoá màu xanh dương ở miệng túi. */
function tuiZip(w, h) {
  const g = new THREE.Group(), nil = new THREE.MeshStandardMaterial({ color: 0xc9dde8, transparent: true, opacity: 0.4, roughness: 0.08, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }), mep = new THREE.MeshStandardMaterial({ color: 0x7f99a8, transparent: true, opacity: 0.85, roughness: 0.3 });
  for (const s of [1, -1]) { const x = new THREE.PlaneGeometry(w, h, 22, 26), p = x.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / (w / 2), b = p.getY(i) / (h / 2), m = b > 0.72 ? 0 : (1 - a ** 4) * (1 - (Math.abs((b + 0.14) / 0.86)) ** 4); p.setZ(i, s * (0.0006 + 0.011 * Math.max(0, m) + 0.0012 * Math.sin(a * 7 + b * 5) * Math.max(0, m))); } x.computeVertexNormals(); const m = new THREE.Mesh(x, nil); m.position.y = h / 2; g.add(m); }
  for (const x of [-1, 1]) g.add(hopChuNhat(0.003, h, 0.0018, mep, x * (w / 2 - 0.001), h / 2, 0)); g.add(hopChuNhat(w, 0.0026, 0.0016, mep, 0, 0.0013, 0), hopChuNhat(w, 0.0018, 0.0014, mep, 0, h - 0.001, 0));
  const xanh = vl(0x1f7fc4, { roughness: 0.32 }); g.add(hopChuNhat(w, 0.0056, 0.0048, xanh, 0, h * 0.905, 0), hopChuNhat(w, 0.0022, 0.004, xanh, 0, h * 0.875, 0)); return g;
}

const THE = { white: ['BAO BÌ THUỐC THƯỜNG', '(MÀU TRẮNG)'], yellow: ['BAO BÌ THUỐC DÙNG NGOÀI', '(MÀU VÀNG)'], pink: ['BAO BÌ THUỐC KIỂM SOÁT', 'ĐẶC BIỆT (MÀU XANH)'], zip: ['BAO BÌ KÍN KHÍ', '(TÚI ZIP)'] };
/** Khay đế trắng bày bốn loại bao bì, mỗi loại một thẻ tên ở mặt trước khay. */
export function dungKhayBaoBi(nhathuoc, { SS = 3, w = 0.94, d = 0.17, h = 0.05 } = {}) {
  const g = new THREE.Group(), trang = vl(0xe9ebec, { roughness: 0.55 }); g.add(hopChuNhat(w, h, d, trang, 0, h / 2, 0), hopChuNhat(w + 0.012, 0.006, d + 0.012, vl(0xdfe3e6), 0, 0.003, 0));
  const B = 0.17, H = 0.205, buoc = w / 4;
  ['white', 'yellow', 'pink', 'zip'].forEach((loai, i) => {
    const o = new THREE.Group(), t = loai === 'zip' ? tuiZip(B, H) : tuiGiay(loai, nhathuoc, B, H, 0.062, SS); t.position.y = h + 0.001; o.add(t); o.position.x = (i - 1.5) * buoc;
    const tw = buoc * 0.9, th = h * 1.02, mt = haiMat({ map: bienChu(THE[loai], tw, th, { co: 0.4, px: 768 }), roughness: 0.85 });
    for (const k of [0, 1]) { const q = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(tw, th, 0.002), [trang, trang, trang, trang, mt[k], trang]); m.position.set(0, th / 2 + 0.001, d / 2 + 0.009); m.rotation.x = -0.12; q.rotation.y = k * Math.PI; q.add(m); o.add(q); }
    o.traverse((m) => { if (m.isMesh) m.userData = { packageClick: true, packageType: loai }; }); o.userData = { packageClick: true, packageType: loai }; g.add(o);
  });
  g.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; if (!m.material.transparent) m.castShadow = true; } }); return g;
}
