/**
 * -------------------------------------------------------------------------
 * Sleep Presence Service
 *
 * Lokale Präsenz-Slots für die Wake-Statistik des Sleep-Moduls.
 * Reine Funktionen ohne Store-/Storage-Zugriff (testbar): Aufrufer
 * übergeben die gespeicherten Tage (`hgc-config.sleepPresenceDays`) und
 * bekommen normalisierte Daten / abgeleitete Statistik zurück.
 *
 * Datenformat (kompakt, pro lokalem Tag):
 *   {date: 'YYYY-MM-DD', first: 0-95, last: 0-95, slots: number[96]}
 * - Ein Slot = 15 Minuten eines lokalen Tages (96 Slots/Tag).
 * - `slots[slot]` ist der höchste Präsenz-Grad des Tages:
 *     0 = keine Präsenz (auch Lücken),
 *     1 = sichtbar-idle (60-s-Tick bei sichtbarem Tab),
 *     2 = Interaktion (pointerdown/keydown/touchstart/scroll, gedrosselt).
 * - `first`/`last` sind die ersten/letzten Slots mit Grad >= 1.
 * - Altbestand: früher war `slots` eine sortierte Liste aktiver Slot-Indizes
 *   (binär) bzw. eine 96er-Liste mit true/1. Beides wird beim Laden
 *   kompatibel gelesen; alte aktive Slots zählen als Grad 1.
 * - Rollierend 35 Kalendertage (inkl. heute); ältere Tage werden verworfen.
 *
 * Es werden nur Samples gespeichert, keine Inhalte oder Eingaben.
 * -------------------------------------------------------------------------
 */

import {getLocalDateKey} from '@/utils/dateUtils'

export const PRESENCE_SLOT_MINUTES = 15
export const PRESENCE_SLOTS_PER_DAY = 96
// 35 Tage, damit die 30-Tage-Range im Wake-Tab vollständig nutzbar ist.
export const PRESENCE_RETENTION_DAYS = 35

// Präsenz-Grade eines Slots (höchster Wert des Tages gewinnt).
export const PRESENCE_LEVEL_NONE = 0
export const PRESENCE_LEVEL_VISIBLE = 1
export const PRESENCE_LEVEL_INTERACTION = 2

// Erstkontakt eines Tages zählt nur als Aufsteh-Signal, wenn davor eine
// längere Lücke liegt (kein durchgehend sichtbarer Tab über Mitternacht).
export const PRESENCE_WAKE_MIN_GAP_MINUTES = 4 * 60

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * Prüft einen Datums-Schlüssel "YYYY-MM-DD" auf Existenz im Kalender.
 *
 * @param {*} value
 * @returns {boolean}
 */
function isValidDateKey(value) {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) {
    return false
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return date.getFullYear() === year
    && date.getMonth() === month - 1
    && date.getDate() === day
}

/**
 * Normalisiert einen einzelnen Slot-Wert auf 0/1/2.
 * `true` und `1` (alte Binär-Slots) werden zu 1, `false`/leer zu 0.
 *
 * @param {*} value
 * @returns {number}
 */
export function normalizePresenceLevel(value) {
  if (value === true) {
    return PRESENCE_LEVEL_VISIBLE
  }

  if (value === false || value === null || value === undefined) {
    return PRESENCE_LEVEL_NONE
  }

  const numeric = Number(value)

  if (!Number.isFinite(numeric) || numeric <= 0) {
    return PRESENCE_LEVEL_NONE
  }

  return numeric >= PRESENCE_LEVEL_INTERACTION
    ? PRESENCE_LEVEL_INTERACTION
    : PRESENCE_LEVEL_VISIBLE
}

/**
 * Erzeugt eine leere, dichte 96er-Slot-Liste (Grad 0).
 *
 * @returns {number[]}
 */
export function createEmptyPresenceLevels() {
  return new Array(PRESENCE_SLOTS_PER_DAY).fill(PRESENCE_LEVEL_NONE)
}

