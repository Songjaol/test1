import { useEffect, useState } from 'react';
import { loadProviders, signInWith } from '../social';
import { supabase } from '../supabase';
import SocialLogo from './SocialLogo';

const ERRORS = {
  invalid_credentials: '이메일이나 비밀번호가 맞지 않아요.',
  email_not_confirmed: '가입할 때 받은 메일의 확인 링크를 먼저 눌러 주세요.',
  user_already_exists: '이미 가입한 이메일이에요. 로그인해 주세요.',
  weak_password: '더 길거나 복잡한 비밀번호를 써 주세요.',
  same_password: '지금 쓰는 비밀번호와 다른 비밀번호를 써 주세요.',
  over_email_send_rate_limit: '메일을 너무 많이 보냈어요. 한 시간쯤 뒤에 다시 시도해 주세요.',
  over_request_rate_limit: '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.',
  email_address_not_authorized: '지금은 이 주소로 확인 메일을 보낼 수 없어요. 운영자에게 문의해 주세요.',
  email_address_invalid: '이메일 주소를 다시 확인해 주세요.',
};

const TEXT = {
  login: { title: '로그인', button: '로그인' },
  signup: { title: '회원가입', button: '가입하기' },
  reset: { title: '비밀번호 찾기', button: '재설정 메일 받기' },
  newPassword: { title: '새 비밀번호 정하기', button: '비밀번호 바꾸기' },
};

function AuthScreen({ start = 'login', notice, onCancel, onDone }) {
  const [mode, setMode] = useState(start);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState([]);

  useEffect(() => {
    let ignore = false;
    loadProviders().then((list) => !ignore && setProviders(list));
    return () => {
      ignore = true;
    };
  }, []);

  async function social(provider) {
    setBusy(true);
    setError('');
    const { error: failure } = await signInWith(provider); // 성공하면 로그인 회사의 화면으로 넘어간다.
    if (failure) {
      setError('로그인 화면을 열지 못했어요. 잠시 후 다시 시도해 주세요.');
      setBusy(false);
    }
  }

  function change(next) {
    setMode(next);
    setError('');
    setSent('');
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const redirect = `${window.location.origin}/app`;
    const { auth } = supabase;
    try {
      const { data, error: failure } = await {
        login: () => auth.signInWithPassword({ email, password }),
        signup: () => auth.signUp({ email, password, options: { emailRedirectTo: redirect } }),
        reset: () => auth.resetPasswordForEmail(email, { redirectTo: redirect }),
        newPassword: () => auth.updateUser({ password }),
      }[mode]();
      if (failure) setError(ERRORS[failure.code] ?? '처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
      else if (mode === 'reset') setSent('가입된 이메일이라면 비밀번호를 바꾸는 링크를 보냈어요. 안 보이면 스팸함도 확인해 주세요.');
      else if (mode === 'signup' && !data.session) {
        setSent('확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요. 안 보이면 스팸함도 확인해 주세요. 이미 가입했다면 로그인해 주세요.');
      } else onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap auth">
      {onCancel && <button className="text" onClick={onCancel}>← 돌아가기</button>}
      <h1>{TEXT[mode].title}</h1>
      {notice && <p className="notice">{notice}</p>}
      {sent ? (
        <p className="notice" role="status">{sent}</p>
      ) : (
        <form onSubmit={submit}>
          {mode !== 'newPassword' && (
            <label className="field">
              <span>이메일</span>
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          {mode !== 'reset' && (
            <label className="field">
              <span>비밀번호{mode !== 'login' && ' (8자 이상)'}</span>
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={mode === 'login' ? undefined : 8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {mode === 'signup' && (
            <label className="consent">
              <input type="checkbox" required />
              <span>
                만 14세 이상이며 <a href="/terms/" target="_blank" rel="noreferrer">이용약관</a>과{' '}
                <a href="/privacy/" target="_blank" rel="noreferrer">개인정보처리방침</a>에 동의해요.
              </span>
            </label>
          )}
          {error && <p role="alert" className="error">{error}</p>}
          <button className="primary big" disabled={busy}>{TEXT[mode].button}</button>
        </form>
      )}
      {!sent && providers.length > 0 && (mode === 'login' || mode === 'signup') && (
        <section className="social" aria-label="다른 계정으로 로그인">
          <p className="or">또는</p>
          {providers.map((p) => (
            <button key={p.id} className={p.id} disabled={busy} onClick={() => social(p)}>
              <SocialLogo id={p.id} />{p.label}
            </button>
          ))}
          <p className="hint">
            계속하면 만 14세 이상이며 <a href="/terms/" target="_blank" rel="noreferrer">이용약관</a>과{' '}
            <a href="/privacy/" target="_blank" rel="noreferrer">개인정보처리방침</a>에 동의하는 것으로 봐요. 다음에도 같은
            방법으로 로그인해 주세요.
          </p>
        </section>
      )}
      {mode !== 'newPassword' && (
        <p className="auth-links">
          {mode !== 'login' && <button className="text" onClick={() => change('login')}>로그인하기</button>}
          {mode !== 'signup' && <button className="text" onClick={() => change('signup')}>처음이에요, 가입할게요</button>}
          {mode === 'login' && <button className="text" onClick={() => change('reset')}>비밀번호를 잊었어요</button>}
        </p>
      )}
    </main>
  );
}

export default AuthScreen;
