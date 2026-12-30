// Phần thân trang /it-sql-playground.
export const HTML = `
<div class="top">
  <a class="back" id="back" href="/school?domain=it#campus-hero">← Khuôn viên trường</a>
  <div><h1>🗄️ SQL Playground <span class="sub">— viết truy vấn &amp; xem kết quả thật</span></h1></div>
  <div class="prog" id="prog">0/5 thử thách</div>
</div>
<div class="layout">
  <div class="side">
    <h2>Lược đồ CSDL</h2>
    <div id="schema"></div>
    <h2>Thử thách</h2>
    <div id="chList"></div>
  </div>
  <div class="work">
    <div class="task">
      <div class="lbl">Thử thách</div>
      <div class="q" id="taskQ">—</div>
    </div>
    <textarea id="sql" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <div class="controls">
      <button class="btn run" id="runBtn">▶ Chạy truy vấn</button>
      <button class="btn ghost" id="solBtn">Xem gợi ý</button>
      <span class="hint" id="hint">Hỗ trợ: SELECT · WHERE · AND/OR · ORDER BY · GROUP BY · COUNT/SUM/AVG/MIN/MAX · JOIN…ON · LIKE · LIMIT</span>
    </div>
    <div class="out" id="out" style="display:none"></div>
  </div>
</div>
<div class="toast" id="toast"></div>
`;