/**
 * Prüft, ob `rawSlots` die neue dichte 96er-Form (Werte 0/1/2 bzw. boolesch)
 * ist. Eine alte, sparse Index-Liste mit genau 96 Einträgen enthält Werte > 2
 * (alle Indizes 0–95) und fällt dadurch korrekt auf die Altform zurück.
 *
 * @param {*} rawSlots
 * @returns {boolean}
 */
function isDenseSlotArray(rawSlots) {
  if (!Array.isArray(rawSlots) || rawSlots.length !== PRESENCE_SLOTS_PER_DAY) {
    return false
  }

  return rawSlots.every(value => {
    if (
      value === true ||
      value === false ||
      value === null ||
      value === undefined
    ) {
      return true
    }

    const numeric = Number(value)

    return Number.isFinite(numeric) && numeric >= 0 && numeric <= 2
  })
}

/**
 * Normalisiert die gespeicherten Slot-Daten eines Tages auf eine dichte
 * 96er-Liste mit Graden 0/1/2.
 *
 * Unterstützt:
 * - neu: dichte 96er-Liste mit 0/1/2 (auch true/false/1 aus Altbestand),
 * - alt (aktueller Bestand): sortierte Liste aktiver Slot-Indizes,
 * - optional: Liste aus `{slot, value|level}`-Objekten.
 *
 * @param {*} rawSlots
 * @returns {number[]}
 */
export function normalizePresenceLevels(rawSlots) {
  const levels = createEmptyPresenceLevels()

  if (!Array.isArray(rawSlots)) {
    return levels
  }

  if (isDenseSlotArray(rawSlots)) {
    rawSlots.forEach((value, slot) => {
      levels[slot] = normalizePresenceLevel(value)
    })

    return levels
  }

  for (const entry of rawSlots) {
    if (entry && typeof entry === 'object') {
      const slot = Number(entry.slot)

      if (
        Number.isInteger(slot) &&
        slot >= 0 &&
        slot < PRESENCE_SLOTS_PER_DAY
      ) {
        const level = normalizePresenceLevel(
          entry.value ?? entry.level ?? true
        )

        levels[slot] = Math.max(levels[slot], level)
      }

      continue
    }

    const slot = Number(entry)

    if (
      !Number.isInteger(slot) ||
      slot < 0 ||
      slot >= PRESENCE_SLOTS_PER_DAY
    ) {
      continue
    }

    // Alte binäre Index-Liste: aktiver Slot = sichtbar-idle (Grad 1).
    levels[slot] = Math.max(levels[slot], PRESENCE_LEVEL_VISIBLE)
  }

  return levels
}

/**
 * Höchster Grad pro Slot aus zwei dichten Listen (Tages-Merge).
 *
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number[]}
 */
function mergePresenceLevels(a, b) {
  const merged = createEmptyPresenceLevels()

  for (let slot = 0; slot < PRESENCE_SLOTS_PER_DAY; slot += 1) {
    merged[slot] = Math.max(a[slot] ?? 0, b[slot] ?? 0)
  }

  return merged
}

/**
 * Erster/letzter aktiver Slot (Grad >= 1) einer dichten Slot-Liste.
 *
 * @param {number[]} levels
 * @returns {{first: number|null, last: number|null}}
 */
function activeBounds(levels) {
  let first = null
  let last = null

  for (let slot = 0; slot < PRESENCE_SLOTS_PER_DAY; slot += 1) {
    if ((levels[slot] ?? 0) > PRESENCE_LEVEL_NONE) {
      if (first === null) {
        first = slot
      }

      last = slot
    }
  }

  return {first, last}
}

/**
 * Liefert den Präsenz-Grad eines Slots aus einem normalisierten Tag.
 *
 * @param {Object|null|undefined} day
 * @param {number} slot
 * @returns {number}
 */
export function getPresenceLevel(day, slot) {
  if (!day || !Array.isArray(day.slots)) {
    return PRESENCE_LEVEL_NONE
  }

  return normalizePresenceLevel(day.slots[slot])
}

