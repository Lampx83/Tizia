// Vỏ giao diện MOBILE cho nhà thuốc 3D — chỉ bật ở ≤820px và khi điện thoại xoay ngang.
//
// 29/12/2026 (thầy Lâm): bản riêng cho điện thoại. Trò chuyện là thao tác chính nên tin nhắn, ô nhập và hàng công cụ nằm
// CỐ ĐỊNH ngay trên cảnh: cầm dọc thì ở nửa dưới (khách vẫn thấy ở nửa trên), xoay ngang thì ở cột phải.
// Trước đó phải mở tấm trượt "Hội thoại", tấm này che kín khách và ô nhập nằm dưới, phải cuộn mới thấy.
//
// VÌ SAO CẦN: đo thực tế trên màn 375px (canvas còn 349×453) → mỗi hộp thuốc chỉ
// rộng ~6.6px (nhỏ nhất 2px), trong khi vùng chạm tối thiểu là 44px. Chọn góc nhìn
// tủ cũng chỉ lên ~7.3px vì vẫn hiện cả tủ 19 hộp ngang. Đầu ngón tay phủ ~44px =
// trùm ~7 hộp → KHÔNG thể chạm trúng hộp mong muốn. Đây là giới hạn vật lý (358
// thuốc trên canvas 349px), layout/zoom không cứu được. Cách duy nhất là ĐỪNG bắt
// người dùng chạm hộp nhỏ:
//   • Ngăn kéo "Chọn thuốc" — tìm/duyệt danh sách (dòng 48px) → chạm 1 dòng là
//     camera bay tới (focusDrug đưa hộp 6.6px → ~37px) + mở thẳng cửa sổ thuốc.
//
// ĐỂ Ở JS (tự chèn <style>) chứ không nhét CSS vào trang, vì trang này được phục vụ
// ở HAI nơi: Express public/nha-thuoc-3d.html và Next web-next/app/nha-thuoc-3d/
// page.tsx (bản người dùng thật). Để ở đây thì sửa 1 lần chạy cả hai, khỏi lệch.

const MQ = '(max-width: 820px), (max-height: 500px) and (max-width: 1000px)';
const DOC = `@media (max-width: 820px) and (orientation: portrait)`, NGANG = '@media (max-height: 500px) and (max-width: 1000px) and (orientation: landscape)';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Bỏ dấu để gõ "amoxi" vẫn ra "Amoxicillin", "khang sinh" ra "kháng sinh".
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

