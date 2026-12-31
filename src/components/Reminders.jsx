import { useEffect, useState } from 'react';
import { disablePush, enablePush, pushState } from '../push';
import { t } from '../i18n';

const HELP = {
  ios: t('아이폰과 아이패드에서는 Safari의 공유 버튼에서 “홈 화면에 추가”를 누른 뒤, 홈 화면의 가족 알림장에서 로그인하고 켜 주세요.'),
  unsupported: t('이 브라우저에서는 알림을 받을 수 없어요. 크롬, 삼성 인터넷, 엣지에서 열어 주세요.'),
  blocked: t('이 사이트의 알림이 막혀 있어요. 브라우저의 사이트 설정에서 알림을 허용한 뒤 새로고침해 주세요.'),
};

function Reminders() {
  const [state, setState] = useState(null); // null: 확인 중
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    pushState().then(
      (next) => !stale && setState(next),
      (e) => {
        if (stale) return;
        setState('off');
        setError(e.message);
      }
    );
    return () => { stale = true; };
  }, []);

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      if (state === 'on') {
        await disablePush();
        setState('off');
      } else {
        setState(await enablePush());
      }
    } catch (e) {
      setError(e.message);
      if (state === 'on') setState('off'); // 저장 서버에는 남았어도 이 기기의 알림은 꺼졌다.
    }
    setBusy(false);
  }

  return (
    <section className="account">
      <h2>{t('마감 알림')}</h2>
      <p>{t('매일 아침 8시쯤, 내가 볼 수 있는 모든 캘린더에서 오늘과 내일 마감인 할 일을 이 기기로 알려 드려요.')}</p>
      {HELP[state] && <p className="hint">{HELP[state]}</p>}
      {(state === 'on' || state === 'off') && (
        <>
          <p className="hint">{state === 'on' ? t('이 기기에서 알림을 받고 있어요. 로그아웃하면 꺼져요.') : t('잠금 화면에 할 일과 캘린더 이름이 보일 수 있어요. 기기마다 따로 켜 주세요.')}</p>
          <div className="actions">
            <button className={state === 'on' ? undefined : 'primary'} disabled={busy} onClick={toggle}>
              {busy ? t('잠시만 기다려 주세요') : state === 'on' ? t('알림 끄기') : t('알림 켜기')}
            </button>
          </div>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  );
}

export default Reminders;
