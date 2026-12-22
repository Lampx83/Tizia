const $=s=>document.querySelector(s);
const dom=$('#domain'), iframe=$('#canvas'), ta=$('#json'), toastEl=$('#toast');
let csrfToken=null;

// ── Tabs ──
document.querySelectorAll('.tab-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p=>p.classList.remove('active'));
    btn.classList.add('active');
    $('#tab-'+btn.dataset.tab).classList.add('active');
  });
});

// ── Palette ──
let paletteModels=[], placeKind='building', placingCard=null;

function setKind(k, el){
  placeKind=k;
  document.querySelectorAll('.kind-btn').forEach(b=>b.classList.remove('active'));
  el.classList.add('active');
  renderPalette($('#palSearch').value);
}

async function loadPalette(){
  try{
    const r=await fetch('/api/campus-models',{credentials:'same-origin'});
    if(!r.ok) throw new Error(r.status);
    const j=await r.json();
    paletteModels=[...(j.suburban||[]),...(j.kay||[])];
    renderPalette('');
  }catch(e){ $('#palGrid').textContent='Lỗi tải palette: '+e.message; }
}

function renderPalette(q){
  const search=(q||'').toLowerCase();
  const models=paletteModels.filter(m=>{
    if(search && !m.name.toLowerCase().includes(search) && !m.key.toLowerCase().includes(search)) return false;
    return true;
  });
  if(!models.length){ $('#palGrid').innerHTML='<div style="color:var(--muted);padding:20px;text-align:center;">Không tìm thấy</div>'; return; }
  // Nhóm theo pack
  const byPack={};
  for(const m of models){ (byPack[m.pack]||(byPack[m.pack]=[])).push(m); }
  const packLabels={sub:'Kenney Suburban', kay:'KayKit'};
  let html='';
  for(const [pack,items] of Object.entries(byPack)){
    html+=`<div class="pack-label">${packLabels[pack]||pack} (${items.length})</div><div class="model-grid">`;
    for(const m of items){
      html+=`<div class="model-card" data-key="${m.key}" data-url="${m.url}" data-name="${m.name}" data-pack="${m.pack}" title="${m.name}">
        <canvas id="thumb_${m.key.replace(/[^a-z0-9]/gi,'_')}" width="90" height="60"></canvas>
        <div class="mc-name">${m.name}</div>
      </div>`;
    }
    html+='</div>';
  }
  $('#palGrid').innerHTML=html;
  // Click handler
  $('#palGrid').querySelectorAll('.model-card').forEach(card=>{
    card.addEventListener('click',()=>startPlace(card));
  });
  // Render thumbnails via iframe's Three.js (nếu iframe đã load)
  requestAnimationFrame(()=>renderThumbs(models));
}

function renderThumbs(models){
  const w=iframe.contentWindow;
  if(!w||!w.__rerenderBuilding) return;
  // Stagger requests để không flood iframe với 40 load đồng thời
  models.forEach((m, i)=>{
    const canvasId='thumb_'+m.key.replace(/[^a-z0-9]/gi,'_');
    const thumbCanvas=document.getElementById(canvasId);
    if(!thumbCanvas||thumbCanvas._rendered) return;
    setTimeout(()=>w.postMessage({type:'campus-cmd-thumb', url:m.url, canvasId},'*'), i*40);
  });
}

// Thêm handler thumb response vào listen messages
function handleThumb(m){
  const c=document.getElementById(m.canvasId);
  if(!c) return;
  const img=new Image(); img.onload=()=>{ c.getContext('2d').drawImage(img,0,0,c.width,c.height); c._rendered=true; };
  img.src=m.dataUrl;
}

// Auto-detect kind từ tên model: fence/path/driveway/planter/tree → decor; còn lại → building
function autoKind(name, url){
  return /fence|path|driveway|planter|tree/i.test(name+url) ? 'decor' : 'building';
}

