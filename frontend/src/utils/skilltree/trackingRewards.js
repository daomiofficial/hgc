/**
 * -------------------------------------------------------------------------
 * Tracking-Rewards
 *
 * Getrennte Achsen:
 * - Wissen  → XP (1 pro angefangene Minute, kein Mastery)
 * - Workout → Mastery (1 pro angefangene Minute, kein XP)
 * - Reps    → Mastery (1 pro Rep, kein XP)
 *
 * XP ab `available`, Mastery ab `active`; `locked` bekommt nichts.
 * Reine Rechenfunktionen ohne Store-Zugriff.
 * -------------------------------------------------------------------------
 */

import {XP_MAX} from '@/utils/skilltree/skillProgress'

export const MASTERY_MAX = 1000

// Ohne bekannte Videolänge wird eine kurze Einheit angenommen.
export const VIDEO_MINUTES_FALLBACK = 5

// Schutz gegen absurde Metadaten (z. B. 10-Stunden-Videos).
export const VIDEO_MINUTES_MAX = 120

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
 * @returns {number} Mastery
 */
export function repMasteryAmount(state, reps) {
  const amount = Math.max(0, Math.trunc(Number(reps) || 0))

  return canEarnMastery(state) ? amount : 0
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
 * @returns {number} XP
 */
export function knowledgeXpAmount(state, durationSeconds) {
  return canEarnSkillXp(state)
    ? videoMinutes(durationSeconds)
    : 0
}

/**
 * Mastery für ein Workout-Video.
 *
 * @param {string} state Skill-Status
 * @param {number} durationSeconds Videolänge in Sekunden
 * @returns {number} Mastery
 */
export function workoutMasteryAmount(state, durationSeconds) {
  return canEarnMastery(state)
    ? videoMinutes(durationSeconds)
    : 0
}

/**
 * Begrenzt einen XP-Wert auf den gültigen Skillbereich.
 *
 * @param {number} value Rohwert
 * @returns {number} 0–XP_MAX
 */
export function clampSkillXp(value) {
  return Math.max(0, Math.min(XP_MAX, Math.trunc(Number(value) || 0)))
}
