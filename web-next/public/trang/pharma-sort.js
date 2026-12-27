import { sortLevelConfig, randomCard, cardOfGroup, shortName, groupDesc } from '/js/gpp/sort-data.js?v=gpp0823a';
import { groupIcon } from '/js/gpp/artwork.js?v=gpp0728c';
import { wrongTip } from '/js/gpp/crush.js?v=gpp0728b';
import { sfx, unlock, setMuted, isMuted } from '/js/gpp/sfx.js?v=gpp0728b';

const $ = id => document.getElementById(id);
let SLOTS = 25;   // 5 cột × 3–5 hàng, tuỳ chiều cao màn hình
let level=1, score=0, total=0, cfg=null, cards=[], done=0, movesLeft=0, streak=0, busy=false;
let tools={wand:3,shuffle:3,moves:2,hint:3};
// req #159: lưu màn cao nhất đã qua; qua màn 10 là có chìa khóa cửa nhà thuốc
// (/tu-thuoc-mo-phong đọc cùng khóa localStorage này).
const SORT_SAVE='pharma_sort_progress_v1', KEY_LEVEL=10;
let spot=null, callQ=[], rafId=0, over=false;   // spot = lượt gọi nhóm đang diễn ra
const sleep = ms => new Promise(r=>setTimeout(r,ms));
/** Bốc thẻ mới, cố tránh trùng quá 2 thẻ cùng một thuốc cho lưới đỡ nhàm. */
function newCard(list){
  const count=n=>cards.reduce((k,c)=>k+(c&&c.drug&&c.drug.ten===n?1:0),0);
  let c=null;
  for(let k=0;k<8;k++){ c=randomCard(list||cfg.lanes); if(count(c.drug.ten)<2) return c; }
  return c;
}
function freshDeck(){ cards=[]; for(let i=0;i<SLOTS;i++) cards.push(newCard()); return cards; }

/* ---------------- dựng màn ---------------- */
function startLevel(lv){
  level=lv; cfg=sortLevelConfig(level); SLOTS=idealSlots();
  done=0; streak=0; score=0; movesLeft=cfg.moves; busy=false; over=false;
  freshDeck();
  renderLanes(); renderGrid(true); hud();
  callQ=[]; spot=null; nextCall(true);
  toast(`Màn ${level}: chỉ cột ĐANG SÁNG nhận thuốc — gom đủ ${cfg.needPerCall} thuốc của nhóm đó trước khi hết giờ!`, true);
}

/* ============ LƯỢT GỌI NHÓM ============
   Mỗi lúc chỉ một cột sáng. Người chơi phải tìm thuốc thuộc đúng nhóm đó
   trong toàn bộ lưới (không thể chỉ xử lý hàng thẻ đầu tiên). Hết giờ thì
   chuyển sang nhóm khác — KHÔNG trừ lượt đi, chỉ mất chuỗi. */