function injectStyle() {
  if (document.getElementById('mb-ui-style')) return;
  const st = document.createElement('style');
  st.id = 'mb-ui-style';
  st.textContent = `
  @media ${MQ} {
    /* Cảnh 3D chiếm trọn phần dưới thanh đầu trang; chiều cao .app do JS đặt (fitApp). */
    .app { display: block !important; padding: 0 !important; overflow: hidden !important; }
    .scene-wrap { height: 100%; border: 0 !important; border-radius: 0 !important; }

    /* ── Khung trò chuyện + công cụ, luôn hiện (phần tử .side có sẵn, bày lại) ── */
    .side.mb-dock {
      position: fixed; z-index: 60; margin: 0; border: 0; border-radius: 0; gap: 7px;
      display: flex; flex-direction: column; overflow: visible;
    }
    .mb-dock > .side-toggle, .mb-dock > h3 { display: none !important; }
    .mb-dock > .scenario-box, .mb-dock > .model-select-row { display: none; }
    body.mb-them .mb-dock > .scenario-box { display: block; background: rgba(15,23,42,.94); }
    body.mb-them .mb-dock > .model-select-row { display: flex; background: rgba(15,23,42,.94); padding: 8px 10px; border-radius: 10px; margin: 0; font-size: 13px; }
    .mb-dock .model-select-row select { font-size: 16px; min-height: 40px; }
    .mb-dock > .chat { order: 3; min-height: 0; background: none; border: 0; padding: 2px 0; overscroll-behavior: contain; }
    .mb-dock .bubble { font-size: 15px; line-height: 1.42; box-shadow: 0 2px 8px rgba(0,0,0,.28); }
    .mb-dock .bubble.npc { background: #fff; color: #0f172a; }
    .mb-dock .bubble-model-tag { display: none; }
    .mb-dock > .chat-input { order: 4; align-items: flex-end; gap: 8px; }
    .mb-dock .chat-input textarea { font-size: 16px; min-height: 46px; max-height: 96px; height: 46px; padding: 11px 13px; border-radius: 14px; background: #fff; color: #0f172a; border: 0; }
    .mb-dock .chat-input .btn { min-height: 46px; min-width: 62px; border-radius: 14px; font-size: 15px; }
    .mb-dock > .quick-tools.tools-onerow { order: 5; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; gap: 7px; margin: 0; }
    .mb-dock > .quick-tools::-webkit-scrollbar { display: none; }
    .mb-dock .quick-tools.tools-onerow .btn { flex: none; min-height: 44px; padding: 0 12px; font-size: 13.5px; border-radius: 12px; background: rgba(30,41,59,.96); white-space: nowrap; }
    .mb-dock .quick-tools .mb-chon { background: #0d9488 !important; border-color: #0d9488; color: #fff; }
    .mb-dock .quick-tools .rx-line { flex: none; min-height: 44px; padding: 0 12px; border-radius: 12px; background: rgba(30,41,59,.96); font-size: 13.5px !important; white-space: nowrap; }
    .mb-dock .rx-line input { width: 20px; height: 20px; }
    .mb-thu { order: 2; align-self: center; min-width: 64px; height: 32px; border: 0; border-radius: 999px; background: rgba(15,23,42,.72); color: #e2e8f0; font: 700 13px/1 inherit; font-family: inherit; padding: 0 14px; cursor: pointer; }
    .mb-thu[hidden] { display: none; }
    body.mb-gon .mb-dock > .chat { display: none; }
    .mb-dock > #score-panel { order: 1; max-height: 60vh; overflow: auto; background: rgba(15,23,42,.97); border-radius: 12px; padding: 12px; }
    #finish { position: fixed; right: 8px; top: calc(var(--mb-top, 0px) + 8px); z-index: 61; min-height: 44px; border-radius: 12px; padding: 0 12px; font-size: 13.5px; box-shadow: 0 3px 12px rgba(0,0,0,.3); }

    /* thanh nổi trên cảnh: góc nhìn ở góc trái trên; độ sáng và đổi khách nằm trong nút ⋯ */
    .cam-bar { left: 8px !important; right: auto !important; top: 8px !important; bottom: auto !important; padding: 0 !important; background: none !important; border: 0 !important; backdrop-filter: none !important; flex-direction: column; align-items: flex-start !important; }
    .cam-bar .cam-bar-label { display: none; }
    .cam-bar .cam-select { width: 128px; max-width: 128px; min-height: 44px; font-size: 16px; border-radius: 12px; background: rgba(15,23,42,.86); }
    .cam-bar .avatar-btn, .light-bar { display: none !important; }
    body.mb-them .cam-bar .avatar-btn { display: block !important; min-height: 44px; }
    body.mb-them .light-bar { display: flex !important; top: 60px !important; right: 8px; min-height: 44px; }
    body.mb-them .light-bar input[type=range] { width: 110px; height: 32px; }
    .pending-label { top: 60px !important; }
  }
  ${DOC} {
    .side.mb-dock { left: 0; right: 0; top: auto; bottom: var(--mb-kb, 0px); padding: 34px 10px calc(9px + env(safe-area-inset-bottom, 0px));
      background: linear-gradient(180deg, rgba(10,16,30,0), rgba(10,16,30,.62) 38%, rgba(10,16,30,.9)); pointer-events: none; }
    .side.mb-dock > * { pointer-events: auto; }
    .mb-dock > .chat { flex: none; max-height: 27vh; max-height: 27dvh; }
    /* đang gõ: bàn phím chiếm nửa màn, nhường chỗ cho khách */
    body.mb-go .mb-dock > .chat { max-height: 17vh; max-height: 17dvh; }
    body.mb-go .mb-dock > .quick-tools, body.mb-go .mb-thu, body.mb-go #finish, body.mb-go .cam-bar { display: none !important; }
    body.mb-go .side.mb-dock { padding-bottom: 8px; }
  }
  ${NGANG} {
    /* xoay ngang: cảnh bên trái, trò chuyện là cột bên phải; ẩn thanh đầu trang cho đủ chỗ */
    body:has(.mb-dock) header { display: none !important; }
    .scene-wrap { width: 57vw; }
    .side.mb-dock { right: 0; top: 0; bottom: 0; width: 43vw; padding: 8px calc(10px + env(safe-area-inset-right, 0px)) 8px 10px; background: #111827; }
    .mb-dock > .chat { flex: 1 1 auto; max-height: none; }
    .mb-dock .bubble { font-size: 14px; }
    .mb-thu { display: none; }
    #finish { right: calc(43vw + 8px); }
    .inspector-modal { width: 96vw; height: 94vh; grid-template-columns: 1fr 1.15fr; grid-template-rows: 1fr; }
    .ins-scroll { padding: 10px 14px 6px; gap: 6px; }
    .ins-actions { padding: 8px 10px; gap: 6px; }
    .mb-sheet { width: 57vw; right: auto !important; height: 92vh !important; max-height: 92vh !important; }
  }
  @media ${MQ} {
    .mb-nen { position: fixed; inset: 0; z-index: 185; background: rgba(2,6,23,.42); }
    .mb-nen[hidden] { display: none; }
    /* ── Bottom sheet dùng chung (ngăn kéo thuốc + panel hội thoại) ── */
    .mb-sheet {
      position: fixed !important; left: 0 !important; right: 0 !important;
      bottom: 0 !important; top: auto !important; padding-bottom: env(safe-area-inset-bottom, 0px);
      height: 74vh !important; max-height: 74vh; z-index: 190;
      margin: 0 !important; border-radius: 16px 16px 0 0 !important;
      border: 1px solid #334155 !important; border-bottom: 0 !important;
      background: var(--card, #111827); box-shadow: 0 -12px 40px rgba(0,0,0,0.55);
      transform: translateY(112%); transition: transform 0.28s ease;
      overflow: hidden !important; display: flex !important; flex-direction: column !important;
    }
    .mb-sheet.is-open { transform: translateY(0); }
    /* Tay nắm kéo */
    .mb-sheet::before {
      content: ''; position: absolute; top: 7px; left: 50%; transform: translateX(-50%);
      width: 40px; height: 4px; border-radius: 999px; background: #475569;
    }

    /* ── Ngăn kéo chọn thuốc ── */
    .mb-drug-head { flex: 0 0 auto; padding: 18px 14px 10px; border-bottom: 1px solid #1e293b; display: grid; grid-template-columns: 1fr 46px; gap: 0 8px; }
    .mb-drug-head .mb-near-close { height: 46px; width: 46px; }
    .mb-drug-search {
      width: 100%; padding: 11px 12px; font-size: 16px; /* ≥16px: iOS không auto-zoom */
      background: rgba(255,255,255,0.06); color: #f1f5f9;
      border: 1px solid #334155; border-radius: 10px; outline: none; font-family: inherit;
    }
    .mb-drug-search:focus { border-color: #38bdf8; }
    .mb-drug-count { font-size: 11.5px; color: #94a3b8; padding: 7px 2px 0; }
    .mb-drug-list { flex: 1 1 auto; overflow-y: auto; -webkit-overflow-scrolling: touch; }
    .mb-grp {
      position: sticky; top: 0; z-index: 1; padding: 7px 14px;
      background: #0b1220; color: #7dd3fc; font-size: 11.5px; font-weight: 700;
      border-bottom: 1px solid #1e293b;
    }
    .mb-row {
      display: flex; align-items: center; gap: 10px; width: 100%;
      min-height: 48px; padding: 9px 14px; text-align: left;
      background: none; border: 0; border-bottom: 1px solid #1e293b;
      color: #e2e8f0; font: inherit; cursor: pointer;
    }
    .mb-row:active { background: rgba(56,189,248,0.14); }
    .mb-row-acc { flex: 0 0 auto; display: block; width: 4px; height: 30px; border-radius: 3px; background: #334155; }
    /* display:block + min-width:0 BẮT BUỘC: <span> inline thì overflow/ellipsis
       KHÔNG có tác dụng → tên thuốc dài đẩy hàng rộng ra (đo được 657px trong
       khung 373px) và ngăn kéo cuộn ngang. */
    .mb-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .mb-row-name { display: block; min-width: 0; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mb-row-sub { display: block; min-width: 0; font-size: 11.5px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mb-row-rx {
      flex: 0 0 auto; font-size: 10px; font-weight: 800; padding: 2px 5px; border-radius: 4px;
      background: #b91c1c; color: #fef2f2;
    }
    .mb-row-stock { flex: 0 0 auto; font-size: 11px; color: #64748b; text-align: right; }
    .mb-empty { padding: 26px 14px; text-align: center; color: #94a3b8; font-size: 13px; }

    /* ── Bảng "thuốc quanh chỗ chạm" ── cao theo nội dung, thấp hơn ngăn kéo */
    .mb-near-sheet { height: auto !important; max-height: 56vh !important; }
    .mb-near-head {
      flex: 0 0 auto; display: flex; align-items: center; gap: 8px;
      padding: 18px 12px 9px 14px; border-bottom: 1px solid #1e293b;
      font-size: 13px; font-weight: 700; color: #e2e8f0;
    }
    .mb-near-head small { font-weight: 400; color: #94a3b8; font-size: 11.5px; }
    .mb-near-close {
      margin-left: auto; flex: 0 0 auto; width: 44px; height: 44px; border-radius: 8px;
      background: rgba(255,255,255,0.06); border: 1px solid #334155; color: #cbd5e1;
      font-size: 14px; cursor: pointer; font-family: inherit;
    }
    .mb-near-list { flex: 1 1 auto; overflow-y: auto; }

    /* ── Chế độ NHÌN QUANH (magic window) ── */
    .mb-vr-btn {
      position: fixed; top: calc(var(--mb-top, 0px) + 60px); left: 8px; z-index: 59;
      display: flex; align-items: center; gap: 6px;
      padding: 9px 13px; min-height: 40px; border-radius: 999px;
      background: rgba(139,92,246,0.92); color: #faf5ff; border: 1px solid #8b5cf6;
      font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.35);
    }
    .mb-vr {
      position: fixed; inset: 0; z-index: 170;
      /* trong suốt để thấy cảnh 3D; chỉ bắt chạm để chọn thuốc đang ngắm */
    }
    .mb-vr-reticle {
      position: absolute; left: 50%; top: 50%; width: 46px; height: 46px;
      transform: translate(-50%, -50%); border-radius: 50%;
      border: 2px solid rgba(56,189,248,0.9); box-shadow: 0 0 0 2px rgba(0,0,0,0.35);
      pointer-events: none;
    }
    .mb-vr-reticle::after {
      content: ''; position: absolute; left: 50%; top: 50%; width: 5px; height: 5px;
      transform: translate(-50%, -50%); border-radius: 50%; background: #38bdf8;
    }
    .mb-vr-exit {
      position: absolute; top: 10px; right: 10px; z-index: 2;
      padding: 9px 14px; min-height: 40px; border-radius: 999px;
      background: rgba(15,23,42,0.9); color: #e2e8f0; border: 1px solid #475569;
      font: inherit; font-size: 13px; font-weight: 700; cursor: pointer;
    }
    .mb-vr-hint {
      position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%);
      max-width: 88%; text-align: center; padding: 8px 14px; border-radius: 999px;
      background: rgba(15,23,42,0.82); color: #cbd5e1; border: 1px solid rgba(148,163,184,0.3);
      font-size: 12.5px; pointer-events: none; transition: color .2s;
    }
    .mb-vr-hint.is-warn { color: #fbbf24; }

    /* Ô tìm nổi trên canvas thành thừa (đã có ngăn kéo tìm tốt hơn) */
    .drug-search { display: none !important; }
  }`;
  document.head.appendChild(st);
}

