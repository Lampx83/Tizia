'use client';

import { useEffect } from 'react';

// Vườn dược liệu 3D: trang chỉ dựng khung tĩnh (thanh trên, bảng thông tin, ô đố vui) và CSS,
// rồi nạp module /legacy/herb-garden-3d.js để dựng cảnh. Module gắn <canvas> thẳng vào <body>
// nên CSS để ở phạm vi document. importmap phải có mặt trước khi module chạy.
const LEGACY_CSS = `
  * { box-sizing:border-box; }
  html,body { margin:0; height:100%; font-family:'Inter',system-ui,sans-serif; color:#17301f; overflow:hidden; background:#bfe0f0; }
  body > canvas { position:fixed; inset:0; display:block; touch-action:none; }
  .vuon [hidden] { display:none !important; }
  /* body của trang mang màu chữ nền tối (lớp text-foreground) nên màu chữ của vườn phải đặt ngay ở đây */
  .vuon { color:#17301f; }
  /* menu Tizia dính ở trên cùng cao 57px → thanh của phòng nằm ngay dưới */
  .vuon .thanh { position:fixed; top:57px; left:0; right:0; z-index:10; display:flex; gap:10px; align-items:center; padding:8px 14px; background:rgba(255,255,255,.9); border-bottom:1px solid rgba(20,60,35,.14); }
  .vuon a.lui { color:#17301f; font-weight:700; font-size:15px; text-decoration:none; white-space:nowrap; }
  .vuon select, .vuon button, .vuon .nut { height:36px; border-radius:9px; border:1px solid #b9cbbf; background:#fff; color:#17301f; font:600 14px 'Inter',system-ui,sans-serif; padding:0 12px; cursor:pointer; }
  .vuon select { min-width:190px; max-width:46vw; }
  .vuon button:hover, .vuon .nut:hover { border-color:#2e7d4c; } .vuon :focus-visible { outline:3px solid #2e7d4c66; outline-offset:1px; }
  .vuon .gian { flex:1; }
  .vuon #ve-vuon, .vuon #phan, .vuon #the, .vuon #thuoc { display:none; }
  body.xem .vuon #ve-vuon { display:inline-block; } body.xem .vuon a.lui, body.xem .vuon #nut-do { display:none; }
  .vuon #the { position:fixed; left:0; top:109px; bottom:0; width:300px; z-index:9; padding:22px 20px 96px; overflow:auto; background:#f5f8f4; border-right:1px solid #dbe5dc; }
  body.xem .vuon #the { display:block; }
  .vuon #the h1 { margin:0; font-size:26px; line-height:1.2; } .vuon #x-la { font-style:italic; font-size:16px; margin:6px 0 2px; } .vuon #x-ho { font-size:15px; }
  .vuon dl { margin:18px 0 0; } .vuon dt { font-size:13px; color:#4d6655; margin-top:12px; } .vuon dd { margin:2px 0 0; font-size:15px; line-height:1.45; }
  .vuon #x-cao { margin:16px 0 0; font-size:14px; color:#4d6655; }
  .vuon .cap { display:flex; gap:8px; margin-top:18px; flex-wrap:wrap; } .vuon .nut { display:inline-flex; align-items:center; text-decoration:none; background:#2e7d4c; border-color:#2e7d4c; color:#fff; }
  .vuon #phan { position:fixed; bottom:16px; left:calc(50% + 150px); transform:translateX(-50%); z-index:9; gap:6px; } body.xem .vuon #phan { display:flex; } .vuon #phan .on { background:#2e7d4c; border-color:#2e7d4c; color:#fff; }
  .vuon #thuoc { position:fixed; right:18px; bottom:20px; z-index:8; width:160px; text-align:right; font-size:13px; pointer-events:none; } body.xem .vuon #thuoc { display:block; } .vuon #thuoc-v { height:7px; margin:3px 0 0 auto; border:solid #17301f; border-width:0 2px 2px; }
  .vuon #do, .vuon #bao, .vuon #dang-trong { position:fixed; left:50%; transform:translateX(-50%); z-index:11; max-width:92vw; border-radius:10px; padding:9px 16px; font-size:16px; text-align:center; background:#fff; border:1px solid #b9cbbf; }
  .vuon #do { top:118px; font-weight:600; } .vuon #bao { top:172px; background:#17301f; color:#fff; border:0; font-size:15px; } .vuon #dang-trong { bottom:16px; font-size:14px; padding:6px 14px; } body.xem .vuon #dang-trong { display:none; }
  .vuon #man { position:fixed; inset:0; z-index:7; background:#fff; opacity:0; pointer-events:none; transition:opacity .18s; } .vuon #man.on { opacity:1; }
  .vuon #loading { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; font-size:16px; z-index:20; }
  @media (max-width:760px){
    .vuon select { min-width:0; flex:1; } .vuon .gian { display:none; }
    .vuon #the { top:auto; right:0; width:auto; max-height:34vh; padding:12px 16px 14px; border:0; border-top:1px solid #dbe5dc; }
    .vuon #the h1 { font-size:20px; } .vuon #x-la { font-size:15px; margin-top:2px; } .vuon dl { margin-top:4px; } .vuon dt { margin-top:7px; } .vuon #x-cao { margin-top:8px; } .vuon .cap { margin-top:10px; }
    .vuon #phan { left:12px; transform:none; bottom:calc(34vh + 10px); } .vuon #thuoc { right:12px; bottom:calc(34vh + 14px); width:110px; }
  }
`;

