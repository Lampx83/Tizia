// Phần thân trang /admin/campus-editor.
export const HTML = `
<header>
  <a class="back" href="/admin">← Admin</a>
  <h1>🗺️ Campus Editor</h1>
  <span class="badge">PHASE 1</span>

  <span class="grow"></span>

  <label style="font-size:12px; color:var(--muted);">Trường:</label>
  <!-- Options được DOMAIN_META populate (xem module bên dưới)
       Hardcode 6 trường mở làm fallback nếu module fail; đầy đủ 23 trường
       sẽ được render khi DOMAIN_META load xong. -->
  <select id="domain">
    <optgroup label="🎒 Phổ thông">
      <option value="preschool">🌸 Mầm non (Hoa Sen)</option>
      <option value="primary">📚 Tiểu học</option>
      <option value="secondary">🏫 THCS</option>
      <option value="highschool">🎓 THPT</option>
    </optgroup>
    <optgroup label="🎓 Đại học & Cao đẳng (đã mở)">
      <option value="it">💻 Công nghệ thông tin</option>
      <option value="pharmacy">💊 Dược</option>
    </optgroup>
  </select>

  <button class="btn" id="undoBtn" title="Undo (Ctrl+Z)" disabled style="padding:7px 10px;">↺ Undo</button>
  <button class="btn" id="redoBtn" title="Redo (Ctrl+Shift+Z)" disabled style="padding:7px 10px;">↻ Redo</button>
  <button class="btn" id="reloadIframe" title="Reload map">↻ Reload</button>
  <button class="btn" id="zoomOut" title="Thu nhỏ" style="padding:7px 10px;">−</button>
  <span id="zoomVal" style="font-size:12px; color:var(--muted); min-width:36px; text-align:center;">100%</span>
  <button class="btn" id="zoomIn" title="Phóng to" style="padding:7px 10px;">+</button>
  <button class="btn" id="zoomReset" title="Reset zoom" style="padding:7px 10px; font-size:11px;">⊡</button>
  <button class="btn" id="downloadDefault" title="Export current effective layout">⤓ Export</button>
  <button class="btn primary" id="save">💾 Lưu</button>
  <button class="btn warn" id="reset" title="Xoá override, về default">↶ Reset default</button>
</header>

<main>
  <div class="map-wrap">
    <iframe id="canvas" src="about:blank"></iframe>
  </div>

  <aside style="width:380px; background:var(--bg2); border-left:1px solid var(--border); display:flex; flex-direction:column; min-height:0;">
    <div style="padding:8px 14px; border-bottom:1px solid var(--border); display:flex; align-items:center; gap:8px; font-size:12px;">
      <span id="dirtyDot" style="display:none; color:var(--warn); font-size:14px;" title="Có thay đổi chưa lưu">●</span>
      <span style="color:var(--muted); font-weight:700; text-transform:uppercase; letter-spacing:.5px;">Bảng điều khiển</span>
    </div>

    <div class="tab-bar">
      <button class="tab-btn active" data-tab="inspector">🔍 Inspector</button>
      <button class="tab-btn" data-tab="palette">🧱 Thư viện</button>
      <button class="tab-btn" data-tab="walls">🧱 Tường</button>
      <button class="tab-btn" data-tab="roads">🛣️ Đường</button>
      <button class="tab-btn" data-tab="json">📝 JSON</button>
    </div>

    <!-- Inspector tab -->
    <div id="tab-inspector" class="tab-pane active">
      <div id="inspectorEmpty" class="hint" style="text-align:center; padding:20px 0;">
        <div style="font-size:32px; margin-bottom:8px;">🖱️</div>
        Click toà nhà hoặc hàng rào/cây trên bản đồ để chọn.<br>
        <span style="color:var(--muted); font-size:11px;">Drag di chuyển · nút xoay · <code>Del</code> xoá</span>
      </div>

      <!-- Building inspector -->
      <div id="inspector" style="display:none;">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
          <span id="iEmoji" style="font-size:28px;"></span>
          <div style="flex:1;">
            <div id="iName" style="font-weight:700; font-size:14px;"></div>
            <div id="iId" style="color:var(--muted); font-size:11px; font-family:ui-monospace,Menlo,monospace;"></div>
          </div>
        </div>
        <div class="row"><label>Tên</label><input id="fName" type="text"></div>
        <div class="row"><label>Emoji</label><input id="fEmoji" type="text" maxlength="4"></div>
        <div class="row"><label>Vị trí gx</label><input id="fGx" type="number" step="0.5"></div>
        <div class="row"><label>Vị trí gy</label><input id="fGy" type="number" step="0.5"></div>
        <div class="row"><label>Scale</label><input id="fScale" type="number" step="0.05" min="0.3" max="2"></div>
        <div class="row">
          <label>Xoay</label>
          <div style="display:flex; gap:6px; flex:1;">
            <button class="btn" id="bRotCCW" style="flex:1; font-size:16px;" title="Xoay ngược chiều kim đồng hồ">⟲</button>
            <span id="bRotVal" style="min-width:40px; text-align:center; line-height:32px; font-size:13px; color:var(--muted);">90°</span>
            <button class="btn" id="bRotCW"  style="flex:1; font-size:16px;" title="Xoay chiều kim đồng hồ">⟳</button>
          </div>
        </div>
        <div class="row"><label>Pin màu</label><input id="fPin" type="color"></div>
        <div class="row"><label>Cờ trường</label><input id="fFlag" type="checkbox"></div>
        <button class="btn bad" id="iDelete" style="width:100%; margin-top:12px;">🗑️ Xoá toà nhà</button>
      </div>

      <!-- Decor inspector (hàng rào, cây, xe, prop) -->
      <div id="inspectorDecor" style="display:none;">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
          <span style="font-size:28px;">🧱</span>
          <div style="flex:1;">
            <div id="dName" style="font-weight:700; font-size:14px;"></div>
            <div id="dPos" style="color:var(--muted); font-size:11px; font-family:ui-monospace,Menlo,monospace;"></div>
          </div>
        </div>
        <div class="row">
          <label>Xoay</label>
          <div style="display:flex; gap:6px; flex:1;">
            <button class="btn" id="dRotCCW" style="flex:1; font-size:16px;" title="Xoay ngược chiều kim đồng hồ">⟲</button>
            <span id="dRotVal" style="min-width:40px; text-align:center; line-height:32px; font-size:13px; color:var(--muted);">0°</span>
            <button class="btn" id="dRotCW"  style="flex:1; font-size:16px;" title="Xoay chiều kim đồng hồ">⟳</button>
          </div>
        </div>
        <div class="row"><label>Scale</label>
          <input id="dScale" type="number" step="0.1" min="0.2" max="4" value="1" style="flex:1; background:#020617; color:var(--txt); border:1px solid var(--border); border-radius:6px; padding:6px 8px; font-size:13px;">
        </div>
        <div class="row" style="margin-top:4px;"><label>Pin màu</label>
          <input id="dPin" type="color" value="#94a3b8" style="width:50px; height:30px; border:1px solid var(--border); border-radius:6px; background:transparent; cursor:pointer;">
          <button class="btn" id="dPinClear" style="font-size:11px; padding:4px 8px; color:var(--muted);">Xoá pin</button>
        </div>
        <div class="hint" style="margin:4px 0 0; font-size:11px;">Drag di chuyển · ⟲⟳ xoay · chấm màu hiện trên map.</div>
        <button class="btn bad" id="dDelete" style="width:100%; margin-top:10px;">🗑️ Xoá</button>
      </div>
    </div>

    <!-- Palette tab -->
    <div id="tab-palette" class="tab-pane">
      <div id="placingBanner">
        🎯 Đang đặt: <span id="placingName"></span>
        <span class="cancel-place" title="Huỷ (Esc)" onclick="cancelPlace()">✕</span>
      </div>
      <div class="kind-toggle">
        <button class="kind-btn active" data-kind="building" onclick="setKind('building',this)">🏠 Toà nhà</button>
        <button class="kind-btn" data-kind="decor" onclick="setKind('decor',this)">🌳 Trang trí</button>
      </div>
      <input class="palette-search" type="search" id="palSearch" placeholder="🔍 Tìm model...">
      <div id="palGrid" style="font-size:12px; color:var(--muted); padding:20px 0; text-align:center;">Đang tải...</div>
    </div>

    <!-- Walls tab -->
    <div id="tab-walls" class="tab-pane">
      <div id="wallBanner" style="display:none; background:#0d2a1a; border:1px solid var(--ok); border-radius:8px; padding:9px 12px; margin-bottom:10px; font-size:12px; color:var(--ok);">
        ✏️ Đang vẽ tường — click 2 điểm để tạo 1 đoạn, có thể chain liên tục.
        <span style="float:right; cursor:pointer; color:var(--muted);" onclick="stopWallMode()" title="Dừng vẽ (Esc)">✕</span>
      </div>
      <div style="display:flex; gap:6px; margin-bottom:10px;">
        <button class="btn primary" id="wallStartBtn" style="flex:1; font-size:13px;">✏️ Bắt đầu vẽ</button>
        <button class="btn bad" id="wallClearBtn" style="font-size:12px;" title="Xoá hết tường">🗑️ Xoá tất cả</button>
      </div>
      <div class="hint">
        <b>Cách dùng:</b> bấm <code>Bắt đầu vẽ</code> → click điểm <b>A</b> trên map → click điểm <b>B</b> → tự ra 1 đoạn tường thẳng (snap 0.5 grid, auto axis-align). Click tiếp để chain. <code>Esc</code> bỏ điểm A; <code>Esc</code> lần 2 dừng vẽ.<br>
        <b>Chọn/xoá:</b> click tường để chọn (viền vàng) → <code>Del</code> để xoá.
      </div>
      <div style="margin-top:14px;">
        <div class="pack-label" style="display:flex; align-items:center; gap:6px;">
          Danh sách tường <span id="wallCount" style="color:var(--muted);">(0)</span>
        </div>
        <div id="wallList" style="font-size:12px; color:var(--muted);">Chưa có tường nào.</div>
      </div>
    </div>

    <!-- Roads tab -->
    <div id="tab-roads" class="tab-pane">
      <div id="roadBanner" style="display:none; background:#0d2a1a; border:1px solid var(--ok); border-radius:8px; padding:9px 12px; margin-bottom:10px; font-size:12px; color:var(--ok);">
        ✏️ Đang vẽ đường <b id="roadModeKindLbl">nội bộ</b> — click 2 điểm để tạo 1 đoạn.
        <span style="float:right; cursor:pointer; color:var(--muted);" onclick="stopRoadMode()" title="Dừng vẽ (Esc)">✕</span>
      </div>
      <div style="margin-bottom:10px;">
        <div class="pack-label">Loại đường</div>
        <div class="kind-toggle" style="margin-bottom:0">
          <button class="kind-btn active" data-rkind="internal" id="rkInternal">🚲 Nội bộ</button>
          <button class="kind-btn" data-rkind="main" id="rkMain">🚗 Đường lớn</button>
        </div>
        <div class="hint" style="margin:6px 0 0; font-size:11px;">
          <b>Nội bộ</b>: trong trường, lối đi xe đạp · hẹp + nhạt + không vạch.<br>
          <b>Đường lớn</b>: ngoài trường, ô tô · rộng + xám đậm + vạch trắng.
        </div>
      </div>
      <div style="display:flex; gap:6px; margin-bottom:10px;">
        <button class="btn primary" id="roadStartBtn" style="flex:1; font-size:13px;">✏️ Bắt đầu vẽ</button>
        <button class="btn bad" id="roadClearBtn" style="font-size:12px;" title="Xoá hết đường">🗑️ Xoá tất cả</button>
      </div>
      <div class="hint">
        <b>Cách dùng:</b> chọn loại → bấm <code>Bắt đầu vẽ</code> → click 2 điểm trên map (auto axis-align). Chain liên tục. <code>Esc</code> bỏ điểm A; <code>Esc</code> lần 2 dừng vẽ.
      </div>
      <div style="margin-top:14px;">
        <div class="pack-label" style="display:flex; align-items:center; gap:6px;">
          Danh sách đường <span id="roadCount" style="color:var(--muted);">(0)</span>
        </div>
        <div id="roadList" style="font-size:12px; color:var(--muted);">Chưa có đường nào.</div>
      </div>
    </div>

    <!-- JSON tab -->
    <div id="tab-json" class="tab-pane">
      <div class="hint">Snapshot JSON của map hiện tại. Sửa rồi bấm Lưu.</div>
      <textarea id="json" spellcheck="false" placeholder='{"buildings":[...]}'
                style="width:100%; height:55vh; background:#020617; color:#cbd5e1; border:1px solid var(--border); border-radius:8px; padding:10px; font-family:ui-monospace,Menlo,monospace; font-size:11.5px;"></textarea>
      <div style="display:flex; gap:6px; margin-top:8px;">
        <button class="btn" id="loadFromServer" style="flex:1;">⤓ Load server</button>
        <button class="btn" id="pickFile" style="flex:1;">📁 Import</button>
        <input type="file" id="file" accept=".json" hidden>
      </div>
    </div>
  </aside>
</main>

<div class="toast" id="toast"></div>

<!-- Populate select#domain từ DOMAIN_META để admin thấy đủ 23 trường;
     trường locked tạm cho admin chọn (để prep layout trước go-live). -->
`;
