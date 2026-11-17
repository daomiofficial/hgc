/**
 * -------------------------------------------------------------------------
 * Time Utilities
 *
 * Hilfsfunktionen zur Verarbeitung und Darstellung von Zeitangaben.
 *
 * Intern werden Dauern als Sekunden gespeichert.
 * Für Eingaben und Anzeigen werden menschenlesbare Formate verwendet.
 * -------------------------------------------------------------------------
 */

// region DURATION

/**
 * Wandelt eine menschenlesbare Dauer in Sekunden um.
 *
 * Beispiele:
 * - "10m"        → 600
 * - "45m"        → 2700
 * - "1h 15m"     → 4500
 * - "1h 2m 30s"  → 3750
 *
 * @param {string|number} value
 * @returns {number} Dauer in Sekunden
 */
function parseDuration(value) {
  if (typeof value === 'number') {
    return value
  }

  if (typeof value !== 'string') {
    return 0
  }

  const hours =
    parseInt(value.match(/(\d+)\s*h/)?.[1] ?? 0)

  const minutes =
    parseInt(value.match(/(\d+)\s*m/)?.[1] ?? 0)

  const seconds =
    parseInt(value.match(/(\d+)\s*s/)?.[1] ?? 0)

  return (
    hours * 3600 +
    minutes * 60 +
    seconds
  )
}

/**
 * Formatiert eine Dauer für die Anzeige in der UI.
 *
 * Beispiele:
 * - 600   → "10 min"
 * - 2700  → "45 min"
 * - 3600  → "1h"
 * - 4500  → "1h 15min"
 *
 * @param {number} seconds
 * @returns {string} Formatierte Dauer
 */
function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '—'
  }

  const totalMinutes = Math.round(seconds / 60)

  if (totalMinutes < 60) {
    return `${totalMinutes} min`
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (minutes === 0) {
    return `${hours}h`
  }

  return `${hours}h ${minutes}min`
}

/**
 * Formatiert eine Video-Dauer für Listen/Builder.
 * Unter einer Minute werden Sekunden angezeigt, damit kurze Clips
 * nicht als „0 min" erscheinen.
 *
 * Beispiele:
 * - 20   → "20 sec"
 * - 59   → "59 sec"
 * - 90   → "2 min"
 *
 * @param {number} seconds
 * @returns {string} Formatierte Dauer
 */
function formatVideoDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '—'
  }

  const rounded = Math.max(1, Math.round(seconds))

  if (rounded < 60) {
    return `${rounded} sec`
  }

  return formatDuration(seconds)
}

/**
 * Formatiert eine Dauer für ein Eingabefeld.
 *
 * Im Gegensatz zu formatDuration() wird hier das Eingabeformat
 * verwendet, das parseDuration() versteht.
 *
 * Beispiele:
 * - 600   → "10m"
 * - 2700  → "45m"
 * - 3600  → "1h"
 * - 4500  → "1h 15m"
 * - 3630  → "1h 30s"
 *
 * @param {number} seconds
 * @returns {string} Formatierte Eingabe-Dauer
 */
function formatDurationInput(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return ''
  }

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60

  const parts = []

  if (hours > 0) {
    parts.push(`${hours}h`)
  }

  if (minutes > 0) {
    parts.push(`${minutes}m`)
  }

  if (remainingSeconds > 0) {
    parts.push(`${remainingSeconds}s`)
  }

  return parts.join(' ')
}

/**
 * Formatiert Sekunden als Player-Zeit (m:ss oder h:mm:ss).
 *
 * Beispiele:
 * - 65   → "1:05"
 * - 3661 → "1:01:01"
 *
 * @param {number} totalSeconds
 * @returns {string} Formatierte Player-Zeit
 */
function formatTimestamp(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '0:00'
  }

  const seconds = Math.floor(totalSeconds)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60

  const paddedMinutes = String(minutes).padStart(2, '0')
  const paddedSeconds = String(remainingSeconds).padStart(2, '0')

  if (hours > 0) {
    return `${hours}:${paddedMinutes}:${paddedSeconds}`
  }

  return `${minutes}:${paddedSeconds}`
}

// endregion

// region PUBLIC API

export {
  parseDuration,
  formatDuration,
  formatVideoDuration,
  formatDurationInput,
  formatTimestamp
}

// endregion
