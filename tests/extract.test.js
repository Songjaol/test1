import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { onRequest } from '../functions/api/extract';

const env = { OPENAI_API_KEY: 'test-key', SUPABASE_URL: '' };
const withLogin = { ...env, SUPABASE_URL: 'https://db.test', SUPABASE_KEY: 'pub' };
const image = { name: 'a.jpg', dataUrl: 'data:image/jpeg;base64,AAAA' };
const item = { todo: '납부', due: '2027-01-08', time: '09:00', supplies: ['신분증'], amount: 1000, evidence: {} };

const call = (body, { headers = {}, method = 'POST', env: e = env } = {}) =>
  onRequest({
    env: e,
    request: { method, headers: new Headers(headers), text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) },
  });
const reply = (content, extra = {}) =>
  Response.json({ status: 'completed', output: [{ type: 'reasoning' }, { type: 'message', content: [content] }], ...extra });
const answer = (items) => reply({ type: 'output_text', text: JSON.stringify({ items }) });

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('이미지를 보내고 추출 결과를 돌려준다', async () => {
  fetch.mockResolvedValue(answer([item]));
  const response = await call(image, { headers: { 'sec-fetch-site': 'same-origin' } });
  expect(await response.json()).toEqual({ items: [item] });
  const sent = JSON.parse(fetch.mock.calls[0][1].body);
  expect(sent.input[1].content[1]).toMatchObject({ type: 'input_image', image_url: image.dataUrl });
  expect(sent.store).toBe(false);
});

test('영어 화면에서 보내면 할 일은 영어로, 근거는 원문으로 요청한다', async () => {
  fetch.mockImplementation(async () => answer([]));
  await call({ ...image, lang: 'en' });
  await call(image);
  const [english, korean] = fetch.mock.calls.map(([, options]) => JSON.parse(options.body));
  const todo = (body) => body.text.format.schema.properties.items.items.properties.todo.description;
  expect(todo(english)).toContain('영어');
  expect(english.input[0].content).toContain('evidence는 번역하지 않고');
  expect(todo(korean)).toContain('한국어');
  expect(korean.input[0].content).not.toContain('영어');
});

test('PDF는 input_file로 보낸다', async () => {
  fetch.mockResolvedValue(answer([]));
  const dataUrl = 'data:application/pdf;base64,AAAA';
  await call({ name: 'a.pdf', dataUrl });
  expect(JSON.parse(fetch.mock.calls[0][1].body).input[1].content[1]).toEqual({ type: 'input_file', filename: 'a.pdf', file_data: dataUrl });
});

test('잘못된 날짜, 시간, 금액은 비운다', async () => {
  fetch.mockResolvedValue(answer([{ ...item, due: '2027-02-30', time: '25:00', amount: -5 }, { ...item, todo: ' ' }]));
  const { items } = await (await call(image)).json();
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ due: '', time: '', amount: null });
});

test.each([
  ['GET 요청', image, { method: 'GET' }, 405],
  ['다른 사이트의 요청', image, { headers: { 'sec-fetch-site': 'cross-site' } }, 403],
  ['키가 없음', image, { env: {} }, 503],
  ['깨진 JSON', '{', {}, 400],
  ['외부 이미지 주소', { dataUrl: 'https://example.com/a.jpg' }, {}, 400],
  ['너무 큰 파일', image, { headers: { 'content-length': '9000000' } }, 413],
])('%s은 OpenAI를 부르지 않고 거절한다', async (_, body, options, status) => {
  expect((await call(body, options)).status).toBe(status);
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  ['한도 초과', () => Response.json({ error: { code: 'rate_limit' } }, { status: 429 }), 503],
  ['인증 실패', () => Response.json({ error: { message: 'bad test-key' } }, { status: 401 }), 502],
  ['거부', () => reply({ type: 'refusal', refusal: 'no' }), 422],
  ['잘린 응답', () => reply({ type: 'output_text', text: '{' }, { status: 'incomplete' }), 422],
])('OpenAI %s 응답을 처리한다', async (_, make, status) => {
  fetch.mockResolvedValue(make());
  const response = await call(image);
  expect(response.status).toBe(status);
  expect(await response.text()).not.toContain('test-key');
});

test('로그인하지 않으면 추출하지 않는다', async () => {
  expect((await call(image, { env: withLogin })).status).toBe(401);
  expect(fetch).not.toHaveBeenCalled();
});

test('로그인한 사용자의 횟수를 줄인 뒤 추출한다', async () => {
  fetch.mockResolvedValueOnce(Response.json(19)).mockResolvedValueOnce(answer([item]));
  const response = await call(image, { env: withLogin, headers: { authorization: 'Bearer user-token' } });
  expect(response.status).toBe(200);
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('https://db.test/rest/v1/rpc/use_extraction');
  expect(options.headers).toMatchObject({ apikey: 'pub', Authorization: 'Bearer user-token' });
  expect(JSON.stringify(fetch.mock.calls[1])).not.toContain('user-token');
});

test.each([
  ['횟수를 다 씀', () => Response.json(-1), 429],
  ['만료된 로그인', () => Response.json({}, { status: 401 }), 401],
  ['데이터베이스 오류', () => Response.json({}, { status: 500 }), 503],
])('%s이면 OpenAI를 부르지 않는다', async (_, make, status) => {
  fetch.mockResolvedValue(make());
  const response = await call(image, { env: withLogin, headers: { authorization: 'Bearer t' } });
  expect(response.status).toBe(status);
  expect(fetch).toHaveBeenCalledTimes(1);
});
