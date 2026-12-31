import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';

const code = readFileSync('public/consent.js', 'utf8');

// 방문자의 나라와 저장된 선택에 따라 실제로 불러오는 외부 코드를 돌려준다.
async function visit({ country, saved, gpc = false, app = false }) {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  localStorage.clear();
  if (saved) localStorage.setItem('cookie-consent', saved);
  vi.stubGlobal('fetch', vi.fn(async () => {
    if (!country) throw new Error('offline');
    return new Response(`fl=1\nloc=${country}\ntls=1\n`);
  }));
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: gpc, configurable: true });
  const script = document.createElement('script');
  Object.assign(script.dataset, { gtm: 'GTM-X' }, app ? {} : { clarity: 'c', ads: 'ca', ask: '1' });
  vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script);
  new Function(code)();
  await new Promise((resolve) => { setTimeout(resolve, 10); });
}
const loaded = () =>
  ['googletagmanager', 'clarity', 'googlesyndication'].filter((name) => document.head.querySelector(`script[src*="${name}"]`));
const press = (label) => [...document.querySelectorAll('#consent button')].find((b) => b.textContent === label).click();
const ALL = ['googletagmanager', 'clarity', 'googlesyndication'];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('한국에서는 묻지 않고 불러온다', async () => {
  await visit({ country: 'KR' });
  expect(loaded()).toEqual(ALL);
  expect(document.getElementById('consent')).toBeNull();
});

test.each([['DE', ['googletagmanager', 'clarity']], ['US', ALL], ['', ['googletagmanager', 'clarity']]])(
  '한국 밖(%s)에서는 동의하기 전에 아무것도 불러오지 않는다',
  async (country, after) => {
    await visit({ country });
    expect(loaded()).toEqual([]);
    press('동의');
    expect(loaded()).toEqual(after);
    expect(localStorage.getItem('cookie-consent')).toBe('yes');
  }
);

test('거부하면 불러오지 않고 다시 묻지 않는다', async () => {
  await visit({ country: 'DE' });
  press('거부');
  expect(loaded()).toEqual([]);
  await visit({ country: 'DE', saved: 'no' });
  expect(document.getElementById('consent')).toBeNull();
  await visit({ country: 'KR', saved: 'no' });
  expect(loaded()).toEqual([]);
});

test('추적 거부 신호를 보내면 한국에서도 불러오지 않는다', async () => {
  await visit({ country: 'KR', gpc: true });
  expect(loaded()).toEqual([]);
});

test('/app에서는 묻지 않고, 한국이거나 이미 동의했을 때 통계만 불러온다', async () => {
  await visit({ country: 'DE', app: true });
  expect([loaded(), document.getElementById('consent')]).toEqual([[], null]);
  await visit({ country: 'KR', app: true });
  expect(loaded()).toEqual(['googletagmanager']);
});
