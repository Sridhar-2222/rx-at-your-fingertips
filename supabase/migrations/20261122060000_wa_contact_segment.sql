-- WhatsApp front desk (owner, 22 Nov 2026: "onboarding customers ... classifying them into different categories").
-- Additive: who the person said they are on the bot menu, so they get the right app link. Server-only table as before.
alter table public.wa_contacts
  add column if not exists segment text check (segment in ('patient', 'chemist', 'distributor', 'doctor', 'hospital', 'business', 'visitor')),
  add column if not exists segment_at timestamptz;
