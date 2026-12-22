// Phần thân trang /it-curriculum.
export const HTML = `
<a class="back" id="back" href="/space?b=lecture&domain=it">← Về Giảng Đường</a>

<div class="wrap">
  <header class="hero">
    <h1>🎓 Chương trình đào tạo Cử nhân CNTT</h1>
    <p>Lộ trình 4 năm theo bậc thang tiến trình. Chọn một năm để xem các môn học; mỗi môn có <b>lý thuyết · ví dụ code · nguồn tài nguyên tự học</b>.</p>
  </header>

  <div class="stairs" id="stairs"></div>
  <div id="yearView"><div class="loading">Đang tải chương trình…</div></div>

  <footer class="ft">
    🎓 Chương trình Cử nhân CNTT — Trường Công nghệ thông tin · Tizia<br>
    Nội dung tham khảo, kèm liên kết tới nguồn học chính thống. Góp ý bổ sung? Dùng nút «🏛️ Đề nghị».
  </footer>
</div>

<div class="modal" id="modal"><div class="mcard">
  <div class="mhead"><div><h2 id="mTitle">…</h2><div class="goal" id="mGoal"></div></div>
    <button class="mx" id="mClose" aria-label="Đóng">✕</button></div>
  <div class="mbody" id="mBody"></div>
</div></div>
`;
