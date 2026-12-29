import { useState } from 'react';
import { KINDS } from '../calendars';
import { acceptInvite, createHousehold } from '../db';

// 초대를 받았을 때, 처음 가입했을 때, 캘린더를 더 만들 때 보인다.
function Onboarding({ invite, first, myName, onInviteDone, onAlreadyIn, onReady, onCancel, onLogout, onWithdraw }) {
  const [name, setName] = useState((myName ?? '').slice(0, 12));
  const [kind, setKind] = useState(KINDS[first ? 1 : 0]);
  const [title, setTitle] = useState(kind.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await onReady(await action());
    } catch (e) {
      if (e.cause?.message === 'already_member') {
        onAlreadyIn();
        return;
      }
      setError(e.message);
      setBusy(false);
    }
  }

  function choose(next) {
    if (!title.trim() || title === kind.name) setTitle(next.name); // 직접 지은 이름은 바꾸지 않는다.
    setKind(next);
  }

  return (
    <main className="wrap auth">
      {!first && !invite && <button className="text" onClick={onCancel}>← 돌아가기</button>}
      {invite ? (
        <>
          <h1>캘린더 초대를 받았어요</h1>
          <p>참여하면 나와 함께 보기로 한 할 일을 볼 수 있어요. 내 다른 캘린더는 상대방에게 보이지 않아요.</p>
          <div className="actions">
            <button className="primary big" disabled={busy} onClick={() => run(() => acceptInvite(invite))}>참여하기</button>
            <button
              disabled={busy}
              onClick={() => {
                setError('');
                onInviteDone();
              }}
            >
              참여하지 않기
            </button>
          </div>
        </>
      ) : (
        <>
          <h1>{first ? '첫 캘린더 만들기' : '새 캘린더 만들기'}</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => createHousehold(kind.id === 'me' ? name.trim() || '나' : name.trim(), title.trim(), kind.id));
            }}
          >
            <fieldset className="kinds">
              <legend>누구와 쓰나요?</legend>
              {KINDS.map((k) => (
                <label key={k.id}>
                  <input type="radio" name="kind" checked={kind.id === k.id} onChange={() => choose(k)} />
                  {k.label}
                </label>
              ))}
              <p className="hint">{kind.hint}</p>
            </fieldset>
            <label className="field">
              <span>캘린더 이름</span>
              <input required pattern=".*\S.*" maxLength={20} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            {kind.id !== 'me' && (
              <label className="field">
                <span>이 캘린더에서 쓸 내 이름</span>
                <input required pattern=".*\S.*" maxLength={12} placeholder="예: 엄마" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            <button className="primary big" disabled={busy}>만들기</button>
            {first && <p className="hint">캘린더는 나중에 더 만들 수 있어요. 가족이 이미 쓰고 있다면 초대 링크를 받아 열어 주세요.</p>}
          </form>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      {first && (
        <p className="auth-links">
          <button className="text" onClick={onLogout}>로그아웃</button>
          <button className="text" onClick={onWithdraw}>회원 탈퇴</button>
        </p>
      )}
    </main>
  );
}

export default Onboarding;
