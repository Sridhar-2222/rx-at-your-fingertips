-- Phone reminders (owner, 19 Nov 2026: "Both caregiver and notifications"; step 7c). Web Push: the patient's own
-- browser push service delivers; no paid messaging. A subscription is created only after the patient taps
-- "Turn on reminders" and allows notifications. Reminder text never names a medicine (lock screens are visible).
-- push_subscriptions: owner-only. push_sent: server-only log (one reminder per user, India day and slot).

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  endpoint text not null unique check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,30}$'),
  lang text not null default 'te' check (lang in ('te','en')),
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  fail_count int not null default 0
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
drop policy if exists psub_own on public.push_subscriptions;
create policy psub_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create or replace function public.push_subscription_freeze() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.user_id := old.user_id; new.endpoint := old.endpoint; new.created_at := old.created_at; end if;
  if (select count(*) from public.push_subscriptions where user_id = new.user_id) >= 5 and tg_op = 'INSERT' then raise exception 'too_many_devices'; end if;
  return new;
end $$;
drop trigger if exists push_subscription_freeze_trg on public.push_subscriptions;
create trigger push_subscription_freeze_trg before insert or update on public.push_subscriptions
  for each row execute function public.push_subscription_freeze();
revoke all on function public.push_subscription_freeze() from public, anon, authenticated;

create table if not exists public.push_sent (
  user_id uuid not null,
  day date not null,
  slot text not null check (slot in ('morning','afternoon','evening','night')),
  sent_at timestamptz not null default now(),
  primary key (user_id, day, slot)
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;
grant all on public.push_sent to service_role;
