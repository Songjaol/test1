// 로컬 Supabase에서 캘린더 사이의 접근 권한을 확인한다.
// 실행: npx supabase start 후  SB_URL=... SB_KEY=... SB_SECRET=... node --env-file=.dev.vars supabase/tests/rls.mjs
// .dev.vars의 VAPID_PRIVATE_KEY로 마감 알림도 확인한다.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import console from 'node:console';
import process from 'node:process';
import { createClient } from '@supabase/supabase-js';
import { reminderToken } from '../../functions/api/notify.js';

const { SB_URL, SB_KEY, SB_SECRET, VAPID_PRIVATE_KEY } = process.env;
assert.ok(VAPID_PRIVATE_KEY, 'VAPID_PRIVATE_KEY가 필요합니다.');
assert.match(SB_URL, /127\.0\.0\.1|localhost/, '로컬에서만 실행하세요.');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(SB_URL, SB_SECRET, options);

async function person(label) {
  const email = `${label}-${randomUUID()}@example.com`;
  const password = randomUUID();
  assert.ifError((await admin.auth.admin.createUser({ email, password, email_confirm: true })).error);
  const client = createClient(SB_URL, SB_KEY, options);
  assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
  return client;
}
const ok = async (query) => {
  const { data, error } = await query;
  assert.ifError(error);
  return data;
};
const denied = async (query, label) => assert.ok((await query).error, `${label}: 막혀야 한다`);
const entry = (household_id, owner, shared) => ({ id: randomUUID(), household_id, todo: '시험', due: '2027-01-08', owner, shared });

const [mom, dad, stranger] = await Promise.all([person('mom'), person('dad'), person('stranger')]);
const guest = createClient(SB_URL, SB_KEY, options);
await Promise.all([ok(mom.rpc('create_household', { my_name: '엄마' })), ok(stranger.rpc('create_household', { my_name: '남' }))]);
const [me] = await ok(mom.from('members').select());
const home = me.household_id;
const seat = await ok(mom.from('members').insert({ household_id: home, name: '아빠', color: '#2f5bea' }).select().single());

// 로그인하지 않은 사람
for (const table of ['households', 'members', 'entries']) await denied(guest.from(table).select(), `비로그인 ${table}`);
await denied(guest.rpc('use_extraction'), '비로그인 추출');

// 다른 가족
const secret = entry(home, me.id, [me.id]);
const together = entry(home, me.id, [me.id, seat.id]);
await ok(mom.from('entries').insert([secret, together]));
assert.equal((await ok(stranger.from('entries').select())).length, 0);
assert.equal((await ok(stranger.from('members').select())).length, 1);
await denied(stranger.from('entries').insert(entry(home, me.id, [me.id])), '남의 가족에 할 일 넣기');
await denied(stranger.from('members').insert({ household_id: home, name: '침입', color: '#000000' }), '남의 가족에 구성원 넣기');
await denied(stranger.rpc('create_invite', { for_member: seat.id }), '남의 가족 초대 만들기');
assert.equal((await ok(stranger.from('entries').update({ done: true }).eq('id', together.id).select())).length, 0);
assert.equal((await ok(stranger.from('entries').delete().eq('id', together.id).select())).length, 0);
await denied(mom.from('members').insert({ household_id: home, name: '위장', color: '#000000', user_id: randomUUID() }), '계정 사칭');
await denied(mom.from('members').update({ household_id: randomUUID() }).eq('id', me.id), '가족 옮기기');

// 초대는 한 번만 쓸 수 있고, 새로 만들면 이전 것은 무효다
const old = await ok(mom.rpc('create_invite', { for_member: seat.id }));
const code = await ok(mom.rpc('create_invite', { for_member: seat.id }));
await denied(dad.rpc('accept_invite', { invite_code: old }), '이전 초대');
await denied(mom.rpc('accept_invite', { invite_code: code }), '이미 멤버인 사람'); // 초대는 그대로 남아야 한다
assert.equal(await ok(dad.rpc('accept_invite', { invite_code: code })), home);
const late = await person('late');
await denied(late.rpc('accept_invite', { invite_code: code }), '쓴 초대');
await denied(late.schema('private').from('invites').select(), '초대 목록 조회');

