begin;
do $outer$ declare s text;begin foreach s in array array['car_site','car_site_preview'] loop
execute format($fn$create function %1$I.media_reference_count(p_url text) returns integer language plpgsql security invoker set search_path='' as $body$ declare t text;n integer;total integer:=0;begin
if not %2$I.is_admin() then raise exception 'Forbidden';end if;
foreach t in array array['vehicles','contacts','settings','pages','parts','news','faq','process','translations'] loop execute format('select count(*) from %1$I.%%I where position($1 in data::text)>0',t) into n using p_url;total:=total+n;end loop;return total;end $body$;$fn$,s,s||'_private');
execute format('revoke all on function %I.media_reference_count(text) from public,anon',s);
execute format('grant execute on function %I.media_reference_count(text) to authenticated',s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
