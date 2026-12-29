import * as G from '/js/gpp/crush.js?v=gpp1229e';
import { groupIcon } from '/js/gpp/artwork.js?v=gpp1229e';
import { sfx, unlock, setMuted, isMuted } from '/js/gpp/sfx.js?v=gpp0728b';
import * as T from '/js/gpp/tro-choi.js?v=gpp1229e';
const { $, cho, so, ic, gon } = T;

const SAVE = 'pharma_crush_progress_v1';
const CC = () => ({ hint: 3, shuffle: 2, break: 2, quiz: 2 });
let kho = [], level = 1, board = null, cfg = null, score = 0, moves = 0, stat = null, sel = null, busy = false, boMode = false, tools = CC();
let W = 100, H = 100, nham = [], moi = [], denHet = false;
const prog = (() => { try { const p = JSON.parse(localStorage.getItem(SAVE) || '{}'); return { max: p.max || 1, stars: p.stars || {} }; } catch { return { max: 1, stars: {} }; } })();
const luu = () => { try { localStorage.setItem(SAVE, JSON.stringify(prog)); } catch { /* vẫn chơi được */ } };
const els = new Map();                                               // mã ô -> phần tử, giữ nguyên suốt đời hộp để rơi và đổi chỗ mượt
const o = (r, c) => { const x = board[r] && board[r][c]; return x ? els.get(x.id) : null; };

