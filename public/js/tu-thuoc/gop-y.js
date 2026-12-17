/* =====================================================================
   GÓP Ý MÔ PHỎNG — 08/12/2026 (thầy Lâm)
   Học viên ghi phản hồi / góp ý chỉnh sửa mô phỏng nhà thuốc. Gửi về /api/tt/feedback (định danh lấy từ phiên
   máy chủ của trang); giảng viên xem, thống kê và đánh dấu đã xử lý ở trang Quản lý Nhà thuốc (tt-quan-ly.html).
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

  function open(){
    document.getElementById('gyOv')?.remove();
    const ov = document.createElement('div'); ov.id = 'gyOv'; ov.className = 'quy-ov';
    const cur = doingMission();
    ov.innerHTML = `<div class="quy-modal gy-modal" role="dialog" aria-modal="true" aria-labelledby="gyT">
      <div class="qm-head"><h3 id="gyT">💬 Góp ý cho mô phỏng nhà thuốc</h3><button type="button" class="qm-x" aria-label="Đóng">✕</button></div>
      <div class="qm-body">
        <p class="qp-note">Bạn thấy chỗ nào sai, khó hiểu, hoặc muốn mô phỏng làm khác đi? Ghi lại để giảng viên xem và chỉnh sửa. Góp ý gửi kèm tên, lớp của bạn và nhiệm vụ đang làm.</p>
        <div class="gy-l">Loại góp ý</div>
        <div class="gy-cats">${CATS.map(([v, t], i) => `<label><input type="radio" name="gyCat" value="${v}"${i === 0 ? ' checked' : ''}> ${t}</label>`).join('')}</div>
        <label class="gy-l" for="gyMis">Liên quan đến</label>
        <select id="gyMis">${MISS.map((t, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${H(t)}</option>`).join('')}</select>
        <label class="gy-l" for="gyMsg">Nội dung</label>
        <textarea id="gyMsg" rows="5" maxlength="2000" placeholder="Ví dụ: Ở nhiệm vụ 2, bước kiểm số lượng trong thùng, hoá đơn ghi 13 hộp nhưng…"></textarea>
        <div class="gy-foot"><small id="gyN">0/2000</small><span class="gy-err" id="gyErr" role="alert"></span><button type="button" class="qs-buy" id="gySend">📨 Gửi góp ý</button></div>
      </div></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', e => { if(e.target === ov) close(); });
    ov.querySelector('.qm-x').addEventListener('click', close);
    const ta = ov.querySelector('#gyMsg'), err = ov.querySelector('#gyErr');
    ta.addEventListener('input', () => { ov.querySelector('#gyN').textContent = ta.value.length + '/2000'; err.textContent = ''; });
    setTimeout(() => ta.focus(), 50);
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
        ov.querySelector('.qm-body').innerHTML = `<div class="qs-done">✅ Đã gửi góp ý. Cảm ơn bạn — giảng viên sẽ xem và chỉnh sửa mô phỏng.</div>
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
  window.TT_GOPY = { open };
})();
