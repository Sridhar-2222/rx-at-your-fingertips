-- Jobs inside the WhatsApp bot (owner, 28 Nov 2026: "instead of click link, I want everything to be operated within
-- bot page" → "Go to build it"). Employers post a job in chat (POST JOB), job seekers see a numbered list (JOBS) and
-- APPLY with their HEALTH JOBS profile (hj_wa_profiles). The employer sees the applicant's details in chat; phone and
-- proof go to the employer only after the employer shortlists AND the seeker replies yes. Jobs only, never medicines.
-- Server-only: RLS on, no policies, no grants; the bot uses the service role.

create sequence if not exists public.hj_wa_job_seq;

create table if not exists public.hj_wa_jobs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('JB-' || nextval('public.hj_wa_job_seq')::text),
  employer_number text not null check (employer_number ~ '^[0-9]{8,15}$'),
  title text not null check (char_length(title) between 2 and 60),
  place text not null check (char_length(place) between 2 and 40),
  pay text not null default '' check (char_length(pay) <= 30),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  closes_at timestamptz not null default now() + interval '30 days'
);
create index if not exists hj_wa_jobs_open_idx on public.hj_wa_jobs (status, created_at desc);
create index if not exists hj_wa_jobs_employer_idx on public.hj_wa_jobs (employer_number);

create table if not exists public.hj_wa_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.hj_wa_jobs(id) on delete cascade,
  seeker_number text not null check (seeker_number ~ '^[0-9]{8,15}$'),
  status text not null default 'applied' check (status in ('applied', 'shortlisted', 'shared', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, seeker_number)
);
create index if not exists hj_wa_applications_seeker_idx on public.hj_wa_applications (seeker_number);

alter table public.hj_wa_jobs enable row level security;
alter table public.hj_wa_applications enable row level security;
revoke all on public.hj_wa_jobs from anon, authenticated;
revoke all on public.hj_wa_applications from anon, authenticated;
revoke all on sequence public.hj_wa_job_seq from anon, authenticated;

-- One more chat step kind for the bot (browse, post, review, share).
alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check check (action = any (array[
  'order', 'pick_shop', 'save_media', 'item_category', 'seva', 'shop', 'vault_hold', 'vault_pick', 'find', 'hj_resume', 'hj_jobs'
]));
