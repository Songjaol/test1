export const KINDS = [
  { id: 'me', label: '나만', name: '나만의 캘린더', hint: '나만 볼 수 있고 다른 사람을 초대할 수 없어요.' },
  { id: 'family', label: '가족', name: '가족 캘린더', hint: '가족을 초대해 함께 봐요.' },
  { id: 'couple', label: '커플', name: '커플 캘린더', hint: '둘이 함께 볼 일정을 모아요.' },
  { id: 'group', label: '모임', name: '모임 캘린더', hint: '친구, 동아리처럼 필요한 사람끼리 써요.' },
];

// 마지막으로 보던 캘린더를 이 기기에 기억한다.
const KEY = 'family-notice-calendar';
export const lastCalendar = () => localStorage.getItem(KEY);
export const rememberCalendar = (id) => localStorage.setItem(KEY, id);
