const params = new URLSearchParams(location.search);
const pin = params.get('pin');
if (!pin) { document.body.innerHTML = '<p style="text-align:center;padding:40px">Thiếu PIN.</p>'; throw new Error('no pin'); }

document.getElementById('pin').textContent = pin;
document.getElementById('join-url').textContent = `${location.host}/live-quiz/join.html?pin=${pin}`;

const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
const ws = new WebSocket(`${proto}//${location.host}/ws-live?pin=${pin}&role=host`);
const state = { players: new Map(), currentQ: -1, timerInt: null };

ws.onmessage = (e) => {
  let msg; try { msg = JSON.parse(e.data); } catch { return; }
  if (msg.type === 'error') { alert('Lỗi: ' + msg.error); return; }
  if (msg.type === 'host_ack') {
    if (msg.snapshot.players) {
      for (const p of msg.snapshot.players) state.players.set(p.id, p);
      renderLobby();
    }
  } else if (msg.type === 'player_join') {
    state.players.set(msg.player.id, { ...msg.player, score:0 });
    renderLobby();
  } else if (msg.type === 'player_leave') {
    state.players.delete(msg.id);
    renderLobby();
  } else if (msg.type === 'question') {
    state.currentQ = msg.index;
    renderQuestion(msg);
  } else if (msg.type === 'answer_progress') {
    const el = document.getElementById('answer-progress-num');
    if (el) el.innerHTML = `Đã trả lời: <b>${msg.answered}</b>/${msg.total}`;
  } else if (msg.type === 'question_end') {
    renderLeaderboard(msg);
  } else if (msg.type === 'end') {
    renderEnd(msg);
  }
};
ws.onclose = () => { document.getElementById('stage').innerHTML += '<p style="text-align:center;color:#fda4af">🔴 Mất kết nối</p>'; };

function renderLobby() {
  document.getElementById('pcount').textContent = state.players.size + ' người chơi';
  const lp = document.getElementById('lobby-players');
  if (lp) {
    lp.innerHTML = [...state.players.values()].map(p => `<span class="p">${esc(p.name)}</span>`).join('')
      || '<div style="color:var(--text-soft);text-align:center;width:100%">Đang chờ HS join…</div>';
  }
  const start = document.getElementById('start');
  if (start) {
    start.disabled = state.players.size < 1;
    start.textContent = state.players.size < 1 ? '🚀 Bắt đầu (cần ≥ 1 HS)' : '🚀 Bắt đầu!';
  }
}

document.body.addEventListener('click', (e) => {
  if (e.target.id === 'start') {
    ws.send(JSON.stringify({ type: 'start' }));
  } else if (e.target.id === 'next') {
    ws.send(JSON.stringify({ type: 'next' }));
  }
});

function renderQuestion(q) {
  const totalSec = Math.ceil(q.time_ms / 1000);
  document.getElementById('stage').innerHTML = `
    <div class="q-stage">
      <div class="q-num">Câu ${q.index + 1} / ${q.total}</div>
      <div class="q-text">${esc(q.text)}</div>
      <div class="timer" id="timer">${totalSec}</div>
      <div class="opts">
        ${q.options.map((o, i) => `
          <div class="opt"><div class="letter">${String.fromCharCode(65+i)}</div>${esc(o)}</div>
        `).join('')}
      </div>
      <div class="answer-progress" id="answer-progress-num">Đã trả lời: <b>0</b>/${state.players.size}</div>
    </div>
  `;
  // Countdown
  let left = totalSec;
  clearInterval(state.timerInt);
  state.timerInt = setInterval(() => {
    left--;
    const t = document.getElementById('timer');
    if (t) {
      t.textContent = left;
      if (left <= 5) t.classList.add('danger');
    }
    if (left <= 0) clearInterval(state.timerInt);
  }, 1000);
}

function renderLeaderboard(q) {
  clearInterval(state.timerInt);
  document.getElementById('stage').innerHTML = `
    <div class="lb-stage">
      <h2>🏆 Bảng xếp hạng sau câu ${q.index + 1}</h2>
      <div>
        ${q.leaderboard.slice(0, 10).map((p, i) => `
          <div class="lb-row ${i===0?'top1':i===1?'top2':i===2?'top3':''} ${p.last_correct?'correct':''}">
            <div class="rk">${i+1}</div>
            <div class="nm">${esc(p.name)}</div>
            <div class="sc">${p.score}</div>
          </div>
        `).join('')}
      </div>
      <button class="next-btn" id="next">${q.index + 1 < state.players.size ? 'Câu kế tiếp →' : 'Câu kế tiếp →'}</button>
    </div>
  `;
}

function renderEnd(msg) {
  clearInterval(state.timerInt);
  document.getElementById('stage').innerHTML = `
    <div class="end-stage">
      <div class="trophy">🏆</div>
      <h2 style="font-size:36px;margin:14px 0;background:linear-gradient(135deg, var(--accent), var(--good));-webkit-background-clip:text;color:transparent">Quiz kết thúc!</h2>
      <p style="color:var(--text-soft);margin-bottom:24px">Top 3 — chúc mừng!</p>
      <div>
        ${msg.leaderboard.slice(0, 10).map((p, i) => `
          <div class="lb-row ${i===0?'top1':i===1?'top2':i===2?'top3':''}">
            <div class="rk">${['🥇','🥈','🥉'][i] || (i+1)}</div>
            <div class="nm">${esc(p.name)}</div>
            <div class="sc">${p.score}</div>
          </div>
        `).join('')}
      </div>
      <a href="/ai-quiz-gen" style="display:inline-block;margin-top:24px;padding:12px 24px;background:rgba(255,255,255,.08);color:#fff;border-radius:12px;text-decoration:none;font-weight:700">+ Tạo Live Quiz khác</a>
    </div>
  `;
}

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
