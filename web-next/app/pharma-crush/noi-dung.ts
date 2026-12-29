// Phần thân trang /pharma-crush. Biểu tượng do public/js/gpp/tro-choi.js điền vào các thẻ có data-ic.
// Màn chơi chỉ có: mục tiêu, số lượt, một dòng kiến thức, bàn thuốc và nút Gợi ý. Sổ tay, âm thanh, góp ý nằm trong nút "Màn".
export const HTML = `
<div id="tc" class="crush">
  <header class="tren">
    <a class="nut" href="/nhathuocthuchanh" aria-label="Về nhà thuốc" title="Về nhà thuốc" data-ic="ve"></a>
    <div class="muc" id="goalList"></div>
    <div class="nuoc" id="nuoc"><b id="time">22</b><small>lượt</small></div>
  </header>
  <div class="vua" id="vua" aria-live="polite"></div>
  <div class="giua" id="giua"><div id="board"></div></div>
  <footer class="chan">
    <button class="man" id="btnMap" title="Bản đồ màn"><small>Màn</small><b id="lvl">1</b></button>
    <button class="goi-y" id="tHint" data-ic="den" data-chu="Gợi ý" data-dem="nHint"></button>
  </footer>
  <button id="btnBook" hidden></button><button id="btnSound" data-ic="loa" hidden></button>
</div>
<div class="mask" id="mask"><div class="hop" id="modal" role="dialog" aria-modal="true"></div></div>
`;
