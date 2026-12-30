// POST /api/notify -> { sent, failed }
// Supabase의 pg_cron이 매일 아침 8시대에 1분마다 부른다. 보낼 시간과 대상, 하루 한 번 제한은
// take_reminders가 정하므로 다른 사람이 불러도 알림이 더 나가지 않는다.
import { PUSH_KEY } from '../../shared/push.js';
import { SUPABASE_KEY, SUPABASE_URL } from '../../shared/supabase.js';
import { encrypt, vapidHeader } from '../../shared/webpush.js';

const SITE = 'https://gajokcal.com';
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// 데이터베이스는 이 값의 해시만 알고 있다. 비밀 키 자체는 Cloudflare 밖으로 보내지 않는다.
export async function reminderToken(privateKey) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`reminders:${privateKey}`));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function reminderText({ today, tomorrow, todos }) {
  const title = [today && `오늘 마감 ${today}건`, tomorrow && `내일 마감 ${tomorrow}건`].filter(Boolean).join(', ');
  const more = today + tomorrow - todos.length;
  const lines = todos.map((todo) => (todo.length > 60 ? `${todo.slice(0, 60)}…` : todo));
  return { title, body: [...lines, ...(more > 0 ? [`외 ${more}건`] : [])].join('\n') };
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'POST 요청만 받을 수 있어요.' }, 405);
  if (!env.VAPID_PRIVATE_KEY) return json({ error: '알림 설정이 아직 끝나지 않았어요.' }, 503);

  const url = env.SUPABASE_URL ?? SUPABASE_URL;
  const key = env.SUPABASE_KEY ?? SUPABASE_KEY;
  const token = await reminderToken(env.VAPID_PRIVATE_KEY);
  async function rpc(name, args) {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({ token, ...args }),
    });
    if (!response.ok) throw new Error(`${name} status ${response.status}`);
    return response;
  }

  let reminders;
  try {
    reminders = await (await rpc('take_reminders')).json();
  } catch (error) {
    console.error('Reminder lookup failed', error.message);
    return json({ error: '알림 대상을 확인하지 못했어요.' }, 502);
  }

  const vapid = { publicKey: PUSH_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: SITE };
  const gone = [];
  const results = await Promise.all(
    reminders.map(async (reminder) => {
      try {
        const response = await fetch(reminder.endpoint, {
          method: 'POST',
          headers: {
            Authorization: await vapidHeader(reminder.endpoint, vapid),
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            TTL: '43200', // 휴대폰이 꺼져 있으면 저녁까지만 기다린다.
          },
          signal: AbortSignal.timeout(10_000),
          body: await encrypt(JSON.stringify(reminderText(reminder)), reminder),
        });
        if (response.status === 404 || response.status === 410) gone.push(reminder.endpoint);
        // 할 일과 기기 주소가 로그에 남지 않도록 상태만 기록한다.
        else if (!response.ok) console.error('Push rejected', new URL(reminder.endpoint).host, response.status);
        return response.ok;
      } catch (error) {
        console.error('Push failed', error.name);
        return false;
      }
    })
  );
  if (gone.length) await rpc('drop_push', { endpoints: gone }).catch((error) => console.error(error.message));
  const sent = results.filter(Boolean).length;
  return json({ sent, failed: results.length - sent });
}
