/**
 * -------------------------------------------------------------------------
 * Activity Tracking (Chat → Aktivität)
 *
 * Wandelt eine Chat-Eingabe wie „walk 30 min", „gelaufen 5km", „bike 20 km"
 * oder „jog 40 min" in einen Aktivitäts-Eintrag (`hgc-activities`).
 *
 * Regeln:
 * - Es muss ein Aktivitäts-Trigger UND mindestens ein Wert (Dauer oder
 *   Distanz) erkannt werden – sonst wird nichts gebucht.
 * - Fehlt einer der beiden Werte, wird er über das Tempo der Aktivität
 *   geschätzt und mit `estimated` markiert; der andere bleibt `measured`.
 * - Tempo: Walk 12 min/km, Jog 6,5 min/km, Sprint 4 min/km, Rad über
 *   Durchschnittsgeschwindigkeit 18 km/h (≈ 3,33 min/km).
 * - XP = Minuten × globale Duration-Rate (`trackingPointsPerMinute`).
 * -------------------------------------------------------------------------
 */

import {useStoreActivities} from '@/stores/activities/storeActivities'
import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'

/**
 * Aktivitäts-Modelle. `paceMinPerKm` und `speedKmh` sind zwei Schreibweisen
 * desselben Tempos; Rad nutzt bewusst die Geschwindigkeit.
 */
export const ACTIVITY_MODELS = {
  walk: {
    kind: 'walk',
    label: 'Walk',
    impact: 'medium',
    paceMinPerKm: 12,
    triggers: [
      'walk',
      'walked',
      'walking',
      'war laufen',
      'gelaufen',
      'spazieren',
      'spaziert',
      'spaziergang',
      'draussen',
      'unterwegs'
    ]
  },
  cycle: {
    kind: 'cycle',
    label: 'Rad',
    impact: 'medium',
    speedKmh: 18,
    triggers: [
      'rad',
      'radfahren',
      'fahrrad',
      'fahrradfahren',
      'bike',
      'biking',
      'cycle',
      'cycling',
      'velo',
      'e-bike',
      'ebike',
      'mit dem rad'
    ]
  },
  jog: {
    kind: 'jog',
    label: 'Jog',
    impact: 'high',
    paceMinPerKm: 6.5,
    triggers: [
      'jog',
      'joggen',
      'jogging',
      'war joggen',
      'laufen',
      'lauf',
      'dauerlauf',
      'run',
      'running'
    ]
  },
  sprint: {
    kind: 'sprint',
    label: 'Sprint',
    impact: 'high',
    paceMinPerKm: 4,
    triggers: [
      'sprint',
      'sprints',
      'sprinte',
      'gesprintet',
      'spurt',
      'spurts'
    ]
  },
  driving: {
    kind: 'driving',
    label: 'Autofahren',
    impact: 'low',
    speedKmh: 50,
    // Gesundheitlich kein Trainingswert → verminderte XP-Rate.
    lowImpact: true,
    triggers: [
      'driving',
      'drive',
      'gefahren',
      'autofahrt',
      'auto gefahren',
      'mit dem auto',
      'car',
      'pkw',
      'auto'
    ]
  },
  train: {
    kind: 'train',
    label: 'Zug',
    impact: 'low',
    speedKmh: 80,
    // Reisezeit statt Training → verminderte XP-Rate.
    lowImpact: true,
    triggers: [
      'train ride',
      'mit der bahn',
      'sbahn',
      's-bahn',
      'bahn',
      'zug',
      'ice',
      'train'
    ]
  }
}

const MAX_DURATION_SECONDS = 24 * 60 * 60
const MAX_DISTANCE_KM = 1000

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim()
}

function toNumber(value) {
  return Number(String(value).replace(',', '.'))
}

/**
 * Tempo eines Modells als Minuten pro Kilometer.
 *
 * @param {Object} model
 * @returns {number}
 */
export function activityPaceMinPerKm(model) {
  if (!model) {
    return 0
  }

  if (Number(model.paceMinPerKm) > 0) {
    return Number(model.paceMinPerKm)
  }

  return Number(model.speedKmh) > 0
    ? 60 / Number(model.speedKmh)
    : 0
}

