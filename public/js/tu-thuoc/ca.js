/* =====================================================================
   VIỆC CỦA CA — 08/12/2026 (thầy Lâm, phương án A)
   - Ở trang Nhà thuốc, thanh trên cùng của Tizia chỉ còn ô "📋 Việc của ca" (tạm ẩn hạng tuần, 🔥, tim và
     nhiệm vụ ngày chung — chưa nối xu/hạng tuần với các trường khác). Bấm ô này → danh sách 3 việc hôm nay.
   - Mỗi ngày 3 việc, chọn theo mã người học + ngày: tối đa 2 việc "làm xong nhiệm vụ N" (chỉ nhiệm vụ đang mở)
     và 1–2 việc chung (làm đúng 15 thao tác / thuộc 2 thẻ thuốc mới).
   - Bấm "Làm ngay" → mở thẳng nhiệm vụ (như bấm thẻ nhiệm vụ: chỉ dẫn + tô sáng khu cần đến trên bản đồ).
   - Xong việc → thưởng tiền vào Quỹ nhà thuốc (tiền bay vào ví). Thẻ nhiệm vụ trong bảng Hướng dẫn có nhãn
     "📋 Việc của ca" cho các nhiệm vụ được giao hôm nay.
   - Lưu chung với Quỹ (QUY.caGet/caSet) → máy chủ /api/tt/quy. Cần quy.js nạp trước.
   ===================================================================== */
