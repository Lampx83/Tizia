// Hộp góp ý cho các trang HTML cũ (Express chèn vào mọi trang, xem server/index.js).
// Cùng quy tắc với bản Next (web-next/components/FeedbackSwitch.tsx): máy chủ bật Feedback Hub
// (GET /api/feedback-config) thì dùng widget của hub; tắt thì quay về nút 🏛️ cũ (suggestion-fab.js).
// Quyết định lúc chạy nên bật/tắt hub chỉ cần đổi .env rồi tạo lại container.
//
// Trang có sẵn nút "Góp ý" riêng thì gắn data-feedbackhub-open cho nút đó: widget mở từ nút ấy và không vẽ nút nổi.
// Mã trang khác mở hộp góp ý qua window.tiziaFeedbackOpen().
(function () {
  if (window.__tiziaFeedback) return;
  window.__tiziaFeedback = true;

  function legacy() {
    var s = document.createElement('script');
    s.type = 'module';
    s.src = '/js/suggestion-fab.js?v=oneScroll1';
    document.body.appendChild(s);
    window.tiziaFeedbackOpen = function () {
      var fab = document.getElementById('sgf-fab');
      if (fab) fab.click();
      return !!fab;
    };
  }

  function context() {
    var extra = { viewport: window.innerWidth + 'x' + window.innerHeight };
    try {
      var d = new URLSearchParams(location.search).get('domain') || document.body.getAttribute('data-domain');
      if (d) extra.domain = d;
    } catch (e) {}
    return { extra: extra };
  }

  function hub(cfg) {
    var queued = false;
    window.tiziaFeedbackOpen = function () {
      if (window.FeedbackHub) window.FeedbackHub.open(); else queued = true;
      return true;
    };
    var s = document.createElement('script');
    s.src = cfg.hub.replace(/\/+$/, '') + '/widget.js';
    s.async = true;
    s.onload = function () {
      if (!window.FeedbackHub) return;
      Promise.resolve(window.FeedbackHub.init({
        project: cfg.project,
        hub: cfg.hub,
        tokenUrl: '/api/feedback-token',
        locale: 'vi',
        trigger: '[data-feedbackhub-open]',
        fab: !document.querySelector('[data-feedbackhub-open]'),
        getContext: context,
      })).then(function (inst) {
        // Chưa đăng nhập (token 401) thì widget không dựng: giữ ẩn các nút mở hộp góp ý.
        if (!inst) return;
        document.querySelectorAll('[data-feedbackhub-open][hidden]').forEach(function (b) { b.hidden = false; });
        if (queued) window.FeedbackHub.open();
      });
    };
    // Hub không tải được thì thôi: trang vẫn chạy, chỉ thiếu hộp góp ý.
    document.head.appendChild(s);
  }

  fetch('/api/feedback-config', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : { enabled: false }; })
    .catch(function () { return { enabled: false }; })
    .then(function (cfg) {
      if (cfg && cfg.enabled && cfg.hub && cfg.project) hub(cfg); else legacy();
    });
})();
