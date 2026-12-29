import { useState } from 'react';
import { dDay } from '../dates';

function FamilyView({ entries, members, onAdd }) {
  const [name, setName] = useState('');

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
  }

  return (
    <main className="wrap family">
      <h1>우리 가족</h1>
      <ul className="members">
        {members.map((m) => {
          const mine = entries.filter((e) => e.owner === m.id && !e.done);
          const shared = entries.filter((e) => e.shared.includes(m.id)).length;
          return (
            <li key={m.id}>
              <span className="avatar" style={{ background: m.color }} aria-hidden="true">{m.name[0]}</span>
              <div>
                <h2>{m.name}</h2>
                <p className="meta">맡은 일 {mine.length}건, 함께 보는 일정 {shared}건</p>
                {mine.slice(0, 3).map((e) => (
                  <p key={e.id} className="mini"><span className="dday">{dDay(e.due)}</span> {e.todo}</p>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <form className="add-member" onSubmit={submit}>
        <label className="field">
          <span>가족 추가</span>
          <input value={name} maxLength={12} placeholder="이름" onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="primary">추가</button>
      </form>
      <p className="hint">지금은 이 화면에만 추가돼요. 초대 보내기는 아직 연결되지 않았어요.</p>
    </main>
  );
}

export default FamilyView;
