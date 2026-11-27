-- Match pages: resume, firm card, applicant codes and private files (owner, 27 Nov 2026).
-- Candidate (side b): photo, experience, qualification, languages, "my words", optional experience certificate.
-- Employer (side a): the same card fields used as a firm card (photo = logo). Every member gets a short code
-- (e.g. HJO-4821) that employers use as the applicant's reference.
-- Owner: "Employer can see candidate details" / "Keep everything and anything and we will change before use":
-- employers see the full card; two page switches (on by default) decide whether the phone and the certificate are
-- shown as soon as someone applies. With a switch off, the phone opens when the candidate taps "Share my number",
-- and the certificate after shortlist. Files live in the private bucket mx-files at <page>/<member>/<name>.

alter table public.mx_members
  add column if not exists code          text,
  add column if not exists photo_path    text,
  add column if not exists cert_path     text,
  add column if not exists words         text check (words is null or char_length(words) <= 1000),
  add column if not exists experience    text check (experience is null or char_length(experience) <= 200),
  add column if not exists qualification text check (qualification is null or char_length(qualification) <= 120),
  add column if not exists languages     text check (languages is null or char_length(languages) <= 80);
alter table public.mx_members drop constraint if exists mx_members_code_shape;
alter table public.mx_members add constraint mx_members_code_shape check (code is null or code ~ '^[A-Z0-9]{1,3}-[0-9]{4}$');
create unique index if not exists mx_members_page_code_idx on public.mx_members(page_id, code);

alter table public.mx_pages
  add column if not exists show_phone boolean not null default true,
  add column if not exists show_cert  boolean not null default true;

alter table public.mx_applications add column if not exists phone_shared boolean not null default false;

-- ---- codes ------------------------------------------------------------------------------------------------------
create or replace function public.mx_member_code() returns trigger
language plpgsql security definer set search_path = public as $$
declare pre text; c text; n int := 0;
begin
  if new.code is not null then return new; end if;
  select left(word, 3) into pre from mx_pages where id = new.page_id;
  loop
    c := pre || '-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from mx_members where page_id = new.page_id and code = c);
    n := n + 1;
    if n > 50 then raise exception 'no_code'; end if;
  end loop;
  new.code := c;
  return new;
end $$;
revoke all on function public.mx_member_code() from public, anon, authenticated;
drop trigger if exists mx_member_code on public.mx_members;
create trigger mx_member_code before insert on public.mx_members for each row execute function public.mx_member_code();
-- existing members get a code too
update public.mx_members m set code = left(p.word, 3) || '-' || lpad((floor(random() * 10000))::int::text, 4, '0')
  from public.mx_pages p where p.id = m.page_id and m.code is null;