/* ---------- kích thước và vẽ ---------- */
function doCo() {
  const g = $('giua'), nho = innerWidth <= 720, w = g.clientWidth - (nho ? 12 : 24), h = g.clientHeight - (nho ? 14 : 30); if (w < 100 || h < 100) return false;
  W = Math.floor(Math.min(w / G.COLS, 150)); H = Math.floor(Math.min(h / G.ROWS, W * (nho ? 1.45 : 1.28)));
  const b = $('board'); b.style.width = W * G.COLS + 'px'; b.style.height = H * G.ROWS + 'px'; b.style.setProperty('--h', H + 'px');
  return true;
}
const dau = (c) => [c.sp || '', c.lock || 0, cfg.showColor ? 1 : 0, G.iconHidden(cfg, c) ? 1 : 0, W, H, c.drug.id || c.drug.ten].join('|');
function veO(el, c) {
  const mat = G.iconHidden(cfg, c), hex = cfg.showColor ? c.hex : '#8aa0a8';
  el.innerHTML = `<div class="hopo">${T.ruotHop(c.drug, W, H, { hex, to: mat, bieuTuong: mat ? '<span class="nhom sao1">' + ic('sao', 15) + '</span>' : '<span class="nhom">' + groupIcon(c.group, hex, Math.round(Math.min(26, W * .27))) + '</span>' })}
    ${c.sp ? `<span class="dac ${c.sp}">${{ row: '↔', col: '↕', bomb: '✚', rainbow: ic('sao', 22) }[c.sp]}</span>` : ''}${c.lock ? `<span class="khoa">${ic('khoa', 26)}</span>` : ''}</div>`;
  el.className = 'o' + (c.lock ? ' kin' : '') + (c.sp ? ' vat' : ''); el.dataset.k = dau(c);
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
/** Tủ nhỏ các nhóm của màn: vừa là chú giải biểu tượng, vừa là nơi hộp bay về. */
function veTu() {
  $('tu').innerHTML = `<h2>Tủ của màn này</h2>` + cfg.pool.map((g) => `<div class="tn" data-g="${g.name}" style="--m:${g.hex}">${groupIcon(g.name, g.hex, 30)}<p><b>${gon(g.name)}</b><small>${g.desc}</small></p><em>0</em></div>`).join('')
    + `<button class="thuoc-roi" id="thuocRoi"></button>`;
  $('thuocRoi').onclick = moSo; veThuoc();
}
function veThuoc() { const [a, n] = T.demThuoc(kho), e = $('thuocRoi'); if (e) e.innerHTML = `Đã thuộc <b>${a}</b>/${n} thuốc<i class="thanh"><u style="width:${a / n * 100}%"></u></i>`; }
const tuCua = (ten) => $('tu').querySelector(`[data-g="${CSS.escape(ten)}"]`);

/* ---------- thanh trên ---------- */
const saoDat = () => cfg.starAt.filter((v) => score >= v).length;
function mucTieu(g) {
  const cap = (n) => groupIcon(n, T.mauNhom(n), 26);
  return { group: [cap(g.group), gon(g.group)], twoGroup: [(g.groups || []).map(cap).join(''), (g.groups || []).map(gon).join(' hoặc ')], rx: ['<i class="don rx">Rx</i>', 'Thuốc kê đơn'], otc: ['<i class="don">OTC</i>', 'Thuốc không kê đơn'],
    special: [ic('sao', 24), 'Hộp đặc biệt<small> (ghép từ 4 hộp)</small>'], score: [ic('sao', 24), 'Điểm'], unlock: [ic('khoa', 24), 'Hộp đã mở khoá'] }[g.type];
}
function hud() {
  stat.score = score; $('lvl').textContent = level; $('score').textContent = so(score); $('time').textContent = moves; $('nuoc').classList.toggle('gap', moves <= 5);
  $('goalList').innerHTML = cfg.goals.map((g) => { const a = Math.min(G.goalProgress(g, stat), g.need), [i, t] = mucTieu(g);
    return `<div class="mt ${a >= g.need ? 'xong' : ''}" title="${G.goalLabel(g)}">${i}<p><span>${t}</span><b>${so(a)}/${so(g.need)}</b></p><i class="thanh"><u style="width:${a / g.need * 100}%"></u></i></div>`; }).join('');
  const s = saoDat(); $('stars').innerHTML = [0, 1, 2].map((i) => `<i class="${i < s ? 'on' : ''}">${ic('sao', 17)}</i>`).join('');
  for (const [k, id] of [['hint', 'Hint'], ['shuffle', 'Shuffle'], ['break', 'Break'], ['quiz', 'Quiz']]) { $('n' + id).textContent = tools[k]; $('t' + id).disabled = !tools[k]; }
  cfg.pool.forEach((g) => { const e = tuCua(g.name); if (e) e.querySelector('em').textContent = stat.byGroup[g.name] || 0; });
}
const noi = (h) => { $('vua').innerHTML = h; };
function moDau() {
  const g = cfg.goals[0];
  noi(`<h2>${cfg.boss ? 'Màn thử thách' : 'Màn ' + level}</h2><p class="chinh${cfg.goals.length < 2 ? ' mot' : ''}">${cfg.goals.map(G.goalLabel).join('. ')}.</p>` + (level <= 3
    ? `<p>Kéo một hộp sang ô bên cạnh để ba hộp <b>cùng nhóm tác dụng</b> đứng thẳng hàng. Tên thuốc khác nhau vẫn được.</p>`
    : cfg.locked ? '<p>Hộp có ổ khoá không kéo được. Ghép bộ ba chứa hộp đó để mở.</p>' : cfg.hideIcon ? `<p>${ic('sao', 15)} Hộp không còn biểu tượng nhóm: ghép trúng được thưởng gấp rưỡi.</p>` : '')
    + (g.type === 'special' || level === 2 || level === 4 || cfg.boss ? `<ul class="vp"><li><span class="dac row">↔</span>Bốn hộp thẳng hàng: quét cả hàng hoặc cột</li><li><span class="dac bomb">✚</span>Ghép chữ L, chữ T: quét ô xung quanh</li><li><span class="dac rainbow">${ic('sao', 16)}</span>Năm hộp: lấy hết thuốc cùng nhóm</li></ul>` : ''));
}
function noiDung(nhom, drugs) {
  const ds = [...new Map(drugs.filter((d) => d.nhom === nhom).map((d) => [d.id || d.ten, d])).values()].slice(0, 4), mau = T.mauNhom(nhom);
  const para = ds.some((d) => /paracetamol/i.test(d.hoatChat || d.ten)) ? '<p>Paracetamol hạ sốt, giảm đau nhưng gần như không chống viêm nên không phải NSAID thực thụ.</p>' : '';
  noi(`<h2 style="color:${mau}">${gon(nhom)}</h2><div class="ds">${ds.map((d) => T.dongThuoc(d)).join('')}</div>${para || `<p>${T.moTa(nhom)}</p>`}`);
}
function noiSai(n) {
  noi(`<h2 class="sai">Khác nhóm</h2><div class="ds">${T.dongThuoc(n.thuoc, `<em>${gon(n.nhom)}</em>`)}${n.cap.map((d) => T.dongThuoc(d, `<em>${gon(n.voi)}</em>`)).join('')}</div>`);
}

/* ---------- hiệu ứng ---------- */
function chuBay(t, r, c, to) {
  const e = document.createElement('div'); e.className = 'chu-bay' + (to ? ' to' : ''); e.innerHTML = t;
  e.style.left = (to ? W * G.COLS / 2 : (c + .5) * W) + 'px'; e.style.top = (to ? H * G.ROWS * .42 : r * H + H * .3) + 'px';
  $('board').appendChild(e); setTimeout(() => e.remove(), 1100);
}
function tia(r, c, doc) {
  const e = document.createElement('div'); e.className = 'tia' + (doc ? ' doc' : '');
  e.style.cssText = doc ? `left:${(c + .5) * W - 5}px;top:0;width:10px;height:100%` : `top:${(r + .5) * H - 5}px;left:0;height:10px;width:100%`;
  $('board').appendChild(e); setTimeout(() => e.remove(), 520);
}
async function doiCho(a, b, tra) {
  const x = o(a.r, a.c), y = o(b.r, b.c); if (!x || !y) return;
  const t = (e, p) => { e.style.transform = `translate(${p.c * W}px,${p.r * H}px)`; };
  x.classList.add('di'); y.classList.add('di'); t(x, b); t(y, a); await cho(210);
  if (tra) { t(x, a); t(y, b); x.classList.add('lac'); y.classList.add('lac'); await cho(250); x.classList.remove('lac'); y.classList.remove('lac'); }
  x.classList.remove('di'); y.classList.remove('di');
}
let tGoiY = null;
function nhay(ms) { const h = G.findHint(board); if (!h) return null; [[h.r1, h.c1], [h.r2, h.c2]].forEach(([r, c]) => { const e = o(r, c); if (e) { e.classList.add('goiy'); setTimeout(() => e.classList.remove('goiy'), ms); } }); return h; }
function henGoiY() { clearTimeout(tGoiY); if (!cfg.autoHintMs) return; tGoiY = setTimeout(() => { if (!busy && !T.dangMo()) nhay(2600); henGoiY(); }, cfg.autoHintMs); }

/* ---------- vòng chơi ---------- */
function vaoMan(l) {
  level = l; cfg = G.levelConfig(l, kho, (d) => T.trongSo(d)); G.setGrid(5, 5);
  board = G.newBoard(cfg.pool); if (cfg.locked) G.placeLocks(board, cfg.locked);
  cfg.pool.forEach((g) => g.drugs.forEach((d) => { if (d.anh) new Image().src = d.anh; }));
  stat = { byGroup: {}, rx: 0, otc: 0, specials: 0, score: 0, unlocked: 0 };
  score = 0; moves = cfg.moves; sel = null; busy = false; boMode = false; denHet = false; nham = []; moi = []; tools = CC();
  document.body.classList.remove('bo-mode'); els.forEach((e) => e.remove()); els.clear();
  $('tc').classList.toggle('can-don', cfg.goals.some((g) => g.type === 'rx' || g.type === 'otc')); veTu(); moDau(); hud(); doCo(); ve(); henGoiY();
}
/** Lấy một loạt hộp khỏi kệ: cho bay về tủ, cộng điểm, ghi thuốc đã nhớ. */
function lay(clear, chuoi) {
  let nho = 0, bayDi = 0, vat = false;
  for (const k of clear) {
    const [r, c] = k.split(',').map(Number), x = board[r][c]; if (!x) continue;
    if (G.iconHidden(cfg, x)) nho++;
    const e = o(r, c);
    if (x.lock) { if (e) { e.classList.add('nut-khoa'); setTimeout(() => e.classList.remove('nut-khoa'), 420); } continue; }
    if (x.sp) { vat = true; if (x.sp !== 'col') tia(r, c); if (x.sp !== 'row') tia(r, c, true); }
    const tn = tuCua(x.group), den = tn && tn.offsetWidth ? tn : $('vua'), i = e && e.querySelector('.anh');   // điện thoại không có dãy tủ: hộp bay vào ô kiến thức
    if (i && bayDi++ < 9) T.bay(i, den.querySelector('svg,i') || den, i.innerHTML, () => { den.classList.add('nhan-hop'); setTimeout(() => den.classList.remove('nhan-hop'), 260); }, 480 + bayDi * 30);
    if (e) e.classList.add('mat');
    if (T.nhoDung(x.drug)) moi.push(x.drug);
  }
  vat ? sfx.boom() : sfx.match(chuoi);
  const kq = G.clearMatches(board, clear, cfg.pool), he = Math.min(chuoi, G.MAX_CHAIN), duoc = (kq.count * 20 + nho * 10) * he;
  for (const k in kq.byGroup) stat.byGroup[k] = (stat.byGroup[k] || 0) + kq.byGroup[k];
  stat.rx += kq.rx; stat.otc += kq.otc; stat.unlocked += kq.unlocked; score += duoc;
  const [r0, c0] = [...clear][Math.floor(clear.size / 2)].split(',').map(Number); chuBay('+' + duoc, r0, c0);
  const nhat = Object.entries(kq.byGroup).sort((a, b) => b[1] - a[1])[0]; if (nhat) noiDung(nhat[0], kq.drugs);
  veThuoc(); hud();
}
async function chay(choDoi) {
  busy = true; let chuoi = 0;
  try {
    for (;;) {
      const p = G.planMatches(board, chuoi === 0 ? choDoi : null); if (!p) break; chuoi++;
      if (chuoi >= 2) chuBay(`${G.praiseFor(chuoi)}<small>điểm ×${Math.min(chuoi, G.MAX_CHAIN)}</small>`, 0, 0, true);
      lay(p.clear, chuoi); await cho(290);
      G.placeSpecials(board, p.creates); if (p.creates.length) { stat.specials += p.creates.length; sfx.special(); }
      const cuoi = chuoi >= G.MAX_CHAIN; G.applyGravity(board, cfg.pool, cuoi); if (cuoi) G.settleNoMatch(board, cfg.pool);
      ve(); sfx.drop(); hud(); await cho(320); if (cuoi) break;
    }
    if (!G.hasValidMove(board)) { G.shuffleBoard(board, cfg.pool); ve(); noi('<h2>Đã xáo lại kệ</h2><p>Không còn nước đi nào nên các hộp được xếp lại.</p>'); }
  } catch (e) { console.error('[pharma-crush]', e); els.forEach((x) => x.remove()); els.clear(); ve(); } finally { busy = false; }
  if (G.goalsDone(cfg.goals, stat)) return het(true);
  if (moves <= 0) hetNuoc();
}
/** Hết nước đi: còn lượt đố thì cho một cơ hội trả lời để đi tiếp. */
async function hetNuoc() {
  if (denHet) return; denHet = true;
  if (tools.quiz > 0) { tools.quiz--; busy = true; const kq = await T.doNhanh(cfg.pool, '5 nước đi', 'Hết nước đi: trả lời để chơi tiếp'); busy = false; if (kq) { moves += 5; sfx.special(); denHet = false; hud(); return; } }
  het(false);
}
async function di(a, b) {
  if (busy) return; busy = true;
  const x = board[a.r][a.c], y = board[b.r][b.c];
  if (!x || !y || x.lock || y.lock) { busy = false; return; }
  const duoc = G.wouldMatch(board, a.r, a.c, b.r, b.c), tuong = duoc ? null : G.nghiNham(board, a, b);
  await doiCho(a, b, !duoc);
  if (!duoc) {                                                       // ghép sai không mất nước đi
    sfx.wrong(); busy = false;
    if (tuong) { nham.push(tuong.thuoc); T.nhoSai(tuong.thuoc); noiSai(tuong); } else noi(`<h2>Chưa đủ bộ ba</h2><div class="ds">${[x, y].map((c) => T.dongThuoc(c.drug, `<em>${gon(c.group)}</em>`)).join('')}</div>`);
    return;
  }
  sfx.swap(); moves = Math.max(0, moves - 1); if (moves <= 3 && moves) sfx.tick();
  board[a.r][a.c] = y; board[b.r][b.c] = x; ve(); hud();
  let no = null;
  for (const [p, q] of [[a, b], [b, a]]) { const c = board[p.r][p.c], k = board[q.r][q.c]; if (c && c.sp) { const s = G.triggerSpecial(board, p.r, p.c, k && k.group); if (s && s.size) no = no ? new Set([...no, ...s]) : s; } }
  if (no) { lay(no, 1); await cho(310); G.applyGravity(board, cfg.pool); ve(); await cho(320); }
  await chay({ r: b.r, c: b.c }); henGoiY();
}
function het(thang) {
  busy = true; clearTimeout(tGoiY); const s = thang ? Math.max(1, saoDat()) : 0;
  if (thang) { prog.max = Math.max(prog.max, level + 1); prog.stars[level] = Math.max(prog.stars[level] || 0, s); luu(); sfx.win(); T.phaoGiay(); } else sfx.lose();
  const mo = () => T.ketMan({ thang, level, sao: s, diem: score, nham, moi, coChia: thang && level === T.MAN_KHOA, khac: { href: '/pharma-sort', ten: 'Chơi Pharma Sort' },
    dong1: thang ? `Còn ${moves} nước đi.` : cfg.goals.map((g) => `${G.goalLabel(g)}: mới được ${so(Math.min(G.goalProgress(g, stat), g.need))}.`).join(' '),
    tiep: () => vaoMan(thang ? level + 1 : level), banDo: () => banDo(mo) });
  setTimeout(mo, thang ? 650 : 200);
}
const banDo = (dong) => T.moBanDo({ max: prog.max, sao: prog.stars, dangChoi: level, nhan: (l) => l % 7 === 0 ? 'Thử thách' : '', vao: vaoMan, mo: (l) => { prog.max = Math.max(prog.max, l); luu(); vaoMan(l); }, dong });
const moSo = () => T.moSoTay(kho, cfg.pool[0].name);

/* ---------- điều khiển: kéo, hoặc chạm hai hộp cạnh nhau ---------- */
let tay = null;
$('board').addEventListener('pointerdown', (e) => {
  unlock(); const t = e.target.closest('.o'); if (!t || busy) return;
  const r = +t.dataset.r, c = +t.dataset.c, x = board[r][c]; if (!x) return;
  if (boMode) { if (x.lock) return; boMode = false; document.body.classList.remove('bo-mode'); tools.break--; t.classList.add('mat'); board[r][c] = null; busy = true; sfx.boom(); hud(); setTimeout(() => { G.applyGravity(board, cfg.pool); ve(); setTimeout(() => chay(null), 300); }, 220); return; }
  if (x.lock) { t.classList.add('lac'); setTimeout(() => t.classList.remove('lac'), 380); noi('<h2>Hộp đang khoá</h2><p>Ghép bộ ba cùng nhóm có chứa hộp này để mở khoá.</p>'); return; }
  if (sel && Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) { const a = sel; sel = null; danhDau(); di(a, { r, c }); return; }
  sel = sel && sel.r === r && sel.c === c ? null : { r, c }; danhDau(); sfx.tap(); tay = { r, c, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', (e) => {
  if (!tay || busy) return; const dx = e.clientX - tay.x, dy = e.clientY - tay.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(14, W * .24)) return;
  const a = tay, d = Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0], b = { r: a.r + d[0], c: a.c + d[1] };
  tay = null; sel = null; danhDau(); if (b.r >= 0 && b.c >= 0 && b.r < G.ROWS && b.c < G.COLS) di({ r: a.r, c: a.c }, b);
});
addEventListener('pointerup', () => {                                 // chạm một hộp: cho biết thuốc gì, nhóm nào (màn đã ẩn biểu tượng thì không nói nhóm)
  if (tay && !busy) { const x = board[tay.r][tay.c]; if (x) noi(`<div class="ds">${T.dongThuoc(x.drug, G.iconHidden(cfg, x) ? '' : `<em>${gon(x.group)}</em>`)}</div>`); } tay = null;
}); addEventListener('pointercancel', () => { tay = null; });

