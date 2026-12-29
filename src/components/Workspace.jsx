import { useCallback, useEffect, useRef, useState } from 'react';
import CalendarView from './CalendarView';
import FamilyView from './FamilyView';
import HomeView from './HomeView';
import ReviewScreen from './ReviewScreen';
import UploadZone from './UploadZone';
import { today } from '../dates';
import { extractItems } from '../extract';
import { downloadIcs } from '../ics';
import { COLORS, makeSamples } from '../sampleData';

const TABS = [
  ['home', '할 일'],
  ['calendar', '캘린더'],
  ['family', '가족'],
];

const byDue = (a, b) => `${a.due} ${a.time}`.localeCompare(`${b.due} ${b.time}`);

// store가 없으면 체험 화면이고, 있으면 바꾼 내용을 데이터베이스에 저장한다.
function Workspace({ family, store, account, onLogin, message = '' }) {
  const [tab, setTab] = useState('home');
  const [entries, setEntries] = useState(() => [...family.entries].sort(byDue));
  const [members, setMembers] = useState(family.members);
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
  }, [review, tab]);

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

  const refresh = useCallback(async () => {
    if (!store || pending.current) return;
    try {
      const next = await store.load();
      // 불러오는 사이에 내가 바꾼 것이 있으면 다음 기회에 맞춘다.
      if (!next || pending.current) return;
      setMembers(next.members);
      setEntries((es) => next.entries.map((e) => ({ ...e, source: es.find((x) => x.id === e.id)?.source ?? null })).sort(byDue));
    } catch {
      // 다시 화면을 볼 때 또 시도한다.
    }
  }, [store]);

  // 다른 가족이 바꾼 내용은 화면으로 돌아올 때 가져온다.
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
      onLogin('내 문서에서 할 일을 뽑으려면 로그인해 주세요. 로그인한 뒤 파일을 다시 올리면 돼요.');
      return;
    }
    runExtract(file, { name: file.name, url: URL.createObjectURL(file), isImage: file.type.startsWith('image/') });
  }, [runExtract, onLogin]);

  function changeEntry(next) {
    const before = entries.find((e) => e.id === next.id);
    setEntries((es) => es.map((e) => (e.id === next.id ? next : e)));
    persist(() => store.update(before, next));
    if (next.done && !before.done) setToast({ text: '끝낸 일로 옮겼어요.', undo: next.id });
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
    const ok = await persist(() => (review.editing ? store.update(review.items[0], saved[0]) : store.insert(saved)));
    setSaving(false);
    if (!ok) return; // 입력한 내용을 잃지 않도록 화면을 그대로 둔다.
    const ids = saved.map((e) => e.id);
    setEntries((es) => [...es.filter((e) => !ids.includes(e.id)), ...saved].sort(byDue));
    if (!review.editing) {
      setSelected([...saved].sort(byDue)[0].due);
      setTab('calendar');
    }
    setToast(review.editing ? '저장했어요.' : `${saved.length}건을 캘린더에 넣었어요.`);
    setReview(null);
  }

  async function deleteEntry(id) {
    if (!(await persist(() => store.remove(id)))) return;
    setEntries((es) => es.filter((e) => e.id !== id));
    setToast('삭제했어요.');
    setReview(null);
  }

  async function addMember(name) {
    const color = COLORS[members.length % COLORS.length];
    let member = { id: `m${members.length}-${Date.now()}`, name, color };
    if (await persist(async () => { member = await store.addMember(name, color); })) setMembers((ms) => [...ms, member]);
  }

  async function removeMember({ id }) {
    if (await persist(() => store.removeMember(id))) setMembers((ms) => ms.filter((m) => m.id !== id));
  }

  async function inviteMember(id) {
    let url = null;
    await persist(async () => { url = await store.invite(id); });
    return url;
  }

  function goHome() {
    setTab('home');
    window.scrollTo(0, 0);
  }

  function exportCalendar() {
    const open = entries.filter((e) => !e.done);
    if (open.length) downloadIcs(open);
    else setToast('달력으로 보낼 할 일이 없어요.');
  }

  const shared = { entries, members, onChange: changeEntry, onEdit: editEntry };

  return (
    <>
      {!review && (
        <header className="top">
          <div className="wrap">
            <button className="brand" aria-label="가족 알림장 홈으로" onClick={goHome}>가족 알림장</button>
            <nav aria-label="주 메뉴">
              {TABS.map(([id, label]) => (
                <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
              ))}
              {onLogin && <button onClick={() => onLogin()}>로그인</button>}
              {account && <button onClick={account.onLogout}>로그아웃</button>}
            </nav>
          </div>
        </header>
      )}
      {review ? (
        <ReviewScreen
          key={review.status}
          {...review}
          onRetry={() => runExtract(review.file, review.source)}
          members={members}
          meId={family.meId}
          saving={saving}
          onSave={saveReview}
          onDelete={deleteEntry}
          onCancel={cancelReview}
        />
      ) : (
        <>
          {tab === 'home' && (
            <>
              <UploadZone samples={samples} onFile={openFile} onSample={(s) => setReview({ source: s, items: s.items, editing: false })} />
              <HomeView {...shared} onAdd={() => addEntry()} />
            </>
          )}
          {tab === 'calendar' && <CalendarView {...shared} selected={selected} onSelect={setSelected} onAdd={addEntry} onExport={exportCalendar} />}
          {tab === 'family' && (
            <FamilyView
              entries={entries}
              members={members}
              meId={family.meId}
              account={account}
              onAdd={addMember}
              onRemove={removeMember}
              onInvite={inviteMember}
            />
          )}
          {!store && (
            <p className="wrap sample-note">
              지금 보이는 일정과 가족은 예시이고, 새로고침하면 처음 상태로 돌아가요.
              {onLogin && ' 로그인하면 내 일정이 저장돼요.'}
            </p>
          )}
          {/* 이 화면의 일정이 사라지지 않도록 새 창에서 연다. */}
          <footer className="wrap app-links">
            {[['/', '서비스 소개'], ['/how-to/', '사용법'], ['/guide/', '생활 가이드'], ['/privacy/', '개인정보처리방침'], ['/terms/', '이용약관']].map(
              ([href, text]) => <a key={href} href={href} target="_blank" rel="noreferrer">{text}</a>
            )}
          </footer>
        </>
      )}
      <div className="toast" role="status">{toast && (
        <span>
          {toast.text ?? toast}
          {toast.undo && <button onClick={() => undoDone(toast.undo)}>되돌리기</button>}
        </span>
      )}</div>
    </>
  );
}

export default Workspace;