/**
 * Liefert alle aktiven Slot-Indizes (Grad >= 1) eines Tages.
 *
 * @param {Object|null|undefined} day
 * @returns {number[]}
 */
export function getActivePresenceSlots(day) {
  if (!day || !Array.isArray(day.slots)) {
    return []
  }

  const active = []

  for (let slot = 0; slot < PRESENCE_SLOTS_PER_DAY; slot += 1) {
    if (normalizePresenceLevel(day.slots[slot]) >= PRESENCE_LEVEL_VISIBLE) {
      active.push(slot)
    }
  }

  return active
}

/**
 * Entfernt Tage außerhalb des rollierenden 35-Tage-Fensters.
 *
 * @param {*} rawDays
 * @param {number} [now]
 * @returns {Array<{date: string, first: number, last: number, slots: number[]}>}
 */
export function prunePresenceDays(rawDays, now = Date.now()) {
  if (!Array.isArray(rawDays)) {
    return []
  }

  const cutoff = new Date(now)

  cutoff.setHours(0, 0, 0, 0)
  cutoff.setDate(cutoff.getDate() - (PRESENCE_RETENTION_DAYS - 1))

  const cutoffKey = getLocalDateKey(cutoff)

  return rawDays.filter(day => (
    day
    && typeof day === 'object'
    && isValidDateKey(day.date)
    && day.date >= cutoffKey
  ))
}

/**
 * Defensive Normalisierung der gespeicherten Präsenz-Tage:
 * kaputte Einträge raus, Duplikate pro Datum mit Max-Grad zusammenführen,
 * first/last aus den Slots neu berechnen, chronologisch sortieren,
 * optional auf die letzten 35 Tage begrenzen.
 *
 * @param {*} rawDays
 * @param {{now?: number|null}} [options]
 * @returns {Array<{date: string, first: number, last: number, slots: number[]}>}
 */
export function normalizePresenceDays(rawDays, {now = null} = {}) {
  if (!Array.isArray(rawDays)) {
    return []
  }

  const byDate = new Map()

  for (const raw of rawDays) {
    if (!raw || typeof raw !== 'object') {
      continue
    }

    const date = typeof raw.date === 'string' ? raw.date.trim() : ''

    if (!isValidDateKey(date)) {
      continue
    }

    const levels = normalizePresenceLevels(raw.slots)

    if (activeBounds(levels).first === null) {
      continue
    }

    const existing = byDate.get(date)

    if (existing) {
      byDate.set(date, mergePresenceLevels(existing, levels))
    } else {
      byDate.set(date, levels)
    }
  }

  let days = [...byDate.entries()]
  .map(([date, levels]) => {
    const {first, last} = activeBounds(levels)

    return {
      date,
      first,
      last,
      slots: levels
    }
  })
  .sort((a, b) => a.date.localeCompare(b.date))

  if (now !== null) {
    days = prunePresenceDays(days, now)
  }

  return days
}

/**
 * Slot-Index (0–95) eines Zeitstempels in lokaler Zeit.
 * Kurz vor Mitternacht gehört der Slot noch zum laufenden Tag; nach
 * Mitternacht beginnt der neue Tag wieder bei Slot 0.
 *
 * @param {number} timestamp
 * @returns {number}
 */
export function slotIndexForTimestamp(timestamp) {
  const date = new Date(timestamp)

  return Math.floor(
    ((date.getHours() * 60) + date.getMinutes()) / PRESENCE_SLOT_MINUTES
  )
}

/**
 * Uhrzeit "HH:MM" aus Minuten seit Mitternacht (24-h-Format).
 *
 * @param {number} minutes
 * @returns {string}
 */
export function formatMinutesOfDay(minutes) {
  const total = Number(minutes)

  if (!Number.isFinite(total)) {
    return '—'
  }

  const normalized = ((Math.round(total) % 1440) + 1440) % 1440
  const hours = String(Math.floor(normalized / 60)).padStart(2, '0')
  const mins = String(normalized % 60).padStart(2, '0')

  return `${hours}:${mins}`
}

