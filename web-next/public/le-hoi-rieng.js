/* Bộ trang trí ngày lễ riêng của Tizia: một đảo nổi lơ lửng ở góc (bấm để mở thiệp) và khinh khí cầu bay ngang chở quà.
   Lịch, thiệp, nút tắt và né nút nằm ở le-hoi.js (tệp dùng chung, không sửa). Xem thử: thêm ?le=tet vào địa chỉ. */
window.LE_HOI_RIENG = function (L) {
  "use strict";
  var f = L.f, VANG = "#f5b93a", DEM = "#141c3c";

  /* ---------- Màu và mặt phẳng ---------- */
  function pha(c, k) { // k > 0 sáng lên, k < 0 tối đi
    var n = parseInt(c.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.min(1, Math.abs(k));
    return "#" + [16, 8, 0].map(function (s) { var v = n >> s & 255; return ("0" + Math.round(v + (t - v) * a).toString(16)).slice(-2); }).join("");
  }
  function mat(p, c, x) { return "<polygon points='" + p.map(function (q) { return f(q[0]) + "," + f(q[1]); }).join(" ") + "' fill='" + c + "'" + (x || "") + "/>"; }
  function sang(k) { return " class='w' style='--p:-" + (k * 613) % 4000 + "ms'"; }
  function noi(k, s) { return "<g class='noi' style='animation-delay:-" + k + "s'>" + s + "</g>"; }

  /* ---------- Khối dựng theo góc nhìn nghiêng ---------- */
  function goc(x, y, s) { return function (X, Y, Z) { return [x + (X - Y) * 0.866 * s, y + (X + Y) * 0.5 * s - Z * s]; }; }
  function hop(q, x0, y0, x1, y1, z0, z1, c, tren) {
    return mat([q(x0, y1, z0), q(x1, y1, z0), q(x1, y1, z1), q(x0, y1, z1)], c) + mat([q(x1, y1, z0), q(x1, y0, z0), q(x1, y0, z1), q(x1, y1, z1)], pha(c, -0.26)) +
      mat([q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], tren || pha(c, 0.3));
  }
  function khoi(x, y, s, c, day, cao) { // khối có dây buộc; x, y là tâm
    var h = cao || 1, q = goc(x, y - s * (1 - h) / 2, s), s0 = hop(q, 0, 0, 1, 1, 0, h, c); // góc sau ở đáy trùng tâm hình
    if (!day) return s0;
    var a = 0.4, b = 0.6;
    return s0 + mat([q(a, 1, 0), q(b, 1, 0), q(b, 1, h), q(a, 1, h)], day) + mat([q(1, a, 0), q(1, b, 0), q(1, b, h), q(1, a, h)], pha(day, -0.2)) +
      mat([q(a, 0, h), q(b, 0, h), q(b, 1, h), q(a, 1, h)], pha(day, 0.25)) + mat([q(0, a, h), q(1, a, h), q(1, b, h), q(0, b, h)], pha(day, 0.25));
  }
  function ngoc(x, y, r, c) {
    var w = r * 0.74, m = y - r * 0.12, T = [x, y - r], B = [x, y + r], l = [x - w, m], p = [x + w, m], C = [x - w * 0.16, m + r * 0.2];
    return mat([T, l, C], pha(c, 0.5)) + mat([T, C, p], pha(c, 0.12)) + mat([l, B, C], pha(c, -0.06)) + mat([C, B, p], pha(c, -0.32));
  }
  function tan(x, y, r, c, seed) { // tán lá, cụm hoa: đa giác chia mặt
    var R = L.rng(seed || 7), n = 8, p = [], s = "", i;
    for (i = 0; i < n; i++) { var a = i / n * 6.283 + 0.2, k = r * (0.9 + R() * 0.18); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k * 0.92]); }
    for (i = 0; i < n; i++) { var g = (i + 0.5) / n * 6.283 + 0.2; s += mat([[x - r * 0.18, y - r * 0.22], p[i], p[(i + 1) % n]], pha(c, -0.2 * Math.sin(g) - 0.14 * Math.cos(g) + (R() - 0.5) * 0.08)); }
    return s;
  }
  function thong(x, y, h, c, tuyet) {
    var s = "<path d='M" + f(x - h * 0.04) + " " + f(y) + "h" + f(h * 0.08) + "v" + f(-h * 0.14) + "h" + f(-h * 0.08) + "z' fill='#6b4630'/>";
    for (var k = 0; k < 4; k++) {
      var d = y - h * 0.09 - k * h * 0.2, t = d - h * 0.34, w = h * (0.33 - k * 0.066), m = [x - w * 0.14, d + h * 0.035], l = [x - w, d - h * 0.03], p = [x + w, d - h * 0.03], u = 0.36;
      s += mat([[x, t], l, m], pha(c, 0.12)) + mat([[x, t], m, p], pha(c, -0.26));
      if (tuyet) { var v = function (q) { return [x + (q[0] - x) * u, t + (q[1] - t) * u]; }; s += mat([[x, t], v(l), v(m)], "#ffffff") + mat([[x, t], v(m), v(p)], "#c9dbee"); }
    }
    return s;
  }
  function nha(x, y, s, tuong, mai) {
    var q = goc(x, y, s), a = 1.05, b = 0.75, h = 1, r = 0.72, o = 0.14;
    function o1(x0, x1, z0, z1, k) { return mat([q(x0, b, z0), q(x1, b, z0), q(x1, b, z1), q(x0, b, z1)], "#ffd27a", sang(k)); }
    return hop(q, -a, -b, a, b, 0, h, tuong) + mat([q(a, b, h), q(a, -b, h), q(a, 0, h + r)], pha(tuong, -0.26)) +
      o1(-0.8, -0.45, 0.35, 0.72, 1) + o1(0.42, 0.78, 0.35, 0.72, 3) + o1(-0.18, 0.2, 0, 0.7, 5) + mat([q(a, 0.24, 0.35), q(a, -0.24, 0.35), q(a, -0.24, 0.75), q(a, 0.24, 0.75)], "#f2b04e", sang(4)) +
      mat([q(-a - o, 0, h + r + 0.05), q(a + o, 0, h + r + 0.05), q(a + o, b + o, h - 0.08), q(-a - o, b + o, h - 0.08)], mai) + mat([q(a + o, 0, h + r + 0.05), q(a + o, -b - o, h - 0.08), q(a + o, -b - o, h - 0.2), q(a + o, 0, h + r - 0.1), q(a + o, b + o, h - 0.2), q(a + o, b + o, h - 0.08)], pha(mai, -0.25));
  }
  function dao(x, y, w, co, da, sau, seed) { // đảo nổi; y là tâm mặt trên
    var R = L.rng(seed || 11), n = 7, A = [], M = [], i, s = "", e = w * 0.09, day = [x - w * 0.06, y + sau];
    for (i = 0; i <= n; i++) { var a = i / n * Math.PI, j = 0.86 + R() * 0.24; A.push([x + Math.cos(a) * w, y + Math.sin(a) * w * 0.27]); M.push([x + Math.cos(a) * w * 0.62 * j, y + Math.sin(a) * w * 0.16 + sau * (0.42 + R() * 0.16)]); }
    for (i = 0; i < n; i++) {
      var k = -0.36 + i / (n - 1) * 0.46 + (R() - 0.5) * 0.1;
      s += mat([M[i], M[i + 1], day], pha(da, k - 0.14)) + mat([[A[i][0], A[i][1] + e * 0.6], [A[i + 1][0], A[i + 1][1] + e * 0.6], M[i + 1], M[i]], pha(da, k));
      s += mat([A[i], A[i + 1], [A[i + 1][0], A[i + 1][1] + e], [A[i][0], A[i][1] + e]], pha(co, k - 0.12));
    }
    var v = []; for (i = 0; i < 14; i++) v.push([x + Math.cos(i / 7 * Math.PI) * w, y + Math.sin(i / 7 * Math.PI) * w * 0.27]);
    return s + mat(v, co) + mat(v.map(function (q) { return [x - w * 0.05 + (q[0] - x) * 0.78, y - w * 0.015 + (q[1] - y) * 0.74]; }), pha(co, 0.16));
  }
  function may(x, y, s, o) { return "<g fill='#fff' opacity='" + (o || 0.8) + "'><ellipse cx='" + f(x) + "' cy='" + f(y) + "' rx='" + f(34 * s) + "' ry='" + f(9 * s) + "'/><ellipse cx='" + f(x - 10 * s) + "' cy='" + f(y - 8 * s) + "' rx='" + f(15 * s) + "' ry='" + f(11 * s) + "'/><ellipse cx='" + f(x + 9 * s) + "' cy='" + f(y - 5 * s) + "' rx='" + f(13 * s) + "' ry='" + f(9 * s) + "'/></g>"; }
  function khinhKhiCau(x, y, r, c, d) {
    function mui(k, m) { return "<path d='M" + f(x) + " " + f(y + r * 1.2) + "C" + f(x - r * 1.36 * k) + " " + f(y + r * 0.3) + " " + f(x - r * 1.2 * k) + " " + f(y - r) + " " + f(x) + " " + f(y - r) + "S" + f(x + r * 1.36 * k) + " " + f(y + r * 0.3) + " " + f(x) + " " + f(y + r * 1.2) + "' fill='" + m + "'/>"; }
    return "<path d='M" + f(x - r * 0.3) + " " + f(y + r * 0.8) + "L" + f(x - r * 0.18) + " " + f(y + r * 1.6) + "M" + f(x + r * 0.3) + " " + f(y + r * 0.8) + "L" + f(x + r * 0.18) + " " + f(y + r * 1.6) + "' stroke='#7a5638' stroke-width='1'/>" + mui(1, c) + mui(0.62, d) + mui(0.24, c) + khoi(x, y + r * 1.74, r * 0.3, "#a8743c");
  }
  function dayDen(x0, y0, x1, y1, vong, n, mau, g) { // dây đèn võng nối các đảo
    var s = "<path d='M" + x0 + " " + y0 + "Q" + (x0 + x1) / 2 + " " + ((y0 + y1) / 2 + vong) + " " + x1 + " " + y1 + "' fill='none' stroke='#0c1230' stroke-opacity='.5' stroke-width='1.2'/>";
    for (var i = 1; i < n; i++) { var t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * (x0 + x1) / 2 + t * t * x1, y = u * u * y0 + 2 * u * t * ((y0 + y1) / 2 + vong) + t * t * y1; s += g ? g(x, y, i) : "<circle" + sang(i) + " cx='" + f(x) + "' cy='" + f(y + 2.5) + "' r='2.4' fill='" + mau[i % mau.length] + "'/>"; }
    return s;
  }
  function tulip(x, y, h, c) {
    var r = h * 0.24, t = y - h;
    return "<path d='M" + f(x) + " " + f(y) + "V" + f(t + r) + "' stroke='#3f8a4d' stroke-width='" + f(h * 0.07) + "'/>" + mat([[x, y], [x - h * 0.2, y - h * 0.46], [x - h * 0.03, y - h * 0.2]], "#58a85f") + mat([[x, y], [x + h * 0.2, y - h * 0.4], [x + h * 0.03, y - h * 0.18]], "#3f8a4d") +
      mat([[x - r, t - r * 0.7], [x - r * 0.35, t - r * 0.1], [x, t + r * 1.4], [x - r * 0.95, t + r * 0.6]], pha(c, 0.2)) + mat([[x + r, t - r * 0.7], [x + r * 0.35, t - r * 0.1], [x, t + r * 1.4], [x + r * 0.95, t + r * 0.6]], pha(c, -0.2)) + mat([[x, t - r * 1.05], [x + r * 0.5, t], [x, t + r * 1.4], [x - r * 0.5, t]], c);
  }
  function sach(x, y, s, c, day) { var q = goc(x, y, s), d = day || 0.34; return hop(q, -1, -0.7, 1, 0.7, 0, 0.08, c) + hop(q, -0.94, -0.7, 0.93, 0.62, 0.08, d - 0.08, "#fff6e0") + hop(q, -1, -0.7, 1, 0.7, d - 0.08, d, c); }
  function denKhoi(x, y, s, c) { // đèn lồng khối
    var q = goc(x, y, s), a = 0.5;
    return hop(q, -0.58, -0.58, 0.58, 0.58, -0.08, 0.05, pha(c, -0.3)) + hop(q, -a, -a, a, a, 0.05, 1.15, c) +
      mat([q(-0.34, a, 0.22), q(0.34, a, 0.22), q(0.34, a, 0.98), q(-0.34, a, 0.98)], "#ffe9a8", sang(2)) + mat([q(a, 0.34, 0.22), q(a, -0.34, 0.22), q(a, -0.34, 0.98), q(a, 0.34, 0.98)], "#ffcf6a", sang(4)) +
      hop(q, -0.58, -0.58, 0.58, 0.58, 1.15, 1.28, pha(c, -0.3));
  }

  /* ---------- Đảo chính của từng dịp: dùng cho cả thiệp và vật lơ lửng ở góc ---------- */
  function dNoel() {
    var M = ["#ffd27a", "#ff8a6b", "#8fe0d0", "#fff1c4"], den = "";
    [[160, 214], [186, 219], [214, 211], [166, 190], [196, 195], [205, 184], [174, 167], [190, 171], [180, 146], [195, 150]].forEach(function (p, i) { den += "<circle" + sang(i) + " cx='" + p[0] + "' cy='" + p[1] + "' r='3' fill='" + M[i % 4] + "'/>"; });
    return dao(192, 240, 104, "#f4fafe", "#94694c", 96, 11) + nha(248, 240, 19, "#f6cf94", "#ffffff") + thong(186, 242, 132, "#23805c", 1) + den + L.star(186, 103, 12, "#ffdc7c") + khoi(136, 243, 13, "#e5574f", "#ffe08a") + khoi(158, 254, 9, "#2f9c8c", "#fff1c4") + khoi(214, 257, 10, VANG, "#d8483f");
  }
  function dTet() {
    var P = [[128, 150, 22], [162, 122, 25], [196, 104, 22], [226, 126, 24], [252, 156, 19], [150, 172, 17], [206, 146, 19], [180, 150, 17]];
    var s = dao(190, 246, 102, "#8fc866", "#94694c", 94, 11) + "<path d='M182 250l6-46-32-34 6-5 30 25 3-32 8 0 2 34 26-22 5 6-29 36 1 38z' fill='#6b3d28'/><path d='M196 158l7 0 2 34 26-22 5 6-29 36 1 38-12 0z' fill='#512c1c'/>";
    P.forEach(function (p, i) { s += tan(p[0], p[1], p[2], i % 2 ? "#ff8fae" : "#ffb0c5", 5 + i * 3); });
    s += khoi(122, 250, 15, "#3f8a43", "#f2d67a", 0.62) + khoi(148, 262, 12, "#3f8a43", "#f2d67a", 0.62) + denKhoi(246, 262, 17, "#d8332f") + denKhoi(272, 248, 13, "#d8332f");
    return s;
  }
  function d83() {
    var C = ["#ef5d7c", "#ffb13d", "#b578e0", "#ff8a6b", "#ff9fb8"], i, r = L.rng(5), T = [], s = dao(188, 236, 108, "#8fce6c", "#94694c", 100, 11);
    for (i = 0; i < 26; i++) { var a = r() * 6.283, d = Math.sqrt(r()); T.push([188 + Math.cos(a) * d * 88, 238 + Math.sin(a) * d * 20, i]); }
    T.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (t) { s += tulip(t[0], t[1], 40 + (t[1] - 218) * 0.5, C[t[2] % 5]); });
    return s;
  }
  function d29() {
    var q = goc(186, 246, 20);
    var s = dao(188, 250, 104, "#8ac466", "#94694c", 90, 11) + hop(q, -2, -2, 2, 2, 0, 0.5, "#d9c7a4") + hop(q, -1.4, -1.4, 1.4, 1.4, 0.5, 1, "#e6d6b6") + hop(q, -0.7, -0.7, 0.7, 0.7, 1, 1.8, "#d9c7a4");
    s += "<path d='M186 210V62' stroke='#f1e6cc' stroke-width='4'/><circle cx='186' cy='60' r='4' fill='#ffd84a'/>" + L.flag(188, 66, 96, 0) + thong(112, 254, 44, "#3a8a55") + thong(262, 256, 50, "#3a8a55");
    return s;
  }
  function dTrungThu() {
    var C = ["#e2433b", "#f0a63a", "#3fa596", "#e05a8a"], s = dao(190, 256, 102, "#6aa874", "#6d5060", 88, 11) + "<path d='M190 254v-54' stroke='#d9a25a' stroke-width='4'/>" + L.starLantern(190, 186, 32) + denKhoi(126, 266, 22, C[0]) + denKhoi(252, 268, 22, C[2]) + denKhoi(158, 276, 15, C[1]) + denKhoi(222, 277, 15, C[3]);
    return s;
  }
  function d2011() {
    var i, x, s = dao(190, 236, 106, "#8fce6c", "#94694c", 98, 11) + tan(118, 196, 26, "#e9a83a", 4) + "<path d='M118 238v-26' stroke='#6b4630' stroke-width='6'/>" + "<path d='M262 232V150' stroke='#f4ecd8' stroke-width='3'/>" + L.flag(263, 152, 36, 0) + nha(182, 236, 35, "#ffe2ae", "#d2553f");
    for (i = 0; i < 9; i++) { x = 112 + i * 20; var y = 254 + Math.sin((i + 0.5) / 9 * Math.PI) * 17; s += "<path d='M" + x + " " + f(y) + "v-11' stroke='#4d8a40' stroke-width='2.2'/>" + L.bloom(x, y - 12, 7.5, i % 2 ? "#ffce3d" : "#ffb32e", "#a5541a", 12, i * 9, 0.2); }
    return s;
  }

  /* ---------- Cảnh trên thiệp: đảo nổi của Tizia trong từng dịp ---------- */
  function hao(x, y, r, c) { return "<circle cx='" + x + "' cy='" + y + "' r='" + r * 1.9 + "' fill='" + c + "' opacity='.16'/><circle cx='" + x + "' cy='" + y + "' r='" + r * 1.4 + "' fill='" + c + "' opacity='.2'/><circle cx='" + x + "' cy='" + y + "' r='" + r + "' fill='" + c + "'/>"; }
  function canhNoel() {
    var M = ["#ffd27a", "#ff8a6b", "#8fe0d0", "#fff1c4"], s = L.sky("#0b1230", "#33457f", "#f2a583") + L.stars(44, 190) + hao(312, 62, 20, "#fff1cc") + may(70, 330, 1.5, 0.35) + may(320, 336, 1.7, 0.3);
    s += noi(1, khinhKhiCau(76, 62, 23, "#e5574f", "#fff1d6"));
    s += dayDen(188, 104, 60, 190, 26, 9, M) + dayDen(188, 104, 326, 200, 26, 9, M);
    s += noi(3, dao(54, 206, 38, "#f4fafe", "#8a6248", 40, 3) + thong(46, 206, 40, "#2f8a63", 1) + khoi(68, 202, 7, "#e5574f", "#ffe08a"));
    s += noi(5, dao(330, 216, 36, "#f4fafe", "#8a6248", 38, 9) + nha(330, 216, 14, "#f7d9a8", "#ffffff"));
    return L.pic("Đảo nổi của Tizia đêm Giáng sinh, giữa đảo là cây thông sáng đèn", s + dNoel() + may(150, 344, 1.6, 0.85) + may(250, 352, 1.9, 0.9));
  }
  function canhTet() {
    var s = L.sky("#7a1730", "#e2604a", "#ffd08a") + hao(190, 118, 58, "#ffe6a3") + may(60, 120, 1, 0.4) + may(322, 100, 1.1, 0.4);
    s += noi(2, dao(56, 220, 36, "#86bf5e", "#94694c", 38, 3) + khoi(46, 214, 11, "#3f8a43", "#f2d67a", 0.62) + khoi(68, 219, 9, "#3f8a43", "#f2d67a", 0.62)) + noi(4, dao(328, 214, 38, "#86bf5e", "#94694c", 40, 9) + nha(328, 214, 15, "#f7d79a", "#b8352f"));
    s += dTet();
    return L.pic("Đảo nổi ngày Tết với cây đào, bánh chưng và đèn lồng", s + may(120, 346, 1.7, 0.85) + may(262, 352, 1.9, 0.9));
  }
  function canh83() {
    var s = L.sky("#8fd0ea", "#d9eef2", "#ffd9c9") + hao(306, 66, 26, "#fff1b8") + may(82, 96, 1.2, 0.8) + may(236, 60, 0.9, 0.7);
    s += noi(2, khinhKhiCau(72, 150, 26, "#ef5d7c", "#ffe3ea")) + noi(4, dao(326, 206, 40, "#86c766", "#94694c", 42, 9) + tan(314, 186, 17, "#5fb060", 4) + tan(336, 178, 21, "#74c06a", 8) + "<path d='M322 208v-16M336 208v-14' stroke='#6b4630' stroke-width='4'/>");
    s += d83();
    return L.pic("Đảo nổi đầy hoa tu líp ngày 8 tháng 3", s + may(120, 344, 1.7, 0.95) + may(262, 350, 1.9, 0.95));
  }
  function canh29() {
    var s = L.sky("#1c2a63", "#b0486a", "#ffc27a") + L.stars(26, 110) + L.burst(76, 82, 40, "#ffd27a") + L.burst(318, 104, 34, "#ff9d8a") + may(60, 200, 1.1, 0.35) + may(326, 236, 1.2, 0.35);
    s += noi(2, dao(56, 238, 36, "#7fb65c", "#94694c", 38, 3) + thong(46, 238, 38, "#3a8a55") + thong(66, 240, 28, "#3a8a55")) + noi(4, dao(330, 224, 36, "#7fb65c", "#94694c", 38, 9) + nha(330, 224, 14, "#f7d79a", "#b8352f"));
    s += d29();
    return L.pic("Cờ đỏ sao vàng trên đảo nổi ngày Quốc khánh", s + may(120, 346, 1.7, 0.8) + may(262, 352, 1.9, 0.85));
  }
  function canhTrungThu() {
    var s = L.sky("#0f1646", "#46307c", "#d9705f") + L.stars(44, 200) + hao(190, 98, 62, "#ffeeb8") + "<g fill='#ecd48e' opacity='.55'><circle cx='172' cy='82' r='11'/><circle cx='212' cy='112' r='15'/><circle cx='184' cy='126' r='6'/></g>", C = ["#e2433b", "#f0a63a", "#3fa596", "#e05a8a"];
    s += dayDen(56, 178, 190, 186, 34, 5, C, function (x, y, i) { return denKhoi(x, y + 13, 9, C[i % 4]); }) + dayDen(190, 186, 328, 176, 34, 5, C, function (x, y, i) { return denKhoi(x, y + 13, 9, C[(i + 2) % 4]); });
    s += noi(2, dao(52, 226, 38, "#5f9a6b", "#6d5060", 40, 3) + thong(52, 226, 50, "#2c7a5c")) + noi(4, dao(332, 222, 36, "#5f9a6b", "#6d5060", 40, 9) + thong(332, 222, 48, "#2c7a5c"));
    s += dTrungThu();
    return L.pic("Đèn ông sao và đèn lồng trên đảo nổi đêm Trung thu", s + may(116, 348, 1.7, 0.5) + may(264, 352, 1.9, 0.55));
  }
  function canh2011() {
    var s = L.sky("#6fb9d8", "#cfe6dc", "#ffe0a0") + hao(76, 70, 24, "#fff3c0") + may(276, 76, 1.2, 0.85) + may(150, 44, 0.8, 0.6);
    s += noi(2, dao(56, 222, 38, "#86c766", "#94694c", 40, 3) + sach(56, 222, 14, "#2f8f83") + sach(57, 216, 13, VANG) + sach(55, 210, 12, "#e5574f")) + noi(4, dao(330, 214, 38, "#86c766", "#94694c", 40, 9) + tan(320, 190, 19, "#e9a83a", 4) + tan(340, 184, 17, "#f0c04e", 8) + "<path d='M330 214v-18' stroke='#6b4630' stroke-width='5'/>");
    s += d2011();
    return L.pic("Ngôi trường trên đảo nổi giữa hoa vàng ngày Nhà giáo Việt Nam", s + may(120, 346, 1.7, 0.95) + may(262, 352, 1.9, 0.95));
  }

  /* ---------- Đảo lơ lửng ở góc, khối và ngọc bay quanh; khinh khí cầu bay ngang ---------- */
  function lop(ve, tren, c1, c2, hang) { // tren: mép trên của hình trong cảnh 380 x 360
    var h = 350 - tren;
    function quanh(ten) { // mỗi vật vẽ hai lần: nửa vòng sau đảo, nửa vòng trước đảo
      return [[0, khoi(0, 0, 13, c1, "#fff1c4")], [-4.6, ngoc(0, 0, 15, c2)], [-9.2, khoi(0, 0, 9, c2)]].map(function (v) { var d = " style='animation-delay:" + v[0] + "s'"; return "<g class='" + ten + "'" + d + "><g class='qx'" + d + "><g class='qy' style='animation-delay:" + (v[0] - 3.5) + "s'>" + v[1] + "</g></g></g>"; }).join("");
    }
    return [
      { kieu: "goc", vi: "duoi-trai", mo: true, lop: "dao", w: 128, h: Math.round(128 * h / 260), wNho: 66, dx: 8, dy: 6, svg: function () {
        return "<svg viewBox='60 " + tren + " 260 " + h + "'><g class='cham noi'><g transform='translate(190 262)'>" + quanh("sau") + "</g>" + ve() + "<g transform='translate(190 262)'>" + quanh("truoc") + "</g></g></svg>"; } },
      { kieu: "bay", w: 74, h: 124, wNho: 52, y: 0.26, doc: -0.04, giay: 17, sau: 2, song: 1.5, nhun: 10, svg: function () {
        return "<svg viewBox='0 0 80 134'>" + hang(40, 96) + khinhKhiCau(40, 38, 32, c1, "#fff1d6") + "</svg>"; } }
    ];
  }
  // Đảo tự thu nhỏ cho vừa khoảng trống ở góc; vẫn vướng chữ hay nút (kể cả nhãn trong khung đảo ở trang chủ) thì nép vào mép.
  var NUT = "a,button,input,label,select,textarea,summary,[role=button],[contenteditable=true]", CHU = "p,h1,h2,h3,h4,li,td,th,span,b,strong", DIEM = [[0.5, 0.04], [0.5, 0.2], [0.35, 0.35], [0.65, 0.35], [0.1, 0.62], [0.3, 0.62], [0.5, 0.62], [0.7, 0.62], [0.92, 0.62], [0.5, 0.85]], CO = [1, 0.8, 0.6, 0.5], HET = CO.length;
  var luc = Date.now(), muc = 0, trang = "";
  function vuong(g, l, t, w, h) { // khung tính từ góc dưới trái
    return DIEM.some(function (d) {
      var x = l + w * d[0], y = t + h * d[1], E = document.elementsFromPoint(x, y).filter(function (e) { return e !== g; });
      return E.some(function (e, i) {
        if (e.matches(NUT) || !i && e.matches(CHU)) return true; if (e.tagName !== "IFRAME") return false;
        try { var b = e.getBoundingClientRect(), c = e.contentDocument.elementFromPoint(x - b.left, y - b.top); return !!(c && c.closest(NUT)); } catch (k) { return false; }
      });
    });
  }
  setInterval(function () {
    var g = document.getElementById("le-hoi-root"), n = g && g.shadowRoot && g.shadowRoot.querySelector(".dao"); if (!n || n.style.display === "none") return;
    var r = n.getBoundingClientRect(), cuon = document.documentElement.scrollHeight > innerHeight + 2, k = 0;
    if (trang !== location.pathname) { trang = location.pathname; muc = 0; luc = Date.now(); }
    if (cuon) k = trang !== "/" && innerWidth <= 640 && Date.now() - luc > 9000 ? HET : muc; // trang cuộn được thì chỉ thu nhỏ dần, không nhấp nhổm theo chữ
    while (k < HET && vuong(g, r.left, r.bottom - r.height * CO[k], r.width * CO[k], r.height * CO[k])) k++;
    muc = k; n.classList.toggle("nep", k === HET); n.style.setProperty("--co", CO[Math.min(k, HET - 1)]);
  }, 900);

  // Áo Giáng sinh: thanh đầu trang đỏ rượu, trời hoàng hôn đỏ mận, nền tối ngả mận. Nút vàng giữ nguyên ở nền tối;
  // nền sáng nút chính thành đỏ thắm nên màu báo lỗi chuyển sang cam nâu cho khỏi lẫn.
  var AO_DO = "body>header{--background:351 66% 19%;--foreground:24 60% 97%;--card:351 55% 23%;--card-foreground:24 60% 97%;--muted-foreground:14 50% 86%;--border:351 45% 33%;--primary:43 96% 56%;--primary-foreground:351 60% 13%;--ring:43 96% 56%;color:hsl(var(--foreground));background:linear-gradient(90deg,#54101d,#7a1626 55%,#5d1120)!important;border-color:#8a2434!important}" +
    "[class*='index-module'][class*='__hero']{background:linear-gradient(180deg,#3a0f2b 0%,#6d1c3b 32%,#a93748 58%,#dd7257 82%,#f7ba86 100%)!important}" +
    ".dark{--background:345 42% 10%;--card:347 34% 15%;--popover:347 34% 15%;--secondary:347 28% 21%;--muted:347 28% 21%;--muted-foreground:12 24% 74%;--border:347 26% 27%;--input:347 26% 29%;--destructive:24 90% 40%}" +
    ":root:not(.dark){--primary:352 72% 37%;--accent:352 72% 37%;--ring:352 72% 37%;--destructive:28 100% 27%;--background:20 60% 98.500%}" +
    ".trang-cu,main:has(> .trang-cu) ~ div{--bg:#1c0a13;--card:#33141f;--border:#5e2a39;--text-soft:#d3b3b4}.trang-cu .top{background:rgba(44,13,26,.88)!important}" +
    "[class*='index-module'][class*='__nutPhu'],[class*='index-module'][class*='__hud']>*{background:rgba(58,8,28,.62)}";

  return {
    chung: {
      logo: "body>header a[href='/']>span:first-child",
      garland: false, orn: false, fall: "none", nutMau: [VANG, "#1a2140"], nut: ["Gọi khinh khí cầu", "Call the balloon"],
      css: "\n.noi{animation:noi 7s ease-in-out infinite}@keyframes noi{0%,100%{transform:translateY(-3px)}50%{transform:translateY(5px)}}" +
        "button.l.dao{pointer-events:none}button.l.dao .cham{pointer-events:auto}.l.dao svg{filter:drop-shadow(0 5px 7px rgba(10,16,40,.28));transform-origin:0 100%;transform:scale(var(--co,1));transition:transform .5s cubic-bezier(.3,.9,.3,1)}.l.dao:hover svg{transform:scale(calc(var(--co,1)*1.06))}.l.dao.nep svg{transform:translateX(-40%) scale(var(--co,1))}.l.dao.nep:hover svg,.l.dao.nep:focus-visible svg{transform:scale(var(--co,1))}" +
        ".qx{animation:qx 7s ease-in-out infinite alternate}.qy{animation:qy 7s ease-in-out infinite alternate}@keyframes qx{from{transform:translateX(-112px)}to{transform:translateX(112px)}}@keyframes qy{from{transform:translateY(-34px)}to{transform:translateY(34px)}}" +
        ".sau{animation:sau 14s step-end infinite}.truoc{animation:truoc 14s step-end infinite}@keyframes sau{0%{opacity:0}50%{opacity:1}}@keyframes truoc{0%{opacity:1}50%{opacity:0}}@media (prefers-reduced-motion:reduce){.noi{animation:none}.sau,.truoc{display:none}}"
    },
    noel: {
      trang: AO_DO, tuyet: { o: "dau", vao: "body>header", hat: 24, h: 11, hNho: 7 },
      lop: lop(dNoel, 84, "#e5574f", "#4fc3dc", function (x, y) { return thong(x - 6, y, 20, "#2f8a63", 1) + khoi(x + 6, y - 6, 7, "#2f9c8c", "#ffe08a"); }), scene: canhNoel, card: ["#4f0f1f", "#f3d5cf"],
      vi: { h: "Giáng sinh trên đảo nổi", p: "Chúc bạn một mùa lễ ấm áp và nhiều chuyến khám phá mới." }, en: { h: "Christmas on the floating islands", p: "Wishing you a warm holiday full of new discoveries." }
    },
    tet: {
      lop: lop(dTet, 72, "#d8332f", VANG, function (x, y) { return khoi(x, y - 6, 9, "#3f8a43", "#f2d67a", 0.7) + tan(x - 9, y - 11, 5, "#ff9db8", 5) + tan(x + 9, y - 12, 6, "#ffb0c5", 8); }), scene: canhTet, card: ["#5c1428", "#f6d6c6"],
      vi: { h: "Tết về trên đảo nổi", p: "Chúc bạn và gia đình năm mới bình an, học điều gì cũng thấy vui." }, en: { h: "Happy Lunar New Year", p: "Wishing you and your family a peaceful year of joyful learning." }
    },
    "8-3": {
      lop: lop(d83, 160, "#ef5d7c", "#ffb13d", function (x, y) { return tulip(x - 7, y, 20, "#ffb13d") + tulip(x + 7, y, 20, "#b578e0") + tulip(x, y, 24, "#ff9fb8"); }), scene: canh83, card: ["#6a2342", "#f8d9e2"],
      vi: { h: "Mừng ngày 8 tháng 3", p: "Chúc mẹ, cô giáo và các bạn nữ một ngày thật vui." }, en: { h: "Happy Women's Day", p: "Wishing every mother, teacher and girl a joyful day." }
    },
    "2-9": {
      lop: lop(d29, 48, "#da251d", "#ffd23d", function (x, y) { return "<path d='M" + (x + 6) + " " + y + "v-20' stroke='#b98a34' stroke-width='1.6'/>" + L.flag(x + 7, y - 20, 18, 0); }), scene: canh29, card: ["#6e1a2a", "#fbdcc0"],
      vi: { h: "Mừng Quốc khánh 2/9", p: "Chúc bạn một ngày lễ thật vui và thật tự hào." }, en: { h: "Vietnam National Day", p: "Wishing you a joyful 2 September." }
    },
    "trung-thu": {
      lop: lop(dTrungThu, 140, "#e2433b", "#f0a63a", function (x, y) { return L.starLantern(x - 7, y - 10, 9) + denKhoi(x + 9, y - 2, 9, "#3fa596"); }), scene: canhTrungThu, card: ["#251a52", "#e2d8f6"],
      vi: { h: "Rước đèn trên đảo nổi", p: "Chúc bạn một đêm Trung thu nhiều bánh, nhiều đèn và nhiều tiếng cười." }, en: { h: "Happy Mid-Autumn", p: "Wishing you a night of lanterns, mooncakes and laughter." }
    },
    "20-11": {
      lop: lop(d2011, 138, "#2f8f83", VANG, function (x, y) { return sach(x, y - 5, 8, "#3b6fd0", 0.5) + sach(x, y - 9, 7, "#e5574f", 0.5) + L.bloom(x + 2, y - 17, 7, "#ffce3d", "#a5541a", 12, 0, 0.2); }), scene: canh2011, card: ["#1f4a45", "#d9ece2"],
      vi: { h: "Em cảm ơn thầy cô", p: "Cảm ơn thầy cô đã mở cho em những thế giới mới." }, en: { h: "Thank you, teachers", p: "Thank you for opening new worlds for us." }
    }
  };
};
