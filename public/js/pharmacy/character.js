// ── Khách hàng trong nhà thuốc 3D ─────────────────────────────────────────────
// Mẫu người Microsoft Rocketbox (MIT) ở /sim3d/nguoi, có khẩu hình và nét mặt.
// Hỗ trợ: click-để-đi trên sàn + WASD, xoay mặt theo hướng đi, camera bám lưng,
// va chạm AABB với quầy/tủ, nhắc tương tác khi lại gần, cầm hộp thuốc, ngồi ghế,
// tư thế và nét mặt theo cảm xúc, đổi màu da, tóc, áo, bệnh lý ngoài da.
import * as THREE from 'three';
import { nguoi, songNguoi, voi, net } from '/sim3d/nguoi/nguoi.js?v=1';
import { walkPose } from '../3d/kit.js?v=2';

// Mỗi người: giới, và chỗ da hở trên thân (tay: |x| từ đâu ra bàn tay ở tư thế dang tay của mẫu; chan: da chân dưới y này; co: [cổ từ y, nửa bề ngang]; ao: gấu áo)
export const KHACH = {
  'ban-hang': { ten: 'Chị nội trợ', nu: 1, tay: 0.53, co: [1.41, 0.05] }, 'me-bau': { ten: 'Chị áo tím', nu: 1, tay: 0, ao: 0.8 }, 'sinh-vien': { ten: 'Nữ sinh viên', nu: 1, tay: 0.53, chan: 0.62 }, 'bac-si': { ten: 'Bác sĩ', nu: 1, tay: 0.53, ao: 0.4 },
  tho: { ten: 'Anh công nhân', tay: 0.42, ao: 0.86 }, 'thanh-nien': { ten: 'Thanh niên', tay: 0.6, ao: 0.89 }, 'phong-van': { ten: 'Anh văn phòng', tay: 0.6, ao: 0.86, co: [1.5, 0.05] }
};
/** Tên người từ lựa chọn đã lưu; đường dẫn mẫu cũ (Masculine/Feminine) quy về nam/nữ. */
export const tenKhach = (x) => (KHACH[x] ? x : /feminine/i.test(x || '') ? 'ban-hang' : 'tho');
// m = nhân, l = kéo về trắng. 6 (mặc định) là màu da gốc của mẫu.
const SKIN_TONES = [{ m: [0.9, 0.87, 0.84], l: 0 }, { m: [1.04, 1.03, 1.02], l: 0.06 }, { m: [1.08, 1.06, 1.05], l: 0.14 }, { m: [0.72, 0.62, 0.54], l: 0 }, { m: [0.46, 0.35, 0.28], l: 0 }, { m: [0.26, 0.18, 0.14], l: 0 }, { m: [1, 1, 1], l: 0 }];
const HAIR_COLORS = { gray: '#c8c5c1', brown: '#6b4026', blonde: '#c9a460', black: '#14110f' };
const BENH = { none: 0, jaundice: 1, pallor: 2, flush: 3, cyanosis: 4, rash: 5, hives: 6, bruise: 7 };

