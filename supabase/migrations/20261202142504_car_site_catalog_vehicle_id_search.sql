begin;
do $outer$
declare s text; definition text;
begin
foreach s in array array['car_site','car_site_preview'] loop
  select pg_get_functiondef(to_regprocedure(s||'.catalog(text,text,text,text,text,text,integer,integer)')) into definition;
  if position('concat(v.data' in definition)=0 then raise exception 'Unexpected catalog definition'; end if;
  definition := replace(definition, 'concat(v.data', 'concat(v.id,'' '',v.data');
  execute definition;
end loop;
end $outer$;
notify pgrst,'reload schema';
commit;