// 가족이라도 함께 보기로 한 할 일만 보인다
assert.deepEqual((await ok(dad.from('entries').select())).map((e) => e.id), [together.id]);
await ok(dad.from('entries').update({ done: true }).eq('id', together.id));
assert.equal((await ok(mom.from('entries').select().eq('id', together.id).single())).done, true);

// 캘린더를 여러 개 써도 서로 섞이지 않는다
const make = (who, kind) => ok(who.rpc('create_household', { my_name: '나', calendar_name: `${kind} 캘린더`, calendar_kind: kind }));
const seatIn = (who, house) => ok(who.from('members').insert({ household_id: house, name: '상대', color: '#2f5bea' }).select().single());
const [solo, couple] = [await make(mom, 'me'), await make(mom, 'couple')];
const meIn = async (house) => (await ok(mom.from('members').select().eq('household_id', house).eq('user_id', me.user_id).single())).id;
const soloEntry = entry(solo, await meIn(solo), [await meIn(solo)]);
await ok(mom.from('entries').insert(soloEntry));
assert.equal((await ok(mom.from('households').select())).length, 3);
assert.deepEqual((await ok(dad.from('households').select())).map((h) => h.id), [home]);
assert.equal((await ok(dad.from('entries').select().eq('id', soloEntry.id))).length, 0);
assert.equal((await ok(dad.from('members').select().eq('household_id', solo))).length, 0);
await denied(dad.from('entries').insert(entry(solo, seat.id, [seat.id])), '다른 캘린더에 할 일 넣기');
await denied(mom.from('entries').insert(entry(couple, me.id, [me.id, await meIn(couple)])), '다른 캘린더의 멤버를 담당으로 넣기');
await denied(mom.from('entries').insert(entry(couple, await meIn(couple), [me.id])), '다른 캘린더의 내 자리로 공유하기');
await denied(mom.from('entries').update({ household_id: couple }).eq('id', together.id), '할 일을 다른 캘린더로 옮기기');
const soloSeat = await seatIn(mom, solo);
await denied(mom.rpc('create_invite', { for_member: soloSeat.id }), '나만의 캘린더에 초대');
await denied(make(mom, 'none').then((d) => ({ data: d }), (error) => ({ error })), '없는 종류');
await ok(mom.from('households').update({ name: '우리 둘' }).eq('id', couple));
assert.equal((await ok(stranger.from('households').update({ name: '침입' }).eq('id', couple).select())).length, 0);
await denied(mom.from('households').update({ kind: 'me' }).eq('id', couple), '캘린더 종류 바꾸기');
// 두 캘린더에 함께 있는 사람이 한쪽에서 나가도 다른 쪽은 남는다
const coupleSeat = await seatIn(mom, couple);
await ok(dad.rpc('accept_invite', { invite_code: await ok(mom.rpc('create_invite', { for_member: coupleSeat.id })) }));
assert.equal((await ok(dad.from('households').select())).length, 2);
await ok(stranger.rpc('leave_household', { house: couple }));
await ok(dad.rpc('leave_household', { house: couple }));
assert.deepEqual((await ok(dad.from('households').select())).map((h) => h.id), [home]);
assert.equal((await ok(mom.from('households').select())).length, 3);
// 한 사람이 만들 수 있는 수
const many = await person('many');
for (let i = 0; i < 20; i += 1) await make(many, 'group');
await denied(make(many, 'group').then((d) => ({ data: d }), (error) => ({ error })), '21번째 캘린더');

