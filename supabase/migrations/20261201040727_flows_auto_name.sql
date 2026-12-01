-- The full-screen auto page (bot v51b) reads the switch row 'auto_book'; allow that name too.
alter table public.temple_flows drop constraint if exists temple_flows_name_check;
alter table public.temple_flows add constraint temple_flows_name_check check (name ~ '^(temple|bharose|auto)_[a-z_]{2,40}$');
