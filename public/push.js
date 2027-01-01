// Part of the service worker: shows what the server sends, even while the app is closed.
self.addEventListener('push', (event) => {
  const { title, body, tag, open = '#/prayer' } = event.data.json()
  const icon = new URL('icon-192.png', self.registration.scope).href
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon, renotify: !!tag, data: { open } }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const page = event.notification.data?.open ?? '#/prayer'
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (!open) return self.clients.openWindow(new URL(page, self.registration.scope).href)
    open.postMessage({ open: page })
    return open.focus()
  })())
})
