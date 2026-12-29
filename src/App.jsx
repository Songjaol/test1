import { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import AuthScreen from './components/AuthScreen';
import Onboarding from './components/Onboarding';
import WithdrawScreen from './components/WithdrawScreen';
import Workspace from './components/Workspace';
import * as db from './db';
import { clearInvite, inviteLink, readInvite } from './invite';
import { initialMembers, makeInitialEntries } from './sampleData';
import { readLoginError } from './social';
import { supabase } from './supabase';

const loginError = readLoginError(); // Supabase가 주소를 정리하기 전에 읽는다.

function Demo({ onLogin, message }) {
  const [family] = useState(() => ({ meId: 'me', members: initialMembers, entries: makeInitialEntries() }));
  return <Workspace family={family} onLogin={onLogin} message={message} />;
}

function Home({ user, invite, onInviteDone, onWithdrawn }) {
  const [family, setFamily] = useState(undefined); // undefined: 불러오는 중, null: 아직 가족 없음
  const [error, setError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setFamily(await db.loadFamily(user.id));
    } catch (e) {
      setError(e.message);
    }
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const householdId = family?.householdId;
  const store = useMemo(
    () => ({
      load: () => db.loadFamily(user.id),
      insert: (entries) => db.insertEntries(householdId, entries),
      update: db.updateEntry,
      remove: db.removeEntry,
      addMember: (name, color) => db.insertMember(householdId, name, color),
      removeMember: db.removeMember,
      invite: async (id) => inviteLink(await db.createInvite(id)),
    }),
    [user.id, householdId]
  );

  const logout = () => supabase.auth.signOut({ scope: 'local' });

  const alone = family?.members.filter((m) => m.linked).length === 1;
  const label = user.email || `${user.user_metadata?.name ?? '소셜'} 계정`;

  async function leave() {
    const warning = alone
      ? '계정이 연결된 사람이 나뿐이라 가족의 모든 할 일이 지워져요. 되돌릴 수 없어요. 나갈까요?'
      : '가족의 할 일을 더 볼 수 없고, 남은 가족이 볼 수 없는 할 일은 지워져요. 나갈까요?';
    if (!window.confirm(warning)) return;
    try {
      await db.leaveHousehold();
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
        <div className="actions"><button onClick={load}>다시 시도</button><button onClick={logout}>로그아웃</button></div>
      </main>
    );
  }
  if (withdrawing) {
    return (
      <WithdrawScreen
        label={label}
        alone={family === null || alone}
        onConfirm={withdraw}
        onCancel={() => {
          setWithdrawing(false);
          load(); // 그사이 바뀐 내용을 다시 가져온다.
        }}
      />
    );
  }
  if (family === undefined) return <main className="wrap auth" role="status">불러오는 중이에요.</main>;
  if (family === null) return <Onboarding invite={invite} onInviteDone={onInviteDone} onReady={load} suggestedName={user.user_metadata?.name} onLogout={logout} onWithdraw={() => setWithdrawing(true)} />;
  return (
    <Workspace
      key={householdId}
      family={family}
      store={store}
      account={{ label, onLogout: logout, onLeave: leave, onWithdraw: () => setWithdrawing(true) }}
    />
  );
}

function App() {
  const [invite, setInvite] = useState(readInvite);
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
  const farewell = useCallback(() => setMessage('탈퇴했어요. 그동안 이용해 주셔서 고마워요.'), []);
  const dropInvite = useCallback(() => {
    clearInvite();
    setInvite(null);
  }, []);
  const openLogin = useCallback((notice) => {
    setMessage(''); // 탈퇴 인사를 다시 띄우지 않는다.
    setLogin({ notice });
  }, []);

  if (user === undefined) return <main className="wrap auth" role="status">불러오는 중이에요.</main>;
  if (user && recovering) return <AuthScreen start="newPassword" onDone={() => setRecovering(false)} />;
  if (user) return <Home key={user.id} user={user} invite={invite} onInviteDone={dropInvite} onWithdrawn={farewell} />;
  if (login) return <AuthScreen notice={login.notice} onCancel={() => setLogin(null)} onDone={() => setLogin(null)} />;
  if (invite && supabase) {
    return (
      <AuthScreen
        start="signup"
        notice="가족 초대를 받았어요. 가입하거나 로그인하면 참여할 수 있어요."
        onDone={() => {}}
        onCancel={dropInvite}
      />
    );
  }
  return <Demo onLogin={supabase ? openLogin : undefined} message={message} />;
}

export default App;