-- ---- my card extras (photo, certificate, words, experience…) -----------------------------------------------------
create or replace function public.mx_update_card(p_page uuid, p_fields jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare m mx_members; f jsonb := coalesce(p_fields, '{}'::jsonb); pre text;
begin
  m := public.mx_me(p_page);
  if m.id is null then raise exception 'not_member'; end if;
  pre := p_page::text || '/' || m.id::text || '/';
  if f ? 'photo_path' and nullif(f->>'photo_path', '') is not null and left(f->>'photo_path', length(pre)) <> pre then raise exception 'bad_path'; end if;
  if f ? 'cert_path' and nullif(f->>'cert_path', '') is not null and left(f->>'cert_path', length(pre)) <> pre then raise exception 'bad_path'; end if;
  update mx_members set
    photo_path    = case when f ? 'photo_path' then nullif(f->>'photo_path', '') else photo_path end,
    cert_path     = case when f ? 'cert_path' then nullif(f->>'cert_path', '') else cert_path end,
    words         = case when f ? 'words' then nullif(btrim(f->>'words'), '') else words end,
    experience    = case when f ? 'experience' then nullif(btrim(f->>'experience'), '') else experience end,
    qualification = case when f ? 'qualification' then nullif(btrim(f->>'qualification'), '') else qualification end,
    languages     = case when f ? 'languages' then nullif(btrim(f->>'languages'), '') else languages end
  where id = m.id;
end $$;

-- Candidate shares (or stops sharing) their phone with one employer.
create or replace function public.mx_share_phone(p_app uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update mx_applications a set phone_shared = coalesce(p_on, true), updated_at = now()
  where a.id = p_app and exists (select 1 from mx_members m where m.id = a.member_id and m.user_id = auth.uid());
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- ---- page card and settings now carry the two switches ---------------------------------------------------------
create or replace function public.mx_page(p_word text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'word', p.word, 'name', p.name, 'name_te', p.name_te, 'frame', p.frame,
    'a_label', p.a_label, 'a_label_te', p.a_label_te, 'b_label', p.b_label, 'b_label_te', p.b_label_te,
    'categories', p.categories, 'area', p.area, 'fee_side', p.fee_side, 'fee_note', p.fee_note, 'upi_id', p.upi_id,
    'approve_a', p.approve_a, 'approve_b', p.approve_b, 'show_phone', p.show_phone, 'show_cert', p.show_cert,
    'open_posts', (select count(*) from mx_posts x where x.page_id = p.id and x.status = 'open' and x.closes_at > now()),
    'members_b', (select count(*) from mx_members m where m.page_id = p.id and m.side = 'b' and m.status = 'approved'))
  from mx_pages p where p.word = upper(btrim(coalesce(p_word, ''))) and p.active
$$;

create or replace function public.mx_page_settings(p_page uuid, p_settings jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare s jsonb := coalesce(p_settings, '{}'::jsonb);
begin
  if not public.mx_is_staff(p_page) then raise exception 'not_allowed'; end if;
  update mx_pages set
    name       = coalesce(nullif(btrim(s->>'name'), ''), name),
    name_te    = case when s ? 'name_te' then nullif(btrim(s->>'name_te'), '') else name_te end,
    a_label    = coalesce(nullif(btrim(s->>'a_label'), ''), a_label),
    a_label_te = case when s ? 'a_label_te' then nullif(btrim(s->>'a_label_te'), '') else a_label_te end,
    b_label    = coalesce(nullif(btrim(s->>'b_label'), ''), b_label),
    b_label_te = case when s ? 'b_label_te' then nullif(btrim(s->>'b_label_te'), '') else b_label_te end,
    categories = case when s ? 'categories' then array(select btrim(x) from jsonb_array_elements_text(s->'categories') x where btrim(x) <> '') else categories end,
    area       = case when s ? 'area' then nullif(btrim(s->>'area'), '') else area end,
    approve_a  = coalesce((s->>'approve_a')::boolean, approve_a),
    approve_b  = coalesce((s->>'approve_b')::boolean, approve_b),
    show_phone = coalesce((s->>'show_phone')::boolean, show_phone),
    show_cert  = coalesce((s->>'show_cert')::boolean, show_cert),
    fee_side   = case when s ? 'fee_side' then nullif(s->>'fee_side', '') else fee_side end,
    fee_note   = case when s ? 'fee_note' then nullif(btrim(s->>'fee_note'), '') else fee_note end,
    upi_id     = case when s ? 'upi_id' then nullif(btrim(s->>'upi_id'), '') else upi_id end,
    active     = coalesce((s->>'active')::boolean, active)
  where id = p_page;
end $$;

-- ---- applicants: full card; phone and certificate follow the page switches -------------------------------------
drop function if exists public.mx_applicants(uuid);
create function public.mx_applicants(p_post uuid)
returns table (id uuid, status text, note text, code text, name text, about text, category text, area text,
  photo_path text, words text, experience text, qualification text, languages text, cert_path text,
  phone text, phone_shared boolean, free_today boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.status, a.note, m.code, m.name, m.about, m.category, m.area,
    m.photo_path, m.words, m.experience, m.qualification, m.languages,
    case when pg.show_cert or a.status in ('shortlisted', 'hired') then m.cert_path end,
    case when pg.show_phone or a.phone_shared then m.phone end,
    a.phone_shared, coalesce(m.free_until > now(), false), a.created_at
  from mx_applications a join mx_members m on m.id = a.member_id
  join mx_posts x on x.id = a.post_id
  join mx_pages pg on pg.id = x.page_id
  join mx_members owner on owner.id = x.member_id and owner.user_id = auth.uid()
  where a.post_id = p_post and a.status <> 'withdrawn'
  order by (a.status = 'hired') desc, (a.status = 'shortlisted') desc, a.created_at
$$;

-- Candidates employers may browse: card with photo, no phone, no certificate.
drop function if exists public.mx_people(uuid, text, text);
create function public.mx_people(p_page uuid, p_q text, p_category text)
returns table (id uuid, code text, name text, about text, category text, area text, photo_path text,
  experience text, qualification text, languages text, words text, free_today boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.code, m.name, m.about, m.category, m.area, m.photo_path, m.experience, m.qualification, m.languages,
    m.words, coalesce(m.free_until > now(), false)
  from mx_members m
  where m.page_id = p_page and m.side = 'b' and m.status = 'approved'
    and (public.mx_is_staff(p_page) or exists (select 1 from mx_members me where me.page_id = p_page and me.user_id = auth.uid() and me.side = 'a' and me.status = 'approved'))
    and (p_category is null or p_category = '' or m.category = p_category)
    and public.mx_words_match(concat_ws(' ', m.name, m.code, m.about, m.category, m.area, m.experience, m.qualification, m.languages, m.words), p_q)
  order by coalesce(m.free_until > now(), false) desc, m.created_at desc limit 100
$$;

-- Applications list for the candidate: the employer's firm card (logo, about); phone once shortlisted/hired.
create or replace function public.mx_my(p_page uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'me', (select to_jsonb(m) - 'user_id' - 'page_id' || jsonb_build_object('free_today', coalesce(m.free_until > now(), false))
           from mx_members m where m.page_id = p_page and m.user_id = auth.uid()),
    'staff', public.mx_is_staff(p_page),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'details', x.details, 'category', x.category,
        'area', x.area, 'pay', x.pay, 'status', x.status, 'created_at', x.created_at,
        'applicants', (select count(*) from mx_applications a where a.post_id = x.id and a.status <> 'withdrawn')) order by x.created_at desc)
      from mx_posts x join mx_members m on m.id = x.member_id where x.page_id = p_page and m.user_id = auth.uid()), '[]'::jsonb),
    'applications', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'title', x.title, 'pay', x.pay, 'area', x.area,
        'by_name', o.name, 'by_about', o.about, 'by_photo', o.photo_path, 'phone_shared', a.phone_shared,
        'phone', case when a.status in ('shortlisted', 'hired') then o.phone end, 'created_at', a.created_at) order by a.created_at desc)
      from mx_applications a join mx_members m on m.id = a.member_id and m.user_id = auth.uid()
      join mx_posts x on x.id = a.post_id and x.page_id = p_page join mx_members o on o.id = x.member_id), '[]'::jsonb))
