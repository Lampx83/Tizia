// Người cân cầm muỗng inox xúc bột từ thùng, đổ vào túi trên cân. Bấm một lần là xúc trọn một muỗng; giữ thì xúc tiếp.
import { THREE, V3, PI, sin, cos, min, max, kep } from './vat.js?v=4';
import { MUONG, CHU_KY, tocRac } from './quy-trinh.js?v=4';
import { voi, banTay } from '../nguoi/nguoi.js?v=3';

const N = (...a) => V3(...a).normalize();
// thế của muỗng: chỗ nắm G (toạ độ phòng), trục về phía mũi A, miệng muỗng quay lên U
const the = (G, A, U = [0, 1, 0]) => { const a = N(...A), u = V3(...U).addScaledVector(a, -V3(...U).dot(a)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(u, a), u, a)); return { G: V3(...G), q }; };
const CHO = the([-0.13, 1.35, -2.12], [-0.5, -0.24, -0.83]), CAM = the([-0.15, 1.345, -2.12], [-0.42, -0.78, -0.46]), VUC = the([-0.2, 1.275, -2.13], [-0.5, -0.32, -0.8]), NHAC = the([-0.17, 1.44, -2.07], [-0.4, 0.04, -0.92]), TREN = the([0.21, 1.475, -2.1], [0.42, 0.02, -0.9]), DO = the([0.23, 1.5, -2.12], [0.36, -0.78, -0.52]), RAC = the([0.23, 1.49, -2.12], [0.38, -0.36, -0.85]), LAY = the([0.24, 1.45, -2.14], [0.3, -0.84, -0.45]);
const KHUNG = [[0, CHO], [0.13, CAM], [0.25, VUC], [0.38, NHAC], [0.58, TREN], [0.68, DO], [0.82, DO], [1, CHO]];
/** cong(kg): cộng (hoặc bớt) khối lượng vào túi, trả khối lượng đang có. */
export function taoTayXuc(n, phong, H, cong) {
  const G = CHO.G.clone(), q = CHO.q.clone(), g2 = V3(), q2 = new THREE.Quaternion(), A = V3(), U = V3(), F = V3(), L = V3(), co = V3(), T = V3(), hat = H.roi.geometry.attributes.position, doi = Array.from({ length: hat.count }, (_, i) => ({ t: -1, x: 0, y: 0, z: 0, a: sin(i * 12.9) * 0.018, b: cos(i * 7.7) * 0.018 })); let tt = 'cho', giu = false, p = 0, day = 0, muc = 1, soM = 0, tg = 0, kg = 0, k0 = 0, dem = 0, chayT = 0;
  const lenh = (viec, b) => { if (b) { if (viec === 'xuc' && tt !== 'xuc') { tt = 'xuc'; p = 0; } else if (viec !== 'xuc') { tt = viec; tg = 0; } giu = b; viecGiu = viec; } else if (viecGiu === viec) giu = false; }; let viecGiu = '';
  const dat = (a, b, u) => { g2.lerpVectors(a.G, b.G, u); q2.slerpQuaternions(a.q, b.q, u); };
  function tick(dt, t) {
    dt = min(dt, 0.05); let ra = 0, nhanh = 9; tg += dt;
    if (tt === 'xuc') {
      const p0 = p; p += dt / CHU_KY; let i = 0; while (i < KHUNG.length - 2 && p > KHUNG[i + 1][0]) i++; const [a, x] = KHUNG[i], [b, y] = KHUNG[i + 1], u = kep((p - a) / (b - a), 0, 1); dat(x, y, u * u * (3 - 2 * u)); nhanh = 16;
      if (p < 0.13) day = max(0, day - dt * 5); else if (p < 0.27) { muc = 1; day = kep((p - 0.17) / 0.08, 0, 1); }
      if (p > 0.66) { const a0 = kep((p0 - 0.66) / 0.17, 0, 1), a1 = kep((p - 0.66) / 0.17, 0, 1); if (a1 > a0) { kg = cong(MUONG[soM % 6] * (a1 - a0)); ra = 1; day = 1 - a1; } }
      if (p >= 1) { p = 0; soM++; if (!(giu && viecGiu === 'xuc')) tt = 'cho'; }
    } else if (tt === 'rac') {
      // muỗng cạn thì xúc vơi một ít trước khi rắc
      if (day < 0.06 && chayT <= 0) chayT = 1; if (chayT > 0) { chayT -= dt / 1.1; const v = 1 - chayT; if (v < 0.3) dat(CHO, CAM, v / 0.3); else if (v < 0.5) dat(CAM, VUC, (v - 0.3) / 0.2); else dat(VUC, TREN, kep((v - 0.5) / 0.5, 0, 1)); if (v > 0.45) { day = 0.55; } if (chayT <= 0) tg = 0; nhanh = 14; }
      else if (giu) { dat(RAC, RAC, 0); g2.y += 0.006 * sin(t * 26); if (tg > 0.22) { const m = tocRac(tg - 0.22) * dt; kg = cong(m); day = max(0, day - m / 0.55); ra = 0.35; } } else dat(TREN, TREN, 0);
    } else if (tt === 'bot') {
      if (giu && kg > 0) { dat(LAY, LAY, 0); g2.y -= 0.03 * (1 - min(1, kg / 3.6)) + 0.012 * sin(t * 5); if (tg > 0.45) { const m = tocRac(tg - 0.45) * dt; kg = cong(-m); day = min(1, day + m / 0.5); } } else { k0 = k0 || tg; const v = (tg - k0) / 0.9; if (v < 0.45) dat(TREN, TREN, 0); else dat(CAM, CAM, 0); if (v > 0.8) day = max(0, day - dt * 4); if (v > 1.2) { tt = 'cho'; k0 = 0; } }
      if (giu) k0 = 0;
    } else { dat(CHO, CHO, 0); g2.y += 0.005 * sin(t * 1.6); }
    const e = 1 - Math.exp(-dt * nhanh); G.lerp(g2, e); q.slerp(q2, e);
    H.xeng.position.copy(G); H.xeng.quaternion.copy(q); H.botX.visible = day > 0.03; const d = Math.cbrt(max(0.001, day * muc)); H.botX.scale.set(0.052 * min(1, d * 1.1), 0.036 * d, 0.088 * d); H.botX.position.set(0, 0.012 - 0.036 * (1 - d), 0.165 - 0.02 * (1 - d));
    // người: nghiêng theo việc, mắt nhìn đầu muỗng, tay phải nắm cán, tay trái giữ miệng thùng
    const u = n.userData, lech = kep((G.x + 0.17) / 0.4, 0, 1); u.xoanTay = 0.6; u.cong = 0.16; u.body.rotation.set(0.05, -0.1 * lech + 0.05, 0); A.set(0, 0, 1).applyQuaternion(q); U.set(0, 1, 0).applyQuaternion(q);
    T.copy(G).addScaledVector(A, 0.2); T.x = T.x * 0.6 + (lech > 0.5 ? 0.14 : -0.1); phong.localToWorld(T); n.updateWorldMatrix(true, false); n.worldToLocal(T); const k = 1 - Math.exp(-dt * 5); u.head.rotation.y += (kep(Math.atan2(T.x, T.z), -0.6, 0.6) - u.head.rotation.y) * k; u.head.rotation.x += (0.42 - u.head.rotation.x) * k; u.ngon = [0.42, 0.92];
    F.copy(A).multiplyScalar(0.72).addScaledVector(U, -0.69); L.crossVectors(A, U).negate(); co.copy(G).addScaledVector(F, -0.086).addScaledVector(L, -0.03); voi(n, 1, phong.localToWorld(co), { xoay: 0.5 }); banTay(n, 1, F.transformDirection(phong.matrixWorld), L.transformDirection(phong.matrixWorld));
    co.set(-0.5, 1.235, -2.1); voi(n, 0, phong.localToWorld(co), { xoay: 0.45 }); banTay(n, 0, F.set(0.42, -0.42, -0.8).transformDirection(phong.matrixWorld), L.set(0.42, -0.86, 0.3).transformDirection(phong.matrixWorld));
    // hạt bột rơi từ mũi muỗng xuống mặt bột trong túi
    const san = 1.03 + 0.2 * min(1, kg / 3.6); let con = false; dem += ra ? dt * (ra > 0.5 ? 330 : 90) : 0; for (let i = 0; i < doi.length; i++) { const h = doi[i]; if (h.t < 0) { if (dem >= 1) { dem--; co.copy(G).addScaledVector(A, 0.262).addScaledVector(U, -0.03); h.x = co.x + h.a * (ra > 0.5 ? 1.6 : 0.9); h.y = co.y; h.z = co.z + h.b; h.t = 0; } } if (h.t >= 0) { h.t += dt; const y = h.y - 4.9 * h.t * h.t - 0.25 * h.t; if (y < san) h.t = -1; hat.setXYZ(i, h.x + A.x * 0.12 * h.t, y, h.z + A.z * 0.12 * h.t); con = true; } if (h.t < 0) hat.setXYZ(i, 0, -9, 0); } if (dem > 40) dem = 40; H.roi.visible = con; hat.needsUpdate = true;
  }
  return { lenh, tick, ban: () => tt === 'xuc' || (tt !== 'cho' && giu) };
}
