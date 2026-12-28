const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=(u,o)=>fetch(u,Object.assign({credentials:'same-origin'},o)).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.error||('HTTP '+r.status)),{status:r.status});return d});
const dur=ms=>{const m=Math.round(ms/60000);return m<1?'<1 phút':m<60?m+' phút':Math.floor(m/60)+' giờ '+(m%60)+' phút'};
const when=t=>new Date(Number(t)).toLocaleString('vi-VN');
let rows=null, students=[];
$('file').addEventListener('change',async e=>{
  const f=e.target.files[0]; rows=null; $('up').disabled=true; $('upMsg').textContent='';
  if(!f)return;
  try{
    let list=[];
    if(/\.(xlsx|xls)$/i.test(f.name)){
      const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}); const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''});
      list=aoa; rows={csv:aoa.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n')};
    } else { rows={csv:await f.text()}; }
    $('upMsg').className='msg mut'; $('upMsg').textContent='Đã chọn '+f.name+' — bấm "Tải lên" để áp dụng.'; $('up').disabled=false;
  }catch(err){$('upMsg').className='msg err';$('upMsg').textContent='Không đọc được file: '+err.message}
});
$('up').addEventListener('click',async()=>{
  if(!rows)return; const mode=document.querySelector('input[name=mode]:checked').value;
  if(mode==='replace'&&!confirm('Thay TOÀN BỘ danh sách hiện tại bằng file này?'))return;
  try{const d=await api('/api/tt/manage/roster',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({csv:rows.csv,mode})});
    $('upMsg').className='msg ok';$('upMsg').textContent='✅ Đã nhập '+d.imported+' sinh viên. Tổng danh sách: '+d.total+'.';loadAll();
  }catch(err){$('upMsg').className='msg err';$('upMsg').textContent='⚠️ '+err.message}
});
$('viewRoster').addEventListener('click',async()=>{
  const b=$('rosterBox'); if(!b.hidden){b.hidden=true;return}
  const d=await api('/api/tt/manage/roster'); b.hidden=false;
  b.innerHTML='<table><thead><tr><th>Mã SV</th><th>Họ tên</th><th>Lớp</th></tr></thead><tbody>'+d.rows.map(r=>`<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td></tr>`).join('')+'</tbody></table>';
});
$('clearRoster').addEventListener('click',async()=>{
  if(!confirm('Xoá toàn bộ danh sách lớp? Sau đó trang luyện tập sẽ mở cho mọi người vào.'))return;
  await api('/api/tt/manage/roster',{method:'DELETE'}); $('rosterBox').hidden=true; loadAll();
});
const BAC=['—','1 · Làm được','2 · Làm đúng','3 · Thành thạo'];
function bac(t){ t=t||{level:0,done:0,solo:0,hardSolo:0}; return `<td title="Hoàn thành ${t.done} lượt · ${t.solo} lượt tự chủ (gợi ý đã ẩn, 0 lỗi, không hỏi AI) · ${t.hardSolo} lượt tự chủ ở mức Khó trở lên"><span class="bac b${t.level}">${t.level||'—'}</span></td>`; }
// danh sách đang hiện = người đã có thao tác + sinh viên trong danh sách lớp chưa ghi nhận thao tác nào
let absent=[];
/* 28/12/2026: bấm tiêu đề cột để sắp xếp. Bấm lần 1: cột số từ cao xuống thấp, cột chữ từ A đến Z; lần 2: đảo chiều; lần 3: về thứ tự ban đầu.
   Mỗi cột trả về một mảng giá trị so lần lượt (bằng nhau thì xét giá trị sau); null = không có số liệu, luôn nằm cuối. File Excel tải về theo đúng thứ tự đang hiện. */
