// Màu trang theo dịp lễ. Màu nằm ở app/le-hoi.css, dưới html[data-mua="<dịp>"]; đoạn mã ở đây gắn dấu data-mua
// TRƯỚC lần vẽ đầu tiên (đặt đầu <head>), nên trang không nháy từ màu gốc sang màu lễ.
// Điều kiện phải khớp public/le-hoi.js (tệp dùng chung, không sửa): lịch, nút tắt, ?le=, trang được trang trí.
// Thêm dịp có đổi màu: thêm một dòng vào LICH và một khối trong app/le-hoi.css. Bài kiểm tra: tests/unit/le-hoi.test.mjs.

/** Các trang được trang trí; cũng là data-only của thẻ le-hoi.js. */
export const TRANG_LE_HOI = '^/(index)?$|^/on-tap/?$|^/(kham-pha|pricing|league|leaderboard|login|register|dashboard|nang-luc|marketplace|tinh-nang|cua-hang|chinh-sach-bao-mat|teacher|parent|family)(/|$)';

/** Dịp có đổi màu trang: [từ, đến] theo tháng*100 + ngày, giờ Việt Nam; "từ" lớn hơn "đến" là vắt qua năm mới. */
export const LICH = { noel: [1215, 101] };

/** Chạy lại khi đổi trang (window.__mua, gọi từ RouteThemeGuard), khi bấm nút tắt trên thiệp, khi quay lại thẻ. */
export const leHoiInit = `(function(){try{if(self!==top)return;var L=${JSON.stringify(LICH)},O=new RegExp(${JSON.stringify(TRANG_LE_HOI)},'i'),F=(location.search.match(/[?&]le=([\\w-]+)/)||[])[1],H=document.documentElement;function m(){var d=new Date(Date.now()+252e5),y=d.getUTCFullYear(),k=(d.getUTCMonth()+1)*100+d.getUTCDate(),r='',i,a,b,t=null;try{t=localStorage.getItem('le-hoi-off:/')}catch(e){}if(O.test(location.pathname)&&!document.fullscreenElement)for(i in L){a=L[i][0];b=L[i][1];if(F?F===i:(a<=b?k>=a&&k<=b:k>=a||k<=b)&&t!==i+'-'+(a>b&&k<=b?y-1:y)){r=i;break}}if(r)H.setAttribute('data-mua',r);else H.removeAttribute('data-mua')}m();window.__mua=m;addEventListener('click',m);addEventListener('popstate',m);document.addEventListener('visibilitychange',m);document.addEventListener('fullscreenchange',m)}catch(e){}})();`;
