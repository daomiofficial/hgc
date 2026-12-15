/**
 * -------------------------------------------------------------------------
 * Dynamic Wake Window Service
 *
 * Berechnet das dynamische Morgenfenster (Median-Aufstehzeit ± 3 h) aus
 * lokalen Präsenz-Tagen (`hgc-config.sleepPresenceDays`) und echten
 * `wake`-Einträgen/Sessions aus `useStoreSleep` – rein, testbar, ohne
 * direkten Store-Zugriff. Aufrufer (Runner, Questline-Editor) übergeben
 * die Daten; `useWakeWindow.js` bündelt den Store-Zugriff.
 *
 * Median-Logik:
 * - Gültige Tage: mindestens 5 Tage mit Daten im rollierenden 35-Tage-Fenster.
 * - Pro Tag zählt ein echter Wake-Eintrag bevorzugt vor dem
 *   Präsenz-Erstkontakt (keine Doppelzählung). Wake-Einträge werden doppelt
 *   gewichtet (Grad 2 vs. Präsenz-Tag 1).
 * - Präsenz-Tag zählt nur, wenn sein erster aktiver Slot nach einer längeren
 *   Lücke liegt (`presenceDayWakeMinutes`), damit ein über Mitternacht
 *   sichtbarer Tab nicht 00:00 als Aufstehzeit liefert.
 * - Median zirkulär (Uhrzeiten vor 12 Uhr als „nach Mitternacht“ +24 h).
 * - Ergebnis: Fenster startet bei Median − 3 h und läuft 6 h; Start/Ende
 *   werden modulo 24 h geführt, dadurch funktioniert das Fenster über
 *   Mitternacht.
 *
 * Fallback-Kette (`getEffectiveWakeWindow`):
 * 1. `dynamicWakeWindow` aus → manuelles Questline-Fenster (`timeOfDay` +
 *    Vor-/Nachlauf bzw. `timeWindowMinutes`).
 * 2. Dynamisch an, aber zu wenig Daten → manuelles Questline-Fenster
 *    (`source: 'fallback'`, `fallback: true`).
 * 3. Dynamisch an und genug Daten → dynamisches Fenster
 *    (`source: 'presence' | 'sleep'`).
 *
 * Bewusste Entscheidung: kein zusätzlicher `goalWake`-Zwischen-Fallback.
 * `goalWake` liegt nur in einem optionalen RLG-Sleep-Modul (`data[0]`) und
 * kann fehlen oder mehrfach existieren; das im Questline-Editor sichtbare
 * manuelle Fenster ist eindeutig, lokal und direkt pflegbar.
 * -------------------------------------------------------------------------
 */

import {getLocalDateKey} from '@/utils/dateUtils'
import {
  normalizeQuestlineWindowAfterMinutes,
  normalizeQuestlineWindowBeforeMinutes,
  questlineTimeOfDayMinutes
} from '@/data/questlines/questlineTriggers'
import {
  PRESENCE_RETENTION_DAYS,
  normalizePresenceDays,
  presenceDayWakeMinutes
} from './sleepPresence'

export const WAKE_WINDOW_HALF_MINUTES = 3 * 60
export const WAKE_WINDOW_DURATION_MINUTES = WAKE_WINDOW_HALF_MINUTES * 2
export const WAKE_WINDOW_MIN_DAYS = 5
export const WAKE_WINDOW_LOOKBACK_DAYS = PRESENCE_RETENTION_DAYS

// Echte Wake-Einträge wiegen doppelt so viel wie ein Präsenz-Erstkontakt.
export const WAKE_WEIGHT_PRESENCE = 1
export const WAKE_WEIGHT_SLEEP = 2

/**
 * Normalisiert Minuten auf 0–1439.
 *
 * @param {number} minutes
 * @returns {number}
 */
function modDayMinutes(minutes) {
  return ((Math.round(Number(minutes)) % 1440) + 1440) % 1440
}

/**
 * Uhrzeit für den zirkulären Median verschieben: vor 12 Uhr gilt als
 * „nach Mitternacht“ (+24 h), damit 23:30 und 00:30 um 00:00 clustern.
 *
 * @param {number} minutes
 * @returns {number}
 */
