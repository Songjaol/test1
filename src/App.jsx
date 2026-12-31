import { useCallback, useEffect, useState } from 'react';
import './App.css';
import { rememberCalendar } from './calendars';
import AuthScreen from './components/AuthScreen';
import Onboarding from './components/Onboarding';
import WithdrawScreen from './components/WithdrawScreen';
import Workspace from './components/Workspace';
import * as db from './db';
import { t } from './i18n';
import { clearInvite, inviteLink, isMyInvite, readInvite, rememberMyInvite } from './invite';
import { disablePush } from './push';
import { makeDemoCalendars } from './sampleData';
import { readLoginError } from './social';
import { supabase } from './supabase';

const loginError = readLoginError(); // Supabase가 주소를 정리하기 전에 읽는다.
const firstInvite = readInvite();

// 이미 열려 있는 탭에 초대 링크를 붙여넣으면 주소의 # 뒤만 바뀌어 새로 열리지 않는다.
window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#invite=')) window.location.reload();
});

function Demo({ onLogin, message }) {
  const [calendars] = useState(makeDemoCalendars);
  return <Workspace calendars={calendars} onLogin={onLogin} message={message} />;
}

const store = {
  insert: db.insertEntries,
  update: db.updateEntry,
  remove: db.removeEntry,
  addMember: db.insertMember,
  removeMember: db.removeMember,
  rename: db.renameHousehold,
};

// 함께 쓰는 기기에 할 일이 계속 뜨지 않도록 알림부터 끈다. 실패해도 로그아웃은 한다.
async function logout() {
  await disablePush().catch(() => {});
  await supabase.auth.signOut({ scope: 'local' });
}

function Home({ user, invite, onInviteDone, onWithdrawn }) {
  const [calendars, setCalendars] = useState(undefined); // undefined: 불러오는 중
  const [error, setError] = useState('');
  const [screen, setScreen] = useState(null); // 'create' | 'withdraw'
  const [message, setMessage] = useState('');

  const fetchAll = useCallback(() => db.loadCalendars(user.id), [user.id]);
  const load = useCallback(async () => {
    setError('');
    setCalendars(undefined); // 작업 화면은 처음 받은 내용으로 시작하므로 새로 받은 뒤에 다시 그린다.
    try {
      setCalendars(await fetchAll());
    } catch (e) {
      setError(e.message);
    }
  }, [fetchAll]);

  useEffect(() => {
    load();
  }, [load]);

  const social = user.user_metadata?.name;
  const label = user.email || t('{name} 계정', { name: social ?? t('소셜') });

  // 내가 만든 초대를 내가 열었으면 묻지 않고 넘어간다.
  const mine = Boolean(invite) && isMyInvite(user.id, invite);
  useEffect(() => {
    if (!mine) return;
    setMessage(t('내가 만든 초대 링크예요. 함께 쓸 사람에게 보내 주세요.'));
    onInviteDone();
  }, [mine, onInviteDone]);

  function alreadyIn() {
    setMessage(t('이미 참여하고 있는 캘린더예요.'));
    onInviteDone();
  }

  async function inviteUrl(memberId) {
    const code = await db.createInvite(memberId);
    rememberMyInvite(user.id, code);
    return inviteLink(code);
  }

  async function open(id) {
    setMessage('');
    rememberCalendar(id);
    onInviteDone();
    setScreen(null);
    await load();
  }

  function close() {
    setMessage('');
    setScreen(null);
    load();
  }

  async function leave(calendar) {
    const alone = calendar.members.filter((m) => m.linked).length === 1;
    const warning = alone
      ? t('‘{name}’에 계정이 있는 사람이 나뿐이라 모든 할 일이 지워져요. 되돌릴 수 없어요. 삭제할까요?', calendar)
      : t('‘{name}’의 할 일을 더 볼 수 없고, 남은 사람이 볼 수 없는 할 일은 지워져요. 나갈까요?', calendar);
    if (!window.confirm(warning)) return;
    setMessage('');
    try {
      await db.leaveHousehold(calendar.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function withdraw() {
    await db.deleteAccount();
    onWithdrawn();
    await logout();
  }

  if (error) {
    return (
      <main className="wrap auth" role="alert">
        <p>{error}</p>
        <div className="actions"><button onClick={load}>{t('다시 시도')}</button><button onClick={logout}>{t('로그아웃')}</button></div>
      </main>
    );
  }
  if (calendars === undefined || mine) return <main className="wrap auth" role="status">{t('불러오는 중이에요.')}</main>;
  if (screen === 'withdraw') return <WithdrawScreen label={label} calendars={calendars} onConfirm={withdraw} onCancel={close} />;

  const shared = calendars.find((c) => c.kind !== 'me');
  const myName = social || shared?.members.find((m) => m.id === shared.meId).name;
  if (invite || screen === 'create' || !calendars.length) {
    return (
      <Onboarding
        invite={invite}
        first={!calendars.length}
        myName={myName}
        onInviteDone={onInviteDone}
        onAlreadyIn={alreadyIn}
        onReady={open}
        onCancel={close}
        onLogout={logout}
        onWithdraw={() => setScreen('withdraw')}
      />
    );
  }
  return (
    <Workspace
      calendars={calendars}
      message={message}
      store={{ ...store, invite: inviteUrl, load: fetchAll }}
      account={{
        name: myName || label.split('@')[0],
        label,
        onCreate: () => setScreen('create'),
        onEmpty: load,
        onLogout: logout,
        onLeave: leave,
        onWithdraw: () => setScreen('withdraw'),
      }}
    />
  );
}

function App() {
  const [invite, setInvite] = useState(firstInvite.code);
  const [user, setUser] = useState(supabase ? undefined : null); // undefined: 로그인 여부 확인 중
  const [recovering, setRecovering] = useState(false);
  const [login, setLogin] = useState(loginError ? { notice: loginError } : null); // 로그인 화면을 열었으면 { notice }

  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (session) setLogin(null);
      // 토큰만 새로 받은 경우에는 화면을 다시 그리지 않는다.
      setUser((old) => (old && old.id === session?.user.id ? old : session?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const [message, setMessage] = useState('');
  const farewell = useCallback(() => setMessage(t('탈퇴했어요. 그동안 이용해 주셔서 고마워요.')), []);
  const dropInvite = useCallback(() => {
    clearInvite();
    setInvite(null);
  }, []);
  const openLogin = useCallback((notice) => {
    setMessage(''); // 탈퇴 인사를 다시 띄우지 않는다.
    setLogin({ notice });
  }, []);

  if (user === undefined) return <main className="wrap auth" role="status">{t('불러오는 중이에요.')}</main>;
  if (user && recovering) return <AuthScreen start="newPassword" onDone={() => setRecovering(false)} />;
  if (user) return <Home key={user.id} user={user} invite={invite} onInviteDone={dropInvite} onWithdrawn={farewell} />;
  if (login) return <AuthScreen notice={login.notice} onCancel={() => setLogin(null)} onDone={() => setLogin(null)} />;
  // 링크를 눌러 들어온 때에만 먼저 묻는다. 나중에 다시 오면 로그인한 뒤에 묻는다.
  if (invite && firstInvite.opened && supabase) {
    return (
      <AuthScreen
        start="signup"
        notice={t('캘린더 초대를 받았어요. 가입하거나 로그인하면 참여할 수 있어요.')}
        onDone={() => {}}
        onCancel={dropInvite}
      />
    );
  }
  return <Demo onLogin={supabase ? openLogin : undefined} message={message} />;
}

export default App;
