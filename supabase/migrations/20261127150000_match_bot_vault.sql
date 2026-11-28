-- Jobs pages through the WhatsApp bot, and the Vault handoff (owner, 27 Nov 2026: "they will get into the bot number
-- first, then they'll finish the job. Both of them are provided a vault… we will market vault next").
-- 1. New bot words JOBS / JOB / VAULT / TEST / PAGES are never shop or page words.
-- 2. A shop word can no longer copy a page word (pages already refuse shop words).
-- 3. The bot (service role) may read the page card and the list of active pages.
-- 4. Signed-in people see the pages they joined (their job papers in Fingertip Vault).
-- 5. The platform owner sees how many people came in through pages.

create or replace function public.bs_reserved_word(p_word text) returns boolean
language sql immutable set search_path = public as $$
  select upper(p_word) = any (array['MENU','HELLO','HEY','STOP','START','SEVA','JOIN','DEMO','HDEMO','HOTEL','SHOP','MYSHOP',
    'SAVE','LINK','ORDER','UNLINK','YES','ENGLISH','TELUGU','HELP','MORE','SUBSCRIBE','UNSUBSCRIBE','NAMASTE','SEARCH',
    'FIND','AMBULANCE','PATIENT','FAMILY','CHEMIST','PHARMACY','DOCTOR','CLINIC','HOSPITAL','BUSINESS','KIRANA','STORE',
    'DISTRIBUTOR','WHOLESALE','FREE','BUSY','CANCEL','BACK','DONE','JOBS','JOB','VAULT','TEST','PAGES']);
$$;

create or replace function public.bs_word_not_page() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from mx_pages where word = new.word) then raise exception 'word_taken'; end if;
  return new;
end $$;
revoke all on function public.bs_word_not_page() from public, anon, authenticated;
drop trigger if exists bs_word_not_page on public.bs_shops;
create trigger bs_word_not_page before insert or update of word on public.bs_shops for each row execute function public.bs_word_not_page();

-- Active pages for the bot's JOBS reply (newest first, up to 9).
create or replace function public.mx_wa_pages()
returns table (word text, name text, name_te text, area text, open_posts bigint)
language sql stable security definer set search_path = public as $$
  select p.word, p.name, p.name_te, p.area,
    (select count(*) from mx_posts x where x.page_id = p.id and x.status = 'open' and x.closes_at > now())
  from mx_pages p where p.active order by p.created_at desc limit 9
$$;
revoke all on function public.mx_wa_pages() from public, anon, authenticated;
grant execute on function public.mx_wa_pages() to service_role;
grant execute on function public.mx_page(text) to service_role;

-- Pages I joined, with my card (for Fingertip Vault → My job papers and the /p home).
create or replace function public.mx_my_cards()
returns table (word text, page_name text, side text, side_label text, status text, code text, name text,
  photo_path text, cert_path text, experience text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.word, p.name, m.side, case when m.side = 'a' then p.a_label else p.b_label end, m.status, m.code, m.name,
    m.photo_path, m.cert_path, m.experience, m.created_at
  from mx_members m join mx_pages p on p.id = m.page_id
  where m.user_id = auth.uid()
  order by m.created_at desc
$$;
revoke all on function public.mx_my_cards() from public, anon;
grant execute on function public.mx_my_cards() to authenticated;

-- Funnel for the platform owner: people who came in through pages (each is also a Fingertip Vault account).
create or replace function public.mx_owner_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_platform_owner(), false) then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'pages', (select count(*) from mx_pages where active),
    'people', (select count(distinct user_id) from mx_members),
    'employers', (select count(*) from mx_members where side = 'a'),
    'candidates', (select count(*) from mx_members where side = 'b'),
    'this_week', (select count(distinct user_id) from mx_members where created_at > now() - interval '7 days'),
    'applications', (select count(*) from mx_applications where status <> 'withdrawn'),
    'hired', (select count(*) from mx_applications where status = 'hired'));
end $$;
revoke all on function public.mx_owner_stats() from public, anon;
grant execute on function public.mx_owner_stats() to authenticated;