(function(){
  const PAY = { mission: 10000, ok: 5000, card: 5000 };
  const H = s => esc(String(s == null ? '' : s));
  const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);   // ngày theo giờ Việt Nam
  let ca = null;

  /* ---------- sinh việc trong ngày ---------- */
  function rng(seedStr){
    let h = 1779033703 ^ seedStr.length;
    for(let i = 0; i < seedStr.length; i++){ h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  const missionName = n => {
    const el = document.querySelector(`#mapGuide [data-mission="${n}"] .mg-mission-tx`);
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : `Nhiệm vụ ${n}`;
  };
  const missionOpen = n => { const li = document.querySelector(`#mapGuide [data-mission="${n}"]`); return !!li && !li.classList.contains('soon'); };
  function gen(round){
    round = round || 1;
    const R = rng((window.QUY && QUY.code || 'khach') + '|' + today() + (round > 1 ? '|' + round : ''));
    const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const open = [1, 2, 3, 4, 5].filter(missionOpen);
    const tasks = shuf(open).slice(0, 2).sort((a, b) => a - b)
      .map(n => ({ id: 'm' + n, kind: 'mission', m: n, target: 1, label: `Làm xong nhiệm vụ ${n}: ${missionName(n)}`, pay: PAY.mission, prog: 0 }));
    // việc thẻ thuốc chỉ giao khi các tủ đang mở còn thẻ chưa thuộc (hết thẻ thì phải mua thêm tủ mới học tiếp)
    const left = cardsLeft();
    const extra = shuf([okTask(), left > 0 ? cardTask(Math.min(2, left)) : null].filter(Boolean));
    while(tasks.length < 3 && extra.length) tasks.push(extra.shift());
    return { day: today(), round, tasks };
  }
  const okTask = () => ({ id: 'ok', kind: 'ok', target: 15, label: 'Làm đúng 15 thao tác (bước, kiểm thuốc, xử lý đúng)', pay: PAY.ok, prog: 0 });
  const cardTask = n => ({ id: 'card', kind: 'card', target: n, label: `Thuộc ${n} thẻ thuốc mới (Album thẻ thuốc)`, pay: PAY.card, prog: 0 });
  const cardsLeft = () => { try{ return window.QUY && QUY.cardsLeft ? QUY.cardsLeft() : 2; }catch(e){ return 2; } };
  // Việc thẻ thuốc đã giao mà các tủ đang mở không còn đủ thẻ chưa thuộc → giảm số thẻ cần thuộc, hết hẳn thì đổi sang việc khác.
  function fixCards(c){
    const t = c.tasks.find(x => x.kind === 'card' && !x.done); if(!t) return false;
    const left = cardsLeft(), need = t.target - (t.prog || 0);
    if(left >= need) return false;
    if(left > 0 || t.prog > 0){ t.target = (t.prog || 0) + left; t.label = `Thuộc ${t.target} thẻ thuốc mới (Album thẻ thuốc)`; if(t.prog >= t.target) complete(t); return true; }
    const has = new Set(c.tasks.map(x => x.id));
    const alt = !has.has('ok') ? okTask()
      : (() => { const n = [1, 2, 3, 4, 5].find(k => missionOpen(k) && !has.has('m' + k)); return n ? { id: 'm' + n, kind: 'mission', m: n, target: 1, label: `Làm xong nhiệm vụ ${n}: ${missionName(n)}`, pay: PAY.mission, prog: 0 } : null; })();
    c.tasks.splice(c.tasks.indexOf(t), 1, ...(alt ? [alt] : []));
    return true;
  }
  // 08/12/2026 (thầy Lâm): xong hết việc của ca vẫn được nhận việc mới (lượt tiếp theo trong ngày)
  function more(){
    if(!load() || doneN() < ca.tasks.length) return;
    ca = gen((ca.round || 1) + 1); QUY.caSet(ca);
    try{ window.TT && window.TT.log && window.TT.log('ca_more', { round: ca.round, day: ca.day }); }catch(e){}
    paint(); openPanel();
  }
  function load(){
    if(!(window.QUY && QUY.ready)) return false;
    const v = QUY.caGet();
    ca = v && v.day === today() && Array.isArray(v.tasks) && v.tasks.length ? v : gen();
    if(fixCards(ca) || ca !== v) QUY.caSet(ca);
    return true;
  }
  const doneN = () => ca ? ca.tasks.filter(t => t.done).length : 0;

  /* ---------- đếm tiến độ ---------- */
  function bump(test, by, at){
    if(!load()) return;   // luôn đọc bản mới nhất trong Quỹ (máy chủ có thể vừa gửi về bản mới hơn)
    let changed = false;
    ca.tasks.forEach(t => {
      if(t.done || !test(t)) return;
      t.prog = Math.min(t.target, (t.prog || 0) + by); changed = true;
      if(t.prog >= t.target) complete(t, at);
    });
    if(changed){ QUY.caSet(ca); paint(); }
  }
  function complete(t, at){
    t.done = Date.now();
    setTimeout(() => {
      QUY.reward(t.pay, 'Xong việc của ca', at || document.querySelector('.tt-ca-chip'), 'ca');
      toast(`✅ Xong việc của ca: ${t.label} — +${QUY.fmt ? QUY.fmt(t.pay) : t.pay}` + (ca && doneN() === ca.tasks.length ? ' · Bấm 📋 Việc của ca để nhận thêm việc' : ''));
      try{ window.TT && window.TT.log && window.TT.log('ca_done', { id: t.id, day: ca.day }); }catch(e){}
    }, 900);   // sau hiệu ứng thưởng của chính thao tác vừa làm
  }
  window.addEventListener('quy:reward', e => {
    const k = e.detail && e.detail.kind;
    if(k === 'ok' || k === 'check' || k === 'step') bump(t => t.kind === 'ok', 1);
    else if(k === 'card') bump(t => t.kind === 'card', 1);
  });
  window.addEventListener('tt:state', e => {
    const { k, old, nw } = e.detail || {};
    const n = (String(k).match(/^m(\d)count$/) || [])[1];
    if(n && Number(nw) > Number(old || 0)) bump(t => t.kind === 'mission' && t.m === Number(n), 1);
  });

  /* ---------- ô "Việc của ca" trên thanh trên cùng ---------- */
  document.documentElement.classList.add('tt-ca');   // style.css: ẩn hạng/🔥/tim/nhiệm vụ chung của thanh Tizia ở trang này
  function chip(){
    const hud = document.querySelector('.tz-eng-hud');
    if(!hud) return null;
    let c = hud.querySelector('.tt-ca-chip');
    if(!c){ c = document.createElement('span'); c.className = 'tt-ca-chip'; hud.appendChild(c); hud.title = 'Việc của ca hôm nay'; }
    return c;
  }
  function paint(){
    load();
    const c = chip();
    if(c){
      const t = ca ? `📋 Việc của ca <b>${doneN()}/${ca.tasks.length}</b>` : '📋 Việc của ca';
      if(c.innerHTML !== t) c.innerHTML = t;
      c.classList.toggle('all-done', !!ca && doneN() === ca.tasks.length);
    }
    try{ window.refreshMissionsList && window.refreshMissionsList(); }catch(e){}
  }
  // Thanh Tizia gắn sau (module), nên dò vài giây đầu; khi đã có ô thì thôi.
  let tries = 0;
  const iv = setInterval(() => { if(chip() || ++tries > 40){ clearInterval(iv); paint(); } }, 500);
  // Bấm vào thanh (trừ khi bấm trên thanh đang ẩn) → mở Việc của ca thay cho ngăn "Nhiệm vụ hôm nay" chung
  document.addEventListener('click', e => {
    const hud = e.target.closest && e.target.closest('.tz-eng-hud');
    if(!hud) return;
    e.preventDefault(); e.stopPropagation();
    openPanel();
  }, true);

  /* ---------- bảng Việc của ca ---------- */
  const ICO = { mission: '🧑‍⚕️', ok: '✅', card: '📚' };
  function openPanel(){
    if(!load()) return;
    const rows = ca.tasks.map((t, i) => `<div class="ca-row${t.done ? ' done' : ''}">
        <span class="ca-ico">${t.done ? '✅' : ICO[t.kind] || '📋'}</span>
        <div class="ca-body"><b>${H(t.label)}</b>
          <small>${t.done ? 'Đã xong' : t.target > 1 ? `Đã làm ${t.prog || 0}/${t.target}` : 'Chưa làm'} · thưởng ${QUY.fmt(t.pay)} vào Quỹ</small>
          ${t.target > 1 ? `<i class="ca-bar"><i style="width:${Math.round((t.prog || 0) / t.target * 100)}%"></i></i>` : ''}</div>
        ${t.done ? '' : `<button type="button" class="ca-go" data-i="${i}">${t.kind === 'card' ? 'Mở album' : t.kind === 'ok' ? 'Chọn nhiệm vụ' : 'Làm ngay'} ›</button>`}
      </div>`).join('');
    const all = doneN() === ca.tasks.length;
    const body = QUY.overlay('caOv', '📋 Việc của ca hôm nay', `
      <p class="qp-note">Dược sĩ phụ trách giao ${ca.tasks.length} việc cho ca hôm nay (${ca.day.split('-').reverse().join('/')})${(ca.round || 1) > 1 ? ` — lượt ${ca.round}` : ''}. Làm xong mỗi việc được thưởng tiền vào Quỹ nhà thuốc. Xong hết thì nhận thêm việc mới.</p>
      ${all ? '<div class="qs-done">🎉 Bạn đã xong hết việc của lượt này. <button type="button" class="ca-more">📋 Nhận thêm việc</button></div>' : ''}
      <div class="ca-list">${rows}</div>`);
    body.querySelector('.ca-more')?.addEventListener('click', more);
    body.querySelectorAll('.ca-go').forEach(b => b.addEventListener('click', () => go(ca.tasks[Number(b.dataset.i)])));
  }
  function go(t){
    document.getElementById('caOv')?.remove();
    if(t.kind === 'card'){ QUY.album(); return; }
    if(t.kind === 'mission'){
      const li = document.querySelector(`#mapGuide [data-mission="${t.m}"]`);
      if(li && !li.classList.contains('soon')) li.click();
      else if(li){ const st = li.querySelector('.mg-mission-st'); toast(li.title || (st ? st.textContent : 'Nhiệm vụ này chưa mở.')); }
      return;
    }
    // việc "làm đúng thao tác": mở bảng Hướng dẫn để chọn nhiệm vụ
    const g = document.getElementById('mapGuide');
    if(g){ g.focus({ preventScroll: true }); g.classList.add('open'); setTimeout(() => g.addEventListener('mouseleave', () => g.classList.remove('open'), { once: true }), 50); }
  }

  /* ---------- nhãn "📋 Việc của ca" trên thẻ nhiệm vụ trong bảng Hướng dẫn ---------- */
  if(typeof window.mgMissionLi === 'function'){
    const orig = window.mgMissionLi;
    window.mgMissionLi = function(n, name, state, o){
      const html = orig(n, name, state, o);
      if(window.QUY && QUY.ready) load();
      const t = ca && ca.day === today() && ca.tasks.find(x => x.kind === 'mission' && x.m === n);
      if(!t || state === 'lock' || /class="mg-mission soon/.test(html)) return html;   // thẻ đang khoá (vd. đang làm dở nhiệm vụ khác)
      return html.replace('<span class="mg-mission-tx">', `<span class="mg-ca-tag${t.done ? ' ok' : ''}">${t.done ? '✅ Xong việc của ca' : '📋 Việc của ca'}</span><span class="mg-mission-tx">`);
    };
  }

  function toast(msg){
    const d = document.createElement('div'); d.className = 'ca-toast'; d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), 3600);
  }

  // Quỹ sẵn sàng (sau khi đăng nhập trang) → nạp việc của ca
  const boot = () => { if(load()) paint(); else setTimeout(boot, 400); };
  window.addEventListener('tt:ready', () => { ca = null; setTimeout(boot, 50); });   // đổi người dùng → nạp lại việc của người mới
  setTimeout(boot, 0);
  window.CA = { open: openPanel, get state(){ return ca; } };
})();
