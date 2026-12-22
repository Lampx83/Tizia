// Phần thân trang /dashboard.
export const HTML = `
<header>
  <h1>📊 Dashboard giảng viên</h1>
  <span class="sub">Tizia · phân tích lượt chơi của sinh viên</span>
  <span style="flex:1"></span>
  <button class="refresh-btn" id="refresh">🔄 Tải lại</button>
  <a class="csv" href="/api/export.csv" download>⬇️ Export CSV</a>
  <a class="back" href="/">← Trang chính</a>
</header>

<div class="grid">
  <div class="row" id="versions-row"></div>

  <!-- 🌟 Trải nghiệm trực quan — surface 5 mini-game lên dashboard để HS/GV thấy ngay -->
  <div class="card" id="exp-card" style="background:linear-gradient(135deg,rgba(34,197,94,.08),rgba(56,189,248,.08))">
    <h2 style="display:flex;align-items:center;gap:10px">
      🎮 Trải nghiệm trực quan
      <span style="font-size:11px;font-weight:600;color:#64748b;background:rgba(100,116,139,.12);padding:3px 10px;border-radius:10px">Bấm vào để chơi ngay</span>
    </h2>
    <div id="exp-grid" style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-top:14px"></div>
  </div>

  <div class="card">
    <h2>🕒 Lượt chơi gần nhất</h2>
    <div class="recent-wrap">
      <table id="recent-table">
        <thead><tr>
          <th>#</th><th>Sinh viên</th><th>Phiên bản</th>
          <th class="r">Điểm</th><th class="r">Đúng/Tổng</th><th class="r">Thời gian</th>
        </tr></thead>
        <tbody></tbody>
      </table>
    </div>
  </div>
</div>
`;
