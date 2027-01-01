const db=supabase.createClient('https://fomflzykequihcgypclf.supabase.co','sb_publishable_OSLseJNuyj9GwPhMQ-AY7Q_dTYYfVjn',{auth:{storageKey:'mgchem_session'}});
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
const TYPE={raw:'مواد خام',packaging:'مواد تغليف',semi:'نصف مصنعة',finished:'منتجات تامة',marketing:'أصول تسويقية'};
const MOVE={opening:'رصيد افتتاحي',in:'وارد',out:'منصرف'};
const F=(k,l,t,o)=>({k,l,t,o});
const CUR=F('currency','العملة','sel',{TRY:'TRY',USD:'USD',EUR:'EUR'});
const PAGES={
 items:['الأصناف',[F('code','الكود'),F('name','الاسم'),F('item_type','النوع','sel',TYPE),F('unit','الوحدة'),F('brand','العلامة'),F('pack_qty','عبوات بالكرتونة','n'),F('pallet_qty','كراتين بالطبلية','n'),F('density','الكثافة كجم/لتر','n'),F('barcode','باركود العبوة EAN-13'),F('case_barcode','باركود الكرتونة ITF-14'),F('min_stock','حد الأمان','n'),F('regrind_max_pct','معاد طحنه: أقصى نسبة % (للمعاد طحنه فقط)','n'),F('sale_price','سعر البيع','n'),CUR]],
 suppliers:['الموردين',[F('code','الكود'),F('name','الاسم'),F('supplies','يورد'),F('phone','الهاتف'),F('tax_no','الرقم الضريبي'),F('payment_days','أيام السداد','n'),F('opening_balance','رصيد أول المدة (موجب = له)','n'),CUR]],
 clients:['العملاء',[F('code','الكود'),F('name','الاسم'),F('segment','الشريحة'),F('phone','الهاتف'),F('city','المدينة'),F('credit_limit','الحد الائتماني','n'),F('opening_balance','رصيد أول المدة (موجب = عليه)','n'),CUR]]};
let page=decodeURIComponent(location.hash.slice(1))||'home';
const kpi=(icon,label,value,cls='')=>`<div class="kpi ${cls}"><i class="fa-solid ${icon}"></i><div><small>${label}</small><b>${value}</b></div></div>`;
const bars=(list)=>{const max=Math.max(1,...list.map(x=>x[1]));return list.map(([l,v])=>`<div class="row"><span>${esc(l)}</span><div class="meter"><u style="width:${v/max*100}%"></u></div><span>${fmt(Math.round(v))}</span></div>`).join('')};
function excel(){const wb=XLSX.utils.table_to_book($('main table'),{raw:true});XLSX.writeFile(wb,'MGCHEM.xlsx')}
const FILTER={items:['النوع',2],stock:['المخزن',0],suppliers:['العملة',7],clients:['العملة',7],purchases:['العملة',6],sales:['العملة',6]};
function tools(){const m=$('#main'),h=m.querySelector('h2');if(!h)return;
 const icon=NAV.flatMap(g=>g[2]).find(x=>x[0]===page)?.[1];
 h.outerHTML=`<div class="header"><span class="logo"><i class="fa-solid ${icon}"></i></span><div><h2>${h.innerHTML.replace(/ \(\d+\)$/,'')}</h2><small>MGCHEM</small></div><button id="rf" title="تحديث"><i class="fa-solid fa-rotate"></i></button><button id="lo" title="خروج"><i class="fa-solid fa-right-from-bracket"></i></button></div>`;
 $('#rf').onclick=()=>render();$('#lo').onclick=logout;
 const bar=m.querySelector('.bar'),q=$('#q');const kindKey=page.startsWith('wh:')?'stock':page.startsWith('r:')?'reg':page;FILTER.reg=[REG[page.slice(2)]?.[2][0],0];if(!bar||!FILTER[kindKey])return;
 const acts=document.createElement('div');acts.className='acts';bar.before(acts);
 const add=$('#add');add.className='g';add.insertAdjacentHTML('afterbegin','<i class="fa-solid fa-plus"></i> ');acts.append(add);
 acts.insertAdjacentHTML('beforeend','<button id="xl"><i class="fa-solid fa-file-excel"></i> تصدير Excel</button><button id="pr"><i class="fa-solid fa-print"></i> طباعة</button><button id="im"><i class="fa-solid fa-file-import"></i> استيراد Excel</button>');
 const body=m.querySelector('.wrap table'),rows=[...body.rows].slice(1).filter(r=>r.cells.length>1),[label,col]=FILTER[kindKey];
 const vals=[...new Set(rows.map(r=>r.cells[col].textContent))].filter(Boolean);
 bar.innerHTML='';bar.insertAdjacentHTML('beforeend',`<label><i class="fa-solid fa-magnifying-glass"></i> بحث</label>`);bar.append(q);
 bar.insertAdjacentHTML('beforeend',`<label><i class="fa-solid fa-filter"></i> ${label}</label><select id="sel"><option value="">الكل</option>${vals.map(v=>`<option>${esc(v)}</option>`).join('')}</select><button id="rs"><i class="fa-solid fa-rotate-left"></i> إلغاء</button>`);
 bar.insertAdjacentHTML('afterend','<div class="count"><span>الإجمالي: <b id="n"></b></span><span class="pg"><button id="prev">السابق</button><span id="pn"></span><button id="next">التالي</button><select id="size"><option value="50">50 / صفحة</option><option value="100">100 / صفحة</option><option value="100000">الكل</option></select></span></div>');
 let at=0;const show=()=>{const t=q.value.toLowerCase(),f=$('#sel').value,hit=rows.filter(r=>r.textContent.toLowerCase().includes(t)&&(!f||r.cells[col].textContent===f)),size=Number($('#size').value),pages=Math.max(1,Math.ceil(hit.length/size));
  at=Math.min(at,pages-1);rows.forEach(r=>r.hidden=true);hit.slice(at*size,(at+1)*size).forEach(r=>r.hidden=false);$('#n').textContent=hit.length;$('#pn').textContent=`${at+1} من ${pages}`};
 const first=()=>{at=0;show()};q.oninput=first;$('#sel').onchange=first;$('#size').onchange=first;
 $('#rs').onclick=()=>{q.value='';$('#sel').value='';first()};$('#prev').onclick=()=>{at=Math.max(0,at-1);show()};$('#next').onclick=()=>{at++;show()};
 $('#xl').onclick=()=>XLSX.writeFile(XLSX.utils.table_to_book(body,{raw:true}),'MGCHEM.xlsx');$('#pr').onclick=()=>{rows.forEach(r=>r.hidden=false);print();show()};$('#im').onclick=()=>{page='import';render()};show()}
let charts=[];
async function home(){const[items,sup,cl,whs,moves,sales,buys]=await Promise.all(['items','suppliers','clients','warehouses','stock_movements','sales','purchases'].map(t=>all(t)));
 const cm=await all('cash_moves'),rets=await all('returns');
 const I=Object.fromEntries(items.map(i=>[i.id,i])),C=Object.fromEntries(cl.map(x=>[x.id,x])),q={};let stockVal=0;
 for(const m of moves){const n=(m.move_type==='out'?-1:1)*m.quantity;q[m.item_id]=(q[m.item_id]||0)+n;stockVal+=n*m.unit_cost}
 const tl=v=>Number(v.total)*Number(v.rate||1),sum=a=>a.reduce((t,v)=>t+tl(v),0),of=(a,m)=>a.filter(v=>v.invoice_date.startsWith(m));
 const ym=d=>d.toLocaleDateString('en-CA').slice(0,7),shift=(m,k)=>{const[y,n]=m.split('-');return ym(new Date(y,n-1+k,1))};
 const balance=(ps,inv,fk)=>ps.reduce((t,p)=>t+Number(p.opening_balance)+inv.filter(v=>v[fk]===p.id).reduce((s,v)=>s+v.total-v.paid,0)-extra(cm,fk,p.id)-retSum(rets,fk==='client_id'?'sales':'purchases',p.id),0);
 const low=items.filter(i=>i.min_stock>0&&(q[i.id]||0)<i.min_stock);
 const recent=[...sales.map(v=>({...v,k:'فاتورة بيع',who:C[v.client_id]?.name})),...buys.map(v=>({...v,k:'فاتورة شراء',who:sup.find(s=>s.id===v.supplier_id)?.name}))].sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,5);
 const quick=[['newsale','fa-file-circle-plus','فاتورة بيع'],['newpurchase','fa-cart-plus','فاتورة شراء'],['items','fa-cube','صنف جديد',1],['clients','fa-user-plus','عميل جديد',1],['suppliers','fa-truck-field','مورد جديد',1],['stock','fa-right-left','حركة مخزون',1]];
 let target=0;try{target=Number(localStorage.getItem('target'))||0}catch(e){}
 const rows=a=>a.join('')||'<p class="empty">لا توجد بيانات بعد</p>';
 $('#main').innerHTML=`<div class="header"><span><b>الرئيسية</b> / لوحة التحكم</span><input id="gs" list="gl" placeholder="ابحث عن صنف أو عميل أو مورد"><datalist id="gl">${[...items.map(i=>['items',i.name]),...cl.map(i=>['clients',i.name]),...sup.map(i=>['suppliers',i.name])].map(x=>`<option value="${esc(x[1])}" data-p="${x[0]}">`).join('')}</datalist>
  <button id="bell" title="أصناف قربت تنفد"><i class="fa-solid fa-bell"></i><em>${low.length}</em></button><span class="chip"><u>${esc(me.name?.[0])}</u>${esc(me.name)}</span><button id="lo" title="خروج"><i class="fa-solid fa-right-from-bracket"></i></button></div>
 <div class="hello"><div><h1>مرحباً بك في نظام المصنع</h1><p>ملخص أداء المبيعات والمخزون.</p></div><label>الشهر <input type="month" id="mon" value="${ym(new Date())}"></label><div class="goal" id="goal" title="اضغط لتحديد الهدف"></div></div>
 <div class="quick">${quick.map(([p,i,t,add])=>`<button data-go="${p}" data-add="${add||''}"><i class="fa-solid ${i}"></i>${t}</button>`).join('')}</div>
 <div class="stats" id="cards"></div>
 <div class="dash"><div class="box"><div class="hd"><div><h3>أداء المبيعات الشهري</h3><small>المبيعات والمشتريات حتى الشهر المختار</small></div><span class="seg" id="span"><button data-n="6" class="on">6 أشهر</button><button data-n="12">12 شهر</button></span></div><div class="cv"><canvas id="c1"></canvas></div></div>
 <div class="box"><div class="hd"><div><h3>توزيع المبيعات</h3><small>الشهر المختار</small></div><span class="seg" id="by"><button data-n="p" class="on">المنتجات</button><button data-n="c">العملاء</button></span></div><div class="cv"><canvas id="c2"></canvas><p class="empty" id="no2">لا توجد مبيعات في هذا الشهر</p></div></div>
 <div><div class="box"><div class="hd"><h3>أفضل العملاء</h3></div><div id="top"></div></div>
  <div class="box"><div class="hd"><h3>النشاط الأخير</h3><a data-go="sales">عرض الكل</a></div>${rows(recent.map(v=>`<div class="li"><span><b>${v.k} ${esc(v.invoice_no)}</b><small>${esc(v.who)}</small></span><b>${fmt(v.total)}</b></div>`))}</div>
  <div class="box"><div class="hd"><h3>أصناف نفدت أو قربت</h3><a data-go="stock">المخزن</a></div>${rows(low.slice(0,5).map(i=>`<div class="li"><span><b>${esc(i.name.split(' - ')[0])}</b><small>الحد ${fmt(i.min_stock)}</small></span><b>${fmt(q[i.id]||0)}</b></div>`))}</div></div></div>`;
 const go=(p,after)=>{page=p;render(after)};
 $('#main').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go,b.dataset.add?()=>$('#add')?.click():null));
 $('#lo').onclick=logout;$('#bell').onclick=()=>go('stock');
 $('#gs').onchange=e=>{const v=e.target.value,o=[...$('#gl').options].find(x=>x.value===v);if(o)go(o.dataset.p,()=>{$('#q').value=v;$('#q').dispatchEvent(new Event('input'))})};
 if(window.Chart)Chart.defaults.font.family='Cairo';const pal=['#0e1c2e','#9c7a3c','#1f7a5a','#2c5d8f','#a8402c','#8a8577'];
 const spark=a=>{const max=Math.max(1,...a);return`<svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${a.map((v,i)=>`${i*20},${28-v/max*26}`).join(' ')}"/></svg>`};
 let n=6,by='p';
 const draw=()=>{const M=$('#mon').value||ym(new Date()),ms=k=>[...Array(k)].map((_,i)=>shift(M,i-k+1)),series=a=>ms(6).map(m=>sum(of(a,m)));
  const card=(color,icon,label,value,a)=>{let foot='—';if(a){const p=a[4],c=a[5];foot=p?`<span class="${c>=p?'up':'down'}">${c>=p?'▲':'▼'} ${fmt(Math.abs((c-p)/p*100))}%</span> عن الشهر السابق`:'لا توجد مقارنة'}return`<div class="stat-card" style="--swatch:${color}"><div class="bar" style="padding:0;margin:0;border:0;border-radius:0"></div><div class="body"><div class="label"><i class="fa-solid ${icon}"></i> ${label}</div><div class="number">${fmt(Math.round(value))}</div><div class="spark-wrap">${a?spark(a):''}</div><div class="foot"><span class="period">${foot}</span></div></div></div>`};
  const s=series(sales),b=series(buys);$('#cards').innerHTML=card('#2c5d8f','fa-wallet','المبيعات',s[5],s)+card('#b8862b','fa-cart-shopping','المشتريات',b[5],b)+card('#1f7a5a','fa-users','رصيد العملاء',balance(cl,sales,'client_id'))+card('#9c7a3c','fa-truck','رصيد الموردين',balance(sup,buys,'supplier_id'))+card('#a8402c','fa-boxes-stacked','قيمة المخزون',stockVal);
  const pct=target?Math.round(s[5]/target*100):0;$('#goal').innerHTML=`<small>هدف الشهر <b>${pct}%</b></small><div class="meter"><u style="width:${Math.min(100,pct)}%"></u></div><small>${fmt(s[5])} / ${target?fmt(target):'غير محدد'}</small>`;
  const month=of(sales,M),agg={};for(const v of month){if(by==='c'){const k=C[v.client_id]?.name;agg[k]=(agg[k]||0)+tl(v)}else for(const l of v.lines||[]){const k=I[l.item_id]?.name.split(' - ')[0];agg[k]=(agg[k]||0)+l.quantity*l.price*(v.rate||1)}}
  const d=Object.entries(agg).sort((a,b)=>b[1]-a[1]),parts=d.slice(0,5);if(d.length>5)parts.push(['أخرى',d.slice(5).reduce((t,x)=>t+x[1],0)]);$('#no2').hidden=!!parts.length;
  const top=cl.map(c=>[c.name,sum(month.filter(v=>v.client_id===c.id))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5);$('#top').innerHTML=rows(top.map((x,i)=>`<div class="li"><span><b>${i+1}. ${esc(x[0])}</b></span><b>${fmt(x[1])}</b></div>`));
  charts.forEach(c=>c.destroy());charts=[];if(!window.Chart)return;const L=ms(n);
  charts.push(new Chart($('#c1'),{type:'bar',data:{labels:L,datasets:[{label:'المبيعات',data:L.map(m=>sum(of(sales,m))),backgroundColor:'#9c7a3c',borderRadius:6},{label:'المشتريات',data:L.map(m=>sum(of(buys,m))),backgroundColor:'#0e1c2e',borderRadius:6}]},options:{maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}}));
  if(parts.length)charts.push(new Chart($('#c2'),{type:'doughnut',data:{labels:parts.map(x=>x[0]),datasets:[{data:parts.map(x=>x[1]),backgroundColor:pal}]},options:{maintainAspectRatio:false,cutout:'68%',plugins:{legend:{position:'bottom'}}}}))};
 const seg=(id,set)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;$(id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));set(b.dataset.n);draw()};
 seg('#span',v=>n=Number(v));seg('#by',v=>by=v);$('#mon').onchange=draw;
 $('#goal').onclick=()=>dialog('هدف مبيعات الشهر',[F('t','الهدف بالليرة','n')],{t:target||''},async o=>{target=o.t||0;try{localStorage.setItem('target',target)}catch(e){}return{}},draw);draw()}
async function all(t,order){let out=[];for(let i=0;;i+=1000){let q=db.from(t).select('*').range(i,i+999);if(order)q=q.order(order);if(!['warehouses','stock_balances','recipe_lines','production_orders','production_runs'].includes(t))q=q.is('deleted_at',null);
 const{data,error}=await q;if(error)throw error;out=out.concat(data);if(data.length<1000)return out}}
