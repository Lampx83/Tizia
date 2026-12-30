async function load() {
  try {
    const [statsRes, mineRes] = await Promise.all([
      fetch('/api/ugc/me/stats', { credentials:'same-origin' }),
      fetch('/api/ugc/mine', { credentials:'same-origin' }),
    ]);
    if (statsRes.ok) {
      const s = await statsRes.json();
      document.getElementById('s-q').textContent = s.quests || 0;
      document.getElementById('s-p').textContent = s.total_plays || 0;
      document.getElementById('s-l').textContent = s.total_likes || 0;
    }
    if (!mineRes.ok) {
      document.getElementById('list').innerHTML = `<div class="empty">Hãy đăng nhập.</div>`;
      return;
    }
    const data = await mineRes.json();
    if (!data.items || data.items.length === 0) {
      document.getElementById('list').innerHTML = `<div class="empty">
        <p>Chưa có quest nào.</p>
        <a href="/ugc/create" style="display:inline-block;padding:10px 22px;background:var(--accent);color:#1e293b;border-radius:12px;font-weight:700;text-decoration:none">+ Tạo quest đầu tiên</a>
      </div>`;
      return;
    }
    document.getElementById('list').innerHTML = data.items.map(q => `
      <div class="quest-row">
        <div class="info">
          <div class="nm">${esc(q.title)}</div>
          <div class="meta">${q.questions.length} câu · ${esc(q.subject_tag || '')}${q.grade_tag ? ' · Lớp ' + esc(q.grade_tag) : ''}</div>
        </div>
        <div class="stats-mini">
          <div>▶ <b>${q.plays}</b></div>
          <div>❤ <b>${q.likes}</b></div>
        </div>
      </div>
    `).join('');
  } catch (e) {
    document.getElementById('list').innerHTML = `<div class="empty" style="color:var(--bad)">Lỗi: ${e.message}</div>`;
  }
}
function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
load();
