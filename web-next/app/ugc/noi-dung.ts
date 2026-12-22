// Phần thân trang /ugc.
export const HTML = `
<header id="auth-header"></header>

<div class="top">
  <a class="back" href="/">← Trang chủ</a>
  <h1>🎨 Quest Marketplace</h1>
  <div class="actions">
    <a href="/ugc/create">+ Tạo quest</a>
    <a href="/ugc/mine" style="background:rgba(255,255,255,.08);color:#fff">📂 Của tôi</a>
  </div>
</div>

<div class="wrap">
  <div class="filters" id="filters">
    <div class="filter cur" data-subject="">Tất cả</div>
    <div class="filter" data-subject="toan">📐 Toán</div>
    <div class="filter" data-subject="van">📚 Văn</div>
    <div class="filter" data-subject="anh">🇬🇧 Anh</div>
    <div class="filter" data-subject="khoa-hoc">🔬 Khoa học</div>
    <div class="filter" data-subject="su-dia">🌏 Sử Địa</div>
    <div class="filter" data-subject="tin-hoc">💻 Tin học</div>
    <div class="filter" data-subject="khac">🎲 Khác</div>
  </div>

  <div class="quest-grid" id="grid">
    <div class="loading" style="grid-column:1/-1">Đang tải…</div>
  </div>
</div>

<div class="play-bg" id="play-bg">
  <div class="play" data-play></div>
</div>
`;