const IMPORT_MAP = JSON.stringify({
  imports: {
    three: '/vendor/three-0.160/build/three.module.js',
    'three/addons/': '/vendor/three-0.160/examples/jsm/',
  },
});

// Giữ nguyên các id: module tìm phần tử theo id.
const SKELETON = `
<div class="vuon">
<div class="thanh">
  <a class="lui" href="/space?b=garden&domain=pharmacy">← Vườn dược liệu</a>
  <button type="button" id="ve-vuon">← Về vườn</button>
  <select id="chon" aria-label="Chọn cây" disabled><option>Chọn cây…</option></select>
  <span class="gian"></span>
  <button type="button" id="nut-do">Đố vui</button>
</div>
<div id="man"></div>
<aside id="the" aria-live="polite">
  <h1 id="x-ten"></h1>
  <div id="x-la"></div>
  <div id="x-ho"></div>
  <dl id="x-kv"></dl>
  <p id="x-cao"></p>
  <div class="cap">
    <button type="button" id="truoc">Cây trước</button><button type="button" id="sau">Cây sau</button>
    <a class="nut" id="x-hoa" href="/phan-tich-hoa">Phân tích hoa</a>
  </div>
</aside>
<div id="phan"><button type="button" data-p="cay" class="on">Cả cây</button><button type="button" data-p="ngon">Ngọn</button><button type="button" data-p="re">Gốc rễ</button></div>
<div id="thuoc"><span id="thuoc-t"></span><div id="thuoc-v"></div></div>
<div id="do" hidden></div>
<div id="bao" role="status" hidden></div>
<div id="dang-trong"></div>
<div id="loading">Đang dựng vườn…</div>
</div>
`;

export default function HerbGarden3DPage() {
  useEffect(() => {
    // 1) CSS gốc vào <head> (engine append <canvas> thẳng vào document.body).
    const style = document.createElement('style');
    style.dataset.herbGardenLegacy = '1';
    style.textContent = LEGACY_CSS;
    document.head.appendChild(style);

    // 2) importmap — chỉ 1 importmap/tài liệu và phải xuất hiện trước khi bất kỳ
    //    module nào resolve import. Guard theo id để không thêm trùng khi
    //    client-navigate quay lại.
    if (!document.getElementById('herb-garden-importmap')) {
      const map = document.createElement('script');
      map.type = 'importmap';
      map.id = 'herb-garden-importmap';
      map.textContent = IMPORT_MAP;
      document.head.appendChild(map);
    }

    // 3) Nạp engine vanilla (module). ?ts để re-execute khi quay lại trang.
    const script = document.createElement('script');
    script.type = 'module';
    script.src = `/legacy/herb-garden-3d.js?ts=${Date.now()}`;
    document.body.appendChild(script);

    return () => {
      (window as unknown as { __vuonDong?: () => void }).__vuonDong?.();
      document.body.classList.remove('xem');
      script.remove();
      style.remove();
      // <canvas> engine append thẳng vào body → dọn để re-mount sạch.
      document.querySelectorAll('body > canvas').forEach((c) => c.remove());
      // importmap KHÔNG gỡ: đã dùng để resolve module; giữ lại vô hại (chỉ map three).
    };
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: SKELETON }} />;
}
