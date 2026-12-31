// ─────────────────────────────────────────────────────────────────────────
// Người thật trong cảnh 3D: mẫu có xương và hình miệng của Microsoft Rocketbox (giấy phép MIT, xem LICENSE.txt),
// đã ghép đầu và trang phục, nén còn khoảng nửa MB mỗi người. Chỉ dùng ở chỗ bài học cần người.
//   const p = nguoi('bac-si');  scene.add(p);
//   p.userData.{body, head, arms: [[cánh, cẳng, bàn] ×2], legs: [[đùi, cẳng] ×2]}: các khớp ảo, xoay như person() trong kit.js
//   songNguoi(p, T, { noi, vui, kho }): thở, chớp mắt, mấp máy môi; gọi mỗi khung hình
// Tư thế số 0 của khớp ảo là đứng thẳng, tay buông xuôi; tay chân [0] nằm bên +x, mặt về +z.
//   userData.ngon = [trái, phải]: độ nắm của năm ngón (0 duỗi … 1 nắm); banTay(p, i, ngón, lòng): hướng bàn tay; userData.xoanTay: phần xoắn cổ tay chia cho cẳng tay
//   userData.bamDat = true: co chân bao nhiêu thì hông hạ bấy nhiêu; haChan = false: để nguyên (người nằm, bơi)
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const NOI = '/sim3d/nguoi/', BAN = '2', V = (x, y, z) => new THREE.Vector3(x, y, z), { PI, sin, cos, min, max, abs, floor } = Math;
// vị trí khớp của ba bộ xương (mét)
const NU = { vai: [0.172, 1.38, -0.061], khuyu: [0.359, 1.21, -0.063], tay: [0.524, 1.063, 0.031], hang: [0.088, 0.923, 0], goi: [0.104, 0.499, -0.032], co: [0.118, 0.1, -0.063], dau: [0, 1.522, -0.056], cao: 1.736 };
const NAM = { vai: [0.21, 1.428, -0.025], khuyu: [0.416, 1.23, -0.019], tay: [0.588, 1.046, 0.081], hang: [0.088, 0.895, 0], goi: [0.109, 0.497, 0.016], co: [0.117, 0.102, -0.015], dau: [0, 1.587, 0.008], cao: 1.826 };
const BE = { vai: [0.166, 1.128, -0.02], khuyu: [0.329, 0.972, -0.015], tay: [0.464, 0.826, 0.064], hang: [0.07, 0.707, 0], goi: [0.086, 0.393, 0.013], co: [0.092, 0.08, -0.011], dau: [0.0, 1.254, 0.006], cao: 1.434 };
const BO = { 'tiep-vien': NU, 'le-tan': NU, 'ban-hang': NU, 'bac-si': NU, 'sinh-vien': NU, 'me-bau': NU, 'phuc-vu': NAM, 'du-khach': NAM, 'phong-van': NAM, 'cap-cuu': NAM, 'thanh-nien': NAM, 'benh-nhan': NAM, 'coi-ao': NAM, tho: NAM, 'duoc-si': NAM, 'xuong-nam': NAM, 'vo-trung': NAM, 'xuong-nu': NU, 'be-trai': BE };
const kho = new Map(), nap = (ten) => { if (!kho.has(ten)) kho.set(ten, fetch(`${NOI}${ten}.glb?v=${BAN}`).then((r) => { if (!r.ok) throw new Error(`thiếu mẫu người ${ten}`); return r.arrayBuffer(); }).catch((e) => { kho.delete(ten); throw e; })); return kho.get(ten); };
const xa = (a, b) => V(...a).distanceTo(V(...b)), XUOI = V(0, -1, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e0 = new THREE.Euler();

/** ten: xem BO. k: tỉ lệ. mau: nhuộm áo quần (mã màu, tuỳ chọn). Trả nhóm dùng được ngay; hình hiện khi tải xong. */
export function nguoi(ten, { k = 1, mau } = {}) {
  const K = BO[ten], g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), than = new THREE.Group(), u = g.userData; g.add(body); body.add(than);
  head.position.set(0, K.dau[1] + 0.085, K.dau[2] + 0.03); body.add(head);
  const chi = (goc, noi, dai) => { const a = new THREE.Group(), f = new THREE.Group(), h = new THREE.Group(); a.position.set(...goc); f.position.y = -noi; h.position.y = -dai; f.add(h); a.add(f); body.add(a); return [a, f, h]; }, doi = (p) => [-p[0], p[1], p[2]];
  const arms = [K.vai, doi(K.vai)].map((p) => chi(p, xa(K.vai, K.khuyu), xa(K.khuyu, K.tay))), legs = [K.hang, doi(K.hang)].map((p) => chi(p, xa(K.hang, K.goi), xa(K.goi, K.co)));
  arms.forEach(([a, f], i) => { a.rotation.z = i ? -0.13 : 0.13; f.rotation.x = -0.12; });
  Object.assign(u, { body, head, arms, legs, ten, K, nguoiThat: true, co: {}, cong: 0, tho: 0, hinh: [] });
  g.scale.setScalar(k);

  u.xong = nap(ten).then((b) => new Promise((ok, loi) => new GLTFLoader().parse(b.slice(0), '', ok, loi))).then((o) => {
    const X = {}; o.scene.updateMatrixWorld(true);
    o.scene.traverse((e) => { if (e.isBone) { X[e.name] = e; e.r = e.quaternion.clone(); e.p0 = e.position.clone(); e.t = e.getWorldQuaternion(new THREE.Quaternion()); e.w = e.getWorldPosition(V()); }
      if (e.isMesh) { e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.raycast = () => {}; const m = e.material; m.envMapIntensity = 0.75; if (m.name === 'op') { m.alphaToCoverage = true; m.alphaTest = 0.4; e.castShadow = false; } if (m.name === 'body' && mau) m.color.set(mau); if (e.morphTargetDictionary) u.hinh.push(e); } });
    than.add(o.scene); u.X = X;
    // xoay từ tư thế dang tay của mẫu về tay buông xuôi
    const ve = (a, b) => new THREE.Quaternion().setFromUnitVectors(X[b].w.clone().sub(X[a].w).normalize(), XUOI);
    u.noi = [['L', 0], ['R', 1]].flatMap(([s, i]) => { const [a, f, h] = arms[i], [d, c, b] = legs[i], c1 = ve(`${s}_UpperArm`, `${s}_Forearm`), c2 = ve(`${s}_Forearm`, `${s}_Hand`);
      return [[`${s}_UpperArm`, [a], c1], [`${s}_Forearm`, [a, f], c2], [`${s}_Hand`, [a, f, h], c2], [`${s}_Thigh`, [d]], [`${s}_Calf`, [d, c]], [`${s}_Foot`, [d, c, b]]].map(([n, ds, c0]) => ({ b: X[n], ds, t: c0 ? c0.clone().multiply(X[n].t) : X[n].t.clone() })); });
    // ngón tay: trục gập vuông góc với ngón và lòng bàn tay (lòng bàn hướng vào thân, xuống dưới)
    u.tayGoc = ['L', 'R'].map((s, i) => { const W = (n) => X[`${s}_${n}`].w, F = W('Finger2').clone().sub(W('Hand')).normalize(), N = W('Finger1').clone().sub(W('Hand')).cross(W('Finger4').clone().sub(W('Hand'))).normalize(); if (N.y > 0) N.negate(); const c = u.noi.find((x) => x.b === X[`${s}_Hand`]).t.clone().multiply(X[`${s}_Hand`].t.clone().invert());
      const ngon = []; for (let f = 0; f < 5; f++) for (const [j, d] of [['', 0], ['1', 1], ['2', 2]]) { const b = X[`${s}_Finger${f}${j}`], sau = X[`${s}_Finger${f}${['1', '2'][d] ?? ''}`]; if (!b) continue; const h = (d < 2 && sau ? sau.w.clone().sub(b.w) : b.w.clone().sub(X[`${s}_Finger${f}1`].w)).normalize(), tr = f ? h.clone().cross(N) : F.clone().multiplyScalar(-1).addScaledVector(N, -0.2).multiplyScalar(i ? -1 : 1); ngon.push([b, tr.normalize().applyQuaternion(b.t.clone().invert()), f ? [1.15, 1.35, 0.85][d] : [0.35, 0.5, 0.5][d]]); }
      return { F: F.applyQuaternion(c), N: N.applyQuaternion(c), ngon }; });
    datTuThe(g); g.dispatchEvent?.({ type: 'xong' }); return g;
  }).catch((e) => { console.warn('[người 3D]', e.message); return g; });

  // mỗi lần vẽ: đọc góc của các khớp ảo rồi đặt vào xương
  const goc = g.updateMatrixWorld; g.updateMatrixWorld = function (f) { if (u.X) datTuThe(g); goc.call(this, f); };
  g.updateWorldMatrix = function (cha, con) { THREE.Object3D.prototype.updateWorldMatrix.call(this, cha, con); };
  return g;
}