function shuffled(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

function nextCall(first){
  if(over) return;
  if(!callQ.length) callQ=shuffled(cfg.lanes.map((_,i)=>i));
  if(spot && callQ[0]===spot.idx && callQ.length>1) callQ.push(callQ.shift());
  const idx=callQ.shift();
  spot={ idx, t0:performance.now(), dur:cfg.spotMs, got:0 };
  ensureCardOfGroup(cfg.lanes[idx].name);
  paintCall(); paintLaneStates();
  if(!first) sfx.drop();
  tickCall();
}
function paintCall(){
  const g=cfg.lanes[spot.idx], c=g.hex;   // băng gọi LUÔN có màu để dễ nhận ra
  const el=$('call');
  el.style.background=`linear-gradient(180deg,${c},${shade(c,-.22)})`;
  el.classList.remove('urgent'); el.classList.remove('swap');
  void el.offsetWidth; el.classList.add('swap');
  $('callIco').innerHTML=groupIcon(g.name,c,innerWidth<520?22:28);
  $('callName').textContent=g.name;
  $('callGot').textContent='0/'+cfg.needPerCall;
  $('callBar').style.width='100%';
  $('callSec').textContent=Math.ceil(spot.dur/1000);
}
function tickCall(){
  cancelAnimationFrame(rafId);
  const loop=()=>{
    if(!spot||over) return;
    const left=spot.dur-(performance.now()-spot.t0);
    const f=Math.max(0,left/spot.dur);
    $('callBar').style.width=(f*100)+'%';
    $('call').classList.toggle('urgent', f<.28);
    $('callSec').textContent=Math.ceil(left/1000);
    if(left<=0){ finishCall(false); return; }
    rafId=requestAnimationFrame(loop);
  };
  rafId=requestAnimationFrame(loop);
}
/** Kết thúc lượt gọi: `full` = đã gom đủ chỉ tiêu (được thưởng), ngược lại là hết giờ. */
function finishCall(full){
  if(!spot||over) return;
  cancelAnimationFrame(rafId);
  const g=cfg.lanes[spot.idx];
  if(full){
    score+=cfg.callBonus; hud();
    const q=$('call').getBoundingClientRect();
    fly('+'+cfg.callBonus, q.left+q.width/2, q.top+q.height/2);
    sfx.special();
    toast(`Xong lượt gọi ${g.name}! +${cfg.callBonus} điểm thưởng.`, true);
  } else if(spot.got===0){
    streak=0; sfx.tick();
    toast(`Hết giờ nhóm ${g.name}. Mở 📖 Sổ tay xem nhóm này gồm thuốc nào nhé.`);
  } else {
    toast(`Hết giờ — mới gom ${spot.got}/${cfg.needPerCall} thuốc nhóm ${g.name}.`);
  }
  nextCall();
}
/** Bảo đảm trong lưới luôn có ít nhất một thuốc thuộc nhóm đang gọi. */
function ensureCardOfGroup(name){
  if(cards.some(cd=>cd && cd.group===name)) return;
  const g=cfg.lanes.find(l=>l.name===name); if(!g) return;
  const j=Math.floor(Math.random()*SLOTS);
  cards[j]=cardOfGroup(g);
  const d=$('grid').children[j];
  if(d){ d.className='cardx fresh'; paintCard(d,cards[j]); }
}
function paintLaneStates(){
  [...$('lanes').children].forEach((l,i)=>{
    l.classList.toggle('lit', !!spot && i===spot.idx);
    l.classList.toggle('dim', !!spot && i!==spot.idx);
  });
}
/* Tab ẩn thì dừng đồng hồ, quay lại chơi tiếp từ chỗ cũ */
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){ hiddenAt=performance.now(); cancelAnimationFrame(rafId); }
  else if(spot && hiddenAt){ spot.t0+=performance.now()-hiddenAt; hiddenAt=0; tickCall(); }
});
function laneColor(g){ return cfg.showColor ? g.hex : '#93a3b8'; }

function renderLanes(){
  const el=$('lanes'); el.innerHTML='';
  cfg.lanes.forEach((g,i)=>{
    const c=laneColor(g);
    const d=document.createElement('div');
    d.className='lane'; d.dataset.i=i;
    d.innerHTML=`<div class="lh" style="background:linear-gradient(180deg,${c},${shade(c,-.18)})">${g.name}</div>
      <div class="lb" style="background:${hexA(c,.10)}">
        <div class="hex" style="background:${hexA(c,.22)}">${groupIcon(g.name,c,Math.min(34,innerWidth<520?22:30))}</div>
        <div class="cnt" data-cnt="${i}">0</div>
      </div>`;
    el.appendChild(d);
  });
  paintLaneStates();
}
/** Số hàng thẻ hợp với chiều cao còn lại: màn thấp thì bớt hàng chứ không
 *  ép thẻ nhỏ lại đến mức cắt mất tên thuốc. */
