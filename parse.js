// قراءة ملف بيانات العميل
(function(root){
const TYPES={'مواد خام':'raw','مواد تغليف':'packaging','منتجات نصف مصنعة':'semi','منتجات تامة':'finished','أصول تسويقية':'marketing'};
const STOCK=['خامات','حبيبات بلاستيك','تغليف','منتج تام','حجر صحي تحت الفحص','مرتجعات وتوالف'];
const txt=v=>v==null||v===''?null:String(v).trim();
const num=v=>{const n=Number(v);return v===''||v==null||!isFinite(n)?null:n};
const date=v=>typeof v==='number'?new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10):null;
function yellow(c){const h=c&&c.s&&c.s.fgColor&&c.s.fgColor.rgb;if(!h||c.s.patternType!=='solid')return false;
 const x=h.slice(-6),r=parseInt(x.slice(0,2),16),g=parseInt(x.slice(2,4),16),b=parseInt(x.slice(4),16);return r>230&&g>200&&b<220}
function rows(X,wb,name,key){const ws=wb.Sheets[name];if(!ws||!ws['!ref'])return[];
 const R=X.utils.decode_range(ws['!ref']);let head=null,out=[];
 for(let r=R.s.r;r<=R.e.r;r++){const cells=[];for(let c=R.s.c;c<=R.e.c;c++)cells.push(ws[X.utils.encode_cell({r,c})]);
  if(!head){const v=cells.map(c=>c&&String(c.v).trim());if(v.includes(key))head=v;continue}
  const o={_est:false};head.forEach((h,i)=>{if(!h)return;const c=cells[i];o[h]=c?c.v:null;if(c&&c.v!==''&&yellow(c))o._est=true});
  if(txt(o[key]))out.push(o)}
 return out}
function parse(X,wb){
 const items=rows(X,wb,'دليل الأصناف','كود الصنف').map(o=>({code:txt(o['كود الصنف']),name:txt(o['اسم الصنف']),item_type:TYPES[txt(o['النوع'])]||'raw',brand:txt(o['العلامة']),unit:txt(o['الوحدة الأساسية'])||'قطعة',
  pack_qty:num(o['عبوات بالكرتونة']),pallet_qty:num(o['كراتين بالطبلية']),barcode:txt(o['باركود العبوة']),case_barcode:txt(o['باركود الكرتونة']),min_stock:num(o['حد الأمان'])||0,
  shelf_life_days:num(o['مدة الصلاحية بالأيام']),sale_price:num(o['سعر البيع']),currency:txt(o['العملة'])||'TRY',is_estimate:o._est}));
 const party=(o)=>({code:txt(o['الكود']),name:txt(o['الاسم']),tax_no:txt(o['الرقم الضريبي']),phone:txt(o['الهاتف']),currency:txt(o['العملة'])||'TRY',payment_days:num(o['أيام السداد']),is_estimate:o._est});
 const bal=o=>Math.abs(num(o['الرصيد في 01.01'])||0), side=o=>txt(o['طبيعة الرصيد (له - عليه)']);
 // المورد: موجب = له عندنا. العميل: موجب = عليه لنا
 const suppliers=rows(X,wb,'الموردين','الكود').map(o=>({...party(o),supplies:txt(o['ماذا يورد']),country:txt(o['الدولة']),opening_balance:side(o)==='عليه'?-bal(o):bal(o)}));
 const clients=rows(X,wb,'العملاء','الكود').map(o=>({...party(o),segment:txt(o['الشريحة']),city:txt(o['المدينة والدولة']),credit_limit:num(o['الحد الائتماني'])||0,salesman:txt(o['المندوب']),opening_balance:side(o)==='له'?-bal(o):bal(o)}));
 const stock=STOCK.flatMap(w=>rows(X,wb,w,'كود الصنف').map(o=>({wh:w,code:txt(o['كود الصنف']),quantity:num(o['الكمية']),unit_cost:num(o['تكلفة الوحدة بالليرة'])||0,lot_no:txt(o['رقم الدفعة']),
  production_date:date(o['تاريخ الإنتاج']),expiry_date:date(o['تاريخ الانتهاء']),is_estimate:o._est}))).filter(s=>s.quantity>0);
 const recipes=rows(X,wb,'التركيبات','كود المنتج').map(o=>({product:txt(o['كود المنتج']),component:txt(o['كود الخامة']),version:txt(o['رقم الإصدار'])||'V1.0',batch_size:num(o['حجم الدفعة']),quantity:num(o['الكمية']),waste_pct:num(o['نسبة الهدر المسموحة'])||0,is_estimate:o._est})).filter(r=>r.quantity>0&&r.batch_size>0&&r.component);
 const REGS={machines:['الآلات والقوالب','الكود'],assets:['الأصول الثابتة والمركبات','الكود'],cash:['الصناديق والبنوك','الاسم'],cheques:['الشيكات والكمبيالات','الرقم'],liabilities:['التزامات اخرى','البند'],employees:['الموظفين','الكود'],access:['الصلاحيات','الاسم'],posm:['الثلاجات والاستاندات','الرقم التسلسلي']};
 const registers=Object.fromEntries(Object.entries(REGS).map(([k,[sheet,key]])=>[k,rows(X,wb,sheet,key).map(o=>{const{_est,...data}=o;for(const h in data){if(data[h]==null)data[h]='';else if(/تاريخ|صيانة/.test(h)&&typeof data[h]==='number')data[h]=date(data[h])}return{data,is_estimate:_est}})]));
 return{items,suppliers,clients,stock,recipes,registers}}
root.parseBook=parse;if(typeof module!=='undefined')module.exports=parse;
})(typeof window!=='undefined'?window:globalThis);
