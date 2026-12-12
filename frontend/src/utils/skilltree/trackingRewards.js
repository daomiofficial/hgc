/**
 * -------------------------------------------------------------------------
 * Tracking-Rewards
 *
 * Getrennte Achsen:
 * - Wissen  → XP (Standard 4 pro Minute, kein Mastery)
 * - Workout → Mastery (Standard 4 pro Minute, kein XP)
 * - Reps    → Mastery (Standard 1 pro Rep, kein XP)
 *
 * Die Raten sind zentral im Skilltree-Settings-Store gespeichert und im
 * Profil änderbar. Bestehende Statistik-Einträge behalten ihre damals
 * gebuchten Summen; die Rate wirkt nur auf neue Buchungen.
 *
 * 4 pro Minute entspricht der realen Rep-Dichte (ca. 10 Reps à 5 s plus
 * Pausen ≈ 4 Reps/Minute), damit Video und Reps vergleichbar bleiben.
 *
 * XP ab `available`, Mastery ab `active`; `locked` bekommt nichts.
 * Reine Rechenfunktionen ohne Store-Zugriff.
 * -------------------------------------------------------------------------
 */

import {XP_MAX} from '@/utils/skilltree/skillProgress'

// Standardwerte. Der Nutzer kann sie im Profil ändern.
export const DEFAULT_POINTS_PER_MINUTE = 4
// Impact-Stufen für XP: low (Reisen/Auto), medium (Standard), high (Jog/Sprint).
export const DEFAULT_POINTS_PER_MINUTE_LOW = 2
export const DEFAULT_POINTS_PER_MINUTE_HIGH = 8
// Mastery hat eigene Stufen; medium = bisheriger Standard.
export const DEFAULT_MASTERY_PER_MINUTE = 4
export const DEFAULT_MASTERY_PER_MINUTE_LOW = 2
export const DEFAULT_MASTERY_PER_MINUTE_HIGH = 8
export const DEFAULT_POINTS_PER_REP = 1

// Obergrenze gegen Zahlendreher; 0 ist erlaubt (Achse deaktivieren).
export const TRACKING_POINTS_MAX = 999

/**
 * Normalisiert eine Tracking-Rate auf eine ganze Zahl zwischen 0 und
 * TRACKING_POINTS_MAX. Ungültige Werte fallen auf `fallback` zurück.
 *
 * @param {*} value Rohwert aus Store/UI
 * @param {number} [fallback]
 * @returns {number}
 */
export function normalizeTrackingPoints(value, fallback = 0) {
  const fallbackValue = Math.max(
    0,
    Math.min(TRACKING_POINTS_MAX, Math.trunc(Number(fallback) || 0))
  )

  if (value === '' || value === null || value === undefined) {
    return fallbackValue
  }

  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return fallbackValue
  }

  return Math.max(0, Math.min(TRACKING_POINTS_MAX, Math.trunc(numeric)))
}

// Ohne bekannte Videolänge wird eine kurze Einheit angenommen.
export const VIDEO_MINUTES_FALLBACK = 5

// Schutz gegen absurde Metadaten (z. B. 10-Stunden-Videos).
export const VIDEO_MINUTES_MAX = 120

// Obergrenze für manuell geloggte Wissens-Minuten.
export const TRACK_MINUTES_MAX = 600

const XP_STATES = Object.freeze(['available', 'active', 'mastered'])
const MASTERY_STATES = Object.freeze(['active', 'mastered'])

export function canEarnSkillXp(state) {
  return XP_STATES.includes(state)
}

export function canEarnMastery(state) {
  return MASTERY_STATES.includes(state)
}

/**
 * Mastery für geloggte Reps.
 *
 * @param {string} state Skill-Status
 * @param {number} reps Anzahl Wiederholungen
 * @param {number} [pointsPerRep] Mastery je Rep
 * @returns {number} Mastery
 */
export function repMasteryAmount(
  state,
  reps,
  pointsPerRep = DEFAULT_POINTS_PER_REP
) {
  const amount = Math.max(0, Math.trunc(Number(reps) || 0))
  const rate = normalizeTrackingPoints(
    pointsPerRep,
    DEFAULT_POINTS_PER_REP
  )

  return canEarnMastery(state) ? amount * rate : 0
}

/**
 * Minuten aus einer Videolänge: 1 pro angefangene Minute.
 * Ohne Dauer greift der Fallback von 5 Minuten.
 *
 * @param {number} durationSeconds Videolänge in Sekunden
 * @returns {number} Minuten
 */
export function videoMinutes(durationSeconds) {
  const seconds = Number(durationSeconds)
  const minutes = Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds / 60)
    : VIDEO_MINUTES_FALLBACK

  return Math.min(VIDEO_MINUTES_MAX, Math.max(1, Math.trunc(minutes)))
}

/**
 * XP für ein Wissensvideo.
 *
 * @param {string} state Skill-Status
 * @param {number} durationSeconds Videolänge in Sekunden
 * @param {number} [pointsPerMinute] XP je Minute
 * @returns {number} XP
 */
export function knowledgeXpAmount(
  state,
  durationSeconds,
  pointsPerMinute = DEFAULT_POINTS_PER_MINUTE
) {
  if (!canEarnSkillXp(state)) {
    return 0
  }

  return videoMinutes(durationSeconds) * normalizeTrackingPoints(
    pointsPerMinute,
    DEFAULT_POINTS_PER_MINUTE
  )
}

/**
 * Mastery für ein Workout-Video.
 *
 * @param {string} state Skill-Status
 * @param {number} durationSeconds Videolänge in Sekunden
 * @param {number} [pointsPerMinute] Mastery je Minute
 * @returns {number} Mastery
 */
export function workoutMasteryAmount(
  state,
  durationSeconds,
  pointsPerMinute = DEFAULT_POINTS_PER_MINUTE
) {
  if (!canEarnMastery(state)) {
    return 0
  }

  return videoMinutes(durationSeconds) * normalizeTrackingPoints(
    pointsPerMinute,
    DEFAULT_POINTS_PER_MINUTE
  )
}

/**
 * XP für selbst geloggte Wissens-Minuten (Wissen = Minuten × Faktor).
 * Wird direkt vom Panel genutzt; die Grenze schützt vor Zahlendrehern.
 *
 * @param {string} state Skill-Status
 * @param {number} minutes Minuten
 * @param {number} [pointsPerMinute] XP je Minute
 * @returns {number} XP
 */
export function knowledgeMinutesXp(
  state,
  minutes,
  pointsPerMinute = DEFAULT_POINTS_PER_MINUTE
) {
  if (!canEarnSkillXp(state)) {
    return 0
  }

  const amount = Math.min(
    TRACK_MINUTES_MAX,
    Math.max(0, Math.trunc(Number(minutes) || 0))
  )
  const rate = normalizeTrackingPoints(
    pointsPerMinute,
    DEFAULT_POINTS_PER_MINUTE
  )

  return Math.min(XP_MAX, amount * rate)
}

/**
 * Begrenzt einen XP-Wert auf den gültigen Skillbereich.
 *
 * @param {number} value Rohwert
 * @param {number} [max] tree-eigener XP-Cap (Default XP_MAX)
 * @returns {number} 0–max
 */
export function clampSkillXp(value, max = XP_MAX) {
  return Math.max(0, Math.min(max, Math.trunc(Number(value) || 0)))
}
