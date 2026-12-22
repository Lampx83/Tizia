// Phần thân trang /admin-curriculum.
export const HTML = `
<header>
  <h1>📝 Sửa nội dung học</h1>
  <span class="sub">Sửa nóng quiz + lý thuyết trong DB — không cần deploy lại</span>
  <a class="back" href="/admin">← Ban điều hành</a>
</header>

<div class="wrap">
  <div id="gate-msg" class="msg err"></div>

  <div class="row">
    <input id="module-q" placeholder="Mã module, vd H10TOAN, S6NV, P2TOAN…" style="flex:1;min-width:220px" />
    <button class="primary" id="load-module">Nạp module</button>
    <span class="hint">hoặc nhập 1 id cụ thể bên dưới</span>
  </div>
  <div class="row">
    <input id="id-q" placeholder="ID scenario, vd H10TOAN-w01-quiz" style="flex:1;min-width:220px" />
    <button id="load-id">Mở 1 bài</button>
  </div>

  <div id="list" class="list"></div>

  <div id="editor" class="editor">
    <div class="row">
      <strong id="ed-id"></strong>
      <span id="ed-src" class="pill"></span>
      <span class="hint" style="margin-left:auto">Sửa JSON rồi Lưu. Phải hợp lệ + giữ đúng <code>id</code>.</span>
    </div>
    <div id="ed-msg" class="msg"></div>
    <textarea id="json" spellcheck="false"></textarea>
    <div class="row" style="margin-top:12px">
      <button class="primary" id="save">💾 Lưu (sửa nóng)</button>
      <button id="reseed" title="Khôi phục về bản gốc từ file JS — chỉ có tác dụng sau khi chạy seed lại">↩︎ Xoá bản sửa tay</button>
      <button class="danger" id="del" style="margin-left:auto">🗑 Ẩn bài này</button>
    </div>
    <p class="hint">💡 "Xoá bản sửa tay" gỡ bản admin → lần seed kế tiếp sẽ phủ lại bản gốc từ file JS. "Ẩn bài" = soft-delete (active=0), HS không thấy nhưng dữ liệu còn.</p>
  </div>
</div>
`;
