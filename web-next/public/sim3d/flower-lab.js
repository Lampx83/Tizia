// ─────────────────────────────────────────────────────────────────────────
// Bàn mổ hoa 3D: xoay, chạm nhận diện, kẹp gắp từng bộ phận ra bảng, tách tầng,
// bổ dọc. Trang React điều khiển qua window.TiziaFlowerLab.create(el, callbacks).
// Chỉ vẽ lại khi có thay đổi để máy yếu và điện thoại không nóng.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildFlower } from './flowers.js';
import './canh.js';
import { clearTex, rng } from './botany.js';

const VIEW = 6;                       // hoa luôn được phóng về ~6 đơn vị cảnh
const ORDER = ['E', 'B', 'K', 'P', 'C', 'A', 'D', 'G'];
const BW = 7.2, BH = 8.4;             // bảng gắn bộ phận đã tách
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Nén vùng sáng mà giữ nguyên sắc cánh hoa (Khronos PBR Neutral): đỏ, vàng không cháy bệt.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
	color *= toneMappingExposure; float x = min( color.r, min( color.g, color.b ) ), off = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= off;
	float peak = max( color.r, max( color.g, color.b ) ); const float s = 0.72; if ( peak < s ) return color;
	float d = 1.0 - s, np = 1.0 - d * d / ( peak + d - s ); color *= np / peak; float g = 1.0 - 1.0 / ( 0.07 * ( peak - np ) + 1.0 ); return mix( color, vec3( np ), g ); }`);

/** Phòng chụp nền trắng: vòm sáng dịu, trần sáng hơn sàn để cánh hoa có khối. */
function studio() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  [[0, '#ffffff'], [0.4, '#eef1f4'], [0.62, '#a9adb0'], [1, '#6f7173']].forEach(([t, k]) => g.addColorStop(t, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function textSprite(text, color = '#e2e8f0') {
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 40px system-ui, sans-serif';
  x.font = F; const w = Math.ceil(x.measureText(text).width) + 24; c.width = w; c.height = 60;
  x.font = F; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 12, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 60 * 0.42, 0.42), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.geometry.translate(w / 120 * 0.42, 0, 0); return m;
}

class FlowerLab {
  constructor(el, cb = {}) {
    this.el = el; this.cb = cb; this.tool = 'xem'; this.cutOn = false; this.explodeV = 0; this.anims = []; this.dead = false; this.bloom = null;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true;
    r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; el.appendChild(r.domElement);
    const s = this.scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
    // ánh sáng phòng chụp: vòm trắng và một tấm hắt sáng làm vệt bóng
    const sky = new THREE.Scene(), pano = studio(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ map: pano, side: THREE.BackSide }));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.4), side: THREE.DoubleSide })); win.position.set(4, 7, 4.5); win.lookAt(0, 0, 0); sky.add(dome, win);
    this.env = pm.fromScene(sky, 0.03).texture; s.environment = this.env; pm.dispose(); [dome, win].forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); pano.dispose();
    s.background = new THREE.Color(0xffffff);
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
    const key = new THREE.DirectionalLight(0xfffaf2, 1.7); key.position.set(-6, 11, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 3.5;
    const rim = new THREE.DirectionalLight(0xffffff, 0.55); rim.position.set(7, 6, -8);
    s.add(key, rim, new THREE.HemisphereLight(0xeaf2ff, 0xb9b6b2, 0.12));
    this.pivot = new THREE.Group(); s.add(this.pivot);
    this.board = new THREE.Group(); s.add(this.board); this.board.visible = false;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.5, BH + 0.5, 0.14), new THREE.MeshStandardMaterial({ color: 0xf2f5f8, emissive: 0xeef2f6, emissiveIntensity: 0.42, roughness: 0.95, envMapIntensity: 0.4 }));
    slab.position.z = -0.1; slab.receiveShadow = true; this.board.add(slab); this.marks = new THREE.Group(); this.board.add(this.marks);
    this.plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const c = this.ctl = new OrbitControls(this.cam, r.domElement); c.enableDamping = true; c.dampingFactor = 0.09; c.zoomToCursor = true; c.minDistance = 0.8; c.maxDistance = 46;
    c.addEventListener('change', () => { this.dirty = true; });
    this.ray = new THREE.Raycaster(); this.bind();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }

  bind() {
    const d = this.renderer.domElement; let sx = 0, sy = 0, down = false;
    d.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; down = true; });
    d.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - sx, e.clientY - sy) < 7) this.tap(e); down = false; });
    d.addEventListener('pointercancel', () => { down = false; });
    d.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) { const h = this.hit(e); this.glow(h?.organ || this.sel); d.style.cursor = h ? (this.tool === 'gap' ? 'crosshair' : 'pointer') : 'grab'; } });
  }

  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h;
    const css = getComputedStyle(this.el), px = (k) => Math.min(h * 0.3, parseFloat(css.getPropertyValue(k)) || 0), day = px('--day'), dinh = px('--dinh'); // chừa chỗ thanh công cụ ở đáy, hàng tên mẫu ở đỉnh
    this.pad = day + dinh; this.cam.setViewOffset(w, h, 0, (day - dinh) / 2, w, h); this.cam.updateProjectionMatrix();
    this.wide = w / h > 1.15; this.placeBoard(); this.dirty = true;
  }
  placeBoard() { this.board.position.set(this.wide ? 8.2 : 0, this.wide ? 0 : -9.4, 0); }

  load(id, labels = {}) {
    this.resize(); // khoảng chừa cho thanh công cụ đổi theo chế độ xem
    if (this.bloom) { this.pivot.remove(this.bloom.root); [this.bloom.root, ...this.bloom.organs].forEach((o) => { o.removeFromParent(); o.traverse((m) => { m.geometry?.dispose(); [].concat(m.material || []).forEach((k) => k.dispose()); }); }); }
    this.anims = []; this.labels = labels; this.sel = null; this.lit = null; this.cutOn = false; this.explodeV = 0; this.clearMarks(); this.board.visible = false;
    clearTex(); const b = this.bloom = buildFlower(id); this.k = VIEW / b.size;
    b.root.scale.setScalar(this.k); this.pivot.rotation.set(b.tilt * Math.PI / 180, 0, (b.lean || 0) * Math.PI / 180); this.pivot.position.set(0, 0, 0); this.pivot.add(b.root);
    b.root.position.copy(b.center).multiplyScalar(-this.k);
    // hai cánh của cùng một hoa không bao giờ y hệt màu
    const rnd = rng(id); b.organs.forEach((o) => { if ('CPK'.includes(o.userData.organ.w)) { const k = 0.9 + rnd() * 0.1; o.traverse((m) => { if (m.material?.map) m.material.color.multiplyScalar(k); }); } });
    b.organs.forEach((o) => {
      const seen = new Map(), tint = 0.93 + rnd() * 0.07; o.userData.pos = o.position.clone(); o.userData.quat = o.quaternion.clone(); o.userData.out = false;
      o.traverse((m) => { if (!m.material) return; m.userData.organ = o; if (!seen.has(m.material)) { const c = m.material.clone(); if (o.userData.organ.w === 'H' && c.map) c.color.multiplyScalar(tint); c.userData.e = c.emissiveIntensity ?? 0; seen.set(m.material, c); } m.material = seen.get(m.material); });
    });
    const used = [...new Set(b.organs.filter((o) => !o.userData.organ.fixed).map((o) => o.userData.organ.w))];
    this.rows = ORDER.filter((w) => used.includes(w));
    this.applyClip(); this.view('hoa', true); this.dirty = true; this.report(); return this.info();
  }

  info() {
    const c = {}; this.bloom.organs.forEach((o) => { const g = o.userData.organ; if (g.fixed) return; const k = c[g.part] ||= { part: g.part, w: g.w, total: 0, out: 0, n: 0 }; k.total++; k.n += g.n; if (o.userData.out) k.out++; });
    return { parts: Object.values(c), cm: this.bloom.size };
  }
  report() { this.cb.onChange?.(this.info()); }

  hit(e) {
    if (!this.bloom) return null; const q = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - q.left) / q.width) * 2 - 1, -((e.clientY - q.top) / q.height) * 2 + 1), this.cam);
    for (const h of this.ray.intersectObjects(this.bloom.organs, true)) {
      let o = h.object, vis = true, sub = null; while (o && !o.userData.organ?.part) { if (!o.visible) vis = false; if (o.userData.sub) sub = o.userData.sub; o = o.parent; }
      if (!vis || !o || !o.visible) continue;
      if (this.cutOn && !o.userData.out && this.plane.distanceToPoint(h.point) < 0) continue;
      return { organ: o, sub };
    }
    return null;
  }
  tap(e) {
    const h = this.hit(e); if (!h) { this.sel = null; this.glow(null); this.cb.onPick?.(null); return; }
    const g = h.organ.userData.organ; this.sel = h.organ; this.glow(h.organ);
    this.cb.onPick?.({ part: h.sub?.part ?? g.part, w: h.sub?.w ?? g.w, th: g.th, on: h.sub ? g.part : null, out: h.organ.userData.out, fixed: g.fixed });
    if (this.tool === 'gap') h.organ.userData.out ? this.putBack(h.organ) : this.pluck(h.organ);
  }
  glow(o) {
    if (o === this.lit) return; const set = (q, on) => q?.traverse((m) => { if (m.material && 'emissiveIntensity' in m.material) m.material.emissiveIntensity = m.material.userData.e + (on ? 0.22 : 0); });
    set(this.lit, false); set(o, true); this.lit = o; this.dirty = true;
  }

  // ── gắp ra bảng ────────────────────────────────────────────────────────
  slot(o) {
    const g = o.userData.organ, same = this.bloom.organs.filter((q) => q.userData.organ.w === g.w && !q.userData.organ.fixed).sort((a, b) => (a.userData.organ.part + String(1e3 + a.userData.organ.th)).localeCompare(b.userData.organ.part + String(1e3 + b.userData.organ.th)));
    const i = same.indexOf(o), n = same.length, row = this.rows.indexOf(g.w), H = BH / this.rows.length, lines = n > 14 ? 2 : 1, per = Math.ceil(n / lines);
    if (!this.fit) this.fit = {};
    const key = g.w; if (!this.fit[key]) { // cỡ chung cho cả vòng để còn so sánh dài ngắn
      let mw = 0, mh = 0; const box = new THREE.Box3(), M = new THREE.Matrix4();
      same.forEach((q) => { const b = new THREE.Box3(); M.makeRotationX(q.userData.organ.lay * Math.PI / 180); q.children.forEach((ch) => { if (q.userData.open ? ch !== q.userData.open : false) return; ch.traverse((m) => { if (!m.geometry) return; m.geometry.computeBoundingBox(); b.union(box.copy(m.geometry.boundingBox).applyMatrix4(M)); }); }); q.userData.lay = b.clone(); const s = b.getSize(new THREE.Vector3()); mw = Math.max(mw, s.x); mh = Math.max(mh, s.y); });
      this.fit[key] = Math.min((BW - 0.3) / per / mw * 1.0, (H - 0.62) / lines / mh, this.k * 3);
    }
    const s = this.fit[key], c = o.userData.lay.getCenter(new THREE.Vector3()), li = Math.floor(i / per), inLine = Math.min(per, n - li * per);
    const x = ((i % per) - (inLine - 1) / 2) * (BW - 0.3) / Math.max(per, 1.0001), h = (H - 0.62) / lines, y = BH / 2 - row * H - 0.55 - (li + 0.5) * h;
    return { pos: new THREE.Vector3(x - c.x * s, y - c.y * s, 0.12 - o.userData.lay.min.z * s), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(g.lay * Math.PI / 180, 0, 0)), s };
  }
  pluck(o, quiet) {
    const g = o.userData.organ; if (g.fixed || o.userData.out) return false;
    if (!this.board.visible) { this.board.visible = true; this.drawBoard(); this.view('cahai'); }
    o.userData.out = true; const t = this.slot(o); this.board.updateMatrixWorld(true); this.board.attach(o);
    if (o.userData.open) { o.userData.open.visible = true; o.userData.body.visible = false; }
    o.traverse((m) => { if (m.material) { m.material.clippingPlanes = null; m.material.needsUpdate = true; } });
    this.fly(o, t.pos, t.quat, t.s, quiet ? 0.35 : 0.9); this.syncSection(); this.report(); return true;
  }
  putBack(o) {
    if (!o.userData.out) return; o.userData.out = false; this.bloom.root.attach(o);
    if (o.userData.open) { o.userData.open.visible = false; o.userData.body.visible = true; }
    this.fly(o, this.exploded(o), o.userData.quat, 1, 0.7, () => { this.applyClip(); }); this.syncSection(); this.report();
  }
  /** Gắp cả một vòng (hoặc tất cả), lần lượt từng cái. */
  pluckWhorl(w) { const l = this.bloom.organs.filter((o) => (!w || o.userData.organ.w === w) && !o.userData.out && !o.userData.organ.fixed).sort((a, b) => ORDER.indexOf(a.userData.organ.w) - ORDER.indexOf(b.userData.organ.w)); l.forEach((o, i) => setTimeout(() => !this.dead && this.bloom.organs.includes(o) && this.pluck(o, true), i * Math.min(90, 1400 / l.length))); return l.length; }
  reset() { this.bloom.organs.forEach((o) => this.putBack(o)); this.view('hoa'); }
  clearMarks() { this.marks.children.slice().forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }); this.fit = null; }
  drawBoard() {
    this.clearMarks(); const H = BH / this.rows.length, line = new THREE.MeshBasicMaterial({ color: 0xb6c2cf });
    this.rows.forEach((w, i) => { const y = BH / 2 - i * H, t = textSprite(this.labels[w] || w, '#334155'); t.position.set(-BW / 2 + 0.02, y - 0.24, 0.02); this.marks.add(t); if (i) { const l = new THREE.Mesh(new THREE.PlaneGeometry(BW, 0.02), line.clone()); l.position.set(0, y, 0.0); this.marks.add(l); } });
  }
  fly(o, pos, quat, s, dur, done) {
    this.anims = this.anims.filter((a) => a.o !== o); const p0 = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.x, lift = dur > 0.5 ? 1.2 / (o.parent === this.board ? 1 : this.k) : 0.3;
    this.anims.push({ o, t: 0, dur, step: (e) => { o.position.lerpVectors(p0, pos, e); o.position.z += Math.sin(Math.PI * e) * lift; o.quaternion.slerpQuaternions(q0, quat, e); o.scale.setScalar(s0 + (s - s0) * e); }, done });
  }

  // ── tách tầng và bổ dọc ────────────────────────────────────────────────
  exploded(o) {
    const g = o.userData.organ, r = this.rows.indexOf(g.w), p = o.userData.pos.clone(); if (r < 0 || !this.explodeV) return p;
    const S = this.bloom.size, e = this.explodeV, th = g.th * Math.PI / 180, out = g.fused || !g.ang ? 0 : 0.1;
    p.y += e * S * 0.42 * (r - (this.rows.length - 1) * 0.35); p.x += Math.sin(th) * e * S * out; p.z -= Math.cos(th) * e * S * out; return p;
  }
  explode(v) { this.explodeV = v; this.bloom.organs.forEach((o) => { if (!o.userData.out) o.position.copy(this.exploded(o)); }); this.syncSection(); this.dirty = true;
    if (!this.board.visible && !this.cutOn) { // hoa giãn ra tới đâu thì lùi máy tới đó, giữ nguyên hướng đang nhìn
      const f = Math.tan(this.cam.fov * Math.PI / 360), H = this.el.clientHeight || 1, dir = this.cam.position.clone().sub(this.ctl.target).normalize(), [t, d] = this.khung(dir, f, this.cam.aspect, H / (H - this.pad));
      this.anims = this.anims.filter((x) => x.o !== 'cam'); this.ctl.target.copy(t); this.cam.position.copy(t).addScaledVector(dir, d);
    }
  }
  cut(on) { this.cutOn = on; this.applyClip(); if (on) this.view('catdoc'); else this.view(this.board.visible ? 'cahai' : 'hoa'); }
  applyClip() { this.bloom.organs.forEach((o) => { if (o.userData.out) return; o.traverse((m) => { if (m.material) { m.material.clippingPlanes = this.cutOn ? [this.plane] : null; m.material.clipShadows = true; m.material.needsUpdate = true; } }); }); this.syncSection(); }
  syncSection() {
    const b = this.bloom, g = b.organs.find((o) => o.userData.organ.w === 'G' && !o.userData.out);
    b.section.visible = this.cutOn && !!g; if (g) b.section.position.copy(this.exploded(g)).sub(g.userData.pos); this.dirty = true;
  }

  // ── máy quay ───────────────────────────────────────────────────────────
  /** Khung nhìn ôm vừa bông hoa theo hướng dir: đo trên chính các đỉnh lưới, có tính phối cảnh. */
  khung(dir, f, a, kh) {
    const d = dir.clone().normalize(), X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), Y = new THREE.Vector3().crossVectors(d, X), p = new THREE.Vector3(), P = [];
    this.pivot.updateWorldMatrix(true, true);
    this.bloom.organs.forEach((o) => { const g = o.userData; if (g.organ.w === 'S' || g.out) return; (g.body || o).traverse((m) => { const q = m.isMesh && m.geometry.attributes.position; if (q) for (let i = 0, n = Math.max(1, Math.floor(q.count / 700)); i < q.count; i += n) { p.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); P.push([p.dot(X), p.dot(Y), p.dot(d)]); } }); });
    const mid = (k) => { let lo = 1e9, hi = -1e9; P.forEach((q) => { lo = Math.min(lo, q[k]); hi = Math.max(hi, q[k]); }); return (lo + hi) / 2; }, x = mid(0), y = mid(1); let far = 1;
    P.forEach((q) => { far = Math.max(far, Math.abs(q[0] - x) * 1.1 / f / a + q[2], Math.abs(q[1] - y) * 1.1 * kh / f + q[2]); });
    return [X.multiplyScalar(x).addScaledVector(Y, y), far];
  }
  view(name, now) {
    this.placeBoard(); const f = Math.tan(this.cam.fov * Math.PI / 360), a = this.cam.aspect, H = this.el.clientHeight || 1, kh = H / (H - this.pad), fit = (w, h) => Math.max(h / 2 / f * kh, w / 2 / f / a);
    let t = new THREE.Vector3(), d, dir = new THREE.Vector3(0.12, 0.2, 1);
    if (name === 'hoa') { if (this.bloom.dir) dir.set(...this.bloom.dir); [t, d] = this.khung(dir, f, a, kh); }
    else if (name === 'tren') { d = fit(8, 8); dir = new THREE.Vector3(0, 1, 0.001).applyEuler(this.pivot.rotation); }
    else if (name === 'nghieng') { d = fit(9, 9); dir = new THREE.Vector3(1, 0.05, 0.1); }
    else if (name === 'catdoc') { d = fit(9, 9); dir = new THREE.Vector3(1, 0.12, 0.16); }
    else if (name === 'bau') { const G = this.bloom.organs.find((o) => o.userData.organ.w === 'G'); this.bloom.root.updateWorldMatrix(true, true); const s = this.bloom.section, c = new THREE.Box3(); if (s.children.length && !G?.userData.out) { s.traverse((m) => { if (m.geometry) c.union(new THREE.Box3().setFromObject(m)); }); c.getCenter(t); d = Math.max(0.9, fit(...(() => { const z = c.getSize(new THREE.Vector3()); return [Math.max(z.y, z.z) * 1.9, Math.max(z.y, z.z) * 1.9]; })())); } else d = fit(8, 8); dir = new THREE.Vector3(1, 0.12, 0.16); }
    else if (name === 'khay') { t = this.board.position.clone(); d = fit(BW + 1, BH + 1); dir = new THREE.Vector3(0, 0.02, 1); }
    else { t = this.board.position.clone().multiplyScalar(0.5); if (this.wide) t.x = 4.1; d = this.wide ? fit(17, 9.5) : fit(9, 19); dir = new THREE.Vector3(0, 0.05, 1); }
    const p = t.clone().add(dir.normalize().multiplyScalar(d)); this.viewName = name;
    if (now) { this.cam.position.copy(p); this.ctl.target.copy(t); this.ctl.update(); return; }
    const p0 = this.cam.position.clone(), t0 = this.ctl.target.clone(); this.anims = this.anims.filter((x) => x.o !== 'cam');
    this.anims.push({ o: 'cam', t: 0, dur: 0.8, step: (e) => { this.cam.position.lerpVectors(p0, p, e); this.ctl.target.lerpVectors(t0, t, e); } });
  }
  setTool(t) { this.tool = t; }
  image() { this.renderer.render(this.scene, this.cam); return this.renderer.domElement.toDataURL('image/png'); }

  loop(now) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.15, (now - (this.last || now)) / 1000); this.last = now;
    if (this.anims.length) { this.dirty = true; const fin = []; this.anims.slice().forEach((a) => { a.t += dt / a.dur; a.step(ease(Math.min(1, a.t))); if (a.t >= 1) fin.push(a); }); this.anims = this.anims.filter((a) => !fin.includes(a)); fin.forEach((a) => a.done?.()); }
    this.ctl.update(); if (!this.dirty || !this.bloom) return; this.dirty = false;
    this.bloom.root.updateWorldMatrix(true, false); this.plane.set(new THREE.Vector3(-1, 0, 0), 0).applyMatrix4(this.bloom.root.matrixWorld);
    this.renderer.render(this.scene, this.cam);
    const d = this.cam.position.distanceTo(this.ctl.target), pxPerUnit = this.el.clientHeight / (2 * d * Math.tan(this.cam.fov * Math.PI / 360)); this.cb.onScale?.(pxPerUnit * this.k);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.ctl.dispose(); this.env.dispose(); clearTex(); this.renderer.dispose(); this.renderer.forceContextLoss?.(); this.renderer.domElement.remove(); }
}

window.TiziaFlowerLab = { create: (el, cb) => new FlowerLab(el, cb) };
window.dispatchEvent(new Event('tizia-flower-lab'));
