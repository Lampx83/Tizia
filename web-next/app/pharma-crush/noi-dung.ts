// Phần thân trang /pharma-crush.
export const HTML = `
<div class="bubbles" id="bubbles"></div>
<div id="app">
  <div class="hdr">
    <button class="rbtn mobtn" id="mLeft" title="Nhiệm vụ">📋</button>
    <div class="logo"><div class="t1">PHARMA CRUSH 💊</div><div class="t2">Ghép đúng nhóm – Nhớ đúng thuốc</div></div>
    <div class="stats">
      <div class="pill" id="lvl">LEVEL 1</div>
      <div class="score"><div class="lbl">ĐIỂM</div><div class="val" id="score">0</div></div>
      <div class="stars" id="stars"><b>★</b><b>★</b><b>★</b></div>
      <div class="hearts" title="Số nước đi còn lại">🎯 <span id="movesTop">26</span></div>
    </div>
    <button class="rbtn mobtn" id="mRight" title="Công cụ">🧰</button>
    <button class="rbtn" id="btnSound" title="Bật/tắt âm thanh">🔊</button>
    <button class="rbtn" id="btnMap" title="Bản đồ màn">🗺️</button>
    <button class="rbtn" id="btnBook" title="Sổ tay dược sĩ">📖</button>
  </div>

  <div class="row">
    <div class="col side left" id="sideL">
      <div class="card mission">
        <h4>Nhiệm vụ</h4>
        <div id="goalList"></div>
        <div class="hintbox"><div class="h"><span class="dot" id="mDot"></span><span id="mName">—</span></div>
          <p id="mDesc">—</p></div>
      </div>
      <div class="card"><h4>Nước đi còn lại</h4><div class="timer" id="time">26</div>
        <div class="sub" style="text-align:center;margin-top:4px" id="tierNote">—</div></div>
      <div class="card"><h4>Vật phẩm</h4>
        <div class="splist">
          <div class="spitem"><i>↔</i>Ghép 4 ngang → nổ cả hàng</div>
          <div class="spitem"><i>↕</i>Ghép 4 dọc → nổ cả cột</div>
          <div class="spitem"><i>✚</i>Ghép chữ L/T → nổ vùng 3×3</div>
          <div class="spitem"><i>★</i>Ghép 5 → xoá sạch cả nhóm</div>
        </div>
      </div>
    </div>

    <div class="center">
      <div class="mochip" id="moChip"></div>
      <div class="board-wrap"><div id="board"></div></div>
    </div>

    <div class="col side right" id="sideR">
      <div class="card">
        <h4>Công cụ hỗ trợ</h4>
        <button class="tool" id="tShuffle"><span class="ic" style="background:linear-gradient(180deg,#7aa8f5,#3f6fd8)">🔀</span><span class="tx">Xáo trộn</span><span class="n" id="nShuffle">3</span></button>
        <button class="tool" id="tHint"><span class="ic" style="background:linear-gradient(180deg,#ffd257,#e8a012)">💡</span><span class="tx">Gợi ý nước đi</span><span class="n" id="nHint">3</span></button>
        <button class="tool" id="tBreak"><span class="ic" style="background:linear-gradient(180deg,#f98070,#dd4b39)">🔨</span><span class="tx">Loại bỏ 1 ô</span><span class="n" id="nBreak">2</span></button>
        <button class="tool" id="tTime"><span class="ic" style="background:linear-gradient(180deg,#66d68f,#2f9a56)">⏰</span><span class="tx">Thêm 5 nước đi</span><span class="n" id="nTime">2</span></button>
      </div>
      <div class="card"><h4>Mẹo dược sĩ</h4>
        <div class="tip"><div class="who">👩‍⚕️</div><div class="txt"><b>MẸO</b><span id="tipTx">Ghép 3 hộp CÙNG NHÓM tác dụng dược lý — tên thuốc khác nhau vẫn được!</span></div></div>
      </div>
      <div class="card" style="padding:9px"><button class="btn blue" style="width:100%;margin:0" id="btnBook2">📖 Sổ tay dược sĩ</button></div>
    </div>
  </div>

  <div class="ftr">
    <button class="rbtn" id="btnHome" title="Về trang thực hành">🏠</button>
    <button class="rbtn" id="btnNew" title="Chơi lại màn này">🔄</button>
    <div class="combo"><span>COMBO x<span id="cbX">1</span></span><div class="cb-out"><div class="cb-in" id="cbBar"></div></div></div>
    <div class="combo trophies"><span>🏆 <span id="tG">0</span></span><span>🥈 <span id="tS">0</span></span><span>🥉 <span id="tB">0</span></span></div>
  </div>
</div>
<div class="mask" id="mask"><div class="modal" id="modal"></div></div>
`;