const nm=v=>{const p=String(v??'').split(' - ');if(LANG==='tr'&&p.length>1)p.push(p.shift());return esc(p[0])+(p.length>1?`<small>${esc(p.slice(1).join(' - '))}</small>`:'')};
const LEG='<p class="legend"><i></i>الشريط الأصفر: بيانات تقديرية تحتاج تأكيد</p>';
const COL=['#0f6b54','#2a9d8f','#f2a900','#e76f51','#7b6cd9','#8a9a94'];
const fail=e=>alert('لم يتم التنفيذ: '+e.message);
function table(heads,rows){return`<div class="wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')||`<tr><td colspan="${heads.length}">لا توجد بيانات بعد</td></tr>`}</table></div>`}
function search(){const s=$('#q');if(s)s.oninput=()=>document.querySelectorAll('main tr').forEach((r,i)=>{if(i)r.hidden=!r.textContent.toLowerCase().includes(s.value.toLowerCase())})}
function dialog(title,fields,values,save,done){const d=$('#dlg');
 d.innerHTML=`<form><h3>${title}</h3>${fields.map(f=>`<label>${f.l}${f.t==='sel'?`<select name="${f.k}">${Object.entries(f.o).map(([v,l])=>`<option value="${esc(v)}" ${values[f.k]===v?'selected':''}>${esc(l)}</option>`).join('')}</select>`
  :`<input name="${f.k}" type="${f.t==='n'?'number':f.t==='d'?'date':'text'}" step="any" value="${esc(values[f.k])}" ${['code','name','unit','quantity'].includes(f.k)?'required':''}>`}</label>`).join('')}<button class="p">حفظ</button> <button type="button" id="x">إلغاء</button></form>`;
 $('#x').onclick=()=>d.close();
 d.firstChild.onsubmit=async e=>{e.preventDefault();const o={};fields.forEach(f=>{const v=e.target.elements[f.k].value.trim();o[f.k]=v===''?(['min_stock','opening_balance','credit_limit','unit_cost'].includes(f.k)?0:null):f.t==='n'?Number(v):v});
  const{error}=await save(o);if(error)return fail(error);d.close();(done||render)()};
 d.showModal()}
async function crud(t){const[title,fields]=PAGES[t],data=await all(t,'code'),m=$('#main');
 m.innerHTML=`<h2>${title} (${data.length})</h2><div class="bar"><input id="q" placeholder="بحث"><button class="p" id="add">إضافة</button></div>`+
 LEG+table([...fields.map(f=>f.l),''],data.map(r=>`<tr class="${r.is_estimate?'est':''}">${fields.map(f=>`<td>${f.k==='name'?nm(r.name):esc(f.t==='sel'?f.o[r[f.k]]:f.t==='n'&&r[f.k]!=null?fmt(r[f.k]):r[f.k])}</td>`).join('')}<td><button data-e="${r.id}">تعديل</button> <button data-d="${r.id}">حذف</button></td></tr>`));
 $('#add').onclick=()=>dialog('إضافة',fields,{},o=>db.from(t).insert({...o,company_id:me.company_id}));
 m.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const r=data.find(x=>x.id===b.dataset.e);dialog('تعديل',[...fields,F('is_estimate','حالة البيانات','sel',{true:'تقديرية',false:'مؤكدة'})],{...r,is_estimate:String(r.is_estimate)},o=>db.from(t).update({...o,is_estimate:o.is_estimate==='true'}).eq('id',r.id))});
 m.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('حذف هذا السجل؟'))return;const{error}=await db.from(t).update({deleted_at:new Date().toISOString()}).eq('id',b.dataset.d);error?fail(error):render()});search()}
async function stock(only){const[items,whs,moves]=await Promise.all([all('items','code'),all('warehouses','name'),all('stock_movements','created_at')]);
 const I=Object.fromEntries(items.map(i=>[i.id,i])),W=Object.fromEntries(whs.map(w=>[w.id,w.name])),bal={},val={};
 for(const x of moves){const k=[x.item_id,x.warehouse_id,x.lot_no,x.expiry_date].join('|'),q=(x.move_type==='out'?-1:1)*x.quantity;bal[k]??={...x,quantity:0,est:false};bal[k].quantity+=q;bal[k].est||=x.is_estimate;val[x.warehouse_id]=(val[x.warehouse_id]||0)+q*x.unit_cost}
 const list=Object.values(bal).filter(b=>Math.abs(b.quantity)>1e-9&&(!only||W[b.warehouse_id]===only));
 const total=Object.values(val).reduce((t,v)=>t+v,0);
 $('#main').innerHTML=`<h2>${only?'مخزن '+esc(only):'أرصدة المخزون'}</h2><div class="sum"><small>إجمالي قيمة المخزون</small><div class="tot">${fmt(Math.round(total))} ليرة</div>
 <div class="track">${whs.map((w,i)=>`<span style="width:${total?(val[w.id]||0)/total*100:0}%;background:${COL[i%6]}"></span>`).join('')}</div>
 <div class="stats">${whs.map((w,i)=>`<div><small><i style="background:${COL[i%6]}"></i>${esc(w.name)}</small><b>${fmt(Math.round(val[w.id]||0))}</b></div>`).join('')}</div></div>
 <div class="bar"><input id="q" placeholder="بحث"><button class="p" id="add">تسجيل حركة</button></div>`+
 LEG+table(['المخزن','الكود','الصنف','الدفعة','الانتهاء','الكمية','الوحدة'],list.map(b=>`<tr class="${b.est?'est':''}"><td>${esc(W[b.warehouse_id])}</td><td>${esc(I[b.item_id]?.code)}</td><td>${nm(I[b.item_id]?.name)}</td><td>${esc(b.lot_no)}</td><td>${esc(b.expiry_date)}</td><td>${fmt(b.quantity)}</td><td>${esc(I[b.item_id]?.unit)}</td></tr>`));
 $('#add').onclick=()=>dialog('حركة مخزون',[F('item_id','الصنف','sel',Object.fromEntries(items.map(i=>[i.id,i.code+' - '+i.name]))),F('warehouse_id','المخزن','sel',W),F('move_type','نوع الحركة','sel',MOVE),F('quantity','الكمية','n'),F('unit_cost','تكلفة الوحدة','n'),F('lot_no','رقم الدفعة'),F('expiry_date','تاريخ الانتهاء','d'),F('move_date','تاريخ الحركة','d')],
  {move_type:'in',move_date:new Date().toLocaleDateString('en-CA')},async o=>{
   if(!(o.quantity>0))return{error:{message:'الكمية لازم تكون أكبر من صفر'}};
   if(o.move_type==='out'){const b=bal[[o.item_id,o.warehouse_id,o.lot_no,o.expiry_date].join('|')];if(!b||b.quantity<o.quantity)return{error:{message:'الرصيد لا يكفي لهذه الدفعة (اكتب رقم الدفعة وتاريخ الانتهاء كما في الجدول)'}}}
   o.move_date??=new Date().toLocaleDateString('en-CA');return db.from('stock_movements').insert({...o,company_id:me.company_id})});search()}
function importer(){$('#main').innerHTML=`<h2>استيراد ملف البيانات</h2><p>الأكواد الموجودة لا تتغير. أرصدة المخزون الافتتاحية تُستورد مرة واحدة فقط.</p><input type="file" id="f" accept=".xlsx"><div id="out"></div>${me.role==='admin'?'<div class="box" style="margin-top:18px"><h3>النسخة الاحتياطية</h3><p>تنزيل كل بيانات النظام في ملف Excel.</p><button class="p" id="bk">تنزيل نسخة احتياطية</button></div>':''}`;
 if($('#bk'))$('#bk').onclick=e=>backup(e.target);
 $('#f').onchange=async e=>{const file=e.target.files[0];if(!file)return;const out=$('#out');
  try{const d=parseBook(XLSX,XLSX.read(await file.arrayBuffer(),{cellStyles:true}));
   out.innerHTML=`<p>أصناف: ${d.items.length}، موردين: ${d.suppliers.length}، عملاء: ${d.clients.length}، أرصدة مخزون: ${d.stock.length}، سطور تركيبات: ${d.recipes.length}، سجلات أخرى: ${Object.values(d.registers).flat().length}</p><button class="p" id="run">استيراد</button>`;
   $('#run').onclick=async ev=>{ev.target.disabled=true;try{
     for(const t of ['items','suppliers','clients'])if(d[t].length){const{error}=await db.from(t).upsert(d[t].map(r=>({...r,company_id:me.company_id})),{onConflict:'company_id,code',ignoreDuplicates:true});if(error)throw error}
     const{count,error:ce}=await db.from('stock_movements').select('id',{count:'exact',head:true}).eq('move_type','opening');if(ce)throw ce;
     let note='أرصدة المخزون موجودة من قبل فلم تتكرر.';
     if(!count){const I=Object.fromEntries((await all('items')).map(i=>[i.code,i.id])),W=Object.fromEntries((await all('warehouses')).map(w=>[w.name,w.id]));
      const bad=d.stock.filter(s=>!I[s.code]);if(bad.length)throw new Error('أكواد غير موجودة: '+bad.map(s=>s.code).join(', '));
      const{error}=await db.from('stock_movements').insert(d.stock.map(({wh,code,...s})=>({...s,company_id:me.company_id,item_id:I[code],warehouse_id:W[wh],move_type:'opening',move_date:'2027-01-01'})));if(error)throw error;note=''}
     if(d.recipes.length){const I=Object.fromEntries((await all('items')).map(i=>[i.code,i.id]));const bad=d.recipes.filter(r=>!I[r.product]||!I[r.component]);if(bad.length)throw new Error('أكواد تركيبات غير موجودة');
      const{error}=await db.from('recipe_lines').upsert(d.recipes.map(({product,component,...r})=>({...r,company_id:me.company_id,product_id:I[product],component_id:I[component]})),{onConflict:'company_id,product_id,version,component_id',ignoreDuplicates:true});if(error)throw error}
     const have=new Set((await all('registers')).map(r=>r.kind)),regs=Object.entries(d.registers).flatMap(([kind,list])=>have.has(kind)?[]:list.map(r=>({...r,kind,company_id:me.company_id})));
     if(regs.length){const{error}=await db.from('registers').insert(regs);if(error)throw error}
     out.innerHTML='<p><b>تم الاستيراد.</b> '+note+'</p>'}catch(x){fail(x);ev.target.disabled=false}}
  }catch(x){fail(x)}}}
const REG={maintenance:['أوامر الصيانة','',['التاريخ (تاريخ الأمر)','الآلة أو القالب','نوع الصيانة','الوصف','التكلفة','الفني','الحالة']],
 salesmen:['المندوبين','',['الاسم','الهاتف','المنطقة','نسبة العمولة']],
 export:['شحنات التصدير','',['رقم الشحنة','العميل','الدولة','تاريخ الشحن','رقم الحاوية','قيمة البضاعة','العملة','رقم البيان الجمركي','الحالة']],machines:['الآلات والقوالب','الآلات والقوالب',['الكود','الاسم','خط الانتاج','الطاقه الانتاجيه في الساعه','عدد دورات القالب','دورات منذ الصيانة','حد دورات الصيانة','آخر صيانة']],
  lines:['الخطوط والخزانات','',['الاسم','النوع (خط أو خزان)','الطاقه في الساعه','سعة الخزان']],
  routes:['مسارات التصنيع','',['اسم المسار','كود المنتج','الخط','المراحل بالترتيب','الطاقه في الساعه']],
 assets:['الأصول الثابتة والمركبات','الأصول الثابتة والمركبات',['الكود','الوصف','رقم اللوحة أو التسلسلي','تاريخ الشراء','سعر الشراء','معدل الاهلاك','مجمع الإهلاك','العمر بالسنوات']],
 cash:['الصناديق والبنوك','الصناديق والبنوك',['النوع','الاسم','العملة','رصيد 1-1']],
 cheques:['الشيكات والكمبيالات','الشيكات والكمبيالات',['النوع','الاتجاه','الرقم','الطرف','البنك','تاريخ الاستحقاق','المبلغ','العملة']],
 liabilities:['التزامات أخرى','التزامات اخرى',['البند','البيان أو الجهة','المبلغ','العملة','تاريخ الاستحقاق']],
 employees:['الموظفين','الموظفين',['الكود','الاسم','الهاتف','القسم','الوظيفة','تاريخ التعيين','الراتب الأساسي','البدلات','رصيد السلف','رصيد الإجازات','مؤمن بالتأمينات؟']],
 access:['الصلاحيات المطلوبة','الصلاحيات',['الاسم','القسم','يرى الأسعار؟','يرى التكلفة؟','يرى الرواتب؟']],
 posm:['الثلاجات والاستاندات','الثلاجات والاستاندات',['الرقم التسلسلي','النوع','كود العميل','تاريخ التسليم','القيمة']]};
const WH=['خامات','حبيبات بلاستيك','تغليف','منتج تام','حجر صحي تحت الفحص','مرتجعات وتوالف'];
const NAV=[['','',[['home','fa-house','الرئيسية']]],
 ['الشركة','fa-building',[['company','fa-building','بيانات الشركة']]],
 ['العملاء والمبيعات','fa-users',[['clients','fa-users','العملاء'],['statement','fa-file-invoice-dollar','كشف حساب العميل'],['pos','fa-cash-register','الكاشير'],['newsale','fa-file-circle-plus','فاتورة بيع جديدة'],['sales','fa-receipt','فواتير المبيعات'],['saleslog','fa-chart-line','سجل المبيعات'],['prices','fa-tags','قوائم الأسعار'],['r:salesmen','fa-user-tie','المندوبين'],['commission','fa-percent','عمولات المندوبين'],['r:export','fa-ship','شحنات التصدير'],['r:posm','fa-snowflake','الثلاجات والاستاندات']]],
 ['الموردين والمشتريات','fa-truck',[['suppliers','fa-truck-field','الموردين'],['requests','fa-hand','طلبات الشراء'],['orders','fa-clipboard-list','أوامر الشراء'],['receipts','fa-dolly','أذون الاستلام'],['newpurchase','fa-cart-plus','فاتورة شراء جديدة'],['purchases','fa-cart-shopping','فواتير المشتريات']]],
 ['المخازن','fa-warehouse',[['items','fa-cubes','دليل الأصناف'],['materials','fa-flask-vial','الخامات ومواد التغليف'],['products','fa-cubes','المنتجات'],['stock','fa-layer-group','كل الأرصدة'],['rawstock','fa-boxes-stacked','مخزن الخامات (رولكس)'],['fgstock','fa-pallet','مخزن المنتج التام (رولكس)'],['transfer','fa-right-left','التحويل بين المخازن'],['count','fa-clipboard-check','جرد المخازن'],...WH.map(w=>['wh:'+w,'fa-warehouse',w])]],
 ['الجودة','fa-vial-circle-check',[['quality','fa-vial','فحص الجودة'],['recall','fa-bullhorn','استدعاء الدفعة']]],
 ['الإنتاج','fa-industry',[['recipes','fa-flask','التركيبات'],['production','fa-industry','أوامر الإنتاج'],['variance','fa-scale-unbalanced','المعياري مقابل الفعلي'],['r:lines','fa-industry','الخطوط والخزانات'],['r:routes','fa-route','مسارات التصنيع'],['r:machines','fa-gears','الآلات والقوالب'],['r:maintenance','fa-screwdriver-wrench','أوامر الصيانة']]],
 ['المالية والأصول','fa-coins',[['treasury','fa-cash-register','الخزينة: تحصيل وسداد'],['journal','fa-book','قيود اليومية'],['trial','fa-scale-balanced','ميزان المراجعة'],['statements','fa-file-invoice-dollar','القوائم المالية'],['costing','fa-calculator','التكاليف والإهلاك'],['aging','fa-hourglass-half','أعمار الديون'],['profit','fa-chart-line','الربحية'],['r:cash','fa-vault','الصناديق والبنوك'],['r:cheques','fa-money-check','الشيكات والكمبيالات'],['r:liabilities','fa-scale-balanced','التزامات أخرى'],['r:assets','fa-truck-moving','الأصول والمركبات']]],
 ['الموظفين','fa-id-badge',[['r:employees','fa-id-badge','الموظفين'],['payroll','fa-money-bill-wave','الرواتب والحضور'],['r:access','fa-user-lock','الصلاحيات']]],
 ['الإعدادات','fa-gear',[['users','fa-user-gear','المستخدمين والصلاحيات'],['audit','fa-clipboard-list','سجل التدقيق'],['import','fa-file-import','استيراد البيانات']]]];