function shiftClockMinutes(minutes) {
  return minutes < 720 ? minutes + 1440 : minutes
}

/**
 * Gewichteter Median von Uhrzeiten (Minuten seit Mitternacht).
 *
 * @param {Array<{minutes: number, weight: number}>} items
 * @returns {number|null} Minuten 0–1439
 */
function weightedMedianClockMinutes(items) {
  const expanded = []

  for (const item of items) {
    const weight = Math.max(1, Math.round(Number(item.weight) || 1))
    const shifted = shiftClockMinutes(modDayMinutes(item.minutes))

    for (let index = 0; index < weight; index += 1) {
      expanded.push(shifted)
    }
  }

  if (!expanded.length) {
    return null
  }

  expanded.sort((a, b) => a - b)
  const middle = Math.floor(expanded.length / 2)
  const median = expanded.length % 2 === 1
    ? expanded[middle]
    : (expanded[middle - 1] + expanded[middle]) / 2

  return modDayMinutes(median)
}

/**
 * Lokale Uhrzeit eines Zeitstempels als Minuten seit Mitternacht.
 *
 * @param {number} timestamp
 * @returns {number}
 */
function minutesOfDay(timestamp) {
  const date = new Date(timestamp)

  return (date.getHours() * 60) + date.getMinutes()
}

/**
 * Sammelt echte Wake-Zeiten pro lokalem Tag (frühester Wake des Tages),
 * begrenzt auf das rollierende Fenster und bis `now`.
 *
 * @param {Array<{kind?: string, at?: number}>} wakeEntries Sleep-Einträge
 * @param {Array<{end?: number, valid?: boolean}>} sessions optionale Sessions
 * @param {{windowStart: number, now: number, todayKey: string}} bounds
 * @returns {Map<string, number>} Datums-Schlüssel → Minuten seit Mitternacht
 */
function collectSleepWakeByDate(wakeEntries, sessions, bounds) {
  const byDate = new Map()

  const consider = (timestamp, {requireKind = false, kind = ''} = {}) => {
    if (requireKind && kind !== 'wake') {
      return
    }

    const at = Number(timestamp)

    if (
      !Number.isFinite(at) ||
      at <= 0 ||
      at < bounds.windowStart ||
      at > bounds.now
    ) {
      return
    }

    const dateKey = getLocalDateKey(new Date(at))

    if (dateKey > bounds.todayKey) {
      return
    }

    const minutes = minutesOfDay(at)
    const existing = byDate.get(dateKey)

    // Frühester Wake des Tages = morgendliches Aufstehen (Naps zählen nicht).
    if (existing === undefined || minutes < existing) {
      byDate.set(dateKey, minutes)
    }
  }

  if (Array.isArray(wakeEntries)) {
    for (const entry of wakeEntries) {
      if (entry && entry.kind === 'wake') {
        consider(entry.at, {requireKind: true, kind: entry.kind})
      }
    }
  }

  if (Array.isArray(sessions)) {
    for (const session of sessions) {
      if (session && session.valid !== false) {
        consider(session.end)
      }
    }
  }

  return byDate
}

/**
 * Berechnet die dynamische Median-Aufstehzeit und das ±3-h-Fenster.
 *
 * @param {{
 *   presenceDays?: Array<Object>,
 *   wakeEntries?: Array<Object>,
 *   sessions?: Array<Object>,
 *   presenceEnabled?: boolean,
 *   now?: number,
 *   days?: number,
 *   minDays?: number
 * }} [options]
 * @returns {{
 *   valid: boolean,
 *   fallback: boolean,
 *   source: 'presence'|'sleep'|'fallback',
 *   centerMinutes: number|null,
 *   medianMinutes: number|null,
 *   startMinutes: number|null,
 *   endMinutes: number|null,
 *   durationMinutes: number,
 *   halfMinutes: number,
 *   sampleDays: number,
 *   minDays: number,
 *   presenceDaysUsed: number,
 *   wakeDaysUsed: number,
 *   lookbackDays: number
 * }}
 */
