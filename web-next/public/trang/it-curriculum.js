  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const dom = new URLSearchParams(location.search).get('domain') || 'it';
  $('#back').href = `/space?b=lecture&domain=${encodeURIComponent(dom)}`;

  let YEARS = [];
  let cur = 1;
  function init() {
    $('#stairs').innerHTML = YEARS.map(y => `
      <div class="step${y.year===cur?' on':''}" data-y="${y.year}">
        <span class="num">${y.year}</span>
        <div class="yr">Năm ${y.year}</div>
        <div class="th">${esc(y.theme)}</div>
        <div class="mc">${(y.subjects||[]).length} môn học</div>
      </div>`).join('');
    $('#stairs').querySelectorAll('.step').forEach(s =>
      s.addEventListener('click', () => { cur = +s.dataset.y; init(); }));
    renderYear();
  }
  function renderYear() {
    const y = YEARS.find(x => x.year === cur); if (!y) return;
    $('#yearView').innerHTML = `
      <div class="yearHead">📅 Năm ${y.year} — ${esc(y.theme)} <small>· ${(y.subjects||[]).length} môn</small></div>
      <div class="subjects">
        ${(y.subjects||[]).map((s, i) => `
          <div class="subj" data-i="${i}">
            <h3>${esc(s.name)}</h3>
            <div class="goal">${esc(s.goal)}</div>
            <div class="cc">📖 ${(s.chapters||[]).length} chương · bấm để xem →</div>
          </div>`).join('')}
      </div>`;
    $('#yearView').querySelectorAll('.subj').forEach(el =>
      el.addEventListener('click', () => openSubject(y.subjects[+el.dataset.i])));
  }
  function openSubject(s) {
    $('#mTitle').textContent = s.name;
    $('#mGoal').textContent = s.goal || '';
    $('#mBody').innerHTML = (s.chapters || []).map((c, i) => `
      <div class="chap${i===0?' open':''}" data-c="${i}">
        <div class="chap-h"><span class="ci">Chương ${i+1}</span> ${esc(c.title)} <span class="caret">▶</span></div>
        <div class="chap-b">
          ${c.theory ? `<div class="lbl">📘 Lý thuyết</div><div class="theory">${esc(c.theory)}</div>` : ''}
          ${c.example ? `<div class="lbl">💻 Ví dụ</div><pre class="code">${esc(c.example)}</pre>` : ''}
          ${(c.resources && c.resources.length) ? `<div class="lbl">🔗 Tài nguyên</div><div class="res">${
            c.resources.map(rs => `<a href="${esc(rs.url)}" target="_blank" rel="noopener" title="${esc(rs.label)}">🔗 ${esc((rs.url||'').replace(/^https?:\/\//,'').split('/')[0] || rs.label)}</a>`).join('')
          }</div>` : ''}
        </div>
      </div>`).join('');
    $('#mBody').querySelectorAll('.chap-h').forEach(h =>
      h.addEventListener('click', () => h.parentElement.classList.toggle('open')));
    $('#modal').classList.add('show');
  }
  $('#mClose').addEventListener('click', () => $('#modal').classList.remove('show'));
  $('#modal').addEventListener('click', e => { if (e.target === $('#modal')) $('#modal').classList.remove('show'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').classList.remove('show'); });

  // Tải chương trình rồi khởi tạo (đặt CUỐI để mọi hàm + biến đã sẵn sàng).
  try {
    const r = await fetch('/api/content/it-program', { credentials:'same-origin' });
    const j = await r.json();
    YEARS = (j.items || []).slice().sort((a,b)=> (a.year||0)-(b.year||0));
  } catch (e) { /* fallthrough */ }
  if (!YEARS.length) $('#yearView').innerHTML = '<div class="err">Chưa tải được chương trình. Vui lòng thử lại sau.</div>';
  else init();
