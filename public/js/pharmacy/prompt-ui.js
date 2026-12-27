// Tab "Prompt AI" ở Khu giảng viên: xem, sửa, chạy thử rồi áp dụng prompt của bệnh nhân AI và AI chấm điểm.
// Quyền do máy chủ kiểm. Bản nháp giữ ở trình duyệt này tới khi bấm Áp dụng.
const G = '/api/pharmacy/teacher/prompts', KHO = 'pharmacomm:prompt-nhap';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const so = (n) => Number(n).toLocaleString('vi-VN');
const gio = (ms) => new Date(Number(ms)).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
async function goi(path, body) {
  try {
    const r = await fetch(path, { credentials: 'same-origin', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    const d = await r.json().catch(() => null);
    return { ok: r.ok, status: r.status, data: d, loi: r.ok ? '' : d?.error || (r.status === 403 ? 'Phiên đăng nhập đã hết, cô đăng nhập lại nhé. Bản nháp vẫn còn.' : `Máy chủ báo lỗi ${r.status}.`) };
  } catch { return { ok: false, status: 0, data: null, loi: 'Mất kết nối tới máy chủ.' }; }
}

let D = null, muc = new Map(), nhap = {}, nhom = 'bn', chon = 'bn.luat', goc = null;
let chat = { id: null, dau: '', tin: [], ban: false }, cham = { cot: {}, ban: false, tienDo: '', loi: '' }, mau = [];
let tinhHuong = 'otc01', nguon = '', phien = 'nhap';
const $ = (q) => goc.querySelector(q);
const gt = (k) => (Object.hasOwn(nhap, k) ? nhap[k] : muc.get(k).hienTai);
const luuNhap = () => {
  for (const k of Object.keys(nhap)) if (!muc.has(k) || String(nhap[k]).trim() === muc.get(k).hienTai.trim()) delete nhap[k];
  try { Object.keys(nhap).length ? localStorage.setItem(KHO, JSON.stringify(nhap)) : localStorage.removeItem(KHO); } catch {}
};
const banThu = () => (phien === 'nhap' ? { ...nhap } : {});
addEventListener('beforeunload', (e) => { if (goc?.isConnected && Object.keys(nhap).length) e.preventDefault(); });

function nhan(d) {
  D = d; muc = new Map(d.muc.map((m) => [m.key, m])); luuNhap();
}
export async function moPrompt(el) {
  goc = el; el.innerHTML = '<div class="empty">Đang tải…</div>';
  const [r, m] = await Promise.all([goi(G), goi(G + '/hoi-thoai-mau')]);
  if (!r.ok) { el.innerHTML = `<div class="empty">${esc(r.loi)}</div>`; return; }
  try { nhap = JSON.parse(localStorage.getItem(KHO) || '{}') || {}; } catch { nhap = {}; }
  nhan(r.data);
  mau = m.data?.rows || []; nguon ||= mau[0]?.id || 'chat';
  el.innerHTML = `<div class="pr">
    <nav class="pr-ds"><div class="pr-doi"><button type="button" data-nhom="bn">Bệnh nhân AI</button><button type="button" data-nhom="cd">Chấm điểm</button></div><div class="pr-muc"></div></nav>
    <section class="pr-sua"></section>
    <aside class="pr-thu"></aside>
  </div><dialog class="pr-hop"></dialog>`;
  el.querySelectorAll('[data-nhom]').forEach((b) => b.addEventListener('click', () => { nhom = b.dataset.nhom; chon = nhom === 'bn' ? 'bn.luat' : 'cd.khuon'; veHet(); }));
  el.style.setProperty('--pr-tren', Math.round(el.getBoundingClientRect().top + scrollY + 16) + 'px');
  veHet();
}
function veHet() { veDanhSach(); veSua(); veThu(); }

const THONGSO = '#';
function veDanhSach() {
  goc.querySelectorAll('[data-nhom]').forEach((b) => b.classList.toggle('on', b.dataset.nhom === nhom));
  const cua = D.muc.filter((m) => m.nhom === nhom), van = cua.filter((m) => m.kieu === 'van'), ts = cua.filter((m) => m.kieu !== 'van');
  const dau = (ds) => (ds.some((m) => Object.hasOwn(nhap, m.key)) ? '<i class="nhap">nháp</i>' : ds.some((m) => m.daSua) ? '<i>đã sửa</i>' : '');
  $('.pr-muc').innerHTML = [...van.map((m) => [m.key, m.ten, [m]]), [THONGSO, 'Thông số', ts]]
    .map(([k, ten, ds]) => `<button type="button" data-k="${k}" class="${k === chon ? 'on' : ''}"><span>${esc(ten)}</span>${dau(ds)}</button>`).join('');
  goc.querySelectorAll('.pr-muc button').forEach((b) => b.addEventListener('click', () => { chon = b.dataset.k; veDanhSach(); veSua(); }));
}

function chanSua() {
  const n = Object.keys(nhap).length;
  return `<span class="pr-loi" role="status"></span><button type="button" class="btn sm" data-lam="apdung" ${n ? '' : 'disabled'}>${n ? `Áp dụng ${n} thay đổi` : 'Chưa có thay đổi'}</button>`;
}
function capNhat() { luuNhap(); veDanhSach(); const c = $('.pr-ap'); if (c) { c.innerHTML = chanSua(); ganAp(); } veNhanThu(); }
function ganAp() { $('[data-lam=apdung]')?.addEventListener('click', hoiApDung); }

function veSua() {
  const s = $('.pr-sua');
  if (chon === THONGSO) {
    s.innerHTML = `<header><h2>Thông số</h2><p>Model: ${esc(D.model)}</p></header><div class="pr-ts">${D.muc.filter((m) => m.nhom === nhom && m.kieu !== 'van').map((m) => `
      <label class="${m.kieu}"><b>${esc(m.ten)}</b>${m.kieu === 'bat' ? `<input type="checkbox" data-k="${m.key}" ${gt(m.key) !== '0' ? 'checked' : ''}>`
        : `<input type="text" inputmode="decimal" data-k="${m.key}" value="${esc(gt(m.key))}">`}<small>${esc(m.moTa)} Bản gốc: ${m.kieu === 'bat' ? (m.goc === '1' ? 'bật' : 'tắt') : esc(m.goc)}.</small></label>`).join('')}</div>
      <footer><button type="button" class="btn ghost sm" data-lam="goc">Về bản gốc</button><span class="pr-ap">${chanSua()}</span></footer>`;
    s.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => { nhap[i.dataset.k] = i.type === 'checkbox' ? (i.checked ? '1' : '0') : i.value.trim(); capNhat(); }));
    $('[data-lam=goc]').addEventListener('click', () => { for (const m of D.muc) if (m.nhom === nhom && m.kieu !== 'van') nhap[m.key] = m.goc; capNhat(); veSua(); });
    ganAp(); return;
  }
  const m = muc.get(chon), tc = chon.startsWith('cd.tieuchi');
  s.innerHTML = `<header><h2>${esc(m.ten)}</h2><p>${esc(m.moTa)}</p>${tc ? `<select class="pr-den" aria-label="Đến tiêu chí"><option value="">Đến tiêu chí…</option>${D.tieuChi.map((c) => `<option value="${c.code}">${c.code}. ${esc(c.ten)}</option>`).join('')}</select>` : ''}</header>
    <textarea spellcheck="false" aria-label="${esc(m.ten)}"></textarea>
    <footer><span class="pr-dem"></span><button type="button" class="btn ghost sm" data-lam="lichsu">Lịch sử</button><button type="button" class="btn ghost sm" data-lam="goc">Về bản gốc</button><button type="button" class="btn ghost sm" data-lam="bo">Bỏ nháp</button><span class="pr-ap">${chanSua()}</span></footer>`;
  const t = $('textarea'), dem = () => {
    $('.pr-dem').textContent = `${so(t.value.length)} ký tự` + (m.ai && m.daSua ? ` · ${m.ai} sửa ${gio(m.luc)}` : '');
    $('[data-lam=bo]').hidden = !Object.hasOwn(nhap, chon); $('[data-lam=goc]').hidden = t.value.trim() === m.goc.trim();
  };
  t.value = gt(chon); dem();
  t.addEventListener('input', () => { nhap[chon] = t.value; capNhat(); dem(); });
  $('[data-lam=goc]').addEventListener('click', () => { nhap[chon] = m.goc; capNhat(); veSua(); });
  $('[data-lam=bo]').addEventListener('click', () => { delete nhap[chon]; capNhat(); veSua(); });
  $('[data-lam=lichsu]').addEventListener('click', lichSu);
  $('.pr-den')?.addEventListener('change', (e) => { if (e.target.value) denCho(t, '### ' + e.target.value + '.'); e.target.value = ''; });
  ganAp();
}
// Cuộn khung sửa tới một đoạn: đo chiều cao phần chữ phía trước bằng một khung bản sao.
function denCho(t, chuoi) {
  const i = t.value.indexOf(chuoi); if (i < 0) return;
  const b = t.cloneNode(); b.value = t.value.slice(0, i); b.style.cssText = `position:absolute;visibility:hidden;flex:none;height:0;min-height:0;width:${t.offsetWidth}px`;
  t.after(b); const y = b.scrollHeight; b.remove();
  t.focus({ preventScroll: true }); t.setSelectionRange(i, i + chuoi.length); t.scrollTop = Math.max(0, y - 40);
}

