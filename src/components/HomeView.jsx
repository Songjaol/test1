import { useState } from 'react';
import { daysUntil } from '../dates';
import { money, t } from '../i18n';
import TaskRow from './TaskRow';

const DONE = t('끝낸 일');
const GROUPS = [
  [t('지난 할 일'), (e) => !e.done && daysUntil(e.due) < 0],
  [t('7일 안에'), (e) => !e.done && daysUntil(e.due) >= 0 && daysUntil(e.due) <= 7],
  [t('그 이후'), (e) => !e.done && daysUntil(e.due) > 7],
  [DONE, (e) => e.done],
];

function HomeView({ entries, members, onChange, onEdit, onAdd }) {
  const [person, setPerson] = useState('all');
  const [query, setQuery] = useState('');
  const [showDone, setShowDone] = useState(false);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (e) => {
    const text = [e.todo, ...e.supplies.map((s) => s.name)].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const visible = entries.filter((e) => (person === 'all' || e.owner === person) && matches(e));
  const bills = visible.filter((e) => !e.done && e.amount !== null && daysUntil(e.due) <= 30);
  const total = bills.reduce((sum, e) => sum + e.amount, 0);

  return (
    <main className="wrap home">
      <p className="total">{t('30일 안에 낼 돈')} <strong>{money(total)}</strong></p>
      <div className="home-head">
        {members.length > 1 && <div className="filters" role="group" aria-label={t('담당자로 보기')}>
          {[{ id: 'all', name: t('모두') }, ...members].map((m) => (
            <button key={m.id} aria-pressed={person === m.id} onClick={() => setPerson(m.id)}>{m.name}</button>
          ))}
        </div>}
        <div className="home-tools">
          <input
            type="search"
            aria-label={t('할 일 검색')}
            placeholder={t('할 일이나 준비물 검색')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button onClick={onAdd}>{t('직접 추가')}</button>
        </div>
      </div>
      {visible.length === 0 && (
        <p className="empty">
          {entries.length ? t('조건에 맞는 할 일이 없어요.') : t('아직 할 일이 없어요. 위에서 안내문을 올리거나 직접 추가해 보세요.')}
        </p>
      )}
      {GROUPS.map(([title, test]) => {
        const list = visible.filter(test);
        // 끝낸 일은 접어 두되, 검색할 때는 바로 보여 준다.
        const folded = title === DONE && !showDone && !words.length;
        return list.length > 0 && (
          <section key={title} className="group">
            <h2>
              {title} <small>{list.length}</small>
              {title === DONE && !words.length && (
                <button className="text" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? t('접기') : t('보기')}</button>
              )}
            </h2>
            {!folded && <ul>{list.map((e) => <TaskRow key={e.id} entry={e} members={members} onChange={onChange} onEdit={onEdit} />)}</ul>}
          </section>
        );
      })}
    </main>
  );
}

export default HomeView;
