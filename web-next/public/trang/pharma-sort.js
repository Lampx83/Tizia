import { sortLevelConfig, randomCard, cardOfGroup } from '/js/gpp/sort-data.js?v=gpp1229e';
import { groupIcon } from '/js/gpp/artwork.js?v=gpp1229e';
import { sfx, unlock, setMuted, isMuted } from '/js/gpp/sfx.js?v=gpp0728b';
import * as T from '/js/gpp/tro-choi.js?v=gpp1229e';
const { $, so, ic, gon } = T;

const SAVE = 'pharma_sort_progress_v1';
const CC = () => ({ hint: 3, shuffle: 2, quiz: 2 });
let kho = [], level = 1, cfg = null, score = 0, done = 0, moves = 0, chuoi = 0, busy = false, het = true, tools = CC(), nham = [], moi = [];
let max = (() => { try { return Math.max(1, JSON.parse(localStorage.getItem(SAVE) || '{}').max || 1); } catch { return 1; } })();
const luu = () => { try { const p = JSON.parse(localStorage.getItem(SAVE) || '{}'); p.max = Math.max(p.max || 1, max); localStorage.setItem(SAVE, JSON.stringify(p)); } catch { /* vẫn chơi được */ } };
let the = [], cot = 5, W = 110, H = 110;                             // hộp trên quầy
let goi = null, hang = [];                                           // tủ đang sáng: { i, con (ms), du }
let bang = [], ngung = 0, cuoiCung = 0;                              // hộp trên băng chuyền: { x: 0..1, card, el }
const tuI = (i) => $('lanes').children[i], hetCho = () => het || busy || T.dangMo() || document.hidden;

/* ---------- vẽ ---------- */
const saoDat = () => cfg.starAt.filter((v) => score >= v).length;
function hud() {
  $('lvl').textContent = level; $('score').textContent = so(score); $('time').textContent = moves; $('nuoc').classList.toggle('gap', moves <= 4);
  $('goalList').innerHTML = `<div class="mt">${ic('v', 24)}<p><span>Xếp đúng tủ</span><b>${done}/${cfg.target}</b></p><i class="thanh"><u style="width:${done / cfg.target * 100}%"></u></i></div>`;
  const s = saoDat(); $('stars').innerHTML = [0, 1, 2].map((i) => `<i class="${i < s ? 'on' : ''}">${ic('sao', 17)}</i>`).join('');
  for (const [k, id] of [['hint', 'Hint'], ['shuffle', 'Shuffle'], ['quiz', 'Quiz']]) { $('n' + id).textContent = tools[k]; $('b' + id).disabled = !tools[k]; }
}
const noi = (h) => { $('vua').innerHTML = h; };
function veTu() {
  $('lanes').innerHTML = cfg.lanes.map((g, i) => `<button class="tt" data-i="${i}" style="--m:${g.hex}"><span class="bien">${groupIcon(g.name, g.hex, 24)}<small>Chạm vào thuốc</small><b>${gon(g.name)}</b></span><span class="kinh"></span><em>0</em></button>`).join('');
}
function veHop(el, c, w, h) {
  el.innerHTML = `<div class="hopo">${T.ruotHop(c.drug, w, h, { hex: cfg.showColor ? c.hex : '#8aa0a8' })}</div>`; el.style.width = w + 'px'; el.style.height = h + 'px';
}
function doCo() {
  const q = $('quay'), w = q.clientWidth - 20, h = q.clientHeight - 20; if (w < 100 || h < 60) return false;
  if (cfg.kieu === 'bang') { W = Math.min(150, w < 520 ? w / 3.1 : Math.max(84, w / 5)) | 0; H = Math.min(172, h - 46, W * 1.25) | 0; return true; }
  cot = w > 760 ? Math.min(8, Math.round(w / 145)) : w > 520 ? 6 : w > 430 ? 5 : 4; const hg = Math.max(2, Math.min(4, Math.floor(h / (w > 520 ? 92 : 104))));
  W = Math.min(160, w / cot) | 0; H = Math.min(h / hg, W * 1.3) | 0; const n = cot * hg;
  while (the.length < n) the.push(theMoi()); the.length = n;
  $('grid').style.cssText = `width:${W * cot}px;--h:${H}px;grid-template-columns:repeat(${cot},${W}px)`; return true;
}
function theMoi() {
  const dem = (t) => the.reduce((k, c) => k + (c && c.drug.ten === t ? 1 : 0), 0); let c;
  for (let k = 0; k < 10; k++) { c = randomCard(cfg.lanes); if (dem(c.drug.ten) < 2) break; } return c;
}
function veQuay(moiHet) {
  $('grid').className = 'luoi'; $('grid').innerHTML = the.map((_, i) => `<div class="o" data-i="${i}"></div>`).join('');
  [...$('grid').children].forEach((e, i) => { veHop(e, the[i], W, H); if (moiHet) { e.classList.add('roi'); e.style.animationDelay = i * 14 + 'ms'; } });
}
function doiThe(i, c) { the[i] = null; the[i] = c || theMoi(); const e = $('grid').children[i]; e.className = 'o roi'; e.style.animationDelay = ''; veHop(e, the[i], W, H); }

