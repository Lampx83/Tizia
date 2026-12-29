// Hỏi một con số bằng thanh trượt ở đáy màn hình, thay cho prompt() của trình duyệt:
// prompt() có thể không hiện trong trình duyệt của ứng dụng khác, và "0,55" bị parseFloat đọc thành 0.

// "0,55" và "0.55" đều là 0.55; không phải số thì trả NaN.
export function docSo(chu) {
  const s = String(chu ?? '').trim().replace(',', '.');
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

let dangMo = null;
export function hoiSo(tieuDe, { min = 0, max = 1, buoc = 0.01, dau = 0.5, le = 2, ghiChu = '' } = {}) {
  dangMo?.(null);
  return new Promise((xong) => {
    const o = document.createElement('form');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', tieuDe);
    o.style.cssText = 'position:fixed;z-index:9000;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(420px,calc(100vw - 16px));box-sizing:border-box;padding:14px 16px;border-radius:16px;background:#fff;color:#1f2937;box-shadow:0 12px 40px rgba(0,0,0,.45);font:15px/1.4 Inter,system-ui,sans-serif';
    const viet = (v) => v.toFixed(le).replace('.', ',');
    o.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div style="flex:1"><b data-t></b><div data-g style="font-size:13px;color:#64748b"></div></div>
      <input data-s type="text" inputmode="decimal" autocomplete="off" aria-label="Giá trị" style="width:84px;height:44px;box-sizing:border-box;text-align:center;font:700 20px Inter,system-ui,sans-serif;color:#1f2937;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px"></div>
      <input data-k type="range" aria-label="Kéo để chọn" style="width:100%;height:44px;margin:4px 0;accent-color:#7c3aed;touch-action:none">
      <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button type="button" data-h style="height:46px;border:0;border-radius:12px;background:#e2e8f0;color:#1f2937;font:600 15px Inter,system-ui,sans-serif">Huỷ</button><button type="submit" style="height:46px;border:0;border-radius:12px;background:#7c3aed;color:#fff;font:700 15px Inter,system-ui,sans-serif">Ghi kết quả</button></div>`;
    const q = (s) => o.querySelector(s), so = q('[data-s]'), keo = q('[data-k]');
    q('[data-t]').textContent = tieuDe; q('[data-g]').textContent = ghiChu;
    Object.assign(keo, { min, max, step: buoc }); keo.value = dau; so.value = viet(dau);
    const dong = (v) => { dangMo = null; o.remove(); xong(v); };
    dangMo = dong;
    keo.addEventListener('input', () => { so.value = viet(Number(keo.value)); so.style.borderColor = '#cbd5e1'; });
    so.addEventListener('focus', () => so.select());
    so.addEventListener('input', () => { const v = docSo(so.value); if (v >= min && v <= max) { keo.value = v; so.style.borderColor = '#cbd5e1'; } });
    q('[data-h]').addEventListener('click', () => dong(null));
    o.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') dong(null); });
    o.addEventListener('submit', (e) => { e.preventDefault(); const v = docSo(so.value); if (v >= min && v <= max) dong(v); else { so.style.borderColor = '#dc2626'; so.focus(); } });
    document.body.append(o);
  });
}
