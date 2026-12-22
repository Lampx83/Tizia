// Phần thân trang /admin-grants.
export const HTML = `
<div class="top">
  <a class="home" href="/admin">← Admin</a>
  <h1>🔓 Cấp quyền vào trường <span class="dim">· Tizia</span></h1>
</div>

<div class="wrap">
  <p class="lead">
    Cấp <b>quyền vào trường</b> cho user cụ thể, kể cả khi trường đang <code>locked</code>
    hoặc yêu cầu plan cao hơn của user. Grant override mọi check status + plan.
    Có thể đặt <code>expires_at</code> để hết hạn tự động.
  </p>

  <div class="card">
    <h2>➕ Cấp quyền mới</h2>
    <div class="form-row">
      <div>
        <label>User (gõ để tìm theo username/display name)</label>
        <input type="text" id="userSearch" list="userList" placeholder="username hoặc tên..." />
        <datalist id="userList"></datalist>
      </div>
      <div>
        <label>Trường</label>
        <select id="domainSel"></select>
      </div>
      <div>
        <label>Hết hạn (tuỳ chọn)</label>
        <input type="date" id="expiresAt" />
      </div>
      <div>
        <label>Ghi chú (tuỳ chọn)</label>
        <input type="text" id="note" maxlength="200" placeholder="VD: thử nghiệm" />
      </div>
      <button id="grantBtn">🔓 Cấp quyền</button>
    </div>
  </div>

  <div class="card">
    <h2>📋 Quyền đã cấp <span style="font-weight:400; color:var(--muted); font-size:13px;" id="grantCount"></span></h2>
    <div class="filter-row">
      <input type="text" id="filterInput" placeholder="🔎 lọc theo username, tên, trường, ghi chú…" />
    </div>
    <div id="grantsTable"></div>
  </div>
</div>

<div class="toast" id="toast"></div>
`;