async function logout(){await db.auth.signOut();location.reload()}
function render(after){if(page==='rawstock'||page==='fgstock'){location.href=(page==='rawstock'?'raw-material-stock':'finished-goods-stock')+'.html';return}if(page==='home'&&!location.search.includes('signup')){location.href='index.html';return}if(page==='r:employees'){location.href='employees.html';return}if(['clients','suppliers','statement','materials','products','saleslog'].includes(page)){location.href=(page==='saleslog'?'sales':page)+'.html';return}history.replaceState(null,'','#'+encodeURIComponent(page));const link=([k,i,t])=>`<a data-p="${k}" class="item${k===page?' active':''}"><i class="fa-solid ${i}"></i> ${t}</a>`;
 const groups=NAV.map(([g,i,all])=>[g,i,all.filter(x=>allowed(x[0]))]).filter(x=>x[2].length);
 $('#nav').classList.remove('open');
 $('#nav').innerHTML=`<div class="brand"><div class="mark"><i class="fa-solid fa-industry"></i></div><div class="text">نظام المصنع<span>MGCHEM</span></div></div><div class="menu"><div class="menu-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" id="ns" placeholder="ابحث في القائمة…"></div>`+
 groups.map(([g,i,l])=>{if(!g)return l.map(link).join('');const on=l.some(x=>x[0]===page);return`<div class="group${on?' open has-active':''}"><button type="button" class="group-head"><i class="fa-solid ${i} gicon"></i><span class="glabel">${g}</span><span class="gcount">${l.length}</span><i class="fa-solid fa-chevron-down chev"></i></button><div class="group-body">${l.map(link).join('')}</div></div>`}).join('')+
 `</div><div class="footer"><div class="user"><div class="avatar">${esc(me.name?.[0])}</div><div class="info"><div class="name">${esc(me.name)}</div><div class="role">${me.role==='admin'?'مدير النظام':'موظف'}</div></div><button class="logout" title="خروج"><i class="fa-solid fa-arrow-right-from-bracket"></i></button></div></div>`;
 $('#nav').querySelectorAll('a[data-p]').forEach(b=>b.onclick=()=>{const f={newsale:'add-invoice.html',newpurchase:'purchases.html',treasury:'treasury.html',recipes:'formulations.html',production:'production-orders.html',quality:'quality.html'}[b.dataset.p];if(f&&me.role==='admin')return void(location.href=f);page=b.dataset.p;render()});
 $('#nav').querySelectorAll('.group-head').forEach(b=>b.onclick=()=>b.parentNode.classList.toggle('open'));
 $('#nav .logout').onclick=logout;
 $('#ns').oninput=e=>{const v=e.target.value.toLowerCase();$('#nav .menu').classList.toggle('searching',!!v);$('#nav').querySelectorAll('a.item').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(v));$('#nav').querySelectorAll('.group').forEach(d=>d.hidden=!d.querySelector('a.item:not([hidden])'))};
 $('#main').textContent='جار التحميل…';
 Promise.resolve(page==='r:maintenance'?maintenance():page==='payroll'?payroll():page==='costing'?costing():page==='statements'?statements():page==='journal'?journal():page==='trial'?trial():page==='variance'?variance():page==='aging'?aging():page==='profit'?profit():page==='production'?production():page==='pos'?pos():page==='commission'?commission():page==='quality'?quality():page==='recall'?recall():page==='requests'?requests():page==='receipts'?receipts():page==='orders'?orders():page==='prices'?prices():page==='transfer'?transfer():page==='count'?count():page==='users'?users():page==='audit'?audit():page==='treasury'?treasury():page==='import'?importer():page==='company'?company():page.startsWith('r:')?register(page.slice(2)):page.startsWith('wh:')?stock(page.slice(3)):page==='home'?home():page==='purchases'||page==='sales'?invoiceList(page):page==='newsale'?invoiceNew('sales'):page==='newpurchase'?invoiceNew('purchases'):page==='recipes'?recipes():page==='stock'?stock():crud(page)).then(()=>page!=='home'&&tools()).then(()=>typeof after==='function'&&after()).catch(e=>$('#main').textContent='تعذر التحميل: '+e.message)}
async function recipes(){const[items,lines,moves]=await Promise.all([all('items','code'),all('recipe_lines'),all('stock_movements','created_at')]);
 const I=Object.fromEntries(items.map(i=>[i.id,i])),cost={},G={};moves.forEach(m=>{if(m.move_type!=='out'&&m.unit_cost>0)cost[m.item_id]=m.unit_cost});
 lines.forEach(l=>(G[l.product_id+'|'+l.version]??=[]).push(l));
 const fin=items.filter(i=>['finished','semi'].includes(i.item_type)),missing=fin.filter(i=>!lines.some(l=>l.product_id===i.id));
 const opts=list=>Object.fromEntries(list.map(i=>[i.id,i.code+' - '+i.name]));
 $('#main').innerHTML=`<h2>تركيبات الإنتاج</h2><div class="kpis">${kpi('fa-flask','منتجات لها تركيبة',fin.length-missing.length,'dark')}${kpi('fa-triangle-exclamation','منتجات بلا تركيبة',missing.length)}</div>
 <div class="bar"><input id="q" placeholder="بحث باسم المنتج أو الخامة"><button class="g" id="add">إضافة خامة لتركيبة</button></div>`+
 Object.values(G).map(g=>{const p=I[g[0].product_id];let total=0,miss=0;const tr=g.map(l=>{const c=I[l.component_id],u=cost[l.component_id],v=u?l.quantity*(1+l.waste_pct/100)*u:0;total+=v;if(!u)miss++;
  return`<tr class="${l.is_estimate?'est':''}"><td>${nm(c?.name)}</td><td>${fmt(l.quantity)} ${esc(c?.unit)}</td><td>${fmt(l.waste_pct)}%</td><td>${u?fmt(u):'بلا تكلفة'}</td><td>${fmt(v)}</td><td><button data-d="${l.id}">حذف</button></td></tr>`});
  return`<section class="box"><h3>${nm(p?.name)} <small>(${esc(g[0].version)}، حجم الدفعة ${fmt(g[0].batch_size)})</small></h3><button data-nv="${g[0].product_id}|${esc(g[0].version)}">إصدار جديد</button><p>تكلفة خامات الدفعة: <b>${fmt(Math.round(total))} ليرة</b>${miss?` (ناقص تكلفة ${miss} خامة)`:''}</p>${table(['الخامة','الكمية','الهدر','تكلفة الوحدة','القيمة',''],tr)}</section>`}).join('')+
 (missing.length?`<section class="box"><h3>منتجات بلا تركيبة</h3>${missing.map(i=>`<p>${esc(i.name)}</p>`).join('')}</section>`:'');
 $('#add').onclick=()=>dialog('خامة في تركيبة',[F('product_id','المنتج','sel',opts(fin)),F('version','رقم الإصدار'),F('batch_size','حجم الدفعة','n'),F('component_id','الخامة','sel',opts(items.filter(i=>i.item_type!=='finished'))),F('quantity','الكمية','n'),F('waste_pct','نسبة الهدر %','n')],{version:'V1.0'},
  async o=>{if(!(o.quantity>0&&o.batch_size>0))return{error:{message:'الكمية وحجم الدفعة لازم يكونوا أكبر من صفر'}};o.version??='V1.0';o.waste_pct??=0;return db.from('recipe_lines').insert({...o,company_id:me.company_id})});
 $('#main').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('حذف هذه الخامة من التركيبة؟'))return;const{error}=await db.from('recipe_lines').delete().eq('id',b.dataset.d);error?fail(error):render()});
 $('#main').querySelectorAll('[data-nv]').forEach(b=>b.onclick=()=>{const[pid,ver]=b.dataset.nv.split('|');dialog('إصدار جديد من '+esc(ver),[F('version','رقم الإصدار الجديد')],{},async o=>{if(!o.version||G[pid+'|'+o.version])return{error:{message:'اكتب رقم إصدار غير مستخدم'}};
   return db.from('recipe_lines').insert(G[pid+'|'+ver].map(({id,...l})=>({...l,version:o.version})))})});
 $('#q').oninput=e=>document.querySelectorAll('section.box').forEach(s=>s.hidden=!s.textContent.toLowerCase().includes(e.target.value.toLowerCase()))}
const K={sales:{title:'فواتير المبيعات',party:'clients',who:'العميل',fk:'client_id',nw:'newsale',nt:'فاتورة مبيعات جديدة',rpc:'save_sale',cancel:'cancel_sale',wh:'finished'},
 purchases:{title:'فواتير المشتريات',party:'suppliers',who:'المورد',fk:'supplier_id',nw:'newpurchase',nt:'فاتورة مشتريات جديدة',rpc:'save_purchase',cancel:'cancel_purchase',wh:'raw'}};
function printInvoice(c,v,party,items){const I=Object.fromEntries(items.map(i=>[i.id,i]));let p=$('#prn');if(!p){p=document.createElement('div');p.id='prn';document.body.append(p)}
 const sum=(v.lines||[]).reduce((t,l)=>t+l.quantity*l.price,0);
 p.innerHTML=`<h1>MGCHEM</h1><h3>${c===K.sales?'فاتورة مبيعات':'فاتورة مشتريات'} رقم ${esc(v.invoice_no)}</h3><p>${c.who}: <b>${esc(party?.name)}</b> — التاريخ: ${esc(v.invoice_date)} — العملة: ${esc(v.currency)}</p>`+
 table(['#','الصنف','الكمية','السعر','الإجمالي'],(v.lines||[]).map((l,n)=>`<tr><td>${n+1}</td><td>${esc(I[l.item_id]?.name)}</td><td>${fmt(l.quantity)} ${esc(I[l.item_id]?.unit)}</td><td>${fmt(l.price)}</td><td>${fmt(l.quantity*l.price)}</td></tr>`))+
 `<p>الأصناف: ${fmt(sum)} | النقل: ${fmt(v.freight)} | الخصم: ${fmt(v.discount)} | <b>الإجمالي: ${fmt(v.total)}</b></p><p>المدفوع: ${fmt(v.paid)} | <b>المتبقي: ${fmt(v.total-v.paid)}</b></p>`;print();p.remove()}
async function invoiceList(kind){const c=K[kind],[inv,parties,items,cm]=await Promise.all([all(kind,'invoice_date'),all(c.party,'code'),all('items','code'),all('cash_moves')]);const rets=await all('returns');const P=Object.fromEntries(parties.map(x=>[x.id,x]));
 $('#main').innerHTML=`<h2>${c.title}</h2><div class="bar"><input id="q" placeholder="رقم الفاتورة أو الاسم"><button id="add">${c.nt}</button></div>`+
 table(['رقم الفاتورة','التاريخ',c.who,'الإجمالي','المدفوع','المتبقي','العملة','إجراء'],inv.map(v=>`<tr><td>${esc(v.invoice_no)}</td><td>${esc(v.invoice_date)}</td><td>${nm(P[v[c.fk]]?.name)}</td><td>${fmt(v.total)}</td><td>${fmt(v.paid)}</td><td>${fmt(v.total-v.paid)}</td><td>${esc(v.currency)}</td><td><button data-v="${v.id}">طباعة</button> <button data-m="${v.id}">مرتجع</button> <button data-d="${v.id}">إلغاء</button></td></tr>`))+
 `<div class="box" style="margin-top:16px"><h3>أرصدة ${c.party==='clients'?'العملاء':'الموردين'}</h3></div>`+table([c.who,'أول المدة','الفواتير','المدفوع','الرصيد'],parties.map(x=>{const m=inv.filter(v=>v[c.fk]===x.id),t=m.reduce((s,v)=>s+Number(v.total),0),d=m.reduce((s,v)=>s+Number(v.paid),0);return`<tr><td>${nm(x.name)}</td><td>${fmt(x.opening_balance)}</td><td>${fmt(t)}</td><td>${fmt(d)}</td><td><b>${fmt(Number(x.opening_balance)+t-d-extra(cm,c.fk,x.id)-retSum(rets,kind,x.id))}</b></td></tr>`}));
 $('#add').onclick=()=>{page=c.nw;render()};
 $('#main').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>returnForm(c,kind,inv.find(x=>x.id===b.dataset.m),items));
 if(rets.some(r=>r.kind===kind))$('#main').insertAdjacentHTML('beforeend','<div class="box" style="margin-top:16px"><h3>المرتجعات</h3></div>'+table(['التاريخ','الفاتورة',c.who,'القيمة'],rets.filter(r=>r.kind===kind).map(r=>`<tr><td>${esc(r.return_date)}</td><td>${esc(inv.find(v=>v.id===r.invoice_id)?.invoice_no)}</td><td>${nm(P[r.party_id]?.name)}</td><td>${fmt(r.total)}</td></tr>`)));
 $('#main').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const v=inv.find(x=>x.id===b.dataset.v);printInvoice(c,v,P[v[c.fk]],items)});
 $('#main').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('إلغاء الفاتورة وعكس أثرها على المخزون؟'))return;const{error}=await db.rpc(c.cancel,{p_id:b.dataset.d});error?fail(error):render()})}
