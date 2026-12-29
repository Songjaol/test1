// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest';
import { isMyInvite, readInvite, rememberMyInvite } from '../src/invite';

const code = 'a'.repeat(64);
const HOUR = 60 * 60 * 1000;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/app');
});

test('초대는 한 시간만 기억하고, 링크로 들어온 때만 opened이다', () => {
  window.location.hash = `#invite=${code}`;
  expect(readInvite(0)).toEqual({ code, opened: true });
  expect(window.location.hash).toBe('');
  expect(readInvite(HOUR - 1)).toEqual({ code, opened: false });
  expect(readInvite(HOUR)).toEqual({ code: null, opened: false });
  expect(readInvite(0).code).toBeNull();
});

test('기한 없이 저장된 이전 초대는 버린다', () => {
  localStorage.setItem('family-notice-invite', code);
  expect(readInvite().code).toBeNull();
});

test('내가 만든 초대는 내 계정에서만 알아본다', () => {
  rememberMyInvite('me', code);
  expect(isMyInvite('me', code)).toBe(true);
  expect(isMyInvite('other', code)).toBe(false);
});
