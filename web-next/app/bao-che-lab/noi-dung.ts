// Phần thân trang /bao-che-lab.
export const HTML = `
<canvas id="c"></canvas>

<div id="topbar">
  <a href="/bao-che-hub">← Kệ thuốc</a>
  <span id="tb-lesson">Đang tải…</span>
  <button id="tb-ct" type="button" hidden>Công thức</button>
  <button id="tb-vaitro" type="button" hidden>Vai trò các chất</button>
  <span id="lvl-pill" class="hidden"></span>
</div>

<div id="panel-toggles">
  <button id="tg-recipe" title="Đơn/công thức">📋</button>
  <button id="tg-equip" title="Thiết bị">🧫</button>
</div>

<div id="recipe" class="hidden"></div>
<div id="equip-hint" class="hidden"></div>

<div id="step" class="hidden">
  <div id="step-rail"></div>
  <div class="num" id="step-num"></div>
  <div class="title" id="step-title"></div>
  <div id="meter"><div id="meter-bar"></div></div>
  <div class="hint"><span id="step-hint">—</span><span id="step-frac"></span></div>
  <button id="act-btn"></button>
  <details id="vi-sao"><summary>Vì sao làm bước này?</summary><div class="why" id="step-why"></div><div class="std" id="step-std"></div></details>
  <button id="submit-btn" disabled>Hoàn thành</button>
</div>

<div id="toast"></div>
<div id="modal-root"></div>
`;