// Chiều cao cảnh = phần màn còn thấy được dưới thanh đầu trang (trừ bàn phím đang mở, để khách không bị che).
// Trang đặt sẵn height:… !important nên ở đây cũng phải ghi !important.
function fitApp() {
  const app = document.querySelector('.app');
  if (!app || !window.matchMedia(MQ).matches) return;
  const vv = window.visualViewport, root = document.documentElement;
  const kb = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
  const top = Math.max(0, Math.round(app.getBoundingClientRect().top + window.scrollY));
  const h = Math.max(220, window.innerHeight - top - (kb > 120 ? kb : 0));
  const dat = (el, k, v, q) => { if (el.style.getPropertyValue(k) !== v) { el.style.setProperty(k, v, q); return true; } return false; };
  dat(root, '--mb-top', top + 'px'); dat(root, '--mb-kb', (kb > 120 ? kb : 0) + 'px');
  if (dat(app, 'height', h + 'px', 'important')) window.dispatchEvent(new Event('resize'));   // renderer three.js đọc lại kích thước
}

// Dòng thuốc dùng chung cho ngăn kéo "Chọn thuốc" và bảng "quanh chỗ chạm".
function rowHTML({ drug, meta }) {
  const sub = [drug.strength, drug.sku].filter(Boolean).join(' · ');
  return `<button class="mb-row" type="button" data-id="${esc(drug.id)}">
    <span class="mb-row-acc" style="background:${esc(drug.groupAccent || '#334155')}"></span>
    <span class="mb-row-main">
      <span class="mb-row-name">${esc(drug.brand || drug.name)}</span>
      <span class="mb-row-sub">${esc(sub)}</span>
    </span>
    ${drug.isRx ? '<span class="mb-row-rx">Rx</span>' : ''}
    <span class="mb-row-stock">Tồn ${esc(meta?.stock ?? '—')}<br>HD ${esc(meta?.expiry ?? '—')}</span>
  </button>`;
}

