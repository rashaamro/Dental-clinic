const STORE_KEY='ayadati-clinic-demo-v1';
function initialClinic(){
  const now=new Date();
  const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  return {
    settings:[{id:1,name:'عيادتي لطب الأسنان'}],
    patients:[{id:1,name:'ليان محمد',phone:'0500000001',history:'لا توجد معلومات مسجلة'},{id:2,name:'أحمد يوسف',phone:'0500000002',history:'مثال لتاريخ مرضي'},{id:3,name:'نور علي',phone:'0500000003',history:'لا توجد معلومات مسجلة'}],
    doctors:[{id:1,name:'سارة أحمد',specialty:'فحص عام',hours:'09:00 - 17:00'},{id:2,name:'عمر خالد',specialty:'علاج الجذور',hours:'10:00 - 18:00'}],
    services:[{id:1,name:'فحص شامل',price:100},{id:2,name:'تنظيف الأسنان',price:180},{id:3,name:'حشوة تجميلية',price:300}],
    chairs:[{id:1,name:'كرسي 01'},{id:2,name:'كرسي 02'}],
    appointments:[{id:1,patient:1,doctor:1,chair:1,service:1,start:day+'T09:00',duration:30,status:'مكتمل'},{id:2,patient:2,doctor:2,chair:2,service:2,start:day+'T10:00',duration:45,status:'بالانتظار'},{id:3,patient:3,doctor:1,chair:1,service:3,start:day+'T11:00',duration:30,status:'مؤكد'}],
    treatments:[{id:1,patient:1,description:'تنظيف ومتابعة دورية',progress:'قيد التنفيذ'}],
    sessions:[],chart:[],invoices:[{id:1,patient:1,amount:180,description:'تنظيف الأسنان'}],
    payments:[{id:1,invoice:1,amount:100,date:now.toISOString()}],activity:[]
  };
}
function loadClinic(){
  try {const saved=localStorage.getItem(STORE_KEY);return saved?JSON.parse(saved):initialClinic();}
  catch {return initialClinic();}
}
function updateClinic(current,type,d){
  const s=JSON.parse(JSON.stringify(current));
  const add=(table,record)=>s[table].push({id:Math.max(0,...s[table].map(x=>x.id))+1,...record});
  const ref=(table,id)=>{const n=Number(id);if(!s[table].some(x=>x.id===n))throw Error('السجل المرتبط غير موجود');return n;};
  const required=v=>{if(!String(v??'').trim())throw Error('يرجى تعبئة الحقول المطلوبة');return String(v).trim();};
  const positive=v=>{const n=Number(v);if(!Number.isFinite(n)||n<=0)throw Error('القيمة يجب أن تكون موجبة');return n;};
  switch(type){
    case 'patient':add('patients',{name:required(d.name),phone:d.phone||'',history:d.history||''});break;
    case 'doctor':add('doctors',{name:required(d.name),specialty:required(d.specialty),hours:d.hours||''});break;
    case 'service':add('services',{name:required(d.name),price:positive(d.price)});break;
    case 'chair':add('chairs',{name:required(d.name)});break;
    case 'appointment':{
      const patient=ref('patients',d.patient),doctor=ref('doctors',d.doctor),chair=ref('chairs',d.chair),service=ref('services',d.service);
      const start=required(d.start),duration=positive(d.duration),t=Date.parse(start);
      if(!Number.isFinite(t)||!Number.isInteger(duration)||duration>480)throw Error('وقت الموعد أو مدته غير صحيح');
      if(s.appointments.some(a=>a.status!=='ملغي'&&(a.patient===patient||a.doctor===doctor||a.chair===chair)&&t<Date.parse(a.start)+a.duration*60000&&Date.parse(a.start)<t+duration*60000))throw Error('يوجد تعارض في وقت الطبيب أو الكرسي أو المريض');
      add('appointments',{patient,doctor,chair,service,start,duration,status:'مؤكد'});break;
    }
    case 'status':ref('appointments',d.id);s.appointments.find(x=>x.id===Number(d.id)).status=required(d.status);break;
    case 'treatment':add('treatments',{patient:ref('patients',d.patient),description:required(d.description),progress:'مخطط'});break;
    case 'session':add('sessions',{treatment:ref('treatments',d.treatment),date:required(d.date),notes:required(d.notes)});break;
    case 'progress':ref('treatments',d.id);s.treatments.find(x=>x.id===Number(d.id)).progress=required(d.progress);break;
    case 'chart':{
      const patient=ref('patients',d.patient),tooth=Number(d.tooth),condition=required(d.condition);
      const found=s.chart.find(x=>x.patient===patient&&x.tooth===tooth);
      if(found)found.condition=condition;else add('chart',{patient,tooth,condition});break;
    }
    case 'invoice':add('invoices',{patient:ref('patients',d.patient),amount:positive(d.amount),description:required(d.description)});break;
    case 'payment':{
      const invoice=ref('invoices',d.invoice),amount=positive(d.amount);
      const total=s.payments.filter(p=>p.invoice===invoice).reduce((n,p)=>n+p.amount,0);
      if(amount>s.invoices.find(i=>i.id===invoice).amount-total)throw Error('المبلغ يتجاوز الرصيد المتبقي');
      add('payments',{invoice,amount,date:new Date().toISOString()});break;
    }
    case 'settings':s.settings[0].name=required(d.name);break;
    default:throw Error('عملية غير معروفة');
  }
  add('activity',{action:type,date:new Date().toISOString()});
  return s;
}

