// 로그인하지 않은 체험 화면에 보이는 예시 데이터
import { addDays, formatDate, parseYmd, today } from './dates';
import { t } from './i18n';

export const COLORS = ['#16161a', '#2f5bea', '#d6336c', '#0b7a5b', '#8a4fd3', '#b45309'];

const initialMembers = [
  { id: 'me', name: t('나'), color: COLORS[0] },
  { id: 'jihun', name: t('지훈'), color: COLORS[1] },
  { id: 'seoyeon', name: t('서연'), color: COLORS[2] },
];

const everyone = initialMembers.map((m) => m.id);

// 주말이면 다음 월요일로 미룬다.
function workday(n) {
  const ymd = addDays(today(), n);
  const day = parseYmd(ymd).getDay();
  return day === 6 ? addDays(ymd, 2) : day === 0 ? addDays(ymd, 1) : ymd;
}

// 문서는 영어 화면에서도 한국어 그대로 둔다. 외국인이 실제로 받는 문서도 한국어다.
// 원문에서 값을 뽑아낸 자리. item은 몇 번째 할 일의 근거인지를 가리킨다.
const mark = (field, item, text) => ({ field, item, text });

export function makeSamples() {
  const reply = workday(6);
  const trip = workday(15);
  const bill = workday(10);
  const checkup = workday(3);

  return [
    {
      id: 'school',
      kind: t('가정통신문'),
      name: t('현장체험학습 안내'),
      lines: [
        ['학부모님 안녕하십니까. 3학년 현장체험학습을 아래와 같이 실시합니다.'],
        ['일시: ', mark('due', 1, `${formatDate(trip, 'ko')} 오전 8시 30분`), '까지 등교'],
        ['장소: 국립과학관'],
        ['참가비: ', mark('amount', 0, '32,000원'), ' (스쿨뱅킹 납부)'],
        ['준비물: ', mark('supplies', 1, '도시락, 물, 돗자리, 필기도구')],
        [mark('todo', 0, '참가 동의서를 제출하고 참가비를 납부'), '해 주시기 바랍니다.'],
        ['제출 기한: ', mark('due', 0, formatDate(reply, 'ko')), '까지'],
      ],
      items: [
        { todo: t('체험학습 동의서 내고 참가비 납부'), due: reply, time: '', supplies: [t('참가 동의서')], amount: 32000 },
        { todo: t('현장체험학습 등교'), due: trip, time: '08:30', supplies: [t('도시락'), t('물'), t('돗자리'), t('필기도구')], amount: null },
      ],
    },
    {
      id: 'bill',
      kind: t('고지서'),
      name: t('아파트 관리비'),
      lines: [
        ['관리비 납입 고지서'],
        ['101동 1203호'],
        ['일반관리비 88,400원 / 난방비 96,150원 / 수도료 21,930원'],
        ['납부하실 금액: ', mark('amount', 0, '206,480원')],
        ['납부 마감일: ', mark('due', 0, formatDate(bill, 'ko'))],
        ['기한 내 ', mark('todo', 0, '관리비를 납부'), '하지 않으면 연체료가 부과됩니다.'],
      ],
      items: [{ todo: t('관리비 납부'), due: bill, time: '', supplies: [], amount: 206480 }],
    },
    {
      id: 'sms',
      kind: t('문자'),
      name: t('건강검진 예약'),
      lines: [
        ['[Web발신] 튼튼내과 예약 안내'],
        [mark('due', 0, `${formatDate(checkup, 'ko')} 오전 9시`), ' ', mark('todo', 0, '건강검진'), ' 예약되었습니다.'],
        ['전날 밤 9시부터 금식해 주세요.'],
        [mark('supplies', 0, '신분증, 문진표'), '를 지참해 주세요.'],
      ],
      items: [{ todo: t('건강검진 받기'), due: checkup, time: '09:00', supplies: [t('신분증'), t('문진표')], amount: null }],
    },
  ];
}

function makeInitialEntries() {
  const base = { time: '', amount: null, done: false, shared: everyone, source: null };
  const supplies = (...names) => names.map((name) => ({ name, done: false }));
  return [
    { ...base, id: 'e1', todo: t('방과후 수업 신청서 제출'), due: today(), supplies: supplies(t('신청서'), t('통장 사본')), owner: 'me' },
    { ...base, id: 'e2', todo: t('전기요금 납부'), due: workday(2), supplies: [], amount: 48720, owner: 'jihun' },
    { ...base, id: 'e3', todo: t('독감 예방접종'), due: workday(4), time: '16:00', supplies: supplies(t('아기수첩'), t('건강보험증')), owner: 'seoyeon' },
    { ...base, id: 'e4', todo: t('자동차 검사 받기'), due: workday(20), supplies: supplies(t('자동차등록증')), amount: 54000, owner: 'jihun', shared: ['me', 'jihun'] },
  ];
}

export function makeDemoCalendars() {
  const me = initialMembers[0];
  const base = { time: '', amount: null, done: false, supplies: [], owner: 'me', source: null };
  return [
    { id: 'family', name: t('가족 캘린더'), kind: 'family', meId: 'me', members: initialMembers, entries: makeInitialEntries() },
    {
      id: 'mine', name: t('나만의 캘린더'), kind: 'me', meId: 'me', members: [me],
      entries: [{ ...base, id: 'p1', todo: t('도서관 책 반납'), due: workday(3), shared: ['me'] }],
    },
    {
      id: 'couple', name: t('커플 캘린더'), kind: 'couple', meId: 'me', members: [me, { id: 'minjun', name: t('민준'), color: COLORS[4] }],
      entries: [{ ...base, id: 'c1', todo: t('기념일 저녁 예약'), due: workday(9), time: '19:00', shared: ['me', 'minjun'] }],
    },
  ];
}
