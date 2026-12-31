import { useState } from 'react';
import { WEEKDAYS, formatDate, formatMonth, monthCells, parseYmd, today, toYmd } from '../dates';
import { t } from '../i18n';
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
          <h1>{formatMonth(month)}</h1>
          <button onClick={() => move(-1)} aria-label={t('이전 달')}>‹</button>
          <button onClick={() => move(1)} aria-label={t('다음 달')}>›</button>
          <button onClick={goToday}>{t('오늘')}</button>
        </header>
        <div className="grid">
          {WEEKDAYS.map((d) => <span key={d} className="weekday">{d}</span>)}
          {cells.map((ymd) => {
            const d = parseYmd(ymd);
            const list = entries.filter((e) => e.due === ymd);
            return (
              <button
                key={ymd}
                className={`cell ${d.getMonth() !== month.getMonth() ? 'out' : ''} ${ymd === today() ? 'today' : ''}`}
                aria-pressed={ymd === selected}
                aria-label={t('{date}, 할 일 {n}건', { date: formatDate(ymd), n: list.length })}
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
          <button onClick={onExport}>{t('다른 달력으로 내보내기')}</button>
          <span className="hint">{t('끝내지 않은 할 일을 휴대전화 달력이나 구글 캘린더에서 열 수 있는 파일로 받아요.')}</span>
        </p>
      </section>
      <section className="day">
        <h2>{formatDate(selected)} <button onClick={() => onAdd(selected)}>{t('이날에 추가')}</button></h2>
        {dayEntries.length ? (
          <ul>{dayEntries.map((e) => <TaskRow key={e.id} entry={e} members={members} onChange={onChange} onEdit={onEdit} />)}</ul>
        ) : (
          <p className="empty">{t('이날은 할 일이 없어요.')}</p>
        )}
      </section>
    </main>
  );
}

export default CalendarView;
