begin;
do $outer$ declare s text; p text; definition text; begin
foreach s in array array['car_site','car_site_preview'] loop
 p := s||'_private';
 execute format($sql$create view %1$I.vehicle_summaries with (security_invoker=true) as
 select id, category_id, enabled, sort_order, created_at, updated_at,
 (data - 'images' - 'translations') || jsonb_build_object('images',case when jsonb_typeof(data->'images')='array' and jsonb_array_length(data->'images')>0 then jsonb_build_array(data->'images'->0) else '[]'::jsonb end) as data
 from %1$I.vehicles$sql$,s);
 execute format('grant select on %I.vehicle_summaries to anon,authenticated',s);
 -- Catalog sorting still uses private prices; the public projection only contains a cover.
 select pg_get_functiondef(to_regprocedure(s||'.catalog(text,text,text,text,text,text,integer,integer)')) into definition;
 definition := replace(definition,'page as(select id,data,category_id,enabled,sort_order from filtered',
 'page as(select id,(data - ''images'' - ''translations'') || jsonb_build_object(''images'',case when jsonb_typeof(data->''images'')=''array'' and jsonb_array_length(data->''images'')>0 then jsonb_build_array(data->''images''->0) else ''[]''::jsonb end) as data,category_id,enabled,sort_order from filtered');
 execute definition;
 execute format('create table %I.google_sessions(session_id uuid primary key references auth.sessions(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now())',p);
 execute format('revoke all on %I.google_sessions from public,anon,authenticated',p);
 execute format($sql$create or replace function %1$I.is_admin() returns boolean language sql stable security definer set search_path='' as $body$
 select auth.uid() is not null
 and exists(select 1 from %2$I.admin_members where user_id=auth.uid() and active)
 and exists(select 1 from %1$I.google_sessions where session_id=nullif(auth.jwt()->>'session_id','')::uuid and user_id=auth.uid());
 $body$$sql$,p,s);
 -- Called only after the application verifies the Google provider access token.
 execute format($sql$create function %1$I.authorize_google_session(p_secret text) returns boolean language plpgsql security definer set search_path='' as $body$
 declare sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
 begin
 if not exists(select 1 from %2$I.inquiry_secret where hash=encode(sha256(convert_to(p_secret,'UTF8')),'hex')) then raise exception 'Unauthorized gateway'; end if;
 if sid is null or not exists(select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]')) a where a->>'method'='oauth') then raise exception 'Google OAuth required'; end if;
 if not exists(select 1 from %1$I.admin_members where user_id=auth.uid() and active) then return false; end if;
 if not exists(select 1 from auth.identities where user_id=auth.uid() and provider='google') then return false; end if;
 insert into %2$I.google_sessions(session_id,user_id) values(sid,auth.uid()) on conflict(session_id) do nothing;
 return true;
 end $body$$sql$,s,p);
 execute format('revoke all on function %I.authorize_google_session(text) from public,anon',s);
 execute format('grant execute on function %I.authorize_google_session(text) to authenticated',s);
 execute format($sql$create function %1$I.admin_session_allowed() returns boolean language sql stable security invoker set search_path='' as $body$ select %2$I.is_admin(); $body$$sql$,s,p);
 execute format('revoke all on function %I.admin_session_allowed() from public,anon',s);
 execute format('grant execute on function %I.admin_session_allowed() to authenticated',s);
 execute format('update %I.contacts set data=data-''qrCode'' where id=''wechat-10''',s);
end loop;
end $outer$;
notify pgrst,'reload schema';
commit;