const MIN_ROW = 56;
function idealSlots(){
  const g=$('grid'), r=g.getBoundingClientRect();
  if(!r.height) return SLOTS;
  const gap=parseFloat(getComputedStyle(g).rowGap)||6;
  const rows=Math.max(3, Math.min(5, Math.floor((r.height+gap)/(MIN_ROW+gap))));
  return rows*5;
}
/** Đo ô thật của lưới rồi chọn cỡ icon + cỡ chữ vừa khít (thanh địa chỉ trình
 *  duyệt di động, bàn phím… đều làm ô thấp đi). */
const FITS=[            // ưu tiên từ đầy đủ nhất tới gọn nhất
  {ico:24,nmf:11,  ds:1},{ico:22,nmf:10.4,ds:1},{ico:20,nmf:9.8,ds:1},
  {ico:18,nmf:9.2, ds:1},{ico:16,nmf:8.8, ds:1},{ico:15,nmf:8.4,ds:1},
  {ico:15,nmf:8.4, ds:0},{ico:13,nmf:8,   ds:0},{ico:0, nmf:8.4,ds:0},
  {ico:0, nmf:7.4, ds:0},{ico:0, nmf:6.8, ds:0},
];
// Thẻ rộng (máy tính): thử các cỡ lớn trước
const FITS_RONG=[{ico:30,nmf:17,ds:1},{ico:26,nmf:15,ds:1},{ico:22,nmf:14,ds:1},{ico:20,nmf:13,ds:1},{ico:18,nmf:12,ds:1},{ico:0,nmf:14,ds:1},{ico:0,nmf:12,ds:1}];
function sizeGrid(){
  const g=$('grid'); const r=g.getBoundingClientRect();
  if(!r.height||!r.width||!g.children.length) return;
  const cs=getComputedStyle(g);
  const gap=parseFloat(cs.rowGap)||6, gapX=parseFloat(cs.columnGap)||6;
  const rows=Math.max(1,Math.ceil(g.children.length/5));
  const row=(r.height-gap*(rows-1))/rows, col=(r.width-gapX*4)/5;
  const apply=f=>{
    g.style.setProperty('--ico', f.ico+'px');
    g.style.setProperty('--nmf', Math.max(6.6, Math.min(f.nmf, col/6.2)).toFixed(1)+'px');
    g.classList.toggle('tight', !f.ds);
    g.classList.toggle('noico', f.ico===0);
  };
  // Đo trên một THẺ MẪU mang tên thuốc & hàm lượng DÀI NHẤT của màn này, nên
  // cỡ chữ chọn ra không phụ thuộc bộ thẻ đang hiện: thẻ mới bốc lên vẫn vừa.
  const probe=document.createElement('div');
  probe.className='cardx';
  probe.style.cssText=`position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;
    width:${col}px;height:${row}px;animation:none;transition:none`;
  probe.innerHTML=`<div class="ico">${groupIcon('Kháng sinh','#8899aa',24)}</div>
    <div class="nm">${worstName()}</div><div class="ds">${worstDose()}</div>`;
  g.appendChild(probe);
  const catChu=()=>{
    const n=probe.querySelector('.nm');
    if(n.scrollHeight>n.offsetHeight+1) return true;
    const st=getComputedStyle(probe);
    let sum=parseFloat(st.paddingTop)+parseFloat(st.paddingBottom)+(parseFloat(st.rowGap)||0)*2;
    for(const ch of probe.children) sum+=ch.offsetHeight;
    return sum>probe.clientHeight+1;
  };
  const ds=col>120?[...FITS_RONG,...FITS]:FITS;
  for(let k=0;k<ds.length;k++){ apply(ds[k]); if(k===ds.length-1||!catChu()) break; }
  probe.remove();
}
/** Tên thuốc / hàm lượng dài nhất có thể xuất hiện ở màn đang chơi. */
let _worst=null;
function worstName(){ return worst().n; }
function worstDose(){ return worst().d; }
function worst(){
  if(_worst && _worst.lv===level) return _worst;
  let n='Clorpheniramin', d='1 gói/200ml';
  for(const g of (cfg?cfg.lanes:[])) for(const dr of g.drugs){
    const s=shortName(dr); if(s.length>n.length) n=s;
    const h=dr.hamLuong||''; if(h.length>d.length) d=h;
  }
  return (_worst={lv:level,n,d});
}
/** Đổi số hàng khi xoay máy / hiện–ẩn thanh địa chỉ: chia lại bộ thẻ. */
function reflow(){
  const want=idealSlots();
  if(cfg && !over && want!==SLOTS){
    SLOTS=want;
    if(cards.length>SLOTS) cards=cards.slice(0,SLOTS);
    else while(cards.length<SLOTS) cards.push(newCard());
    renderGrid(false);
    if(spot) ensureCardOfGroup(cfg.lanes[spot.idx].name);
  } else sizeGrid();
}
function renderGrid(fresh){
  const el=$('grid'); el.innerHTML='';
  cards.forEach((cd,i)=>{
    const d=document.createElement('div');
    d.className='cardx'+(fresh?' fresh':''); d.dataset.i=i;
    if(fresh) d.style.animationDelay=(i*14)+'ms';
    paintCard(d,cd);
    el.appendChild(d);
  });
  sizeGrid();
}
function paintCard(d,cd){
  const c = cfg.showColor ? cd.hex : '#93a3b8';
  d.innerHTML=`<div class="ico">${groupIcon(cd.group,c,24)}</div>
    <div class="nm">${shortName(cd.drug)}</div>
    <div class="ds">${cd.drug.hamLuong||''}</div>`;
  d.title=cd.drug.ten;
}
function replaceCard(i){
  cards[i]=null; cards[i]=newCard();
  const d=$('grid').children[i];
  d.className='cardx fresh'; paintCard(d,cards[i]);
}