const NGHE=['Học viên','Nhân viên tập sự','Nhân viên chính thức','Quản lý nhà thuốc'];
const bacNghe=r=>{ const m=/^(.*?)\s+(I{1,3})$/.exec(r||''), i=m?NGHE.indexOf(m[1]):-1; return i<0?-1:i*3+m[2].length; };
const tenTruoc=n=>{ const p=String(n||'').trim().split(/\s+/); return [p.pop(),p.join(' ')]; };   // xếp theo tên rồi mới đến họ đệm
const COT=[
  {chu:1,v:s=>[s.matched||s.code]},{chu:1,v:s=>s.name?tenTruoc(s.name):null},{chu:1,v:s=>s.cls?[s.cls]:null},
  {v:s=>[s.sessions]},{v:s=>[s.events]},{v:s=>[s.activeMs]},
  ...[1,2,3,4,5].map(m=>({v:s=>{const t=(s.tiers&&s.tiers[m])||{};return [t.level||0,t.hardSolo||0,t.solo||0,t.done||0];}})),
  {v:s=>s.quy?[bacNghe(s.quy.rank),Number(s.quy.earned)]:null},{v:s=>s.quy?[Number(s.quy.earned)]:null},{v:s=>s.quy?[s.quy.cabs,s.quy.cards]:null},
  {v:s=>[s.missionsDone]},{v:s=>[s.errors]},{v:s=>[s.tutorQuestions]},{v:s=>[s.posOpens]},{v:s=>s.last?[Number(s.last)]:null}];
