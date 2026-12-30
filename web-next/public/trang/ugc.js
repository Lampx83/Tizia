let currentSubject = '';
let playState = null;

async function load() {
  const grid = document.getElementById('grid');
  try {
    const r = await fetch('/api/ugc/quests?subject=' + encodeURIComponent(currentSubject) + '&limit=30');
    const data = await r.json();
    if (!data.items || data.items.length === 0) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
        <p>Chưa có quest nào trong mục này.</p>
        <a href="/ugc/create" style="display:inline-block;padding:10px 22px;background:var(--accent);color:#1e293b;border-radius:12px;font-weight:700;text-decoration:none">+ Tạo quest đầu tiên</a>
      </div>`;
      return;
    }
    grid.innerHTML = data.items.map(q => `
      <div class="quest-card" data-id="${q.id}">
        <div class="title">${esc(q.title)}</div>
        <div class="desc">${esc(q.description || '— không có mô tả —')}</div>
        <div class="tags">
          ${q.subject_tag ? `<span class="tag">${esc(q.subject_tag)}</span>` : ''}
          ${q.grade_tag ? `<span class="tag">Lớp ${esc(q.grade_tag)}</span>` : ''}
          <span class="tag">${q.questions.length} câu</span>
        </div>
        <div class="meta">
          <div class="creator">
            <span class="ava">${esc((q.creator.name||'?').charAt(0).toUpperCase())}</span>
            ${esc(q.creator.name || '?')}
          </div>
          <div>▶ <b>${q.plays}</b></div>
          <div>❤ <b>${q.likes}</b></div>
        </div>
      </div>
    `).join('');
    grid.querySelectorAll('.quest-card').forEach(c => {
      c.addEventListener('click', () => openPlay(Number(c.dataset.id)));
    });
  } catch (e) {
    grid.innerHTML = `<p style="color:var(--bad);grid-column:1/-1">Lỗi: ${e.message}</p>`;
  }
}

async function openPlay(id) {
  try {
    const r = await fetch('/api/ugc/quests/' + id);
    const data = await r.json();
    if (!data.quest) return;
    playState = {
      quest: data.quest,
      cur: 0,
      answers: [],
      finished: false,
    };
    document.getElementById('play-bg').classList.add('open');
    renderPlay();
  } catch {}
}

function renderPlay() {
  const p = playState;
  const el = document.querySelector('[data-play]');
  if (p.finished) return renderResult();
  const q = p.quest.questions[p.cur];
  const pips = p.quest.questions.map((_, i) => {
    const cls = i < p.cur ? 'done' : i === p.cur ? 'cur' : '';
    return `<div class="pip ${cls}"></div>`;
  }).join('');
  el.innerHTML = `
    <h2>${esc(p.quest.title)}</h2>
    <div class="meta-row">Câu ${p.cur+1}/${p.quest.questions.length} · By ${esc(p.quest.creator.name||'?')}</div>
    <div class="progress">${pips}</div>
    <div class="q-text">${esc(q.text)}</div>
    <div>
      ${q.options.map((o, i) => `
        <label class="opt" data-i="${i}">
          <input type="radio" name="opt" value="${i}" style="margin-right:8px"> ${esc(o)}
        </label>
      `).join('')}
    </div>
    <div class="actions">
      <button class="submit" data-next disabled>${p.cur === p.quest.questions.length - 1 ? '✓ Hoàn tất' : 'Câu kế →'}</button>
      <button class="close" data-close>Bỏ</button>
    </div>
  `;
  el.querySelectorAll('.opt').forEach(o => {
    o.addEventListener('click', () => {
      el.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
      o.classList.add('sel');
      o.querySelector('input').checked = true;
      p.selected = Number(o.dataset.i);
      el.querySelector('[data-next]').disabled = false;
    });
  });
  el.querySelector('[data-next]').addEventListener('click', () => {
    p.answers.push(p.selected);
    p.selected = null;
    if (p.cur + 1 < p.quest.questions.length) {
      p.cur++;
      renderPlay();
    } else {
      submitPlay();
    }
  });
  el.querySelector('[data-close]').addEventListener('click', closePlay);
}

async function submitPlay() {
  try {
    const r = await fetch('/api/ugc/quests/' + playState.quest.id + '/play', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ answers: playState.answers }), credentials:'same-origin',
    });
    const data = await r.json();
    playState.result = data;
    playState.finished = true;
    renderResult();
    try { window.__tziaEngagementHud?.refresh(); } catch {}
  } catch (e) {
    alert('Lỗi nộp bài: ' + e.message);
  }
}

function renderResult() {
  const r = playState.result;
  document.querySelector('[data-play]').innerHTML = `
    <div class="result">
      <h2>${esc(playState.quest.title)}</h2>
      <div class="score">${r.score}%</div>
      <p style="color:var(--text-soft)">Em đúng ${r.correct}/${r.total} câu</p>
      ${(r.reward.coin > 0 || r.reward.xp > 0)
        ? `<div class="reward">+${r.reward.coin} 🪙 · +${r.reward.xp} ✨</div>`
        : `<p style="color:var(--text-soft)">Đạt < 50% — không có thưởng. Thử lại nhé!</p>`}
      <div class="actions" style="justify-content:center">
        <button class="submit" data-like>❤ Thích quest</button>
        <button class="close" data-close>Đóng</button>
      </div>
    </div>
  `;
  document.querySelector('[data-like]').addEventListener('click', async () => {
    await fetch('/api/ugc/quests/' + playState.quest.id + '/like', { method:'POST', credentials:'same-origin' });
    closePlay();
    load();
  });
  document.querySelector('[data-close]').addEventListener('click', closePlay);
}

function closePlay() {
  document.getElementById('play-bg').classList.remove('open');
  playState = null;
}

document.getElementById('filters').addEventListener('click', (e) => {
  const f = e.target.closest('.filter');
  if (!f) return;
  document.querySelectorAll('.filter').forEach(x => x.classList.remove('cur'));
  f.classList.add('cur');
  currentSubject = f.dataset.subject;
  load();
});
document.getElementById('play-bg').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closePlay();
});

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

load();
