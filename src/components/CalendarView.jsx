import { useState } from 'react';
import { formatDate, monthCells, parseYmd, today, toYmd } from '../dates';
import TaskRow from './TaskRow';

function CalendarView({ entries, members, selected, onSelect, onChange, onEdit, onAdd, onExport }) {
  const [month, setMonth] = useState(() => {
    const d = parseYmd(selected);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const cells = monthCells(month.getFullYear(), month.getMonth());
  const dayEntries = entries.filter((e) => e.due === selected);
  const colorOf = (id) => members.find((m) => m.id === id)?.color;

  function move(n) {
    const next = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(next);
    onSelect(toYmd(next));
  }

  function goToday() {
    const d = new Date();
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    onSelect(today());
  }

  return (
    <main className="wrap calendar">
      <section>
        <header className="cal-head">
          <h1>{month.getFullYear()}년 {month.getMonth() + 1}월</h1>
          <button onClick={() => move(-1)} aria-label="이전 달">‹</button>
          <button onClick={() => move(1)} aria-label="다음 달">›</button>
          <button onClick={goToday}>오늘</button>
        </header>
        <div className="grid">
          {['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d} className="weekday">{d}</span>)}
          {cells.map((ymd) => {
            const d = parseYmd(ymd);
            const list = entries.filter((e) => e.due === ymd);
            return (
              <button
                key={ymd}
                className={`cell ${d.getMonth() !== month.getMonth() ? 'out' : ''} ${ymd === today() ? 'today' : ''}`}
                aria-pressed={ymd === selected}
                aria-label={`${formatDate(ymd)}, 할 일 ${list.length}건`}
                onClick={() => onSelect(ymd)}
              >
                <b>{d.getDate()}</b>
                {list.slice(0, 2).map((e) => (
                  <span key={e.id} className={`event ${e.done ? 'done' : ''}`}>
                    <i className="dot" style={{ background: colorOf(e.owner) }} />
                    <em>{e.todo}</em>
                  </span>
                ))}
                {list.length > 2 && <small>+{list.length - 2}</small>}
              </button>
            );
          })}
        </div>
        <p className="export">
          <button onClick={onExport}>다른 달력으로 내보내기</button>
          <span className="hint">끝내지 않은 할 일을 휴대전화 달력이나 구글 캘린더에서 열 수 있는 파일로 받아요.</span>
        </p>
      </section>
      <section className="day">
        <h2>{formatDate(selected)} <button onClick={() => onAdd(selected)}>이날에 추가</button></h2>
        {dayEntries.length ? (
          <ul>{dayEntries.map((e) => <TaskRow key={e.id} entry={e} members={members} onChange={onChange} onEdit={onEdit} />)}</ul>
        ) : (
          <p className="empty">이날은 할 일이 없어요.</p>
        )}
      </section>
    </main>
  );
}

export default CalendarView;
