/* Nhà thuốc thực hành — NHIỆM VỤ 4 và NHIỆM VỤ 5 (07/12/2026).
   Căn cứ: Giáo trình "Kỹ năng thực hành tại cơ sở bán lẻ thuốc" (bản 30.10.25) — Bài 3 "Kiểm kê và kiểm soát chất lượng
   định kỳ" (bảng 3.1, bảng kiểm 4) và Bài 4 "Xử lý thuốc bị khiếu nại/thu hồi" (quy trình 2.1.1, bảng 4.1, bảng kiểm 5,
   tình huống 1); mẫu sổ ở phụ lục 2 (mẫu 2, 3, 4); thang điểm 4 và 5 (file Thang điểm KNNT tại CSBL thuốc, 4.9.25).
   Nạp SAU app.js (dùng chung các hàm, hằng của app.js). Số lô, hạn dùng, tồn kho, công văn, khách hàng là SỐ LIỆU LUYỆN TẬP. */
(function(){
  const LS4 = 'tu-thuoc-mo-phong:mission4', LS5 = 'tu-thuoc-mo-phong:mission5';
  const CNT = n => 'tu-thuoc-mo-phong:m' + n + 'count';
  const NEAR_MONTHS = 6;   // quy ước của bài luyện tập: còn dưới 6 tháng = cận hạn (giáo trình không nêu số tháng)
  const get = k => { try{ const v = JSON.parse(localStorage.getItem(k)); if(v && v.step){ [...(v.items || []), v.it].forEach(it => ttFixCab(it)); return v; } }catch(e){} return { step:'idle' }; };
  const after = () => { try{ applyM1Highlight(); }catch(e){} try{ window.refreshMissionsList?.(); }catch(e){} try{ window.renderMissionChecklist?.(); }catch(e){} };
  const save4 = x => { localStorage.setItem(LS4, JSON.stringify(x)); after(); };
  const save5 = x => { localStorage.setItem(LS5, JSON.stringify(x)); after(); dispatchEvent(new Event('tt-bang')); };
  const count = n => { try{ return Number(localStorage.getItem(CNT(n))) || 0; }catch(e){ return 0; } };
  const bumpCount = n => { try{ localStorage.setItem(CNT(n), String(count(n) + 1)); }catch(e){} };
  const active = x => x.step !== 'idle' && x.step !== 'done';
  const norm = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const pad = n => String(n).padStart(2, '0');
  const fmtD = d => { d = new Date(d); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const addM = (m, base) => { const d = base ? new Date(base) : new Date(); d.setMonth(d.getMonth() + m); return d.getTime(); };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const recOf = it => m1RecOf(it.key) || {};
  const bigUnit = it => { const p = m1PackInfo(it); return p.big || (/^hộp/i.test(p.spec) ? 'hộp' : p.unit); };
  // ảnh sản phẩm: lấy theo bản ghi danh mục (khớp tên biệt dược), xem drugImgUrl trong app.js
  const photo = (it, w) => m3Photo(m1RecOf(it.key) || it.name, w);   // ảnh khớp tên biệt dược, không có thì ảnh minh hoạ
  const ok = (body, html) => { body.innerHTML = `<div class="pos-soon" style="color:#1f7a3d">${html}</div>`; };
  const errOf = el => el.querySelector('.pos-err');
  const tuTim = n => hintsHidden(n);   // bậc 2, 3: gợi ý đã ẩn, người học tự xác định chỗ và việc cần làm
  function modal(n, title, html){
    const body = m2Modal(title, html);
    const sub = document.querySelector('#m2Overlay .sub');
    if(sub) sub.textContent = n === 4 ? 'Nhiệm vụ 4 · Kiểm kê và kiểm soát chất lượng định kỳ' : 'Nhiệm vụ 5 · Xử lý thuốc bị thu hồi';
    return body;
  }
  // Bốc thuốc theo mức độ chung (như nhiệm vụ 1–3), bỏ thuốc kiểm soát đặc biệt (cất ở tủ riêng có khoá).
  function pool(cls){
    let p = m1ClassPool(cls, quyCabs(cls)).filter(r => !ksdbKind(r) && !m1IsCold(r));   // thuốc bảo quản lạnh ở tủ lạnh, không thuộc tủ đang kiểm
    if(p.length < 4) p = allRecords.filter(r => r['Tên hoạt chất'] && drugClass(r) === cls && !ksdbKind(r) && !m1IsCold(r) && laThuoc(r));
    return shuffle(p);
  }
  const itemOf = r => { const it = { key: m1KeyOf(r), name: r['Tên hoạt chất'], cabinet: drugClass(r) }; it.unit = bigUnit(it); return it; };

  /* =============================== NHIỆM VỤ 4 =============================== */
  // 08/12/2026 (thầy Lâm): mẫu sổ có cột Nơi sản xuất
  const M4_COLS = ['Ngày kiểm soát','Tên thuốc, hàm lượng, nồng độ','Dạng bào chế','Quy cách đóng gói','Nơi sản xuất','Số lô','Hạn dùng','Đơn vị tính','Số lượng','Chất lượng thuốc cảm quan (đạt/không đạt)','Ghi chú'];
  const M4_FAKE = ['Đơn giá','Số hoá đơn/chứng từ','Cơ sở cung cấp','Số đăng ký','Họ tên khách hàng'];
  const M4_GROUPS = [['rx','Thuốc kê đơn'],['otc','Thuốc không kê đơn'],['special','Thuốc kiểm soát đặc biệt'],['tpcn','Thực phẩm chức năng'],['mp','Mỹ phẩm'],['dc','Dụng cụ y tế']];
  const M4_GOOD = 'Hộp nguyên vẹn, nhãn rõ; vỉ kín, thuốc khô, đồng màu';
  const M4_BAD = ['Vỉ có đốm mốc, viên ẩm và dính vào nhau','Viên thuốc đổi màu, loang vết ố vàng','Vỉ bị rách, viên vỡ vụn','Hộp bị ướt, nhãn bong, chữ nhoè không đọc được'];
  /* 08/12/2026 (thầy Lâm): cảm quan, số lô, hạn dùng KHÔNG ghi sẵn bằng chữ — sinh viên tự đọc trên HÌNH mặt hộp và tự quan sát
     HÌNH thuốc bên trong (vẽ theo dạng bào chế), rồi mới nhận định. Mô tả chữ (cq) chỉ còn dùng nội bộ. */
  const M4_DEF = {
    mold:   { t:'Vỉ có đốm mốc, viên ẩm và dính vào nhau', k:['blister'] },
    color:  { t:'Thuốc đổi màu, loang vết ố vàng', k:['blister','amp'] },
    torn:   { t:'Vỉ/gói bị rách, thuốc vỡ vụn, rơi vãi', k:['blister','sachet'] },
    crack:  { t:'Ống thuốc bị nứt, dịch rỉ ra ngoài', k:['amp'] },
    turbid: { t:'Dung dịch vẩn đục, có cặn lắng', k:['amp','bottle'] },
    leak:   { t:'Chai/tuýp rò rỉ, thuốc chảy ra vỏ', k:['bottle','tube'] },
    clump:  { t:'Bột/cốm trong gói ẩm, vón cục', k:['sachet'] },
    wet:    { t:'Hộp bị ướt, nhãn bong, chữ nhoè', k:['blister','amp','bottle','tube','sachet'] },
  };
  const formKind = it => {
    const f = norm((it.form || '') + ' ' + it.name);
    if(/\btiem\b|\bong\b/.test(f)) return 'amp';
    if(/\bgel\b|\bkem\b|\bmo\b|\bcream\b|thuoc boi/.test(f)) return 'tube';
    if(/\bgoi\b|\bcom\b|\bbot\b/.test(f)) return 'sachet';
    if(/\bnho\b|\bxit\b|si ro|siro|dung dich|hon dich|nhu dich|\bsol\b|spray/.test(f)) return 'bottle';
    return 'blister';
  };
  const pickDef = it => { const kd = formKind(it), ks = Object.keys(M4_DEF).filter(k => M4_DEF[k].k.includes(kd)); return ks[rnd(0, ks.length - 1)]; };
  // lượt cũ (trước 08/12) chỉ có câu mô tả → suy ra loại lỗi; loại không hợp dạng thuốc thì coi là hộp ướt
  const defOf = it => { if(!it.bad) return null; if(it.dk) return it.dk; const i = M4_BAD.indexOf(it.cq); const k = ['mold','color','torn','wet'][i] || 'wet'; return M4_DEF[k].k.includes(formKind(it)) ? k : 'wet'; };
  // số giả ngẫu nhiên CỐ ĐỊNH theo sản phẩm (mở lại tủ không đổi hình)
  const seeded = str => { let h = 2166136261; for(const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  function insideSvg(it){
    const kd = formKind(it), dk = defOf(it), R = seeded(it.key + it.lot), f = n => n.toFixed(1);
    const spots = (n, x0, y0, w, h, col, r0, r1) => Array.from({ length: n }, () => `<circle cx="${f(x0 + R() * w)}" cy="${f(y0 + R() * h)}" r="${f(r0 + R() * (r1 - r0))}" fill="${col}"/>`).join('');
    let g = '';
    if(kd === 'blister'){
      const cap = /\bnang\b/.test(norm(it.form));
      const tab = dk === 'color' ? '#efd27c' : '#fbfaf4', torn = dk === 'torn';
      g += `<rect x="8" y="10" width="204" height="110" rx="10" fill="#d8dde3" stroke="#98a2ad" stroke-width="2"/>`;
      g += `<path d="M8 22 H212" stroke="#c3c9d0" stroke-width="1"/>`;
      for(let r = 0; r < 2; r++) for(let c = 0; c < 5; c++){
        const cx = 34 + c * 38, cy = 45 + r * 45;
        if(torn && r === 0 && c >= 3){   // 2 viên vỡ
          g += `<path d="M${cx - 13} ${cy} A13 13 0 0 1 ${cx + 2} ${cy - 12} L${cx - 2} ${cy + 1} Z" fill="${tab}" stroke="#bdb8a8"/><path d="M${cx + 4} ${cy + 3} L${cx + 13} ${cy + 1} A13 13 0 0 1 ${cx + 2} ${cy + 12} Z" fill="${tab}" stroke="#bdb8a8"/>`;
          g += spots(6, cx - 12, cy - 10, 24, 22, '#f2efe4', 1, 2.4);
          continue;
        }
        g += cap ? `<rect x="${cx - 17}" y="${cy - 9}" width="34" height="18" rx="9" fill="${dk === 'color' ? '#e7c66a' : '#f0f0ea'}" stroke="#b9b6aa"/><rect x="${cx}" y="${cy - 9}" width="17" height="18" rx="9" fill="${dk === 'color' ? '#c99a3a' : '#5b8fd6'}"/>`
                 : `<circle cx="${cx}" cy="${cy}" r="13" fill="${tab}" stroke="#bdb8a8" stroke-width="1.5"/><path d="M${cx - 8} ${cy} H${cx + 8}" stroke="#d9d5c8"/>`;
      }
      if(dk === 'color') g += spots(9, 20, 30, 180, 75, 'rgba(165,110,30,.45)', 3, 7);
      if(dk === 'mold'){ g += `<ellipse cx="72" cy="90" rx="32" ry="15" fill="#e3e0d2" stroke="#a9a591"/>` + spots(16, 15, 25, 190, 90, 'rgba(70,95,45,.75)', 1.5, 5) + spots(8, 40, 75, 70, 30, 'rgba(40,60,30,.8)', 1, 3); }
      if(torn) g += `<path d="M150 10 L212 10 L212 62 L196 52 L203 40 L184 33 L190 20 L166 24 Z" fill="#fffdf6" stroke="#98a2ad" stroke-width="1.5"/>`;
    } else if(kd === 'amp'){
      for(let i = 0; i < 4; i++){
        const x = 30 + i * 48, liq = dk === 'color' ? '#f0cf5f' : dk === 'turbid' ? '#e6e3da' : '#dff1fb';
        g += `<path d="M${x - 12} 120 V62 Q${x - 12} 52 ${x - 4} 46 V36 Q${x - 8} 28 ${x - 4} 18 Q${x} 10 ${x + 4} 18 Q${x + 8} 28 ${x + 4} 36 V46 Q${x + 12} 52 ${x + 12} 62 V120 Z" fill="#f7fbfd" stroke="#8fa7b5" stroke-width="1.5"/>`;
        g += `<path d="M${x - 11} 119 V72 H${x + 11} V119 Z" fill="${liq}"/>`;
        if(dk === 'turbid') g += spots(10, x - 10, 74, 20, 40, 'rgba(120,110,90,.55)', .8, 1.8) + `<rect x="${x - 11}" y="112" width="22" height="7" fill="#c9c2ad"/>`;
        if(dk === 'crack' && i === 1) g += `<path d="M${x - 11} 70 L${x - 3} 78 L${x - 8} 86 L${x + 2} 95 L${x - 2} 104 L${x + 6} 112" stroke="#40505a" stroke-width="1.6" fill="none"/><path d="M${x + 12} 100 q6 8 0 14 q-6 -6 0 -14" fill="#bfe3f5"/><ellipse cx="${x + 14}" cy="124" rx="12" ry="3" fill="#cde9f7"/>`;
      }
    } else if(kd === 'bottle'){
      const liq = dk === 'turbid' ? '#e9e5d8' : '#e4f3fb';
      g += `<rect x="92" y="8" width="36" height="18" rx="3" fill="#2f6fb3"/><rect x="98" y="24" width="24" height="12" fill="#e9eef2" stroke="#90a0ab"/>`;
      g += `<path d="M70 46 Q70 36 98 36 H122 Q150 36 150 46 V118 Q150 124 144 124 H76 Q70 124 70 118 Z" fill="${liq}" stroke="#8fa7b5" stroke-width="2"/>`;
      g += `<rect x="74" y="60" width="72" height="40" rx="3" fill="#fff" stroke="#c9d3da"/><rect x="80" y="68" width="60" height="6" fill="#2f6fb3"/><rect x="80" y="80" width="44" height="4" fill="#b8c4cc"/><rect x="80" y="88" width="52" height="4" fill="#b8c4cc"/>`;
      if(dk === 'turbid') g += spots(22, 74, 46, 72, 70, 'rgba(120,110,90,.5)', .8, 2) + `<path d="M72 112 H148 V118 Q148 122 144 122 H76 Q72 122 72 118 Z" fill="#cfc6ad"/>`;
      if(dk === 'leak') g += `<path d="M100 36 q-2 14 -1 30 q1 8 -2 16 q-2 10 0 30" stroke="rgba(170,140,60,.55)" stroke-width="5" fill="none"/><path d="M120 36 q3 20 0 44" stroke="rgba(170,140,60,.45)" stroke-width="4" fill="none"/><ellipse cx="108" cy="126" rx="44" ry="4" fill="rgba(170,140,60,.45)"/>`;
    } else if(kd === 'tube'){
      g += `<path d="M20 50 L170 40 L170 90 L20 80 Z" fill="#f4f7fa" stroke="#90a0ab" stroke-width="2"/><rect x="170" y="52" width="10" height="26" fill="#d9dee3" stroke="#90a0ab"/><rect x="180" y="48" width="26" height="34" rx="4" fill="#2f6fb3"/>`;
      g += `<path d="M14 48 L24 52 L24 78 L14 82 Z" fill="#cfd5db" stroke="#90a0ab"/><rect x="50" y="54" width="90" height="10" fill="#2f6fb3"/><rect x="50" y="70" width="70" height="5" fill="#b8c4cc"/>`;
      if(dk === 'leak') g += `<path d="M96 82 q10 8 4 18 q-8 10 6 18 q-22 4 -26 -10 q-2 -14 16 -26" fill="#f6f2e6" stroke="#cfc6ad"/><circle cx="98" cy="82" r="3" fill="#7a6a4a"/>`;
    } else {   // sachet
      for(let i = 0; i < 3; i++){
        const x = 14 + i * 68;
        g += `<rect x="${x}" y="14" width="58" height="96" rx="4" fill="#f4f7fa" stroke="#90a0ab" stroke-width="1.5"/><path d="M${x} 22 H${x + 58} M${x} 102 H${x + 58}" stroke="#c3cbd2" stroke-dasharray="3 2"/><rect x="${x + 8}" y="40" width="42" height="8" fill="#2f6fb3"/><rect x="${x + 8}" y="54" width="30" height="4" fill="#b8c4cc"/>`;
        if(dk === 'clump' && i === 1) g += `<path d="M${x + 6} 64 q20 -6 46 0 v34 h-46 z" fill="#efe6c8" stroke="#c9b98a"/>` + spots(7, x + 10, 68, 36, 26, '#cdb978', 3, 6);
        if(dk === 'torn' && i === 2) g += `<path d="M${x + 30} 14 L${x + 58} 14 L${x + 58} 40 L${x + 50} 32 L${x + 54} 24 L${x + 42} 22 Z" fill="#fffdf6" stroke="#90a0ab"/>` + spots(14, x + 34, 112, 34, 14, '#eae4d0', 1, 2.2);
      }
    }
    return `<svg viewBox="0 0 220 130" class="m45-in" role="img" aria-label="Thuốc bên trong hộp">${g}</svg>`;
  }
  // mặt hộp in số lô, ngày sản xuất, hạn dùng (kiểu in phun lên hộp); mỗi thuốc một kiểu ghi nhãn
  function flapHtml(it){
    const R = seeded(it.key + 'flap'), v = [['Số lô SX','NSX','HD'],['Lot','Mfg','Exp'],['SLSX','NSX','HSD']][Math.floor(R() * 3)];
    // Tuổi thọ 24 hoặc 36 tháng; hạn dùng còn xa thì chỉ 36 mới hợp lý, nếu không ngày sản xuất rơi vào tương lai
    // (sinh viên báo 23/12/2026). Hộp đã nằm trên kệ nên phải sản xuất trước ngày kiểm kê ít nhất 3 tháng.
    let mfg = addM(-(R() < .5 ? 24 : 36), it.exp);
    if(mfg > addM(-3, get4().day)) mfg = addM(-36, it.exp);
    return `<div class="m45-flap${defOf(it) === 'wet' ? ' wet' : ''}"><div>${v[0]}: ${it.lot}</div><div>${v[1]}: ${fmtD(mfg)}</div><div>${v[2]}: ${fmtD(it.exp)}</div></div>`;
  }
  function obsHtml(it){
    const wet = defOf(it) === 'wet';
    return `<div class="m45-obs" title="Bấm để phóng to">
      <figure><div class="m45-boxph${wet ? ' wet' : ''}">${photo(it, 150)}</div><figcaption>📦 Hộp thuốc</figcaption></figure>
      <figure>${flapHtml(it)}<figcaption>🏷️ Mặt hộp in số lô, hạn dùng</figcaption></figure>
      <figure>${insideSvg(it)}<figcaption>💊 Mở hộp: thuốc bên trong</figcaption></figure></div>`;
  }
  function zoomObs(el){
    let ov = document.getElementById('m2ZoomOverlay');
    if(!ov){ ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'm2ZoomOverlay'; document.body.appendChild(ov); ov.addEventListener('click', () => { ov.style.display = 'none'; }); }
    ov.innerHTML = ''; const c = el.cloneNode(true); c.classList.add('m45-zoom'); ov.appendChild(c); ov.style.display = 'flex';
  }
  const M4_REASONS = [['draft','Hoá đơn bán lẻ còn lưu nháp, chưa trừ tồn trên phần mềm'],['import','Phiếu nhập hàng chưa được ghi vào phần mềm'],['wrongcode','Bán nhầm mã sang thuốc khác trên phần mềm'],['lost','Chưa rõ nguyên nhân, đang tìm hiểu']];
  const M4_MEASURE = {
    near:['Dán nhãn cận hạn, ưu tiên bán trước (FEFO), báo dược sĩ phụ trách theo dõi','Chuyển ngay vào khu hàng chờ xử lý để huỷ','Để nguyên, không cần xử lý'],
    exp:['Ngừng bán, chuyển vào khu vực "hàng chờ xử lý", xử lý theo quy định','Dán nhãn, ưu tiên bán trước','Để nguyên trên tủ'],
    bad:['Ngừng bán, chuyển vào khu vực "hàng chờ xử lý", xử lý theo quy định','Lau sạch bao bì rồi bán tiếp','Để nguyên trên tủ'],
    diff:['Đối chiếu phần mềm, ghi rõ nguyên nhân vào báo cáo, điều chỉnh tồn sau khi dược sĩ phụ trách duyệt','Sửa số trên phần mềm cho khớp, không cần ghi nguyên nhân','Bỏ qua vì chênh lệch ít'],
  };
  const NONE = 'Không có (số lượng 0)';
  const get4 = () => get(LS4);
  function m4Unlocked(){ return ttAllOpen() || (m3Count() >= 1 && ttMissionOpen(4)); }
  function m4LockText(){ return m3Count() < 1 ? 'hoàn thành tối thiểu 1 lần Nhiệm vụ 3 để mở khoá' : 'chờ giảng viên mở khoá cho lớp'; }
  function startM4(){
    const rx = pool('rx').slice(0, 3), otc = pool('otc').slice(0, 3);
    const items = [...rx, ...otc].map(r => {
      const it = itemOf(r);
      it.form = r['Dạng bào chế'] || ''; it.pharm = (r['Nhóm dược lý'] || '').trim() || r['Tên Bài'] || '';
      it.tonPM = rnd(3, 8); it.tonThuc = it.tonPM;
      it.lot = 'LO' + rnd(10000, 99999); it.exp = addM(rnd(12, 30)); it.expKind = 'ok'; it.cq = M4_GOOD; it.bad = false;
      return it;
    });
    // mỗi lượt: các bất thường rơi vào các thuốc khác nhau, mỗi loại xuất hiện với xác suất 80% (có lượt không có loại đó)
    const idx = shuffle(items.map((_, i) => i));
    let kinds = ['diff','near','exp','bad'].filter(() => Math.random() < .8);
    if(kinds.length < 2) kinds = ['diff','exp'];
    kinds.forEach((k, j) => {
      const it = items[idx[j]];
      if(k === 'diff'){ const d = rnd(1, 2) * (Math.random() < .6 ? -1 : 1); it.tonThuc = Math.max(1, it.tonPM + d); if(it.tonThuc === it.tonPM) it.tonThuc = it.tonPM + 1; it.reason = it.tonThuc < it.tonPM ? 'draft' : 'import'; }
      if(k === 'near'){ it.exp = addM(rnd(2, 5)); it.expKind = 'near'; }
      if(k === 'exp'){ it.exp = addM(-rnd(1, 4)); it.expKind = 'exp'; }
      if(k === 'bad'){ it.dk = pickDef(it); it.cq = M4_DEF[it.dk].t; it.bad = true; }
    });
    save4({ step:'book', items, seen:{}, rec:{}, day: Date.now() });
  }
  function m4Hint(){
    const x = get4();
    if(!m4Unlocked()) return '🔒 Nhiệm vụ 4: ' + m4LockText() + '.';
    return x.step === 'book' ? '🧮 Nhiệm vụ 4: đến Quầy thu ngân, mở máy tính → tab Kiểm kê để lập sổ kiểm kê và kiểm soát chất lượng định kỳ.'
      : x.step === 'group' ? '🗂️ Nhiệm vụ 4: tab Kiểm kê — phân nhóm các sản phẩm cần kiểm kê.'
      : x.step === 'count' ? `🔍 Nhiệm vụ 4: đến ${['rx','otc'].filter(m => !x.seen[m]).map(m => m === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn').join(' và ')} để đếm số lượng, kiểm tra hạn dùng và cảm quan.`
      : x.step === 'report' ? '📝 Nhiệm vụ 4: quay lại máy tính → tab Kiểm kê, lập báo cáo sau kiểm kê.'
      : x.step === 'dispose' ? '⚠️ Nhiệm vụ 4: đến Khu vực hàng chờ xử lý để đưa sản phẩm hết hạn, không đạt cảm quan vào.'
      : '✅ Nhiệm vụ 4 đã xong. Bấm để luyện tập lại.';
  }
  function expKindOf(it, day){ return it.exp < day ? 'exp' : it.exp < addM(NEAR_MONTHS, day) ? 'near' : 'ok'; }
  // Bước 1–2–5 ở phần mềm (tab Kiểm kê)
  function renderKiemKe(){
    const x = get4();
    if(!m4Unlocked()){ posPanel.innerHTML = `<div class="pos-soon">🔒 Nhiệm vụ 4: ${m4LockText()}.</div>`; return; }
    if(!active(x)){ posPanel.innerHTML = '<div class="pos-soon">🧮 Tab này dùng ở Nhiệm vụ 4. Bấm thẻ Nhiệm vụ 4 ở cột trái để bắt đầu một đợt kiểm kê.</div>'; return; }
    const day = fmtD(x.day);
    if(x.step === 'book'){
      const cols = shuffle([...M4_COLS, ...M4_FAKE]);
      posPanel.innerHTML = `
        <div class="pos-task">📝 <b>Bước 1: Lập sổ kiểm kê và kiểm soát chất lượng định kỳ</b> (ngày ${day}).<br>
          <small>Chọn đúng các cột cần thiết của mẫu sổ kiểm kê.</small></div>
        <div style="columns:2;max-width:620px">${cols.map(c => `<label style="display:block;margin-bottom:5px;break-inside:avoid"><input type="checkbox" data-col="${esc(c)}"> ${esc(c)}</label>`).join('')}</div>
        <button type="button" class="pos-btn" id="m4BookOk">✅ Lập sổ</button><div class="pos-err"></div>`;
      document.getElementById('m4BookOk').addEventListener('click', () => {
        const pick = [...posPanel.querySelectorAll('[data-col]:checked')].map(c => c.dataset.col);
        const miss = M4_COLS.filter(c => !pick.includes(c)), extra = pick.filter(c => !M4_COLS.includes(c));
        if(extra.length){ errOf(posPanel).textContent = `⚠️ Cột "${extra[0]}" không thuộc mẫu sổ kiểm kê — đó là cột của sổ khác (kiểm nhập, bán hàng…).`; return; }
        if(miss.length){ errOf(posPanel).textContent = `⚠️ Sổ còn thiếu ${miss.length} cột — xem lại mẫu sổ kiểm kê và kiểm soát chất lượng định kỳ (phụ lục 2).`; return; }
        x.step = 'group'; save4(x); renderKiemKe();
      });
      return;
    }
    if(x.step === 'group'){
      const ph = [...new Set([...x.items.map(it => it.pharm), ...shuffle([...new Set(allRecords.map(r => (r['Nhóm dược lý'] || '').trim()).filter(Boolean))]).slice(0, 4)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'vi'));
      posPanel.innerHTML = `
        <div class="pos-task">🗂️ <b>Bước 2: Phân nhóm sản phẩm cần kiểm kê.</b><br>
          <small><span class="goi-y">Chia theo ngành hàng (kê đơn, không kê đơn, kiểm soát đặc biệt, thực phẩm chức năng, mỹ phẩm, dụng cụ y tế); thuốc kê đơn và không kê đơn chia tiếp theo tác dụng dược lý.<br></span>
          🔎 Bấm <b>Xem bao bì</b> dưới tên từng sản phẩm để đọc nhãn<span class="goi-y">: <b>số đăng ký</b>, dòng "Thuốc bán theo đơn", hoạt chất… rồi mới phân nhóm</span>.</small></div>
        <table class="pos-table"><thead><tr><th>Sản phẩm</th><th>Ngành hàng / nhóm quản lý</th><th>Nhóm tác dụng dược lý</th></tr></thead><tbody>
          ${x.items.map((it, i) => `<tr data-i="${i}"><td><div style="display:flex;gap:10px;align-items:flex-start">${photo(it, 56)}<div style="flex:1;min-width:0">${dn(it)}
              <details class="m2-faces m4-pkg"><summary>🔎 Xem bao bì (số đăng ký, nhãn…)</summary>${pkgViewer(it)}</details></div></div></td>
            <td><select data-g style="max-width:200px"><option value="">— chọn —</option>${M4_GROUPS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></td>
            <td><select data-p style="max-width:280px"><option value="">— chọn —</option>${ph.map(p => `<option>${esc(p)}</option>`).join('')}</select></td></tr>`).join('')}
        </tbody></table>
        <button type="button" class="pos-btn" id="m4GrOk">✅ Xác nhận phân nhóm</button><div class="pos-err"></div>`;
      document.getElementById('m4GrOk').addEventListener('click', () => {
        const err = errOf(posPanel);
        for(const tr of posPanel.querySelectorAll('tbody tr[data-i]')){
          const it = x.items[Number(tr.dataset.i)], g = tr.querySelector('[data-g]').value, p = tr.querySelector('[data-p]').value;
          if(!g || !p){ err.textContent = '⚠️ Chọn đủ ngành hàng và nhóm tác dụng dược lý cho tất cả sản phẩm.'; return; }
          if(g !== it.cabinet){ err.textContent = `⚠️ "${it.name}" chưa đúng ngành hàng — xem lại thuốc này bán theo đơn hay không.`; return; }
          if(p !== it.pharm){ err.textContent = `⚠️ "${it.name}" chưa đúng nhóm tác dụng dược lý — đối chiếu hoạt chất của thuốc.`; return; }
        }
        x.step = 'count'; save4(x); closePOS();
        pmZoneLabel.textContent = m4Hint();
      });
      return;
    }
    if(x.step === 'count'){
      posPanel.innerHTML = `<div class="pos-soon">${tuTim(4) ? `🔍 Đã kiểm kê ${x.items.filter(it => x.rec[it.key]).length}/${x.items.length} sản phẩm.` : `🔍 Còn ${['rx','otc'].filter(m => !x.seen[m]).length} tủ chưa kiểm kê.`}<span class="goi-y"> Đến tủ thuốc trên sơ đồ để đếm số lượng, đọc nhãn (số lô, hạn dùng) và kiểm tra cảm quan.</span></div>${ledger(x, false)}`;
      return;
    }
    if(x.step === 'report') return renderReport(x);
    posPanel.innerHTML = `<div class="pos-soon">⚠️ Đã lập báo cáo.<span class="goi-y"> Đến <b>Khu vực hàng chờ xử lý</b> để đưa sản phẩm hết hạn, không đạt cảm quan vào khu này.</span></div>`;
  }
  // Sổ kiểm kê (phụ lục 2, mẫu 2) — các dòng đã ghi sau khi kiểm tủ
  const makerOf = it => { const r = m1RecOf(it.key) || {}; return [r['Nơi sản xuất'], r['Nước sản xuất']].filter(Boolean).join(' – ') || '—'; };
  function ledger(x, withPM){
    const rows = x.items.filter(it => x.rec[it.key]);
    if(!rows.length) return '';
    return `<div class="ledger-title">SỔ KIỂM KÊ VÀ KIỂM SOÁT CHẤT LƯỢNG ĐỊNH KỲ</div>
      <div style="overflow-x:auto"><table class="pos-table" style="font-size:.74rem;min-width:940px"><thead><tr>${M4_COLS.map(c => `<th>${c}</th>`).join('')}${withPM ? '<th>Tồn trên phần mềm</th>' : ''}</tr></thead><tbody>
      ${rows.map(it => { const r = x.rec[it.key]; return `<tr><td>${fmtD(x.day)}</td><td>${dn(it)}</td><td>${esc(it.form)}</td><td>${esc(m1PackInfo(it).spec)}</td><td>${esc(makerOf(it))}</td><td>${it.lot}</td><td>${fmtD(it.exp)}</td><td>${it.unit}</td><td><b>${r.qty}</b></td>
        <td>${r.cq === 'bad' ? '<b style="color:#c0392b">Không đạt</b>' : 'Đạt'}</td><td>${r.exp === 'exp' ? 'Hết hạn' : r.exp === 'near' ? 'Cận hạn' : ''}</td>${withPM ? `<td>${it.tonPM}</td>` : ''}</tr>`; }).join('')}
      </tbody></table></div>`;
  }
  // Bước 3–4 ở tủ: đếm hộp, đọc nhãn, quan sát cảm quan
  function openShelf(mode, key){   // key: chỉ kiểm một thuốc người học vừa bấm trong tủ (khi gợi ý đã ẩn)
    const x = get4();
    const ca = x.items.filter(it => it.cabinet === mode), list = key ? ca.filter(it => it.key === key) : ca.filter(it => !x.rec[it.key]).concat(ca.every(it => x.rec[it.key]) ? ca : []);
    const name = mode === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn';
    if(!list.length){ pmZoneLabel.textContent = `${name}: không có sản phẩm trong đợt kiểm kê này.`; x.seen[mode] = true; save4(x); return; }
    if(x.seen[mode]){ pmZoneLabel.textContent = `✅ Đã kiểm kê xong ${name.toLowerCase()}.`; return; }
    const box = () => `<span class="m45-box"></span>`;
    const body = modal(4, `🔍 Bước 3–4 — Kiểm kê ${name.toLowerCase()} (ngày ${fmtD(x.day)})`, `
      <p class="pos-note">Với từng sản phẩm: <b>đếm số hộp thực tế</b> trên kệ, <b>đọc số lô, hạn dùng in trên mặt hộp</b><span class="goi-y"> (chú ý: hạn dùng khác ngày sản xuất)</span> và <b>tự quan sát hộp, thuốc bên trong</b> để đánh giá cảm quan. Bấm vào hình để phóng to. Cận hạn trong bài luyện tập: còn dưới ${NEAR_MONTHS} tháng tính từ ngày kiểm kê.</p>
      ${list.map((it, i) => `<div class="m2-tile" data-i="${i}" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">
        <div style="flex:1 1 520px;min-width:0"><b>${dn(it)}</b>
          <div style="margin:6px 0">🗄️ Trên kệ: ${Array.from({ length: it.tonThuc }, () => box()).join('')}</div>
          ${obsHtml(it)}</div>
        <div style="flex:1 1 220px">
          <label style="display:block;margin-bottom:6px">Số lượng thực tế (${it.unit}): <input type="number" min="0" data-q style="width:64px;padding:3px;border:1px solid #caa25a;border-radius:6px"></label>
          <label style="display:block;margin-bottom:6px">Hạn dùng: <select data-e><option value="">— chọn —</option><option value="ok">Còn hạn dùng</option><option value="near">Cận hạn (còn dưới ${NEAR_MONTHS} tháng)</option><option value="exp">Hết hạn</option></select></label>
          <label style="display:block">Cảm quan: <select data-c><option value="">— chọn —</option><option value="ok">Đạt</option><option value="bad">Không đạt</option></select></label></div></div>`).join('')}
      <button type="button" class="pos-btn" id="m4ShOk">📝 Ghi sổ kiểm kê</button><div class="pos-err"></div>`);
    body.querySelectorAll('.m45-obs').forEach(o => o.addEventListener('click', () => zoomObs(o)));
    body.querySelector('#m4ShOk').addEventListener('click', () => {
      const err = errOf(body), rec = {};
      for(const t of body.querySelectorAll('.m2-tile')){
        const it = list[Number(t.dataset.i)], q = t.querySelector('[data-q]').value, e = t.querySelector('[data-e]').value, c = t.querySelector('[data-c]').value;
        if(q === '' || !e || !c){ err.textContent = '⚠️ Điền đủ số lượng, hạn dùng, cảm quan cho tất cả sản phẩm.'; return; }
        if(Number(q) !== it.tonThuc){ err.textContent = `⚠️ Số lượng của "${it.name}" chưa đúng — đếm lại số ${it.unit} trên kệ.`; return; }
        if(e !== expKindOf(it, x.day)){ err.textContent = `⚠️ Hạn dùng của "${it.name}" đánh giá chưa đúng — so HSD trên nhãn với ngày kiểm kê ${fmtD(x.day)}.`; return; }
        if((c === 'bad') !== it.bad){ err.textContent = `⚠️ Cảm quan của "${it.name}" đánh giá chưa đúng — quan sát lại hình hộp và thuốc bên trong (bấm hình để phóng to).`; return; }
        rec[it.key] = { qty: Number(q), exp: e, cq: c };
      }
      Object.assign(x.rec, rec); x.seen[mode] = ca.every(it => x.rec[it.key]);
      const left = ['rx','otc'].filter(m => !x.seen[m] && x.items.some(it => it.cabinet === m));
      if(key && left.length){ save4(x); ok(body, `✅ Đã ghi sổ ${esc(list[0].name)}: ${x.items.filter(it => x.rec[it.key]).length}/${x.items.length} sản phẩm.`); renderM1Checklist(); }
      else if(!left.length){ x.step = 'report'; save4(x); renderM1Checklist(); ok(body, '✅ Đã kiểm kê xong cả hai tủ và ghi sổ.<span class="goi-y"><br>Tiếp theo (bước 5): quay lại máy tính → tab Kiểm kê để lập báo cáo.</span>'); pmZoneLabel.textContent = m4Hint(); }
      else { save4(x); ok(body, `✅ Đã ghi sổ ${name.toLowerCase()}.<span class="goi-y"><br>Tiếp theo: sang ${left[0] === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn'} để kiểm kê.</span>`); pmZoneLabel.textContent = m4Hint(); }
    });
  }
  // Bước 5: báo cáo (phụ lục 2, mẫu 3) + tìm nguyên nhân chênh lệch trên phần mềm
  function renderReport(x){
    const n = { near: x.items.filter(it => it.expKind === 'near').length, exp: x.items.filter(it => it.expKind === 'exp').length, bad: x.items.filter(it => it.bad).length, diff: x.items.filter(it => it.tonThuc !== it.tonPM).length };
    const diffs = x.items.filter(it => it.tonThuc !== it.tonPM);
    const hist = it => {
      const base = [`<tr><td>${fmtD(addM(-1, x.day))}</td><td>Phiếu nhập PN${rnd(100, 999)}</td><td>+${it.tonPM + 2}</td><td>Đã hoàn tất</td></tr>`,
        `<tr><td>${fmtD(x.day - 5 * 864e5)}</td><td>Hoá đơn bán lẻ BL${rnd(1000, 9999)}</td><td>−2</td><td>Đã hoàn tất</td></tr>`];
      const d = Math.abs(it.tonThuc - it.tonPM);
      if(it.reason === 'draft') base.push(`<tr style="background:#fff3c4"><td>${fmtD(x.day - 864e5)}</td><td>Hoá đơn bán lẻ BL${rnd(1000, 9999)}</td><td>−${d}</td><td>⏳ Lưu nháp</td></tr>`);
      if(it.reason === 'import') base.push(`<tr style="background:#fff3c4"><td>${fmtD(x.day - 864e5)}</td><td>Phiếu nhập PN${rnd(100, 999)}</td><td>+${d}</td><td>⏳ Chờ ghi sổ</td></tr>`);
      return `<table class="pos-table" style="font-size:.74rem;margin:4px 0 0"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>SL</th><th>Trạng thái</th></tr></thead><tbody>${base.join('')}</tbody></table>`;
    };
    const ROWS = [['near','Số sản phẩm cận hạn'],['exp','Số sản phẩm hết hạn'],['bad','Số sản phẩm không đạt chất lượng cảm quan'],['diff','Số sản phẩm chênh lệch']];
    posPanel.innerHTML = `
      <div class="pos-task">📝 <b>Bước 5: Báo cáo sau khi kiểm kê, kiểm soát chất lượng</b> (phụ lục 2, mẫu 3).<br>
        <small class="goi-y">So số lượng thực tế trong sổ với tồn trên phần mềm để tìm chênh lệch; mở lịch sử xuất – nhập của sản phẩm chênh lệch để tìm nguyên nhân.</small></div>
      ${ledger(x, true)}
      <p class="pos-note" style="margin-top:8px">📜 Lịch sử xuất – nhập trên phần mềm: ${x.items.map((it, i) => `<button type="button" class="pos-btn" data-h="${i}" style="padding:3px 8px;font-size:.72rem;margin:2px">${esc(it.name)}</button>`).join('')}</p>
      <div id="m4Hist"></div>
      <div class="m2-inv" style="font-size:.84rem;line-height:1.7;margin-top:8px">
        <b>BÁO CÁO SAU KIỂM KÊ VÀ KIỂM SOÁT CHẤT LƯỢNG THUỐC</b><br>
        Tên cơ sở: Nhà thuốc thực hành · Ngày thực hiện: ${fmtD(x.day)}<br>
        Tổng số mặt hàng tiến hành kiểm kê và kiểm soát chất lượng: <input type="number" min="0" id="m4Total" style="width:60px">
        <table class="pos-table" style="margin-top:6px"><thead><tr><th>STT</th><th>Nội dung</th><th>Số lượng</th><th>Biện pháp xử trí</th></tr></thead><tbody>
          ${ROWS.map(([k, t], i) => `<tr data-k="${k}"><td>${i + 1}</td><td>${t}</td><td><input type="number" min="0" data-n style="width:56px"></td>
            <td><select data-m style="max-width:360px"><option value="">— chọn —</option>${shuffle([...M4_MEASURE[k], NONE]).map(o => `<option>${esc(o)}</option>`).join('')}</select></td></tr>`).join('')}
        </tbody></table>
        ${diffs.map(it => `<label style="display:block;margin-top:6px">Nguyên nhân chênh lệch của <b>${esc(it.name)}</b>: <select data-r="${esc(it.key)}"><option value="">— chọn —</option>${M4_REASONS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      </div>
      <button type="button" class="pos-btn" id="m4RepOk">📨 Nộp báo cáo cho dược sĩ phụ trách</button><div class="pos-err"></div>`;
    posPanel.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => { const it = x.items[Number(b.dataset.h)]; document.getElementById('m4Hist').innerHTML = `<div style="font-weight:800;font-size:.8rem;margin-top:6px">${esc(it.name)} — tồn trên phần mềm: ${it.tonPM} ${it.unit}</div>${hist(it)}`; }));
    document.getElementById('m4RepOk').addEventListener('click', () => {
      const err = errOf(posPanel);
      if(Number(document.getElementById('m4Total').value) !== x.items.length){ err.textContent = '⚠️ Tổng số mặt hàng kiểm kê chưa đúng — đếm số dòng trong sổ kiểm kê.'; return; }
      for(const tr of posPanel.querySelectorAll('tr[data-k]')){
        const k = tr.dataset.k, v = tr.querySelector('[data-n]').value, m = tr.querySelector('[data-m]').value;
        const label = tr.children[1].textContent;
        if(v === '' || !m){ err.textContent = '⚠️ Điền đủ số lượng và biện pháp xử trí cho cả 4 dòng.'; return; }
        if(Number(v) !== n[k]){ err.textContent = `⚠️ "${label}" chưa đúng — đối chiếu lại sổ kiểm kê${k === 'diff' ? ' với cột tồn trên phần mềm' : ''}.`; return; }
        if(n[k] === 0 ? m !== NONE : m !== M4_MEASURE[k][0]){ err.textContent = `⚠️ Biện pháp xử trí cho "${label}" chưa phù hợp${n[k] === 0 ? ' — dòng này không có sản phẩm nào.' : '.'}`; return; }
      }
      for(const it of diffs){
        const r = posPanel.querySelector(`[data-r="${CSS.escape(it.key)}"]`).value;
        if(r !== it.reason){ err.textContent = `⚠️ Nguyên nhân chênh lệch của "${it.name}" chưa đúng — xem lịch sử xuất – nhập trên phần mềm (dòng chưa hoàn tất).`; return; }
      }
      const need = x.items.filter(it => it.expKind === 'exp' || it.bad).length;
      if(!need){ x.step = 'done'; save4(x); finish4(); return; }
      x.step = 'dispose'; save4(x); closePOS(); pmZoneLabel.textContent = m4Hint();
    });
  }
  // Bước 6: thu gom sản phẩm hết hạn / không đạt vào khu hàng chờ xử lý
  function openDispose(){
    const x = get4();
    const body = modal(4, '⚠️ Bước 6 — Xử trí sản phẩm hết hạn hoặc không đạt tiêu chuẩn', `
      <p class="pos-note">Chọn các sản phẩm phải <b>thu gom, để riêng vào khu vực "hàng chờ xử lý"</b> và xử lý theo quy định.</p>
      ${x.items.map((it, i) => { const r = x.rec[it.key] || {}; return `<label class="m2-tile" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-d="${i}"> ${photo(it, 56)} <span>${dn(it)}<br><small>Lô ${it.lot} · HSD ${fmtD(it.exp)} · Cảm quan: ${r.cq === 'bad' ? 'không đạt' : 'đạt'}</small></span></label>`; }).join('')}
      <button type="button" class="pos-btn" id="m4DisOk">📦 Chuyển vào khu hàng chờ xử lý</button><div class="pos-err"></div>`);
    body.querySelector('#m4DisOk').addEventListener('click', () => {
      const err = errOf(body);
      for(const c of body.querySelectorAll('[data-d]')){
        const it = x.items[Number(c.dataset.d)], need = it.expKind === 'exp' || it.bad;
        if(c.checked && !need){ err.textContent = `⚠️ "${it.name}" không phải chuyển — ${it.expKind === 'near' ? 'hàng cận hạn vẫn còn hạn dùng, dán nhãn và ưu tiên bán trước.' : 'sản phẩm còn hạn và đạt cảm quan.'}`; return; }
        if(!c.checked && need){ err.textContent = `⚠️ Còn sót "${it.name}" — sản phẩm ${it.expKind === 'exp' ? 'đã hết hạn' : 'không đạt cảm quan'} phải đưa vào khu hàng chờ xử lý.`; return; }
      }
      x.step = 'done'; save4(x); finish4(body);
    });
  }
  function finish4(body){
    bumpCount(4);
    const msg = '🎉 Hoàn thành nhiệm vụ 4: đã kiểm kê, kiểm soát chất lượng, báo cáo và xử trí sản phẩm không đạt.';
    if(body) ok(body, msg); else posPanel.innerHTML = `<div class="pos-soon" style="color:#1f7a3d">${msg}</div>`;
    pmZoneLabel.textContent = msg; after();
  }

  /* =============================== NHIỆM VỤ 5 =============================== */
  const get5 = () => get(LS5);
  function m5Unlocked(){ return ttAllOpen() || (count(4) >= 1 && ttMissionOpen(5)); }
  function m5LockText(){ return count(4) < 1 ? 'hoàn thành tối thiểu 1 lần Nhiệm vụ 4 để mở khoá' : 'chờ giảng viên mở khoá cho lớp'; }
  const M5_WHY = ['không đạt tiêu chuẩn chất lượng ở chỉ tiêu độ hoà tan','không đạt tiêu chuẩn chất lượng ở chỉ tiêu định lượng','không đạt tiêu chuẩn chất lượng ở chỉ tiêu độ đồng đều khối lượng'];
  const M5_CUS = [['Chị Nguyễn Thị Hoa','Cầu Giấy, Hà Nội'],['Anh Trần Văn Nam','Đống Đa, Hà Nội'],['Bà Lê Thị Mai','Ba Đình, Hà Nội'],['Ông Phạm Văn Bình','Thanh Xuân, Hà Nội'],['Chị Đỗ Thu Trang','Hai Bà Trưng, Hà Nội']];
  function startM5(){
    const r = shuffle([...pool('rx'), ...pool('otc')])[0];
    const it = itemOf(r), pd = pkgData(it);
    const nsx = addM(-rnd(6, 12)), has = Math.random() < .75;
    const cus = shuffle(M5_CUS).map((c, i) => ({ name: c[0], addr: c[1], phone: '0900 000 ' + (100 + i * 11) }));
    const L1 = String(rnd(200000, 299999)), L2 = String(rnd(300000, 399999));
    const a = has ? rnd(1, 3) : 0, c = has && Math.random() < .5 ? rnd(1, 2) : 0, b = rnd(1, 2);
    const nL1 = has ? rnd(2, 3) : 0, nL2 = rnd(1, 2);
    const sales = [...cus.slice(0, nL1).map(k => ({ ...k, lot: L1 })), ...cus.slice(nL1, nL1 + nL2).map(k => ({ ...k, lot: L2 }))]
      .map(s => ({ ...s, inv: 'BL' + rnd(1000, 9999), date: Date.now() - rnd(3, 40) * 864e5, qty: 1 }));
    const sup = M1_SUPPLIERS[rnd(0, M1_SUPPLIERS.length - 1)];
    save5({ step:'check', has, it, brand: it.name, strength: pd.strength || r['Hoạt chất, hàm lượng/nồng độ'] || '', form: r['Dạng bào chế'] || '',
      reg: pd.reg, maker: pd.maker, L1, L2, nsx, hd: addM(36, nsx), hd2: addM(rnd(14, 24)), why: M5_WHY[rnd(0, 2)],
      cv: `${rnd(1000, 9999)}/QLD-CL`, cvDate: Date.now() - 864e5, a, b, c, sales, supId: sup.id, supName: sup.name, ret: null });
  }
  function m5Hint(){
    const x = get5();
    if(!m5Unlocked()) return '🔒 Nhiệm vụ 5: ' + m5LockText() + '.';
    if(x.step === 'check' && x.it && x.phys && !physDone(x)) return `🚶 Nhiệm vụ 5: kiểm tra thực tế ${x.phys.tu == null ? cabName(x) : 'Khu vực chờ kiểm nhập'} — đọc số lô trên từng hộp.`;
    if(x.step === 'check' && x.it && physDone(x)) return '📢 Nhiệm vụ 5: đã kiểm tra thực tế — quay lại máy tính → tab Thu hồi để chốt.';
    return ({ check:'📢 Nhiệm vụ 5: nhà thuốc nhận công văn thu hồi thuốc — đến Quầy thu ngân, mở máy tính → tab Thu hồi đọc công văn, rồi đi kiểm tra thực tế ở tủ và Khu vực chờ kiểm nhập.',
      notice:'📌 Nhiệm vụ 5: đến Bảng thông tin thuốc, viết thông báo thu hồi thuốc lên bảng.',
      stop:'📞 Nhiệm vụ 5: tab Thu hồi — trao đổi với nhà cung cấp để dừng nhập lô thuốc bị thu hồi.',
      quarantine:'⚠️ Nhiệm vụ 5: đến Khu vực hàng chờ xử lý, đưa toàn bộ thuốc bị thu hồi vào khu này.',
      customers:'☎️ Nhiệm vụ 5: quay lại máy tính → tab Thu hồi, thông báo tới khách hàng đã mua thuốc bị thu hồi.',
      ret:'🧑‍⚕️ Nhiệm vụ 5: có khách hàng mang thuốc thu hồi đến trả — gặp khách ở Phòng tư vấn.',
      book:'📒 Nhiệm vụ 5: tab Thu hồi — ghi sổ theo dõi thuốc đình chỉ lưu hành.',
      ncc:'🏭 Nhiệm vụ 5: tab Thu hồi — liên hệ nhà cung cấp để trả lại thuốc bị thu hồi.' })[x.step] || '✅ Nhiệm vụ 5 đã xong. Bấm để luyện tập lại.';
  }
  const cvHtml = x => `<div class="m45-doc"><div style="text-align:center;font-weight:800">CỤC QUẢN LÝ DƯỢC — BỘ Y TẾ<br><small>Số: ${x.cv} · Ngày ${fmtD(x.cvDate)}</small></div>
    <p style="margin:6px 0"><b>V/v thu hồi thuốc không đạt tiêu chuẩn chất lượng</b></p>
    <p style="margin:0">Thu hồi toàn quốc thuốc <b>${esc(x.brand)}</b> (${esc(x.strength)}), dạng bào chế: ${esc(x.form)}, SĐK: ${esc(x.reg)},
      <b>số lô: ${x.L1}</b>, NSX: ${fmtD(x.nsx)}, HD: ${fmtD(x.hd)}, do ${esc(x.maker)} sản xuất, vì ${x.why}.
      Các cơ sở kinh doanh, sử dụng thuốc ngừng kinh doanh, sử dụng và trả lại lô thuốc trên cho nhà cung cấp.</p>
    <p style="margin:6px 0 0;font-size:.72rem;color:#8a6d3b">Công văn minh hoạ.</p></div>`;
  const stockRows = x => [
    ...(x.a ? [{ id:'tu1', loc: x.it.cabinet === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn', lot: x.L1, qty: x.a, hd: x.hd }] : []),
    { id:'tu2', loc: x.it.cabinet === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn', lot: x.L2, qty: x.b, hd: x.hd2 || addM(20) },
    ...(x.c ? [{ id:'nhap', loc:'Khu vực chờ kiểm nhập (hàng mới về, chưa kiểm nhập)', lot: x.L1, qty: x.c, hd: x.hd }] : []),
  ];
  const recalledQty = x => x.a + x.c;
  const soldL1 = x => x.sales.filter(s => s.lot === x.L1);
  /* 08/12/2026 (thầy Lâm): bước 1 không chốt bằng số trên phần mềm — phải ĐI KIỂM TRA THỰC TẾ ở tủ đang bày thuốc
     và Khu vực chờ kiểm nhập (hàng mới về chưa có trên phần mềm), đọc số lô trên từng hộp, rồi mới chốt số lượng. */
  const cabName = x => x.it.cabinet === 'rx' ? 'Tủ thuốc kê đơn' : 'Tủ thuốc không kê đơn';
  const physDone = x => !!(x.phys && x.phys.tu != null && x.phys.nhap != null);
  const physCount = x => (x.phys && x.phys.tu != null ? 1 : 0) + (x.phys && x.phys.nhap != null ? 1 : 0);
  function ensureOther(x){
    if(x.other !== undefined) return x;
    const r = pool(x.it.cabinet === 'rx' ? 'otc' : 'rx').find(r => m1KeyOf(r) !== x.it.key);
    x.other = r ? { key: m1KeyOf(r), name: r['Tên hoạt chất'], n: rnd(1, 3), lot: String(rnd(400000, 499999)), hd: addM(rnd(14, 30)) } : null;
    save5(x); return x;
  }
  function openPhys(where){
    const x = ensureOther(get5()), it = x.it, u = it.unit;
    const tile = (o, lot, hd) => `<div class="m45-phbox">${photo(o, 96)}<div class="m45-flap m45-flap-s">Số lô SX: ${lot}<br>HD: ${fmtD(hd)}</div><small>${esc(o.name)}</small></div>`;
    const L2hd = x.hd2 || addM(20);
    const tiles = shuffle(where === 'tu'
      ? [...Array(x.a).fill(0).map(() => tile(it, x.L1, x.hd)), ...Array(x.b).fill(0).map(() => tile(it, x.L2, L2hd))]
      : [...Array(x.c).fill(0).map(() => tile(it, x.L1, x.hd)), ...(x.other ? Array(x.other.n).fill(0).map(() => tile(x.other, x.other.lot, x.other.hd)) : [])]);
    const place = where === 'tu' ? cabName(x) : 'Khu vực chờ kiểm nhập';
    const body = modal(5, `🔍 Kiểm tra thực tế — ${place}`, `
      <p class="pos-note">Công văn thu hồi: <b>${esc(x.brand)}</b>, <b>số lô ${x.L1}</b>, HD ${fmtD(x.hd)}.<span class="goi-y"> Đọc số lô, hạn dùng in trên từng hộp${where === 'tu' ? ' đang bày trong tủ' : ' của hàng mới về, chưa kiểm nhập (chưa có trên phần mềm)'} và đếm số ${u} thuộc lô bị thu hồi.</span></p>
      <div class="m45-phgrid">${tiles.join('') || '<div class="pos-soon">Không có hộp nào ở đây.</div>'}</div>
      <label style="display:block;margin:10px 0 6px">Số ${u} thuộc lô bị thu hồi đang có ở ${place.toLowerCase()}: <input type="number" min="0" id="m5PhQ" style="width:64px;padding:3px;border:1px solid #caa25a;border-radius:6px"> ${u}</label>
      <button type="button" class="pos-btn" id="m5PhOk">📝 Ghi nhận kết quả kiểm tra</button><div class="pos-err"></div>`);
    body.querySelector('#m5PhOk').addEventListener('click', () => {
      const err = errOf(body), v = body.querySelector('#m5PhQ').value, want = where === 'tu' ? x.a : x.c;
      if(v === ''){ err.textContent = `⚠️ Nhập số ${u} thuộc lô bị thu hồi (không có thì ghi 0).`; return; }
      if(Number(v) !== want){ err.textContent = `⚠️ Chưa đúng — đếm lại, chỉ tính hộp có số lô trùng số lô trong công văn.`; return; }
      const y = get5(); y.phys = Object.assign({}, y.phys, { [where]: Number(v) }); save5(y);
      renderM1Checklist();
      const next = physDone(y) ? 'Quay lại máy tính → tab Thu hồi để chốt nhà thuốc có thuốc phải thu hồi hay không và tổng số lượng.'
        : `Tiếp theo: kiểm tra ${y.phys.tu == null ? cabName(y) : 'Khu vực chờ kiểm nhập'}.`;
      ok(body, `✅ Đã ghi nhận: ${place} có <b>${v} ${u}</b> thuộc lô bị thu hồi.<span class="goi-y"><br>${next}</span>`);
      pmZoneLabel.textContent = m5Hint();
    });
  }
  function renderThuHoi(){
    const x = get5();
    if(!m5Unlocked()){ posPanel.innerHTML = `<div class="pos-soon">🔒 Nhiệm vụ 5: ${m5LockText()}.</div>`; return; }
    if(!active(x)){ posPanel.innerHTML = '<div class="pos-soon">📢 Tab này dùng ở Nhiệm vụ 5. Bấm thẻ Nhiệm vụ 5 ở cột trái để nhận công văn thu hồi.</div>'; return; }
    const P = posPanel;
    if(x.step === 'check'){
      P.innerHTML = `<div class="pos-task">📢 <b>Bước 1: Kiểm tra nhà thuốc có nhập thuốc phải thu hồi hay không.</b><br>
          <small class="goi-y">Đối chiếu công văn với thuốc đang có: tên thuốc, hoạt chất, hàm lượng, dạng bào chế, nhà sản xuất, số lô, hạn dùng; kiểm tra cả hàng mới mua về chưa kiểm nhập.</small></div>
        ${cvHtml(x)}
        <div style="font-weight:800;margin:10px 0 4px">📋 Tồn kho theo lô trên phần mềm — ${dn(x.it)} <small class="goi-y" style="font-weight:600">(hàng mới về chưa kiểm nhập chưa có trên phần mềm)</small></div>
        <table class="pos-table"><thead><tr><th class="goi-y">Vị trí</th><th>Số lô</th><th>Hạn dùng</th><th>Nhà sản xuất</th><th>Số lượng</th></tr></thead><tbody>
          ${stockRows(x).filter(s => s.id !== 'nhap').map(s => `<tr><td class="goi-y">${s.loc}</td><td>${s.lot}</td><td>${fmtD(s.hd)}</td><td>${esc(x.maker)}</td><td>${s.qty} ${x.it.unit}</td></tr>`).join('')}</tbody></table>
        ${!physDone(x) ? tuTim(5) ? '<div class="pos-soon" style="color:#8a5a00">Chưa đủ căn cứ để chốt.</div>' : `<div class="pos-soon" style="color:#8a5a00;text-align:left">🚶 Chưa chốt được — số trên phần mềm chưa chắc khớp thực tế. Đi <b>kiểm tra thực tế</b> rồi quay lại máy tính:<br>
          ${x.phys && x.phys.tu != null ? '✅' : '①'} <b>${cabName(x)}</b> — đọc số lô trên từng hộp đang bày<br>
          ${x.phys && x.phys.nhap != null ? '✅' : '②'} <b>Khu vực chờ kiểm nhập</b> — hàng mới về, chưa kiểm nhập</div>` : `
        <div class="pos-note">🔎 Kết quả kiểm tra thực tế: ${cabName(x)} có <b>${x.phys.tu} ${x.it.unit}</b>, Khu vực chờ kiểm nhập có <b>${x.phys.nhap} ${x.it.unit}</b> thuộc lô bị thu hồi.</div>
        <p style="margin:8px 0 4px"><b>Nhà thuốc có thuốc phải thu hồi không?</b>
          <label style="margin-left:10px"><input type="radio" name="m5has" value="1"> Có</label> <label style="margin-left:10px"><input type="radio" name="m5has" value="0"> Không</label></p>
        <p style="margin:4px 0" id="m5QtyRow">Tổng số lượng thuốc phải thu hồi còn tại nhà thuốc<span class="goi-y"> (gồm cả hàng chưa kiểm nhập)</span>: <input type="number" min="0" id="m5Qty" style="width:60px"> ${x.it.unit}</p>
        <button type="button" class="pos-btn" id="m5ChkOk">✅ Xác nhận</button><div class="pos-err"></div>`}`;
      if(!physDone(x)) return;
      document.getElementById('m5ChkOk').addEventListener('click', () => {
        const err = errOf(P), v = P.querySelector('input[name=m5has]:checked')?.value;
        if(v == null){ err.textContent = '⚠️ Chọn nhà thuốc có / không có thuốc phải thu hồi.'; return; }
        if((v === '1') !== x.has){ err.textContent = x.has ? '⚠️ Chưa đúng — đối chiếu lại số lô trong công văn với từng lô đang có.' : '⚠️ Chưa đúng — số lô đang có khác số lô bị thu hồi.'; return; }
        if(x.has && Number(document.getElementById('m5Qty').value) !== recalledQty(x)){ err.textContent = '⚠️ Số lượng thuốc phải thu hồi chưa đúng — chỉ tính đúng lô bị thu hồi, nhớ cả hàng chưa kiểm nhập.'; return; }
        x.step = x.has ? 'notice' : 'book'; save5(x); renderThuHoi();
      });
      return;
    }
    if(x.step === 'notice'){
      P.innerHTML = `<div class="pos-task">📌 <b>Bước 2: Viết thông báo thu hồi thuốc</b><span class="goi-y"> lên <b>Bảng thông tin thuốc</b> trong nhà thuốc</span>.</div>
        ${cvHtml(x)}
        <button type="button" class="pos-btn goi-y" id="m5ToBoard">Tới Bảng thông tin thuốc</button>`;
      document.getElementById('m5ToBoard').addEventListener('click', () => {
        closePOS(); pmZoneLabel.textContent = m5Hint();
        document.querySelector('.pm-zone.z-board')?.dispatchEvent(new MouseEvent('click', { bubbles:true }));   // nhân vật đi tới bảng rồi mới mở
      });
      return;
    }
    if(x.step === 'stop'){
      const MSG = [['m1','Thông báo lô thuốc ' + x.L1 + ' có công văn thu hồi', true],['m2','Đề nghị dừng giao, dừng nhập thêm lô thuốc này', true],['m3','Đặt thêm lô thuốc này để bán', false],['m4','Chuyển lô thuốc này sang bán ở cơ sở khác', false]];
      P.innerHTML = `<div class="pos-task">📞 <b>Bước 3: Ngừng nhập, ngừng bán thuốc phải thu hồi</b> — trao đổi với nhà cung cấp để dừng ngay việc nhập thêm.</div>
        <p class="pos-note">🧾 Lịch sử nhập: lô <b>${x.L1}</b> của ${dn(x.it)} nhập từ <b>${esc(x.supName)}</b>.</p>
        <label style="display:block;margin-bottom:6px">Nhà cung cấp cần liên hệ: <select id="m5Sup"><option value="">— chọn —</option>${M1_SUPPLIERS.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
        <div style="font-weight:800;margin:6px 0 4px">Nội dung trao đổi:</div>
        ${shuffle(MSG).map(([k, t]) => `<label style="display:block;margin-bottom:4px"><input type="checkbox" data-m="${k}"> ${esc(t)}</label>`).join('')}
        <button type="button" class="pos-btn" id="m5StopOk">📨 Gửi cho nhà cung cấp</button><div class="pos-err"></div>`;
      document.getElementById('m5StopOk').addEventListener('click', () => {
        const err = errOf(P);
        if(document.getElementById('m5Sup').value !== x.supId){ err.textContent = '⚠️ Chưa đúng nhà cung cấp — xem lịch sử nhập của lô bị thu hồi.'; return; }
        for(const [k, , need] of MSG){ if(P.querySelector(`[data-m="${k}"]`).checked !== need){ err.textContent = need ? '⚠️ Nội dung còn thiếu — phải báo lô thuốc bị thu hồi và đề nghị dừng nhập.' : '⚠️ Có nội dung không phù hợp với việc thu hồi thuốc.'; return; } }
        x.step = 'quarantine'; save5(x); closePOS(); pmZoneLabel.textContent = m5Hint();
      });
      return;
    }
    if(x.step === 'customers'){
      const CT = [['c1','Lý do thuốc bị thu hồi (nói ngắn gọn, dễ hiểu)', true],['c2','Xin lỗi khách hàng', true],['c3','Hướng dẫn khách gửi lại thuốc cho nhà thuốc nếu chưa dùng hết', true],['c4','Khuyên khách dùng tiếp cho hết đợt điều trị', false],['c5','Không nói lý do để khách khỏi lo lắng', false]];
      P.innerHTML = `<div class="pos-task">☎️ <b>Bước 4: Thông báo tới các khách hàng đã mua thuốc bị thu hồi</b> (bằng thư, điện thoại hoặc trực tiếp).</div>
        <div style="font-weight:800;margin:6px 0 4px">🧾 Lịch sử bán — ${dn(x.it)}</div>
        <table class="pos-table"><thead><tr><th>Báo</th><th>Ngày</th><th>Hoá đơn</th><th>Khách hàng</th><th>Điện thoại</th><th>Số lô</th><th>SL</th></tr></thead><tbody>
          ${x.sales.map((s, i) => `<tr><td><input type="checkbox" data-s="${i}"></td><td>${fmtD(s.date)}</td><td>${s.inv}</td><td>${esc(s.name)}</td><td>${s.phone}</td><td>${s.lot}</td><td>${s.qty} ${x.it.unit}</td></tr>`).join('')}</tbody></table>
        <p class="pos-note" style="font-size:.72rem">Tên, số điện thoại khách hàng là số liệu luyện tập.</p>
        <label style="display:block;margin:6px 0">Hình thức thông báo: <select id="m5Way"><option value="">— chọn —</option><option>Gọi điện thoại</option><option>Gửi thư / tin nhắn</option><option>Thông báo trực tiếp</option></select></label>
        <div style="font-weight:800;margin:6px 0 4px">Nội dung thông báo:</div>
        ${shuffle(CT).map(([k, t]) => `<label style="display:block;margin-bottom:4px"><input type="checkbox" data-c="${k}"> ${esc(t)}</label>`).join('')}
        <label style="display:block;margin-top:8px"><input type="checkbox" id="m5Ack"> Ghi nhận phản hồi / xác nhận của từng khách hàng đã nhận thông báo</label>
        <button type="button" class="pos-btn" id="m5CusOk">📨 Gửi thông báo</button><div class="pos-err"></div>`;
      document.getElementById('m5CusOk').addEventListener('click', () => {
        const err = errOf(P);
        for(const c of P.querySelectorAll('[data-s]')){
          const s = x.sales[Number(c.dataset.s)];
          if(c.checked && s.lot !== x.L1){ err.textContent = `⚠️ ${s.name} mua lô ${s.lot} — lô này không bị thu hồi.`; return; }
          if(!c.checked && s.lot === x.L1){ err.textContent = '⚠️ Còn khách hàng đã mua lô bị thu hồi chưa được thông báo — phải báo đến tất cả.'; return; }
        }
        if(!document.getElementById('m5Way').value){ err.textContent = '⚠️ Chọn hình thức thông báo.'; return; }
        for(const [k, , need] of CT){ if(P.querySelector(`[data-c="${k}"]`).checked !== need){ err.textContent = need ? '⚠️ Nội dung thông báo còn thiếu — cần nêu lý do, xin lỗi và hướng dẫn gửi lại thuốc.' : '⚠️ Có nội dung không phù hợp khi thông báo thu hồi thuốc.'; return; } }
        if(!document.getElementById('m5Ack').checked){ err.textContent = '⚠️ Còn thiếu một việc — phải ghi nhận phản hồi hoặc xác nhận khách đã nhận thông báo.'; return; }
        const s = soldL1(x)[0];
        x.ret = { name: s.name, addr: s.addr, inv: s.inv, qty: 1 };
        x.step = 'ret'; save5(x); closePOS(); pmZoneLabel.textContent = `🧑‍⚕️ ${s.name} mang thuốc đến trả${tuTim(5) ? '.' : ' — gặp khách ở Phòng tư vấn.'}`;
      });
      return;
    }
    if(x.step === 'book') return renderBook5(x);
    if(x.step === 'ncc'){
      const total = recalledQty(x) + (x.ret ? x.ret.qty : 0);
      P.innerHTML = `<div class="pos-task">🏭 <b>Bước 7: Liên hệ với công ty, nhà cung ứng để trả lại hàng</b> bị thu hồi theo quy trình.</div>
        ${cvHtml(x)}
        ${m5NccDocs(x)}
        <label style="display:block;margin:8px 0 6px">Trả về nhà cung cấp: <select id="m5Sup2"><option value="">— chọn —</option>${M1_SUPPLIERS.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
        <label style="display:block;margin-bottom:6px">Số lượng trả lại (lô ${x.L1}): <input type="number" min="0" id="m5RetQty" style="width:60px"> ${x.it.unit}</label>
        <label style="display:block;margin-bottom:6px"><input type="checkbox" id="m5Doc"> Kèm phiếu trả hàng ghi rõ tên thuốc, số lô, hạn dùng, số lượng, số công văn thu hồi</label>
        <button type="button" class="pos-btn" id="m5NccOk">📦 Gửi yêu cầu trả hàng</button><div class="pos-err"></div>`;
      document.getElementById('m5NccOk').addEventListener('click', () => {
        const err = errOf(P);
        if(document.getElementById('m5Sup2').value !== x.supId){ err.textContent = '⚠️ Chưa đúng nhà cung cấp — trả về đơn vị đã bán lô thuốc này cho nhà thuốc.'; return; }
        if(Number(document.getElementById('m5RetQty').value) !== total){ err.textContent = '⚠️ Số lượng trả lại chưa đúng — gồm thuốc còn tại nhà thuốc và thuốc khách hàng đã trả lại.'; return; }
        if(!document.getElementById('m5Doc').checked){ err.textContent = '⚠️ Hồ sơ trả hàng còn thiếu — phải kèm phiếu trả hàng ghi rõ thông tin lô thuốc thu hồi.'; return; }
        x.step = 'done'; save5(x); finish5();
      });
      return;
    }
    P.innerHTML = `<div class="pos-soon">${tuTim(5) ? 'Bước này không làm trên máy tính.' : m5Hint()}</div>`;
  }
  // Bước 3 (tiếp): đưa toàn bộ thuốc bị thu hồi vào khu hàng chờ xử lý
  /* ---------- BẢNG THÔNG TIN THUỐC trên sơ đồ (29/12/2026, thầy Lâm) ----------
     Bảng để trắng cho tới bước 2; người học tự viết cả thông báo lên bảng, viết đúng thì nội dung nằm lại trên bảng 3D (map3d.js đọc ttBang). */
  /*BANG-TT*/
  const CHUNG = new Set('cong phan duoc pham trach nhiem thanh vien xuat nhap khau trung uong viet nam chi nhanh pharma pharmaceutical pharmaceuticals limited private'.split(' '));
  /** Còn thiếu hoặc sai gì trong thông báo? Trả câu nhắc, rỗng là đạt. */
  function xetThongBao(text, x, ngayHD){
    const t = ' ' + norm(text) + ' ', co = w => !!w && t.includes(' ' + w), dau = s => norm(s).split(' ')[0] || '';
    if(!t.trim()) return 'Bảng còn trống — viết thông báo thu hồi thuốc lên bảng.';
    if(!co('thu hoi')) return 'Chưa nói rõ đây là thông báo thu hồi thuốc — thêm dòng "Thu hồi thuốc" lên đầu bảng.';
    if(!co(dau(x.brand))) return 'Thiếu tên thuốc hoặc tên thuốc chưa đúng — ghi theo công văn.';
    const so = (norm(x.strength).match(/\d+/) || [])[0];
    if(!co(dau(x.strength)) || (so && !t.includes(so))) return 'Thiếu hoạt chất, hàm lượng hoặc ghi chưa đúng — ghi theo công văn.';
    if(!t.includes(' ' + x.L1 + ' ')) return 'Thiếu số lô hoặc số lô chưa đúng — ghi đúng số lô bị thu hồi trong công văn.';
    const ngay = [...String(text).matchAll(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/g)].map(m => `${pad(+m[1])}/${pad(+m[2])}/${m[3]}`);
    if(!ngay.includes(ngayHD)) return 'Thiếu hạn dùng hoặc hạn dùng chưa đúng — ghi theo công văn, dạng dd/mm/yyyy.';
    const mk = norm(x.maker).split(' ').filter(w => w.length > 3), rieng = mk.filter(w => !CHUNG.has(w));
    if(!(rieng.length ? rieng : mk).some(co)) return 'Thiếu nhà sản xuất hoặc nhà sản xuất chưa đúng — ghi theo công văn.';
    return '';
  }
  /*HET-BANG-TT*/
  window.ttBang = () => get5().note || '';
  const bangHtml = (trong) => `<div class="tt-bang"><div class="tt-bang-dau">BẢNG THÔNG TIN THUỐC</div>${trong}</div>`;
  function openBoard(){
    const x = get5(), viet = x.step === 'notice' && m5Unlocked();
    if(!viet){
      const body = m2Modal('Bảng thông tin thuốc', bangHtml('<div class="tt-bang-chu"></div>'));
      const sub = document.querySelector('#m2Overlay .sub'); if(sub) sub.textContent = 'Nhà thuốc thông báo tới khách hàng tại đây';
      body.querySelector('.tt-bang-chu').textContent = x.note || '';
      return;
    }
    const body = modal(5, 'Bước 2 — Viết thông báo thu hồi thuốc lên bảng', `<div class="tt-bang-hai">
        <div>${cvHtml(x)}<p class="pos-note goi-y">Thông báo cần có: chữ "Thu hồi thuốc"; tên thuốc; hoạt chất, hàm lượng; số lô; hạn dùng; nhà sản xuất.</p></div>
        <div>${bangHtml('<textarea class="tt-bang-chu" id="m5Bang" rows="8" spellcheck="false" autocomplete="off" aria-label="Viết thông báo lên bảng" placeholder="Viết lên bảng…"></textarea>')}
          <button type="button" class="pos-btn" id="m5NotOk">Viết xong</button><div class="pos-err"></div></div></div>`);
    const ta = body.querySelector('#m5Bang');
    ta.value = x.nhap2 || '';                                                                 // đóng ra xem lại công văn thì chữ đang viết vẫn còn
    ta.addEventListener('change', () => { const y = get5(); if(y.step === 'notice'){ y.nhap2 = ta.value.slice(0, 600); localStorage.setItem(LS5, JSON.stringify(y)); } });
    if(matchMedia('(hover: hover)').matches) ta.focus();
    body.querySelector('#m5NotOk').addEventListener('click', () => {
      const y = get5(), loi = xetThongBao(ta.value, y, fmtD(y.hd));
      if(loi){ errOf(body).textContent = '⚠️ ' + loi; return; }
      y.note = ta.value.trim().slice(0, 600); delete y.nhap2; y.step = 'stop'; save5(y);
      body.innerHTML = bangHtml('<div class="tt-bang-chu"></div>') + '<div class="pos-soon" style="color:#1f7a3d">✅ Thông báo đã nằm trên bảng.<span class="goi-y"><br>Tiếp theo (bước 3): quay lại máy tính → tab Thu hồi, báo nhà cung cấp dừng nhập lô thuốc này.</span></div>';
      body.querySelector('.tt-bang-chu').textContent = y.note;
      pmZoneLabel.textContent = m5Hint();
    });
  }
  function openQuarantine(){
    const x = get5(), rows = stockRows(x);
    const body = modal(5, '⚠️ Bước 3 — Đưa thuốc bị thu hồi vào khu vực "hàng chờ xử lý"', `
      <p class="pos-note">Chọn <b>toàn bộ</b> thuốc thuộc lô bị thu hồi (<b>${x.L1}</b>) ở mọi vị trí<span class="goi-y"> — kể cả hàng mới về chưa kiểm nhập</span>. Không chuyển lô khác.</p>
      ${rows.map(s => `<label class="m2-tile" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-q="${s.id}"> ${photo(x.it, 56)} <span>${dn(x.it)}<br><small>${s.loc} · Lô ${s.lot} · HD ${fmtD(s.hd)} · ${s.qty} ${x.it.unit}</small></span></label>`).join('')}
      <button type="button" class="pos-btn" id="m5QOk">📦 Chuyển vào khu hàng chờ xử lý</button><div class="pos-err"></div>`);
    body.querySelector('#m5QOk').addEventListener('click', () => {
      const err = errOf(body);
      for(const c of body.querySelectorAll('[data-q]')){
        const s = rows.find(r => r.id === c.dataset.q);
        if(c.checked && s.lot !== x.L1){ err.textContent = `⚠️ Lô ${s.lot} không bị thu hồi — vẫn bán bình thường.`; return; }
        if(!c.checked && s.lot === x.L1){ err.textContent = `⚠️ Còn sót thuốc lô ${x.L1} ở ${s.loc.toLowerCase()} — phải đưa toàn bộ vào khu hàng chờ xử lý.`; return; }
      }
      x.step = 'customers'; save5(x);
      ok(body, `✅ Đã đưa ${recalledQty(x)} ${x.it.unit} lô ${x.L1} vào khu hàng chờ xử lý, ngừng bán.<span class="goi-y"><br>Tiếp theo (bước 4): quay lại máy tính → tab Thu hồi, thông báo tới khách hàng đã mua.</span>`);
      pmZoneLabel.textContent = m5Hint();
    });
  }
  // Bước 5: khách hàng trả lại thuốc thu hồi (gặp ở Phòng tư vấn)
  function openReturn(){
    const x = get5(), r = x.ret, s = x.sales.find(v => v.inv === r.inv);
    const ACT = [['a1','Nhận lại thuốc, hoàn tiền hoặc đổi thuốc mới đảm bảo chất lượng cho khách', true],['a2','Từ chối nhận vì hộp thuốc đã mở', false],['a3','Nhận lại rồi xếp lên tủ bán tiếp', false]];
    const body = modal(5, '🧑‍⚕️ Bước 5 — Xử lý khi khách hàng trả lại hàng thu hồi', `
      <p class="pos-note"><b>${esc(r.name)}</b> (${esc(r.addr)}) mang đến 1 hộp ${dn(x.it)} còn dùng dở. Nhãn hộp: số lô <b>${x.L1}</b>, HD ${fmtD(x.hd)}.<br>
        Hoá đơn trên phần mềm: ${s.inv} ngày ${fmtD(s.date)} — bán ${s.qty} ${x.it.unit} lô ${s.lot}.</p>
      <p style="margin:6px 0"><b>Thuốc khách trả có đúng thuốc nhà thuốc đã bán ra không?</b>
        <label style="margin-left:10px"><input type="radio" name="m5ok" value="1"> Đúng</label> <label style="margin-left:10px"><input type="radio" name="m5ok" value="0"> Không đúng</label></p>
      <div style="font-weight:800;margin:6px 0 4px">Cách xử lý:</div>
      ${shuffle(ACT).map(([k, t]) => `<label style="display:block;margin-bottom:4px"><input type="radio" name="m5act" value="${k}"> ${esc(t)}</label>`).join('')}
      <label style="display:block;margin-top:8px"><input type="checkbox" id="m5RetQ"> Đưa hộp thuốc khách trả vào khu vực "hàng chờ xử lý"</label>
      <button type="button" class="pos-btn" id="m5RetOk">✅ Xác nhận</button><div class="pos-err"></div>`);
    body.querySelector('#m5RetOk').addEventListener('click', () => {
      const err = errOf(body);
      if(body.querySelector('input[name=m5ok]:checked')?.value !== '1'){ err.textContent = '⚠️ Chưa đúng — đối chiếu số lô trên hộp với hoá đơn đã bán.'; return; }
      if(body.querySelector('input[name=m5act]:checked')?.value !== 'a1'){ err.textContent = '⚠️ Cách xử lý chưa đúng — thuốc bị thu hồi phải nhận lại, đổi thuốc mới hoặc hoàn tiền cho khách.'; return; }
      if(!body.querySelector('#m5RetQ').checked){ err.textContent = '⚠️ Còn thiếu một việc — thuốc khách trả phải được để vào khu hàng chờ xử lý.'; return; }
      x.step = 'book'; save5(x);
      ok(body, '✅ Đã nhận lại thuốc, đổi thuốc mới cho khách và để hộp thuốc vào khu hàng chờ xử lý.<span class="goi-y"><br>Tiếp theo (bước 6): quay lại máy tính → tab Thu hồi, ghi sổ theo dõi thuốc đình chỉ lưu hành.</span>');
      pmZoneLabel.textContent = m5Hint();
    });
  }
  // Bước 6: sổ theo dõi thuốc đình chỉ lưu hành (phụ lục 2, mẫu 4)
  /* 08/12/2026 (thầy Lâm hỏi: người học phải nhớ hay ghi ra ngoài số liệu các bước trước?): ở cơ sở thật, sổ theo dõi được
     ghi từ CHỨNG TỪ lưu trên phần mềm. Nên bước ghi sổ có sẵn các chứng từ để tra: thẻ kho của lô bị thu hồi (phiếu nhập,
     hoá đơn bán), biên bản kiểm tra thực tế (bước 1), phiếu nhận thuốc khách trả (bước 5). Người học tự tra và tự tính
     Mua / Bán / Còn lại / Thu hồi từ KH — chứng từ không ghi sẵn các con số đó. */
  function pnOf(x){
    const s1 = soldL1(x), day = 864e5;
    const first = s1.length ? Math.min(...s1.map(v => v.date)) : Date.now() - 20 * day;
    return { pnDate: first - 7 * day, pn: 'PN' + String(x.cv).replace(/\D/g, '').slice(-3).padStart(3, '0') };
  }
  /* 08/12/2026 (thầy Lâm: "tương tự với bước này"): bước 7 trả hàng cũng có sẵn chứng từ để tra — phiếu nhập / phiếu giao hàng
     (cho biết nhà cung cấp), biên bản khu hàng chờ xử lý (từng nguồn: tủ, hàng chưa kiểm nhập, khách trả) và dòng sổ theo dõi
     đã ghi ở bước 6. Không ghi sẵn tổng số phải trả — người học tự cộng. */
  function m5NccDocs(x){
    const u = x.it.unit, s1 = soldL1(x), { pnDate, pn } = pnOf(x), day = 864e5, ph = x.phys || {};
    const sold = s1.reduce((s, v) => s + v.qty, 0), r = x.ret;
    const nhap = `<table class="pos-table" style="font-size:.74rem"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>Nhà cung cấp</th><th>Số lô, HD</th><th>Số lượng</th></tr></thead><tbody>
      <tr><td>${fmtD(pnDate)}</td><td>Phiếu nhập ${pn}</td><td>${esc(x.supName)}</td><td>${x.L1} · ${fmtD(x.hd)}</td><td>${x.a + s1.length} ${u}</td></tr>
      ${x.c ? `<tr><td>${fmtD(x.cvDate - day)}</td><td>Phiếu giao hàng (chưa kiểm nhập)</td><td>${esc(x.supName)}</td><td>${x.L1} · ${fmtD(x.hd)}</td><td>${x.c} ${u}</td></tr>` : ''}</tbody></table>`;
    const q = `<table class="pos-table" style="font-size:.74rem"><thead><tr><th>Nguồn</th><th>Căn cứ</th><th>Số lượng</th></tr></thead><tbody>
      <tr><td>${cabName(x)}</td><td>Biên bản kiểm tra thực tế (bước 1)</td><td>${ph.tu != null ? ph.tu : x.a} ${u}</td></tr>
      <tr><td>Khu vực chờ kiểm nhập</td><td>Biên bản kiểm tra thực tế (bước 1)</td><td>${ph.nhap != null ? ph.nhap : x.c} ${u}</td></tr>
      <tr><td>Khách hàng trả lại</td><td>${r ? `Phiếu nhận thuốc — ${esc(r.name)}, HĐ ${esc(r.inv)} (bước 5)` : 'Không có'}</td><td>${r ? r.qty : 0} ${u}</td></tr></tbody></table>`;
    const so = `<table class="pos-table" style="font-size:.74rem"><thead><tr><th>Công văn</th><th>Số lô</th><th>Mua</th><th>Bán</th><th>Còn lại</th><th>Thu hồi từ KH</th><th>Xử lý</th></tr></thead><tbody>
      <tr><td>${esc(x.cv)}</td><td>${x.L1}</td><td>${x.a + x.c + sold}</td><td>${sold}</td><td>${x.a + x.c}</td><td>${r ? r.qty : 0}</td><td>Biệt trữ, trả lại nhà cung cấp</td></tr></tbody></table>`;
    return `<details class="m5-docs" open><summary>📂 Chứng từ trên phần mềm để đối chiếu khi trả hàng (bấm để thu gọn)</summary>
      <div class="m5-docs-b"><div><b>🧾 Chứng từ nhập lô ${x.L1}</b>${nhap}</div>
      <div><b>📦 Thuốc lô ${x.L1} đang ở khu vực hàng chờ xử lý</b>${q}</div>
      <div><b>📒 Sổ theo dõi thuốc đình chỉ lưu hành (đã ghi ở bước 6)</b>${so}</div>
      <small class="goi-y" style="color:#6b7a90">Trả về đúng đơn vị đã bán lô thuốc cho nhà thuốc. Số lượng trả = toàn bộ thuốc lô bị thu hồi đang ở khu hàng chờ xử lý (gồm cả thuốc khách đã trả lại).</small></div></details>`;
  }
  function m5Docs(x){
    const u = x.it.unit, s1 = soldL1(x), day = 864e5;
    const { pnDate, pn } = pnOf(x);
    const rows = !x.has ? [] : [
      [pnDate, `Phiếu nhập ${pn} — ${esc(x.supName)}`, `+${x.a + s1.length}`, 'Đã kiểm nhập, lên tủ'],
      ...s1.slice().sort((p, q) => p.date - q.date).map(v => [v.date, `Hoá đơn bán lẻ ${v.inv} — ${esc(v.name)}`, `−${v.qty}`, 'Đã bán']),
      ...(x.c ? [[x.cvDate - day, `Phiếu giao hàng của ${esc(x.supName)}`, `+${x.c}`, 'Hàng mới về, chưa kiểm nhập (chưa ghi vào tồn trên phần mềm)']] : []),
    ];
    const kho = `<table class="pos-table" style="font-size:.74rem"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>Nhập (+) / Xuất (−)</th><th>Ghi chú</th></tr></thead><tbody>
      ${rows.length ? rows.map(r => `<tr><td>${fmtD(r[0])}</td><td>${r[1]}</td><td style="text-align:center">${r[2]} ${u}</td><td>${r[3]}</td></tr>`).join('') : `<tr><td colspan="4" style="text-align:center">Không có chứng từ nhập, bán nào của lô ${x.L1}.</td></tr>`}</tbody></table>`;
    const ph = x.phys || {};
    const bb = `<div class="m45-doc" style="font-size:.78rem">BIÊN BẢN KIỂM TRA THỰC TẾ — lô ${x.L1} (bước 1)<br>
      ${cabName(x)}: <b>${ph.tu != null ? ph.tu : x.a} ${u}</b> · Khu vực chờ kiểm nhập: <b>${ph.nhap != null ? ph.nhap : x.c} ${u}</b> — đã chuyển toàn bộ vào khu vực hàng chờ xử lý.</div>`;
    const r = x.ret;
    const pt = r ? `<div class="m45-doc" style="font-size:.78rem">PHIẾU NHẬN THUỐC KHÁCH HÀNG TRẢ LẠI (bước 5)<br>Khách hàng: <b>${esc(r.name)}</b> — ${esc(r.addr || '')} · Theo hoá đơn ${esc(r.inv)} · Số lượng trả lại: <b>${r.qty} ${u}</b> lô ${x.L1}</div>`
      : `<div class="m45-doc" style="font-size:.78rem">Chưa có khách hàng nào trả lại thuốc thuộc lô ${x.L1}.</div>`;
    return `<details class="m5-docs" open><summary>📂 Chứng từ trên phần mềm để đối chiếu khi ghi sổ (bấm để thu gọn)</summary>
      <div class="m5-docs-b"><div><b>🗂️ Thẻ kho — ${dn(x.it)}, lô ${x.L1}</b>${kho}</div>${x.has ? bb + pt : ''}
      <small class="goi-y" style="color:#6b7a90">Tự tính các cột số lượng từ chứng từ: Mua = tổng đã nhập về (kể cả hàng chưa kiểm nhập) · Bán = tổng đã bán · Còn lại = số đang có tại nhà thuốc · Thu hồi từ KH = số khách đã trả.</small></div></details>`;
  }
  function renderBook5(x){
    const P = posPanel, sold = soldL1(x).reduce((s, v) => s + v.qty, 0);
    const want = x.has ? { buy: x.a + x.c + sold, sell: sold, left: x.a + x.c, back: x.ret ? x.ret.qty : 0 } : { buy: 0, sell: 0, left: 0, back: 0 };
    const XL = ['Biệt trữ ở khu hàng chờ xử lý, trả lại nhà cung cấp / công ty sản xuất theo quy định','Bán hết số còn lại rồi mới báo cáo','Không cần xử lý'];
    const XL0 = 'Nhà thuốc không nhập lô thuốc này — lưu công văn, không có thuốc phải thu hồi';
    const n = k => `<input type="number" min="0" data-n="${k}" style="width:52px">`;
    P.innerHTML = `<div class="pos-task">📒 <b>Bước 6: Ghi sổ theo dõi thuốc đình chỉ lưu hành</b> (phụ lục 2, mẫu 4).${x.has ? '' : '<br><small>Nhà thuốc không có lô thuốc bị thu hồi → theo quy trình chuyển thẳng tới bước ghi sổ.</small>'}</div>
      ${cvHtml(x)}
      ${m5Docs(x)}
      <div style="overflow-x:auto;margin-top:8px"><table class="pos-table" style="font-size:.74rem;min-width:900px"><thead>
        <tr><th rowspan="2">STT</th><th rowspan="2">Số, ngày tháng của công văn</th><th rowspan="2">Thuốc bị thu hồi (tên, nồng độ/hàm lượng, SĐK)</th><th rowspan="2">Số lô, hạn dùng</th><th rowspan="2">Công ty SX</th><th colspan="4">Số lượng (${x.it.unit})</th><th rowspan="2">Khách hàng trả lại</th><th rowspan="2">Xử lý của cơ sở</th></tr>
        <tr><th>Mua</th><th>Bán</th><th>Còn lại</th><th>Thu hồi từ KH</th></tr></thead><tbody><tr>
        <td>1</td><td><input type="text" id="m5Cv" style="width:200px" placeholder="Số công văn, ngày tháng" aria-label="Số, ngày tháng của công văn"></td>
        <td>${dn(x.it)}<br><small>SĐK ${esc(x.reg)}</small></td><td>${x.L1}<br>${fmtD(x.hd)}</td><td>${esc(x.maker)}</td>
        <td>${n('buy')}</td><td>${n('sell')}</td><td>${n('left')}</td><td>${n('back')}</td>
        <td><select id="m5Who" style="max-width:150px"><option value="">— chọn —</option><option value="-">Không có</option>${x.sales.map(s => `<option>${esc(s.name)}</option>`).join('')}</select></td>
        <td><select id="m5Xl" style="max-width:220px"><option value="">— chọn —</option>${shuffle([...XL, XL0]).map(o => `<option>${esc(o)}</option>`).join('')}</select></td></tr></tbody></table></div>
      <label style="display:block;margin-top:6px">Người nhận / người ghi sổ: <input type="text" id="m5Rcv" style="width:200px" placeholder="họ tên của bạn"></label>
      <button type="button" class="pos-btn" id="m5BookOk">📝 Ghi sổ</button><div class="pos-err"></div>`;
    document.getElementById('m5BookOk').addEventListener('click', () => {
      const err = errOf(P);
      if(!norm(document.getElementById('m5Cv').value).replace(/\s/g, '').includes(norm(x.cv.split('/')[0]))){   // nhiều bạn chỉ gõ ngày: nói rõ là còn thiếu số
        const v = document.getElementById('m5Cv').value.trim();
        err.textContent = '⚠️ ' + (!v ? 'Chưa ghi số công văn' : /^\D*\d{1,2}\s*[\/\-.]?\s*\d{1,2}\s*[\/\-.]?\s*\d{4}$/.test(v) ? 'Mới có ngày, còn thiếu số công văn' : 'Số công văn chưa đúng') + ' — xem dòng "Số: …" ở đầu công văn.'; return; }
      const lab = { buy:'Mua', sell:'Bán', left:'Còn lại', back:'Thu hồi từ KH' };
      for(const k of Object.keys(want)){
        const v = P.querySelector(`[data-n="${k}"]`).value;
        if(v === '' || Number(v) !== want[k]){ err.textContent = `⚠️ Cột "${lab[k]}" chưa đúng — ${k === 'buy' ? 'số đã nhập = đã bán + còn lại (kể cả hàng chưa kiểm nhập).' : k === 'sell' ? 'xem lịch sử bán lô bị thu hồi.' : k === 'left' ? 'số đã đưa vào khu hàng chờ xử lý.' : 'số khách hàng đã trả lại.'}`; return; }
      }
      const who = document.getElementById('m5Who').value;
      if(x.ret ? who !== x.ret.name : who !== '-'){ err.textContent = '⚠️ Cột "Khách hàng trả lại" chưa đúng.'; return; }
      if(document.getElementById('m5Xl').value !== (x.has ? XL[0] : XL0)){ err.textContent = '⚠️ Cột "Xử lý của cơ sở" chưa phù hợp.'; return; }
      if(!norm(document.getElementById('m5Rcv').value)){ err.textContent = '⚠️ Ghi tên người nhận / người ghi sổ.'; return; }
      if(!x.has){ x.step = 'done'; save5(x); finish5(); return; }
      x.step = 'ncc'; save5(x); renderThuHoi();
    });
  }
  function finish5(){
    bumpCount(5);
    const x = get5();
    const msg = x.has ? '🎉 Hoàn thành nhiệm vụ 5: đã xử lý thuốc bị thu hồi đúng quy trình 7 bước.' : '🎉 Hoàn thành nhiệm vụ 5: nhà thuốc không có lô bị thu hồi, đã lưu công văn và ghi sổ.';
    posPanel.innerHTML = `<div class="pos-soon" style="color:#1f7a3d">${msg}</div>`;
    pmZoneLabel.textContent = msg; after();
  }

  /* =============================== NỐI VÀO app.js =============================== */
  window.m45Count = count;
  window.m45ActiveN = () => active(get5()) && m5Unlocked() ? 5 : active(get4()) && m4Unlocked() ? 4 : 0;
  window.m45Hint = n => n === 4 ? m4Hint() : m5Hint();
  window.m45LockText = n => n === 4 ? m4LockText() : m5LockText();
  window.m45Unlocked = n => n === 4 ? m4Unlocked() : m5Unlocked();
  window.m45Doing = n => n === 4 ? m4Unlocked() && active(get4()) : m5Unlocked() && active(get5());
  window.m45Mo = n => n === 4 ? m4Unlocked() : m5Unlocked();
  window.m45Dung = n => (n === 4 ? save4 : save5)({ step:'idle', bo:true });   // dừng lượt luyện lại (app.js › ttDungLuot)
  window.m45Click = n => {
    const busy = window.ttBusyOther ? window.ttBusyOther(n) : 0;   // học viên: mỗi lúc 1 nhiệm vụ
    if(busy){ pmZoneLabel.textContent = window.ttBusyMsg(busy); return; }
    if(n === 4){ const x = get4(); if(m4Unlocked() && !active(x)) startM4(); }
    else { const x = get5(); if(m5Unlocked() && !active(x)) startM5(); }
    pmZoneLabel.textContent = window.m45Hint(n);
    after();
  };
  window.m45MissionLi = (n, name) => {
    const unl = n === 4 ? m4Unlocked() : m5Unlocked();
    const prev = n === 4 ? m3Count() : count(4);
    if(!unl) return mgMissionLi(n, name, 'lock', { lock: prev < 1 ? `Xong nhiệm vụ ${n - 1} để mở` : 'Chờ giảng viên mở khoá', title: window.m45LockText(n) });
    const x = n === 4 ? get4() : get5();
    return mgMissionLi(n, name, x.step === 'idle' ? 'idle' : x.step === 'done' ? 'done' : 'doing', { count: count(n) });
  };
  // Giảng viên test: dựng sẵn trạng thái nhiệm vụ 4/5 tại bước `idx` (chỉ số trong bảng các bước, xem m45Steps); không cộng số lần luyện tập.
  window.m45Idle = except => {
    if(except !== 4){ const x = get4(); if(active(x)) save4({ ...x, step:'idle' }); }
    if(except !== 5){ const x = get5(); if(active(x)) save5({ ...x, step:'idle' }); }
  };
  window.m45Jump = (n, idx) => {
    if(n === 4){
      startM4();
      const x = get4(), msg = [];
      if(idx >= 1) x.step = 'group';
      if(idx >= 2) x.step = 'count';
      if(idx >= 4){
        x.step = 'report'; x.seen = { rx: true, otc: true };
        x.items.forEach(it => { x.rec[it.key] = { qty: it.tonThuc, exp: it.expKind, cq: it.bad ? 'bad' : 'ok' }; });
      }
      if(idx >= 5){
        if(!x.items.some(it => it.expKind === 'exp' || it.bad)){ const it = x.items[0]; it.exp = addM(-2); it.expKind = 'exp'; x.rec[it.key].exp = 'exp'; msg.push('Đã gắn 1 thuốc hết hạn để có hàng cần đưa vào khu chờ xử lý.'); }
        x.step = 'dispose';
      }
      save4(x);
      return msg.join(' ');
    }
    // nhiệm vụ 5: cần lượt CÓ lô bị thu hồi để thử được các bước sau
    let tries = 0;
    do { startM5(); } while(idx >= 1 && !get5().has && ++tries < 30);
    const x = get5();
    if(idx >= 1){ x.phys = { tu: x.a, nhap: x.c }; x.step = 'notice'; }
    if(idx >= 2){ x.step = 'stop'; x.note = `THÔNG BÁO THU HỒI THUỐC\n${x.brand}\n${x.strength}\nSố lô: ${x.L1} · HD: ${fmtD(x.hd)}\nNSX: ${x.maker}`; }
    if(idx >= 3) x.step = 'customers';
    if(idx >= 4){ const s = soldL1(x)[0]; x.ret = { name: s.name, addr: s.addr, inv: s.inv, qty: 1 }; x.step = 'ret'; }
    if(idx >= 5) x.step = 'book';
    if(idx >= 6) x.step = 'ncc';
    save5(x);
    return '';
  };
  window.m45Steps = (n, step) => {
    if(n === 4){
      if(!m4Unlocked()) return null;
      const x = get4(), ord = { idle:0, book:0, group:1, count:2, report:4, dispose:5, done:6 };
      let cur = ord[x.step] != null ? ord[x.step] : 0;
      const out = step([
        ['Lập sổ kiểm kê và kiểm soát chất lượng định kỳ đúng mẫu', 'Quầy thu ngân → máy tính → tab Kiểm kê'],
        ['Phân nhóm sản phẩm: ngành hàng, nhóm tác dụng dược lý', 'Tab Kiểm kê'],
        [`Kiểm kê số lượng thực tế ở tủ thuốc${x.step === 'count' ? ` (đã xong ${['rx','otc'].filter(m => x.seen && x.seen[m]).length}/2 tủ)` : ''}`, 'Vào tủ kê đơn, tủ không kê đơn trên sơ đồ'],
        ['Kiểm soát chất lượng: hạn dùng và cảm quan, ghi sổ', 'Làm cùng lúc khi kiểm kê ở tủ'],
        ['Báo cáo sau kiểm kê: cận hạn, hết hạn, không đạt, chênh lệch và nguyên nhân', 'Tab Kiểm kê — mở lịch sử xuất – nhập để tìm nguyên nhân'],
        ['Đưa sản phẩm hết hạn, không đạt vào khu vực hàng chờ xử lý', 'Khu vực hàng chờ xử lý'],
      ], x.step === 'count' ? 2 : cur);
      return out;
    }
    if(!m5Unlocked()) return null;
    const x = get5(), ord = { idle:0, check:0, notice:1, stop:2, quarantine:2, customers:3, ret:4, book:5, ncc:6, done:7 };
    const out = step([
      [`Kiểm tra nhà thuốc có nhập thuốc phải thu hồi hay không${x.step === 'check' && x.it ? ` (đã kiểm tra thực tế ${physCount(x)}/2 nơi)` : ''}`, `Tab Thu hồi đọc công văn → kiểm tra thực tế ${x.it ? cabName(x).toLowerCase() : 'tủ thuốc'} và khu vực chờ kiểm nhập → chốt ở tab Thu hồi`],
      ['Viết thông báo thu hồi thuốc lên bảng thông tin', 'Bảng thông tin thuốc trên sơ đồ'],
      [`Ngừng nhập, ngừng bán: báo nhà cung cấp${x.step === 'quarantine' ? ' ✓' : ''}, đưa thuốc vào khu hàng chờ xử lý`, x.step === 'quarantine' ? 'Khu vực hàng chờ xử lý' : 'Tab Thu hồi'],
      ['Thông báo tới tất cả khách hàng đã mua thuốc bị thu hồi', 'Tab Thu hồi — lịch sử bán'],
      ['Xử lý khi khách hàng trả lại hàng thu hồi', 'Phòng tư vấn'],
      ['Ghi sổ theo dõi thuốc đình chỉ lưu hành', 'Tab Thu hồi'],
      ['Liên hệ nhà cung cấp để trả lại thuốc bị thu hồi', 'Tab Thu hồi'],
    ], ord[x.step] != null ? ord[x.step] : 0);
    if(x.step && x.step !== 'idle' && x.step !== 'check' && !x.has){ [1,2,3,4,6].forEach(i => { out[i].skip = true; out[i].t += ' — không có thuốc bị thu hồi, bỏ qua'; }); }
    return out;
  };
  // Tab của phần mềm bán hàng
  window.m45Tab = tab => { if(tab === 'kiemke'){ renderKiemKe(); return true; } if(tab === 'thuhoi'){ renderThuHoi(); return true; } return false; };
  window.m45WantTab = () => {
    const x5 = get5(), x4 = get4();
    if(active(x5) && m5Unlocked() && ['check','notice','stop','customers','book','ncc'].includes(x5.step)) return 'thuhoi';
    if(active(x4) && m4Unlocked() && ['book','group','report'].includes(x4.step)) return 'kiemke';
    return null;
  };
  /* ---------- NGƯỜI HỌC TỰ TÌM TỦ (29/12/2026, thầy Lâm) ----------
     Khi gợi ý đã ẩn (bậc 2, 3), bấm tủ trên sơ đồ không bày sẵn thuốc phải kiểm nữa mà vào màn tủ thật: người học tự
     xác định tủ, tìm đúng hộp rồi bấm vào hộp mới mở phần kiểm (nhiệm vụ 4: đếm, đọc nhãn, cảm quan; nhiệm vụ 5: đọc số lô). */
  const timLo = () => { const x = get5(); return tuTim(5) && x.step === 'check' && x.it && m5Unlocked() && !(x.phys && x.phys.tu != null) ? x : null; };
  const timKe = () => { const x = get4(); return tuTim(4) && x.step === 'count' && m4Unlocked() ? x : null; };
  window.m45Hop = rec => {
    const k = m1KeyOf(rec), x5 = timLo(), x4 = timKe();
    if(x5 && x5.it.key === k){ openPhys('tu'); return true; }
    const it = x4 && x4.items.find(o => o.key === k);
    if(it && !x4.rec[k]){ openShelf(it.cabinet, k); return true; }
    return false;
  };
  window.m45Can = mode => { const x5 = timLo(), x4 = timKe(); return [...(x5 ? [x5.it] : []), ...(x4 ? x4.items : [])].filter(it => noiDat(it) === mode).map(it => it.name); };
  window.m45Phieu = panel => {
    const x5 = timLo(), x4 = timKe(); if(!x5 && !x4) return false;
    if(m1CabNeed() > cartWindow){ cartWindow = tierCabinets(); applyCabinetVisibility(); }
    panel.innerHTML = x5 ? `<h5>📢 Kiểm tra thuốc bị thu hồi</h5><div class="m1-item"><span>${dn(x5.it)}<br><i style="opacity:.7">Số lô ${x5.L1} · HD ${fmtD(x5.hd)}</i></span></div>`
      : `<h5>📋 Kiểm kê: ${x4.items.filter(it => x4.rec[it.key]).length}/${x4.items.length} sản phẩm</h5>` + x4.items.map(it => `<div class="m1-item"><span>${x4.rec[it.key] ? '✅ ' : ''}${dn(it)}</span></div>`).join('');
    return true;
  };
  /* Số hộp ghi trên kệ phải khớp số hộp của nhiệm vụ đang làm */
  function khopKe(){
    const x5 = get5(), x4 = get4(), so = new Map();
    if(x4.step === 'count') x4.items.forEach(it => so.set(it.key, it.tonThuc));
    if(x5.step === 'check' && x5.it) so.set(x5.it.key, x5.a + x5.b);
    if(so.size) units.forEach(u => u.items.forEach(r => { const q = so.get(m1KeyOf(r)); if(q == null || !r._btn || Number(r._btn.dataset.qty) === q) return; r._btn.querySelector('.qty-badge')?.remove(); r._btn.classList.remove('out-of-stock'); applyStock(r._btn, q); }));
  }
  // Bấm khu vực trên sơ đồ
  window.m45Zone = zone => {
    const z = zone && zone.dataset.zone, x4 = get4(), x5 = get5();
    if(x5.step === 'check' && x5.it && m5Unlocked() && !physDone(x5)){
      if(!tuTim(5) && z === 'tu-' + x5.it.cabinet && !(x5.phys && x5.phys.tu != null)){ openPhys('tu'); return true; }
      if(zone.classList.contains('z-receive') && !(x5.phys && x5.phys.nhap != null)){ openPhys('nhap'); return true; }
    }
    if(!tuTim(4) && (z === 'tu-rx' || z === 'tu-otc') && x4.step === 'count' && m4Unlocked()){ openShelf(z === 'tu-otc' ? 'otc' : 'rx'); return true; }
    if(zone.classList.contains('z-process')){
      if(x5.step === 'quarantine' && m5Unlocked()){ openQuarantine(); return true; }
      if(x4.step === 'dispose' && m4Unlocked()){ openDispose(); return true; }
    }
    if(zone.classList.contains('z-board')){ openBoard(); return true; }
    if(zone.classList.contains('z-consult') && x5.step === 'ret' && m5Unlocked()){ openReturn(); return true; }
    return false;
  };
  // Nơi làm của bước đang đứng, dùng khi giảng viên thử thẳng một bước ('' = phải tự tìm tủ)
  window.m45Noi = n => n === 4 ? { book:'#zCashier', group:'#zCashier', report:'#zCashier', dispose:'.pm-zone.z-process' }[get4().step] || ''
    : { check:'#zCashier', notice:'.pm-zone.z-board', stop:'#zCashier', quarantine:'.pm-zone.z-process', customers:'#zCashier', ret:'.pm-zone.z-consult', book:'#zCashier', ncc:'#zCashier' }[get5().step] || '';
  // Làm sáng khu vực cần tới
  window.m45Highlight = () => {
    const x5 = get5(), x4 = get4();
    const on = q => document.querySelector(q)?.classList.add('m1-next');
    if(active(x5) && m5Unlocked() && x5.step === 'check' && x5.it && !physDone(x5)){
      on('#zCashier');
      if(!(x5.phys && x5.phys.tu != null)) on('.pm-zone.z-' + x5.it.cabinet);
      if(!(x5.phys && x5.phys.nhap != null)) on('.pm-zone.z-receive');
      return true;
    }
    if(active(x5) && m5Unlocked()){ on(x5.step === 'notice' ? '.pm-zone.z-board' : x5.step === 'quarantine' ? '.pm-zone.z-process' : x5.step === 'ret' ? '.pm-zone.z-consult' : '#zCashier'); return true; }
    if(active(x4) && m4Unlocked()){
      if(x4.step === 'count'){ ['rx','otc'].filter(m => !x4.seen[m] && x4.items.some(it => it.cabinet === m)).forEach(m => on('.pm-zone.z-' + m)); }
      else on(x4.step === 'dispose' ? '.pm-zone.z-process' : '#zCashier');
      return true;
    }
    return false;
  };
  khopKe(); after(); if(document.body.classList.contains('view-pharmacy')) renderM1Checklist();
})();
