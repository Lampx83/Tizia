const params = new URLSearchParams(location.search);
const root = document.getElementById('root');
const state = { pin: params.get('pin') || '', name:'', ws:null, score:0, currentQ:null, finished:false };

function renderForm() {
  root.innerHTML = `
    <div class="wrap">
      <div class="form-card">
        <h2>🎮 Tham gia Live Quiz</h2>
        <p class="sub">Hỏi GV để biết PIN.</p>
        <label>PIN (6 chữ số)</label>
        <input class="pin" id="pin" maxlength="6" placeholder="------" value="${state.pin}">
        <label>Tên hiển thị</label>
        <input id="name" maxlength="24" placeholder="Tên của em">
        <button id="join">🚀 Vào phòng</button>
      </div>
    </div>
  `;
  document.getElementById('pin').focus();
  document.getElementById('join').addEventListener('click', join);
  document.getElementById('name').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
}

function join() {
  const pin = document.getElementById('pin').value.trim();
  const name = document.getElementById('name').value.trim();
  if (!/^\d{6}$/.test(pin)) return alert('PIN phải là 6 chữ số');
  if (!name) return alert('Em nhập tên đi');
  state.pin = pin; state.name = name;
  connect();
}

function connect() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws-live?pin=${state.pin}&role=player&name=${encodeURIComponent(state.name)}`);
  state.ws = ws;
  ws.onmessage = (e) => {
    let msg; try { msg = JSON.parse(e.data); } catch { return; }
    if (msg.type === 'error') {
      root.innerHTML = `<div class="wrap"><div class="form-card" style="text-align:center"><h2>⚠ ${msg.error}</h2><a href="/live-quiz/join" style="color:#fbbf24">Thử lại →</a></div></div>`;
      return;
    }
    if (msg.type === 'joined') {
      renderWait();
    } else if (msg.type === 'question') {
      state.currentQ = msg;
      renderQuestion();
    } else if (msg.type === 'answer_ack') {
      state.score = msg.score;
      renderFeedback(msg.correct);
    } else if (msg.type === 'question_end') {
      renderInterstitial(msg);
    } else if (msg.type === 'end') {
      state.finished = true;
      renderEnd(msg);
    }
  };
  ws.onclose = () => {
    if (!state.finished) renderWait('Mất kết nối — thử reload.');
  };
}

function renderWait(text = 'Đang chờ GV bắt đầu…') {
  root.innerHTML = `
    <div class="stage">
      <div class="head">
        <div class="name">${esc(state.name)}</div>
        <div class="score">Điểm: <b>${state.score}</b></div>
      </div>
      <div class="wait-card">
        <div class="spin"></div>
        <div class="lg">${esc(text)}</div>
        <div class="sub">PIN: ${state.pin}</div>
      </div>
    </div>
  `;
}

function renderQuestion() {
  const q = state.currentQ;
  root.innerHTML = `
    <div class="stage">
      <div class="head">
        <div class="name">${esc(state.name)} · Câu ${q.index+1}/${q.total}</div>
        <div class="score">Điểm: <b>${state.score}</b></div>
      </div>
      <div class="opts-grid">
        ${q.options.map((o, i) => `
          <button class="opt-btn" data-i="${i}">${String.fromCharCode(65+i)}</button>
        `).join('')}
      </div>
    </div>
  `;
  root.querySelectorAll('.opt-btn').forEach(b => {
    b.addEventListener('click', () => {
      root.querySelectorAll('.opt-btn').forEach(x => x.disabled = true);
      state.ws.send(JSON.stringify({ type: 'answer', opt: Number(b.dataset.i) }));
    });
  });
}

function renderFeedback(correct) {
  root.innerHTML = `
    <div class="stage">
      <div class="head">
        <div class="name">${esc(state.name)}</div>
        <div class="score">Điểm: <b>${state.score}</b></div>
      </div>
      <div class="feedback ${correct?'right':'wrong'}">
        <div class="emo">${correct?'✓':'✗'}</div>
        <h3>${correct?'Đúng rồi!':'Chưa đúng'}</h3>
        ${correct ? `<div class="score-chg">+ điểm (đúng + thưởng tốc độ)</div>` : ''}
        <div style="color:var(--text-soft);margin-top:10px">Đợi câu kế tiếp…</div>
      </div>
    </div>
  `;
}

function renderInterstitial(q) {
  // Cho HS xem rank của mình
  const me = q.leaderboard.findIndex(p => p.name === state.name) + 1;
  root.innerHTML = `
    <div class="stage">
      <div class="head">
        <div class="name">${esc(state.name)}</div>
        <div class="score">Điểm: <b>${state.score}</b></div>
      </div>
      <div class="wait-card">
        <div class="lg" style="font-size:28px;color:var(--accent)">Hạng #${me || '-'}</div>
        <div class="sub">trên ${q.leaderboard.length} người</div>
        <div class="spin" style="margin-top:20px"></div>
        <div class="sub">Chờ câu kế tiếp…</div>
      </div>
    </div>
  `;
}

function renderEnd(msg) {
  const me = msg.leaderboard.findIndex(p => p.name === state.name) + 1;
  const top3 = msg.leaderboard.slice(0, 3);
  root.innerHTML = `
    <div class="stage">
      <div class="end-card">
        <div class="trophy">${me===1?'🥇':me===2?'🥈':me===3?'🥉':'🎮'}</div>
        <h2 style="font-size:30px">Em xếp #${me || '-'}!</h2>
        <p style="color:var(--text-soft)">Điểm: <b style="color:var(--good);font-size:24px">${state.score}</b></p>
        <div style="margin-top:30px;text-align:left;max-width:340px;margin:30px auto 0">
          <div style="font-size:11px;letter-spacing:1px;color:var(--text-soft);font-weight:700;text-transform:uppercase;margin-bottom:10px">Top 3</div>
          ${top3.map((p, i) => `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:rgba(255,255,255,.05);border-radius:10px;margin:4px 0">
              <span style="font-size:20px">${['🥇','🥈','🥉'][i]}</span>
              <span style="flex:1;font-weight:700">${esc(p.name)}</span>
              <span style="color:var(--accent);font-weight:800">${p.score}</span>
            </div>
          `).join('')}
        </div>
        <a href="/live-quiz/join" style="display:inline-block;margin-top:30px;color:var(--accent);text-decoration:none;font-weight:700">+ Vào quiz khác →</a>
      </div>
    </div>
  `;
}

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

renderForm();
