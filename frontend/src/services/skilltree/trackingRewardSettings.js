/**
 * -------------------------------------------------------------------------
 * Tracking-Reward Settings
 *
 * Zentraler Zugriffspunkt für die Punkte-Raten des Skill-Trackings:
 * - Punkte pro Minute (Wissen → XP, Workout → Mastery)
 * - Punkte pro Rep (Reps → Mastery)
 *
 * Quelle der Wahrheit ist der Skilltree-Settings-Store
 * (`hgc-skilltree-settings`), damit die Werte geräteübergreifend über den
 * bestehenden Sync wandern. Die reinen Rechenfunktionen in
 * `@/utils/skilltree/trackingRewards` bekommen die Raten als Parameter.
 *
 * Wichtig: Eine Änderung wirkt nur auf NEUE Buchungen. Bereits gebuchte
 * Statistik-Einträge behalten ihre gespeicherten Summen.
 * -------------------------------------------------------------------------
 */

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {
  DEFAULT_MASTERY_PER_MINUTE,
  DEFAULT_MASTERY_PER_MINUTE_HIGH,
  DEFAULT_MASTERY_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_MINUTE_HIGH,
  DEFAULT_POINTS_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_REP,
  normalizeTrackingPoints
} from '@/utils/skilltree/trackingRewards'

export {
  DEFAULT_MASTERY_PER_MINUTE,
  DEFAULT_MASTERY_PER_MINUTE_HIGH,
  DEFAULT_MASTERY_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_MINUTE_HIGH,
  DEFAULT_POINTS_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_REP,
  normalizeTrackingPoints
}

/**
 * Liest die aktuell gültigen Raten aus dem zentralen Store.
 *
 * @returns {{pointsPerMinute: number, pointsPerMinuteLow: number,
 *   pointsPerMinuteHigh: number, masteryPerMinute: number,
 *   masteryPerMinuteLow: number, masteryPerMinuteHigh: number,
 *   pointsPerRep: number}}
 */
export function getTrackingRates() {
  const store = useSkillTreeSettingsStore()

  return {
    pointsPerMinute: normalizeTrackingPoints(
      store.trackingPointsPerMinute,
      DEFAULT_POINTS_PER_MINUTE
    ),
    pointsPerMinuteLow: normalizeTrackingPoints(
      store.trackingPointsPerMinuteLow,
      DEFAULT_POINTS_PER_MINUTE_LOW
    ),
    pointsPerMinuteHigh: normalizeTrackingPoints(
      store.trackingPointsPerMinuteHigh,
      DEFAULT_POINTS_PER_MINUTE_HIGH
    ),
    masteryPerMinute: normalizeTrackingPoints(
      store.trackingMasteryPerMinute,
      DEFAULT_MASTERY_PER_MINUTE
    ),
    masteryPerMinuteLow: normalizeTrackingPoints(
      store.trackingMasteryPerMinuteLow,
      DEFAULT_MASTERY_PER_MINUTE_LOW
    ),
    masteryPerMinuteHigh: normalizeTrackingPoints(
      store.trackingMasteryPerMinuteHigh,
      DEFAULT_MASTERY_PER_MINUTE_HIGH
    ),
    pointsPerRep: normalizeTrackingPoints(
      store.trackingPointsPerRep,
      DEFAULT_POINTS_PER_REP
    )
  }
}

/**
 * Setzt die Raten (nur ganze Zahlen, 0–999) und speichert sie.
 *
 * @param {Object} rates
 * @returns {Promise<Object>}
 */
export async function setTrackingRates(rates) {
  const store = useSkillTreeSettingsStore()
  const current = getTrackingRates()
  const next = {
    pointsPerMinute: normalizeTrackingPoints(
      rates?.pointsPerMinute,
      current.pointsPerMinute
    ),
    pointsPerMinuteLow: normalizeTrackingPoints(
      rates?.pointsPerMinuteLow,
      current.pointsPerMinuteLow
    ),
    pointsPerMinuteHigh: normalizeTrackingPoints(
      rates?.pointsPerMinuteHigh,
      current.pointsPerMinuteHigh
    ),
    masteryPerMinute: normalizeTrackingPoints(
      rates?.masteryPerMinute,
      current.masteryPerMinute
    ),
    masteryPerMinuteLow: normalizeTrackingPoints(
      rates?.masteryPerMinuteLow,
      current.masteryPerMinuteLow
    ),
    masteryPerMinuteHigh: normalizeTrackingPoints(
      rates?.masteryPerMinuteHigh,
      current.masteryPerMinuteHigh
    ),
    pointsPerRep: normalizeTrackingPoints(
      rates?.pointsPerRep,
      current.pointsPerRep
    )
  }

  store.trackingPointsPerMinute = next.pointsPerMinute
  store.trackingPointsPerMinuteLow = next.pointsPerMinuteLow
  store.trackingPointsPerMinuteHigh = next.pointsPerMinuteHigh
  store.trackingMasteryPerMinute = next.masteryPerMinute
  store.trackingMasteryPerMinuteLow = next.masteryPerMinuteLow
  store.trackingMasteryPerMinuteHigh = next.masteryPerMinuteHigh
  store.trackingPointsPerRep = next.pointsPerRep

  await store.saveStore()

  return next
}

/**
 * Liest die Anzeige-Optionen für Belohnungen.
 *
 * @returns {{animateIndividually: boolean}}
 */
export function getTrackingDisplay() {
  const store = useSkillTreeSettingsStore()

  return {
    animateIndividually: store.trackingAnimateIndividually === true
  }
}

/**
 * Setzt, ob Punkte einzeln (hochzählende Hauptzahl statt Gesamtzahl) animiert werden.
 *
 * @param {{animateIndividually?: boolean}} display
 * @returns {Promise<{animateIndividually: boolean}>}
 */
export async function setTrackingDisplay(display) {
  const store = useSkillTreeSettingsStore()

  store.trackingAnimateIndividually = display?.animateIndividually === true

  await store.saveStore()

  return getTrackingDisplay()
}

/**
 * Liest, ob Videos das volle Fortschritts-Menü (Charakterpunkte) öffnen.
 *
 * @returns {boolean}
 */
export function getTrackCharacterPoints() {
  return useSkillTreeSettingsStore().trackCharacterPoints !== false
}

/**
 * Schaltet das Charakterpunkte-Tracking für Videos (Default an).
 *
 * @param {boolean} value
 * @returns {Promise<boolean>}
 */
export async function setTrackCharacterPoints(value) {
  const store = useSkillTreeSettingsStore()

  store.trackCharacterPoints = value !== false

  await store.saveStore()

  return store.trackCharacterPoints
}

/**
 * Stellt die Standardwerte wieder her (4/min, 2/min low, 1/Rep).
 *
 * @returns {Promise<{pointsPerMinute: number, pointsPerMinuteLow: number,
 *   pointsPerRep: number}>}
 */
export function resetTrackingRates() {
  return setTrackingRates({
    pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
    pointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
    pointsPerMinuteHigh: DEFAULT_POINTS_PER_MINUTE_HIGH,
    masteryPerMinute: DEFAULT_MASTERY_PER_MINUTE,
    masteryPerMinuteLow: DEFAULT_MASTERY_PER_MINUTE_LOW,
    masteryPerMinuteHigh: DEFAULT_MASTERY_PER_MINUTE_HIGH,
    pointsPerRep: DEFAULT_POINTS_PER_REP
  })
}
