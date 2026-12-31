import { useState } from 'react';
import { t } from '../i18n';

function WithdrawScreen({ label, calendars, onConfirm, onCancel }) {
  const isMine = (c) => c.members.filter((m) => m.linked).length === 1;
  const names = (list) => list.map((c) => `‘${c.name}’`).join(', ');
  const mine = calendars.filter(isMine);
  const shared = calendars.filter((c) => !isMine(c));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <main className="wrap auth">
      <button className="text" onClick={onCancel}>{t('← 돌아가기')}</button>
      <h1>{t('회원 탈퇴')}</h1>
      <p>{label}</p>
      <h2>{t('바로 지워져요')}</h2>
      <ul className="bullets">
        <li>{t('이메일, 비밀번호, 소셜 로그인 연결 정보')}</li>
        <li>{t('자동 추출 사용 기록, 마감 알림을 받는 기기 정보')}</li>
        {mine.length > 0 && <li>{t('계정이 있는 사람이 나뿐인 {names}의 모든 할 일과 멤버 이름', { names: names(mine) })}</li>}
        {shared.length > 0 && <li>{t('{names}에서 남은 사람이 볼 수 없는 할 일', { names: names(shared) })}</li>}
      </ul>
      {shared.length > 0 && (
        <>
          <h2>{t('함께 쓰던 캘린더에 남아요')}</h2>
          <ul className="bullets">
            <li>{t('{names}에서 다른 사람과 함께 보던 할 일', { names: names(shared) })}</li>
            <li>{t('멤버 목록에 있는 내 이름(호칭). 남기고 싶지 않으면 남은 사람에게 지워 달라고 하세요.')}</li>
          </ul>
        </>
      )}
      <p className="notice">{t('되돌릴 수 없어요. 필요한 일정은 먼저 캘린더의 “다른 달력으로 내보내기”로 받아 두세요.')}</p>
      <form onSubmit={submit}>
        <label className="consent">
          <input type="checkbox" required />
          <span>{t('지워지는 내용을 확인했고 탈퇴할게요.')}</span>
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="danger big" disabled={busy}>{t('탈퇴하기')}</button>
      </form>
    </main>
  );
}

export default WithdrawScreen;
