// Phần thân trang /live-quiz/host.
export const HTML = `
<div class="pin-banner">
  <div><div class="lbl">JOIN PIN</div><div class="pin" id="pin">------</div></div>
  <div class="url">vào: <b id="join-url">/live-quiz/join</b></div>
  <div class="players-count" id="pcount">0 người chơi</div>
</div>

<div class="stage" id="stage">
  <div class="lobby">
    <h2>🎤 Phòng đang mở</h2>
    <p>HS dùng PIN ở trên để join — không cần đăng nhập.</p>
    <div class="lobby-players" id="lobby-players"></div>
    <button class="start-btn" id="start" disabled>🚀 Bắt đầu (cần ≥ 1 HS)</button>
  </div>
</div>
`;
