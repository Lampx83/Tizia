// ─────────────────────────────────────────────────────────────────────────
// Khung chung của Phòng thí nghiệm 3D (/thi-nghiem/<bài>).
// Mỗi bài là một hàm (L) => { cam, look, controls, goals, read, set, tick, pick }.
//   controls: núm điều khiển (range | choice | toggle | button)
//   goals:    việc cần làm, tự kiểm bằng ok()
//   read():   [[nhãn, giá trị], …] hiện ở góc trên
// ─────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { tuHaDoNet } from './do-net.js?v=1';

export const { PI, sin, cos, tan, atan2, sqrt, abs, min, max, round, floor, ceil, hypot, exp } = Math;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
export const so = (v, d = 1) => (Number.isFinite(v) ? v : 0).toFixed(d).replace('.', ',');
export { THREE };

const FILES = { 'quang-hop': 'sinh-hoc', 'phan-bao': 'sinh-hoc', 'nhuom-gram': 'sinh-hoc', 'pin-galvani': 'hoa-li', 'don-bay': 'hoa-li', 'tuong-lua': 'he-thong', 'can-bang-tai': 'he-thong', 'chi-muc': 'he-thong', 'cung-cau': 'kinh-te', 'can-ke-toan': 'kinh-te', 'hoa-von': 'kinh-te', 'lai-kep': 'kinh-te', 'chuoi-cung-ung': 'van-hanh', 'day-chuyen': 'van-hanh', 'qua-duong': 'be-hoc', 'dong-ho': 'be-hoc', 'phan-so': 'be-hoc', 'xep-khoi': 'be-hoc', 'bach-dang': 'su-dia', 'dia-hinh': 'su-dia', 'may-phat-dien': 'kham-pha', 'sac-khong-day': 'sac-khong-day', 'dong-co-dien': 'dong-co', 'bien-ap': 'bien-ap', 'song-dien-tu': 'song', 'phu-song': 'song', 'may-mri': 'mri', 'xac-suat': 'kham-pha', 'do-huyet-ap': 'duoc', 'truyen-dich': 'duoc', 'hut-thuoc': 'duoc', 'pha-loang': 'duoc', 'cap-phat': 'duoc', 'con-lac-lo-xo': 'lo-xo', 'va-cham': 'va-cham', 'chat-khi': 'chat-khi', 'song-co': 'song-co', 'kim-loai': 'kim-loai', 'thau-kinh': 'thau-kinh', 'mang-te-bao': 'mang-te-bao', 'xung-than-kinh': 'xung-than-kinh', 'con-lac': 'vat-li', 'nem-xien': 'vat-li', 'quang-dien': 'vat-li', 'mach-dien': 'vat-li', 'khuc-xa': 'vat-li', 'phan-tu': 'hoa-sinh', 'nguyen-tu': 'hoa-sinh', 'the-chat': 'hoa-sinh', 'te-bao': 'hoa-sinh', adn: 'hoa-sinh', 'cay-lon': 'hoa-sinh', 'trai-dat': 'vu-tru', 'he-mat-troi': 'vu-tru', 'hinh-khoi': 'vu-tru', 'goi-tin': 'cntt', 'mang-no-ron': 'cntt', 'lap-may-tinh': 'may-tinh', 'sua-may-tinh': 'may-tinh', 'san-xuat-chip': 'chip', 'lap-mang': 'mang', 'sap-xep': 'thuat-toan', 'tim-duong': 'thuat-toan', 'thap-ha-noi': 'thuat-toan', 'giai-phau': 'y-khoa', 'tim-dap': 'y-khoa', 'nghe-tim-phoi': 'y-khoa', 'rua-tay': 'y-khoa', 'ep-tim': 'cuu-nan', 'chua-chay': 'cuu-nan', 'cuu-duoi': 'thoat-hiem', 'dong-dat': 'thoat-hiem', 'thoat-khoi': 'thoat-hiem', 'bao-ho': 'an-toan', 'hoc-di-vat': 'an-toan', 'dan-piano': 'nghe-thuat', 'nan-gom': 'nghe-thuat', 'nem-ro': 'nghe-thuat', 'giao-tiep-san-bay': 'giao-tiep', 'giao-tiep-nha-hang': 'giao-tiep', 'giao-tiep-khach-san': 'giao-tiep', 'giao-tiep-hoi-duong': 'giao-tiep', 'giao-tiep-mua-sam': 'giao-tiep', 'giao-tiep-phong-van': 'giao-tiep', 'giao-tiep-kham-benh': 'giao-tiep', 'giao-tiep-lam-quen': 'giao-tiep', 'nong-trai': 'tre-em', 'do-vat': 'tre-em', 'lai-xe': 'lai-xe' };