/** Hạ hông thẳng xuống theo độ co của chân để bàn chân luôn chạm đất. Gọi trước voi() nếu vừa đổi góc chân. */
export function chamDat(p) { const { K, body, legs } = p.userData, l1 = xa(K.hang, K.goi), l2 = xa(K.goi, K.co), t = body.rotation.x; let r = 0; for (const [a, f] of legs) { const A = a.rotation.x + t; r = max(r, l1 * cos(A) + max(-0.03, l2 * cos(A + f.rotation.x))); } body.position.set(0, r + K.co[1] - K.hang[1] * cos(t), -K.hang[1] * sin(t)); }

/** Hướng của xương trong hệ thân = tích các xương cha. */
const huong = (b, ra) => { ra.copy(b.quaternion); for (let p = b.parent; p?.isBone; p = p.parent) ra.premultiply(p.quaternion); return ra; };
function datTuThe(g) {
  const u = g.userData, { X, K, body, legs } = u;
  // chân mẫu dài hơn khớp ảo của các cảnh cũ: hạ thân đúng bằng phần dôi ra khi co chân
  if (u.bamDat) { chamDat(g); X.goc.parent.position.y = 0; }
  else if (u.haChan !== false) { let y = 9; for (const [a, f] of legs) { const A = a.rotation.x + (u.nam ? 0 : body.rotation.x), h = K.hang[1], d = h - 0.82, d1 = xa(K.hang, K.goi) - 0.37; y = min(y, d - d1 * cos(A) - (d - d1) * cos(A + f.rotation.x)); } u.X.goc.parent.position.y = -max(0, y); }
  // cột sống: cong theo u.cong (rad, chia ba đốt), nhịp thở ở ngực
  const s = u.cong / 3, t = u.tho * 0.022; for (const [n, x] of [['Spine', s], ['Spine1', s - t * 0.5], ['Spine2', s - t]]) xoayThem(X[n], x);
  for (const c of ['L_Clavicle', 'R_Clavicle']) X[c].position.copy(X[c].p0).addScaledVector(q0Y(X[c]), u.tho * 0.004);
  // đầu và cổ chia nhau góc xoay
  q1.copy(u.head.quaternion); q2.identity().slerp(q1, 0.45); dat(X.Neck, q2, X.Neck.t); dat(X.Head, q1, X.Head.t);
  for (const { b, ds, t: nghi } of u.noi) { q1.identity(); for (const o of ds) q1.multiply(o.quaternion); if (u.xoanTay && ds.length === 2 && ds[0] !== legs[0][0] && ds[0] !== legs[1][0]) { const h = ds[1].children.find((c) => c.isGroup).quaternion; let x = 2 * Math.atan2(h.y, h.w); if (x > PI) x -= 2 * PI; if (x < -PI) x += 2 * PI; q1.multiply(q2.setFromAxisAngle(truc.set(0, 1, 0), x * u.xoanTay)); } dat(b, q1, nghi); }
  if (u.ngon) u.tayGoc.forEach(({ ngon }, i) => { const w = u.ngon[i]; if (w !== undefined) for (const [b, tr, m] of ngon) b.quaternion.copy(b.r).multiply(q1.setFromAxisAngle(tr, m * w)); });
}
const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), v4 = V(), v5 = V(), v6 = V(), khung = (F, N, m) => { v6.crossVectors(F, N).normalize(); v5.crossVectors(v6, F); return m.makeBasis(v4.copy(F).normalize(), v5, v6); };
/** Xoay bàn tay i: ngón chỉ theo hướng F, lòng bàn quay về hướng N (toạ độ thế giới). Gọi sau voi(). */
export function banTay(p, i, F, N) { const u = p.userData, G = u.tayGoc?.[i]; if (!G) return; const [a, f, h] = u.arms[i]; khung(F, N, mA); khung(G.F, G.N, mB); mA.multiply(mB.transpose()); q1.setFromRotationMatrix(mA); p.getWorldQuaternion(q0).multiply(u.body.quaternion).multiply(a.quaternion).multiply(f.quaternion).invert(); h.quaternion.copy(q0).multiply(q1); }
const truc = V(); const q0Y = (b) => { huong(b.parent, q2).invert(); return truc.set(0, 1, 0).applyQuaternion(q2); };
/** Xoay thêm quanh trục ngang của thân so với tư thế nghỉ. */
function xoayThem(b, x) { huong(b.parent, q2); q1.setFromEuler(e0.set(x, 0, 0)); b.quaternion.copy(q2).invert().multiply(q1).multiply(q2).multiply(b.r); }
/** Xương b hướng = xoay · nghỉ, tính trong hệ thân. */
function dat(b, xoay, nghi) { huong(b.parent, q0).invert(); b.quaternion.copy(q0).multiply(xoay).multiply(nghi); }

