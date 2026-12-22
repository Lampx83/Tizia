import * as G from '/js/gpp/crush.js?v=gpp0906a';
import { drugArt, groupIcon } from '/js/gpp/artwork.js?v=gpp0906a';
import { sfx, unlock, setMuted, isMuted } from '/js/gpp/sfx.js?v=gpp0906a';

const $ = id => document.getElementById(id);
const groups = G.buildGroups();
let level=1, score=0, trophies={g:0,s:0,b:0};
let board=null, cfg=null, collected=0, movesLeft=0;
let stat={byGroup:{},rx:0,otc:0,specials:0,score:0,unlocked:0};
const SAVE='pharma_crush_progress_v1';
// req #159: qua màn 10 (Crush hoặc Sort) là nhận chìa khóa cửa nhà thuốc — trang
// /tu-thuoc-mo-phong đọc prog.max > KEY_LEVEL từ localStorage này.
const KEY_LEVEL=10;
function loadProgress(){ try{ return JSON.parse(localStorage.getItem(SAVE))||{max:1,stars:{}}; }catch{ return {max:1,stars:{}}; } }
function saveProgress(p){ try{ localStorage.setItem(SAVE, JSON.stringify(p)); }catch{} }
let prog=loadProgress();
let sel=null, busy=false, breakMode=false, tools={shuffle:3,hint:3,break:2,time:2};
let cellSize=80, gapSize=7, lastCell=0;
const sleep = ms => new Promise(r=>setTimeout(r,ms));
function tileAt(r,c){
  for(const el of els.values()) if(+el.dataset.r===r && +el.dataset.c===c) return el;
  return null;
}

/* bong bóng nền */
(function(){ const b=$('bubbles');
  for(let i=0;i<14;i++){ const s=12+Math.random()*46, e=document.createElement('i');
    e.style.cssText=`left:${Math.random()*100}vw;width:${s}px;height:${s}px;
      animation-duration:${13+Math.random()*16}s;animation-delay:${-Math.random()*22}s`;
    b.appendChild(e); } })();

/* ---------- kích thước ---------- */
// Lưới cố định 5×5 trên mọi màn hình — ô đủ to để đọc tên thuốc.
function gridForScreen(){ return {r:5,c:5}; }
function fitBoard(){
  const wrap=document.querySelector('.center'), w=wrap.clientWidth;
  // trừ chiều cao thanh trạng thái (chỉ hiện trên màn nhỏ) để bàn cờ không tràn
  const chip=$('moChip');
  const chipH=(chip && getComputedStyle(chip).display!=='none') ? chip.offsetHeight+8 : 0;
  const h=wrap.clientHeight-chipH;
  if(w<80||h<80) return false;
  const small=innerWidth<=560;
  gapSize = small?5:7;
  const padW=small?16:44, padH=small?26:40;
  cellSize=Math.max(40, Math.floor(Math.min(
    (w-padW-gapSize*(G.COLS-1))/G.COLS, (h-padH-gapSize*(G.ROWS-1))/G.ROWS)));
  const bd=$('board');
  bd.style.gap=gapSize+'px';
  bd.style.gridTemplateColumns=`repeat(${G.COLS}, ${cellSize}px)`;
  bd.style.gridAutoRows=cellSize+'px';
  return true;
}
function nameFont(n){ return Math.max(7.2, Math.min(12.5, (cellSize-8)/(n.length*0.60))).toFixed(1); }
// req #145: ô đã mất icon thì không còn hình để nhìn, chữ phải to & rõ hơn hẳn.
// Tên dài (Ciprofloxacin, Clorpheniramin…) dùng hệ số chặt hơn rồi cho xuống
// dòng — thà tách dòng chứ TUYỆT ĐỐI không cắt cụt tên thuốc (đọc nhầm thuốc
// là lỗi chuyên môn, không phải lỗi thẩm mỹ).
// Tên dài được chèn một điểm ngắt <wbr> ở CHÍNH GIỮA rồi mới phóng to, nên khi
// phải xuống dòng thì chia đôi cân đối ("Clorphe / niramin") thay vì rơi lẻ một
// chữ cái ("Omeprazo / l"). Cỡ chữ tính theo NỬA dài nhất để nửa đó luôn vừa ô.
const BIG_SPLIT = 8;                       // từ 9 ký tự trở lên mới cần tách dòng
function nameHtmlBig(n){
  if (n.length <= BIG_SPLIT) return n;
  const h = Math.ceil(n.length / 2);
  return n.slice(0, h) + '<wbr>' + n.slice(h);
}
function nameFontBig(n){
  const longest = n.length <= BIG_SPLIT ? n.length : Math.ceil(n.length / 2);
  return Math.max(8.6, Math.min(15, (cellSize-8)/(longest*0.58))).toFixed(1);
}

