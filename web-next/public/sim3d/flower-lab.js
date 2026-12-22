// ─────────────────────────────────────────────────────────────────────────
// Bàn mổ hoa 3D: xoay, chạm nhận diện, kẹp gắp từng bộ phận ra bảng, tách tầng,
// bổ dọc. Trang React điều khiển qua window.TiziaFlowerLab.create(el, callbacks).
// Chỉ vẽ lại khi có thay đổi để máy yếu và điện thoại không nóng.
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildFlower } from './flowers.js';

const VIEW = 6;                       // hoa luôn được phóng về ~6 đơn vị cảnh
const ORDER = ['E', 'B', 'K', 'P', 'C', 'A', 'D', 'G'];
const BW = 7.2, BH = 8.4;             // bảng gắn bộ phận đã tách
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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
    r.toneMapping = THREE.LinearToneMapping; r.toneMappingExposure = 0.7; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.localClippingEnabled = true;
    r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; el.appendChild(r.domElement);
    const s = this.scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
    this.env = pm.fromScene(new RoomEnvironment(r), 0.04).texture; s.environment = this.env; pm.dispose();
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
    const key = new THREE.DirectionalLight(0xfff3df, 1.75); key.position.set(6, 11, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    const rim = new THREE.DirectionalLight(0xbfd8ff, 0.7); rim.position.set(-7, 5, -8);
    s.add(key, rim, new THREE.HemisphereLight(0xeaf2ff, 0x6b6a5c, 0.55));
    this.pivot = new THREE.Group(); s.add(this.pivot);
    this.board = new THREE.Group(); s.add(this.board); this.board.visible = false;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.5, BH + 0.5, 0.14), new THREE.MeshStandardMaterial({ color: 0x1d2b3a, roughness: 0.9, envMapIntensity: 0.4 }));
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
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.wide = w / h > 1.15; this.placeBoard(); this.dirty = true;
  }
  placeBoard() { this.board.position.set(this.wide ? 8.2 : 0, this.wide ? 0 : -9.4, 0); }

  load(id, labels = {}) {
    if (this.bloom) { this.pivot.remove(this.bloom.root); [this.bloom.root, ...this.bloom.organs].forEach((o) => { o.removeFromParent(); o.traverse((m) => { m.geometry?.dispose(); [].concat(m.material || []).forEach((k) => k.dispose()); }); }); }
    this.anims = []; this.labels = labels; this.sel = null; this.lit = null; this.cutOn = false; this.explodeV = 0; this.clearMarks(); this.board.visible = false;
    const b = this.bloom = buildFlower(id); this.k = VIEW / b.size;
    b.root.scale.setScalar(this.k); this.pivot.rotation.set(b.tilt * Math.PI / 180, 0, 0); this.pivot.position.set(0, 0, 0); this.pivot.add(b.root);
    b.root.position.copy(b.center).multiplyScalar(-this.k);
    b.organs.forEach((o) => {
      const seen = new Map(); o.userData.pos = o.position.clone(); o.userData.quat = o.quaternion.clone(); o.userData.out = false;
      o.traverse((m) => { if (!m.material) return; m.userData.organ = o; if (!seen.has(m.material)) { const c = m.material.clone(); c.userData.e = c.emissiveIntensity ?? 0; seen.set(m.material, c); } m.material = seen.get(m.material); });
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
    this.clearMarks(); const H = BH / this.rows.length, line = new THREE.MeshBasicMaterial({ color: 0x3d5166 });
    this.rows.forEach((w, i) => { const y = BH / 2 - i * H, t = textSprite(this.labels[w] || w, '#cbd5e1'); t.position.set(-BW / 2 + 0.02, y - 0.24, 0.02); this.marks.add(t); if (i) { const l = new THREE.Mesh(new THREE.PlaneGeometry(BW, 0.02), line.clone()); l.position.set(0, y, 0.0); this.marks.add(l); } });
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
  explode(v) { this.explodeV = v; this.bloom.organs.forEach((o) => { if (!o.userData.out) o.position.copy(this.exploded(o)); }); this.syncSection(); this.dirty = true; }
  cut(on) { this.cutOn = on; this.applyClip(); if (on) this.view('catdoc'); else this.view(this.board.visible ? 'cahai' : 'hoa'); }
  applyClip() { this.bloom.organs.forEach((o) => { if (o.userData.out) return; o.traverse((m) => { if (m.material) { m.material.clippingPlanes = this.cutOn ? [this.plane] : null; m.material.clipShadows = true; m.material.needsUpdate = true; } }); }); this.syncSection(); }
  syncSection() {
    const b = this.bloom, g = b.organs.find((o) => o.userData.organ.w === 'G' && !o.userData.out);
    b.section.visible = this.cutOn && !!g; if (g) b.section.position.copy(this.exploded(g)).sub(g.userData.pos); this.dirty = true;
  }

  // ── máy quay ───────────────────────────────────────────────────────────
  view(name, now) {
    this.placeBoard(); const f = Math.tan(this.cam.fov * Math.PI / 360), a = this.cam.aspect, fit = (w, h) => Math.max(h / 2 / f, w / 2 / f / a);
    let t = new THREE.Vector3(), d, dir = new THREE.Vector3(0.12, 0.2, 1);
    if (name === 'hoa') d = fit(8, 8);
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
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.ctl.dispose(); this.env.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss?.(); this.renderer.domElement.remove(); }
}

window.TiziaFlowerLab = { create: (el, cb) => new FlowerLab(el, cb) };
window.dispatchEvent(new Event('tizia-flower-lab'));