async function invoiceNew(kind){const c=K[kind],sale=kind==='sales',[parties,items,whs,moves,regs]=await Promise.all([all(c.party,'code'),all('items','code'),all('warehouses','name'),all('stock_movements','created_at'),all('registers')]);
 const lines=[],today=new Date().toLocaleDateString('en-CA'),I=Object.fromEntries(items.map(i=>[i.id,i]));
 const opt=(l,f,sel)=>l.map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>${esc(f(x))}</option>`).join('');
 const inp=(id,label,type='number',val='')=>`<label>${label}<input id="${id}" type="${type}" step="any" min="0" value="${val}"></label>`;
 $('#main').innerHTML=`<h2>${c.nt}</h2><div class="inv"><section class="side"><h3>بيانات الفاتورة</h3><div class="g2">${inp('no','رقم الفاتورة','text',sale?'تلقائي':'')}${inp('date','التاريخ *','date',today)}</div>
 <label>${c.who} *<select id="party"><option value="">اختر</option>${opt(parties,x=>x.name)}</select></label><a href="#" id="newp">+ إضافة ${c.who}</a>
 <div class="g2">${inp('freight','النقل','number',0)}${inp('disc','الخصم','number',0)}${inp('paid','المدفوع','number',0)}${inp('rate','سعر الصرف لليرة','number',1)}</div><label>الصندوق / البنك (لو فيه مدفوع)<select id="acc"><option value="">اختر</option>${regs.filter(r=>r.kind==='cash').map(r=>`<option value="${r.id}">${esc(r.data['الاسم'])} (${esc(r.data['العملة']||'TRY')})</option>`).join('')}</select></label>
 <h3>إضافة صنف</h3><label>المخزن<select id="wh">${opt(sale?whs.filter(w=>!['quarantine','returns'].includes(w.kind)):whs,w=>w.name,whs.find(w=>w.name===(sale?'منتج تام':'خامات'))?.id)}</select></label>
 <label>الصنف *<input id="item" list="il" placeholder="ابحث بالكود أو الاسم"></label><datalist id="il">${items.map(i=>`<option value="${esc(i.code+' | '+i.name)}">`).join('')}</datalist>
 <div class="g2">${inp('qty','الكمية *')}<label>وحدة الإدخال<select id="uom"></select></label>${inp('price','سعر الوحدة')}${sale?'<label>المخزون المتاح<input id="av" readonly></label>':inp('lot','رقم الدفعة','text')+inp('exp','تاريخ الانتهاء','date')}</div><button class="p" id="addl">+ إضافة صنف</button></section>
 <section class="box"><h3><span>الأصناف المضافة</span> (<span id="cnt">0</span>)</h3><div id="tb"></div><div class="tots" id="tots"></div><div class="acts"><button class="p" id="save">حفظ الفاتورة</button><button id="prev">معاينة وطباعة</button><button id="cancel">إلغاء</button></div></section></div>`;
 const PL=sale?(await db.from('price_list').select('*')).data||[]:[],order=!sale?PREFILL:null;PREFILL=null;
 if(order){$('#party').value=order.supplier_id;order.lines.forEach(l=>I[l.item_id]&&lines.push({item_id:l.item_id,name:I[l.item_id].name,warehouse_id:$('#wh').value,quantity:l.quantity,price:l.price,lot_no:'',expiry_date:''}))}
 const v=id=>$('#'+id).value,cur=()=>items.find(i=>i.code===v('item').split(' | ')[0]);
 const avail=(item,wh)=>moves.filter(m=>m.item_id===item&&m.warehouse_id===wh&&(!m.expiry_date||m.expiry_date>=v('date'))).reduce((t,m)=>t+(m.move_type==='out'?-1:1)*m.quantity,0)-lines.filter(l=>l.item_id===item&&l.warehouse_id===wh).reduce((t,l)=>t+l.quantity,0);
 const head=()=>({invoice_no:v('no'),invoice_date:v('date'),party_id:v('party'),rate:Number(v('rate')||1),freight:Number(v('freight')),discount:Number(v('disc')),paid:Number(v('paid')),account_id:v('acc'),order_id:order?.id,lines});
 const total=()=>lines.reduce((t,l)=>t+l.quantity*l.price,0)+Number(v('freight'))-Number(v('disc'));
 const draw=()=>{$('#cnt').textContent=lines.length;$('#tb').innerHTML=table(['#','الصنف','الكمية','سعر الوحدة','الإجمالي',''],lines.map((l,n)=>`<tr><td>${n+1}</td><td>${nm(l.name)}</td><td>${fmt(l.quantity)} ${esc(I[l.item_id].unit)}${l.entered?`<small>${esc(l.entered)}</small>`:''}</td><td>${fmt(l.price)}</td><td>${fmt(l.quantity*l.price)}</td><td><button data-r="${n}">×</button></td></tr>`));
  $('#tots').innerHTML=[['إجمالي الأصناف',total()-v('freight')+Number(v('disc'))],['النقل',v('freight')],['الخصم',v('disc')],['المدفوع',v('paid')],['المتبقي',total()-v('paid')]].map(([l,x])=>`<div><small>${l}</small><b>${fmt(x)}</b></div>`).join('');
  if(order)$('#tb').querySelectorAll('tbody tr, tr').forEach((tr,n)=>{const l=lines[n-1];if(!l)return;const c=tr.cells[1];c.insertAdjacentHTML('beforeend',`<div class="g2"><select data-w>${opt(whs,w=>w.name,l.warehouse_id)}</select><input data-l placeholder="رقم الدفعة" value="${esc(l.lot_no)}"><input data-x type="date" value="${esc(l.expiry_date)}"></div>`);c.querySelector('[data-w]').onchange=e=>l.warehouse_id=e.target.value;c.querySelector('[data-l]').oninput=e=>l.lot_no=e.target.value;c.querySelector('[data-x]').onchange=e=>l.expiry_date=e.target.value});
  $('#tb').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{lines.splice(b.dataset.r,1);draw()})};
 let base='';const factor=()=>{const i=cur();return i?units(i)[v('uom')]||1:1};
 const info=()=>{const i=cur();if(!i)return;if(sale){$('#av').value=fmt(r6(avail(i.id,v('wh'))))+' '+i.unit;if(base===''){const seg=parties.find(x=>x.id===v('party'))?.segment,p=PL.find(x=>x.item_id===i.id&&x.segment===seg);base=p?p.price:i.sale_price??''}if(base!=='')$('#price').value=r6(base*factor())}};
 let last;$('#item').onchange=()=>{const i=cur();if(i&&i.id===last)return;last=i?.id;base='';$('#price').value='';$('#uom').innerHTML=i?Object.keys(units(i)).map(u=>`<option>${esc(u)}</option>`).join(''):'';info()};$('#uom').onchange=()=>{if(!sale)$('#price').value='';info()};$('#wh').onchange=info;['freight','disc','paid'].forEach(k=>$('#'+k).oninput=draw);
 if(sale)$('#no').readOnly=true;
 $('#newp').onclick=e=>{e.preventDefault();dialog(c.who+' جديد',PAGES[c.party][1],{},o=>db.from(c.party).insert({...o,company_id:me.company_id}),async()=>{parties.splice(0,parties.length,...await all(c.party,'code'));$('#party').innerHTML='<option value="">اختر</option>'+opt(parties,x=>x.name)})};
 $('#addl').onclick=()=>{const i=cur(),q=Number(v('qty'));if(!sale&&!v('lot').trim())return alert('رقم الدفعة إلزامي');if(!i||!(q>0)||v('price')==='')return alert('اختر الصنف واكتب الكمية والسعر');const f=factor(),qb=r6(q*f);if(sale&&qb>avail(i.id,v('wh'))+1e-6)return alert('الكمية أكبر من المخزون المتاح');
  lines.push({item_id:i.id,name:i.name,warehouse_id:v('wh'),quantity:qb,price:Number(v('price'))/f,entered:`${q} ${v('uom')}`,...(sale?{}:{lot_no:v('lot'),expiry_date:v('exp')})});last=null;['item','qty','price','lot','exp','av'].forEach(k=>$('#'+k)&&($('#'+k).value=''));draw()};
 $('#prev').onclick=()=>lines.length?printInvoice(c,{...head(),currency:parties.find(x=>x.id===v('party'))?.currency,total:total()},parties.find(x=>x.id===v('party')),items):alert('أضف صنفًا أولًا');
 $('#cancel').onclick=()=>{if(!lines.length||confirm('ترك الفاتورة بدون حفظ؟')){page=kind;render()}};
 $('#save').onclick=async e=>{if(!v('party')||!lines.length||!v('date')||(!sale&&!v('no').trim()))return alert('أكمل رقم الفاتورة والتاريخ والاسم والأصناف');if(Number(v('paid'))>0&&!v('acc'))return alert('اختر الصندوق أو البنك للمبلغ المدفوع');e.target.disabled=true;
  const{error}=await db.rpc('save_invoice_paid',{p_kind:kind,p:head()});if(error){e.target.disabled=false;return fail(error)}alert('تم حفظ الفاتورة');page=kind;render()};draw()}
function register(kind){const[title,,cols]=REG[kind];return(async()=>{const data=(await all('registers','created_at')).filter(r=>r.kind===kind);
 const fields=cols.map(c=>F(c,c,/تاريخ|آخر صيانة/.test(c)?'d':'text'));
 $('#main').innerHTML=`<h2>${title}</h2><div class="bar"><input id="q" placeholder="بحث"><button id="add">إضافة</button></div>${LEG}`+
 table([...cols,'إجراء'],data.map(r=>`<tr class="${r.is_estimate?'est':''}">${cols.map(c=>`<td>${esc(typeof r.data[c]==='number'?fmt(r.data[c]):r.data[c])}</td>`).join('')}<td><button data-e="${r.id}">تعديل</button> <button data-d="${r.id}">حذف</button></td></tr>`));
 $('#add').onclick=()=>dialog('إضافة',fields,{},o=>db.from('registers').insert({company_id:me.company_id,kind,data:o}));
 $('#main').querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const r=data.find(x=>x.id===b.dataset.e);dialog('تعديل',fields,r.data,o=>db.from('registers').update({data:o,is_estimate:false}).eq('id',r.id))});
 $('#main').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('حذف هذا السجل؟'))return;const{error}=await db.from('registers').update({deleted_at:new Date().toISOString()}).eq('id',b.dataset.d);error?fail(error):render()});search()})()}
async function company(){const{data:c,error}=await db.from('companies').select('*').eq('id',me.company_id).maybeSingle();if(error)throw error;
 const f=[F('name','اسم الشركة'),F('address','العنوان'),F('tax_no','الرقم الضريبي'),F('phone','الهاتف'),CUR];f[4]=F('base_currency','العملة الأساسية','sel',CUR.o);
 $('#main').innerHTML=`<h2>بيانات الشركة</h2><div class="box">${f.map(x=>`<div class="li"><span>${x.l}</span><b>${esc(c?.[x.k])}</b></div>`).join('')}<div class="acts" style="margin-top:12px"><button class="p" id="ed">تعديل</button></div></div>`;
 $('#ed').onclick=()=>dialog('بيانات الشركة',f,c||{},o=>db.from('companies').update(o).eq('id',me.company_id))}
async function production(){const[orders,items,lines,runs,regs]=await Promise.all([all('production_orders','order_no'),all('items','code'),all('recipe_lines'),all('production_runs'),all('registers','created_at')]);
  const RUN=Object.fromEntries(runs.map(r=>[r.order_id,r])),runCell=o=>{const r=RUN[o.id];if(!r)return`<button data-run="${o.id}">تسجيل الهالك والدورات</button>`;
   return`هالك طبيعي ${fmt(r.scrap_normal)} · غير طبيعي ${fmt(r.scrap_abnormal)} (${fmt(r.abnormal_cost)}) · معاد طحنه ${fmt(r.regrind_qty)} · دورات ${fmt(r.cycles)}${r.route?' · '+esc(r.route):''}`};
 const I=Object.fromEntries(items.map(i=>[i.id,i])),R={},ST={quarantine:'تحت الفحص',released:'مقبول',rejected:'مرفوض'};
 lines.forEach(l=>R[l.product_id+'|'+l.version]=l);
 $('#main').innerHTML=`<h2>أوامر الإنتاج</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">أمر إنتاج جديد</button></div>`+
 table(['رقم الأمر','التاريخ','المنتج','الدفعة','الخلطات','الكمية المنتجة','تكلفة الخامات','تكلفة الوحدة','الجودة','التشغيل'],orders.map(o=>`<tr><td>${esc(o.order_no)}</td><td>${esc(o.order_date)}</td><td>${nm(I[o.product_id]?.name)}</td><td>${esc(o.lot_no)}</td><td>${fmt(o.batches)}</td><td>${fmt(o.output_qty)} ${esc(I[o.product_id]?.unit)}</td><td>${fmt(o.material_cost)}</td><td>${fmt(o.material_cost/o.output_qty)}</td>
  <td>${o.status==='quarantine'?`<button data-qc>إلى الفحص</button>`:ST[o.status]}</td><td>${runCell(o)}</td></tr>`));
 $('#add').onclick=()=>{const opts=Object.fromEntries(Object.entries(R).map(([k,l])=>[k,`${I[l.product_id]?.name} (${l.version})`]));
  if(!Object.keys(opts).length)return alert('أضف تركيبة أولًا من صفحة التركيبات');
  dialog('أمر إنتاج',[F('recipe','التركيبة','sel',opts),F('batches','عدد الخلطات','n'),F('quantity','الكمية المنتجة فعليًا (بوحدة المنتج)','n'),F('lot_no','رقم الدفعة'),F('expiry_date','تاريخ الانتهاء','d'),F('order_date','تاريخ الإنتاج','d')],{order_date:new Date().toLocaleDateString('en-CA'),batches:1},
   async o=>{if(!(o.batches>0&&o.quantity>0&&o.lot_no&&o.order_date))return{error:{message:'اكتب عدد الخلطات والكمية ورقم الدفعة والتاريخ'}};const[product_id,version]=o.recipe.split('|');
    return db.rpc('save_production',{p:{product_id,version,batches:o.batches,output_qty:o.quantity,lot_no:o.lot_no,expiry_date:o.expiry_date,order_date:o.order_date}})})};
 const decide=async(id,ok)=>{if(!confirm(ok?'قبول الدفعة ونقلها للمنتج التام؟':'رفض الدفعة ونقلها للمرتجعات والتوالف؟'))return;const{error}=await db.rpc('qc_decide',{p_id:id,p_accept:ok});error?fail(error):render()};
   $('#main').querySelectorAll('[data-run]').forEach(b=>b.onclick=()=>{
   const pick=(list,label)=>Object.fromEntries([['','—'],...list.map(x=>[x.id??label(x),label(x)])]);
   const order=orders.find(o=>o.id===b.dataset.run),code=I[order.product_id]?.code,live=k=>regs.filter(r=>r.kind===k);
   const routes=live('routes').filter(r=>!r.data['كود المنتج']||r.data['كود المنتج']===code);
   const molds=pick(live('machines'),r=>r.data['الاسم']||r.data['الكود']);
   const mats=pick(items.filter(i=>['raw','packaging'].includes(i.item_type)),i=>i.name);
   const rg=pick(items.filter(i=>i.regrind_max_pct!=null),i=>i.name);
   const res=w=>Object.fromEntries([['','—'],...live('lines').filter(r=>String(r.data['النوع (خط أو خزان)']||'').includes('خزان')===w).map(r=>[r.data['الاسم'],r.data['الاسم']])]);
   dialog('تشغيل الأمر '+esc(order.order_no),[F('line','خط الإنتاج','sel',res(false)),F('tank','الخزان','sel',res(true)),F('hours','ساعات التشغيل','n'),F('route','مسار التصنيع','sel',Object.fromEntries([['','—'],...routes.map(r=>[r.data['اسم المسار'],r.data['اسم المسار']])])),F('mold_id','القالب','sel',molds),F('cycles','عدد الدورات','n'),F('normal','هالك طبيعي','n'),F('abnormal','هالك غير طبيعي (يُخصم من المخزن)','n'),F('material_id','خامة الهالك غير الطبيعي','sel',mats),F('regrind_id','صنف المعاد طحنه','sel',rg),F('regrind_qty','كمية المعاد طحنه','n')],{},
    async o=>db.rpc('close_run',{p:{...o,order_id:order.id}}))});
$('#main').querySelectorAll('[data-qc]').forEach(b=>b.onclick=()=>{page='quality';render()});
 $('#main').querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>decide(b.dataset.ok,true));
 $('#main').querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>decide(b.dataset.no,false));search()}
const extra=(moves,key,id)=>moves.filter(m=>m[key]===id&&!m.sale_id&&!m.purchase_id).reduce((t,m)=>t+(key==='client_id'?(m.direction==='in'?1:-1):(m.direction==='out'?1:-1))*m.amount,0);
const AGE=['غير مستحق','1-30 يوم','31-60 يوم','61-90 يوم','أكثر من 90','رصيد أول المدة'];
function ageParty(p,invs,bal,now){const b=[0,0,0,0,0,0];let left=bal;
 for(const v of [...invs].sort((a,z)=>z.invoice_date.localeCompare(a.invoice_date))){const x=Math.min(left,Math.max(0,v.total-v.paid));if(x<=0)continue;left-=x;
  const late=Math.floor((now-Date.parse(v.invoice_date))/864e5)-(Number(p.payment_days)||0);b[late<=0?0:late<=30?1:late<=60?2:late<=90?3:4]+=x}
 b[5]=Math.max(0,left);return b}
async function aging(){const[sales,buys,cl,sup,cm,rets]=await Promise.all(['sales','purchases','clients','suppliers','cash_moves','returns'].map(t=>all(t))),now=Date.parse(new Date().toLocaleDateString('en-CA'));
 const block=(title,kind,parties,inv,fk)=>{const tot={},rows=[];for(const p of parties){const m=inv.filter(v=>v[fk]===p.id),bal=Number(p.opening_balance||0)+m.reduce((t,v)=>t+(v.total-v.paid),0)-extra(cm,fk,p.id)-retSum(rets,kind,p.id);
   if(Math.abs(bal)<0.01)continue;const b=bal>0?ageParty(p,m,bal,now):[0,0,0,0,0,0],T=tot[p.currency]??=[0,0,0,0,0,0,0];b.forEach((v,i)=>T[i]+=v);T[6]+=bal;
   rows.push(`<tr><td>${nm(p.name)}</td><td>${esc(p.currency)}</td>${b.map(v=>`<td>${v?fmt(v):''}</td>`).join('')}<td><b>${fmt(bal)}</b></td></tr>`)}
  for(const[c,T]of Object.entries(tot))rows.push(`<tr><td><b>الإجمالي</b></td><td><b>${esc(c)}</b></td>${T.map(v=>`<td><b>${fmt(v)}</b></td>`).join('')}</tr>`);
  return`<div class="box"><h3>${title}</h3>${table(['الاسم','العملة',...AGE,'الرصيد'],rows)}</div>`};
 $('#main').innerHTML=`<h2>أعمار الديون</h2><p class="legend">السداد يُخصم من الأقدم أولًا. التأخير يُحسب بعد مهلة السداد. الرصيد السالب دفعة مقدمة.</p>`+block('مستحق على العملاء','sales',cl,sales,'client_id')+block('مستحق للموردين','purchases',sup,buys,'supplier_id')}
let PF=new Date().getFullYear()+'-01-01',PT=new Date().toLocaleDateString('en-CA');
async function profit(){const[sales,moves,items,cl,rets]=await Promise.all(['sales','stock_movements','items','clients','returns'].map(t=>all(t))),I=Object.fromEntries(items.map(i=>[i.id,i])),C=Object.fromEntries(cl.map(c=>[c.id,c]));
 const P={},Q={},cost={};for(const m of moves)if(m.sale_id&&m.move_type==='out'){const x=cost[m.sale_id+m.item_id]??={q:0,v:0};x.q+=Number(m.quantity);x.v+=m.quantity*m.unit_cost}
 const add=(o,k,rev,c)=>{const x=o[k]??={r:0,c:0};x.r+=rev;x.c+=c};
 for(const v of sales){const g=v.lines.reduce((t,l)=>t+l.quantity*l.price,0),f=(g?Math.max(0,g-v.discount)/g:0)*(Number(v.rate)||1),unit=id=>{const x=cost[v.id+id];return x?x.v/x.q:0};
  const put=(l,q)=>{const rev=q*l.price*f,c=q*unit(l.item_id);add(P,l.item_id,rev,c);add(Q,v.client_id,rev,c)};
  if(v.invoice_date>=PF&&v.invoice_date<=PT)v.lines.forEach(l=>put(l,Number(l.quantity)));
  for(const r of rets)if(r.kind==='sales'&&r.invoice_id===v.id&&r.return_date>=PF&&r.return_date<=PT)r.lines.forEach(e=>put(v.lines[e.line],-e.quantity))}
 const block=(title,o,names)=>{const list=Object.entries(o).sort((a,b)=>(b[1].r-b[1].c)-(a[1].r-a[1].c)),row=(n,x)=>`<tr><td>${n}</td><td>${fmt(x.r)}</td><td>${fmt(x.c)}</td><td><b>${fmt(x.r-x.c)}</b></td><td>${x.r?fmt((x.r-x.c)*100/x.r)+'%':''}</td></tr>`;
  const T=list.reduce((t,[,x])=>({r:t.r+x.r,c:t.c+x.c}),{r:0,c:0});return`<div class="box"><h3>${title}</h3>${table(['الاسم','صافي المبيعات','تكلفة البضاعة','الربح الإجمالي','الهامش'],list.length?[...list.map(([k,x])=>row(nm(names[k]?.name),x)),row('<b>الإجمالي</b>',T)]:[])}</div>`};
 $('#main').innerHTML=`<h2>الربحية</h2><div class="bar"><label>من <input type="date" id="pf" value="${PF}"></label><label>إلى <input type="date" id="pt" value="${PT}"></label></div><p class="legend">بالليرة، من غير النقل والمصروفات والرواتب. صنف تكلفته صفر يظهر ربحه أعلى من الحقيقي.</p>`+block('حسب المنتج',P,I)+block('حسب العميل',Q,C);
 $('#pf').onchange=e=>{PF=e.target.value;render()};$('#pt').onchange=e=>{PT=e.target.value;render()}}
