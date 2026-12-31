import { supabase } from './supabase';
import { t } from './i18n';

const MESSAGES = {
  already_member: t('이미 참여하고 있는 캘린더예요.'),
  too_many_calendars: t('캘린더는 20개까지 쓸 수 있어요.'),
  invite_invalid: t('초대 링크가 만료됐거나 이미 사용됐어요. 새 링크를 받아 주세요.'),
  push_unsupported: t('이 브라우저의 알림은 아직 지원하지 않아요.'),
  invite_not_allowed: t('이 사람에게는 초대 링크를 만들 수 없어요.'),
};

async function run(query) {
  const { data, error } = await query;
  if (error) {
    throw new Error(MESSAGES[error.message] ?? t('저장 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'), { cause: error });
  }
  return data;
}

const COLUMNS = 'id, todo, due, time, supplies, amount, owner, shared, done';
const FIELDS = COLUMNS.split(', ').slice(1);
const toRow = (entry) => Object.fromEntries(FIELDS.map((f) => [f, entry[f]]));

// 내가 속한 캘린더를 만든 순서로 돌려준다. 새 계정이면 빈 배열이다.
export async function loadCalendars(userId) {
  const [households, members, entries] = await Promise.all([
    run(supabase.from('households').select('id, name, kind').order('created_at')),
    run(supabase.from('members').select('id, household_id, user_id, name, color').order('created_at')),
    // 한 번에 받을 수 있는 줄 수를 넘으면 오래된 할 일부터 빠지도록 거꾸로 받는다. 화면에서 다시 정렬한다.
    run(supabase.from('entries').select(`${COLUMNS}, household_id`).order('due', { ascending: false })),
  ]);
  return households.flatMap((h) => {
    const people = members.filter((m) => m.household_id === h.id);
    const me = people.find((m) => m.user_id === userId);
    // 세 요청 사이에 나간 캘린더는 건너뛴다.
    return !me ? [] : [{
      ...h,
      meId: me.id,
      members: people.map((m) => ({ id: m.id, name: m.name, color: m.color, linked: Boolean(m.user_id) })),
      // 올린 원본은 저장하지 않는다.
      entries: entries.filter((e) => e.household_id === h.id).map(({ household_id: _, ...e }) => ({ ...e, source: null })),
    }];
  });
}

export const insertEntries = (householdId, entries) =>
  run(supabase.from('entries').insert(entries.map((e) => ({ id: e.id, household_id: householdId, ...toRow(e) }))));

// 여러 사람이 동시에 고쳐도 서로 덮어쓰지 않도록 바뀐 칸만 보낸다.
export async function updateEntry(before, after) {
  const changed = FIELDS.filter((f) => JSON.stringify(before[f]) !== JSON.stringify(after[f]));
  if (!changed.length) return;
  const row = Object.fromEntries(changed.map((f) => [f, after[f]]));
  const rows = await run(supabase.from('entries').update(row).eq('id', after.id).select('id'));
  if (!rows.length) throw new Error(t('다른 멤버가 이미 지운 할 일이에요.'));
}

export const removeEntry = (id) => run(supabase.from('entries').delete().eq('id', id));

export const insertMember = async (householdId, name, color) => {
  const row = await run(
    supabase.from('members').insert({ household_id: householdId, name, color }).select('id, name, color').single()
  );
  return { ...row, linked: false };
};
export const removeMember = (id) => run(supabase.from('members').delete().eq('id', id));

export const createHousehold = (myName, name, kind) =>
  run(supabase.rpc('create_household', { my_name: myName, calendar_name: name, calendar_kind: kind }));
export const renameHousehold = (id, name) => run(supabase.from('households').update({ name }).eq('id', id));
export const createInvite = (memberId) => run(supabase.rpc('create_invite', { for_member: memberId }));
export const acceptInvite = (code) => run(supabase.rpc('accept_invite', { invite_code: code }));
export const leaveHousehold = (id) => run(supabase.rpc('leave_household', { house: id }));
export const savePush = (endpoint, p256dh, auth) => run(supabase.rpc('save_push', { endpoint, p256dh, auth }));
export const removePush = (endpoint) => run(supabase.rpc('remove_push', { endpoint }));
export const deleteAccount = () => run(supabase.rpc('delete_account'));
