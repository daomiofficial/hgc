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
 * Summiert alle Zeitangaben (Stunden/Minuten) und Distanzen (km) im Text.
 *
 * @param {string} text normalisierter Text
 * @returns {{durationSeconds: number, distanceKm: number}}
 */
function readAmounts(text) {
  let durationSeconds = 0
  let distanceKm = 0

  const hoursPattern = /(\d+(?:[.,]\d+)?)\s*(?:h|std|stunde|stunden|hours?|hrs?)\b/gu
  const minutesPattern = /(\d+(?:[.,]\d+)?)\s*(?:min|mins|minute|minuten|minutes)\b/gu
  const kmPattern = /(\d+(?:[.,]\d+)?)\s*(?:km|kilometer)\b/gu

  for (const match of text.matchAll(hoursPattern)) {
    durationSeconds += Math.round(toNumber(match[1]) * 3600)
  }

  for (const match of text.matchAll(minutesPattern)) {
    durationSeconds += Math.round(toNumber(match[1]) * 60)
  }

  for (const match of text.matchAll(kmPattern)) {
    distanceKm += toNumber(match[1])
  }

  // Nackte Zahl ohne Einheit (z. B. „walk 30") gilt als Minuten – nur wenn
  // keine andere Einheit erkannt wurde und die Zahl am Ende steht.
  if (durationSeconds <= 0 && distanceKm <= 0) {
    const bare = text.match(/(?:^|\s)(\d+(?:[.,]\d+)?)$/u)

    if (bare) {
      durationSeconds = Math.round(toNumber(bare[1]) * 60)
    }
  }

  return {
    durationSeconds: Math.min(
      Math.max(0, durationSeconds),
      MAX_DURATION_SECONDS
    ),
    distanceKm: Math.round(
      Math.min(Math.max(0, distanceKm), MAX_DISTANCE_KM) * 100
    ) / 100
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

  return {
    kind: found.model.kind,
    trigger: found.trigger,
    ...readAmounts(text)
  }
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
  const entry = store.addEntry({kind: input.kind, ...values})

  if (!entry) {
    return null
  }

  const model = ACTIVITY_MODELS[input.kind] ?? ACTIVITY_MODELS.walk
  const lowImpact = model.lowImpact === true
  const rates = getTrackingRates()
  const rate = lowImpact
    ? Number(rates.pointsPerMinuteLow) || 0
    : Number(rates.pointsPerMinute) || 0
  const minutes = entry.durationSeconds / 60

  return {
    entry,
    minutes,
    rate,
    lowImpact,
    xp: Math.round(minutes * rate)
  }
}
