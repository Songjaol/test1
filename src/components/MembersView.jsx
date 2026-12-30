import { useState } from 'react';
import Reminders from './Reminders';
import { dDay } from '../dates';

function MembersView({ calendar, account, onAdd, onRemove, onInvite, onRename, onShare }) {
  const { entries, members, meId } = calendar;
  const alone = members.filter((m) => m.linked).length === 1;
  const [title, setTitle] = useState(calendar.name);
  const [name, setName] = useState('');
  const [link, setLink] = useState(null); // { id, url, copied }

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
  }

  async function invite(id) {
    const url = await onInvite(id);
    if (url) setLink({ id, url, copied: false });
  }

  function share(member, hidden) {
    const list = hidden.slice(0, 5).map((e) => `- ${e.todo}`).join('\n');
    const more = hidden.length > 5 ? `\n외 ${hidden.length - 5}건` : '';
    if (window.confirm(`${member.name}에게 아래 할 일도 보여 줄까요?\n\n${list}${more}`)) onShare(member, hidden);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.url);
      setLink({ ...link, copied: true });
    } catch {
      // 복사가 막힌 브라우저에서는 입력란의 주소를 직접 복사한다.
    }
  }

  return (
    <main className="wrap family">
      <h1>{calendar.name}</h1>
      <ul className="members">
        {members.map((m) => {
          const owned = entries.filter((e) => e.owner === m.id);
          const mine = owned.filter((e) => !e.done);
          const hidden = entries.filter((e) => !e.done && !e.shared.includes(m.id));
          const shared = entries.filter((e) => e.shared.includes(m.id)).length;
          return (
            <li key={m.id}>
              <span className="avatar" style={{ background: m.color }} aria-hidden="true">{m.name[0]}</span>
              <div>
                <h2>{m.name}{account && m.id === meId && <small> 나</small>}</h2>
                <p className="meta">맡은 일 {mine.length}건, 함께 보는 일정 {shared}건</p>
                {mine.slice(0, 3).map((e) => (
                  <p key={e.id} className="mini"><span className="dday">{dDay(e.due)}</span> {e.todo}</p>
                ))}
                {account && hidden.length > 0 && (
                  <button className="text share-all" onClick={() => share(m, hidden)}>아직 안 보이는 할 일 {hidden.length}건 보여 주기</button>
                )}
                {account && !m.linked && (
                  <div className="member-actions">
                    <button onClick={() => invite(m.id)}>초대 링크 만들기</button>
                    {owned.length === 0 && (
                      <button className="text" onClick={() => onRemove(m)} aria-label={`${m.name} 빼기`}>빼기</button>
                    )}
                  </div>
                )}
                {link?.id === m.id && !m.linked && (
                  <div className="invite">
                    <input readOnly value={link.url} aria-label={`${m.name} 초대 링크`} onFocus={(e) => e.target.select()} />
                    <button onClick={copy}>{link.copied ? '복사했어요' : '복사'}</button>
                    <p className="hint">{m.name}에게만 보내세요. 7일 안에 한 번만 쓸 수 있어요.</p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {calendar.kind === 'me' ? <p className="hint">나만 볼 수 있는 캘린더예요. 함께 쓰려면 가족, 커플, 모임 캘린더를 새로 만들어 주세요.</p> : (<>
      <form className="add-member" onSubmit={submit}>
        <label className="field">
          <span>멤버 추가</span>
          <input value={name} maxLength={12} placeholder="이름" onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="primary">추가</button>
      </form>
      <p className="hint">
        {account ? '이름을 추가한 뒤 초대 링크를 보내세요. 어린이처럼 계정이 없는 사람도 추가할 수 있어요.' : '지금은 이 화면에만 추가돼요. 로그인하면 다른 사람을 초대할 수 있어요.'}
      </p>
      </>)}
      {account && (
        <section className="account">
          <h2>캘린더 설정</h2>
          <form
            className="add-member"
            onSubmit={(e) => {
              e.preventDefault();
              onRename(title.trim());
            }}
          >
            <label className="field">
              <span>캘린더 이름</span>
              <input required pattern=".*\S.*" maxLength={20} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <button disabled={title.trim() === calendar.name}>바꾸기</button>
          </form>
          <div className="actions">
            <button className="danger" onClick={() => account.onLeave(calendar)}>{alone ? '이 캘린더 삭제' : '이 캘린더에서 나가기'}</button>
          </div>
        </section>
      )}
      {account && <Reminders />}
      {account && (
        <section className="account">
          <h2>내 계정</h2>
          <p><strong>{account.name}</strong></p>
          <p>{account.label}</p>
          <div className="actions">
            <button onClick={account.onLogout}>로그아웃</button>
            <button className="danger" onClick={account.onWithdraw}>회원 탈퇴</button>
          </div>
        </section>
      )}
    </main>
  );
}

export default MembersView;