async function variance(){const[orders,items,lines,runs,regs]=await Promise.all([all('production_orders','order_no'),all('items','code'),all('recipe_lines'),all('production_runs'),all('registers')]),I=Object.fromEntries(items.map(i=>[i.id,i]));
 let lost=0;const rows=orders.map(o=>{const size=Number(lines.find(l=>l.product_id===o.product_id&&l.version===o.version)?.batch_size)||0,std=size*o.batches,r=runs.find(x=>x.order_id===o.id),ab=Number(r?.abnormal_cost)||0,
   su=std?(o.consumption?o.consumption.reduce((t,c)=>t+Number(c.std_cost),0):o.material_cost)/std:0,au=(Number(o.material_cost)+ab)/o.output_qty,diff=std?(au-su)*o.output_qty:0;lost+=diff;
  return`<tr><td>${esc(o.order_no)}</td><td>${nm(I[o.product_id]?.name)}</td><td>${std?fmt(std):'—'}</td><td>${fmt(o.output_qty)}</td><td>${std?fmt(o.output_qty*100/std)+'%':'—'}</td><td>${fmt(r?.scrap_normal)}</td><td>${fmt(r?.scrap_abnormal)}</td><td>${std?su.toFixed(4):'—'}</td><td>${au.toFixed(4)}</td><td><b>${std?fmt(diff):'—'}</b></td></tr>`});
 $('#main').innerHTML=`<h2>المعياري مقابل الفعلي</h2><p class="legend">المعياري: حجم الخلطة في التركيبة × عدد الخلطات. الفرق الموجب تكلفة زيادة، من الاستهلاك الزائد أو نقص الإنتاج أو الهالك غير الطبيعي. الإجمالي: ${fmt(lost)} ليرة</p>`+
 table(['رقم الأمر','المنتج','الكمية المعيارية','الكمية الفعلية','نسبة المردود','هالك طبيعي','هالك غير طبيعي','تكلفة الوحدة المعيارية','تكلفة الوحدة الفعلية','فرق التكلفة'],rows)+`<div class="box"><h3>كفاءة الخطوط</h3>${table(['الخط','ساعات التشغيل','الإنتاج','الطاقة المتاحة','الكفاءة'],regs.filter(x=>x.kind==='lines').flatMap(x=>{const m=runs.filter(r=>r.line===x.data['الاسم']&&r.hours>0);if(!m.length)return[];
  const h=m.reduce((t,r)=>t+Number(r.hours),0),q=m.reduce((t,r)=>t+Number(orders.find(o=>o.id===r.order_id)?.output_qty||0),0),cap=h*(Number(x.data['الطاقه في الساعه'])||0);
  return[`<tr><td>${esc(x.data['الاسم'])}</td><td>${fmt(h)}</td><td>${fmt(q)}</td><td>${cap?fmt(cap):'—'}</td><td>${cap?fmt(q*100/cap)+'%':'—'}</td></tr>`]}))}</div>`}
const KIND={asset:'أصول',liability:'التزامات',equity:'حقوق ملكية',revenue:'إيرادات',expense:'مصروفات'};
const ledgerData=()=>Promise.all(['accounts','journal_entries','journal_lines'].map(async t=>{let out=[];for(let i=0;;i+=1000){const{data,error}=await db.from(t).select('*').order('id').range(i,i+999);if(error)throw error;out=out.concat(data);if(data.length<1000)return out}}));
let CM=new Date().toLocaleDateString('en-CA').slice(0,7);
const OVH=['العمالة','الكهرباء والطاقة','المياه','الصيانة','أخرى'];
async function costing(){const[orders,items,runs,regs,[acc,es,ls]]=await Promise.all([all('production_orders','order_no'),all('items','code'),all('production_runs'),all('registers'),ledgerData()]),I=Object.fromEntries(items.map(i=>[i.id,i]));
 const rec=regs.find(r=>r.kind==='overheads'&&r.data['الشهر']===CM),o=rec?.data||{},a257=acc.find(a=>a.code==='257')?.id,ids=new Set(es.filter(e=>e.source==='dep'&&e.memo.endsWith(CM)).map(e=>e.id)),dep=ls.filter(l=>ids.has(l.entry_id)&&l.account_id===a257).reduce((t,l)=>t+Number(l.credit),0);
 const total=OVH.reduce((t,k)=>t+(Number(o[k])||0),0)+dep,list=orders.filter(x=>x.order_date.startsWith(CM)),run=x=>Number(runs.find(r=>r.order_id===x.id)?.hours)||0,byH=list.length>0&&list.every(x=>run(x)>0),w=x=>byH?run(x):Number(x.material_cost),W=list.reduce((t,x)=>t+w(x),0);
 const rows=list.map(x=>{const share=W?total*w(x)/W:0,full=Number(x.material_cost)+share;return`<tr><td>${esc(x.order_no)}</td><td>${nm(I[x.product_id]?.name)}</td><td>${fmt(x.output_qty)}</td><td>${fmt(x.material_cost)}</td><td>${fmt(share)}</td><td><b>${fmt(full)}</b></td><td>${(full/x.output_qty).toFixed(4)}</td></tr>`});
 $('#main').innerHTML=`<h2>التكاليف والإهلاك</h2><div class="bar"><label>الشهر <input type="month" id="cm" value="${CM}"></label><button id="ov">تكاليف الشهر</button><button class="g" id="dp">ترحيل إهلاك الشهر</button></div>
 <p class="legend">${OVH.map(k=>k+': '+fmt(o[k]||0)).join(' · ')} · الإهلاك: ${fmt(dep)} · الإجمالي: ${fmt(total)}<br>التوزيع حسب ${byH?'ساعات التشغيل':'تكلفة الخامات'}. تقرير فقط، لا يغير تكلفة المخزون ولا القيود. كل الإهلاك محمل على الإنتاج.</p>`+
 table(['رقم الأمر','المنتج','الكمية','الخامات','نصيب التكاليف','التكلفة الكاملة','تكلفة الوحدة'],rows);
 $('#cm').onchange=e=>{CM=e.target.value;render()};
 $('#ov').onclick=()=>dialog('تكاليف شهر '+CM,OVH.map(k=>F(k,k,'n')),o,v=>{const data={...v,'الشهر':CM};return rec?db.from('registers').update({data}).eq('id',rec.id):db.from('registers').insert({company_id:me.company_id,kind:'overheads',data})});
 $('#dp').onclick=async()=>{if(!confirm('ترحيل إهلاك '+CM+'؟ لا يمكن تعديله بعد الترحيل'))return;const{error}=await db.rpc('post_depreciation',{p_month:CM});error?fail(error):render()}}
let PM=new Date().toISOString().slice(0,7);
async function payroll(){const[emps,regs,{data,error}]=await Promise.all([all('registers'),db.from('registers').select('*').eq('kind','payroll_rates').is('deleted_at',null),db.rpc('payroll_run',{p_month:PM})]);if(error)throw error;
  const list=emps.filter(r=>r.kind==='employees'),rec=regs.data?.[0],rows=data.rows||[],cols=['absent','ot','bonus','gross','sgk','tax','advance','net','employer'];
  $('#main').innerHTML=`<h2>الرواتب والحضور</h2><div class="bar"><label>الشهر <input type="month" id="pm" value="${PM}"></label><button id="att">تسجيل يوم لموظف</button>${me.role==='admin'?'<button id="rt">نسب الرواتب</button>':''}<button id="xl">تصدير Excel</button>${data.posted?'':'<button class="g" id="post">ترحيل رواتب الشهر</button>'}</div>
  <p class="legend">${data.posted?'رواتب هذا الشهر مرحلة.':'معاينة قبل الترحيل. اليوم غير المسجل يعتبر حضورا.'} النسب لازم يعتمدها محاسب الشركة. ضريبة الدخل هنا نسبة ثابتة، بدون شرائح أو إعفاءات.<br>عند الدفع من الخزينة اكتب البند: رواتب، أو سلفة، أو سداد تأمينات، أو سداد ضرائب.</p>`+
  table(['الموظف','نوع الراتب','أيام الغياب','ساعات إضافية','مكافأة','الإجمالي','تأمين الموظف','الضرائب','خصم سلفة','الصافي','تأمين الشركة'],rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.production?'إنتاج':'إدارة'}</td>${cols.map(k=>`<td>${fmt(r[k])}</td>`).join('')}</tr>`));
  $('#pm').onchange=e=>{PM=e.target.value;render()};$('#xl').onclick=excel;
  $('#att').onclick=()=>{if(!list.length)return alert('أضف الموظفين أولا');dialog('تسجيل يوم',[F('employee_id','الموظف','sel',Object.fromEntries(list.map(r=>[r.id,r.data['الاسم']]))),F('day','التاريخ','d'),F('status','الحالة','sel',{present:'حاضر',absent:'غائب',paid_leave:'إجازة مدفوعة',unpaid_leave:'إجازة بدون راتب'}),F('overtime','ساعات إضافية','n'),F('bonus','مكافأة','n'),F('advance','خصم من السلفة','n')],{},
    o=>o.day?db.from('attendance').upsert({...o,overtime:o.overtime||0,bonus:o.bonus||0,advance:o.advance||0,company_id:me.company_id},{onConflict:'employee_id,day'}):Promise.resolve({error:{message:'اختر التاريخ'}}))};
  if($('#rt'))$('#rt').onclick=()=>dialog('نسب الرواتب %',[F('sgk','تأمين على الموظف %','n'),F('sgk_er','تأمين على الشركة %','n'),F('tax','ضريبة الدخل %','n'),F('stamp','ضريبة الدمغة %','n'),F('ot','معامل الساعة الإضافية','n'),F('hours','ساعات العمل بالشهر','n')],rec?.data||{ot:1.5,hours:225},v=>rec?db.from('registers').update({data:v}).eq('id',rec.id):db.from('registers').insert({company_id:me.company_id,kind:'payroll_rates',data:v}));
  if($('#post'))$('#post').onclick=async()=>{if(!confirm('ترحيل رواتب '+PM+'؟ لا يمكن تعديلها بعد الترحيل'))return;const{error}=await db.rpc('payroll_run',{p_month:PM,p_post:true});error?fail(error):render()}}
async function autoPost(){const{data,error}=await db.rpc('post_operations');if(error){fail(error);return''}const k=data?.skipped||[];
 return k.length?`<div class="box"><h3>عمليات لم تترحل (${k.length})</h3>${k.map(x=>`<p>${esc(x.label)} ${x.id?`<button data-fx="${x.id}">إدخال سعر الصرف</button>`:'(ألغِ الفاتورة وسجلها بسعر الصرف)'}</p>`).join('')}</div>`:''}
function fxButtons(){$('#main').querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>dialog('سعر الصرف بالليرة',[F('rate','السعر','n')],{},o=>db.rpc('set_cash_rate',{p_id:b.dataset.fx,p_rate:o.rate})))}
let SF=new Date().getFullYear()+'-01-01',ST2=new Date().toLocaleDateString('en-CA');
async function statements(){const warn=await autoPost(),[acc,es,ls]=await ledgerData(),E=Object.fromEntries(es.map(e=>[e.id,e])),A=Object.fromEntries(acc.map(a=>[a.id,a]));acc.sort((a,b)=>a.code.localeCompare(b.code));
 const sum=f=>{const o={};for(const l of ls){const d=E[l.entry_id].entry_date;if(f(d))o[l.account_id]=(o[l.account_id]||0)+l.debit-l.credit}return o},P=sum(d=>d>=SF&&d<=ST2),B=sum(d=>d<=ST2);
 const sec=(o,kind,sign)=>{let t=0;const rows=acc.filter(a=>a.kind===kind&&Math.abs(o[a.id]||0)>=0.005).map(a=>{const v=o[a.id]*sign;t+=v;return`<tr><td>${esc(a.code+' - '+a.name)}</td><td>${fmt(v)}</td></tr>`});rows.push(`<tr><td><b>إجمالي ${KIND[kind]}</b></td><td><b>${fmt(t)}</b></td></tr>`);return[rows,t]},box=(t,rows,extra='')=>`<div class="box"><h3>${t}</h3>${table(['البند','المبلغ'],rows)}${extra}</div>`;
 const[rv,R]=sec(P,'revenue',-1),[ex,X]=sec(P,'expense',1),[as,AS]=sec(B,'asset',1),[li,LI]=sec(B,'liability',-1),[eq,EQ]=sec(B,'equity',-1),profitAll=-acc.filter(a=>a.kind==='revenue'||a.kind==='expense').reduce((t,a)=>t+(B[a.id]||0),0);
 const cash=ls.filter(l=>['100','102'].includes(A[l.account_id]?.code)),before=cash.filter(l=>E[l.entry_id].entry_date<SF).reduce((t,l)=>t+l.debit-l.credit,0),per=cash.filter(l=>E[l.entry_id].entry_date>=SF&&E[l.entry_id].entry_date<=ST2),inn=per.reduce((t,l)=>t+Number(l.debit),0),out=per.reduce((t,l)=>t+Number(l.credit),0),row=(n,v)=>`<tr><td>${n}</td><td>${fmt(v)}</td></tr>`;
 $('#main').innerHTML=`<h2>القوائم المالية</h2><div class="bar"><label>من <input type="date" id="sf" value="${SF}"></label><label>إلى <input type="date" id="st" value="${ST2}"></label></div><p class="legend">من القيود المرحلة، بالليرة. تحتاج قيد افتتاحي ومراجعة المحاسب. فروق العملة غير محسوبة.</p>${warn}`+
 box('قائمة الدخل',[...rv,...ex,row('<b>صافي الربح أو الخسارة</b>',R-X)])+box('الميزانية',[...as,...li,...eq,row('أرباح وخسائر لم تقفل',profitAll),row('<b>الالتزامات وحقوق الملكية</b>',LI+EQ+profitAll)],Math.abs(AS-LI-EQ-profitAll)>0.01?'<p>الميزانية غير متوازنة</p>':'')+
 box('التدفقات النقدية (الصندوق والبنوك)',[row('رصيد أول الفترة',before),row('الداخل',inn),row('الخارج',out),row('<b>رصيد آخر الفترة</b>',before+inn-out)]);
 fxButtons();$('#sf').onchange=e=>{SF=e.target.value;render()};$('#st').onchange=e=>{ST2=e.target.value;render()}}
async function journal(){const warn=await autoPost(),[acc,es,ls]=await ledgerData(),A=Object.fromEntries(acc.map(a=>[a.id,a.code+' - '+a.name]));es.sort((a,b)=>b.entry_no-a.entry_no);const rev=new Set(es.map(e=>e.reversal_of));
 $('#main').innerHTML=`<h2>قيود اليومية</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">قيد جديد</button></div><p class="legend">القيد المرحل لا يتعدل ولا يتحذف، والتصحيح بقيد عكسي. المبالغ بالليرة. العمليات تترحل تلقائيًا عند فتح الصفحة. القيد الافتتاحي يدوي.</p>${warn}`+
 table(['رقم','التاريخ','البيان','الحساب','مدين','دائن',''],es.flatMap(e=>ls.filter(l=>l.entry_id===e.id).map((l,n)=>`<tr><td>${e.entry_no}</td><td>${esc(e.entry_date)}</td><td>${esc(e.memo)}</td><td>${esc(A[l.account_id])}</td><td>${l.debit>0?fmt(l.debit):''}</td><td>${l.credit>0?fmt(l.credit):''}</td><td>${!n&&!e.source&&!e.reversal_of&&!rev.has(e.id)?`<button data-r="${e.id}">عكس</button>`:''}</td></tr>`)));
 fxButtons();$('#add').onclick=()=>{const d=$('#dlg'),opts='<option value="">—</option>'+acc.sort((a,b)=>a.code.localeCompare(b.code)).map(a=>`<option value="${a.id}">${esc(a.code+' - '+a.name)}</option>`).join('');
  const line=()=>`<div class="jl"><select>${opts}</select><input type="number" step="0.01" min="0" placeholder="مدين"><input type="number" step="0.01" min="0" placeholder="دائن"></div>`;
  d.innerHTML=`<form><h3>قيد جديد</h3><label>التاريخ<input type="date" id="jd" required value="${new Date().toLocaleDateString('en-CA')}"></label><label>البيان<input id="jm" required></label><div id="jls">${line()+line()}</div><p id="jt"></p><button type="button" id="jadd">+ سطر</button> <button class="p">ترحيل</button> <button type="button" id="x">إلغاء</button></form>`;
  const get=()=>[...d.querySelectorAll('.jl')].map(r=>{const[a,b,c]=r.children;return{account_id:a.value,debit:Number(b.value)||0,credit:Number(c.value)||0}}).filter(l=>l.account_id&&(l.debit||l.credit));
  d.oninput=()=>{const l=get();$('#jt').textContent='مدين '+fmt(l.reduce((t,x)=>t+x.debit,0))+' · دائن '+fmt(l.reduce((t,x)=>t+x.credit,0))};
  $('#x').onclick=()=>d.close();$('#jadd').onclick=()=>$('#jls').insertAdjacentHTML('beforeend',line());
  d.firstChild.onsubmit=async e=>{e.preventDefault();const{error}=await db.rpc('post_journal',{p:{entry_date:$('#jd').value,memo:$('#jm').value.trim(),lines:get()}});if(error)return fail(error);d.close();render()};d.showModal()};
 $('#main').querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{if(!confirm('عمل قيد عكسي؟'))return;const{error}=await db.rpc('reverse_journal',{p_id:b.dataset.r});error?fail(error):render()});search()}
