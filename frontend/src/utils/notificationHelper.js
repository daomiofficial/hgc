import { Notify } from 'quasar'

/**
 * Create a notification on the UI for the user (based on a default pattern) (asynchronous).
 * Is based on the quasar plugin "notify".
 * @param type                String    Changes the icon and color of the notification (based on quasar templates)
 * @param message             String    Text to show as a notification
 * @param timeout             Number    The number of milliseconds until the notification shall disappear
 * @param position            String    The position the notification is supposed to be shown in
 * @returns {Promise<void>}
 */
export async function showNotification (type, message, timeout, position = 'center') {
  Notify.create({
    type,
    message,
    timeout,
    progress: true,
    position,
    multiLine: false
  })
}
