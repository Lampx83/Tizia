let children = [];

async function init() {
  try {
    const [dash, weeks] = await Promise.all([
      fetch('/api/parent/dashboard', { credentials:'same-origin' }).then(r => r.json()),
      fetch('/api/parent/report/weeks', { credentials:'same-origin' }).then(r => r.json()),
    ]);
    children = dash.children || [];
    const sel = document.getElementById('child-sel');
    if (children.length === 0) {
      document.getElementById('report').innerHTML = `<div style="text-align:center;padding:40px">
        <p>Chưa có con nào được liên kết.</p>
        <a href="/family" style="padding:10px 22px;background:var(--accent);color:#1e293b;border-radius:12px;font-weight:700;text-decoration:none;display:inline-block">+ Liên kết con</a>
      </div>`;
      return;
    }
    sel.innerHTML = children.map(c => `<option value="${c.id}">${esc(c.display_name || c.username)}</option>`).join('');
    document.getElementById('week-sel').innerHTML = (weeks.weeks || []).map(w =>
      `<option value="${w.week_start}">${esc(w.label)} (${esc(w.week_start)})</option>`
    ).join('');
    sel.addEventListener('change', load);
    document.getElementById('week-sel').addEventListener('change', load);
    await load();
  } catch (e) {
    document.getElementById('report').innerHTML = `<p style="color:var(--bad);text-align:center">Lỗi: ${e.message}</p>`;
  }
}

async function load() {
  const cid = document.getElementById('child-sel').value;
  const week = document.getElementById('week-sel').value;
  try {
    const r = await fetch(`/api/parent/report/${cid}?week=${encodeURIComponent(week)}`, { credentials:'same-origin' });
    const data = await r.json();
    if (!data.ok) throw new Error(data.error);
    render(data.report);
  } catch (e) {
    document.getElementById('report').innerHTML = `<p style="color:var(--bad)">Lỗi: ${e.message}</p>`;
  }
}

function render(R) {
  document.getElementById('report').innerHTML = `
    <div class="head">
      <div class="logo">🦉</div>
      <div class="meta">
        <h2>Báo cáo tuần Tizia</h2>
        <div class="sub">Từ ${esc(R.week.start)} đến ${esc(R.week.end)}</div>
      </div>
      <div class="child">
        <div class="lbl">Học sinh</div>
        <div class="nm">${esc(R.child.name || R.child.username)}</div>
      </div>
    </div>

    <section>
      <h3><span class="ic">🔥</span> Engagement tuần</h3>
      <div class="stats-grid">
        <div class="stat good"><div class="v">🔥 ${R.engagement?.streak ?? 0}</div><div class="l">Streak ngày</div></div>
        <div class="stat"><div class="v">${R.engagement?.longest ?? 0}</div><div class="l">Streak kỷ lục</div></div>
        <div class="stat purple"><div class="v">${R.league?.tier?.icon ?? '🏅'}</div><div class="l">${esc(R.league?.tier?.label || 'Chưa xếp hạng')}</div></div>
        <div class="stat"><div class="v">${R.league?.week_xp ?? 0}</div><div class="l">XP tuần · Hạng ${R.league?.my_rank ?? '-'}</div></div>
      </div>
    </section>

    <section>
      <h3><span class="ic">📚</span> Hoạt động học tập</h3>
      <table class="activity-table">
        <thead><tr><th>Loại</th><th class="right">Số lượng</th><th class="right">Kết quả</th></tr></thead>
        <tbody>
          <tr><td>📝 Trắc nghiệm</td><td class="right">${R.activity.quiz_attempts}</td><td class="right">${R.activity.quiz_correct} đúng (${R.activity.quiz_accuracy}%)</td></tr>
          <tr><td>🎮 Mini-game (scenario)</td><td class="right">${R.activity.scenarios}</td><td class="right">TB ${R.activity.scenarios_avg_score}/100</td></tr>
          <tr><td>💻 Codelab (lập trình)</td><td class="right">${R.activity.codelab_submissions}</td><td class="right">${R.activity.codelab_accepted} accepted</td></tr>
        </tbody>
      </table>
    </section>

    <section>
      <h3><span class="ic">🎯</span> Năng lực GDPT 2018</h3>
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
        <div class="stat"><div class="v">${R.skills.earned}/${R.skills.total}</div><div class="l">Tổng kỹ năng</div></div>
        <div class="stat purple"><div class="v">${R.skills.overall_mastery_pct}%</div><div class="l">Mastery tổng</div></div>
        <div class="stat good"><div class="v">+${R.skills.new_this_week.length}</div><div class="l">Đạt mới tuần này</div></div>
      </div>
      ${R.skills.new_this_week.length > 0 ? `
        <div class="new-skills">${R.skills.new_this_week.map(n => `<span class="chip">✓ ${esc(n)}</span>`).join('')}</div>
      ` : ''}
      <div style="margin-top:16px">
        ${R.skills.top_comp.map(c => `
          <div class="top-comp-row">
            <span class="nm">${esc(c.name)}</span>
            <span style="font-size:11px;color:var(--text-soft)">${c.earned}/${c.total}</span>
            <span class="bar"><i style="width:${c.mastery}%"></i></span>
            <span class="pct">${c.mastery}%</span>
          </div>
        `).join('')}
      </div>
    </section>

    <section>
      <div class="tips">
        <h3 style="text-transform:none;letter-spacing:0;color:#9a3412;font-size:14px;margin-bottom:8px">
          💡 Nhận xét & gợi ý cho phụ huynh
        </h3>
        <ul>${R.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </section>

    <div class="signoff">
      Báo cáo được tạo bởi <b>Tizia</b> · ${new Date(Date.now() + 7*3600_000).toISOString().slice(0,10)}<br>
      Vũ trụ giáo dục ảo — tizia.vn
    </div>
  `;
}

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
init();
