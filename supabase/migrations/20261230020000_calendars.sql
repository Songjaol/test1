-- 한 사람이 여러 캘린더(나만의, 가족, 커플, 모임)에 속할 수 있게 한다.
-- households 한 줄이 캘린더 하나이고, 지금까지 쓰던 것은 "가족 캘린더"가 된다.

alter table public.households
  add column name text not null default '가족 캘린더' check (char_length(btrim(name)) between 1 and 20),
  add column kind text not null default 'family' check (kind in ('me', 'family', 'couple', 'group'));

alter table public.members drop constraint members_user_id_key;
alter table public.members add constraint members_household_user_key unique (household_id, user_id);
create index on public.members (user_id);

create function private.my_households() returns setof uuid
language sql stable security definer set search_path = '' as
$$ select household_id from public.members where user_id = auth.uid() $$;

create function private.my_member(house uuid) returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.members where user_id = auth.uid() and household_id = house $$;

drop policy "우리 가족 보기" on public.households;
drop policy "가족 구성원 보기" on public.members;
drop policy "계정 없는 가족 추가" on public.members;
drop policy "가족 이름 고치기" on public.members;
drop policy "계정 없는 가족 빼기" on public.members;
drop policy "함께 보는 할 일 보기" on public.entries;
drop policy "할 일 넣기" on public.entries;
drop policy "할 일 고치기" on public.entries;
drop policy "할 일 지우기" on public.entries;

grant update (name) on public.households to authenticated;
create policy "내 캘린더 보기" on public.households for select to authenticated
  using (id in (select private.my_households()));
create policy "내 캘린더 이름 고치기" on public.households for update to authenticated
  using (id in (select private.my_households())) with check (id in (select private.my_households()));

create policy "멤버 보기" on public.members for select to authenticated
  using (household_id in (select private.my_households()));
create policy "계정 없는 멤버 추가" on public.members for insert to authenticated
  with check (household_id in (select private.my_households()) and user_id is null);
create policy "멤버 이름 고치기" on public.members for update to authenticated
  using (household_id in (select private.my_households()))
  with check (household_id in (select private.my_households()));
create policy "계정 없는 멤버 빼기" on public.members for delete to authenticated
  using (household_id in (select private.my_households()) and user_id is null);

create policy "함께 보는 할 일 보기" on public.entries for select to authenticated
  using (household_id in (select private.my_households()) and private.my_member(household_id) = any (shared));
create policy "할 일 넣기" on public.entries for insert to authenticated
  with check (household_id in (select private.my_households()) and private.my_member(household_id) = any (shared) and owner = any (shared));
create policy "할 일 고치기" on public.entries for update to authenticated
  using (household_id in (select private.my_households()) and private.my_member(household_id) = any (shared))
  with check (household_id in (select private.my_households()) and private.my_member(household_id) = any (shared) and owner = any (shared));
create policy "할 일 지우기" on public.entries for delete to authenticated
  using (household_id in (select private.my_households()) and private.my_member(household_id) = any (shared));

create function public.create_household(my_name text, calendar_name text, calendar_kind text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if (select count(*) from private.my_households()) >= 20 then raise exception 'too_many_calendars'; end if;
  insert into public.households (name, kind) values (btrim(calendar_name), calendar_kind) returning id into new_id;
  insert into public.members (household_id, user_id, name, color) values (new_id, auth.uid(), btrim(my_name), '#16161a');
  return new_id;
end $$;

-- 새 화면을 배포하기 전까지 이전 화면에서도 가입할 수 있게 남겨 둔다.
create or replace function public.create_household(my_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.my_households()) then raise exception 'already_in_family'; end if;
  perform public.create_household(my_name, '가족 캘린더', 'family');
end $$;

create or replace function public.create_invite(for_member uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare new_code text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not exists (
    select 1 from public.members m join public.households h on h.id = m.household_id
    where m.id = for_member and m.user_id is null and h.kind <> 'me'
      and m.household_id in (select private.my_households())
  ) then raise exception 'invite_not_allowed'; end if;
  insert into private.invites (code, member_id) values (new_code, for_member)
  on conflict (member_id) do update set code = excluded.code, expires_at = excluded.expires_at;
  return new_code;
end $$;

-- 참여한 캘린더의 id를 돌려준다. 이미 멤버이면 초대를 쓰지 않은 상태로 되돌린다.
drop function public.accept_invite(text);
create function public.accept_invite(invite_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
  house uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if (select count(*) from private.my_households()) >= 20 then raise exception 'too_many_calendars'; end if;
  delete from private.invites where code = invite_code and expires_at > now() returning member_id into target;
  select household_id into house from public.members where id = target and user_id is null;
  if house is null then raise exception 'invite_invalid'; end if;
  if private.my_member(house) is not null then raise exception 'already_member'; end if;
  update public.members set user_id = auth.uid() where id = target and user_id is null;
  if not found then raise exception 'invite_invalid'; end if;
  return house;
end $$;

-- 계정이 있는 멤버가 아무도 남지 않으면 캘린더를 지우고,
-- 남아 있으면 그중 아무도 볼 수 없는 할 일만 지운다.
create function public.leave_household(house uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_member(house) is null then return; end if;
  perform 1 from public.households where id = house for update;
  update public.members set user_id = null where household_id = house and user_id = auth.uid();
  if not exists (select 1 from public.members where household_id = house and user_id is not null) then
    delete from public.households where id = house;
  else
    delete from public.entries e
    where e.household_id = house
      and not exists (
        select 1 from public.members m
        where m.household_id = house and m.user_id is not null and m.id = any (e.shared)
      );
  end if;
end $$;

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare house uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  for house in select household_id from public.members where user_id = auth.uid() order by household_id loop
    perform public.leave_household(house);
  end loop;
  delete from auth.users where id = auth.uid();
end $$;

drop function public.leave_household();
drop function private.my_member();
drop function private.my_household();

-- 이전에 나간 사람 때문에 아무도 볼 수 없게 된 할 일을 정리한다.
delete from public.entries e
where not exists (
  select 1 from public.members m
  where m.household_id = e.household_id and m.user_id is not null and m.id = any (e.shared)
);

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_households(), private.my_member(uuid) to authenticated;
revoke execute on function
  public.create_household(text, text, text), public.accept_invite(text), public.leave_household(uuid)
from public, anon;
grant execute on function
  public.create_household(text, text, text), public.accept_invite(text), public.leave_household(uuid)
to authenticated;