/**
 * Startzeit eines Slots als "HH:MM".
 *
 * @param {number} slot
 * @returns {string}
 */
export function formatSlotStartTime(slot) {
  return formatMinutesOfDay(slot * PRESENCE_SLOT_MINUTES)
}

/**
 * Zeitraum eines Slots als "HH:MM–HH:MM" (letzter Slot endet 24:00).
 *
 * @param {number} slot
 * @returns {string}
 */
export function formatSlotRange(slot) {
  const start = formatMinutesOfDay(slot * PRESENCE_SLOT_MINUTES)
  const endMinutes = (slot + 1) * PRESENCE_SLOT_MINUTES
  const end = endMinutes >= 1440 ? '24:00' : formatMinutesOfDay(endMinutes)

  return `${start}–${end}`
}

/**
 * Zeitspanne vom Start des ersten bis zum Ende des letzten Slots.
 *
 * @param {number|null} firstSlot
 * @param {number|null} lastSlot
 * @returns {string}
 */
export function formatSlotSpan(firstSlot, lastSlot) {
  if (!Number.isInteger(firstSlot) || !Number.isInteger(lastSlot)) {
    return '—'
  }

  const start = formatMinutesOfDay(firstSlot * PRESENCE_SLOT_MINUTES)
  const endMinutes = (lastSlot + 1) * PRESENCE_SLOT_MINUTES
  const end = endMinutes >= 1440 ? '24:00' : formatMinutesOfDay(endMinutes)

  return `${start} – ${end}`
}

/**
 * Fügt den Slot des Zeitstempels mit einem Präsenz-Grad hinzu (und
 * beschneidet alte Tage). Ein Slot behält den höchsten Grad des Tages
 * (Interaktion 2 gewinnt gegen sichtbar-idle 1).
 * Schreibt nicht: liefert neue Daten + `changed`, damit der Aufrufer nur
 * bei echter Änderung speichert.
 *
 * @param {*} rawDays
 * @param {number} [timestamp]
 * @param {number} [level] 1 = sichtbar-idle, 2 = Interaktion
 * @returns {{days: Array<Object>, changed: boolean, pruned: boolean,
 *   date: string, slot: number, level: number}}
 */
export function addPresenceSlot(
  rawDays,
  timestamp = Date.now(),
  level = PRESENCE_LEVEL_VISIBLE
) {
  const safeTimestamp = Number.isFinite(Number(timestamp))
    ? Number(timestamp)
    : Date.now()
  const date = getLocalDateKey(new Date(safeTimestamp))
  const slot = slotIndexForTimestamp(safeTimestamp)
  const safeLevel = normalizePresenceLevel(level) || PRESENCE_LEVEL_VISIBLE
  const normalized = normalizePresenceDays(rawDays, {now: safeTimestamp})
  const rawCount = Array.isArray(rawDays) ? rawDays.length : 0
  const pruned = normalized.length !== rawCount
  const existing = normalized.find(day => day.date === date)
  const existingLevel = existing
    ? getPresenceLevel(existing, slot)
    : PRESENCE_LEVEL_NONE

  if (existingLevel >= safeLevel) {
    return {
      days: normalized,
      // Beschneidung alter Tage gilt als Änderung (einmalig persistieren).
      changed: pruned,
      pruned,
      date,
      slot,
      level: existingLevel
    }
  }

  const days = normalized.map(day => ({...day, slots: [...day.slots]}))

  let target = days.find(day => day.date === date)

  if (!target) {
    target = {
      date,
      first: slot,
      last: slot,
      slots: createEmptyPresenceLevels()
    }
    target.slots[slot] = safeLevel
    days.push(target)
    days.sort((a, b) => a.date.localeCompare(b.date))
  } else {
    target.slots[slot] = Math.max(existingLevel, safeLevel)
    const {first, last} = activeBounds(target.slots)

    target.first = first
    target.last = last
  }

  return {
    days,
    changed: true,
    pruned,
    date,
    slot,
    level: target.slots[slot]
  }
}

