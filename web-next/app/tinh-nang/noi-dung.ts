// Phần thân trang /tinh-nang.
export const HTML = `
<header id="auth-header"></header>

<div class="top">
  <a class="back" href="/">← Trang chủ</a>
  <h1>✨ Tính năng</h1>
</div>

<div class="wrap">
  <div class="hero">
    <h2>Vũ trụ giáo dục ảo hoàn chỉnh</h2>
    <p>Tizia kết hợp engagement loop của Duolingo, depth học sâu của Khanmigo,
    và game world của Prodigy/CodeCombat — vào 1 nền tảng theo GDPT 2018.</p>
  </div>

  <div class="pillars">
    <div class="pillar A">
      <span class="ico">🔥</span>
      <div class="lbl">Trục A</div>
      <h3>Gây nghiện hằng ngày</h3>
      <p>Streak · Hearts · Daily Quest · League · Daily Login Bonus · Battle Pass</p>
    </div>
    <div class="pillar B">
      <span class="ico">🧠</span>
      <div class="lbl">Trục B</div>
      <h3>Học thật, không phải làm bài cho có</h3>
      <p>Knowledge Graph · Adaptive IRT · Socratic AI · Mastery · Parent Portal</p>
    </div>
    <div class="pillar C">
      <span class="ico">🌍</span>
      <div class="lbl">Trục C</div>
      <h3>Thế giới game đáng chơi</h3>
      <p>Pet · Combat · Code-trong-game · Multiplayer · UGC Marketplace</p>
    </div>
  </div>

  <div class="stat-row">
    <div class="s"><div class="v">25+</div><div class="l">Trang/Feature mới</div></div>
    <div class="s"><div class="v">35+</div><div class="l">Bảng DB</div></div>
    <div class="s"><div class="v">80+</div><div class="l">API endpoint</div></div>
    <div class="s"><div class="v">3</div><div class="l">Ngôn ngữ (vi/en/id)</div></div>
  </div>

  <div class="section-title">Trục A — Engagement <span class="pill A">DUOLINGO</span></div>
  <div class="feat-grid">
    <a class="feat" href="/"><div class="ic">🔥</div><div class="nm">HUD Streak + Hearts</div><div class="desc">Floating widget góc phải mọi trang. Daily Quest 3 ô. Auto-refill hearts 30 phút.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/league"><div class="ic">🏆</div><div class="nm">League tuần</div><div class="desc">6 tier Đồng→Kim cương. Top 5 lên hạng, bottom 5 xuống. Reset Chủ nhật.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/battle-pass"><div class="ic">🎖</div><div class="nm">Battle Pass</div><div class="desc">Mùa 2 tháng, 30 tier free + premium. Mở Premium 5000 🪙.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/cua-hang"><div class="ic">🛒</div><div class="nm">Cửa hàng skin</div><div class="desc">12+ item: pet-skin, frame avatar, emoji pack, danh hiệu. 4 rarity.</div><div class="go">Mở →</div></a>
  </div>

  <div class="section-title">Trục B — Học sâu thật <span class="pill B">KHANMIGO</span></div>
  <div class="feat-grid">
    <a class="feat" href="/hoc-thong-minh"><div class="ic">🧠</div><div class="nm">Học thông minh (Adaptive)</div><div class="desc">θ IRT điều chỉnh độ khó câu hỏi theo trình độ. Đề xuất skill kế tiếp.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/nang-luc"><div class="ic">🎯</div><div class="nm">Cây năng lực</div><div class="desc">207 kỹ năng × 15 competency GDPT 2018. Bar "đã đạt" + "thành thạo".</div><div class="go">Mở →</div></a>
    <a class="feat" href="/parent/dashboard"><div class="ic">👨‍👩‍👧</div><div class="nm">Parent Dashboard</div><div class="desc">PH theo dõi streak/league/mastery của từng con real-time.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/parent/report"><div class="ic">📄</div><div class="nm">Báo cáo tuần PDF</div><div class="desc">In/Save as PDF — engagement + activity + tips cho phụ huynh.</div><div class="go">Mở →</div></a>
  </div>

  <div class="section-title">Trục C — Game world <span class="pill C">PRODIGY</span></div>
  <div class="feat-grid">
    <a class="feat" href="/tran-dau"><div class="ic">⚔</div><div class="nm">Trận đấu kiến thức</div><div class="desc">Combat-by-quiz: hạ 8 boss bằng câu trả lời đúng.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/lap-trinh-game"><div class="ic">💻</div><div class="nm">Lập trình game</div><div class="desc">5 level — viết JS để điều khiển 🤖 đi, quẹo, nhặt coin.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/the-gioi"><div class="ic">🌍</div><div class="nm">Thế giới Tizia</div><div class="desc">Mười đảo trường trong một thế giới 3D, đi dạo cùng bạn bè và vào thẳng từng phòng.</div><div class="go">Mở →</div></a>
    <a class="feat" href="/ugc"><div class="ic">🎨</div><div class="nm">Quest Marketplace</div><div class="desc">GV/HS tự tạo quest, người chơi xong trả 70% coin về creator.</div><div class="go">Mở →</div></a>
  </div>

  <div class="section-title">Cho Giáo viên & Trường <span class="pill B2B">B2B</span></div>
  <div class="feat-grid">
    <a class="feat" href="/gv/team-quest"><div class="ic">👨‍🏫</div><div class="nm">Team Quest GV</div><div class="desc">Mở quest tuần cho lớp, cả lớp gom XP để mở reward chung.</div><div class="go">Mở →</div></a>
  </div>

  <div class="section-title">Nền tảng & Polish</div>
  <div class="feat-grid">
    <a class="feat" href="javascript:window.__tziaShowOnboarding?.()"><div class="ic">👋</div><div class="nm">Onboarding 60s</div><div class="desc">Modal 4 bước cho user mới: tên + lớp + pet + spotlight HUD.</div><div class="go">Chạy lại</div></a>
    <a class="feat" href="javascript:window.__tziaShowDaily?.()"><div class="ic">🎁</div><div class="nm">Daily Login Bonus</div><div class="desc">Popup 1 lần/ngày, chuỗi 7 ngày, ngày 7 jackpot.</div><div class="go">Chạy lại</div></a>
    <a class="feat" href="javascript:void(window.__tziaPetWidget?.openDrawer?.())"><div class="ic">🦉</div><div class="nm">Pet đồng hành</div><div class="desc">Bubble góc trái, 6 pet, 3 stage tiến hoá, feed bằng coin.</div><div class="go">Mở drawer</div></a>
    <a class="feat" href="javascript:(async()=>{const l=window.__tziaI18n;if(!l)return;const next={vi:'en',en:'id',id:'vi'}[l.getLocale()];await l.setLocale(next);alert('Locale = '+next)})()"><div class="ic">🌐</div><div class="nm">i18n VI/EN/ID</div><div class="desc">3 locale với data-i18n binding. Persist localStorage.</div><div class="go">Switch locale</div></a>
  </div>

</div>
`;
