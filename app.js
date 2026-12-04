(function(){
'use strict';
const C=globalThis.Core, KEY='tan-hung-kpi-demo-v1';
const $=(s,r=document)=>r.querySelector(s);
const app=$('#app'), td=$('#task-dialog'), ed=$('#ev-dialog'), tf=$('#task-form'), ef=$('#ev-form');
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const id=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
let storage=true,db,view='dashboard',statusFilter='',qTask='',qDoc='',toastTimer;
try{
 const raw=localStorage.getItem(KEY);
 db=raw?JSON.parse(raw):C.seed();
 if(!Array.isArray(db.tasks)||!Array.isArray(db.evidence))db=C.seed();
 db.tasks=db.tasks.map(t=>C.task(t,C.cap(t.id,80)));
 db.evidence=db.evidence.filter(e=>db.tasks.some(t=>t.id===e.taskId)&&typeof e.note==='string');
 localStorage.setItem(KEY,JSON.stringify(db));
}catch(err){storage=false;db=C.seed()}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(db));storage=true}catch{storage=false}}
function toast(t){$('#toast').textContent=t+(storage?'':' (trình duyệt không lưu lâu dài)');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',5000)}
function nav(next,focus=true){if(!renderers[next])return;view=next;render();if(focus)$('#page-title').focus()}
function render(){
 document.querySelectorAll('[data-view]').forEach(x=>x.dataset.view===view?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
 app.innerHTML=(storage?'':'<div class="panel note-lite">Trình duyệt đang chặn lưu dữ liệu. Dữ liệu chỉ giữ trong phiên này; có thể dùng chế độ máy chủ cục bộ theo README.</div>')+renderers[view]();
 const f=$('#tstatus');if(f)f.value=statusFilter;
}
function top(title,sub,button=''){return '<div class="titlebar"><div><h1 id="page-title" tabindex="-1">'+title+'</h1><p class="sub">'+sub+'</p></div>'+button+'</div>'}
const addTask='<button class="btn" type="button" data-action="new">+ Thêm việc</button>';
const addEv='<button class="btn" type="button" data-action="evidence">+ Ghi minh chứng</button>';
function options(){return Object.entries(C.statuses).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}
function tasksTable(tasks){
 if(!tasks.length)return '<p class="empty">Không có công việc phù hợp.</p>';
 return '<div class="table-wrap"><table><thead><tr><th>Công việc</th><th>Phụ trách</th><th>Hạn xử lý</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>'+tasks.map(t=>{
  const late=C.overdue(t);
  return '<tr><td><strong>'+esc(t.title)+'</strong>'+(t.description?'<div class="meta">'+esc(t.description)+'</div>':'')+'</td><td>'+esc(t.owner)+'</td><td>'+C.fmt(t.due)+'</td><td><span class="pill '+(t.status==='done'?'done':'')+'">'+C.statuses[t.status]+'</span>'+(late?' <span class="pill overdue">Quá hạn</span>':'')+'</td><td><div class="actions"><button class="btn small secondary" type="button" data-action="edit" data-id="'+esc(t.id)+'">Sửa</button><button class="btn small secondary" type="button" data-action="evidence" data-id="'+esc(t.id)+'">Minh chứng</button></div></td></tr>'
 }).join('')+'</tbody></table></div>';
}
function filterTasks(){
 const q=C.norm(qTask);
 return db.tasks.filter(t=>(!statusFilter||(statusFilter==='late'?C.overdue(t):t.status===statusFilter))&&(!q||C.norm(t.title+' '+t.owner+' '+t.description).includes(q)));
}
function results(q){
 const hits=C.search(q);
 if(!q.trim())return '<p class="empty">Nhập từ khóa, ví dụ “giao việc”, “minh chứng” hoặc “báo cáo”.</p>';
 if(!hits.length)return '<p class="empty">Không tìm thấy nguồn mẫu phù hợp. Bản demo không tự suy đoán câu trả lời.</p>';
 return hits.map(x=>'<article class="result"><strong>'+esc(x.title)+'</strong><p class="meta">'+esc(x.id)+' · '+esc(x.section)+'</p><p>'+esc(x.text)+'</p></article>').join('');
}
const renderers={
 dashboard(){
  const c=C.metrics(db.tasks);
  const cards=[['all','Tổng công việc'],['work','Đang xử lý / đã trình'],['done','Hoàn thành'],['late','Quá hạn']];
  return top('Tổng quan công việc','Theo dõi việc được giao, kết quả và minh chứng trên cùng một màn hình.',addTask)+
  '<div class="cards">'+cards.map(([k,t])=>'<div class="card '+k+'"><strong>'+c[k]+'</strong><span>'+t+'</span></div>').join('')+'</div>'+
  '<section class="panel"><h2>Công việc gần đây</h2>'+tasksTable(db.tasks.slice(0,5))+'</section><section class="panel note-lite"><div class="titlebar"><div><h2>Bản nháp báo cáo</h2><p class="sub">Tổng hợp dữ liệu hiện có theo mẫu, không gửi đi và không tự sinh số liệu.</p></div><button type="button" class="btn secondary" data-action="report">Tải bản nháp .txt</button></div></section>';
 },
 tasks(){
  return top('Công việc','Thêm, sửa, lọc và cập nhật trạng thái công việc mẫu.',addTask)+
  '<div class="tools"><label class="sr" for="tq">Tìm công việc</label><input id="tq" type="search" placeholder="Tìm tên việc hoặc người phụ trách…" value="'+esc(qTask)+'"><label class="sr" for="tstatus">Lọc trạng thái</label><select id="tstatus" class="filter" style="width:auto"><option value="">Tất cả trạng thái</option>'+options()+'<option value="late">Quá hạn</option></select></div><section class="panel" id="task-results">'+tasksTable(filterTasks())+'</section>';
 },
 evidence(){
  const rows=db.evidence.map(x=>{
   const t=db.tasks.find(t=>t.id===x.taskId);
   return '<article class="evidence"><strong>'+esc(t?.title??'Công việc')+'</strong><p class="meta">'+esc(t?.owner??'')+' · '+esc(C.fmt(x.date))+'</p><p>'+esc(x.note)+'</p>'+(x.source?'<p class="meta">Nguồn: '+esc(x.source)+'</p>':'')+'</article>';
  }).join('');
  return top('Minh chứng KPI','Ghi kết quả theo từng công việc. Bản demo không chấm điểm hay xếp loại.',addEv)+'<section class="panel">'+(rows||'<p class="empty">Chưa ghi minh chứng.</p>')+'</section>';
 },
 knowledge(){
  return top('Tra cứu tài liệu','Tìm theo từ khóa trong kho tài liệu giả lập. Đây chưa phải trợ lý AI sinh câu trả lời.')+
  '<div class="tools"><label class="sr" for="dq">Từ khóa tra cứu</label><input id="dq" type="search" placeholder="Ví dụ: tra cứu minh chứng KPI…" value="'+esc(qDoc)+'"></div><section class="panel" id="doc-results" aria-live="polite">'+results(qDoc)+'</section><details class="panel"><summary>Xem toàn bộ tài liệu mẫu</summary>'+C.docs.map(d=>'<p><strong>'+esc(d.id)+' · '+esc(d.title)+'</strong><br>'+esc(d.text)+'</p>').join('')+'</details>';
 }
};
function taskDialog(t){
 tf.reset();tf.elements.id.value=t?.id??'';
 tf.elements.status.innerHTML=options();tf.elements.status.value=t?.status??'todo';
 for(const k of ['title','owner','due','description'])tf.elements[k].value=t?.[k]??'';
 $('#task-dialog-title').textContent=t?'Sửa công việc':'Thêm công việc';
 td.showModal();tf.elements.title.focus();
}
function evDialog(taskId){
 if(!db.tasks.length){toast('Cần tạo một công việc trước.');return}
 ef.reset();ef.elements.taskId.innerHTML=db.tasks.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join('');
 if(db.tasks.some(t=>t.id===taskId))ef.elements.taskId.value=taskId;
 ed.showModal();ef.elements.note.focus();
}
function exportReport(){
 const u=URL.createObjectURL(new Blob(['\uFEFF'+C.report(db)],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=u;a.download='Bao-cao-cong-viec_DEMO_'+C.localDate()+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
 toast('Đã tạo bản nháp báo cáo.');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.view){nav(b.dataset.view);return}
 if(b.hasAttribute('data-close')){b.closest('dialog').close();return}
 if(b.dataset.action==='new')taskDialog();
 else if(b.dataset.action==='edit'){const found=db.tasks.find(x=>x.id===b.dataset.id);if(found)taskDialog(found)}
 else if(b.dataset.action==='evidence')evDialog(b.dataset.id);
 else if(b.dataset.action==='report')exportReport();
});
document.addEventListener('input',e=>{
 if(e.target.id==='tq'){qTask=e.target.value;$('#task-results').innerHTML=tasksTable(filterTasks())}
 if(e.target.id==='dq'){qDoc=e.target.value;$('#doc-results').innerHTML=results(qDoc)}
});
document.addEventListener('change',e=>{if(e.target.id==='tstatus'){statusFilter=e.target.value;$('#task-results').innerHTML=tasksTable(filterTasks())}});
tf.addEventListener('submit',e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(tf));
 try{
 const t=C.task(data,data.id||id());
 const i=db.tasks.findIndex(x=>x.id===t.id);
 if(i<0)db.tasks.unshift(t);else db.tasks[i]=t;
 persist();td.close();qTask='';statusFilter='';nav('tasks');toast(i<0?'Đã thêm công việc.':'Đã cập nhật công việc.');
 }catch(err){toast(err.message)}
});
ef.addEventListener('submit',e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(ef)),note=C.cap(data.note,800);
 if(!note||!db.tasks.some(t=>t.id===data.taskId)){toast('Chọn công việc và nhập nội dung minh chứng.');return}
 db.evidence.unshift({id:id(),taskId:data.taskId,note,source:C.cap(data.source,180),date:C.localDate()});
 persist();ed.close();nav('evidence');toast('Đã ghi minh chứng.');
});
$('#today').textContent='Ngày theo dõi: '+C.fmt(C.localDate());
render();

})();
