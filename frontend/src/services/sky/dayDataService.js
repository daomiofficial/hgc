/**
 * -------------------------------------------------------------------------
 * Day Data Service (Tagesdaten)
 *
 * Lokale Sonnen-/Mondzeiten für die „Tagesdaten“-Expansion im Sleep-Modul.
 * Berechnung mit `suncalc` (MIT, offline, keine API); Koordinaten bleiben
 * ausschließlich lokal in `hgc-config.dayDataLocation`.
 * -------------------------------------------------------------------------
 */

import * as SunCalc from 'suncalc'

export const MOON_PHASE_COUNT = 8

function toFiniteNumber(value) {
  const number = Number(value)

  return Number.isFinite(number) ? number : null
}

/**
 * Normalisiert Koordinaten `{latitude, longitude}`; ungültig → null.
 *
 * @param {*} raw
 * @returns {{latitude: number, longitude: number}|null}
 */
export function normalizeDayDataLocation(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null
  }

  const latitude = toFiniteNumber(raw.latitude)
  const longitude = toFiniteNumber(raw.longitude)

  if (
    latitude === null ||
    longitude === null ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null
  }

  const label = typeof raw.label === 'string'
    ? raw.label.trim().slice(0, 120)
    : ''

  return {
    latitude: Math.round(latitude * 1e6) / 1e6,
    longitude: Math.round(longitude * 1e6) / 1e6,
    ...(label ? {label} : {})
  }
}

export function isValidDayDataLocation(location) {
  return normalizeDayDataLocation(location) !== null
}

function dateToTimestamp(value) {
  return value instanceof Date && !Number.isNaN(value.getTime())
    ? value.getTime()
    : null
}

/**
 * Tagesdaten für jetzt am angegebenen Standort.
 * Liefert null bei ungültigem Standort; nicht sichtbare Sonnen-/Mondereignisse
 * (z. B. Polargebiete) sind `null`.
 *
 * @param {{now?: number, latitude?: number, longitude?: number}} [options]
 * @returns {{
 *   generatedAt: number,
 *   sunrise: number|null,
 *   sunset: number|null,
 *   moonrise: number|null,
 *   moonset: number|null,
 *   moonAlwaysUp: boolean,
 *   moonAlwaysDown: boolean,
 *   moonPhaseIndex: number,
 *   moonIlluminationPercent: number
 * }|null}
 */
export function buildDayData(options = {}) {
  const location = normalizeDayDataLocation({
    latitude: options.latitude,
    longitude: options.longitude
  })

  if (!location) {
    return null
  }

  const rawNow = Number(options.now)
  const now = Number.isFinite(rawNow) ? rawNow : Date.now()
  const date = new Date(now)
  const sunTimes = SunCalc.getTimes(
    date,
    location.latitude,
    location.longitude
  )
  const moonTimes = SunCalc.getMoonTimes(
    date,
    location.latitude,
    location.longitude
  )
  const moonIllumination = SunCalc.getMoonIllumination(date)
  const rawPhase = Number(moonIllumination?.phase)
  const phaseIndex = Number.isFinite(rawPhase)
    ? ((Math.round(rawPhase * MOON_PHASE_COUNT) % MOON_PHASE_COUNT) +
      MOON_PHASE_COUNT) % MOON_PHASE_COUNT
    : 0
  const rawFraction = Number(moonIllumination?.fraction)
  const illuminationPercent = Number.isFinite(rawFraction)
    ? Math.min(100, Math.max(0, Math.round(rawFraction * 100)))
    : 0

  return {
    generatedAt: now,
    sunrise: dateToTimestamp(sunTimes?.sunrise),
    sunset: dateToTimestamp(sunTimes?.sunset),
    moonrise: dateToTimestamp(moonTimes?.rise),
    moonset: dateToTimestamp(moonTimes?.set),
    moonAlwaysUp: moonTimes?.alwaysUp === true,
    moonAlwaysDown: moonTimes?.alwaysDown === true,
    moonPhaseIndex: phaseIndex,
    moonIlluminationPercent: illuminationPercent
  }
}
