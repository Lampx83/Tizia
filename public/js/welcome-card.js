// Hướng dẫn thao tác của phòng 3D, mở bằng nút "?".
// Usage:
//   import { showWelcomeCard } from './js/welcome-card.js';
//   showWelcomeCard({
//     title: 'Chào mừng đến phòng dược 3D',
//     bullets: [
//       'Mở thùng carton bằng cách bấm/pinch lên nó',
//       'Pick-up từng hộp thuốc trong thùng',
//       'Đặt vào ô kệ đúng nhóm điều trị',
//     ],
//     controls: { keys: ['W','A','S','D'], mouse: 'left', extras: [{ key: 'E', desc: 'tương tác' }] },
//   });

const STYLE_ID = 'welcome-card-style';

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const css = `
  .wc-hoi { position: fixed; right: 14px; top: 50%; z-index: 8000; width: 44px; height: 44px; margin-top: -22px; border: 0; border-radius: 50%; background: #fff; color: #13263a; font: 800 20px/1 system-ui, sans-serif; box-shadow: 0 3px 14px rgba(8,18,36,.34); cursor: pointer; }
  .wc-hoi:hover { background: #13263a; color: #fff; }
  .wc-hoi:focus-visible, .wc-start:focus-visible { outline: 3px solid #ffb020; outline-offset: 2px; }
  .wc-backdrop { position: fixed; inset: 0; z-index: 9000; background: rgba(8,16,32,.5); display: flex; align-items: center; justify-content: center; padding: 18px; font-family: 'Be Vietnam Pro','Segoe UI', TiziaIcon, system-ui, sans-serif; }
  .wc-card { width: min(440px, 100%); max-height: 88vh; overflow: auto; background: #fff; color: #13263a; border-radius: 22px; padding: 24px 26px; box-shadow: 0 22px 60px rgba(0,0,0,.4); }
  .wc-title { font-size: 20px; font-weight: 800; line-height: 1.25; }
  .wc-bullets { list-style: none; padding: 0; margin: 14px 0 18px; display: grid; gap: 9px; }
  .wc-bullets li { font-size: 15px; line-height: 1.45; }
  .wc-keys { display: flex; flex-wrap: wrap; gap: 8px 14px; margin: 0 0 18px; font-size: 14px; }
  .wc-key { display: inline-grid; place-items: center; min-width: 28px; height: 28px; padding: 0 7px; margin-right: 5px; border-radius: 7px; background: #e8eef3; font-weight: 700; }
  .wc-start { height: 46px; width: 100%; border: 0; border-radius: 23px; background: #13263a; color: #fff; font: inherit; font-weight: 700; font-size: 15px; cursor: pointer; }
  `;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = css;
  document.head.appendChild(style);
}

/**
 * Hướng dẫn nằm sau nút "?" ở mép phải: vào phòng là thấy cảnh ngay, cần mới mở.
 * Trang đã có nút trợ giúp riêng (#help-fab) thì không thêm nút nữa.
 * Trả về Promise như trước để nơi gọi khỏi phải sửa.
 */
export function showWelcomeCard(opts = {}) {
  const { title = 'Hướng dẫn', bullets = [], controls = {} } = opts;
  if (document.getElementById('help-fab') || document.querySelector('.wc-hoi')) return Promise.resolve({ dontShowAgain: false, skipped: true });
  injectStyle();
  const hoi = document.createElement('button');
  hoi.type = 'button'; hoi.className = 'wc-hoi'; hoi.textContent = '?';
  hoi.setAttribute('aria-label', 'Cách làm'); hoi.title = 'Cách làm';
  hoi.addEventListener('click', () => {
    const nen = document.createElement('div'); nen.className = 'wc-backdrop';
    const phim = [...(controls.keys ? [{ key: controls.keys.join(' '), desc: 'di chuyển' }] : []), ...(controls.extras || [])];
    nen.innerHTML = `
      <div class="wc-card" role="dialog" aria-modal="true" aria-labelledby="wc-title">
        <div class="wc-title" id="wc-title">${title}</div>
        <ul class="wc-bullets">${bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
        ${phim.length ? `<div class="wc-keys">${phim.map((k) => `<span><b class="wc-key">${k.key}</b>${k.desc}</span>`).join('')}</div>` : ''}
        <button type="button" class="wc-start">Đóng</button>
      </div>`;
    const dong = () => { nen.remove(); document.removeEventListener('keydown', phimDong); hoi.focus(); };
    const phimDong = (e) => { if (e.key === 'Escape') { e.preventDefault(); dong(); } };
    nen.addEventListener('click', (e) => { if (e.target === nen) dong(); });
    nen.querySelector('.wc-start').addEventListener('click', dong);
    document.addEventListener('keydown', phimDong);
    document.body.appendChild(nen); nen.querySelector('.wc-start').focus();
  });
  document.body.appendChild(hoi);
  return Promise.resolve({ dontShowAgain: false, skipped: true });
}
