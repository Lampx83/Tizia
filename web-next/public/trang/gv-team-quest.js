let currentClass = '';

async function init() {
  try {
    const r = await fetch('/api/teacher/classes', { credentials:'same-origin' });
    if (r.status === 403) {
      document.getElementById('cls').innerHTML = `<div class="empty">Chức năng chỉ dành cho GV/Admin.</div>`;
      return;
    }
    const d = await r.json();
    if (!d.classes || d.classes.length === 0) {
      document.getElementById('cls').innerHTML = `<div class="empty">Chưa có lớp nào.</div>`;
      return;
    }
    document.getElementById('cls').innerHTML = d.classes.map((c, i) => `
      <div class="c ${i===0 ? 'cur' : ''}" data-code="${esc(c.code)}">${esc(c.name)} (${esc(c.code)})</div>
    `).join('');
    currentClass = d.classes[0].code;
    document.getElementById('cls').addEventListener('click', (e) => {
      const el = e.target.closest('.c');
      if (!el) return;
      document.querySelectorAll('.class-picker .c').forEach(x => x.classList.remove('cur'));
      el.classList.add('cur');
      currentClass = el.dataset.code;
      loadAll();
    });
    await loadAll();
  } catch (e) {
    document.getElementById('cls').innerHTML = `<div class="empty">Lỗi: ${e.message}</div>`;
  }
}

async function loadAll() {
  await Promise.all([loadActive(), loadLeaderboard()]);
}

async function loadActive() {
  try {
    const r = await fetch('/api/teacher/team-quest/active?class_code=' + encodeURIComponent(currentClass), { credentials:'same-origin' });
    const d = await r.json();
    if (!d.items || d.items.length === 0) {
      document.getElementById('active').innerHTML = `<div class="empty">Chưa có quest nào — hãy tạo!</div>`;
      return;
    }
    document.getElementById('active').innerHTML = d.items.map(q => {
      const pct = Math.min(100, Math.round((q.total_xp / q.target_xp) * 100));
      const daysLeft = Math.max(0, Math.ceil((q.ends_at - Date.now()) / 86400_000));
      return `
        <div class="quest-card">
          <div class="title">${esc(q.title)}</div>
          <div class="meta">${esc(q.description || '')} · <b>${q.contrib_count}</b> HS đã đóng góp · Còn <b>${daysLeft}</b> ngày</div>
          <div class="progress-bar ${pct>=100?'done':''}">
            <i style="width:${pct}%"></i>
            <div class="lbl">${q.total_xp} / ${q.target_xp} XP (${pct}%)</div>
          </div>
          <div class="reward-chip">Reward: +${q.reward_coin}🪙 +${q.reward_xp}✨ mỗi HS</div>
          <div class="contribs">
            <h4>🏅 Top đóng góp</h4>
            ${q.top_contributors.length === 0
              ? '<div class="empty" style="padding:10px">Chưa có ai đóng góp.</div>'
              : q.top_contributors.map((c, i) => `
                <div class="contrib-row">
                  <span class="rk">${i+1}</span>
                  <span class="nm">${esc(c.display_name || '?')}</span>
                  <span class="xp">${c.xp_contributed} XP</span>
                </div>
              `).join('')}
          </div>
        </div>
      `;
    }).join('');
  } catch (e) {
    document.getElementById('active').innerHTML = `<div class="empty">Lỗi: ${e.message}</div>`;
  }
}

async function loadLeaderboard() {
  try {
    const r = await fetch('/api/teacher/class/' + encodeURIComponent(currentClass) + '/leaderboard', { credentials:'same-origin' });
    const d = await r.json();
    if (!d.leaderboard || d.leaderboard.length === 0) {
      document.getElementById('lb').innerHTML = `<div class="empty">Chưa có HS nào hoạt động.</div>`;
      return;
    }
    document.getElementById('lb').innerHTML = d.leaderboard.map((u, i) => `
      <div class="lb-row">
        <span class="rk ${i===0?'top1':i===1?'top2':i===2?'top3':''}">${i+1}</span>
        <span class="nm">${esc(u.display_name || '?')}</span>
        <span class="stats">
          <span>🔥 <b>${u.streak}</b></span>
          <span>⭐ <b>${u.week_xp}</b> XP</span>
          <span>🎯 <b>${u.skills_earned}</b> kỹ năng</span>
        </span>
      </div>
    `).join('');
  } catch (e) {
    document.getElementById('lb').innerHTML = `<div class="empty">Lỗi: ${e.message}</div>`;
  }
}

document.getElementById('create').addEventListener('click', async () => {
  const body = {
    class_code: currentClass,
    title: document.getElementById('t-title').value.trim(),
    description: document.getElementById('t-desc').value.trim(),
    target_xp: Number(document.getElementById('t-target').value),
    duration_days: Number(document.getElementById('t-days').value),
    reward_coin: Number(document.getElementById('t-coin').value),
    reward_xp: Number(document.getElementById('t-xp').value),
  };
  if (!body.title) return alert('Hãy nhập tiêu đề');
  const r = await fetch('/api/teacher/team-quest', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify(body), credentials:'same-origin',
  });
  const d = await r.json();
  if (!d.ok) return alert(d.error || 'Lỗi');
  document.getElementById('t-title').value = '';
  document.getElementById('t-desc').value = '';
  loadActive();
});

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
init();
