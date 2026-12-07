/**
 * -------------------------------------------------------------------------
 * Schlaf-Auswertung (Durchschnittliches Aufwachen)
 *
 * Liefert die typische Aufwachzeit aus den Sleep-Einträgen. Bewusst als
 * reine Funktion (testbar, kein Store-Zugriff): Der Aufrufer übergibt die
 * Einträge.
 *
 * Der Mittelwert wird **zirkulär** gerechnet (sin/cos), damit 23:50 und
 * 00:10 nicht fälschlich 12:00 ergeben.
 * -------------------------------------------------------------------------
 */

/** Fallback, wenn zu wenige Wach-Einträge existieren. */
export const DEFAULT_WAKE_MINUTES = 7 * 60

/** Standard-Auswertung: letzte 14 Tage, mindestens 3 Wach-Einträge. */
export const WAKE_AVERAGE_DAYS = 14
export const WAKE_AVERAGE_MIN_ENTRIES = 3

/**
 * Minuten seit Mitternacht aus einem Zeitstempel.
 *
 * @param {number} timestamp ms
 * @returns {number}
 */
function minutesOfDay(timestamp) {
  const date = new Date(timestamp)

  return (date.getHours() * 60) + date.getMinutes()
}

/**
 * Durchschnittliche Aufwachzeit als Minuten seit Mitternacht.
 *
 * @param {Array<{kind: string, at: number}>} entries Sleep-Einträge
 * @param {{days?: number, minEntries?: number, now?: number}} [options]
 * @returns {number} Minuten 0–1439 (Fallback: 07:00)
 */
export function averageWakeMinutes(entries, options = {}) {
  return wakeAverageInfo(entries, options).minutes
}

/**
 * Wie `averageWakeMinutes`, plus Info, ob der Fallback greift.
 *
 * @param {Array<{kind: string, at: number}>} entries
 * @param {{days?: number, minEntries?: number, now?: number}} [options]
 * @returns {{minutes: number, fallback: boolean, count: number}}
 */
export function wakeAverageInfo(entries, options = {}) {
  const days = Number(options.days) || WAKE_AVERAGE_DAYS
  const minEntries = Number(options.minEntries) || WAKE_AVERAGE_MIN_ENTRIES
  const now = Number(options.now) || Date.now()
  const from = now - days * 24 * 60 * 60 * 1000

  const wakes = (Array.isArray(entries) ? entries : [])
    .filter(entry => (
      entry?.kind === 'wake' &&
      Number(entry.at) >= from &&
      Number(entry.at) <= now
    ))
    .map(entry => minutesOfDay(entry.at))

  if (wakes.length < minEntries) {
    return {
      minutes: DEFAULT_WAKE_MINUTES,
      fallback: true,
      count: wakes.length
    }
  }

  let sin = 0
  let cos = 0

  for (const minutes of wakes) {
    const angle = (minutes / 1440) * Math.PI * 2

    sin += Math.sin(angle)
    cos += Math.cos(angle)
  }

  const mean = Math.atan2(sin / wakes.length, cos / wakes.length)
  const normalized = ((mean / (Math.PI * 2)) * 1440 + 1440) % 1440

  return {
    minutes: Math.round(normalized),
    fallback: false,
    count: wakes.length
  }
}