export function computeWakeWindow(options = {}) {
  const now = Number.isFinite(Number(options.now))
    ? Number(options.now)
    : Date.now()
  const requestedDays = Math.round(Number(options.days))
  const lookbackDays = Number.isFinite(requestedDays) && requestedDays > 0
    ? Math.min(PRESENCE_RETENTION_DAYS, requestedDays)
    : WAKE_WINDOW_LOOKBACK_DAYS
  const requestedMinDays = Math.round(Number(options.minDays))
  const minDays = Number.isFinite(requestedMinDays) && requestedMinDays > 0
    ? requestedMinDays
    : WAKE_WINDOW_MIN_DAYS

  const today = new Date(now)

  today.setHours(0, 0, 0, 0)

  const cutoff = new Date(today)

  cutoff.setDate(cutoff.getDate() - (lookbackDays - 1))

  const cutoffKey = getLocalDateKey(cutoff)
  const todayKey = getLocalDateKey(today)
  const windowStart = cutoff.getTime()

  // Präsenz-Toggle aus: keine Präsenz-Tage verwenden (Samples sind lokal und
  // werden beim Ausschalten ohnehin gelöscht). Echte Wake-Einträge bleiben
  // unabhängig davon nutzbar.
  const presenceInput = options.presenceEnabled === false
    ? []
    : options.presenceDays
  const normalizedPresence = normalizePresenceDays(presenceInput, {now})

  const presenceByDate = new Map()

  normalizedPresence.forEach((day, index) => {
    if (day.date < cutoffKey || day.date > todayKey) {
      return
    }

    const wakeMinutes = presenceDayWakeMinutes(
      day,
      normalizedPresence[index - 1] ?? null
    )

    if (wakeMinutes !== null) {
      presenceByDate.set(day.date, wakeMinutes)
    }
  })

  const sleepWakeByDate = collectSleepWakeByDate(
    options.wakeEntries,
    options.sessions,
    {windowStart, now, todayKey}
  )

  const dates = [...new Set([
    ...presenceByDate.keys(),
    ...sleepWakeByDate.keys()
  ])].sort()
  const candidates = []
  let presenceDaysUsed = 0
  let wakeDaysUsed = 0

  for (const date of dates) {
    if (sleepWakeByDate.has(date)) {
      candidates.push({
        date,
        minutes: sleepWakeByDate.get(date),
        source: 'sleep',
        weight: WAKE_WEIGHT_SLEEP
      })
      wakeDaysUsed += 1
      continue
    }

    if (presenceByDate.has(date)) {
      candidates.push({
        date,
        minutes: presenceByDate.get(date),
        source: 'presence',
        weight: WAKE_WEIGHT_PRESENCE
      })
      presenceDaysUsed += 1
    }
  }

  const sampleDays = candidates.length

  if (sampleDays < minDays) {
    return {
      valid: false,
      fallback: true,
      source: 'fallback',
      centerMinutes: null,
      medianMinutes: null,
      startMinutes: null,
      endMinutes: null,
      durationMinutes: WAKE_WINDOW_DURATION_MINUTES,
      halfMinutes: WAKE_WINDOW_HALF_MINUTES,
      sampleDays,
      minDays,
      presenceDaysUsed,
      wakeDaysUsed,
      lookbackDays
    }
  }

  const centerMinutes = weightedMedianClockMinutes(candidates)

  if (centerMinutes === null) {
    return {
      valid: false,
      fallback: true,
      source: 'fallback',
      centerMinutes: null,
      medianMinutes: null,
      startMinutes: null,
      endMinutes: null,
      durationMinutes: WAKE_WINDOW_DURATION_MINUTES,
      halfMinutes: WAKE_WINDOW_HALF_MINUTES,
      sampleDays,
      minDays,
      presenceDaysUsed,
      wakeDaysUsed,
      lookbackDays
    }
  }

  const startMinutes = modDayMinutes(
    centerMinutes - WAKE_WINDOW_HALF_MINUTES
  )
  const endMinutes = modDayMinutes(startMinutes + WAKE_WINDOW_DURATION_MINUTES)

  return {
    valid: true,
    fallback: false,
    source: wakeDaysUsed > 0 ? 'sleep' : 'presence',
    centerMinutes,
    medianMinutes: centerMinutes,
    startMinutes,
    endMinutes,
    durationMinutes: WAKE_WINDOW_DURATION_MINUTES,
    halfMinutes: WAKE_WINDOW_HALF_MINUTES,
    sampleDays,
    minDays,
    presenceDaysUsed,
    wakeDaysUsed,
    lookbackDays
  }
}

