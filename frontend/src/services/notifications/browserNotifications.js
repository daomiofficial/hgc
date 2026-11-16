/**
 * -------------------------------------------------------------------------
 * Browser-Benachrichtigungen
 *
 * Wiederverwendbarer Service für OS-Benachrichtigungen über den Service
 * Worker. Wird vom RLG-Timer und vom Chat genutzt.
 *
 * Wichtig:
 * - Die Berechtigung muss aus einer Nutzerinteraktion angefordert werden.
 * - `showNotification` über den Service Worker funktioniert auch, wenn
 *   die Seite im Hintergrund ist – solange der Tab/Worker noch lebt.
 * - Kein Web Push: Ist die App komplett geschlossen, kommt nichts an.
 * -------------------------------------------------------------------------
 */

const DEFAULT_ICON = '/icons/icon-192x192.png'

export function isNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) {
    return 'denied'
  }

  return Notification.permission
}

/**
 * Fragt die Berechtigung an. Muss aus einer Nutzerinteraktion kommen.
 *
 * @returns {Promise<NotificationPermission>} granted | denied | default
 */
export async function requestNotificationPermission() {
  if (!isNotificationSupported()) {
    return 'denied'
  }

  if (Notification.permission === 'denied') {
    return 'denied'
  }

  try {
    return await Notification.requestPermission()
  } catch (error) {
    console.error(
      '[HGC Notifications] Berechtigung konnte nicht angefordert werden:',
      error
    )

    return Notification.permission
  }
}

/**
 * Zeigt eine Benachrichtigung. Bevorzugt den Service Worker, damit sie
 * auch bei einem Hintergrund-Tab erscheint.
 *
 * @param {Object} options
 * @param {string} options.title Titel
 * @param {string} [options.body] Text
 * @param {string} [options.tag] Gruppierung (gleicher Tag ersetzt)
 * @param {string} [options.icon] Icon-URL
 * @param {string} [options.badge] Badge-URL
 * @param {boolean} [options.requireInteraction] Offen halten
 * @param {boolean} [options.silent] Kein Ton
 * @param {number[]} [options.vibrate] Vibrationsmuster
 * @param {boolean} [options.renotify] Bei gleichem Tag erneut alarmieren
 * @param {*} [options.data] Daten für den Click-Handler
 * @returns {Promise<boolean>} true, wenn angezeigt
 */
export async function sendBrowserNotification({
  title,
  body = '',
  tag = '',
  icon = DEFAULT_ICON,
  badge,
  requireInteraction = false,
  silent = false,
  vibrate,
  renotify = false,
  data = null
}) {
  if (!isNotificationSupported()) {
    return false
  }

  if (Notification.permission !== 'granted') {
    return false
  }

  const options = {
    body,
    tag,
    icon,
    requireInteraction,
    silent,
    data
  }

  if (badge !== undefined) {
    options.badge = badge
  }

  if (vibrate !== undefined) {
    options.vibrate = vibrate
  }

  if (renotify) {
    options.renotify = true
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration()

      if (registration?.showNotification) {
        await registration.showNotification(title, options)
        return true
      }
    }

    if (typeof Notification === 'function') {
      new Notification(title, options)
      return true
    }
  } catch (error) {
    console.error(
      '[HGC Notifications] Benachrichtigung konnte nicht gesendet werden:',
      error
    )
  }

  return false
}
