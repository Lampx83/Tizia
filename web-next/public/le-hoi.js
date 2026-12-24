/*
 * Giao diện Giáng sinh dùng chung. Một tệp, không phụ thuộc, không gọi mạng ngoài.
 * Tự bật 15/12 đến hết 01/01 theo giờ Việt Nam. Gắn: <script src="/le-hoi.js" defer></script>
 * Tuỳ chọn trên thẻ script:
 *   data-skip="^/exam|^/quiz"   trang không trang trí (regex, cộng thêm danh sách mặc định)
 *   data-only="^/$|^/courses"   chỉ trang trí các trang này
 *   data-header="header.site"   thanh đầu trang để treo dây thông (mặc định tự tìm)
 *   data-corner="left|right|none"  góc đặt quả châu
 *   data-greeting="..."         lời chúc trên thiệp
 *   data-z="60"                 z-index
 * Xem thử ngoài mùa: thêm ?noel=1. Tắt: ?noel=0 hoặc nút trên thiệp.
 */
(function () {
  "use strict";
  if (window.__noel) return;
  window.__noel = true;
  try { if (window.self !== window.top) return; } catch (e) { return; }

  var script = document.currentScript || document.querySelector("script[src*='le-hoi.js'],script[src*='noel.js']");
  var opt = (script && script.dataset) || {};
  var OFF_KEY = "noel-off";
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  };
  var force = /[?&]noel=1\b/.test(location.search);
  if (/[?&]noel=0\b/.test(location.search)) return;

  function inSeason() {
    var d = new Date(Date.now() + 7 * 3600e3); // giờ Việt Nam, không có giờ mùa hè
    var m = d.getUTCMonth() + 1, day = d.getUTCDate();
    return (m === 12 && day >= 15) || (m === 1 && day === 1);
  }
  if (!force && !inSeason()) return;

  // Trang cần tập trung thì để yên.
  var SKIP = /(^|\/)(exams?|thi|vao-thi|phong-thi|lam-bai|quiz(zes)?|tests?|practice|luyen-tap|luyen-de|contests?|proctor(ing)?|embed|print|present|player|checkout|thanh-toan)(\/|$)/i;
  var skipMore = rx(opt.skip), only = rx(opt.only);
  function rx(s) { try { return s ? new RegExp(s, "i") : null; } catch (e) { return null; } }
  function allowed() {
    var p = location.pathname;
    if (document.fullscreenElement) return false;
    if (only) return only.test(p) && !(skipMore && skipMore.test(p));
    return !SKIP.test(p) && !(skipMore && skipMore.test(p));
  }

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var host, root, garland, snowCv, orn, card, lastFocus, snow, headerEl, lastKey = "";

  function el(tag, attrs, parent, ns) {
    var n = ns ? document.createElementNS(NS, tag) : document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // Số giả ngẫu nhiên cố định, để dây thông không đổi hình mỗi lần vẽ lại.
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  var CSS = [
    ":host{all:initial}",
    "*{box-sizing:border-box}",
    ".g{position:fixed;left:0;top:0;pointer-events:none;overflow:visible}",
    ".b{opacity:.25}",
    ".on .b{animation:lit .5s ease-out forwards,breathe 5s ease-in-out infinite;animation-delay:var(--d),calc(var(--d) + .6s + var(--p))}",
    ".n{filter:drop-shadow(0 2px 2px rgba(8,32,24,.28))}",
    "@keyframes lit{0%{opacity:.25}60%{opacity:1}100%{opacity:.95}}",
    "@keyframes breathe{0%,100%{opacity:.95}50%{opacity:.55}}",
    ".s{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;-webkit-mask-image:linear-gradient(#000 0,#000 40%,transparent 88%);mask-image:linear-gradient(#000 0,#000 40%,transparent 88%)}",
    ".o{position:fixed;bottom:14px;width:46px;height:58px;padding:0;border:0;background:none;cursor:pointer;transform-origin:50% 0;-webkit-tap-highlight-color:transparent}",
    ".o.left{left:14px}.o.right{right:14px}",
    ".o svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 6px rgba(60,8,12,.35))}",
    ".o:hover{animation:swing 1.4s ease-in-out}",
    "@keyframes swing{0%,100%{transform:rotate(0)}20%{transform:rotate(9deg)}45%{transform:rotate(-7deg)}70%{transform:rotate(4deg)}85%{transform:rotate(-2deg)}}",
    ".o:focus-visible,.c button:focus-visible{outline:3px solid #f4c868;outline-offset:3px;border-radius:8px}",
    ".v{position:fixed;inset:0;display:grid;place-items:center;padding:16px;background:rgba(6,18,28,.62);animation:fade .25s ease-out}",
    "@keyframes fade{from{opacity:0}}",
    ".c{position:relative;width:min(380px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:hidden auto;border-radius:6px;background:#0f2b3c;color:#fdf6e6;box-shadow:0 24px 70px rgba(0,0,0,.5);animation:rise .45s cubic-bezier(.2,.8,.2,1)}",
    "@keyframes rise{from{opacity:0;transform:translateY(18px) rotate(-1.2deg)}}",
    ".c svg{display:block;width:100%;height:auto}",
    ".c canvas{position:absolute;left:0;top:0;width:100%;pointer-events:none}",
    ".t{padding:18px 24px 22px;background:#0f2b3c}",
    ".t h2{margin:0 0 6px;font:600 27px/1.25 'Iowan Old Style',Palatino,'Palatino Linotype','Noto Serif',Georgia,serif;color:#fdf6e6}",
    ".t p{margin:0 0 18px;font:400 15px/1.55 'Iowan Old Style',Palatino,'Palatino Linotype','Noto Serif',Georgia,serif;color:#c9dbe0;text-wrap:balance}",
    ".r{display:flex;flex-wrap:wrap;gap:10px}",
    ".r button{appearance:none;min-height:42px;padding:0 16px;border-radius:4px;border:1px solid #f4c868;font:600 14px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer}",
    ".r .p{background:#f4c868;color:#16303f}.r .p:hover{background:#ffdc8c}",
    ".r .q{background:transparent;color:#f3e3bd;border-color:#54727f}.r .q:hover{border-color:#f4c868}",
    ".x{position:absolute;right:8px;top:8px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(6,18,28,.45);color:#fdf6e6;font:400 22px/1 system-ui,sans-serif;cursor:pointer}",
    ".w{animation:glow 4s ease-in-out infinite;animation-delay:var(--p)}",
    "@keyframes glow{0%,100%{opacity:1}50%{opacity:.62}}",
    "@media (max-width:640px){.o{width:38px;height:48px;bottom:10px}.o.left{left:10px}.o.right{right:10px}}",
    "@media (prefers-reduced-motion:reduce){.on .b{animation:none;opacity:.95}.w,.v,.c,.o:hover{animation:none}}",
    "@media print{.g,.s,.o,.v{display:none}}"
  ].join("\n");

  /* ---------- Dây thông có đèn, treo ở mép dưới thanh đầu trang ---------- */
  function findHeader() {
    var list = [];
    if (opt.header) { try { list = document.querySelectorAll(opt.header); } catch (e) {} }
    if (!list.length) list = document.querySelectorAll("header,[role=banner],nav,.navbar,.topbar,.app-header");
    var best = null, vw = innerWidth;
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect(), cs = getComputedStyle(list[i]);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (r.width < vw * 0.55 || r.height < 34 || r.height > 230) continue;
      if (r.top + Math.max(0, scrollY) > 160 && cs.position !== "fixed" && cs.position !== "sticky") continue;
      if (!best || r.bottom > best.b && r.top <= best.b + 2) best = { n: list[i], b: r.bottom };
    }
    return best && best.n;
  }

  function buildGarland(w) {
    var rand = rng(2412), small = w < 640;
    var span = small ? 122 : 208, n = Math.max(2, Math.round(w / span)), step = w / n, sag = small ? 11 : 17;
    var dark = "", mid = "", light = "", stems = "", bulbs = [], berries = "";
    for (var i = 0; i < n; i++) {
      var x0 = i * step, d = sag * (0.86 + rand() * 0.28);
      var pt = function (t) { return [x0 + t * step, 1 + d * 4 * t * (1 - t)]; };
      stems += "M" + pt(0).map(f) + "Q" + f(x0 + step / 2) + "," + f(1 + 2 * d) + " " + pt(1).map(f);
      for (var s = 0; s <= step; s += 2.1) {
        var t = s / step, p = pt(t), slope = Math.atan2(d * 4 * (1 - 2 * t), step);
        for (var k = 0; k < 2; k++) {
          var side = k ? 1 : -1, lean = (rand() * 0.75 + 0.45) * side, dir = slope + lean + (t > 0.5 ? Math.PI - 2 * lean * 0 : 0);
          if (t > 0.5) dir = slope + Math.PI - lean;
          var len = (small ? 5 : 7) + rand() * (small ? 3 : 4.5);
          var seg = "M" + f(p[0]) + "," + f(p[1]) + "l" + f(Math.cos(dir) * len) + "," + f(Math.sin(dir) * len);
          var c = rand(); if (c < 0.42) dark += seg; else if (c < 0.82) mid += seg; else light += seg;
        }
      }
      var m = small ? 3 : 5;
      for (var j = 0; j < m; j++) { var q = pt((j + 0.5) / m); bulbs.push([q[0], q[1] + (small ? 4.5 : 6)]); }
      if (i) {
        for (var h = 0; h < 3; h++) berries += "<circle cx='" + f(x0 + (h - 1) * 4.4) + "' cy='" + f(3.5 + (h === 1 ? 3.4 : 0)) + "' r='2.7'/>";
      }
    }
    var svg = el("svg", { "class": "g", width: w, height: 44, viewBox: "0 0 " + w + " 44", "aria-hidden": "true" }, null, 1);
    var glow = "<defs><radialGradient id='ng'><stop offset='0' stop-color='#ffc648' stop-opacity='.8'/><stop offset='.4' stop-color='#ffb52e' stop-opacity='.26'/><stop offset='1' stop-color='#ffab1f' stop-opacity='0'/></radialGradient></defs>";
    var html = glow + "<g class='n'><path d='" + stems + "' fill='none' stroke='#3f2c1c' stroke-width='1.6'/>" +
      line(dark, "#12432f", 1.5) + line(mid, "#1f6a45", 1.35) + line(light, "#5a9b69", 1.1) +
      "<g fill='#b3202c'>" + berries + "</g></g>";
    var R = small ? 9 : 13, r = small ? 2.3 : 3.1;
    bulbs.forEach(function (b, i) {
      html += "<g class='b' style='--d:" + (i * (900 / bulbs.length)).toFixed(0) + "ms;--p:" + ((i * 1370) % 5000) + "ms'><circle cx='" + f(b[0]) + "' cy='" + f(b[1]) + "' r='" + R + "' fill='url(#ng)'/><ellipse cx='" + f(b[0]) + "' cy='" + f(b[1]) + "' rx='" + r + "' ry='" + r * 1.35 + "' fill='#ffdc7c' stroke='#ee9a1c' stroke-width='1'/><circle cx='" + f(b[0] - r * 0.3) + "' cy='" + f(b[1] - r * 0.4) + "' r='" + f(r * 0.36) + "' fill='#fffbe9'/></g>";
    });
    svg.innerHTML = html;
    return svg;
    function line(d, c, w) { return "<path d='" + d + "' fill='none' stroke='" + c + "' stroke-width='" + w + "' stroke-linecap='round'/>"; }
  }
  function f(v) { return Math.round(v * 10) / 10; }

  function placeGarland() {
    if (!host) return;
    if (!headerEl || !headerEl.isConnected || !headerEl.offsetHeight) headerEl = findHeader();
    var r = headerEl ? headerEl.getBoundingClientRect() : { left: 0, bottom: 0, width: document.documentElement.clientWidth };
    var w = Math.round(r.width), key = String(w);
    if (key !== lastKey) {
      lastKey = key;
      if (garland) garland.remove();
      garland = buildGarland(w);
      root.insertBefore(garland, root.firstChild);
      setTimeout(function () { garland && garland.classList.add("on"); }, 60);
    }
    // Không có thanh đầu trang: chỉ treo khi đang ở đỉnh trang.
    var y = headerEl ? r.bottom - 2 : -scrollY;
    garland.style.transform = "translate(" + r.left + "px," + y + "px)";
    garland.style.display = y < -50 || y > innerHeight * 0.6 ? "none" : "";
  }

  /* ---------- Tuyết ---------- */
  function lightPage() {
    var n = document.body, c;
    for (var i = 0; i < 2; i++) {
      c = getComputedStyle(i ? document.documentElement : n).backgroundColor.match(/[\d.]+/g);
      if (c && (c.length < 4 || +c[3] > 0.5)) return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 140;
    }
    return true;
  }
  function sprite(size, light, crystal) {
    var c = document.createElement("canvas"), d = c.width = c.height = Math.ceil(size * 4), g = c.getContext("2d"), m = d / 2;
    if (crystal) {
      g.translate(m, m); g.strokeStyle = light ? "rgba(112,150,186,.8)" : "rgba(255,255,255,.9)"; g.lineWidth = Math.max(1, d / 26); g.lineCap = "round";
      for (var i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -m * 0.86);
        [0.42, 0.64].forEach(function (k, j) { var b = m * (0.26 - j * 0.07); g.moveTo(-b, -m * k - b * 0.62); g.lineTo(0, -m * k); g.lineTo(b, -m * k - b * 0.62); });
        g.stroke();
      }
    } else {
      var gr = g.createRadialGradient(m, m, 0, m, m, m), a = light ? "150,180,208" : "255,255,255";
      gr.addColorStop(0, "rgba(" + a + ",.95)"); gr.addColorStop(0.35, "rgba(" + a + ",.6)"); gr.addColorStop(1, "rgba(" + a + ",0)");
      g.fillStyle = gr; g.fillRect(0, 0, d, d);
    }
    return c;
  }
  function Snow(cv, o) {
    var ctx = cv.getContext("2d"), W, H, flakes = [], raf = 0, last = 0, t = 0, until = 0, wind = 0;
    var dots = [2, 3.4, 5.6].map(function (s) { return sprite(s, o.light); }), crys = sprite(8, o.light, true);
    function size() {
      var dpr = Math.min(devicePixelRatio || 1, 2);
      W = o.w ? o.w() : innerWidth; H = o.h ? o.h() : innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(y) {
      var z = Math.random(), layer = z < 0.5 ? 0 : z < 0.87 ? 1 : 2, cr = o.crystals && layer === 1 && Math.random() < 0.28;
      return { x: Math.random() * (W + 80) - 40, y: y, s: cr ? 13 + Math.random() * 6 : [5, 8, 15][layer] * (0.8 + Math.random() * 0.5),
        img: cr ? crys : dots[layer], v: [17, 30, 50][layer] * (0.85 + Math.random() * 0.4), a: [0.75, 0.9, 0.42][layer], ph: Math.random() * 6.28, sw: 6 + Math.random() * 14, k: 0.4 + layer * 0.5, rot: cr ? (Math.random() - 0.5) * 0.7 : 0 };
    }
    function frame(now) {
      var dt = Math.min(now - (last || now), 50) / 1000; last = now; t += dt;
      var stop = until && now > until;
      wind = Math.sin(t * 0.21) * 13 + Math.sin(t * 0.083) * 9;
      ctx.clearRect(0, 0, W, H);
      flakes = flakes.filter(function (q) {
        q.y += q.v * dt; q.x += wind * q.k * dt;
        if (q.y > H + 20) { if (stop) return false; var nw = make(-20); for (var k in nw) q[k] = nw[k]; }
        var x = q.x + Math.sin(t * 0.7 + q.ph) * q.sw;
        ctx.globalAlpha = q.a;
        if (q.rot) { ctx.save(); ctx.translate(x, q.y); ctx.rotate(q.ph + t * q.rot); ctx.drawImage(q.img, -q.s / 2, -q.s / 2, q.s, q.s); ctx.restore(); }
        else ctx.drawImage(q.img, x - q.s / 2, q.y - q.s / 2, q.s, q.s);
        return true;
      });
      if (flakes.length && cv.isConnected) raf = requestAnimationFrame(frame); else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }
    this.start = function (ms) {
      if (reduce) return;
      size(); until = ms ? performance.now() + ms : 0; last = 0;
      while (flakes.length < o.count()) flakes.push(make(o.fill ? Math.random() * H : Math.random() * H * 0.8 - H * 0.45));
      if (!raf) raf = requestAnimationFrame(frame);
    };
    this.size = size;
    this.stop = function () { cancelAnimationFrame(raf); raf = 0; flakes = []; ctx.clearRect(0, 0, W || 0, H || 0); };
  }

  /* ---------- Quả châu và thiệp ---------- */
  function bauble() {
    return "<svg viewBox='0 0 46 58' aria-hidden='true'><defs><radialGradient id='nb' cx='.36' cy='.32' r='.8'><stop offset='0' stop-color='#f0626a'/><stop offset='.4' stop-color='#bf1f2e'/><stop offset='1' stop-color='#6d0d18'/></radialGradient><clipPath id='nc'><circle cx='23' cy='36' r='19'/></clipPath></defs>" +
      "<path d='M23 9.5c-3.4 0-4-5.6 0-5.6s3.400 5.600 0 5.600' fill='none' stroke='#b98a34' stroke-width='1.7'/><rect x='17.500' y='10' width='11' height='8' rx='1.500' fill='#e2b557'/><path d='M20.500 10v8M23 10v8M25.500 10v8' stroke='#a87a28' stroke-width='.8'/>" +
      "<circle cx='23' cy='36' r='19' fill='url(#nb)'/><g clip-path='url(#nc)'><path d='M2 33q21 9 42 0M2 41q21 9 42 0' fill='none' stroke='#f4cf7c' stroke-width='1.500'/><path d='M4.500 38.200l4 2.700 4.200-1.300 3.900 3 4.300-1 2.100 1.800 2.100-1.800 4.300 1 3.900-3 4.200 1.300 4-2.700' fill='none' stroke='#fff0cd' stroke-width='1.200' stroke-linejoin='round'/></g>" +
      "<ellipse cx='15.500' cy='27.500' rx='4.200' ry='2.600' transform='rotate(-38 15.500 27.500)' fill='#fff' opacity='.55'/></svg>";
  }

  // Nhà thờ Lớn Hà Nội đêm Noel.
  function scene() {
    var rand = rng(1886), stars = "", win = "", lights = "", i;
    for (i = 0; i < 46; i++) stars += "<circle cx='" + f(rand() * 380) + "' cy='" + f(rand() * 170) + "' r='" + f(0.5 + rand() * 0.9) + "' opacity='" + f(0.3 + rand() * 0.6) + "'/>";
    function arch(x, y, w, h, c) { return "<path class='w' style='--p:-" + Math.round(rand() * 4000) + "ms' d='M" + x + " " + (y + h) + "v-" + (h - w * 0.8) + "q0-" + w * 0.55 + " " + w / 2 + "-" + w * 0.8 + "q" + w / 2 + " " + w * 0.25 + " " + w / 2 + " " + w * 0.8 + "v" + (h - w * 0.8) + "z' fill='" + (c || "#ffd27a") + "'/>"; }
    function tower(x) {
      var s = "<path d='M" + x + " 300V118h56v182z' fill='#5d6f74'/><path d='M" + (x + 40) + " 300V118h16v182z' fill='#4a5b61'/>";
      s += "<path d='M" + (x - 4) + " 122h64v-7h-64zM" + (x - 3) + " 168h62v-5h-62zM" + (x - 3) + " 222h62v-5h-62z' fill='#74868a'/>";
      s += "<path d='M" + (x - 2) + " 115v-13h7v13zM" + (x + 51) + " 115v-13h7v13z' fill='#74868a'/><path d='M" + (x + 6) + " 115v-6h44v6z' fill='#5d6f74'/>";
      s += "<path d='M" + (x + 28) + " 109V87M" + (x + 22) + " 94h12' stroke='#d9c48e' stroke-width='2.200'/>";
      s += "<path d='M" + (x - 4) + " 115q8-5 16-2.500t18-1.500 16 1 18 .5v3h-68z' fill='#eef5f8'/>";
      win += arch(x + 9, 130, 15, 30) + arch(x + 31, 130, 15, 30) + arch(x + 9, 178, 15, 34, "#ffc963") + arch(x + 31, 178, 15, 34, "#ffc963") + arch(x + 18, 240, 20, 42, "#ffb950");
      return s;
    }
    var body = "<path d='M160 300V176l30-34 30 34v124z' fill='#67797d'/><path d='M157 178l33-38 33 38-4 3-29-33-29 33z' fill='#eef5f8'/><path d='M190 140v-24M182.500 124h15' stroke='#e6cf95' stroke-width='2.600'/>";
    win += arch(178, 246, 24, 54, "#ffbf57");
    var rose = "<circle cx='190' cy='205' r='15' fill='#46575d'/><circle class='w' cx='190' cy='205' r='12' fill='#ffd98c'/>";
    for (i = 0; i < 8; i++) rose += "<path d='M190 205l" + f(Math.cos(i * 0.785) * 12) + " " + f(Math.sin(i * 0.785) * 12) + "' stroke='#7b5a26' stroke-width='1.100'/>";
    rose += "<circle cx='190' cy='205' r='3.400' fill='#c9303a'/>";
    var cols = ["#ffd27a", "#ff8a6b", "#ffe9b8", "#8fd0a5"];
    for (i = 0; i <= 26; i++) { var t = i / 26, x = t * 380, y = 62 + Math.sin(t * Math.PI * 2 + 0.2) * -9 + 26 * 4 * ((t * 2) % 1) * (1 - (t * 2) % 1); lights += "<circle class='w' style='--p:-" + (i * 377) % 4000 + "ms' cx='" + f(x) + "' cy='" + f(y + 4) + "' r='2.600' fill='" + cols[i % 4] + "'/>"; }
    var wire = "M0 62"; for (i = 1; i <= 60; i++) { var u = i / 60; wire += "L" + f(u * 380) + " " + f(62 + Math.sin(u * Math.PI * 2 + 0.2) * -9 + 26 * 4 * ((u * 2) % 1) * (1 - (u * 2) % 1)); }
    function pine(x, b, h, c1, c2) { var s = ""; for (var k = 0; k < 4; k++) { var w = h * (0.16 + k * 0.075), top = b - h + k * h * 0.2; s += "<path d='M" + x + " " + f(top) + "l" + f(w) + " " + f(h * 0.33) + "q-" + f(w) + " " + f(h * 0.07) + "-" + f(2 * w) + " 0z' fill='" + (k % 2 ? c2 : c1) + "'/>"; } return s; }
    var tree = pine(318, 324, 118, "#1f5b3e", "#174a32"), deco = "", tc = [[318, 236], [309, 254], [327, 262], [303, 277], [320, 281], [337, 284], [296, 302], [313, 305], [331, 307], [344, 303]];
    tc.forEach(function (p, i) { deco += "<circle class='w' style='--p:-" + i * 410 + "ms' cx='" + p[0] + "' cy='" + p[1] + "' r='2.700' fill='" + ["#ffd27a", "#ef5a54", "#ffe9b8"][i % 3] + "'/>"; });
    deco += "<path d='M318 194l3 7.500 8 .6-6.100 5.200 2 7.800-6.900-4.300-6.900 4.300 2-7.800-6.100-5.200 8-.6z' fill='#ffdc86'/>";
    function person(x, y, c, k) { return "<path d='M" + x + " " + y + "c-4 0-6 3-6.500 9l-1 10h15l-1-10c-.5-6-2.500-9-6.500-9z' fill='" + c + "'/><circle cx='" + x + "' cy='" + (y - 3.500) + "' r='4' fill='#e9c6a2'/><path d='M" + (x - 4.500) + " " + (y - 4.500) + "q4.500-7.500 9 0z' fill='" + k + "'/>"; }
    return "<svg viewBox='0 0 380 360' role='img' aria-label='Nhà thờ Lớn Hà Nội sáng đèn trong đêm Giáng sinh'><defs><linearGradient id='sk' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#0b2136'/><stop offset='.62' stop-color='#24506a'/><stop offset='1' stop-color='#d99a62'/></linearGradient><radialGradient id='ha'><stop offset='0' stop-color='#ffcf7d' stop-opacity='.55'/><stop offset='1' stop-color='#ffcf7d' stop-opacity='0'/></radialGradient></defs>" +
      "<path d='M0 0h380v360H0z' fill='url(#sk)'/><g fill='#fff4d6'>" + stars + "</g><ellipse cx='190' cy='268' rx='190' ry='120' fill='url(#ha)'/>" +
      "<path d='M0 300v-58h30v-14h34v22h26v50zM290 300v-50h26v-18h30v12h34v56z' fill='#1b3a4b'/><g fill='#f2bd66' opacity='.75'><path d='M10 254h7v9h-7zM40 240h7v9h-7zM40 262h7v9h-7zM70 262h7v9h-7zM324 246h7v9h-7zM354 258h7v9h-7z'/></g>" +
      tower(104) + tower(220) + body + win + rose +
      "<path d='" + wire + "' fill='none' stroke='#0a1a26' stroke-width='1.300'/>" + lights + tree + deco +
      "<path d='M0 304q60-13 120-4t130-2 130-3v65H0z' fill='#dbe9f1'/><path d='M0 324q70-14 150-5t230-7v48H0z' fill='#f7fbfd'/>" +
      person(82, 306, "#a8242f", "#7c1620") + person(98, 311, "#2f6b52", "#e4eef2") + person(150, 316, "#d9983a", "#a8242f") + "</svg>";
  }

  function openCard() {
    if (card) return;
    lastFocus = document.activeElement;
    var en = /^en/i.test(document.documentElement.lang || "");
    var T = en ? { h: "Merry Christmas", p: "Wishing you a peaceful and warm holiday season.", a: "Let it snow", b: "Turn decorations off", c: "Close" }
      : { h: "Giáng sinh an lành", p: "Chúc bạn và gia đình một mùa lễ ấm áp, bình yên.", a: "Cho tuyết rơi", b: "Tắt trang trí", c: "Đóng" };
    if (opt.greeting) T.p = opt.greeting;
    card = el("div", { "class": "v" }, root);
    var box = el("div", { "class": "c", role: "dialog", "aria-modal": "true", "aria-labelledby": "nh" }, card);
    box.innerHTML = scene() + "<canvas aria-hidden='true'></canvas><div class='t'><h2 id='nh'></h2><p></p><div class='r'><button class='p' type='button'></button><button class='q' type='button'></button></div></div><button class='x' type='button'>×</button>";
    var q = function (s) { return box.querySelector(s); };
    q("h2").textContent = T.h; q("p").textContent = T.p; q(".p").textContent = T.a; q(".q").textContent = T.b; q(".x").setAttribute("aria-label", T.c);
    var cv = q("canvas"), pic = q("svg"), fall = new Snow(cv, { light: false, crystals: false, fill: true, count: function () { return 46; }, w: function () { return pic.clientWidth || 380; }, h: function () { return pic.clientHeight || 360; } });
    cv.style.height = (pic.getBoundingClientRect().height || 360) + "px";
    fall.start(0);
    q(".p").onclick = function () { closeCard(); snow.start(innerWidth < 640 ? 20000 : 45000); };
    q(".q").onclick = function () { store.set(OFF_KEY, seasonId()); closeCard(); unmount(); };
    q(".x").onclick = closeCard;
    card.onclick = function (e) { if (e.target === card) closeCard(); };
    card.onkeydown = function (e) {
      e.stopPropagation();
      if (e.key === "Escape") return closeCard();
      if (e.key !== "Tab") return;
      var b = box.querySelectorAll("button"), first = b[0], end = b[b.length - 1], cur = root.activeElement;
      if (e.shiftKey && cur === first) { e.preventDefault(); end.focus(); } else if (!e.shiftKey && cur === end) { e.preventDefault(); first.focus(); }
    };
    q(".p").focus();
  }
  function closeCard() {
    if (!card) return;
    card.remove(); card = null;
    if (orn && orn.isConnected) orn.focus({ preventScroll: true }); else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function seasonId() { var d = new Date(Date.now() + 7 * 3600e3); return String(d.getUTCMonth() ? d.getUTCFullYear() : d.getUTCFullYear() - 1); }

  /* ---------- Quả châu tự tránh thanh nút, nút nổi và menu có sẵn ---------- */
  function blocker(r) {
    var pts = [[0.5, 0.5], [0.15, 0.2], [0.85, 0.2], [0.15, 0.9], [0.85, 0.9]];
    var shell = document.documentElement.scrollHeight <= innerHeight + 2; // trang kiểu ứng dụng: nội dung không cuộn đi được
    for (var i = 0; i < pts.length; i++) {
      var l = document.elementsFromPoint(r.left + r.width * pts[i][0], r.top + r.height * pts[i][1]);
      for (var j = 0; j < l.length; j++) {
        var e = l[j]; if (e === host || e === document.body || e === document.documentElement) continue;
        var b = e.getBoundingClientRect(), p = getComputedStyle(e).position;
        if (b.width > innerWidth * 0.95 && b.height > innerHeight * 0.9) continue;
        if (p === "fixed" || p === "sticky" || shell && e.matches("a,button,input,textarea,select,[role=button],[contenteditable=true]")) return b;
      }
    }
    return null;
  }
  function placeOrn() {
    if (!orn || card) return;
    if (!blocker(orn.getBoundingClientRect())) return;
    var pref = opt.corner === "right" ? "right" : "left", base = innerWidth <= 640 ? 10 : 14;
    var sides = [pref, pref === "left" ? "right" : "left"];
    function put(side, lift) { orn.className = "o " + side; orn.style.bottom = lift + "px"; return blocker(orn.getBoundingClientRect()); }
    for (var i = 0; i < 2; i++) {
      var b = put(sides[i], base);
      if (!b) return;
      // Thanh ngang ở đáy: đặt ngay phía trên thanh.
      if (b.width > innerWidth * 0.6 && b.height < innerHeight * 0.3 && !put(sides[i], innerHeight - b.top + 8)) return;
    }
    for (var k = 0; k < 2; k++) for (var y = base + 60; y < innerHeight * 0.45; y += 30) if (!put(sides[k], y)) return;
    orn.style.display = "none"; // không còn chỗ trống thì thôi
  }

  /* ---------- Gắn và gỡ ---------- */
  var ticking = false;
  function onMove() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; if (host) placeGarland(); }); } }
  function onResize() { if (!host) return; if (snow) snow.size(); if (orn) { orn.style.display = orn.style.bottom = ""; orn.className = "o " + (opt.corner === "right" ? "right" : "left"); } onMove(); }

  function mount() {
    if (host) return;
    host = el("div", { id: "noel-root" });
    host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:" + (parseInt(opt.z, 10) || 60);
    root = host.attachShadow({ mode: "open" });
    // adoptedStyleSheets không bị CSP style-src chặn.
    try { var sh = new CSSStyleSheet(); sh.replaceSync(CSS); root.adoptedStyleSheets = [sh]; } catch (e) { el("style", {}, root).textContent = CSS; }
    snowCv = el("canvas", { "class": "s", "aria-hidden": "true" }, root);
    if (opt.corner !== "none") {
      orn = el("button", { "class": "o " + (opt.corner === "right" ? "right" : "left"), type: "button", "aria-label": "Mở thiệp Giáng sinh", title: "Mở thiệp Giáng sinh" }, root);
      orn.innerHTML = bauble();
      orn.onclick = openCard;
    }
    document.body.appendChild(host);
    lastKey = ""; headerEl = null; placeGarland();
    snow = new Snow(snowCv, { light: lightPage(), crystals: true, count: function () { return innerWidth < 640 ? 20 : Math.min(58, Math.round(innerWidth / 25)); } });
    snow.start(innerWidth < 640 ? 9000 : 22000);
  }
  function unmount() { if (!host) return; closeCard(); if (snow) snow.stop(); host.remove(); host = root = garland = orn = snow = null; }
  function sync() {
    var off = store.get(OFF_KEY) === seasonId() && !force;
    if (off || !allowed()) unmount(); else { if (!host || !host.isConnected) { host = null; mount(); } else placeGarland(); placeOrn(); }
  }

  function boot() {
    sync();
    addEventListener("scroll", onMove, { passive: true, capture: true });
    addEventListener("resize", onResize);
    document.addEventListener("fullscreenchange", sync);
    // Trang SPA đổi đường dẫn hoặc vẽ lại thanh đầu trang mà không tải lại.
    setInterval(sync, 800);
  }
  // Chờ trang ổn định để không tranh lúc tải và không đụng hydration.
  function ready() { (window.requestIdleCallback || function (g) { setTimeout(g, 200); })(boot, { timeout: 1500 }); }
  if (document.readyState === "complete") ready(); else addEventListener("load", ready);
})();
