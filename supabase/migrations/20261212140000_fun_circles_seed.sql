-- Fun circles seed (owner, 12 Dec 2026: "create all circles"): 7 new circles, each with its own word ("circle reels" …) and
-- its own 8-character join code. The 8 older job-style circles stay (no delete); they only move down the list.
-- APPLIED to production 12 Dec 2026 (owner "apply migration seed"). Additive and repeatable (skips a code that exists).
insert into public.ic_circles (code, name_en, name_te, sort, join_code)
select v.code, v.name_en, v.name_te, v.sort, public.ic_new_join_code()
from (values
  ('reels',  'Reels',        'రీల్స్',        1),
  ('comedy', 'Comedy',       'కామెడీ',        2),
  ('bhakti', 'Devotional',   'భక్తి',         3),
  ('dance',  'Dance',        'డాన్స్',        4),
  ('photos', 'Photography',  'ఫోటోగ్రఫీ',     5),
  ('food',   'Food',         'ఫుడ్',          6),
  ('travel', 'Travel',       'ప్రయాణం',       7)
) as v(code, name_en, name_te, sort)
where not exists (select 1 from public.ic_circles c where c.code = v.code);
update public.ic_circles set sort = sort + 100
 where code in ('nurses','drivers','office','shop','trades','english','town','fun') and sort < 100;