function buildDrugSheet(sim, onPick) {
  const sheet = document.createElement('div');
  sheet.className = 'mb-sheet mb-drug-sheet';
  sheet.id = 'mb-drug-sheet';
  sheet.innerHTML = `
    <div class="mb-drug-head">
      <input class="mb-drug-search" type="search" placeholder="🔎 Tìm tên thuốc, hoạt chất, SKU…" autocomplete="off"/>
      <button class="mb-near-close" type="button" aria-label="Đóng">✕</button>
      <div class="mb-drug-count"></div>
    </div>
    <div class="mb-drug-list"></div>`;
  const input = sheet.querySelector('.mb-drug-search');
  const list = sheet.querySelector('.mb-drug-list');
  const count = sheet.querySelector('.mb-drug-count');

  const catalog = (sim.getCatalog?.() || []).slice().sort((a, b) =>
    String(a.drug.groupLabel || '').localeCompare(String(b.drug.groupLabel || ''), 'vi') ||
    String(a.drug.brand || a.drug.name).localeCompare(String(b.drug.brand || b.drug.name), 'vi'));

  function render(q) {
    const qn = norm(q).trim();
    const hits = qn
      ? catalog.filter(({ drug }) => norm(`${drug.brand} ${drug.name} ${drug.generic} ${drug.sku} ${drug.strength}`).includes(qn))
      : catalog;
    count.textContent = qn ? `${hits.length} kết quả` : `${hits.length} thuốc · cuộn hoặc gõ để tìm`;
    if (!hits.length) { list.innerHTML = '<div class="mb-empty">Không tìm thấy thuốc nào.</div>'; return; }
    let html = '', grp = null;
    for (const it of hits) {
      const g = it.drug.groupLabel || it.drug.category || 'Khác';
      if (g !== grp) { grp = g; html += `<div class="mb-grp">${esc(g)}</div>`; }
      html += rowHTML(it);
    }
    list.innerHTML = html;
  }
  render('');

  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => render(input.value), 120); });
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.mb-row');
    if (!row) return;
    onPick(row.dataset.id);
  });
  return sheet;
}