export async function createLab(root, id, data, cb = {}) {
  const make = (await import(`./${FILES[id]}.js?v=2`))[id.replace(/-(\w)/g, (_, c) => c.toUpperCase())];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; p?.append(e); return e; };
  root.replaceChildren(); const view = el('div', 'tn-view', root), hud = el('div', 'tn-hud', root), dock = el('div', 'tn-dock', root), goalBox = el('div', 'tn-goal', root), note = el('div', 'tn-note', root); note.hidden = true; note.setAttribute('role', 'status'); goalBox.setAttribute('role', 'status');
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); R.setPixelRatio(min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; view.append(R.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.02, 600), ctl = new OrbitControls(cam, R.domElement), offs = [], v = {}; ctl.enableDamping = true; ctl.enablePan = false; ctl.maxPolarAngle = PI * 0.53;
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };

  const L = {
    THREE, scene, cam, ctl, R, v, data: data || {}, calm, root, on, don: (f) => { offs.push(f); },
    /** Nền và ánh sáng: 'sang' phòng thí nghiệm, 'toi' vũ trụ hoặc phòng tối, 'troi' ngoài trời. */
    stage(kind = 'sang', { floor: fl = 0, size = 3, color } = {}) {
      const bg = color || { sang: '#e6edf0', toi: '#0c121c', troi: '#cfe6f2' }[kind]; scene.background = new THREE.Color(bg); root.dataset.tone = kind === 'toi' ? 'toi' : 'sang'; scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(R), 0.04).texture;
      const amb = new THREE.HemisphereLight(kind === 'toi' ? '#5b7396' : '#ffffff', kind === 'toi' ? '#10151f' : '#c4bfae', kind === 'toi' ? 0.35 : 0.5), key = new THREE.DirectionalLight(kind === 'troi' ? '#fff0d4' : '#ffffff', kind === 'toi' ? 1.1 : 2); key.position.set(size * 0.9, size * 2, size * 1.2); key.castShadow = true; key.shadow.mapSize.setScalar(2048); Object.assign(key.shadow.camera, { left: -size * 1.6, right: size * 1.6, top: size * 1.6, bottom: -size * 1.6, near: size * 0.1, far: size * 6 }); key.shadow.normalBias = size * 0.006; key.shadow.radius = 4; scene.add(amb, key); L.key = key; L.amb = amb;
      if (fl !== null) { const g = new THREE.Mesh(new THREE.CircleGeometry(size * 14, 64), new THREE.MeshStandardMaterial({ color: kind === 'toi' ? '#131b28' : kind === 'troi' ? '#9cc56d' : '#dbe3e6', roughness: 0.9 })); g.rotation.x = -PI / 2; g.position.y = fl; g.receiveShadow = true; scene.add(g); scene.fog = new THREE.Fog(bg, size * 5, size * 13); L.floor = g; } return L;
    },
    mat: (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o }),
    glass: (color = '#dff1f5', o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.06, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, ...o }),
    glow: (color, o = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }),
    mesh(geo, m, x = 0, y = 0, z = 0, parent = scene) { const e = new THREE.Mesh(geo, typeof m === 'string' ? L.mat(m) : m); e.position.set(x, y, z); if (!e.material.transparent) e.castShadow = e.receiveShadow = true; parent.add(e); return e; },
    box: (w, h, d, m, x, y, z, p) => L.mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p), ball: (r, m, x, y, z, p) => L.mesh(new THREE.SphereGeometry(r, 36, 24), m, x, y, z, p), cyl: (r, h, m, x, y, z, p, r2 = r) => L.mesh(new THREE.CylinderGeometry(r2, r, h, 36), m, x, y, z, p),
    /** Thanh nối hai điểm. */
    rod(a, b, r, m, p = scene) { const d = b.clone().sub(a), e = L.mesh(new THREE.CylinderGeometry(r, r, 1, 16), m, 0, 0, 0, p); e.scale.y = d.length(); e.position.copy(a).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return e; },
    tube: (pts, r, m, p, n = 80, closed = false) => L.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.2), n, r, 10, closed), m, 0, 0, 0, p),
    line(n, color, p = scene, o = {}) { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, toneMapped: false, ...o })); l.frustumCulled = false; l.set = (pts) => { pts.forEach((q, i) => a.set([q.x, q.y, q.z], i * 3)); g.setDrawRange(0, pts.length); g.attributes.position.needsUpdate = true; }; p.add(l); return l; },
    /** Nhãn chữ luôn quay về người xem, cao h đơn vị. */
    label(text, h = 0.1, { color = '#14303c', bg = 'rgba(255,255,255,.92)', x = 0, y = 0, z = 0, parent = scene } = {}) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false })); s.renderOrder = 20; s.text = (t) => { if (t === s.t) return; s.t = t; const c = document.createElement('canvas'), k = c.getContext('2d'), f = "600 44px 'Inter',TiziaIcon,system-ui,sans-serif"; k.font = f; c.width = Math.ceil(k.measureText(t).width) + 40; c.height = 68; k.font = f; if (bg) { k.fillStyle = bg; k.beginPath(); k.roundRect(0, 0, c.width, 68, 20); k.fill(); } k.fillStyle = color; k.textBaseline = 'middle'; k.fillText(t, 20, 36); s.material.map?.dispose(); s.material.map = new THREE.CanvasTexture(c); s.material.map.colorSpace = THREE.SRGBColorSpace; s.material.needsUpdate = true; s.scale.set(h * c.width / 68, h, 1); }; s.text(text); s.position.set(x, y, z); parent.add(s); return s;
    },
    tex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.ctx = c.getContext('2d'); return t; },
    /** Đồ thị nhỏ trong bảng điều khiển: push(y) thêm điểm. */
    chart(label, { lo, hi, n = 240, color = '#1f7a8c' }) { const w = el('figure', 'tn-chart', dock), cv = el('canvas', '', w); el('figcaption', '', w, label); cv.width = 520; cv.height = 150; const x = cv.getContext('2d'), a = []; return { lo, hi, clear() { a.length = 0; }, push(y) { a.push(y); if (a.length > n) a.shift(); x.clearRect(0, 0, 520, 150); x.strokeStyle = 'rgba(120,145,155,.45)'; x.lineWidth = 1.5; const Y = (q) => 142 - 134 * (q - this.lo) / (this.hi - this.lo); x.beginPath(); x.moveTo(0, Y(clamp(0, this.lo, this.hi))); x.lineTo(520, Y(clamp(0, this.lo, this.hi))); x.stroke(); x.strokeStyle = color; x.lineWidth = 3.5; x.lineJoin = 'round'; x.beginPath(); a.forEach((q, i) => x.lineTo(i / (n - 1) * 520, Y(q))); x.stroke(); } }; },
    say(t, ms = 3200) { note.textContent = t; note.hidden = !t; clearTimeout(say); if (ms && t) say = setTimeout(() => { note.hidden = true; }, ms); },
    /** Đổi giá trị núm từ trong bài. */
    put(k, val) { v[k] = val; ui[k]?.(val); def.set?.(k, val); },
    speak(t, lang = 'vi-VN') { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = lang; u.rate = 0.9; const q = speechSynthesis.getVoices().find((a) => a.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2).toLowerCase())); if (q) u.voice = q; speechSynthesis.speak(u); } catch { /* máy không có giọng đọc */ } },
    goalsDone: 0,
  };
  let say = 0; const ui = {}, def = make(L); (def.controls || []).forEach((c) => { v[c.id] ??= c.value; });

  // ── bảng điều khiển ──
  const rows = el('div', 'tn-rows'); dock.prepend(rows);
  for (const c of def.controls || []) {
    if (c.type === 'button') { const b = el('button', 'tn-btn' + (c.main ? ' tn-main' : ''), rows, c.label); b.type = 'button'; b.onclick = () => { def.set?.(c.id, true); goals(); }; ui[c.id] = (t) => { if (typeof t === 'string') b.textContent = t; }; ui[c.id].el = b; continue; }
    const r = el('div', 'tn-row', rows); r.dataset.num = c.id;
    if (c.type === 'range') { const h = el('label', 'tn-lab', r), n = el('span', '', h, c.label), o = el('output', '', h), i = el('input', '', r); n.className = 'tn-name'; i.type = 'range'; Object.assign(i, { min: c.min, max: c.max, step: c.step ?? 0.01 }); i.id = `tn-${c.id}`; h.htmlFor = i.id; const show = () => { o.textContent = `${c.fmt ? c.fmt(v[c.id]) : so(v[c.id], c.digits ?? 1)}${c.unit ? ' ' + c.unit : ''}`; i.style.setProperty('--p', `${(v[c.id] - c.min) / (c.max - c.min) * 100}%`); }; i.value = v[c.id]; show(); i.oninput = () => { v[c.id] = +i.value; show(); def.set?.(c.id, v[c.id]); goals(); }; ui[c.id] = (q) => { i.value = q; show(); }; }
    else if (c.type === 'choice') { if (c.label) el('span', 'tn-lab', r, c.label); const w = el('div', 'tn-choice', r); w.setAttribute('role', 'group'); if (c.label) w.setAttribute('aria-label', c.label); const bs = c.options.map(([k, t]) => { const b = el('button', '', w, t); b.type = 'button'; b.onclick = () => { v[c.id] = k; mark(); def.set?.(c.id, k); goals(); }; return [k, b]; }), mark = () => bs.forEach(([k, b]) => b.setAttribute('aria-pressed', k === v[c.id])); mark(); ui[c.id] = mark; }
    else { const b = el('button', 'tn-toggle', r, c.label), mark = () => b.setAttribute('aria-pressed', !!v[c.id]); b.type = 'button'; mark(); b.onclick = () => { v[c.id] = !v[c.id]; mark(); def.set?.(c.id, v[c.id]); goals(); }; ui[c.id] = mark; }
  }
  root.dataset.dock = (def.controls || []).every((c) => c.type === 'button') && !dock.querySelector('.tn-chart') ? 'nho' : ''; L.ui = ui; if (!rows.children.length) rows.remove(); if (!dock.children.length) dock.hidden = true;
  const cells = []; const read = () => { (def.read?.() || []).forEach(([k, t], i) => { let c = cells[i]; if (!c) { const w = el('div', 'tn-cell', hud); c = cells[i] = [el('span', '', w), el('b', '', w)]; } if (c[0].textContent !== k) c[0].textContent = k; if (c[1].textContent !== t) c[1].textContent = t; }); while (cells.length > (def.read?.() || []).length) { cells.pop()[0].parentNode.remove(); } };
  const G = def.goals || [], t0 = Date.now(); let gi = 0, gw = 0; const showGoal = () => { goalBox.hidden = !G.length; goalBox.classList.toggle('done', gi >= G.length); goalBox.replaceChildren(); if (G.length > 8) el('span', 'tn-dem', goalBox, `${min(gi + 1, G.length)}/${G.length}`); else el('span', 'tn-dots', goalBox).innerHTML = G.map((_, i) => `<i class="${i < gi ? 'on' : ''}"></i>`).join(''); el('b', '', goalBox, gi >= G.length ? 'Đã làm xong cả bài' : typeof G[gi].text === 'function' ? G[gi].text() : G[gi].text); };
  L.showGoal = showGoal; const goals = () => { if (gi >= G.length || gw) return; if (G[gi].ok()) { goalBox.classList.add('ok'); gw = setTimeout(() => { gw = 0; goalBox.classList.remove('ok'); gi++; L.goalsDone = gi; G[gi]?.start?.(); showGoal(); if (gi >= G.length) cb.done?.({ total: G.length, ms: Date.now() - t0 }); }, 1100); } }; showGoal(); G[0]?.start?.();

  // ── khung nhìn ──
  cam.position.set(...def.cam); ctl.target.set(...(def.look || [0, 0, 0])); if (def.fov) cam.fov = def.fov; const D0 = cam.position.distanceTo(ctl.target); ctl.minDistance = D0 * (def.near || 0.45); ctl.maxDistance = D0 * (def.far || 1.7); if (def.fixed) ctl.enabled = false; let touched = false; ctl.addEventListener('start', () => { touched = true; });
  const fit = () => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!touched && !def.fixed) { const k = max(1, (def.wide || 1.25) / cam.aspect); cam.position.sub(ctl.target).setLength(D0 * k).add(ctl.target); ctl.maxDistance = D0 * k * (def.far || 1.7); } def.resize?.(w, h); }; const ro = new ResizeObserver(fit); ro.observe(view); fit();
  const ray = new THREE.Raycaster(), mp = new THREE.Vector2(); let dn = null; const hits = (e) => { const b = R.domElement.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(mp, cam); return ray.intersectObjects(def.picks?.() || [], true); }; L.ray = ray;
  const own = (o) => { while (o && o.userData.id === undefined) o = o.parent; return o; };
  on(R.domElement, 'pointerdown', (e) => { dn = [e.clientX, e.clientY]; }); on(R.domElement, 'pointerup', (e) => { if (!dn || hypot(e.clientX - dn[0], e.clientY - dn[1]) > 8 || !def.pick) return; const h = hits(e)[0]; def.pick(h ? own(h.object) : null, h); goals(); }); on(R.domElement, 'pointermove', (e) => { if (e.pointerType === 'touch' || e.buttons || !def.picks) return; const h = hits(e)[0], o = h && own(h.object); R.domElement.style.cursor = o ? 'pointer' : 'grab'; def.hover?.(o); });
  const net = tuHaDoNet(R.getPixelRatio()); L.net = net;   // máy chậm thì tự giảm độ nét, giữ thao tác mượt
  let raf = 0, last = 0, T = 0, seen = true, acc = 0; const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; }); io.observe(view);
  const frame = (ms) => { raf = requestAnimationFrame(frame); if (!seen || document.hidden) { last = 0; return; } if (last) { const n = net.buoc(ms - last); if (n) { R.setPixelRatio(n); def.resize?.(view.clientWidth, view.clientHeight); } } const dt = last ? min(0.05, (ms - last) / 1000 || 0) : 0; last = ms; L.advance(dt); };
  L.advance = (dt) => { T += dt; def.tick?.(dt, T); acc += dt; if (acc > 0.12) { acc = 0; read(); goals(); } if (ctl.enabled) ctl.update(); def.render ? def.render() : R.render(scene, cam); };
  L.dau?.(); L.advance(0); read(); raf = requestAnimationFrame(frame); window.__lab = L;
  L.dispose = () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); clearTimeout(say); clearTimeout(gw); offs.forEach((f) => f()); def.dispose?.(); try { speechSynthesis.cancel(); } catch { /* không có giọng đọc */ } scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { for (const q in m) m[q]?.isTexture && m[q].dispose(); m.dispose(); }); }); scene.environment?.dispose(); ctl.dispose(); R.dispose(); root.replaceChildren(); };
  return L;
}
