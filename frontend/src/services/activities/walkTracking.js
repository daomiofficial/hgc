/**
 * -------------------------------------------------------------------------
 * Walk Tracking (Chat → Aktivität)
 *
 * Wandelt eine Chat-Eingabe wie „walk 30 min", „gelaufen 5km" oder
 * „war laufen 1h" in einen Aktivitäts-Eintrag (`hgc-activities`).
 *
 * Regeln:
 * - Es muss ein Walk-Trigger UND mindestens ein Wert (Dauer oder Distanz)
 *   erkannt werden – sonst wird nichts gebucht.
 * - Fehlt einer der beiden Werte, wird er geschätzt (Default 12 min/km)
 *   und mit `estimated` markiert; der andere bleibt `measured`.
 * - XP = Minuten × globale Duration-Rate (`trackingPointsPerMinute`).
 *
 * Bewusst noch kein generischer Resolver: Phase 2 ist Walking. Die
 * Aufteilung (`parseWalkInput` / `estimateWalkValues` / `trackWalkActivity`)
 * ist aber schon so geschnitten, dass weitere Modelle daneben passen.
 * -------------------------------------------------------------------------
 */

import {useStoreActivities} from '@/stores/activities/storeActivities'
import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'

// Geh-Tempo als Schätzbasis: 1 km ≈ 12 Minuten.
export const WALK_PACE_MINUTES_PER_KM = 12

// Trigger-Wörter (normalisiert: klein, ohne Satzzeichen).
const WALK_TRIGGERS = [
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
 * Erkennt einen Walk-Trigger als eigenes Wort irgendwo in der Eingabe.
 *
 * @param {string} text normalisierter Text
 * @returns {string} gefundener Trigger oder ''
 */
function findTrigger(text) {
  for (const trigger of WALK_TRIGGERS) {
    const pattern = new RegExp(`(^|\\s)${trigger}(\\s|$)`, 'u')

    if (pattern.test(text)) {
      return trigger
    }
  }

  return ''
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
 * Prüft eine Chat-Eingabe auf ein Walk-Tracking.
 *
 * @param {string} raw Roheingabe aus dem Storyline-Feld
 * @returns {{trigger: string, durationSeconds: number, distanceKm: number}|null}
 *   null = kein Walk-Trigger; Werte 0 = Trigger erkannt, aber (noch) keine
 *   Menge angegeben.
 */
export function parseWalkInput(raw) {
  const text = normalizeText(raw)

  if (!text) {
    return null
  }

  const trigger = findTrigger(text)

  if (!trigger) {
    return null
  }

  return {trigger, ...readAmounts(text)}
}

/**
 * Ergänzt den fehlenden Wert über das Geh-Tempo und markiert ihn als
 * geschätzt. Ohne beide Werte gibt es kein Ergebnis.
 *
 * @param {{durationSeconds?: number, distanceKm?: number}} input
 * @returns {{durationSeconds: number, distanceKm: number,
 *   durationSource: 'measured'|'estimated'|null,
 *   distanceSource: 'measured'|'estimated'|null}|null}
 */
export function estimateWalkValues(input = {}) {
  const measuredDuration = Math.max(0, Number(input.durationSeconds) || 0)
  const measuredDistance = Math.max(0, Number(input.distanceKm) || 0)

  if (measuredDuration <= 0 && measuredDistance <= 0) {
    return null
  }

  let durationSeconds = measuredDuration
  let distanceKm = measuredDistance

  if (durationSeconds <= 0) {
    durationSeconds = Math.round(
      distanceKm * WALK_PACE_MINUTES_PER_KM * 60
    )
  }

  if (distanceKm <= 0) {
    const kmPerHour = 60 / WALK_PACE_MINUTES_PER_KM

    distanceKm = Math.round((durationSeconds / 3600) * kmPerHour * 100) / 100
  }

  return {
    durationSeconds,
    distanceKm,
    durationSource: measuredDuration > 0 ? 'measured' : 'estimated',
    distanceSource: measuredDistance > 0 ? 'measured' : 'estimated'
  }
}

/**
 * Bucht einen Walking-Eintrag und liefert die Belohnung für die Animation.
 *
 * @param {{durationSeconds?: number, distanceKm?: number}} input
 * @returns {Promise<{entry: Object, xp: number, minutes: number, rate: number}|null>}
 */
export async function trackWalkActivity(input) {
  const values = estimateWalkValues(input)

  if (!values) {
    return null
  }

  const store = useStoreActivities()
  const entry = store.addEntry({kind: 'walk', ...values})

  if (!entry) {
    return null
  }

  const rate = Number(getTrackingRates().pointsPerMinute) || 0
  const minutes = entry.durationSeconds / 60

  return {
    entry,
    minutes,
    rate,
    xp: Math.round(minutes * rate)
  }
}