/**
 * Fasst aktive Slots zu zusammenhängenden Läufen zusammen (fürs Chart).
 * Wechselt der Präsenz-Grad innerhalb eines Laufs, wird getrennt, damit
 * Interaktion (2) sichtbar bleibt.
 *
 * @param {number[]} levels dichte 96er-Slot-Liste (0/1/2)
 * @returns {Array<{start: number, end: number, level: number}>} end = exklusiv
 */
function buildSlotRuns(levels) {
  const runs = []

  for (let slot = 0; slot < PRESENCE_SLOTS_PER_DAY; slot += 1) {
    const level = normalizePresenceLevel(levels?.[slot])

    if (level <= PRESENCE_LEVEL_NONE) {
      continue
    }

    const last = runs[runs.length - 1]

    if (last && slot === last.end && level === last.level) {
      last.end = slot + 1
    } else {
      runs.push({start: slot, end: slot + 1, level})
    }
  }

  return runs
}

/**
 * Median einer Liste von Uhrzeiten (Minuten seit Mitternacht). Zeiten vor
 * 12 Uhr werden als "nach Mitternacht" (+24 h) gerechnet, damit z. B.
 * 23:50 und 00:10 nicht fälschlich bei 12:00 landen.
 *
 * @param {number[]} minutesList
 * @returns {number|null} Minuten 0–1439
 */
function medianClockMinutes(minutesList) {
  if (!minutesList.length) {
    return null
  }

  const shifted = minutesList
  .map(minutes => (minutes < 720 ? minutes + 1440 : minutes))
  .sort((a, b) => a - b)
  const middle = Math.floor(shifted.length / 2)
  const median = shifted.length % 2 === 1
    ? shifted[middle]
    : (shifted[middle - 1] + shifted[middle]) / 2

  return ((Math.round(median) % 1440) + 1440) % 1440
}

/**
 * Lokale Mitternacht eines Datums-Schlüssels "YYYY-MM-DD" (ms).
 *
 * @param {string} dateKey
 * @returns {number}
 */
function dateKeyToMidnight(dateKey) {
  const [year, month, day] = String(dateKey).split('-').map(Number)

  return new Date(year, month - 1, day).getTime()
}

/**
 * Aufsteh-Signal eines Präsenz-Tages: erster aktiver Slot des Tages, aber
 * nur wenn davor eine längere Lücke liegt. So zählt ein über Mitternacht
 * sichtbarer Tab nicht fälschlich 00:00 als Aufstehzeit. Fehlt der Vortag
 * (Lücke in den Daten), ist der Erstkontakt ein gültiges Signal.
 *
 * @param {Object} day normalisierter Tag (`date`, `first`, `last`, `slots`)
 * @param {Object|null} [previousDay] chronologisch vorheriger vorhandener Tag
 * @returns {number|null} Minuten seit Mitternacht oder null (kein Signal)
 */
export function presenceDayWakeMinutes(day, previousDay = null) {
  const first = Number.isInteger(day?.first)
    ? day.first
    : activeBounds(day?.slots ?? []).first

  if (
    !day?.date ||
    !Number.isInteger(first) ||
    first < 0 ||
    first >= PRESENCE_SLOTS_PER_DAY
  ) {
    return null
  }

  const wakeMinutes = first * PRESENCE_SLOT_MINUTES

  if (!previousDay?.date) {
    return wakeMinutes
  }

  const prevLast = Number.isInteger(previousDay.last)
    ? previousDay.last
    : activeBounds(previousDay.slots ?? []).last

  if (
    !Number.isInteger(prevLast) ||
    prevLast < 0 ||
    prevLast >= PRESENCE_SLOTS_PER_DAY
  ) {
    return wakeMinutes
  }

  const currentStart = dateKeyToMidnight(day.date) + (wakeMinutes * 60_000)
  const previousEnd = dateKeyToMidnight(previousDay.date)
    + ((prevLast + 1) * PRESENCE_SLOT_MINUTES * 60_000)
  const gapMinutes = (currentStart - previousEnd) / 60_000

  return gapMinutes >= PRESENCE_WAKE_MIN_GAP_MINUTES ? wakeMinutes : null
}