function startPlace(card){
  if(placingCard) placingCard.classList.remove('placing');
  placingCard=card; card.classList.add('placing');
  // Auto-switch kind based on model name
  const detected = autoKind(card.dataset.name, card.dataset.url);
  if(detected !== placeKind){
    const btn = document.querySelector(`.kind-btn[data-kind="${detected}"]`);
    if(btn) setKind(detected, btn);
  }
  const opts={type:'campus-cmd-place', url:card.dataset.url, pack:card.dataset.pack, name:card.dataset.name, kind:placeKind};
  iframe.contentWindow?.postMessage(opts,'*');
  $('#placingBanner').style.display='';
  $('#placingName').textContent=card.dataset.name+` (${placeKind==='building'?'Toà nhà':'Trang trí'})`;
  document.querySelector('.tab-btn[data-tab="inspector"]').click();
  toast(`🎯 Click vào map để đặt "${card.dataset.name}" — Esc để huỷ`,'ok');
}

function cancelPlace(){
  if(placingCard){ placingCard.classList.remove('placing'); placingCard=null; }
  iframe.contentWindow?.postMessage({type:'campus-cmd-cancel-place'},'*');
  $('#placingBanner').style.display='none';
}

$('#palSearch').addEventListener('input',e=>renderPalette(e.target.value));

function toast(msg, kind='ok'){ toastEl.textContent=msg; toastEl.className='toast show '+kind; clearTimeout(toast._t); toast._t=setTimeout(()=>toastEl.classList.remove('show'),2200); }
function reloadIframe(){ iframe.src=`/khung/khuon-vien-sua?domain=${dom.value}&edit=1&_t=${Date.now()}`; setDirty(false); closeInspector(); }
function setDirty(on){ $('#dirtyDot').style.display = on ? '' : 'none'; if(on) recordChange(); }

// ── Undo/Redo history ──────────────────────────────────────────────────────
// Snapshot full CAMPUSES[domain] sau mỗi thay đổi (debounce 250ms để drag
// liên tục chỉ tính 1 bước). Undo/Redo ghi state vào sessionStorage rồi reload
// iframe — iframe đọc và áp dụng trước khi fetch server (xem b-iso-canvas.html).
let _past = [], _future = [], _lastSnap = null, _applyingHistory = false, _snapTimer = null;
const HISTORY_LIMIT = 80;
function takeSnap(){
  try{
    const w = iframe.contentWindow;
    if(!w || !w.CAMPUSES || !w.CAMPUSES[dom.value]) return null;
    return JSON.parse(JSON.stringify(w.CAMPUSES[dom.value]));
  }catch{ return null; }
}
function updateUndoUI(){
  $('#undoBtn').disabled = _past.length === 0;
  $('#redoBtn').disabled = _future.length === 0;
  $('#undoBtn').title = `Undo (Ctrl+Z) — còn ${_past.length} bước`;
  $('#redoBtn').title = `Redo (Ctrl+Shift+Z) — còn ${_future.length} bước`;
}
function recordChange(){
  if(_applyingHistory) return;
  clearTimeout(_snapTimer);
  _snapTimer = setTimeout(()=>{
    const cur = takeSnap();
    if(!cur) return;
    if(!_lastSnap){ _lastSnap = cur; return; }
    if(JSON.stringify(cur) === JSON.stringify(_lastSnap)) return;
    _past.push(_lastSnap);
    if(_past.length > HISTORY_LIMIT) _past.shift();
    _lastSnap = cur;
    _future = [];
    updateUndoUI();
  }, 250);
}
function applyHistory(state){
  _applyingHistory = true;
  try{ sessionStorage.setItem('campus-pending-state:'+dom.value, JSON.stringify(state)); }catch(e){ toast('Lỗi lưu state: '+e.message,'bad'); _applyingHistory=false; return; }
  _lastSnap = state;
  reloadIframe();
  // _applyingHistory sẽ tắt khi iframe gửi campus-ready
}
function doUndo(){
  if(!_past.length) return;
  _future.push(_lastSnap);
  const target = _past.pop();
  applyHistory(target);
  toast(`↺ Hoàn tác — còn ${_past.length} bước`, 'ok');
  updateUndoUI();
}
function doRedo(){
  if(!_future.length) return;
  _past.push(_lastSnap);
  const target = _future.pop();
  applyHistory(target);
  toast(`↻ Làm lại — còn ${_future.length} bước`, 'ok');
  updateUndoUI();
}
function resetHistory(){ _past=[]; _future=[]; _lastSnap=null; updateUndoUI(); }
function closeInspector(){
  $('#inspector').style.display='none';
  $('#inspectorDecor').style.display='none';
  $('#inspectorEmpty').style.display='';
  currentIdx=-1; currentDecorIdx=-1;
}
let currentDecorIdx=-1;

