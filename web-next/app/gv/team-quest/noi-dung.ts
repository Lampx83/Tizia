// Phần thân trang /gv/team-quest.
export const HTML = `
<header id="auth-header"></header>

<div class="top">
  <a class="back" href="/teacher">← GV</a>
  <h1>👨‍🏫 Team Quest + Bảng xếp hạng lớp</h1>
</div>

<div class="wrap">
  <div class="class-picker" id="cls"></div>

  <div class="panel">
    <h3>+ Tạo Team Quest mới</h3>
    <label>Tiêu đề</label>
    <input id="t-title" maxlength="100" placeholder="VD: Tuần này cả lớp đạt 5000 XP để mở khoá quà">
    <label>Mô tả (optional)</label>
    <textarea id="t-desc" rows="2" placeholder="Một câu nhắc HS"></textarea>
    <div class="row2">
      <div>
        <label>Target XP</label>
        <input id="t-target" type="number" min="100" max="50000" value="3000">
      </div>
      <div>
        <label>Thời hạn (ngày)</label>
        <input id="t-days" type="number" min="1" max="30" value="7">
      </div>
      <div>
        <label>Reward Coin / HS</label>
        <input id="t-coin" type="number" min="0" max="2000" value="200">
      </div>
      <div>
        <label>Reward XP / HS</label>
        <input id="t-xp" type="number" min="0" max="2000" value="100">
      </div>
    </div>
    <button class="create" id="create">📢 Tạo Quest</button>
  </div>

  <div class="panel">
    <h3>🔥 Team Quest đang chạy</h3>
    <div id="active"><div class="empty">Chưa có quest nào.</div></div>
  </div>

  <div class="panel">
    <h3>🏆 Bảng xếp hạng lớp (tuần này)</h3>
    <div id="lb"><div class="empty">Đang tải…</div></div>
  </div>
</div>
`;
