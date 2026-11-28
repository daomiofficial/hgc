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
    description: 'Löst einmal pro Tag im Zeitfenster ab der gewählten Uhrzeit aus.',
    icon: 'mdi-clock-outline'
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

// Uhrzeit-Fenster: einmal pro Tag ab `timeOfDay`, Default 2 Stunden.
export const DEFAULT_QUESTLINE_TIME_OF_DAY = '12:00'
export const DEFAULT_QUESTLINE_TIME_WINDOW_MINUTES = 120
export const MIN_QUESTLINE_TIME_WINDOW_MINUTES = 15
export const MAX_QUESTLINE_TIME_WINDOW_MINUTES = 12 * 60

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
 * Liefert den Trigger-Eintrag zu einem gespeicherten Wert. Unbekannte oder
 * fehlende Werte werden auf den Default abgebildet, damit alte/importierte
 * Daten ohne Migration nutzbar bleiben.
 */
export function resolveQuestlineTrigger(value) {
  return QUESTLINE_TRIGGERS.find(trigger => trigger.value === value)
    ?? QUESTLINE_TRIGGERS.find(trigger => trigger.value === DEFAULT_QUESTLINE_TRIGGER)
}
