// 마감 알림을 받아 보여 준다. 화면이나 파일을 저장(캐시)하지는 않는다.
self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data?.json() ?? {};
  } catch {
    // 내용을 읽지 못해도 알림은 보여 줘야 한다.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || '마감이 다가온 할 일이 있어요', {
      body: message.body || '눌러서 확인하세요.',
      icon: '/logo192.png',
      lang: 'ko',
      tag: 'reminder',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).pathname === '/app');
      return open ? open.focus() : self.clients.openWindow('/app');
    })
  );
});
