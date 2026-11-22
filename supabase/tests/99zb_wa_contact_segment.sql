-- WhatsApp front desk segment (20261122060000). Synthetic numbers only.
insert into public.wa_contacts(wa_number) values ('919000000901');
select t.ok('a known segment saves', not t.fails($$update public.wa_contacts set segment = 'chemist', segment_at = now() where wa_number = '919000000901'$$));
select t.ok('an unknown segment is refused', t.fails($$update public.wa_contacts set segment = 'pharma-sales' where wa_number = '919000000901'$$));
select t.ok('segment may stay empty', not t.fails($$update public.wa_contacts set segment = null where wa_number = '919000000901'$$));
select t.ok('signed-in users still cannot read WhatsApp contacts', not has_table_privilege('authenticated', 'public.wa_contacts', 'SELECT'));
