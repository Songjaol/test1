import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import AuthScreen from './components/AuthScreen';
import { supabase } from './supabase';

vi.mock('../shared/turnstile', () => ({ TURNSTILE_KEY: 'site-key' }));
vi.mock('./social', () => ({ loadProviders: async () => [], signInWith: vi.fn() }));
vi.mock('./supabase', () => ({
  supabase: { auth: { signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn() } },
}));

let widget;
beforeEach(() => {
  window.turnstile = {
    render: vi.fn((box, options) => {
      widget = options;
      return 'id';
    }),
    remove: vi.fn(),
  };
});
afterEach(() => {
  delete window.turnstile;
  vi.clearAllMocks();
});

const button = (name) => screen.getByRole('button', { name });
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const open = async (props) => {
  render(<AuthScreen onDone={vi.fn()} {...props} />);
  await waitFor(() => expect(window.turnstile.render).toHaveBeenCalled());
};

test('로봇 확인이 끝나야 로그인할 수 있고, 실패하면 새 토큰을 받는다', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials' } });
  await open();
  type('이메일', 'a@example.com');
  type('비밀번호', 'password1');
  expect(button('로그인')).toBeDisabled();
  act(() => widget.callback('token-1'));
  fireEvent.click(button('로그인'));
  await screen.findByText('이메일이나 비밀번호가 맞지 않아요.');
  expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
    email: 'a@example.com', password: 'password1', options: { captchaToken: 'token-1' },
  });
  await waitFor(() => expect(window.turnstile.render).toHaveBeenCalledTimes(2));
  expect(window.turnstile.remove).toHaveBeenCalledWith('id');
  expect(button('로그인')).toBeDisabled();
});

test('가입과 비밀번호 찾기에도 토큰을 보낸다', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: {}, error: { code: 'weak_password' } });
  supabase.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  await open({ start: 'signup' });
  type('이메일', 'a@example.com');
  type('비밀번호 (8자 이상)', 'password1');
  fireEvent.click(screen.getByRole('checkbox'));
  act(() => widget.callback('token-1'));
  fireEvent.click(button('가입하기'));
  await screen.findByText('더 길거나 복잡한 비밀번호를 써 주세요.');
  expect(supabase.auth.signUp.mock.calls[0][0].options).toMatchObject({ captchaToken: 'token-1' });

  fireEvent.click(button('로그인하기'));
  fireEvent.click(button('비밀번호를 잊었어요'));
  await waitFor(() => expect(window.turnstile.render).toHaveBeenCalledTimes(2));
  act(() => widget.callback('token-2'));
  fireEvent.click(button('재설정 메일 받기'));
  await screen.findByRole('status');
  expect(supabase.auth.resetPasswordForEmail.mock.calls[0][1]).toMatchObject({ captchaToken: 'token-2' });
});

test('로봇 확인을 불러오지 못하면 안내하고 버튼은 막지 않는다', async () => {
  await open();
  act(() => widget['error-callback']());
  expect(screen.getByRole('status')).toHaveTextContent('로봇 확인을 불러오지 못했어요.');
  expect(button('로그인')).toBeEnabled();
});

test('새 비밀번호를 정할 때는 로봇 확인을 하지 않는다', () => {
  render(<AuthScreen start="newPassword" onDone={vi.fn()} />);
  expect(window.turnstile.render).not.toHaveBeenCalled();
  expect(button('비밀번호 바꾸기')).toBeEnabled();
});