/* ---------------- HUD ---------------- */
function starCount(){ return cfg.starAt.filter(v=>score>=v).length; }
function hud(){
  $('movesChip').textContent=movesLeft; $('movesBig').textContent=movesLeft;
  $('scoreChip').textContent=score.toLocaleString('vi-VN'); $('scoreBig').textContent=score.toLocaleString('vi-VN');
  $('mTx').textContent=`${done}/${cfg.target}`;
  $('mBar').style.width=Math.min(100,done/cfg.target*100)+'%';
  $('sBar').style.width=Math.min(100,score/cfg.starAt[2]*100)+'%';
  cfg.starAt.forEach((v,i)=>$('s'+(i+1)).textContent=v);
  [...$('stars').children].forEach((s,i)=>s.classList.toggle('on',i<starCount()));
  $('nWand').textContent=tools.wand; $('nShuffle').textContent=tools.shuffle;
  $('nMoves').textContent=tools.moves; $('nHint').textContent=tools.hint;
  $('bWand').disabled=!tools.wand; $('bShuffle').disabled=!tools.shuffle;
  $('bMoves').disabled=!tools.moves; $('bHint').disabled=!tools.hint;
}
let toastT;
function toast(msg,good){ const t=$('toast'); t.textContent=msg;
  t.className='toast show'+(good?' good':''); clearTimeout(toastT);
  toastT=setTimeout(()=>t.classList.remove('show'),2600); }
