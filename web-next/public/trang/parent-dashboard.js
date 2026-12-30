const TIER_LABEL = { bronze:'Đồng', silver:'Bạc', gold:'Vàng', sapphire:'Lam ngọc', ruby:'Hồng ngọc', diamond:'Kim cương' };

async function load() {
  const wrap = document.getElementById('wrap');
  try {
    const res = await fetch('/api/parent/dashboard', { credentials: 'same-origin' });
    if (res.status === 401) {
      wrap.innerHTML = `<div class="empty-state"><h3>Cần đăng nhập</h3><p>Hãy đăng nhập tài khoản phụ huynh để xem dashboard.</p><a class="btn" href="/login">Đăng nhập →</a></div>`;
      return;
    }
    if (!res.ok) throw new Error('http_' + res.status);
    const data = await res.json();
    render(data);
  } catch (e) {
    wrap.innerHTML = `<p style="color:var(--bad)">Lỗi tải: ${e.message}</p>`;
  }
}

function render(d) {
  const wrap = document.getElementById('wrap');
  if (!d.children || d.children.length === 0) {
    wrap.innerHTML = `
      <div class="empty-state">
        <h3>👶 Chưa có con nào được liên kết</h3>
        <p>Hãy liên kết tài khoản con với tài khoản phụ huynh của bạn để theo dõi việc học hằng ngày.</p>
        <a class="btn" href="/family">+ Liên kết con</a>
      </div>
    `;
    return;
  }

  let html = '<div class="children-grid">';
  for (const c of d.children) {
    html += renderChild(c);
  }
  html += '</div>';
  wrap.innerHTML = html;
}

function renderChild(c) {
  const eng = c.engagement || {};
  const lg = c.league || {};
  const sk = c.skills || {};
  const initial = (c.display_name || '?').charAt(0).toUpperCase();
  const tierIco = ({bronze:'🥉',silver:'🥈',gold:'🥇',sapphire:'💎',ruby:'🔴',diamond:'💠'})[lg.tier] || '🏅';
  const lastActiveDays = eng.lastActiveDate ? daysSince(eng.lastActiveDate) : null;
  const status = !eng.lastActiveDate ? '⏸️ Chưa hoạt động'
    : lastActiveDays === 0 ? '🟢 Hôm nay'
    : lastActiveDays === 1 ? '🟡 Hôm qua'
    : `🔴 ${lastActiveDays} ngày trước`;

  return `
    <div class="child-card">
      <div class="child-head">
        <div class="avatar">${initial}</div>
        <div class="info">
          <div class="name">${esc(c.display_name || c.username)}</div>
          <div class="meta">${roleLabel(c.role)} · ${esc(c.enrolled_domain || 'chưa chọn trường')} · ${status}</div>
        </div>
      </div>

      <div class="league-chip">${tierIco} ${TIER_LABEL[lg.tier] || 'Chưa xếp hạng'} · ${lg.week_xp || 0} XP tuần</div>

      <div class="stats-row">
        <div class="stat">
          <div class="lbl">Streak</div>
          <div class="val">🔥 ${eng.streak || 0}</div>
          <div class="sub">kỷ lục ${eng.longestStreak || 0}</div>
        </div>
        <div class="stat">
          <div class="lbl">Hearts</div>
          <div class="val">❤ ${eng.hearts ?? 0}/${eng.heartsMax || 5}</div>
          <div class="sub">${eng.hearts === eng.heartsMax ? 'đầy' : 'đang hồi'}</div>
        </div>
        <div class="stat">
          <div class="lbl">Quest</div>
          <div class="val">${eng.questsDone || 0}/${eng.questsTotal || 3}</div>
          <div class="sub">hôm nay</div>
        </div>
      </div>

      <div class="quest-mini">
        ${(eng.quests || []).map(q => {
          const pct = Math.min(100, Math.round((q.progress/q.target)*100));
          const done = q.progress >= q.target;
          return `<div class="q ${done ? 'done' : ''}" title="${esc(q.label)}"><div class="fill" style="width:${pct}%"></div></div>`;
        }).join('') || '<div class="q" style="opacity:.3"></div>'.repeat(3)}
      </div>

      <div class="mastery-section">
        <div class="label">Năng lực GDPT 2018</div>
        <div class="mastery-bar"><i style="width:${sk.overall_mastery_pct || 0}%"></i></div>
        <div class="mastery-meta">
          <span><b>${sk.earned || 0}/${sk.total || 207}</b> kỹ năng đã đạt</span>
          <span>Thành thạo <b>${sk.overall_mastery_pct || 0}%</b></span>
        </div>
        ${sk.top_competencies && sk.top_competencies.length > 0 ? `
          <div class="top-comp">
            ${sk.top_competencies.map(t => `
              <div class="comp">
                <span class="name">${esc(t.name)}</span>
                <span class="pct">${t.mastery_pct}%</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function roleLabel(r) { return ({pupil:'🎒 HS', student:'🎓 SV', teacher:'👨‍🏫 GV', admin:'👑 Admin'}[r] || r || ''); }
function daysSince(dateStr) {
  const d = new Date(dateStr + 'T00:00:00Z');
  const today = new Date(); today.setUTCHours(0,0,0,0);
  return Math.max(0, Math.floor((today - d) / 86400000));
}

load();