/* ---------- vẽ ---------- */
// Mỗi hộp thuốc gắn với MỘT phần tử DOM suốt đời nó (khoá theo cell.id). Khi bàn
// đổi, ta chỉ đổi transform → trình duyệt tự trượt hộp tới chỗ mới. Không xoá và
// dựng lại DOM nên không còn nháy, và cú rơi là animation thật.
const els = new Map();          // cell.id -> element
const step = () => cellSize + gapSize;
function paintTile(el, cell){
  const nm=G.shortName(cell.drug), isRx=(cell.drug.keDon||'').startsWith('ETC');
  const hue = cfg.showColor ? cell.hex : '#93a3b8';   // tier 3: bỏ màu nhận diện nhóm
  el.style.setProperty('--gc',hue);
  const icoSize=Math.round(cellSize*0.40);
  // req #145: ô "nhớ bằng đầu" — icon nhóm MẤT HẲN (không tô xám cho mờ). Chỗ
  // trống nhường lại cho tên thuốc: chữ to hơn ~35% và đậm màu hơn để dễ đọc.
  const noIco = G.iconHidden(cfg, cell);
  const sp = cell.sp ? `<div class="spb" style="width:${Math.round(cellSize*0.40)}px;height:${Math.round(cellSize*0.40)}px;
      font-size:${Math.round(cellSize*0.25)}px">${G.SPECIAL_INFO[cell.sp].icon}</div>` : '';
  el.innerHTML=`<div class="box">
    <span class="rx">${isRx?'Rx':'OTC'}</span>
    ${noIco ? '' : `<div class="ico">${groupIcon(cell.group, hue, icoSize)}</div>`}
    <div class="nm" style="font-size:${noIco ? nameFontBig(nm) : nameFont(nm)}px">${noIco ? nameHtmlBig(nm) : nm}</div>
    <div class="dose" style="font-size:${Math.max(6.5,cellSize*(noIco?0.135:0.115)).toFixed(1)}px">${cell.drug.hamLuong||''}</div>
    ${sp}</div>`;
  el.classList.toggle('noico', noIco);
  if(cell.lock){
    el.style.setProperty('--lz', Math.round(cellSize*0.42)+'px');
    el.firstElementChild.insertAdjacentHTML('beforeend', `<span class="lockb">🔒</span>`);
  }
  el.dataset.sig=(cell.sp||'')+'|'+(cell.lock||0)+'|'+(cfg.showTag?1:0)+(cfg.showColor?1:0)+(G.iconHidden(cfg,cell)?'N':'')+'|'+cellSize;
  el.classList.toggle('locked', !!cell.lock);
  el.classList.toggle('sp', !!cell.sp);
  el.classList.toggle('rainbow', cell.sp==='rainbow');
  el.title=`${cell.drug.ten} — nhóm ${cell.group}`+(cell.sp?` · ${G.SPECIAL_INFO[cell.sp].name}: ${G.SPECIAL_INFO[cell.sp].desc}`:'');
}
/** Dựng lớp ô lõm tĩnh + đặt kích thước khung bàn. */
function layoutBoard(){
  const bd=$('board');
  let slots=bd.querySelector('.slots');
  if(!slots){ slots=document.createElement('div'); slots.className='slots'; bd.prepend(slots); }
  const w=G.COLS*cellSize+(G.COLS-1)*gapSize, h=G.ROWS*cellSize+(G.ROWS-1)*gapSize;
  bd.style.width=w+'px'; bd.style.height=h+'px';
  slots.style.gridTemplateColumns=`repeat(${G.COLS},${cellSize}px)`;
  slots.style.gridAutoRows=cellSize+'px';
  slots.style.gap=gapSize+'px';
  if(slots.children.length!==G.ROWS*G.COLS){
    slots.innerHTML='';
    for(let i=0;i<G.ROWS*G.COLS;i++){ const d=document.createElement('div'); d.className='slot'; slots.appendChild(d); }
  }
}
function render(){
  const bd=$('board'); layoutBoard();
  const seen=new Set(), st=step();
  for(let r=0;r<G.ROWS;r++) for(let c=0;c<G.COLS;c++){
    const cell=board[r][c]; if(!cell) continue;
    seen.add(cell.id);
    let el=els.get(cell.id);
    const sig=(cell.sp||'')+'|'+(cell.lock||0)+'|'+(cfg.showTag?1:0)+(cfg.showColor?1:0)+(G.iconHidden(cfg,cell)?'N':'')+'|'+cellSize;
    if(!el){
      el=document.createElement('div'); el.className='tile snap fresh';
      el.style.width=cellSize+'px'; el.style.height=cellSize+'px';
      paintTile(el,cell);
      el.style.transform=`translate(${c*st}px,${r*st}px)`;   // đặt đúng ô ngay
      bd.appendChild(el); els.set(cell.id,el);
      // hiệu ứng rơi chạy trên .box (CSS animation) — không phụ thuộc rAF nên
      // vẫn đúng khi trang mở ở tab nền.
      const box=el.firstElementChild;
      if(box) box.addEventListener('animationend',()=>el.classList.remove('fresh'),{once:true});
      setTimeout(()=>el.classList.remove('snap','fresh'),420);
    } else {
      if(el.dataset.sig!==sig) paintTile(el,cell);                    // chỉ vẽ lại khi thật sự đổi
      el.style.width=cellSize+'px'; el.style.height=cellSize+'px';
      el.style.transform=`translate(${c*st}px,${r*st}px)`;
    }
    el.dataset.r=r; el.dataset.c=c;
  }
  for(const [id,el] of [...els]) if(!seen.has(id)){ el.remove(); els.delete(id); }
  markSel();
}
/** Xoá sạch phần tử (đổi màn / đổi cỡ lưới). */
function resetTiles(){ els.forEach(el=>el.remove()); els.clear(); const s=$('board').querySelector('.slots'); if(s) s.remove(); }

