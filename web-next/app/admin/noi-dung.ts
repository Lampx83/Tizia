// Phần thân trang /admin.
export const HTML = `
<header id="auth-header"></header>

<main id="app"><div class="loading">⏳ Đang tải dashboard…</div></main>

<!-- Modals -->
<div class="modal-bg" id="modal-bg">
  <div class="modal" id="modal-replyReq">
    <h3>💬 Trả lời yêu cầu HS</h3>
    <p class="sub">Lời nhắn sẽ được gửi qua 🔔 thông báo + lưu audit trail.</p>
    <div class="ctx" id="modal-ctx"></div>
    <div class="grp">
      <label>Trạng thái</label>
      <select id="modal-status">
        <option value="done">✓ Hoàn thành</option>
        <option value="reviewing">🔧 Đang xử lý</option>
        <option value="awaiting_user">⏳ Chờ HS bổ sung</option>
        <option value="rejected">✗ Từ chối</option>
      </select>
    </div>
    <div class="grp">
      <label>Lời nhắn cho HS (≥4 ký tự)</label>
      <textarea id="modal-msg" placeholder="Ví dụ: Em đã có game ghép vần tại /lop2-ghep-van. Chúc bé học vui!"></textarea>
    </div>
    <div class="actions">
      <button class="btn" id="modal-cancel">Huỷ</button>
      <button class="btn primary" id="modal-submit">📨 Gửi phản hồi</button>
    </div>
  </div>

  <div class="modal" id="modal-setRole" style="display:none">
    <h3>👥 Đổi vai trò người dùng</h3>
    <p class="sub" id="modal-role-sub"></p>
    <div class="grp">
      <label>Vai trò mới</label>
      <select id="modal-role">
        <option value="pupil">pupil — học sinh tiểu học/THCS</option>
        <option value="student">student — sinh viên đại học</option>
        <option value="teacher">teacher — giáo viên/giảng viên</option>
        <option value="admin">admin — quản trị toàn hệ thống</option>
      </select>
    </div>
    <div class="actions">
      <button class="btn" id="modal-role-cancel">Huỷ</button>
      <button class="btn primary" id="modal-role-submit">Đổi vai trò</button>
    </div>
  </div>

  <!-- Create user -->
  <div class="modal" id="modal-createUser" style="display:none">
    <h3>➕ Tạo người dùng mới</h3>
    <p class="sub">Admin có thể tạo trực tiếp account với mọi role (kể cả admin).</p>
    <div class="grp"><label>Username (3-32 ký tự a-z0-9_.-)</label><input id="cu-username" placeholder="vd: thanha"></div>
    <div class="grp"><label>Mật khẩu (≥6 ký tự)</label><input id="cu-password" type="text" placeholder="ít nhất 6 ký tự"></div>
    <div class="grp"><label>Tên hiển thị</label><input id="cu-display" placeholder="Họ và tên"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>Vai trò</label>
        <select id="cu-role">
          <option value="student" selected>student</option>
          <option value="pupil">pupil</option>
          <option value="teacher">teacher</option>
          <option value="admin">admin</option>
        </select>
      </div>
      <div class="grp"><label>Tuổi (tuỳ chọn)</label><input id="cu-age" type="number" min="3" max="100" placeholder="3-100"></div>
    </div>
    <div class="grp"><label>Email (tuỳ chọn)</label><input id="cu-email" type="email" placeholder="…@…"></div>
    <div class="actions">
      <button class="btn" id="cu-cancel">Huỷ</button>
      <button class="btn primary" id="cu-submit">➕ Tạo</button>
    </div>
  </div>

  <!-- Edit user -->
  <div class="modal" id="modal-editUser" style="display:none;max-height:88vh;overflow:auto">
    <h3>✏️ Chỉnh sửa người dùng</h3>
    <p class="sub" id="eu-sub"></p>
    <div class="grp"><label>Tên hiển thị</label><input id="eu-display"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>Email</label><input id="eu-email" type="email"></div>
      <div class="grp"><label>Tuổi</label><input id="eu-age" type="number" min="3" max="100"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>Vai trò</label><select id="eu-role">
        <option value="pupil">🎒 Học sinh (pupil)</option>
        <option value="student">🎓 Sinh viên (student)</option>
        <option value="teacher">👨‍🏫 Giảng viên (teacher)</option>
        <option value="admin">🛡️ Quản trị (admin)</option>
      </select></div>
      <div class="grp"><label>Gói cước</label><select id="eu-plan">
        <option value="free">Free</option>
        <option value="plus">Plus</option>
        <option value="pro">Pro</option>
      </select></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>Trường đang học</label><select id="eu-enrolled"></select></div>
      <div class="grp"><label>Lớp (HS · 1–12)</label><input id="eu-grade" type="number" min="1" max="12" placeholder="—"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>Ngành (SV)</label><input id="eu-major" placeholder="vd: it, pharmacy…"></div>
      <div class="grp"><label>Khoá (SV)</label><input id="eu-cohort" placeholder="vd: K65"></div>
    </div>
    <div class="grp"><label>Tên trường (HS/PH/ĐH đang theo)</label><input id="eu-school" placeholder="tên trường tự do"></div>
    <div class="actions">
      <button class="btn" id="eu-cancel">Huỷ</button>
      <button class="btn primary" id="eu-submit">💾 Lưu tất cả</button>
    </div>
    <div style="border-top:1px solid var(--border);margin:16px 0 12px"></div>
    <label style="font-size:12px;opacity:.6;display:block;margin-bottom:8px">Hành động khác</label>
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      <button class="btn" id="eu-wallet" title="Xem/sửa ví XP/coin">🎮 Ví XP/Coin</button>
      <button class="btn" id="eu-pwd" title="Đặt lại mật khẩu">🔑 Đổi mật khẩu</button>
      <button class="btn danger" id="eu-del" title="Xoá user">🗑 Xoá user</button>
    </div>
  </div>

  <!-- Reset password -->
  <div class="modal" id="modal-resetPwd" style="display:none">
    <h3>🔑 Đặt lại mật khẩu</h3>
    <p class="sub" id="rp-sub"></p>
    <div class="ctx" style="background:rgba(239,68,68,0.08);border-left-color:var(--bad)">⚠️ Mọi session hiện tại của user sẽ bị huỷ, buộc login lại.</div>
    <div class="grp"><label>Mật khẩu mới (≥6 ký tự)</label><input id="rp-password" type="text" placeholder="paste hoặc gõ"></div>
    <div class="actions">
      <button class="btn" id="rp-gen">🎲 Sinh ngẫu nhiên 16 ký tự</button>
      <div style="flex:1"></div>
      <button class="btn" id="rp-cancel">Huỷ</button>
      <button class="btn primary" id="rp-submit">🔑 Đổi</button>
    </div>
  </div>

  <!-- View / edit wallet (XP / coin / streak / achievements / modules) -->
  <div class="modal" id="modal-wallet" style="display:none;max-width:640px">
    <h3>🎮 Ví game của HS/SV</h3>
    <p class="sub" id="ew-sub"></p>
    <div id="ew-summary" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:10px 0"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="grp"><label>XP</label><input id="ew-xp" type="number" min="0"></div>
      <div class="grp"><label>Coin</label><input id="ew-coins" type="number" min="0"></div>
      <div class="grp"><label>Streak (chuỗi ngày)</label><input id="ew-streak" type="number" min="0"></div>
      <div class="grp"><label>Streak shields (khiên)</label><input id="ew-shields" type="number" min="0"></div>
    </div>
    <div class="ctx" style="font-size:12px;background:rgba(59,130,246,0.08);border-left-color:#3b82f6">
      ℹ️ Sửa XP/coin trực tiếp ghi đè ví của user. Achievements + modules đã hoàn thành chỉ xem, không sửa qua form này.
    </div>
    <details style="margin-top:10px;font-size:13px"><summary>Chi tiết achievements / modules theo ngày / quest</summary>
      <pre id="ew-raw" style="background:#0f1729;padding:10px;border-radius:6px;max-height:240px;overflow:auto;font-size:11px"></pre>
    </details>
    <div class="actions">
      <button class="btn" id="ew-cancel">Đóng</button>
      <button class="btn primary" id="ew-submit">💾 Lưu ví</button>
    </div>
  </div>

  <!-- Confirm delete (chung cho mọi entity) -->
  <div class="modal" id="modal-confirm" style="display:none;border-color:rgba(239,68,68,0.4)">
    <h3 id="cf-title">⚠️ Xác nhận xoá</h3>
    <p class="sub" id="cf-msg"></p>
    <div class="ctx" id="cf-ctx" style="border-left-color:var(--bad);background:rgba(239,68,68,0.08)"></div>
    <div class="actions">
      <button class="btn" id="cf-cancel">Huỷ</button>
      <button class="btn danger" id="cf-submit">🗑 Xoá</button>
    </div>
  </div>

</div>

<!-- School Admin Overlay — bấm "Sửa" trên 1 trường mở overlay full-screen
     gồm 5 tab: Campus | Apps | Curriculum | Quản lý trường | Người dùng.
     Tab Campus nhúng campus-editor.html — giữ nguyên cơ chế postMessage cũ
     (campus-iframe / campus-save-btn / campus-reset-btn / campus-dirty-badge). -->
<div id="school-overlay" style="display:none;position:fixed;inset:0;z-index:1000;background:rgba(11,18,32,.97);flex-direction:column">
  <div style="display:flex;align-items:center;gap:10px;padding:10px 16px;background:var(--bg2);border-bottom:1px solid var(--border);flex-shrink:0">
    <span id="school-overlay-title" style="font-weight:700;font-size:15px;flex:1"></span>
    <span id="campus-dirty-badge" style="display:none;background:var(--warn);color:#000;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px">● Chưa lưu</span>
    <button class="btn primary" id="campus-save-btn" style="min-width:90px;display:none">💾 Lưu campus</button>
    <button class="btn" id="campus-reset-btn" style="background:rgba(239,68,68,.15);border-color:var(--bad);color:var(--bad);display:none">↺ Reset mặc định</button>
    <button class="btn" id="school-close-btn">✕ Đóng</button>
  </div>
  <div style="display:flex;flex:1;min-height:0">
    <nav id="school-tabs" style="width:200px;flex-shrink:0;background:var(--bg2);border-right:1px solid var(--border);padding:12px 8px;display:flex;flex-direction:column;gap:4px;overflow-y:auto"></nav>
    <main id="school-tabbody" style="flex:1;overflow:auto;position:relative">
      <iframe id="campus-iframe" style="border:none;width:100%;height:100%;display:none" allow=""></iframe>
      <div id="school-tab-content" style="padding:18px 22px"></div>
    </main>
  </div>
</div>

<div class="toast" id="toast"></div>
<div class="chart-tooltip" id="ctt"></div>
`;
