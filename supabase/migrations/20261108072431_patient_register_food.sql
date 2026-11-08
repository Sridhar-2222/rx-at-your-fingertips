-- Patient register: food habit for diet charts (owner request 8 Nov 2026). Optional, like every other field.
alter table public.patient_register
  add column food text check (food is null or food in ('veg', 'egg', 'nonveg'));
alter table public.patient_register drop constraint patient_register_has_detail;
alter table public.patient_register add constraint patient_register_has_detail check (
  name is not null or phone is not null or age is not null or cardinality(conditions) > 0
  or height_cm is not null or weight_kg is not null or note is not null or food is not null);
