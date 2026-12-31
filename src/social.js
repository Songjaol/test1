import { SUPABASE_KEY, SUPABASE_URL, supabase } from './supabase';
import { NAVER_LOGIN } from '../shared/supabase';
import { lang, t } from './i18n';

// 외국인은 카카오와 네이버 계정이 없는 경우가 많아 영어 화면에서는 Google을 먼저 보여 준다.
const ORDER = lang === 'en' ? ['google', 'kakao', 'naver'] : ['kakao', 'naver', 'google'];
const PROVIDERS = [
  // 이메일 권한은 카카오 비즈 앱만 쓸 수 있고 필요하지도 않아서 닉네임만 요청한다.
  { id: 'kakao', label: t('카카오로 계속하기'), provider: 'kakao', options: { queryParams: { scope: 'profile_nickname' } } },
  { id: 'naver', label: t('네이버로 계속하기'), provider: 'custom:naver' },
  { id: 'google', label: t('Google 계정으로 계속하기'), provider: 'google', options: { queryParams: { prompt: 'select_account' } } },
].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

// Supabase에서 켜 둔 로그인만 돌려준다. 네이버는 사용자 지정 로그인이라 목록에 나오지 않아 따로 표시한다.
export async function loadProviders() {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    const { external } = await response.json();
    return PROVIDERS.filter(({ id }) => (id === 'naver' ? NAVER_LOGIN : external[id]));
  } catch {
    return []; // 이메일 로그인은 계속 쓸 수 있다.
  }
}

export const signInWith = ({ provider, options }) =>
  supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/app`, ...options } });

// 소셜 로그인을 취소하거나 실패하면 주소에 붙어 돌아오는 오류를 읽고 주소를 정리한다.
export function readLoginError() {
  const params = new URLSearchParams(`${window.location.hash.slice(1)}&${window.location.search.slice(1)}`);
  if (!params.has('error')) return '';
  window.history.replaceState(null, '', window.location.pathname);
  if (params.get('error') === 'access_denied' && !params.has('error_code')) return t('로그인을 취소했어요.');
  if (params.get('error_code') === 'otp_expired') return t('메일의 링크가 만료됐거나 이미 사용됐어요. 다시 요청해 주세요.');
  return t('로그인하지 못했어요. 다시 시도하거나 다른 방법으로 로그인해 주세요.');
}
