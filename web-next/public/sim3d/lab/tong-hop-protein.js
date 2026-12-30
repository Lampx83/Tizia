// Tổng hợp protein: phiên mã DNA thành mRNA rồi dịch mã ở ribosome, có thể gây đột biến để so chuỗi amino acid.
import { THREE, PI, sin, cos, min, max, abs, V3, clamp, lerp, ease, so } from './core.js?v=2';
import { khungVe, hienNum } from './dung-cu.js?v=1';
import { mayQuay } from './cuu-nan.js?v=2';
import * as X from './xuong.js?v=1';
import { lyThuyet } from './dai-hoc.js?v=1';
import { GENE, DOT_BIEN, AA, buCap, phienMa, dichMa, maHoa, hauQua } from './pho-thong-sinh.js?v=1';
const B = 0.62, NM = 34, MAU = { A: '#3f9b57', T: '#d9483b', U: '#e78a2c', G: '#e3b52a', C: '#3a78c9' }, MAA = { M: '#8c6bd1', V: '#3f9b8e', H: '#4a7fd0', L: '#d0803a', T: '#c95a93', P: '#8a9a3a', E: '#d1453b', K: '#3a66c0', S: '#b98f3c', I: '#5a8f5a', D: '#c23a5a', Y: '#9a7a3a', N: '#6a9ac0', R: '#2f58a8', G: '#8d8d8d' };