function hop(html) {
  const h = $('.pr-hop'); h.innerHTML = html; h.showModal();
  h.querySelectorAll('[data-dong]').forEach((b) => b.addEventListener('click', () => h.close())); return h;
}
function hoiApDung() {
  const h = hop(`<h3>Áp dụng cho sinh viên?</h3><ul>${Object.keys(nhap).map((k) => `<li>${esc(muc.get(k).nhom === 'bn' ? 'Bệnh nhân AI' : 'Chấm điểm')}: ${esc(muc.get(k).ten)}</li>`).join('')}</ul>
    <p>Có hiệu lực ngay, kể cả với lượt đang thực hành. Bản cũ vẫn còn trong Lịch sử.</p>
    <div class="nut"><button type="button" class="btn ghost sm" data-dong>Để sau</button><button type="button" class="btn sm" data-ok>Áp dụng</button></div>`);
  h.querySelector('[data-ok]').addEventListener('click', async (e) => {
    e.target.disabled = true; const r = await goi(G, { thay: nhap }); h.close();
    if (!r.ok) { if (r.data?.key && muc.has(r.data.key)) { const m = muc.get(r.data.key); nhom = m.nhom; chon = m.kieu === 'van' ? m.key : THONGSO; veHet(); } bao(r.loi, true); return; }
    nhap = {}; cham = { cot: {}, ban: false, tienDo: '', loi: '' }; nhan(r.data); veHet(); bao(`Đã áp dụng ${r.data.soMuc} thay đổi.`);
  });
}
function bao(t, xau) { const l = $('.pr-loi'); if (l) { l.textContent = t; l.classList.toggle('xau', !!xau); } }
async function lichSu() {
  const k = chon, r = await goi(`${G}/lich-su?key=${encodeURIComponent(k)}`); if (!r.ok) return bao(r.loi, true);
  const ds = [...r.data.rows, { id: 0, body: muc.get(k).goc, goc: true, ai: '', luc: 0 }];
  const h = hop(`<h3>Lịch sử: ${esc(muc.get(k).ten)}</h3><div class="ls"><div>${ds.map((x, i) => `<button type="button" data-i="${i}">${x.luc ? gio(x.luc) : 'Bản gốc'}<small>${x.luc ? esc(x.ai) + (x.goc ? ', về bản gốc' : '') : 'có sẵn trong phần mềm'}</small></button>`).join('')}</div><pre></pre></div>
    <div class="nut"><button type="button" class="btn ghost sm" data-dong>Đóng</button><button type="button" class="btn sm" data-ok>Đưa vào khung sửa</button></div>`);
  let i = 0; const xem = () => { h.querySelector('pre').textContent = ds[i].body; h.querySelectorAll('[data-i]').forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === i)); };
  h.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { i = Number(b.dataset.i); xem(); })); xem();
  h.querySelector('[data-ok]').addEventListener('click', () => { nhap[k] = ds[i].body; h.close(); capNhat(); veSua(); });
}

