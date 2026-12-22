const $ = id => document.getElementById(id);
const LS = 'tizia:it:webplay';

const TEMPLATES = {
  hello: {
    html: '<h1>Xin chào Tizia 👋</h1>\n<p>Đây là trang web đầu tiên của bạn.</p>\n<button id="btn">Bấm tôi</button>',
    css: 'body { font-family: TiziaIcon,system-ui; text-align: center; padding: 40px; color: #1f2937; }\nh1 { color: #ec4899; }\nbutton { padding: 10px 20px; border: 0; border-radius: 8px; background: #38bdf8; color: #fff; font-weight: 700; cursor: pointer; }',
    js: "document.getElementById('btn').addEventListener('click', () => {\n  document.querySelector('p').textContent = 'Bạn vừa chạy JavaScript! 🎉';\n});"
  },
  card: {
    html: '<div class="card">\n  <div class="avatar">👩‍💻</div>\n  <h2>Nguyễn Văn A</h2>\n  <p>Sinh viên CNTT · Năm 2</p>\n  <span class="tag">JavaScript</span>\n  <span class="tag">Python</span>\n</div>',
    css: 'body { display:grid; place-items:center; min-height:100vh; margin:0; background:#0f172a; font-family:TiziaIcon,system-ui; }\n.card { background:#fff; border-radius:16px; padding:28px; width:240px; text-align:center; box-shadow:0 10px 30px rgba(0,0,0,.3); }\n.avatar { font-size:60px; }\n.tag { display:inline-block; background:#e0f2fe; color:#0369a1; font-size:12px; padding:4px 10px; border-radius:20px; margin:3px; }',
    js: '// Thẻ hồ sơ thuần HTML/CSS — thử đổi nội dung & màu sắc!'
  },
  button: {
    html: '<h2>Đổi màu nền</h2>\n<button id="b">Màu ngẫu nhiên</button>',
    css: 'body { font-family:TiziaIcon,system-ui; text-align:center; padding:50px; transition:background .3s; }\nbutton { padding:12px 22px; font-size:16px; border:0; border-radius:10px; background:#111827; color:#fff; cursor:pointer; }',
    js: "const colors = ['#fca5a5','#fcd34d','#86efac','#93c5fd','#c4b5fd','#f9a8d4'];\ndocument.getElementById('b').addEventListener('click', () => {\n  const c = colors[Math.floor(Math.random()*colors.length)];\n  document.body.style.background = c;\n});"
  },
  flex: {
    html: '<div class="row">\n  <div class="box">1</div>\n  <div class="box">2</div>\n  <div class="box">3</div>\n</div>',
    css: '.row { display:flex; gap:12px; justify-content:center; padding:40px; }\n.box { width:80px; height:80px; display:grid; place-items:center; font-size:24px; font-weight:800;\n  background:#38bdf8; color:#fff; border-radius:12px; }',
    js: '// Thử đổi justify-content: center / space-between / flex-end\n// hoặc thêm flex-wrap, align-items...'
  },
  todo: {
    html: '<h2>📝 Việc cần làm</h2>\n<input id="t" placeholder="Nhập việc..." />\n<button id="add">Thêm</button>\n<ul id="list"></ul>',
    css: 'body{font-family:TiziaIcon,system-ui;max-width:360px;margin:30px auto;} input{padding:8px;width:60%;} button{padding:8px 12px;} li{padding:6px;border-bottom:1px solid #eee;cursor:pointer;} li.done{text-decoration:line-through;opacity:.5;}',
    js: "const list=document.getElementById('list');\ndocument.getElementById('add').onclick=()=>{\n  const v=document.getElementById('t').value.trim(); if(!v)return;\n  const li=document.createElement('li'); li.textContent=v;\n  li.onclick=()=>li.classList.toggle('done');\n  list.appendChild(li); document.getElementById('t').value='';\n};"
  }
};

const DEFAULT = TEMPLATES.hello;

function load(){
  try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s){ $('html').value=s.html; $('css').value=s.css; $('js').value=s.js; return; } } catch(e){}
  apply(DEFAULT);
}
function apply(t){ $('html').value=t.html; $('css').value=t.css; $('js').value=t.js; save(); render(); }
function save(){ try { localStorage.setItem(LS, JSON.stringify({ html:$('html').value, css:$('css').value, js:$('js').value })); } catch(e){} }

function render(){
  const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${$('css').value}</style></head>`
    + `<body>${$('html').value}<script>try{${$('js').value}\n}catch(e){document.body.insertAdjacentHTML('beforeend','<pre style=\\'color:#b91c1c;font-family:monospace;white-space:pre-wrap\\'>⛔ '+e+'</pre>');}<\/script></body></html>`;
  $('preview').srcdoc = doc;
}

// tabs
document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.ed').forEach(e => e.classList.remove('active'));
  tab.classList.add('active');
  document.querySelector('.ed[data-l="' + tab.dataset.l + '"]').classList.add('active');
  document.querySelector('.ed.active textarea').focus();
}));

// Tab key → 2 spaces; debounced live render
let deb;
['html','css','js'].forEach(id => {
  const ta = $(id);
  ta.addEventListener('keydown', e => { if (e.key === 'Tab'){ e.preventDefault(); const s=ta.selectionStart,en=ta.selectionEnd;
    ta.value = ta.value.slice(0,s)+'  '+ta.value.slice(en); ta.selectionStart=ta.selectionEnd=s+2; } });
  ta.addEventListener('input', () => { save(); clearTimeout(deb); deb = setTimeout(render, 600); });
});

$('runBtn').addEventListener('click', render);
$('resetBtn').addEventListener('click', () => { if(confirm('Xoá hết code hiện tại?')){ apply({html:'',css:'',js:''}); } });
$('tpl').addEventListener('change', e => { const t = TEMPLATES[e.target.value]; if (t) apply(t); e.target.value=''; });
document.addEventListener('keydown', e => { if ((e.ctrlKey||e.metaKey) && e.key === 'Enter'){ e.preventDefault(); render(); } });
(function(){ const d=new URLSearchParams(location.search).get('domain'); if(d) $('back').href='/school?domain='+encodeURIComponent(d)+'#campus-hero'; })();

load(); render();
