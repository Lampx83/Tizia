// Phần thân trang /admin/curriculum-gap.
export const HTML = `
<header>
  <a class="back" href="/admin">← Admin</a>
  <h1>📊 Curriculum Gap Dashboard</h1>
  <span class="badge">GDPT 2018</span>
  <span class="grow"></span>
  <div class="stats" id="globalStats">Đang tải…</div>
</header>

<main>
  <div class="intro">
    Dashboard hiển thị độ phủ <b>(môn × tuần × có scenarios)</b> theo từng trường, đối chiếu chuẩn
    <b>Chương trình GDPT 2018</b> (Thông tư 32/2018 + TT 13/2022 cho THPT + TT 51/2020 cho mầm non).
    Đếm hiện tại lấy từ <code>modules.js</code> mỗi domain — coverage <i>thực</i> sẽ được lấy từ ScoreUp
    sau khi anh chạy upgrade <code>docs/upgrade-prompts/SCOREUP-UPGRADE.md</code> Phase 4
    (endpoint <code>/curriculum/:grade/:subject</code>).
  </div>

  <div id="content">
    <div class="empty-state">⏳ Đang load module data từ các domains…</div>
  </div>

  <div class="legend">
    <span><i class="dot ok"></i> ≥ 35 tuần (đầy đủ)</span>
    <span><i class="dot partial"></i> 1–34 tuần (chưa đủ)</span>
    <span><i class="dot empty"></i> 0 tuần (chưa biên soạn)</span>
  </div>
</main>
`;
