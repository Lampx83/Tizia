/* =====================================================================
   GÓP Ý MÔ PHỎNG — 08/12/2026 (thầy Lâm)
   Học viên ghi phản hồi / góp ý chỉnh sửa mô phỏng nhà thuốc. Gửi về /api/tt/feedback (định danh lấy từ phiên
   máy chủ của trang); giảng viên xem, thống kê và đánh dấu đã xử lý ở trang Quản lý Nhà thuốc (/tt-quan-ly).
   Nút nổi "💬 Góp ý" nằm ngay trên nút Trợ lý AI. Trang tự đính kèm nhiệm vụ + bước đang làm.
   ===================================================================== */
(function(){
  const CATS = [['loi', '🐞 Báo lỗi / sai nội dung'], ['kho', '🤔 Khó hiểu, khó thao tác'], ['y', '💡 Đề xuất cải tiến'], ['khac', '📝 Khác']];
  const MISS = ['Chung (cả mô phỏng)', 'Nhiệm vụ 1 — Lập dự trù và mua thuốc', 'Nhiệm vụ 2 — Kiểm nhập thuốc, niêm yết giá',
    'Nhiệm vụ 3 — Bảo quản thuốc và sắp xếp hàng hoá', 'Nhiệm vụ 4 — Kiểm kê và kiểm soát chất lượng định kỳ', 'Nhiệm vụ 5 — Xử lý thuốc bị thu hồi'];
  const H = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function context(){
    const m = doingMission();
    // bước đang hiện trên bảng nhiệm vụ (nếu có)
    const step = ((document.querySelector('.pos-step.on, .pos-steps .on, .m-step.on') || {}).textContent || '').trim().slice(0, 120);
    const zone = (document.getElementById('pmZone') || {}).textContent || '';
    return { mission: m, step, zone: zone.trim().slice(0, 160), view: new URLSearchParams(location.search).get('view') || '',
      screen: innerWidth + '×' + innerHeight, at: new Date().toISOString() };
  }
  // nhiệm vụ đang làm dở (để chọn sẵn trong ô "Liên quan đến")
  function doingMission(){
    for(const n of [1, 2, 3, 4, 5]){ try{ if(window.ttMissionDoing && window.ttMissionDoing(n)) return n; }catch(e){} }
    return 0;
  }


  // ---- ảnh đính kèm (học viên chụp màn hình để giảng viên thấy rõ chỗ cần sửa) ----
  // Mỗi ảnh được thu nhỏ + nén JPEG phía trình duyệt cho vừa ~50KB rồi gửi RIÊNG từng request (giới hạn body của máy chủ là 64KB).
  const MAX_IMG = 3, IMG_BUDGET = 52000;
  function loadBitmap(file){
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Không đọc được ảnh "' + (file.name || 'ảnh') + '".')); };
      im.src = url;
    });
  }
  async function compress(file){
    if(!/^image\//.test(file.type)) throw new Error('Chỉ đính kèm được tệp ảnh.');
    const im = await loadBitmap(file);
    let side = 1000, q = 0.7;
    for(let i = 0; i < 8; i++){
      const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q);
      if(d.length <= IMG_BUDGET) return d;
      if(q > 0.45) q -= 0.1; else side = Math.round(side * 0.8);
    }
    throw new Error('Ảnh quá phức tạp để nén nhỏ — thử cắt bớt phần màn hình rồi chụp lại.');
  }

  // ---- góp ý của chính học viên: trạng thái + lời trả lời (27/12/2026) ----
  const sidNow = () => window.TT && window.TT.sessionId;
  async function cuaToi(){
    const sid = sidNow(); if(!sid) return [];
    try{ const r = await fetch('/api/tt/feedback/mine?sessionId=' + encodeURIComponent(sid), { credentials: 'same-origin', cache: 'no-store' }); return r.ok ? (await r.json()).rows || [] : []; }catch(e){ return []; }
  }
  function cham(n){ const b = document.getElementById('gyFab'); if(b){ b.classList.toggle('co-tin', n > 0); b.setAttribute('aria-label', n ? `Góp ý: có ${n} trả lời mới` : 'Góp ý cho mô phỏng nhà thuốc'); } }
  // Chấm đỏ trên nút quá kín, nhiều bạn vào lại vẫn chưa đọc trả lời (29/12/2026) → thêm bong bóng cạnh nút.
  // Đóng rồi thì thôi trong tab này: trang tải lại mỗi lần mở tủ, không hiện lại mãi.
  const TIN_KEY = 'gyTinDaDong';
  function boTin(){ document.getElementById('gyTin')?.remove(); }
  function baoTin(rows){
    const moi = rows.filter(x => x.moi && x.reply); boTin(); if(!moi.length) return;
    const ma = moi.map(x => x.id).join(',');
    try{ if(sessionStorage.getItem(TIN_KEY) === ma) return; }catch(e){}
    const t = document.createElement('div'); t.id = 'gyTin'; t.className = 'gy-tin'; t.setAttribute('role', 'status');
    t.innerHTML = `<button type="button" class="gy-tin-x" aria-label="Đóng thông báo">✕</button><button type="button" class="gy-tin-m">${moi.length > 1 ? moi.length + ' góp ý' : 'Góp ý của bạn'} đã có trả lời</button>`;
    t.querySelector('.gy-tin-m').addEventListener('click', e => { e.stopPropagation(); open(); });
    t.querySelector('.gy-tin-x').addEventListener('click', e => { e.stopPropagation(); try{ sessionStorage.setItem(TIN_KEY, ma); }catch(_){} boTin(); });
    document.body.appendChild(t); const b = document.getElementById('gyFab'); if(b) place(b);
  }
  async function veCuaToi(el){
    const rows = await cuaToi(); if(!rows.length || !el.isConnected) return;
    const moi = rows.filter(x => x.moi).length;
    el.innerHTML = `<details class="gy-mine"${moi ? ' open' : ''}><summary>Góp ý của bạn (${rows.length})${moi ? ` <b>${moi} trả lời mới</b>` : ''}</summary>${rows.map(x => `<div class="gy-row${x.moi ? ' moi' : ''}">
      <span class="gy-st st-${H(x.status)}">${H(x.label)}</span> <small>${new Date(x.t).toLocaleDateString('vi-VN')}</small><p>${H(x.message)}</p>${x.reply ? `<p class="gy-rep">${H(x.reply)}</p>` : ''}</div>`).join('')}</details>`;
    if(moi){
      const o = el.closest('.qm-body'), ta = o && o.querySelector('textarea');
      if(ta && !ta.value){ ta.blur(); o.scrollTop = 0; }
      cham(0); fetch('/api/tt/feedback/seen', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: sidNow() }) }).catch(() => {}); }
  }

  function open(){
    document.getElementById('gyOv')?.remove(); boTin();
    const ov = document.createElement('div'); ov.id = 'gyOv'; ov.className = 'quy-ov';
    const cur = doingMission();
    ov.innerHTML = `<div class="quy-modal gy-modal" role="dialog" aria-modal="true" aria-labelledby="gyT">
      <div class="qm-head"><h3 id="gyT">💬 Góp ý cho mô phỏng nhà thuốc</h3><button type="button" class="qm-x" aria-label="Đóng">✕</button></div>
      <div class="qm-body">
        <div id="gyMine"></div>
        <p class="qp-note">Bạn thấy chỗ nào sai, khó hiểu, hoặc muốn mô phỏng làm khác đi? Ghi lại để giảng viên xem và chỉnh sửa. Góp ý gửi kèm tên, lớp của bạn và nhiệm vụ đang làm.</p>
        <div class="gy-l">Loại góp ý</div>
        <div class="gy-cats">${CATS.map(([v, t], i) => `<label><input type="radio" name="gyCat" value="${v}"${i === 0 ? ' checked' : ''}> ${t}</label>`).join('')}</div>
        <label class="gy-l" for="gyMis">Liên quan đến</label>
        <select id="gyMis">${MISS.map((t, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${H(t)}</option>`).join('')}</select>
        <label class="gy-l" for="gyMsg">Nội dung</label>
        <textarea id="gyMsg" rows="5" maxlength="2000" placeholder="Ví dụ: Ở nhiệm vụ 2, bước kiểm số lượng trong thùng, hoá đơn ghi 13 hộp nhưng…"></textarea>
        <div class="gy-l">Ảnh minh hoạ <small>(không bắt buộc, tối đa ${MAX_IMG} ảnh — chụp màn hình chỗ bạn thấy lỗi / khó hiểu)</small></div>
        <div class="gy-imgs" id="gyImgs"></div>
        <label class="gy-add" id="gyAddL"><input type="file" id="gyFile" accept="image/*" multiple hidden>📎 Thêm ảnh</label>
        <div class="gy-foot"><small id="gyN">0/2000</small><span class="gy-err" id="gyErr" role="alert"></span><button type="button" class="qs-buy" id="gySend">📨 Gửi góp ý</button></div>
      </div></div>`;
    document.body.appendChild(ov);
    veCuaToi(ov.querySelector('#gyMine'));
    const close = () => ov.remove();
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    ov.querySelector('.qm-x').addEventListener('click', close);
    const ta = ov.querySelector('#gyMsg'), err = ov.querySelector('#gyErr');
    ta.addEventListener('input', () => { ov.querySelector('#gyN').textContent = ta.value.length + '/2000'; err.textContent = ''; });
    // có trả lời mới thì để người học đọc đã: đặt con trỏ vào ô nhập làm hộp cuộn xuống, trả lời trôi mất
    setTimeout(() => { if(!document.getElementById('gyFab')?.classList.contains('co-tin') && !ov.querySelector('.gy-row.moi')) ta.focus({ preventScroll: true }); }, 50);
    const pics = [];   // { data: dataURL jpeg đã nén }
    const imgsEl = ov.querySelector('#gyImgs'), addL = ov.querySelector('#gyAddL'), fileIn = ov.querySelector('#gyFile');
    const drawPics = () => {
      imgsEl.innerHTML = pics.map((p, i) => `<span class="gy-th"><img src="${p.data}" alt="Ảnh đính kèm ${i + 1}"><button type="button" data-rm="${i}" aria-label="Bỏ ảnh ${i + 1}">✕</button></span>`).join('');
      addL.style.display = pics.length >= MAX_IMG ? 'none' : '';
    };
    imgsEl.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if(b){ pics.splice(Number(b.dataset.rm), 1); drawPics(); } });
    const addFiles = async files => {
      err.textContent = '';
      for(const f of files){
        if(pics.length >= MAX_IMG){ err.textContent = `Tối đa ${MAX_IMG} ảnh.`; break; }
        try{ pics.push({ data: await compress(f) }); drawPics(); }catch(ex){ err.textContent = '⚠️ ' + ex.message; }
      }
    };
    fileIn.addEventListener('change', async () => { const fs = [...fileIn.files]; fileIn.value = ''; await addFiles(fs); });
    // dán ảnh từ clipboard (máy tính): Ctrl+V trong ô nội dung
    ta.addEventListener('paste', e => { const fs = [...(e.clipboardData && e.clipboardData.files || [])].filter(f => /^image\//.test(f.type)); if(fs.length){ e.preventDefault(); addFiles(fs); } });
    ov.querySelector('#gySend').addEventListener('click', async e => {
      const btn = e.currentTarget, msg = ta.value.trim();
      if(msg.length < 5){ err.textContent = 'Viết nội dung góp ý trước khi gửi.'; ta.focus(); return; }
      const sid = window.TT && window.TT.sessionId;
      if(!sid){ err.textContent = 'Bạn cần đăng nhập trang luyện tập trước.'; return; }
      btn.disabled = true; btn.textContent = '⏳ Đang gửi…';
      try{
        const r = await fetch('/api/tt/feedback', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid, category: ov.querySelector('input[name=gyCat]:checked').value,
            mission: Number(ov.querySelector('#gyMis').value), message: msg, context: context() }) });
        const d = await r.json().catch(() => ({}));
        if(!r.ok) throw new Error(d.error || 'Chưa gửi được, thử lại sau.');
        // góp ý đã lưu → gửi từng ảnh (lỗi ảnh không làm mất góp ý)
        let failed = 0;
        for(let i = 0; i < pics.length && d.id; i++){
          btn.textContent = `⏳ Đang gửi ảnh ${i + 1}/${pics.length}…`;
          try{
            const ri = await fetch('/api/tt/feedback/' + d.id + '/image', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId: sid, data: pics[i].data }) });
            if(!ri.ok) failed++;
          }catch(_){ failed++; }
        }
        const note = failed ? `<p class="gy-err" style="display:block">⚠️ ${failed}/${pics.length} ảnh chưa gửi được — nội dung góp ý đã được lưu.</p>` : '';
        ov.querySelector('.qm-body').innerHTML = `<div class="qs-done">✅ Đã gửi góp ý${pics.length - failed ? ` kèm ${pics.length - failed} ảnh` : ''}. Cảm ơn bạn — giảng viên sẽ xem và chỉnh sửa mô phỏng.</div>${note}
          <button type="button" class="qs-buy" id="gyMore">✍️ Viết góp ý khác</button>`;
        ov.querySelector('#gyMore').addEventListener('click', open);
      }catch(ex){ err.textContent = '⚠️ ' + ex.message; btn.disabled = false; btn.textContent = '📨 Gửi góp ý'; }
    });
  }

  // Nút nổi ngay trên nút "🦉 Trợ lý AI" (thầy Lâm 08/12): bám theo vị trí thật của nút AI để không đè lên nhau
  function place(b){
    const f = document.getElementById('edututor-fab'), r = f && f.getBoundingClientRect();
    if(r && r.width){ b.style.right = Math.max(4, innerWidth - r.right) + 'px'; b.style.bottom = Math.max(8, innerHeight - r.top + 10) + 'px'; }
    else { b.style.right = '12px'; b.style.bottom = '136px'; }
    const t = document.getElementById('gyTin'), k = t && (innerWidth <= 560 && r && r.width ? r : b.getBoundingClientRect());   // điện thoại: nằm cạnh nút Trợ lý AI, chỗ cạnh nút Góp ý là nút Hướng dẫn, Tiến độ
    if(k && k.width){ t.style.right = Math.max(8, innerWidth - k.left + 10) + 'px'; t.style.bottom = Math.max(8, innerHeight - k.bottom) + 'px'; }
  }
  function mount(){
    if(document.getElementById('gyFab')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'gyFab'; b.className = 'gy-fab';
    b.title = 'Góp ý cho mô phỏng nhà thuốc'; b.setAttribute('aria-label', 'Góp ý cho mô phỏng nhà thuốc');
    b.innerHTML = '<span class="gy-fab-i">💬</span><span class="gy-fab-l">Góp ý</span>';
    b.addEventListener('click', e => { e.stopPropagation(); open(); });
    document.body.appendChild(b); place(b);
    addEventListener('resize', () => place(b));
    // nút AI được chèn muộn và có thể đổi cỡ → canh lại vài lần đầu, rồi thưa dần
    let n = 0; const t = setInterval(() => { place(b); if(++n > 20) clearInterval(t); }, 500);
    setInterval(() => place(b), 3000);
  }
  mount();
  // chờ có phiên rồi hỏi một lần xem có trả lời mới không
  let cho = 0; const doi = setInterval(async () => { if(sidNow()){ clearInterval(doi); const rows = await cuaToi(); cham(rows.filter(x => x.moi).length); baoTin(rows); } else if(++cho > 150) clearInterval(doi); }, 2000);
  window.TT_GOPY = { open };
})();
