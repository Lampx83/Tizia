// Phần thân trang /pharmacomm-giang-vien.
export const HTML = `
<div class="wrap">
  <div class="brand">
    <div class="logo">🧑‍🏫</div>
    <div><h1>Khu giảng viên</h1><p class="sub">Pharmacomm — theo dõi thực hành của sinh viên</p></div>
  </div>

  <!-- ĐĂNG NHẬP -->
  <div class="login" id="login">
    <h2>Đăng nhập giảng viên</h2>
    <p class="hint">Khu vực này chỉ dành cho giảng viên. Tài khoản do quản trị viên cấp — phần mềm không có chức năng tự đăng ký.</p>
    <form id="login-form">
      <div class="f"><label for="u">Tên đăng nhập</label><input id="u" autocomplete="username" /></div>
      <div class="f"><label for="p">Mật khẩu</label><input id="p" type="password" autocomplete="current-password" /></div>
      <div class="err" id="login-err"></div>
      <button class="btn" type="submit" style="width:100%">Đăng nhập</button>
    </form>
    <p class="hint" style="margin-top:16px">Bạn là sinh viên? <a href="/nha-thuoc-3d">Vào thực hành ở đây</a>.</p>
  </div>

  <!-- KHU QUẢN LÝ -->
  <div id="admin" class="hide">
    <div class="top">
      <span class="who"><b id="who-name">—</b></span>
      <span class="spacer">
        <button class="btn ghost sm" id="btn-sandbox" title="Mở nhà thuốc 3D để kiểm tra mô hình, kệ, khay. Không có bệnh nhân, không lưu dữ liệu.">Xem nhà thuốc 3D</button>
        <button class="btn ghost sm" id="btn-try">Chạy thử tình huống</button>
        <button class="btn ghost sm" id="btn-pw">Đổi mật khẩu</button>
        <button class="btn ghost sm" id="btn-out">Đăng xuất</button>
      </span>
    </div>

    <div id="pw-box" class="login hide" style="margin:0 0 18px; max-width:none">
      <h2>Đổi mật khẩu</h2>
      <div class="f"><label for="pw-old">Mật khẩu hiện tại</label><input id="pw-old" type="password" /></div>
      <div class="f"><label for="pw-new">Mật khẩu mới (ít nhất 8 ký tự)</label><input id="pw-new" type="password" /></div>
      <div class="err" id="pw-msg"></div>
      <button class="btn" id="pw-save">Lưu mật khẩu mới</button>
    </div>

    <div class="tabs">
      <button class="tab on" data-tab="classes">Lớp</button>
      <button class="tab" data-tab="students">Sinh viên</button>
      <button class="tab" data-tab="sessions">Lượt thực hành</button>
      <button class="tab" data-tab="prompt">Prompt AI</button>
      <button class="tab" data-tab="logs">Nhật ký</button>
    </div>
    <div id="panel"></div>
  </div>
</div>
`;
