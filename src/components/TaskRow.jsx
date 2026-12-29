import { dDay, daysUntil, formatDate } from '../dates';

function TaskRow({ entry, members, onChange, onEdit }) {
  const owner = members.find((m) => m.id === entry.owner);
  const left = daysUntil(entry.due);
  const urgent = !entry.done && left <= 1;

  return (
    <li className={`task ${entry.done ? 'done' : ''}`}>
      <input
        type="checkbox"
        className="check"
        checked={entry.done}
        aria-label={`${entry.todo} 완료`}
        onChange={(e) => onChange({ ...entry, done: e.target.checked })}
      />
      <div className="task-body">
        <button className="task-title" onClick={() => onEdit(entry)}>{entry.todo}</button>
        <p className="meta">
          <span className={urgent ? 'dday urgent' : 'dday'}>{entry.done ? '완료' : dDay(entry.due)}</span>
          <span>{formatDate(entry.due)} {entry.time}</span>
          {owner && <span><i className="dot" style={{ background: owner.color }} />{owner.name}</span>}
        </p>
        {entry.supplies.length > 0 && (
          <div className="supply-list">
            {entry.supplies.map((s) => (
              <label key={s.name}>
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={(e) =>
                    onChange({
                      ...entry,
                      supplies: entry.supplies.map((x) => (x.name === s.name ? { ...x, done: e.target.checked } : x)),
                    })
                  }
                />
                {s.name}
              </label>
            ))}
          </div>
        )}
      </div>
      {entry.amount !== null && <strong className="money">{entry.amount.toLocaleString('ko-KR')}원</strong>}
    </li>
  );
}

export default TaskRow;
