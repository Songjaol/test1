import { useEffect, useRef } from 'react';
import { lang } from '../i18n';

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;

// 로그인 화면을 열 때만 불러온다. 실패하면 다음에 다시 시도할 수 있게 비워 둔다.
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : script.onerror());
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error('turnstile'));
    };
    document.head.append(script);
  });
  return loading;
}

// 토큰은 한 번만 쓸 수 있다. 새로 받으려면 key를 바꿔 다시 그린다. onToken과 onFail은 바뀌지 않는 함수여야 한다.
function Captcha({ siteKey, onToken, onFail }) {
  const box = useRef(null);

  useEffect(() => {
    let ignore = false;
    let remove;
    loadTurnstile()
      .then((turnstile) => {
        if (ignore) return;
        const id = turnstile.render(box.current, {
          sitekey: siteKey,
          language: lang,
          theme: 'light',
          size: 'flexible',
          callback: (token) => {
            onFail(false);
            onToken(token);
          },
          'expired-callback': () => onToken(''),
          'error-callback': () => {
            onToken('');
            onFail(true);
          },
        });
        remove = () => turnstile.remove(id);
      })
      .catch(() => !ignore && onFail(true));
    return () => {
      ignore = true;
      remove?.();
    };
  }, [siteKey, onToken, onFail]);

  return <div ref={box} className="captcha" />;
}

export default Captcha;