function fly(text,x,y){ const e=document.createElement('div'); e.className='fly';
  e.textContent=text; e.style.left=x+'px'; e.style.top=y+'px';
  document.body.appendChild(e); setTimeout(()=>e.remove(),1020); }
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
function shade(hex,p){const n=parseInt(hex.slice(1),16);
  const f=v=>Math.max(0,Math.min(255,Math.round(v+(p>0?(255-v)*p:v*p))));
  return '#'+[f(n>>16),f((n>>8)&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}

/* ---------------- kéo thả ---------------- */
let drag=null;
$('grid').addEventListener('pointerdown', e=>{
  unlock();
  const d=e.target.closest('.cardx'); if(!d||busy) return;
  const i=+d.dataset.i; if(!cards[i]) return;
  const q=d.getBoundingClientRect();
  const g=d.cloneNode(true); g.className='cardx ghost';
  g.style.width=q.width+'px'; g.style.height=q.height+'px';
  g.style.left=e.clientX+'px'; g.style.top=e.clientY+'px';
  document.body.appendChild(g);
  d.style.opacity='.35';
  drag={i, el:d, ghost:g};
  sfx.tap();
});
addEventListener('pointermove', e=>{
  if(!drag) return;
  drag.ghost.style.left=e.clientX+'px'; drag.ghost.style.top=e.clientY+'px';
  const lane=laneAt(e.clientX,e.clientY);
  [...$('lanes').children].forEach((l,i)=>l.classList.toggle('over', lane===i && lane===spot?.idx));
});
addEventListener('pointerup', async e=>{
  if(!drag) return;
  const {i, el, ghost}=drag; drag=null;
  ghost.remove(); el.style.opacity='';
  [...$('lanes').children].forEach(l=>l.classList.remove('over'));
  const lane=laneAt(e.clientX,e.clientY);
  if(lane==null) return;
  if(spot && lane!==spot.idx){          // thả nhầm cột không sáng: nhắc, không phạt
    const lit=$('lanes').children[spot.idx];
    lit.classList.add('ok'); setTimeout(()=>lit.classList.remove('ok'),500);
    sfx.tap();
    toast(`Đang gọi nhóm ${cfg.lanes[spot.idx].name} — hãy tìm thuốc thuộc nhóm này trong lưới.`);
    return;
  }
  await drop(i, lane, e.clientX, e.clientY);
});
addEventListener('pointercancel',()=>{ if(drag){ drag.ghost.remove(); drag.el.style.opacity=''; drag=null; } });
function laneAt(x,y){
  const els=document.elementsFromPoint(x,y);
  for(const el of els){ const l=el.closest && el.closest('.lane'); if(l) return +l.dataset.i; }
  return null;
}

/* ---------------- xử lý thả ---------------- */
async function drop(i, laneIdx, x, y){
  const cd=cards[i], lane=cfg.lanes[laneIdx];
  if(!cd) return;
  busy=true;
  movesLeft=Math.max(0,movesLeft-1);
  const laneEl=$('lanes').children[laneIdx];
  if(cd.group===lane.name){
    streak++;
    if(spot) spot.got++;
    const inCall=spot?spot.got:1;
    const left=spot?Math.max(0,1-(performance.now()-spot.t0)/spot.dur):0;
    const speed=Math.round(80*left);                       // nhanh tay được thưởng
    const gain=100*Math.min(streak,5)+50*(inCall-1)+speed;
    score+=gain; done++;
    if(spot) $('callGot').textContent=spot.got+'/'+cfg.needPerCall;
    laneEl.classList.add('ok'); setTimeout(()=>laneEl.classList.remove('ok'),500);
    laneEl.querySelector('[data-cnt]').textContent=+laneEl.querySelector('[data-cnt]').textContent+1;
    $('grid').children[i].classList.add('gone');
    fly('+'+gain, x, y);
    sfx.match(Math.min(inCall+1,4));
    toast(inCall>=2?`${inCall} thuốc nhóm ${cd.group} trong một lượt gọi! (${shortName(cd.drug)})`
                   :`Đúng! ${shortName(cd.drug)} thuộc nhóm ${cd.group}.`, true);
    await sleep(300); replaceCard(i);
    if(spot && spot.got>=cfg.needPerCall && done<cfg.target){ hud(); finishCall(true); }
    else if(spot) ensureCardOfGroup(cfg.lanes[spot.idx].name);
  } else {
    streak=0;
    laneEl.classList.add('bad'); setTimeout(()=>laneEl.classList.remove('bad'),450);
    $('grid').children[i].classList.add('wrong');
    setTimeout(()=>$('grid').children[i].classList.remove('wrong'),450);
    sfx.wrong();
    toast(`${shortName(cd.drug)} thuộc nhóm ${cd.group}, không phải ${lane.name}.`);
  }
  hud();
  busy=false;
  if(done>=cfg.target) return endLevel(true);
  if(movesLeft<=0) return endLevel(false);
}

/* ---------------- công cụ ---------------- */
/** Chỉ số thẻ thuộc nhóm đang được gọi (công cụ luôn bám lượt gọi hiện tại). */
function idxInCall(){
  if(!spot) return -1;
  const name=cfg.lanes[spot.idx].name;
  return cards.findIndex(cd=>cd && cd.group===name);
}
$('bWand').onclick=async()=>{
  if(!tools.wand||busy||!spot) return;
  const i=idxInCall(); if(i<0) return;
  tools.wand--;
  const laneIdx=spot.idx;
  const q=$('lanes').children[laneIdx].getBoundingClientRect();
  movesLeft++;                       // đũa phép không tính là 1 lượt
  await drop(i, laneIdx, q.left+q.width/2, q.top+q.height/2);
};
$('bShuffle').onclick=()=>{ if(!tools.shuffle||busy) return; tools.shuffle--;
  freshDeck(); renderGrid(true);
  if(spot) ensureCardOfGroup(cfg.lanes[spot.idx].name);
  hud(); sfx.drop(); toast('Đã đổi bộ thẻ mới.', true); };
$('bMoves').onclick=()=>{ if(!tools.moves||busy) return; tools.moves--; movesLeft+=5;
  if(spot){ spot.dur+=6000; }        // tặng thêm cả thời gian cho lượt gọi đang chạy
  hud(); toast('+5 lượt đi và +6 giây cho lượt gọi này!', true); };
$('bHint').onclick=()=>{ if(!tools.hint||busy||!spot) return;
  const i=idxInCall(); if(i<0) return;
  tools.hint--; hud();
  const c=$('grid').children[i];
  c.classList.add('hintme');
  c.scrollIntoView({block:'nearest'});
  setTimeout(()=>c.classList.remove('hintme'),2600);
  toast(`${shortName(cards[i].drug)} thuộc nhóm ${cfg.lanes[spot.idx].name} — kéo lên cột đang sáng!`, true); };

/* ---------------- kết màn ---------------- */
let pauseAt=0;
function modal(html){ $('modal').innerHTML=html; $('mask').classList.add('show');
  if(spot&&!over){ pauseAt=performance.now(); cancelAnimationFrame(rafId); } }
function closeModal(){ $('mask').classList.remove('show');
  if(spot&&!over&&pauseAt){ spot.t0+=performance.now()-pauseAt; pauseAt=0; tickCall(); } }
$('mask').addEventListener('click',e=>{ if(e.target===$('mask')) closeModal(); });

function endLevel(win){
  busy=true; over=true; spot=null; cancelAnimationFrame(rafId);
  total+=score;
  $('call').classList.remove('urgent');
  const st=starCount();
  if(win){ try{ const p=JSON.parse(localStorage.getItem(SORT_SAVE)||'{}'); p.max=Math.max(p.max||1, level+1); localStorage.setItem(SORT_SAVE, JSON.stringify(p)); }catch{} }
  win?sfx.win():sfx.lose();
  const stars=[0,1,2].map(i=>`<span style="font-size:34px;${i<st?'':'filter:grayscale(1);opacity:.3'}">★</span>`).join('');
  modal(`<h2>${win?'🎉 Hoàn thành màn '+level:'Hết lượt đi'}</h2>
    <div>${stars}</div>
    <p>${win?`Đã phân loại đúng <b>${done}/${cfg.target}</b> thuốc.`
            :`Mới phân loại đúng <b>${done}/${cfg.target}</b>. Chơi lại thoải mái, không mất gì.`}</p>
    <p>Điểm màn này: <b style="font-size:20px;color:#2f7fc4">${score.toLocaleString('vi-VN')}</b>
       &nbsp;·&nbsp; Tổng: <b>${total.toLocaleString('vi-VN')}</b></p>
    <div class="glist">${cfg.lanes.map(g=>`<div class="gitem">${groupIcon(g.name,g.hex,20)}<span>${g.name}</span></div>`).join('')}</div>
    ${win&&level===KEY_LEVEL?`<p style="background:#fff4c8;border-radius:12px;padding:8px 10px">🔑 <b>Bạn đã có chìa khóa!</b> Sảnh tiền thực hành đã hoàn thành — quay về cửa nhà thuốc và bấm vào cánh cửa để vào trong.</p>
    <button class="btn" id="mDoor">🚪 Tới cửa nhà thuốc</button>`:''}
    <button class="btn" id="mNext">${win?'Màn tiếp theo →':'Thử lại màn này'}</button>
    <button class="btn blue" id="mCrush">🍬 Chơi Pharma Crush</button>
    <button class="btn gray" id="mHome">Về trang thực hành</button>`);
  $('mNext').onclick=()=>{ tools={wand:3,shuffle:3,moves:2,hint:3}; closeModal(); startLevel(win?level+1:level); };
  $('mCrush').onclick=()=>location.href='/pharma-crush';
  if($('mDoor')) $('mDoor').onclick=()=>location.href='/tu-thuoc-mo-phong';
  $('mHome').onclick=()=>location.href='/tu-thuoc-mo-phong';
}
$('btnBook').onclick=()=>{
  modal(`<h2>📖 Sổ tay dược sĩ</h2>
    <p style="background:#eef6ff;border-radius:12px;padding:8px 10px">Mỗi lượt chỉ <b>một cột sáng lên</b>.
    Hãy tìm khắp lưới những thuốc thuộc nhóm đó và kéo vào — gom đủ
    <b>${cfg.needPerCall}</b> thuốc trước khi hết giờ để được thưởng.
    Đồng hồ tạm dừng khi bạn mở sổ tay này.</p>
    <p>Các nhóm trong màn này:</p>
    <div class="glist">${cfg.lanes.map(g=>`<div class="gitem" style="display:block">
      <div style="display:flex;align-items:center;gap:7px">${groupIcon(g.name,g.hex,20)}<b>${g.name}</b></div>
      <div style="font-weight:700;color:#7a8ba6;margin:4px 0 3px">${groupDesc(g.name)}</div>
      <div style="color:#5a6b86">${g.drugs.map(d=>shortName(d)).join(' · ')}</div></div>`).join('')}</div>
    <button class="btn" id="mClose">Đóng</button>`);
  $('mClose').onclick=closeModal;
};
$('btnHome').onclick=()=>location.href='/tu-thuoc-mo-phong';
$('btnSound').onclick=()=>{ unlock(); setMuted(!isMuted()); $('btnSound').textContent=isMuted()?'🔇':'🔊'; };
addEventListener('resize',()=>{ if(cfg){ renderLanes(); renderGrid(false); if(spot&&!over) paintCall(); reflow(); } });
let reflowT; new ResizeObserver(()=>{ clearTimeout(reflowT); reflowT=setTimeout(reflow,120); }).observe($('grid'));

// Vào lại thì chơi tiếp từ màn cao nhất đã mở, không phải cày lại từ màn 1.
startLevel((()=>{ try{ return Math.max(1, JSON.parse(localStorage.getItem(SORT_SAVE)||'{}').max||1); }catch{ return 1; } })());
// Font web nạp xong thì chữ cao/rộng khác lúc đo lần đầu → đo lại cho chắc.
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ if(cfg&&!over) reflow(); });
requestAnimationFrame(()=>{ if(cfg&&!over) reflow(); });