async function trial(){const warn=await autoPost(),[acc,es,ls]=await ledgerData(),E=Object.fromEntries(es.map(e=>[e.id,e]));let D=0,C=0;acc.sort((a,b)=>a.code.localeCompare(b.code));
 const rows=acc.map(a=>{const m=ls.filter(l=>l.account_id===a.id),d=m.reduce((t,l)=>t+Number(l.debit),0),c=m.reduce((t,l)=>t+Number(l.credit),0),n=d-c;if(n>0)D+=n;else C-=n;
  return`<tr><td>${esc(a.code)}</td><td>${esc(a.name)}</td><td>${KIND[a.kind]}</td><td>${fmt(d)}</td><td>${fmt(c)}</td><td>${n>0?fmt(n):''}</td><td>${n<0?fmt(-n):''}</td><td><button data-l="${a.id}">دفتر الأستاذ</button></td></tr>`});
 const net=k=>acc.filter(a=>a.kind===k).reduce((t,a)=>t+ls.filter(l=>l.account_id===a.id).reduce((s,l)=>s+l.debit-l.credit,0),0),income=-net('revenue')-net('expense');
 $('#main').innerHTML=`<h2>ميزان المراجعة</h2><div class="bar"><button id="add">حساب جديد</button></div><p class="legend">شجرة حسابات مبدئية تحتاج اعتماد المحاسب القانوني. صافي الربح أو الخسارة من القيود: ${fmt(income)}</p>${warn}`+
 table(['الكود','الحساب','النوع','حركة مدين','حركة دائن','رصيد مدين','رصيد دائن',''],[...rows,`<tr><td></td><td><b>الإجمالي</b></td><td></td><td></td><td></td><td><b>${fmt(D)}</b></td><td><b>${fmt(C)}</b></td><td></td></tr>`])+'<div id="led"></div>';fxButtons(); $('#add').onclick=()=>dialog('حساب جديد',[F('code','الكود'),F('name','الاسم'),F('kind','النوع','sel',KIND)],{},o=>db.from('accounts').insert({...o,company_id:me.company_id}));
 $('#main').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{let bal=0;const m=ls.filter(l=>l.account_id===b.dataset.l).sort((x,y)=>E[x.entry_id].entry_date.localeCompare(E[y.entry_id].entry_date)||E[x.entry_id].entry_no-E[y.entry_id].entry_no);
  $('#led').innerHTML=`<div class="box"><h3>دفتر الأستاذ</h3>${table(['التاريخ','القيد','البيان','مدين','دائن','الرصيد'],m.map(l=>{const e=E[l.entry_id];bal+=l.debit-l.credit;return`<tr><td>${esc(e.entry_date)}</td><td>${e.entry_no}</td><td>${esc(e.memo)}</td><td>${fmt(l.debit)}</td><td>${fmt(l.credit)}</td><td>${fmt(bal)}</td></tr>`}))}</div>`;$('#led').scrollIntoView()})}
async function treasury(){const[regs,moves,cl,sup]=await Promise.all([all('registers'),all('cash_moves','move_date'),all('clients','code'),all('suppliers','code')]);
 const acc=regs.filter(r=>r.kind==='cash'),cur=a=>a.data['العملة']||'TRY',A=Object.fromEntries(acc.map(a=>[a.id,`${a.data['الاسم']} (${cur(a)})`]));
 const P=Object.fromEntries([...cl,...sup].map(x=>[x.id,x.name])),today=new Date().toLocaleDateString('en-CA');
 const sign=m=>(m.direction==='in'?1:-1)*m.amount,open=a=>Number(a.data['رصيد 1-1']||0),bal=a=>open(a)+moves.filter(m=>m.account_id===a.id).reduce((t,m)=>t+sign(m),0);
 const type=m=>m.transfer_id?'تحويل':m.client_id?'تحصيل':m.supplier_id?'سداد':m.category==='تسوية جرد'?'تسوية':m.direction==='in'?'إيراد':'مصروف';
 $('#main').innerHTML=`<h2>الخزينة والبنوك</h2>
 <div class="acts">${[['client','fa-hand-holding-dollar','تحصيل من عميل','g'],['supplier','fa-money-bill-transfer','سداد لمورد','p'],['expense','fa-receipt','مصروف'],['income','fa-circle-plus','إيراد آخر'],['transfer','fa-right-left','تحويل'],['count','fa-calculator','جرد خزينة'],['account','fa-vault','حساب جديد']].map(([t,i,l,c])=>`<button data-t="${t}" class="${c||''}"><i class="fa-solid ${i}"></i> ${l}</button>`).join('')}</div>
 <div class="kpis">${acc.map(a=>`<div class="kpi acc" data-a="${a.id}"><i class="fa-solid ${a.data['النوع']==='حساب بنكي'?'fa-building-columns':'fa-vault'}"></i><div><small>${esc(A[a.id])}</small><b>${fmt(bal(a))}</b><small>اليوم: +${fmt(moves.filter(m=>m.account_id===a.id&&m.move_date===today&&m.direction==='in').reduce((t,m)=>t+Number(m.amount),0))} / −${fmt(moves.filter(m=>m.account_id===a.id&&m.move_date===today&&m.direction==='out').reduce((t,m)=>t+Number(m.amount),0))}</small></div></div>`).join('')||'<div class="box">لا توجد حسابات بعد. اضغط «حساب جديد».</div>'}</div>
 <div class="bar"><label>الحساب</label><select id="fa"><option value="">كل الحسابات</option>${acc.map(a=>`<option value="${a.id}">${esc(A[a.id])}</option>`).join('')}</select><label>من</label><input type="date" id="d1"><label>إلى</label><input type="date" id="d2"><button id="xl">تصدير Excel</button><button id="pr">طباعة</button></div>
 <div id="st"></div><div id="cats"></div>`;
 const draw=()=>{const f=$('#fa').value,d1=$('#d1').value,d2=$('#d2').value,mine=moves.filter(m=>!f||m.account_id===f);
  const before=mine.filter(m=>d1&&m.move_date<d1).reduce((t,m)=>t+sign(m),0),list=mine.filter(m=>(!d1||m.move_date>=d1)&&(!d2||m.move_date<=d2));
  let run=(f?open(acc.find(a=>a.id===f)):0)+before;const start=run,i=list.filter(m=>m.direction==='in').reduce((t,m)=>t+Number(m.amount),0),o=list.filter(m=>m.direction==='out').reduce((t,m)=>t+Number(m.amount),0);
  const rows=list.map(m=>{run+=sign(m);return`<tr><td>${esc(m.move_date)}</td><td>${esc(A[m.account_id])}</td><td>${type(m)}</td><td>${esc(P[m.client_id||m.supplier_id]||m.category)}</td><td>${esc(m.note)}</td><td class="up">${m.direction==='in'?fmt(m.amount):''}</td><td class="down">${m.direction==='out'?fmt(m.amount):''}</td>${f?`<td><b>${fmt(run)}</b></td>`:''}<td>${m.sale_id||m.purchase_id?'من فاتورة':`<button data-d="${m.id}">حذف</button>`}</td></tr>`});
  $('#st').innerHTML=(f?`<div class="count"><span>أول المدة: <b>${fmt(start)}</b></span><span>وارد: <b>${fmt(i)}</b></span><span>منصرف: <b>${fmt(o)}</b></span><span>آخر المدة: <b>${fmt(start+i-o)}</b></span></div>`:'<p class="legend">اختر حسابًا لعرض كشف حسابه بالرصيد المتحرك</p>')+table(['التاريخ','الحساب','النوع','الطرف أو البند','البيان','وارد','منصرف',...(f?['الرصيد']:[]),''],rows);
  const cats={};list.filter(m=>type(m)==='مصروف').forEach(m=>{const k=`${m.category||'بدون بند'} (${cur(acc.find(a=>a.id===m.account_id)||{data:{}})})`;cats[k]=(cats[k]||0)+Number(m.amount)});
  $('#cats').innerHTML=Object.keys(cats).length?`<div class="box" style="margin-top:14px"><h3>المصروفات حسب البند</h3>${bars(Object.entries(cats).sort((a,b)=>b[1]-a[1]))}</div>`:'';
  $('#st').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{const m=moves.find(x=>x.id===b.dataset.d);if(!confirm(m.transfer_id?'حذف التحويل من الحسابين؟':'حذف الحركة؟'))return;const q=db.from('cash_moves').update({deleted_at:new Date().toISOString()});const{error}=await(m.transfer_id?q.eq('transfer_id',m.transfer_id):q.eq('id',m.id));error?fail(error):render()})};
 ['fa','d1','d2'].forEach(k=>$('#'+k).onchange=draw);
 $('#main').querySelectorAll('[data-a]').forEach(c=>c.onclick=()=>{$('#fa').value=c.dataset.a;draw()});
 $('#xl').onclick=()=>XLSX.writeFile(XLSX.utils.table_to_book($('#st table'),{raw:true}),'kashf.xlsx');$('#pr').onclick=()=>print();
 const bad=m=>({error:{message:m}});
 $('#main').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const t=b.dataset.t,title=b.textContent.trim(),sel=F('account_id','الحساب','sel',A),amt=F('amount','المبلغ','n'),dt=F('move_date','التاريخ','d'),note=F('note','البيان'),init={move_date:today};
  if(t==='account')return dialog(title,[F('النوع','النوع','sel',{'صندوق':'صندوق','حساب بنكي':'حساب بنكي','عهدة نقدية':'عهدة نقدية'}),F('الاسم','اسم الحساب'),F('العملة','العملة','sel',CUR.o),F('رصيد 1-1','رصيد أول المدة','n')],{},async o=>o['الاسم']?db.from('registers').insert({company_id:me.company_id,kind:'cash',data:{...o,'رصيد 1-1':o['رصيد 1-1']||0}}):bad('اكتب اسم الحساب'));
  if(t==='transfer')return dialog(title,[F('from','من حساب','sel',A),F('to','إلى حساب','sel',A),amt,dt,note],init,async o=>o.amount>0&&o.move_date?db.rpc('cash_transfer',{p_from:o.from,p_to:o.to,p_amount:o.amount,p_date:o.move_date,p_note:o.note}):bad('اكتب المبلغ والتاريخ'));
  if(t==='count')return dialog(title,[sel,F('actual','المبلغ الفعلي في الخزينة','n'),note],init,async o=>{const a=acc.find(x=>x.id===o.account_id);if(!a||o.actual==null||o.actual<0)return bad('اختر الحساب واكتب المبلغ الفعلي');const diff=Math.round((o.actual-bal(a))*100)/100;
   if(!diff){alert('الرصيد مطابق');return{}}if(!confirm(`الفرق ${fmt(diff)}. تسجيل تسوية؟`))return{};return db.from('cash_moves').insert({company_id:me.company_id,account_id:a.id,direction:diff>0?'in':'out',amount:Math.abs(diff),move_date:today,category:'تسوية جرد',note:o.note})});
  const party=t==='client'?cl:t==='supplier'?sup:null;
  dialog(title,[sel,party?F('party',t==='client'?'العميل':'المورد','sel',Object.fromEntries(party.map(x=>[x.id,x.name+' ('+x.currency+')']))):F('category',t==='expense'?'بند المصروف':'بند الإيراد'),amt,dt,note],init,async o=>{if(!(o.amount>0)||!o.account_id||!o.move_date||(party?!o.party:!o.category))return bad('أكمل البيانات');const{party:p,...r}=o;
   return db.from('cash_moves').insert({...r,company_id:me.company_id,direction:t==='client'||t==='income'?'in':'out',...(t==='client'?{client_id:p}:t==='supplier'?{supplier_id:p}:{})})})});draw()}
const retSum=(list,kind,party)=>list.filter(r=>r.kind===kind&&r.party_id===party&&!r.deleted_at).reduce((t,r)=>t+Number(r.total),0);
function returnForm(c,kind,v,items){const I=Object.fromEntries(items.map(i=>[i.id,i]));
 dialog('مرتجع من فاتورة '+esc(v.invoice_no),(v.lines||[]).map((l,n)=>F('q'+n,`${esc(I[l.item_id]?.name)} (بالفاتورة ${fmt(l.quantity)})`,'n')),{},async o=>{
  const lines=(v.lines||[]).map((l,n)=>({line:n,quantity:o['q'+n]})).filter(l=>l.quantity);
  if(!lines.length||lines.some(l=>l.quantity<0))return{error:{message:'اكتب كمية المرتجع'}};
  return db.rpc('save_return',{p_kind:kind,p_invoice:v.id,p_lines:lines})})}
const PRESET={sales:'مبيعات',purchases:'مشتريات',warehouse:'أمين مخزن',production:'إنتاج',accountant:'محاسب',admin:'مدير',off:'موقوف'};
const NEED={payroll:'employees',requests:'purchases',receipts:'purchases',quality:'production',recall:'production',pos:'sales',commission:'sales','r:salesmen':'salesmen','r:export':'export','r:maintenance':'maintenance',orders:'purchases',prices:'sales',transfer:'warehouses',count:'warehouses',stock:'warehouses',wh:'warehouses',items:'items',suppliers:'suppliers',purchases:'purchases',newpurchase:'purchases',clients:'clients',sales:'sales',newsale:'sales',recipes:'production',variance:'production',production:'production',treasury:'treasury',journal:'liabilities',trial:'liabilities',statements:'liabilities',costing:'liabilities',aging:'liabilities',profit:'liabilities','r:posm':'posm','r:machines':'machines','r:routes':'production','r:lines':'production','r:assets':'assets','r:cash':'cash','r:cheques':'cheques','r:liabilities':'liabilities','r:employees':'employees','r:access':'access'};
let PERMS=[];
const allowed=k=>me.role==='admin'||k==='home'||PERMS.some(p=>p.user_id===me.id&&p.module===NEED[k.startsWith('wh:')?'wh':k]&&p.can_view);
async function users(){const{data,error}=await db.from('profiles').select('*');if(error)throw error;
 $('#main').innerHTML=`<h2>المستخدمين والصلاحيات</h2><p class="legend">المستخدم ينشئ حسابه من شاشة الدخول، ثم حدد وظيفته وبريده هنا لتفعيله.</p><div class="acts"><button class="g" id="add">تحديد وظيفة مستخدم</button><button id="sql">تنزيل ملف SQL للقاعدة</button></div>`+
 table(['الاسم','البريد','الدور','الحالة'],data.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role==='admin'?'مدير':'موظف'}</td><td>${u.is_active?'مفعّل':'موقوف'}</td></tr>`));
 $('#sql').onclick=async()=>{const{data,error}=await db.rpc('export_schema');if(error)return fail(error);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/sql'}));a.download='schema.sql';a.click();URL.revokeObjectURL(a.href)};
  $('#add').onclick=()=>dialog('وظيفة المستخدم',[F('email','البريد الإلكتروني'),F('name','الاسم'),F('preset','الوظيفة','sel',PRESET)],{},o=>db.rpc('set_user_access',{p_email:o.email||'',p_name:o.name||'',p_preset:o.preset}))}
async function audit(){const{data,error}=await db.from('audit_log').select('*').order('at',{ascending:false}).limit(500);if(error)throw error;
 const T={sales:'فواتير البيع',purchases:'فواتير الشراء',returns:'المرتجعات',cash_moves:'الخزينة',items:'الأصناف',suppliers:'الموردين',clients:'العملاء',registers:'السجلات',recipe_lines:'التركيبات',production_orders:'الإنتاج',user_permissions:'الصلاحيات',profiles:'المستخدمين'},A={INSERT:'إضافة',UPDATE:'تعديل',DELETE:'حذف أو إلغاء'};
 $('#main').innerHTML=`<h2>سجل التدقيق</h2><div class="bar"><input id="q" placeholder="بحث"></div><p class="legend">آخر ٥٠٠ عملية</p>`+table(['الوقت','المستخدم','العملية','القسم','السجل'],data.map(r=>{const d=r.details||{};return`<tr><td>${esc(new Date(r.at).toLocaleString('en-GB'))}</td><td>${esc(r.user_name)}</td><td>${A[r.action]}</td><td>${T[r.table_name]||esc(r.table_name)}</td><td>${esc(d.invoice_no||d.order_no||d.name||d.code||d.note||d.email||d.amount)}</td></tr>`}));search()}
async function lotData(){const[items,whs,moves]=await Promise.all([all('items','code'),all('warehouses','name'),all('stock_movements','created_at')]);
 const L={};for(const m of moves){const k=[m.warehouse_id,m.item_id,m.lot_no,m.expiry_date].join('|');L[k]??={wh:m.warehouse_id,item_id:m.item_id,lot_no:m.lot_no??null,expiry_date:m.expiry_date??null,q:0};L[k].q+=(m.move_type==='out'?-1:1)*m.quantity}
 return{whs,I:Object.fromEntries(items.map(i=>[i.id,i])),lots:Object.values(L).map(l=>({...l,q:Math.round(l.q*1000)/1000})).filter(l=>l.q>0),moves}}
async function transfer(){const{whs,I,lots,moves}=await lotData(),W=Object.fromEntries(whs.map(w=>[w.id,w.name]));
 $('#main').innerHTML=`<h2>التحويل بين المخازن</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">تحويل جديد</button></div>`+
 table(['التاريخ','الصنف','الدفعة','المخزن','الحركة','الكمية'],moves.filter(m=>m.notes==='تحويل مخزني').reverse().map(m=>`<tr><td>${esc(m.move_date)}</td><td>${nm(I[m.item_id]?.name)}</td><td>${esc(m.lot_no)}</td><td>${esc(W[m.warehouse_id])}</td><td>${m.move_type==='out'?'خرج':'دخل'}</td><td>${fmt(m.quantity)}</td></tr>`));
 $('#add').onclick=()=>{if(!lots.length)return alert('لا توجد أرصدة للتحويل');dialog('تحويل مخزني',[F('lot','الصنف والدفعة','sel',Object.fromEntries(lots.map((l,i)=>[i,`${W[l.wh]} | ${I[l.item_id]?.name} | ${l.lot_no||'بدون دفعة'} | متاح ${fmt(l.q)}`]))),F('to','إلى مخزن','sel',W),F('qty','الكمية','n')],{},
  async o=>{const l=lots[o.lot];return db.rpc('stock_transfer',{p_item:l.item_id,p_from:l.wh,p_to:o.to,p_lot:l.lot_no,p_exp:l.expiry_date,p_qty:o.qty})})};search()}
