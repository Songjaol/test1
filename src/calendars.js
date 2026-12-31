import { t } from './i18n';

export const KINDS = [
  { id: 'me', label: t('나만'), name: t('나만의 캘린더'), hint: t('나만 볼 수 있고 다른 사람을 초대할 수 없어요.') },
  { id: 'family', label: t('가족'), name: t('가족 캘린더'), hint: t('가족을 초대해 함께 봐요.') },
  { id: 'couple', label: t('커플'), name: t('커플 캘린더'), hint: t('둘이 함께 볼 일정을 모아요.') },
  { id: 'group', label: t('모임'), name: t('모임 캘린더'), hint: t('친구, 동아리처럼 필요한 사람끼리 써요.') },
];

// 마지막으로 보던 캘린더를 이 기기에 기억한다.
const KEY = 'family-notice-calendar';
export const lastCalendar = () => localStorage.getItem(KEY);
export const rememberCalendar = (id) => localStorage.setItem(KEY, id);
