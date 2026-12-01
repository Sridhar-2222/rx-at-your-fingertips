-- Full-screen WhatsApp pages for jobs and activities (owner, 1 Dec 2026: "full screen for jobs and activities … full
-- size of WhatsApp screen, whole screen"). The bot reads name → flow id from public.temple_flows (v48); this lets the
-- same switch table hold the Bharose AI pages too. Rows start switched OFF: Meta refuses to publish any flow until the
-- phone number's display name is approved ("Blocked by Integrity", 139000 / 4233020). After approval: publish each
-- flow (whatsapp/flows/README.md) and `update temple_flows set enabled = true where name like 'bharose_%';`.
-- Server-only table, unchanged rules: RLS on, no policies, no client grants.
alter table public.temple_flows drop constraint if exists temple_flows_name_check;
alter table public.temple_flows add constraint temple_flows_name_check check (name ~ '^(temple|bharose)_[a-z_]{2,40}$');

insert into public.temple_flows (name, flow_id, enabled, note) values
  ('bharose_job_profile', '2139632049991155', false, 'job seeker card: name, job, education, experience, town, pay'),
  ('bharose_job_post',    '1715438009924033', false, 'post a job: role, place, pay, details'),
  ('bharose_kids_play',   '1291094836560562', false, 'kids riddle / counting puzzle with tap answers'),
  ('bharose_circle_post', '1860553054949175', false, 'post to my circle: words + optional video link'),
  ('bharose_class_ask',   '1752493739791406', false, 'ask to join a class: name + share number'),
  ('bharose_teach_card',  '2133945481328121', false, 'teacher card: name, kind, subjects, town, children promise, share')
on conflict (name) do update set flow_id = excluded.flow_id, note = excluded.note, updated_at = now();