async function count(){const{whs,I,lots}=await lotData();
 $('#main').innerHTML=`<h2>جرد المخازن</h2><div class="bar"><label>المخزن</label><select id="cw">${whs.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select><button class="p" id="ok">اعتماد الجرد</button><button id="pr">طباعة ورقة الجرد</button></div><p class="legend">اكتب الكمية الفعلية للأصناف التي عددتها فقط. الخانة الفارغة لا تتغير.</p><div id="ct"></div>`;
 let list=[];const draw=()=>{list=lots.filter(l=>l.wh===$('#cw').value);$('#ct').innerHTML=table(['الصنف','الدفعة','الانتهاء','الرصيد بالنظام','الكمية الفعلية','الفرق'],list.map((l,n)=>`<tr><td>${nm(I[l.item_id]?.name)}</td><td>${esc(l.lot_no)}</td><td>${esc(l.expiry_date)}</td><td>${fmt(l.q)}</td><td><input type="number" step="any" min="0" data-n="${n}"></td><td></td></tr>`));
  $('#ct').querySelectorAll('[data-n]').forEach(e=>e.oninput=()=>e.closest('tr').lastElementChild.textContent=e.value===''?'':fmt(e.value-list[e.dataset.n].q))};
 $('#cw').onchange=draw;$('#pr').onclick=()=>print();draw();
 $('#ok').onclick=async()=>{const lines=[...$('#ct').querySelectorAll('[data-n]')].filter(e=>e.value!=='').map(e=>{const{item_id,lot_no,expiry_date}=list[e.dataset.n];return{item_id,lot_no,expiry_date,actual:Number(e.value)}});
  if(!lines.length)return alert('اكتب الكمية الفعلية أولًا');if(!confirm('اعتماد الجرد وتعديل الأرصدة؟'))return;const{data,error}=await db.rpc('stocktake',{p_wh:$('#cw').value,p_lines:lines});if(error)return fail(error);alert(`تم الاعتماد. عدد التسويات: ${data}`);render()}}
let PREFILL=null;
async function orders(){const whs=await all('warehouses','name');const[os,sup,items]=await Promise.all([db.from('purchase_orders').select('*').order('order_date',{ascending:false}).then(r=>{if(r.error)throw r.error;return r.data}),all('suppliers','code'),all('items','code')]);
 const S=Object.fromEntries(sup.map(s=>[s.id,s.name])),I=Object.fromEntries(items.map(i=>[i.id,i])),ST={open:'مفتوح',received:'تم الاستلام',cancelled:'ملغى'};
 $('#main').innerHTML=`<h2>أوامر الشراء</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">أمر شراء جديد</button></div>`+
 table(['التاريخ','المورد','الأصناف','التوريد المتوقع','الحالة',''],os.map(o=>`<tr><td>${esc(o.order_date)}</td><td>${nm(S[o.supplier_id])}</td><td>${o.lines.map(l=>`${esc(I[l.item_id]?.name.split(' - ')[0])}: ${fmt(l.quantity)} × ${fmt(l.price)}`).join('<br>')}</td><td>${esc(o.expected_date)}</td><td>${ST[o.status]}</td><td>${o.status==='open'?`<button data-r="${o.id}">استلام</button> <button data-c="${o.id}">إلغاء</button>`:''}</td></tr>`));
 $('#add').onclick=()=>{const it={'':'—',...Object.fromEntries(items.map(i=>[i.id,i.code+' - '+i.name]))},N=[0,1,2,3,4,5,6,7];
  dialog('أمر شراء',[F('supplier_id','المورد','sel',Object.fromEntries(sup.map(s=>[s.id,s.name]))),F('order_date','تاريخ الأمر','d'),F('expected_date','التوريد المتوقع','d'),...N.flatMap(n=>[F('i'+n,'صنف '+(n+1),'sel',it),F('q'+n,'الكمية','n'),F('p'+n,'سعر الوحدة','n')])],{order_date:new Date().toLocaleDateString('en-CA')},
  async o=>{const lines=N.filter(n=>o['i'+n]).map(n=>({item_id:o['i'+n],quantity:o['q'+n],price:o['p'+n]??0}));if(!lines.length||!o.order_date||lines.some(l=>!(l.quantity>0)))return{error:{message:'اختر صنفًا واكتب كميته والتاريخ'}};
   return db.from('purchase_orders').insert({company_id:me.company_id,supplier_id:o.supplier_id,order_date:o.order_date,expected_date:o.expected_date,lines})})};
 $('#main').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const o=os.find(x=>x.id===b.dataset.r);receiveForm(o,I,whs,sup.find(s=>s.id===o.supplier_id)?.currency||'TRY')});
 $('#main').querySelectorAll('[data-c]').forEach(b=>b.onclick=async()=>{if(!confirm('إلغاء أمر الشراء؟'))return;const{error}=await db.from('purchase_orders').update({status:'cancelled'}).eq('id',b.dataset.c);error?fail(error):render()});search()}
async function prices(){const[items,cl,{data,error}]=await Promise.all([all('items','code'),all('clients','code'),db.from('price_list').select('*')]);if(error)throw error;
 const I=Object.fromEntries(items.map(i=>[i.id,i])),segs=[...new Set(['موزعون','جملة','سوبرماركت','HORECA','كازيات','تصدير',...cl.map(c=>c.segment).filter(Boolean)])];
 $('#main').innerHTML=`<h2>قوائم الأسعار</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">سعر لشريحة</button></div>`+
 table(['الشريحة','الصنف','السعر الأساسي','سعر الشريحة',''],data.map(p=>`<tr><td>${esc(p.segment)}</td><td>${nm(I[p.item_id]?.name)}</td><td>${fmt(I[p.item_id]?.sale_price)}</td><td><b>${fmt(p.price)}</b></td><td><button data-d="${p.id}">حذف</button></td></tr>`));
 $('#add').onclick=()=>dialog('سعر لشريحة',[F('segment','الشريحة','sel',Object.fromEntries(segs.map(s=>[s,s]))),F('item_id','الصنف','sel',Object.fromEntries(items.filter(i=>i.item_type==='finished').map(i=>[i.id,i.code+' - '+i.name]))),F('price','السعر','n')],{},
  async o=>o.price>=0&&o.price!==null?db.from('price_list').upsert({...o,company_id:me.company_id},{onConflict:'company_id,segment,item_id'}):{error:{message:'اكتب السعر'}});
 $('#main').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('حذف السعر؟'))return;const{error}=await db.from('price_list').delete().eq('id',b.dataset.d);error?fail(error):render()});search()}
async function pos(){const[items,whs,moves,regs,cl]=await Promise.all([all('items','code'),all('warehouses','name'),all('stock_movements','created_at'),all('registers'),all('clients','code')]);
 const wh=whs.find(w=>w.kind==='finished')?.id,today=new Date().toLocaleDateString('en-CA'),goods=items.filter(i=>i.item_type==='finished'&&i.currency==='TRY'),cart=[];
 const stockOf=id=>moves.filter(m=>m.item_id===id&&m.warehouse_id===wh&&(!m.expiry_date||m.expiry_date>=today)).reduce((t,m)=>t+(m.move_type==='out'?-1:1)*m.quantity,0);
 const acc=regs.filter(r=>r.kind==='cash'&&(r.data['العملة']||'TRY')==='TRY');
 $('#main').innerHTML=`<h2>الكاشير</h2><div class="inv"><section class="box"><input id="scan" placeholder="امسح الباركود أو ابحث ثم اضغط Enter" style="width:100%"><div class="quick" id="pg" style="margin-top:12px"></div></section>
 <section class="box"><h3>السلة</h3><div id="ct"></div><div class="tots"><div style="grid-column:1/-1;background:var(--p);color:#fff"><small>الإجمالي</small><b id="sum">0</b></div></div><label>المبلغ المستلم <input type="number" id="got" min="0" step="any"></label><p id="chg"></p><label>الصندوق أو البنك <select id="acc">${acc.map(a=>`<option value="${a.id}">${esc(a.data['الاسم'])}</option>`).join('')}</select></label><div class="acts"><button class="g" id="pay">دفع وطباعة</button></div></section></div><div id="day"></div>`;
 const add=(i,unit=i.unit)=>{const f=units(i)[unit]||1;let l=cart.find(x=>x.item_id===i.id&&x.unit===unit);const n=(l?.n||0)+1,used=cart.filter(x=>x.item_id===i.id&&x!==l).reduce((t,x)=>t+x.quantity,0);if(r6(n*f)+used>stockOf(i.id)+1e-6)return alert('الكمية غير متاحة');if(!l){l={item_id:i.id,name:i.name,warehouse_id:wh,unit,price:Number(i.sale_price||0)};cart.push(l)}l.n=n;l.quantity=r6(n*f);l.entered=`${n} ${unit}`;draw()};
 const total=()=>cart.reduce((t,l)=>t+l.quantity*l.price,0);
 const draw=()=>{$('#ct').innerHTML=table(['الصنف','الكمية','السعر',''],cart.map((l,n)=>`<tr><td>${nm(l.name)}</td><td>${esc(l.entered)}</td><td>${fmt(l.price*(units(goods.find(i=>i.id===l.item_id))[l.unit]||1))}</td><td><button data-m="${n}">−</button> <button data-x="${n}">×</button></td></tr>`));$('#sum').textContent=fmt(total());change();$('#ct').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const l=cart[b.dataset.m],f=l.quantity/l.n;if(--l.n<=0)cart.splice(b.dataset.m,1);else{l.quantity=r6(l.n*f);l.entered=`${l.n} ${l.unit}`}draw()});$('#ct').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{cart.splice(b.dataset.x,1);draw()})};
 const change=()=>{const g=Number($('#got').value),d=Math.round((g-total())*100)/100;$('#chg').textContent=g?(d<0?'المبلغ ناقص: ':'الباقي للعميل: ')+fmt(Math.abs(d)):''};$('#got').oninput=change;
 const grid=t=>{$('#pg').innerHTML=goods.filter(i=>!t||(i.name+i.code+i.barcode).toLowerCase().includes(t)).slice(0,24).map(i=>`<button data-i="${i.id}">${esc(i.name.split(' - ')[LANG==='tr'?1:0]||i.name)}<b>${fmt(i.sale_price)}</b></button>`).join('');$('#pg').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>add(goods.find(i=>i.id===b.dataset.i)))};
 $('#scan').oninput=e=>grid(e.target.value.trim().toLowerCase());
 $('#scan').onkeydown=e=>{if(e.key!=='Enter')return;const t=e.target.value.trim(),i=goods.find(i=>i.barcode===t||i.case_barcode===t||i.code===t);if(i){add(i,i.barcode===t&&units(i)['عبوة']?'عبوة':i.case_barcode===t&&units(i)['كرتونة']?'كرتونة':i.unit);e.target.value='';grid('')}else alert('الصنف غير موجود')};
 $('#pay').onclick=async e=>{if(!cart.length)return alert('السلة فارغة');if(!$('#acc').value)return alert('أضف صندوقًا بالليرة أولًا');e.target.disabled=true;
  let c=cl.find(x=>x.code==='CASH');if(!c){const r=await db.from('clients').insert({company_id:me.company_id,code:'CASH',name:'عميل نقدي'}).select().maybeSingle();if(r.error){e.target.disabled=false;return fail(r.error)}c=r.data}
  const p={party_id:c.id,invoice_date:today,paid:Math.round(total()*100)/100,account_id:$('#acc').value,lines:cart};
  const{data,error}=await db.rpc('save_invoice_paid',{p_kind:'sales',p});if(error){e.target.disabled=false;return fail(error)}
  const{data:s}=await db.from('sales').select('*').eq('id',data).maybeSingle();if(s)printInvoice(K.sales,s,c,items);render()};
 grid('');draw();$('#scan').focus();
 const cash=cl.find(x=>x.code==='CASH'),sold=cash?(await all('sales')).filter(s=>s.client_id===cash.id&&s.invoice_date===today):[];
 $('#day').innerHTML=`<h3>مبيعات الكاشير اليوم</h3><div class="count"><span>عدد الفواتير: <b>${sold.length}</b></span><span>الإجمالي: <b>${fmt(sold.reduce((t,s)=>t+Number(s.total),0))}</b></span></div>`+table(['رقم الفاتورة','الإجمالي',''],sold.map(s=>`<tr><td>${esc(s.invoice_no)}</td><td>${fmt(s.total)}</td><td><button data-pr="${s.id}">طباعة</button></td></tr>`));
 $('#day').querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>printInvoice(K.sales,sold.find(s=>s.id===b.dataset.pr),cash,items))}
async function commission(){const[sales,cl,regs,rets]=await Promise.all([all('sales'),all('clients'),all('registers'),all('returns')]);
 const rate=Object.fromEntries(regs.filter(r=>r.kind==='salesmen').map(r=>[r.data['الاسم'],Number(r.data['نسبة العمولة']||0)])),C=Object.fromEntries(cl.map(c=>[c.id,c]));
 $('#main').innerHTML=`<h2>عمولات المندوبين</h2><div class="bar"><label>الشهر</label><input type="month" id="mn" value="${new Date().toLocaleDateString('en-CA').slice(0,7)}"></div><div id="cr"></div>`;
 const draw=()=>{const m=$('#mn').value,S={};for(const v of sales.filter(v=>v.invoice_date.startsWith(m))){const n=C[v.client_id]?.salesman;if(!n)continue;S[n]??={s:0,r:0};S[n].s+=v.total*v.rate}
  for(const r of rets.filter(r=>r.kind==='sales'&&String(r.return_date).startsWith(m))){const n=C[r.party_id]?.salesman;if(!n)continue;S[n]??={s:0,r:0};S[n].r+=r.total*(sales.find(v=>v.id===r.invoice_id)?.rate||1)}
  $('#cr').innerHTML=table(['المندوب','المبيعات','المرتجعات','الصافي','النسبة %','العمولة'],Object.entries(S).map(([n,x])=>`<tr><td>${esc(n)}</td><td>${fmt(x.s)}</td><td>${fmt(x.r)}</td><td>${fmt(x.s-x.r)}</td><td>${fmt(rate[n])}</td><td><b>${fmt((x.s-x.r)*(rate[n]||0)/100)}</b></td></tr>`))};$('#mn').onchange=draw;draw()}
async function backup(btn){btn.disabled=true;try{const T=['companies','profiles','user_permissions','warehouses','items','suppliers','clients','stock_movements','sales','purchases','returns','purchase_orders','price_list','recipe_lines','production_orders','production_runs','accounts','journal_entries','journal_lines','registers','cash_moves','audit_log','qc_records','purchase_requests','receipts','attendance','payroll','dep_log'],wb=XLSX.utils.book_new();
  for(const t of T){const rows=[];for(let i=0;;i+=1000){const{data,error}=await db.from(t).select('*').order(t==='payroll'?'employee_id':t==='dep_log'?'asset_id':'id').order(t==='payroll'||t==='dep_log'?'month':'id').range(i,i+999);if(error)throw error;rows.push(...data);if(data.length<1000)break}
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v&&typeof v==='object'?JSON.stringify(v):v])))),t.slice(0,31))}
  XLSX.writeFile(wb,`MGCHEM-backup-${new Date().toLocaleDateString('en-CA')}.xlsx`)}catch(e){fail(e)}btn.disabled=false}
async function quality(){const[{whs,I,lots},{data:recs,error}]=await Promise.all([lotData(),db.from('qc_records').select('*').order('created_at',{ascending:false})]);if(error)throw error;
 const q=whs.find(w=>w.kind==='quarantine')?.id,wait=lots.filter(l=>l.wh===q),lab={brix:'Brix',ph:'pH',past:'البسترة',micro:'الميكروبي',dim:'أبعاد العبوة',note:'ملاحظات'};
 $('#main').innerHTML=`<h2>فحص الجودة</h2><div class="box"><h3>دفعات تنتظر الفحص (${wait.length})</h3>${table(['الصنف','الدفعة','الانتهاء','الكمية',''],wait.map((l,n)=>`<tr><td>${nm(I[l.item_id]?.name)}</td><td>${esc(l.lot_no)}</td><td>${esc(l.expiry_date)}</td><td>${fmt(l.q)}</td><td><button class="p" data-n="${n}">تسجيل الفحص</button></td></tr>`))}</div>
 <div class="box"><h3>سجل الفحوصات</h3>${table(['التاريخ','الصنف','الدفعة','الكمية','النتيجة','القياسات','الفاحص'],recs.map(r=>`<tr><td>${esc(r.created_at.slice(0,10))}</td><td>${nm(I[r.item_id]?.name)}</td><td>${esc(r.lot_no)}</td><td>${fmt(r.quantity)}</td><td>${r.accepted?'مقبول':'مرفوض'}</td><td>${Object.entries(r.tests).filter(x=>x[1]).map(([k,v])=>`${lab[k]||k}: ${esc(v)}`).join('، ')}</td><td>${esc(r.inspector)}</td></tr>`))}</div>`;
 $('#main').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const l=wait[b.dataset.n];dialog('فحص دفعة '+esc(l.lot_no),[...Object.entries(lab).map(([k,v])=>F(k,v)),F('result','النتيجة','sel',{'':'اختر',yes:'قبول وإطلاق',no:'رفض'})],{},async o=>{if(!o.result)return{error:{message:'اختر النتيجة'}};const{result,...tests}=o;return db.rpc('qc_release',{p_item:l.item_id,p_lot:l.lot_no,p_exp:l.expiry_date,p_accept:result==='yes',p_tests:tests})})})}