// 마감 알림: 볼 수 있는 할 일만, 아침 8시대에, 하루 한 번
const push = (id, host = 'fcm.googleapis.com') => ({ endpoint: `https://${host}/${id}`, p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) });
const [run, token] = [randomUUID(), await reminderToken(VAPID_PRIVATE_KEY)];
const [momPhone, dadPhone] = [push(`${run}/mom`), push(`${run}/dad`)];
await ok(mom.rpc('save_push', momPhone));
await ok(dad.rpc('save_push', dadPhone));
await denied(guest.rpc('save_push', push('guest')), '비로그인 알림 등록');
for (const host of ['evil.example', 'fcm.googleapis.com.evil.example', 'evil.example/push.apple.com', 'user@evil.example']) {
  await denied(mom.rpc('save_push', push('x', host)), `다른 서버 주소 ${host}`);
}
await ok(mom.rpc('save_push', push(`${run}/apple`, 'web.push.apple.com')));
await ok(mom.rpc('remove_push', { endpoint: push(`${run}/apple`, 'web.push.apple.com').endpoint }));
await ok(dad.rpc('remove_push', { endpoint: momPhone.endpoint })); // 남의 기기는 지워지지 않는다
await denied(mom.schema('private').from('push_subscriptions').select(), '알림 기기 목록 조회');
await denied(guest.rpc('take_reminders', { token: 'x' }), '토큰 없이 알림 대상 조회');
await denied(guest.rpc('drop_push', { token: 'x', endpoints: [momPhone.endpoint] }), '토큰 없이 기기 지우기');
await denied(mom.rpc('take_reminders', { token }), '로그인한 사용자의 알림 대상 조회');
await ok(mom.from('entries').update({ done: false }).eq('id', together.id)); // 마감 2027-01-08
const take = async (moment) => (await ok(guest.rpc('take_reminders', { token, moment }))).filter((r) => r.endpoint.includes(run));
assert.deepEqual(await take('2027-01-07T09:00:00+09:00'), []); // 8시대가 아니다
assert.deepEqual(await take('2027-01-06T08:00:00+09:00'), []); // 아직 이틀 남았다
const morning = await Promise.all(Array.from({ length: 4 }, () => take('2027-01-07T08:10:00+09:00')));
const byPhone = Object.fromEntries(morning.flat().map((r) => [r.endpoint, r]));
assert.equal(morning.flat().length, 2); // 동시에 불러도 한 번씩만
assert.deepEqual([byPhone[dadPhone.endpoint].today, byPhone[dadPhone.endpoint].tomorrow], [0, 1]); // 엄마만 보는 일은 빠진다
assert.deepEqual([byPhone[momPhone.endpoint].today, byPhone[momPhone.endpoint].tomorrow], [0, 3]); // 모든 캘린더를 합친다
assert.deepEqual(byPhone[momPhone.endpoint].todos, ['[me 캘린더] 시험', '[가족 캘린더] 시험', '[가족 캘린더] 시험']);
assert.deepEqual(byPhone[dadPhone.endpoint].todos, ['시험']); // 캘린더가 하나면 이름을 붙이지 않는다
await ok(mom.rpc('save_push', momPhone)); // 화면을 다시 열어도 또 보내지 않는다
assert.deepEqual(await take('2027-01-07T08:11:00+09:00'), []);
await ok(dad.from('entries').update({ done: true }).eq('id', together.id));
await ok(guest.rpc('drop_push', { token, endpoints: [momPhone.endpoint] }));
assert.deepEqual(await take('2027-01-08T08:00:00+09:00'), []); // 끝낸 일과 없어진 기기

// 하루 한도: 동시에 불러도 20번을 넘지 않는다
const left = await Promise.all(Array.from({ length: 25 }, () => ok(late.rpc('use_extraction'))));
assert.equal(left.filter((n) => n >= 0).length, 20);

// 탈퇴하면 남은 가족이 볼 수 없는 할 일은 지워지고, 함께 보던 할 일은 남는다
const kid = await ok(mom.from('members').insert({ household_id: home, name: '첫째', color: '#0b7a5b' }).select().single());
const kidOnly = entry(home, kid.id, [me.id, kid.id]);
await ok(mom.from('entries').insert(kidOnly));
const heir = await person('heir');

// 탈퇴: 마지막 사람이 나가면 가족 데이터가 사라진다
await ok(mom.rpc('delete_account'));
const gone = await ok(admin.auth.admin.listUsers({ perPage: 1000 }));
assert.equal(gone.users.some((u) => u.id === me.user_id), false);
assert.equal((await ok(dad.from('members').select())).length, 3);
await ok(heir.rpc('accept_invite', { invite_code: await ok(dad.rpc('create_invite', { for_member: me.id })) }));
assert.deepEqual((await ok(heir.from('entries').select())).map((e) => e.id), [together.id]);
await ok(heir.rpc('delete_account'));
await ok(dad.rpc('leave_household', { house: home }));
assert.equal((await ok(dad.from('households').select())).length, 0);
await ok(late.rpc('create_household', { my_name: '새' }));
assert.equal((await ok(late.from('entries').select())).length, 0);
console.log('권한 시험을 모두 통과했습니다.');
process.exit(0);