$$;


-- Operator screen shows each member's code and photo too.
create or replace function public.mx_admin(p_page uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.mx_is_staff(p_page) then raise exception 'not_allowed'; end if;
  return jsonb_build_object(
    'counts', jsonb_build_object(
      'waiting', (select count(*) from mx_members where page_id = p_page and status = 'waiting'),
      'a', (select count(*) from mx_members where page_id = p_page and side = 'a' and status = 'approved'),
      'b', (select count(*) from mx_members where page_id = p_page and side = 'b' and status = 'approved'),
      'open_posts', (select count(*) from mx_posts where page_id = p_page and status = 'open' and closes_at > now()),
      'applications', (select count(*) from mx_applications a join mx_posts x on x.id = a.post_id where x.page_id = p_page and a.status <> 'withdrawn'),
      'hired', (select count(*) from mx_applications a join mx_posts x on x.id = a.post_id where x.page_id = p_page and a.status = 'hired')),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'code', m.code, 'side', m.side, 'name', m.name, 'about', m.about, 'category', m.category,
        'area', m.area, 'phone', m.phone, 'photo_path', m.photo_path, 'cert_path', m.cert_path, 'experience', m.experience,
        'status', m.status, 'paid_until', m.paid_until, 'created_at', m.created_at)
        order by (m.status = 'waiting') desc, m.created_at desc)
      from (select * from mx_members where page_id = p_page order by (status = 'waiting') desc, created_at desc limit 500) m), '[]'::jsonb),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('role', s.role, 'email', u.email)) from mx_staff s join auth.users u on u.id = s.user_id where s.page_id = p_page), '[]'::jsonb));
end $$;

-- ---- private files ----------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mx-files', 'mx-files', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

-- Write: only into your own member folder. Read: yourself, page staff, and approved employers (side a) on that page.
create or replace function public.mx_file_ok(p_name text, p_write boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mx_members m
    where m.page_id::text = split_part(p_name, '/', 1) and m.id::text = split_part(p_name, '/', 2)
      and (m.user_id = auth.uid()
           or (not p_write and (public.mx_is_staff(m.page_id)
               or exists (select 1 from public.mx_members e where e.page_id = m.page_id and e.user_id = auth.uid() and e.side = 'a' and e.status = 'approved')))));
$$;
revoke all on function public.mx_file_ok(text, boolean) from public, anon;
grant execute on function public.mx_file_ok(text, boolean) to authenticated;

drop policy if exists mx_files_upload on storage.objects;
drop policy if exists mx_files_read on storage.objects;
drop policy if exists mx_files_delete on storage.objects;
create policy mx_files_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'mx-files' and public.mx_file_ok(name, true));
create policy mx_files_read on storage.objects for select to authenticated
  using (bucket_id = 'mx-files' and public.mx_file_ok(name, false));
create policy mx_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'mx-files' and public.mx_file_ok(name, true));

-- ---- grants -----------------------------------------------------------------------------------------------------
revoke all on function public.mx_update_card(uuid, jsonb), public.mx_share_phone(uuid, boolean),
  public.mx_applicants(uuid), public.mx_people(uuid, text, text) from public, anon;
grant execute on function public.mx_update_card(uuid, jsonb), public.mx_share_phone(uuid, boolean),
  public.mx_applicants(uuid), public.mx_people(uuid, text, text) to authenticated;
