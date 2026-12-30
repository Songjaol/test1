// 알림(웹 푸시) 공개 키. 짝이 되는 VAPID_PRIVATE_KEY는 Cloudflare Pages의 Secret(로컬은 .dev.vars)에만 둔다.
// 키를 바꾸면 이미 켜 둔 알림이 모두 끊기고, take_reminders가 확인하는 해시도 새 마이그레이션으로 바꿔야 한다.
export const PUSH_KEY = 'BFrkptm-adstY9bqCPqEQe4gKuHTdUyvGqL8uca9n9KTFxE2_wKXvUOR4BJXcoTN2vWnrA5yj9y9wKIeY9iT-eM';
