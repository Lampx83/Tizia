import * as G from '/js/gpp/crush.js?v=gpp1229f';
import { ruotVien, vienNho, mauVien } from '/js/gpp/vien.js?v=gpp1229f';
import { sfx, unlock, setMuted, isMuted } from '/js/gpp/sfx.js?v=gpp0728b';
import * as T from '/js/gpp/tro-choi.js?v=gpp1229f';
const { $, cho, ic, gon } = T;

/* Pharma Crush: ghép ba viên cùng nhóm, như Candy Crush. Màn chơi chỉ có mục tiêu, số lượt, bàn thuốc và nút Gợi ý.
   Màu và hình bớt dần theo màn (xem levelConfig), nên người chơi chuyển từ nhìn màu sang nhớ tên thuốc. */
const SAVE = 'pharma_crush_progress_v1';
let kho = [], level = 1, board = null, cfg = null, by = {}, moves = 0, sel = null, busy = true, goiY = 3, daDo = false, W = 70, H = 70, nham = [], moi = [];
const prog = (() => { try { const p = JSON.parse(localStorage.getItem(SAVE) || '{}'); return { max: p.max || 1, stars: p.stars || {} }; } catch { return { max: 1, stars: {} }; } })();
const luu = () => { try { localStorage.setItem(SAVE, JSON.stringify(prog)); } catch { /* vẫn chơi được */ } };
const els = new Map();                                               // mã viên -> phần tử, giữ nguyên suốt đời viên để rơi và đổi chỗ mượt
const o = (r, c) => { const x = board[r] && board[r][c]; return x ? els.get(x.id) : null; };
const laTrang = (d) => cfg.trang.has(d.id || d.ten);

/* ---------- vẽ ---------- */
function doCo() {
  const g = $('giua'), w = g.clientWidth - 12, h = g.clientHeight - 12; if (w < 100 || h < 100) return false;
  W = Math.floor(Math.min(w / G.COLS, 104)); H = Math.floor(Math.min(h / G.ROWS, W * 1.18)); W = Math.min(W, Math.floor(H * 1.25));
  const b = $('board'); b.style.width = W * G.COLS + 'px'; b.style.height = H * G.ROWS + 'px'; return true;
}
const dau = (c) => [c.sp || '', W, H, c.drug.id || c.drug.ten].join('|');
function veO(el, c) {
  el.innerHTML = ruotVien(c, W, H); el.className = 'vien' + (laTrang(c.drug) ? ' trang' : '') + (c.sp ? ' no' : ''); el.dataset.k = dau(c);
  el.style.width = W + 'px'; el.style.height = H + 'px';
}
function ve() {
  const b = $('board'), con = new Set();
  for (let r = 0; r < G.ROWS; r++) for (let c = 0; c < G.COLS; c++) {
    const x = board[r][c]; if (!x) continue; con.add(x.id);
    let el = els.get(x.id); const t = `translate(${c * W}px,${r * H}px)`;
    if (!el) { el = document.createElement('div'); veO(el, x); el.classList.add('roi'); el.style.transform = t; b.appendChild(el); els.set(x.id, el); setTimeout(() => el.classList.remove('roi'), 420); }
    else { if (el.dataset.k !== dau(x)) veO(el, x); el.style.transform = t; }
    el.dataset.r = r; el.dataset.c = c;
  }
  for (const [id, el] of [...els]) if (!con.has(id)) { el.remove(); els.delete(id); }
  danhDau();
}
function danhDau() { els.forEach((e) => e.classList.toggle('chon', !!sel && +e.dataset.r === sel.r && +e.dataset.c === sel.c)); }
function hud() {
  $('lvl').textContent = level; $('time').textContent = moves; $('nuoc').classList.toggle('gap', moves <= 4);
  $('goalList').innerHTML = cfg.goals.map((g) => { const n = G.conLai(g, by); return `<div class="dich" data-g="${g.group}">${vienNho(g.group, 38)}${cfg.goals.length > 1 ? '' : `<span>${gon(g.group)}</span>`}<b>${n || ic('v', 24)}</b></div>`; }).join('');
  $('nHint').textContent = goiY; $('tHint').disabled = !goiY;
}
/** Dòng kiến thức: hộp thuốc thật, tên thuốc, nhóm. Mỗi lúc một thuốc. */
function hien(d, nhom, sai) {
  $('vua').innerHTML = `<div class="hien${sai ? ' sai' : ''}"><i>${T.anh(d)}</i><p><b>${d.ten}</b>${nhom ? `<em style="${mauVien(nhom)}">${gon(nhom)}</em>` : ''}</p></div>`;
}
const loi = (t) => { $('vua').innerHTML = `<p class="loi-nhac">${t}</p>`; };
/** Cho viên trắng lộ màu một lúc. */
function lo(ds, ms) { ds.forEach((e) => { if (e) { e.classList.add('lo'); setTimeout(() => e.classList.remove('lo'), ms); } }); }

