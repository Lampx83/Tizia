// Phần thân trang /it-web-playground.
export const HTML = `
<div class="top">
  <a class="back" id="back" href="/school?domain=it#campus-hero">← Khuôn viên trường</a>
  <div><h1>🎨 Web Playground <span class="sub">— viết HTML/CSS/JS, xem kết quả ngay</span></h1></div>
  <div class="right">
    <select id="tpl" title="Mẫu khởi đầu">
      <option value="">— Mẫu —</option>
      <option value="hello">Trang chào</option>
      <option value="card">Thẻ hồ sơ (card)</option>
      <option value="button">Nút đổi màu (JS)</option>
      <option value="flex">Bố cục Flexbox</option>
      <option value="todo">To-do list (JS)</option>
    </select>
    <button class="btn ghost" id="resetBtn">↺ Xoá</button>
    <button class="btn run" id="runBtn">▶ Chạy (Ctrl+Enter)</button>
  </div>
</div>
<div class="layout">
  <div class="editors">
    <div class="tabs">
      <div class="tab active" data-l="html"><span class="dot"></span>HTML</div>
      <div class="tab" data-l="css"><span class="dot"></span>CSS</div>
      <div class="tab" data-l="js"><span class="dot"></span>JS</div>
      <span class="hint">Tự cập nhật khi bạn gõ (sau ~0,6s)</span>
    </div>
    <div class="ed active" data-l="html"><textarea id="html" spellcheck="false"></textarea></div>
    <div class="ed" data-l="css"><textarea id="css" spellcheck="false"></textarea></div>
    <div class="ed" data-l="js" ><textarea id="js" spellcheck="false"></textarea></div>
  </div>
  <div class="preview-pane">
    <div class="pv-bar">🔎 Xem trước trực tiếp (sandbox)</div>
    <iframe id="preview" sandbox="allow-scripts" title="Xem trước"></iframe>
  </div>
</div>

<!-- Sync draft HTML/CSS/JS local ↔ server -->
`;
