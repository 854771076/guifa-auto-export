begin;
do $outer$ declare s text;begin foreach s in array array['car_site','car_site_preview'] loop
execute format('drop policy published on %I.vehicles',s);
execute format('create policy published on %1$I.vehicles for select to anon,authenticated using(enabled and exists(select 1 from %1$I.categories c where c.id=category_id and c.enabled))',s);
execute format('create unique index one_default_per_channel on %I.contacts((data->>''kind'')) where enabled and data->>''isDefault''=''true''',s);
end loop;end $outer$;
notify pgrst,'reload schema';
commit;
