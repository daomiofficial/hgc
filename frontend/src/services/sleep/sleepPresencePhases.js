/**
 * -------------------------------------------------------------------------
 * Sleep Presence Phases
 *
 * Leitet aus den lokalen Präsenz-Slots (`hgc-config.sleepPresenceDays`)
 * Schlafphasen-Vorschläge ab und merged sie mit echten Sleep/Wake-Sessions
 * (`hgc-sleep`). Reine Funktionen ohne Store-/Storage-Zugriff (testbar).
 *
 * Hybrid-Regeln:
 * - Präsenzlücken ≥ 3 h (und ≤ 24 h) werden Schlaf-Vorschläge.
 * - Bestehende echte Sessions (manuell oder per Präsenz bestätigt) gelten
 *   als bestätigte Phase; Lücken, die eine Session überlappen, entfallen.
 * - Bestätigte Präsenz-Sessions tragen `presenceProposalId`; solange sie
 *   existieren, ist der zugehörige Vorschlag konsumiert (auch nach Drag).
 * - Vorschläge sind lokal (Overrides + Custom-Fenster in `hgc-config`),
 *   bestätigte Phasen liegen als echte Einträge in `hgc-sleep`.
 * - Über Mitternacht werden Phasen pro Kalendertag in Segmente geschnitten.
 * -------------------------------------------------------------------------
 */

import {getLocalDateKey} from '@/utils/dateUtils'
import {
  PRESENCE_RETENTION_DAYS,
  PRESENCE_SLOTS_PER_DAY,
  PRESENCE_SLOT_MINUTES,
  normalizePresenceDays
} from './sleepPresence'

export const PRESENCE_PHASE_SLOT_MS = PRESENCE_SLOT_MINUTES * 60 * 1000
export const PRESENCE_PHASE_SNAP_MS = PRESENCE_PHASE_SLOT_MS
export const PRESENCE_PHASE_MIN_GAP_MS = 3 * 60 * 60 * 1000
export const PRESENCE_PHASE_MAX_GAP_MS = 24 * 60 * 60 * 1000
export const PRESENCE_PHASE_MIN_DURATION_MS = 30 * 60 * 1000
export const PRESENCE_PHASE_EMPTY_MS = 90 * 60 * 1000
export const PRESENCE_PHASE_RETENTION_DAYS = PRESENCE_RETENTION_DAYS

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Lokale Mitternacht eines Datums-Schlüssels "YYYY-MM-DD" (ms) oder null.
 *
 * @param {string} dateKey
 * @returns {number|null}
 */
export function presenceDateKeyToMidnight(dateKey) {
  if (typeof dateKey !== 'string') {
    return null
  }

  const match = DATE_KEY_PATTERN.exec(dateKey.trim())

  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date.getTime()
}

function validPhaseInterval(start, end) {
  return Number.isFinite(start) &&
    Number.isFinite(end) &&
    start > 0 &&
    end > start &&
    end - start >= PRESENCE_PHASE_MIN_DURATION_MS &&
    end - start <= PRESENCE_PHASE_MAX_GAP_MS
}

function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart
}

/**
 * Normalisiert lokale Overrides für abgeleitete Lücken-Vorschläge.
 * Schlüssel = stabile Vorschlags-ID (`gap:<ursprünglicher Start>`).
 *
 * @param {*} raw
 * @returns {Object<string, {start: number, end: number}>}
 */
export function normalizeSleepPhaseOverrides(raw) {
  const result = {}

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result
  }

  for (const [key, value] of Object.entries(raw)) {
    if (!key || typeof key !== 'string' || !value || typeof value !== 'object') {
      continue
    }

    const start = Number(value.start)
    const end = Number(value.end)

    if (!validPhaseInterval(start, end)) {
      continue
    }

    result[key] = {start, end}
  }

  return result
}

/**
 * Normalisiert lokal per Doppel-Tap ins Leere angelegte 1,5-h-Vorschläge.
 *
 * @param {*} raw
 * @returns {Array<{id: string, start: number, end: number}>}
 */
export function normalizeSleepCustomPhases(raw) {
  if (!Array.isArray(raw)) {
    return []
  }

  const byId = new Map()

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue
    }

    const id = typeof item.id === 'string' ? item.id.trim() : ''
    const start = Number(item.start)
    const end = Number(item.end)

    if (!id || byId.has(id) || !validPhaseInterval(start, end)) {
      continue
    }

    byId.set(id, {id, start, end})
  }

  return [...byId.values()].sort((a, b) => a.start - b.start)
}

/**
 * Normalisiert ausgeblendete/gelöschte Vorschlags-IDs (z. B. per Rechtsklick
 * entfernte Lücken-Vorschläge).
 *
 * @param {*} raw
 * @returns {string[]}
 */
