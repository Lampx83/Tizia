// Trang trí nhà thuốc 3D: sàn đá, tường sơn, mặt tiền kính nhìn ra phố, ghế bo tròn,
// bóng tiếp xúc dưới chân đồ đạc. Chỉ là phần nhìn: không chứa vật bấm được, không đụng
// tới vị trí tủ, quầy, thuốc hay va chạm của nhân vật.
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const tex = (w, h, fn, rx = 0, ry = 0) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t;
};
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

/** Khối hộp bo góc (bo theo mặt XY, vát mép theo Z). */
export function rbox(w, h, d, r = 0.02, mat) {
  const b = Math.min(r, d * 0.45), s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b, k = Math.max(0.001, Math.min(r, x, y));
  s.moveTo(-x + k, -y); s.lineTo(x - k, -y); s.quadraticCurveTo(x, -y, x, -y + k); s.lineTo(x, y - k); s.quadraticCurveTo(x, y, x - k, y); s.lineTo(-x + k, y); s.quadraticCurveTo(-x, y, -x, y - k); s.lineTo(-x, -y + k); s.quadraticCurveTo(-x, -y, -x + k, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * b) / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

/** Sàn đá mài khổ 60 cm, mạch mảnh. */
export const floorTex = () => tex(1024, 1024, (x, w) => {
  const r = seeded(7), n = 5, s = w / n; x.fillStyle = '#a89b88'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const l = 74 + r() * 5, a = i * s + 1.2, b = j * s + 1.2, q = s - 2.4; x.fillStyle = `hsl(34,26%,${l}%)`; x.fillRect(a, b, q, q);
    for (let k = 0; k < 150; k++) { x.fillStyle = ['rgba(150,140,122,.26)', 'rgba(110,122,120,.2)', 'rgba(190,170,140,.3)', 'rgba(255,255,255,.55)'][Math.floor(r() * 4)]; x.beginPath(); x.ellipse(a + r() * q, b + r() * q, 0.8 + r() * 2.4, 0.6 + r() * 1.6, r() * 3, 0, 7); x.fill(); }
  }
});

/** Gỗ sồi sáng, vân dọc. */
let goTex = null;
export const oakTex = () => goTex ||= tex(256, 512, (x, w, h) => {
  const r = seeded(53); x.fillStyle = '#d6b88f'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const a = r() * w, k = 3 + r() * 5; x.strokeStyle = `rgba(${r() < 0.5 ? '150,112,70' : '240,220,186'},${0.08 + r() * 0.16})`; x.lineWidth = 0.6 + r() * 2.2; x.beginPath(); for (let y = 0; y <= h; y += 16) x.lineTo(a + Math.sin(y / 90 + a) * k, y); x.stroke(); }
});

