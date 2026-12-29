import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import CalendarView from './components/CalendarView';
import FamilyView from './components/FamilyView';
import HomeView from './components/HomeView';
import ReviewScreen from './components/ReviewScreen';
import UploadZone from './components/UploadZone';
import { today } from './dates';
import { extractItems } from './extract';
import { COLORS, initialMembers, makeInitialEntries, makeSamples } from './sampleData';

const TABS = [
  ['home', '할 일'],
  ['calendar', '캘린더'],
  ['family', '가족'],
];

const byDue = (a, b) => `${a.due} ${a.time}`.localeCompare(`${b.due} ${b.time}`);

function App() {
  const [tab, setTab] = useState('home');
  const [entries, setEntries] = useState(() => makeInitialEntries().sort(byDue));
  const [members, setMembers] = useState(initialMembers);
  const [samples] = useState(makeSamples);
  const [selected, setSelected] = useState(today);
  const [review, setReview] = useState(null); // { source, items, editing, file, status, error }
  const request = useRef(null);
  const [toast, setToast] = useState('');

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

  const openFile = useCallback((file) => {
    runExtract(file, { name: file.name, url: URL.createObjectURL(file), isImage: file.type.startsWith('image/') });
  }, [runExtract]);

  const changeEntry = (next) => setEntries((es) => es.map((e) => (e.id === next.id ? next : e)));
  const editEntry = (entry) => setReview({ source: entry.source, items: [entry], editing: true });

  function cancelReview() {
    request.current?.abort();
    if (!review.editing && review.source?.url) URL.revokeObjectURL(review.source.url);
    setReview(null);
  }

  function saveReview(saved) {
    const ids = saved.map((e) => e.id);
    setEntries((es) => [...es.filter((e) => !ids.includes(e.id)), ...saved].sort(byDue));
    if (!review.editing) {
      setSelected([...saved].sort(byDue)[0].due);
      setTab('calendar');
    }
    setToast(review.editing ? '저장했어요.' : `${saved.length}건을 캘린더에 넣었어요.`);
    setReview(null);
  }

  function deleteEntry(id) {
    setEntries((es) => es.filter((e) => e.id !== id));
    setToast('삭제했어요.');
    setReview(null);
  }

  const addMember = (name) =>
    setMembers((ms) => [...ms, { id: `m${ms.length}-${Date.now()}`, name, color: COLORS[ms.length % COLORS.length] }]);

  const shared = { entries, members, onChange: changeEntry, onEdit: editEntry };

  return (
    <>
      {!review && (
        <header className="top">
          <div className="wrap">
            <strong className="brand">가족 알림장</strong>
            <nav aria-label="주 메뉴">
              {TABS.map(([id, label]) => (
                <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
              ))}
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
          onSave={saveReview}
          onDelete={deleteEntry}
          onCancel={cancelReview}
        />
      ) : (
        <>
          {tab === 'home' && (
            <>
              <UploadZone samples={samples} onFile={openFile} onSample={(s) => setReview({ source: s, items: s.items, editing: false })} />
              <HomeView {...shared} />
            </>
          )}
          {tab === 'calendar' && <CalendarView {...shared} selected={selected} onSelect={setSelected} />}
          {tab === 'family' && <FamilyView entries={entries} members={members} onAdd={addMember} />}
          <p className="wrap sample-note">처음 보이는 일정과 가족은 예시이고, 새로고침하면 처음 상태로 돌아가요.</p>
          {/* 이 화면의 일정이 사라지지 않도록 새 창에서 연다. */}
          <footer className="wrap app-links">
            {[['/how-to/', '사용법'], ['/guide/', '생활 가이드'], ['/privacy/', '개인정보처리방침'], ['/terms/', '이용약관']].map(
              ([href, text]) => <a key={href} href={href} target="_blank" rel="noreferrer">{text}</a>
            )}
          </footer>
        </>
      )}
      <div className="toast" role="status">{toast && <span>{toast}</span>}</div>
    </>
  );
}

export default App;
