import { beforeEach, expect, test, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { extractItems } from './extract';

vi.mock('./supabase', () => ({ supabase: null }));
vi.mock('./extract', () => ({ extractItems: vi.fn() }));

beforeEach(() => {
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
  extractItems.mockReset();
});

const upload = (user) =>
  user.upload(screen.getByLabelText('파일 올리기'), new File(['x'], 'notice.png', { type: 'image/png' }));

test('예시 안내문에서 뽑은 할 일을 캘린더에 넣는다', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: /현장체험학습 안내/ }));
  expect(screen.getByDisplayValue('32,000')).toBeInTheDocument();
  expect(screen.getByDisplayValue('도시락, 물, 돗자리, 필기도구')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '2건 캘린더에 넣기' }));
  expect(screen.getByRole('status')).toHaveTextContent('2건을 캘린더에 넣었어요.');
  expect(screen.getByRole('button', { name: '체험학습 동의서 내고 참가비 납부' })).toBeInTheDocument();
});

test('올린 파일에서 추출한 내용을 근거와 함께 보여준다', async () => {
  const user = userEvent.setup();
  extractItems.mockResolvedValue([
    { todo: '우유값 납부', due: '2027-01-08', time: '', supplies: [], amount: 21000, evidence: { amount: '우유값 21,000원' } },
  ]);
  render(<App />);
  await upload(user);
  expect(await screen.findByDisplayValue('우유값 납부')).toBeInTheDocument();
  expect(screen.getByText('원문: “우유값 21,000원”')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '1건 캘린더에 넣기' }));
  expect(screen.getByRole('button', { name: '우유값 납부' })).toBeInTheDocument();
});

test('올린 원본을 눌러 크게 보고 닫는다', async () => {
  const user = userEvent.setup();
  extractItems.mockResolvedValue([{ todo: '신청서 제출', due: '2027-01-08' }]);
  render(<App />);
  await upload(user);
  await screen.findByDisplayValue('신청서 제출');
  await user.click(screen.getByRole('button', { name: '원본 크게 보기' }));
  const viewer = screen.getByRole('dialog', { name: 'notice.png 크게 보기' });
  await user.click(within(viewer).getByRole('button', { name: '눌러서 확대' }));
  expect(within(viewer).getByText('200%')).toBeInTheDocument();
  await user.click(within(viewer).getByRole('button', { name: '닫기' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByDisplayValue('신청서 제출')).toBeInTheDocument();
});

test('추출에 실패하면 다시 시도하거나 직접 적을 수 있다', async () => {
  const user = userEvent.setup();
  extractItems.mockRejectedValueOnce(new Error('서버에 연결하지 못했어요.'));
  extractItems.mockResolvedValueOnce([{ todo: '신청서 제출', due: '2027-01-08' }]);
  render(<App />);
  await upload(user);
  expect(await screen.findByRole('alert')).toHaveTextContent('서버에 연결하지 못했어요.');
  expect(screen.getByLabelText('할 일')).toHaveValue('');
  await user.click(screen.getByRole('button', { name: '다시 시도' }));
  expect(await screen.findByDisplayValue('신청서 제출')).toBeInTheDocument();
});

test('읽는 중에 돌아가면 늦게 온 결과를 무시한다', async () => {
  const user = userEvent.setup();
  let finish;
  extractItems.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  render(<App />);
  await upload(user);
  await user.click(screen.getByRole('button', { name: /돌아가기/ }));
  await act(async () => finish([{ todo: '늦은 결과', due: '2027-01-08' }]));
  expect(screen.queryByDisplayValue('늦은 결과')).not.toBeInTheDocument();
  expect(screen.getByLabelText('파일 올리기')).toBeInTheDocument();
});

test('할 일을 수정하고 삭제한다', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: '전기요금 납부' }));
  const amount = screen.getByLabelText('금액 (원)');
  await user.clear(amount);
  await user.type(amount, '50000');
  await user.click(screen.getByRole('button', { name: '저장' }));
  const row = screen.getByRole('button', { name: '전기요금 납부' }).closest('li');
  expect(within(row).getByText('50,000원')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '전기요금 납부' }));
  await user.click(screen.getByRole('button', { name: '삭제' }));
  expect(screen.queryByRole('button', { name: '전기요금 납부' })).not.toBeInTheDocument();
});

test('직접 추가하고 검색하고 홈으로 돌아간다', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: '직접 추가' }));
  await user.type(screen.getByLabelText('할 일'), '세탁소 들르기');
  await user.type(screen.getByLabelText('마감일'), '2027-03-02');
  await user.click(screen.getByRole('button', { name: '1건 캘린더에 넣기' }));
  await user.click(screen.getByRole('button', { name: '가족 알림장 홈으로' }));
  await user.type(screen.getByLabelText('할 일 검색'), '세탁소');
  expect(screen.getByRole('button', { name: '세탁소 들르기' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '전기요금 납부' })).not.toBeInTheDocument();
});

test('끝낸 일은 접혀 있다가 누르면 보인다', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByLabelText('전기요금 납부 완료'));
  expect(screen.queryByRole('button', { name: '전기요금 납부' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '보기' }));
  expect(screen.getByRole('button', { name: '전기요금 납부' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '되돌리기' }));
  expect(screen.getByLabelText('전기요금 납부 완료')).not.toBeChecked();
});

test('캘린더마다 할 일과 멤버가 따로 있다', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: '커플 캘린더' }));
  expect(screen.getByRole('button', { name: '기념일 저녁 예약' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '전기요금 납부' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '멤버' }));
  expect(screen.getByRole('heading', { name: '민준' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '지훈' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '나만의 캘린더' }));
  expect(screen.queryByLabelText('멤버 추가')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '할 일' }));
  await user.click(screen.getByRole('button', { name: '직접 추가' }));
  await user.type(screen.getByLabelText('할 일'), '비밀 선물 사기');
  await user.type(screen.getByLabelText('마감일'), '2027-03-02');
  await user.click(screen.getByRole('button', { name: '1건 캘린더에 넣기' }));
  expect(screen.getByRole('button', { name: '비밀 선물 사기' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '가족 캘린더' }));
  await user.click(screen.getByRole('button', { name: '할 일' }));
  expect(screen.queryByRole('button', { name: '비밀 선물 사기' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: '전기요금 납부' })).toBeInTheDocument();
});