/** Lòng kệ: tối dần về góc và ngay dưới mỗi đợt (bóng khuất vẽ sẵn, không tốn thêm đèn). */
export const niche = (n, color) => tex(256, 128 * n, (x, w, h) => {
  x.fillStyle = color; x.fillRect(0, 0, w, h); const c = h / n;
  for (let i = 0; i < n; i++) { const g = x.createLinearGradient(0, i * c, 0, (i + 1) * c); g.addColorStop(0, 'rgba(255,246,220,.4)'); g.addColorStop(0.16, 'rgba(255,246,220,.12)'); g.addColorStop(0.45, 'rgba(18,40,44,.06)'); g.addColorStop(1, 'rgba(12,34,38,.5)'); x.fillStyle = g; x.fillRect(0, i * c, w, c); }
  for (const s of [0, 1]) { const g = x.createLinearGradient(s * w, 0, s ? w - 44 : 44, 0); g.addColorStop(0, 'rgba(18,40,44,.38)'); g.addColorStop(1, 'rgba(18,40,44,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
});

/** Biển đầu tủ: một dòng chữ tự co cho vừa, phần "Rx"/"OTC" nằm trong ô trắng. */
export const headerTex = (label, accent) => tex(1536, 300, (x, w, h) => {
  const m = label.match(/^(.*?)\s+(Rx|OTC)$/i), chu = (m ? m[1] : label).toUpperCase(), o = m ? m[2] : '', F = '"Be Vietnam Pro",Inter,system-ui,sans-serif';
  const c = new THREE.Color(accent), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#' + c.clone().lerp(new THREE.Color('#ffffff'), 0.04).getHexString()); g.addColorStop(1, '#' + c.clone().lerp(new THREE.Color('#00201e'), 0.34).getHexString());
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, h - 12, w, 12); x.textBaseline = 'middle'; x.textAlign = 'left';
  let f = 150; const be = () => { x.font = `800 ${f}px ${F}`; return x.measureText(chu).width; }; const ow = o ? (o.length > 2 ? 320 : 230) : 0; while (be() + (ow ? ow + 60 : 0) > w - 110 && f > 40) f -= 4;
  const tong = be() + (ow ? ow + 60 : 0); let a = (w - tong) / 2; x.fillStyle = '#ffffff'; x.fillText(chu, a, h / 2 - 2); a += be() + 60;
  if (o) { x.beginPath(); x.roundRect(a, h / 2 - 84, ow, 160, 34); x.fill(); x.fillStyle = accent; x.textAlign = 'center'; x.font = `800 122px ${F}`; x.fillText(o, a + ow / 2, h / 2 + 2); }
});

/** Kính trong: chỉ còn ánh phản chiếu nhẹ, không phủ đục đồ bên trong. */
export const clearGlass = (o = {}) => new THREE.MeshStandardMaterial({ color: '#f2fbfa', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, envMapIntensity: 1.6, depthWrite: false, ...o });

/** Mặt quầy đá trắng vân nhạt. */
export const stoneTex = () => tex(1024, 256, (x, w, h) => {
  const r = seeded(31); x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(128,124,116,${0.05 + r() * 0.12})`; x.lineWidth = 0.6 + r() * 2.4; let a = r() * w, b = -10; x.beginPath(); x.moveTo(a, b); while (b < h + 10) { a += (r() - 0.35) * 70; b += 14 + r() * 26; x.lineTo(a, b); } x.stroke(); }
});

const NHA = ['#e9d9a8', '#d8e3dd', '#f0e4d2', '#c9d8e2', '#e6c9ae', '#dfe6d2', '#f2ede2', '#d7c7b4'];
/** Dãy phố bên ngoài. Vẽ khổ nhỏ cho mềm nét như nhìn qua kính; KHÔNG dùng ctx.filter='blur' (làm sập bộ đồ hoạ trên máy Mac, Safari cũng không có). */
const phoTex = () => tex(1024, 360, (x, w, h) => {
  w *= 2; h *= 2; x.scale(0.5, 0.5);
  const r = seeded(19), g = x.createLinearGradient(0, 0, 0, h * 0.8); g.addColorStop(0, '#9fc9e2'); g.addColorStop(0.6, '#dcebf0'); g.addColorStop(1, '#f3ead8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(r() * w, 40 + r() * 130, 70 + r() * 130, 14 + r() * 20, 0, 0, 7); x.fill(); }
  let a = -30;
  while (a < w) { // nhà ống
    const b = 118 + r() * 60, f = 3 + Math.floor(r() * 3), fh = 92, top = h - 60 - f * fh - r() * 18, col = NHA[Math.floor(r() * NHA.length)]; x.fillStyle = col; x.fillRect(a, top, b - 3, h - top); x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(a + b - 16, top, 13, h - top);
    if (r() < 0.45) { x.fillStyle = '#b5583c'; x.beginPath(); x.moveTo(a - 5, top); x.lineTo(a + b / 2, top - 38); x.lineTo(a + b + 2, top); x.fill(); } else { x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(a - 3, top - 7, b + 3, 9); }
    for (let k = 0; k < f - 1; k++) { const y = top + 16 + k * fh, n = b > 145 ? 3 : 2, ww = (b - 40) / n; for (let i = 0; i < n; i++) { x.fillStyle = '#5f7680'; x.fillRect(a + 17 + i * ww, y, ww - 10, 46); x.fillStyle = 'rgba(214,236,244,.5)'; x.fillRect(a + 17 + i * ww, y, (ww - 10) * 0.42, 46); x.strokeStyle = '#f7f5ee'; x.lineWidth = 3; x.strokeRect(a + 17 + i * ww, y, ww - 10, 46); } x.fillStyle = 'rgba(60,70,74,.55)'; for (let q = a + 9; q < a + b - 12; q += 7) x.fillRect(q, y + 50, 1.6, 17); x.fillRect(a + 7, y + 49, b - 18, 2.4); if (r() < 0.55) { x.fillStyle = '#5c8f4a'; for (let q = 0; q < 9; q++) { x.beginPath(); x.arc(a + 12 + r() * (b - 30), y + 57 + r() * 8, 4 + r() * 6, 0, 7); x.fill(); } } }
    const y = h - 60 - 74; x.fillStyle = ['#2f7d6d', '#c6523f', '#d99a3a', '#38648c', '#6f8f4e'][Math.floor(r() * 5)]; x.fillRect(a + 5, y - 22, b - 13, 20); x.fillStyle = '#46565c'; x.fillRect(a + 10, y + 4, b - 23, 72); x.fillStyle = 'rgba(255,226,170,.5)'; x.fillRect(a + 14, y + 10, (b - 34) * 0.6, 56); a += b;
  }
  for (let i = 0; i < 8; i++) { const cx = 110 + i * 260 + r() * 60, cy = h - 250 - r() * 40; x.fillStyle = '#6b5442'; x.fillRect(cx - 6, cy, 12, 210); for (let k = 0; k < 42; k++) { x.fillStyle = `hsl(${92 + r() * 22},${34 + r() * 14}%,${34 + r() * 22}%)`; x.beginPath(); x.arc(cx + (r() - 0.5) * 170, cy - 20 + (r() - 0.6) * 130, 18 + r() * 24, 0, 7); x.fill(); } }
  for (let i = 0; i < 9; i++) { const cx = 60 + i * 225 + r() * 90, cy = h - 62, c = ['#b83b34', '#2d5f8a', '#33393d', '#e3e4e2'][i % 4]; x.fillStyle = '#22282b'; for (const d of [-26, 26]) { x.beginPath(); x.arc(cx + d, cy, 14, 0, 7); x.fill(); } x.fillStyle = c; x.beginPath(); x.moveTo(cx - 32, cy - 14); x.quadraticCurveTo(cx - 6, cy - 34, cx + 6, cy - 16); x.lineTo(cx + 20, cy - 38); x.lineTo(cx + 30, cy - 12); x.lineTo(cx - 20, cy - 3); x.fill(); x.fillStyle = '#22282b'; x.fillRect(cx - 30, cy - 33, 34, 7); }
  x.fillStyle = '#b9b3a6'; x.fillRect(0, h - 48, w, 48);
  x.fillStyle = 'rgba(247,250,248,.3)'; x.fillRect(0, 0, w, h); // nắng ngoài phố hơi loá để người trong phòng nổi lên
});

/** Bóng tiếp xúc mờ dưới chân đồ đạc. */
let aoTex = null;
export function contact(scene, w, d, x, z, o = 0.5, y = 0.004) {
  aoTex ||= tex(256, 256, (k, s) => { const im = k.createImageData(s, s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const f = (v) => { const e = Math.min(v, s - 1 - v) / (s * 0.24); return e >= 1 ? 1 : e * e * (3 - 2 * e); }; im.data[(j * s + i) * 4 + 3] = 255 * f(i) * f(j); } k.putImageData(im, 0, 0); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.5, d + 0.5), new THREE.MeshBasicMaterial({ map: aoTex, color: '#2b2a26', transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; scene.add(m); return m;
}

/** Ghế đơn: mặt và lưng bo tròn, chân thép mảnh. */
export function chair(color = '#2f8f86') {
  const g = new THREE.Group(), pad = std(color, { roughness: 0.75 }), steel = std('#c5cbce', { metalness: 0.85, roughness: 0.28 }), put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  put(rbox(0.46, 0.46, 0.06, 0.05, pad), 0, 0.46, 0.01).rotation.x = Math.PI / 2; const b = put(rbox(0.44, 0.4, 0.045, 0.06, pad), 0, 0.84, -0.225); b.rotation.x = -0.12;
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[s * 0.2, 0.02, 0.22], [s * 0.19, 0.42, 0.17], [s * 0.19, 0.44, -0.12], [s * 0.2, 0.62, -0.215], [s * 0.19, 0.95, -0.255]].map((p) => new THREE.Vector3(...p))); const a = new THREE.Mesh(new THREE.TubeGeometry(c, 36, 0.011, 8), steel), l = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.45, 8), steel); a.castShadow = l.castShadow = true; g.add(a); l.position.set(s * 0.2, 0.22, -0.19); l.rotation.x = 0.12; g.add(l); } return g;
}

/** Băng ghế chờ ba chỗ. */
export function bench(color = '#2f8f86') {
  const g = new THREE.Group(), pad = std(color, { roughness: 0.6 }), steel = std('#aeb6ba', { metalness: 0.85, roughness: 0.3 }), add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  for (const x of [-0.6, 0, 0.6]) { add(rbox(0.54, 0.44, 0.045, 0.06, pad), x, 0.45, 0.02).rotation.x = Math.PI / 2; add(rbox(0.54, 0.42, 0.04, 0.07, pad), x, 0.76, -0.225).rotation.x = -0.18; }
  add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.045, 0.07), steel), 0, 0.4, -0.05); for (const x of [-0.72, 0.72]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 12), steel), x, 0.2, -0.05); add(rbox(0.05, 0.5, 0.025, 0.012, steel), x, 0.015, -0.02).rotation.x = Math.PI / 2; } return g;
}

/** Mặt tiền kính, vỉa hè và dãy phố. Trả về nhóm để ẩn khi camera đứng phía ngoài nhìn vào. */
export function storefront(scene, { W, H, z }) {
  const g = new THREE.Group(), al = std('#3c4a4c', { metalness: 0.55, roughness: 0.4 }), gl = new THREE.MeshPhysicalMaterial({ color: '#dff0f0', transparent: true, opacity: 0.12, roughness: 0.03, depthWrite: false, side: THREE.DoubleSide }), bar = (w, h, d, x, y, m = al) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); g.add(e); return e; };
  const top = 2.75; bar(W, H - top, 0.12, 0, (H + top) / 2, std('#f2f4f0', { roughness: 0.85 })); bar(W, 0.07, 0.12, 0, top); bar(W, 0.1, 0.14, 0, 0.05); for (const x of [-W / 2 + 0.04, -2.7, -1.05, 1.05, 2.7, W / 2 - 0.04]) bar(0.07, top, 0.12, x, top / 2); bar(0.04, 2.3, 0.08, 0, 1.2); bar(2.1, 0.06, 0.1, 0, 2.36); bar(W, top, 0.012, 0, top / 2, gl);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.16), new THREE.MeshBasicMaterial({ map: tex(1024, 32, (x) => { x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 64; i++) { x.beginPath(); x.arc(8 + i * 16, 16, 5, 0, 7); x.fill(); } }), transparent: true, depthWrite: false, side: THREE.DoubleSide })); film.position.set(0, 1.05, z - 0.02); g.add(film);
  const inox = std('#d5dadc', { metalness: 0.9, roughness: 0.22 }); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 12), inox); h.position.set(s * 0.1, 1.1, z - 0.07); g.add(h); }
  const out = (w, d, x, y, dz, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, dz); g.add(m); }; out(40, 2.6, 0, -0.03, z + 1.36, '#d3cdc0'); out(40, 5.6, 0, -0.1, z + 5.4, '#868b8c'); for (let i = -9; i < 10; i++) out(1.4, 0.12, i * 2.6, -0.09, z + 5.2, '#ece9df');
  const p = new THREE.Mesh(new THREE.PlaneGeometry(30, 10.5), new THREE.MeshBasicMaterial({ map: phoTex(), fog: false, side: THREE.DoubleSide })); p.position.set(0, 4.6, z + 8.2); p.rotation.y = Math.PI; g.add(p); scene.add(g); return g;
}

/** Chữ thập xanh phát sáng treo tường. */
export function crossSign(size = 0.62) {
  const g = new THREE.Group(), a = size / 3, s = new THREE.Shape(); [[-a / 2, -a * 1.5], [a / 2, -a * 1.5], [a / 2, -a / 2], [a * 1.5, -a / 2], [a * 1.5, a / 2], [a / 2, a / 2], [a / 2, a * 1.5], [-a / 2, a * 1.5], [-a / 2, a / 2], [-a * 1.5, a / 2], [-a * 1.5, -a / 2], [-a / 2, -a / 2]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), std('#1fa37a', { emissive: '#1fa37a', emissiveIntensity: 0.55, roughness: 0.35 })); g.add(m); return g;
}

/** Tranh khung: cây thuốc vẽ phẳng. */
export function herbPrint(kind = 0) {
  const g = new THREE.Group(), f = rbox(0.62, 0.84, 0.03, 0.008, std('#b98d5c', { roughness: 0.5 })); g.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.77), std('#fff', { map: tex(440, 616, (x, w, h) => {
    x.fillStyle = ['#f4efe2', '#eaf1ea'][kind % 2]; x.fillRect(0, 0, w, h); x.strokeStyle = '#4b7049'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(w / 2, h - 70); x.bezierCurveTo(w / 2 - 30, h * 0.6, w / 2 + 34, h * 0.4, w / 2, 90); x.stroke();
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = h - 130 - i * 46, l = 118 - i * 8; x.save(); x.translate(w / 2 + (i % 2 ? 6 : -6), y); x.scale(s, 1); x.rotate(-0.5); x.fillStyle = ['#6f9d63', '#7fae8c'][kind % 2]; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -l * (kind ? 0.2 : 0.4), l, 0); x.quadraticCurveTo(l * 0.45, l * (kind ? 0.2 : 0.4), 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(4, 0); x.lineTo(l - 8, 0); x.stroke(); x.restore(); }
    x.fillStyle = kind ? '#e2b13c' : '#c9657a'; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(w / 2 + Math.cos(i * 0.9) * 26, 92 + Math.sin(i * 0.9) * 26, 21, 13, i * 0.9, 0, 7); x.fill(); } x.fillStyle = '#f6e3a4'; x.beginPath(); x.arc(w / 2, 92, 13, 0, 7); x.fill();
  }) })); p.position.z = 0.017; g.add(p); return g;
}
