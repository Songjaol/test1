import { useState } from 'react';
import SourceView from './SourceView';
import { t } from '../i18n';

const newId = () => crypto.randomUUID();

function toDraft(item, members, meId) {
  return {
    id: item.id ?? newId(),
    todo: item.todo ?? '',
    due: item.due ?? '',
    time: item.time ?? '',
    suppliesText: (item.supplies ?? []).map((s) => s.name ?? s).join(', '),
    previousSupplies: item.id ? item.supplies : [],
    amount: item.amount ?? null,
    owner: item.owner ?? meId,
    shared: item.shared ?? members.map((m) => m.id),
    done: item.done ?? false,
    evidence: item.evidence ?? {},
  };
}

function toEntry({ suppliesText, previousSupplies, evidence: _, ...draft }, source) {
  const names = [...new Set(suppliesText.split(',').map((s) => s.trim()).filter(Boolean))];
  return {
    ...draft,
    todo: draft.todo.trim(),
    source,
    supplies: names.map((name) => ({
      name,
      done: previousSupplies.find((s) => s.name === name)?.done ?? false,
    })),
  };
}

const Evidence = ({ text }) => (text ? <small className="evidence">{t('원문: “{text}”', { text })}</small> : null);

function heading(editing, status, source) {
  if (editing) return t('할 일 수정');
  if (!source) return t('할 일 직접 추가');
  if (status === 'loading') return t('내용을 읽고 있어요');
  if (status === 'error' || status === 'empty') return t('원본을 보며 적어 주세요');
  return t('이렇게 정리했어요');
}

function ReviewScreen({ source, items, editing, status, error, calendarName, members, meId, saving, onSave, onDelete, onCancel, onRetry }) {
  const [drafts, setDrafts] = useState(() => items.map((item) => toDraft(item, members, meId)));
  const [active, setActive] = useState(null);

  const update = (id, patch) => setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  function submit(e) {
    e.preventDefault();
    onSave(drafts.map((d) => toEntry(d, source)));
  }

  return (
    <main className="wrap review">
      <button className="text" onClick={onCancel}>{t('← 돌아가기')}</button>
      <h1>{heading(editing, status, source)}</h1>
      <p className="hint">{calendarName}</p>
      {status === 'done' && <p className="notice">{t('자동으로 읽은 내용이라 틀릴 수 있어요. 날짜와 금액은 원본과 꼭 비교해 주세요.')}</p>}
      {status === 'empty' && <p className="notice">{t('문서에서 할 일을 찾지 못했어요. 필요하면 직접 적어 주세요.')}</p>}
      {status === 'error' && (
        <div className="notice" role="alert">
          <p>{t('{error} 다시 시도하거나 직접 적을 수 있어요.', { error })}</p>
          <button type="button" onClick={onRetry}>{t('다시 시도')}</button>
        </div>
      )}
      <div className={source ? 'review-grid' : 'review-only'}>
        {source && (
          <section className="source" aria-label={t('원본')}>
            <SourceView source={source} active={active} />
          </section>
        )}
        {status === 'loading' ? (
          <p className="loading" role="status">{t('할 일, 마감일, 준비물, 금액을 찾는 중이에요. 잠시만 기다려 주세요.')}</p>
        ) : (
        <form onSubmit={submit}>
          {drafts.map((d, i) => {
            const watch = (field) => ({
              onFocus: () => setActive(`${i}-${field}`),
              onBlur: () => setActive(null),
            });
            return (
              <fieldset key={d.id} className="draft">
                <legend>{drafts.length > 1 ? t('할 일 {n}', { n: i + 1 }) : t('정리한 내용')}</legend>
                <label className="field todo">
                  <span>{t('할 일', { n: 1 })}</span>
                  <input
                    required
                    pattern=".*\S.*"
                    title={t('할 일을 적어 주세요')}
                    value={d.todo}
                    onChange={(e) => update(d.id, { todo: e.target.value })}
                    {...watch('todo')}
                  />
                  <Evidence text={d.evidence.todo} />
                </label>
                <div className="pair">
                  <label className="field due">
                    <span>{t('마감일')}</span>
                    <input type="date" required value={d.due} onChange={(e) => update(d.id, { due: e.target.value })} {...watch('due')} />
                    <Evidence text={d.evidence.due} />
                  </label>
                  <label className="field due">
                    <span>{t('시간 (선택)')}</span>
                    <input type="time" value={d.time} onChange={(e) => update(d.id, { time: e.target.value })} {...watch('due')} />
                  </label>
                </div>
                <label className="field supplies">
                  <span>{t('준비물 (쉼표로 구분)')}</span>
                  <input
                    value={d.suppliesText}
                    placeholder={t('없음')}
                    onChange={(e) => update(d.id, { suppliesText: e.target.value })}
                    {...watch('supplies')}
                  />
                  <Evidence text={d.evidence.supplies} />
                </label>
                <div className="pair">
                  <label className="field amount">
                    <span>{t('금액 (원)')}</span>
                    <input
                      inputMode="numeric"
                      placeholder={t('없음')}
                      value={d.amount === null ? '' : d.amount.toLocaleString('ko-KR')}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                        update(d.id, { amount: digits ? Number(digits) : null });
                      }}
                      {...watch('amount')}
                    />
                  <Evidence text={d.evidence.amount} />
                  </label>
                  <label className="field">
                    <span>{t('담당')}</span>
                    <select
                      value={d.owner}
                      onChange={(e) =>
                        update(d.id, { owner: e.target.value, shared: [...new Set([...d.shared, e.target.value])] })
                      }
                    >
                      {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </label>
                </div>
                {members.length > 1 && <div className="share" role="group" aria-label={t('함께 볼 사람')}>
                  <span>{t('함께 볼 사람')}</span>
                  {members.map((m) => (
                    <label key={m.id} className="pick">
                      <input
                        type="checkbox"
                        checked={d.shared.includes(m.id)}
                        disabled={m.id === d.owner || m.id === meId}
                        onChange={(e) =>
                          update(d.id, {
                            shared: e.target.checked ? [...d.shared, m.id] : d.shared.filter((id) => id !== m.id),
                          })
                        }
                      />
                      {m.name}
                    </label>
                  ))}
                </div>}
                {!editing && drafts.length > 1 && (
                  <button type="button" className="text" onClick={() => setDrafts((ds) => ds.filter((x) => x.id !== d.id))}>
                    {t('이 할 일 빼기')}
                  </button>
                )}
              </fieldset>
            );
          })}
          <div className="actions">
            <button className="primary big" disabled={saving}>{editing ? t('저장') : t('{n}건 캘린더에 넣기', { n: drafts.length })}</button>
            {editing ? (
              <button type="button" className="danger" disabled={saving} onClick={() => onDelete(drafts[0].id)}>{t('삭제')}</button>
            ) : (
              <button type="button" onClick={() => setDrafts((ds) => [...ds, toDraft({}, members, meId)])}>{t('할 일 추가')}</button>
            )}
          </div>
        </form>
        )}
      </div>
    </main>
  );
}

export default ReviewScreen;
