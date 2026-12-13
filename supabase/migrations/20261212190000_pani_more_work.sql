-- More work types (owner, 12 Dec 2026: "ఇంకా ఎక్కువ 20-25 లిస్ట్"): then "25 more jobs": bot v122 shows 49 types on six list pages.
-- Only widens the allowed values of pn_workers.work; existing rows stay valid.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.pn_workers'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%work%=%ANY%'
      and pg_get_constraintdef(oid) like '%''build''%'
  loop execute format('alter table public.pn_workers drop constraint %I', c); end loop;
end $$;
alter table public.pn_workers add constraint pn_workers_work_check check (work is null or work in
  ('build','paint','carpenter','electric','plumb','farm','loading','house','cook','shop','any','other',
   'driver','welder','tiles','tailor','watchman','garden','clean','delivery','mechanic','ac','catering','tent','cattle','care',
   'rodbend','pop','glass','borewell','granite','brick','quarry','tractor','jcb','cotton','spray','poultry','fish','beedi',
   'weaver','barber','iron','beauty','mobile','photo','computer','petrol','packing','sales','puncture'));