/**
 * Manuelles Questline-Fenster als Start + Dauer (auch über Mitternacht).
 *
 * @param {Object} questline
 * @returns {{startMinutes: number, endMinutes: number,
 *   durationMinutes: number, centerMinutes: number}}
 */
export function manualQuestlineWindow(questline) {
  const centerMinutes = questlineTimeOfDayMinutes(questline?.timeOfDay)
  const beforeMinutes = normalizeQuestlineWindowBeforeMinutes(
    questline?.timeWindowBeforeMinutes
  )
  const afterMinutes = normalizeQuestlineWindowAfterMinutes(
    questline?.timeWindowAfterMinutes,
    questline?.timeWindowMinutes
  )
  const durationMinutes = Math.min(1440, beforeMinutes + afterMinutes)
  const startMinutes = modDayMinutes(centerMinutes - beforeMinutes)

  return {
    startMinutes,
    endMinutes: modDayMinutes(startMinutes + durationMinutes),
    durationMinutes,
    centerMinutes
  }
}

/**
 * Effektives Fenster einer Questline (Single Source of Truth für Editor und
 * Runner). Nur `trigger: 'time-window'` nutzt `dynamicWakeWindow`.
 *
 * @param {Object} questline
 * @param {{
 *   presenceDays?: Array<Object>,
 *   wakeEntries?: Array<Object>,
 *   sessions?: Array<Object>,
 *   presenceEnabled?: boolean,
 *   now?: number
 * }} [context]
 * @returns {Object} startMinutes/durationMinutes/endMinutes/centerMinutes
 *   plus source ('presence'|'sleep'|'fallback'|'manual'), dynamic, fallback,
 *   sampleDays, minDays, presenceDaysUsed, wakeDaysUsed
 */
export function getEffectiveWakeWindow(questline, context = {}) {
  const manual = manualQuestlineWindow(questline)
  const wantsDynamic =
    questline?.trigger === 'time-window' &&
    questline?.dynamicWakeWindow === true

  if (!wantsDynamic) {
    return {
      ...manual,
      source: 'manual',
      dynamic: false,
      fallback: false,
      sampleDays: null,
      minDays: WAKE_WINDOW_MIN_DAYS,
      presenceDaysUsed: 0,
      wakeDaysUsed: 0
    }
  }

  const dynamic = computeWakeWindow(context)

  if (!dynamic.valid) {
    return {
      ...manual,
      source: 'fallback',
      dynamic: true,
      fallback: true,
      sampleDays: dynamic.sampleDays,
      minDays: dynamic.minDays,
      presenceDaysUsed: dynamic.presenceDaysUsed,
      wakeDaysUsed: dynamic.wakeDaysUsed
    }
  }

  return {
    startMinutes: dynamic.startMinutes,
    endMinutes: dynamic.endMinutes,
    durationMinutes: dynamic.durationMinutes,
    centerMinutes: dynamic.centerMinutes,
    medianMinutes: dynamic.medianMinutes,
    halfMinutes: dynamic.halfMinutes,
    source: dynamic.source,
    dynamic: true,
    fallback: false,
    sampleDays: dynamic.sampleDays,
    minDays: dynamic.minDays,
    presenceDaysUsed: dynamic.presenceDaysUsed,
    wakeDaysUsed: dynamic.wakeDaysUsed
  }
}

/**
 * Liegt eine Uhrzeit (Minuten seit Mitternacht) im Fenster aus Start +
 * Dauer? Rechnet zirkulär, funktioniert also auch über Mitternacht.
 *
 * @param {number} minutesNow
 * @param {number} startMinutes
 * @param {number} durationMinutes
 * @returns {boolean}
 */
export function isMinutesInWindow(
  minutesNow,
  startMinutes,
  durationMinutes
) {
  const duration = Number(durationMinutes)

  if (!Number.isFinite(duration) || duration < 0) {
    return false
  }

  if (duration >= 1440) {
    return true
  }

  const now = modDayMinutes(minutesNow)
  const start = modDayMinutes(startMinutes)
  const offset = ((now - start) % 1440 + 1440) % 1440

  return offset <= Math.round(duration)
}
