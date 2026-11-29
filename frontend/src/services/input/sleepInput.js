/**
 * -------------------------------------------------------------------------
 * Sleep-Eingaben
 *
 * Erkennt direkte Schlaf-/Wach-Buchungen aus dem Storyline-Chat:
 *   sleep 22:30        → heute 22:30
 *   wake: 07:15        → heute 07:15
 *   wake 07:15 gestern → gestern 07:15
 *   sleep in 30 min    → jetzt + 30 Minuten
 *
 * Ohne Zeitangabe bleibt `sleep`/`wake` der normale Intent (Questline).
 * -------------------------------------------------------------------------
 */

const KINDS = new Set(['sleep', 'wake'])

/**
 * @param {string} raw
 * @param {Date} [now]
 * @returns {{kind: 'sleep'|'wake', at: number}|null}
 */
export function parseSleepTimeInput(raw, now = new Date()) {
  const value = String(raw || '').trim()
  const match = value.match(/^(sleep|wake)\b[\s:]+(.+)$/i)

  if (!match) {
    return null
  }

  const kind = match[1].toLowerCase()

  if (!KINDS.has(kind)) {
    return null
  }

  const rest = match[2].trim().toLowerCase()

  if (!rest) {
    return null
  }

  // Relativ: „in 30 min", „in 2 h", „in 1 stunde".
  const relative = rest.match(
    /^(?:in\s+)?(\d{1,4})\s*(min|mins|minute|minuten|m|std|stunde|stunden|h|hour|hours)\b/
  )

  if (relative) {
    const amount = Number(relative[1])
    const unit = relative[2]

    if (!Number.isFinite(amount) || amount <= 0) {
      return null
    }

    const minutes = /^(min|mins|minute|minuten|m)$/.test(unit)
      ? amount
      : amount * 60

    return {kind, at: now.getTime() + minutes * 60_000}
  }

  // Absolute Uhrzeit: „22:30", „7.05" (Trennzeichen : oder .).
  const time = rest.match(/(\d{1,2})\s*[:.]\s*(\d{2})/)

  if (!time) {
    return null
  }

  const hours = Number(time[1])
  const minutes = Number(time[2])

  if (hours > 23 || minutes > 59) {
    return null
  }

  const at = new Date(now)

  at.setHours(hours, minutes, 0, 0)

  // „gestern"/„yesterday" bezieht sich auf das Datum der Uhrzeit.
  if (/\b(gestern|yesterday)\b/.test(rest)) {
    at.setDate(at.getDate() - 1)
  }

  return {kind, at: at.getTime()}
}
