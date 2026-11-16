/*
 * This file (which will be your service worker)
 * is picked up by the build system ONLY if
 * quasar.config file > pwa > workboxMode is set to "InjectManifest"
 */

import { ExpirationPlugin } from 'workbox-expiration'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies'
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute
} from 'workbox-precaching'

// ============================================================
// region UPDATE
// ============================================================

/**
 * Neuen Worker sofort aktivieren, damit der nächste Reload
 * garantiert die neue Version liefert.
 *
 * Bewusst KEIN clientsClaim(): bestehende Tabs behalten ihren
 * alten Worker + Cache, bis sie neu laden. Dadurch entsteht kein
 * Chunk-Mismatch mitten in der Sitzung (alte Seite + neuer Cache).
 * Der Reload passiert kontrolliert über den Update-Banner.
 */
self.skipWaiting()

// endregion UPDATE


// ============================================================
// region PRECACHE
// ============================================================

// Use with precache injection
precacheAndRoute(self.__WB_MANIFEST)

cleanupOutdatedCaches()

// endregion PRECACHE


// ============================================================
// region RUNTIME CACHE
// ============================================================

/**
 * Bilder (Wissensseiten, Custom-Grafiken, große Karten) werden
 * NICHT vorab installiert. Sie landen beim ersten Anzeigen im
 * Runtime-Cache und bleiben 30 Tage verfügbar. Das hält den
 * Service-Worker-Install klein und Updates schnell.
 *
 * Nur same-origin: YouTube-Thumbnails & Co. werden nicht
 * mitgespeichert.
 */
registerRoute(
  ({request, url}) =>
    request.destination === 'image' &&
    url.origin === self.location.origin,
  new CacheFirst({
    cacheName: 'hgc-runtime-images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 30 * 24 * 60 * 60
      })
    ]
  })
)

/**
 * Questline-/Narrator-Audio (`public/sounds/`) nach dem ersten Abspielen
 * offline verfügbar machen. StaleWhileRevalidate, damit ausgetauschte
 * Sound-Dateien beim nächsten Abspielen aktualisiert werden.
 * Nur same-origin.
 */
registerRoute(
  ({request, url}) =>
    (request.destination === 'audio' || url.pathname.startsWith('/sounds/')) &&
    url.origin === self.location.origin,
  new StaleWhileRevalidate({
    cacheName: 'hgc-runtime-audio',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 12,
        maxAgeSeconds: 30 * 24 * 60 * 60
      })
    ]
  })
)

// endregion RUNTIME CACHE


// ============================================================
// region NAVIGATION
// ============================================================

if (import.meta.env.QUASAR_PROD) {
  // Non-SSR/SSG fallbacks to index.html
  registerRoute(
    new NavigationRoute(
      createHandlerBoundToURL(import.meta.env.QUASAR_PWA_FALLBACK_HTML),
      {
        denylist: [
          new RegExp(import.meta.env.QUASAR_PWA_SERVICE_WORKER_REGEX),
          /workbox-(.)*\.js$/
        ]
      }
    )
  )
}

// endregion NAVIGATION


// ============================================================
// region NOTIFICATIONS
// ============================================================

/**
 * Klick auf eine OS-Benachrichtigung:
 * - offenen HGC-Tab fokussieren, sonst die Ziel-URL öffnen.
 * - Timer- und Chat-Benachrichtigungen teilen sich diesen Handler.
 */
self.addEventListener('notificationclick', event => {
  event.notification.close()

  const targetUrl = event.notification.data?.url || '/'

  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    })

    for (const client of clientsList) {
      if ('focus' in client) {
        await client.focus()
        return
      }
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl)
    }
  })())
})

// endregion NOTIFICATIONS
