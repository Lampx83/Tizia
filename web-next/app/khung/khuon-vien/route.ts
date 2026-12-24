// Khuôn viên 3D của một trường (?domain=…), nhúng trong /school.
// Trả nguyên một tài liệu nhẹ (không kèm khung React của Tizia) vì trang này chỉ sống trong iframe.
import { khung } from '../khung';

const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<base href="/campus-proto/" />
<link rel="stylesheet" href="/fonts/tizia-icons.css?v=1">
<meta name="robots" content="noindex" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Khuôn viên 3D · Tizia</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: #cfe6ef; font-family: 'Inter', TiziaIcon, system-ui, sans-serif; color: #16303b; -webkit-tap-highlight-color: transparent; }
  canvas { display: block; touch-action: none; outline: none; }
  .btn { display: inline-flex; align-items: center; gap: 7px; height: 40px; padding: 0 14px; border: 0; border-radius: 20px; background: rgba(255,255,255,.94); color: #16303b; font: 600 13.5px 'Inter', TiziaIcon, system-ui, sans-serif; box-shadow: 0 4px 16px rgba(22,48,59,.18); cursor: pointer; text-decoration: none; }
  .btn:hover { background: #fff; } .btn:focus-visible, .lr:focus-visible { outline: 3px solid #1f7a8c; outline-offset: 2px; }
  #bar { position: fixed; left: 14px; bottom: 14px; z-index: 12; display: flex; gap: 8px; }
  #list { position: fixed; left: 14px; bottom: 64px; z-index: 12; width: min(300px, calc(100vw - 28px)); max-height: min(60vh, 460px); overflow: auto; padding: 8px; border-radius: 16px; background: rgba(255,255,255,.96); box-shadow: 0 10px 34px rgba(22,48,59,.24); }
  #list[hidden] { display: none; }
  .lr { display: flex; width: 100%; align-items: center; gap: 10px; min-height: 38px; padding: 4px 10px; border: 0; border-radius: 10px; background: none; color: inherit; font: 500 13.5px 'Inter', TiziaIcon, system-ui, sans-serif; text-align: left; cursor: pointer; }
  .lr:hover, .lr.on { background: #e3f0f2; } .lr span:first-child { width: 20px; text-align: center; font-size: 16px; }
  #tip { position: fixed; z-index: 11; left: 0; top: 0; padding: 7px 12px; border-radius: 10px; background: #16303b; color: #fff; font-weight: 600; font-size: 13px; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity .12s; }
  #card { position: fixed; z-index: 13; left: 50%; bottom: 16px; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 16px; border-radius: 24px; background: #fff; box-shadow: 0 8px 28px rgba(22,48,59,.28); font-weight: 600; font-size: 14.5px; white-space: nowrap; max-width: calc(100vw - 24px); }
  @media (max-width: 640px) { #card { bottom: 66px; } }
  #card[hidden] { display: none; } #card b { overflow: hidden; text-overflow: ellipsis; font-weight: 600; } #card .btn { background: #1f7a8c; color: #fff; box-shadow: none; }
  #loading { position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; background: #cfe6ef; font-weight: 600; font-size: 15px; transition: opacity .4s; }
</style>
<script type="importmap">{ "imports": { "three": "/vendor/three-0.160/build/three.module.js", "three/addons/": "/vendor/three-0.160/examples/jsm/" } }</script>
</head>
<body data-embed>
<div id="loading">Đang dựng khuôn viên…</div>
<div id="tip" role="status"></div>
<div id="card" hidden><b></b><button class="btn" type="button">Vào</button></div>
<div id="list" hidden></div>
<div id="bar"><button class="btn" id="b-list" type="button" aria-expanded="false">🧭 Các toà nhà</button><button class="btn" id="b-spin" type="button" aria-label="Xoay khuôn viên" title="Xoay khuôn viên">🔄</button></div>
<script type="module" src="/campus-proto/campus-3d.js?v=10"></script>
</body>
</html>
`;

export const GET = () => khung(HTML);
