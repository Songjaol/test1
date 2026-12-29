// 로그인하지 않은 체험 화면에 보이는 예시 데이터
import { addDays, formatDate, parseYmd, today } from './dates';

export const COLORS = ['#16161a', '#2f5bea', '#d6336c', '#0b7a5b', '#8a4fd3', '#b45309'];

const initialMembers = [
  { id: 'me', name: '나', color: COLORS[0] },
  { id: 'jihun', name: '지훈', color: COLORS[1] },
  { id: 'seoyeon', name: '서연', color: COLORS[2] },
];

const everyone = initialMembers.map((m) => m.id);

// 주말이면 다음 월요일로 미룬다.
function workday(n) {
  const ymd = addDays(today(), n);
  const day = parseYmd(ymd).getDay();
  return day === 6 ? addDays(ymd, 2) : day === 0 ? addDays(ymd, 1) : ymd;
}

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
      kind: '가정통신문',
      name: '현장체험학습 안내',
      lines: [
        ['학부모님 안녕하십니까. 3학년 현장체험학습을 아래와 같이 실시합니다.'],
        ['일시: ', mark('due', 1, `${formatDate(trip)} 오전 8시 30분`), '까지 등교'],
        ['장소: 국립과학관'],
        ['참가비: ', mark('amount', 0, '32,000원'), ' (스쿨뱅킹 납부)'],
        ['준비물: ', mark('supplies', 1, '도시락, 물, 돗자리, 필기도구')],
        [mark('todo', 0, '참가 동의서를 제출하고 참가비를 납부'), '해 주시기 바랍니다.'],
        ['제출 기한: ', mark('due', 0, formatDate(reply)), '까지'],
      ],
      items: [
        { todo: '체험학습 동의서 내고 참가비 납부', due: reply, time: '', supplies: ['참가 동의서'], amount: 32000 },
        { todo: '현장체험학습 등교', due: trip, time: '08:30', supplies: ['도시락', '물', '돗자리', '필기도구'], amount: null },
      ],
    },
    {
      id: 'bill',
      kind: '고지서',
      name: '아파트 관리비',
      lines: [
        ['관리비 납입 고지서'],
        ['101동 1203호'],
        ['일반관리비 88,400원 / 난방비 96,150원 / 수도료 21,930원'],
        ['납부하실 금액: ', mark('amount', 0, '206,480원')],
        ['납부 마감일: ', mark('due', 0, formatDate(bill))],
        ['기한 내 ', mark('todo', 0, '관리비를 납부'), '하지 않으면 연체료가 부과됩니다.'],
      ],
      items: [{ todo: '관리비 납부', due: bill, time: '', supplies: [], amount: 206480 }],
    },
    {
      id: 'sms',
      kind: '문자',
      name: '건강검진 예약',
      lines: [
        ['[Web발신] 튼튼내과 예약 안내'],
        [mark('due', 0, `${formatDate(checkup)} 오전 9시`), ' ', mark('todo', 0, '건강검진'), ' 예약되었습니다.'],
        ['전날 밤 9시부터 금식해 주세요.'],
        [mark('supplies', 0, '신분증, 문진표'), '를 지참해 주세요.'],
      ],
      items: [{ todo: '건강검진 받기', due: checkup, time: '09:00', supplies: ['신분증', '문진표'], amount: null }],
    },
  ];
}

function makeInitialEntries() {
  const base = { time: '', amount: null, done: false, shared: everyone, source: null };
  const supplies = (...names) => names.map((name) => ({ name, done: false }));
  return [
    { ...base, id: 'e1', todo: '방과후 수업 신청서 제출', due: today(), supplies: supplies('신청서', '통장 사본'), owner: 'me' },
    { ...base, id: 'e2', todo: '전기요금 납부', due: workday(2), supplies: [], amount: 48720, owner: 'jihun' },
    { ...base, id: 'e3', todo: '독감 예방접종', due: workday(4), time: '16:00', supplies: supplies('아기수첩', '건강보험증'), owner: 'seoyeon' },
    { ...base, id: 'e4', todo: '자동차 검사 받기', due: workday(20), supplies: supplies('자동차등록증'), amount: 54000, owner: 'jihun', shared: ['me', 'jihun'] },
  ];
}

export function makeDemoCalendars() {
  const me = initialMembers[0];
  const base = { time: '', amount: null, done: false, supplies: [], owner: 'me', source: null };
  return [
    { id: 'family', name: '가족 캘린더', kind: 'family', meId: 'me', members: initialMembers, entries: makeInitialEntries() },
    {
      id: 'mine', name: '나만의 캘린더', kind: 'me', meId: 'me', members: [me],
      entries: [{ ...base, id: 'p1', todo: '도서관 책 반납', due: workday(3), shared: ['me'] }],
    },
    {
      id: 'couple', name: '커플 캘린더', kind: 'couple', meId: 'me', members: [me, { id: 'minjun', name: '민준', color: COLORS[4] }],
      entries: [{ ...base, id: 'c1', todo: '기념일 저녁 예약', due: workday(9), time: '19:00', shared: ['me', 'minjun'] }],
    },
  ];
}