export function tongHopProtein(L) {
  L.stage('sang', { size: 9, color: '#e7eef3' }); X.phongNen(L, { mo: 0.55 }); L.scene.traverse((o) => { if (o.material?.isShadowMaterial) o.visible = false; });
  const v = L.v, Q = mayQuay(L), g = new THREE.Group(); L.scene.add(g); const gD = new THREE.Group(), gR = new THREE.Group(); g.add(gD, gR);
  // ── các lưới hạt dùng chung ──
  const inst = (geo, m, n, p) => { const e = new THREE.InstancedMesh(geo, m, n); e.frustumCulled = false; e.castShadow = true; p.add(e); return e; }, o3 = new THREE.Object3D(), mau = new THREE.Color(), UP = V3(0, 1, 0), a = V3(), b = V3(), n = V3();
  const base = (geoH) => { const q = geoH; return q; }, hop = base(new THREE.BoxGeometry(0.3, 1, 0.13)), nut = new THREE.SphereGeometry(0.17, 14, 10), mB = () => new THREE.MeshStandardMaterial({ roughness: 0.45 });
  const bD = inst(hop, mB(), NM * 2, gD), sD = inst(nut, new THREE.MeshStandardMaterial({ color: '#8fa3b0', roughness: 0.4 }), NM * 2, gD), bR = inst(hop, mB(), NM, gR), sR = inst(nut, new THREE.MeshStandardMaterial({ color: '#b9793f', roughness: 0.4 }), NM, gR);
  const thanh = (I, i, p, q) => { n.subVectors(q, p); const l = n.length(); o3.position.copy(p).addScaledVector(n, 0.5); o3.quaternion.setFromUnitVectors(UP, n.divideScalar(l || 1)); o3.scale.set(1, l, 1); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); }, cham = (I, i, p, s = 1) => { o3.position.copy(p); o3.quaternion.identity(); o3.scale.setScalar(s); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); }, an = (I, i) => { o3.position.set(0, -99, 0); o3.scale.setScalar(0.001); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); };
  // RNA polymerase, ribosome
  const mo = (c, o) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.35, clearcoat: 0.4, depthWrite: false, side: THREE.DoubleSide }), u = (r, sx, sy, sz, m, x, y, z, p, h = 11) => { const geo = new THREE.IcosahedronGeometry(r, 5), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const k = 1 + 0.045 * (sin(a.x * h) + sin(a.y * h + 1) + sin(a.z * h + 2)) / r * 0.5; P.setXYZ(i, a.x * k * sx, a.y * k * sy, a.z * k * sz); } geo.computeVertexNormals(); const e = L.mesh(geo, m, x, y, z, p); e.renderOrder = 6; return e; };
  const pol = new THREE.Group(); gD.add(pol); u(2.1, 1.15, 0.95, 0.8, mo('#8d7cc9', 0.3), 0, 0.1, 0, pol, 5); L.label('RNA polymerase', 0.34, { y: 2.55, parent: pol });
  const rib = new THREE.Group(); gR.add(rib); u(2.2, 1.25, 0.95, 0.85, mo('#6fa58f', 0.32), 0, 2.15, -0.25, rib, 5); u(1.7, 1.5, 0.5, 0.85, mo('#b99a5c', 0.42), 0, -0.85, -0.1, rib, 5); L.label('Ribosome', 0.34, { x: 2.9, y: 3.4, parent: rib });
  // tRNA: ba phân tử luân phiên; chữ đối mã
  const tHinh = new THREE.CatmullRomCurve3([V3(-0.34, 0, 0), V3(-0.3, 0.55, 0), V3(-0.16, 1.05, 0), V3(-0.2, 1.6, 0), V3(0.1, 1.95, 0), V3(0.02, 2.35, 0)]), tH2 = new THREE.CatmullRomCurve3([V3(0.34, 0, 0), V3(0.3, 0.55, 0), V3(0.16, 1.05, 0), V3(0.35, 1.5, 0), V3(0.1, 1.95, 0)]), mT = L.mat('#d98cb3', { roughness: 0.4 });
  const tR = [0, 1, 2].map(() => { const e = new THREE.Group(); gR.add(e); L.mesh(new THREE.TubeGeometry(tHinh, 40, 0.1, 9), mT, 0, 0, 0, e); L.mesh(new THREE.TubeGeometry(tH2, 40, 0.1, 9), mT, 0, 0, 0, e); L.mesh(new THREE.TorusGeometry(0.35, 0.1, 9, 26, PI), mT, 0, 0, 0, e).rotation.z = PI; const c = [0, 1, 2].map((i) => L.mesh(new THREE.BoxGeometry(0.3, 0.46, 0.13), mB(), (i - 1) * 0.5, -0.55, 0, e)); e.userData = { c, cd: -1 }; e.visible = false; return e; });
  // chuỗi polypeptide
  const NA = 11, hat = Array.from({ length: NA }, () => { const e = L.mesh(new THREE.SphereGeometry(0.36, 28, 20), mB(), 0, 0, 0, gR), c = L.label('Met', 0.32, { parent: gR, bg: 'rgba(255,255,255,.9)' }); e.visible = c.visible = false; return { e, c, cu: '' }; }), noi = inst(new THREE.CylinderGeometry(0.075, 0.075, 1, 8), L.mat('#6b7780'), NA, gR);
   const nMh = L.label('Mạch mã hoá', 0.3, { y: 1.75, parent: gD }), nTr = L.label('Mạch khuôn', 0.3, { y: -1.75, parent: gD });
  const n5 = L.label('5’', 0.36, { parent: gR }), n3 = L.label('3’', 0.36, { parent: gR }), nMut = L.label('Chỗ đột biến', 0.32, { bg: '#ffd9d3', parent: g });

  let gene = GENE, rna = '', pep = '', pha = 'cho', p = 0, c = 0, buoc = 0, cx = 0, daXong = new Set(), dich = 0; const N = () => gene.length, xi = (i) => i * B;
  const kv = khungVe(L, 560, 250, 'Trình tự'), veChu = () => {
    const k = kv.k, w = 560, cd = Math.ceil(NM / 3), o = w / cd, vt = DOT_BIEN[v.db][2]; k.clearRect(0, 0, w, 250); k.fillStyle = '#fff'; k.fillRect(0, 0, w, 250); k.textAlign = 'center'; const dong = (chuoi, y, ten, toiDa, mauO) => { k.fillStyle = '#5b6b74'; k.font = "600 15px 'Inter',sans-serif"; k.textAlign = 'left'; k.fillText(ten, 6, y - 19); k.textAlign = 'center'; for (let i = 0; i < chuoi.length && i < toiDa; i++) { const x = (Math.floor(i / 3) + 0.5) * o + (i % 3 - 1) * 14; if (mauO && i === vt && v.db !== 'khong') { k.fillStyle = '#ffd0c8'; k.fillRect(x - 8, y - 15, 16, 20); } k.fillStyle = MAU[chuoi[i]]; k.font = "800 17px 'Inter',monospace"; k.fillText(chuoi[i], x, y); } };
    dong(gene, 40, 'Mạch mã hoá của gene (5’ → 3’)', 99, true); dong(phienMa(gene), 98, 'mRNA', pha === 'cho' ? 0 : pha === 'phien' ? Math.floor(p) : 99, true);
    const aa = (s, y, ten, so_, ss) => { k.textAlign = 'left'; k.fillStyle = '#5b6b74'; k.font = "600 15px 'Inter',sans-serif"; k.fillText(ten, 6, y - 24); k.textAlign = 'center'; for (let i = 0; i < min(s.length, so_); i++) { const x = (i + 0.5) * o, khac = ss && s[i] !== ss[i]; k.fillStyle = MAA[s[i]] || '#888'; k.beginPath(); k.roundRect(x - 22, y - 16, 44, 24, 8); k.fill(); if (khac) { k.strokeStyle = '#d3301f'; k.lineWidth = 3; k.stroke(); } k.fillStyle = '#fff'; k.font = "700 15px 'Inter',sans-serif"; k.fillText(AA[s[i]], x, y + 2); } };
    const goc = dichMa(phienMa(GENE)); aa(pep, 164, 'Chuỗi đang tổng hợp', dich, goc); aa(goc, 228, 'Chuỗi bình thường', 99);
  };
  const datMau = () => { for (let i = 0; i < NM; i++) { bD.setColorAt(i, mau.set(MAU[gene[i]] || '#999')); bD.setColorAt(NM + i, mau.set(MAU[buCap[gene[i]]] || '#999')); bR.setColorAt(i, mau.set(MAU[phienMa(gene)[i]] || '#999')); } for (const m of [bD, bR]) m.instanceColor.needsUpdate = true; };
  function lai(giuRNA) { gene = DOT_BIEN[v.db][1](GENE); rna = phienMa(gene); pep = dichMa(rna); if (!giuRNA) { pha = 'cho'; p = 0; } c = buoc = 0; dich = 0; datMau(); hat.forEach((h) => { h.e.visible = h.c.visible = false; }); tR.forEach((t) => { t.visible = false; t.userData.cd = -1; }); veChu(); hienNut(); }
  const hienNut = () => { hienNum(L, 'phien', pha === 'cho' || pha === 'phien'); hienNum(L, 'dichma', pha === 'mrna' || pha === 'dich' || pha === 'xong'); L.ui.dichma?.(pha === 'xong' ? 'Dịch mã lại' : 'Dịch mã'); };
  // ── DNA xoắn, mở ra quanh polymerase ──
  function veDNA() {
    const q = p, M0 = 4.2; for (let i = 0; i < NM; i++) {
      if (i >= N()) { for (const k of [i, NM + i]) { an(bD, k); an(sD, k); } continue; }
      const dx = i - q, coMo = pha === 'phien' ? ease(clamp(min(p + 0.6, N() - p + 0.6) / 2, 0, 1)) : 0, M = M0 * coMo, ngoai = max(0, abs(dx) - M) * Math.sign(dx), f = ngoai * 0.6 + (coMo < 1 ? (1 - coMo) * 0 : 0), mo_ = abs(dx) < M ? coMo * ease(1 - (dx / M) ** 2) : 0, x = xi(i), r = 1.05;
      a.set(x, (r + mo_ * 0.75) * cos(f), r * sin(f)); b.copy(a); b.y = (0.1 + mo_ * 1.05) * cos(f); b.z = 0.08 * sin(f); cham(sD, i, a); thanh(bD, i, b, a);
      a.set(x, -(r + mo_ * 0.35) * cos(f), -r * sin(f)); b.set(x, -(0.05 + mo_ * 0.45) * cos(f), -0.05 * sin(f)); cham(sD, NM + i, a); thanh(bD, NM + i, a, b);
    } for (const m of [bD, sD]) m.instanceMatrix.needsUpdate = true; pol.position.x = xi(q); pol.visible = pha === 'phien'; const xm = xi(pha === 'phien' ? clamp(p + 6.5, 7, N() - 1) : N() / 2 + 4); nMh.position.set(xm, 1.75, 0.2); nTr.position.set(xm, -1.75, 0.2);
  }
  // ── mRNA: lúc phiên mã thì bắt cặp với mạch khuôn rồi tách ra; xong thì duỗi thẳng cho ribosome đọc ──
  function veRNA(k, T) {
    for (let i = 0; i < NM; i++) {
      const co = pha === 'phien' ? i < p : pha !== 'cho'; if (!co || i >= N()) { an(bR, i); an(sR, i); continue; }
      const s = p - i, t = max(0, s - 4.5), x1 = s < 4.5 ? xi(i) : xi(p - 4.5) - t * 0.42, y1 = s < 4.5 ? 0.42 : 0.42 + 2.3 * (1 - Math.exp(-t * 0.28)) + 0.1 * sin(t * 0.8 + T), z1 = s < 4.5 ? 0.1 : 0.1 + 1.6 * (1 - Math.exp(-t * 0.3)); a.set(lerp(x1, xi(i), k), lerp(y1, -0.35, k), lerp(z1, 0, k)); b.copy(a); const h = pha === 'phien' && s < 4.5 ? -0.68 : lerp(-0.6, 0.62, k); b.y += h; cham(sR, i, a); thanh(bR, i, a, b);
    } bR.instanceMatrix.needsUpdate = sR.instanceMatrix.needsUpdate = true; const d = pha !== 'cho' && pha !== 'phien'; n5.visible = n3.visible = d; n5.position.set(-0.9, -0.3, 0); n3.position.set(xi(N()) + 0.4, -0.3, 0);
  }
  const datT = (e, cd) => { if (e.userData.cd === cd) return; e.userData.cd = cd; const m = rna.slice(cd * 3, cd * 3 + 3); e.userData.c.forEach((q, i) => q.material.color.set({ A: MAU.U, U: MAU.A, G: MAU.C, C: MAU.G }[m[i]] || '#999')); };
  // đường cong của chuỗi: đi lên rồi ngả sang trái, các hạt cách đều nhau
  const DUONG = [[0, 0]]; for (let i = 1; i <= NA; i++) { const g_ = (90 + min(88, max(0, i - 1) * 26)) * PI / 180, q = DUONG[i - 1]; DUONG.push([q[0] + cos(g_) * 0.8, q[1] + sin(g_) * 0.8]); }
  let kX = 0; const xc = (k) => xi(k * 3 + 1), CHAN = 0.86;
  // ── dịch mã: mỗi mã gồm tRNA tới (0–0,45), nối peptide (0,45–0,65), ribosome trượt (0,65–1) ──
  function veDich(T) {
    const co = pha === 'dich' || pha === 'xong'; rib.visible = pha === 'dich'; if (!co) { for (let i = 0; i < NA; i++) an(noi, i); noi.instanceMatrix.needsUpdate = true; return; }
    const nP = pep.length, f = buoc, truot = c === 0 ? 0 : ease(clamp((f - 0.65) / 0.35, 0, 1)); cx = c === 0 ? xc(0) + xi(1.5) : lerp(xc(c) - xi(1.5), xc(c) + xi(1.5), truot); rib.position.x = cx;
    // mã c đang vào ở vị trí A; mã c−1 ở vị trí P; mã c−2 rời đi
    for (let j = 0; j < 3; j++) { const e = tR[j], cd = c - ((c - j) % 3 + 3) % 3; if (pha === 'xong' || cd < 0 || cd >= nP || cd > c) { e.visible = false; continue; } datT(e, cd); e.visible = true; const tuoi = c - cd; if (tuoi === 0) { const k = ease(clamp(f / 0.4, 0, 1)); e.position.set(xc(cd) + (1 - k) * 3.4, CHAN + (1 - k) * 2.6, (1 - k) * 1.8); e.rotation.z = -(1 - k) * 0.5; } else if (tuoi === 1) { e.position.set(xc(cd), CHAN, 0); e.rotation.z = 0; } else { const k = ease(clamp(f / 0.5, 0, 1)); e.position.set(xc(cd) - k * 3.6, CHAN + k * 2.4, k * 1.2); e.rotation.z = k * 0.6; if (k > 0.97) e.visible = false; } }
    // chuỗi: hạt mới nhất nằm trên đầu tRNA mang chuỗi, các hạt cũ vươn lên
    const noiXong = c === 0 ? 1 : ease(clamp((f - 0.45) / 0.18, 0, 1)), so_ = min(nP, pha === 'xong' ? nP : c + 1), goc = pha === 'xong' ? V3(lerp(xc(nP - 1), xi(N() / 2) + 2.6, kX), lerp(CHAN + 2.75, 2.3, kX), 0) : V3(); if (pha !== 'xong') { const x0 = xc(max(0, c - 1)), x1 = xc(min(c, nP - 1)); goc.set(c === 0 ? xc(0) : lerp(x0, c < nP ? x1 : x0, noiXong), CHAN + 2.75, 0); }
    const toa = (s) => { const i = min(NA, Math.floor(s)), k = s - i, p0 = DUONG[i], p1 = DUONG[min(NA, i + 1)]; return a.set(goc.x + lerp(p0[0], p1[0], k), goc.y + lerp(p0[1], p1[1], k), goc.z + 0.3 * cos(s * 1.3) - 0.3); };
    for (let i = 0; i < NA; i++) { const h = hat[i], co_ = i < so_; h.e.visible = h.c.visible = co_; if (!co_) { an(noi, i); continue; } if (h.cu !== pep[i]) { h.cu = pep[i]; h.e.material.color.set(MAA[pep[i]]); h.c.text(AA[pep[i]]); }
      if (pha !== 'xong' && i === c && c > 0) { const t = tR[c % 3]; h.e.position.set(t.position.x, t.position.y + 2.75, t.position.z); } else { const tuoi = pha === 'xong' ? nP - 1 - i : c === 0 ? 0 : min(c, nP) - 1 - i + (c < nP ? noiXong : 0); h.e.position.copy(toa(tuoi)); }
      h.c.position.copy(h.e.position); h.c.position.z += 0.42; h.c.position.x += 0.02; }
    for (let i = 0; i < NA; i++) { if (i + 1 < so_ && (i + 1 < c || noiXong > 0.5 || pha === 'xong')) thanh(noi, i, hat[i].e.position, hat[i + 1].e.position); else an(noi, i); } noi.instanceMatrix.needsUpdate = true;
  }
  const lt = lyThuyet(L, [
    { ten: 'Phiên mã', ct: '\\t{A–U}\\;\\;\\t{T–A}\\;\\;\\t{G–C}\\;\\;\\t{C–G}', y: 'RNA polymerase đọc mạch khuôn theo chiều 3’ → 5’ và nối ribonucleotide thành mRNA theo chiều 5’ → 3’. mRNA giống mạch mã hoá, chỉ thay T bằng U.' },
    { ten: 'Dịch mã', ct: '3\\t{ nucleotide}→1\\t{ amino acid}', thay: () => (pha === 'dich' && c < pep.length ? `\\t{${rna.slice(c * 3, c * 3 + 3)}}→\\t{${AA[maHoa(rna.slice(c * 3, c * 3 + 3))]}}` : ''), y: 'Ribosome đọc từng mã bộ ba. tRNA có đối mã khớp thì mang đúng amino acid tới. AUG mở đầu, UAA, UAG, UGA kết thúc.' },
    { khi: () => v.db !== 'khong', ten: 'Hậu quả của đột biến', ct: 'x', thay: () => `\\t{${hauQua(GENE, gene)}}`, y: 'Thay một cặp chỉ đổi một mã. Mất hoặc thêm một cặp làm lệch mọi mã phía sau.' },
    { khi: () => v.db === 'liem', ten: 'Hồng cầu hình liềm', ct: '\\t{GAG}→\\t{GUG}', y: 'Đây là đột biến có thật ở gene beta globin. Glu ở vị trí 6 của chuỗi hoàn chỉnh (đã cắt Met mở đầu) đổi thành Val, hemoglobin dễ kết sợi khi thiếu oxygen.' },
    { ten: 'Đoạn gene trong phòng', ct: '10\\t{ mã đầu}+\\t{mã kết thúc}', y: 'Mười mã đầu lấy từ gene beta globin của người. Gene thật dài hơn nhiều, có intron; mã kết thúc đặt sớm ở đây cho gọn.' },
  ]); L.don(lt.dung); L.dau = () => { lai(); Q.toi(gocQ(), 0.01); };
  const gocQ = () => (pha === 'dich' || pha === 'xong' || pha === 'mrna' ? [0, 4.6, 14.8, 0, 3.0, 0, 1.6] : [0, 2.6, 13.5, 0, 0.7, 0, 1.15]); let kGiua = 0, phaCu = '', chuCu = -1;
  return {
    cam: [0, 2.6, 13.5], look: [0, 0.7, 0], wide: 1.15, near: 0.3, far: 1.8,
    controls: [{ id: 'phien', type: 'button', label: 'Phiên mã', main: true }, { id: 'dichma', type: 'button', label: 'Dịch mã', main: true }, { id: 'db', type: 'choice', label: 'Đột biến gene', value: 'khong', options: Object.entries(DOT_BIEN).map(([k, q]) => [k, q[0]]) }, { id: 'toc', type: 'range', label: 'Tốc độ', min: 0.5, max: 4, step: 0.5, value: 1, digits: 1, unit: '×' }, { id: 'lai', type: 'button', label: 'Làm lại từ đầu' }],
    set(k) { if (k === 'db' || k === 'lai') { lai(); L.say(''); } else if (k === 'phien' && pha === 'cho') { pha = 'phien'; p = 0; } else if (k === 'dichma' && (pha === 'mrna' || pha === 'xong')) { lai(true); pha = 'dich'; hienNut(); } },
    read: () => [['Giai đoạn', { cho: 'Gene trong nhân', phien: 'Đang phiên mã', mrna: 'Có mRNA', dich: 'Đang dịch mã', xong: 'Đã xong chuỗi' }[pha]], ['mRNA', `${pha === 'cho' ? 0 : pha === 'phien' ? Math.floor(p) : N()} nucleotide`], ['Chuỗi', `${dich} amino acid`]],
    goals: [{ text: 'Phiên mã đoạn gene thành mRNA', ok: () => pha === 'mrna' || pha === 'xong' }, { text: 'Dịch mã mRNA bình thường thành chuỗi amino acid', ok: () => daXong.has('khong') }, { text: 'Tìm đột biến thay một cặp mà chuỗi amino acid không đổi', ok: () => daXong.has('dongNghia') }, { text: 'Tìm đột biến thay một cặp làm chuỗi ngắn lại', ok: () => daXong.has('ketThuc') }, { text: 'Gây đột biến làm lệch khung đọc, so với chuỗi bình thường', ok: () => daXong.has('mat') || daXong.has('them') }],
    tick(d, T) {
      d = min(d, 0.05); const h = d * v.toc; if (pha === 'phien') { p += h * 3.2; if (p >= N()) { p = N(); pha = 'mrna'; } } else if (pha === 'dich') { buoc += h * 0.62; if (buoc >= 0.45 || c === 0) dich = max(dich, min(c + 1, pep.length)); if (buoc >= 1) { buoc = 0; c++; if (c > pep.length || (c >= pep.length && c * 3 + 3 > N())) { c = pep.length; pha = 'xong'; dich = pep.length; daXong.add(v.db); L.say(v.db === 'khong' ? 'Chuỗi amino acid đã xong. Thử gây một đột biến rồi làm lại.' : hauQua(GENE, gene) + (v.db === 'liem' ? '. Glu thành Val: bệnh hồng cầu hình liềm.' : '.'), 8000); } } }
      if (pha !== phaCu) { const den = { cho: 1, phien: 1 }, doi = den[pha] !== den[phaCu]; phaCu = pha; hienNut(); veChu(); if (doi) Q.toi(gocQ(), 1.2); } const ch = pha === 'phien' ? Math.floor(p) : 100 + dich; if (ch !== chuCu) { chuCu = ch; veChu(); }
      kGiua += ((pha === 'cho' || pha === 'phien' ? 0 : 1) - kGiua) * min(1, d * 3); gD.visible = kGiua < 0.98; gD.position.y = -kGiua * 9; gR.visible = pha !== 'cho'; veRNA(kGiua, T); if (gD.visible) veDNA(); veDich(T);
      const f = pha === 'cho' ? xi(N() / 2) : pha === 'phien' ? xi(clamp(p, 5, N() - 5)) : pha === 'mrna' ? xi(5) : lerp(cx - 1.9, xi(N() / 2), kX); kX = pha === 'xong' ? min(1, kX + d * 0.8) : 0; g.position.x += (-f - g.position.x) * min(1, d * 3.5); const vt = DOT_BIEN[v.db][2]; nMut.visible = vt >= 0; nMut.position.set(xi(vt), pha === 'cho' || pha === 'phien' ? 2.6 : -1.75, 0.3); if (pha === 'phien' && abs(p - vt) < 6) nMut.position.y = 3.3; Q.tick(d);
    },
  };
}