// mặt trước lồng ngực và bụng của mẫu "benh-nhan": độ nhô z (mm) theo x = -0,18…0,18 và y = 0,86…1,46 (mét)
const NGUC = [[-20,85,98,110,119,117,114,115,123,128,123,115,114,117,119,110,98,85,-20],[-20,76,95,108,116,120,118,124,128,133,128,124,118,120,116,108,95,76,-20],[-20,64,91,104,114,119,124,129,132,134,132,129,124,119,114,104,91,64,-20],[-20,48,85,99,112,119,125,131,133,135,133,131,125,119,112,99,85,48,-20],[-20,34,81,96,109,120,127,134,136,137,136,134,127,120,109,96,81,34,-20],[-20,14,68,95,111,120,129,136,139,141,139,136,129,120,111,95,68,14,-20],[-20,-20,58,90,106,121,131,141,143,145,143,141,131,121,106,90,58,-20,-20],[-20,-20,61,91,108,123,134,145,147,148,147,145,134,123,108,91,61,-20,-20],[-20,-20,59,92,110,127,134,144,147,147,147,144,134,127,110,92,59,-20,-20],[-20,-20,54,91,111,128,137,144,146,146,146,144,137,128,111,91,54,-20,-20],[-20,-20,23,85,111,128,136,142,144,144,144,142,136,128,111,85,23,-20,-20],[-20,-20,45,95,116,132,137,142,143,142,143,142,137,132,116,95,45,-20,-20],[-20,-20,64,105,123,135,139,142,143,141,143,142,139,135,123,105,64,-20,-20],[-20,-20,76,111,125,135,139,142,141,139,141,142,139,135,125,111,76,-20,-20],[-20,-20,86,111,125,133,135,138,136,132,136,138,135,133,125,111,86,-20,-20],[-20,52,100,118,131,137,140,139,134,128,134,139,140,137,131,118,100,52,-20],[49,82,100,116,126,133,136,139,136,127,136,139,136,133,126,116,100,82,49],[63,78,95,110,118,124,128,131,129,124,129,131,128,125,118,110,95,78,63],[58,71,85,98,105,111,116,117,116,111,116,117,116,112,106,98,85,71,58],[49,53,65,77,85,91,94,97,98,96,98,97,94,91,85,77,65,53,49],[25,36,42,52,60,65,68,73,78,75,78,73,68,65,60,52,42,36,25]];
/** Độ nhô z (mét) của da ngực, bụng tại (x, y) trong hệ thân của mẫu "benh-nhan". Hõm ức y ≈ 1,45; núm vú (liên sườn 4) y ≈ 1,31; rốn y ≈ 1,14. */
export function nguc(x, y) { const i = min(17.999, max(0, x / 0.02 + 9)), j = min(19.999, max(0, (y - 0.86) / 0.03)), a = floor(i), b = floor(j), u = i - a, v = j - b, N = NGUC; return ((N[b][a] * (1 - u) + N[b][a + 1] * u) * (1 - v) + (N[b + 1][a] * (1 - u) + N[b + 1][a + 1] * u) * v) / 1000; }

