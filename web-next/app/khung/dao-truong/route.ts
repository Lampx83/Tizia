// Các hòn đảo 3D ở trang chủ.
// Trả nguyên một tài liệu nhẹ (không kèm khung React của Tizia) vì trang này chỉ sống trong iframe.
import { khung } from '../khung';

const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Các trường · Tizia</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: transparent; font-family: 'Inter', system-ui, sans-serif; -webkit-tap-highlight-color: transparent; }
  canvas { position: fixed; inset: 0; display: block; touch-action: pan-y; }
  #nhan a { position: fixed; left: 0; top: 0; z-index: 2; display: grid; place-items: center; width: 136px; height: 40px; border-radius: 20px; background: #fff; color: #14243f; font: 700 14.5px/1 'Inter', system-ui, sans-serif; text-decoration: none; white-space: nowrap; box-shadow: 0 5px 18px rgba(6, 14, 38, .32); transition: background .15s, color .15s, box-shadow .15s; }
  #nhan a.on, #nhan a:focus-visible { background: var(--c); color: #0c1830; box-shadow: 0 8px 26px rgba(6, 14, 38, .5); outline: none; }
  #nhan a.my { box-shadow: 0 0 0 3px #ffd166, 0 5px 18px rgba(6, 14, 38, .32); }
  @media (max-width: 640px) { #nhan a { width: 112px; height: 34px; font-size: 13px; } }
  body:not(.xong) #nhan { visibility: hidden; }
  body.phang #nhan { visibility: visible; position: fixed; inset: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; align-content: center; justify-items: center; padding: 120px 20px 20px; }
  body.phang #nhan a { position: static; width: 100%; height: 56px; }
</style>
<script type="importmap">{ "imports": { "three": "/vendor/three-0.160/build/three.module.js", "three/addons/": "/vendor/three-0.160/examples/jsm/" } }</script>
</head>
<body data-embed>
<nav id="nhan" aria-label="Chọn trường">
  <a target="_top" data-d="preschool" style="--c:#ff9ec1" href="/school?domain=preschool">Mầm non</a>
  <a target="_top" data-d="primary" style="--c:#ffc24b" href="/school?domain=primary">Tiểu học</a>
  <a target="_top" data-d="secondary" style="--c:#5fd6a4" href="/school?domain=secondary">THCS</a>
  <a target="_top" data-d="highschool" style="--c:#a9b4ff" href="/school?domain=highschool">THPT</a>
  <a target="_top" data-d="pharmacy" style="--c:#6fe0c8" href="/school?domain=pharmacy">Dược</a>
  <a target="_top" data-d="it" style="--c:#6fdcf0" href="/school?domain=it">CNTT</a>
  <a target="_top" data-d="language" style="--c:#8cc7ff" href="/school?domain=language">Ngoại ngữ</a>
  <a target="_top" data-d="driving" style="--c:#ffa27d" href="/school?domain=driving">Lái xe</a>
  <a target="_top" data-d="medicine" style="--c:#ff9c9c" href="/school?domain=medicine">Y – Điều dưỡng</a>
  <a target="_top" data-d="economics" style="--c:#ffd873" href="/school?domain=economics">Kinh tế</a>
  <a target="_top" data-d="safety" style="--c:#ffb46b" href="/school?domain=safety">An toàn</a>
</nav>
<script type="module">
  import('/campus-proto/dao-truong.js?v=6').catch((e) => { console.error(e); document.body.classList.add('phang'); parent.postMessage({ type: 'dao-loi' }, '*'); });
</script>
</body>
</html>
`;

export const GET = () => khung(HTML);