function openDecorInspector(idx, item){
  currentDecorIdx=idx; currentIdx=-1;
  $('#inspectorEmpty').style.display='none';
  $('#inspector').style.display='none';
  $('#inspectorDecor').style.display='';
  $('#dName').textContent=item.k||'(decor)';
  $('#dPos').textContent=`gx:${item.gx} gy:${item.gy}  ·  idx ${idx}`;
  $('#dRotVal').textContent=(item.rot||0)+'°';
  $('#dScale').value=item.s||1;
  $('#dPin').value=item.pin||'#94a3b8';
}

function openInspector(idx, item){
  currentIdx=idx; currentDecorIdx=-1;
  $('#inspectorEmpty').style.display='none';
  $('#inspectorDecor').style.display='none';
  $('#inspector').style.display='';
  $('#iEmoji').textContent=item.emoji||'🏢';
  $('#iName').textContent=item.name||'(không tên)';
  $('#iId').textContent='#'+(item.id||'?')+'  ·  idx '+idx;
  $('#fName').value=item.name||'';
  $('#fEmoji').value=item.emoji||'';
  $('#fGx').value=item.gx??0;
  $('#fGy').value=item.gy??0;
  $('#fScale').value=item.s??1;
  $('#bRotVal').textContent=(((item.rot||0)%360+360)%360)+'°';
  $('#fPin').value=item.pin||'#c0392b';
  $('#fFlag').checked=!!item.flag;
}
let currentIdx=-1;
function sendCmd(key,value){
  if(currentIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-set', idx:currentIdx, key, value},'*');
  setDirty(true);
}

async function loadCsrf(){
  try{ const r=await fetch('/api/csrf',{credentials:'same-origin'}); if(r.ok){ const j=await r.json(); csrfToken=j.token||j.csrfToken||null; } }catch{}
}

async function loadFromServer(){
  try{
    const r=await fetch(`/api/campus-layout/${dom.value}`,{credentials:'same-origin'});
    const j=await r.json();
    ta.value = j.layout ? JSON.stringify(j.layout,null,2) : '';
    toast(j.layout ? 'Đã tải override hiện tại' : 'Chưa có override — đang dùng default','ok');
  }catch(e){ toast('Lỗi tải: '+e.message,'bad'); }
}

async function saveOverride(){
  let layout;
  // Ưu tiên đọc state hiện tại từ iframe (đã có drag/edit) — fallback textarea
  const w=iframe.contentWindow;
  if(w && w.CAMPUSES && w.CAMPUSES[dom.value]){
    layout = JSON.parse(JSON.stringify(w.CAMPUSES[dom.value]));   // deep clone
  } else if(ta.value.trim()){
    try{ layout=JSON.parse(ta.value); }catch(e){ return toast('JSON sai cú pháp: '+e.message,'bad'); }
  } else { return toast('Không có gì để lưu','bad'); }
  try{
    const r=await fetch(`/api/admin/campus-layout/${dom.value}`,{
      method:'POST', credentials:'same-origin',
      headers:{'Content-Type':'application/json', ...(csrfToken?{'x-csrf-token':csrfToken}:{})},
      body:JSON.stringify({layout})
    });
    const j=await r.json();
    if(!r.ok) return toast('Lỗi: '+(j.message||j.error),'bad');
    toast('💾 Đã lưu — đang reload map','ok');
    setDirty(false);
    reloadIframe();
  }catch(e){ toast('Lỗi: '+e.message,'bad'); }
}

async function resetOverride(){
  if(!confirm(`Xoá override cho "${dom.value}" và quay về default?`)) return;
  try{
    const r=await fetch(`/api/admin/campus-layout/${dom.value}`,{
      method:'DELETE', credentials:'same-origin',
      headers:csrfToken?{'x-csrf-token':csrfToken}:{}
    });
    const j=await r.json();
    if(!r.ok) return toast('Lỗi: '+(j.message||j.error),'bad');
    toast('↶ Đã reset về default','ok');
    ta.value=''; reloadIframe();
  }catch(e){ toast('Lỗi: '+e.message,'bad'); }
}

async function exportEffective(){
  // Lấy C từ iframe (CAMPUSES[domain] đã merged override)
  try{
    const w=iframe.contentWindow;
    if(!w || !w.CAMPUSES) return toast('Iframe chưa load xong — đợi vài giây rồi thử lại','bad');
    const C=w.CAMPUSES[dom.value];
    if(!C) return toast('Không tìm thấy CAMPUSES['+dom.value+']','bad');
    const json=JSON.stringify(C,null,2);
    const blob=new Blob([json],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=`campus-${dom.value}.json`; a.click();
    URL.revokeObjectURL(a.href);
    toast('⤓ Đã tải file JSON','ok');
  }catch(e){ toast('Lỗi export: '+e.message,'bad'); }
}

function importFile(file){
  const fr=new FileReader();
  fr.onload=()=>{ ta.value=fr.result; toast('📁 Đã đọc file — bấm Save để áp dụng','ok'); };
  fr.onerror=()=>toast('Lỗi đọc file','bad');
  fr.readAsText(file);
}

dom.addEventListener('change',()=>{ resetHistory(); reloadIframe(); loadFromServer(); });
$('#reloadIframe').addEventListener('click', reloadIframe);
$('#save').addEventListener('click', saveOverride);
$('#undoBtn').addEventListener('click', doUndo);
$('#redoBtn').addEventListener('click', doRedo);
// Keyboard: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z = redo. Bỏ qua khi đang gõ vào input.
window.addEventListener('keydown', e=>{
  const tag = (e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='textarea'||tag==='select') return;
  const mod = e.metaKey || e.ctrlKey;
  if(mod && e.key.toLowerCase()==='z'){
    e.preventDefault();
    if(e.shiftKey) doRedo(); else doUndo();
  } else if(mod && e.key.toLowerCase()==='y'){
    e.preventDefault();
    doRedo();
  }
});
$('#reset').addEventListener('click', resetOverride);
$('#downloadDefault').addEventListener('click', exportEffective);
$('#loadFromServer').addEventListener('click', loadFromServer);
$('#pickFile').addEventListener('click',()=>$('#file').click());
$('#file').addEventListener('change',e=>{ const f=e.target.files?.[0]; if(f) importFile(f); e.target.value=''; });

// ── Inspector building ──
$('#fName').addEventListener('input', e=>sendCmd('name', e.target.value));
$('#fEmoji').addEventListener('input', e=>sendCmd('emoji', e.target.value));
$('#fGx').addEventListener('input', e=>sendCmd('gx', Number(e.target.value)));
$('#fGy').addEventListener('input', e=>sendCmd('gy', Number(e.target.value)));
$('#fScale').addEventListener('input', e=>sendCmd('s', Number(e.target.value)));
$('#fPin').addEventListener('input', e=>sendCmd('pin', e.target.value));
$('#fFlag').addEventListener('change', e=>sendCmd('flag', e.target.checked));

// Nút xoay building
$('#bRotCW').addEventListener('click',()=>{
  if(currentIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-set', idx:currentIdx, key:'rot-delta', value:90},'*');
  // Không cần sendCmd vì rot-delta xử lý riêng
  setDirty(true);
});
$('#bRotCCW').addEventListener('click',()=>{
  if(currentIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-set', idx:currentIdx, key:'rot-delta', value:-90},'*');
  setDirty(true);
});

$('#iDelete').addEventListener('click', ()=>{
  if(currentIdx<0) return;
  if(!confirm('Xoá toà nhà này khỏi map?')) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-delete', idx:currentIdx},'*');
  closeInspector(); setDirty(true);
});

// ── Inspector decor ──
$('#dRotCW').addEventListener('click',()=>{
  if(currentDecorIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-rotate-decor', idx:currentDecorIdx, delta:90},'*');
  setDirty(true);
});
$('#dRotCCW').addEventListener('click',()=>{
  if(currentDecorIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-rotate-decor', idx:currentDecorIdx, delta:-90},'*');
  setDirty(true);
});
// Pin màu decor
function sendDecorCmd(key, value){
  if(currentDecorIdx<0) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-set-decor', idx:currentDecorIdx, key, value},'*');
  setDirty(true);
}
$('#dScale').addEventListener('input', e=>sendDecorCmd('s', Number(e.target.value)));
$('#dPin').addEventListener('input', e=>sendDecorCmd('pin', e.target.value));
$('#dPinClear').addEventListener('click',()=>{ sendDecorCmd('pin', null); $('#dPin').value='#94a3b8'; });

// Zoom buttons
$('#zoomIn').addEventListener('click',()=>{ iframe.contentWindow?.__zoomIn?.(); });
$('#zoomOut').addEventListener('click',()=>{ iframe.contentWindow?.__zoomOut?.(); });
$('#zoomReset').addEventListener('click',()=>{ iframe.contentWindow?.__zoomReset?.(); $('#zoomVal').textContent='100%'; });

$('#dDelete').addEventListener('click',()=>{
  if(currentDecorIdx<0) return;
  if(!confirm('Xoá item này khỏi map?')) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-delete-decor', idx:currentDecorIdx},'*');
  closeInspector(); setDirty(true);
});

// ── Iframe → admin (select, move, delete, rotate, dirty) ──
window.addEventListener('message', e=>{
  const m=e.data; if(!m || !m.type) return;
  if(m.type==='campus-ready'){
    // Iframe đã load xong → trigger render thumbnail cho toàn bộ palette
    if(paletteModels.length) renderThumbs(paletteModels);
    // Snapshot baseline cho undo/redo. Nếu đang apply history thì không reset stack.
    setTimeout(()=>{
      if(_applyingHistory){
        _applyingHistory = false;
        _lastSnap = takeSnap() || _lastSnap;
      } else {
        _lastSnap = takeSnap();
      }
      updateUndoUI();
    }, 150);
  } else if(m.type==='campus-select'){
    openInspector(m.idx, m.item);
  } else if(m.type==='campus-select-decor'){
    openDecorInspector(m.idx, m.item);
  } else if(m.type==='campus-deselect'){
    closeInspector();
  } else if(m.type==='campus-move'){
    setDirty(true);
    if(currentIdx===m.idx){ $('#fGx').value=m.gx; $('#fGy').value=m.gy; }
    toast(`📍 ${m.item.emoji||''} ${m.item.name||''}: (${m.gx}, ${m.gy})`,'ok');
  } else if(m.type==='campus-rotate'){
    setDirty(true);
    if(currentIdx===m.idx) $('#bRotVal').textContent=m.rot+'°';
    toast(`↻ ${m.item.emoji||''} xoay ${m.rot}°`,'ok');
  } else if(m.type==='campus-decor-rotate'){
    setDirty(true);
    if(currentDecorIdx===m.idx) $('#dRotVal').textContent=m.rot+'°';
    toast(`↻ ${m.k} xoay ${m.rot}°`,'ok');
  } else if(m.type==='campus-delete'){
    setDirty(true); closeInspector();
    toast(`🗑️ Đã xoá ${m.item.emoji||''} ${m.item.name||''}`,'ok');
  } else if(m.type==='campus-decor-move'){
    setDirty(true);
    if(currentDecorIdx===m.idx){ $('#dPos').textContent=`gx:${m.gx} gy:${m.gy}  ·  idx ${m.idx}`; }
    toast(`📍 ${m.k} → (${m.gx}, ${m.gy})`,'ok');
  } else if(m.type==='campus-facility-move'){
    setDirty(true);
    toast(`📍 ${m.emoji||''} ${m.name||m.id||'facility'} → (${m.gx}, ${m.gy})`,'ok');
  } else if(m.type==='campus-field-move'){
    setDirty(true);
    const pos = (m.cx!=null) ? `cx:${m.cx} cy:${m.cy}` : `gx:${m.gx} gy:${m.gy}`;
    toast(`📍 ${m.ftype} → (${pos})`,'ok');
  } else if(m.type==='campus-placed'){
    setDirty(true);
    if(placingCard){ placingCard.classList.remove('placing'); placingCard=null; }
    $('#placingBanner').style.display='none';
    toast(`✅ Đã đặt "${m.item?.name||m.k||''}" — drag để tinh chỉnh vị trí`,'ok');
  } else if(m.type==='campus-place-cancelled'){
    if(placingCard){ placingCard.classList.remove('placing'); placingCard=null; }
    $('#placingBanner').style.display='none';
  } else if(m.type==='campus-thumb'){
    handleThumb(m);
  } else if(m.type==='campus-zoom'){
    $('#zoomVal').textContent=m.zoom+'%';
  } else if(m.type==='campus-dirty'){
    setDirty(true);
  }
});

// ── Wall mode (tường bao) ───────────────────────────────────────────────
let wallModeOn = false;
function startWallMode(){
  wallModeOn = true;
  $('#wallBanner').style.display = '';
  $('#wallStartBtn').textContent = '⏸ Dừng vẽ';
  $('#wallStartBtn').classList.remove('primary');
  iframe.contentWindow?.postMessage({type:'campus-cmd-wall-start'},'*');
  // Auto-switch sang tab Tường để thấy banner + danh sách realtime
  document.querySelector('.tab-btn[data-tab="walls"]').click();
}
function stopWallMode(){
  wallModeOn = false;
  $('#wallBanner').style.display = 'none';
  $('#wallStartBtn').textContent = '✏️ Bắt đầu vẽ';
  $('#wallStartBtn').classList.add('primary');
  iframe.contentWindow?.postMessage({type:'campus-cmd-wall-stop'},'*');
}
function toggleWallMode(){ wallModeOn ? stopWallMode() : startWallMode(); }
function clearAllWalls(){
  if(!confirm('Xoá toàn bộ tường bao trên map?')) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-wall-clear'},'*');
}
function deleteWallAt(idx){
  iframe.contentWindow?.postMessage({type:'campus-cmd-wall-delete', idx},'*');
}
function refreshWallList(){
  const w = iframe.contentWindow;
  const walls = (w && w.__getWalls) ? w.__getWalls() : [];
  $('#wallCount').textContent = `(${walls.length})`;
  if(!walls.length){
    $('#wallList').innerHTML = '<div style="opacity:.6;font-size:11.5px;padding:6px 0;">Chưa có tường nào.</div>';
    return;
  }
  $('#wallList').innerHTML = walls.map((wl,i)=>{
    const lenX = (wl.w||0).toFixed(1), lenY = (wl.d||0).toFixed(1);
    const orient = wl.w > wl.d ? '↔ ngang' : '↕ dọc';
    return `<div style="display:flex; align-items:center; gap:8px; padding:5px 6px; border:1px solid var(--border); border-radius:6px; margin-bottom:4px; background:var(--bg3);">
      <span style="flex:1; font-size:11.5px;">
        #${i} <b>${orient}</b> · <span style="color:var(--muted)">${wl.gx.toFixed(1)},${wl.gy.toFixed(1)} · ${lenX}×${lenY}</span>
      </span>
      <button class="btn" onclick="iframe.contentWindow?.postMessage({type:'campus-cmd-wall-select',idx:${i}},'*')" style="padding:3px 8px; font-size:11px;" title="Highlight">👁</button>
      <button class="btn bad" onclick="deleteWallAt(${i})" style="padding:3px 8px; font-size:11px;">🗑</button>
    </div>`;
  }).join('');
}
$('#wallStartBtn').addEventListener('click', toggleWallMode);
$('#wallClearBtn').addEventListener('click', clearAllWalls);

// Bắt sự kiện wall từ iframe → refresh list
window.addEventListener('message', e=>{
  const m=e.data; if(!m||!m.type) return;
  if (m.type==='campus-wall-added' || m.type==='campus-wall-deleted' || m.type==='campus-walls-cleared') {
    setDirty(true);
    refreshWallList();
    if (m.type==='campus-wall-added') toast(`🧱 Đã thêm tường #${m.idx} — tổng ${m.total}`, 'ok');
    else if (m.type==='campus-wall-deleted') toast(`🗑 Đã xoá tường #${m.idx}`, 'ok');
    else toast(`🗑 Đã xoá ${m.cleared} tường`, 'ok');
  } else if (m.type==='campus-wall-mode-stopped') {
    if (wallModeOn) {  // được iframe stop (do Esc trong canvas)
      wallModeOn = false;
      $('#wallBanner').style.display = 'none';
      $('#wallStartBtn').textContent = '✏️ Bắt đầu vẽ';
      $('#wallStartBtn').classList.add('primary');
    }
  } else if (m.type==='campus-wall-anchor') {
    toast(`📌 Điểm A: (${m.gx}, ${m.gy}) — click điểm B để tạo đoạn`, 'ok');
  }
});

// Khi iframe reload xong → refresh list
window.addEventListener('message', e=>{
  if (e.data?.type==='campus-ready') setTimeout(() => { refreshWallList(); refreshRoadList(); }, 200);
});

// ── Road mode (đường giao thông) ───────────────────────────────────────
let roadModeOn = false;
let roadKind = 'internal';
function startRoadMode(){
  roadModeOn = true;
  $('#roadBanner').style.display = '';
  $('#roadModeKindLbl').textContent = roadKind === 'main' ? 'lớn' : 'nội bộ';
  $('#roadStartBtn').textContent = '⏸ Dừng vẽ';
  $('#roadStartBtn').classList.remove('primary');
  iframe.contentWindow?.postMessage({type:'campus-cmd-road-start', kind:roadKind},'*');
  document.querySelector('.tab-btn[data-tab="roads"]').click();
}
function stopRoadMode(){
  roadModeOn = false;
  $('#roadBanner').style.display = 'none';
  $('#roadStartBtn').textContent = '✏️ Bắt đầu vẽ';
  $('#roadStartBtn').classList.add('primary');
  iframe.contentWindow?.postMessage({type:'campus-cmd-road-stop'},'*');
}
function toggleRoadMode(){ roadModeOn ? stopRoadMode() : startRoadMode(); }
function clearAllRoads(){
  if(!confirm('Xoá toàn bộ đường trên map?')) return;
  iframe.contentWindow?.postMessage({type:'campus-cmd-road-clear'},'*');
}
function deleteRoadAt(idx){
  iframe.contentWindow?.postMessage({type:'campus-cmd-road-delete', idx},'*');
}
function refreshRoadList(){
  const w = iframe.contentWindow;
  const roads = (w && w.__getRoads) ? w.__getRoads() : [];
  $('#roadCount').textContent = `(${roads.length})`;
  if(!roads.length){
    $('#roadList').innerHTML = '<div style="opacity:.6;font-size:11.5px;padding:6px 0;">Chưa có đường nào.</div>';
    return;
  }
  $('#roadList').innerHTML = roads.map((r,i)=>{
    const kindEmoji = r.kind === 'main' ? '🚗' : '🚲';
    const kindLabel = r.kind === 'main' ? 'lớn' : 'nội bộ';
    const orient = r.along === 'x' ? '↔ ngang' : '↕ dọc';
    const len = (Math.max(0, (r.hi||0)-(r.lo||0))).toFixed(1);
    return `<div style="display:flex; align-items:center; gap:8px; padding:5px 6px; border:1px solid var(--border); border-radius:6px; margin-bottom:4px; background:var(--bg3);">
      <span style="flex:1; font-size:11.5px;">
        ${kindEmoji} #${i} <b>${orient}</b> · <span style="color:var(--muted)">${kindLabel} · dài ${len}</span>
      </span>
      <button class="btn bad" onclick="deleteRoadAt(${i})" style="padding:3px 8px; font-size:11px;">🗑</button>
    </div>`;
  }).join('');
}
// Kind toggle
$('#rkInternal').addEventListener('click', () => {
  roadKind = 'internal';
  $('#rkInternal').classList.add('active'); $('#rkMain').classList.remove('active');
  if(roadModeOn){ // restart với kind mới
    iframe.contentWindow?.postMessage({type:'campus-cmd-road-stop'},'*');
    iframe.contentWindow?.postMessage({type:'campus-cmd-road-start', kind:roadKind},'*');
    $('#roadModeKindLbl').textContent = 'nội bộ';
  }
});
$('#rkMain').addEventListener('click', () => {
  roadKind = 'main';
  $('#rkMain').classList.add('active'); $('#rkInternal').classList.remove('active');
  if(roadModeOn){
    iframe.contentWindow?.postMessage({type:'campus-cmd-road-stop'},'*');
    iframe.contentWindow?.postMessage({type:'campus-cmd-road-start', kind:roadKind},'*');
    $('#roadModeKindLbl').textContent = 'lớn';
  }
});
$('#roadStartBtn').addEventListener('click', toggleRoadMode);
$('#roadClearBtn').addEventListener('click', clearAllRoads);

// Bắt sự kiện road từ iframe → refresh list + toast
window.addEventListener('message', e=>{
  const m=e.data; if(!m||!m.type) return;
  if (m.type==='campus-road-added' || m.type==='campus-road-deleted' || m.type==='campus-roads-cleared') {
    setDirty(true);
    refreshRoadList();
    if (m.type==='campus-road-added') toast(`🛣️ Đã thêm đường #${m.idx} (${m.road?.kind||''}) — tổng ${m.total}`, 'ok');
    else if (m.type==='campus-road-deleted') toast(`🗑 Đã xoá đường #${m.idx}`, 'ok');
    else toast(`🗑 Đã xoá ${m.cleared} đường`, 'ok');
  } else if (m.type==='campus-road-mode-stopped') {
    if (roadModeOn) {
      roadModeOn = false;
      $('#roadBanner').style.display = 'none';
      $('#roadStartBtn').textContent = '✏️ Bắt đầu vẽ';
      $('#roadStartBtn').classList.add('primary');
    }
  } else if (m.type==='campus-road-anchor') {
    toast(`📌 Điểm A: (${m.gx}, ${m.gy}) — click điểm B để tạo`, 'ok');
  }
});

// init
(async()=>{
  // Nếu URL có ?domain=... (vd link "✏️ Sửa campus" trên /school truyền domain
  // user đang xem) → set dropdown trước khi load để admin không phải chọn lại.
  const urlDomain = new URLSearchParams(location.search).get('domain');
  if (urlDomain && [...dom.options].some(o => o.value === urlDomain)) {
    dom.value = urlDomain;
  }
  await loadCsrf();
  reloadIframe();
  await loadFromServer();
  await loadPalette();
})();
