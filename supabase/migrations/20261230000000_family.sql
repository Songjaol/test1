-- 가족 알림장 데이터베이스
-- 원칙: 계정 하나는 가족 하나에 속하고, 할 일은 "함께 볼 가족"에 든 사람만 볼 수 있다.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- 계정이 없는 가족(어린이 등)은 user_id가 비어 있다.
create table public.members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  user_id uuid unique references auth.users on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 12),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.members (household_id);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  todo text not null check (char_length(btrim(todo)) between 1 and 200),
  due date not null,
  time text not null default '' check (time ~ '^(([01][0-9]|2[0-3]):[0-5][0-9])?$'),
  supplies jsonb not null default '[]' check (jsonb_typeof(supplies) = 'array' and pg_column_size(supplies) < 8000),
  amount bigint check (amount between 0 and 999999999999),
  owner uuid not null,
  shared uuid[] not null check (cardinality(shared) between 1 and 50),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (owner, household_id) references public.members (id, household_id) deferrable initially deferred
);
create index on public.entries (household_id, due);
create index on public.entries (owner);

create table private.invites (
  code text primary key,
  member_id uuid not null unique references public.members on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days'
);

create table private.extraction_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  count int not null default 1,
  primary key (user_id, day)
);

-- 정책에서 members를 다시 조회하면 무한 반복되므로 권한을 가진 함수로 조회한다.
create function private.my_member() returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.members where user_id = auth.uid() $$;

create function private.my_household() returns uuid
language sql stable security definer set search_path = '' as
$$ select household_id from public.members where user_id = auth.uid() $$;

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.entries enable row level security;
alter table private.invites enable row level security;
alter table private.extraction_usage enable row level security;

revoke all on public.households, public.members, public.entries from anon, authenticated;
revoke all on private.invites, private.extraction_usage from anon, authenticated;
grant select on public.households, public.members to authenticated;
grant insert (household_id, name, color), update (name, color), delete on public.members to authenticated;
grant select, delete on public.entries to authenticated;
grant insert (id, household_id, todo, due, time, supplies, amount, owner, shared, done) on public.entries to authenticated;
grant update (todo, due, time, supplies, amount, owner, shared, done) on public.entries to authenticated;

create policy "우리 가족 보기" on public.households for select to authenticated
  using (id = (select private.my_household()));

create policy "가족 구성원 보기" on public.members for select to authenticated
  using (household_id = (select private.my_household()));
create policy "계정 없는 가족 추가" on public.members for insert to authenticated
  with check (household_id = (select private.my_household()) and user_id is null);
create policy "가족 이름 고치기" on public.members for update to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));
create policy "계정 없는 가족 빼기" on public.members for delete to authenticated
  using (household_id = (select private.my_household()) and user_id is null);

create policy "함께 보는 할 일 보기" on public.entries for select to authenticated
  using (household_id = (select private.my_household()) and (select private.my_member()) = any (shared));
create policy "할 일 넣기" on public.entries for insert to authenticated
  with check (household_id = (select private.my_household()) and (select private.my_member()) = any (shared) and owner = any (shared));
create policy "할 일 고치기" on public.entries for update to authenticated
  using (household_id = (select private.my_household()) and (select private.my_member()) = any (shared))
  with check (household_id = (select private.my_household()) and (select private.my_member()) = any (shared) and owner = any (shared));
create policy "할 일 지우기" on public.entries for delete to authenticated
  using (household_id = (select private.my_household()) and (select private.my_member()) = any (shared));

create function public.create_household(my_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if private.my_member() is not null then raise exception 'already_in_family'; end if;
  insert into public.households default values returning id into new_id;
  insert into public.members (household_id, user_id, name, color) values (new_id, auth.uid(), btrim(my_name), '#16161a');
end $$;

-- 계정 없는 가족 한 명의 자리에 연결하는 일회용 초대. 새로 만들면 이전 초대는 무효가 된다.
create function public.create_invite(for_member uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare new_code text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not exists (
    select 1 from public.members
    where id = for_member and user_id is null and household_id = private.my_household()
  ) then raise exception 'invite_not_allowed'; end if;
  insert into private.invites (code, member_id) values (new_code, for_member)
  on conflict (member_id) do update set code = excluded.code, expires_at = excluded.expires_at;
  return new_code;
end $$;

create function public.accept_invite(invite_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if private.my_member() is not null then raise exception 'already_in_family'; end if;
  delete from private.invites where code = invite_code and expires_at > now() returning member_id into target;
  if target is null then raise exception 'invite_invalid'; end if;
  update public.members set user_id = auth.uid() where id = target and user_id is null;
  if not found then raise exception 'invite_invalid'; end if;
end $$;

-- 계정이 연결된 사람이 아무도 남지 않으면 가족의 데이터를 모두 지운다.
create function public.leave_household() returns void
language plpgsql security definer set search_path = '' as $$
declare my_house uuid := private.my_household();
begin
  if my_house is null then return; end if;
  perform 1 from public.households where id = my_house for update;
  update public.members set user_id = null where user_id = auth.uid();
  if not exists (select 1 from public.members where household_id = my_house and user_id is not null) then
    delete from public.households where id = my_house;
  end if;
end $$;

create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  perform public.leave_household();
  delete from auth.users where id = auth.uid();
end $$;

-- 자동 추출 1회를 쓰고 오늘 남은 횟수를 돌려준다. 한도를 넘으면 -1.
create function public.use_extraction() returns int
language plpgsql security definer set search_path = '' as $$
declare
  per_user constant int := 20;
  everyone constant int := 200; -- 비용이 예상보다 커지지 않게 하는 사이트 전체 한도
  today constant date := (now() at time zone 'Asia/Seoul')::date;
  used int;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  delete from private.extraction_usage where day < today - 7;
  if (select coalesce(sum(count), 0) from private.extraction_usage where day = today) >= everyone then return -1; end if;
  insert into private.extraction_usage as u (user_id, day) values (auth.uid(), today)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < per_user
  returning count into used;
  return coalesce(per_user - used, -1);
end $$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_member(), private.my_household() to authenticated;
revoke execute on function
  public.create_household(text), public.create_invite(uuid), public.accept_invite(text),
  public.leave_household(), public.delete_account(), public.use_extraction()
from public, anon;
grant execute on function
  public.create_household(text), public.create_invite(uuid), public.accept_invite(text),
  public.leave_household(), public.delete_account(), public.use_extraction()
to authenticated;