// ---------- chạy thử ----------
function veNhanThu() {
  const n = Object.keys(nhap).length, c = $('.pr-ban'); if (!c) return;
  c.innerHTML = [['nhap', n ? `Bản nháp (${n})` : 'Bản nháp'], ['dung', 'Đang dùng']].map(([k, t]) => `<button type="button" data-p="${k}" class="${phien === k ? 'on' : ''}">${t}</button>`).join('');
  c.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { phien = b.dataset.p; veNhanThu(); }));
}
const chonTinhHuong = () => `<select class="pr-th" aria-label="Tình huống">${D.tinhHuong.map((t) => `<option value="${t.id}" ${t.id === tinhHuong ? 'selected' : ''}>${esc(t.ten)}</option>`).join('')}</select>`;
function veThu() {
  const a = $('.pr-thu');
  if (nhom === 'bn') {
    a.innerHTML = `<header><h2>Chạy thử</h2><div class="pr-doi pr-ban"></div></header><div class="hang">${chonTinhHuong()}<button type="button" class="btn ghost sm" data-lam="lai">Làm lại</button></div>
      <div class="pr-tin" aria-live="polite"></div><form><input maxlength="500" placeholder="Nói với bệnh nhân như một dược sĩ" aria-label="Lời dược sĩ"><button class="btn sm">Gửi</button></form>`;
    const lai = () => { chat = { id: null, dau: '', tin: [], ban: false }; veTin(); };
    $('.pr-th').addEventListener('change', (e) => { tinhHuong = e.target.value; lai(); });
    $('[data-lam=lai]').addEventListener('click', lai);
    a.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const i = a.querySelector('form input'), t = i.value.trim(); if (!t || chat.ban) return; i.value = ''; noi(t); });
    veTin();
  } else {
    a.innerHTML = `<header><h2>Chấm thử</h2><div class="pr-doi pr-ban"></div></header>
      <div class="hang"><select class="pr-ng" aria-label="Hội thoại để chấm">${mau.map((m) => `<option value="${m.id}">${esc(D.tinhHuong.find((t) => t.id === m.moduleId)?.ten.split(',')[0] || '')}, ${gio(m.t)}, ${m.n} lời thoại</option>`).join('')}<option value="chat">Cuộc trò chuyện chạy thử ở tab Bệnh nhân AI</option></select><button type="button" class="btn sm" data-lam="cham">Chấm</button></div>
      <div class="pr-kq"></div>`;
    const n = $('.pr-ng'); n.value = nguon; if (n.selectedIndex < 0) { n.selectedIndex = 0; nguon = n.value; }
    n.addEventListener('change', () => { nguon = n.value; cham = { cot: {}, ban: false, tienDo: '', loi: '' }; veCham(); });
    $('[data-lam=cham]').addEventListener('click', chayCham); veCham();
  }
  veNhanThu();
}
function veTin() {
  const o = $('.pr-tin'); if (!o) return;
  o.innerHTML = chat.tin.length ? chat.tin.map((t) => `<div class="${t.ai}">${esc(t.chu)}${t.phu ? `<small>${esc(t.phu)}</small>` : ''}</div>`).join('') + (chat.ban ? '<div class="npc">…</div>' : '')
    : '<p class="cho">Không lưu vào kết quả của sinh viên.</p>';
  o.scrollTop = o.scrollHeight;
}
async function noi(chu) {
  const c = chat, m = tinhHuong, b = banThu(), dau = JSON.stringify(b); c.ban = true;
  if (c.id && c.dau !== dau) { c.tin.push({ ai: 'moc', chu: 'Prompt đã đổi, bệnh nhân bắt đầu lại từ đầu' }); c.id = null; }
  c.tin.push({ ai: 'user', chu }); veTin();
  let r = null;
  for (let lan = 0; lan < 2; lan++) {
    if (!c.id) { const p = await goi(G + '/chat-thu', { moduleId: m, nhap: b }); if (!p.ok) { r = p; break; } c.id = p.data.sessionId; c.dau = dau; }
    r = await goi('/api/pharmacy/chat', { sessionId: c.id, message: chu });
    if (r.status !== 404) break; c.id = null;
  }
  c.ban = false; const t = r.data?.session?.messages?.at(-1);
  c.tin.push(r.ok && t ? { ai: 'npc', chu: t.content, phu: t.provider ? 'AI trả lời theo prompt' : 'câu cố định, không qua AI' } : { ai: 'moc', chu: r.loi || 'Không có câu trả lời.' });
  if (c === chat) veTin();
}