/* ---------- màn "một tủ sáng đèn" ---------- */
function goiTiep() {
  if (het) return; if (!hang.length) hang = cfg.lanes.map((_, i) => i).sort(() => Math.random() - .5);
  if (goi && hang[0] === goi.i && hang.length > 1) hang.push(hang.shift());
  goi = { i: hang.shift(), con: cfg.spotMs, tong: cfg.spotMs, du: 0 }; duThe();
  [...$('lanes').children].forEach((e, i) => { e.classList.toggle('sang', i === goi.i); e.classList.toggle('toi', i !== goi.i); }); veGoi();
}
function veGoi() {
  const g = cfg.lanes[goi.i];
  $('goi').style.setProperty('--m', g.hex);
  $('goi').innerHTML = `${groupIcon(g.name, g.hex, 30)}<p>Chạm vào thuốc nhóm <b>${gon(g.name)}</b></p><span class="cham">${Array.from({ length: cfg.needPerCall }, (_, i) => `<i class="${i < goi.du ? 'on' : ''}"></i>`).join('')}</span><i class="gio"><u id="gio"></u></i>`;
}
/** Trên quầy luôn có đủ thuốc của nhóm đang gọi, không để người chơi thua vì xui. */
function duThe() {
  const g = cfg.lanes[goi.i]; let thieu = cfg.needPerCall - goi.du - the.filter((c) => c && c.group === g.name).length;
  const cho = the.map((c, i) => i).filter((i) => the[i] && the[i].group !== g.name).sort(() => Math.random() - .5);
  while (thieu-- > 0 && cho.length) doiThe(cho.pop(), cardOfGroup(g));
}
function hetGio(du) {
  const g = cfg.lanes[goi.i];
  if (du) { score += cfg.callBonus; sfx.special(); chuBay('+' + cfg.callBonus, tuI(goi.i)); }
  else { chuoi = 0; sfx.tick(); const co = the.filter((c) => c && c.group === g.name).slice(0, 3); noi(`<h2>Hết giờ</h2><div class="ds">${co.map((c) => T.dongThuoc(c.drug, `<em>${gon(g.name)}</em>`)).join('')}</div>`); co.forEach((c) => nham.push(c.drug)); }
  hud(); goiTiep();
}

