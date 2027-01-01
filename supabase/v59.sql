-- 1) سجل التدقيق: حفظ القيمة القديمة وتغطية الجداول الناقصة
create or replace function public.audit() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare j jsonb:=to_jsonb(case when tg_op='DELETE' then old else new end); act text:=tg_op;
begin
 if tg_op='UPDATE' then
  if j->>'deleted_at' is not null and to_jsonb(old)->>'deleted_at' is null then act:='DELETE'; end if;
  j:=j||jsonb_build_object('_old',(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(to_jsonb(old)) where value is distinct from to_jsonb(new)->key));
 end if;
 insert into audit_log(company_id,user_name,action,table_name,details) values((j->>'company_id')::uuid,(select coalesce(nullif(name,''),email) from profiles where id=auth.uid()),act,tg_table_name,j);
 return null;
end $f$;
do $f$ declare t text; begin
 foreach t in array array['stock_movements','attendance','price_list','payroll','dep_log','accounts'] loop
  execute format('drop trigger if exists trg_audit on public.%I',t);
  execute format('create trigger trg_audit after insert or update or delete on public.%I for each row execute function public.audit()',t);
 end loop;
end $f$;

-- 2) الاستهلاك الفعلي في أمر الإنتاج
alter table public.production_orders add column if not exists consumption jsonb;
create or replace function public.save_production(p jsonb) returns uuid language plpgsql set search_path to 'public' as $f$
declare v_id uuid:=gen_random_uuid(); v_date date:=(p->>'order_date')::date; v_batches numeric:=(p->>'batches')::numeric; v_out numeric:=(p->>'output_qty')::numeric; v_prod uuid:=(p->>'product_id')::uuid; v_q uuid; v_cost numeric:=0; l record; r record; need numeric; take numeric; v_no text;
 v_act jsonb:=coalesce(p->'actual','{}'); v_std numeric; v_use numeric; v_lcost numeric; v_unit numeric; v_cons jsonb:='[]';
begin
 perform pg_advisory_xact_lock(hashtext(my_company_id()::text));
 select id into v_q from warehouses where company_id=my_company_id() and kind='quarantine' limit 1;
 select 'P-'||lpad((count(*)+1)::text,5,'0') into v_no from production_orders where company_id=my_company_id();
 insert into production_orders(id,company_id,order_no,order_date,product_id,version,batches,output_qty,lot_no,expiry_date)
  values(v_id,my_company_id(),v_no,v_date,v_prod,p->>'version',v_batches,v_out,p->>'lot_no',nullif(p->>'expiry_date','')::date);
 if not exists(select 1 from recipe_lines where company_id=my_company_id() and product_id=v_prod and version=p->>'version') then raise exception 'المنتج بلا تركيبة'; end if;
 if exists(select 1 from jsonb_each_text(v_act) a where a.value is null or a.value::numeric<0
    or not exists(select 1 from recipe_lines where company_id=my_company_id() and product_id=v_prod and version=p->>'version' and component_id::text=a.key))
  then raise exception 'الاستهلاك الفعلي غير صحيح'; end if;
 for l in select rl.component_id, i.name, sum(rl.quantity*(1+rl.waste_pct/100)) q from recipe_lines rl join items i on i.id=rl.component_id where rl.company_id=my_company_id() and rl.product_id=v_prod and rl.version=p->>'version' group by 1,2 loop
  v_std:=round(l.q*v_batches,3);
  v_use:=coalesce(round((v_act->>(l.component_id::text))::numeric,3),v_std);
  need:=v_use; v_lcost:=0;
  for r in select m.warehouse_id,m.lot_no,m.expiry_date,sum(case when m.move_type='out' then -m.quantity else m.quantity end) q,coalesce(max(m.unit_cost) filter (where m.move_type<>'out'),0) c
     from stock_movements m join warehouses w on w.id=m.warehouse_id and w.kind not in ('quarantine','returns')
     where m.deleted_at is null and m.item_id=l.component_id group by 1,2,3
     having sum(case when m.move_type='out' then -m.quantity else m.quantity end)>0 and (m.expiry_date is null or m.expiry_date>=v_date) order by m.expiry_date nulls last loop
   if v_unit is null then v_unit:=r.c; end if;
   exit when need<=0; take:=least(need,r.q);
   insert into stock_movements(company_id,item_id,warehouse_id,move_type,quantity,unit_cost,lot_no,expiry_date,move_date,production_id)
    values(my_company_id(),l.component_id,r.warehouse_id,'out',take,r.c,r.lot_no,r.expiry_date,v_date,v_id);
   v_lcost:=v_lcost+take*r.c; need:=need-take;
  end loop;
  if need>0 then raise exception 'الخامة % ناقصة بمقدار %',l.name,need; end if;
  v_cons:=v_cons||jsonb_build_object('item_id',l.component_id,'std',v_std,'actual',v_use,'std_cost',case when v_use>0 then v_lcost/v_use else coalesce(v_unit,0) end*v_std);
  v_cost:=v_cost+v_lcost; v_unit:=null;
 end loop;
 insert into stock_movements(company_id,item_id,warehouse_id,move_type,quantity,unit_cost,lot_no,expiry_date,move_date,production_id)
  values(my_company_id(),v_prod,v_q,'in',v_out,v_cost/v_out,p->>'lot_no',nullif(p->>'expiry_date','')::date,v_date,v_id);
 update production_orders set material_cost=v_cost, consumption=v_cons where id=v_id;
 return v_id;
end $f$;

-- 3) فصل رواتب الإنتاج على حساب 720 حسب قسم الموظف
do $m$ declare d text:=pg_get_functiondef('public.payroll_run(text,boolean)'::regprocedure);
begin
 d:=replace(d,'te numeric:=0;','te numeric:=0; tp numeric:=0; prod boolean;');
 d:=replace(d,'net:=gross-sgk-tax-a.ad;',$a$net:=gross-sgk-tax-a.ad;
  prod:=coalesce(e.data->>'القسم','') ~* '(إنتاج|انتاج|üretim|uretim|production)';$a$);
 d:=replace(d,$a$'net',net,'employer',er);$a$,$a$'net',net,'employer',er,'production',prod);
  if prod then tp:=tp+gross+er; end if;$a$);
 d:=replace(d,$a$perform gl_post($a$,$a$insert into accounts(company_id,code,name,kind) select cid,'720','أجور الإنتاج المباشرة','expense' where not exists(select 1 from accounts where company_id=cid and code='720');
  perform gl_post($a$);
 d:=replace(d,$a$jsonb_build_object('c','770','a',tg+te),$a$,$a$jsonb_build_object('c','720','a',tp),jsonb_build_object('c','770','a',tg+te-tp),$a$);
 if position('''720'',''a'',tp' in d)=0 or position('prod:=' in d)=0 or position('tp:=tp+' in d)=0 then raise exception 'payroll_run patch failed'; end if;
 execute d;
end $m$;
