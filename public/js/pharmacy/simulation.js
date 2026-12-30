// SimulationClient — port từ Pharmacy-AI/src/components/SimulationClient.tsx.
// Wire chat panel + actions → /api/pharmacy/* + scoring panel.
import { buildScene, makeDrugLabelTex, makeDrugBackLabelTex, makeDrugSideLabelTex, makeDrugCapTex, getBoxStyle, deviceModelFor, loHan } from './scene.js?v=ph1232';
import { loadDrugs, PHARMACY_INFO } from './catalog.js?v=ph0804';
import { initMobileUI } from './mobile-ui.js?v=ph1231';
import { quyCach, giaLe } from './quy-cach.js?v=ph1230';
import { mauHop } from './nhan-hop.js?v=ph1230';
import { trongHop, ghiHop, traVeHop, tomTatHop, demLay } from './hop-mo.js?v=ph1232';
import { dungXemHop } from './xem-hop.js?v=ph1232';
import { dungMon } from './mon-ra-le.js?v=ph1230';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Tải model .glb thiết bị/bao bì trực tiếp (dùng chung cho inspector "mở hộp").
// Ưu tiên model thật thay vẽ tay; lỗi tải thì GIỮ NGUYÊN procedural (không clear).
const _unitGlbCache = new Map();
function unitGlbScene(file) {
  if (!_unitGlbCache.has(file)) {
    _unitGlbCache.set(file, new Promise((res, rej) =>
      new GLTFLoader().load(`./models/pharmacy/devices/${file}`, g => res(g.scene), undefined, rej)));
  }
  return _unitGlbCache.get(file);
}
function swapUnitToGlb(group, file, sizeRef) {
  unitGlbScene(file).then(src => {
    const m = src.clone(true);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    let bb = new THREE.Box3().setFromObject(m);
    const sz = bb.getSize(new THREE.Vector3());
    m.scale.setScalar(sizeRef / (Math.max(sz.x, sz.y, sz.z) || 1));
    bb = new THREE.Box3().setFromObject(m);
    m.position.sub(bb.getCenter(new THREE.Vector3()));   // canh tâm về gốc group
    while (group.children.length) group.remove(group.children[0]);  // bỏ procedural placeholder
    group.add(m);
  }).catch(() => { /* giữ procedural làm fallback */ });
}
import { openPosTerminal } from './pos.js?v=ph1230';
import { openHdsdEditor, openPackageEditor, PACKAGE_TYPES, RETAIL_FORMS } from './label-editor.js?v=ph1230';
import { STAGE_LABEL } from './rubric.js';
// #142 — lưu bền vững hội thoại + thao tác 3D vào DB (trước đây chỉ nằm trong
// bộ nhớ máy chủ nên mất sạch mỗi lần khởi động lại).
import { startPractice, logMessage, logAction, finishPractice, getPracticeId, getPracticeState } from './practice-client.js?v=ph0924';

const $ = (id) => document.getElementById(id);

// ── Overlay tải (#scene-loading trong markup trang) ─────────────────────────
// Trước đây vào trang trên điện thoại là MẢNG TRẮNG vài giây không báo gì. Overlay
// hiện sẵn từ HTML; ở đây chỉ cập nhật BƯỚC rồi ẩn khi khung 3D đầu tiên đã vẽ.
function setLoadingStep(text) {
  const el = document.getElementById('scene-loading-step');
  if (el) el.textContent = text;
}
function hideSceneLoading() {
  const el = document.getElementById('scene-loading');
  if (!el) return;
  (window.__sceneLoadingTimers || []).forEach(clearTimeout);   // tắt nhắc "mạng chậm"/lỗi
  el.classList.add('is-hidden');
  setTimeout(() => el.remove(), 400);                          // gỡ sau khi fade xong
}
// Ẩn overlay SAU khung hình 3D đầu tiên (2×rAF) để không loé mảng trắng. NHƯNG khi
// tab đang ẩn (mở link ở tab nền) trình duyệt NGƯNG rAF → overlay treo tới mốc 45s
// rồi báo "không tải được" SAI dù scene đã dựng xong. Nên chốt thêm timeout: cái
// nào tới trước thì ẩn (tab ẩn thì chẳng có gì để loé).
function scheduleHideSceneLoading() {
  let done = false;
  const go = () => { if (done) return; done = true; hideSceneLoading(); };
  requestAnimationFrame(() => requestAnimationFrame(go));
  setTimeout(go, 800);
}

// Renderer DÙNG CHUNG cho cửa sổ soi thuốc (inspector). Tạo WebGL context là thao
// tác ĐẮT (100–500ms, máy yếu còn lâu hơn) và trình duyệt giới hạn ~16 context/tab —
// tạo–huỷ mỗi lần mở khiến context của SCENE CHÍNH bị evict → "bấm thuốc load mãi",
// càng mở nhiều càng ì. Tạo 1 lần, tái dùng cả canvas lẫn context cho mọi lần mở.
let _insShared = null;
function acquireInspectorRenderer() {
  if (!_insShared) {
    const canvas = document.createElement('canvas');
    canvas.className = 'ins-canvas';
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    _insShared = { canvas, renderer };
  }
  return _insShared;
}

// req #238: bấm "Quay lại" từ trang kết quả, trình duyệt có thể khôi phục NGUYÊN trang cũ từ bộ nhớ đệm (bfcache) —
// cảnh 3D, khay, hội thoại của lượt đã kết thúc vẫn còn và thao tác mới không được lưu. Tải lại để khởi tạo lượt mới.
if (typeof window !== 'undefined' && !window.__pcPageshow) {
  window.__pcPageshow = true;
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}

