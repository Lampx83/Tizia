/* =====================================================================
   QUỸ NHÀ THUỐC — 08/12/2026 (thầy Lâm)
   - Mỗi thao tác đúng được thưởng tiền: hiện "+… đ" ngay chỗ vừa làm, đồng xu bay vào ví ở góc màn hình.
     Làm sai chỉ nhắc (thông báo ⚠️ sẵn có), KHÔNG trừ tiền. Mỗi việc chỉ thưởng 1 lần trong 1 lượt nhiệm vụ.
   - Tiền dùng để MUA TỪNG TỦ (thay cơ chế "2 lượt tự lên mức"): tủ đã mua thì thuốc trong tủ vào danh mục của các nhiệm vụ.
   - Mở tủ → nhận THẺ THUỐC của các thuốc trong tủ (album). Thẻ có câu hỏi tự kiểm tra về PHÂN NHÓM (nhóm dược lý,
     kê đơn / không kê đơn); trả lời đúng hết → thẻ "đã thuộc" + thưởng.
   - Lộ trình nghề chia nhỏ 12 bậc: Học viên → Nhân viên tập sự → Nhân viên chính thức → Quản lý nhà thuốc (mỗi chặng I–III),
     lên bậc theo tổng tiền đã kiếm (mua tủ không làm tụt bậc). Không có sát hạch.
   - Lưu localStorage theo từng người học + máy chủ (/api/tt/quy) để đổi máy không mất; giảng viên xem ở tt-quan-ly.
   Dùng các hàm/biến của app.js (allRecords, drugClass, ksdbKind, m1KeyOf, m3Photo, esc, quyCabsChanged…).
   ===================================================================== */
