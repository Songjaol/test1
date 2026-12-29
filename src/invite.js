// 초대 코드는 서버 기록에 남지 않도록 주소의 # 뒤에 넣고, 가입과 메일 확인을 거치는 동안 브라우저에 보관한다.
const KEY = 'family-notice-invite';

export const inviteLink = (code) => `${window.location.origin}/app#invite=${code}`;

export function readInvite() {
  const code = window.location.hash.match(/^#invite=([0-9a-f]{64})$/)?.[1];
  if (code) {
    localStorage.setItem(KEY, code);
    window.history.replaceState(null, '', window.location.pathname);
  }
  return localStorage.getItem(KEY);
}

export const clearInvite = () => localStorage.removeItem(KEY);
