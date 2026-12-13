-- Fun circles Feed (owner, 12 Dec 2026: "ఫీడ్ ఉంచు"): one list across ALL circles, newest first, posts live 7 days;
-- plus "today's best" = most reactions in the last 24 hours. Read only: nothing is written, nothing is sent to anyone.
-- Anyone who is a member of at least one circle can read it. Names are nicknames only; phone numbers are never returned.
-- APPLIED to production 12 Dec 2026 (owner "apply migration feed"); not wired to the bot or app yet.

create or replace function public.ic_feed_svc(p_phone text, p_best boolean default false)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.ic_members where phone = p_phone) then
    return jsonb_build_object('ok', false, 'reason', 'no_circle'); end if;
  return jsonb_build_object('ok', true, 'best', p_best, 'posts', coalesce((
    select jsonb_agg(jsonb_build_object(
        'kind', x.kind, 'name', x.name, 'circle', x.circle, 'circle_te', x.circle_te, 'me', x.me,
        'body', x.body, 'media_id', x.media_id, 'link', x.link_url, 'likes', x.likes, 'at', x.created_at)
      order by x.ord)
    from (
      select q.kind, coalesce(p.nickname, 'Member') as name, c.name_en as circle, c.name_te as circle_te,
             (q.phone = p_phone) as me, q.body, q.media_id, q.link_url, q.created_at,
             (select count(*) from public.ic_reactions r where r.post_id = q.id)::integer as likes,
             row_number() over (order by
               case when p_best then (select count(*) from public.ic_reactions r where r.post_id = q.id) end desc nulls last,
               q.created_at desc) as ord
      from public.ic_posts q
      join public.ic_circles c on c.id = q.circle_id
      left join public.ic_people p on p.phone = q.phone
      where not q.hidden
        and q.created_at > now() - case when p_best then interval '24 hours' else interval '7 days' end
        and (c.sort < 100)                       -- fun circles only; the older service circles stay out of the feed
      order by ord
      limit case when p_best then 3 else 20 end) x), '[]'::jsonb));
end $$;

revoke all on function public.ic_feed_svc(text, boolean) from public, anon, authenticated;
grant execute on function public.ic_feed_svc(text, boolean) to service_role;
