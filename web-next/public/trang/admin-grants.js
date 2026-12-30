  import { DOMAIN_META } from '/js/engine/domain.js';

  function toast(msg, isErr = false) {
    const t = document.getElementById('toast');
    t.className = 'toast show' + (isErr ? ' err' : '');
    t.textContent = msg;
    setTimeout(() => t.classList.remove('show'), 2600);
  }

  async function csrf() {
    try { return (await (await fetch('/api/csrf', { credentials: 'include' })).json()).token; }
    catch { return null; }
  }
  async function api(method, url, body) {
    const tok = await csrf();
    const opts = { method, credentials: 'include', headers: { 'Content-Type': 'application/json' } };
    if (tok) opts.headers['X-CSRF-Token'] = tok;
    if (body) opts.body = JSON.stringify(body);
    const r = await fetch(url, opts);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.message || j.error || `HTTP ${r.status}`);
    }
    return r.json();
  }

  // Build domain select
  const sel = document.getElementById('domainSel');
  sel.innerHTML = DOMAIN_META.map(d => {
    const tag = d.status === 'ready' ? 'mở' : d.status === 'preview' ? 'preview' : '🔒 khoá';
    return `<option value="${d.id}">${d.icon} ${d.name} · ${tag}</option>`;
  }).join('');

  // Search users
  let cachedUsers = [];
  const userInput = document.getElementById('userSearch');
  const userList = document.getElementById('userList');
  async function loadUsers() {
    try {
      const j = await (await fetch('/api/admin/users?limit=500', { credentials: 'include' })).json();
      cachedUsers = j.users || [];
      userList.innerHTML = cachedUsers.map(u =>
        `<option value="${u.username}">${u.display_name || u.username} · ${u.role}</option>`).join('');
    } catch (e) { toast('Không tải được danh sách user: ' + e.message, true); }
  }

  // Grant button
  document.getElementById('grantBtn').onclick = async () => {
    const username = userInput.value.trim();
    const u = cachedUsers.find(x => x.username === username);
    if (!u) { toast('Không tìm thấy user "' + username + '"', true); return; }
    const domain_id = sel.value;
    const dateStr = document.getElementById('expiresAt').value;
    const expires_at = dateStr ? new Date(dateStr).getTime() : null;
    const note = document.getElementById('note').value.trim() || null;
    try {
      await api('POST', `/api/admin/users/${u.id}/grant-domain`,
        { domain_id, expires_at, note });
      toast(`✅ Đã cấp quyền "${domain_id}" cho ${u.username}`);
      userInput.value = ''; document.getElementById('note').value = '';
      document.getElementById('expiresAt').value = '';
      refresh();
    } catch (e) { toast('Lỗi: ' + e.message, true); }
  };

  // List grants
  let allGrants = [];
  async function refresh() {
    try {
      const j = await (await fetch('/api/admin/domain-grants', { credentials: 'include' })).json();
      allGrants = j.grants || [];
      document.getElementById('grantCount').textContent = `(${allGrants.length})`;
      render();
    } catch (e) { toast('Không tải được grants: ' + e.message, true); }
  }
  function getDomainMeta(id) {
    return DOMAIN_META.find(d => d.id === id) || { name: id, icon: '❓', status: 'unknown' };
  }
  function fmtDate(ms) {
    if (!ms) return '—';
    const d = new Date(Number(ms));
    return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  function render() {
    const q = document.getElementById('filterInput').value.toLowerCase().trim();
    const filtered = q ? allGrants.filter(g => {
      const dm = getDomainMeta(g.domain_id);
      return [g.username, g.display_name, g.domain_id, dm.name, g.note].some(s =>
        String(s || '').toLowerCase().includes(q));
    }) : allGrants;
    if (!filtered.length) {
      document.getElementById('grantsTable').innerHTML = '<div class="empty">Chưa có grant nào' + (q ? ' khớp filter' : '') + '.</div>';
      return;
    }
    document.getElementById('grantsTable').innerHTML = `
      <table>
        <thead><tr><th>User</th><th>Trường</th><th>Cấp lúc</th><th>Hết hạn</th><th>Bởi</th><th>Ghi chú</th><th></th></tr></thead>
        <tbody>
          ${filtered.map(g => {
            const dm = getDomainMeta(g.domain_id);
            const statusBadge = `<span class="badge ${dm.status}">${dm.status}</span>`;
            return `<tr data-uid="${g.user_id}" data-did="${g.domain_id}">
              <td class="user">
                <b>${escapeHtml(g.display_name || g.username || '?')}</b>
                <div class="sub">@${escapeHtml(g.username || '')} · ${escapeHtml(g.role || '')}</div>
              </td>
              <td>${dm.icon} ${escapeHtml(dm.name)} ${statusBadge}</td>
              <td>${fmtDate(g.granted_at)}</td>
              <td>${g.expires_at ? fmtDate(g.expires_at) : '<i style="color:var(--muted)">Vĩnh viễn</i>'}</td>
              <td>@${escapeHtml(g.granted_by_username || 'system')}</td>
              <td>${escapeHtml(g.note || '')}</td>
              <td class="actions"><button data-revoke>🗑 Thu hồi</button></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
    document.querySelectorAll('[data-revoke]').forEach(b => {
      b.onclick = async () => {
        const tr = b.closest('tr');
        const uid = tr.dataset.uid, did = tr.dataset.did;
        if (!confirm(`Thu hồi quyền "${did}" của user #${uid}?`)) return;
        try {
          await api('DELETE', `/api/admin/users/${uid}/grant-domain/${did}`);
          toast('✅ Đã thu hồi');
          refresh();
        } catch (e) { toast('Lỗi: ' + e.message, true); }
      };
    });
  }
  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  document.getElementById('filterInput').oninput = render;
  loadUsers();
  refresh();
