-- 탈퇴하거나 가족에서 나갈 때, 남은 가족 중 아무도 볼 수 없는 할 일까지 지운다.
create or replace function public.leave_household() returns void
language plpgsql security definer set search_path = '' as $$
declare my_house uuid := private.my_household();
begin
  if my_house is null then return; end if;
  perform 1 from public.households where id = my_house for update;
  update public.members set user_id = null where user_id = auth.uid();
  if not exists (select 1 from public.members where household_id = my_house and user_id is not null) then
    delete from public.households where id = my_house;
  else
    delete from public.entries e
    where e.household_id = my_house
      and not exists (
        select 1 from public.members m
        where m.household_id = my_house and m.user_id is not null and m.id = any (e.shared)
      );
  end if;
end $$;

-- 이미 그렇게 남아 있던 할 일도 정리한다.
delete from public.entries e
where not exists (
  select 1 from public.members m
  where m.household_id = e.household_id and m.user_id is not null and m.id = any (e.shared)
);
