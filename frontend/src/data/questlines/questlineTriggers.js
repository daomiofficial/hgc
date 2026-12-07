/**
 * -------------------------------------------------------------------------
 * Questline Triggers
 *
 * Zentrale Liste der Auslöser für Session-Questlines. Die `value`-Strings
 * sind stabile Datenwerte und dürfen NICHT umbenannt werden – nur Labels
 * und Beschreibungen werden angepasst. Gespeichert wird immer `value`.
 *
 * `interval` und `time-window` brauchen Zusatzfelder an der Questline
 * (`intervalMinutes` bzw. `timeOfDay` + `timeWindowMinutes`). Die Runner-
 * Logik prüft sie beim Start, bei Rückkehr und minütlich.
 * -------------------------------------------------------------------------
 */

export const QUESTLINE_TRIGGERS = [
  {
    value: 'app-open',
    label: 'App öffnen (erster Aufruf)',
    description: 'Löst aus, wenn der Nutzer die App öffnet – also beim ersten Aufruf nach dem Start.',
    icon: 'mdi-login-variant'
  },
  {
    value: 'app-return',
    label: 'Zur App zurückkehren',
    description: 'Löst jedes Mal aus, wenn der Nutzer zur App zurückkehrt – auch nach einem Tab- oder App-Wechsel.',
    icon: 'mdi-backup-restore'
  },
  {
    value: 'session-start',
    label: 'Erstes Mal am Tag App öffnen',
    description: 'Löst einmal pro Kalendertag aus – beim ersten App-Start des Tages.',
    icon: 'mdi-play-circle-outline'
  },
  {
    value: 'interval',
    label: 'In festem Intervall',
    description: 'Wiederholt sich alle X Minuten, solange die App geöffnet ist.',
    icon: 'mdi-timer-sync-outline'
  },
  {
    value: 'time-window',
    label: 'Zu einer Uhrzeit',
    description: 'Löst einmal pro Tag rund um die gewählte Uhrzeit aus – mit Vor- und Nachlauf in Minuten.',
    icon: 'mdi-clock-outline'
  },
  {
    value: 'wake-window',
    label: 'Tagesanfang (Aufwachzeit)',
    description: 'Löst einmal pro Tag rund um deine durchschnittliche Aufwachzeit aus (Sleep-Modul, letzte 14 Tage). Vor-/Nachlauf wie beim Uhrzeit-Trigger.',
    icon: 'mdi-weather-sunny'
  },
  {
    value: 'storyline-route',
    label: 'Nach Storyline-Seitenwechsel',
    description: 'Startet, wenn ein Storyline-Befehl eine interne Seite öffnet und keine andere Questline läuft (Fallback, z. B. der Storyline Keeper).',
    icon: 'mdi-map-marker-path'
  },
  {
    value: 'manual',
    label: 'Nur manuell',
    description: 'Die Questline startet nicht automatisch, sondern nur auf Knopfdruck.',
    icon: 'mdi-gesture-tap-button'
  }
]

export const DEFAULT_QUESTLINE_TRIGGER = 'app-open'

// Intervall: 15 Minuten bis 24 Stunden, Default 2 Stunden.
export const DEFAULT_QUESTLINE_INTERVAL_MINUTES = 120
export const MIN_QUESTLINE_INTERVAL_MINUTES = 15
export const MAX_QUESTLINE_INTERVAL_MINUTES = 24 * 60

// Uhrzeit-Fenster: einmal pro Tag um `timeOfDay`, mit Vor-/Nachlauf.
export const DEFAULT_QUESTLINE_TIME_OF_DAY = '12:00'
export const DEFAULT_QUESTLINE_TIME_WINDOW_MINUTES = 120
export const MIN_QUESTLINE_TIME_WINDOW_MINUTES = 15
export const MAX_QUESTLINE_TIME_WINDOW_MINUTES = 12 * 60

// Vor-/Nachlauf in Minuten (24 h = 1440 max).
export const DEFAULT_QUESTLINE_WINDOW_BEFORE_MINUTES = 120
export const DEFAULT_QUESTLINE_WINDOW_AFTER_MINUTES = 240
export const MIN_QUESTLINE_WINDOW_OFFSET_MINUTES = 0
export const MAX_QUESTLINE_WINDOW_OFFSET_MINUTES = 24 * 60

export function normalizeQuestlineIntervalMinutes(value) {
  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_QUESTLINE_INTERVAL_MINUTES
  }

  return Math.min(
    MAX_QUESTLINE_INTERVAL_MINUTES,
    Math.max(MIN_QUESTLINE_INTERVAL_MINUTES, Math.round(parsed))
  )
}

export function normalizeQuestlineTimeOfDay(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim())

  if (!match) {
    return DEFAULT_QUESTLINE_TIME_OF_DAY
  }

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) {
    return DEFAULT_QUESTLINE_TIME_OF_DAY
  }

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0')
  ].join(':')
}

export function questlineTimeOfDayMinutes(value) {
  const normalized = normalizeQuestlineTimeOfDay(value)
  const [hours, minutes] = normalized.split(':').map(Number)

  return (hours * 60) + minutes
}

export function normalizeQuestlineTimeWindowMinutes(value) {
  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_QUESTLINE_TIME_WINDOW_MINUTES
  }

  return Math.min(
    MAX_QUESTLINE_TIME_WINDOW_MINUTES,
    Math.max(MIN_QUESTLINE_TIME_WINDOW_MINUTES, Math.round(parsed))
  )
}

/**
 * Vorlauf vor dem Zeitpunkt (Minuten). 0 = kein Vorlauf.
 *
 * @param {*} value
 * @returns {number}
 */
export function normalizeQuestlineWindowBeforeMinutes(value) {
  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_QUESTLINE_WINDOW_BEFORE_MINUTES
  }

  return Math.min(
    MAX_QUESTLINE_WINDOW_OFFSET_MINUTES,
    Math.max(0, Math.round(parsed))
  )
}

/**
 * Nachlauf nach dem Zeitpunkt (Minuten). Fällt ohne eigenen Wert auf das
 * alte `timeWindowMinutes` zurück (Migration im Betrieb).
 *
 * @param {*} value
 * @param {*} legacyValue
 * @returns {number}
 */
export function normalizeQuestlineWindowAfterMinutes(value, legacyValue) {
  const parsed = Number(value)
  const legacy = Number(legacyValue)

  if (Number.isFinite(parsed) && parsed >= 0) {
    return Math.min(MAX_QUESTLINE_WINDOW_OFFSET_MINUTES, Math.round(parsed))
  }

  if (Number.isFinite(legacy) && legacy > 0) {
    return normalizeQuestlineTimeWindowMinutes(legacy)
  }

  return DEFAULT_QUESTLINE_WINDOW_AFTER_MINUTES
}

/**
 * Liefert den Trigger-Eintrag zu einem gespeicherten Wert. Unbekannte oder
 * fehlende Werte werden auf den Default abgebildet, damit alte/importierte
 * Daten ohne Migration nutzbar bleiben.
 */
export function resolveQuestlineTrigger(value) {
  return QUESTLINE_TRIGGERS.find(trigger => trigger.value === value)
    ?? QUESTLINE_TRIGGERS.find(trigger => trigger.value === DEFAULT_QUESTLINE_TRIGGER)
}
