// Phần thân trang /pharma-sort.
export const HTML = `
<div id="app">
  <div class="hdr">
    <div class="chip" title="Lượt đi còn lại">🎯 <span id="movesChip">25</span></div>
    <div class="ribbon"><h1>PHARMA SORT</h1><p>Gom thuốc cho nhóm đang được gọi</p></div>
    <div class="chip" title="Điểm">⭐ <span id="scoreChip">0</span></div>
    <button class="rbtn" id="btnSound" title="Âm thanh">🔊</button>
    <button class="rbtn" id="btnBook" title="Sổ tay">📖</button>
  </div>

  <div class="stats">
    <div class="card mission">
      <span class="st">⭐</span>
      <div style="flex:1;min-width:0">
        <div class="tx" id="mHint">Tìm thuốc thuộc nhóm đang sáng!</div>
        <div class="bar"><i id="mBar"></i><b id="mTx">0/8</b></div>
      </div>
    </div>
    <div class="card"><div class="lbl">Số lượt đi</div><div class="big" id="movesBig">25</div></div>
    <div class="card">
      <div class="lbl">Điểm</div><div class="big" id="scoreBig">0</div>
      <div class="starbar"><div class="sline"><i id="sBar"></i></div></div>
      <div class="stmarks"><span id="s1">500</span><span id="s2">1000</span><span id="s3">1500</span></div>
      <div class="stars" id="stars"><b>★</b><b>★</b><b>★</b></div>
    </div>
  </div>

  <div class="call" id="call">
    <span class="ci" id="callIco"></span>
    <div class="ct"><div class="cl">🔦 Đang gọi nhóm</div><div class="cn" id="callName">…</div></div>
    <div class="cg">✔ <span id="callGot">0/2</span></div>
    <div class="cs">⏱ <span id="callSec">0</span>s</div>
    <div class="ctime"><i id="callBar"></i></div>
  </div>
  <div class="lanes" id="lanes"></div>
  <div class="gridwrap"><div id="grid"></div></div>

  <div class="ftr">
    <button class="rbtn" id="btnHome" title="Về trang thực hành">🏠</button>
    <button class="rbtn" id="bWand" title="Tự xếp đúng 1 thẻ">🪄<span class="bdg" id="nWand">3</span></button>
    <button class="rbtn" id="bShuffle" title="Đổi bộ thẻ mới">🔀<span class="bdg" id="nShuffle">3</span></button>
    <button class="rbtn" id="bMoves" title="Thêm 5 lượt">🍭<span class="bdg" id="nMoves">2</span></button>
    <div class="sp"></div>
    <button class="btn" id="bHint">💡 GỢI Ý <span id="nHint" style="opacity:.85">3</span></button>
  </div>
</div>
<div class="toast" id="toast"></div>
<div class="mask" id="mask"><div class="modal" id="modal"></div></div>
`;
