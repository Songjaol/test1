// 화면 언어. 코드에는 한국어 문장을 그대로 적고, 영어는 src/en.js에서 그 문장을 키로 찾는다.
import { Fragment, createElement } from 'react';
import en from './en';

const KEY = 'family-notice-lang';

function detect() {
  // 외국인에게 바로 보내 줄 수 있는 주소: /app?lang=en
  const url = new URL(window.location.href);
  const asked = url.searchParams.get('lang');
  if (asked === 'ko' || asked === 'en') {
    localStorage.setItem(KEY, asked);
    url.searchParams.delete('lang');
    window.history.replaceState(null, '', url);
    return asked;
  }
  const saved = localStorage.getItem(KEY);
  if (saved) return saved;
  // 검색 로봇은 영어 브라우저로 들어오지만, 검색 결과에는 한국어 화면이 나와야 한다.
  if (/bot|yeti/i.test(navigator.userAgent)) return 'ko';
  return navigator.language?.startsWith('ko') ? 'ko' : 'en';
}

// 페이지를 여는 동안 바뀌지 않는다. 바꾸면 새로 연다.
export const lang = detect();

// 영어판이 있는 사이트 페이지의 주소
export const sitePath = (path) => (lang === 'en' ? `/en${path}` : path);

export function setLang(next) {
  localStorage.setItem(KEY, next);
  window.location.reload();
}

function find(key, values) {
  const text = lang === 'en' ? en[key] ?? key : key;
  return typeof text === 'function' ? text(values) : text;
}

export const t = (key, values = {}) => find(key, values).replace(/\{(\w+)\}/g, (_, name) => values[name]);

// 문장 안에 링크 같은 요소를 넣을 때 쓴다.
export const tx = (key, values) =>
  find(key, values)
    .split(/\{(\w+)\}/)
    .map((part, i) => createElement(Fragment, { key: i }, i % 2 ? values[part] : part));

export const money = (amount) => (lang === 'en' ? `₩${amount.toLocaleString('en-US')}` : `${amount.toLocaleString('ko-KR')}원`);
