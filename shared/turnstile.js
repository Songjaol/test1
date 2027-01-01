// Cloudflare Turnstile의 Site key(공개 값). 비워 두면 로봇 확인 없이 동작한다.
// Secret key는 여기가 아니라 Supabase 대시보드(Authentication의 Bot and Abuse Protection)에만 넣는다.
// Supabase에서 CAPTCHA를 켜기 전에 이 값을 먼저 배포해야 한다. 순서가 바뀌면 이메일 로그인이 모두 막힌다.
export const TURNSTILE_KEY = '0x4AAAAAAHMsrALHLhDcJaLT';
