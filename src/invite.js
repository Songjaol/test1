// 초대 코드는 서버 기록에 남지 않도록 주소의 # 뒤에 넣고, 가입과 메일 확인을 거치는 동안만 브라우저에 보관한다.
const KEY = 'family-notice-invite';
const MINE = 'family-notice-my-invites';
const KEEP = 60 * 60 * 1000; // 그 뒤에는 링크를 다시 열면 된다.

export const inviteLink = (code) => `${window.location.origin}/app#invite=${code}`;

function parse(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // 기한 없이 저장하던 이전 형식
  }
}

// { code, opened }: opened는 방금 링크를 눌러 들어왔는지를 뜻한다.
export function readInvite(now = Date.now()) {
  const code = window.location.hash.match(/^#invite=([0-9a-f]{64})$/)?.[1];
  if (code) {
    localStorage.setItem(KEY, JSON.stringify({ code, at: now }));
    window.history.replaceState(null, '', window.location.pathname);
    return { code, opened: true };
  }
  const saved = parse(KEY);
  if (saved?.code && now - saved.at < KEEP) return { code: saved.code, opened: false };
  clearInvite();
  return { code: null, opened: false };
}

export const clearInvite = () => localStorage.removeItem(KEY);

// 내가 만든 링크를 시험 삼아 열었을 때 나에게 참여하라고 묻지 않기 위해 기억한다.
export function rememberMyInvite(userId, code) {
  localStorage.setItem(MINE, JSON.stringify([...(parse(MINE) ?? []), `${userId}:${code}`].slice(-30)));
}
export const isMyInvite = (userId, code) => (parse(MINE) ?? []).includes(`${userId}:${code}`);
