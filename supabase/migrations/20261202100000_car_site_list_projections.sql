begin;
do $outer$ declare s text; definition text; begin foreach s in array array['car_site','car_site_preview'] loop
select pg_get_functiondef(to_regprocedure(s||'.admin_list(text,text,text,integer,integer)')) into definition;
if position($needle$else 'to_jsonb(t)' end;$needle$ in definition)=0 then raise exception 'Unexpected admin_list definition';end if;
definition:=replace(definition,$needle$else 'to_jsonb(t)' end;$needle$,
$replacement$when p_resource='translations' then 'to_jsonb(t) || jsonb_build_object(''data'',data-''content'')'
when p_resource='pages' then 'to_jsonb(t) || jsonb_build_object(''data'',jsonb_build_object(''title'',coalesce(data->>''title'',id),''summary'',left(coalesce(data->>''body'',data->>''description'',''''),120)))'
when p_resource='news' then 'to_jsonb(t) || jsonb_build_object(''data'',data-''images''-''content''-''body'')'
else 'to_jsonb(t)' end;$replacement$);
execute definition;
execute format('create index on %I.inquiries(created_at desc,id)',s);
execute format('create index on %I.media(sort_order,created_at desc,id)',s);
execute format('create index on %I.vehicles(enabled,sort_order,created_at desc,id)',s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
