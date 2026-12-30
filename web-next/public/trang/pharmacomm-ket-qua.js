const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Mục 14: hiển thị thời gian theo múi giờ Việt Nam (UTC+7).
const VN = { timeZone: 'Asia/Ho_Chi_Minh', hour12: false };
const hhmmss = (ms) => new Date(Number(ms)).toLocaleTimeString('vi-VN', { ...VN, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const full = (ms) => new Date(Number(ms)).toLocaleString('vi-VN', { ...VN, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const dur = (ms) => {
  const s = Math.max(0, Math.round(Number(ms || 0) / 1000));
  return `${Math.floor(s / 60)} phút ${String(s % 60).padStart(2, '0')} giây`;
};
const SRC_LABEL = { conversation: 'Hội thoại', action_3d: 'Thao tác 3D', combined: 'Kết hợp' };

const sessionId = new URLSearchParams(location.search).get('session') || '';

async function main() {
  const wrap = $('wrap');
  if (!sessionId) { wrap.innerHTML = '<p class="empty">Thiếu mã phiên thực hành.</p>'; return; }
  let d;
  // Chấm điểm chạy ở nền (60–120s cho 25 tiêu chí) → hỏi lại đến khi xong.
  // Mục 14 đặc tả: phải hiển thị được trạng thái "đang chấm".
  for (let i = 0; ; i++) {
    try {
      const r = await fetch('/api/pharmacy/practice/result/' + encodeURIComponent(sessionId));
      d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Không đọc được kết quả.');
    } catch (e) {
      wrap.innerHTML = `<a class="back" href="/nha-thuoc-3d">← Về nhà thuốc</a><p class="empty">${esc(e.message)}</p>`;
      return;
    }
    if (d.session?.status !== 'scoring') break;
    wrap.innerHTML = `
      <a class="back" href="/nha-thuoc-3d">← Về nhà thuốc</a>
      <div class="head">
        <h1>Đang chấm điểm lượt thực hành… <span class="badge warn">Đang chấm</span></h1>
        <p class="note">Hệ thống đang đối chiếu hội thoại và nhật ký thao tác 3D theo 25 tiêu chí.
        Việc này thường mất khoảng 1–2 phút, bạn để yên trang này giúp nhé.</p>
      </div>`;
    // 2 giây một lần trong 30 lần đầu, sau đó giãn ra 5 giây.
    await new Promise((s) => setTimeout(s, i < 30 ? 2000 : 5000));
  }

  const s = d.session, sum = d.summary || { groups: [], score: 0, max: 0, percent: 0 };
  const failed = s.status === 'scoring_failed';

  const groupChips = (sum.groups || [])
    .map((g) => `<span class="g">${esc(g.group)}. ${esc(g.name)}: <b>${g.score}</b>/${g.max}</span>`).join('');

  // ── thẻ 1: hội thoại ────────────────────────────────────────────────
  const convo = (d.messages || []).length
    ? d.messages.map((m, i) => `
      <div class="msg ${m.speaker === 'student' ? 'student' : 'patient'}">
        <div class="b">
          <span class="who-t">L${i + 1} · ${m.speaker === 'student' ? '🎓 Sinh viên (dược sĩ)' : '🧑‍💼 Người bệnh (AI)'}</span>
          ${esc(m.content)}
          <span class="ts">${hhmmss(m.created_at)}</span>
        </div>
      </div>`).join('')
    : '<p class="empty">Lượt thực hành này chưa có lời thoại nào.</p>';

  // ── thẻ 2: nhật ký thao tác 3D ──────────────────────────────────────
  const RES_LABEL = { success: 'Hợp lệ', invalid: 'Không hợp lệ', corrected: 'Đã sửa lại', cancelled: 'Đã huỷ' };
  const actRows = (d.actions || []).map((a) => `
    <tr class="${esc(a.action_result)}">
      <td>A${a.action_order + 1}</td>
      <td>${hhmmss(a.created_at)}</td>
      <td>${esc(a.description_vi || a.action_type)}</td>
      <td>${esc(a.object_name || '—')}</td>
      <td>${a.quantity ?? '—'}</td>
      <td><span class="res ${esc(a.action_result)}">${esc(RES_LABEL[a.action_result] || a.action_result)}</span></td>
    </tr>`).join('');
  const actions = (d.actions || []).length
    ? `<div class="tbl-wrap"><table>
        <thead><tr><th>#</th><th>Thời điểm</th><th>Thao tác</th><th>Đối tượng</th><th>SL</th><th>Kết quả</th></tr></thead>
        <tbody>${actRows}</tbody></table></div>
       <p class="note">Thao tác không hợp lệ được tô đỏ, thao tác đã sửa lại tô vàng — cả hai đều được giữ nguyên trong nhật ký, không ghi đè.</p>`
    : '<p class="empty">Lượt thực hành này chưa ghi nhận thao tác nào trong môi trường 3D.</p>';

  // ── thẻ 3: điểm từng tiêu chí, gom theo nhóm ────────────────────────
  const byGroup = {};
  const flagRows = (d.scores || []).filter((c) => c.criterion_group === 'F');
  for (const c of (d.scores || []).filter((x) => x.criterion_group !== 'F')) (byGroup[c.criterion_group] ||= []).push(c);
  const NA_LABEL = { 'N/A': 'N/A · không áp dụng', 'N/O': 'N/O · chưa đủ dữ liệu' };
  const flagHtml = flagRows.length
    ? `<div class="note" style="border-color:#ef4444;background:rgba(239,68,68,.12)"><b>🚩 Lỗi an toàn cần lưu ý:</b>
        ${flagRows.map((f) => `<div>• ${esc(f.criterion_name)}${f.evidence ? ` <i>(${esc(f.evidence)})</i>` : ''}</div>`).join('')}</div>`
    : '';
  const scoreHtml = (d.scores || []).length
    ? flagHtml + Object.keys(byGroup).sort().map((g) => {
        const gs = sum.groups.find((x) => x.group === g);
        return `<div class="grp-h">${esc(g)}. ${esc((d.groups || {})[g] || '')} — <b>${gs ? gs.score : 0}</b>/${gs ? gs.max : 0}</div>` +
          byGroup[g].map((c) => {
            const na = NA_LABEL[c.evidence_source];
            return `
            <div class="crit">
              <div class="crit-top">
                <span class="crit-code">${esc(c.criterion_code)}</span>
                <span class="crit-name">${esc(c.criterion_name)}</span>
                <span class="src">${esc(na ? '' : (SRC_LABEL[c.evidence_source] || c.evidence_source))}</span>
                <span class="crit-sc">${na ? esc(na) : `${c.score}/${c.max_score}`}</span>
              </div>
              ${na ? '' : `<div class="bar"><i style="width:${Math.round((c.score / (c.max_score || 4)) * 100)}%"></i></div>`}
              <div class="crit-body">
                ${c.evidence ? `<div><b>Minh chứng:</b> ${esc(c.evidence)}</div>` : ''}
                ${c.comment ? `<div><b>Nhận xét:</b> ${esc(c.comment)}</div>` : ''}
                ${c.improvement_feedback ? `<div><b>Lần sau nên:</b> ${esc(c.improvement_feedback)}</div>` : ''}
              </div>
            </div>`;
          }).join('');
      }).join('')
    : '<p class="empty">Chưa có kết quả chấm điểm cho lượt này.</p>';

  wrap.innerHTML = `
    <a class="back" href="/nha-thuoc-3d">← Về nhà thuốc</a>
    <div class="head">
      <h1>Kết quả lượt thực hành
        ${failed ? '<span class="badge warn">Chấm điểm lỗi</span>' : '<span class="badge ok">Đã chấm xong</span>'}
      </h1>
      <div class="who">
        ${s.studentCode === 'KHACH'
          ? `<span>👤 <b>Khách</b></span><span>Lượt dùng thử — không gắn với sinh viên nào.</span>`
          : `<span>🎓 <b>${esc(s.studentName)}</b></span>
             <span>Mã SV: <b>${esc(s.studentCode)}</b></span>
             <span>Lớp: <b>${esc(s.className)}</b></span>`}
        <span>Tình huống: <b>${esc(s.scenarioCode)}${s.scenarioName ? ' · ' + esc(s.scenarioName) : ''}</b></span>
      </div>
      <div class="who" style="margin-top:6px">
        <span>Bắt đầu: <b>${full(s.startedAt)}</b></span>
        ${s.completedAt ? `<span>Kết thúc: <b>${full(s.completedAt)}</b></span>` : ''}
        ${s.durationMs != null ? `<span>Thời gian làm bài: <b>${dur(s.durationMs)}</b></span>` : ''}
      </div>
      <div class="total">
        <div class="num">${sum.score}<small> / ${sum.max} điểm</small></div>
        <div class="groups">${groupChips}</div>
      </div>
      ${failed ? '<p class="note">⚠️ Bài chấm gặp lỗi hệ thống. Toàn bộ hội thoại và thao tác đã được giữ nguyên — bấm “Chấm lại” để hệ thống chấm lại đúng lượt này (không tạo lượt mới).</p><div class="acts" style="margin-top:10px"><button class="primary" type="button" data-rescore>🔄 Chấm lại</button></div>' : ''}
    </div>

    <div class="tabs">
      <button class="tab on" data-tab="scores" type="button">📊 Kết quả chấm điểm</button>
      <button class="tab" data-tab="convo" type="button">💬 Hội thoại (${(d.messages || []).length})</button>
      <button class="tab" data-tab="actions" type="button">🧰 Thao tác 3D (${(d.actions || []).length})</button>
    </div>

    <div class="panel on" data-panel="scores">${scoreHtml}</div>
    <div class="panel" data-panel="convo">${convo}</div>
    <div class="panel" data-panel="actions">${actions}</div>

    <div class="acts">
      <a class="primary" href="/nha-thuoc-3d?module=${encodeURIComponent((s.scenarioCode || '').toLowerCase().replace('-', ''))}">🔁 Thực hành lại</a>
      <a href="/nha-thuoc-3d">🎬 Chọn tình huống khác</a>
      <a href="/space?b=pharmacy&domain=pharmacy">🚪 Thoát</a>
    </div>
    <p class="note">Đây là dữ liệu của lượt thực hành này, chỉ để xem lại — không sửa hoặc xoá được.</p>
  `;

  wrap.addEventListener('click', async (e) => {
    if (e.target.closest('[data-rescore]')) {
      const b = e.target.closest('[data-rescore]');
      b.disabled = true; b.textContent = '⏳ Đang gửi…';
      try {
        await fetch('/api/pharmacy/practice/finish', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        });
        main();   // quay lại vòng theo dõi "đang chấm"
      } catch {
        b.disabled = false; b.textContent = '🔄 Chấm lại';
      }
      return;
    }
    const t = e.target.closest('.tab');
    if (!t) return;
    wrap.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === t));
    wrap.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.dataset.panel === t.dataset.tab));
  });
}
main();