/* ---------- màn băng chuyền ---------- */
const CACH = () => W * 1.18;                                          // khoảng cách hai hộp trên băng (px)
function themBang(x) {
  const dem = (t) => bang.some((b) => b.card.drug.ten === t); let c; for (let k = 0; k < 10; k++) { c = randomCard(cfg.lanes); if (!dem(c.drug.ten)) break; }
  const el = document.createElement('div'); el.className = 'o tren-bang'; veHop(el, c, W, H); $('grid').appendChild(el); bang.push({ x: x == null ? -W / $('quay').clientWidth : x, card: c, el });
}
function dauBang() { return bang.find((b) => !b.di); }
function veDau() {
  const b = dauBang(); bang.forEach((x) => x.el.classList.toggle('dau-bang', x === b)); if (!b) return;
  if (cuoiCung === b) return; cuoiCung = b;
  $('goi').style.setProperty('--m', '#f4b63f'); $('goi').innerHTML = `<p><b>${b.card.drug.ten}</b>${b.card.drug.bd && b.card.drug.bd !== b.card.drug.ten ? ` (${b.card.drug.bd})` : ''} vào tủ nào?</p>`;
}
function chayBang(dt) {
  const w = $('quay').clientWidth, dau = dauBang(), v = CACH() / (cfg.nhipMs * (w < 520 ? 1.35 : 1)) * dt / w * (dau && dau.x < .4 ? 6 : 1);   // xếp nhanh thì hộp sau được đẩy tới ngay
  if (ngung > 0) { ngung -= dt; $('grid').classList.toggle('dung', ngung > 0); }
  else for (const b of bang) if (!b.di) b.x += v;
  const cuoi = bang[bang.length - 1]; if (!cuoi || cuoi.x * w > CACH() - W) themBang();
  const d = dauBang();
  if (d && d.x * w > w - W * .55) {                                  // rơi khỏi băng: mất một lượt, thuốc này sẽ gặp lại
    d.di = 1; bang.splice(bang.indexOf(d), 1); d.el.classList.add('roi-bang'); setTimeout(() => d.el.remove(), 420);
    moves = Math.max(0, moves - 1); chuoi = 0; nham.push(d.card.drug); T.nhoSai(d.card.drug); sfx.wrong();
    noi(`<h2 class="sai">Rơi khỏi băng</h2><div class="ds">${T.dongThuoc(d.card.drug, `<em>${gon(d.card.group)}</em>`)}</div>`); hud(); ktra();
  }
  datBang();
}
function datBang() { const w = $('quay').clientWidth; bang.forEach((b) => { if (!b.di) b.el.style.transform = `translateX(${b.x * w}px)`; }); veDau(); }

/* ---------- đồng hồ chung ---------- */
let truoc = 0;
function nhip(t) {
  requestAnimationFrame(nhip); const dt = Math.min(60, t - truoc); truoc = t; if (!cfg || hetCho()) return;
  if (cfg.kieu === 'bang') return chayBang(dt);
  if (!goi) return; goi.con -= dt; const f = Math.max(0, goi.con / goi.tong), u = $('gio'); if (u) { u.style.width = f * 100 + '%'; u.parentElement.classList.toggle('gap', f < .3); }
  if (goi.con <= 0) hetGio(false);
}

/* ---------- xếp một hộp vào tủ ---------- */
function chuBay(t, el) { const b = el.getBoundingClientRect(), e = document.createElement('div'); e.className = 'chu-bay man-hinh'; e.textContent = t; e.style.left = b.left + b.width / 2 + 'px'; e.style.top = b.top + b.height * .55 + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 1000); }
function xep(card, el, i, nhanh, xong) {
  const g = cfg.lanes[i], tu = tuI(i), d = card.drug; moves = Math.max(0, moves - 1);
  if (card.group === g.name) {
    chuoi++; done++; if (goi) goi.du++;
    const duoc = 100 * Math.min(chuoi, 5) + (goi ? 50 * (goi.du - 1) : 0) + Math.round(80 * nhanh); score += duoc;
    if (T.nhoDung(d, 2)) moi.push(d);
    sfx.match(Math.min(chuoi, 4)); chuBay('+' + duoc, tu);
    const a = el.querySelector('.anh'), h = a.innerHTML; el.classList.add('mat');
    const den = tu.querySelector('.kinh'); T.bay(a, den.offsetWidth ? den : tu, h, () => { const k = tu.querySelector('.kinh'); k.insertAdjacentHTML('beforeend', `<i>${h}</i>`); while (k.children.length > 4) k.firstElementChild.remove(); const e = tu.querySelector('em'); e.textContent = +e.textContent + 1; tu.classList.add('nhan-hop'); setTimeout(() => tu.classList.remove('nhan-hop'), 280); }, 420);
    noi(`<h2 style="color:${g.hex}">${gon(g.name)}</h2><div class="ds">${T.dongThuoc(d)}</div><p>${g.desc}</p>`); xong(true);
  } else {
    chuoi = 0; nham.push(d); T.nhoSai(d); sfx.wrong(); el.classList.add('lac'); tu.classList.add('sai'); setTimeout(() => { el.classList.remove('lac'); tu.classList.remove('sai'); }, 450);
    noi(`<h2 class="sai">Chưa đúng tủ</h2><div class="ds">${T.dongThuoc(d, `<em>${gon(card.group)}</em>`)}</div><p>Không thuộc nhóm ${gon(g.name)}.</p>`); xong(false);
  }
  hud(); ktra();
}
function xepQuay(i) { if (hetCho() || !goi || !the[i] || $('grid').children[i].classList.contains('mat')) return;
  xep(the[i], $('grid').children[i], goi.i, Math.max(0, goi.con / goi.tong), (dung) => { if (!dung) return; const m = goi, c = the[i]; setTimeout(() => { if (!het && the[i] === c) { doiThe(i); if (goi === m) duThe(); } }, 260); if (goi.du >= cfg.needPerCall && done < cfg.target) setTimeout(() => { if (goi === m && !het) hetGio(true); }, 320); }); }
