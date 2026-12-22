  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const LETTER = ['A','B','C','D','E','F'];
  let PASSAGES = [], cur = null, submitted = false;

  async function load() {
    try {
      const r = await fetch('/api/content/reading-en', { credentials: 'same-origin' });
      const data = await r.json();
      PASSAGES = (data.items || []).filter(p => p && Array.isArray(p.questions) && p.questions.length);
      renderList();
    } catch {
      $('#list').innerHTML = '<div class="err">Không tải được bài đọc — cần backend chạy.</div>';
    }
  }

  function renderList() {
    if (!PASSAGES.length) { $('#list').innerHTML = '<div class="err">Chưa có bài đọc nào.</div>'; return; }
    $('#list').innerHTML = PASSAGES.map((p, i) =>
      '<button class="pcard" data-i="' + i + '">' +
        '<div class="meta"><span class="lv">' + esc(p.level || '') + '</span>' +
        '<span class="qn">' + p.questions.length + ' câu hỏi</span></div>' +
        '<h3>' + esc(p.title || 'Bài đọc') + '</h3>' +
      '</button>').join('');
    document.querySelectorAll('.pcard').forEach(b => b.onclick = () => openPassage(+b.dataset.i));
  }

  function openPassage(i) {
    cur = PASSAGES[i]; submitted = false;
    $('#list').style.display = 'none';
    $('#reader').style.display = 'block';
    $('#scoreBox').style.display = 'none';
    $('#pTitle').textContent = cur.title || 'Bài đọc';
    $('#pText').textContent = cur.passage || '';
    $('#questions').innerHTML = cur.questions.map((q, qi) =>
      '<div class="q" id="q' + qi + '">' +
        '<div class="qt">' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
        (q.o || []).map((o, oi) =>
          '<label class="opt" data-q="' + qi + '" data-o="' + oi + '">' +
            '<input type="radio" name="q' + qi + '" value="' + oi + '" />' +
            '<span><b>' + LETTER[oi] + '.</b> ' + esc(o) + '</span>' +
          '</label>').join('') +
        '<div class="ex" id="ex' + qi + '">💡 ' + esc(q.ex || '') + '</div>' +
      '</div>').join('');
    $('#actionBar').innerHTML =
      '<button class="btn ghost" id="btnBack">← Bài khác</button>' +
      '<button class="btn primary" id="btnSubmit">Nộp bài</button>';
    $('#btnBack').onclick = backToList;
    $('#btnSubmit').onclick = submit;
    window.scrollTo(0, 0);
  }

  function backToList() {
    $('#reader').style.display = 'none';
    $('#list').style.display = 'grid';
    window.scrollTo(0, 0);
  }

  function submit() {
    if (submitted) return;
    submitted = true;
    let right = 0;
    cur.questions.forEach((q, qi) => {
      const picked = document.querySelector('input[name="q' + qi + '"]:checked');
      const pick = picked ? +picked.value : -1;
      if (pick === q.a) right++;
      // khoá + tô màu từng lựa chọn
      document.querySelectorAll('.opt[data-q="' + qi + '"]').forEach(op => {
        op.classList.add('locked');
        const oi = +op.dataset.o;
        const input = op.querySelector('input'); if (input) input.disabled = true;
        if (oi === q.a) op.classList.add('right');
        else if (oi === pick) op.classList.add('wrong');
      });
      $('#ex' + qi).classList.add('show');
    });
    const total = cur.questions.length;
    const pass = right >= Math.ceil(total * 0.6);
    const sb = $('#scoreBox');
    sb.innerHTML = '<div class="big ' + (pass ? 'good' : 'bad') + '">' + right + '/' + total + '</div>' +
      '<div style="color:var(--muted);font-size:13.5px;margin-top:4px">' +
      (pass ? '🎉 Tốt lắm! Bạn đọc hiểu khá chắc.' : '💪 Cố lên — xem lại phần giải thích bên dưới nhé.') + '</div>';
    sb.style.display = 'block';
    $('#actionBar').innerHTML =
      '<button class="btn ghost" id="btnBack2">← Bài khác</button>' +
      '<button class="btn primary" id="btnRetry">🔄 Làm lại bài này</button>';
    $('#btnBack2').onclick = backToList;
    $('#btnRetry').onclick = () => openPassage(PASSAGES.indexOf(cur));
    window.scrollTo(0, 0);
  }

  load();
