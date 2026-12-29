// Supabase 대시보드의 Project URL과 Publishable key(sb_publishable_...).
// 브라우저에 공개되는 값이라 커밋해도 된다. 데이터는 supabase/migrations의 RLS 정책이 지킨다.
// Secret key(sb_secret_...)나 service_role 키는 절대 넣지 않는다.
export const SUPABASE_URL = 'https://pwysuwtoruylyyaumfbh.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_5iHJnF_K_JZ2vDaErmUdkg_gpQ5trBd';

// Supabase에 custom:naver 로그인을 만들고 시험한 뒤 true로 바꾸면 버튼이 나온다.
export const NAVER_LOGIN = false;
