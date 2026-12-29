// =====================================================================
// Phần dùng chung của Pharma Crush và Pharma Sort: tải kho thuốc, vẽ hộp, sổ tay sưu tập, câu đố, bản đồ màn.
// Tiến độ học (thuốc đã thuộc, thuốc hay nhầm) lưu ngay trên máy người học, hai trò chơi dùng chung.
// =====================================================================
import { taoKho, NHOM } from './kho.js?v=gpp1229e';
import { buildGroups } from './crush.js?v=gpp1229e';
import { drugArt, groupIcon } from './artwork.js?v=gpp1229e';

export const $ = (id) => document.getElementById(id);
export const cho = (ms) => new Promise((r) => setTimeout(r, ms));
export const so = (n) => Number(n || 0).toLocaleString('vi-VN');
const TR = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- biểu tượng nét ---------- */
const NET = {
  ve: '<path d="M15 5l-7 7 7 7"/>', loa: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  cam: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l4.5 5M21.5 9.5l-4.5 5"/>', so: '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM5 16a4 4 0 0 1 4-4h10"/>',
  dao: '<path d="M4 7h3.5c5 0 4 10 9 10H20M4 17h3.5c1.6 0 2.6-1 3.3-2.4M13 9.4C13.7 8 14.7 7 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>',
  den: '<path d="M9 18h6M10 21h4M12 3a6.5 6.5 0 0 0-3.8 11.8c.6.5.8 1 .8 1.7h6c0-.7.2-1.2.8-1.7A6.5 6.5 0 0 0 12 3z"/>',
  bo: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>', do: '<path d="M9 9.2a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2.1M12 17.5v.1"/><circle cx="12" cy="12" r="9"/>',
  khoa: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', chia: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16.5 16.5l2.5-2.5"/>',
  thu: '<path d="M4 5h16v11H9l-5 4z"/>',
  dong: '<path d="M6 6l12 12M18 6L6 18"/>', dung: '<path d="M8 5v14M16 5v14"/>', x: '<path d="M7 7l10 10M17 7L7 17"/>', v: '<path d="M5 13l4.5 4.5L19 7"/>',
};
export const ic = (k, w = 22) => k === 'sao'
  ? `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>`
  : `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NET[k] || ''}</svg>`;
export function ganIcon(goc = document) { goc.querySelectorAll('[data-ic]').forEach((e) => { e.innerHTML = ic(e.dataset.ic) + (e.dataset.chu ? `<span>${e.dataset.chu}</span>` : '') + (e.dataset.dem ? `<b id="${e.dataset.dem}"></b>` : ''); }); }

/* ---------- kho thuốc ---------- */
/** Danh mục thật của Nhà thuốc thực hành; không tải được thì dùng danh mục nhỏ đi kèm để vẫn chơi được. */
export async function taiKho() {
  try {
    const [dm, ds] = await Promise.all([fetch('/api/content/tu-thuoc-catalog').then((r) => r.json()), import('./ds.js?v=gpp1229e').then((m) => m.default)]);
    const kho = taoKho(dm.items || [], ds);
    if (kho.length >= 8) return kho;
  } catch (e) { console.warn('[pharma] chưa tải được danh mục, dùng danh mục dự phòng', e); }
  return buildGroups();
}
export const gon = (ten) => (NHOM.find((n) => n.name === ten) || { gon: ten }).gon;
export const mauNhom = (ten) => (NHOM.find((n) => n.name === ten) || { hex: '#64748b' }).hex;
export const moTa = (ten) => (NHOM.find((n) => n.name === ten) || { desc: '' }).desc;

