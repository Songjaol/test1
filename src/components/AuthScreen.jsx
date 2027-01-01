import { useEffect, useState } from 'react';
import { loadProviders, signInWith } from '../social';
import { supabase } from '../supabase';
import { TURNSTILE_KEY } from '../../shared/turnstile';
import { sitePath, t, tx } from '../i18n';
import Captcha from './Captcha';
import LanguageSwitch from './LanguageSwitch';
import SocialLogo from './SocialLogo';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_KEY || TURNSTILE_KEY;

const ERRORS = {
  captcha_failed: t('로봇이 아닌지 확인하지 못했어요. 다시 시도해 주세요.'),
  invalid_credentials: t('이메일이나 비밀번호가 맞지 않아요.'),
  email_not_confirmed: t('가입할 때 받은 메일의 확인 링크를 먼저 눌러 주세요.'),
  user_already_exists: t('이미 가입한 이메일이에요. 로그인해 주세요.'),
  weak_password: t('더 길거나 복잡한 비밀번호를 써 주세요.'),
  same_password: t('지금 쓰는 비밀번호와 다른 비밀번호를 써 주세요.'),
  over_email_send_rate_limit: t('메일을 너무 많이 보냈어요. 한 시간쯤 뒤에 다시 시도해 주세요.'),
  over_request_rate_limit: t('시도가 너무 많아요. 잠시 후 다시 시도해 주세요.'),
  email_address_not_authorized: t('지금은 이 주소로 확인 메일을 보낼 수 없어요. 운영자에게 문의해 주세요.'),
  email_address_invalid: t('이메일 주소를 다시 확인해 주세요.'),
};

const TEXT = {
  login: { title: t('로그인'), button: t('로그인') },
  signup: { title: t('회원가입'), button: t('가입하기') },
  reset: { title: t('비밀번호 찾기'), button: t('재설정 메일 받기') },
  newPassword: { title: t('새 비밀번호 정하기'), button: t('비밀번호 바꾸기') },
};

const page = (href, text) => <a href={href} target="_blank" rel="noreferrer">{text}</a>;
const LINKS = { terms: page(sitePath('/terms/'), t('이용약관')), privacy: page(sitePath('/privacy/'), t('개인정보처리방침')) };

function AuthScreen({ start = 'login', notice, onCancel, onDone }) {
  const [mode, setMode] = useState(start);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);
  const [providers, setProviders] = useState([]);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const needsCaptcha = Boolean(SITE_KEY) && mode !== 'newPassword';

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
      setError(t('로그인 화면을 열지 못했어요. 잠시 후 다시 시도해 주세요.'));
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
    const captcha = captchaToken ? { captchaToken } : {};
    try {
      const { data, error: failure } = await {
        login: () => auth.signInWithPassword({ email, password, options: captcha }),
        signup: () => auth.signUp({ email, password, options: { emailRedirectTo: redirect, ...captcha } }),
        reset: () => auth.resetPasswordForEmail(email, { redirectTo: redirect, ...captcha }),
        newPassword: () => auth.updateUser({ password }),
      }[mode]();
      if (failure) setError(ERRORS[failure.code] ?? t('처리하지 못했어요. 잠시 후 다시 시도해 주세요.'));
      else if (mode === 'reset') setSent(t('가입된 이메일이라면 비밀번호를 바꾸는 링크를 보냈어요. 안 보이면 스팸함도 확인해 주세요.'));
      else if (mode === 'signup' && !data.session) {
        setSent(t('확인 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나요. 안 보이면 스팸함도 확인해 주세요. 이미 가입했다면 로그인해 주세요.'));
      } else onDone();
    } finally {
      // 토큰은 한 번 쓰면 끝이라 새로 받는다.
      setCaptchaToken('');
      setCaptchaFailed(false);
      setAttempt((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <main className="wrap auth">
      {onCancel && <button className="text" onClick={onCancel}>{t('← 돌아가기')}</button>}
      {/* 언어를 바꾸면 화면을 새로 열므로, 되돌아올 수 없는 단계에서는 숨긴다. */}
      {mode !== 'newPassword' && !sent && <p className="language"><LanguageSwitch /></p>}
      <h1>{TEXT[mode].title}</h1>
      {notice && <p className="notice">{notice}</p>}
      {sent ? (
        <p className="notice" role="status">{sent}</p>
      ) : (
        <form onSubmit={submit}>
          {mode !== 'newPassword' && (
            <label className="field">
              <span>{t('이메일')}</span>
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          {mode !== 'reset' && (
            <label className="field">
              <span>{mode === 'login' ? t('비밀번호') : t('비밀번호 (8자 이상)')}</span>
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
              <span>{tx('만 14세 이상이며 {terms}과 {privacy}에 동의해요.', LINKS)}</span>
            </label>
          )}
          {needsCaptcha && <Captcha key={attempt} siteKey={SITE_KEY} onToken={setCaptchaToken} onFail={setCaptchaFailed} />}
          {needsCaptcha && captchaFailed && (
            <p className="hint" role="status">
              {t('로봇 확인을 불러오지 못했어요. 광고 차단 기능을 끄고 새로고침해 주세요.')}
            </p>
          )}
          {error && <p role="alert" className="error">{error}</p>}
          {/* 확인 창을 불러오지 못했을 때는 막지 않고 서버가 판단하게 둔다. */}
          <button className="primary big" disabled={busy || (needsCaptcha && !captchaToken && !captchaFailed)}>{TEXT[mode].button}</button>
        </form>
      )}
      {!sent && providers.length > 0 && (mode === 'login' || mode === 'signup') && (
        <section className="social" aria-label={t('다른 계정으로 로그인')}>
          <p className="or">{t('또는')}</p>
          {providers.map((p) => (
            <button key={p.id} className={p.id} disabled={busy} onClick={() => social(p)}>
              <SocialLogo id={p.id} />{p.label}
            </button>
          ))}
          <p className="hint">
            {tx('계속하면 만 14세 이상이며 {terms}과 {privacy}에 동의하는 것으로 봐요. 다음에도 같은 방법으로 로그인해 주세요.', LINKS)}
          </p>
        </section>
      )}
      {mode !== 'newPassword' && (
        <p className="auth-links">
          {mode !== 'login' && <button className="text" onClick={() => change('login')}>{t('로그인하기')}</button>}
          {mode !== 'signup' && <button className="text" onClick={() => change('signup')}>{t('처음이에요, 가입할게요')}</button>}
          {mode === 'login' && <button className="text" onClick={() => change('reset')}>{t('비밀번호를 잊었어요')}</button>}
        </p>
      )}
    </main>
  );
}

export default AuthScreen;
