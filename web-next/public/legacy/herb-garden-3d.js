import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildHerb, grass, groundTex } from '/sim3d/herbs.js';

const HERBS = [
  { id:'ginger',    name:'Gừng',     emoji:'🫚', part:'Thân rễ', use:'Ấm bụng, chống nôn',        color:0x7fa83f, root:0xc08a4a, h:0.9 },
  { id:'mint',      name:'Bạc hà',   emoji:'🌿', part:'Lá',      use:'Giải cảm, sát khuẩn họng',  color:0x39b85a, h:1.3 },
  { id:'licorice',  name:'Cam thảo', emoji:'🍵', part:'Rễ',      use:'Giảm ho, điều vị, giải độc', color:0x6fae3a, root:0xca8a7a, h:1.6 },
  { id:'ginseng',   name:'Nhân sâm', emoji:'🌺', part:'Rễ',      use:'Bồi bổ khí',                color:0x4c9a3a, root:0xe0c49a, h:0.8 },
  { id:'chrysanth', name:'Cúc hoa',  emoji:'🌼', part:'Hoa',     use:'Mát gan, sáng mắt',         color:0x4aa84a, flower:0xffd23f, h:1.1 },
  { id:'fishmint',  name:'Diếp cá',  emoji:'🍃', part:'Lá',      use:'Kháng khuẩn, lợi tiểu',     color:0x57b070, h:0.7 },
];
const HERB_BY_ID = Object.fromEntries(HERBS.map(h => [h.id, h]));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa6d8ef);
scene.fog = new THREE.Fog(0xa6d8ef, 22, 46);

const camera = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, 0.1, 100);
camera.position.set(0, innerWidth < innerHeight ? 8 : 4.9, innerWidth < innerHeight ? 17 : 9.4);

const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 2.5; controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.49;

{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose(); }
scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x6b8f4e, 0.55));
const sun = new THREE.DirectionalLight(0xfff3d6, 1.5);
sun.position.set(6, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.camera.left=-14; sun.shadow.camera.right=14; sun.shadow.camera.top=14; sun.shadow.camera.bottom=-14;
scene.add(sun);

// mặt cỏ
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.MeshStandardMaterial({ map: groundTex('co', 14, 14), roughness: 1, envMapIntensity: 0.4 }));
ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
scene.add(grass(innerWidth < 720 ? 5000 : 11000, (x, z) => !(Math.abs(x) < 5.75 && Math.abs(z) > 0.25 && Math.abs(z) < 2.95)));

// hai luống đất đóng thành gỗ
const soilMat = new THREE.MeshStandardMaterial({ map: groundTex('dat', 5, 1.2), roughness: 1, envMapIntensity: 0.35 });
const woodMat = new THREE.MeshStandardMaterial({ map: groundTex('go', 3, 0.4), roughness: 0.85, envMapIntensity: 0.4 });
const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
[-1.6, 1.6].forEach(z => {
  // mặt đất gồ ghề nhẹ, thấp hơn thành luống
  const top = new THREE.PlaneGeometry(11, 2.4, 90, 22); top.rotateX(-Math.PI / 2); const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.025 * Math.sin(p.getX(i) * 5.1) * Math.cos(p.getZ(i) * 6.3 + p.getX(i)) + 0.018 * Math.sin(p.getX(i) * 13 + p.getZ(i) * 9));
  top.computeVertexNormals(); const soil = new THREE.Mesh(top, soilMat); soil.position.set(0, 0.4, z); soil.receiveShadow = true; scene.add(soil);
  box(11.24, 0.5, 0.12, 0, 0.25, z - 1.26, woodMat); box(11.24, 0.5, 0.12, 0, 0.25, z + 1.26, woodMat); box(0.12, 0.5, 2.4, -5.56, 0.25, z, woodMat); box(0.12, 0.5, 2.4, 5.56, 0.25, z, woodMat);
});

// label sprite
function makeLabel(emoji, name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const x = c.getContext('2d');
  x.fillStyle = 'rgba(8,12,24,0.82)'; roundRect(x, 6, 6, 244, 60, 14); x.fill();
  x.strokeStyle = 'rgba(91,189,124,0.9)'; x.lineWidth = 3; roundRect(x, 6, 6, 244, 60, 14); x.stroke();
  x.font = '34px sans-serif'; x.textBaseline = 'middle'; x.fillText(emoji, 18, 40);
  x.fillStyle = '#fff'; x.font = 'bold 26px Inter, sans-serif'; x.fillText(name, 64, 40);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent:true }));
  sp.scale.set(1.5, 0.425, 1); return sp;
}
function roundRect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

