// @vitest-environment node
import { Buffer } from 'node:buffer';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { onRequest, reminderText, reminderToken } from '../functions/api/notify';
import { encrypt, vapidHeader } from '../shared/webpush';

function device() {
  const ecdh = createECDH('prime256v1');
  const auth = randomBytes(16);
  return { ecdh, auth, keys: { p256dh: ecdh.generateKeys('base64url'), auth: auth.toString('base64url') } };
}
// 브라우저가 하는 복호화(RFC 8291)를 Node의 암호 기능으로 따로 구현해 확인한다.
function decrypt({ ecdh, auth }, body) {
  const data = Buffer.from(body);
  const salt = data.subarray(0, 16);
  const sender = data.subarray(21, 21 + data[20]);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), sender]);
  const secret = Buffer.from(hkdfSync('sha256', ecdh.computeSecret(sender), auth, info, 32));
  const key = Buffer.from(hkdfSync('sha256', secret, salt, 'Content-Encoding: aes128gcm\0', 16));
  const iv = Buffer.from(hkdfSync('sha256', secret, salt, 'Content-Encoding: nonce\0', 12));
  const sealed = data.subarray(21 + data[20]);
  const aes = createDecipheriv('aes-128-gcm', key, iv);
  aes.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([aes.update(sealed.subarray(0, -16)), aes.final()]);
  expect(plain.at(-1)).toBe(2);
  return plain.subarray(0, -1).toString();
}

const server = createECDH('prime256v1');
const publicKey = server.generateKeys('base64url');
const secret = server.getPrivateKey();
const privateKey = Buffer.concat([Buffer.alloc(32 - secret.length), secret]).toString('base64url');
const env = { VAPID_PRIVATE_KEY: privateKey, SUPABASE_URL: 'https://db.test', SUPABASE_KEY: 'pub' };
const call = (method = 'POST', e = env) => onRequest({ request: { method }, env: e });

vi.mock('../shared/push.js', () => ({ get PUSH_KEY() { return publicKey; } }));
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('암호화한 알림을 기기에서만 풀 수 있다', async () => {
  const phone = device();
  const body = await encrypt('오늘 마감 1건', phone.keys);
  expect(decrypt(phone, body)).toBe('오늘 마감 1건');
  expect(() => decrypt(device(), body)).toThrow();
});

test('서명에 푸시 서비스 주소와 만료 시각을 넣는다', async () => {
  const now = 1_800_000_000_000;
  const header = await vapidHeader('https://fcm.googleapis.com/fcm/send/x', { publicKey, privateKey, subject: 'https://a.test' }, now);
  const [, head, claims, signature] = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=/);
  expect(JSON.parse(Buffer.from(claims, 'base64url'))).toEqual({
    aud: 'https://fcm.googleapis.com', exp: now / 1000 + 43200, sub: 'https://a.test',
  });
  const raw = Buffer.from(publicKey, 'base64url');
  const jwk = { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') };
  const key = { key: createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' };
  expect(verify('sha256', Buffer.from(`${head}.${claims}`), key, Buffer.from(signature, 'base64url'))).toBe(true);
});

test('제목에 건수를, 본문에 할 일 이름을 쓴다', () => {
  expect(reminderText({ today: 2, tomorrow: 3, todos: ['가', '나', '다'] })).toEqual({
    title: '오늘 마감 2건, 내일 마감 3건', body: '가\n나\n다\n외 2건',
  });
  expect(reminderText({ today: 0, tomorrow: 1, todos: ['가'] })).toEqual({ title: '내일 마감 1건', body: '가' });
});

test('대상 기기에 보내고 없어진 기기는 지운다', async () => {
  const [phone, old] = [device(), device()];
  const to = (d, path) => ({ endpoint: `https://fcm.googleapis.com/${path}`, ...d.keys, today: 1, tomorrow: 0, todos: ['우유값'] });
  fetch.mockImplementation(async (url) => {
    if (url.endsWith('take_reminders')) return Response.json([to(phone, 'ok'), to(old, 'gone')]);
    return new Response(null, { status: url.endsWith('gone') ? 410 : 201 });
  });
  expect(await (await call()).json()).toEqual({ sent: 1, failed: 1 });
  const sent = fetch.mock.calls.find(([url]) => url.endsWith('/ok'))[1];
  expect(JSON.parse(decrypt(phone, sent.body))).toEqual({ title: '오늘 마감 1건', body: '우유값' });
  const [url, drop] = fetch.mock.calls.at(-1);
  expect(url).toBe('https://db.test/rest/v1/rpc/drop_push');
  expect(JSON.parse(drop.body)).toEqual({ token: await reminderToken(privateKey), endpoints: ['https://fcm.googleapis.com/gone'] });
  for (const [, options] of fetch.mock.calls) expect(JSON.stringify(options)).not.toContain(privateKey);
});

test('설정이 없거나 데이터베이스가 거절하면 보내지 않는다', async () => {
  expect((await call('GET')).status).toBe(405);
  expect((await call('POST', {})).status).toBe(503);
  fetch.mockResolvedValue(new Response(null, { status: 400 }));
  expect((await call()).status).toBe(502);
  expect(fetch).toHaveBeenCalledTimes(1);
});
