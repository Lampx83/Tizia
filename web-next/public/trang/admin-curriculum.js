const $ = s => document.querySelector(s);
const gateMsg = $('#gate-msg'), edMsg = $('#ed-msg');

function showMsg(el, text, kind) { el.textContent = text; el.className = 'msg show ' + kind; }
function esc(s) { return String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])); }

// Kiểm tra quyền admin: gọi 1 route requireAdmin nhẹ. 401/403 → chặn.
(async () => {
  const r = await fetch('/api/auth/me', { credentials:'same-origin' });
  if (r.status === 401) { gateMsg.classList.add('show'); gateMsg.textContent = 'Cần đăng nhập admin. → /login'; return; }
  const me = (await r.json())?.user;
  if (!me || me.role !== 'admin') {
    gateMsg.classList.add('show');
    gateMsg.textContent = 'Trang này chỉ dành cho admin. Tài khoản hiện tại: ' + (me?.role || 'khách') + '.';
    document.querySelectorAll('button,input').forEach(b => b.disabled = true);
  }
})();

let current = null;   // scenario đang mở

async function loadModule() {
  const mod = $('#module-q').value.trim();
  if (!mod) return;
  $('#list').innerHTML = '<div class="hint">Đang nạp…</div>';
  try {
    const r = await fetch('/api/curriculum/module/' + encodeURIComponent(mod), { credentials:'same-origin' });
    const j = await r.json();
    const items = j.items || [];
    if (!items.length) { $('#list').innerHTML = '<div class="hint">Không có bài nào khớp mã "' + esc(mod) + '".</div>'; return; }
    $('#list').innerHTML = items.map(s =>
      `<div class="item" data-id="${esc(s.id)}">
        <span>${esc(s.title || s.id)}</span>
        <span class="id">${esc(s.id)}</span>
        <span>${s.questions?.length || 0} câu${s.lesson ? ' · 📖' : ''}</span>
      </div>`).join('');
    $('#list').querySelectorAll('.item').forEach(el =>
      el.addEventListener('click', () => openId(el.dataset.id)));
  } catch (e) { $('#list').innerHTML = '<div class="hint">Lỗi: ' + esc(e.message) + '</div>'; }
}

async function openId(id) {
  try {
    const r = await fetch('/api/curriculum/' + encodeURIComponent(id), { credentials:'same-origin' });
    if (!r.ok) { showMsg(edMsg, 'Không tìm thấy ' + id, 'err'); return; }
    const j = await r.json();
    current = j.item;
    $('#ed-id').textContent = current.id;
    const src = current.__source;
    $('#ed-src').textContent = 'trong DB';
    $('#json').value = JSON.stringify(current, null, 2);
    $('#editor').classList.add('on');
    edMsg.className = 'msg';
    $('#editor').scrollIntoView({ behavior:'smooth' });
  } catch (e) { showMsg(edMsg, 'Lỗi: ' + e.message, 'err'); }
}

async function save() {
  let sc;
  try { sc = JSON.parse($('#json').value); }
  catch (e) { showMsg(edMsg, 'JSON không hợp lệ: ' + e.message, 'err'); return; }
  if (!sc.id || sc.id !== current.id) { showMsg(edMsg, 'Không được đổi id (' + current.id + ').', 'err'); return; }
  try {
    const r = await fetch('/api/curriculum/' + encodeURIComponent(sc.id), {
      method:'PUT', credentials:'same-origin',
      headers:{'Content-Type':'application/json'}, body: JSON.stringify(sc),
    });
    const j = await r.json();
    if (!r.ok) { showMsg(edMsg, 'Lỗi lưu: ' + (j.message || j.error || r.status), 'err'); return; }
    showMsg(edMsg, '✓ Đã lưu. HS sẽ thấy bản mới ngay lần vào kế tiếp (source=admin).', 'ok');
  } catch (e) { showMsg(edMsg, 'Lỗi mạng: ' + e.message, 'err'); }
}

async function del() {
  if (!current || !confirm('Ẩn bài "' + current.id + '" khỏi HS? (soft-delete, khôi phục được)')) return;
  const r = await fetch('/api/curriculum/' + encodeURIComponent(current.id), { method:'DELETE', credentials:'same-origin' });
  const j = await r.json();
  if (r.ok) showMsg(edMsg, '✓ Đã ẩn ' + current.id + '. Chạy seed lại để khôi phục (hoặc set active=1).', 'ok');
  else showMsg(edMsg, 'Lỗi: ' + (j.error || r.status), 'err');
}

$('#load-module').addEventListener('click', loadModule);
$('#module-q').addEventListener('keydown', e => { if (e.key === 'Enter') loadModule(); });
$('#load-id').addEventListener('click', () => { const id = $('#id-q').value.trim(); if (id) openId(id); });
$('#id-q').addEventListener('keydown', e => { if (e.key === 'Enter') { const id = e.target.value.trim(); if (id) openId(id); } });
$('#save').addEventListener('click', save);
$('#del').addEventListener('click', del);
$('#reseed').addEventListener('click', () =>
  showMsg(edMsg, 'Để khôi phục bản gốc: gỡ row admin trong DB rồi chạy seed-curriculum.mjs. (Nút này chỉ nhắc — chưa tự động hoá để tránh mất bản sửa nhầm.)', 'ok'));