$('tHint').onclick = () => { if (busy || !tools.hint) return; if (!nhay(2800)) return; tools.hint--; hud(); };
$('tShuffle').onclick = () => { if (busy || !tools.shuffle) return; tools.shuffle--; G.shuffleBoard(board, cfg.pool); ve(); hud(); sfx.drop(); };
$('tBreak').onclick = () => { if (busy || !tools.break) return; boMode = !boMode; document.body.classList.toggle('bo-mode', boMode); if (boMode) noi('<h2>Bỏ một hộp</h2><p>Chạm vào hộp muốn bỏ khỏi kệ.</p>'); };
$('tQuiz').onclick = async () => { if (busy || !tools.quiz) return; busy = true; tools.quiz--; const kq = await T.doNhanh(cfg.pool, '5 nước đi'); busy = false; if (kq) { moves += 5; sfx.special(); } hud(); veThuoc(); };
$('btnBook').onclick = moSo; $('btnMap').onclick = () => { if (!busy) banDo(); };
$('btnSound').onclick = () => { unlock(); setMuted(!isMuted()); $('btnSound').innerHTML = ic(isMuted() ? 'cam' : 'loa'); };

T.ganIcon(); T.noiCuaSo();
kho = await T.taiKho();
vaoMan(Math.max(1, prog.max));
new ResizeObserver(() => { if (board && doCo()) ve(); }).observe($('giua'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { T.quenCo(); els.forEach((e) => { e.dataset.k = ''; }); if (board && !busy) ve(); });