/**
 * Baut die read-only Wake-Statistik für den gewählten Zeitraum.
 *
 * @param {*} rawDays gespeicherte Präsenz-Tage
 * @param {number} rangeDays 3/7/14/30
 * @param {number} [now]
 * @returns {{
 *   rangeDays: number,
 *   rows: Array<{dateKey: string, date: Date, slots: number[],
 *     activeMinutes: number, interactionMinutes: number,
 *     firstSlot: number|null, lastSlot: number|null,
 *     runs: Array<{start: number, end: number, level: number}>}>,
 *   recordedCount: number,
 *   totalDays: number,
 *   recordedPercent: number,
 *   hasPresence: boolean,
 *   today: {hasData: boolean, firstSlot: number|null, lastSlot: number|null,
 *     activeMinutes: number, interactionMinutes: number},
 *   averageActiveMinutes: number|null,
 *   wakeMedianMinutes: number|null
 * }}
 */
export function buildPresenceSummary(rawDays, rangeDays, now = Date.now()) {
  const safeRange = [3, 7, 14, 30].includes(Number(rangeDays))
    ? Number(rangeDays)
    : 3
  const safeNow = Number.isFinite(Number(now)) ? Number(now) : Date.now()
  const normalized = normalizePresenceDays(rawDays, {now: safeNow})
  const byDate = new Map(normalized.map(day => [day.date, day]))
  const endDate = new Date(safeNow)

  endDate.setHours(0, 0, 0, 0)

  const rows = []

  for (let offset = safeRange - 1; offset >= 0; offset -= 1) {
    const date = new Date(endDate)

    date.setDate(date.getDate() - offset)

    const dateKey = getLocalDateKey(date)
    const day = byDate.get(dateKey)
    const slots = day ? [...day.slots] : createEmptyPresenceLevels()
    const activeCount = slots.filter(
      level => level >= PRESENCE_LEVEL_VISIBLE
    ).length
    const interactionCount = slots.filter(
      level => level >= PRESENCE_LEVEL_INTERACTION
    ).length

    rows.push({
      dateKey,
      date,
      slots,
      activeMinutes: activeCount * PRESENCE_SLOT_MINUTES,
      interactionMinutes: interactionCount * PRESENCE_SLOT_MINUTES,
      firstSlot: day ? day.first : null,
      lastSlot: day ? day.last : null,
      runs: buildSlotRuns(slots)
    })
  }

  const recorded = rows.filter(row => row.activeMinutes > 0)
  const recordedCount = recorded.length
  const today = rows[rows.length - 1] ?? null
  const averageActiveMinutes = recordedCount > 0
    ? recorded.reduce((sum, row) => sum + row.activeMinutes, 0) / recordedCount
    : null
  const wakeMedianMinutes = medianClockMinutes(
    recorded.map(row => row.firstSlot * PRESENCE_SLOT_MINUTES)
  )

  return {
    rangeDays: safeRange,
    rows,
    recordedCount,
    totalDays: safeRange,
    recordedPercent: safeRange > 0
      ? Math.round((recordedCount / safeRange) * 100)
      : 0,
    hasPresence: recordedCount > 0,
    today: {
      hasData: Boolean(today && today.activeMinutes > 0),
      firstSlot: today?.firstSlot ?? null,
      lastSlot: today?.lastSlot ?? null,
      activeMinutes: today?.activeMinutes ?? 0,
      interactionMinutes: today?.interactionMinutes ?? 0
    },
    averageActiveMinutes,
    wakeMedianMinutes
  }
}
