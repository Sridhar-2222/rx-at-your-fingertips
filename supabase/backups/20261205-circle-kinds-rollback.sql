-- Rolls back 20261205160000_circle_kinds: no circle is deleted; circles of the four new kinds are moved to 'other' first.
UPDATE public.gr_groups SET topic = 'other' WHERE topic IN ('workplace', 'village', 'community', 'activity');
ALTER TABLE public.gr_groups DROP CONSTRAINT IF EXISTS gr_groups_topic_check;
ALTER TABLE public.gr_groups ADD CONSTRAINT gr_groups_topic_check CHECK (topic IN (
  'jobs', 'skills', 'fun', 'study', 'health', 'town', 'other',
  'pharmacy', 'freshers', 'skilled', 'interview', 'alerts',
  'friends', 'college', 'talent', 'music', 'art', 'games', 'live'));
-- gr_create_circle: re-run the version in 20261202120000_circles_v2.sql to drop the new kinds from its list.
