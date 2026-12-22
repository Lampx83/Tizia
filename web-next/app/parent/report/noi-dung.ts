// Phần thân trang /parent/report.
export const HTML = `
<div class="toolbar">
  <a class="back" href="/parent/dashboard">← Dashboard</a>
  <h1>📄 Báo cáo tuần</h1>
  <select id="child-sel"></select>
  <select id="week-sel"></select>
  <button class="print" onclick="window.print()">🖨 In / Lưu PDF</button>
</div>

<div class="report" id="report">
  <div style="text-align:center;padding:40px;color:var(--text-soft)">Đang tải…</div>
</div>
`;
