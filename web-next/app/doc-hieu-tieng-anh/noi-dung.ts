// Phần thân trang /doc-hieu-tieng-anh.
export const HTML = `
<a class="back" href="/tu-vung-tieng-anh?domain=it&topic=cntt">← Về Từ vựng chuyên ngành</a>

<div class="wrap">
  <header class="hero">
    <h1>📖 Đọc hiểu Tiếng Anh chuyên ngành</h1>
    <p>Đọc đoạn văn theo chủ đề, chọn đáp án, rồi nộp bài để xem đáp án đúng kèm giải thích chi tiết.</p>
  </header>

  <div id="list" class="list"><div class="loading">Đang tải bài đọc…</div></div>

  <div id="reader">
    <div id="scoreBox"></div>
    <div class="passage">
      <h2 id="pTitle"></h2>
      <div class="en" id="pText"></div>
      <ul class="tu" id="pTu"></ul>
    </div>
    <div id="questions"></div>
    <div class="bar" id="actionBar"></div>
  </div>
</div>
`;