async function chayCham() {
  if (cham.ban) return;
  const k = phien, th = nguon === 'chat' ? { moduleId: tinhHuong, messages: chat.tin.filter((t) => t.ai !== 'moc').map((t) => ({ speaker: t.ai === 'user' ? 'student' : 'patient', content: t.chu })) } : { mauId: nguon };
  if (th.messages && th.messages.length < 2) { cham.loi = 'Chưa có cuộc trò chuyện nào. Cô nói chuyện với bệnh nhân ở tab Bệnh nhân AI trước.'; return veCham(); }
  const c = cham, ma = D.tieuChi.map((x) => x.code), viec = [{ codes: [], co: true }], b = banThu();
  for (let i = 0; i < ma.length; i += 3) viec.push({ codes: ma.slice(i, i + 3) });
  const tong = viec.length; let xong = 0; c.ban = true; c.loi = ''; const kq = { rows: {}, flags: null }; c.cot[k] = kq;
  const ve = () => { c.tienDo = `Đang chấm ${xong}/${tong}`; if (c === cham) veCham(); }; ve();
  await Promise.all([0, 1, 2].map(async () => {
    while (viec.length && !c.loi) {
      const v = viec.shift(), r = await goi(G + '/cham-thu', { ...th, ...v, nhap: b });
      if (!r.ok) { c.loi = r.loi; break; }
      if (v.co) kq.flags = r.data.flags; for (const x of r.data.rows) kq.rows[x.code] = x;
      xong++; ve();
    }
  }));
  c.ban = false; c.tienDo = ''; if (c === cham) veCham();
}
function veCham() {
  const o = $('.pr-kq'); if (!o) return; const nut = $('[data-lam=cham]'); if (nut) nut.disabled = cham.ban;
  const cot = [['dung', 'Đang dùng'], ['nhap', 'Nháp']].filter(([k]) => cham.cot[k]);
  const diem = (k) => { const r = Object.values(cham.cot[k].rows).filter((x) => x.status === 'scored'); return r.length ? Math.round(r.reduce((s, x) => s + x.score, 0) / (5 * r.length) * 100) : null; };
  const o1 = (x) => (!x ? '' : x.status === 'scored' ? x.score : x.status);
  const mo = new Set([...o.querySelectorAll('details[open]')].map((d) => d.dataset.c));
  o.innerHTML = `${cham.loi ? `<p class="pr-loi xau">${esc(cham.loi)}</p>` : ''}${cham.tienDo ? `<p class="cho">${cham.tienDo}</p>` : ''}
    ${!cot.length ? (cham.loi ? '' : '<p class="cho">Chấm lần lượt bản nháp và bản đang dùng để so hai cột điểm. Không lưu vào kết quả của sinh viên.</p>') : `<div class="d dau"><span>Tiêu chí</span>${cot.map(([, t]) => `<b>${t}</b>`).join('')}</div>
    <div class="d tong"><span>Điểm chung</span>${cot.map(([k]) => `<b>${diem(k) ?? '…'}</b>`).join('')}</div>
    ${D.tieuChi.map((c) => { const xs = cot.map(([k, t]) => [t, cham.cot[k].rows[c.code]]), lech = xs.length === 2 && xs[0][1] && xs[1][1] && o1(xs[0][1]) !== o1(xs[1][1]);
      return `<details data-c="${c.code}" ${mo.has(c.code) ? 'open' : ''}><summary class="d ${lech ? 'lech' : ''}"><span>${c.code}. ${esc(c.ten)}</span>${xs.map(([, x]) => `<b>${o1(x)}</b>`).join('')}</summary>
        ${xs.filter(([, x]) => x).map(([t, x]) => `<p><b>${t}.</b> ${esc(x.comment || '')}${x.evidence ? `<br><q>${esc(x.evidence)}</q>` : ''}${x.improvement ? `<br>Lần sau nên: ${esc(x.improvement)}` : ''}</p>`).join('')}</details>`; }).join('')}
    ${cot.filter(([k]) => cham.cot[k].flags).map(([k, t]) => `<p class="co"><b>Lỗi an toàn, ${t.toLowerCase()}:</b> ${cham.cot[k].flags.length ? cham.cot[k].flags.map((f) => `${esc(f.text)} <q>${esc(f.evidence)}</q>`).join('<br>') : 'không có'}</p>`).join('')}`}`;
}
