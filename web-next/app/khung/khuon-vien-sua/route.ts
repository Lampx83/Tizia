// Bản đồ 2.5D kéo thả được, nhúng trong /admin/campus-editor.
// Trả nguyên một tài liệu nhẹ (không kèm khung React của Tizia) vì trang này chỉ sống trong iframe.
import { khung } from '../khung';

const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<base href="/campus-proto/" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Campus 2.5D · Tizia</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; font-family: 'Inter', system-ui, sans-serif;
    background: linear-gradient(180deg, #cfeecb 0%, #d9f3d2 60%, #eafff0 100%); }
  #c { display: block; touch-action: none; }
  /* Legend dạng CARD phân nhóm (req #1 Enderboy mục 7) ------------------------
     Mỗi nhóm có heading nhỏ + danh sách dòng. Glassmorphism nhẹ qua backdrop.
     COLLAPSE mặc định → chỉ hiện pill nhỏ, click h4 mở ra (lưu localStorage).
     EXPAND → grid 2 cột để không quá cao đè lên toà nhà. */
  #legend { position:fixed; left:16px; bottom:16px; z-index:12; background:rgba(255,255,255,.92); border-radius:14px; padding:8px 12px 9px; box-shadow:0 8px 24px rgba(0,0,0,.2); color:#1f2937; backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); max-height:62vh; max-width:min(620px, calc(100vw - 32px)); overflow:hidden; min-width: 0; }
  #legend.expanded { overflow:auto; padding:10px 14px 11px; }
  #legend h4 { margin:0; font-size:12px; letter-spacing:1px; color:#0f172a; font-weight:800; display:flex; align-items:center; gap:6px; cursor:pointer; user-select:none; }
  #legend.expanded h4 { margin:0 0 8px; }
  #legend h4 .caret { margin-left:auto; font-size:10px; opacity:.6; transition:transform .15s; }
  #legend.expanded h4 .caret { transform:rotate(180deg); }
  #legend h4 .count { background:rgba(15,23,42,.08); color:rgba(15,23,42,.7); padding:1px 7px; border-radius:10px; font-size:10px; font-weight:700; letter-spacing:0; }
  #legend-rows { display:none; }
  #legend.expanded #legend-rows { display:grid; grid-template-columns: 1fr 1fr; column-gap:14px; row-gap:0; }
  @media (max-width: 640px) { #legend.expanded #legend-rows { grid-template-columns: 1fr; } }
  #legend .cat { font-size:10px; letter-spacing:1.2px; color:rgba(15,23,42,.55); font-weight:700; text-transform:uppercase; margin:8px 0 3px; padding:0 5px; display:flex; align-items:center; gap:5px; break-inside:avoid; }
  #legend .cat:first-child { margin-top:0; }
  #legend .cat::after { content:''; flex:1; height:1px; background:currentColor; opacity:.18; }
  #legend .lr { display:flex; align-items:center; gap:8px; font-size:12px; padding:3px 6px; border-radius:7px; cursor:pointer; transition:background .12s, transform .12s; break-inside:avoid; }
  #legend .lr:hover { background:rgba(192,57,43,.12); transform:translateX(2px); }
  #legend .lr.active { background:rgba(192,57,43,.12); box-shadow: inset 2px 0 0 currentColor; }
  #legend .lr .e { width:18px; text-align:center; font-size:14px; }
  .back { position:fixed; left:18px; top:16px; z-index:11; background:rgba(15,23,42,.7); color:#fff; text-decoration:none; padding:7px 13px; border-radius:20px; font-size:12.5px; backdrop-filter:blur(8px); }
  .credit { position:fixed; right:16px; bottom:16px; z-index:11; color:#33506a; font-size:11px; opacity:.7; }
  #tip { position:fixed; z-index:20; background:#fff; color:#1f2937; font-weight:800; font-size:13px; padding:6px 11px; border-radius:10px; box-shadow:0 6px 18px rgba(0,0,0,.25); pointer-events:none; opacity:0; transition:opacity .12s; transform:translate(-50%,-130%); white-space:nowrap; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
  #toast { position:fixed; left:50%; top:24px; transform:translateX(-50%) translateY(-10px); z-index:21; background:#16a34a; color:#fff; font-weight:800; padding:10px 18px; border-radius:12px; opacity:0; transition:opacity .25s, transform .25s; box-shadow:0 8px 24px rgba(0,0,0,.25); pointer-events:none; }
  #toast.show { opacity:1; transform:translateX(-50%) translateY(0); }
  #loading { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; z-index:30; background:rgba(220,245,255,.92); color:#23506a; font-weight:800; font-size:15px; }
  @media (prefers-reduced-motion: reduce) {
    #legend .lr { transition: none !important; }
  }
</style>
<script type="importmap">
{ "imports": {
  "three": "/vendor/three-0.160/build/three.module.js",
  "three/addons/": "/vendor/three-0.160/examples/jsm/"
} }
</script>
</head>
<body data-embed>
<!-- data-embed: trang này LUÔN là canvas 3D nhúng trong iframe (/school ?embed=1,
     /admin/campus-editor ?edit=1) — KHÔNG bao giờ mở trực tiếp. Báo middleware
     bỏ toàn bộ widget global (auth-header/analytics/FAB/bell) vì chúng gọi fetch
     'api/...' tương đối → phân giải thành /campus-proto/api/... → 404. -->
<canvas id="c"></canvas>
<div id="legend"><h4 id="legend-toggle" role="button" tabindex="0" aria-expanded="false"><span>📍 CHÚ GIẢI</span><span class="count" id="legend-count">0</span><span class="caret">▾</span></h4><div id="legend-rows"></div></div>
<a class="back" href="/">← Tizia</a>
<div class="credit">3D: KayKit (CC0)</div>
<div id="tip"></div>
<div id="toast"></div>
<div id="loading">Đang dựng campus…</div>

<script type="module" src="/khung/khuon-vien-sua.js"></script>
</body>
</html>
`;

export const GET = () => khung(HTML);
