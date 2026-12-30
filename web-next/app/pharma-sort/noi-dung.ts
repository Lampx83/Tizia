// Phần thân trang /pharma-sort. Biểu tượng do public/js/gpp/tro-choi.js điền vào các thẻ có data-ic.
export const HTML = `
<div id="tc" class="sort">
  <header class="dau">
    <a class="nut" href="/nhathuocthuchanh" aria-label="Về nhà thuốc" title="Về nhà thuốc" data-ic="ve"></a>
    <button class="man" id="btnMap" title="Bản đồ màn"><small>Màn</small><b id="lvl">1</b></button>
    <div class="muc" id="goalList"></div>
    <div class="nuoc" id="nuoc"><b id="time">25</b><small>lượt</small></div>
    <div class="diem"><b id="score">0</b><div class="sao" id="stars"></div></div>
    <button class="nut" id="btnSound" aria-label="Bật tắt âm thanh" title="Bật tắt âm thanh" data-ic="loa"></button>
    <button class="nut so" id="btnBook" aria-label="Sổ tay thuốc" title="Sổ tay thuốc" data-ic="so"></button>
  </header>
  <div class="day-tu" id="lanes"></div>
  <div class="goi" id="goi" aria-live="polite"></div>
  <div class="quay" id="quay"><div id="grid"></div></div>
  <div class="duoi">
    <div class="vua" id="vua" aria-live="polite"></div>
    <div class="cong-cu">
      <button id="bHint" data-ic="den" data-chu="Gợi ý" data-dem="nHint"></button>
      <button id="bShuffle" data-ic="dao" data-chu="Đổi hộp" data-dem="nShuffle"></button>
      <button id="bQuiz" class="do" data-ic="do" data-chu="Đố nhanh, thêm 5 lượt" data-dem="nQuiz"></button>
    </div>
  </div>
</div>
<div class="mask" id="mask"><div class="hop" id="modal" role="dialog" aria-modal="true"></div></div>
`;
