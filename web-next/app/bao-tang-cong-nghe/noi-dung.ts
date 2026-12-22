// Phần thân trang /bao-tang-cong-nghe.
export const HTML = `
<a class="back" href="/space?b=museum&domain=it">← Về Trường CNTT</a>

<!-- Defs dùng chung cho 5 "sinh vật tiến hóa" (req #95b): gradient tím-xanh neon +
     bộ muted cho khối "phôi thai" + filter glow. Đặt 1 lần, mọi SVG tham chiếu theo id. -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="cTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dd3fc"/><stop offset="1" stop-color="#818cf8"/></linearGradient>
  <linearGradient id="cLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#4338ca"/></linearGradient>
  <linearGradient id="cRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#312e81"/></linearGradient>
  <linearGradient id="mTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3adc2"/><stop offset="1" stop-color="#6b7280"/></linearGradient>
  <linearGradient id="mLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7280"/><stop offset="1" stop-color="#4b5163"/></linearGradient>
  <linearGradient id="mRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565c6e" /><stop offset="1" stop-color="#3a3f4d"/></linearGradient>
  <radialGradient id="eyeG" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#e0fbff"/><stop offset="0.5" stop-color="#67e8f9"/><stop offset="1" stop-color="#0891b2"/></radialGradient>
  <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs></svg>

<div class="wrap">
  <header class="hero">
    <h1>🖥️ Bảo tàng Công nghệ</h1>
    <p>Bước vào bảo tàng — mỗi khái niệm là một <b>hiện vật</b>. Nhìn để nhận ra, chạm để hiểu nhanh, và mở «Tìm hiểu sâu» khi muốn đào kỹ.</p>
    <div class="guide">👆 Bấm vào hiện vật để mở lớp thông tin · kéo thẻ · lật flashcard</div>
  </header>

  <nav class="toc">
    <a href="#timeline">⏳ Hành lang tiến hóa</a>
    <a href="#gallery">🏆 Tủ kính thành tựu</a>
    <a href="#glossary">🧭 Bản đồ khái niệm</a>
    <a href="#insights">💡 Thẻ chuyện kể</a>
  </nav>

  <!-- PHẦN 1 -->
  <section id="timeline">
    <div class="sec-head">
      <div class="lbl">Phần 1 · Hành lang tiến hóa công nghệ</div>
      <h2>⏳ Hành lang tiến hóa</h2>
      <p>Mỗi giai đoạn là một bệ trưng bày đặt liên tiếp trên lối đi. Chạm để đọc một câu; mở «Tìm hiểu sâu» nếu muốn biết thêm.</p>
    </div>

    <div class="hall-title">💻 Mô hình lập trình — sinh vật tiến hóa dần</div>
    <div class="corridor" id="tlParadigm"></div>
    <div class="flow">→ tư duy giải quyết vấn đề thay đổi theo mỗi bước →</div>

    <div class="hall-title">🖧 Hạ tầng: máy chủ vật lý → serverless (chi phí ↓, co giãn ↑)</div>
    <div class="corridor" id="tlInfra"></div>

    <div class="hall-title">📡 Mạng viễn thông: đồng hồ tốc độ tăng dần 1G → 6G</div>
    <div class="corridor" id="tlTelecom"></div>
  </section>

  <!-- PHẦN 2 -->
  <section id="gallery">
    <div class="sec-head">
      <div class="lbl">Phần 2 · Phòng trưng bày thành tựu</div>
      <h2>🏆 Tủ kính thành tựu đột phá</h2>
      <p>Mỗi phát minh là một hiện vật đặt trong tủ kính có ánh sáng riêng. Chạm «Tìm hiểu sâu» để đọc bản chất kỹ thuật.</p>
    </div>
    <div class="cases" id="gallery-cases"></div>
  </section>

  <!-- PHẦN 3 -->
  <section id="glossary">
    <div class="sec-head">
      <div class="lbl">Phần 3 · Bản đồ khái niệm</div>
      <h2>🧭 Bản đồ thuật ngữ mới</h2>
      <p>Các thuật ngữ là những nút trôi nổi, nối với nhau theo quan hệ. Màu = nhóm. Chạm một nút để lật thẻ khái niệm.</p>
    </div>
    <div class="cmapWrap">
      <svg class="cmap" id="cmap" viewBox="0 0 640 340" role="img" aria-label="Bản đồ khái niệm thuật ngữ"></svg>
    </div>
    <div class="legend">
      <span><i style="background:#22d3ee"></i> AI &amp; Dữ liệu</span>
      <span><i style="background:#a78bfa"></i> Hạ tầng &amp; Mạng</span>
      <span><i style="background:#fb923c"></i> Quy trình &amp; Vận hành</span>
    </div>
    <div class="flipWrap">
      <div class="flip" id="flip">
        <div class="face front">
          <div class="fic">🧭</div>
          <div class="ft">Chạm một nút</div>
          <div class="fdesc" style="color:var(--muted)">Bản đồ phía trên — bấm vào một thuật ngữ để lật xem định nghĩa &amp; ví dụ.</div>
        </div>
        <div class="face back" id="flipBack"></div>
      </div>
    </div>
    <div class="cmapHint">Kích thước nút thể hiện độ “hot” của thuật ngữ · đường nét đứt = quan hệ liên quan/đối lập</div>
  </section>

  <!-- PHẦN 4 -->
  <section id="insights">
    <div class="sec-head">
      <div class="lbl">Phần 4 · Góc chuyện kể &amp; case study</div>
      <h2>💡 Thẻ chuyện kể</h2>
      <p>Kéo một tấm thẻ “Bạn có biết?” ngẫu nhiên, hoặc xem nhanh case study từ các “gã khổng lồ”.</p>
    </div>
    <div class="drawZone">
      <div class="drawBox">
        <div class="dh">🎴 Bạn có biết?</div>
        <div class="storyCard" id="storyCard"></div>
        <button class="drawBtn" id="drawBtn">🔀 Rút thẻ khác</button>
      </div>
      <div class="drawBox">
        <div class="dh">🏛️ Case study từ gã khổng lồ</div>
        <div class="caseZone" id="caseZone" style="grid-template-columns:1fr; margin-top:12px"></div>
      </div>
    </div>
  </section>

  <footer class="ft">
    🖥️ Bảo tàng Công nghệ — Trường Công nghệ thông tin · Tizia<br>
    Nội dung mang tính giới thiệu, cập nhật theo xu hướng ngành. Thấy chỗ nào cần bổ sung? Dùng nút «🏛️ Đề nghị» để góp ý.
  </footer>
</div>
`;
