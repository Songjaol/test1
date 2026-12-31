import { useCallback, useEffect, useRef, useState } from 'react';
import CalendarView from './CalendarView';
import HomeView from './HomeView';
import LanguageSwitch from './LanguageSwitch';
import MembersView from './MembersView';
import ReviewScreen from './ReviewScreen';
import UploadZone from './UploadZone';
import { lastCalendar, rememberCalendar } from '../calendars';
import { today } from '../dates';
import { extractItems } from '../extract';
import { sitePath, t } from '../i18n';
import { downloadIcs } from '../ics';
import { COLORS, makeSamples } from '../sampleData';

// 마지막 값은 휴대폰 하단 메뉴에 쓰는 아이콘(24x24)의 선이다.
const TABS = [
  ['home', t('할 일'), 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8 12l3 3l5-6'],
  ['calendar', t('캘린더'), 'M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5'],
  ['members', t('멤버'), 'M9 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M2.5 20v-1.5a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4V20M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8a4 4 0 0 1 3.5 3.9V20'],
];

const byDue = (a, b) => `${a.due} ${a.time}`.localeCompare(`${b.due} ${b.time}`);

// store가 없으면 체험 화면이고, 있으면 바꾼 내용을 데이터베이스에 저장한다.
function Workspace({ calendars, store, account, onLogin, message = '' }) {
  const [tab, setTab] = useState('home');
  const [groups, setGroups] = useState(() => calendars.map((c) => ({ ...c, entries: [...c.entries].sort(byDue) })));
  const [groupId, setGroupId] = useState(() => (store && lastCalendar()) || calendars[0].id);
  // 보던 캘린더에서 나갔거나 없어졌으면 첫 캘린더를 보여 준다.
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const { entries, members, meId } = group;
  // 저장을 기다리는 동안 다른 캘린더로 옮겨도 원래 캘린더를 고친다.
  const patch = (change) => setGroups((gs) => gs.map((g) => (g.id === group.id ? { ...g, ...change(g) } : g)));
  const setEntries = (change) => patch((g) => ({ entries: change(g.entries) }));
  const setMembers = (change) => patch((g) => ({ members: change(g.members) }));
  const [saving, setSaving] = useState(false);
  const pending = useRef(0);
  const [samples] = useState(makeSamples);
  const [selected, setSelected] = useState(today);
  const [review, setReview] = useState(null); // { source, items, editing, file, status, error }
  const request = useRef(null);
  const [toast, setToast] = useState(message);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [review, tab, group.id]);

  const runExtract = useCallback(async (file, source) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const base = { file, source, editing: false };
    setReview({ ...base, items: [], status: 'loading' });
    let next;
    try {
      const items = await extractItems(file, controller.signal);
      next = items.length ? { items, status: 'done' } : { items: [{}], status: 'empty' };
    } catch (error) {
      next = { items: [{}], status: 'error', error: error.message };
    }
    // 기다리는 동안 취소했거나 다른 파일을 올렸으면 결과를 버린다.
    if (!controller.signal.aborted) setReview({ ...base, ...next });
  }, []);

  const load = store?.load;
  const onEmpty = account?.onEmpty;
  const refresh = useCallback(async () => {
    if (!load || pending.current) return;
    try {
      const next = await load();
      // 불러오는 사이에 내가 바꾼 것이 있으면 다음 기회에 맞춘다.
      if (pending.current) return;
      if (!next.length) {
        onEmpty();
        return;
      }
      setGroups((gs) => {
        const sources = new Map(gs.flatMap((g) => g.entries.map((e) => [e.id, e.source])));
        return next.map((g) => ({
          ...g,
          entries: g.entries.map((e) => ({ ...e, source: sources.get(e.id) ?? null })).sort(byDue),
        }));
      });
    } catch {
      // 다시 화면을 볼 때 또 시도한다.
    }
  }, [load, onEmpty]);

  // 다른 멤버가 바꾼 내용은 화면으로 돌아올 때 가져온다.
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  // 저장에 성공하면 true. 실패하면 이유를 알리고 서버의 내용으로 되돌린다.
  async function persist(action) {
    if (!store) return true;
    pending.current += 1;
    let ok = true;
    try {
      await action();
    } catch (error) {
      ok = false;
      setToast(error.message);
    }
    pending.current -= 1;
    if (!ok) refresh();
    return ok;
  }

  const openFile = useCallback((file) => {
    if (onLogin) {
      onLogin(t('내 문서에서 할 일을 뽑으려면 로그인해 주세요. 로그인한 뒤 파일을 다시 올리면 돼요.'));
      return;
    }
    runExtract(file, { name: file.name, url: URL.createObjectURL(file), isImage: file.type.startsWith('image/') });
  }, [runExtract, onLogin]);

  function changeEntry(next) {
    const before = entries.find((e) => e.id === next.id);
    setEntries((es) => es.map((e) => (e.id === next.id ? next : e)));
    persist(() => store.update(before, next));
    if (next.done && !before.done) setToast({ text: t('끝낸 일로 옮겼어요.'), undo: next.id });
  }

  function undoDone(id) {
    const entry = entries.find((e) => e.id === id);
    if (entry) changeEntry({ ...entry, done: false });
    setToast('');
  }
  const addEntry = (due = '') => setReview({ source: null, items: [{ due }], editing: false });
  const editEntry = (entry) => setReview({ source: entry.source, items: [entry], editing: true });

  function cancelReview() {
    request.current?.abort();
    if (!review.editing && review.source?.url) URL.revokeObjectURL(review.source.url);
    setReview(null);
  }

  async function saveReview(saved) {
    setSaving(true);
    const ok = await persist(() => (review.editing ? store.update(review.items[0], saved[0]) : store.insert(group.id, saved)));
    setSaving(false);
    if (!ok) return; // 입력한 내용을 잃지 않도록 화면을 그대로 둔다.
    const ids = saved.map((e) => e.id);
    setEntries((es) => [...es.filter((e) => !ids.includes(e.id)), ...saved].sort(byDue));
    if (!review.editing) {
      setSelected([...saved].sort(byDue)[0].due);
      setTab('calendar');
    }
    setToast(review.editing ? t('저장했어요.') : t('{n}건을 캘린더에 넣었어요.', { n: saved.length }));
    setReview(null);
  }

  async function deleteEntry(id) {
    if (!(await persist(() => store.remove(id)))) return;
    setEntries((es) => es.filter((e) => e.id !== id));
    setToast(t('삭제했어요.'));
    setReview(null);
  }

  async function addMember(name) {
    const color = COLORS[members.length % COLORS.length];
    let member = { id: `m${members.length}-${Date.now()}`, name, color };
    if (await persist(async () => { member = await store.addMember(group.id, name, color); })) setMembers((ms) => [...ms, member]);
  }

  // 나중에 추가한 멤버에게는 이전 할 일이 보이지 않으므로, 고르면 한꺼번에 보여 준다.
  async function shareWith(member, hidden) {
    const next = hidden.map((e) => ({ ...e, shared: [...e.shared, member.id] }));
    if (!(await persist(() => Promise.all(next.map((e, i) => store.update(hidden[i], e)))))) return;
    setEntries((es) => es.map((e) => next.find((n) => n.id === e.id) ?? e));
    setToast(t('{name}에게 {n}건을 보여 줬어요.', { name: member.name, n: next.length }));
  }

  async function removeMember({ id }) {
    if (await persist(() => store.removeMember(id))) setMembers((ms) => ms.filter((m) => m.id !== id));
  }

  async function inviteMember(id) {
    let url = null;
    await persist(async () => { url = await store.invite(id); });
    return url;
  }

  async function rename(name) {
    if (await persist(() => store.rename(group.id, name))) {
      patch(() => ({ name }));
      setToast(t('캘린더 이름을 바꿨어요.'));
    }
  }

  function openGroup(id) {
    setGroupId(id);
    setToast(''); // 다른 캘린더의 할 일을 되돌리지 않게 한다.
    if (store) rememberCalendar(id);
  }

  function goHome() {
    setTab('home');
    window.scrollTo(0, 0);
  }

  function exportCalendar() {
    const open = entries.filter((e) => !e.done);
    if (open.length) downloadIcs(open);
    else setToast(t('달력으로 보낼 할 일이 없어요.'));
  }

  const shared = { entries, members, onChange: changeEntry, onEdit: editEntry };

  return (
    <>
      {!review && (
        <header className="top">
          <div className="wrap">
            <button className="brand" aria-label={t('가족 알림장 홈으로')} onClick={goHome}>{t('가족 알림장')}</button>
            <nav aria-label={t('주 메뉴')}>
              {TABS.map(([id, label, icon]) => (
                <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
                  {label}
                </button>
              ))}
            </nav>
            <div className="who">
              {!account && <LanguageSwitch />}
              {onLogin && <button className="text" onClick={() => onLogin()}>{t('로그인')}</button>}
              {account && (
                <>
                  <button className="me" aria-label={t('내 계정: {name}', account)} title={account.label} onClick={() => setTab('members')}>
                    <span className="avatar" aria-hidden="true">{[...account.name][0]}</span>
                    <b>{account.name}</b>
                  </button>
                  <button className="text" onClick={account.onLogout}>{t('로그아웃')}</button>
                </>
              )}
            </div>
          </div>
        </header>
      )}
      {review ? (
        <ReviewScreen
          key={review.status}
          {...review}
          onRetry={() => runExtract(review.file, review.source)}
          calendarName={group.name}
          members={members}
          meId={meId}
          saving={saving}
          onSave={saveReview}
          onDelete={deleteEntry}
          onCancel={cancelReview}
        />
      ) : (
        <>
          <div className="wrap calendars" role="group" aria-label={t('캘린더 고르기')}>
            {groups.map((g) => (
              <button key={g.id} className={`kind-${g.kind}`} aria-pressed={g.id === group.id} onClick={() => openGroup(g.id)}>{g.name}</button>
            ))}
            {(account || onLogin) && (
              <button className="text" onClick={account ? account.onCreate : () => onLogin(t('내 캘린더를 만들려면 로그인해 주세요.'))}>{t('+ 캘린더 만들기')}</button>
            )}
          </div>
          {tab === 'home' && (
            <>
              <UploadZone samples={samples} onFile={openFile} onSample={(s) => setReview({ source: s, items: s.items, editing: false })} />
              <HomeView key={group.id} {...shared} onAdd={() => addEntry()} />
            </>
          )}
          {tab === 'calendar' && <CalendarView {...shared} selected={selected} onSelect={setSelected} onAdd={addEntry} onExport={exportCalendar} />}
          {tab === 'members' && (
            <MembersView
              key={group.id}
              calendar={group}
              account={account}
              onAdd={addMember}
              onRemove={removeMember}
              onInvite={inviteMember}
              onRename={rename}
              onShare={shareWith}
            />
          )}
          {!store && (
            <p className="wrap sample-note">
              {t('지금 보이는 캘린더는 예시이고, 새로고침하면 처음 상태로 돌아가요.')}
              {onLogin && ` ${t('로그인하면 내 일정이 저장돼요.')}`}
            </p>
          )}
          {/* 이 화면의 일정이 사라지지 않도록 새 창에서 연다. */}
          <footer className="wrap app-links">
            {[[sitePath('/'), t('서비스 소개')], ['/how-to/', t('사용법')], [sitePath('/guide/'), t('생활 가이드')], [sitePath('/privacy/'), t('개인정보처리방침')], [sitePath('/terms/'), t('이용약관')]].map(
              ([href, text]) => <a key={href} href={href} target="_blank" rel="noreferrer">{text}</a>
            )}
            {account && <LanguageSwitch />}
          </footer>
        </>
      )}
      <div className="toast" role="status">{toast && (
        <span>
          {toast.text ?? toast}
          {toast.undo && <button onClick={() => undoDone(toast.undo)}>{t('되돌리기')}</button>}
        </span>
      )}</div>
    </>
  );
}

export default Workspace;