/* ---------- tiến độ học ---------- */
const KHOA = 'pharma_so_tay_v1';
export const THUOC_BAI = 5;                                          // đủ 5 điểm nhớ thì coi là đã thuộc
export function docSoTay() { try { const s = JSON.parse(localStorage.getItem(KHOA) || '{}'); return { nho: s.nho || {}, nham: s.nham || {} }; } catch { return { nho: {}, nham: {} }; } }
export const soTay = typeof localStorage === 'undefined' ? { nho: {}, nham: {} } : docSoTay();
const luu = () => { try { localStorage.setItem(KHOA, JSON.stringify(soTay)); } catch { /* bộ nhớ đầy hoặc bị chặn: vẫn chơi được */ } };
/** Nhớ đúng: cộng điểm nhớ, trừ một lần nhầm. Trả true khi thuốc vừa đạt mức "đã thuộc". */
export function nhoDung(d, diem = 1, st = soTay) {
  const cu = st.nho[d.id] || 0, moi = Math.min(THUOC_BAI, cu + diem); st.nho[d.id] = moi;
  if (st.nham[d.id] && diem > 1) { st.nham[d.id]--; if (!st.nham[d.id]) delete st.nham[d.id]; }
  if (st === soTay) luu();
  return cu < THUOC_BAI && moi >= THUOC_BAI;
}
export function nhoSai(d, st = soTay) { st.nham[d.id] = Math.min(5, (st.nham[d.id] || 0) + 1); st.nho[d.id] = Math.max(0, (st.nho[d.id] || 0) - 1); if (st === soTay) luu(); }
/** Thuốc hay nhầm gặp nhiều nhất, thuốc chưa thuộc gặp nhiều hơn thuốc đã thuộc. */
export const trongSo = (d, st = soTay) => 1 + 2 * (st.nham[d.id] || 0) + ((st.nho[d.id] || 0) < THUOC_BAI ? 1 : 0);
export const daThuoc = (d, st = soTay) => (st.nho[d.id] || 0) >= THUOC_BAI;
export function demThuoc(kho) { let a = 0, n = 0; kho.forEach((g) => g.drugs.forEach((d) => { n++; if (daThuoc(d)) a++; })); return [a, n]; }

/* ---------- hộp thuốc và nhãn ---------- */
export const anh = (d, hex) => d.anh ? `<img src="${TR(d.anh)}" alt="" draggable="false" decoding="async">` : drugArt(d, hex || mauNhom(d.nhom), 64);
let cx = null; const nho = new Map();
function dai(s) {
  if (typeof document === 'undefined') return s.length * 56;
  if (!cx) cx = document.createElement('canvas').getContext('2d');
  cx.font = '800 100px Nunito, system-ui, sans-serif'; return cx.measureText(s).width;
}
export const quenCo = () => nho.clear();
/** Dexame-thason, Nitro-glycerin, Levonor-gestrel: ngắt ở đầu một âm tiết gần giữa từ nhất, không tách th, ph, gl… */
export function choNgat(t) {
  const giua = t.length / 2; let tot = Math.ceil(giua), d = 99;
  for (let i = 3; i <= t.length - 3; i++) if (/^([^aeiouy][aeiouy]|[bcdfgpt][lr]|[cpt]h)/i.test(t.slice(i)) && !/^([bcdfgpt][lr]|[cpt]h)/i.test(t.slice(i - 1)) && Math.abs(i - giua) < d) { d = Math.abs(i - giua); tot = i; }
  return tot;
}
/** Xếp tên thuốc vào ô w×h: chọn cách xuống dòng cho chữ to nhất. Không bao giờ cắt cụt tên thuốc. */
export function xepChu(ten, w, h, max = 15) {
  const k = ten + '|' + w + '|' + h + '|' + max; if (nho.has(k)) return nho.get(k);
  const tu = []; for (const t of ten.split(' ')) { if (t === '+' && tu.length) tu[tu.length - 1] += ' +'; else tu.push(t); }
  const thu = (ds) => {
    let tot = { px: 0, html: '', n: 9 };
    const n = Math.min(ds.length - 1, 7);
    for (let m = 0; m < 1 << n; m++) {
      const dong = [ds[0]]; for (let i = 1; i < ds.length; i++) { if (i <= n && m >> (i - 1) & 1) dong.push(ds[i]); else dong[dong.length - 1] += (ds[i].startsWith('\u200b') ? '' : ' ') + ds[i]; }
      if (dong.length > 3) continue;
      const px = Math.min(max, h / (dong.length * 1.1), w / Math.max(...dong.map(dai)) * 100);
      if (px > tot.px + .15 || (px > tot.px - .15 && dong.length < tot.n)) tot = { px, html: dong.map((s) => TR(s.replace(/\u200b/g, ''))).join('<br>'), n: dong.length };
    }
    return tot;
  };
  let r = thu(tu);
  if (r.px < 9.4) {                                               // từ dài quá thì ngắt từ dài nhất sau một nguyên âm gần giữa, có gạch nối
    const i = tu.reduce((a, t, j) => t.length > tu[a].length ? j : a, 0), t = tu[i], g = choNgat(t.replace(' +', ''));
    if (t.length > 9) { const r2 = thu([...tu.slice(0, i), t.slice(0, g) + '-', '\u200b' + t.slice(g), ...tu.slice(i + 1)]); if (r2.px > r.px * 1.15) r = r2; }
  }
  r.px = Math.floor(r.px * 10) / 10; nho.set(k, r); return r;
}
/** Ruột một ô: hộp thuốc đứng trên kệ, nhãn tên ở gờ kệ. */
export function ruotHop(d, w, h, { hex = '#94a3b8', to = false, bieuTuong = '' } = {}) {
  const hn = Math.round(Math.max(27, Math.min(46, h * (to ? .4 : .33)))), c = xepChu(d.ten, w - (w < 95 ? 7 : 10), hn - 5, w < 78 ? 12 : w < 95 ? 13.5 : to ? 17 : 15), rx = (d.keDon || '').startsWith('ETC');
  return `<div class="anh" style="height:${h - hn - 2}px">${anh(d, hex)}</div>${bieuTuong}<i class="don ${rx ? 'rx' : ''}">${rx ? 'Rx' : 'OTC'}</i>
    <div class="nhan" style="height:${hn}px;font-size:${c.px}px;--m:${hex}"><span>${c.html}</span></div>`;
}
export const dongThuoc = (d, them = '') => `<div class="dt" style="--m:${mauNhom(d.nhom)}"><i>${anh(d)}</i><p><b>${TR(d.ten)}</b>${d.bd ? `<small>${TR(d.bd)}</small>` : ''}${them}</p></div>`;

