let questions = [
  { text:'', options:['', ''], correct:0 },
  { text:'', options:['', ''], correct:0 },
  { text:'', options:['', ''], correct:0 },
];

function render() {
  const wrap = document.getElementById('qs');
  wrap.innerHTML = questions.map((q, i) => `
    <div class="q-item" data-i="${i}">
      <div class="q-num">${i+1}</div>
      <input class="q-text-input" placeholder="Nội dung câu hỏi" value="${esc(q.text)}" data-field="text">
      ${q.options.map((o, j) => `
        <div class="opt-row">
          <input type="radio" name="c-${i}" value="${j}" ${q.correct === j ? 'checked' : ''}>
          <input type="text" placeholder="Đáp án ${String.fromCharCode(65+j)}" value="${esc(o)}" data-opt="${j}">
          ${q.options.length > 2 ? `<button class="rm" data-rm-opt="${j}">×</button>` : ''}
        </div>
      `).join('')}
      <div class="q-actions">
        ${q.options.length < 6 ? `<button data-add-opt>+ Thêm đáp án</button>` : ''}
        ${questions.length > 3 ? `<button class="del" data-del-q>🗑 Xoá câu này</button>` : ''}
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.q-item').forEach(el => {
    const i = Number(el.dataset.i);
    el.querySelector('[data-field=text]').addEventListener('input', e => { questions[i].text = e.target.value; });
    el.querySelectorAll('[data-opt]').forEach(inp => {
      inp.addEventListener('input', e => { questions[i].options[Number(inp.dataset.opt)] = e.target.value; });
    });
    el.querySelectorAll('input[type=radio]').forEach(r => {
      r.addEventListener('change', () => { questions[i].correct = Number(r.value); });
    });
    el.querySelectorAll('[data-rm-opt]').forEach(b => {
      b.addEventListener('click', () => {
        const j = Number(b.dataset.rmOpt);
        questions[i].options.splice(j, 1);
        if (questions[i].correct >= questions[i].options.length) questions[i].correct = 0;
        render();
      });
    });
    el.querySelector('[data-add-opt]')?.addEventListener('click', () => {
      questions[i].options.push('');
      render();
    });
    el.querySelector('[data-del-q]')?.addEventListener('click', () => {
      questions.splice(i, 1);
      render();
    });
  });
}
render();

document.getElementById('add-q').addEventListener('click', () => {
  if (questions.length >= 15) return alert('Tối đa 15 câu');
  questions.push({ text:'', options:['', ''], correct:0 });
  render();
});

document.getElementById('pub').addEventListener('click', async () => {
  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('desc').value.trim();
  const subject_tag = document.getElementById('subject').value;
  const grade_tag = document.getElementById('grade').value;
  const msg = document.getElementById('msg');
  msg.innerHTML = '';

  if (!title) { msg.innerHTML = '<div class="msg err">Hãy nhập tên quest</div>'; return; }
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.text.trim()) { msg.innerHTML = `<div class="msg err">Câu ${i+1}: thiếu nội dung</div>`; return; }
    if (q.options.some(o => !o.trim())) {
      msg.innerHTML = `<div class="msg err">Câu ${i+1}: có đáp án để trống</div>`; return;
    }
  }

  try {
    const r = await fetch('/api/ugc/quests', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ title, description, subject_tag, grade_tag, questions }),
      credentials:'same-origin',
    });
    const data = await r.json();
    if (!r.ok) { msg.innerHTML = `<div class="msg err">Lỗi: ${esc(data.error || 'Không rõ')}</div>`; return; }
    msg.innerHTML = `<div class="msg ok">✓ Đăng thành công! Chuyển hướng…</div>`;
    setTimeout(() => location.href = '/ugc', 1200);
  } catch (e) {
    msg.innerHTML = `<div class="msg err">Lỗi mạng: ${esc(e.message)}</div>`;
  }
});

function esc(s) { return String(s||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