/* ---------- HUD ---------- */
function starCount(){ return cfg.starAt.filter(v=>score>=v).length; }
const fmt = s => String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function hud(){
  $('lvl').textContent='LEVEL '+level+(cfg.boss?' ⚔️':'');
  $('score').textContent=score.toLocaleString('vi-VN');
  $('movesTop').textContent=movesLeft;
  stat.score=score;
  // danh sách mục tiêu
  const gl=$('goalList'); gl.innerHTML='';
  cfg.goals.forEach(g=>{
    const cur=Math.min(G.goalProgress(g,stat), g.need);
    const d=document.createElement('div');
    d.className='goal'+(cur>=g.need?' done':'');
    d.innerHTML=`<span class="gi">${G.goalIcon(g)}</span>
      <span class="gt">${G.goalLabel(g)}</span>
      <span class="gn">${cur}/${g.need}</span>`;
    gl.appendChild(d);
  });
  const gg=cfg.goalGroup;
  $('mName').textContent=gg.name; $('mDesc').textContent=G.groupDesc(gg.name);
  $('mDot').style.background=cfg.showColor?gg.hex:'#93a3b8';
  $('tG').textContent=trophies.g; $('tS').textContent=trophies.s; $('tB').textContent=trophies.b;
  const st=starCount(); [...$('stars').children].forEach((s,i)=>s.classList.toggle('on',i<st));
  for(const [k,id] of [['shuffle','Shuffle'],['hint','Hint'],['break','Break'],['time','Time']]){
    $('n'+id).textContent=tools[k]; $('t'+id).disabled=!tools[k]; }
  moChip();
}
function moChip(){ const el=$('moChip'); if(!el||!cfg) return;
  const g=cfg.goals[0], cur=Math.min(G.goalProgress(g,stat),g.need);
  const bg = cfg.showColor && g.group ? cfg.goalGroup.hex : '#64748b';
  el.innerHTML=`<span class="mg" style="background:${bg}">${G.goalIcon(g)} ${G.goalLabel(g)}</span>
    <b>${cur}/${g.need}</b><span class="mt">🎯 ${movesLeft}</span>`
    + (cfg.goals.length>1?`<span class="badge">+${cfg.goals.length-1}</span>`:''); }
function tipSay(t){ $('tipTx').textContent=t; }
/** Đánh dấu ô đang chọn mà KHÔNG vẽ lại bàn — vẽ lại sẽ thay thế phần tử đang
    giữ ngón tay, làm mất chuỗi sự kiện vuốt trên cảm ứng. */
function markSel(){
  els.forEach(t=>{
    const on = sel && +t.dataset.r===sel.r && +t.dataset.c===sel.c;
    t.classList.toggle('sel', !!on);
  });
}

/* ---------- hiệu ứng ---------- */
function fly(text,r,c){
  const bd=$('board'), t=tileAt(r,c); if(!t) return;
  const b=bd.getBoundingClientRect(), q=t.getBoundingClientRect();
  const s=document.createElement('div'); s.className='fly'; s.textContent=text;
  s.style.left=(q.left-b.left+q.width/2)+'px'; s.style.top=(q.top-b.top)+'px';
  bd.appendChild(s); setTimeout(()=>s.remove(),1060);
}
function sparks(r,c,hex){
  const bd=$('board'), t=tileAt(r,c); if(!t) return;
  const b=bd.getBoundingClientRect(), q=t.getBoundingClientRect();
  const x=q.left-b.left+q.width/2, y=q.top-b.top+q.height/2;
  for(let i=0;i<7;i++){ const s=document.createElement('div'); s.className='spark';
    const a=Math.random()*Math.PI*2, dist=28+Math.random()*38;
    s.style.cssText=`left:${x}px;top:${y}px;background:${i%2?hex:'#ffd452'};--dx:${Math.cos(a)*dist}px;--dy:${Math.sin(a)*dist}px`;
    bd.appendChild(s); setTimeout(()=>s.remove(),680); }
}
function beam(r,c,dir){
  const bd=$('board'), t=tileAt(r,c); if(!t) return;
  const b=bd.getBoundingClientRect(), q=t.getBoundingClientRect();
  const e=document.createElement('div'); e.className='beam'+(dir==='v'?' v':'');
  if(dir==='v'){ e.style.cssText=`left:${q.left-b.left+q.width/2-5}px;top:0;width:10px;height:${bd.clientHeight}px`; }
  else { e.style.cssText=`top:${q.top-b.top+q.height/2-5}px;left:0;height:10px;width:${bd.clientWidth}px`; }
  bd.appendChild(e); setTimeout(()=>e.remove(),520);
}
function comboFx(html){ const bd=$('board'); const e=document.createElement('div');
  e.className='comboFx'; e.innerHTML=html; bd.appendChild(e); setTimeout(()=>e.remove(),1180); }
