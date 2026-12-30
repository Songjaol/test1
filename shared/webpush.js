// 웹 푸시 암호화(RFC 8291)와 보내는 쪽 서명(VAPID, RFC 8292). Workers와 Node의 Web Crypto만 쓴다.
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const utf8 = (text) => new TextEncoder().encode(text);

export const fromBase64url = (text) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
export const toBase64url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

function join(...parts) {
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

export async function encrypt(text, { p256dh, auth }) {
  const theirs = fromBase64url(p256dh);
  const pair = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirKey = await crypto.subtle.importKey('raw', theirs, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, pair.privateKey, 256));
  const secret = await hkdf(fromBase64url(auth), shared, join(utf8('WebPush: info\0'), theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await hkdf(salt, secret, utf8('Content-Encoding: aes128gcm\0'), 16);
  const iv = await hkdf(salt, secret, utf8('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  // 끝의 2는 마지막 조각이라는 표시다.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, join(utf8(text), [2])));
  return join(salt, [0, 0, 16, 0], [ours.length], ours, sealed); // 조각 크기 4096
}

export async function vapidHeader(endpoint, { publicKey, privateKey, subject }, now = Date.now()) {
  const raw = fromBase64url(publicKey);
  const jwk = {
    kty: 'EC', crv: 'P-256', d: privateKey, x: toBase64url(raw.slice(1, 33)), y: toBase64url(raw.slice(33)),
  };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (value) => toBase64url(utf8(JSON.stringify(value)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 60 * 60, sub: subject };
  const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part(claims)}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(body));
  return `vapid t=${body}.${toBase64url(new Uint8Array(signature))}, k=${publicKey}`;
}