function xepBang(i) { const b = dauBang(); if (hetCho() || !b || b.x < 0) return;
  xep(b.card, b.el, i, Math.max(0, 1 - b.x), (dung) => { if (!dung) return; b.di = 1; bang.splice(bang.indexOf(b), 1); setTimeout(() => b.el.remove(), 300); }); }
async function ktra() {
  if (het) return; if (done >= cfg.target) return ket(true); if (moves > 0) return;
  if (tools.quiz > 0) { tools.quiz--; busy = true; const kq = await T.doNhanh(cfg.lanes, '5 lượt', 'Hết lượt: trả lời để chơi tiếp'); busy = false; if (kq) { moves += 5; sfx.special(); hud(); return; } }
  ket(false);
}
function ket(thang) {
  if (het) return; het = true; goi = null; const s = thang ? Math.max(1, saoDat()) : 0;
  if (thang) { max = Math.max(max, level + 1); luu(); sfx.win(); T.phaoGiay(); } else sfx.lose();
  const mo = () => T.ketMan({ thang, level, sao: s, diem: score, nham, moi, coChia: thang && level === T.MAN_KHOA, khac: { href: '/pharma-crush', ten: 'Chơi Pharma Crush' },
    dong1: `Xếp đúng ${done}/${cfg.target} hộp.`, tiep: () => vaoMan(thang ? level + 1 : level), banDo: () => banDo(mo) });
  setTimeout(mo, thang ? 700 : 250);
}
function vaoMan(l) {
  level = l; cfg = sortLevelConfig(l, kho, (d) => T.trongSo(d)); score = done = chuoi = 0; moves = cfg.moves; nham = []; moi = []; tools = CC(); busy = false; goi = null; hang = []; the = []; bang = []; ngung = 0; cuoiCung = 0;
  cfg.lanes.forEach((g) => g.drugs.forEach((d) => { if (d.anh) new Image().src = d.anh; }));
  $('tc').classList.toggle('co-bang', cfg.kieu === 'bang'); $('grid').innerHTML = ''; $('grid').style.cssText = ''; veTu();
  $('bShuffle').querySelector('span').textContent = cfg.kieu === 'bang' ? 'Dừng băng' : 'Đổi hộp'; hud(); het = false;
  if (cfg.kieu === 'bang') { $('grid').className = 'bang'; doCo(); { const w = $('quay').clientWidth, k = CACH() / w; for (let x = .5; x > -k; x -= k) themBang(x); datBang(); } noi(`<h2>Băng chuyền</h2><p>Hộp có viền vàng là hộp cần xếp. <b>Chạm vào tủ</b> đúng nhóm trước khi hộp rơi khỏi băng.</p>`); }
  else { doCo(); veQuay(true); goiTiep(); noi(`<h2>Màn ${l}</h2><p>Chạm vào những hộp thuộc nhóm của tủ đang <b>sáng đèn</b>.</p>`); }
}
const banDo = (dong) => T.moBanDo({ max, sao: null, dangChoi: level, nhan: (l) => l % 3 === 0 ? 'Băng chuyền' : '', vao: vaoMan, mo: (l) => { max = Math.max(max, l); luu(); vaoMan(l); }, dong });

