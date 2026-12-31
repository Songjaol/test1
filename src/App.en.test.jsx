import { beforeEach, expect, test, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('./supabase', () => ({ supabase: null }));

// 언어는 모듈을 처음 불러올 때 정해지므로 시험마다 새로 불러온다.
async function open({ saved, path = '/app', language = 'en-US', agent } = {}) {
  vi.resetModules();
  localStorage.clear();
  if (saved) localStorage.setItem('family-notice-lang', saved);
  window.history.replaceState(null, '', path);
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
  if (agent) vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
  return import('./i18n');
}

beforeEach(() => vi.restoreAllMocks());

test.each([
  ['한국어 브라우저', { language: 'ko-KR' }, 'ko'],
  ['다른 언어 브라우저', { language: 'vi-VN' }, 'en'],
  ['직접 고른 언어', { language: 'en-US', saved: 'ko' }, 'ko'],
  ['주소로 받은 언어', { language: 'ko-KR', saved: 'ko', path: '/app?lang=en' }, 'en'],
  ['검색 로봇', { agent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }, 'ko'],
])('%s에 맞는 언어로 연다', async (_, options, expected) => {
  expect((await open(options)).lang).toBe(expected);
});

test('주소의 lang만 지우고 초대 코드는 남긴다', async () => {
  await open({ path: '/app?lang=en#invite=abc' });
  expect(window.location.search).toBe('');
  expect(window.location.hash).toBe('#invite=abc');
});

test('영어 화면에서 한국어 예시 문서를 영어 할 일로 넣는다', async () => {
  await open();
  const { default: App } = await import('./App');
  const user = userEvent.setup();
  render(<App />);
  expect(screen.getByText('₩48,720', { selector: '.money' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Field trip/ }));
  expect(screen.getByText('32,000원')).toBeInTheDocument(); // 원문은 그대로
  expect(screen.getByDisplayValue('Hand in the field trip consent form and pay the fee')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add 2 tasks to calendar' }));
  expect(screen.getByRole('status')).toHaveTextContent('Added 2 tasks to the calendar.');
  const row = screen.getByRole('button', { name: 'Hand in the field trip consent form and pay the fee' }).closest('li');
  expect(within(row).getByText('₩32,000')).toBeInTheDocument();
});
