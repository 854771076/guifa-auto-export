begin;
create schema car_site_preview;
create schema car_site_preview_private;
revoke all on schema car_site_preview_private from public;
grant usage on schema car_site_preview to anon,authenticated,service_role;
create table car_site_preview.admin_members(user_id uuid primary key references auth.users(id) on delete cascade,active boolean not null default true,created_at timestamptz default now());
alter table car_site_preview.admin_members enable row level security;
grant select on car_site_preview.admin_members to authenticated;
grant all on car_site_preview.admin_members to service_role;
create policy own_membership on car_site_preview.admin_members for select to authenticated using(user_id=(select auth.uid()));
create function car_site_preview_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select auth.uid() is not null and exists(select 1 from car_site_preview.admin_members where user_id=auth.uid() and active); $$;
grant usage on schema car_site_preview_private to authenticated;
grant execute on function car_site_preview_private.is_admin() to authenticated;
do $$ declare t text; begin foreach t in array array['categories','body_types','brands','fuels','contacts','settings','parts','inquiries','faq','process','news','pages','media','translations','vehicles'] loop
execute format('create table car_site_preview.%I(id text primary key default gen_random_uuid()::text,data jsonb not null default ''{}'',enabled boolean not null default true,sort_order integer not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now())',t);
execute format('alter table car_site_preview.%I enable row level security',t);
execute format('grant all on car_site_preview.%I to service_role',t);
execute format('grant select,insert,update,delete on car_site_preview.%I to authenticated',t);
execute format('create policy admin_all on car_site_preview.%I for all to authenticated using((select car_site_preview_private.is_admin())) with check((select car_site_preview_private.is_admin()))',t);
if t not in ('inquiries','media') then
execute format('grant select on car_site_preview.%I to anon',t);
execute format('create policy published on car_site_preview.%I for select to anon,authenticated using(enabled)',t);
end if;
end loop; end $$;
alter table car_site_preview.vehicles add column category_id text not null references car_site_preview.categories(id) on update cascade on delete restrict;
create index vehicles_category on car_site_preview.vehicles(category_id);
create index vehicles_search on car_site_preview.vehicles using gin(to_tsvector('simple',data::text));
create table car_site_preview.vehicle_prices(vehicle_id text primary key references car_site_preview.vehicles(id) on delete cascade,amount numeric check(amount>=0));
alter table car_site_preview.vehicle_prices enable row level security;
grant all on car_site_preview.vehicle_prices to service_role;
grant select,insert,update,delete on car_site_preview.vehicle_prices to authenticated;
create policy admin_prices on car_site_preview.vehicle_prices for all to authenticated using((select car_site_preview_private.is_admin())) with check((select car_site_preview_private.is_admin()));
create table car_site_preview_private.inquiry_rate(id uuid primary key,ip text not null,created_at timestamptz default now());
create index inquiry_rate_ip_time on car_site_preview_private.inquiry_rate(ip,created_at);
create function car_site_preview.submit_inquiry(p_id uuid,p_ip text,p_data jsonb) returns boolean language plpgsql security definer set search_path='' as $$ begin
perform pg_advisory_xact_lock(hashtext(p_ip));
if exists(select 1 from car_site_preview.inquiries where id=p_id::text) then return true; end if;
if (select count(*) from car_site_preview_private.inquiry_rate where ip=p_ip and created_at>now()-interval '1 hour')>=5 then return false; end if;
insert into car_site_preview_private.inquiry_rate(id,ip) values(p_id,p_ip);
insert into car_site_preview.inquiries(id,data) values(p_id::text,p_data||jsonb_build_object('status','new','notes',''));
return true;end $$;
revoke all on function car_site_preview.submit_inquiry(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function car_site_preview.submit_inquiry(uuid,text,jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('car-site-preview-media','car-site-preview-media',true,12582912,array['image/jpeg','image/png','image/webp','image/avif','image/gif','image/svg+xml']);
create policy car_preview_media_read on storage.objects for select to anon,authenticated using(bucket_id='car-site-preview-media');
create policy car_preview_media_admin on storage.objects for all to authenticated using(bucket_id='car-site-preview-media' and (select car_site_preview_private.is_admin())) with check(bucket_id='car-site-preview-media' and (select car_site_preview_private.is_admin()));
-- Preserve exposed schemas owned by other applications in the shared project.
do $exposure$ declare exposed text; begin
 select split_part(setting,'=',2) into exposed
 from pg_db_role_setting cross join lateral unnest(setconfig) as setting
 where setrole='authenticator'::regrole and setting like 'pgrst.db_schemas=%' limit 1;
 exposed := coalesce(exposed,'public,storage,graphql_public');
 if not 'car_site_preview' = any(regexp_split_to_array(exposed,'\s*,\s*')) then
 execute format('alter role authenticator set pgrst.db_schemas=%L', exposed || ',car_site_preview');
 end if;
end $exposure$;
notify pgrst,'reload config';
notify pgrst,'reload schema';
commit;
