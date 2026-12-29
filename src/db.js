import { supabase } from './supabase';

const MESSAGES = {
  already_in_family: '이미 다른 가족에 속해 있어요. 가족 화면에서 먼저 나가야 참여할 수 있어요.',
  invite_invalid: '초대 링크가 만료됐거나 이미 사용됐어요. 새 링크를 받아 주세요.',
  invite_not_allowed: '이미 계정이 연결된 가족이에요.',
};

async function run(query) {
  const { data, error } = await query;
  if (error) {
    throw new Error(MESSAGES[error.message] ?? '저장 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.', { cause: error });
  }
  return data;
}

const COLUMNS = 'id, todo, due, time, supplies, amount, owner, shared, done';
const FIELDS = COLUMNS.split(', ').slice(1);
const toRow = (entry) => Object.fromEntries(FIELDS.map((f) => [f, entry[f]]));

// 가족에 속하지 않은 새 계정이면 null
export async function loadFamily(userId) {
  const members = await run(supabase.from('members').select('id, household_id, user_id, name, color').order('created_at'));
  const me = members.find((m) => m.user_id === userId);
  if (!me) return null;
  const entries = await run(supabase.from('entries').select(COLUMNS).order('due').order('time'));
  return {
    householdId: me.household_id,
    meId: me.id,
    members: members.map((m) => ({ id: m.id, name: m.name, color: m.color, linked: Boolean(m.user_id) })),
    entries: entries.map((e) => ({ ...e, source: null })), // 올린 원본은 저장하지 않는다.
  };
}

export const insertEntries = (householdId, entries) =>
  run(supabase.from('entries').insert(entries.map((e) => ({ id: e.id, household_id: householdId, ...toRow(e) }))));

// 가족이 동시에 고쳐도 서로 덮어쓰지 않도록 바뀐 칸만 보낸다.
export async function updateEntry(before, after) {
  const changed = FIELDS.filter((f) => JSON.stringify(before[f]) !== JSON.stringify(after[f]));
  if (!changed.length) return;
  const row = Object.fromEntries(changed.map((f) => [f, after[f]]));
  const rows = await run(supabase.from('entries').update(row).eq('id', after.id).select('id'));
  if (!rows.length) throw new Error('다른 가족이 이미 지운 할 일이에요.');
}

export const removeEntry = (id) => run(supabase.from('entries').delete().eq('id', id));

export const insertMember = async (householdId, name, color) => {
  const row = await run(
    supabase.from('members').insert({ household_id: householdId, name, color }).select('id, name, color').single()
  );
  return { ...row, linked: false };
};
export const removeMember = (id) => run(supabase.from('members').delete().eq('id', id));

export const createHousehold = (name) => run(supabase.rpc('create_household', { my_name: name }));
export const createInvite = (memberId) => run(supabase.rpc('create_invite', { for_member: memberId }));
export const acceptInvite = (code) => run(supabase.rpc('accept_invite', { invite_code: code }));
export const leaveHousehold = () => run(supabase.rpc('leave_household'));
export const deleteAccount = () => run(supabase.rpc('delete_account'));