/* ---------- hiệu ứng ---------- */
function khen(t) { const e = document.createElement('div'); e.className = 'khen'; e.textContent = t; $('board').appendChild(e); setTimeout(() => e.remove(), 1000); }
async function doiCho(a, b, tra) {
  const x = o(a.r, a.c), y = o(b.r, b.c); if (!x || !y) return;
  const t = (e, p) => { e.style.transform = `translate(${p.c * W}px,${p.r * H}px)`; };
  x.classList.add('di'); t(x, b); t(y, a); await cho(200);
  if (tra) { t(x, a); t(y, b); await cho(200); }
  x.classList.remove('di');
}
let hen = null;
function nhay(ms) { const h = G.findHint(board); if (!h) return false; [[h.r1, h.c1], [h.r2, h.c2]].forEach(([r, c]) => { const e = o(r, c); if (e) { e.classList.add('goiy'); setTimeout(() => e.classList.remove('goiy'), ms); } }); return true; }
/** Ngồi nghĩ lâu thì hai viên nên đổi chỗ tự nhún. */
function henGoiY() { clearTimeout(hen); hen = setTimeout(() => { if (!busy && !T.dangMo()) nhay(2000); henGoiY(); }, level <= 3 ? 6000 : 12000); }

/* ---------- vòng chơi ---------- */
function vaoMan(l) {
  level = l; G.setGrid(5, 5); cfg = G.levelConfig(l, kho, (d) => T.trongSo(d), (d) => (T.soTay.nho[d.id] || 0) - 2 * (T.soTay.nham[d.id] || 0)); board = G.newBoard(cfg.pool);
  cfg.pool.forEach((g) => g.drugs.forEach((d) => { if (d.anh) new Image().src = d.anh; }));
  by = {}; moves = cfg.moves; sel = null; busy = false; goiY = 3; daDo = false; nham = []; moi = []; els.forEach((e) => e.remove()); els.clear();
  loi(l <= 3 ? 'Ghép ba viên <b>cùng màu</b>. Cùng màu là cùng nhóm thuốc.' : cfg.trang.size && l <= 6 ? 'Viên trắng đã mất màu. Nhớ xem thuốc đó <b>thuộc nhóm nào</b>.' : `Gom thuốc nhóm <b>${cfg.goals.map((g) => gon(g.group)).join('</b> và <b>')}</b>`);
  hud(); doCo(); ve(); henGoiY();
}
/** Lấy một loạt viên khỏi bàn: viên trắng lộ màu, viên đúng mục tiêu bay lên ô mục tiêu, hộp thuốc thật hiện ở dòng kiến thức. */
async function lay(clear, chuoi) {
  const vien = [...clear].map((k) => k.split(',').map(Number)).filter(([r, c]) => board[r][c]).map(([r, c]) => ({ x: board[r][c], e: o(r, c) }));
  const trang = vien.filter((v) => laTrang(v.x.drug)), no = vien.some((v) => v.x.sp), noiBat = (trang[0] || vien[0]).x.drug;
  no ? sfx.boom() : sfx.match(chuoi); hien(noiBat, noiBat.nhom);
  if (trang.length) { lo(trang.map((v) => v.e), 900); await cho(330); }
  let bay = 0;
  for (const { x, e } of vien) {
    const g = cfg.goals.find((q) => q.group === x.group && G.conLai(q, by)), den = g && $('goalList').querySelector(`[data-g="${CSS.escape(g.group)}"] .vt`);
    if (e && den && bay < 6) T.bay(e.querySelector('.vt'), den, vienNho(x.group, 44), null, 420 + bay++ * 40);
    if (e) e.classList.add(x.sp ? 'bung' : 'mat');
    if (laTrang(x.drug)) { if (T.nhoDung(x.drug, 2)) moi.push(x.drug); } else if ((T.soTay.nho[x.drug.id] || 0) < 3) T.nhoDung(x.drug, 1);   // nhìn màu mà ghép thì chưa tính là đã thuộc
  }
  const kq = G.clearMatches(board, clear); for (const k in kq.byGroup) by[k] = (by[k] || 0) + kq.byGroup[k];
  hud();
}
async function chay(choDoi) {
  busy = true; let chuoi = 0;
  try {
    for (;;) {
      const p = G.planMatches(board, chuoi === 0 ? choDoi : null); if (!p) break; chuoi++;
      if (chuoi >= 2) khen(G.praiseFor(chuoi));
      await lay(p.clear, chuoi); await cho(200);
      G.placeSpecials(board, p.creates); if (p.creates.length) sfx.special();
      const cuoi = chuoi >= G.MAX_CHAIN; G.applyGravity(board, cfg.pool, cuoi); if (cuoi) G.settleNoMatch(board, cfg.pool);
      ve(); sfx.drop(); await cho(320); if (cuoi) break;
    }
    if (!G.hasValidMove(board)) { G.shuffleBoard(board, cfg.pool); ve(); khen('Xáo lại'); }
  } catch (e) { console.error('[pharma-crush]', e); els.forEach((x) => x.remove()); els.clear(); ve(); } finally { busy = false; }
  if (G.goalsDone(cfg.goals, by)) return het(true);
  if (moves <= 0) hetNuoc();
}
/** Hết lượt: trả lời đúng một câu thì được đi tiếp, mỗi màn một lần. */
async function hetNuoc() {
  if (!daDo) { daDo = true; busy = true; const kq = await T.doNhanh(cfg.pool, '5 lượt', 'Hết lượt'); busy = false; if (kq) { moves += 5; sfx.special(); hud(); henGoiY(); return; } }
  het(false);
}
async function di(a, b) {
  if (busy) return; const x = board[a.r][a.c], y = board[b.r][b.c]; if (!x || !y) return; busy = true;
  const duoc = G.wouldMatch(board, a.r, a.c, b.r, b.c), tuong = duoc ? null : G.nghiNham(board, a, b);
  if (duoc) sfx.swap(); await doiCho(a, b, !duoc);
  if (!duoc) {                                                       // ghép sai không mất lượt, chỉ cho biết thuốc đó thuộc nhóm nào
    sfx.wrong(); lo([o(a.r, a.c), o(b.r, b.c)], 1300); busy = false; const d = tuong ? tuong.thuoc : x.drug;
    if (tuong) { nham.push(d); T.nhoSai(d); } hien(d, d.nhom, true); return;
  }
  moves = Math.max(0, moves - 1);
  board[a.r][a.c] = y; board[b.r][b.c] = x; ve(); hud();
  const no = [a, b].map((p) => G.triggerSpecial(board, p.r, p.c)).filter(Boolean);
  if (no.length) { await lay(new Set(no.flatMap((s) => [...s])), 1); await cho(260); G.applyGravity(board, cfg.pool); ve(); await cho(300); }
  await chay({ r: b.r, c: b.c }); henGoiY();
}
function het(thang) {
  busy = true; clearTimeout(hen); const s = thang ? G.saoCua(moves, cfg.moves) : 0;
  if (thang) { prog.max = Math.max(prog.max, level + 1); prog.stars[level] = Math.max(prog.stars[level] || 0, s); luu(); sfx.win(); T.phaoGiay(); } else sfx.lose();
  const mo = () => T.ketMan({ thang, level, sao: s, nham, moi, coChia: thang && level === T.MAN_KHOA, khac: { href: '/pharma-sort', ten: 'Chơi Pharma Sort' },
    dong1: thang ? (moves ? `Còn dư ${moves} lượt.` : 'Vừa đủ lượt.') : `Còn thiếu ${cfg.goals.filter((g) => G.conLai(g, by)).map((g) => G.conLai(g, by) + ' viên ' + gon(g.group)).join(', ')}.`,
    tiep: () => vaoMan(thang ? level + 1 : level), banDo: () => banDo(mo) });
  setTimeout(mo, thang ? 700 : 200);
}
const banDo = (dong) => T.moBanDo({ max: prog.max, sao: prog.stars, dangChoi: level, nhan: (l) => l % 7 === 0 ? 'Thử thách' : '', vao: vaoMan, mo: (l) => { prog.max = Math.max(prog.max, l); luu(); vaoMan(l); }, dong });

