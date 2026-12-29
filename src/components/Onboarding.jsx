import { useState } from 'react';
import { acceptInvite, createHousehold } from '../db';

// 로그인했지만 아직 가족이 없는 사람에게 보인다.
function Onboarding({ invite, onInviteDone, onReady, suggestedName, onLogout, onWithdraw }) {
  const [name, setName] = useState(() => (suggestedName ?? '').slice(0, 12));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      onInviteDone();
      await onReady();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <main className="wrap auth">
      <h1>{invite ? '가족 초대를 받았어요' : '우리 가족 시작하기'}</h1>
      {invite ? (
        <>
          <p>참여하면 가족이 나와 함께 보기로 한 할 일을 볼 수 있어요.</p>
          <div className="actions">
            <button className="primary big" disabled={busy} onClick={() => run(() => acceptInvite(invite))}>가족에 참여하기</button>
            <button
              onClick={() => {
                onInviteDone();
                setError('');
              }}
            >
              참여하지 않고 새로 시작
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(() => createHousehold(name.trim()));
          }}
        >
          <label className="field">
            <span>가족이 부르는 내 이름</span>
            <input required pattern=".*\S.*" maxLength={12} placeholder="예: 엄마" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="primary big" disabled={busy}>시작하기</button>
          <p className="hint">이미 가족이 쓰고 있다면 새로 시작하지 말고 초대 링크를 받아 열어 주세요.</p>
        </form>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <p className="auth-links"><button className="text" onClick={onLogout}>로그아웃</button> <button className="text" onClick={onWithdraw}>회원 탈퇴</button></p>
    </main>
  );
}

export default Onboarding;
