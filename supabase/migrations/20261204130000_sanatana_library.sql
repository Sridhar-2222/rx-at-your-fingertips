-- Sanatana AI knowledge library, Stage 0A (owner approval 4 Dec 2026: "Approved — Stage 0 and Stage 0A").
-- ADDITIVE ONLY: seven new tables, no functions, no change to any existing object. Text and references only; heavy files
-- (scans, audio, video) stay in Google Drive and are pointed at by drive_file_id.
-- NOT APPLIED: the coordinator applies it after a dry run in a rolled-back transaction (docs/HANDOVER.md standing consent).
-- No client access at all: RLS on, anon/authenticated revoked, service_role only. Nothing here is shown to the public yet;
-- a read function that returns ONLY status = 'released' rows comes in a later migration.
-- Rollback: drop table if exists public.sanatana_ai_calls, public.sanatana_lib_jobs, public.sanatana_lib_links,
--           public.sanatana_lib_passages, public.sanatana_lib_sources, public.sanatana_lib_works, public.sanatana_lib_categories;

create table if not exists public.sanatana_lib_categories (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,30}$'),
  te text not null,
  en text not null,
  sort int not null default 100,
  -- personal: answers in this category are general knowledge only; a personal reading or remedy goes to a pujari or scholar.
  personal boolean not null default false
);

create table if not exists public.sanatana_lib_works (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references public.sanatana_lib_categories(id),
  title text not null check (char_length(title) between 2 and 200),
  title_te text check (char_length(title_te) between 2 and 200),
  language text not null default 'sa' check (language in ('sa', 'te', 'hi', 'ta', 'kn', 'en', 'other')),
  tradition text check (char_length(tradition) <= 80),   -- e.g. Smarta, Sri Vaishnava, Shaiva, Shakta, common
  region text check (char_length(region) <= 80),         -- e.g. Telugu states, Tamil Nadu, all India
  author text check (char_length(author) <= 120),
  created_at timestamptz not null default now(),
  unique (category_id, title)
);

create table if not exists public.sanatana_lib_sources (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.sanatana_lib_works(id) on delete cascade,
  kind text not null check (kind in ('original', 'translation', 'commentary', 'explanation', 'reference')),
  publisher text check (char_length(publisher) <= 200),
  edition_year int check (edition_year between 1000 and 2100),
  url text check (char_length(url) <= 500),
  drive_file_id text check (char_length(drive_file_id) <= 120),
  -- A source may be stored only when its licence is known. 'unknown' is not a value: find out first.
  licence text not null check (licence in ('public_domain', 'open_licence', 'written_permission')),
  licence_note text not null check (char_length(licence_note) between 5 and 500),
  fetched_at timestamptz not null default now()
);
create index if not exists sanatana_lib_sources_work_idx on public.sanatana_lib_sources (work_id);

create table if not exists public.sanatana_lib_passages (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.sanatana_lib_works(id) on delete cascade,
  source_id uuid not null references public.sanatana_lib_sources(id) on delete cascade,
  ref text not null check (char_length(ref) between 1 and 60),      -- e.g. "2.47" = chapter 2, verse 47
  seq int not null,                                                  -- reading order inside the work
  original text check (char_length(original) <= 8000),
  original_te text check (char_length(original_te) <= 8000),  -- the same original in Telugu letters (script change only)
  translit text check (char_length(translit) <= 8000),
  meaning_te text check (char_length(meaning_te) <= 8000),
  meaning_en text check (char_length(meaning_en) <= 8000),
  variation_note text check (char_length(variation_note) <= 2000),  -- regional or tradition differences
  meaning_by text not null default 'source' check (meaning_by in ('source', 'ai_draft')),
  status text not null default 'collected'
    check (status in ('collected', 'cross_referenced', 'awaiting_scholar', 'scholar_verified', 'released')),
  verified_by text check (char_length(verified_by) between 2 and 120),
  verified_at timestamptz,
  released_at timestamptz,
  content_sha text not null check (content_sha ~ '^[0-9a-f]{64}$'),  -- stops the same text being stored twice
  created_at timestamptz not null default now(),
  check (original is not null or meaning_te is not null or meaning_en is not null),
  -- Nothing reaches "scholar_verified" or "released" without a named person and a time.
  check (status not in ('scholar_verified', 'released') or (verified_by is not null and verified_at is not null)),
  check (status <> 'released' or released_at is not null),
  unique (source_id, ref),
  unique (work_id, content_sha)
);
create index if not exists sanatana_lib_passages_work_idx on public.sanatana_lib_passages (work_id, seq);
create index if not exists sanatana_lib_passages_status_idx on public.sanatana_lib_passages (status);
create index if not exists sanatana_lib_passages_search_idx on public.sanatana_lib_passages using gin (
  to_tsvector('simple', coalesce(original, '') || ' ' || coalesce(original_te, '') || ' ' || coalesce(translit, '') || ' ' || coalesce(meaning_te, '') || ' ' || coalesce(meaning_en, '')));

create table if not exists public.sanatana_lib_links (
  from_passage uuid not null references public.sanatana_lib_passages(id) on delete cascade,
  to_passage uuid not null references public.sanatana_lib_passages(id) on delete cascade,
  kind text not null check (kind in ('parallel', 'cites', 'commentary_on', 'variant', 'same_topic')),
  made_by text not null default 'ai' check (made_by in ('ai', 'person')),
  primary key (from_passage, to_passage, kind),
  check (from_passage <> to_passage)
);