export function normalizeSleepHiddenPhases(raw) {
  if (!Array.isArray(raw)) {
    return []
  }

  const ids = new Set()

  for (const item of raw) {
    if (typeof item !== 'string') {
      continue
    }

    const id = item.trim()

    if (id) {
      ids.add(id)
    }
  }

  return [...ids]
}

/**
 * Aktive Präsenz-Läufe (zusammenhängende Slots ≥ 1) als absolute Intervalle.
 *
 * @param {*} presenceDays
 * @param {{now?: number}} [options]
 * @returns {Array<{start: number, end: number}>}
 */
export function buildPresenceActiveRuns(presenceDays, options = {}) {
  const normalized = normalizePresenceDays(presenceDays, {
    now: options.now ?? null
  })
  const runs = []

  for (const day of normalized) {
    const dayStart = presenceDateKeyToMidnight(day.date)

    if (dayStart === null) {
      continue
    }

    let runStart = null
    let runEnd = null

    for (let slot = 0; slot < PRESENCE_SLOTS_PER_DAY; slot++) {
      const active = Number(day.slots?.[slot]) >= 1

      if (active) {
        const start = dayStart + (slot * PRESENCE_PHASE_SLOT_MS)
        const end = start + PRESENCE_PHASE_SLOT_MS

        if (runStart === null) {
          runStart = start
        }

        runEnd = end
        continue
      }

      if (runStart !== null) {
        runs.push({start: runStart, end: runEnd})
        runStart = null
        runEnd = null
      }
    }

    if (runStart !== null) {
      runs.push({start: runStart, end: runEnd})
    }
  }

  // Über Mitternacht angrenzende Läufe zusammenziehen.
  const merged = []

  for (const run of runs.sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1]

    if (last && run.start <= last.end) {
      last.end = Math.max(last.end, run.end)
      continue
    }

    merged.push({...run})
  }

  return merged
}

/**
 * Kandidaten für Schlafphasen aus Präsenzlücken (≥ 3 h, ≤ 24 h).
 *
 * @param {*} presenceDays
 * @param {{now?: number}} [options]
 * @returns {Array<{id: string, start: number, end: number}>}
 */
export function derivePresenceGapCandidates(presenceDays, options = {}) {
  const runs = buildPresenceActiveRuns(presenceDays, options)
  const gaps = []

  for (let index = 1; index < runs.length; index++) {
    const start = runs[index - 1].end
    const end = runs[index].start
    const duration = end - start

    if (
      duration < PRESENCE_PHASE_MIN_GAP_MS ||
      duration > PRESENCE_PHASE_MAX_GAP_MS
    ) {
      continue
    }

    gaps.push({
      id: `gap:${start}`,
      start,
      end
    })
  }

  return gaps
}

/**
 * Merged bestätigte Sessions + abgeleitete Vorschläge zu Phasen.
 *
 * @param {{
 *   presenceDays?: *,
 *   sessions?: Array<Object>,
 *   overrides?: *,
 *   customPhases?: *,
 *   hiddenPhases?: *,
 *   now?: number
 * }} [options]
 * @returns {Array<{
 *   id: string,
 *   start: number,
 *   end: number,
 *   confirmed: boolean,
 *   origin: 'manual'|'presence'|'gap'|'custom',
 *   proposalId: string,
 *   sleepId?: string,
 *   wakeId?: string
 * }>}
 */