const $=s=>document.querySelector(s);
const tooth='<path d="M12 5c-3-2-7-1-8 3-1 4 2 7 3 11 1 3 3 2 4-2l1-4 1 4c1 4 3 5 4 2 1-4 4-7 3-11-1-4-5-5-8-3Z"/><path d="M8 7c2-1 4 1 7 0"/>';
const paths={
  home:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3c3 1 4 3 4 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-13 4h3m3 0h3"/>',
  tooth, list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  bill:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2Z M8 8h8m-8 4h8"/>',
  chart:'<path d="M3 20h18M6 17v-6m6 6V5m6 12V8"/>',
  settings:'<circle cx="12" cy="12" r="4"/><path d="m10 3 4 0 1 3 3 1 3 3-2 3 0 3-3 3-3 0-3 2-3-2-3-1-1-4-1-3 3-3 3-1Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/>',
  bell:'<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4Zm5 3h4"/>'
};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(paths[k]||paths.list)+'</svg>';
$('#brandMark').innerHTML=icon('tooth');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages=[['home','نظرة عامة','home'],['appointments','المواعيد','calendar'],['patients','المرضى','people'],['chart','مخطط الأسنان','tooth'],['treatments','الخطط العلاجية','list'],['queue','قائمة الانتظار','clock'],['billing','الفواتير والدفعات','bill'],['portal','بوابة المريض','people'],['notifications','التذكيرات','bell'],['reports','التقارير','chart'],['settings','إعدادات العيادة','settings'],['activity','سجل النشاط','list']];
let data, page='home', view='admin', selectedPatient=1, action='', modalFields=[], filter='';
const views={
  admin:pages.map(p=>p[0]),
  doctor:['home','appointments','patients','chart','treatments','queue','reports'],
  reception:['home','appointments','patients','queue','billing','notifications'],
  patient:['portal']
};
const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const name=(table,id)=>data[table].find(x=>x.id===Number(id))?.name||'—';
const money=n=>Number(n||0).toLocaleString('ar-SA',{maximumFractionDigits:2});
const date=s=>{const d=new Date(s);return Number.isNaN(d.getTime())?'—':d.toLocaleString('ar',{dateStyle:'short',timeStyle:'short'})};
const badge=s=>'<span class="badge '+(s==='بالانتظار'?'wait':s==='مكتمل'||s==='ملغي'?'done':'')+'">'+esc(s)+'</span>';
const btn=(label,act,id='')=>'<button class="secondary" data-act="'+act+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
const primary=(label,act)=>'<button class="primary" data-act="'+act+'">＋ '+esc(label)+'</button>';
const head=(title,sub,button='')=>'<div class="page-head"><div><h1>'+title+'</h1><p class="sub">'+sub+'</p></div>'+button+'</div>';
const panel=(title,body,extra='')=>'<div class="panel"><div class="panel-head"><h2>'+title+'</h2>'+extra+'</div>'+body+'</div>';
const table=(headers,rows)=>rows.length?'<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">لا توجد سجلات حتى الآن</div>';
const todayAppointments=()=>data.appointments.filter(a=>a.start.startsWith(localDay())&&a.status!=='ملغي').sort((a,b)=>a.start.localeCompare(b.start));
const appointmentRows=items=>items.map(a=>[esc(name('patients',a.patient)),esc(name('doctors',a.doctor)),esc(date(a.start)),badge(a.status),btn('تحديث','status',a.id)]);
const art='<svg class="hero-art" viewBox="0 0 200 160" aria-hidden="true"><g fill="none" stroke="#b6f4e8" opacity=".48"><circle cx="100" cy="80" r="65"/><circle cx="100" cy="80" r="52"/><path d="M13 80h174M100 4v152" stroke-dasharray="3 6"/></g><g transform="translate(52 27) scale(4)" fill="#d6fff3" stroke="#82ded0" stroke-width="1" stroke-linejoin="round">'+tooth+'</g><g fill="#c6fff0"><path d="m157 20 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/><circle cx="34" cy="116" r="4"/></g></svg>';
function home(){
  const today=todayAppointments(), wait=data.appointments.filter(a=>a.status==='بالانتظار').length;
  const metrics=[['مواعيد اليوم',today.length,'calendar'],['إجمالي المرضى',data.patients.length,'people'],['في الانتظار',wait,'clock'],['المستحقات',money(balance()),'bill']];
  const counts=data.doctors.map(d=>[d.name,today.filter(a=>a.doctor===d.id).length]);
  return '<div class="hero"><div><p class="eyebrow">لوحة العيادة</p><h1>أهلاً بك في '+esc(data.settings[0].name)+'</h1><p>تابع مواعيد اليوم وملفات المرضى من مكان واحد.</p>'+primary('حجز موعد','appointment')+'</div>'+art+'</div>'+
  '<div class="metrics">'+metrics.map(([label,n,i])=>'<div class="metric"><div class="metric-top"><span class="caption">'+label+'</span><span class="metric-icon">'+icon(i)+'</span></div><strong>'+n+'</strong></div>').join('')+'</div>'+
  '<div class="dashboard-grid">'+panel('مواعيد اليوم',table(['المريض','الطبيب','الوقت','الحالة',''],appointmentRows(today)),btn('كل المواعيد','go','appointments'))+
  panel('توزيع المواعيد على الأطباء',counts.map(([n,c])=>'<div class="bar-row"><div class="bar-label"><span>'+esc(n)+'</span><b>'+c+'</b></div><div class="track"><div class="fill" style="width:'+(100*c/Math.max(1,...counts.map(x=>x[1])))+'%"></div></div></div>').join(''))+'</div>';
}
function balance(){return data.invoices.reduce((s,i)=>s+i.amount-data.payments.filter(p=>p.invoice===i.id).reduce((n,p)=>n+p.amount,0),0)}
function patientSelect(){return '<label class="field">المريض<select id="patientSelect">'+data.patients.map(p=>'<option value="'+p.id+'" '+(p.id===selectedPatient?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'}
function render(){
  $('#nav').innerHTML=pages.filter(([key])=>views[view].includes(key)).map(([key,label,i])=>'<button class="nav-item '+(page===key?'active':'')+'" data-act="go" data-id="'+key+'">'+icon(i)+label+'</button>').join('');
  $('#crumb').textContent=pages.find(p=>p[0]===page)[1];
  $('#today').textContent=new Date().toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long'});
  let html='';
  switch(page){
    case 'home':html=home();break;
    case 'patients':html=head('ملفات المرضى','بيانات المرضى والتاريخ المرضي',primary('إضافة مريض','patient'))+'<div class="toolbar"><input id="search" placeholder="ابحث بالاسم أو الهاتف" value="'+esc(filter)+'"></div>'+panel('دليل المرضى',table(['الاسم','الهاتف','التاريخ المرضي',''],data.patients.filter(p=>(p.name+' '+p.phone).includes(filter)).map(p=>[esc(p.name),esc(p.phone),esc(p.history),btn('مخطط الأسنان','patientChart',p.id)])));break;
    case 'appointments':html=head('المواعيد','إدارة الحجوزات والتحقق من تعارض الأوقات',primary('حجز موعد','appointment'))+panel('جميع المواعيد',table(['المريض','الطبيب','التاريخ والوقت','الحالة',''],appointmentRows([...data.appointments].sort((a,b)=>a.start.localeCompare(b.start)))));break;
    case 'queue':html=head('قائمة الانتظار','متابعة الحضور وحالة الجلسة')+panel('الحضور الحالي',table(['المريض','الطبيب','الوقت','الحالة',''],appointmentRows(data.appointments.filter(a=>['بالانتظار','في الجلسة'].includes(a.status)))));break;
    case 'chart':{
      const rows=[[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28],[48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]];
      html=head('مخطط الأسنان','اختر المريض ثم السن لتسجيل حالته')+panel('المخطط الدائم وفق FDI',patientSelect()+rows.map(row=>'<div class="teeth">'+row.map(t=>{const c=data.chart.find(x=>x.patient===selectedPatient&&x.tooth===t)?.condition||'سليم';return '<button class="tooth '+(c!=='سليم'?'changed':'')+'" data-act="tooth" data-id="'+t+'">'+icon('tooth')+'<b>'+t+'</b><span>'+esc(c)+'</span></button>'}).join('')+'</div>').join(''));break;
    }
    case 'treatments':html=head('الخطط العلاجية','متابعة تقدم الخطط العلاجية',primary('خطة جديدة','treatment'))+panel('الخطط',table(['المريض','الخطة','التقدم',''],data.treatments.map(t=>[esc(name('patients',t.patient)),esc(t.description),badge(t.progress),'<div class="row-actions">'+btn('تحديث','progress',t.id)+btn('إضافة جلسة','session',t.id)+'</div>'])))+panel('الجلسات',table(['الخطة','التاريخ','الملاحظات'],data.sessions.map(s=>[esc(data.treatments.find(t=>t.id===s.treatment)?.description),esc(s.date),esc(s.notes)])));break;
    case 'billing':html=head('الفواتير والدفعات','متابعة الفواتير والأرصدة',primary('فاتورة جديدة','invoice'))+panel('إجمالي المستحقات',money(balance()))+panel('الفواتير',table(['رقم','المريض','الوصف','المبلغ','المتبقي',''],data.invoices.map(i=>{const b=i.amount-data.payments.filter(p=>p.invoice===i.id).reduce((s,p)=>s+p.amount,0);return [i.id,esc(name('patients',i.patient)),esc(i.description),money(i.amount),money(b),'<div class="row-actions">'+(b>0?btn('تسجيل دفعة','payment',i.id):badge('مكتمل'))+btn('طباعة','printInvoice',i.id)+'</div>']})))+panel('الدفعات',table(['الفاتورة','المبلغ','التاريخ',''],data.payments.map(p=>[p.invoice,money(p.amount),esc(date(p.date)),btn('إيصال','printPayment',p.id)])));break;
    case 'portal':html=head('بوابة المريض','عرض تجريبي لرحلة المريض')+panel('ملف المريض',patientSelect()+table(['الموعد','الطبيب','الحالة'],data.appointments.filter(a=>a.patient===selectedPatient).map(a=>[esc(date(a.start)),esc(name('doctors',a.doctor)),badge(a.status)])),btn('طلب حجز','portalBooking'));break;
    case 'notifications':html=head('التذكيرات','قائمة المواعيد القادمة للمتابعة')+panel('المواعيد القادمة',table(['المريض','الموعد','الحالة'],data.appointments.filter(a=>a.start>=localDay()&&a.status==='مؤكد').sort((a,b)=>a.start.localeCompare(b.start)).map(a=>[esc(name('patients',a.patient)),esc(date(a.start)),badge(a.status)])));break;
    case 'reports':html=head('التقارير','ملخص تشغيلي من السجلات الحالية')+panel('حالات المواعيد',['مؤكد','بالانتظار','في الجلسة','مكتمل','ملغي'].map(s=>{const n=data.appointments.filter(a=>a.status===s).length;return '<div class="bar-row"><div class="bar-label">'+s+' <b>'+n+'</b></div><div class="track"><div class="fill" style="width:'+(100*n/Math.max(1,data.appointments.length))+'%"></div></div></div>'}).join(''))+panel('الملخص المالي',table(['الفواتير','المدفوعات','المستحقات'],[[money(data.invoices.reduce((s,i)=>s+i.amount,0)),money(data.payments.reduce((s,p)=>s+p.amount,0)),money(balance())]]));break;
    case 'settings':html=head('إعدادات العيادة','بيانات العيادة والموارد',btn('اسم العيادة','settings'))+panel('الأطباء',table(['الاسم','التخصص','الدوام'],data.doctors.map(d=>[esc(d.name),esc(d.specialty),esc(d.hours)])),btn('إضافة طبيب','doctor'))+panel('الخدمات',table(['الخدمة','السعر'],data.services.map(s=>[esc(s.name),money(s.price)])),btn('إضافة خدمة','service'))+panel('الكراسي',data.chairs.map(c=>'<p>'+esc(c.name)+'</p>').join(''),btn('إضافة كرسي','chair'));break;
    case 'activity':html=head('سجل النشاط','آخر التغييرات المسجلة في النسخة المحلية')+panel('العمليات',table(['العملية','التاريخ'],[...data.activity].reverse().map(a=>[esc(labels[a.action]||a.action),esc(date(a.date))])));break;
  }
  $('#content').innerHTML=html;
}
const labels={patient:'إضافة مريض',doctor:'إضافة طبيب',service:'إضافة خدمة',chair:'إضافة كرسي',appointment:'حجز موعد',status:'تحديث الموعد',treatment:'إضافة خطة',session:'إضافة جلسة',progress:'تحديث الخطة',chart:'تحديث السن',invoice:'إضافة فاتورة',payment:'تسجيل دفعة',settings:'تعديل العيادة'};
const field=(key,label,type='text',options=null,value='')=>({key,label,type,options,value});
const select=(key,label,items,value='')=>field(key,label,'select',items,value);
const refs=t=>data[t].map(x=>[x.id,x.name]);
const statuses=['مؤكد','بالانتظار','في الجلسة','مكتمل','ملغي'].map(x=>[x,x]);
function open(type,id=''){
  action=type;
  const patient=select('patient','المريض',refs('patients'),page==='portal'?selectedPatient:'');
  const defs={
    patient:[field('name','اسم المريض'),field('phone','الهاتف','tel'),field('history','التاريخ المرضي','textarea')],
    doctor:[field('name','اسم الطبيب'),field('specialty','التخصص'),field('hours','الدوام','text',null,'09:00 - 17:00')],
    service:[field('name','اسم الخدمة'),field('price','السعر','number')],
    chair:[field('name','اسم الكرسي')],
    appointment:[patient,select('doctor','الطبيب',refs('doctors')),select('chair','الكرسي',refs('chairs')),select('service','الخدمة',refs('services')),field('start','التاريخ والوقت','datetime-local',null,localDay()+'T09:00'),field('duration','المدة بالدقائق','number',null,30)],
    status:[select('status','الحالة',statuses,data.appointments.find(x=>x.id===Number(id))?.status)],
    treatment:[patient,field('description','وصف الخطة','textarea')],
    session:[field('date','تاريخ الجلسة','date',null,localDay()),field('notes','ملاحظات الجلسة','textarea')],
    progress:[select('progress','التقدم',['مخطط','قيد التنفيذ','مكتمل'].map(x=>[x,x]),data.treatments.find(x=>x.id===Number(id))?.progress)],
    chart:[select('condition','حالة السن',['سليم','تسوس','حشوة','تاج','مفقود','علاج جذور'].map(x=>[x,x]),data.chart.find(x=>x.patient===selectedPatient&&x.tooth===Number(id))?.condition||'سليم')],
    invoice:[patient,field('description','وصف الفاتورة'),field('amount','المبلغ','number')],
    payment:[field('amount','مبلغ الدفعة','number')],
    settings:[field('name','اسم العيادة','text',null,data.settings[0].name)]
  };
  modalFields=defs[type]; 
  if(view==='patient'&&type==='appointment') modalFields=modalFields.filter(f=>f.key!=='patient');
  $('#modalTitle').textContent=labels[type]+(type==='chart'?' '+id:'');
  $('#fields').innerHTML=modalFields.map(f=>{
    const attr='name="'+f.key+'" '+(f.key==='history'||f.key==='phone'?'':'required');
    let input=f.type==='select'?'<select '+attr+'>'+f.options.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(v)===String(f.value)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>':
      f.type==='textarea'?'<textarea '+attr+'>'+esc(f.value)+'</textarea>':'<input '+attr+' type="'+f.type+'" '+(f.type==='number'?'min="0.01" step="any"':'')+' value="'+esc(f.value)+'">';
    return '<label class="field">'+f.label+input+'</label>';
  }).join('');
  $('#error').textContent=''; $('#entry').dataset.id=id; $('#modal').showModal();
}
function submit(e){
  e.preventDefault();
  const payload=Object.fromEntries(new FormData($('#entry'))),id=$('#entry').dataset.id;
  if(['status','progress'].includes(action))payload.id=Number(id);
  if(action==='appointment'&&view==='patient')payload.patient=selectedPatient;
  if(action==='chart'){payload.patient=selectedPatient;payload.tooth=Number(id);}
  if(action==='payment')payload.invoice=Number(id);
  if(action==='session')payload.treatment=Number(id);
  try{
    const next=updateClinic(data,action,payload);
    localStorage.setItem(STORE_KEY,JSON.stringify(next));
    data=next;$('#modal').close();render();toast('تم حفظ التغييرات');
  }catch(err){$('#error').textContent=err.message||'تعذر حفظ البيانات';}
}
let timer;
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('#toast').style.display='none',2500)}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,id=b.dataset.id;
  if(act==='go'){page=id;filter='';$('#sidebar').classList.remove('open');render();return}
  if(act==='patientChart'){selectedPatient=Number(id);page='chart';render();return}
  if(act==='tooth'){open('chart',id);return}
  if(act==='portalBooking'){open('appointment');return}
  if(act==='printInvoice'||act==='printPayment'){
    const payment=act==='printPayment'?data.payments.find(p=>p.id===Number(id)):null;
    const invoice=data.invoices.find(i=>i.id===Number(payment?payment.invoice:id));
    if(!invoice)return;
    $('#receipt').innerHTML='<h1>'+esc(data.settings[0].name)+'</h1><h2>'+(payment?'إيصال دفعة رقم '+payment.id:'فاتورة رقم '+invoice.id)+'</h2><p>المريض: '+esc(name('patients',invoice.patient))+'</p><p>الوصف: '+esc(invoice.description)+'</p><p>المبلغ: '+money(payment?payment.amount:invoice.amount)+'</p>'+(payment?'<p>التاريخ: '+esc(date(payment.date))+'</p>':'');
    window.print();return;
  }
  open(act,id);
});
document.addEventListener('change',e=>{if(e.target.id==='patientSelect'){selectedPatient=Number(e.target.value);render()}});
document.addEventListener('input',e=>{if(e.target.id==='search'){filter=e.target.value;const pos=e.target.selectionStart;render();$('#search').focus();$('#search').setSelectionRange(pos,pos)}});
$('#entry').addEventListener('submit',submit);
$('#close').onclick=()=>$('#modal').close();
$('#menu').onclick=()=>$('#sidebar').classList.toggle('open');
$('#workspaceView').onchange=e=>{view=e.target.value;page=view==='patient'?'portal':'home';filter='';render()};
data=loadClinic();render();
const loginIcons={
  patient:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  doctor:'<path d="M5 3v7a5 5 0 0 0 10 0V3M3 3h4m6 0h4M10 15v2a4 4 0 0 0 8 0v-3"/><circle cx="19" cy="12" r="2"/>',
  reception:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
  admin:'<path d="m12 3 8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6z"/><path d="m9 12 2 2 4-5"/>'
};
const loginRoles=[['patient','المريض'],['doctor','الطبيب'],['reception','الاستقبال'],['admin','الإدارة']];
let loginRole='patient';
function loginIcon(role){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+loginIcons[role]+'</svg>'}
function selectLoginRole(role){
  loginRole=role;
  $('#loginRoles').innerHTML=loginRoles.map(([key,label])=>'<button type="button" class="login-role" data-role="'+key+'" aria-pressed="'+(key===role)+'"><span class="role-icon">'+loginIcon(key)+'</span>'+label+'</button>').join('');
  $('#loginSubtitle').textContent=role==='patient'?'أدخل رقم الجوال لتجربة بوابة المريض':'أدخل اسم المستخدم لتجربة مساحة العمل';
  $('#loginLabel').textContent=role==='patient'?'رقم الجوال':'اسم المستخدم';
  $('#loginName').type=role==='patient'?'tel':'text';
  $('#loginName').placeholder=role==='patient'?'رقم جوال تجريبي':'اسم مستخدم تجريبي';
  $('#loginName').value='';
}
$('#loginMark').innerHTML=icon('tooth');
$('#loginRoles').addEventListener('click',e=>{
  const button=e.target.closest('[data-role]');if(button)selectLoginRole(button.dataset.role);
});
$('#loginForm').addEventListener('submit',e=>{
  e.preventDefault();
  view=loginRole;page=view==='patient'?'portal':'home';
  $('#workspaceView').value=view;
  $('#login').hidden=true;$('#app').hidden=false;document.body.classList.add('signed-in');
  $('.avatar').textContent=loginRoles.find(([key])=>key===view)[1].charAt(0);
  $('#loginName').value='';
  render();
});
$('#exitView').addEventListener('click',()=>{
  $('#app').hidden=true;$('#login').hidden=false;document.body.classList.remove('signed-in');
  $('#loginName').value='';$('#sidebar').classList.remove('open');selectLoginRole(loginRole);
});
selectLoginRole('patient');
