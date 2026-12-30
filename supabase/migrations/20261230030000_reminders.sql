-- 마감 알림: 매일 아침 8시대에 오늘과 내일 마감인 할 일을 웹 푸시로 알린다.
-- pg_cron -> https://gajokcal.com/api/notify -> take_reminders -> 각 기기의 푸시 서비스

create extension if not exists pg_cron;

create extension if not exists pg_net;

create table private.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) < 2000),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  sent_on date,
  created_at timestamptz not null default now()
);

create index on private.push_subscriptions (user_id);

alter table private.push_subscriptions enable row level security;

revoke all on private.push_subscriptions from anon, authenticated;

-- 이 기기의 알림을 켠다. 같은 기기에서 다른 계정으로 켜면 그 계정의 것이 된다.
create function public.save_push(endpoint text, p256dh text, auth text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'login_required'; end if;
  -- 서버가 이 주소로 요청을 보내므로 실제 푸시 서비스만 받는다.
  if save_push.endpoint !~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))/'
  then raise exception 'push_unsupported'; end if;
  insert into private.push_subscriptions as s (endpoint, user_id, p256dh, auth)
  values (save_push.endpoint, me, save_push.p256dh, save_push.auth)
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh, auth = excluded.auth, user_id = excluded.user_id,
    sent_on = case when s.user_id = excluded.user_id then s.sent_on end;
  -- 오래된 기기부터 정리해 한 사람이 10대까지 쓴다.
  delete from private.push_subscriptions s where s.user_id = me and s.endpoint <> save_push.endpoint and s.endpoint not in (
    select r.endpoint from private.push_subscriptions r
    where r.user_id = me and r.endpoint <> save_push.endpoint order by r.created_at desc limit 9
  );
end $$;

create function public.remove_push(endpoint text) returns void
language sql security definer set search_path = '' as
$$ delete from private.push_subscriptions s where s.endpoint = remove_push.endpoint and s.user_id = auth.uid() $$;

-- /api/notify만 아는 값인지 확인한다. 여기에는 해시만 있어서 공개돼도 된다.
create function private.check_push_token(token text) returns void
language plpgsql set search_path = '' as $$
begin
  if encode(sha256(convert_to(coalesce(token, ''), 'UTF8')), 'hex')
    <> 'ebc457377ee3c2356a12a5a65b461df8cf6c3e4118022d1c1cf143b54588ee0e'
  then raise exception 'not_allowed'; end if;
end $$;

-- 아직 오늘 알림을 받지 않은 기기를 20대까지 꺼내고, 보낸 것으로 적는다.
create function public.take_reminders(token text, moment timestamptz default now()) returns jsonb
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
    select m.user_id, e.todo, e.due, e.time
    from public.entries e
    join public.members m on m.household_id = e.household_id and m.id = any (e.shared)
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

-- 푸시 서비스가 없어졌다고 답한 기기를 지운다.
create function public.drop_push(token text, endpoints text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_push_token(token);
  delete from private.push_subscriptions s where s.endpoint = any (endpoints);
end $$;

revoke execute on function private.check_push_token(text) from public, anon, authenticated;

revoke execute on function
  public.save_push(text, text, text), public.remove_push(text),
  public.take_reminders(text, timestamptz), public.drop_push(text, text[])
from public, anon, authenticated;

grant execute on function public.save_push(text, text, text), public.remove_push(text) to authenticated;

grant execute on function public.take_reminders(text, timestamptz), public.drop_push(text, text[]) to anon;

-- 23시대(UTC)는 한국의 아침 8시대다. 한 번에 20대씩 나눠 보낸다.
select cron.schedule('reminders', '* 23 * * *', $$
  select net.http_post(url := 'https://gajokcal.com/api/notify', body := '{}'::jsonb, timeout_milliseconds := 30000)
$$);