/* ---------- điều khiển: kéo, hoặc chạm hai viên cạnh nhau ---------- */
let tay = null;
$('board').addEventListener('pointerdown', (e) => {
  unlock(); const t = e.target.closest('.vien'); if (!t || busy) return;
  const r = +t.dataset.r, c = +t.dataset.c; if (!board[r][c]) return;
  if (sel && Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) { const a = sel; sel = null; danhDau(); di(a, { r, c }); return; }
  sel = sel && sel.r === r && sel.c === c ? null : { r, c }; danhDau(); sfx.tap(); tay = { r, c, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', (e) => {
  if (!tay || busy) return; const dx = e.clientX - tay.x, dy = e.clientY - tay.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(12, W * .22)) return;
  const a = tay, d = Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0], b = { r: a.r + d[0], c: a.c + d[1] };
  tay = null; sel = null; danhDau(); if (b.r >= 0 && b.c >= 0 && b.r < G.ROWS && b.c < G.COLS) di({ r: a.r, c: a.c }, b);
});
addEventListener('pointerup', () => {                                 // chạm một viên: xem hộp thật; viên trắng thì không nói nhóm
  if (tay && !busy) { const x = board[tay.r][tay.c]; if (x) hien(x.drug, laTrang(x.drug) ? '' : x.group); } tay = null;
}); addEventListener('pointercancel', () => { tay = null; });

/* Gợi ý: cả bàn lộ màu trong hai giây và chỉ một nước đi. */
$('tHint').onclick = () => { if (busy || !goiY || !nhay(2200)) return; goiY--; lo([...els.values()], 2200); hud(); henGoiY(); };
$('btnBook').onclick = () => T.moSoTay(kho, cfg.pool[0].name); $('btnMap').onclick = () => { if (!busy) banDo(); };
$('btnSound').onclick = () => { unlock(); setMuted(!isMuted()); $('btnSound').innerHTML = ic(isMuted() ? 'cam' : 'loa'); };

T.ganIcon(); T.noiCuaSo();
kho = await T.taiKho();
if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, cho(1200)]);
vaoMan(Math.max(1, prog.max));
new ResizeObserver(() => { if (board && doCo()) ve(); }).observe($('giua'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { T.quenCo(); els.forEach((e) => { e.dataset.k = ''; }); if (board && !busy) ve(); });
