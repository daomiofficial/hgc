/**
 * -------------------------------------------------------------------------
 * Event-Ledger (reine Helfer)
 *
 * Beschreibung:
 * Das Ledger ist ein Kontoauszug der App: Jede fachliche Buchung erzeugt
 * GENAU EINE unveränderliche Zeile. Statistiken, Charakterpunkte und die
 * Storyline lesen daraus, statt eigene Summen zu pflegen.
 *
 * Regel für „fachlich": Das Ereignis ändert einen Zustand oder bucht eine
 * Ressource (XP, Mastery, Zeit, Menge, Abschluss). Öffnen von Seiten,
 * Tab-Wechsel, Scrollen o. Ä. gehören NICHT hier hinein.
 *
 * Eine Zeile (Event):
 * {
 *   id:        'evt-<zeit>-<zufall>',
 *   at:        ISO/ms  Zeitpunkt der Buchung,
 *   source:    'workout' | 'activities' | 'nutrition' | 'sleep'
 *              | 'skilltree' | 'questline' | 'storyline' | 'system',
 *   type:      'session' | 'meal' | 'water' | 'sleep' | 'wake'
 *              | 'skill-rep' | 'level-up' | 'quest' | 'open' | …,
 *   amount:    Zahl (Dauer, Menge, Reps, Stufe),
 *   unit:      'min' | 'km' | 'reps' | 'g' | 'ml' | 'level' | '',
 *   xp:        gutgeschriebene XP (0, wenn keine),
 *   mastery:   gutgeschriebene Mastery (0, wenn keine),
 *   refId:     ID des Domänen-Datensatzes (Idempotenz gegen Doppelzählung),
 *   meta:      kleine Zusatzdaten (Titel, Quelle, Formel-Version),
 *   formulaVersion: Version der Punkteformel, mit der gerechnet wurde
 * }
 *
 * Dieses Modul enthält KEINEN Store und KEINEN Storage-Zugriff – nur
 * Normalisierung und Prüfungen, damit Store und Service dieselbe Wahrheit
 * benutzen.
 * -------------------------------------------------------------------------
 */

/** Version der Punkteformel (bei Formeländerungen erhöhen). */
export const LEDGER_FORMULA_VERSION = 1

/** Erlaubte Quellen – neue Tools hier ergänzen. */
export const LEDGER_SOURCES = Object.freeze([
  'workout',
  'activities',
  'nutrition',
  'sleep',
  'skilltree',
  'questline',
  'storyline',
  'system'
])

/** Maximale Zeilenzahl; älteste Zeilen fallen zuerst heraus. */
export const LEDGER_MAX_EVENTS = 5000

/**
 * Zahl oder 0 (auch bei Strings/NaN).
 *
 * @param {*} value
 * @returns {number}
 */
function numberOrZero(value) {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Erzeugt eine eindeutige Event-ID (ohne crypto-Zwang, offline-fähig).
 *
 * @param {number} at Zeitpunkt in ms
 * @returns {string}
 */
function createEventId(at) {
  const random = Math.random().toString(36).slice(2, 8)

  return `evt-${at.toString(36)}-${random}`
}

/**
 * Normalisiert eine Event-Zeile. Unbekannte Quellen/Typen werden übernommen,
 * aber auf sichere Grundtypen gezwungen (keine Objekte in Zahlenfeldern).
 *
 * @param {Object} input Rohdaten
 * @param {number} [now] Fallback-Zeitpunkt
 * @returns {Object|null} gültiges Event oder null
 */
export function normalizeEvent(input, now = Date.now()) {
  if (!input || typeof input !== 'object') {
    return null
  }

  const at = Number(input.at) || now
  const source = String(input.source || 'system')
  const type = String(input.type || 'unknown')

  return {
    id: String(input.id || createEventId(at)),
    at,
    source,
    type,
    amount: numberOrZero(input.amount),
    unit: String(input.unit || ''),
    xp: numberOrZero(input.xp),
    mastery: numberOrZero(input.mastery),
    refId: input.refId ? String(input.refId) : '',
    formulaVersion: Number(input.formulaVersion) || LEDGER_FORMULA_VERSION,
    meta: input.meta && typeof input.meta === 'object' ? input.meta : {}
  }
}

/**
 * Baut eine neue Event-Zeile aus den Buchungsdaten.
 *
 * @param {Object} input
 * @param {string} input.source Tool/Quelle
 * @param {string} input.type Art der Buchung
 * @param {Object} [rest] amount/unit/xp/mastery/refId/meta
 * @returns {Object} Event
 */
export function createEvent({source, type, ...rest}) {
  return normalizeEvent({...rest, source, type, at: rest.at || Date.now()})
}

/**
 * Kürzt eine Event-Liste auf `LEDGER_MAX_EVENTS` (älteste zuerst raus).
 * Erwartet chronologische Reihenfolge (alt → neu).
 *
 * @param {Object[]} events
 * @returns {Object[]}
 */
export function pruneEvents(events) {
  if (!Array.isArray(events) || events.length <= LEDGER_MAX_EVENTS) {
    return Array.isArray(events) ? events : []
  }

  return events.slice(events.length - LEDGER_MAX_EVENTS)
}

/**
 * Summen über eine Event-Liste (Basis für Statistik/Charakterpunkte).
 *
 * @param {Object[]} events
 * @returns {{count: number, xp: number, mastery: number}}
 */
export function sumEvents(events) {
  const list = Array.isArray(events) ? events : []

  return list.reduce(
    (acc, event) => ({
      count: acc.count + 1,
      xp: acc.xp + numberOrZero(event.xp),
      mastery: acc.mastery + numberOrZero(event.mastery)
    }),
    {count: 0, xp: 0, mastery: 0}
  )
}

/**
 * Filter für Abfragen: Zeitraum, Quelle, Typ.
 *
 * @param {Object[]} events
 * @param {{from?: number, to?: number, source?: string, type?: string,
 *   refId?: string}} [filter]
 * @returns {Object[]}
 */
export function filterEvents(events, filter = {}) {
  const list = Array.isArray(events) ? events : []

  return list.filter(event => {
    if (filter.from && event.at < filter.from) return false
    if (filter.to && event.at > filter.to) return false
    if (filter.source && event.source !== filter.source) return false
    if (filter.type && event.type !== filter.type) return false
    if (filter.refId && event.refId !== filter.refId) return false

    return true
  })
}
