-- 캘린더를 여러 개 쓰는 사람의 마감 알림에는 할 일 앞에 캘린더 이름을 붙인다. 메시지는 그대로 하나다.
create or replace function public.take_reminders(token text, moment timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today constant date := (moment at time zone 'Asia/Seoul')::date;
  result jsonb;
begin
  perform private.check_push_token(token);
  if extract(hour from moment at time zone 'Asia/Seoul') <> 8 then return '[]'; end if;
  with waiting as (
    select * from private.push_subscriptions where sent_on is distinct from today
  ), tasks as (
    select m.user_id, e.due, e.time,
      case when (select count(*) from public.members c where c.user_id = m.user_id) > 1
        then '[' || btrim(h.name) || '] ' || e.todo else e.todo end as todo
    from public.entries e
    join public.members m on m.household_id = e.household_id and m.id = any (e.shared)
    join public.households h on h.id = e.household_id
    where not e.done and e.due between today and today + 1
      and m.user_id in (select w.user_id from waiting w)
  ), taken as (
    update private.push_subscriptions s set sent_on = today
    where s.endpoint in (
      select p.endpoint from private.push_subscriptions p
      where p.sent_on is distinct from today and p.user_id in (select t.user_id from tasks t)
      order by p.created_at limit 20 for update skip locked
    )
    returning s.endpoint, s.p256dh, s.auth, s.user_id
  )
  select jsonb_agg(jsonb_build_object(
    'endpoint', k.endpoint, 'p256dh', k.p256dh, 'auth', k.auth,
    'today', (select count(*) from tasks t where t.user_id = k.user_id and t.due = today),
    'tomorrow', (select count(*) from tasks t where t.user_id = k.user_id and t.due > today),
    'todos', (select jsonb_agg(x.todo order by x.due, x.time, x.todo) from (
      select t.todo, t.due, t.time from tasks t where t.user_id = k.user_id order by t.due, t.time, t.todo limit 3
    ) x)
  )) into result from taken k;
  return coalesce(result, '[]');
end $$;
