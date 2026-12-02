begin;
do $outer$ declare s text;t text;k text;begin foreach s in array array['car_site','car_site_preview'] loop
foreach t in array array['transmissions','drive_types','part_categories','faq_categories'] loop
execute format('create table %1$I.%2$I (like %1$I.body_types including all)',s,t);
execute format('alter table %I.%I enable row level security',s,t);
execute format('grant all on %I.%I to service_role',s,t);
execute format('grant select,insert,update,delete on %I.%I to authenticated',s,t);
execute format('grant select on %I.%I to anon',s,t);
execute format('create policy admin_all on %1$I.%2$I for all to authenticated using((select %3$I.is_admin())) with check((select %3$I.is_admin()))',s,t,s||'_private');
execute format('create policy published on %1$I.%2$I for select to anon,authenticated using(enabled)',s,t);
if t in ('transmissions','drive_types') then
k:=case t when 'transmissions' then 'transmission' else 'driveType' end;
execute format('insert into %I.%I(data) select distinct jsonb_build_object(''title'',data->>%L) from %I.vehicles where coalesce(data->>%L,'''')<>''''',s,t,k,s,k);
end if;
end loop;
execute format('insert into %I.faq_categories(id,data) select distinct data->>''category'',jsonb_build_object(''title'',initcap(replace(data->>''category'',''-'','' '')),''value'',data->>''category'') from %I.faq',s,s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
