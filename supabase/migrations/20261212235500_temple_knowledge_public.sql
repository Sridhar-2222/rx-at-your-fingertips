-- Temple Knowledge DB: show everything now (owner, 12 Dec 2026, 23:53 IST: "ఏ సమీకరణ ఏ పర్మిషన్ అవసరం లేదు, అన్నీ పబ్లిష్
-- చేసేసాయి, అన్నీ లైవ్ చేసేసాయి" = no review or permission needed, publish all, make all live). Replaces the 7 Dec rule that
-- a row stays hidden until checked. Rows stay verification 'unverified'; the screen marks them "సమీక్షలో" until a central editor
-- checks one against a source ("✓ సరిచూశారు"). Editors can still hide a row (temple_kb_edit 'hide').
-- Rollback: update the three tables set visibility = 'hidden' where verification = 'unverified'; then re-add
--   check (visibility = 'hidden' or verification = 'verified') to each.
do $$
declare r record;
begin
  for r in select conrelid::regclass::text tbl, conname from pg_constraint
    where conrelid in ('public.temple_kb_places'::regclass, 'public.temple_kb_groups'::regclass, 'public.temple_kb_topics'::regclass)
      and contype = 'c' and pg_get_constraintdef(oid) like '%visibility = ''hidden''%verification = ''verified''%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;
update public.temple_kb_places set visibility = 'public', updated_at = now() where visibility = 'hidden';
update public.temple_kb_groups set visibility = 'public', updated_at = now() where visibility = 'hidden';
update public.temple_kb_topics set visibility = 'public', updated_at = now() where visibility = 'hidden';