(function(){
  const PFX = 'tu-thuoc-mo-phong:quy:';
  const AMT = { step: 3000, ok: 2000, mission: 20000, card: 5000, check: 1000 };
  const RANKS = [
    [0, '🎓', 'Học viên I'], [20000, '🎓', 'Học viên II'], [50000, '🎓', 'Học viên III'],
    [90000, '🧑‍⚕️', 'Nhân viên tập sự I'], [140000, '🧑‍⚕️', 'Nhân viên tập sự II'], [200000, '🧑‍⚕️', 'Nhân viên tập sự III'],
    [280000, '💼', 'Nhân viên chính thức I'], [370000, '💼', 'Nhân viên chính thức II'], [480000, '💼', 'Nhân viên chính thức III'],
    [620000, '🏛️', 'Quản lý nhà thuốc I'], [780000, '🏛️', 'Quản lý nhà thuốc II'], [1000000, '🏛️', 'Quản lý nhà thuốc III'],
  ];
  const CLS = [['rx', 'Tủ thuốc kê đơn'], ['otc', 'Tủ thuốc không kê đơn']];
  const fmt = n => Math.round(n).toLocaleString('vi-VN') + ' đ';
  const H = s => esc(String(s == null ? '' : s));
  const CK = DM2 ? 'cabs2' : 'cabs';   // số nhóm đã mở, đếm riêng cho từng danh mục thuốc; tiền, bậc nghề dùng chung
  const cabPrice = k => 20000 + Math.max(0, k - 3) * 10000;   // giá tủ thứ k (k ≥ 3): 20.000 đ, 30.000 đ, …

  /* ---------- danh sách tủ theo nhóm dược lý (như app.js dựng tủ: 20 thuốc/tủ, bỏ thuốc kiểm soát đặc biệt) ---------- */
  const CABS = {};
  function cabList(cls){
    if(CABS[cls]) return CABS[cls];
    const groups = [], by = {};
    allRecords.filter(r => r['Tên hoạt chất'] && !ksdbKind(r) && drugClass(r) === cls).forEach(r => {
      const k = nhomMo(r);
      if(!by[k]){ by[k] = { topic: k, items: [] }; groups.push(by[k]); }
      by[k].items.push(r);
    });
    const out = [];
    if(DM2) groups.forEach(g => out.push({ topic: `${g.topic}: ${[...new Set(g.items.map(theCua))].join(', ')}`, part: '', items: g.items }));
    else groups.forEach(g => { const n = Math.ceil(g.items.length / 20); for(let i = 0; i < n; i++) out.push({ topic: g.topic, part: n > 1 ? ` (${i + 1}/${n})` : '', items: g.items.slice(i * 20, i * 20 + 20) }); });
    return (CABS[cls] = out);
  }
  const groupName = r => ((r['Nhóm dược lý'] || '').trim() || r['Tên Bài'] || '').replace(/\s+/g, ' ');
  // "THUỐC TÁC DỤNG TRÊN TKTV-TKTW" → "Thuốc tác dụng trên TKTV-TKTW": hạ chữ thường, giữ từ viết tắt (có số hoặc gạch nối)
  const nice = t => { if(DM2) return String(t || ''); const w = String(t || '').split(' ').map(x => /\d|^[A-Z]+-[A-Z]+$/.test(x) ? x : x.toLowerCase()).join(' '); return w.charAt(0).toUpperCase() + w.slice(1); };
  const nameOf = r => r['Tên hoạt chất'];   // tên biệt dược (req #249), không dùng tên mẫu cũ _gen

  /* ---------- trạng thái ---------- */
  let code = null, st = null, ready = false, saveT = null;
  function blank(){ return { v: 1, bal: 0, earned: 0, cabs: null, cards: {}, runs: {}, rankIdx: 0, rankName: RANKS[0][2] }; }
  function rankIdxOf(e){ let i = 0; RANKS.forEach((r, k) => { if(e >= r[0]) i = k; }); return i; }
  function migrateCabs(){
    // giữ số tủ người học đã có theo cơ chế cũ (mức chung của 2 tủ)
    let c = 2; try{ c = m1TierCabs()[m1SharedTier()] || 2; }catch(e){}
    const o = {}; CLS.forEach(([k]) => { const n = cabList(k).length; o[k] = Math.max(Math.min(2, n), Math.min(c, n)); });
    return o;
  }
  function norm(x){
    const s = Object.assign(blank(), x || {});
    if(!s[CK] || typeof s[CK] !== 'object') s[CK] = xem ? { rx: xem.tu, otc: xem.tu } : DM2 ? { rx: 2, otc: 2 } : migrateCabs();
    CLS.forEach(([k]) => { s[CK][k] = Math.max(Math.min(2, cabList(k).length), Math.min(cabList(k).length, Number(s[CK][k]) || 0)); });
    s.bal = Math.max(0, Number(s.bal) || 0); s.earned = Math.max(s.bal, Number(s.earned) || 0);
    s.cards = s.cards || {}; s.runs = s.runs || {};
    s.rankIdx = rankIdxOf(s.earned); s.rankName = RANKS[s.rankIdx][2];
    return s;
  }
  const daThuoc = () => Object.keys(st.cards).filter(k => k.startsWith('NT mô phỏng|') === DM2).length;   // thẻ của danh mục đang mở
  const lsKey = () => PFX + (code || 'khach');
  /* 28/12/2026 (thầy Lâm): giảng viên vào xem thử ở bất kỳ bậc nào. Khi xem thử, quỹ là một bản TẠM giữ trong
     trình duyệt, không ghi vào quỹ thật của giảng viên, không gửi lên máy chủ. Bậc đã chọn được GIỮ NGUYÊN (đổi màn, tải lại, mở thẻ mới, làm xong
     nhiệm vụ) tới khi giảng viên tự đổi hoặc thoát; vì vậy khi xem thử, tiền thưởng chỉ hiện hiệu ứng, không cộng để khỏi tự lên bậc nghề. */
  const XEM = 'tt:xembac'; let xem = null, nguoi = null;
  const xemDoc = () => { try{ return JSON.parse(localStorage.getItem(XEM) || 'null'); }catch(e){ return null; } };
  function xemBac(o){   // o = { lv: 1–3, tu: số tủ mỗi loại, nghe: thứ tự bậc nghề } · null = thôi xem thử
    if(!nguoi || nguoi.kind !== 'teacher') return;
    if(!o){ xem = null; try{ localStorage.removeItem(XEM); }catch(e){} ready = false; start(nguoi); return; }
    const cards = st.cards, r = RANKS[o.nghe] || RANKS[0];
    xem = { lv: o.lv, tu: o.tu, nghe: o.nghe };
    st = norm({ v: 1, bal: r[0], earned: r[0], [CK]: { rx: o.tu, otc: o.tu }, cards: Object.assign({}, cards) });
    saveLocal(); afterChange();
  }
  function saveLocal(){ if(xem){ try{ localStorage.setItem(XEM, JSON.stringify(Object.assign({ ai: code }, xem, { st }))); }catch(e){} return; } try{ localStorage.setItem(lsKey(), JSON.stringify(st)); }catch(e){} }
  function save(){
    saveLocal();
    clearTimeout(saveT); saveT = setTimeout(push, 1500);
  }
  function push(beacon){
    if(xem) return;
    const sid = window.TT && window.TT.sessionId; if(!sid) return;
    const body = JSON.stringify({ sessionId: sid, data: st });
    if(beacon && navigator.sendBeacon){ navigator.sendBeacon('/api/tt/quy', new Blob([body], { type: 'application/json' })); return; }
    fetch('/api/tt/quy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, credentials: 'same-origin', keepalive: true })
      .then(r => r.json()).then(d => { if(d && d.newer && Number(d.newer.earned) > st.earned){ adopt(d.newer); } }).catch(() => {});
  }
  function adopt(server){
    if(xem) return;
    const cards = Object.assign({}, server.cards || {}, st ? st.cards : {});
    st = norm(Object.assign({}, server, { cards }));
    saveLocal(); afterChange();
  }
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden' && ready){ clearTimeout(saveT); push(true); } });

  function start(ident){
    // giảng viên dùng chung mã GV_QL → tách theo tên để mỗi người một quỹ
    const c = ident && ident.code ? (ident.kind === 'teacher' ? ident.code + ':' + (ident.name || '') : ident.code) : 'khach';
    if(ready && c === code) return;
    code = c; nguoi = ident || null;
    let loc = null; try{ loc = JSON.parse(localStorage.getItem(lsKey()) || localStorage.getItem(PFX + (ident && ident.code)) || 'null'); }catch(e){}
    xem = null; st = norm(loc); ready = true; saveLocal();
    const x = ident && ident.kind === 'teacher' ? xemDoc() : null;
    if(x && x.st && x.ai === c){ xem = { lv: x.lv, tu: x.tu, nghe: x.nghe }; st = norm(x.st); mountPill(); afterChange(); return; }
    mountPill(); afterChange();
    const sid = window.TT && window.TT.sessionId;
    if(sid) fetch('/api/tt/quy?sessionId=' + encodeURIComponent(sid), { credentials: 'same-origin' }).then(r => r.json()).then(d => {
      const sv = d && d.data;
      if(sv && Number(sv.earned) > st.earned) adopt(sv);
      else if(!sv || Number(sv.earned) < st.earned) push();
    }).catch(() => {});
  }
  window.addEventListener('tt:ready', e => start(e.detail));
  setTimeout(() => { if(!ready && window.TT && window.TT.identity) start(window.TT.identity); }, 0);

  function afterChange(){
    try{ quyCabsChanged(); }catch(e){}
    try{ window.renderMissionChecklist?.(); syncNoHint(); }catch(e){}
    renderPill();
  }

  /* ---------- thưởng ---------- */
  let lastPt = null;
  document.addEventListener('pointerdown', e => { lastPt = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
  const curM = () => { try{ return (window.ttActiveMission && window.ttActiveMission()) || 0; }catch(e){ return 0; } };
  function seen(m, key){
    const r = st.runs[m] = st.runs[m] || [];
    if(r.includes(key)) return true;
    r.push(key); if(r.length > 400) r.splice(0, r.length - 400);
    return false;
  }
  let pend = 0, pendLbl = '', pendPt = null, pendT = null;
  function ptOf(at){
    if(at && at.getBoundingClientRect){ const b = at.getBoundingClientRect(); if(b.width && b.height && b.bottom > 0 && b.top < innerHeight) return { x: b.left + b.width / 2, y: b.top + Math.min(b.height / 2, 40) }; }
    if(lastPt && Date.now() - lastPt.t < 5000) return { x: lastPt.x, y: lastPt.y };
    return { x: innerWidth / 2, y: innerHeight / 2 };
  }
  function reward(amount, label, at, key, m, kind){
    if(!ready || !(amount > 0)) return;
    if(key && seen(m == null ? curM() : m, key)) return;
    if(!xem){ st.bal += amount; st.earned += amount; }
    // ca.js đếm "Việc của ca" theo sự kiện này (chỉ phát khi thật sự được thưởng — đã lọc trùng)
    try{ window.dispatchEvent(new CustomEvent('quy:reward', { detail: { amount, kind: kind || 'other' } })); }catch(e){}
    pend += amount; if(!pendLbl || amount >= AMT.mission) pendLbl = label; if(!pendPt) pendPt = ptOf(at);
    clearTimeout(pendT); pendT = setTimeout(flushFx, 220);
    save();
  }

  /* ---------- hiệu ứng: "+… đ" nổi lên chỗ vừa làm, đồng xu bay vào ví ---------- */
  function flushFx(){
    const amt = pend, lbl = pendLbl, p = pendPt || ptOf(null); pend = 0; pendLbl = ''; pendPt = null;
    if(!amt) return;
    const big = amt >= AMT.mission;
    const f = document.createElement('div');
    f.className = 'quy-float' + (big ? ' big' : '');
    f.innerHTML = `<b>+${fmt(amt)}</b><small>${H(lbl)}</small>`;
    f.style.left = Math.max(70, Math.min(innerWidth - 70, p.x)) + 'px'; f.style.top = Math.max(40, p.y - 18) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), big ? 1700 : 1300);
    const pill = document.getElementById('quyPill');
    const tgt = pill && pill.querySelector('.qp-ico');
    const n = big ? 6 : amt >= 5000 ? 3 : 1;
    if(!tgt){ renderPill(); return; }
    const tb = tgt.getBoundingClientRect(), tx = tb.left + tb.width / 2, ty = tb.top + tb.height / 2;
    for(let i = 0; i < n; i++){
      const c = document.createElement('div'); c.className = 'quy-coin'; c.textContent = '🪙';
      const sx = p.x + (i ? (Math.random() * 60 - 30) : 0), sy = p.y + (i ? (Math.random() * 30 - 15) : 0);
      c.style.left = sx + 'px'; c.style.top = sy + 'px';
      document.body.appendChild(c);
      setTimeout(() => { c.style.transform = `translate(${tx - sx}px, ${ty - sy}px) scale(.55)`; c.style.opacity = '.35'; }, 380 + i * 90);
      setTimeout(() => { c.remove(); if(i === n - 1) land(amt); }, 380 + i * 90 + 720);
    }
  }
  function land(amt){
    const pill = document.getElementById('quyPill'); if(!pill) return;
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    const b = pill.querySelector('#quyBal'), to = st.bal, from = Math.max(0, to - amt), t0 = performance.now();
    const tick = t => { const k = Math.min(1, (t - t0) / 450); b.textContent = fmt(from + (to - from) * k); if(k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const ri = rankIdxOf(st.earned);
    if(ri > st.rankIdx){ st.rankIdx = ri; st.rankName = RANKS[ri][2]; save(); setTimeout(() => celebrate(ri), 300); }
    setTimeout(renderPill, 470);
    try{ renderGameUI(); }catch(e){}
  }
  function celebrate(ri){
    const r = RANKS[ri], nx = RANKS[ri + 1];
    const ov = document.createElement('div'); ov.className = 'quy-rankup';
    ov.innerHTML = `<div class="qr-card"><div class="qr-conf">🎉 ✨ 🎊</div><div class="qr-ico">${r[1]}</div>
      <div class="qr-t">Thăng bậc!</div><div class="qr-n">${H(r[2])}</div>
      <div class="qr-s">${nx ? `Bậc tiếp theo: <b>${H(nx[2])}</b> — còn ${fmt(nx[0] - st.earned)}` : 'Bạn đã đạt bậc cao nhất của nhà thuốc!'}</div>
      <button type="button">Tiếp tục làm việc</button></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', close); setTimeout(close, 5000);
    try{ window.TT && window.TT.log && window.TT.log('quy_rank', { rank: r[2], earned: st.earned }); }catch(e){}
  }

  /* ---------- ví ở góc màn hình ---------- */
  function info(){
    const i = rankIdxOf(st.earned), r = RANKS[i], nx = RANKS[i + 1];
    const pct = nx ? Math.round((st.earned - r[0]) / (nx[0] - r[0]) * 100) : 100;
    return { bal: st.bal, earned: st.earned, rankIco: r[1], rankName: r[2], next: nx ? nx[2] : null, need: nx ? nx[0] - st.earned : 0, pct, idx: i };
  }
  function mountPill(){
    if(document.getElementById('quyPill')) return;
    // 08/12/2026 (thầy Lâm): MỘT ví duy nhất; nút mua tủ và album thẻ thuốc nằm ngay dưới ví để người học thấy tiền dùng để mua
    const p = document.createElement('div'); p.id = 'quyPill';
    p.innerHTML = `<button type="button" class="qp-w" title="Quỹ nhà thuốc — bậc nghề, mở thêm nhóm thuốc"><span class="qp-ico">💰</span><span class="qp-main"><b id="quyBal">0 đ</b><span class="qp-rank" id="quyRank"></span><i class="qp-bar"><i id="quyBar"></i></i></span></button>
      <div class="qp-acts"><button type="button" data-quy="shop" id="quyBuyBtn">🗄️ Mở nhóm thuốc</button><button type="button" data-quy="album" id="quyAlbBtn">📚 Thẻ thuốc</button></div>`;
    p.querySelector('.qp-w').addEventListener('click', openPanel);
    p.querySelectorAll('[data-quy]').forEach(b => b.addEventListener('click', () => b.dataset.quy === 'album' ? openAlbum() : openPanel()));
    document.body.appendChild(p);
    // Đặt ngay dưới ô "Tiến độ" ở cột phải (khoảng trống giữa sơ đồ và mép màn hình). Chỉ ghi DOM khi vị trí đổi (bài học iOS).
    // Màn hình tủ: nằm trong cột trái, ngay dưới ô tìm kiếm (theo dòng chảy, không đè nội dung).
    const place = () => {
      const mg = document.querySelector('.side-panel .toolbar');
      if(mg && mg.offsetParent && innerWidth > 860){
        if(p.previousElementSibling !== mg){ mg.after(p); p.classList.add('in-side'); p.dataset.pos = ''; p.style.cssText = ''; }
        return;
      }
      if(p.classList.contains('in-side')){ p.classList.remove('in-side'); document.body.appendChild(p); }
      const ico = document.querySelector('#mapLegend > .side-ico'), b = ico && ico.getBoundingClientRect();
      const pos = b && b.width && innerWidth > 860 ? `top:${Math.round(b.bottom + 10)}px;right:${Math.max(6, Math.round(innerWidth - b.right))}px` : '';
      if(p.dataset.pos !== pos){ p.dataset.pos = pos; p.style.cssText = pos; }
    };
    place(); setInterval(place, 800); addEventListener('resize', place);
  }
  function renderPill(){
    if(!ready) return;
    const I = info();
    const b = document.getElementById('quyBal'); if(b) b.textContent = fmt(st.bal);
    const r = document.getElementById('quyRank'); if(r) r.textContent = I.rankIco + ' ' + I.rankName + (xem ? ' · xem bậc ' + xem.lv : '');
    const bar = document.getElementById('quyBar'); if(bar) bar.style.width = I.pct + '%';
    // giá tủ rẻ nhất có thể mua ngay → nút "Mua thêm tủ" ghi giá, sáng lên khi đủ tiền
    const nxt = CLS.map(([k]) => st[CK][k] < cabList(k).length ? cabPrice(st[CK][k] + 1) : Infinity), price = Math.min(...nxt);
    const bb = document.getElementById('quyBuyBtn');
    if(bb){
      const t = isFinite(price) ? `🗄️ Mở nhóm mới · ${fmt(price)}` : '🗄️ Đã mở đủ nhóm';
      if(bb.textContent !== t) bb.textContent = t;
      bb.classList.toggle('can', isFinite(price) && st.bal >= price);
    }
    const ab = document.getElementById('quyAlbBtn');
    if(ab){ const t = `📚 Thẻ thuốc ${daThuoc()}/${unlockedRecs().length}`; if(ab.textContent !== t) ab.textContent = t; }
  }

  /* ---------- thẻ trong khung Hướng dẫn (thay thanh "Mức độ") ---------- */
  function levelHtml(){   // (không dùng nữa — ví và nút mua chỉ ở #quyPill)
    const I = info();
    const learned = daThuoc(), total = unlockedRecs().length;
    setTimeout(() => {
      const lv = document.getElementById('quyLvBox'); if(!lv) return;
      lv.dataset.quy = JSON.stringify([st.bal, st.earned, st[CK], daThuoc()]);
      lv.querySelectorAll('[data-quy]').forEach(b => b.onclick = () => b.dataset.quy === 'album' ? openAlbum() : openPanel());
    }, 0);
    return `<div class="quy-lv">
      <div class="ql-r"><b>${I.rankIco} ${H(I.rankName)}</b><span>💰 ${fmt(st.bal)}</span></div>
      <div class="ql-bar"><i style="width:${I.pct}%"></i></div>
      <div class="ql-s">${I.next ? `Còn ${fmt(I.need)} nữa lên <b>${H(I.next)}</b>` : 'Đã đạt bậc cao nhất'} · mỗi thao tác đúng đều được thưởng</div>
      <div class="ql-s">🗄️ Kê đơn ${st[CK].rx}/${cabList('rx').length} nhóm · Không kê đơn ${st[CK].otc}/${cabList('otc').length} nhóm · 📚 Đã thuộc ${learned}/${total} thẻ</div>
      <div class="ql-btns"><button type="button" data-quy="shop">🗄️ Mở nhóm thuốc</button><button type="button" data-quy="album">📚 Album thẻ thuốc</button></div></div>`;
  }

  /* ---------- bảng Quỹ nhà thuốc: bậc nghề + mua tủ ---------- */
  function overlay(id, title, html){
    let ov = document.getElementById(id);
    if(!ov){
      ov = document.createElement('div'); ov.id = id; ov.className = 'quy-ov';
      ov.innerHTML = `<div class="quy-modal"><div class="qm-head"><h3></h3><button type="button" class="qm-x" aria-label="Đóng">✕</button></div><div class="qm-body"></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
      ov.querySelector('.qm-x').addEventListener('click', () => ov.remove());
    }
    ov.querySelector('h3').textContent = title;
    ov.querySelector('.qm-body').innerHTML = html;
    return ov.querySelector('.qm-body');
  }
  function openPanel(){
    if(!ready) return;
    const I = info();
    const ladder = RANKS.map((r, i) => `<li class="${i < I.idx ? 'done' : i === I.idx ? 'cur' : ''}" title="${H(r[2])} — từ ${fmt(r[0])} tổng tiền đã kiếm"><span>${r[1]}</span><small>${H(r[2])}</small></li>`).join('');
    const shop = CLS.map(([k, nm]) => {
      const list = cabList(k), have = st[CK][k];
      if(have >= list.length) return `<div class="qs-cab"><h4>${nm}</h4><p>Đã mở đủ <b>${have}/${list.length}</b> nhóm. 🎉</p></div>`;
      const nx = list[have], price = cabPrice(have + 1), can = st.bal >= price;
      return `<div class="qs-cab"><h4>${nm} <small>đang có ${have}/${list.length} nhóm</small></h4>
        <p>Nhóm tiếp theo: <b>${H(nice(nx.topic))}${nx.part}</b> — ${nx.items.length} thuốc (nhận ${nx.items.length} thẻ thuốc mới)</p>
        <button type="button" class="qs-buy" data-buy="${k}" ${can ? '' : 'disabled'}>🗄️ Mở nhóm này — ${fmt(price)}</button>
        ${can ? '' : `<small class="qs-need">Cần thêm ${fmt(price - st.bal)} — luyện tập thêm để kiếm tiền.</small>`}</div>`;
    }).join('');
    const body = overlay('quyOv', '💰 Quỹ nhà thuốc', `
      <div class="qp-top"><div><div class="qp-rk">${I.rankIco} ${H(I.rankName)}</div>
        <div class="qp-sub">${I.next ? `Còn <b>${fmt(I.need)}</b> nữa lên <b>${H(I.next)}</b>` : 'Đã đạt bậc cao nhất'} · tổng đã kiếm ${fmt(st.earned)}</div></div>
        <div class="qp-bal"><small>Số dư</small><b>${fmt(st.bal)}</b></div></div>
      <div class="ql-bar"><i style="width:${I.pct}%"></i></div>
      <ol class="qp-ladder">${ladder}</ol>
      <h4 class="qp-h">🗄️ Mở thêm nhóm thuốc</h4>
      <p class="qp-note">Mỗi nhóm mới đưa thêm thuốc lên tủ và vào danh mục của các nhiệm vụ (nhiệm vụ rộng và khó hơn) và cho thẻ thuốc mới để học.</p>
      <div class="qs-cabs">${shop}</div>
      <div class="qp-foot"><button type="button" class="qs-album">📚 Album thẻ thuốc (${daThuoc()}/${unlockedRecs().length} đã thuộc)</button>
        <small>Mỗi thao tác đúng được thưởng tiền. Làm sai chỉ được nhắc, không bị trừ tiền. Mở nhóm không làm giảm bậc nghề.</small></div>`);
    body.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buy(b.dataset.buy, b)));
    body.querySelector('.qs-album').addEventListener('click', openAlbum);
  }
  function buy(k, btn){
    const list = cabList(k), have = st[CK][k];
    if(have >= list.length) return;
    const price = cabPrice(have + 1); if(st.bal < price) return;
    const nx = list[have];
    st.bal -= price; st[CK][k] = have + 1; save();
    try{ window.TT && window.TT.log && window.TT.log('quy_buy', { cls: k, cab: have + 1, price }); }catch(e){}
    afterChange(); openPanel();
    const body = document.querySelector('#quyOv .qm-body');
    if(body){
      const d = document.createElement('div'); d.className = 'qs-done';
      d.innerHTML = `🎉 Đã mở <b>nhóm ${k === 'rx' ? 'kê đơn' : 'không kê đơn'} thứ ${have + 1}</b>: ${H(nice(nx.topic))}${nx.part} — nhận <b>${nx.items.length} thẻ thuốc mới</b>. <button type="button">📚 Xem thẻ mới</button>`;
      d.querySelector('button').onclick = () => { albumCls = k; openAlbum(); };
      body.prepend(d); body.scrollTop = 0;
    }
  }

  /* ---------- album thẻ thuốc ---------- */
  function unlockedRecs(cls){
    const out = [];
    CLS.forEach(([k]) => { if(!cls || cls === k) cabList(k).slice(0, st[CK][k]).forEach((c, i) => c.items.forEach(r => out.push(Object.assign({ _cab: i + 1, _cls: k }, { r })))); });
    return out;
  }
  let albumCls = 'rx';
  function openAlbum(){
    if(!ready) return;
    const cards = unlockedRecs(albumCls);
    const lockedN = cabList(albumCls).slice(st[CK][albumCls]).reduce((s, c) => s + c.items.length, 0);
    const grid = cards.map(({ r }) => { const k = m1KeyOf(r), ok = !!st.cards[k];
      return `<button type="button" class="qa-card${ok ? ' ok' : ''}" data-k="${H(k)}">${m3Photo(r, 92)}<b>${H(nameOf(r))}</b><small class="qa-hl">${H(r['Hoạt chất, hàm lượng/nồng độ'] || '')}</small><small>${H(nice(groupName(r)))}</small><span class="qa-st">${ok ? '✅ Đã thuộc' : '📖 Chưa học'}</span></button>`; }).join('');
    const learned = cards.filter(({ r }) => st.cards[m1KeyOf(r)]).length;
    const body = overlay('quyAlb', '📚 Album thẻ thuốc', `
      <div class="qa-tabs">${CLS.map(([k, nm]) => `<button type="button" data-c="${k}" class="${k === albumCls ? 'on' : ''}">${nm}</button>`).join('')}</div>
      <p class="qp-note">Đã thuộc <b>${learned}/${cards.length}</b> thẻ. Bấm một thẻ để xem thông tin thuốc, rồi tự kiểm tra phân nhóm — đúng hết được thưởng ${fmt(AMT.card)}.
        ${lockedN ? `Còn ${lockedN} thẻ ở các nhóm chưa mở — mở thêm nhóm để nhận.` : ''}</p>
      <div class="qa-grid">${grid || '<p>Chưa có thẻ nào.</p>'}</div>`);
    body.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { albumCls = b.dataset.c; openAlbum(); }));
    body.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.k)));
  }
  function cardRows(r){
    return [['Tên biệt dược', r['Tên biệt dược']], ['Hoạt chất, hàm lượng', r['Hoạt chất, hàm lượng/nồng độ']], ['Nhóm dược lý', nice(groupName(r))],
      ['Phân loại', !laThuoc(r) ? 'Sản phẩm không phải là thuốc' : drugClass(r) === 'rx' ? 'Thuốc kê đơn' : 'Thuốc không kê đơn'], ['Dạng bào chế', r['Dạng bào chế']], ['Đường dùng', r['Đường dùng']],
      ['Nơi sản xuất', [r['Nơi sản xuất'], r['Nước sản xuất']].filter(Boolean).join(' — ')], ['Số đăng ký', r['Số đăng ký']], ['Điều kiện bảo quản', r['Điều kiện bảo quản']]]
      .filter(x => x[1]).map(([a, b]) => `<tr><th>${H(a)}</th><td>${H(b)}</td></tr>`).join('');
  }
  const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function openCard(k, quiz){
    const r = allRecords.find(x => m1KeyOf(x) === k); if(!r) return;
    const ok = !!st.cards[k];
    const head = `<div class="qc-top">${m3Photo(r, 170)}<div><div class="qc-n">${H(nameOf(r))}</div><div class="qc-s">${ok ? '✅ Đã thuộc' : '📖 Chưa học'}</div></div></div>`;
    if(!quiz){
      const body = overlay('quyAlb', '📚 Thẻ thuốc', `<button type="button" class="qc-back">← Album</button>${head}
        <table class="qc-t">${cardRows(r)}</table>
        <button type="button" class="qs-buy qc-quiz">🧠 Tự kiểm tra phân nhóm${ok ? ' (ôn lại)' : ` — đúng hết được ${fmt(AMT.card)}`}</button>`);
      body.querySelector('.qc-back').addEventListener('click', openAlbum);
      body.querySelector('.qc-quiz').addEventListener('click', () => openCard(k, true));
      return;
    }
    // Câu hỏi: chỉ hỏi PHÂN NHÓM (thầy Lâm 08/12/2026): nhóm dược lý + kê đơn / không kê đơn
    const right = nice(groupName(r));
    const others = shuf([...new Set(allRecords.filter(x => x['Tên hoạt chất'] && !ksdbKind(x)).map(x => nice(groupName(x))))].filter(g => g && g !== right && g !== r['Thẻ'])).slice(0, 3);
    const Q = [
      { q: 'Thuốc này thuộc nhóm dược lý nào?', a: right, o: shuf([right, ...others]) },
      { q: 'Sản phẩm này được xếp vào đâu?', a: m1IsCold(r) ? 'Tủ lạnh 2–8°C' : !laThuoc(r) ? 'Kệ sản phẩm không phải là thuốc' : drugClass(r) === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn', o: ['Tủ thuốc kê đơn', 'Tủ thuốc không kê đơn', 'Kệ sản phẩm không phải là thuốc', 'Tủ lạnh 2–8°C'] },
    ];
    const body = overlay('quyAlb', '🧠 Tự kiểm tra phân nhóm', `${head}
      ${Q.map((x, i) => `<div class="qc-q"><b>Câu ${i + 1}. ${H(x.q)}</b>${x.o.map(o => `<label><input type="radio" name="qq${i}" value="${H(o)}"> ${H(o)}</label>`).join('')}</div>`).join('')}
      <button type="button" class="qs-buy qc-sub">✅ Kiểm tra</button><div class="qc-err"></div>`);
    body.querySelector('.qc-sub').addEventListener('click', () => {
      const err = body.querySelector('.qc-err');
      for(let i = 0; i < Q.length; i++){
        const v = body.querySelector(`input[name=qq${i}]:checked`);
        if(!v){ err.textContent = `⚠️ Chọn đáp án cho câu ${i + 1}.`; return; }
        if(v.value !== Q[i].a){ err.innerHTML = `⚠️ Câu ${i + 1} chưa đúng — xem lại thẻ rồi thử lại. <button type="button" class="qc-rev">Xem lại thẻ</button>`; err.querySelector('.qc-rev').onclick = () => openCard(k); return; }
      }
      const first = !st.cards[k];
      st.cards[k] = 1; save();
      try{ window.TT && window.TT.log && window.TT.log('quy_card', { k, first }); }catch(e){}
      body.innerHTML = `${head.replace('📖 Chưa học', '✅ Đã thuộc')}<div class="qc-done">✅ Chính xác! ${first ? 'Thẻ đã vào mục "đã thuộc".' : 'Bạn vẫn nhớ tốt thẻ này.'}</div>
        <button type="button" class="qs-buy qc-next">📚 Thẻ tiếp theo chưa học</button> <button type="button" class="qc-back">← Album</button>`;
      const nextK = unlockedRecs().map(x => m1KeyOf(x.r)).find(x => !st.cards[x]);
      const nb = body.querySelector('.qc-next');
      if(nextK) nb.addEventListener('click', () => openCard(nextK)); else { nb.disabled = true; nb.textContent = '🎉 Đã thuộc hết thẻ của các nhóm đã mở'; }
      body.querySelector('.qc-back').addEventListener('click', openAlbum);
      if(first) reward(AMT.card, 'Thuộc thẻ thuốc', body.querySelector('.qc-done'), null, null, 'card');
      renderPill();
    });
  }

  /* ---------- nguồn thưởng ---------- */
  // 1) qua bước nhiệm vụ, xong nhiệm vụ (tt-access.js báo qua sự kiện 'tt:state')
  window.addEventListener('tt:state', e => {
    if(!ready) return;
    const { k, old, nw } = e.detail || {};
    let m = (String(k).match(/^mission(\d)$/) || [])[1];
    if(m){
      m = Number(m);
      const from = old && old.step, to = nw && nw.step;
      if(to && from !== to){
        if(!from || from === 'idle' || from === 'done'){ if(to !== 'idle' && to !== 'done' && !(old && old.bo)) st.runs[m] = []; }
        else if(to !== 'idle') reward(AMT.step, 'Hoàn thành một bước', null, `s:${from}>${to}`, m, 'step');
      }
      if(m === 1 && nw && nw.confirmed){   // kiểm tủ: mỗi thuốc kiểm đúng
        const was = (old && old.confirmed) || {};
        Object.keys(nw.confirmed).filter(x => nw.confirmed[x] && !was[x]).forEach(x => reward(AMT.check, 'Kiểm đúng một thuốc', null, 'c:' + x, 1, 'check'));
      }
      return;
    }
    const c = (String(k).match(/^m(\d)count$/) || [])[1];
    if(c && Number(nw) > Number(old || 0)){
      reward(AMT.mission, `Hoàn thành nhiệm vụ ${c}`, null, 'done:' + nw, Number(c), 'mission');
      st.runs[Number(c)] = []; save();
    }
  });
  // 2) thông báo "✅ …" hiện ra trong phần mềm / hộp thoại nhiệm vụ = vừa làm đúng một việc
  const OK_SEL = '.pos-soon';
  const SKIP_RE = /đã xong\. Bấm|đã hoàn thành! Có thể bấm lại|Bấm để luyện tập lại/;
  function scanOk(n){
    if(!ready || n.nodeType !== 1) return;
    const list = n.matches && n.matches(OK_SEL) ? [n] : [...(n.querySelectorAll ? n.querySelectorAll(OK_SEL) : [])];
    list.forEach(el => {
      if(el.closest('#mapGuide,#mapLegend,#mcPanel,.quy-ov') ) return;
      const t = el.textContent.replace(/\s+/g, ' ').trim();
      if(!/^(✅|🎉)/.test(t) || SKIP_RE.test(t)) return;
      const m = curM(); let step = ''; try{ step = (JSON.parse(localStorage.getItem('tu-thuoc-mo-phong:mission' + m)) || {}).step || ''; }catch(e){}
      reward(AMT.ok, 'Làm đúng', el, `ok:${step}:${t.slice(0, 60)}`, m, 'ok');
    });
  }
  new MutationObserver(ms => { for(const x of ms) x.addedNodes.forEach(scanOk); }).observe(document.body, { childList: true, subtree: true });

  window.QUY = {
    get ready(){ return ready; },
    cabs: cls => ready ? st[CK][cls] : 2,
    get xem(){ return xem; }, xemBac, bacNghe: RANKS.map(r => r[2]),
    info, levelHtml, reward: (a, l, at, kind) => reward(a, l, at, null, null, kind || 'bonus'),
    fmt, overlay,
    get code(){ return code; },
    cardsLeft: () => (ready ? unlockedRecs().filter(x => !st.cards[m1KeyOf(x.r)]).length : 0),   // thẻ chưa thuộc ở các tủ đang mở
    caGet: () => (ready ? st.ca || null : null),        // "Việc của ca" (ca.js) lưu chung với quỹ → đổi máy không mất
    caSet: v => { if(ready){ st.ca = v; save(); } },
    open: openPanel, album: openAlbum,
  };
})();