/* ---------- điều khiển: chạm, hoặc kéo hộp thả vào tủ ---------- */
let tay = null;
$('grid').addEventListener('pointerdown', (e) => {
  unlock(); const t = e.target.closest('.o'); if (!t || hetCho() || t.classList.contains('mat')) return;
  if (cfg.kieu === 'bang' && !t.classList.contains('dau-bang')) return; tay = { t, x: e.clientX, y: e.clientY, ma: null }; sfx.tap();
});
const tuTai = (x, y) => { for (const e of document.elementsFromPoint(x, y)) { const l = e.closest && e.closest('.tt'); if (l) return +l.dataset.i; } return -1; };
addEventListener('pointermove', (e) => {
  if (!tay) return; if (!tay.ma) { if (Math.hypot(e.clientX - tay.x, e.clientY - tay.y) < 12) return; const b = tay.t.getBoundingClientRect(); tay.ma = document.createElement('div'); tay.ma.className = 'bay keo'; tay.ma.innerHTML = tay.t.querySelector('.anh').innerHTML; tay.ma.style.cssText = `width:${b.width}px;height:${b.height * .7}px`; document.body.appendChild(tay.ma); tay.t.classList.add('dang-keo'); }
  tay.ma.style.left = e.clientX - tay.ma.offsetWidth / 2 + 'px'; tay.ma.style.top = e.clientY - tay.ma.offsetHeight / 2 + 'px';
  const i = tuTai(e.clientX, e.clientY); [...$('lanes').children].forEach((l, k) => l.classList.toggle('tren', k === i));
});
function tha(e, huy) {
  if (!tay) return; const { t, ma } = tay; tay = null; if (ma) ma.remove(); t.classList.remove('dang-keo'); [...$('lanes').children].forEach((l) => l.classList.remove('tren')); if (huy) return;
  const bangMan = cfg.kieu === 'bang';
  if (!ma) { if (!bangMan) xepQuay(+t.dataset.i); return; }
  const i = tuTai(e.clientX, e.clientY); if (i < 0) return;
  if (bangMan) return xepBang(i); if (goi && i === goi.i) xepQuay(+t.dataset.i); else noi('<h2>Tủ chưa sáng đèn</h2><p>Chỉ tủ đang sáng mới nhận thuốc.</p>');
}
addEventListener('pointerup', (e) => tha(e)); addEventListener('pointercancel', (e) => tha(e, true));
$('lanes').addEventListener('click', (e) => { unlock(); const l = e.target.closest('.tt'); if (l && cfg.kieu === 'bang') xepBang(+l.dataset.i); });
addEventListener('keydown', (e) => { const i = +e.key - 1; if (i >= 0 && i < 5 && cfg && cfg.kieu === 'bang' && !T.dangMo()) xepBang(i); });

$('bHint').onclick = () => {
  if (hetCho() || !tools.hint) return; let e;
  if (cfg.kieu === 'bang') { const b = dauBang(); if (!b) return; e = tuI(cfg.lanes.findIndex((g) => g.name === b.card.group)); }
  else e = $('grid').children[the.findIndex((c, i) => c && c.group === cfg.lanes[goi.i].name && !$('grid').children[i].classList.contains('mat'))];
  if (!e) return; tools.hint--; hud(); e.classList.add('goiy'); setTimeout(() => e.classList.remove('goiy'), 2400);
};
$('bShuffle').onclick = () => { if (hetCho() || !tools.shuffle) return; tools.shuffle--; hud(); sfx.drop(); if (cfg.kieu === 'bang') { ngung = 6000; return; } the = the.map(() => null); the = the.map(() => theMoi()); veQuay(true); duThe(); };
$('bQuiz').onclick = async () => { if (hetCho() || !tools.quiz) return; tools.quiz--; busy = true; const kq = await T.doNhanh(cfg.lanes, '5 lượt'); busy = false; if (kq) { moves += 5; sfx.special(); } hud(); };
$('btnBook').onclick = () => T.moSoTay(kho, goi ? cfg.lanes[goi.i].name : cfg.lanes[0].name); $('btnMap').onclick = () => { if (!het) banDo(); };
$('btnSound').onclick = () => { unlock(); setMuted(!isMuted()); $('btnSound').innerHTML = ic(isMuted() ? 'cam' : 'loa'); };

T.ganIcon(); T.noiCuaSo();
kho = await T.taiKho();
if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, T.cho(1200)]);
vaoMan(max); requestAnimationFrame(nhip);
let tCo; new ResizeObserver(() => { clearTimeout(tCo); tCo = setTimeout(() => { if (!cfg || het) return; const a = W + '|' + H + '|' + the.length; if (!doCo() || a === W + '|' + H + '|' + the.length) return; if (cfg.kieu === 'bang') bang.forEach((b) => veHop(b.el, b.card, W, H)); else { veQuay(); if (goi) duThe(); } }, 120); }).observe($('quay'));