export function derivePresenceSleepPhases(options = {}) {
  const now = Number.isFinite(Number(options.now))
    ? Number(options.now)
    : Date.now()
  const overrides = normalizeSleepPhaseOverrides(options.overrides)
  const customPhases = normalizeSleepCustomPhases(options.customPhases)
  const hiddenPhases = new Set(
    normalizeSleepHiddenPhases(options.hiddenPhases)
  )
  const sessions = Array.isArray(options.sessions) ? options.sessions : []
  const confirmed = []
  const consumedProposalIds = new Set()

  for (const session of sessions) {
    if (!session || session.valid === false) {
      continue
    }

    const start = Number(session.start)
    const end = Number(session.end)

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start ||
      end - start > PRESENCE_PHASE_MAX_GAP_MS
    ) {
      continue
    }

    const isPresence = session.createdBy === 'presence'
    const proposalId = isPresence && typeof session.presenceProposalId === 'string'
      ? session.presenceProposalId
      : ''

    if (proposalId) {
      consumedProposalIds.add(proposalId)
    }

    confirmed.push({
      id: `session:${session.sleepId}`,
      start,
      end,
      confirmed: true,
      origin: isPresence ? 'presence' : 'manual',
      proposalId,
      sleepId: session.sleepId,
      wakeId: session.wakeId
    })
  }

  // Custom-Fenster zuerst: Nutzerentscheidung hat Vorrang vor Auto-Lücken.
  const customProposals = []

  for (const item of customPhases) {
    if (consumedProposalIds.has(item.id) || hiddenPhases.has(item.id)) {
      continue
    }

    if (confirmed.some(phase => intervalsOverlap(
      item.start,
      item.end,
      phase.start,
      phase.end
    ))) {
      continue
    }

    customProposals.push({
      id: item.id,
      start: item.start,
      end: item.end,
      confirmed: false,
      origin: 'custom',
      proposalId: item.id
    })
  }

  const gapProposals = []

  for (const gap of derivePresenceGapCandidates(
    options.presenceDays,
    {now}
  )) {
    if (consumedProposalIds.has(gap.id) || hiddenPhases.has(gap.id)) {
      continue
    }

    const override = overrides[gap.id]
    const start = override ? override.start : gap.start
    const end = override ? override.end : gap.end

    if (confirmed.some(phase => intervalsOverlap(
      start,
      end,
      phase.start,
      phase.end
    ))) {
      continue
    }

    if (customProposals.some(phase => intervalsOverlap(
      start,
      end,
      phase.start,
      phase.end
    ))) {
      continue
    }

    gapProposals.push({
      id: gap.id,
      start,
      end,
      confirmed: false,
      origin: 'gap',
      proposalId: gap.id
    })
  }

  return [...confirmed, ...customProposals, ...gapProposals]
    .sort((a, b) => a.start - b.start || a.end - b.end)
}

/**
 * Schneidet Phasen in Tagessegmente (lokale Kalendertage, 24-h-Achse).
 *
 * @param {Array<Object>} phases
 * @param {string[]} dateKeys
 * @returns {Map<string, Array<Object>>}
 */
export function splitSleepPhasesByDay(phases, dateKeys) {
  const days = (Array.isArray(dateKeys) ? dateKeys : [])
    .map(dateKey => {
      const dayStart = presenceDateKeyToMidnight(dateKey)

      if (dayStart === null) {
        return null
      }

      const date = new Date(dayStart)

      date.setDate(date.getDate() + 1)

      return {dateKey, dayStart, dayEnd: date.getTime()}
    })
    .filter(Boolean)
  const result = new Map(days.map(day => [day.dateKey, []]))

  for (const phase of Array.isArray(phases) ? phases : []) {
    const phaseStart = Number(phase?.start)
    const phaseEnd = Number(phase?.end)

    if (!Number.isFinite(phaseStart) || !Number.isFinite(phaseEnd)) {
      continue
    }

    for (const day of days) {
      const start = Math.max(phaseStart, day.dayStart)
      const end = Math.min(phaseEnd, day.dayEnd)

      if (end <= start) {
        continue
      }

      const startMinute = (start - day.dayStart) / 60000
      const endMinute = (end - day.dayStart) / 60000

      result.get(day.dateKey).push({
        phaseId: phase.id,
        phase,
        start,
        end,
        startMinute,
        endMinute,
        leftPercent: (startMinute / (24 * 60)) * 100,
        widthPercent: ((endMinute - startMinute) / (24 * 60)) * 100,
        isPhaseStart: start === phaseStart,
        isPhaseEnd: end === phaseEnd,
        continuesLeft: phaseStart < day.dayStart,
        continuesRight: phaseEnd > day.dayEnd
      })
    }
  }

  return result
}

/**
 * Rundet einen Zeitstempel lokal auf das 15-Minuten-Raster.
 *
 * @param {number} timestamp
 * @param {number} [stepMs]
 * @returns {number}
 */
export function snapPresenceTimestamp(
  timestamp,
  stepMs = PRESENCE_PHASE_SNAP_MS
) {
  const value = Number(timestamp)
  const step = Number(stepMs)

  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) {
    return value
  }

  const date = new Date(value)
  const midnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime()

  return midnight + Math.round((value - midnight) / step) * step
}

/**
 * Uhrzeit "HH:MM" eines Zeitstempels (24 h).
 *
 * @param {number} timestamp
 * @returns {string}
 */
export function formatPresenceClock(timestamp) {
  const date = new Date(Number(timestamp))

  if (Number.isNaN(date.getTime())) {
    return '—:—'
  }

  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${hours}:${minutes}`
}

/**
 * Datums-Schlüssel eines Zeitstempels (lokales Datum).
 *
 * @param {number} timestamp
 * @returns {string}
 */
export function presenceTimestampDateKey(timestamp) {
  return getLocalDateKey(new Date(timestamp))
}