export function initMobileUI({ sim, openDrug }) {
  if (!window.matchMedia(MQ).matches) return null;
  const app = document.querySelector('.app');
  const side = document.querySelector('.side');
  if (!app) return null;

  injectStyle();
  const nen = document.createElement('div');
  nen.className = 'mb-nen'; nen.hidden = true;
  document.body.appendChild(nen);
  nen.addEventListener('click', () => close());
  const chat = document.getElementById('chat');
  if (side) dungDock(side, chat);

  // Chạm 1 dòng ở bất kỳ bảng nào → đóng bảng, bay camera tới, mở cửa sổ thuốc.
  const pick = (id) => {
    close();                       // đóng bảng để thấy camera bay + cửa sổ thuốc
    // Trong chế độ nhìn quanh, camera do CẢM BIẾN điều khiển → KHÔNG focusDrug (lệnh
    // bay camera bị treo rồi áp sau khi thoát VR, làm camera nhảy về hộp vừa chọn).
    if (!sim.isLookAround?.()) sim.focusDrug?.(id);
    openDrug?.(id);                // mở thẳng cửa sổ thuốc — không phải chạm hộp 3D lần nào
  };

  const drugSheet = buildDrugSheet(sim, pick);
  document.body.appendChild(drugSheet);
  drugSheet.querySelector('.mb-near-close').addEventListener('click', () => close());

  // Bảng "thuốc quanh chỗ bạn chạm" — chạm đại lên kệ, không phải chạm trúng hộp 6px.
  const nearSheet = document.createElement('div');
  nearSheet.className = 'mb-sheet mb-near-sheet';
  nearSheet.id = 'mb-near-sheet';
  nearSheet.innerHTML = `
    <div class="mb-near-head">👆 Thuốc quanh chỗ bạn chạm <small class="mb-near-n"></small>
      <button class="mb-near-close" type="button" aria-label="Đóng">✕</button>
    </div>
    <div class="mb-drug-list mb-near-list"></div>`;
  document.body.appendChild(nearSheet);
  nearSheet.querySelector('.mb-near-close').addEventListener('click', () => close());
  nearSheet.querySelector('.mb-near-list').addEventListener('click', (e) => {
    const row = e.target.closest('.mb-row');
    if (row) pick(row.dataset.id);
  });

  const sheets = { drug: drugSheet, near: nearSheet };
  let open = null;
  function close() {
    if (!open) return;
    sheets[open].classList.remove('is-open');
    if (drugSheet.contains(document.activeElement)) document.activeElement.blur();
    nen.hidden = true; open = null;
  }
  function show(key) {
    if (open === key) { close(); return; }
    close();
    if (!sheets[key]) return;
    sheets[key].classList.add('is-open');
    nen.hidden = false; open = key;
  }

  // Khung trò chuyện luôn hiện: thêm nút "Chọn thuốc", nút ⋯ (tình huống, mô hình, độ sáng, đổi khách) và nút thu gọn tin nhắn.
  function dungDock(dock, chatEl) {
    dock.classList.add('mb-dock');
    const b = document.body, ta = dock.querySelector('#ta'), hang = dock.querySelector('.quick-tools');
    const nut = (cls, chu, bam) => { const x = document.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = chu; x.addEventListener('click', bam); return x; };
    if (hang) {
      hang.prepend(nut('btn mb-chon', '💊 Chọn thuốc', () => show('drug')));
      const them = nut('btn', '⋯ Thêm', () => { them.setAttribute('aria-expanded', b.classList.toggle('mb-them')); });
      them.setAttribute('aria-expanded', 'false'); hang.append(them);
    }
    const fin = document.getElementById('finish'); if (fin && /Kết thúc/.test(fin.textContent)) fin.setAttribute('aria-label', 'Kết thúc và chấm điểm');
    if (!chatEl) return;
    const thu = nut('mb-thu', '▾ Ẩn tin nhắn', () => dat(!b.classList.contains('mb-gon')));
    const dat = (gon) => { b.classList.toggle('mb-gon', gon); thu.textContent = gon ? '▴ Hiện tin nhắn' : '▾ Ẩn tin nhắn'; if (!gon) chatEl.scrollTop = chatEl.scrollHeight; };
    thu.hidden = true; dock.insertBefore(thu, chatEl);
    if (ta) { ta.rows = 1; ta.placeholder = 'Chào hỏi khách để bắt đầu…'; }
    new MutationObserver((ds) => {
      if (thu.hidden && chatEl.childElementCount) { thu.hidden = false; if (ta) ta.placeholder = 'Nhập câu trả lời…'; }
      if (b.classList.contains('mb-gon') && ds.some((m) => [...m.addedNodes].some((n) => n.classList?.contains('npc')))) dat(false);   // khách vừa nói thì hiện lại
    }).observe(chatEl, { childList: true });
    if (ta) {
      const go = (dang) => { b.classList.toggle('mb-go', dang); setTimeout(fitApp, 60); setTimeout(() => { fitApp(); chatEl.scrollTop = chatEl.scrollHeight; }, 350); };
      if (window.matchMedia('(pointer: coarse)').matches) { ta.addEventListener('focus', () => go(true)); ta.addEventListener('blur', () => go(false)); }
    }
  }

  // scene.js gọi khi ngón tay chạm vào vùng kệ: đưa danh sách ứng viên quanh đó
  // thay vì đoán bừa 1 hộp trong ~7 hộp mà ngón tay đang trùm lên.
  function showNear(list) {
    if (!list?.length) return;
    nearSheet.querySelector('.mb-near-n').textContent = `(${list.length} thuốc)`;
    nearSheet.querySelector('.mb-near-list').innerHTML = list.map(rowHTML).join('');
    show('near');
  }

  // ── Chế độ NHÌN QUANH (magic window) ──────────────────────────────────────
  // Chỉ dựng khi scene có hỗ trợ (enterLookAround). Xin quyền cảm biến (iOS 13+
  // bắt buộc gọi trong cử chỉ chạm) rồi bật; chạm giữa màn (reticle) → liệt kê
  // thuốc đang ngắm; kiểm tra 1.4s nếu không có dữ liệu cảm biến → báo & thoát.
  let vrActive = false;
  if (typeof sim.enterLookAround === 'function' && window.DeviceOrientationEvent) {
    const vrBtn = document.createElement('button');
    vrBtn.className = 'mb-vr-btn'; vrBtn.type = 'button';
    vrBtn.innerHTML = '🥽 Nhìn quanh';
    document.body.appendChild(vrBtn);

    const vr = document.createElement('div');
    vr.className = 'mb-vr'; vr.hidden = true;
    vr.innerHTML = `
      <button class="mb-vr-exit" type="button">✕ Thoát</button>
      <div class="mb-vr-reticle"></div>
      <div class="mb-vr-hint">Quay điện thoại để nhìn quanh · chạm để chọn thuốc đang ngắm</div>`;
    document.body.appendChild(vr);
    const hint = vr.querySelector('.mb-vr-hint');

    const exitVR = () => {
      vrActive = false; vr.hidden = true; vrBtn.hidden = false;
      sim.exitLookAround?.();
    };
    const enterVR = async () => {
      try {
        const DOE = window.DeviceOrientationEvent;
        if (DOE && typeof DOE.requestPermission === 'function') {
          const res = await DOE.requestPermission();      // iOS: phải trong cử chỉ chạm
          if (res !== 'granted') { alert('Cần cho phép truy cập cảm biến chuyển động để dùng chế độ nhìn quanh.'); return; }
        }
      } catch (e) { /* Android/desktop không có requestPermission → bỏ qua, thử tiếp */ }
      close();                                            // đóng sheet đang mở
      hint.classList.remove('is-warn');
      hint.textContent = 'Quay điện thoại để nhìn quanh · chạm để chọn thuốc đang ngắm';
      sim.enterLookAround?.();
      vrActive = true; vr.hidden = false; vrBtn.hidden = true;
      setTimeout(() => {
        if (vrActive && !sim.lookHasData?.()) {           // không nhận được dữ liệu cảm biến
          exitVR();
          alert('Thiết bị này không có cảm biến xoay (gyroscope) hoặc trình duyệt không cấp quyền. Bạn vẫn dùng được "Chọn thuốc" và chạm vào kệ.');
        }
      }, 1400);
    };

    vrBtn.addEventListener('click', enterVR);
    vr.querySelector('.mb-vr-exit').addEventListener('click', (e) => { e.stopPropagation(); exitVR(); });
    // Chạm overlay (trừ nút thoát) → chọn thuốc ở TÂM màn (nơi reticle ngắm).
    vr.addEventListener('click', (e) => {
      if (e.target.closest('.mb-vr-exit')) return;
      const c = document.getElementById('scene-canvas')?.getBoundingClientRect();
      if (!c) return;
      // Bán kính RỘNG (90px) cho reticle: người dùng "ngắm" cả vùng kệ trước mặt,
      // reticle hay rơi vào khe giữa hộp → 48px hụt. 90px tóm ~vùng ngón tay ngắm.
      const near = sim.getDrugsNear?.(c.left + c.width / 2, c.top + c.height / 2, 90, 10) || [];
      if (near.length) { showNear(near); }
      else {
        hint.classList.add('is-warn');
        hint.textContent = 'Không có thuốc ở hướng đang ngắm — quay máy về phía kệ thuốc.';
        setTimeout(() => { hint.classList.remove('is-warn'); hint.textContent = 'Quay điện thoại để nhìn quanh · chạm để chọn thuốc đang ngắm'; }, 2200);
      }
    });
  }

  fitApp();
  window.addEventListener('resize', fitApp);
  window.addEventListener('orientationchange', () => setTimeout(fitApp, 250));
  // Safari đẩy cả trang lên khi bàn phím mở: kéo trang về đầu, khung trò chuyện tự nằm trên bàn phím (--mb-kb).
  window.visualViewport?.addEventListener('resize', () => { fitApp(); if (window.scrollY) window.scrollTo(0, 0); });
  return { show, close, showNear };
}