let xep=null;   // {i: số thứ tự cột, d: 1 tăng | -1 giảm}
const soVi=new Intl.Collator('vi',{numeric:true});
function soCot(a,b){
  const c=COT[xep.i];
  if(!c.chu&&(a.none||b.none)) return (a.none?1:0)-(b.none?1:0);   // chưa ghi nhận thao tác: không có số để so
  const x=c.v(a), y=c.v(b);
  if(!x||!y) return (x?0:1)-(y?0:1);
  for(let k=0;k<x.length;k++){ const r=c.chu?soVi.compare(x[k],y[k]):x[k]-y[k]; if(r) return r*xep.d; }
  return 0;
}
const thCot=[...$('tb').closest('table').querySelectorAll('thead th')];
function veCot(){ thCot.forEach((th,i)=>{ const on=xep&&xep.i===i; th.setAttribute('aria-sort',on?(xep.d>0?'ascending':'descending'):'none'); th.querySelector('i').textContent=on?(xep.d>0?'▲':'▼'):'↕'; }); }
thCot.forEach((th,i)=>{
  th.innerHTML=`<button type="button" class="xep" title="Bấm để sắp xếp theo cột này">${th.innerHTML}&nbsp;<i aria-hidden="true">↕</i></button>`;
  th.firstChild.addEventListener('click',()=>{ const d0=COT[i].chu?1:-1; xep=!xep||xep.i!==i?{i,d:d0}:xep.d===d0?{i,d:-d0}:null; veCot(); render(); $('tb').closest('.scroll').scrollTop=0; });
});
veCot();
function shown(){
  const c=$('fClass').value, q=$('fText').value.trim().toLowerCase();
  return [...students, ...absent.map(a=>({...a,none:true}))]
    .filter(s=>(!c||s.cls===c)&&(!q||(s.code+' '+(s.matched||'')+' '+s.name).toLowerCase().includes(q)))
    .sort((a,b)=>(xep&&soCot(a,b))||String(a.cls).localeCompare(String(b.cls),'vi')||(a.none?1:0)-(b.none?1:0)||String(a.matched||a.code).localeCompare(String(b.matched||b.code)));
}
function render(){
  const list=shown();
  $('tb').innerHTML=list.map(s=>s.none
    ? `<tr><td>${esc(s.code)}</td><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td colspan="16" class="mut">chưa ghi nhận thao tác nào</td></tr>`
    : `<tr class="click" data-c="${esc(s.code)}" data-n="${esc(s.name)}"><td>${esc(s.matched||s.code)} ${s.matched?`<span class="pill" title="Tài khoản ${esc(s.code)}">ghép theo tên</span>`:''}${s.kind==='test'?'<span class="pill test">thử</span>':s.kind==='teacher'?'<span class="pill teacher">GV</span>':''}</td><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${s.sessions}</td><td>${s.events}</td><td>${dur(s.activeMs)}</td>${[1,2,3,4,5].map(m=>bac(s.tiers&&s.tiers[m])).join('')}<td>${s.quy?esc(s.quy.rank||''):'—'}</td><td>${s.quy?Number(s.quy.earned).toLocaleString('vi-VN')+' đ':'—'}</td><td>${s.quy?s.quy.cabs+' tủ / '+s.quy.cards+' thẻ':'—'}</td><td>${s.missionsDone}</td><td>${s.errors}</td><td>${s.tutorQuestions}</td><td>${s.posOpens}</td><td>${when(s.last)}</td></tr>`).join('');
  const n=list.filter(s=>!s.none).length;
  $('sumMsg').textContent=list.length?`Đang hiện ${list.length} người: ${n} người đã luyện tập, ${list.length-n} sinh viên chưa ghi nhận.`:'Không có ai khớp bộ lọc.';
}
// Tải đúng bảng đang hiện (theo lớp + ô tìm) ra file Excel
$('dlTable').addEventListener('click',()=>{
  const head=['Mã SV','Họ tên','Lớp','Ghi chú','Số lần vào','Số thao tác','Thời gian hoạt động (phút)','Bậc NV1','Bậc NV2','Bậc NV3','Bậc NV4','Bậc NV5','Bậc nghề','Tiền đã kiếm (đ)','Số tủ','Số thẻ đã thuộc','Nhiệm vụ hoàn thành','Lần báo lỗi','Câu hỏi trợ lý','Mở phần mềm','Lần cuối'];
  const rows=shown().map(s=>s.none?[s.code,s.name,s.cls,'Chưa ghi nhận thao tác nào']
    :[s.matched||s.code,s.name,s.cls,s.matched?'Ghép theo họ tên từ tài khoản '+s.code:s.kind==='test'?'Tài khoản thử':s.kind==='teacher'?'Giảng viên':'',s.sessions,s.events,Math.round(s.activeMs/60000),...[1,2,3,4,5].map(m=>(s.tiers&&s.tiers[m]&&s.tiers[m].level)||0),s.quy?s.quy.rank||'':'',s.quy?Number(s.quy.earned):'',s.quy?s.quy.cabs:'',s.quy?s.quy.cards:'',s.missionsDone,s.errors,s.tutorQuestions,s.posOpens,when(s.last)]);
  const c=$('fClass').value, name='phan-tich-nguoi-hoc'+(c?'-'+c.replace(/[^\p{L}\d]+/gu,'-'):'');
  if(window.XLSX){
    const ws=XLSX.utils.aoa_to_sheet([head,...rows]); ws['!cols']=head.map((h,i)=>({wch:i===1?26:i===3?30:i===0?16:14}));
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Phân tích'); XLSX.writeFile(wb,name+'.xlsx');
  }else{   // không tải được thư viện Excel → CSV (Excel vẫn mở được)
    const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+[head,...rows].map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'})); a.download=name+'.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
});
$('tb').addEventListener('click',async e=>{
  const tr=e.target.closest('tr[data-c]'); if(!tr)return;
  const d=await api('/api/tt/manage/activity?code='+encodeURIComponent(tr.dataset.c));
  $('dt').textContent='Dòng thời gian — '+tr.dataset.c+' '+tr.dataset.n+' (mới nhất ở trên, tối đa 1000 dòng)';
  $('dbody').innerHTML=d.rows.map(r=>{let det='';try{const o=JSON.parse(r.detail||'null');det=o?Object.entries(o).map(([k,v])=>k+': '+v).join(' · '):''}catch{det=r.detail||''}return `<tr><td>${when(r.t)}</td><td>${esc(r.kind)}</td><td>${esc(det)}</td></tr>`}).join('');
  $('dlg').showModal();
});
['fClass','fText'].forEach(i=>$(i).addEventListener('input',render)); $('reload').addEventListener('click',loadAll);
async function loadAll(){
  try{
    const [s,cfg]=await Promise.all([api('/api/tt/manage/summary'),api('/api/tt/config')]);
    students=s.students; const tr=s.tierRule||{solo:2,hardSolo:2};
    $('tierLegend').innerHTML='<b>Bậc theo từng nhiệm vụ</b> (rê chuột lên ô để xem số lượt): <span class="bac b1">1</span> Làm được — hoàn thành ít nhất 1 lượt (có thể còn sai, còn gợi ý) · <span class="bac b2">2</span> Làm đúng — ≥ '+tr.solo+' lượt tự chủ, mỗi lượt một bộ thuốc mới (gợi ý đã ẩn, không lỗi, không hỏi Trợ lý AI) · <span class="bac b3">3</span> Thành thạo — trong các lượt tự chủ đó, ≥ '+tr.hardSolo+' lượt tự chủ ở mức Khó / Rất khó. Gợi ý tự ẩn sau 2 lần hoàn thành một nhiệm vụ. Ở nhiệm vụ 1, gửi lại đơn cũ không tính là một lượt.';
    loadUnlocks();
    $('rosterInfo').textContent=s.rosterN?('Danh sách hiện có '+s.rosterN+' sinh viên, '+cfg.classes.length+' lớp: '+cfg.classes.join(', ')+'.'):'Chưa có danh sách — trang luyện tập đang mở cho mọi người.';
    absent=s.absent||[];
    const cur=$('fClass').value; $('fClass').innerHTML='<option value="">Tất cả lớp</option>'+[...new Set([...cfg.classes,...students.map(x=>x.cls)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi')).map(c=>`<option${c===cur?' selected':''}>${esc(c)}</option>`).join(''); render();
    $('main').hidden=false;$('deny').hidden=true;
  }catch(e){ if(e.status===403||e.status===401){$('deny').hidden=false;$('main').hidden=true}else{$('upMsg').className='msg err';$('upMsg').textContent=e.message} }
}
async function loadUnlocks(){
  try{
    const d=await api('/api/tt/manage/unlocks'); const on=new Set(d.rows.map(r=>r.cls+'|'+r.mission));
    const rows=['*',...d.classes];
    $('unlTb').innerHTML=rows.map(c=>`<tr><td>${c==='*'?'<b>Tất cả lớp</b>':esc(c)}</td>${d.missions.map(m=>`<td><input type="checkbox" data-cls="${esc(c)}" data-m="${m}"${on.has(c+'|'+m)?' checked':''}></td>`).join('')}</tr>`).join('')
      +(d.classes.length?'':'<tr><td colspan="4" class="mut">Chưa có lớp nào (chưa tải danh sách, chưa có sinh viên đăng nhập) — dùng hàng "Tất cả lớp".</td></tr>');
  }catch(e){ $('unlMsg').className='msg err'; $('unlMsg').textContent='⚠️ '+e.message; }
}
$('unlTb').addEventListener('change',async e=>{
  const cb=e.target.closest('input[data-m]'); if(!cb)return;
  try{ await api('/api/tt/manage/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cls:cb.dataset.cls,mission:Number(cb.dataset.m),on:cb.checked})});
    $('unlMsg').className='msg ok'; $('unlMsg').textContent='✅ Đã '+(cb.checked?'mở':'khoá')+' nhiệm vụ '+cb.dataset.m+' cho '+(cb.dataset.cls==='*'?'tất cả lớp':'lớp '+cb.dataset.cls)+'.';
  }catch(err){ cb.checked=!cb.checked; $('unlMsg').className='msg err'; $('unlMsg').textContent='⚠️ '+err.message; }
});
// ---- 4) đăng nhập với tư cách sinh viên ----
let vaList=[];
async function loadViewAs(){
  try{
    const d=await api('/api/tt/manage/roster'); vaList=d.rows.map(r=>({code:r.code,name:r.name,cls:r.cls}));
    if(!vaList.length) vaList=students.filter(s=>s.kind==='student').map(s=>({code:s.code,name:s.name,cls:s.cls}));   // chưa có danh sách lớp: lấy người đã từng đăng nhập
    const classes=[...new Set(vaList.map(x=>x.cls).filter(Boolean))].sort();
    $('vaClass').innerHTML='<option value="">— chọn lớp —</option>'+classes.map(c=>`<option>${esc(c)}</option>`).join('');
    $('vaMsg').className='msg mut'; $('vaMsg').textContent=vaList.length?'':'Chưa có sinh viên nào — tải danh sách lớp ở mục 1 hoặc chờ có sinh viên đăng nhập.';
  }catch(e){ $('vaMsg').className='msg err'; $('vaMsg').textContent='⚠️ '+e.message; }
}
$('vaClass').addEventListener('change',()=>{
  const c=$('vaClass').value; const l=vaList.filter(x=>x.cls===c).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  $('vaStu').innerHTML='<option value="">— chọn sinh viên —</option>'+l.map(x=>`<option value="${esc(x.code)}">${esc(x.name||'(chưa có tên)')} — ${esc(x.code)}</option>`).join('');
  $('vaStu').disabled=!c; $('vaGo').disabled=true;
});
$('vaStu').addEventListener('change',()=>{ $('vaGo').disabled=!$('vaStu').value; });
$('vaGo').addEventListener('click',async()=>{
  const code=$('vaStu').value; if(!code)return; $('vaGo').disabled=true;
  try{
    const d=await api('/api/tt/manage/impersonate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
    localStorage.setItem('tt:session',JSON.stringify({id:d.sessionId,at:Date.now()})); localStorage.setItem('tt:identity',JSON.stringify(d.identity));
    location.href='/nhathuocthuchanh';
  }catch(e){ $('vaMsg').className='msg err'; $('vaMsg').textContent='⚠️ '+e.message; $('vaGo').disabled=false; }
});
// ---- 4) góp ý của học viên ----
let fb={rows:[],cats:{},statuses:{}};
const STAFF=['teacher','test','student_view'];
function fbList(){
  const st=$('fbSt').value,c=$('fbCat').value,m=$('fbMis').value,cl=$('fbCls').value,only=$('fbOnlySv').checked;
  return fb.rows.filter(x=>(!only||!STAFF.includes(x.kind))&&(!st||x.status===st)&&(!c||x.category===c)&&(m===''||String(x.mission)===m)&&(!cl||x.cls===cl));
}
// ô ghi chú, trả lời tự cao theo chữ để đọc được hết, không phải kéo ngang
function fbCao(el){
  const ds=el?[el]:[...$('fbTb').querySelectorAll('textarea')];
  ds.forEach(t=>{t.style.height='auto'}); const h=ds.map(t=>t.scrollHeight+t.offsetHeight-t.clientHeight);
  ds.forEach((t,i)=>{if(h[i])t.style.height=h[i]+'px'});
}
function fbRender(){
  const base=fb.rows.filter(x=>!$('fbOnlySv').checked||!STAFF.includes(x.kind));
  const cnt=(arr,f)=>arr.reduce((o,x)=>(o[f(x)]=(o[f(x)]||0)+1,o),{});
  const bySt=cnt(base,x=>x.status),byCat=cnt(base,x=>x.category),byMis=cnt(base,x=>x.mission),byCls=cnt(base,x=>x.cls||'—');
  const chip=(t,n)=>`<span>${esc(t)}: <b>${n}</b></span>`;
  $('fbStat').innerHTML=`<div class="stat">${chip('Tổng số góp ý',base.length)}${Object.entries(fb.statuses).map(([k,t])=>chip(t,bySt[k]||0)).join('')}</div>
    <div class="stat">${Object.entries(fb.cats).map(([k,t])=>chip(t,byCat[k]||0)).join('')}</div>
    <div class="stat">${[0,1,2,3,4,5].map(m=>chip(m?'Nhiệm vụ '+m:'Chung',byMis[m]||0)).join('')}</div>
    <div class="stat">${Object.entries(byCls).sort((a,b)=>b[1]-a[1]).map(([c,n])=>chip('Lớp '+c,n)).join('')||''}</div>`;
  const list=fbList();
  const ctxTxt=o=>{if(!o)return'';const p=[];if(o.mission)p.push('đang làm dở NV'+o.mission+(o.step?' · '+o.step:''));if(o.zone)p.push(o.zone);if(o.screen)p.push('màn hình '+o.screen);return p.join(' · ')};
  $('fbTb').innerHTML=list.map(x=>`<tr class="st-${esc(x.status)}"><td>${when(x.t)}</td><td>${esc(x.name||'')}<br><span class="mut">${esc(x.code)} · ${esc(x.cls||'')}</span>${x.kind==='test'?' <span class="pill test">thử</span>':STAFF.includes(x.kind)?' <span class="pill teacher">GV</span>':''}</td>
    <td>${esc(fb.cats[x.category]||x.category)}</td><td>${x.mission?'NV'+x.mission:'Chung'}</td>
    <td><div class="fbmsg">${esc(x.message)}</div><div class="fbctx">${esc(ctxTxt(x.context))}</div>${(x.imgs||[]).length?`<div class="fbimgs">${x.imgs.map(i=>`<a href="/api/tt/manage/feedback/image/${i}" target="_blank" rel="noopener"><img loading="lazy" src="/api/tt/manage/feedback/image/${i}" alt="Ảnh đính kèm góp ý"></a>`).join('')}</div>`:''}</td>
    <td><select data-fb="${x.id}" data-f="status">${Object.entries(fb.statuses).map(([k,t])=>`<option value="${k}"${k===x.status?' selected':''}>${esc(t)}</option>`).join('')}</select></td>
    <td class="fbgc"><label>Trả lời học viên<textarea data-fb="${x.id}" data-f="reply" rows="1" maxlength="1000" placeholder="Học viên đọc được nội dung này">${esc(x.reply||'')}</textarea></label><label>Ghi chú riêng<textarea data-fb="${x.id}" data-f="note" rows="1" maxlength="1000" placeholder="Chỉ giảng viên thấy">${esc(x.note||'')}</textarea></label></td></tr>`).join('');
  fbCao();
  $('fbMsg').textContent=fb.rows.length?(list.length?'':'Không có góp ý khớp bộ lọc.'):'Chưa có góp ý nào.';
}
async function loadFb(){
  try{
    fb=await api('/api/tt/manage/feedback');
    const fill=(id,first,obj)=>{const cur=$(id).value;$(id).innerHTML=`<option value="">${first}</option>`+Object.entries(obj).map(([k,t])=>`<option value="${esc(k)}"${k===cur?' selected':''}>${esc(t)}</option>`).join('')};
    fill('fbSt','Mọi trạng thái',fb.statuses); fill('fbCat','Mọi loại',fb.cats);
    const cc=$('fbCls').value; $('fbCls').innerHTML='<option value="">Tất cả lớp</option>'+[...new Set(fb.rows.map(x=>x.cls).filter(Boolean))].sort().map(c=>`<option${c===cc?' selected':''}>${esc(c)}</option>`).join('');
    fbRender();
  }catch(e){ $('fbMsg').className='msg err'; $('fbMsg').textContent='⚠️ '+e.message; }
}
['fbSt','fbCat','fbMis','fbCls','fbOnlySv'].forEach(i=>$(i).addEventListener('change',fbRender)); $('fbReload').addEventListener('click',loadFb);
$('fbTb').addEventListener('input',e=>{ if(e.target.matches('textarea'))fbCao(e.target); });
$('fbTb').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.isComposing&&e.target.matches('textarea')){e.preventDefault();e.target.blur();} });   // Enter = lưu, như ô một dòng trước đây
{ let rong=0; new ResizeObserver(()=>{const w=$('fbTb').offsetWidth; if(w!==rong){rong=w;fbCao();}}).observe($('fbTb').closest('table')); }
$('fbTb').addEventListener('change',async e=>{
  const el=e.target.closest('[data-fb]'); if(!el)return;
  const x=fb.rows.find(r=>r.id===Number(el.dataset.fb)); if(!x)return;
  const body=el.dataset.f==='status'?{status:el.value}:{[el.dataset.f]:el.value};
  try{ await api('/api/tt/manage/feedback/'+x.id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(body.status){x.status=body.status;fbRender();}else Object.assign(x,body);
    $('fbMsg').className='msg ok'; $('fbMsg').textContent='✅ Đã lưu.';
  }catch(err){ $('fbMsg').className='msg err'; $('fbMsg').textContent='⚠️ '+err.message; }
});
$('fbCsv').addEventListener('click',()=>{
  const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const lines=['Thời điểm,Mã,Họ tên,Lớp,Loại,Nhiệm vụ,Nội dung,Trạng thái,Ghi chú GV,Trả lời học viên,Đang ở nhiệm vụ,Bước',...fbList().map(x=>[when(x.t),x.code,x.name,x.cls,fb.cats[x.category]||x.category,x.mission?'NV'+x.mission:'Chung',x.message,fb.statuses[x.status]||x.status,x.note,x.reply,x.context&&x.context.mission||'',x.context&&x.context.step||''].map(q).join(','))];
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'})); a.download='gop-y-mo-phong-nha-thuoc.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
});
// ---- 6) đồng giảng viên ----
async function loadDgv(){
  try{
    const d=await api('/api/tt/manage/co-teachers');
    $('dgvForm').hidden=!d.canEdit;
    if(!d.canEdit) $('dgvInfo').textContent='Danh sách đồng giảng viên của trang này. Chỉ giảng viên quản lý chính thêm hoặc gỡ được.';
    $('dgvBox').hidden=!d.rows.length;
    $('dgvTb').innerHTML=d.rows.map(x=>`<tr><td>${esc(x.email)}</td><td>${esc(x.name||'')}</td><td>${x.joined?'<span class="pill teacher">Đã đăng nhập</span>':'<span class="pill test">Chưa đăng nhập</span>'}</td><td>${esc(new Date(x.t).toLocaleDateString('vi-VN'))}</td><td>${d.canEdit?`<button type="button" class="ghost" data-go="${x.id}" data-em="${esc(x.email)}">Gỡ</button>`:''}</td></tr>`).join('');
  }catch(e){ $('dgvMsg').className='msg err'; $('dgvMsg').textContent=e.message; }
}
$('dgvForm').addEventListener('submit',async e=>{
  e.preventDefault(); const email=$('dgvEmail').value.trim(); if(!email)return;
  $('dgvAdd').disabled=true;
  try{
    const d=await api('/api/tt/manage/co-teachers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,name:$('dgvName').value})});
    $('dgvEmail').value=$('dgvName').value='';
    $('dgvMsg').className='msg ok'; $('dgvMsg').textContent='Đã thêm '+d.email+'. Cô nhắn người đó: vào tizia.vn, đăng nhập bằng Google đúng email này, rồi mở tizia.vn/tt-quan-ly.';
    await loadDgv();
  }catch(err){ $('dgvMsg').className='msg err'; $('dgvMsg').textContent=err.message; }
  $('dgvAdd').disabled=false;
});
$('dgvTb').addEventListener('click',async e=>{
  const b=e.target.closest('[data-go]'); if(!b)return;
  if(!confirm('Gỡ quyền đồng giảng viên của '+b.dataset.em+'? Người này sẽ không vào được trang quản lý nữa.'))return;
  b.disabled=true;
  try{ await api('/api/tt/manage/co-teachers/'+b.dataset.go,{method:'DELETE'}); $('dgvMsg').className='msg ok'; $('dgvMsg').textContent='Đã gỡ '+b.dataset.em+'.'; await loadDgv(); }
  catch(err){ b.disabled=false; $('dgvMsg').className='msg err'; $('dgvMsg').textContent=err.message; }
});
loadAll().then(loadViewAs).then(loadFb).then(loadDgv);
