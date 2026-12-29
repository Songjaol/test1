import { useState } from 'react';
import { daysUntil } from '../dates';
import TaskRow from './TaskRow';

const GROUPS = [
  ['지난 할 일', (e) => !e.done && daysUntil(e.due) < 0],
  ['7일 안에', (e) => !e.done && daysUntil(e.due) >= 0 && daysUntil(e.due) <= 7],
  ['그 이후', (e) => !e.done && daysUntil(e.due) > 7],
  ['끝낸 일', (e) => e.done],
];

function HomeView({ entries, members, onChange, onEdit }) {
  const [person, setPerson] = useState('all');
  const visible = entries.filter((e) => person === 'all' || e.owner === person);
  const bills = visible.filter((e) => !e.done && e.amount !== null && daysUntil(e.due) <= 30);
  const total = bills.reduce((sum, e) => sum + e.amount, 0);

  return (
    <main className="wrap home">
      <div className="home-head">
        <div className="filters" role="group" aria-label="담당자로 보기">
          {[{ id: 'all', name: '모두' }, ...members].map((m) => (
            <button key={m.id} aria-pressed={person === m.id} onClick={() => setPerson(m.id)}>{m.name}</button>
          ))}
        </div>
        <p className="total">30일 안에 낼 돈 <strong>{total.toLocaleString('ko-KR')}원</strong></p>
      </div>
      {visible.length === 0 && <p className="empty">아직 할 일이 없어요. 위에서 안내문을 올려 보세요.</p>}
      {GROUPS.map(([title, test]) => {
        const list = visible.filter(test);
        return list.length > 0 && (
          <section key={title} className="group">
            <h2>{title} <small>{list.length}</small></h2>
            <ul>{list.map((e) => <TaskRow key={e.id} entry={e} members={members} onChange={onChange} onEdit={onEdit} />)}</ul>
          </section>
        );
      })}
    </main>
  );
}

export default HomeView;