/**
 * Erkennt ein Aktivitäts-Modell als eigenes Wort irgendwo in der Eingabe.
 *
 * @param {string} text normalisierter Text
 * @returns {Object|null}
 */
function findModel(text) {
  const models = Object.values(ACTIVITY_MODELS)
    // Längere Trigger zuerst („war laufen" vor „laufen").
    .flatMap(model => model.triggers.map(trigger => ({model, trigger})))
    .sort((a, b) => b.trigger.length - a.trigger.length)

  for (const entry of models) {
    const pattern = new RegExp(`(^|\\s)${entry.trigger}(\\s|$)`, 'u')

    if (pattern.test(text)) {
      return entry
    }
  }

  return null
}

/**
 * Bekannte Einheiten hinter einer Zahl. Alles andere beendet den Werteteil
 * und beginnt den Kommentar.
 */
const AMOUNT_UNITS = Object.freeze({
  h: 'hours',
  std: 'hours',
  stunde: 'hours',
  stunden: 'hours',
  hour: 'hours',
  hours: 'hours',
  hr: 'hours',
  hrs: 'hours',
  min: 'minutes',
  mins: 'minutes',
  minute: 'minutes',
  minuten: 'minutes',
  minutes: 'minutes',
  km: 'distance',
  kilometer: 'distance',
  kilometern: 'distance',
  mi: 'miles',
  mile: 'miles',
  miles: 'miles'
})

/**
 * Liest Dauer/Distanz ab dem Text hinter dem Trigger. Sobald ein Wort kommt,
 * das keine Zahl+Einheit ist, gilt der Rest als **Kommentar**
 * (z. B. „walk 20 min am Fluss" → 20 min, Kommentar „am Fluss").
 *
 * @param {string} text normalisierter Text (ohne Trigger)
 * @returns {{durationSeconds: number, distanceKm: number, comment: string}}
 */
function readAmounts(text) {
  let rest = String(text || '')
  let durationSeconds = 0
  let distanceKm = 0
  let consumed = false

  // Zahl + optionale Einheit am Anfang des Resttexts.
  const amountPattern = /^\s*(\d+(?:[.,]\d+)?)\s*([a-zäöüß]+)?/iu

  while (rest.length) {
    const match = rest.match(amountPattern)

    if (!match) {
      break
    }

    const value = toNumber(match[1])
    const unitRaw = String(match[2] || '').toLowerCase()
    const unit = unitRaw ? AMOUNT_UNITS[unitRaw] : 'minutes'

    // Unbekanntes Wort direkt hinter der Zahl → ab hier Kommentar.
    if (unitRaw && !unit) {
      break
    }

    if (unit === 'hours') {
      durationSeconds += value * 3600
    } else if (unit === 'minutes') {
      durationSeconds += value * 60
    } else if (unit === 'miles') {
      distanceKm += value * 1.609344
    } else {
      distanceKm += value
    }

    consumed = true
    rest = rest.slice(match[0].length)
  }

  const comment = rest
    .replace(/^[\s,;:.–—-]+/u, '')
    .trim()
    .slice(0, 200)

  return {
    durationSeconds: consumed
      ? Math.min(Math.max(0, Math.round(durationSeconds)), MAX_DURATION_SECONDS)
      : 0,
    distanceKm: consumed
      ? Math.round(Math.min(Math.max(0, distanceKm), MAX_DISTANCE_KM) * 100) / 100
      : 0,
    comment
  }
}

/**
 * Prüft eine Chat-Eingabe auf ein Aktivitäts-Tracking.
 *
 * @param {string} raw Roheingabe aus dem Storyline-Feld
 * @returns {{kind: string, trigger: string, durationSeconds: number,
 *   distanceKm: number}|null} null = kein Treffer
 */
