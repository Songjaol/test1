// 이 기기의 마감 알림. 켠 기기마다 따로 받는다. 보내는 쪽은 functions/api/notify.js에 있다.
import { PUSH_KEY } from '../shared/push';
import { fromBase64url } from '../shared/webpush';
import * as db from './db';
import { t } from './i18n';

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function subscription() {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return (await registration?.pushManager.getSubscription()) ?? null;
}

function save(sub) {
  const { endpoint, keys } = sub.toJSON();
  return db.savePush(endpoint, keys.p256dh, keys.auth);
}

// 'on' | 'off' | 'blocked' | 'ios' | 'unsupported'
export async function pushState() {
  if (!supported()) return /iPhone|iPad/.test(navigator.userAgent) ? 'ios' : 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const sub = await subscription();
  if (!sub || Notification.permission !== 'granted') return 'off';
  await save(sub); // 서버에서 지워졌거나 다른 계정으로 바뀐 경우를 맞춘다.
  return 'on';
}

export async function enablePush() {
  // 버튼을 누른 직후에 물어봐야 하는 브라우저가 있어 가장 먼저 부른다.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  let sub;
  try {
    // 알림 서비스에 연결되지 않으면 끝없이 기다리는 브라우저가 있다.
    sub = await Promise.race([
      registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromBase64url(PUSH_KEY) }),
      new Promise((_, reject) => { setTimeout(() => reject(new Error('timeout')), 20_000); }),
    ]);
  } catch (error) {
    throw new Error(t('이 브라우저에서 알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.'), { cause: error });
  }
  try {
    await save(sub);
  } catch (error) {
    await sub.unsubscribe();
    throw error;
  }
  return 'on';
}

export async function disablePush() {
  if (!supported()) return;
  const sub = await subscription();
  if (!sub) return;
  try {
    await db.removePush(sub.endpoint);
  } finally {
    await sub.unsubscribe(); // 서버에 연결하지 못해도 이 기기로는 더 오지 않는다.
  }
}