// Cây dựng theo hình thái loài trong /sim3d/herbs.js. Phần dưới đất nằm khuất,
// chỉ lộ ra khi cây được chọn và nhổ lên (xem selectHerb).
const pickables = [];
const plantGroups = {};
function makePlant(h) {
  const g = new THREE.Group(), { g: body, top, depth } = buildHerb(h.id);
  body.position.y = 0.4; g.add(body);
  const label = makeLabel(h.emoji, h.name); label.position.y = 0.68 + top; g.add(label);
  g.userData = { herbId: h.id, lift: depth + 0.12, up: 0, body, label, top };
  body.traverse(o => { if (o.isMesh) { o.userData.herbId = h.id; pickables.push(o); } });
  return g;
}

// place 6 plants: 3 per row
HERBS.forEach((h, i) => {
  const g = makePlant(h);
  const col = i % 3, row = Math.floor(i / 3);
  g.position.set((col - 1) * 3.4 + (row === 0 ? 0.85 : -0.85), 0, row === 0 ? -1.6 : 1.6); // so le để hàng sau không khuất
  scene.add(g); plantGroups[h.id] = g;
});

// === picking ===
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downXY = null;
renderer.domElement.addEventListener('pointerdown', e => downXY = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', e => {
  if (!downXY) return;
  const moved = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]);
  downXY = null;
  if (moved > 6) return; // was a drag (orbit)
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  if (hits.length) selectHerb(hits[0].object.userData.herbId);
});

let highlighted = null;
function selectHerb(id) {
  const h = HERB_BY_ID[id]; if (!h) return;
  // highlight
  highlighted = plantGroups[id]; // vòng lặp vẽ sẽ nhổ cây này lên và hạ cây cũ xuống
  // info card
  document.getElementById('info-ic').textContent = h.emoji;
  document.getElementById('info-name').textContent = h.name;
  document.getElementById('info-part').textContent = h.part;
  document.getElementById('info-use').textContent = h.use;
  document.getElementById('info').classList.add('show');
  if (quest.active) checkQuest(id);
}
document.getElementById('info-x').addEventListener('click', () => { document.getElementById('info').classList.remove('show'); highlighted = null; });
window.__pick = selectHerb; // test/demo hook

// === quest mode ===
const quest = { active:false, queue:[], idx:0, score:0 };
const questEl = document.getElementById('quest');
function toast(m){ const t=document.getElementById('toast'); t.textContent=m; t.style.display='block'; clearTimeout(t._t); t._t=setTimeout(()=>t.style.display='none',2200); }
function startQuest(){
  quest.active = true; quest.queue = HERBS.map(h=>h.id).sort(()=>Math.random()-0.5); quest.idx = 0; quest.score = 0;
  document.getElementById('score-wrap').style.display = 'inline';
  document.getElementById('quest-btn').textContent = '✕ Dừng đố';
  questEl.classList.add('show'); askQuest();
}
function stopQuest(){ quest.active=false; questEl.classList.remove('show'); document.getElementById('quest-btn').textContent='🎯 Đố vui'; }
function askQuest(){
  const h = HERB_BY_ID[quest.queue[quest.idx]];
  questEl.innerHTML = `Câu ${quest.idx+1}/6 · Tìm cây dùng <b>${h.part.toLowerCase()}</b> để <b>${h.use.toLowerCase()}</b> — bấm vào cây đó!`;
  document.getElementById('score').textContent = quest.score;
}
function checkQuest(id){
  const want = quest.queue[quest.idx];
  if (id === want){ quest.score++; toast('🎯 Chính xác! +1'); quest.idx++;
    document.getElementById('score').textContent = quest.score;
    if (quest.idx >= quest.queue.length){ questEl.innerHTML = `🏆 Hoàn thành! Đúng <b>${quest.score}/6</b> cây.`; quest.active=false;
      document.getElementById('quest-btn').textContent='↺ Chơi lại'; }
    else setTimeout(askQuest, 700);
  } else { toast('✗ Chưa đúng — đọc lại bộ phận dùng & công dụng nhé'); }
}
document.getElementById('quest-btn').addEventListener('click', () => { if (quest.active) stopQuest(); else startQuest(); });

// === loop ===
const clock = new THREE.Clock(); let last = 0;
function animate(){
  const t = clock.getElapsedTime();
  const dt = Math.min(0.1, t - last); last = t;
  for (const id in plantGroups){
    const g = plantGroups[id], u = g.userData, want = g === highlighted ? 1 : 0;
    u.up += (want - u.up) * (1 - Math.exp(-5 * dt));
    u.body.position.y = 0.4 + u.lift * u.up; u.label.position.y = 0.68 + u.top + u.lift * u.up;
    u.body.rotation.z = Math.sin(t*1.2 + id.length) * 0.018; u.body.rotation.y += want ? dt * 0.35 : 0;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
document.getElementById('loading').style.display = 'none';

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

if (new URLSearchParams(location.search).has('auto')) setTimeout(() => selectHerb('chrysanth'), 600);
