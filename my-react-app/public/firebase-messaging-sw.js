/* global importScripts, firebase */
self.addEventListener('notificationclick', event => {
  event.stopImmediatePropagation()
  event.notification.close()
  const raw = event.notification.data || {}
  const data = raw.FCM_MSG?.data || raw
  const valid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.ambition_id)
  const path = data.type === 'AMBITION' && valid ? '/app/ambitions/' + data.ambition_id : '/app'
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const tab = windows.find(client => new URL(client.url).origin === self.location.origin)
    if (tab) {
      const target = await tab.navigate(path)
      if (target) return target.focus()
    }
    return self.clients.openWindow(path)
  })())
})
importScripts('/push-sdk/config.js', '/push-sdk/firebase-app-compat.js', '/push-sdk/firebase-messaging-compat.js')
firebase.initializeApp(self.journalFirebaseConfig)
firebase.messaging().onBackgroundMessage(payload => {
  if (payload.notification) return // Firebase already displayed this notification.
  const data = payload.data || {}
  if (data.title || data.body) return self.registration.showNotification(data.title || 'Daily Journal', {
    body: data.body, icon: '/favicon.svg', data, tag: payload.messageId,
  })
})