// Toạ độ trong tệp GLB nén về −1…1; vDa đổi lại ra mét ở tư thế dang tay của mẫu.
const DAU = `varying vec3 vDa; uniform vec3 uNhan, uToc, uAo; uniform vec2 uCoDa; uniform float uSang, uBenh, uTay, uChan, uGau, uCoToc, uCoAo, uCo;
float bam3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gon3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(bam3(i), bam3(i + vec3(1,0,0)), f.x), mix(bam3(i + vec3(0,1,0)), bam3(i + vec3(1,1,0)), f.x), f.y), mix(mix(bam3(i + vec3(0,0,1)), bam3(i + vec3(1,0,1)), f.x), mix(bam3(i + vec3(0,1,1)), bam3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const MAU = (loai) => `{ vec3 c = diffuseColor.rgb; float sg = dot(c, vec3(.3, .59, .11)), da = smoothstep(.015, .07, c.r - c.b) * smoothstep(.05, .14, c.r);
${loai === 'body' ? 'da *= max(max(step(uTay, abs(vDa.x)), step(vDa.y, uChan)), step(uCoDa.x, vDa.y) * step(abs(vDa.x), uCoDa.y)); da *= smoothstep(0., .02, c.g - c.b);' : ''}
${loai === 'op' ? 'da = 0.;' : ''}
vec3 d = c * uNhan; d += (1. - d) * uSang;
if (uBenh > .5) { float dom = uBenh > 6.5 ? smoothstep(.7, .78, gon3(vDa * 17. + 3.)) : uBenh > 5.5 ? smoothstep(.62, .67, max(gon3(vDa * 30.), gon3(vDa * 52. + 5.) * .96)) : smoothstep(.66, .74, gon3(vDa * 120.));
  if (uBenh < 1.5) d *= vec3(1.06, .94, .42); else if (uBenh < 2.5) d = mix(d, vec3(dot(d, vec3(.34))) * vec3(1.12, 1.12, 1.08), .55) * 1.12; else if (uBenh < 3.5) d *= vec3(1.12, .7, .62);
  else if (uBenh < 4.5) d *= vec3(.62, .68, .92); else if (uBenh < 5.5) d = mix(d, d * vec3(1.1, .5, .44), dom); else if (uBenh < 6.5) d = mix(d * vec3(1.03, .93, .9), d * vec3(1.14, .52, .46), dom); else d = mix(d, d * vec3(.55, .4, .62), dom); }
c = mix(c, d, da);
${loai === 'body' ? 'if (uCoAo > .5) c = mix(c, uAo * (.3 + 1.05 * smoothstep(0., .5, sg)), (1. - da) * smoothstep(uGau - .015, uGau + .015, vDa.y));' : 'if (uCoToc > .5) { float t = (1. - smoothstep(.05, .12, sg)) * (1. - da) * step(uCo + .1, vDa.y); ' + (loai === 'op' ? 't = step(uCo - .1, vDa.y);' : 't *= max(step(vDa.z, uCo > 1.45 ? .055 : .0), max(step(uCo + (uCo > 1.45 ? .24 : .22), vDa.y), step(.052, abs(vDa.x))));') + ' c = mix(c, uToc * (.35 + 5. * min(sg, .16)), t); }'}
diffuseColor.rgb = c; }`;

export async function createCharacter(ctx) {
  const {
    scene, camera, controls, canvas,
    colliders = [], bounds = null,
    spawn = { x: 0, z: 3.0, heading: Math.PI },
    interactables = [],
    onPrompt = null
  } = ctx;

  const ten = tenKhach(ctx.avatarUrl), loai = KHACH[ten], p = nguoi(ten), u = p.userData; u.haChan = false;
  await u.xong; if (!u.X) throw new Error('không tải được mẫu người');

  // ── Diện mạo: tô ngay lúc vẽ nên đổi màu là thấy liền, ảnh gốc giữ nguyên ──
  const U = { uNhan: { value: new THREE.Vector3(1, 1, 1) }, uSang: { value: 0 }, uBenh: { value: 0 }, uToc: { value: new THREE.Color() }, uCoToc: { value: 0 }, uAo: { value: new THREE.Color() }, uCoAo: { value: 0 }, uTay: { value: loai.tay }, uChan: { value: loai.chan ?? -1 }, uCo: { value: loai.nu ? 1.385 : 1.455 }, uCoDa: { value: new THREE.Vector2(...(loai.co || [loai.nu ? 1.385 : 1.455, 0.085])) }, uGau: { value: loai.ao ?? 0.945 }, uCaoM: { value: u.K.cao } };
  p.traverse((o) => {
    const m = o.isMesh && o.material; if (!m || m.name === 'phu') return;
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDa; uniform float uCaoM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDa = position * uCaoM / 1.957 + vec3(0., uCaoM * .5, 0.);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DAU).replace('#include <map_fragment>', '#include <map_fragment>\n' + MAU(m.name)); };
    m.customProgramCacheKey = () => 'khach-' + m.name; m.needsUpdate = true;
  });
  let _skinTone = 0, _shirtHex = null, _condition = 'none', _hairColor = null;
  const setSkinTone = (t) => { _skinTone = Math.max(0, Math.min(SKIN_TONES.length - 1, t | 0)); const s = SKIN_TONES[_skinTone]; U.uNhan.value.set(...s.m); U.uSang.value = s.l; };
  const setShirtColor = (hex) => { _shirtHex = hex || null; U.uCoAo.value = hex ? 1 : 0; if (hex) U.uAo.value.set(hex); };
  const setSkinCondition = (c) => { _condition = c in BENH ? c : 'none'; U.uBenh.value = BENH[_condition]; };
  const setHairColor = (h) => { _hairColor = HAIR_COLORS[h] ? h : null; U.uCoToc.value = _hairColor ? 1 : 0; if (_hairColor) U.uToc.value.set(HAIR_COLORS[_hairColor]); };
  setSkinTone(ctx.skinTone || 0); setShirtColor(ctx.shirtColor); setSkinCondition(ctx.condition); setHairColor(ctx.hairColor);

  // Chiều cao người Việt: nam khoảng 1,69 m, nữ khoảng 1,59 m; thanh trượt nhân thêm.
  const CAO = loai.nu ? 1.59 : 1.69, goc = CAO / u.K.cao; p.scale.setScalar(goc);
  const root = new THREE.Group(); root.add(p); root.position.set(spawn.x, 0, spawn.z);
  let heading = spawn.heading ?? Math.PI; root.rotation.y = heading;
  let heightScale = Math.max(0.8, Math.min(1.25, ctx.heightScale || 1)); root.scale.setScalar(heightScale); scene.add(root);

  // ── Tư thế theo cảm xúc: thân (rad), đầu, nét mặt, chỗ đặt tay (toạ độ trong thân) ──
  const nu = !!loai.nu, MA = nu ? [-0.095, 1.445, 0.045] : [-0.11, 1.505, 0.095], BUNG = nu ? [-0.03, 1.08, 0.13] : [-0.03, 1.1, 0.17];
  const EXPR = {
    none: { than: 0, cong: 0, dau: [0, 0, 0], vui: 0.3 },
    pain: { xoay: -0.8, than: 0.2, cong: 0.42, dau: [0.12, 0, 0], kho: 1, cau: 0.9, phai: BUNG, trai: [0.06, BUNG[1] + 0.04, BUNG[2] + 0.01] },
    worried: { xoay: -0.85, than: 0.04, cong: 0.1, dau: [0.06, 0, 0.09], kho: 0.85, cau: 0, phai: [-0.02, 1.13, BUNG[2] + 0.06], trai: [0.05, 1.14, BUNG[2] + 0.07] },
    annoyed: { xoay: -0.3, than: 0.02, cong: 0.06, dau: [0.04, 0, -0.16], kho: 0.35, cau: 1, meo: 0.8, phai: MA },
    shy: { xoay: -0.55, than: 0.03, cong: 0.14, dau: [0.3, 0.32, 0.04], vui: 0.12, nham: 0.3, phai: [-0.02, 0.98, BUNG[2] + 0.03], trai: [0.05, 0.99, BUNG[2] + 0.04] }
  };
  const EMO_POSE = { normal: null, anxious: 'worried', hurried_grumpy: 'annoyed', shy_embarrassed: 'shy' };
  let _emotion = 'normal', _t = 0, noiDen = 0;
  const nay = { than: 0, cong: 0, x: 0, y: 0, z: 0, vui: 0.3, kho: 0, cau: 0, meo: 0, nham: 0 }, tayW = [0, 0], tayDich = [new THREE.Vector3(), new THREE.Vector3()], tam = new THREE.Vector3();

  // Ghế đẩu hiện ra dưới mông khi ngồi.
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.205, 1, 24), new THREE.MeshStandardMaterial({ color: 0x3b82a6, roughness: 0.7, metalness: 0.05 }));
  stool.castShadow = true; stool.receiveShadow = true; stool.visible = false; scene.add(stool);
  let carried = null, pha = 0, diW = 0;

  // ── Trạng thái điều khiển ──────────────────────────────────────────────────
  const pos = root.position;
  let moveTarget = null;
  let enabled = false;
  let sitting = false, sitW = 0;       // ngồi: cờ + trọng số ease
  let reaching = false, reachW = 0, reachTimer = 0;  // vươn tay
  let _expr = (ctx.expression && ctx.expression !== 'none') ? ctx.expression : null;  // biểu cảm/tư thế
  let nearInteractable = null;
  const keys = { w: false, a: false, s: false, d: false, shift: false };
  const RADIUS = 0.30, WALK_SPD = 1.35, JOG_SPD = 2.7, TURN_RATE = 9;
  const prevPos = pos.clone();

  // ── Raycast sàn cho click-để-đi ────────────────────────────────────────────
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPt = new THREE.Vector3();
  function screenToFloor(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(floorPlane, hitPt) ? hitPt.clone() : null;
  }

  // ── Va chạm: chặn nếu lọt vào AABB (đã nới theo bán kính) ──────────────────
  function blocked(x, z) {
    if (bounds && (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ)) return true;
    for (const c of colliders) {
      if (x > c.minX - RADIUS && x < c.maxX + RADIUS && z > c.minZ - RADIUS && z < c.maxZ + RADIUS) return true;
    }
    return false;
  }
  function tryMove(dx, dz) {
    // Tách trục để trượt dọc tường thay vì kẹt cứng.
    if (!blocked(pos.x + dx, pos.z)) pos.x += dx;
    if (!blocked(pos.x, pos.z + dz)) pos.z += dz;
  }

  // ── Vươn tay + cầm nắm + ngồi ──────────────────────────────────────────────
  function triggerReach() {            // vươn tay phải ra ~1s rồi thu về
    reaching = true; reachTimer = 1.1;
  }
  function toggleSit() {               // ngồi xuống / đứng dậy
    sitting = !sitting;
    if (sitting) { moveTarget = null; keys.w = keys.a = keys.s = keys.d = false; }
    return sitting;
  }
  function toggleCarry() {
    if (carried) { u.arms[1][2].remove(carried); carried.geometry.dispose(); carried.material.dispose(); carried = null; return false; }
    const g = new THREE.BoxGeometry(0.062, 0.105, 0.038);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });
    const boxMesh = new THREE.Mesh(g, m);
    boxMesh.castShadow = true;
    boxMesh.position.set(0.02, -0.1, 0.03);
    boxMesh.rotation.set(0.35, 0, 0);
    // Dải màu giữa hộp cho giống vỉ/hộp thuốc.
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.064, 0.026, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }));
    band.position.y = 0.012; boxMesh.add(band);
    u.arms[1][2].add(boxMesh); carried = boxMesh; return true;
  }

  // ── Input (chỉ tác dụng khi enabled) ───────────────────────────────────────
  function inTextField() {
    const a = document.activeElement;
    return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
  }
  function onKeyDown(e) {
    if (!enabled || inTextField()) return;
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') keys.w = true;
    else if (k === 's' || k === 'arrowdown') keys.s = true;
    else if (k === 'a' || k === 'arrowleft') keys.a = true;
    else if (k === 'd' || k === 'arrowright') keys.d = true;
    else if (k === 'shift') { keys.shift = true; return; }
    else if (k === 'e') {
      triggerReach();
      if (nearInteractable?.onActivate) nearInteractable.onActivate(); else toggleCarry();
      e.preventDefault(); return;
    } else if (k === 'f') {
      toggleSit();
      e.preventDefault(); return;
    } else return;
    if (sitting) toggleSit();   // bấm phím đi → tự đứng dậy
    moveTarget = null;          // bấm phím → huỷ đích click
    e.preventDefault();
  }
  function onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') keys.w = false;
    else if (k === 's' || k === 'arrowdown') keys.s = false;
    else if (k === 'a' || k === 'arrowleft') keys.a = false;
    else if (k === 'd' || k === 'arrowright') keys.d = false;
    else if (k === 'shift') keys.shift = false;
  }
  function onCanvasClick(e) {
    if (!enabled) return;
    const p = screenToFloor(e);
    if (p) { if (sitting) toggleSit(); moveTarget = p; }
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onCanvasClick);

  // ── Bật/tắt chế độ đi dạo ──────────────────────────────────────────────────
  function setEnabled(on) {
    enabled = on;
    if (on) {
      prevPos.copy(pos);
      const fwd = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
      camera.position.copy(pos.clone().addScaledVector(fwd, -3.0)).setY(1.85);
      controls.target.copy(pos.clone().setY(1.35));
      controls.minDistance = 1.2; controls.maxDistance = 9;
    }
    onPrompt?.(null);
  }

  // ── Update mỗi frame ───────────────────────────────────────────────────────
  const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _dir = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _seatTmp = new THREE.Vector3();
  function update(dt) {
    let vx = 0, vz = 0;
    if (enabled && !sitting) {
      if (keys.w || keys.a || keys.s || keys.d) {
        camera.getWorldDirection(_fwd); _fwd.y = 0; _fwd.normalize();
        _right.crossVectors(_fwd, _up).normalize();
        _dir.set(0, 0, 0);
        if (keys.w) _dir.add(_fwd);
        if (keys.s) _dir.sub(_fwd);
        if (keys.d) _dir.add(_right);
        if (keys.a) _dir.sub(_right);
        if (_dir.lengthSq() > 1e-6) { _dir.normalize(); const sp = keys.shift ? JOG_SPD : WALK_SPD; vx = _dir.x * sp; vz = _dir.z * sp; }
      } else if (moveTarget) {
        const dx = moveTarget.x - pos.x, dz = moveTarget.z - pos.z, d = Math.hypot(dx, dz);
        if (d > 0.10) { vx = dx / d * WALK_SPD; vz = dz / d * WALK_SPD; } else moveTarget = null;
      }
    }
    const speed = Math.hypot(vx, vz);
    if (speed > 0.001) {
      tryMove(vx * dt, vz * dt);
      const want = Math.atan2(vx, vz);
      let diff = want - heading;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      heading += diff * Math.min(1, TURN_RATE * dt);
      root.rotation.y = heading;
    }

    // Bước đi: nhịp chân theo tốc độ, đứng lại thì tay chân về vị trí nghỉ.
    diW += ((speed > 0.05 ? 1 : 0) - diW) * Math.min(1, 10 * dt); pha += dt * (4.2 + speed * 2.6);
    walkPose(p, pha, diW * (speed > WALK_SPD + 0.4 ? 1.05 : 0.8));
    sitW += ((sitting ? 1 : 0) - sitW) * Math.min(1, 8 * dt);
    if (reaching) { reachTimer -= dt; if (reachTimer <= 0) reaching = false; }
    reachW += ((reaching ? 1 : 0) - reachW) * Math.min(1, 9 * dt);

    // Tư thế theo cảm xúc, chuyển mượt trong khoảng 0,4 giây.
    _t += dt; const E = EXPR[(!sitting && _expr) || 'none'] || EXPR.none, kE = Math.min(1, 5 * dt);
    const nong = _expr === 'annoyed' ? 1 : 0, cham = Math.sin(_t * 0.8 + 0.6), nhanh = Math.sin(_t * (nong ? 2.3 : 1.2));
    const toi = { than: E.than, cong: E.cong, x: E.dau[0], y: E.dau[1], z: E.dau[2], vui: E.vui || 0, kho: E.kho || 0, cau: E.cau || 0, meo: E.meo || 0, nham: E.nham || 0 };
    for (const k in nay) nay[k] += (toi[k] - nay[k]) * kE;
    const nghieng = nay.than * (1 - diW * 0.6) + sitW * 0.05, noi = _t < noiDen ? 1 : 0;
    u.body.rotation.x += nghieng; u.body.rotation.z = nhanh * (nong ? 0.014 : 0.006); u.cong = nay.cong + sitW * 0.06;
    u.head.rotation.set(nay.x + nhanh * 0.012 + (noi ? 0.035 * Math.sin(_t * 5.1) : 0), nay.y + cham * (nong ? 0.12 : 0.035), nay.z + cham * 0.012);
    // Chân: đứng thẳng khi người cúi; ngồi thì đùi ngang, cẳng chân thẳng xuống.
    const K = u.K, dui = K.hang[1] - K.goi[1], cang = K.goi[1] - K.co[1];
    u.legs.forEach(([a, f], i2) => { a.rotation.x += -nghieng * (1 - sitW); a.rotation.z = (i2 ? -1 : 1) * (0.03 + 0.05 * sitW); a.rotation.x += (-1.5 - nghieng - a.rotation.x) * sitW; f.rotation.x += (1.5 - f.rotation.x) * sitW; });
    const hong = K.hang[1] - (dui * 0.98 - 0.02) * sitW; u.body.position.y += hong - K.hang[1] * Math.cos(nghieng); u.body.position.z = -K.hang[1] * Math.sin(nghieng);
    if (sitting || sitW > 0.02) {
      const s = goc * heightScale, matGhe = Math.max(0.14, (cang + K.co[1] - 0.09) * s), lui = 0.06 * s;
      stool.scale.y = matGhe; stool.position.set(pos.x - Math.sin(heading) * lui, matGhe / 2, pos.z - Math.cos(heading) * lui); stool.rotation.y = heading; stool.visible = true;
    } else stool.visible = false;
    // Tay: buông tự nhiên, ngồi thì đặt lên đùi, vươn ra khi lấy đồ, hoặc đặt theo cảm xúc.
    u.arms.forEach(([a, f, h], i2) => {
      const d = i2 ? -1 : 1, E2 = i2 ? E.phai : E.trai, co = i2 && reachW > 0.02 ? 1 : E2 && diW < 0.4 ? 1 : 0;
      a.rotation.y = 0; a.rotation.z = d * 0.12; a.rotation.x += -nghieng * 0.7 * (1 - sitW); a.rotation.x += (-0.42 - a.rotation.x) * sitW; f.rotation.x += (-0.95 - f.rotation.x) * sitW; h.rotation.set(0, 0, 0);
      if (co) tayDich[i2].lerp(i2 && reachW > 0.02 ? tam.set(-0.16, 1.2, 0.5) : tam.set(...E2), tayW[i2] < 0.05 ? 1 : Math.min(1, dt * 8));
      const den = co ? (i2 && reachW > 0.02 ? Math.max(reachW, tayW[i2] * 0.98) : 1) : 0; tayW[i2] += (den - tayW[i2]) * Math.min(1, 7 * dt);
      if (tayW[i2] > 0.01) { tam.copy(tayDich[i2]); if (nong && i2) tam.y += 0.006 * nhanh; voi(p, i2, u.body.localToWorld(tam), { xoay: E.xoay ?? 0.5, lam: tayW[i2] }); }
    });
    // Nét mặt: thở, chớp mắt, mấp máy khi đang nói.
    songNguoi(p, _t, { noi, vui: nay.vui, kho: nay.kho, nham: nay.nham, nhip: _expr === 'pain' ? 12 : nong || _expr === 'worried' ? 20 : 15 });
    if (nay.cau > nay.kho * 0.5) net(p, 'cau', nay.cau); if (nay.meo > nay.kho * 0.7) net(p, 'meo', noi ? nay.meo * 0.5 : nay.meo);

    // Camera bám: dịch camera + target đúng bằng delta nhân vật (giữ orbit/zoom),
    // rồi kéo nhẹ target về ngực nhân vật cho mượt.
    if (enabled) {
      const ddx = pos.x - prevPos.x, ddy = pos.y - prevPos.y, ddz = pos.z - prevPos.z;
      camera.position.x += ddx; camera.position.y += ddy; camera.position.z += ddz;
      controls.target.x += ddx; controls.target.y += ddy; controls.target.z += ddz;
      controls.target.lerp(new THREE.Vector3(pos.x, 1.35, pos.z), 0.06);

      if (interactables.length) {
        let best = null, bd = Infinity;
        for (const it of interactables) { const d = pos.distanceTo(it.pos); if (d < bd) { bd = d; best = it; } }
        nearInteractable = (best && bd < 1.4) ? best : null;
        onPrompt?.(nearInteractable ? `Nhấn E — ${nearInteractable.label}` : null);
      }
    }
    prevPos.copy(pos);
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('click', onCanvasClick);
    scene.remove(root, stool);
    root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); stool.geometry.dispose(); stool.material.dispose();
  }

  return {
    root, ten, update, setEnabled, dispose,
    isEnabled: () => enabled,
    toggleCarry, triggerReach, toggleSit,
    isSitting: () => sitting,
    setMoveTarget: (d) => { moveTarget = d; },
    getBaseHeight: () => CAO,
    setHeightScale: (s) => { heightScale = Math.max(0.8, Math.min(1.25, s)); root.scale.setScalar(heightScale); },
    getHeightScale: () => heightScale,
    setSkinTone, setShirtColor, setSkinCondition, setHairColor,
    getSkinTone: () => _skinTone,
    getShirtColor: () => _shirtHex,
    getSkinCondition: () => _condition,
    getHairColor: () => _hairColor,
    setExpression: (e) => { _expr = EXPR[e] && e !== 'none' ? e : null; },
    getExpression: () => _expr || 'none',
    // Cảm xúc theo tình huống/hội thoại: đổi cả tư thế lẫn nét mặt.
    setEmotion: (e) => { _emotion = (e in EMO_POSE) ? e : 'normal'; _expr = EMO_POSE[_emotion]; },
    getEmotion: () => _emotion,
    // Mấp máy môi trong lúc câu trả lời hiện ra (giây).
    noi: (giay = 2) => { noiDen = _t + Math.max(0.6, Math.min(9, giay)); }
  };
}