// sandbox (#264, 21/12): giảng viên bấm "Xem nhà thuốc 3D" ở Khu giảng viên → vào nhà thuốc như khi thực hành
// nhưng KHÔNG có bệnh nhân/kịch bản, không chat AI, không chấm điểm, và không gọi bất kỳ API nào ghi dữ liệu
// (không tạo phiên, không ghi thao tác) → không có dòng mới trong "Lịch sử thực hành".
export async function startSimulation({ moduleId = 'gpp', sandbox = false } = {}) {
  // 0. Nạp danh mục thuốc từ DB (content_datasets) TRƯỚC khi buildScene — scene.js
  //    đọc ALL_DRUGS/CABINETS lúc dựng kệ. loadDrugs() fill ALL_DRUGS bằng push.
  setLoadingStep('Đang tải danh mục thuốc…');
  await loadDrugs();

  // 1. Create session on server
  setLoadingStep('Đang tạo phiên thực hành…');
  let session, scenario;
  // req #238: tải lại trang GIỮA lượt thực hành (chưa bấm "Kết thúc và chấm điểm") → lượt cũ vẫn tiếp tục
  // (cùng session_id trong sessionStorage) nhưng trước đây AI bệnh nhân lại bắt đầu từ đầu, quên đoạn hội thoại
  // đã có. Nay lấy lại hội thoại + thao tác của lượt đó từ DB, dựng lại phiên AI và hiện lại khung chat.
  let resumed = null;
  if (!sandbox) try {
    const ps = getPracticeState();
    if (ps && !ps.finished && ps.moduleId === moduleId && ps.practiceId) {
      const rr = await fetch(`/api/pharmacy/practice/result/${encodeURIComponent(ps.practiceId)}`);
      const dd = rr.ok ? await rr.json() : null;
      if (dd && dd.session && dd.session.status === 'in_progress') {
        resumed = {
          messages: (dd.messages || []).map((m) => ({ role: m.speaker === 'student' ? 'user' : 'npc', content: m.content, ts: Number(m.created_at) || Date.now() })),
          actions: (dd.actions || []).filter((a) => a.action_type !== 'session_start')
            .map((a) => ({ type: a.action_type, payload: a.action_details || {}, ts: Number(a.created_at) || Date.now() })),
        };
      }
    }
  } catch {}
  if (sandbox) {
    session = { id: null };
    scenario = { title: 'Kiểm tra nhà thuốc 3D', npcRole: '— (không có bệnh nhân)', npcOpening: '',
      setting: 'Chế độ kiểm tra 3D: đi lại, mở kệ/tủ, xem và lấy thuốc ra khay để thử. Không có kịch bản bệnh nhân, không chấm điểm, không lưu dữ liệu.' };
  } else try {
    const r = await fetch('/api/pharmacy/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(resumed ? { moduleId, restore: resumed } : { moduleId })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'session create failed');
    session = data.session; scenario = data.scenario;
  } catch (e) {
    hideSceneLoading();   // KHÔNG để overlay đứng mãi khi lỗi phiên
    alert('Không khởi tạo được phiên: ' + e.message + '\nKiểm tra đăng nhập?');
    return;
  }

  // 1b. Phiên THỰC HÀNH lưu vào DB (#142) — độc lập với phiên chat in-memory ở
  // trên. Lỗi ở đây KHÔNG chặn người học vào bài; chỉ mất phần ghi nhận.
  if (!sandbox) try {
    await startPractice({ moduleId, chatSessionId: session.id });
    if (!resumed) logAction('session_start', { moduleId });
  } catch (e) {
    console.warn('[pharmacomm] không tạo được phiên thực hành:', e.message);
  }

  // 2. Render NPC opening — nguyên tắc 22/07 #1: BỆNH NHÂN KHÔNG NÓI TRƯỚC, dược
  // sĩ phải chào trước. Mô tả cảnh đã GỘP vào `setting` (ô "Đối thoại với" trên
  // cùng) → npcOpening rỗng thì hội thoại bắt đầu TRỐNG, chờ sinh viên mở lời.
  if (scenario.npcOpening) appendBubble('npc', scenario.npcOpening);
  $('npc-role').textContent = scenario.npcRole;
  $('scenario-title').textContent = scenario.title;
  // Yêu cầu gửi từ trang này kèm document.title → để tên tình huống cho AI biết đúng chỗ.
  document.title = `${scenario.title} — Pharmacomm · Tizia`;
  $('scenario-setting').textContent = scenario.setting;

  // 3. (req #143) Đã BỎ bảng "Gợi ý theo SEGUE" khỏi giao diện thực hành theo yêu
  //    cầu của giảng viên: SV phải tự nhớ quy trình, không đọc gợi ý sẵn trên màn.
  //    stageRules VẪN dùng để chấm điểm — chỉ thôi hiển thị cho người học.

  // 4. Build 3D scene
  // Avatar tuỳ biến: ưu tiên ?avatar=… → avatar đã tạo & nhớ trong localStorage →
  // null (người mặc định). Giá trị là tên người trong character.js (KHACH).
  const AVATAR_KEY = 'tizia_pharmacy_avatar';
  const AVATAR_HEIGHT_KEY = 'tizia_pharmacy_avatar_height';
  const AVATAR_SKIN_KEY = 'tizia_pharmacy_avatar_skin';
  const AVATAR_SHIRT_KEY = 'tizia_pharmacy_avatar_shirt';
  const AVATAR_COND_KEY = 'tizia_pharmacy_avatar_cond';
  const AVATAR_EXPR_KEY = 'tizia_pharmacy_avatar_expr';
  const AVATAR_HAIR_KEY = 'tizia_pharmacy_avatar_hair';
  const SHIRT_COLORS = ['#2563eb', '#0d9488', '#16a34a', '#e11d48', '#f59e0b', '#6b7280', '#f5f5f5', '#7c3aed'];
  const CONDITIONS = [['none', 'Bình thường'], ['rash', 'Phát ban'], ['hives', 'Mề đay'], ['jaundice', 'Vàng da'], ['pallor', 'Xanh xao'], ['flush', 'Đỏ (sốt)'], ['bruise', 'Bầm tím'], ['cyanosis', 'Tím tái']];
  const EXPRESSIONS = [['none', 'Bình thường'], ['pain', 'Đau bụng'], ['worried', 'Lo lắng'], ['annoyed', 'Đau răng, sốt ruột']];
  const HAIR_SW = [['none', '#3a3330'], ['black', '#1c1816'], ['brown', '#5c3822'], ['gray', '#c8c5c1'], ['blonde', '#c9a460']];
  // Avatar do KỊCH BẢN cast (scenario.avatarUrl — vd OTC-01 = Chị H, NỮ) được ưu
  // tiên hơn lựa chọn đã lưu trong máy: bệnh nhân là NHÂN VẬT của tình huống, không
  // phải avatar cá nhân. ?avatar= vẫn cao nhất (để test). Nút "Khách hàng" vẫn cho
  // đổi tay sau khi vào scene nếu muốn.
  const _avatarUrl = new URLSearchParams(location.search).get('avatar')
    || scenario.avatarUrl
    || (() => { try { return localStorage.getItem(AVATAR_KEY); } catch { return null; } })()
    || null;
  const _avatarHeight = (() => { try { return +localStorage.getItem(AVATAR_HEIGHT_KEY) || 1; } catch { return 1; } })();
  // GV #264: chưa chọn màu da bao giờ → mặc định da vàng sáng người Việt (tông 6). Đã chọn (kể cả '0') thì giữ.
  const SKIN_VN = 6;
  const _avatarSkin = (() => { try { const v = localStorage.getItem(AVATAR_SKIN_KEY); return v === null ? SKIN_VN : (+v || 0); } catch { return SKIN_VN; } })();
  const _avatarShirt = (() => { try { return localStorage.getItem(AVATAR_SHIRT_KEY) || null; } catch { return null; } })();
  const _avatarCond = (() => { try { return localStorage.getItem(AVATAR_COND_KEY) || 'none'; } catch { return 'none'; } })();
  const _avatarExpr = (() => { try { return localStorage.getItem(AVATAR_EXPR_KEY) || 'none'; } catch { return 'none'; } })();
  const _avatarHair = (() => { try { return localStorage.getItem(AVATAR_HAIR_KEY) || null; } catch { return null; } })();
  setLoadingStep('Đang dựng nhà thuốc 3D…');
  // Khai báo TRƯỚC buildScene vì opts.onNearbyDrugs (callback dưới) tham chiếu tới;
  // callback chỉ chạy sau khi initMobileUI đã gán nên không TDZ.
  let mobileUI = null;
  const sim = buildScene($('scene-canvas'), {
    avatarUrl: _avatarUrl,
    avatarHeight: _avatarHeight,
    skinTone: _avatarSkin,
    shirtColor: _avatarShirt,
    condition: _avatarCond,
    expression: _avatarExpr,
    hairColor: _avatarHair,
    onAction: async (type, payload) => {
      await postAction(type, payload);
    },
    onPosOpen: () => openPos(),
    onLabelOpen: () => openLabel(),
    onLabelPlaceStart: (drugId, label) => openStickerPlacement(drugId, label),
    onPackageOpen: (packageType) => openPackageFlow(packageType),
    onHopRaLe: (id) => { const it = (sim.getCatalog?.() || []).find(x => x.drug.id === id); if (it) openInspector({ drug: it.drug, meta: it.meta, moSan: true, confirmToTray: () => sim.pickToTray?.(id), returnToShelf: () => {} }); },
    onPendingLabelClear: () => { $('pending-label').hidden = true; },
    onBookOpen: (bookId) => openReferenceBook(bookId),
    onInspectDrug: (payload) => openInspector(payload),
    onNotepadOpen: () => openNotepad(),
    onSalesTrayOpen: () => openSalesTray(),
    onRetailBasketOpen: () => openRetailBasket(),
    onWalkPrompt: (txt) => {
      const el = $('walk-prompt');
      if (!el) return;
      el.textContent = txt || '';
      el.hidden = !txt;
    },
    onToast: (msg) => showToast(msg),
    // Ngón tay chạm vùng kệ → liệt kê thuốc quanh đó. CHỈ có ở vỏ mobile (≤820px);
    // nơi khác trả false để scene xử lý chạm như thường.
    onNearbyDrugs: (list) => mobileUI ? (mobileUI.showNear(list), true) : false,
    // Vào/ra immersive VR (Meta Quest) → ẩn/hiện nút trên màn phẳng (headset không
    // thấy DOM nên nút vô nghĩa lúc đang trong VR).
    onXRChange: (inVR) => { const b = document.getElementById('pharm-xr-btn'); if (b) b.hidden = inVR; }
  });
  window.__sim = sim;
  // Cảm xúc ban đầu theo hồ sơ tình huống (GV #264: normal | anxious | hurried_grumpy | shy_embarrassed),
  // rồi cập nhật theo máy chủ sau mỗi lượt chat (xem send()). Kịch bản cũ chỉ có initialExpression → quy đổi.
  const EXPR_TO_EMOTION = { worried: 'anxious', pain: 'anxious', annoyed: 'hurried_grumpy', shy: 'shy_embarrassed' };
  const startEmotion = scenario.emotion || EXPR_TO_EMOTION[scenario.initialExpression] || null;
  if (startEmotion) sim.setPatientEmotion?.(startEmotion);
  else if (scenario.initialExpression) {
    const applyExpr = () => { sim.isCharacterReady?.() ? sim.setAvatarExpression(scenario.initialExpression) : setTimeout(applyExpr, 200); };
    applyExpr();
  }
  // buildScene đã set animation loop → đợi khung hình đầu rồi mới ẩn overlay (ẩn
  // ngay sẽ loé mảng trắng 1 nhịp). Không chờ avatar (.glb) vì model lỗi là treo mãi.
  scheduleHideSceneLoading();
  // Vỏ mobile (≤820px): ngăn kéo "Chọn thuốc" + panel hội thoại thành tab dưới.
  // Trên màn hẹp hộp thuốc chỉ ~6.6px nên KHÔNG chạm trúng được — ngăn kéo là
  // đường đi thay thế (chạm dòng 48px → focus camera + mở thẳng cửa sổ thuốc).
  mobileUI = initMobileUI({ sim, openDrug: (id) => sim.pickDrug(id) });

  // Nút "Vào VR (kính)" — CHỈ hiện trên thiết bị hỗ trợ WebXR immersive (Meta Quest…).
  // Máy thường trả false → không thêm nút → 0 ảnh hưởng. Đeo kính: đứng giữa nhà
  // thuốc, quay đầu 360°, tia tay cầm chọn thuốc → bảng 3D thông tin.
  sim.isXRSupported?.().then(ok => {
    if (!ok) return;
    const b = document.createElement('button');
    b.id = 'pharm-xr-btn'; b.type = 'button';
    b.textContent = '🥽 Vào VR (kính)';
    b.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:210;' +
      'padding:12px 20px;min-height:46px;border-radius:999px;border:1px solid #22d3ee;' +
      'background:linear-gradient(180deg,#0e7490,#155e75);color:#ecfeff;font:inherit;' +
      'font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.4)';
    b.addEventListener('click', async () => {
      const started = await sim.startXR?.();
      if (started === false) alert('Không vào được VR. Hãy mở trang bằng trình duyệt Meta Quest và cho phép truy cập VR.');
    });
    document.body.appendChild(b);
  }).catch(() => {});

  // GIỎ RA LẺ — gom các ĐƠN VỊ ra lẻ (vỉ/gói/viên/ống) đã tách khỏi hộp, chờ cho
  // vào bao bì ra lẻ. KHÁC với KHAY BÁN HÀNG (hộp nguyên đem tính tiền).
  const retailBasket = []; // [{ drugId, brand, strength, unit, drug }]
  function addRetailUnit(drug, unit, qty = 1) {
    const n = Math.max(1, Math.floor(qty) || 1);
    for (let i = 0; i < n; i++)
      retailBasket.push({ drugId: drug.id, brand: drug.brand || drug.name, strength: drug.strength || '', unit, drug });
  }

  // Toast nổi giữa-trên màn hình (nhắc thao tác, ví dụ phải đưa thuốc vào khay
  // trước khi dán nhãn). Tự ẩn sau 2.6s.
  let _toastTimer = null;
  function showToast(msg) {
    let t = document.getElementById('pharm-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'pharm-toast';
      t.className = 'pharm-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // 5. Helpers
  // Session server lưu IN-MEMORY → server restart/rebuild là mất ("session not
  // found"). Client giữ BẢN SAO transcript + hành động; gặp 404 thì tự tạo phiên
  // mới kèm `restore` rồi làm tiếp — người học không nhận ra gián đoạn, AI vẫn
  // nhớ hội thoại, chấm điểm vẫn đủ hành động.
  const localMsgs = [];
  const localActions = [];
  if (resumed) {
    for (const m of resumed.messages) { localMsgs.push(m); appendBubble(m.role === 'user' ? 'user' : 'npc', m.content); }
    localActions.push(...resumed.actions);
  }
  async function recreateSession() {
    const r = await fetch('/api/pharmacy/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId, restore: { messages: localMsgs, actions: localActions } })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'không tạo lại được phiên');
    session = d.session;
  }
  async function postAction(type, payload) {
    localActions.push({ type, payload: payload || {}, ts: Date.now() });
    if (sandbox) return;        // chế độ kiểm tra: không ghi gì lên máy chủ
    logAction(type, payload);   // #142 mục 6: ghi nhật ký thao tác 3D vào DB
    try {
      const r = await fetch('/api/pharmacy/action', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, type, payload })
      });
      if (r.status === 404) { await recreateSession(); return; }  // restore đã mang theo action này
      const d = await r.json();
      if (d.session) session = d.session;
    } catch {}
  }

  function appendBubble(role, content) {
    const el = document.createElement('div');
    el.className = `bubble ${role}`;
    el.textContent = content;
    $('chat').appendChild(el);
    $('chat').scrollTop = $('chat').scrollHeight;
  }

  // Bộ chọn mô hình AI (Qwen mặc định / GPT) — lưu lựa chọn trong localStorage,
  // gửi kèm mỗi lượt chat (`provider`). Server tự rơi về Qwen nếu chưa cấu hình
  // OPENAI_API_KEY hoặc chưa chọn GPT.
  const PROVIDER_KEY = 'tizia_pharmacy_provider';
  let provider = (() => { try { return localStorage.getItem(PROVIDER_KEY) === 'gpt' ? 'gpt' : 'qwen'; } catch { return 'qwen'; } })();
  const modelSelect = $('model-select');
  if (modelSelect) {
    modelSelect.value = provider;
    modelSelect.addEventListener('change', () => {
      provider = modelSelect.value === 'gpt' ? 'gpt' : 'qwen';
      try { localStorage.setItem(PROVIDER_KEY, provider); } catch {}
    });
  }
  const MODEL_TAG_LABEL = { qwen: '🐫 Qwen', gpt: '✨ GPT' };
  // Chèn nhãn model NGAY SAU bong bóng (không nằm trong bubble) → không bị đè khi
  // stream cập nhật textContent liên tục. Bỏ qua khi provider rỗng (câu từ guard
  // tất định, không phải từ model, vd chào/né/nhắc-bài — không gắn nhãn model).
  function tagBubbleModel(bubbleEl, prov) {
    const label = MODEL_TAG_LABEL[prov];
    if (!label || !bubbleEl?.parentNode) return;
    const tag = document.createElement('div');
    tag.className = 'bubble-model-tag';
    tag.textContent = label;
    bubbleEl.insertAdjacentElement('afterend', tag);
  }

  async function send() {
    if (sandbox || $('send').disabled) return;
    const ta = $('ta'), cham = matchMedia('(pointer: coarse)').matches;   // máy cảm ứng: không khoá ô nhập và không tự gọi lại bàn phím, kẻo bàn phím đóng mở sau mỗi câu
    const text = ta.value.trim();
    if (!text) return;
    appendBubble('user', text);
    // Bệnh nhân AI rule #11: mời ngồi / mời uống nước → nhân vật 3D ngồi xuống ("cảm ơn"
    // do AI tự trả lời theo persona). Chỉ nhận diện phía dược sĩ (câu vừa gửi).
    if (/(mời[^.?!]{0,14}(ngồi|ghế|uống nước|nước|trà)|\bngồi (ghế|đây|xuống|chờ|nghỉ)|xin mời[^.?!]{0,20}ngồi)/i.test(text)) {
      sim.patientSit?.();
    }
    ta.value = '';
    ta.disabled = !cham;
    $('send').disabled = true;
    appendBubble('npc', '…');
    const thinking = $('chat').lastChild;
    const scrollBottom = () => { $('chat').scrollTop = $('chat').scrollHeight; };

    // 1 lượt chat: ưu tiên STREAM (SSE — token sinh đến đâu hiện đến đó), lỗi giao
    // thức → fallback endpoint thường. 404 (server restart mất session) → ném
    // sessionLost để vòng ngoài tạo lại phiên (kèm restore) rồi GỬI LẠI câu này.
    const sessionLostErr = () => Object.assign(new Error('session lost'), { sessionLost: true });
    async function chatAttempt() {
      try {
        const r = await fetch('/api/pharmacy/chat-stream', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: session.id, message: text, provider })
        });
        if (r.status === 404) throw sessionLostErr();
        if (!r.ok || !r.body || !(r.headers.get('content-type') || '').includes('text/event-stream')) {
          throw new Error('no-stream');
        }
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let buf = '', shown = '', finalReply = null, usedProvider = null;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let idx;
          while ((idx = buf.indexOf('\n\n')) >= 0) {
            const chunk = buf.slice(0, idx); buf = buf.slice(idx + 2);
            const line = chunk.split('\n').find(l => l.startsWith('data: '));
            if (!line) continue;
            let j; try { j = JSON.parse(line.slice(6)); } catch { continue; }
            if (j.delta) { shown += j.delta; if (shown.trim()) { thinking.textContent = shown.trimStart(); scrollBottom(); } }
            if (j.done) {
              finalReply = j.reply || shown; sim.patientTalk?.(finalReply); usedProvider = j.provider || null; thinking.textContent = finalReply; scrollBottom();
              if (j.emotion) sim.setPatientEmotion?.(j.emotion);   // nét mặt đổi theo tâm lý bệnh nhân
            }
          }
        }
        if (finalReply === null && !shown.trim()) throw new Error('empty-stream');
        return { text: finalReply != null ? finalReply : shown.trimStart(), provider: usedProvider };
      } catch (e) {
        if (e.sessionLost) throw e;
        // Fallback: endpoint không-stream cũ (server cũ / proxy chặn SSE).
        const r = await fetch('/api/pharmacy/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: session.id, message: text, provider })
        });
        if (r.status === 404) throw sessionLostErr();
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'chat failed');
        session = d.session;
        if (d.session.context?.emotion) sim.setPatientEmotion?.(d.session.context.emotion);
        const lastMsg = d.session.messages[d.session.messages.length - 1];
        thinking.textContent = lastMsg.content; sim.patientTalk?.(lastMsg.content);
        return { text: lastMsg.content, provider: lastMsg.provider || null };
      }
    }

    try {
      let result;
      try {
        result = await chatAttempt();
      } catch (e) {
        if (!e.sessionLost) throw e;
        await recreateSession();       // phiên mới + khôi phục transcript/hành động
        result = await chatAttempt();  // gửi lại đúng câu vừa rồi
      }
      tagBubbleModel(thinking, result.provider);
      // Ghi bản sao SAU khi thành công: nếu phải khôi phục thì restore chưa chứa câu
      // hiện tại → gửi lại không bị trùng tin nhắn trong phiên mới.
      localMsgs.push({ role: 'user', content: text, ts: Date.now() });
      localMsgs.push({ role: 'npc', content: result.text, ts: Date.now() });
      // #142 mục 5: lưu NGAY sau mỗi lượt trao đổi, không đợi kết thúc tình huống.
      logMessage('student', text);
      logMessage('patient', result.text);
    } catch (e) {
      thinking.textContent = '[Lỗi: ' + e.message + ']';
    } finally {
      ta.disabled = false; $('send').disabled = false; if (!cham) ta.focus();
    }
  }

  async function finish() {
    if (sandbox) return;
    // #142 mục 9: hộp xác nhận → khoá lượt → chấm điểm → sang trang kết quả.
    if (!confirm('Kết thúc và chấm điểm?\n\nSau khi xác nhận, lượt thực hành sẽ được khoá lại và không ghi thêm được nữa.')) return;
    if (getPracticeId()) {
      const btn = $('finish');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang chấm…'; }   // chặn bấm nhiều lần
      try {
        logAction('session_end', {});
        const { sessionId } = await finishPractice();
        location.href = `/pharmacomm-ket-qua?session=${encodeURIComponent(sessionId)}`;
        return;
      } catch (e) {
        alert('Chấm điểm gặp lỗi: ' + e.message + '\nDữ liệu hội thoại và thao tác đã được giữ lại để chấm lại.');
        if (btn) { btn.disabled = false; btn.textContent = '🏁 Kết thúc và chấm điểm'; }
        return;
      }
    }
    // Không có phiên thực hành (lỗi lúc khởi tạo) → giữ đường chấm điểm cũ.
    try {
      const postScore = () => fetch('/api/pharmacy/score', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id })
      });
      let r = await postScore();
      // Server restart mất session → khôi phục từ bản sao rồi chấm lại.
      if (r.status === 404) { await recreateSession(); r = await postScore(); }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'score failed');
      renderScore(d.score);
    } catch (e) {
      alert('Chấm điểm thất bại: ' + e.message);
    }
  }

  function renderScore(s) {
    const el = $('score-panel');
    const stages = s.stages.map(st => `<div class="st">
      <b>${STAGE_LABEL[st.stage]}:</b> <span class="sc sc${st.score}">${st.score}/2</span>
      <small>${st.matchedKeywords.length} từ khóa khớp</small>
    </div>`).join('');
    el.innerHTML = `
      <h3>📊 Kết quả SEGUE</h3>
      <div class="total ${s.autoFail ? 'fail' : ''}">
        Tổng: <b>${s.total}/100</b>
        ${s.autoFail ? '<span class="fail-tag">AUTO-FAIL</span>' : ''}
      </div>
      <div class="breakdown">Trọng số: ${s.weighted} · Bonus: +${s.bonus}</div>
      ${s.fatalErrors.length ? '<div class="fatals">' + s.fatalErrors.map(f => `<div class="fatal">⛔ <b>${f.label}</b><br><small>${f.evidence}</small></div>`).join('') + '</div>' : ''}
      <div class="stages">${stages}</div>
      <details><summary>Feedback chi tiết</summary><pre>${s.feedback}</pre></details>
    `;
    el.hidden = false;
  }

  function openPos() {
    const hasRx = !!$('rx-toggle').checked;
    openPosTerminal({
      pickedIds: sim.getPickedIds(),
      pickedItems: sim.getPickedItems?.(),   // kèm dạng bán (hộp/vỉ/gói/ống…)
      hasValidPrescription: hasRx,
      onCheckout: (payload) => postAction('pos_checkout', payload),
      onClose: () => {}
    });
  }
  function openLabel() {
    openHdsdEditor({
      pickedIds: sim.getPickedIds(),
      onCreate: (label) => {
        sim.setPendingLabel(label);
        $('pending-label').hidden = false;
        $('pending-label-text').textContent = `${label.brand} → click hộp ĐÃ ĐƯA VÀO KHAY để dán (không dán trên kệ)`;
        if (!(sim.getPickedIds?.() || []).length) {
          showToast('Chưa có thuốc trong khay. Bấm hộp trên kệ → "Đưa vào khay" trước, rồi click hộp trong khay để dán nhãn.');
        }
      }
    });
  }

  // Overlay: hiện ĐÚNG hình 3D thuốc (hộp HOẶC chai) + kéo nhãn HDSD vào chỗ trống.
  function openStickerPlacement(drugId, label) {
    // getDrugFace3D render chính hình 3D (hộp/chai) → hết cảnh "chai mà hiện hộp".
    const face = sim.getDrugFace3D?.(drugId) || sim.getDrugFace?.(drugId);
    if (!face) { sim.applyHdsdSticker?.(drugId, label, { u: 0.5, v: 0.5 }); return; }
    if (document.querySelector('.sticker-place-overlay')) return;
    const shapeWord = face.isBottle ? 'chai' : 'hộp';
    const overlay = document.createElement('div');
    overlay.className = 'sticker-place-overlay';
    overlay.innerHTML = `
      <div class="sp-modal">
        <div class="sp-head">
          <span>🏷️ Dán nhãn HDSD lên ${shapeWord} <b>${face.brand || ''}</b></span>
          <button class="sp-close" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="sp-hint">Kéo nhãn tới <b>vùng trống</b> trên ${shapeWord}, không che tên thuốc, số lô và hạn dùng.${face.isBottle ? ' Nhãn sẽ <b>uốn cong ôm thân chai</b> khi dán.' : ''} Rồi bấm <b>Dán</b>.</div>
        <div class="sp-stage">
          <div class="sp-box">
            <canvas class="sp-face"></canvas>
            <canvas class="sp-sticker" title="Kéo nhãn vào vùng trống"></canvas>
          </div>
        </div>
        <div class="sp-foot">
          <button class="sp-cancel" type="button">Huỷ</button>
          <button class="sp-apply" type="button">✅ Dán nhãn</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const cv = overlay.querySelector('.sp-face');
    const box = overlay.querySelector('.sp-box');
    const sticker = overlay.querySelector('.sp-sticker');
    // Vẽ mặt hộp — khung CAO HƠN (hộp to lên, yêu cầu thầy #10) để dễ chọn vùng dán.
    const FACE_H = 460, FACE_W = Math.round(FACE_H * (face.canvas.width / face.canvas.height));
    cv.width = face.canvas.width; cv.height = face.canvas.height;
    cv.getContext('2d').drawImage(face.canvas, 0, 0);
    cv.style.width = FACE_W + 'px'; cv.style.height = FACE_H + 'px';
    box.style.width = FACE_W + 'px'; box.style.height = FACE_H + 'px';
    // Nhãn kéo-thả = ĐÚNG thiết kế nhãn HDSD sẽ in lên hộp (WYSIWYG): render
    // texture nhãn PORTRAIT 360×480 (cùng hàm + cùng tỉ lệ với lúc dán thật).
    const stickerTex = sim.makeHdsdStickerTex?.(label);
    let skRatio = 480 / 360;
    if (stickerTex?.image) {
      sticker.width = stickerTex.image.width; sticker.height = stickerTex.image.height;
      skRatio = stickerTex.image.height / stickerTex.image.width;
      sticker.getContext('2d').drawImage(stickerTex.image, 0, 0);
      stickerTex.dispose?.();
    }
    const SK_W = Math.round(FACE_W * 0.33);   // nhãn NHỎ lại so với hộp (yêu cầu 1), khớp tỉ lệ dán thật ở scene.js
    sticker.style.width = SK_W + 'px';
    sticker.style.height = Math.round(SK_W * skRatio) + 'px';
    // ── Vùng bảo vệ mặt hộp (yêu cầu 2) ──────────────────────────────────────
    // getDrugFace3D render nền TRONG SUỐT (alpha) → dùng alpha khoanh ĐÚNG khung
    // hộp trong ảnh, rồi coi ~48% TRÊN của hộp (tên thuốc + hoạt chất + logo/Rx +
    // số ĐK) là "vùng thông tin" KHÔNG được che. Nhãn HDSD chỉ hợp lệ khi mép trên
    // nằm DƯỚI vạch bảo vệ và không tràn khỏi đáy hộp. (Nhãn HDSD tự IN LẠI tên +
    // hàm lượng nên dán đè phần dưới bao bì là đúng thực tế nhà thuốc.)
    const bounds = boxBoundsFromAlpha(cv);      // {x0,y0,x1,y1} theo tỉ lệ 0..1 của ảnh
    const PROT = 0.48;                          // 48% trên của hộp = vùng bảo vệ
    const protBottom = bounds.y0 + PROT * (bounds.y1 - bounds.y0);
    // Chân hộp in số lô, hạn dùng: cũng không được che, trừ khi hộp quá dẹt không còn chỗ dán.
    const chan = bounds.y0 + 0.83 * (bounds.y1 - bounds.y0);
    const dayDan = !face.isBottle && chan - protBottom >= (SK_W * skRatio) / FACE_H ? chan : bounds.y1;
    const TOL = 0.02;
    const rectAt = (x, y, bw, bh, sw, sh) => [x / bw, y / bh, (x + sw) / bw, (y + sh) / bh];
    // Hợp lệ khi: nằm trong bề ngang hộp, MÉP TRÊN nhãn dưới vạch bảo vệ, đáy không tràn.
    const isValidRect = (fx0, fy0, fx1, fy1) =>
      fx0 >= bounds.x0 - TOL && fx1 <= bounds.x1 + TOL &&
      fy0 >= protBottom - TOL && fy1 <= dayDan + TOL;

    let u = 0.5, v = 0.82;               // vị trí đầu: đáy hộp (chỗ hợp lệ)
    let lastValid = true;
    function markValidity(valid) {
      lastValid = valid;
      sticker.style.outlineColor = valid ? 'rgba(34,197,94,0.95)' : 'rgba(239,68,68,0.95)';
      sticker.classList.toggle('sp-sticker-bad', !valid);
      const apply = overlay.querySelector('.sp-apply');
      if (apply) { apply.disabled = !valid; apply.style.opacity = valid ? '' : '0.5'; apply.style.cursor = valid ? '' : 'not-allowed'; }
    }
    // Đặt nhãn tại (x,y) px trong khung, clamp, cập nhật u/v + validity.
    function setPos(x, y) {
      const bw = box.offsetWidth || FACE_W, bh = box.offsetHeight || FACE_H;
      const sw = sticker.offsetWidth, sh = sticker.offsetHeight;
      x = Math.max(0, Math.min(bw - sw, x));
      y = Math.max(0, Math.min(bh - sh, y));
      sticker.style.left = x + 'px'; sticker.style.top = y + 'px';
      u = (x + sw / 2) / bw; v = (y + sh / 2) / bh;
      markValidity(isValidRect(...rectAt(x, y, bw, bh, sw, sh)));
    }
    function place() {
      const bw = box.offsetWidth || FACE_W, bh = box.offsetHeight || FACE_H;
      const sw = sticker.offsetWidth, sh = sticker.offsetHeight;
      setPos(u * bw - sw / 2, v * bh - sh / 2);
      snapToValid(true);                 // hút vào dải dưới hợp lệ ngay từ đầu
    }
    // Căn nhãn vào vùng hợp lệ gần nhất (giữ x trong bề ngang hộp, kẹp y vào dải
    // dưới) → hiệu ứng "hút". Trả false nếu nhãn cao hơn dải trống (không đủ chỗ).
    function snapToValid(silent) {
      const bw = box.offsetWidth || FACE_W, bh = box.offsetHeight || FACE_H;
      const sw = sticker.offsetWidth, sh = sticker.offsetHeight;
      const curX = parseFloat(sticker.style.left) || 0;
      const curY = parseFloat(sticker.style.top) || 0;
      const tx = Math.max(bounds.x0 * bw, Math.min(bounds.x1 * bw - sw, curX));
      const yMin = protBottom * bh, yMax = dayDan * bh - sh;
      let ty, ok;
      if (yMax >= yMin) { ty = Math.max(yMin, Math.min(yMax, curY)); ok = true; }
      else { ty = Math.max(0, yMax); ok = false; }
      animateTo(tx, ty);
      if (!ok && !silent) toastInvalid();
      return ok;
    }
    // Animate trượt nhãn tới (tx,ty) trong ~180ms rồi cập nhật validity.
    function animateTo(tx, ty) {
      const sx = parseFloat(sticker.style.left) || 0;
      const sy = parseFloat(sticker.style.top) || 0;
      const t0 = performance.now(), dur = 180;
      sticker.classList.add('sp-sticker-snap');
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);   // easeOutCubic (cảm giác hút)
        setPos(sx + (tx - sx) * e, sy + (ty - sy) * e);
        if (k < 1) requestAnimationFrame(step);
        else sticker.classList.remove('sp-sticker-snap');
      };
      requestAnimationFrame(step);
    }
    function toastInvalid() {
      sticker.classList.remove('sp-sticker-flash-ok');
      sticker.classList.add('sp-sticker-flash-bad');
      setTimeout(() => sticker.classList.remove('sp-sticker-flash-bad'), 600);
      showToast?.('Không thể dán nhãn tại vị trí này — nhãn không được che tên thuốc, hàm lượng, số lô và hạn dùng.');
    }
    function flashOk() {
      sticker.classList.add('sp-sticker-flash-ok');
      setTimeout(() => sticker.classList.remove('sp-sticker-flash-ok'), 520);
    }
    place();                       // đặt ngay (đọc offsetWidth ép reflow)
    setTimeout(place, 60);         // chạy lại sau layout cho chắc

    // Kéo-thả (pointer)
    let drag = false, offX = 0, offY = 0;
    sticker.addEventListener('pointerdown', (e) => {
      drag = true; sticker.setPointerCapture(e.pointerId);
      const sr = sticker.getBoundingClientRect();
      offX = e.clientX - sr.left; offY = e.clientY - sr.top;
    });
    sticker.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const r = box.getBoundingClientRect();
      setPos(e.clientX - r.left - offX, e.clientY - r.top - offY);
    });
    sticker.addEventListener('pointerup', () => {
      if (!drag) return;
      drag = false;
      // Thả tay → hút vào vùng trống hợp lệ gần nhất; báo đỏ nếu không có chỗ.
      const ok = snapToValid(false);
      if (ok) flashOk();
    });
    const close = () => { document.removeEventListener('keydown', esc); overlay.remove(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    overlay.querySelector('.sp-close').addEventListener('click', close);
    overlay.querySelector('.sp-cancel').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('.sp-apply').addEventListener('click', () => {
      if (!lastValid) { toastInvalid(); return; }   // chặn dán vào vùng không hợp lệ
      // u,v đang theo TOÀN ẢNH (gồm lề trong suốt) → quy về toạ độ MẶT HỘP để
      // applyHdsdSticker (dùng hệ mặt hộp) dán đúng chỗ người dùng thả.
      const c01 = (t) => Math.max(0, Math.min(1, t));
      const ub = c01((u - bounds.x0) / Math.max(1e-3, bounds.x1 - bounds.x0));
      const vb = c01((v - bounds.y0) / Math.max(1e-3, bounds.y1 - bounds.y0));
      sim.applyHdsdSticker?.(drugId, label, { u: ub, v: vb });
      close();
    });
  }

  // Khoanh KHUNG hộp trong ảnh mặt hộp bằng ALPHA (nền render trong suốt):
  // trả về {x0,y0,x1,y1} theo tỉ lệ 0..1. Đọc pixel lỗi (taint) → khung mặc định.
  function boxBoundsFromAlpha(faceCanvas) {
    const w = faceCanvas.width, h = faceCanvas.height;
    let data;
    try { data = faceCanvas.getContext('2d').getImageData(0, 0, w, h).data; }
    catch { return { x0: 0.06, y0: 0.05, x1: 0.94, y1: 0.95 }; }
    let x0 = w, y0 = h, x1 = 0, y1 = 0, any = false;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if (data[(y * w + x) * 4 + 3] > 128) {
          any = true;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (!any) return { x0: 0.06, y0: 0.05, x1: 0.94, y1: 0.95 };
    return { x0: x0 / w, y0: y0 / h, x1: x1 / w, y1: y1 / h };
  }

  // Bao bì ra lẻ: chọn đơn vị từ GIỎ RA LẺ + dạng (vỉ/gói/viên/ống) → ghi nhãn phong bì.
  const UNIT_TO_FORM = { 'vỉ': 'vi', 'gói': 'goi', 'viên': 'vien', 'ống': 'ong' };
  const RETAIL_FORM_VN = { vi: 'Vỉ', goi: 'Gói', vien: 'Viên', ong: 'Ống', lo: 'Lọ' };
  function openPackageFlow(packageType) {
    if (document.querySelector('.pkgflow-overlay')) return;
    const pkg = PACKAGE_TYPES[packageType] || PACKAGE_TYPES.white;
    // Nguồn: các ĐƠN VỊ RỜI (vỉ/gói/ống/lọ/viên) đang nằm TRONG KHAY BÁN HÀNG —
    // đóng gói ĐÚNG số lượng đã lấy vào bao bì ra lẻ (yêu cầu CBS 12/07 #2).
    const units = sim.getRetailUnitsInTray?.() || [];
    // [{ value=drugId, drug, unit=unitKind, qty, label }]
    const choices = units.map(u => ({
      value: u.key, drug: u.drug, unit: u.unitKind, qty: u.count,
      label: `${u.drug.brand || u.drug.name}${u.drug.strength ? ' · ' + u.drug.strength : ''} (${u.count} ${RETAIL_FORM_VN[u.unitKind] || u.unitKind})`
    }));
    const overlay = document.createElement('div');
    overlay.className = 'pkgflow-overlay';
    overlay.innerHTML = `
      <div class="pkgflow-modal">
        <div class="sp-head">
          <span>✉️ Đóng gói ra lẻ — <b>${pkg.label}</b></span>
          <button class="pkgflow-close" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="sp-hint">${choices.length
          ? (pkg.airtight
              ? 'Túi zip kín khí — chọn đơn vị rời trong khay để đựng (không in nhãn).'
              : 'Chọn đơn vị rời <b>trong khay bán hàng</b> để đóng vào bao bì. Số lượng đóng đúng bằng số đã lấy; đơn vị rời sẽ được thay bằng bao bì.')
          : 'Chưa có đơn vị rời trong khay. Hãy mở hộp, lấy số vỉ, gói hoặc ống cần bán rồi đưa vào khay trước.'}</div>
        <label class="le2-field">
          <span class="le2-lbl">Đơn vị rời trong khay bán hàng</span>
          <select class="pkgflow-drug">
            ${choices.length ? choices.map(c => `<option value="${c.value}">${c.label}</option>`).join('')
                             : '<option value="">— Khay chưa có đơn vị rời —</option>'}
          </select>
        </label>
        <div class="sp-foot">
          <button class="pkgflow-cancel" type="button">Huỷ</button>
          <button class="pkgflow-next" type="button" ${choices.length ? '' : 'disabled'}>${pkg.airtight ? '📦 Cho vào túi zip' : '➡️ Ghi nhãn & đóng gói'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const sel = overlay.querySelector('.pkgflow-drug');
    const close = () => { document.removeEventListener('keydown', esc); overlay.remove(); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    overlay.querySelector('.pkgflow-close').addEventListener('click', close);
    overlay.querySelector('.pkgflow-cancel').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('.pkgflow-next').addEventListener('click', () => {
      const chosen = choices.find(c => c.value === sel.value);
      if (!chosen) { alert('Khay chưa có đơn vị rời. Mở hộp, lấy số cần bán rồi đưa vào khay trước.'); return; }
      const drug = chosen.drug;
      const formType = chosen.unit;
      const qty = chosen.qty;
      const formVN = RETAIL_FORM_VN[formType] || formType;
      postAction('pack_retail', { drugId: drug.id, packageType, formType, qty });
      close();
      if (pkg.airtight) {
        // Túi zip cũng là bao bì ra lẻ → thay đơn vị rời bằng phong bì trong khay.
        const n = sim.packRetailUnitsInTray?.({ drugId: drug.id, unitKind: formType, packageType, formType, label: { packageType, drugText: `${drug?.brand || drug?.name || ''}${drug?.strength ? ' ' + drug.strength : ''}` } }) || 0;
        alert(`Đã đóng ${n} ${formVN} "${drug?.brand || ''}" vào túi zip kín khí.\n→ Bao bì đã vào KHAY BÁN HÀNG, mở POS để tính tiền.`);
        return;
      }
      openPackageEditor({
        drug, formType, packageType,
        onCreate: (lbl) => {
          postAction('pack_label', { ...lbl, qty });
          // Đóng gói xong → thay N đơn vị rời trong khay bằng 1 BAO BÌ RA LẺ có nhãn
          // (đúng số lượng); đơn vị rời biến mất — yêu cầu CBS 12/07 #2.
          const n = sim.packRetailUnitsInTray?.({ drugId: drug.id, unitKind: formType, packageType, formType, label: lbl }) || 0;
          showToast?.(`Đã đóng gói ${n} ${formVN} "${drug.brand || ''}" vào ${pkg.label} → bao bì đã vào KHAY BÁN HÀNG.`);
        }
      });
    });
  }

  // Notepad modal — bấm vào tờ giấy/bút trên bàn tư vấn để mở sổ ghi chép.
  // Nội dung lưu localStorage per-session để giữ giữa các phiên.
  function openNotepad() {
    if (document.querySelector('.notepad-overlay')) return;
    const KEY = 'tizia:pharm:notes';
    const overlay = document.createElement('div');
    overlay.className = 'notepad-overlay';
    overlay.innerHTML = `
      <div class="notepad-modal">
        <div class="notepad-head">
          <span>📝 Sổ ghi chép tư vấn</span>
          <button class="notepad-close" type="button" aria-label="Đóng">✕</button>
        </div>
        <textarea class="notepad-area" placeholder="Ghi chép triệu chứng, dị ứng, thuốc đang dùng, lời khuyên..."></textarea>
        <div class="notepad-foot">
          <span class="notepad-saved">Tự lưu khi gõ</span>
          <button class="notepad-clear" type="button">🗑 Xoá hết</button>
          <button class="notepad-done" type="button">✅ Xong</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const ta = overlay.querySelector('.notepad-area');
    const saved = overlay.querySelector('.notepad-saved');
    ta.value = localStorage.getItem(KEY) || '';
    ta.focus();
    const save = () => { localStorage.setItem(KEY, ta.value); saved.textContent = '✓ Đã lưu'; };
    ta.addEventListener('input', save);
    const close = () => { overlay.remove(); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    overlay.querySelector('.notepad-close').addEventListener('click', close);
    overlay.querySelector('.notepad-done').addEventListener('click', close);
    overlay.querySelector('.notepad-clear').addEventListener('click', () => { ta.value = ''; save(); });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', esc);
  }

  // Sales tray modal — bấm vào khay bán hàng để xem danh sách hộp thuốc đã
  // chuẩn bị (= picked drugs hiện tại). Hiện snapshot, không thay đổi pick.
  // Khay bán hàng — danh sách GOM NHÓM theo thuốc + dạng bán, chỉnh số lượng + / − / xoá (GV #264).
  const UNIT_WORD = { vi: 'vỉ', goi: 'gói', lo: 'lọ', ong: 'ống', vien: 'viên', device: 'cái' };
  function openSalesTray() {
    if (document.querySelector('.salestray-overlay')) return;
    const catMap = {};
    (sim.getCatalog?.() || []).forEach(it => { catMap[it.drug.id] = it; });
    const overlay = document.createElement('div');
    overlay.className = 'salestray-overlay';
    overlay.innerHTML = `
      <style>
        .salestray-g { display:flex; align-items:center; gap:8px; padding:7px 0; border-bottom:1px solid rgba(148,163,184,.18); }
        .salestray-g .salestray-item { flex:1; min-width:0; text-align:left; }
        .stg-kind { font-size:12px; opacity:.75; margin-left:4px; }
        .stg-qty { display:flex; align-items:center; gap:4px; }
        .stg-qty button { min-width:34px; min-height:34px; border-radius:8px; border:1px solid rgba(148,163,184,.4); background:rgba(15,23,42,.35); color:inherit; font:700 16px TiziaIcon,system-ui,sans-serif; cursor:pointer; }
        .stg-qty button:disabled { opacity:.35; cursor:default; }
        .stg-qty .stg-n { min-width:34px; text-align:center; font-weight:800; }
        .stg-qty .stg-del { border-color:#ef4444; color:#fca5a5; font-size:14px; }
      </style>
      <div class="salestray-modal">
        <div class="salestray-head">
          <span class="salestray-title">🛒 Khay bán hàng</span>
          <button class="salestray-close" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="salestray-body"></div>
        <div class="salestray-foot">
          <button class="salestray-done" type="button">Đóng</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const body = overlay.querySelector('.salestray-body');
    const esc = (x) => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function render() {
      const groups = sim.getTrayGroups?.() || [];
      const total = groups.reduce((t, g) => t + g.units, 0);
      overlay.querySelector('.salestray-title').textContent = `🛒 Khay bán hàng — đã chuẩn bị (${total})`;
      if (!groups.length) {
        body.innerHTML = '<div class="salestray-empty">Chưa có thuốc nào trong khay.<br>Click vào hộp thuốc trên kệ để đưa vào khay.</div>';
        return;
      }
      body.innerHTML = groups.map(g => {
        const it = catMap[g.drugId];
        const name = it ? (it.drug.brand || it.drug.name || g.drugId) : g.drugId;
        const kind = g.kind === 'pack' ? `phong bì ra lẻ (${g.units} đơn vị)` : g.kind === 'unit' ? (g.unitKind === 'vien' ? `${g.soVien} viên cắt lẻ` : UNIT_WORD[g.unitKind] || 'đơn vị lẻ') : 'hộp';
        return `<div class="salestray-g" data-key="${esc(g.key)}">
          <button class="salestray-item" type="button" data-id="${esc(g.drugId)}">💊 ${esc(name)}<span class="stg-kind">· ${esc(kind)}</span></button>
          <span class="stg-qty">
            <button type="button" data-d="-1" aria-label="Bớt 1">−</button>
            <span class="stg-n">${g.count}</span>
            <button type="button" data-d="1" aria-label="Thêm 1" ${g.canAdd ? '' : 'disabled title="Mở hộp để lấy thêm"'}>+</button>
            <button type="button" class="stg-del" data-d="all" aria-label="Xoá khỏi khay">🗑</button>
          </span>
        </div>`;
      }).join('');
      body.querySelectorAll('.salestray-g').forEach(row => {
        const key = row.dataset.key;
        row.querySelectorAll('.stg-qty button').forEach(btn => btn.addEventListener('click', () => {
          const d = btn.dataset.d === 'all' ? 'all' : +btn.dataset.d;
          const ok = sim.adjustTrayGroup?.(key, d);
          if (!ok && d === 1) showToast('Không thêm được: hết hàng trên kệ hoặc khay đã đầy.');
          render();
        }));
        // Bấm tên thuốc → mở cửa sổ chi tiết (ẩn nút "Đưa vào khay" vì đã ở khay).
        row.querySelector('.salestray-item').addEventListener('click', () => {
          const it = catMap[row.querySelector('.salestray-item').dataset.id];
          if (!it) return;
          close();
          openInspector({ drug: it.drug, meta: it.meta, fromTray: true, returnToShelf: () => {}, confirmToTray: () => {} });
        });
      });
    }
    render();
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    overlay.querySelector('.salestray-close').addEventListener('click', close);
    overlay.querySelector('.salestray-done').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
  }

  // 6. Camera preset buttons
  // Góc nhìn — gom các preset vào 1 dropdown gọn (thay vì dải nút wrap 2 hàng che ngăn tủ).
  const camSelect = $('cam-select');
  const presetKeys = Object.keys(sim.cameraPresets);
  // Phím tắt cho preset thứ 11 trở đi (sau 1–9 + 0): q w e r t y u… để MỌI góc nhìn
  // đều có phím tắt. Không xung WASD vì hotkey góc nhìn bị chặn khi đang đi dạo.
  const EXTRA_KEYS = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i'];
  const hotFor = (i) => i < 9 ? `${i + 1}` : i === 9 ? '0' : (EXTRA_KEYS[i - 10] || '');
  function applyPreset(key) {
    if (!sim.cameraPresets[key]) return;
    sim.setCameraPreset(key);
    if (camSelect) camSelect.value = key;
  }
  if (camSelect) {
    camSelect.innerHTML = Object.entries(sim.cameraPresets).map(([k, p], i) => {
      const h = hotFor(i);
      const hot = h ? ` [${h.toUpperCase()}]` : '';
      return `<option value="${k}" ${k === 'default' ? 'selected' : ''}>${p.label}${hot}</option>`;
    }).join('');
    camSelect.addEventListener('change', () => applyPreset(camSelect.value));
  }
  // 6a1. HOTKEY góc nhìn: 1–9 + 0 cho 10 góc đầu, q w e… cho các góc còn lại (mọi
  // góc đều có phím). [ ] lùi/tiến tuần tự. Bỏ qua khi gõ ô nhập / có modal / đi dạo.
  document.addEventListener('keydown', (e) => {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (sim.isWalkMode && sim.isWalkMode()) return;   // đi dạo: WASD để di chuyển, không bắt hotkey góc nhìn
    if (document.querySelector('.inspector-overlay, .pos-overlay, .label-overlay-v2, .pkg-overlay, .pkgflow-overlay, .salestray-overlay, .sticker-place-overlay, .notepad-overlay, .rpm-overlay')) return;
    let idx = -1;
    if (/^[1-9]$/.test(e.key)) idx = +e.key - 1;
    else if (e.key === '0') idx = 9;
    else if (EXTRA_KEYS.includes(e.key.toLowerCase())) idx = 10 + EXTRA_KEYS.indexOf(e.key.toLowerCase());
    else if (e.key === '[' || e.key === ']') {
      const cur = camSelect ? presetKeys.indexOf(camSelect.value) : 0;
      idx = (cur + (e.key === ']' ? 1 : -1) + presetKeys.length) % presetKeys.length;
    }
    if (idx >= 0 && idx < presetKeys.length) { applyPreset(presetKeys[idx]); e.preventDefault(); }
  });
  // 6a-cancel. Huỷ nhãn HDSD đang chờ dán (con trỏ đang "mang" nhãn).
  const pendingCancel = $('pending-label-cancel');
  if (pendingCancel) {
    pendingCancel.addEventListener('click', () => {
      sim.setPendingLabel(null);
      $('pending-label').hidden = true;
      showToast('Đã huỷ nhãn đang chờ dán.');
    });
  }

  // 6a2. Nút bật/tắt chế độ đi dạo (nhập vai nhân vật người thật).
  const walkBtn = $('walk-toggle');
  if (walkBtn && sim.setWalkMode) {
    walkBtn.addEventListener('click', () => {
      const on = !sim.isWalkMode();
      sim.setWalkMode(on);
      walkBtn.classList.toggle('active', on);
      walkBtn.textContent = on ? '🚶 Thoát đi dạo' : '🚶 Đi dạo (nhập vai)';
      const hint = $('walk-hint');
      if (hint) hint.hidden = !on;
      if (!on) { const p = $('walk-prompt'); if (p) p.hidden = true; }
    });
  }

  // 6a3. Chọn khách hàng: sáu mẫu người ở /sim3d/nguoi, chỉnh chiều cao, da, tóc,
  // áo, bệnh lý ngoài da, biểu cảm; nhớ qua localStorage.
  const avatarBtn = $('avatar-create');
  if (avatarBtn && sim.reloadAvatar) {
    const PRESETS = [['tho', 'Anh công nhân'], ['thanh-nien', 'Thanh niên'], ['phong-van', 'Anh văn phòng'], ['ban-hang', 'Chị nội trợ'], ['me-bau', 'Chị áo tím'], ['sinh-vien', 'Nữ sinh viên']];
    let overlay = null;
    const closeAvatarModal = () => { if (overlay) { overlay.remove(); overlay = null; } };
    function applyAvatar(url) {
      if (!url) return;
      try { localStorage.setItem(AVATAR_KEY, url); } catch {}
      sim.reloadAvatar(url);
      // reloadAvatar tạo lại nhân vật → áp lại chiều cao đang chọn
      const h = sim.getAvatarHeight ? sim.getAvatarHeight() : 1;
      setTimeout(() => sim.setAvatarHeight && sim.setAvatarHeight(h), 80);
    }
    avatarBtn.addEventListener('click', () => {
      if (overlay) return;
      const curH = sim.getAvatarHeight ? sim.getAvatarHeight() : 1;
      const curSkin = sim.getAvatarSkin ? sim.getAvatarSkin() : 0;
      const curShirt = sim.getAvatarShirt ? sim.getAvatarShirt() : null;
      const curCond = sim.getAvatarCondition ? sim.getAvatarCondition() : 'none';
      const curExpr = sim.getAvatarExpression ? sim.getAvatarExpression() : 'none';
      const curHair = sim.getAvatarHair ? (sim.getAvatarHair() || 'none') : 'none';
      // {i: index thật trong SKIN_TONES, c: màu xem trước} — xếp sáng → đậm.
      const SKIN_SW = [
        { i: 6, c: '#f3d3b0' }, // vàng sáng (người Việt) — mặc định
        { i: 2, c: '#fadcc8' }, // rất sáng
        { i: 1, c: '#f0c7a8' }, // sáng
        { i: 0, c: '#e3b491' }, // mặc định
        { i: 3, c: '#bd8b62' }, // ngăm
        { i: 4, c: '#9a6a45' }, // nâu
        { i: 5, c: '#6e4a34' }  // đậm
      ];
      const curNguoi = sim.getAvatarName ? sim.getAvatarName() : null;
      overlay = document.createElement('div');
      overlay.className = 'rpm-overlay';
      overlay.innerHTML = `
        <div class="rpm-modal rpm-modal-sm">
          <div class="rpm-head"><b>Khách hàng</b>
            <button class="rpm-close" type="button" aria-label="Đóng">✕</button></div>
          <div class="rpm-body">
            <div class="rpm-section">Người</div>
            <div class="rpm-presets rpm-wrap">
              ${PRESETS.map(([v, t]) => `<button class="rpm-chip rpm-nguoi ${v === curNguoi ? 'on' : ''}" data-k="${v}" type="button">${t}</button>`).join('')}
            </div>
            <div class="rpm-section">Chiều cao / vóc dáng</div>
            <div class="rpm-slider">
              <span>Thấp</span>
              <input id="rpm-height" type="range" min="0.9" max="1.12" step="0.01" value="${curH}" />
              <span>Cao</span>
            </div>
            <div id="rpm-hval" class="rpm-msg"></div>
            <div class="rpm-section">Tông da</div>
            <div class="rpm-swatches" id="rpm-skins">
              ${SKIN_SW.map(o => `<button class="rpm-sw ${o.i === curSkin ? 'on' : ''}" data-skin="${o.i}" style="background:${o.c}"></button>`).join('')}
            </div>
            <div class="rpm-section">Màu tóc</div>
            <div class="rpm-swatches" id="rpm-hairs">
              ${HAIR_SW.map(([v, c]) => `<button class="rpm-sw ${v === curHair ? 'on' : ''}" data-hair="${v}" style="background:${c}" title="${v}"></button>`).join('')}
            </div>
            <div class="rpm-section">Màu áo</div>
            <div class="rpm-swatches" id="rpm-shirts">
              ${SHIRT_COLORS.map(c => `<button class="rpm-sw ${c === curShirt ? 'on' : ''}" data-shirt="${c}" style="background:${c}"></button>`).join('')}
            </div>
            <div class="rpm-section">Tình trạng da (bệnh lý)</div>
            <div class="rpm-presets rpm-wrap" id="rpm-conds">
              ${CONDITIONS.map(([v, t]) => `<button class="rpm-chip ${v === curCond ? 'on' : ''}" data-cond="${v}" type="button">${t}</button>`).join('')}
            </div>
            <div class="rpm-section">Biểu cảm / tư thế</div>
            <div class="rpm-presets rpm-wrap" id="rpm-exprs">
              ${EXPRESSIONS.map(([v, t]) => `<button class="rpm-chip ${v === curExpr ? 'on' : ''}" data-expr="${v}" type="button">${t}</button>`).join('')}
            </div>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      const presets = overlay.querySelectorAll('.rpm-nguoi');
      presets.forEach(b => b.addEventListener('click', () => {
        presets.forEach(x => x.classList.toggle('on', x === b));
        applyAvatar(b.dataset.k); setTimeout(() => showH(+slider.value), 1500);
      }));
      const slider = overlay.querySelector('#rpm-height');
      const hval = overlay.querySelector('#rpm-hval');
      const showH = (v) => { hval.textContent = 'Khoảng ' + Math.round(100 * v * (sim.getAvatarBaseHeight ? sim.getAvatarBaseHeight() : 1.69)) + ' cm'; };
      showH(+slider.value);
      slider.addEventListener('input', () => {
        const v = +slider.value;
        sim.setAvatarHeight && sim.setAvatarHeight(v);
        try { localStorage.setItem(AVATAR_HEIGHT_KEY, String(v)); } catch {}
        showH(v);
      });
      overlay.querySelectorAll('#rpm-skins .rpm-sw').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('#rpm-skins .rpm-sw').forEach(x => x.classList.toggle('on', x === b));
        const t = +b.dataset.skin; sim.setAvatarSkin && sim.setAvatarSkin(t);
        try { localStorage.setItem(AVATAR_SKIN_KEY, String(t)); } catch {}
      }));
      overlay.querySelectorAll('#rpm-hairs .rpm-sw').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('#rpm-hairs .rpm-sw').forEach(x => x.classList.toggle('on', x === b));
        const h = b.dataset.hair; sim.setAvatarHair && sim.setAvatarHair(h === 'none' ? null : h);
        try { localStorage.setItem(AVATAR_HAIR_KEY, h); } catch {}
      }));
      overlay.querySelectorAll('#rpm-shirts .rpm-sw').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('#rpm-shirts .rpm-sw').forEach(x => x.classList.toggle('on', x === b));
        const hex = b.dataset.shirt; sim.setAvatarShirt && sim.setAvatarShirt(hex);
        try { localStorage.setItem(AVATAR_SHIRT_KEY, hex); } catch {}
      }));
      overlay.querySelectorAll('#rpm-conds .rpm-chip').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('#rpm-conds .rpm-chip').forEach(x => x.classList.toggle('on', x === b));
        const c = b.dataset.cond; sim.setAvatarCondition && sim.setAvatarCondition(c);
        try { localStorage.setItem(AVATAR_COND_KEY, c); } catch {}
      }));
      overlay.querySelectorAll('#rpm-exprs .rpm-chip').forEach(b => b.addEventListener('click', () => {
        overlay.querySelectorAll('#rpm-exprs .rpm-chip').forEach(x => x.classList.toggle('on', x === b));
        const e = b.dataset.expr; sim.setAvatarExpression && sim.setAvatarExpression(e);
        try { localStorage.setItem(AVATAR_EXPR_KEY, e); } catch {}
      }));
      overlay.querySelector('.rpm-close').addEventListener('click', closeAvatarModal);
      overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAvatarModal(); });
    });
  }

  // (Đã bỏ nút ▲▼ NGĂN — dùng kéo pan / hotkey góc nhìn thay thế.)

  // P3: Inspector modal — hộp thuốc zoom giữa màn hình, tự xoay, drag xoay,
  // info panel + 2 nút (Đưa vào khay / Trả về kệ). Dùng mini-scene Three.js riêng.
  // CSS cho 2 nút kiểm tra (#142) — TỰ CHÈN từ JS thay vì sửa CSS ở cả trang
  // Express lẫn trang Next (bản Next phải build lại mới ăn CSS). Cùng cách làm
  // với intro.js: 1 nguồn duy nhất, không lệch giữa 2 nơi.
  function injectCheckBtnStyle() {
    if (document.getElementById('pharmacomm-check-style')) return;
    const st = document.createElement('style');
    st.id = 'pharmacomm-check-style';
    st.textContent = `
      .ins-actions { flex-wrap: wrap; }
      .ins-check { flex: 1 1 45%; padding: 10px; border-radius: 10px; cursor: pointer;
        font-weight: 700; font-size: 12.5px; color: var(--text, #e2e8f0);
        background: rgba(56,189,248,.14); border: 1px solid rgba(56,189,248,.5); }
      .ins-check:hover:not(:disabled) { background: rgba(56,189,248,.24); }
      .ins-check.done { background: rgba(16,185,129,.18); border-color: rgba(16,185,129,.55); }
      .ins-dem { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 12px 14px; border-radius: 12px; background: rgba(245,158,11,.12); border: 1px solid rgba(245,158,11,.45); color: var(--text, #e2e8f0); font-size: 14px; }
      .ins-dem[hidden], .ins-actions button[hidden] { display: none; }
      .ins-dem p { margin: 0; flex: 1 1 100%; font-size: 15px; } .ins-dem p b { font-size: 22px; color: #fde68a; }
      .ins-dem button { min-height: 40px; padding: 0 14px; border-radius: 9px; border: 1px solid rgba(255,255,255,.28); background: rgba(255,255,255,.07); color: inherit; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer; }
      .ins-dem button:disabled { opacity: .4; cursor: default; }
      .ins-dem .so { display: flex; align-items: center; gap: 4px; } .ins-dem .so b { min-width: 62px; text-align: center; } .ins-dem .so button { width: 42px; padding: 0; font-size: 18px; }
      .ins-nhac { position: absolute; left: 12px; right: 12px; bottom: 12px; text-align: center; font-size: 13px; color: #3d4b57; pointer-events: none; }
      @media (max-height: 480px) { .inspector-modal.mo .ins-meta, .inspector-modal.mo .ins-generic, .inspector-modal.mo .ins-tag { display: none; } }
      @media (max-width: 760px) and (orientation: portrait) {
        .inspector-modal.mo { grid-template-rows: minmax(0, 1fr) auto; } .inspector-modal.mo .ins-meta, .inspector-modal.mo .ins-generic, .inspector-modal.mo .ins-tag { display: none; }
        .ins-dem { padding: 9px 12px; } .ins-dem p { flex: 1 1 auto; }
      }
    `;
    document.head.appendChild(st);
  }

  function openInspector({ drug, meta, confirmToTray, returnToShelf, fromTray = false, moSan = false }) {
    injectCheckBtnStyle();
    // Khi mở từ khay bán hàng (hoặc thuốc đã nằm trong khay) → ẩn nút "Đưa vào
    // khay" vì đã ở trên khay rồi.
    const alreadyInTray = fromTray || (sim.getPickedIds?.() || []).includes(drug.id);
    // Quy cách bao bì ngoài: carton (hộp) vs bottle/infusion (chai). Chai bán
    // NGUYÊN CHAI (không tách lẻ) → ẩn nút "Tách lẻ", chỉ "Đưa vào khay".
    const pkgKind = (() => {
      const f = (drug.form || '').toLowerCase();
      const p = (drug.pack || drug.packaging || '').trim().toLowerCase();
      if (/truyền/.test(f)) return 'infusion';
      if (/^chai/.test(p) && !/hộp/.test(p)) return 'bottle';
      return 'carton';
    })();
    const laHop = pkgKind === 'carton' && quyCach(drug).loai !== 'thietbi' && !deviceModelFor(drug);   // hộp giấy mở nắp lấy từng đơn vị được
    const overlay = document.createElement('div');
    overlay.className = 'inspector-overlay';
    overlay.innerHTML = `
      <div class="inspector-modal">
        <button class="ins-close" type="button" aria-label="Đóng">✕</button>
        <div class="inspector-3d"></div>
        <div class="inspector-info">
          <!-- Phần cuộn (thông tin + nhãn). 3 nút nằm NGOÀI vùng cuộn → ghim sát
               đáy dialog, không bị nội dung che/đẩy (thầy yêu cầu sát đáy). -->
          <div class="ins-scroll">
            <div class="ins-head">
              <div class="ins-brand">${drug.brand || drug.name}</div>
              <div class="ins-generic">${drug.generic || ''} · ${drug.strength || ''}</div>
              ${drug.isRx ? '<span class="ins-tag ins-rx">Rx · Kê đơn</span>' : '<span class="ins-tag ins-otc">OTC</span>'}
              ${drug.isAntibiotic ? '<span class="ins-tag ins-abx">Kháng sinh</span>' : ''}
              ${drug.isHazardPregnancy ? '<span class="ins-tag ins-warn">⚠️ Thai kỳ</span>' : ''}
            </div>
            <!-- Bỏ bảng thông tin trùng với nhãn — chỉ giữ thông tin VẬN HÀNH
                 không có trên nhãn: tồn kho, đơn giá, mã vạch. -->
            <div class="ins-meta">
              <span>📦 Tồn kho: <b>${meta.stock} hộp</b></span>
              <span>💵 Đơn giá: <b>${(drug.unitPrice || 0).toLocaleString('vi')} đ</b></span>
              <span>🏷️ <code>${drug.barcode || drug.sku || '—'}</code></span>
            </div>
            ${laHop ? '<div class="ins-dem" hidden></div>' : ''}
            <!-- Yêu cầu thầy #5: BỎ panel nhãn mô phỏng — mọi thông tin nhãn đã in
                 ĐẦY ĐỦ lên hộp + bao bì trực tiếp. (Bỏ luôn dòng hướng dẫn xoay hộp.) -->
          </div>
          <div class="ins-actions">
            <!-- #142: hai nút KIỂM TRA có thật trong mô phỏng. Đặc tả cấm tính điểm
                 thao tác chỉ vì sinh viên NÓI đã làm, nên phải có hành động thật để
                 ghi vào nhật ký thì tiêu chí C3/C4 mới được chấm. -->
            <button class="ins-check" type="button" data-check="info">Kiểm tra tên – hàm lượng – dạng bào chế</button>
            <button class="ins-check" type="button" data-check="expiry">Kiểm tra hạn dùng</button>
            <button class="ins-return" type="button">Trả về kệ</button>
            ${laHop ? '<button class="ins-retail" type="button"></button>' : ''}
            ${alreadyInTray ? '' : '<button class="ins-confirm" type="button">Đưa vào khay (Quét barcode)</button>'}
            ${laHop ? '<button class="ins-confirm ins-xong" type="button" hidden></button>' : ''}
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    // Canvas + WebGL context DÙNG CHUNG (acquireInspectorRenderer) — không tạo
    // context mới mỗi lần mở (nguyên nhân "bấm thuốc load mãi" trên máy yếu).
    const { canvas, renderer } = acquireInspectorRenderer();
    overlay.querySelector('.inspector-3d').appendChild(canvas);
    const fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
    };
    const scene2 = new THREE.Scene();
    scene2.background = new THREE.Color(0xe3e9ed);
    const camera2 = new THREE.PerspectiveCamera(35, 1, 0.01, 10);
    // Distance trước đây fixed 0.62m cho box 0.27m cao. Nay box đổi theo dạng,
    // distance tỷ lệ với chiều cao + chiều rộng để box luôn lọt khung.
    // Tính sau khi build box (xem dưới).
    camera2.position.set(0.0, 0.05, 0.62);
    // Lighting sáng hơn (ambient 0.9 + 2 dir 1.1 / 0.5) để màu accent đỏ/cam
    // trên nhãn hộp hiển thị đúng tông, không bị tối thành xám.
    const ambient = new THREE.AmbientLight(0xffffff, 2.1);
    scene2.add(ambient);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.4);
    dir1.position.set(0.3, 0.5, 0.4);
    scene2.add(dir1);
    const dir2 = new THREE.DirectionalLight(0xffffff, 1.2);
    dir2.position.set(-0.3, -0.2, -0.4);
    scene2.add(dir2);
    // OrbitControls cho drag xoay manual
    const ctrl = new OrbitControls(camera2, canvas);
    ctrl.enableDamping = true;
    ctrl.minDistance = 0.18; ctrl.maxDistance = 1.2;
    ctrl.enablePan = false;
    ctrl.autoRotate = true;
    ctrl.autoRotateSpeed = 1.5;
    // Khi user kéo → tắt auto-rotate
    ctrl.addEventListener('start', () => { ctrl.autoRotate = false; });

    // Build hộp thuốc 3D — DÙNG CHÍNH makeDrugLabelTex từ scene.js để
    // tem inspector KHỚP 100% với tem trên kệ (cùng variant + watermark +
    // badge theo hash SKU). Trước đây inspector vẽ riêng → 2 nơi khác nhau.
    const body = pkgKind === 'carton' ? mauHop(drug).nen : (drug.bodyColor || '#f8fafc');
    // Lấy ĐÚNG dim hộp như trên kệ (theo dạng bào chế + scale per-SKU).
    // Nhân lên ~1.7x để hộp inspector to gấp ~2 so với shelf (xem cho rõ),
    // nhưng GIỮ TỶ LỆ → spray cao thì inspector cũng cao, tablet hộp ngắn thì
    // inspector ngắn — KHÔNG còn fix cứng 0.18×0.27.
    const style = getBoxStyle(drug);
    const SCALE = 1.7;
    const w = style.w * SCALE;
    const h = style.h * SCALE;
    const d = style.d * SCALE;
    // Camera lùi đủ xa: dist ≈ max(w,h) × 1.9 để hộp cao lẫn rộng đều lọt khung
    const camDist = Math.max(Math.max(w, h) * 1.9, (h / 2) / Math.tan(17.5 * Math.PI / 180) * 1.12 + Math.hypot(w, d) / 2);   // hộp đứng, dày: chừa cả phần góc hộp quay về phía mắt
    camera2.position.set(0, 0, camDist);
    ctrl.minDistance = camDist * 0.4;
    ctrl.maxDistance = camDist * 3;
    ctrl.update();
    const boxMat = new THREE.MeshStandardMaterial({ color: body, roughness: 0.75 });
    const accent = drug.groupAccent || '#0d9488';
    // NHÃN ÁP TRỰC TIẾP lên mặt hộp (multi-material) — KHÔNG còn plane nổi + dải
    // stripe 3D như trước → hết z-fighting, dải trang trí không đè chữ (chữ nằm
    // trong texture, luôn là lớp trên cùng của mặt hộp).
    let X = null;   // cảnh hộp mở nắp được (xem-hop.js); các dạng khác dựng như cũ bên dưới
    const tex = laHop ? null : makeDrugLabelTex(drug); if (tex) tex.anisotropy = 4;
    const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    // Mặt SAU: nhãn CHI TIẾT đủ trường TT 01/VBHN-BYT (yêu cầu #4) — xoay hộp để
    // đọc đủ Thành phần/Quy cách/SĐK/Lô/NSX-HSD/Bảo quản/Cơ sở SX/Xuất xứ.
    const tex2 = laHop ? null : makeDrugBackLabelTex(drug); if (tex2) tex2.anisotropy = 4;
    const backMat = new THREE.MeshStandardMaterial({ map: tex2, roughness: 0.6 });
    // Bao bì NGOÀI phải đúng QUY CÁCH đóng gói: "Chai …ml"/dịch truyền → CHAI
    // thật (không có hộp giấy ngoài). Khớp packType()+buildBottlePackage() của
    // scene.js để inspector hiện đúng hình như trên kệ (user phản ánh: kệ là chai
    // nhưng bấm vào lại ra hộp).
    const sideTex = laHop ? null : makeDrugSideLabelTex(drug), nd = laHop ? null : makeDrugCapTex(drug), sideTexL = nd ? makeDrugSideLabelTex(drug, 3, true) : sideTex;   // nd: nắp và đáy của thuốc có mẫu riêng
    // pkgKind đã tính ở đầu openInspector (dùng chung cho nút + 3D).
    const devMain = deviceModelFor(drug);
    if (devMain) {
      // THIẾT BỊ có model .glb → hiển thị CHÍNH model đó (khớp 100% với trên kệ),
      // không dựng hộp giấy. Auto-rotate của OrbitControls xoay quanh gốc.
      const g = new THREE.Group();
      scene2.add(g);
      swapUnitToGlb(g, devMain.file, Math.max(w, h) * 1.05);
    } else if (laHop) {
      fit(); camera2.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight); camera2.updateProjectionMatrix();
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      dir1.position.set(0.35, 1.1, 0.55); dir1.castShadow = true; dir1.shadow.mapSize.set(1024, 1024); Object.assign(dir1.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.1, far: 3 }); dir1.shadow.bias = -0.0005; dir1.shadow.normalBias = 0.002; dir1.shadow.radius = 4;
      X = dungXemHop({ scene: scene2, camera: camera2, ctrl, canvas, drug, meta, lo: loHan(drug), style, ty: SCALE, con: trongHop(drug), khiDoi: () => veNutHop() });
      X.xemHop(1); X.tick(2); ctrl.autoRotate = !moSan; sim.xemHop = X;   // để thử tay từ bảng điều khiển, như __sim
    } else if (pkgKind === 'carton') {
      // HỘP GIẤY: BoxGeometry material order +X,-X,+Y,-Y,+Z(trước),-Z(sau).
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
        [boxMat, boxMat, nd ? new THREE.MeshStandardMaterial({ map: nd.nap, roughness: 0.6 }) : boxMat, nd ? new THREE.MeshStandardMaterial({ map: nd.day, roughness: 0.6 }) : boxMat, frontMat, backMat]);
      scene2.add(box);
      // Mặt ±X: side label (brand dọc) — plane lệch ra 4mm + polygonOffset tránh z-fight.
      const mkSideMat = (t = sideTex) => new THREE.MeshStandardMaterial({
        map: t, roughness: 0.7,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
      });
      const sideR = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mkSideMat());
      sideR.position.x = w / 2 + 0.0006; sideR.rotation.y = Math.PI / 2; scene2.add(sideR);
      const sideL = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mkSideMat(sideTexL));
      sideL.position.x = -w / 2 - 0.0006; sideL.rotation.y = -Math.PI / 2; scene2.add(sideL);
    } else {
      // CHAI / DỊCH TRUYỀN: thân trụ + vai + cổ + nắp + nhãn IN TRỰC TIẾP cuốn
      // quanh ~120° mặt trước. Dịch truyền: thuỷ tinh trong mờ, nắp màu nhóm.
      const isInf = pkgKind === 'infusion';
      const r = Math.min(w, d) * 0.5;
      const bodyH = h * (isInf ? 0.76 : 0.70);
      const neckR = r * 0.40, neckH = h * 0.10, capH = h * 0.11, baseY = -h / 2;
      const glassMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(isInf ? '#dbeafe' : body),
        roughness: isInf ? 0.15 : 0.45, metalness: 0,
        transparent: isInf, opacity: isInf ? 0.5 : 1
      });
      const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyH, 28), glassMat);
      bodyMesh.position.y = baseY + bodyH / 2; scene2.add(bodyMesh);
      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(neckR, r, h * 0.10, 28), glassMat);
      shoulder.position.y = baseY + bodyH + h * 0.05; scene2.add(shoulder);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(neckR, neckR, neckH, 20), glassMat);
      neck.position.y = baseY + bodyH + h * 0.10 + neckH / 2; scene2.add(neck);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(neckR * 1.25, neckR * 1.25, capH, 20),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(accent), roughness: 0.5 }));
      cap.position.y = h / 2 - capH / 2; scene2.add(cap);
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 1.01, r * 1.01, bodyH * 0.82, 28, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide,
          polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
      );
      label.position.y = baseY + bodyH * 0.46; scene2.add(label);
    }

    // Nếu hộp/chai này ĐÃ được dán nhãn HDSD (trong khay) → HIỆN sticker trên mô
    // hình 3D inspector tại đúng vị trí đã dán, dùng CHÍNH hàm vẽ nhãn lúc dán
    // (sim.makeHdsdStickerTex) để khớp 100%. Sửa lỗi: dán rồi xem 3D không thấy nhãn.
    const _applied = sim.getLabels?.()[drug.id];
    if (_applied && _applied.placement) {
      const uu = Math.max(0, Math.min(1, _applied.placement.u ?? 0.5));
      const vv = Math.max(0, Math.min(1, _applied.placement.v ?? 0.5));
      const skTex = sim.makeHdsdStickerTex?.(_applied);
      if (skTex) {
        skTex.anisotropy = 4;
        const skMat = new THREE.MeshStandardMaterial({ map: skTex, roughness: 0.6, side: THREE.DoubleSide,
          polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
        // Tỉ lệ nhãn PORTRAIT 360:480 (khớp bản soạn). Chai → UỐN TRÒN, hộp → phẳng.
        if (pkgKind === 'carton') {
          const faceW = w * 0.92, faceH = h * 0.88;
          const sw = Math.min(faceW * 0.42, faceH * 0.62 * (360 / 480));
          const sh = sw * (480 / 360);
          let scx = (uu - 0.5) * faceW, scy = (0.5 - vv) * faceH;
          scx = Math.max(-faceW / 2 + sw / 2, Math.min(faceW / 2 - sw / 2, scx));
          scy = Math.max(-faceH / 2 + sh / 2, Math.min(faceH / 2 - sh / 2, scy));
          const skMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), skMat);
          skMesh.position.set(scx, scy, d / 2 + 0.0015); // SÁT mặt hộp (chạm)
          if (X) { skMesh.position.divideScalar(SCALE); skMesh.scale.setScalar(1 / SCALE); X.hop.add(skMesh); } else scene2.add(skMesh);
        } else {
          // Chai: cylinder segment ôm thân.
          const r = Math.min(w, d) * 0.5;
          const bodyH = h * 0.74, baseY = -h / 2;
          const sh = Math.min(bodyH * 0.6, r * 2.0 * (480 / 360));
          const sw = sh * (360 / 480);
          const arc = Math.min(Math.PI * 0.72, sw / r);
          const skMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(r * 1.02, r * 1.02, sh, 28, 1, true, -arc / 2, arc), skMat);
          let scy = baseY + bodyH * (1 - vv);
          scy = Math.max(baseY + sh / 2, Math.min(baseY + bodyH - sh / 2, scy));
          skMesh.position.set(0, scy, 0);
          scene2.add(skMesh);
        }
      }
    }

    let stopped = false, luc = performance.now(), doiCo = false;
    function tick(now) {
      if (stopped) return;
      if (doiCo) {   // vẽ lại ngay trong khung hình này để không nháy
        doiCo = false; fit(); const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
        if (Math.abs(a - camera2.aspect) > 0.002) { camera2.aspect = a; camera2.updateProjectionMatrix(); X.coLai(); }
      }
      X?.tick(Math.min(60, Math.max(0, now - luc))); luc = now;
      if (!X?.dangQuay) ctrl.update();
      renderer.render(scene2, camera2);
      requestAnimationFrame(tick);
    }
    fit(); requestAnimationFrame(tick);
    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    // Khung 3D đổi cỡ cả khi cửa sổ không đổi (điện thoại: mở hộp thì phần hình cao lên) → tính lại tỉ lệ, nếu không hộp bị kéo méo.
    const canhCo = X && window.ResizeObserver ? new ResizeObserver(() => { doiCo = true; }) : null; canhCo?.observe(canvas);

    function close() {
      stopped = true;
      window.removeEventListener('resize', onResize); canhCo?.disconnect(); if (X) sim.xemHop = null;
      document.removeEventListener('keydown', insEsc);
      // KHÔNG dispose renderer — context dùng chung, giữ cho lần mở sau (mở lại
      // tức thì). Chỉ dọn tài nguyên của RIÊNG lần mở này: listener OrbitControls
      // gắn trên canvas chung, geometry (VRAM) + 3 texture tự tạo.
      ctrl.dispose(); X?.huy(); renderer.shadowMap.enabled = false;
      scene2.traverse((o) => { o.geometry?.dispose?.(); });
      renderer.renderLists?.dispose?.();
      tex?.dispose(); tex2?.dispose(); sideTex?.dispose(); sideTexL?.dispose(); nd?.nap.dispose(); nd?.day.dispose();
      overlay.remove();
    }
    // #142 — hai nút kiểm tra: ghi nhật ký thao tác + xác nhận ngay trên màn hình
    // để người học thấy mình vừa đối chiếu thông tin gì.
    overlay.querySelectorAll('.ins-check').forEach((b) => {
      b.addEventListener('click', () => {
        const kind = b.dataset.check;
        const base = { drugId: drug.id, drugName: drug.brand || drug.name };
        X?.xem(kind === 'expiry' ? 'han' : 'truoc');   // xoay tới đúng mặt hộp có thông tin
        if (b.classList.contains('done')) return;
        if (kind === 'expiry') {
          postAction('check_expiry', { ...base, expiry: meta?.expiry || drug.expiry || null });
        } else {
          postAction('check_drug_info', { ...base, strength: drug.strength || null, form: drug.form || null });
        }
        b.classList.add('done');
        b.textContent = kind === 'expiry' ? '✓ Đã kiểm tra hạn dùng' : '✓ Đã kiểm tra tên – hàm lượng – dạng';
        b.disabled = !X;
      });
    });
    overlay.querySelector('.ins-return').addEventListener('click', () => {
      returnToShelf?.();
      close();
    });
    // Nút X góc phải trên — đóng inspector (trả thuốc về kệ).
    overlay.querySelector('.ins-close').addEventListener('click', () => {
      returnToShelf?.();
      close();
    });
    // Click nền tối ngoài modal cũng đóng.
    overlay.addEventListener('click', (e) => { if (e.target === overlay && (!X || X.tt === 'dong')) { returnToShelf?.(); close(); } });
    // Phím ESC đóng.
    const insEsc = (e) => { if (e.key === 'Escape') { returnToShelf?.(); close(); } };
    document.addEventListener('keydown', insEsc);
    overlay.querySelector('.ins-confirm:not(.ins-xong)')?.addEventListener('click', () => { confirmToTray?.(); close(); });
    if (X) { ganNutHop(); if (moSan) moHop(); }
    postAction('inspect_drug', { drugId: drug.id });

    // ── Mở hộp, lấy và đếm ngay tại cửa sổ này (thiết kế của giảng viên 30/12/2026) ──
    // đóng → (Mở hộp) → mở: lấy/bỏ lại → (Xác nhận & Đóng hộp) → xong: đưa số đã lấy vào khay
    function moHop() { X.mo(); postAction('open_box_unit', { drugId: drug.id, drugName: drug.brand || drug.name, unit: quyCach(drug).tu }); }
    function ganNutHop() {
      const nut = (c) => overlay.querySelector(c), tu = quyCach(drug).tu;
      nut('.ins-retail').addEventListener('click', () => { if (X.tt === 'mo') X.lay(); else moHop(); });
      nut('.ins-xong').addEventListener('click', () => {
        if (X.tt === 'xong') return vaoKhayLe();
        const n = demLay(drug, X.daLay); X.dong();
        postAction('close_box_unit', { drugId: drug.id, drugName: drug.brand || drug.name, unit: tu, qty: X.daLay.length ? n.chu : 0 });   // ghi nhận số đã lấy để chấm so với đơn
      });
      veNutHop();
    }
    let soCat = 0;   // đang chọn số viên cắt lẻ (0: không)
    function veNutHop() {
      if (!X) return; const nut = (c) => overlay.querySelector(c), q = quyCach(drug), tt = X.tt, ds = X.daLay, n = demLay(drug, ds), tong = demLay(drug, trongHop(drug)).chu, o = nut('.ins-dem');
      const hien = (c, co) => { const b = nut(c); if (b) b.hidden = !co; };
      nut('.inspector-modal').classList.toggle('mo', tt !== 'dong');
      hien('[data-check=info]', tt === 'dong'); hien('[data-check=expiry]', tt === 'dong'); hien('.ins-return', tt !== 'mo'); hien('.ins-confirm:not(.ins-xong)', tt === 'dong'); hien('.ins-xong', tt !== 'dong');
      const con = tomTatHop(drug), r = nut('.ins-retail'); r.disabled = tt === 'mo' && !X.trong.length;
      r.textContent = tt === 'mo' ? (X.trong.length ? `Lấy 1 ${q.tu}` : 'Hộp đã hết') : tt === 'xong' ? 'Mở lại hộp' : `Mở hộp${con ? ` (còn ${con.con} ${con.tu})` : ''}`;
      nut('.ins-xong').textContent = tt === 'xong' ? `Đưa ${n.chu} vào khay (Quét barcode)` : ds.length ? 'Xác nhận & Đóng hộp' : 'Đóng hộp';
      let nh = nut('.ins-nhac'); if (!nh) { nh = document.createElement('div'); nh.className = 'ins-nhac'; nut('.inspector-3d').appendChild(nh); }
      nh.textContent = tt === 'mo' && !ds.length ? `Bấm vào miệng hộp để lấy từng ${q.tu}` : tt === 'mo' && ds.length === 1 ? `Bấm vào ${q.tu} bên ngoài để bỏ lại hộp` : '';
      o.hidden = tt === 'dong'; if (o.hidden) return;
      const tien = ds.reduce((a, x) => a + giaLe(drug, x.length), 0);
      o.innerHTML = `<p>Đã lấy: <b>${n.vien ? n.chu : n.nguyen}</b> / ${tong}${tien ? ` · ${tien.toLocaleString('vi')} đ` : ''}</p>`;
      if (tt !== 'mo') return;
      const them = (chu, f, tat, cha = o) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = chu; b.disabled = !!tat; b.addEventListener('click', f); cha.appendChild(b); return b; };
      const m = X.viCat(); if (!m) soCat = 0;
      if (soCat) {
        const s = document.createElement('span'); s.className = 'so'; const doi = (k) => { soCat = Math.max(1, Math.min(m.o.length - 1, soCat + k)); X.veCat(soCat); veNutHop(); };
        them('−', () => doi(-1), soCat <= 1, s).setAttribute('aria-label', 'Bớt một viên'); const b = document.createElement('b'); b.textContent = `${soCat} viên`; s.appendChild(b); them('+', () => doi(1), soCat >= m.o.length - 1, s).setAttribute('aria-label', 'Thêm một viên'); o.appendChild(s);
        them('Cắt', () => { const k = soCat; soCat = 0; X.cat(k); }); them('Thôi', () => { soCat = 0; X.thoiCat(); veNutHop(); });
        return;
      }
      them(`Bỏ lại 1 ${ds.length && ds[ds.length - 1].length < q.moiTam ? 'mảnh' : q.tu}`, () => X.boLai(), !ds.length);
      if (q.loai === 'vi') them('Cắt lẻ viên', () => { soCat = Math.min(m.o.length - 1, Math.max(1, Math.round(m.o.length / 2))); X.nhinCat(); X.veCat(soCat); veNutHop(); }, !m);
    }
    function vaoKhayLe() {
      // các món giống nhau vào khay cùng một lượt quét
      const q = quyCach(drug), nhom = new Map(); for (const o of X.daLay) { const k = q.loai === 'vi' ? o.join() : ''; nhom.set(k, [...(nhom.get(k) || []), o]); }
      const xong = []; let n = 0;
      for (const ds of nhom.values()) {
        const o = ds[0].slice(), le = q.loai === 'vi' && o.length < q.moiTam, lo = loHan(drug), st = getBoxStyle(drug);
        const k = sim.pickUnitToTray?.({ drugId: drug.id, drug, unitKind: le ? 'vien' : q.loai, soVien: q.loai === 'vi' ? o.length : 1, qty: ds.length, build: () => dungMon(drug, lo, st, { o: q.loai === 'vi' ? o : null, meta }), traLai: () => { traVeHop(drug, o); sim.capNhatHopRaLe?.(); } }) || 0;
        xong.push(...ds.slice(0, k)); n += k;
      }
      if (!n) return showToast?.('Khay bán hàng đã đầy.');
      const chu = demLay(drug, xong), le = chu.vien > 0; postAction('retail_split', { drugId: drug.id, drugName: drug.brand || drug.name, unit: le ? 'viên' : q.tu, qty: le ? xong.reduce((a, o) => a + o.length, 0) : n });
      X.boDaLay(xong); ghiHop(drug, [...X.trong, ...X.daLay]); sim.capNhatHopRaLe?.();
      if (X.daLay.length) return showToast?.(`Khay chỉ còn chỗ cho ${chu.chu}.`);
      close(); showToast?.(le ? `Đã đưa ${chu.chu} vào khay. Viên cắt lẻ cần bao bì ghi tên, cách dùng, hạn dùng: bấm vào khay bao bì trên quầy.` : `Đã đưa ${chu.chu} vào khay.`);
    }
  }

  // P2: Modal tra cứu Dược thư 2018 / MIMS Pharmacy.
  function openReferenceBook(bookId) {
    const isDuocThu = bookId === 'duocthu2018';
    const meta = isDuocThu
      ? { title: '📕 Dược thư Quốc gia 2018', accent: '#7f1d1d',
          subtitle: 'Bộ Y tế – Dược thư Quốc gia Việt Nam (NXB Y học)' }
      : { title: '📒 MIMS Pharmacy Việt Nam', accent: '#b45309',
          subtitle: 'Cập nhật thông tin kê đơn & tương tác thuốc thực hành' };
    const catalog = sim.getCatalog ? sim.getCatalog() : [];
    const overlay = document.createElement('div');
    overlay.className = 'pos-overlay book-overlay';
    overlay.innerHTML = `
      <div class="book-modal">
        <div class="book-head" style="background:${meta.accent}">
          <div>
            <div class="book-title">${meta.title}</div>
            <div class="book-sub">${meta.subtitle}</div>
          </div>
          <button class="book-close" type="button">✕</button>
        </div>
        <div class="book-body">
          <div class="book-left">
            <input class="book-search" type="search" placeholder="🔎 Nhập tên thuốc / hoạt chất / SKU…"/>
            <div class="book-list"></div>
          </div>
          <div class="book-right">
            <div class="book-empty">Chọn 1 thuốc để xem chuyên luận đầy đủ.</div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const $$ = (s) => overlay.querySelector(s);
    const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    function renderList(q) {
      const qn = norm(q.trim());
      const matches = catalog.filter(({ drug }) =>
        !qn || norm(drug.brand).includes(qn) || norm(drug.name).includes(qn) ||
        norm(drug.generic).includes(qn) || norm(drug.sku).includes(qn)
      ).slice(0, 50);
      $$('.book-list').innerHTML = matches.length
        ? matches.map(({ drug }) => `
          <div class="book-row" data-id="${drug.id}">
            <div><b>${drug.brand || drug.name}</b> <span class="book-sku">${drug.sku}</span></div>
            <div style="color:#94a3b8;font-size:11px">${drug.generic || ''} · ${drug.strength || ''}</div>
          </div>`).join('')
        : '<div style="padding:14px;color:#94a3b8">Không có kết quả.</div>';
    }
    function renderDetail(id) {
      const entry = catalog.find(c => c.drug.id === id);
      if (!entry) return;
      const { drug, meta: m } = entry;
      $$('.book-right').innerHTML = `
        <div class="book-detail">
          <h2>${drug.brand || drug.name}</h2>
          <div class="book-detail-sub">${drug.generic || ''} · ${drug.strength || ''}</div>
          <table class="book-detail-tbl">
            <tr><td>Hoạt chất</td><td>${drug.generic || '—'}</td></tr>
            <tr><td>Hàm lượng</td><td>${drug.strength || '—'}</td></tr>
            <tr><td>Dạng bào chế</td><td>${drug.form || '—'}</td></tr>
            <tr><td>Phân nhóm</td><td>${drug.category || '—'}</td></tr>
            <tr><td>Quy cách</td><td>${drug.pack || '—'}</td></tr>
            <tr><td>Đơn vị nhỏ nhất</td><td>${drug.retailUnit || '—'}</td></tr>
            <tr><td>Barcode</td><td><code>${drug.barcode || '—'}</code></td></tr>
            <tr><td>Hạn dùng</td><td>${m.expiry}</td></tr>
            <tr><td>Tồn kho</td><td>${m.stock} hộp</td></tr>
            <tr><td>Đơn giá</td><td>${(drug.unitPrice || 0).toLocaleString('vi')} đ</td></tr>
            <tr><td>Kê đơn</td><td>${drug.isRx ? '✅ Có (Rx)' : '❌ Không (OTC)'}</td></tr>
            <tr><td>Kháng sinh</td><td>${drug.isAntibiotic ? '✅' : '—'}</td></tr>
            <tr><td>Cẩn trọng thai kỳ</td><td>${drug.isHazardPregnancy ? '⚠️ CÓ' : '—'}</td></tr>
          </table>
          ${isDuocThu ? `
            <h3>Chuyên luận (Dược thư)</h3>
            <p><b>Chỉ định:</b> Theo hướng dẫn chuyên ngành — xem chi tiết trong Dược thư Quốc gia 2018, chuyên luận ${drug.generic || drug.name}.</p>
            <p><b>Liều dùng:</b> Cần tham khảo bác sĩ/bộ Y tế cho từng đối tượng.</p>
            <p><b>Chống chỉ định:</b> Mẫn cảm với thành phần hoạt chất, các trường hợp đặc biệt theo chuyên luận.</p>
            <p><b>Tác dụng KMM:</b> Tham khảo Dược thư.</p>
          ` : `
            <h3>Thông tin MIMS</h3>
            <p><b>Cảnh báo tương tác:</b> Kiểm tra tương tác với các thuốc khác trên đơn trước khi giao.</p>
            <p><b>Lưu ý kê đơn:</b> Theo dõi BN sau dùng 24-48h, hỏi tiền sử dị ứng.</p>
            <p><b>Khuyến cáo:</b> Tham khảo MIMS Pharmacy Việt Nam phiên bản mới nhất.</p>
          `}
        </div>`;
    }
    $$('.book-close').addEventListener('click', () => overlay.remove());
    $$('.book-search').addEventListener('input', (e) => renderList(e.target.value));
    $$('.book-list').addEventListener('click', (e) => {
      const r = e.target.closest('.book-row');
      if (r) renderDetail(r.dataset.id);
    });
    renderList('');
    postAction('open_reference_book', { bookId });
  }

  // 7. Modal handlers: Prescription / Doctor phone / Senior pharmacist
  // P6a: Đơn thuốc theo Thông tư 26/2025/TT-BYT — mẫu chuẩn pháp lý.
  function openPrescription() {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    const rxCode = 'ĐT-' + Date.now().toString().slice(-8);
    const overlay = document.createElement('div');
    overlay.className = 'rx-overlay';
    overlay.innerHTML = `
      <div class="rx-modal">
        <div class="rx-tools">
          <button class="rx-print" type="button">🖨️ In</button>
          <button class="rx-close-x" type="button">✕</button>
        </div>
        <div class="rx-page">
          <div class="rx-head">
            <div class="rx-org">
              <div class="rx-org-line1">SỞ Y TẾ TP. HỒ CHÍ MINH</div>
              <div class="rx-org-line2">PHÒNG KHÁM ĐA KHOA AN BÌNH</div>
              <div class="rx-org-line3">Địa chỉ: 123 Lê Lợi, Q.1, TP.HCM · ĐT: 028.3823.4567</div>
              <div class="rx-org-line3">Mã CSKCB: 79-002-A8 · MST: 0301234567</div>
            </div>
            <div class="rx-logo">⚕</div>
          </div>
          <div class="rx-title">
            <div>ĐƠN THUỐC</div>
            <div class="rx-subtitle">(Ban hành theo Thông tư số 26/2025/TT-BYT ngày 30/06/2025 của Bộ Y tế)</div>
          </div>
          <div class="rx-meta-grid">
            <div><b>Số đơn:</b> ${rxCode}</div>
            <div><b>Ngày kê:</b> ${dd}/${mm}/${yyyy}</div>
          </div>
          <table class="rx-bn-tbl">
            <tr><td><b>Họ và tên BN:</b></td><td colspan="3">LÊ THỊ LAN</td></tr>
            <tr><td><b>Năm sinh:</b></td><td>1997 (28 tuổi)</td><td><b>Giới tính:</b></td><td>Nữ</td></tr>
            <tr><td><b>Cân nặng:</b></td><td>56 kg</td><td><b>CCCD:</b></td><td>079197012345</td></tr>
            <tr><td><b>Địa chỉ:</b></td><td colspan="3">456 Trần Hưng Đạo, P.Cầu Ông Lãnh, Q.1, TP.HCM</td></tr>
            <tr><td><b>Số BHYT:</b></td><td colspan="3">SV4 79 123 4567890</td></tr>
            <tr><td><b>Chẩn đoán:</b></td><td colspan="3"><b>Viêm họng cấp do virus (J02.9)</b> – Thai 12 tuần (Z34.0)</td></tr>
          </table>
          <div class="rx-prescribed">
            <table class="rx-drug-tbl">
              <thead>
                <tr>
                  <th style="width:5%">STT</th>
                  <th style="width:42%">Tên thuốc · Hàm lượng · Dạng bào chế</th>
                  <th style="width:10%">SL</th>
                  <th style="width:43%">Liều · Cách dùng</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td><b>PARACETAMOL</b> 500mg · Viên nén</td>
                  <td>15 viên</td>
                  <td>Uống 1 viên/lần × 3 lần/ngày × 5 ngày, khi sốt > 38.5°C, cách nhau ≥ 4 giờ</td>
                </tr>
                <tr>
                  <td>2</td>
                  <td><b>VITAMIN C</b> 500mg · Viên sủi</td>
                  <td>7 viên</td>
                  <td>Hoà 1 viên/cốc nước, uống sáng × 7 ngày sau ăn</td>
                </tr>
                <tr>
                  <td>3</td>
                  <td><b>NƯỚC MUỐI SINH LÝ</b> 0.9% · Dung dịch súc miệng</td>
                  <td>1 chai</td>
                  <td>Súc họng 3 lần/ngày sau khi đánh răng và trước ngủ</td>
                </tr>
              </tbody>
            </table>
            <div class="rx-warn">
              ⚠ <b>KHÔNG kê kháng sinh</b> — Viêm họng do virus không có chỉ định kháng sinh.<br>
              Tự ý dùng kháng sinh trong giai đoạn thai kỳ có thể gây hại cho thai nhi.
            </div>
            <div class="rx-instr">
              <b>Lời dặn của bác sĩ:</b><br>
              • Uống đủ nước (≥ 2 lít/ngày), nghỉ ngơi, súc họng nước muối ấm.<br>
              • Tái khám sau 5–7 ngày nếu chưa đỡ hoặc sốt ≥ 39°C kéo dài.<br>
              • Báo BS ngay nếu khó thở, đau ngực, phát ban.<br>
              • Tuyệt đối <u>không tự ý dùng kháng sinh</u> hoặc thuốc khác mà chưa hỏi BS.
            </div>
          </div>
          <div class="rx-footer">
            <div class="rx-sign-box">
              <div class="rx-sign-title">Người mua thuốc</div>
              <div class="rx-sign-line"></div>
              <div class="rx-sign-name">(Ký, ghi rõ họ tên)</div>
            </div>
            <div class="rx-sign-box">
              <div class="rx-sign-title">Người kê đơn</div>
              <div class="rx-sign-stamp">
                <div class="rx-stamp">[Đã ký]</div>
                <b>BS. NGUYỄN VĂN A</b><br>
                <span style="font-size:11px">CCHN: 002345/BYT-CCHN</span><br>
                <span style="font-size:11px">SĐT: 0912 345 678</span>
              </div>
            </div>
          </div>
          <div class="rx-note-foot">
            * Đơn thuốc có giá trị trong 5 ngày kể từ ngày kê. Mỗi lần lấy thuốc, dược sĩ phải ghi rõ ngày, số lượng đã giao và ký xác nhận lên đơn.<br>
            * Thuốc kháng sinh, thuốc kê đơn không được tự ý mua/bán ngoài đơn (Khoản 4 Điều 6 Thông tư 26/2025/TT-BYT).
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.rx-close-x').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.rx-print').addEventListener('click', () => window.print());
    postAction('view_prescription', { ts: Date.now(), rxCode });
  }

  function openDoctorPhone() {
    const CORRECT = '0912345678';
    const overlay = document.createElement('div');
    overlay.className = 'pos-overlay phone-overlay';
    overlay.innerHTML = `
      <div class="phone-modal">
        <div class="phone-head">
          <div class="phone-title">📞 ĐIỆN THOẠI – LIÊN HỆ BÁC SĨ KÊ ĐƠN</div>
        </div>
        <div class="phone-body">
          <div class="phone-prompt">Nhập số điện thoại của bác sĩ ghi trên đơn:</div>
          <div class="phone-display" data-placeholder="0xxx xxx xxx"></div>
          <div class="phone-pad">
            ${['1','2','3','4','5','6','7','8','9','*','0','⌫']
              .map(k => `<button class="phone-key" data-key="${k}" type="button">${k}</button>`).join('')}
          </div>
          <button class="phone-call" type="button" disabled>📞 Gọi</button>
          <div class="phone-hint">Mẹo: số đúng là <b>0912 345 678</b> (in trên đơn thuốc).</div>
        </div>
        <div class="phone-foot">
          <button class="phone-hangup" type="button">✕ Cúp máy</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const $disp = overlay.querySelector('.phone-display');
    const $call = overlay.querySelector('.phone-call');
    let dialed = '';
    function format(s) {
      // 4-3-3 grouping for 10-digit VN mobile
      const parts = [s.slice(0,4), s.slice(4,7), s.slice(7,10)].filter(Boolean);
      return parts.join(' ');
    }
    function render() {
      $disp.textContent = format(dialed) || '';
      $disp.classList.toggle('phone-display-empty', dialed.length === 0);
      $call.disabled = dialed.length < 10;
    }
    overlay.querySelectorAll('.phone-key').forEach(b => {
      b.addEventListener('click', () => {
        const k = b.dataset.key;
        if (k === '⌫') dialed = dialed.slice(0, -1);
        else if (dialed.length < 11) dialed += k;
        render();
      });
    });
    function close() { overlay.remove(); }
    overlay.querySelector('.phone-hangup').addEventListener('click', close);
    $call.addEventListener('click', () => {
      const cleaned = dialed.replace(/\D/g, '');
      const correct = cleaned === CORRECT;
      postAction('call_doctor', { dialed: cleaned, correct });
      close();
      if (correct) openDoctorChat();
      else alert('❌ Số không đúng. Hãy đối chiếu lại đơn thuốc.');
    });
    render();
  }

  // P6b: Chat box ảo với BS sau khi gọi đúng số. Sinh viên nhắn → BS reply
  // canned responses theo từ khoá (kháng sinh / thai / dị ứng / liều / tương tác).
  function openDoctorChat() {
    const overlay = document.createElement('div');
    overlay.className = 'pos-overlay doctor-chat-overlay';
    overlay.innerHTML = `
      <div class="dc-modal">
        <div class="dc-head">
          <div class="dc-avatar">🧑‍⚕️</div>
          <div>
            <div class="dc-name">BS. Nguyễn Văn A</div>
            <div class="dc-status">🟢 Đang trực tuyến · PK Đa khoa An Bình</div>
          </div>
          <button class="dc-close" type="button">📴 Cúp máy</button>
        </div>
        <div class="dc-body" id="dc-body"></div>
        <div class="dc-foot">
          <input class="dc-input" placeholder="Nhập tin nhắn cho BS…" autocomplete="off"/>
          <button class="dc-send" type="button">Gửi ▶</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const body = overlay.querySelector('#dc-body');
    const input = overlay.querySelector('.dc-input');
    const REPLIES = [
      { kw: ['chào','xin chào','dạ','alo'], reply: 'Alo, dược sĩ cần tư vấn gì về đơn thuốc của BN Lan?' },
      { kw: ['kháng sinh','amox','antibiotic'], reply: 'BN viêm họng do virus + đang mang thai 12 tuần thì KHÔNG kê kháng sinh. Anh kê paracetamol + vitamin C + súc họng nước muối đủ rồi.' },
      { kw: ['thai','mang thai','pregnancy'], reply: 'Đúng rồi, BN đang thai 12 tuần. Cẩn thận thuốc thuộc nhóm cấm — đặc biệt tetracyclin, fluoroquinolon, NSAID quá liều.' },
      { kw: ['dị ứng','allergy'], reply: 'BN chưa khai dị ứng với thuốc nào trong tiền sử. Nếu dược sĩ thấy nghi vấn, hỏi lại BN trước khi giao.' },
      { kw: ['liều','dose','dosage'], reply: 'Paracetamol max 4g/ngày người lớn — đơn của tôi là 1.5g/ngày (1v × 3 lần × 500mg) an toàn cho thai phụ.' },
      { kw: ['tương tác','interaction','phối hợp'], reply: 'Paracetamol + Vitamin C + NaCl 0.9% không có tương tác có ý nghĩa lâm sàng. Yên tâm cấp phát.' },
      { kw: ['thay','đổi','khác'], reply: 'Nếu BN không sẵn paracetamol viên nén, có thể dùng paracetamol gói sủi cùng hàm lượng. Bú nước muối thì có thể dùng NaCl 0.9% chai khác cũng được.' },
      { kw: ['bệnh','tình trạng','triệu'], reply: 'BN khám tôi 2 ngày trước, sốt nhẹ 38°C, đau họng, không khó thở, không phát ban. Diễn tiến nhẹ, theo dõi tại nhà 5-7 ngày.' },
      { kw: ['cảm ơn','tks','thanks'], reply: 'Không có gì. Có gì thắc mắc tiếp dược sĩ cứ liên hệ. Chúc dược sĩ làm việc hiệu quả.' }
    ];
    function addBubble(role, text) {
      const el = document.createElement('div');
      el.className = 'dc-bubble dc-' + role;
      el.textContent = text;
      body.appendChild(el);
      body.scrollTop = body.scrollHeight;
    }
    addBubble('doctor', 'Alo dược sĩ?');
    function send() {
      const v = input.value.trim();
      if (!v) return;
      addBubble('me', v);
      input.value = '';
      const lower = v.toLowerCase();
      const r = REPLIES.find(x => x.kw.some(k => lower.includes(k))) || { reply: 'Dược sĩ cứ tự cân nhắc, đơn của tôi là đúng theo phác đồ rồi.' };
      setTimeout(() => addBubble('doctor', r.reply), 600 + Math.random() * 400);
      postAction('chat_doctor', { message: v });
    }
    overlay.querySelector('.dc-send').addEventListener('click', send);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    overlay.querySelector('.dc-close').addEventListener('click', () => overlay.remove());
    input.focus();
  }

  function applySenior(seniorOn) {
    document.body.classList.toggle('senior-mode', seniorOn);
    if ($('btn-senior')) $('btn-senior').textContent = seniorOn ? '👨‍⚕️ DS đại học · ON' : '👨‍⚕️ DS đại học';
    postAction('senior_pharmacist', { active: seniorOn });
  }
  function toggleSenior() {
    const seniorOn = document.body.classList.contains('senior-mode');
    if (seniorOn) { applySenior(false); return; }
    // Mở modal mời DS đại học (avatar + mô tả + button Bật)
    const overlay = document.createElement('div');
    overlay.className = 'pos-overlay senior-overlay';
    overlay.innerHTML = `
      <div class="senior-modal">
        <div class="senior-head">
          <div class="senior-title">👩‍🎓 Mời Dược sĩ Đại học (phụ trách chuyên môn)</div>
        </div>
        <div class="senior-body">
          <p class="senior-intro">
            Trong tình huống cần thay thế thuốc, tư vấn vượt thẩm quyền của dược sĩ trung học,
            sinh viên có thể mời <b>DS đại học</b> ra hỗ trợ.
          </p>
          <div class="senior-card">
            <div class="senior-avatar">👩‍⚕️</div>
            <div>
              <div class="senior-name">DS. ĐH Phạm Thị Hà</div>
              <div class="senior-role">Dược sĩ Đại học · Phụ trách chuyên môn</div>
              <div class="senior-place">Nhà thuốc Thực Hành</div>
            </div>
          </div>
          <p class="senior-note">
            Khi bật chế độ này, sinh viên tiếp tục đóng vai <b>DS đại học</b>; có thể:
            quyết định thay thế thuốc, tư vấn các nhóm Rx có cảnh báo, hoặc xử lý ca tế nhị ở
            khu vực tư vấn riêng.
          </p>
          <div class="senior-actions">
            <button class="senior-close" type="button">Đóng</button>
            <button class="senior-confirm" type="button">✅ Bật chế độ DS đại học</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.senior-close').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.senior-confirm').addEventListener('click', () => {
      applySenior(true);
      overlay.remove();
    });
  }

  // 8. Stats bar: update khi pick/label thay đổi
  function updateStats() {
    if (!sim) return;
    const picked = sim.getPickedIds();
    const labels = sim.getLabels();
    const labeled = Object.keys(labels).length;
    // Mẫu số = số hộp ĐÃ LẤY vào giỏ; nhưng dược sĩ cũng dán được lên hộp ngay
    // trên kệ (chưa lấy) → khi đó picked.length=0 gây hiển thị "X/0" khó hiểu.
    // Dùng max() để mẫu số luôn ≥ tử số.
    const denom = Math.max(picked.length, labeled);
    if ($('stat-picked')) $('stat-picked').textContent = picked.length;
    if ($('stat-labeled')) $('stat-labeled').textContent = `${labeled}/${denom || '—'}`;
    if ($('labels-status')) $('labels-status').textContent = labeled
      ? `Đã dán nhãn HDSD lên ${labeled} hộp.`
      : 'Chưa có nhãn nào được dán. Mở khay dụng cụ trên quầy hoặc nút "Soạn nhãn mới".';
  }
  setInterval(updateStats, 800);

  // 9. Wire UI
  $('send').addEventListener('click', send);
  $('ta').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $('finish').addEventListener('click', finish);
  if (sandbox) {
    // Ẩn phần hội thoại + chấm điểm; thanh trạng thái nhỏ phía trên kèm nút quay về Khu giảng viên.
    for (const el of [$('chat'), $('finish'), document.querySelector('.chat-input'), document.querySelector('.model-select-row')]) if (el) el.style.display = 'none';
    for (const h of document.querySelectorAll('aside.side h3')) if (/Hội thoại/.test(h.textContent)) h.style.display = 'none';
    const bar = document.createElement('div');
    bar.id = 'sandbox-bar';
    bar.style.cssText = 'position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:215;display:flex;gap:10px;align-items:center;' +
      'padding:7px 8px 7px 14px;border-radius:999px;background:rgba(120,53,15,.92);border:1px solid #f59e0b;color:#fef3c7;' +
      'font:600 13px TiziaIcon,system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35);white-space:nowrap;max-width:96vw;overflow:hidden';
    // Vào từ trang trường (&xem=1): cảnh rộng hết khung, bấm một nút là sang phần thực hành.
    const xem = new URLSearchParams(location.search).get('xem') === '1', nut = 'padding:6px 14px;border-radius:999px;text-decoration:none;font-weight:700;';
    if (xem) {
      Object.assign(bar.style, { background: 'rgba(12,22,30,.86)', borderColor: 'transparent', color: '#fff', padding: '6px' });
      document.querySelector('.app')?.classList.add('sidebar-collapsed'); window.dispatchEvent(new Event('resize')); bar.style.top = '76px'; applyPreset('overview');
      bar.innerHTML = `<a href="/school?domain=pharmacy" style="${nut}color:#fff">← Trường Dược</a><a href="/nha-thuoc-3d" style="${nut}background:#2dd4bf;color:#06302b">Thực hành với khách</a>`;
    } else bar.innerHTML = '<span>Xem thử, không lưu dữ liệu</span>' +
      `<a href="/pharmacomm-giang-vien" style="${nut}background:#fbbf24;color:#3b1d06">← Khu giảng viên</a>`;
    document.body.appendChild(bar);
    document.title = 'Kiểm tra nhà thuốc 3D — Pharmacomm · Tizia';
  }
  $('btn-pos').addEventListener('click', openPos);
  $('btn-label').addEventListener('click', openLabel);
  if ($('btn-rx')) $('btn-rx').addEventListener('click', openPrescription);
  if ($('btn-doctor')) $('btn-doctor').addEventListener('click', openDoctorPhone);
  if ($('btn-senior')) $('btn-senior').addEventListener('click', toggleSenior);

  // ── P1: Tooltip hover hộp thuốc (tên + HD + tồn kho) ─────────────────
  const tt = $('drug-tooltip');
  const canvas = $('scene-canvas');
  if (tt && canvas && sim.getDrugAtPointer) {
    let rafTooltip = 0;
    canvas.addEventListener('pointermove', (e) => {
      if (rafTooltip) return;
      rafTooltip = requestAnimationFrame(() => {
        rafTooltip = 0;
        const r = sim.getDrugAtPointer(e.clientX, e.clientY);
        if (!r) { tt.hidden = true; return; }
        const { drug, meta } = r;
        const lowStock = meta.stock < 20;
        const soonExpiry = meta.expiryYear === 2026 && meta.expiryMonth <= 6;
        tt.innerHTML = `
          <div class="tt-brand">${drug.brand || drug.name}</div>
          <div class="tt-generic">${drug.generic || ''}${drug.strength ? ' · ' + drug.strength : ''}</div>
          <div class="tt-row"><span>Dạng</span><span>${drug.form || '—'}</span></div>
          <div class="tt-row"><span>SKU</span><span>${drug.sku}</span></div>
          <div class="tt-row"><span>Hạn dùng</span><span class="${soonExpiry ? 'tt-warn' : ''}">${meta.expiry}</span></div>
          <div class="tt-row"><span>Tồn kho</span><span class="${lowStock ? 'tt-warn' : ''}">${meta.stock} hộp</span></div>
          <div class="tt-row"><span>Đơn vị</span><span>${drug.retailUnit || '—'}</span></div>
        `;
        tt.hidden = false;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left + 14;
        const y = e.clientY - rect.top + 14;
        tt.style.left = Math.min(x, rect.width - 280) + 'px';
        tt.style.top  = Math.min(y, rect.height - 200) + 'px';
      });
    });
    canvas.addEventListener('pointerleave', () => { tt.hidden = true; });
  }

  // ── P1: Search box tìm theo tên/SKU ─────────────────────────────────
  const searchInput = $('drug-search-input');
  const searchResults = $('drug-search-results');
  if (searchInput && searchResults && sim.getCatalog) {
    const catalog = sim.getCatalog();
    function render(q) {
      const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const qn = norm(q.trim());
      if (!qn) { searchResults.innerHTML = ''; return; }
      const matches = catalog.filter(({ drug }) =>
        norm(drug.brand).includes(qn) ||
        norm(drug.name).includes(qn) ||
        norm(drug.generic).includes(qn) ||
        norm(drug.sku).includes(qn)
      ).slice(0, 12);
      searchResults.innerHTML = matches.length
        ? matches.map(({ drug, meta }) => `
            <div class="ds-row" data-id="${drug.id}">
              <div>
                <div class="ds-brand">${drug.brand || drug.name}</div>
                <div class="ds-sku">${drug.sku} · ${drug.strength || ''}</div>
              </div>
              <div style="text-align:right;font-size:11px">
                <div>HD ${meta.expiry}</div>
                <div>Tồn ${meta.stock}</div>
              </div>
            </div>`).join('')
        : '<div style="color:#94a3b8;font-size:12px;padding:6px">Không tìm thấy.</div>';
    }
    let searchTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => render(searchInput.value), 120);
    });
    searchResults.addEventListener('click', (e) => {
      const row = e.target.closest('.ds-row');
      if (!row) return;
      sim.focusDrug(row.dataset.id);
    });
  }
}
