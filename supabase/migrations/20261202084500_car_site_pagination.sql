begin;
do $outer$ declare s text; begin foreach s in array array['car_site','car_site_preview'] loop
execute format($sql$create function %1$I.admin_list(p_resource text,p_search text default '',p_enabled text default 'all',p_offset integer default 0,p_limit integer default 20) returns jsonb language plpgsql stable security invoker set search_path='' as $body$
declare result jsonb; projection text;
begin
if not %2$I.is_admin() then raise exception 'Forbidden';end if;
if p_resource <> all(array['vehicles','categories','body_types','brands','fuels','transmissions','drive_types','part_categories','faq_categories','contacts','settings','parts','inquiries','faq','process','news','pages','media','translations']) then raise exception 'Unknown resource';end if;
projection := case when p_resource='vehicles' then 'to_jsonb(t) || jsonb_build_object(''data'',(data-''images''-''translations'') || jsonb_build_object(''images'',case when jsonb_typeof(data->''images'')=''array'' and jsonb_array_length(data->''images'')>0 then jsonb_build_array(data->''images''->0) else ''[]''::jsonb end))' else 'to_jsonb(t)' end;
execute format('with filtered as(select * from %%1$I.%%2$I where ($1='''' or id ilike $1 or data::text ilike $1) and ($2=''all'' or enabled=($2=''enabled''))), page as(select %%3$s as row from filtered t order by sort_order,created_at desc,id limit $3 offset $4) select jsonb_build_object(''data'',coalesce((select jsonb_agg(row) from page),''[]''::jsonb),''total'',(select count(*) from filtered))',%1$L,p_resource,projection)
into result using case when p_search='' then '' else '%%'||left(p_search,100)||'%%' end,p_enabled,greatest(1,least(p_limit,100)),greatest(0,p_offset);
return result;
end $body$$sql$,s,s||'_private');
execute format('revoke all on function %I.admin_list(text,text,text,integer,integer) from public,anon',s);
execute format('grant execute on function %I.admin_list(text,text,text,integer,integer) to authenticated',s);
execute format($sql$create function %1$I.admin_stats() returns jsonb language sql stable security invoker set search_path='' as $body$
select jsonb_build_object(
'counts',jsonb_build_object('vehicles',(select count(*) from %1$I.vehicles),'published',(select count(*) from %1$I.vehicles where enabled),'draft',(select count(*) from %1$I.vehicles where not enabled),'featured',(select count(*) from %1$I.vehicles where data->>'featured'='true'),'newInquiries',(select count(*) from %1$I.inquiries where data->>'status'='new'),'categories',(select count(*) from %1$I.categories),'contacts',(select count(*) from %1$I.contacts where enabled)),
'inquiries',coalesce((select jsonb_agg(t) from (select * from %1$I.inquiries order by created_at desc,id limit 5)t),'[]'::jsonb),
'days',(select jsonb_agg(jsonb_build_object('label',to_char(day,'MM/DD'),'n',(select count(*) from %1$I.inquiries where created_at>=day and created_at<day+interval '1 day'))) from generate_series(current_date-6,current_date,interval '1 day') day))
where %2$I.is_admin();
$body$$sql$,s,s||'_private');
execute format('revoke all on function %I.admin_stats() from public,anon',s);
execute format('grant execute on function %I.admin_stats() to authenticated',s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