export function parseActivityInput(raw) {
  const text = normalizeText(raw)

  if (!text) {
    return null
  }

  const found = findModel(text)

  if (!found) {
    return null
  }

  // Alles hinter dem Trigger wird gelesen: erst Werte, dann Kommentar.
  const triggerIndex = text.indexOf(found.trigger)
  const afterTrigger = triggerIndex >= 0
    ? text.slice(triggerIndex + found.trigger.length)
    : text

  const parsed = readAmounts(afterTrigger)

  // Rückwärts-Schreibweise („20 min walk"): Werte stehen vor dem Trigger.
  if (
    parsed.durationSeconds <= 0 &&
    parsed.distanceKm <= 0 &&
    triggerIndex > 0
  ) {
    const before = readAmounts(text.slice(0, triggerIndex))

    if (before.durationSeconds > 0 || before.distanceKm > 0) {
      return {
        kind: found.model.kind,
        trigger: found.trigger,
        ...before,
        comment: parsed.comment
      }
    }
  }

  return {
    kind: found.model.kind,
    trigger: found.trigger,
    ...parsed,
    comment: restoreCommentCase(raw, parsed.comment)
  }
}

/**
 * Der Parser arbeitet auf kleingeschriebenem Text. Für den Kommentar wird
 * die ursprüngliche Schreibweise aus der Roheingabe zurückgeholt (gleiche
 * Wortanzahl am Ende).
 *
 * @param {string} raw Roheingabe
 * @param {string} comment normalisierter Kommentar
 * @returns {string}
 */
function restoreCommentCase(raw, comment) {
  if (!comment) {
    return ''
  }

  const count = comment.split(/\s+/).filter(Boolean).length
  const words = String(raw || '').trim().split(/\s+/)

  if (!count || words.length < count) {
    return comment
  }

  return words
    .slice(-count)
    .join(' ')
    .replace(/^[\s,;:.–—-]+/u, '')
    .trim()
}

/**
 * Ergänzt den fehlenden Wert über das Tempo der Aktivität und markiert ihn
 * als geschätzt. Ohne beide Werte gibt es kein Ergebnis.
 *
 * @param {{kind: string, durationSeconds?: number, distanceKm?: number}} input
 * @returns {{durationSeconds: number, distanceKm: number,
 *   durationSource: 'measured'|'estimated'|null,
 *   distanceSource: 'measured'|'estimated'|null}|null}
 */
export function estimateActivityValues(input = {}) {
  const model = ACTIVITY_MODELS[input.kind] ?? ACTIVITY_MODELS.walk
  const pace = activityPaceMinPerKm(model)

  const measuredDuration = Math.max(0, Number(input.durationSeconds) || 0)
  const measuredDistance = Math.max(0, Number(input.distanceKm) || 0)

  if (measuredDuration <= 0 && measuredDistance <= 0) {
    return null
  }

  let durationSeconds = measuredDuration
  let distanceKm = measuredDistance

  if (durationSeconds <= 0) {
    durationSeconds = Math.round(distanceKm * pace * 60)
  }

  if (distanceKm <= 0) {
    distanceKm = Math.round((durationSeconds / 60 / pace) * 100) / 100
  }

  return {
    durationSeconds,
    distanceKm,
    durationSource: measuredDuration > 0 ? 'measured' : 'estimated',
    distanceSource: measuredDistance > 0 ? 'measured' : 'estimated'
  }
}

/**
 * Bucht einen Aktivitäts-Eintrag und liefert die Belohnung für die Animation.
 * Low-Impact-Aktivitäten (Autofahren, Zug) nutzen die halbierte Rate.
 *
 * @param {{kind: string, durationSeconds?: number, distanceKm?: number}} input
 * @returns {Promise<{entry: Object, minutes: number, rate: number,
 *   lowImpact: boolean, xp: number}|null>}
 */
export async function trackActivity(input) {
  const values = estimateActivityValues(input)

  if (!values) {
    return null
  }

  const store = useStoreActivities()
  const entry = store.addEntry({
    kind: input.kind,
    note: String(input.comment || '').trim(),
    ...values
  })

  if (!entry) {
    return null
  }

  const model = ACTIVITY_MODELS[input.kind] ?? ACTIVITY_MODELS.walk
  const lowImpact = model.lowImpact === true
  const impact = model.impact ?? (lowImpact ? 'low' : 'medium')
  const rates = getTrackingRates()
  const rate = impact === 'low'
    ? Number(rates.pointsPerMinuteLow) || 0
    : impact === 'high'
      ? Number(rates.pointsPerMinuteHigh) || 0
      : Number(rates.pointsPerMinute) || 0
  const minutes = entry.durationSeconds / 60

  return {
    entry,
    minutes,
    rate,
    lowImpact,
    impact,
    xp: Math.round(minutes * rate)
  }
}