async function recall(){const rcs=await get('receipts');const[items,moves,orders,sales,buys,sup,cl,whs]=await Promise.all(['items','stock_movements','production_orders','sales','purchases','suppliers','clients','warehouses'].map(t=>all(t)));
 const I=Object.fromEntries(items.map(i=>[i.id,i])),find=(a,id)=>a.find(x=>x.id===id),key=m=>m.item_id+'|'+(m.lot_no||''),lots=[...new Set(moves.filter(m=>m.lot_no).map(key))];
 const label=k=>{const[i,l]=k.split('|');return`${I[i]?.name} | ${l}`};
 $('#main').innerHTML=`<h2>استدعاء الدفعة</h2><div class="bar"><label>الدفعة</label><select id="lot" style="flex:1"><option value="">اختر</option>${lots.map(k=>`<option value="${esc(k)}">${esc(label(k))}</option>`).join('')}</select><button id="pr">طباعة</button></div><div id="rc"></div>`;
 $('#pr').onclick=()=>print();
 $('#lot').onchange=e=>{const start=e.target.value;if(!start)return $('#rc').innerHTML='';
  const up=new Set([start]),down=new Set([start]);
  for(const k of up)for(const m of moves.filter(m=>key(m)===k&&m.move_type==='in'&&m.production_id))moves.filter(x=>x.production_id===m.production_id&&x.move_type==='out').forEach(x=>up.add(key(x)));
  for(const k of down)for(const m of moves.filter(m=>key(m)===k&&m.move_type==='out'&&m.production_id))moves.filter(x=>x.production_id===m.production_id&&x.move_type==='in').forEach(x=>down.add(key(x)));
  const src=[...up].flatMap(k=>moves.filter(m=>key(m)===k&&(m.purchase_id||m.receipt_id)&&m.move_type==='in').map(m=>{const rc=find(rcs,m.receipt_id),b=find(buys,m.purchase_id||rc?.purchase_id)||{supplier_id:rc?.supplier_id,invoice_no:rc?.receipt_no};return`<tr><td>${esc(label(k))}</td><td>${esc(find(sup,b?.supplier_id)?.name)}</td><td>${esc(b?.invoice_no)}</td><td>${fmt(m.quantity)}</td></tr>`}));
  const made=[...down].flatMap(k=>moves.filter(m=>key(m)===k&&m.move_type==='out'&&m.sale_id).map(m=>{const s=find(sales,m.sale_id),c=find(cl,s?.client_id);return`<tr><td>${esc(label(k))}</td><td>${esc(c?.name)}</td><td>${esc(c?.phone)}</td><td>${esc(s?.invoice_no)}</td><td>${esc(s?.invoice_date)}</td><td>${fmt(m.quantity)}</td></tr>`}));
  const bal={};moves.filter(m=>down.has(key(m))).forEach(m=>{const k=m.warehouse_id+'#'+key(m);bal[k]=(bal[k]||0)+(m.move_type==='out'?-1:1)*m.quantity});
  const sec=(t,h,r)=>`<div class="box"><h3>${t}</h3>${table(h,r)}</div>`;
  $('#rc').innerHTML=sec('العملاء الذين استلموا',['الدفعة','العميل','الهاتف','الفاتورة','التاريخ','الكمية'],made)+sec('رصيد متبقي يجب حجزه',['المخزن','الدفعة','الكمية'],Object.entries(bal).filter(x=>x[1]>0.0001).map(([k,v])=>{const[w,l]=k.split('#');return`<tr><td>${esc(find(whs,w)?.name)}</td><td>${esc(label(l))}</td><td>${fmt(v)}</td></tr>`}))+sec('موردو الخامات',['الدفعة','المورد','الفاتورة','الكمية'],src)}}
// معامل كل وحدة بالنسبة لوحدة تخزين الصنف
function units(i){const p=Number(i.pack_qty)||0,q=Number(i.pallet_qty)||0,d=Number(i.density)||0,u={[i.unit]:1};
 if(i.unit==='كرتونة'){if(p)u['عبوة']=1/p;if(q)u['طبلية']=q}
 else if(['عبوة','قطعة'].includes(i.unit)&&p){u['كرتونة']=p;if(q)u['طبلية']=p*q}
 if(d&&i.unit==='كجم')u['لتر']=d;if(d&&i.unit==='لتر')u['كجم']=1/d;return u}
const r6=n=>Math.round(n*1e6)/1e6;
const rows8=[0,1,2,3,4,5,6,7];
const get=async t=>{const{data,error}=await db.from(t).select('*').order('created_at',{ascending:false});if(error)throw error;return data};
async function requests(){const[rs,items,sup]=await Promise.all([get('purchase_requests'),all('items','code'),all('suppliers','code')]);
 const I=Object.fromEntries(items.map(i=>[i.id,i])),ST={pending:'بانتظار الاعتماد',approved:'معتمد',rejected:'مرفوض',ordered:'صدر له أمر'},it={'':'—',...Object.fromEntries(items.map(i=>[i.id,i.code+' - '+i.name]))};
 const set=async(id,status)=>{const{error}=await db.from('purchase_requests').update({status}).eq('id',id);error?fail(error):render()};
 $('#main').innerHTML=`<h2>طلبات الشراء</h2><div class="bar"><input id="q" placeholder="بحث"><button class="g" id="add">طلب شراء جديد</button></div>`+
 table(['التاريخ','طلبه','الأصناف','السبب','الحالة',''],rs.map(r=>`<tr><td>${esc(r.created_at.slice(0,10))}</td><td>${esc(r.requested_by)}</td><td>${r.lines.map(l=>`${esc(I[l.item_id]?.name.split(' - ')[0])}: ${fmt(l.quantity)}`).join('<br>')}</td><td>${esc(r.note)}</td><td>${ST[r.status]}</td><td>${r.status==='pending'&&me.role==='admin'?`<button data-ok="${r.id}">اعتماد</button> <button data-no="${r.id}">رفض</button>`:r.status==='approved'?`<button data-po="${r.id}">إصدار أمر شراء</button>`:''}</td></tr>`));
 $('#add').onclick=()=>dialog('طلب شراء',[F('note','السبب'),...rows8.flatMap(n=>[F('i'+n,'صنف '+(n+1),'sel',it),F('q'+n,'الكمية','n')])],{},async o=>{const lines=rows8.filter(n=>o['i'+n]).map(n=>({item_id:o['i'+n],quantity:o['q'+n]}));if(!lines.length||lines.some(l=>!(l.quantity>0)))return{error:{message:'اختر صنفًا واكتب الكمية'}};return db.from('purchase_requests').insert({company_id:me.company_id,lines,note:o.note,requested_by:me.name||me.email})});
 $('#main').querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>set(b.dataset.ok,'approved'));$('#main').querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>set(b.dataset.no,'rejected'));
 $('#main').querySelectorAll('[data-po]').forEach(b=>b.onclick=()=>{const r=rs.find(x=>x.id===b.dataset.po);
  dialog('أمر شراء من الطلب',[F('supplier_id','المورد','sel',Object.fromEntries(sup.map(s=>[s.id,s.name]))),F('expected_date','التوريد المتوقع','d'),...r.lines.map((l,n)=>F('p'+n,`سعر ${esc(I[l.item_id]?.name)} (${fmt(l.quantity)})`,'n'))],{},async o=>{if(r.lines.some((l,n)=>o['p'+n]==null))return{error:{message:'اكتب سعر كل صنف'}};
   const res=await db.from('purchase_orders').insert({company_id:me.company_id,supplier_id:o.supplier_id,order_date:new Date().toLocaleDateString('en-CA'),expected_date:o.expected_date,lines:r.lines.map((l,n)=>({...l,price:o['p'+n]}))});if(res.error)return res;return db.from('purchase_requests').update({status:'ordered'}).eq('id',r.id)})});search()}
function receiveForm(o,I,whs,cur){const home=i=>whs.find(w=>w.kind===(i?.item_type==='raw'?'raw':i?.item_type==='packaging'?'packaging':'finished'))?.id;
 dialog('استلام أمر شراء',[F('receipt_date','تاريخ الاستلام','d'),F('rate',`سعر صرف ${esc(cur)} لليرة`,'n'),...o.lines.flatMap((l,n)=>[F('q'+n,`${esc(I[l.item_id]?.name)}: الكمية المستلمة`,'n'),F('l'+n,'رقم الدفعة'),F('x'+n,'تاريخ الانتهاء','d'),F('w'+n,'الوزن كجم (للتوزيع بالوزن)','n')]),
  F('ship','الشحن (ليرة)','n'),F('customs','الجمارك (ليرة)','n'),F('clear','التخليص ومصاريف أخرى (ليرة)','n'),F('method','توزيع المصاريف حسب','sel',{value:'القيمة',weight:'الوزن'})],
  {receipt_date:new Date().toLocaleDateString('en-CA'),rate:cur==='TRY'?1:'',...Object.fromEntries(o.lines.map((l,n)=>['q'+n,l.quantity]))},
  async v=>{if(!v.receipt_date||!(v.rate>0)||o.lines.some((l,n)=>!(v['q'+n]>0)||!v['l'+n]))return{error:{message:'اكتب التاريخ وسعر الصرف وكمية ودفعة كل صنف'}};
   return db.rpc('save_receipt',{p:{order_id:o.id,receipt_date:v.receipt_date,rate:v.rate,costs:(v.ship||0)+(v.customs||0)+(v.clear||0),method:v.method,lines:o.lines.map((l,n)=>({item_id:l.item_id,price:l.price,quantity:v['q'+n],lot_no:v['l'+n],expiry_date:v['x'+n]||'',weight:v['w'+n]||0,warehouse_id:home(I[l.item_id])}))}})})}
async function receipts(){const[rs,items,sup,regs]=await Promise.all([get('receipts'),all('items','code'),all('suppliers','code'),all('registers')]);
 const I=Object.fromEntries(items.map(i=>[i.id,i])),S=Object.fromEntries(sup.map(s=>[s.id,s])),acc={'':'—',...Object.fromEntries(regs.filter(r=>r.kind==='cash').map(r=>[r.id,r.data['الاسم']+' ('+(r.data['العملة']||'TRY')+')']))};
 $('#main').innerHTML=`<h2>أذون الاستلام</h2><div class="bar"><input id="q" placeholder="بحث"></div><p class="legend">الاستلام يتم من صفحة أوامر الشراء. البضاعة تدخل الحجر الصحي لحين الفحص.</p>`+
 table(['رقم الإذن','التاريخ','المورد','الأصناف','مصاريف الاستيراد','الفاتورة'],rs.map(r=>`<tr><td>${esc(r.receipt_no)}</td><td>${esc(r.receipt_date)}</td><td>${nm(S[r.supplier_id]?.name)}</td><td>${r.lines.map(l=>`${esc(I[l.item_id]?.name.split(' - ')[0])}: ${fmt(l.quantity)} (${esc(l.lot_no)})`).join('<br>')}</td><td>${fmt(r.costs)}</td><td>${r.purchase_id?'تمت':`<button data-b="${r.id}">فاتورة المورد</button>`}</td></tr>`));
 $('#main').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const r=rs.find(x=>x.id===b.dataset.b);
  dialog('فاتورة المورد للإذن '+esc(r.receipt_no),[F('invoice_no','رقم فاتورة المورد'),F('invoice_date','تاريخها','d'),F('paid','المدفوع الآن','n'),F('account_id','الصندوق / البنك','sel',acc)],{invoice_date:r.receipt_date},async o=>o.invoice_no&&o.invoice_date?db.rpc('save_invoice_paid',{p_kind:'purchases',p:{...o,paid:o.paid||0,party_id:r.supplier_id,receipt_id:r.id}}):{error:{message:'اكتب رقم الفاتورة وتاريخها'}})});search()}
async function maintenance(){const regs=await all('registers','created_at'),of=k=>regs.filter(r=>r.kind===k),list=of('maintenance').reverse(),mc=of('machines'),today=new Date().toLocaleDateString('en-CA');
 const label=m=>m.data['الاسم']||m.data['الكود'],M=Object.fromEntries(mc.map(m=>[m.id,label(m)])),done=r=>r.data['الحالة']==='منتهي',num=v=>Number(v)||0;
 const due=mc.filter(m=>num(m.data['حد دورات الصيانة'])>0&&num(m.data['دورات منذ الصيانة'])>=num(m.data['حد دورات الصيانة']));
 const cols=['التاريخ (تاريخ الأمر)','الآلة أو القالب','نوع الصيانة','الوصف','الفني','الحالة','تاريخ التنفيذ','التكلفة'];
 $('#main').innerHTML=`<h2>أوامر الصيانة</h2><div class="kpis">${kpi('fa-screwdriver-wrench','أوامر مفتوحة',list.filter(r=>!done(r)).length)}${kpi('fa-bell','قوالب وصلت حد الصيانة',due.length)}${kpi('fa-coins','تكلفة الصيانة المنفذة',fmt(list.filter(done).reduce((t,r)=>t+num(r.data['التكلفة']),0)))}</div>
 ${due.length?`<div class="box">${due.map(m=>`<div>${esc(label(m))}: ${fmt(m.data['دورات منذ الصيانة'])} / ${fmt(m.data['حد دورات الصيانة'])}</div>`).join('')}</div>`:''}<div class="bar"><input id="q" placeholder="بحث"><button id="add">أمر صيانة جديد</button></div>`+
 table([...cols,'إجراء'],list.map(r=>`<tr>${cols.map(c=>`<td>${esc(r.data[c])}</td>`).join('')}<td>${done(r)?'':`<button data-ok="${r.id}">تم التنفيذ</button> <button data-e="${r.id}">تعديل</button> <button data-d="${r.id}">حذف</button>`}</td></tr>`));
 const fields=[F('التاريخ (تاريخ الأمر)','التاريخ','d'),F('machine_id','الآلة أو القالب','sel',M),F('نوع الصيانة','نوع الصيانة','sel',{'وقائية':'وقائية','إصلاح عطل':'إصلاح عطل'}),F('الوصف','الوصف'),F('الفني','الفني')];
 const data=o=>({...o,'الآلة أو القالب':M[o.machine_id]||'','الحالة':'مفتوح'}),find=id=>list.find(r=>r.id===id);
 $('#add').onclick=()=>mc.length?dialog('أمر صيانة جديد',fields,{'التاريخ (تاريخ الأمر)':today},o=>db.from('registers').insert({company_id:me.company_id,kind:'maintenance',data:data(o)})):alert('أضف الآلة أو القالب أولا من صفحة الآلات والقوالب');
 $('#main').querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const r=find(b.dataset.e);dialog('تعديل',fields,r.data,o=>db.from('registers').update({data:data(o)}).eq('id',r.id))});
 $('#main').querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{const acc={'':'بدون دفع من الخزينة',...Object.fromEntries(of('cash').filter(a=>(a.data['العملة']||'TRY')==='TRY').map(a=>[a.id,a.data['الاسم']]))};
  dialog('تنفيذ الصيانة',[F('date','تاريخ التنفيذ','d'),F('cost','التكلفة بالليرة','n'),F('acc','الدفع من','sel',acc)],{date:today},o=>db.rpc('maintenance_complete',{p_id:b.dataset.ok,p_date:o.date||null,p_cost:o.cost||0,p_account:o.acc||null}))});
 $('#main').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('حذف هذا السجل؟'))return;const{error}=await db.from('registers').update({deleted_at:new Date().toISOString()}).eq('id',b.dataset.d);error?fail(error):render()});search()}
let me;
async function start(){const{data:{session}}=await db.auth.getSession();
 if(session){const{data}=await db.from('profiles').select('*').eq('id',session.user.id).maybeSingle();if(data?.is_active){me=data;PERMS=(await db.from('user_permissions').select('*')).data||[];$('#login').hidden=true;$('#app').hidden=false;return render()}
  await db.auth.signOut();$('#le').textContent='الحساب غير مفعّل'}
 if(!session&&!location.search.includes('signup')){location.replace('login.html');return}
 $('#login').hidden=false;if(location.search.includes('signup'))$('#sw').click()}
let SIGNUP=false;
$('#sw').onclick=()=>{SIGNUP=!SIGNUP;$('#nn').hidden=!SIGNUP;$('#go').textContent=SIGNUP?'إنشاء الحساب':'دخول';$('#sw').textContent=SIGNUP?'لدي حساب بالفعل':'إنشاء حساب جديد';$('#le').textContent=''};
$('#go').onclick=async()=>{const le=$('#le'),email=$('#em').value.trim(),password=$('#pw').value;le.textContent='';
  if(SIGNUP){if(!$('#nn').value.trim()||!email||password.length<8)return le.textContent='اكتب الاسم والبريد وكلمة مرور 8 حروف على الأقل';
    const{error}=await db.auth.signUp({email,password,options:{data:{name:$('#nn').value.trim()}}});
    if(error)return le.textContent='تعذر إنشاء الحساب: '+error.message}
  const{error}=await db.auth.signInWithPassword({email,password});
  if(error)return le.textContent=SIGNUP?'إذا كان البريد جديدا فالحساب ينتظر تفعيل المدير':'البريد أو كلمة المرور غير صحيحة، أو الحساب غير مفعّل';
  start()};
$('#pw').onkeydown=e=>{if(e.key==='Enter')$('#go').click()};
startLang();
$('#tg').onclick=()=>{const m=$('#app').classList.toggle('mini');try{localStorage.setItem('mini',m?'1':'')}catch(e){}};
try{if(localStorage.getItem('mini'))$('#app').classList.add('mini')}catch(e){}
start();

document.addEventListener('click',e=>{if(e.target.closest('#tg')&&innerWidth<=768)$('#nav').classList.toggle('open')});
addEventListener('hashchange',()=>{page=decodeURIComponent(location.hash.slice(1))||'home';if(me)render()});
