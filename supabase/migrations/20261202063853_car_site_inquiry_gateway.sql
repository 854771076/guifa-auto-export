begin;
do $outer$ declare s text; begin foreach s in array array['car_site','car_site_preview'] loop
execute format('create table %I.inquiry_secret(hash text not null)',s||'_private');
execute format('revoke all on table %I.inquiry_secret from public,anon,authenticated',s||'_private');
execute format('drop function %I.submit_inquiry(uuid,text,jsonb)',s);
execute format($fn$create function %1$I.submit_inquiry(p_id uuid,p_ip text,p_data jsonb,p_secret text) returns boolean language plpgsql security definer set search_path='' as $body$ begin
if not exists(select 1 from %2$I.inquiry_secret where hash=encode(sha256(convert_to(p_secret,'UTF8')),'hex')) then raise exception 'Unauthorized gateway'; end if;
if length(coalesce(p_data->>'message',''))<10 or length(p_data->>'message')>5000 or coalesce(p_data->>'email','') not like '%%@%%.%%' or length(p_data::text)>16000 then raise exception 'Invalid inquiry'; end if;
perform pg_advisory_xact_lock(hashtext(p_ip));
if exists(select 1 from %1$I.inquiries where id=p_id::text) then return true; end if;
if (select count(*) from %2$I.inquiry_rate where ip=p_ip and created_at>now()-interval '1 hour')>=5 then return false; end if;
insert into %2$I.inquiry_rate(id,ip) values(p_id,p_ip);
insert into %1$I.inquiries(id,data) values(p_id::text,p_data||jsonb_build_object('status','new','notes',''));
return true;end $body$;$fn$,s,s||'_private');
execute format('revoke all on function %I.submit_inquiry(uuid,text,jsonb,text) from public',s);
execute format('grant execute on function %I.submit_inquiry(uuid,text,jsonb,text) to anon,authenticated,service_role',s);
end loop;end $outer$;
insert into car_site_preview.admin_members select * from car_site.admin_members;
do $$ declare t text;begin foreach t in array array['categories','body_types','brands','fuels','contacts','settings','parts','faq','process','news','pages','media','translations','vehicles','vehicle_prices'] loop execute format('insert into car_site_preview.%1$I select * from car_site.%1$I',t);end loop;end $$;
notify pgrst,'reload schema';
commit;
