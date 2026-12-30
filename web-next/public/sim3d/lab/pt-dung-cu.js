// Dụng cụ dùng chung cho các phòng khoa học tự nhiên phổ thông: ống uốn theo từng khung hình, lò xo, đồng hồ kim, chồng quả nặng.
import { THREE, PI, sin, cos, min, max, clamp } from './core.js?v=2';
import * as X from './xuong.js?v=1';
const TAU = PI * 2;

/** Ống tròn đi qua n điểm, đổi hình mỗi khung hình. Ghi toạ độ vào P rồi gọi xong(). */
export function ongDong(L, n, r, m, p = L.scene, canh = 7) {
  const P = new Float32Array(n * 3), pos = new Float32Array(n * canh * 3), nor = new Float32Array(n * canh * 3), I = [], C = [], g = new THREE.BufferGeometry(); for (let j = 0; j < canh; j++) C.push(cos(j / canh * TAU), sin(j / canh * TAU));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < canh; j++) { const x = i * canh + j, y = i * canh + (j + 1) % canh; I.push(x, x + canh, y, y, x + canh, y + canh); }
  g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.castShadow = true; e.raycast = () => {}; p.add(e);
  return { P, e, xong() {
    let ux = 0, uy = 0, uz = 1; for (let i = 0; i < n; i++) {
      const a = max(0, i - 1) * 3, b = min(n - 1, i + 1) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2], d = Math.hypot(tx, ty, tz) || 1; tx /= d; ty /= d; tz /= d;
      if (!i && Math.abs(tz) > 0.9) { ux = 1; uz = 0; } const q = ux * tx + uy * ty + uz * tz; ux -= q * tx; uy -= q * ty; uz -= q * tz; d = Math.hypot(ux, uy, uz) || 1; ux /= d; uy /= d; uz /= d; const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      for (let j = 0; j < canh; j++) { const o = (i * canh + j) * 3, c = C[j * 2], s = C[j * 2 + 1]; nor[o] = ux * c + vx * s; nor[o + 1] = uy * c + vy * s; nor[o + 2] = uz * c + vz * s; for (let k = 0; k < 3; k++) pos[o + k] = P[i * 3 + k] + nor[o + k] * r; }
    } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  } };
}
/** Lò xo treo thẳng đứng: set(y đầu trên, y đầu dưới). Hai đầu có đoạn thẳng để móc. */
export function loXo(L, { r = 0.42, day = 0.045, vong = 16, x = 0, z = 0, p, m } = {}) {
  const n = vong * 18 + 9, o = ongDong(L, n, day, m || X.kimLoai(L, '#aeb8bf', { roughness: 0.3 }), p); let a = NaN, b = NaN;
  return { e: o.e, set(y0, y1) { if (y0 === a && y1 === b) return; a = y0; b = y1; const h = 0.22, d = y0 - y1 - 2 * h; for (let i = 0; i < n; i++) { const u = clamp((i - 4) / (n - 9), 0, 1), w = min(1, i / 4, (n - 1 - i) / 4), t = u * vong * TAU, y = i < 4 ? y0 - h * i / 4 : i > n - 5 ? y1 + h * (n - 1 - i) / 4 : y0 - h - d * u; o.P[i * 3] = x + cos(t) * r * w; o.P[i * 3 + 1] = y; o.P[i * 3 + 2] = z + sin(t) * r * w; } o.xong(); } };
}
/** Đồng hồ kim mặt tròn quay về +z. set(giá trị). */
export function dongHoKim(L, r, { ten, don, lon, vach = 10, nho = 5, p = L.scene, do: nguong } = {}) {
  const g = new THREE.Group(); p.add(g); const A = (u) => PI * 1.25 - u * PI * 1.5, vo = L.cyl(r * 1.12, r * 0.42, X.kimLoai(L, '#b9c1c6'), 0, 0, -r * 0.2, g); vo.rotation.x = PI / 2;
  X.nhanIn(L, r * 2, r * 2, 512, (k) => {
    k.beginPath(); k.arc(256, 256, 254, 0, 7); k.fillStyle = '#fdfdfb'; k.fill(); if (nguong) { k.beginPath(); k.arc(256, 256, 226, -A(nguong / lon), -A(1)); k.strokeStyle = '#d9483b'; k.lineWidth = 14; k.stroke(); }
    k.strokeStyle = k.fillStyle = '#1b2a31'; k.textAlign = 'center'; k.textBaseline = 'middle'; for (let i = 0; i <= vach * nho; i++) { const a = A(i / vach / nho), to = i % nho === 0; k.lineWidth = to ? 6 : 2.5; k.beginPath(); k.moveTo(256 + cos(a) * 236, 256 - sin(a) * 236); k.lineTo(256 + cos(a) * (to ? 204 : 218), 256 - sin(a) * (to ? 204 : 218)); k.stroke(); if (to && (vach <= 6 || (i / nho) % 2 === 0)) { k.font = "600 38px 'Inter',sans-serif"; k.fillText(String(lon * i / vach / nho), 256 + cos(a) * 164, 256 - sin(a) * 164); } }
    k.font = "600 34px 'Inter',sans-serif"; k.fillText(ten, 256, 356); k.font = "500 36px 'Inter',sans-serif"; k.fillText(don, 256, 402);
  }, g, 0, 0, r * 0.02);
  const kim = new THREE.Group(); kim.position.z = r * 0.06; g.add(kim); const q = L.mesh(new THREE.ConeGeometry(r * 0.035, r * 0.95, 4).translate(0, r * 0.3, 0), '#c8322b', 0, 0, 0, kim); q.castShadow = false; const n = L.cyl(r * 0.08, r * 0.08, '#2b363c', 0, 0, r * 0.06, g); n.rotation.x = PI / 2; const kinh = L.mesh(new THREE.CircleGeometry(r * 1.02, 40), L.glass('#ffffff', { opacity: 0.12 }), 0, 0, r * 0.12, g); kinh.castShadow = false; let v = 0;
  return { g, set(x, ngay) { const u = clamp(x / lon, 0, 1.03); v = ngay ? u : v + (u - v) * 0.2; kim.rotation.z = A(v) - PI / 2; } };
}
/** Đĩa gia trọng bằng đồng thau có rãnh, xếp chồng trên móc. Trả về nhóm có set(số đĩa). */
export function chongDia(L, { r = 0.5, h = 0.18, n = 8, p, mau = '#c79a45' } = {}) {
  const g = new THREE.Group(); (p || L.scene).add(g); const s = new THREE.Shape(); s.absarc(0, 0, r, PI / 2 + 0.16, PI / 2 - 0.16 + TAU); s.lineTo(r * 0.16, 0); s.absarc(0, 0, r * 0.16, 0, -PI, true); s.closePath(); const G = new THREE.ExtrudeGeometry(s, { depth: h * 0.8, bevelEnabled: true, bevelSize: h * 0.1, bevelThickness: h * 0.1, bevelSegments: 2, curveSegments: 40 }); G.rotateX(-PI / 2); G.translate(0, h * 0.1, 0);
  const m = X.kimLoai(L, mau, { roughness: 0.32 }), D = []; for (let i = 0; i < n; i++) { const e = L.mesh(G, m, 0, i * h, 0, g); e.rotation.y = i * 2.1 + 0.4; D.push(e); } g.set = (k) => D.forEach((e, i) => { e.visible = i < k; }); return g;
}
/** Ngọn lửa đèn: tấm phẳng luôn quay về người xem. set(0…1), tick(T). */
export function ngonLua(L, w, h, p, x = 0, y = 0, z = 0, mau = '#3f8cff') {
  const u = { t: { value: 0 }, m: { value: new THREE.Color(mau) }, d: { value: 1 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 u; void main(){u=uv;vec4 p=modelViewMatrix*vec4(0.,position.y,0.,1.);p.x+=position.x;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u; uniform float t,d; uniform vec3 m; void main(){float y=u.y,s=sin(y*9.-t*11.)*.05*y+sin(y*17.-t*17.)*.025*y,x=abs(u.x-.5+s)*2.,r=.62*sqrt(max(0.,1.-y))*(.45+.9*sqrt(y+.02)),a=smoothstep(r,r*.45,x),l=smoothstep(r*.62,r*.2,x)*smoothstep(.55,.1,y);gl_FragColor=vec4(m*(a*.85)+vec3(.75,.92,1.)*l*.55,a*d);}' });
  const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m); e.position.set(x, y, z); e.renderOrder = 9; e.frustumCulled = false; e.raycast = () => {}; p.add(e); return { e, set(v) { u.d.value = v; e.visible = v > 0.01; }, tick(T) { u.t.value = T; } };
}
/** Đèn cồn hoặc đèn khí: đế, ống, ngọn lửa. */
export function den(L, p, x, y, z, k = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); p.add(g); const t = X.kimLoai(L, '#aeb7bd'); L.cyl(0.5, 0.12, X.nhua(L, '#2f3b42'), 0, 0.06, 0, g); L.cyl(0.13, 1.0, t, 0, 0.6, 0, g); L.cyl(0.18, 0.2, X.kimLoai(L, '#c79a45'), 0, 0.3, 0, g); const l = ngonLua(L, 0.62, 1.15, g, 0, 1.1, 0); return { g, ...l }; }
/** Hơi nước mềm: n đốm mờ. dat(i,x,y,z), xong(). */
export function hoiMo(L, n, p, { co = 1.1, dam = 0.2 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), r = k.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.45, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64);
  const P = new Float32Array(n * 3).fill(-99), e = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(P, 3); e.setAttribute('position', a); const m = new THREE.Points(e, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: co, transparent: true, opacity: dam, depthWrite: false })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 9; p.add(m); m.dat = (i, x, y, z) => a.setXYZ(i, x, y, z); m.xong = () => { a.needsUpdate = true; }; return m;
}
