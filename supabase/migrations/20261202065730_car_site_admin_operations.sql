begin;
do $outer$ declare s text;b text;begin foreach s in array array['car_site','car_site_preview'] loop
b:=replace(s,'_','-')||'-drafts';
execute format('alter table %I.settings add column is_public boolean not null default true',s);
execute format('drop policy published on %I.settings',s);
execute format('create policy published on %I.settings for select to anon,authenticated using(enabled and is_public)',s);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values(b,b,false,12582912,array['image/jpeg','image/png','image/webp','image/avif']);
execute format('create policy %I on storage.objects for all to authenticated using(bucket_id=%L and (select %I.is_admin())) with check(bucket_id=%L and (select %I.is_admin()))',s||'_draft_admin',b,s||'_private',b,s||'_private');
execute format($f$create function %1$I.delete_category(p_id text,p_target text) returns void language plpgsql security invoker set search_path='' as $body$ begin
if not %2$I.is_admin() then raise exception 'Forbidden';end if;
if p_id=p_target or not exists(select 1 from %1$I.categories where id=p_target) then raise exception '请选择其他有效分类';end if;
update %1$I.vehicles set category_id=p_target,data=jsonb_set(data,'{type}',to_jsonb(p_target)),updated_at=now() where category_id=p_id;
delete from %1$I.categories where id=p_id;
end $body$;$f$,s,s||'_private');
execute format('revoke all on function %I.delete_category(text,text) from public,anon',s);
execute format('grant execute on function %I.delete_category(text,text) to authenticated',s);
execute format($f$create function %1$I.dictionary_integrity() returns trigger language plpgsql security invoker set search_path='' as $body$ declare k text;begin
k:=case TG_TABLE_NAME when 'body_types' then 'category' when 'brands' then 'brand' else 'fuel' end;
if TG_OP='DELETE' then
if exists(select 1 from %1$I.vehicles where lower(data->>k)=lower(OLD.data->>'title')) then raise exception '该字典值仍有车辆引用，请先修改对应车辆';end if;return OLD;
end if;
if NEW.data->>'title' is distinct from OLD.data->>'title' then update %1$I.vehicles set data=jsonb_set(data,array[k],NEW.data->'title'),updated_at=now() where lower(data->>k)=lower(OLD.data->>'title');end if;return NEW;end $body$;$f$,s);
execute format('create trigger dictionary_integrity before delete or update on %1$I.body_types for each row execute function %1$I.dictionary_integrity()',s);
execute format('create trigger dictionary_integrity before delete or update on %1$I.brands for each row execute function %1$I.dictionary_integrity()',s);
execute format('create trigger dictionary_integrity before delete or update on %1$I.fuels for each row execute function %1$I.dictionary_integrity()',s);
execute format($f$create function %1$I.catalog(p_search text default '',p_category text default '',p_brand text default '',p_body text default '',p_fuel text default '',p_sort text default 'newest',p_offset integer default 0,p_limit integer default 20) returns jsonb language sql stable security definer set search_path='' as $body$
with filtered as(select v.*,p.amount from %1$I.vehicles v join %1$I.categories c on c.id=v.category_id and c.enabled left join %1$I.vehicle_prices p on p.vehicle_id=v.id
where v.enabled and (p_category='' or v.category_id=p_category) and (p_search='' or concat(v.data->>'brand',' ',v.data->>'model') ilike '%%'||left(p_search,100)||'%%') and (p_brand='' or lower(v.data->>'brand')=lower(p_brand)) and (p_body='' or v.data->>'category'=p_body) and (p_fuel='' or v.data->>'fuel'=p_fuel)),
page as(select id,data,category_id,enabled,sort_order from filtered order by case when p_sort='price-low' then amount end asc nulls last,case when p_sort='price-high' then amount end desc nulls last,case when p_sort='mileage' then coalesce(nullif(regexp_replace(data->>'mileage','[^0-9.]','','g'),''),'0')::numeric end asc,sort_order,id limit greatest(1,least(p_limit,100)) offset greatest(0,p_offset))
select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(page)) from page),'[]'::jsonb),'total',(select count(*) from filtered));$body$;$f$,s);
execute format('revoke all on function %I.catalog(text,text,text,text,text,text,integer,integer) from public',s);
execute format('grant execute on function %I.catalog(text,text,text,text,text,text,integer,integer) to anon,authenticated',s);
execute format('update %I.contacts set data=jsonb_set(data,''{positions}'',''["footer","inquiry"]''::jsonb) where id like ''phone-%%''',s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