/** Đưa cổ tay của tay i (0: bên +x) tới điểm dich (toạ độ thế giới). xoay: xoay khuỷu quanh trục vai–tay (rad, dương là ra ngoài); lam: 0…1 mức theo mỗi lần gọi. */
const s1 = V(), s2 = V(), s3 = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export function voi(p, i, dich, { xoay = 0.35, lam = 1 } = {}) {
  const u = p.userData, [a, f] = u.arms[i], K = u.K, l1 = xa(K.vai, K.khuyu), l2 = xa(K.khuyu, K.tay); p.updateWorldMatrix(true, false); u.body.updateWorldMatrix(false, false);
  if (u.X) { const b = u.X[i ? 'R_UpperArm' : 'L_UpperArm']; b.updateWorldMatrix(true, false); s1.setFromMatrixPosition(b.matrixWorld); u.body.worldToLocal(s1); } else s1.copy(a.position);
  s2.copy(dich); u.body.worldToLocal(s2).sub(s1); const d = min(l1 + l2 - 0.002, max(abs(l1 - l2) + 0.02, s2.length())), g = -(PI - Math.acos(min(1, max(-1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))));
  s3.set(0, -l1 - l2 * cos(g), -l2 * sin(g)).normalize(); s2.normalize(); qa.setFromUnitVectors(s3, s2); qb.setFromAxisAngle(s2, (i ? 1 : -1) * xoay); qa.premultiply(qb); a.quaternion.slerp(qa, lam); f.rotation.x += (g - f.rotation.x) * lam;
}

