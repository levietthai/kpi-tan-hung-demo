(function(root){
'use strict';
const statuses={todo:'Chưa làm',doing:'Đang xử lý',review:'Đã trình duyệt',done:'Hoàn thành'};
const cap=(s,n)=>String(s??'').trim().slice(0,n);
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function fmt(iso){return iso?iso.split('-').reverse().join('/'):'Chưa đặt'}
function delta(n){const d=new Date();d.setDate(d.getDate()+n);return localDate(d)}
function validDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T12:00:00');return !isNaN(d)&&localDate(d)===v}
function task(input,id){
 const t={id,title:cap(input.title,120),owner:cap(input.owner,64),due:cap(input.due,10),status:input.status,description:cap(input.description,500)};
 if(!t.title||!t.owner||!Object.hasOwn(statuses,t.status)||(t.due&&!validDate(t.due)))throw Error('Kiểm tra tên việc, người phụ trách, hạn và trạng thái.');
 return t;
}
function overdue(t,today=localDate()){return !!t.due&&t.due<today&&t.status!=='done'}
function metrics(tasks,today=localDate()){
 return {all:tasks.length,work:tasks.filter(t=>t.status==='doing'||t.status==='review').length,done:tasks.filter(t=>t.status==='done').length,late:tasks.filter(t=>overdue(t,today)).length};
}
function norm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
const docs=[
 {id:'MẪU-01',title:'Giao việc và theo dõi tiến độ',section:'Mục 1 · Giao việc',text:'Việc mẫu cần có người phụ trách, thời hạn và kết quả cần nộp. Đã trình duyệt không đồng nghĩa đã hoàn thành. Chỉ chốt sau khi đã xác nhận kết quả.'},
 {id:'MẪU-02',title:'Minh chứng và rà soát KPI',section:'Mục 2 · Minh chứng',text:'Ghi rõ sản phẩm, ngày thực hiện và nguồn đối chiếu. Khi nhận xét, xem cả chất lượng, độ khó và nguyên nhân chậm; không dùng số đầu việc thay cho đánh giá chính thức.'},
 {id:'MẪU-03',title:'Cách tổng hợp báo cáo',section:'Mục 3 · Báo cáo',text:'Dùng cùng mốc chốt và cùng cách tính. Tách hồ sơ tiếp nhận, giải quyết và trả kết quả. Bản nháp phải được kiểm tra lại số liệu trước khi trình.'},
 {id:'MẪU-04',title:'Kiểm tra nguồn và bảo vệ dữ liệu',section:'Mục 4 · Tra cứu',text:'Mở nguồn gốc và kiểm tra phiên bản, hiệu lực, địa bàn, đối tượng áp dụng. Không nhập dữ liệu dân cư, hồ sơ nội bộ hoặc thông tin cá nhân vào bản demo.'}
];
function search(q,list=docs){
 const full=norm(q); if(!full)return [];
 const stop=new Set(['toi','muon','lam','sao','gi','la','cho','nen','can','khi','cach','va','co','mot','the','nao','de','tu','may','ho','ve']);
 const terms=[...new Set(full.split(' ').filter(w=>w.length>=2&&!stop.has(w)))];
 if(!terms.length)return [];
 return list.map(x=>{
  const title=norm(x.title), corpus=norm(x.id+' '+x.title+' '+x.section+' '+x.text);
  return {...x,score:(corpus.includes(full)?6:0)+terms.reduce((s,w)=>s+(title.split(' ').includes(w)?3:corpus.split(' ').includes(w)?1:0),0)};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,4)
}
function seed(){return {
 tasks:[
 {id:'t1',title:'Rà soát số liệu báo cáo tháng',owner:'Nhóm tổng hợp (mẫu)',due:delta(3),status:'doing',description:'Đối chiếu các chỉ tiêu trước khi ghép báo cáo.'},
 {id:'t2',title:'Chuẩn bị tài liệu họp giao ban',owner:'Nhóm văn phòng (mẫu)',due:delta(-3),status:'todo',description:'Tập hợp chương trình và dự thảo nội dung.'},
 {id:'t3',title:'Soạn dự thảo hướng dẫn kỹ năng số',owner:'Nhóm hỗ trợ số (mẫu)',due:delta(5),status:'review',description:'Bản dự thảo đã chuyển để rà soát.'},
 {id:'t4',title:'Tổng hợp ví dụ minh chứng',owner:'Nhóm tổng hợp (mẫu)',due:delta(-5),status:'done',description:'Đã kiểm tra và chốt danh sách mẫu.'}],
 evidence:[{id:'e1',taskId:'t4',note:'Đã đối chiếu danh sách và chốt 3 ví dụ minh chứng giả lập.',source:'Biên bản rà soát (mẫu)',date:localDate()}]};}
function report(db,today=localDate()){
 const c=metrics(db.tasks,today);
 return ['DỰ THẢO TỔNG HỢP CÔNG VIỆC · BẢN DEMO','Ngày chốt: '+fmt(today),'',
  'Tổng: '+c.all+' | Đang xử lý/đã trình: '+c.work+' | Hoàn thành: '+c.done+' | Quá hạn: '+c.late,'','CHI TIẾT',
  ...db.tasks.flatMap((t,i)=>{
   const ev=db.evidence.filter(x=>x.taskId===t.id);
   return [(i+1)+'. '+t.title,'   Phụ trách: '+t.owner+' | Hạn: '+fmt(t.due)+' | '+statuses[t.status]+(overdue(t,today)?' · Quá hạn':''),...(t.description?['   Đầu ra: '+t.description]:[]),...ev.map(x=>'   Minh chứng: '+x.note+(x.source?' (Nguồn: '+x.source+')':''))];
  }), '', 'Bản tổng hợp theo mẫu từ dữ liệu demo; cần rà soát trước khi sử dụng.'].join('\n');
}
const api={statuses,cap,localDate,fmt,task,overdue,metrics,norm,search,docs,seed,report};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Core=api;
})(typeof globalThis!=='undefined'?globalThis:this);