/** Cho ảnh bay từ chỗ này tới chỗ kia rồi gọi xong(). */
export function bay(tu, den, src, xong, ms = 520) {
  const a = tu.getBoundingClientRect ? tu.getBoundingClientRect() : tu, b = den.getBoundingClientRect();
  if (!src || !a.width || !b.width || matchMedia('(prefers-reduced-motion: reduce)').matches) { xong && xong(); return; }
  const e = document.createElement('div'); e.className = 'bay'; e.innerHTML = src;
  e.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.appendChild(e);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, s = Math.min(.55, b.height / a.height);
  const an = e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35}px,${dy * .35 - 46}px) scale(1.06) rotate(-6deg)`, opacity: 1, offset: .4 }, { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: .9 }], { duration: ms, easing: 'cubic-bezier(.4,.1,.5,1)' });
  let r = 0; const het = () => { if (r) return; r = 1; e.remove(); xong && xong(); };
  an.onfinish = het; setTimeout(het, ms + 120);
}
export function phaoGiay() {
  const mau = ['#f4b63f', '#e5484d', '#3f9d4b', '#2f86d6', '#d4457f', '#ffffff'];
  for (let i = 0; i < 60; i++) { const d = document.createElement('div'); d.className = 'giay';
    d.style.cssText = `left:${Math.random() * 100}vw;background:${mau[i % 6]};animation-duration:${1.6 + Math.random() * 1.5}s;animation-delay:${Math.random() * .5}s`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 3700); }
}

/* ---------- cửa sổ ---------- */
let khiDong = null;
export function moHop(html, { rong = false, dong = null, khoa = false } = {}) {
  const m = $('mask'), h = $('modal'); h.className = 'hop' + (rong ? ' rong' : ''); h.innerHTML = (khoa ? '' : `<button class="hop-x" aria-label="Đóng">${ic('dong', 20)}</button>`) + html;
  m.classList.add('mo'); m.dataset.khoa = khoa ? '1' : ''; khiDong = dong;
  const x = h.querySelector('.hop-x'); if (x) x.onclick = dongHop;
  return h;
}
export function dongHop() { if (!$('mask').classList.contains('mo')) return; $('mask').classList.remove('mo'); const f = khiDong; khiDong = null; if (f) f(); }
export const dangMo = () => $('mask').classList.contains('mo');
export function noiCuaSo() {
  $('mask').addEventListener('click', (e) => { if (e.target === $('mask') && !$('mask').dataset.khoa) dongHop(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('mask').dataset.khoa) dongHop(); });
}

/* ---------- câu đố ---------- */
const boc = (a, n, rnd) => { const b = a.slice(), r = []; while (b.length && r.length < n) r.push(b.splice(Math.floor(rnd() * b.length), 1)[0]); return r; };
/** Một câu hỏi từ các nhóm của màn. Thuốc hay nhầm được hỏi trước. Các nhóm đã được lọc nên chỉ có một đáp án đúng. */
export function cauDo(nhom, st = soTay, rnd = Math.random) {
  const tat = nhom.flatMap((g) => g.drugs.map((d) => [Math.pow(rnd(), 1 / trongSo(d, st)), d, g])).sort((a, b) => b[0] - a[0]), [, d, g] = tat[0];
  if (rnd() < .5) return { kieu: 'nhom', thuoc: d, dung: g.name, chon: boc([g, ...boc(nhom.filter((x) => x !== g), 3, rnd)], 4, rnd).map((x) => ({ ma: x.name, nhom: x })) };
  const sai = boc(nhom.filter((x) => x !== g), 3, rnd).flatMap((x) => boc(x.drugs, nhom.length < 4 ? 2 : 1, rnd)).slice(0, 3);
  return { kieu: 'hop', nhom: g, thuoc: d, dung: d.id, chon: boc([d, ...sai], 4, rnd).map((x) => ({ ma: x.id, thuoc: x })) };
}
/** Mở câu đố; trả về true nếu đúng, false nếu sai, null nếu bỏ qua. */
export function doNhanh(nhom, thuong, dauDe = 'Đố nhanh') {
  return new Promise((xong) => {
    const q = cauDo(nhom); let kq = null;
    const h = moHop(`<h2>${dauDe}</h2><p class="phu">Đúng được thêm ${thuong}.</p>
      ${q.kieu === 'nhom' ? `<div class="do-thuoc">${anh(q.thuoc)}<b>${TR(q.thuoc.ten)}</b><small>${TR(q.thuoc.bd || '')}</small></div><p class="hoi">Thuốc này thuộc nhóm nào?</p>
        <div class="do-nhom">${q.chon.map((c) => `<button data-m="${TR(c.ma)}">${groupIcon(c.ma, c.nhom.hex, 26)}<span>${gon(c.ma)}</span></button>`).join('')}</div>`
      : `<p class="hoi">Hộp nào thuộc nhóm <b style="color:${q.nhom.hex}">${gon(q.nhom.name)}</b>?</p>
        <div class="do-hop">${q.chon.map((c) => `<button data-m="${TR(c.ma)}"><i>${anh(c.thuoc)}</i><b>${TR(c.thuoc.ten)}</b></button>`).join('')}</div>`}
      <div class="do-kq" id="doKq"></div>`, { dong: () => xong(kq) });
    h.querySelectorAll('[data-m]').forEach((b) => b.onclick = () => {
      if (kq !== null) return; kq = b.dataset.m === q.dung;
      h.querySelectorAll('[data-m]').forEach((x) => x.classList.add(x.dataset.m === q.dung ? 'dung' : x === b ? 'sai' : 'mo'));
      if (kq) nhoDung(q.thuoc, 3); else { nhoSai(q.thuoc); const n = q.chon.find((c) => c.ma === b.dataset.m); if (n && n.thuoc) nhoSai(n.thuoc); }
      const chon = q.chon.find((c) => c.ma === b.dataset.m);
      $('doKq').innerHTML = `<p>${kq ? 'Đúng.' : 'Chưa đúng.'} <b>${TR(q.thuoc.ten)}</b> thuộc nhóm ${gon(q.thuoc.nhom)}.${!kq && chon.thuoc ? ` ${TR(chon.thuoc.ten)} thuộc nhóm ${gon(chon.thuoc.nhom)}.` : ''}</p><button class="to" id="doTiep">Chơi tiếp</button>`;
      $('doTiep').onclick = dongHop; $('doTiep').focus();
    });
  });
}

/* ---------- sổ tay ---------- */
export function moSoTay(kho, dauTien, dong) {
  const nham = kho.flatMap((g) => g.drugs).filter((d) => soTay.nham[d.id]).sort((a, b) => soTay.nham[b.id] - soTay.nham[a.id]);
  const [a, n] = demThuoc(kho);
  const h = moHop(`<div class="st-dau"><h2>Sổ tay thuốc</h2><p>Đã thuộc <b>${a}</b>/${n}</p><i class="thanh"><u style="width:${a / n * 100}%"></u></i></div>
    <div class="st"><div class="st-nhom">${nham.length ? `<button data-g="nham"><em>${ic('do', 20)}</em><span>Hay nhầm</span><small>${nham.length}</small></button>` : ''}
      ${kho.map((g) => `<button data-g="${TR(g.name)}">${groupIcon(g.name, g.hex, 22)}<span>${g.gon || g.name}</span><small>${g.drugs.filter((d) => daThuoc(d)).length}/${g.drugs.length}</small></button>`).join('')}</div>
      <div class="st-ke"><p class="st-ta" id="stTa"></p><div class="st-hop" id="stHop"></div></div></div>`, { rong: true, dong });
  const ve = (k) => {
    h.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', b.dataset.g === k));
    const g = kho.find((x) => x.name === k), ds = k === 'nham' ? nham : g.drugs;
    $('stTa').textContent = k === 'nham' ? 'Những thuốc bạn từng xếp sai nhóm.' : g.desc;
    $('stHop').innerHTML = ds.map((d) => `<div class="${daThuoc(d) ? 'thuoc' : ''}" title="${TR(d.hoatChat)}"><i>${anh(d)}</i><b>${TR(d.ten)}</b><small>${TR(d.bd || '')}</small>
      <u style="--m:${mauNhom(d.nhom)}"><s style="width:${(soTay.nho[d.id] || 0) / THUOC_BAI * 100}%"></s></u>${k === 'nham' ? `<small class="n">${gon(d.nhom)}</small>` : ''}</div>`).join('');
    $('stHop').parentElement.scrollTop = 0;
  };
  h.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => ve(b.dataset.g));
  ve(nham.length ? 'nham' : (kho.find((g) => g.name === dauTien) || kho[0]).name);
}

/* ---------- bản đồ màn ---------- */
export const MAN_KHOA = 10;                                          // qua màn này là có chìa khoá cửa nhà thuốc
export function moBanDo({ max, sao, dangChoi, nhan, vao, mo, dong }) {
  const n = Math.max(20, Math.ceil(max / 10) * 10); let s = '';
  for (let l = 1; l <= n; l++) { const o = l <= max;
    s += `<button data-l="${l}" class="${o ? '' : 'kin'} ${l === dangChoi ? 'day' : ''} ${nhan(l) ? 'thach' : ''}"><b>${o ? l : ic('khoa', 18)}</b><small>${o ? (sao ? '<i>' + '★'.repeat(sao[l] || 0) + '</i>' + '★'.repeat(3 - (sao[l] || 0)) : l < max ? 'đã qua' : 'mới') : 'Màn ' + l}</small>${nhan(l) ? `<em>${nhan(l)}</em>` : ''}${l === MAN_KHOA ? `<u title="Qua màn này nhận chìa khoá nhà thuốc">${ic('chia', 16)}</u>` : ''}</button>`; }
  const h = moHop(`<h2>Bản đồ màn</h2><p class="phu">Qua màn ${MAN_KHOA} nhận chìa khoá nhà thuốc. Màn còn khoá mở được bằng mật khẩu của giảng viên.</p>${dong ? '' : `<div class="bd-nut"><button data-t="btnBook">${ic('so')}Sổ tay</button><button data-t="btnSound">${$('btnSound').innerHTML}Âm thanh</button>${$('sgf-fab') ? `<button data-t="sgf-fab">${ic('thu')}Góp ý</button>` : ''}</div>`}<div class="bd">${s}</div>`, { rong: true, dong });
  h.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {                 // điện thoại: ba nút này không nằm trên màn chơi
    if (b.dataset.t !== 'btnSound') dongHop(); $(b.dataset.t).click(); if (b.dataset.t === 'btnSound') b.innerHTML = $('btnSound').innerHTML + 'Âm thanh'; });
  h.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { const l = +b.dataset.l; if (l > max) return hoiMatKhau(l, mo, dong); khiDong = null; dongHop(); vao(l); });
}
/** Mật khẩu do máy chủ kiểm nên không nằm trong mã trang. */
function hoiMatKhau(l, mo, dong) {
  const h = moHop(`<h2>Mở màn ${l}</h2><p class="phu">Nhập mật khẩu của giảng viên.</p><form class="mk"><input type="password" inputmode="numeric" autocomplete="off" aria-label="Mật khẩu"><button class="to">Mở màn</button><p class="loi" role="alert"></p></form>`, { dong });
  const f = h.querySelector('form'), i = h.querySelector('input'), e = h.querySelector('.loi'); i.focus();
  f.onsubmit = async (ev) => {
    ev.preventDefault(); e.textContent = '';
    try {
      const r = await fetch('/api/gpp/unlock-level', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ level: l, password: i.value }) });
      if (!r.ok) { e.textContent = (await r.json().catch(() => ({}))).error || 'Mật khẩu không đúng.'; i.select(); return; }
      khiDong = null; dongHop(); mo(l);
    } catch { e.textContent = 'Không kết nối được máy chủ để kiểm tra mật khẩu.'; }
  };
}

/** Cửa sổ kết màn, dùng chung hai trò chơi. */
export function ketMan({ thang, level, sao, diem, dong1, nham, moi, coChia, tiep, banDo, khac }) {
  const xem = [...new Map(nham.map((d) => [d.id, d])).values()].slice(0, 6), moiThat = moi.filter((d) => !nham.some((x) => x.id === d.id)), dsMoi = moiThat.slice(0, 6);
  const h = moHop(`<div class="kq-sao">${[0, 1, 2].map((i) => `<i class="${i < sao ? 'on' : ''}" style="animation-delay:${i * .13}s">${ic('sao', 46)}</i>`).join('')}</div>
    <h2>${thang ? 'Xong màn ' + level : 'Hết lượt'}</h2><p class="phu">${dong1} Điểm <b>${so(diem)}</b>.</p>
    ${coChia ? `<div class="chia">${ic('chia', 30)}<p><b>Bạn đã có chìa khoá nhà thuốc.</b> Về cửa nhà thuốc và bấm vào cánh cửa để vào trong.</p><a class="to" href="/nhathuocthuchanh">Tới cửa nhà thuốc</a></div>` : ''}
    ${xem.length ? `<h3>Xem lại</h3><div class="kq-ds">${xem.map((d) => dongThuoc(d, `<em>${gon(d.nhom)}</em>`)).join('')}</div>` : ''}
    ${dsMoi.length ? `<h3>Vừa thuộc thêm ${moiThat.length} thuốc</h3><div class="kq-ds">${dsMoi.map((d) => dongThuoc(d, `<em>${gon(d.nhom)}</em>`)).join('')}</div>` : ''}
    <div class="kq-nut"><button class="to" id="kqTiep">${thang ? 'Màn tiếp theo' : 'Chơi lại màn này'}</button><button id="kqBd">Bản đồ</button><a href="${khac.href}">${khac.ten}</a><a href="/nhathuocthuchanh">Về nhà thuốc</a></div>`, { khoa: true });
  $('kqTiep').onclick = () => { $('mask').dataset.khoa = ''; dongHop(); tiep(); };
  $('kqBd').onclick = () => { banDo(); };
  h.scrollTop = 0;
}
