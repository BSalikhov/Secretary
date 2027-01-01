// Part of the service worker: shows what the server sends, even while the app is closed.
self.addEventListener('push', (event) => {
  const { title, body, tag } = event.data.json()
  const icon = new URL('icon-192.png', self.registration.scope).href
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon, renotify: !!tag }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (!open) return self.clients.openWindow(new URL('#/prayer', self.registration.scope).href)
    open.postMessage({ open: '#/prayer' })
    return open.focus()
  })())
})
