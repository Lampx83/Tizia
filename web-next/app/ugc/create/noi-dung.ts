// Phần thân trang /ugc/create.
export const HTML = `
<header id="auth-header"></header>

<div class="top">
  <a class="back" href="/ugc">← Marketplace</a>
  <h1>+ Tạo Quest mới</h1>
  <button class="pub-btn" id="pub">📢 Đăng quest</button>
</div>

<div class="wrap">
  <div class="panel">
    <label>Tên quest</label>
    <input id="title" maxlength="100" placeholder="VD: 10 câu Toán siêu cấp lớp 2">
  </div>
  <div class="panel">
    <label>Mô tả</label>
    <textarea id="desc" rows="2" maxlength="500" placeholder="Một câu giới thiệu — gì sẽ học, dành cho ai…"></textarea>
    <div class="row" style="margin-top:10px">
      <div>
        <label>Môn</label>
        <select id="subject">
          <option value="">— Chọn môn —</option>
          <option value="toan">📐 Toán</option>
          <option value="van">📚 Văn</option>
          <option value="anh">🇬🇧 Tiếng Anh</option>
          <option value="khoa-hoc">🔬 Khoa học</option>
          <option value="su-dia">🌏 Sử Địa</option>
          <option value="tin-hoc">💻 Tin học</option>
          <option value="khac">🎲 Khác</option>
        </select>
      </div>
      <div>
        <label>Lớp</label>
        <select id="grade">
          <option value="">— Tất cả —</option>
          <option value="1">Lớp 1</option>
          <option value="2">Lớp 2</option>
          <option value="3">Lớp 3</option>
          <option value="4">Lớp 4</option>
          <option value="5">Lớp 5</option>
          <option value="6">Lớp 6</option>
          <option value="7">Lớp 7</option>
          <option value="8">Lớp 8</option>
          <option value="9">Lớp 9</option>
          <option value="10">Lớp 10</option>
          <option value="11">Lớp 11</option>
          <option value="12">Lớp 12</option>
        </select>
      </div>
    </div>
  </div>

  <h3 style="margin:24px 0 12px;color:var(--text-soft);font-size:13px;letter-spacing:.6px;text-transform:uppercase">Câu hỏi (3–15 câu)</h3>
  <div class="q-list" id="qs"></div>
  <div class="add-q" id="add-q">+ Thêm câu hỏi</div>

  <div id="msg"></div>
</div>
`;
