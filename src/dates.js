// 날짜는 모두 현지 시간 기준 'YYYY-MM-DD' 문자열로 다룬다.
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function toYmd(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function parseYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const today = () => toYmd(new Date());

export function addDays(ymd, n) {
  const date = parseYmd(ymd);
  date.setDate(date.getDate() + n);
  return toYmd(date);
}

export function daysUntil(ymd) {
  return Math.round((parseYmd(ymd) - parseYmd(today())) / 86400000);
}

export function formatDate(ymd) {
  const d = parseYmd(ymd);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAYS[d.getDay()]})`;
}

export function dDay(ymd) {
  const n = daysUntil(ymd);
  if (n === 0) return '오늘';
  return n > 0 ? `D-${n}` : `${-n}일 지남`;
}

// 일요일부터 시작하는 달력 칸. 해당 월이 아닌 날도 채워서 돌려준다.
export function monthCells(year, month) {
  const first = new Date(year, month, 1);
  const total = Math.ceil((first.getDay() + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => toYmd(new Date(year, month, 1 - first.getDay() + i)));
}