function confetti(){ const cols=['#ffd452','#ff8a3d','#4fc172','#4fa3ee','#e5648c','#a855f7'];
  for(let i=0;i<80;i++){ const d=document.createElement('div'); d.className='confetti';
    d.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%cols.length]};
      animation-duration:${1.6+Math.random()*1.6}s;animation-delay:${Math.random()*.6}s;
      border-radius:${Math.random()<.5?'50%':'2px'}`;
    document.body.appendChild(d); setTimeout(()=>d.remove(),3800); } }

/* ---------- hoạt ảnh đổi chỗ ---------- */
async function animateSwap(a,b,revert){
  const ta=tileAt(a.r,a.c), tb=tileAt(b.r,b.c); if(!ta||!tb) return;
  const st=step();
  ta.classList.add('moving'); tb.classList.add('moving');
  ta.style.transform=`translate(${b.c*st}px,${b.r*st}px)`;
  tb.style.transform=`translate(${a.c*st}px,${a.r*st}px)`;
  await sleep(220);
  if(revert){                                   // không khớp → trượt về chỗ cũ
    ta.style.transform=`translate(${a.c*st}px,${a.r*st}px)`;
    tb.style.transform=`translate(${b.c*st}px,${b.r*st}px)`;
    ta.classList.add('nope'); tb.classList.add('nope');
    await sleep(240);
    ta.classList.remove('nope'); tb.classList.remove('nope');
  }
  ta.classList.remove('moving'); tb.classList.remove('moving');
}

/** Bong bóng giải thích ngắn ngay tại chỗ ghép sai (phản hồi sửa sai tức thì). */
function flashWrong(a,b,cellA,cellB){
  if(!cellA||!cellB||cellA.group===cellB.group) return;
  const bd=$('board'), t=tileAt(a.r,a.c); if(!t) return;
  const q=t.getBoundingClientRect(), z=bd.getBoundingClientRect();
  const e=document.createElement('div');
  e.className='wrongTip';
  e.innerHTML=`<b style="color:${cellA.hex}">${cellA.tag}</b> ≠ <b style="color:${cellB.hex}">${cellB.tag}</b>`;
  e.style.left=Math.min(Math.max(q.left-z.left+q.width/2,60), bd.clientWidth-60)+'px';
  e.style.top=(q.top-z.top-6)+'px';
  bd.appendChild(e); setTimeout(()=>e.remove(),1500);
}

/* ---------- vòng chơi ---------- */
function startLevel(lv){
  level=lv; cfg=G.levelConfig(level,groups);
  const g=gridForScreen(); G.setGrid(g.r,g.c);
  board=G.newBoard(cfg.pool);
  if(cfg.locked) G.placeLocks(board, cfg.locked);
  stat={byGroup:{},rx:0,otc:0,specials:0,score:0,unlocked:0};
  collected=0; sel=null; busy=false; breakMode=false;
  movesLeft=cfg.moves;
  resetTiles();                    // màn mới: dựng lại từ đầu
  fitBoard(); lastCell=cellSize; render(); hud(); tickUI();
  $('tierNote').textContent=G.tierNote(cfg);
  tipSay(cfg.tutorial
    ? 'Chạm 1 hộp rồi VUỐT sang hộp bên cạnh để đổi chỗ. Xếp 3 hộp cùng nhóm thành hàng là ăn điểm!'
    : (cfg.boss ? '⚔️ Màn thử thách: phải hoàn thành CẢ HAI mục tiêu!'
       : (cfg.locked ? '🔐 Có tủ kiểm soát đặc biệt bị khoá — ghép bộ 3 ngay tại tủ để mở.'
          : `Mục tiêu: ${G.goalLabel(cfg.goals[0])}.`)));
  armAutoHint();
}
/** Trừ 1 nước đi sau mỗi lần đổi chỗ hợp lệ; hết nước thì kết màn. */
function spendMove(){
  movesLeft=Math.max(0,movesLeft-1); tickUI(); hud();
  if(movesLeft<=3&&movesLeft>0) sfx.tick();
}
function tickUI(){ $('time').textContent=movesLeft;
  $('time').classList.toggle('warn',movesLeft<=5); moChip(); }

let autoHintT=null;
function armAutoHint(){
  clearTimeout(autoHintT);
  if(!cfg.autoHintMs) return;
  autoHintT=setTimeout(()=>{
    if(busy||!board) return;
    const h=G.findHint(board); if(!h) return;
    [[h.r1,h.c1],[h.r2,h.c2]].forEach(([r,c])=>{ const t=tileAt(r,c);
      if(t){ t.classList.add('hint'); setTimeout(()=>t.classList.remove('hint'),3200); } });
    tipSay('Gợi ý: thử đổi chỗ hai hộp đang nhấp nháy.');
    armAutoHint();
  }, cfg.autoHintMs);
}

/** Nổ 1 tập ô: hiệu ứng + tính điểm + cập nhật nhiệm vụ. */
function blastCells(clear, chain){
  let hasSpecial=false;
  // req #145: đếm ô đã MẤT ICON gợi ý trong cú ghép này — ghép trúng những ô đó
  // là nhớ được nhóm thuốc bằng đầu chứ không nhìn hình, nên thưởng điểm cao hơn.
  let memoryHits=0;
  for(const k of clear){
    const [r,c]=k.split(',').map(Number);
    const cell=board[r][c]; if(!cell) continue;
    if(G.iconHidden(cfg, cell)) memoryHits++;
    const t=tileAt(r,c); if(t) t.classList.add('pop');
    sparks(r,c,cell.hex);
    if(cell.lock && t){ t.classList.remove('pop'); t.classList.add('crack'); setTimeout(()=>t.classList.remove('crack'),420); }
    if(cell.sp){ hasSpecial=true;
      if(cell.sp==='row') beam(r,c,'h');
      else if(cell.sp==='col') beam(r,c,'v');
      else if(cell.sp==='bomb'){ beam(r,c,'h'); beam(r,c,'v'); } }
  }
  if(hasSpecial) sfx.boom(); else sfx.match(chain);
  const res=G.clearMatches(board, clear, cfg.pool);
  // cộng dồn số liệu của màn để chấm mọi kiểu mục tiêu
  for(const k in res.byGroup) stat.byGroup[k]=(stat.byGroup[k]||0)+res.byGroup[k];
  stat.rx+=res.rx; stat.otc+=res.otc; stat.unlocked+=res.unlocked;
  const mult=Math.min(chain,G.MAX_CHAIN);
  // Ô thường 20 điểm; ô đã mất icon 30 điểm (gấp rưỡi) — phần thưởng cho trí nhớ.
  const base=res.count*20 + memoryHits*10;
  const gained=base*mult;
  score+=gained;
  collected+=res.byGroup[cfg.goalGroup.name]||0;
  stat.score=score;
  if(res.unlocked) tipSay(`🔓 Đã mở ${res.unlocked} tủ kiểm soát đặc biệt!`);
  const top=Object.entries(res.byGroup).sort((a,b)=>b[1]-a[1])[0];
  if(top) tipSay(G.tipFor(top[0],res.drugs));
  const first=[...clear][0].split(',').map(Number);
  fly((chain>1?'COMBO +':'+')+gained+(memoryHits?' 🧠':''), first[0], first[1]);
  if(memoryHits) tipSay(`🧠 Nhớ giỏi! Ghép trúng ${memoryHits} hộp không còn icon — thưởng thêm ${memoryHits*10*mult} điểm.`);
  return res;
}

async function resolve(swapAt){
  busy=true; let chain=0;
  try{
  while(true){
    const plan=G.planMatches(board, chain===0?swapAt:null);
    if(!plan) break;
    chain++;
    if(chain>=2){
      comboFx(`${G.praiseFor(chain)}<br><span style="font-size:20px">chuỗi x${chain}</span>`);
      $('board').classList.add('shake'); setTimeout(()=>$('board').classList.remove('shake'),360);
    }
    blastCells(plan.clear, chain);
    $('cbX').textContent=Math.min(chain,G.MAX_CHAIN);
    $('cbBar').style.width=Math.min(100,chain/G.MAX_CHAIN*100)+'%';
    hud();
    await sleep(300);
    G.placeSpecials(board, plan.creates);
    if(plan.creates.length){ stat.specials+=plan.creates.length; sfx.special(); }
    const isLast = chain>=G.MAX_CHAIN;
    G.applyGravity(board,cfg.pool,isLast);
    if(isLast) G.settleNoMatch(board,cfg.pool);   // dừng chuỗi tại đây
    render(); sfx.drop(); hud();
    await sleep(330);
    if(isLast) break;
  }
  $('cbX').textContent=1; $('cbBar').style.width='0%';
  if(!G.hasValidMove(board)){ G.shuffleBoard(board,cfg.pool); render(); tipSay('Hết nước đi — bàn đã được xáo lại.'); }
  } catch(err){
    console.error('[pharma-crush] lỗi khi xử lý nước đi:', err);
    tipSay('Có trục trặc khi xử lý nước đi — bàn đã được dựng lại, bạn chơi tiếp nhé.');
    try{ resetTiles(); render(); }catch{}
  } finally {
    busy=false;                       // KHÔNG BAO GIỜ để cờ bận kẹt lại
  }
  stat.score=score;
  if(G.goalsDone(cfg.goals, stat)){ endLevel(true); return; }
  if(movesLeft<=0) endLevel(false);
}

/** Thực hiện 1 nước đi giữa 2 ô kề nhau. */
async function doMove(a,b){
  if(busy){ tipSay('Đang xử lý nước vừa rồi — chờ một chút nhé.'); return; }
  busy=true;
  try{
  const cellA=board[a.r][a.c], cellB=board[b.r][b.c];
  const ok = G.wouldMatch(board,a.r,a.c,b.r,b.c);
  await animateSwap(a,b,!ok);
  if(!ok){ sfx.wrong(); tipSay(G.wrongTip(cellA,cellB)); flashWrong(a,b,cellA,cellB); busy=false; return; } // ghép sai KHÔNG mất nước đi
  sfx.swap(); spendMove();
  const tmp=board[a.r][a.c]; board[a.r][a.c]=board[b.r][b.c]; board[b.r][b.c]=tmp;
  render();
  // đổi chỗ có vật phẩm đặc biệt → kích hoạt ngay
  let fired=null;
  for(const p of [a,b]){
    const cell=board[p.r][p.c];
    if(cell&&cell.sp){
      const other = (p===a? board[b.r][b.c] : board[a.r][a.c]);
      const cl=G.triggerSpecial(board,p.r,p.c, other&&other.group);
      if(cl&&cl.size){ fired = fired? new Set([...fired,...cl]) : cl; }
    }
  }
  if(fired){
    blastCells(fired,1); hud();
    await sleep(320);
    G.applyGravity(board,cfg.pool);
    render(); hud(); await sleep(330);
  }
  }catch(err){
    console.error('[pharma-crush] lỗi khi đổi chỗ:', err);
    tipSay('Có trục trặc khi đổi chỗ — bạn thử lại nước khác nhé.');
    try{ resetTiles(); render(); }catch{}
  }
  busy=false;
  await resolve({r:b.r,c:b.c});
  armAutoHint();
}

/* ---------- điều khiển: chạm/vuốt + click ---------- */
const bd=$('board');
let ptr=null;
bd.addEventListener('pointerdown', e=>{
  unlock();
  const t=e.target.closest('.tile'); if(!t||busy) return;
  const r=+t.dataset.r, c=+t.dataset.c;
  if(board[r][c] && board[r][c].lock && !breakMode){
    tipSay('🔒 Tủ kiểm soát đặc biệt đang khoá — hãy ghép bộ 3 ngay tại tủ để mở.'); return; }
  ptr={r,c,x:e.clientX,y:e.clientY,moved:false};
  if(breakMode) return;
  sel={r,c}; markSel(); sfx.tap();
});
addEventListener('pointermove', e=>{
  if(!ptr||ptr.moved||busy) return;
  const dx=e.clientX-ptr.x, dy=e.clientY-ptr.y;
  const th=Math.max(14, cellSize*0.3);
  if(Math.abs(dx)<th && Math.abs(dy)<th) return;
  ptr.moved=true;
  const dir = Math.abs(dx)>Math.abs(dy) ? (dx>0?[0,1]:[0,-1]) : (dy>0?[1,0]:[-1,0]);
  const nr=ptr.r+dir[0], nc=ptr.c+dir[1];
  sel=null; markSel();
  if(nr<0||nc<0||nr>=G.ROWS||nc>=G.COLS) return;
  doMove({r:ptr.r,c:ptr.c},{r:nr,c:nc});
});
addEventListener('pointerup', async e=>{
  if(!ptr) return;
  const wasMoved=ptr.moved, from={r:ptr.r,c:ptr.c}; ptr=null;
  if(wasMoved||busy) return;
  const el=document.elementFromPoint(e.clientX,e.clientY);
  const t=el&&el.closest&&el.closest('.tile'); if(!t) return;
  const r=+t.dataset.r, c=+t.dataset.c;
  if(breakMode){ breakMode=false; tools.break--; board[r][c]=null;
    G.applyGravity(board,cfg.pool); render(); hud(); sfx.boom(); tipSay('Đã loại bỏ 1 ô.'); await resolve(null); return; }
  // chạm ô thứ hai (cách chơi bằng 2 lần bấm)
  if(lastTap && (Math.abs(lastTap.r-r)+Math.abs(lastTap.c-c)===1)){
    const a=lastTap; lastTap=null; sel=null; markSel();
    await doMove(a,{r,c}); return;
  }
  lastTap={r,c};
});
let lastTap=null;
addEventListener('pointercancel',()=>{ ptr=null; });

/* ---------- công cụ ---------- */
$('tShuffle').onclick=async()=>{ if(!tools.shuffle||busy)return; tools.shuffle--; G.shuffleBoard(board,cfg.pool);
  render(); hud(); sfx.drop(); await resolve(null); };
$('tHint').onclick=()=>{ if(!tools.hint||busy)return; tools.hint--; hud();
  const h=G.findHint(board); if(!h){ tipSay('Không còn nước đi — hãy dùng Xáo trộn.'); return; }
  [[h.r1,h.c1],[h.r2,h.c2]].forEach(([r,c])=>{ const t=tileAt(r,c);
    if(t){ t.classList.add('hint'); setTimeout(()=>t.classList.remove('hint'),2800); } });
  tipSay('Đã tô sáng một cặp có thể ghép.'); };
$('tBreak').onclick=()=>{ if(!tools.break||busy)return; breakMode=true; sel=null; markSel(); tipSay('Chạm 1 ô bất kỳ để loại bỏ.'); };
$('tTime').onclick=()=>{ if(!tools.time||busy)return; tools.time--; movesLeft+=5; tickUI(); hud(); tipSay('+5 nước đi!'); };

/* ---------- modal ---------- */
function modal(html){ $('modal').innerHTML=html; $('mask').classList.add('show'); }
function closeModal(){ $('mask').classList.remove('show'); }
$('mask').addEventListener('click',e=>{ if(e.target===$('mask')) closeModal(); });

function endLevel(win){
  const st=starCount();
  if(win){
    prog.max=Math.max(prog.max, level+1);
    prog.stars[level]=Math.max(prog.stars[level]||0, st);
    saveProgress(prog);
  }
  if(win){ if(st===3)trophies.g++; else if(st===2)trophies.s++; else trophies.b++; confetti(); sfx.win(); }
  else sfx.lose();
  hud();
  const stars=[0,1,2].map(i=>`<span style="animation-delay:${i*.13}s;${i<st?'':'filter:grayscale(1);opacity:.28'}">★</span>`).join('');
  modal(`<h2>${win?'🎉 Hoàn thành Level '+level:'⏰ Hết giờ'}</h2>
    <div class="bigstars">${stars}</div>
    <p>${win?`Đã thu thập <b>${collected}/${cfg.target}</b> thuốc nhóm <b>${cfg.goalGroup.name}</b> trong ${cfg.moves-movesLeft} nước.`
            :`Hết nước đi — mới thu thập <b>${collected}/${cfg.target}</b>. Chơi lại thoải mái, không mất lượt.`}</p>
    <p>Điểm: <b style="font-size:20px;color:#12508f">${score.toLocaleString('vi-VN')}</b></p>
    <div class="tip" style="text-align:left;margin-top:12px"><div class="who">👩‍⚕️</div><div class="txt">
      <b>GHI NHỚ</b>${cfg.goalGroup.name}: ${G.groupDesc(cfg.goalGroup.name)}</div></div>
    ${win&&level===KEY_LEVEL?`<div class="tip" style="text-align:left;margin-top:12px;background:#fff4c8"><div class="who">🔑</div><div class="txt">
      <b>BẠN ĐÃ CÓ CHÌA KHÓA!</b>Sảnh tiền thực hành đã hoàn thành. Quay về cửa nhà thuốc và bấm vào cánh cửa để vào trong.</div></div>
    <button class="btn" id="mDoor" style="background:linear-gradient(180deg,#ffc93c,#e08c14)">🚪 Tới cửa nhà thuốc</button>`:''}
    <button class="btn" id="mNext">${win?'Level tiếp theo →':'Thử lại màn này'}</button>
    <button class="btn blue" id="mMap">🗺️ Bản đồ màn</button>
    <button class="btn gray" id="mHome2">Về trang thực hành</button>`);
  $('mMap').onclick=openMap;
  if($('mDoor')) $('mDoor').onclick=()=>location.href='/tu-thuoc-mo-phong';
  $('mNext').onclick=()=>{ tools={shuffle:3,hint:3,break:2,time:2}; closeModal(); startLevel(win?level+1:level); };
  $('mHome2').onclick=()=>location.href='/tu-thuoc-mo-phong';
}

function openMap(){
  const maxShow=Math.max(20, Math.ceil(prog.max/10)*10);
  let html='';
  for(let l=1;l<=maxShow;l++){
    const open=l<=prog.max, boss=l%7===0, st=prog.stars[l]||0;
    // req #144: màn CHƯA mở giờ vẫn bấm được — nhưng phải nhập mật khẩu mới vào.
    // Sinh viên không có mật khẩu thì vẫn đi tuần tự như cũ.
    html+=`<button class="lvbtn${boss?' boss':''}${open?'':' lock'}" data-lv="${l}"${open?'':' data-locked="1"'}>
      ${open?l:'🔒'+l}<span class="ss">${open?'★'.repeat(st)+'☆'.repeat(3-st):''}</span></button>`;
  }
  modal(`<h2>🗺️ Bản đồ màn chơi</h2>
    <p>Đã mở <b>${prog.max}</b> màn · ⚔️ là màn thử thách (mục tiêu kép)</p>
    <p style="font-size:13px;opacity:.8;margin:-4px 0 8px">🔒 Màn chưa mở vẫn chọn được nếu có mật khẩu của giảng viên.</p>
    <div class="lvgrid">${html}</div>
    <button class="btn gray" id="mClose2">Đóng</button>`);
  $('mClose2').onclick=closeModal;
  $('modal').querySelectorAll('.lvbtn[data-lv]').forEach(b=>b.onclick=()=>{
    const lv=+b.dataset.lv;
    if(b.dataset.locked) return askLevelPassword(lv);
    tools={shuffle:3,hint:3,break:2,time:2}; closeModal(); startLevel(lv);
  });
}

// Hỏi mật khẩu để mở thẳng một màn khoá. Mật khẩu do MÁY CHỦ kiểm
// (/api/gpp/unlock-level) nên không nằm trong mã nguồn trang này.
function askLevelPassword(lv){
  modal(`<h2>🔐 Mở Level ${lv}</h2>
    <p>Màn này chưa mở. Nhập mật khẩu của giảng viên để vào thẳng.</p>
    <input id="lvPw" type="password" inputmode="numeric" autocomplete="off" placeholder="Mật khẩu"
      style="width:100%;max-width:260px;padding:11px 13px;border-radius:11px;border:1px solid rgba(255,255,255,.25);
             background:rgba(0,0,0,.25);color:inherit;font:inherit;text-align:center;letter-spacing:2px" />
    <div id="lvPwErr" style="min-height:1.3em;color:#fca5a5;font-size:13px;margin:8px 0"></div>
    <button class="btn blue" id="lvPwGo">Mở màn</button>
    <button class="btn gray" id="lvPwBack">Quay lại</button>`);
  const inp=$('lvPw'), err=$('lvPwErr');
  inp.focus();
  const submit=async()=>{
    err.textContent='';
    try{
      const r=await fetch('/api/gpp/unlock-level',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({level:lv,password:inp.value})});
      if(!r.ok){ err.textContent=(await r.json().catch(()=>({}))).error||'Mật khẩu không đúng.'; inp.select(); return; }
      // Mở khoá tới màn này để lần sau vào thẳng, không phải nhập lại.
      prog.max=Math.max(prog.max, lv); saveProgress(prog);
      tools={shuffle:3,hint:3,break:2,time:2}; closeModal(); startLevel(lv);
    }catch{ err.textContent='Không kết nối được máy chủ để kiểm tra mật khẩu.'; }
  };
  $('lvPwGo').onclick=submit;
  inp.addEventListener('keydown',e=>{ if(e.key==='Enter') submit(); });
  $('lvPwBack').onclick=openMap;
}
function openBook(){
  const sp=Object.entries(G.SPECIAL_INFO).map(([k,v])=>`<div class="spitem"><i>${v.icon}</i><b>${v.name}</b> — ${v.desc}</div>`).join('');
  const cards=groups.map(g=>`<div class="gcard"><div class="gh"><span class="dot" style="background:${g.hex}"></span>${g.name}</div>
    <div class="gd">${G.groupDesc(g.name)}</div>
    <div class="gl">${g.drugs.map(d=>`• ${G.shortName(d)}`).join('<br>')}</div></div>`).join('');
  modal(`<h2>📖 Sổ tay dược sĩ</h2>
    <p>Ghép 3 hộp <b>cùng nhóm tác dụng dược lý</b> — tên thuốc có thể khác nhau.</p>
    <div class="splist" style="text-align:left;margin:12px 0">${sp}</div>
    <div class="glist">${cards}</div><button class="btn blue" id="mClose">Đóng</button>`);
  $('mClose').onclick=closeModal;
}
$('btnMap').onclick=openMap;
$('btnBook').onclick=openBook; $('btnBook2').onclick=openBook;
$('btnHome').onclick=()=>location.href='/tu-thuoc-mo-phong';
$('btnNew').onclick=()=>{ if(confirm('Chơi lại màn này?')) startLevel(level); };
$('btnSound').onclick=()=>{ unlock(); setMuted(!isMuted()); $('btnSound').textContent=isMuted()?'🔇':'🔊'; };
$('mLeft').onclick=()=>{ $('sideR').classList.remove('mopen'); $('sideL').classList.toggle('mopen'); };
$('mRight').onclick=()=>{ $('sideL').classList.remove('mopen'); $('sideR').classList.toggle('mopen'); };

const ro=new ResizeObserver(()=>{
  if(board && gridForScreen().c!==G.COLS){ startLevel(level); return; }
  if(!fitBoard()) return;
  if(cellSize!==lastCell){ lastCell=cellSize; if(board) render(); }
});
ro.observe(document.querySelector('.center'));
addEventListener('resize',()=>{ if(fitBoard()&&board) render(); });

startLevel(Math.max(1, prog.max));