-- Resumable collection: one row per work being collected. A run reads its row, does a small batch, saves the cursor.
create table if not exists public.sanatana_lib_jobs (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.sanatana_lib_works(id) on delete cascade,
  step text not null check (step in ('collect', 'classify', 'cross_reference', 'draft_meaning')),
  state text not null default 'queued' check (state in ('queued', 'running', 'paused_limit', 'done', 'failed')),
  cursor jsonb not null default '{}'::jsonb,
  calls_allowed int not null default 200 check (calls_allowed between 0 and 100000),
  calls_used int not null default 0 check (calls_used >= 0),
  last_error text check (char_length(last_error) <= 500),
  updated_at timestamptz not null default now(),
  unique (work_id, step)
);

-- Stage 0: one row per AI call (model, status, time, tokens, the provider's error text). Never the prompt or the reply.
create table if not exists public.sanatana_ai_calls (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  purpose text not null check (char_length(purpose) between 2 and 40),
  model text not null check (char_length(model) between 2 and 80),
  http_status int not null,
  ms int not null check (ms >= 0),
  tokens_in int check (tokens_in >= 0),
  tokens_out int check (tokens_out >= 0),
  error text check (char_length(error) <= 300)
);
create index if not exists sanatana_ai_calls_at_idx on public.sanatana_ai_calls (at desc);

do $$
declare t text;
begin
  foreach t in array array['sanatana_lib_categories', 'sanatana_lib_works', 'sanatana_lib_sources', 'sanatana_lib_passages',
                           'sanatana_lib_links', 'sanatana_lib_jobs', 'sanatana_ai_calls'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke all on sequence public.sanatana_ai_calls_id_seq from anon, authenticated;
grant usage, select on sequence public.sanatana_ai_calls_id_seq to service_role;

insert into public.sanatana_lib_categories (id, te, en, sort, personal) values
  ('veda', 'వేదాలు', 'Vedas', 10, false),
  ('upanishad', 'ఉపనిషత్తులు', 'Upanishads', 20, false),
  ('itihasa', 'ఇతిహాసాలు', 'Itihasas (Ramayana, Mahabharata, Bhagavad Gita)', 30, false),
  ('purana', 'పురాణాలు', 'Puranas', 40, false),
  ('dharma_shastra', 'ధర్మ శాస్త్రాలు', 'Dharma Shastras', 50, false),
  ('grihya_sutra', 'గృహ్య సూత్రాలు', 'Grihya Sutras', 60, false),
  ('agama', 'ఆగమాలు', 'Agamas', 70, false),
  ('kratu', 'కృతువులు', 'Kratus (yajnas and rites)', 80, false),
  ('achara', 'ఆచారాలు', 'Customs', 90, false),
  ('festival', 'పండుగలు', 'Festivals', 100, false),
  ('muhurta', 'ముహూర్తాలు', 'Muhurtas', 110, true),
  ('vastu', 'వాస్తు శాస్త్రం', 'Vastu Shastra', 120, true),
  ('way_of_life', 'జీవన విధానం', 'Way of life', 130, false),
  ('samskara', 'జనన, వివాహ, అంత్యక్రియలు', 'Samskaras: birth, marriage, last rites', 140, false),
  ('prayer', 'ప్రార్థనలు', 'Prayers', 150, false),
  ('mantra', 'మంత్రాలు', 'Mantras', 160, false),
  -- Added by Claude, 4 Dec 2026 (owner: "Add more")
  ('stotra', 'స్తోత్రాలు, సహస్రనామాలు', 'Stotras and Sahasranamas', 170, false),
  ('darshana', 'దర్శనాలు', 'Darshanas (Yoga Sutras, Brahma Sutras and the other schools)', 180, false),
  ('vedanga', 'వేదాంగాలు', 'Vedangas', 190, false),
  ('sthala_purana', 'స్థల పురాణాలు', 'Temple histories (Sthala Puranas)', 200, false),
  ('vrata', 'వ్రతాలు, నోములు', 'Vratas and nomulu', 210, false),
  ('panchanga', 'పంచాంగ పరిచయం', 'Panchanga basics (tithi, nakshatra, masa)', 220, false),
  ('telugu_bhakti', 'తెలుగు భక్తి సాహిత్యం', 'Telugu devotional literature (Pothana, Annamayya, Tyagaraja, Ramadasu)', 230, false),
  ('shataka', 'శతకాలు, నీతి', 'Shatakas and niti texts (Vemana, Sumati, Bhartrihari)', 240, false),
  ('sampradaya', 'సంప్రదాయాలు', 'Traditions (Smarta, Vaishnava, Shaiva, Shakta)', 250, false),
  ('acharya', 'ఆచార్యులు, గురువులు', 'Acharyas and saints', 260, false),
  ('deity', 'దేవతలు', 'Deities and their forms', 270, false),
  ('tirtha', 'తీర్థయాత్రలు', 'Pilgrimage practice', 280, false),
  ('dana', 'దానం, సేవ', 'Dana and seva', 290, false),
  ('yoga', 'యోగ, ధ్యానం', 'Yoga and meditation texts', 300, false),
  ('children', 'పిల్లల కథలు', 'Stories for children (Panchatantra, Hitopadesha)', 310, false),
  ('glossary', 'పదకోశం', 'Glossary of terms', 320, false)
on conflict (id) do nothing;
