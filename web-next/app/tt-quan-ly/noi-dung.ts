// Phần thân trang /tt-quan-ly.
export const HTML = `
<div class="wrap">
  <h1>📋 Quản lý Nhà thuốc thực hành</h1>
  <p class="sub">Tải danh sách lớp để giới hạn người vào, và xem bảng phân tích thao tác của người học. <a href="/tu-thuoc-mo-phong">← Về trang luyện tập</a></p>
  <div id="deny" class="card" hidden><b>Bạn không có quyền ở trang này.</b> Hãy đăng nhập bằng tài khoản giảng viên quản lý (admin, hoặc tài khoản được cấu hình).</div>

  <div id="main" hidden>
  <div class="card">
    <h2>1) Danh sách lớp được phép vào</h2>
    <p class="mut">File Excel (.xlsx) hoặc CSV có 3 cột: <b>Mã sinh viên</b>, <b>Họ tên</b>, <b>Lớp</b> (dòng đầu là tiêu đề). Sau khi tải lên, <b>chỉ sinh viên có mã + lớp khớp danh sách</b> mới vào được trang luyện tập.
      Khi chưa tải danh sách, trang để mở cho mọi người.</p>
    <div class="row">
      <input type="file" id="file" accept=".xlsx,.xls,.csv,.txt">
      <label class="row" style="gap:6px"><input type="radio" name="mode" value="replace" checked> Thay toàn bộ danh sách</label>
      <label class="row" style="gap:6px"><input type="radio" name="mode" value="append"> Thêm vào danh sách cũ</label>
      <button id="up" disabled>⬆ Tải lên</button>
    </div>
    <div id="upMsg" class="msg"></div>
    <p class="mut" id="rosterInfo"></p>
    <div class="row"><button class="ghost" id="viewRoster">👁 Xem danh sách hiện tại</button><button class="bad" id="clearRoster">🗑 Xoá danh sách (mở lại cho mọi người)</button></div>
    <div id="rosterBox" class="scroll" hidden style="margin-top:10px"></div>
  </div>

  <div class="card">
    <h2>2) Mở khoá nhiệm vụ cho lớp</h2>
    <p class="mut">Nhiệm vụ 1, 2 luôn mở. Nhiệm vụ 3, 4, 5 chỉ mở khi cô tích ô tương ứng (hàng <b>Tất cả lớp</b> mở cho mọi lớp). Sinh viên đang ở trang sẽ thấy nhiệm vụ mở trong vòng 1 phút, không cần tải lại. Nhiệm vụ 4, 5 đang xây dựng nên tích trước cũng chưa có gì để làm.</p>
    <div class="scroll" style="max-height:300px"><table class="unl"><thead><tr><th>Lớp</th><th>Nhiệm vụ 3</th><th>Nhiệm vụ 4</th><th>Nhiệm vụ 5</th></tr></thead><tbody id="unlTb"></tbody></table></div>
    <div id="unlMsg" class="msg"></div>
  </div>

  <div class="card">
    <h2>3) Bảng phân tích thao tác của người học</h2>
    <div class="row" style="margin-bottom:8px">
      <select id="fClass"><option value="">Tất cả lớp</option></select>
      <input id="fText" placeholder="Tìm mã SV / họ tên">
      <button class="ghost" id="reload">↻ Làm mới</button>
      <button id="dlTable">⬇ Tải bảng về (Excel)</button>
      <a class="btn ghost" href="/api/tt/manage/export.csv">⬇ Xuất nhật ký (CSV)</a>
    </div>
    <p class="mut">Thời gian hoạt động = tổng các khoảng giữa hai thao tác liên tiếp cách nhau dưới 5 phút. Bấm một dòng để xem dòng thời gian chi tiết.</p>
    <p class="mut">Từ 10/12, mỗi sinh viên khai mã sinh viên và lớp <b>một lần</b> khi vào trang; kết quả luyện tập trước đó bằng tài khoản Tizia được tự gộp vào mã đã khai. Ai <b>chưa khai</b> thì tạm xếp lớp khi họ tên trùng khớp với danh sách (ghi chú <span class="pill">ghép theo tên</span>), còn lại nằm ở "Tài khoản Tizia". Vì vậy "chưa ghi nhận" có thể là sinh viên đã luyện tập nhưng chưa vào lại để khai.</p>
    <p class="mut" id="tierLegend"></p>
    <div class="scroll"><table><thead><tr><th>Mã SV</th><th>Họ tên</th><th>Lớp</th><th>Số lần vào</th><th>Số thao tác</th><th>Thời gian hoạt động</th><th>Bậc NV1</th><th>Bậc NV2</th><th>Bậc NV3</th><th>Bậc NV4</th><th>Bậc NV5</th><th>Bậc nghề (Quỹ nhà thuốc)</th><th>Tiền đã kiếm</th><th>Tủ / thẻ đã thuộc</th><th>Nhiệm vụ hoàn thành</th><th>Lần báo lỗi</th><th>Câu hỏi trợ lý</th><th>Mở phần mềm</th><th>Lần cuối</th></tr></thead><tbody id="tb"></tbody></table></div>
    <div id="sumMsg" class="msg mut"></div>
  </div>

  <div class="card">
    <h2>4) Góp ý của học viên về mô phỏng</h2>
    <p class="mut">Học viên gửi bằng nút nổi <b>💬 Góp ý</b> ngay trên nút Trợ lý AI ở góc phải màn hình. Mỗi góp ý kèm nhiệm vụ, bước đang làm lúc gửi. Cô đánh dấu trạng thái, ghi chú ngay trong bảng (lưu tự động).</p>
    <div id="fbStat"></div>
    <div class="row" style="margin-bottom:8px">
      <select id="fbSt"><option value="">Mọi trạng thái</option></select>
      <select id="fbCat"><option value="">Mọi loại</option></select>
      <select id="fbMis"><option value="">Mọi nhiệm vụ</option><option value="0">Chung</option><option value="1">Nhiệm vụ 1</option><option value="2">Nhiệm vụ 2</option><option value="3">Nhiệm vụ 3</option><option value="4">Nhiệm vụ 4</option><option value="5">Nhiệm vụ 5</option></select>
      <select id="fbCls"><option value="">Tất cả lớp</option></select>
      <label class="row" style="gap:6px"><input type="checkbox" id="fbOnlySv" checked> Chỉ học viên (ẩn góp ý của giảng viên, tài khoản thử)</label>
      <button class="ghost" id="fbReload">↻ Làm mới</button><button class="ghost" id="fbCsv">⬇ Xuất góp ý (CSV)</button>
    </div>
    <div class="scroll fbbang"><table><thead><tr><th>Thời điểm</th><th>Người gửi</th><th>Loại</th><th>Nhiệm vụ</th><th>Nội dung</th><th>Trạng thái</th><th class="fbgc">Ghi chú của giảng viên</th></tr></thead><tbody id="fbTb"></tbody></table></div>
    <div id="fbMsg" class="msg mut"></div>
  </div>

  <div class="card">
    <h2>5) Đăng nhập với tư cách sinh viên</h2>
    <p class="mut">Chọn một sinh viên để mở trang luyện tập <b>đúng như sinh viên đó thấy</b> (tên, lớp, nhiệm vụ đã mở theo lớp, cửa vẫn khoá). Thao tác của cô trong lúc xem được ghi dưới mã giảng viên, <b>không</b> ghi vào số liệu của sinh viên. Muốn quay lại: bấm "↩ Quay lại giảng viên" ở góc dưới trái trang luyện tập.</p>
    <div class="row">
      <select id="vaClass"><option value="">— chọn lớp —</option></select>
      <select id="vaStu" disabled><option value="">— chọn sinh viên —</option></select>
      <button id="vaGo" disabled>👁 Đăng nhập với tư cách sinh viên này</button>
    </div>
    <div id="vaMsg" class="msg"></div>
  </div>

  <div class="card" id="dgv">
    <h2>6) Đồng giảng viên</h2>
    <p class="mut" id="dgvInfo">Người được thêm dùng được mọi mục trên trang này: danh sách lớp, kết quả, góp ý, xem với tư cách sinh viên. Họ phải <b>đăng nhập Tizia bằng Google</b> đúng email được thêm.</p>
    <form class="row" id="dgvForm" hidden>
      <input type="email" id="dgvEmail" placeholder="Email Google, ví dụ ten@gmail.com" aria-label="Email Google của đồng giảng viên" maxlength="200" autocomplete="off" required>
      <input type="text" id="dgvName" placeholder="Họ tên (không bắt buộc)" aria-label="Họ tên" maxlength="80" autocomplete="off">
      <button id="dgvAdd">Thêm</button>
    </form>
    <div id="dgvMsg" class="msg" role="status"></div>
    <div class="scroll" id="dgvBox" hidden style="margin-top:10px;max-height:300px"><table><thead><tr><th>Email</th><th>Họ tên</th><th>Tình trạng</th><th>Ngày thêm</th><th></th></tr></thead><tbody id="dgvTb"></tbody></table></div>
  </div>
  </div>
</div>
<dialog id="dlg"><div class="dh"><b id="dt"></b><button class="ghost" onclick="dlg.close()">Đóng</button></div><div class="db"><table><thead><tr><th>Thời điểm</th><th>Thao tác</th><th>Chi tiết</th></tr></thead><tbody id="dbody"></tbody></table></div></dialog>
`;
