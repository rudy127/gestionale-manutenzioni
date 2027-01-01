/* Anteprima: test locale, nessuna ricezione push remota o schedulazione. */
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", event => {event.notification.close();event.waitUntil(self.clients.openWindow("/anteprima/promemoria"));});
