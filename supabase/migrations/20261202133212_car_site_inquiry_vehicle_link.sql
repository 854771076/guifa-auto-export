begin;
do $outer$
declare s text; definition text; branch text;
begin
foreach s in array array['car_site','car_site_preview'] loop
  execute format('alter table %1$I.inquiries add column vehicle_id text references %1$I.vehicles(id) on delete set null',s);
  execute format('create index on %I.inquiries(vehicle_id)',s);
  execute format($sql$
    create function %2$I.link_inquiry_vehicle() returns trigger
    language plpgsql security invoker set search_path='' as $body$
    declare vehicle record; car_id text;
    begin
      car_id := nullif(btrim(new.data->>'carId'),'');
      new.vehicle_id := car_id;
      if car_id is null then
        new.data := new.data - 'vehicleSnapshot';
        return new;
      end if;
      select id,data into vehicle from %1$I.vehicles where id=car_id;
      if not found then
        if tg_op='UPDATE' and old.vehicle_id is null and old.data->>'carId'=car_id then
          new.vehicle_id := null;
          return new; -- Retain historical text after a vehicle has been removed.
        end if;
        raise exception 'Vehicle unavailable';
      end if;
      if tg_op='INSERT' or old.data->>'carId' is distinct from car_id or new.data->'vehicleSnapshot' is null then
        new.data := new.data || jsonb_build_object(
          'vehicle', concat_ws(' ',vehicle.data->>'brand',vehicle.data->>'model',vehicle.data->>'year'),
          'vehicleSnapshot', jsonb_build_object('id',vehicle.id,'title',concat_ws(' ',vehicle.data->>'brand',vehicle.data->>'model',vehicle.data->>'year'),'image',coalesce(vehicle.data->'images'->0->>'url',''),'year',vehicle.data->>'year'));
      else
        -- A follow-up edit cannot rewrite the customer's vehicle snapshot.
        new.data := new.data || jsonb_build_object('vehicleSnapshot',old.data->'vehicleSnapshot','vehicle',old.data->>'vehicle');
      end if;
      return new;
    end $body$;
  $sql$,s,s||'_private');
  execute format('revoke all on function %I.link_inquiry_vehicle() from public,anon,authenticated',s||'_private');
  execute format('create trigger link_inquiry_vehicle before insert or update of data on %1$I.inquiries for each row execute function %2$I.link_inquiry_vehicle()',s,s||'_private');
  execute format('update %I.inquiries set data=data',s);

  select pg_get_functiondef(to_regprocedure(s||'.admin_list(text,text,text,integer,integer)')) into definition;
  if position('projection := case' in definition)=0 then raise exception 'Unexpected admin_list definition'; end if;
  branch := format($branch$
    if p_resource='inquiries' then
      with filtered as (
        select * from %I.inquiries
        where (p_search='' or id ilike '%%'||left(p_search,100)||'%%' or data::text ilike '%%'||left(p_search,100)||'%%')
          and (p_enabled='all' or coalesce(data->>'status','new')=p_enabled)
      ), page as (
        select * from filtered order by created_at desc,id limit greatest(1,least(p_limit,100)) offset greatest(0,p_offset)
      )
      select jsonb_build_object('data',coalesce((select jsonb_agg(to_jsonb(page)) from page),'[]'::jsonb),'total',(select count(*) from filtered)) into result;
      return result;
    end if;
    projection := case
  $branch$,s);
  execute replace(definition,'projection := case',branch);

  -- Keep the existing gateway secret, rate limits and idempotency contract.
  execute format($sql$
    create or replace function %1$I.submit_inquiry(p_id uuid,p_ip text,p_data jsonb,p_secret text)
    returns boolean language plpgsql security definer set search_path='' as $body$
    begin
      if not exists(select 1 from %2$I.inquiry_secret where hash=encode(sha256(convert_to(p_secret,'UTF8')),'hex')) then raise exception 'Unauthorized gateway'; end if;
      if length(btrim(coalesce(p_data->>'message','')))<10 or length(p_data->>'message')>5000 or coalesce(p_data->>'email','') not like '%%@%%.%%' or length(p_data::text)>16000 then raise exception 'Invalid inquiry'; end if;
      perform pg_advisory_xact_lock(hashtext(p_ip));
      if exists(select 1 from %1$I.inquiries where id=p_id::text) then return true; end if;
      if nullif(p_data->>'carId','') is not null and not exists(select 1 from %1$I.vehicles where id=p_data->>'carId' and enabled) then raise exception 'Vehicle unavailable'; end if;
      if (select count(*) from %2$I.inquiry_rate where ip=p_ip and created_at>now()-interval '1 hour')>=5 then return false; end if;
      insert into %2$I.inquiry_rate(id,ip) values(p_id,p_ip);
      insert into %1$I.inquiries(id,data) values(p_id::text,p_data||jsonb_build_object('status','new','notes',''));
      return true;
    end $body$;
  $sql$,s,s||'_private');
end loop;
end $outer$;
notify pgrst,'reload schema';
commit;
