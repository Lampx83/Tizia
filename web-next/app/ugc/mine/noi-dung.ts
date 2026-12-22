// Phần thân trang /ugc/mine.
export const HTML = `
<header id="auth-header"></header>

<div class="top">
  <a class="back" href="/ugc">← Marketplace</a>
  <h1>📂 Quest của tôi</h1>
  <div class="actions"><a href="/ugc/create">+ Tạo mới</a></div>
</div>

<div class="wrap">
  <div class="stats" id="stats">
    <div class="stat-card"><div class="v" id="s-q">0</div><div class="l">Quest đã tạo</div></div>
    <div class="stat-card"><div class="v" id="s-p">0</div><div class="l">Lượt chơi</div></div>
    <div class="stat-card"><div class="v" id="s-l">0</div><div class="l">Lượt thích</div></div>
  </div>
  <div class="quest-list" id="list">
    <div class="empty">Đang tải…</div>
  </div>
</div>
`;