/** Đặt hình miệng, mắt: aa e i o u pp ff chop cuoi lo meo cau; hình thân: ep (lún ngực), phong (ngực phồng), bau (bụng bầu); w 0…1. */
export function net(p, ten, w) { for (const m of p.userData.hinh) { const i = m.morphTargetDictionary[ten]; if (i !== undefined) m.morphTargetInfluences[i] = w; } }
const AM = ['aa', 'e', 'o', 'pp', 'i', 'aa', 'u', 'ff', 'e', 'o', 'aa', 'pp'];
/** Người sống: thở, chớp mắt, môi cử động khi nói. noi: 0…1; vui, kho (đau, lo): 0…1; nham: nhắm mắt; nhip: số nhịp thở mỗi phút. */
export function songNguoi(p, T, { noi = 0, vui = 0.25, kho: dau = 0, nham = 0, nhip = 15 } = {}) {
  const u = p.userData; u.pha ??= (u.ten.length * 1.7) % 4; const t = T + u.pha, c = u.co; u.tho = sin(t * nhip / 60 * 2 * PI); if (!u.hinh.length) return;
  const dt = min(0.1, max(0, T - (c.T ?? T))); c.T = T; const da = min(1, dt * 16), ch = t % 3.9; const dich = Object.fromEntries(['aa', 'e', 'i', 'o', 'u', 'pp', 'ff'].map((k) => [k, 0]));
  if (noi) { const n = floor(t * 8.5), nghi = (n * 7) % 23 < 2; if (!nghi) dich[AM[(n * 5 + floor(n / 7)) % AM.length]] = noi * (0.55 + 0.35 * abs(sin(n * 2.3))); }
  Object.assign(dich, { cuoi: (noi ? 0.4 : 1) * vui, lo: dau * 0.8 + (noi ? 0.25 * max(0, sin(t * 1.9)) : 0), meo: dau * 0.7, cau: dau * 0.5 });
  for (const [k, w] of Object.entries(dich)) { c[k] = (c[k] || 0) + (w - (c[k] || 0)) * da; net(p, k, c[k]); }
  net(p, 'chop', max(nham, ch < 0.13 ? sin(ch / 0.13 * PI) : 0));
}
