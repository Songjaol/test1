import { dDay, daysUntil, formatDate } from '../dates';
import { money, t } from '../i18n';

function TaskRow({ entry, members, onChange, onEdit }) {
  const owner = members.find((m) => m.id === entry.owner);
  const left = daysUntil(entry.due);
  const tone = entry.done || left > 7 ? '' : left <= 1 ? 'urgent' : 'soon';

  return (
    <li className={`task ${entry.done ? 'done' : ''}`}>
      <input
        type="checkbox"
        className="check"
        checked={entry.done}
        aria-label={t('{name} 완료', { name: entry.todo })}
        onChange={(e) => onChange({ ...entry, done: e.target.checked })}
      />
      <div className="task-body">
        <div className="task-line">
          <button className="task-title" onClick={() => onEdit(entry)}>{entry.todo}</button>
          <span className={`dday ${tone}`}>{entry.done ? t('완료') : dDay(entry.due)}</span>
        </div>
        <div className="task-line">
          <p className="meta">
            <span>{formatDate(entry.due)} {entry.time}</span>
            {owner && <span><i className="dot" style={{ background: owner.color }} />{owner.name}</span>}
          </p>
          {entry.amount !== null && <strong className="money">{money(entry.amount)}</strong>}
        </div>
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
    </li>
  );
}

export default TaskRow;
