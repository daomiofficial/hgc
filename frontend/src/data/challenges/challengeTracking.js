/**
 * -------------------------------------------------------------------------
 * Challenge-Tracking-Konfiguration
 *
 * Beschreibt, wie ein Challenge-Wert in die Workout-Statistik und in die
 * Skill-Belohnungen fließt. Gespeichert wird das Objekt in
 * `challenges.config.tracking` (Supabase, JSONB). Fehlt die Konfiguration
 * (Alt-Challenges), gelten die Defaults aus Metrik/Typ.
 *
 * Modi:
 * - reps      Wert = Wiederholungen (Statistik `count` + s/Rep)
 * - duration  Wert = Dauer (bei Metrik `duration` Sekunden, sonst Minuten)
 * - none      keine Statistik-Buchung
 * -------------------------------------------------------------------------
 */

import {DEFAULT_TRAINING_CATEGORY} from '@/data/workout/videoCategories'

export const CHALLENGE_TRACKING_MODE_REPS = 'reps'
export const CHALLENGE_TRACKING_MODE_DURATION = 'duration'
export const CHALLENGE_TRACKING_MODE_NONE = 'none'

export const CHALLENGE_TRACKING_AXIS_WORKOUT = 'workout'
export const CHALLENGE_TRACKING_AXIS_KNOWLEDGE = 'knowledge'

export const CHALLENGE_TRACKING_MODES = [
  CHALLENGE_TRACKING_MODE_REPS,
  CHALLENGE_TRACKING_MODE_DURATION,
  CHALLENGE_TRACKING_MODE_NONE
]

export const CHALLENGE_SECONDS_PER_REP_DEFAULT = 5
export const CHALLENGE_SECONDS_PER_REP_MIN = 1
export const CHALLENGE_SECONDS_PER_REP_MAX = 60
export const CHALLENGE_REWARD_PER_UNIT_MAX = 999

/**
 * Default-Modus passend zur Challenge-Metrik.
 *
 * @param {string} metric Challenge-Metrik
 * @returns {'reps'|'duration'} Tracking-Modus
 */
export function defaultChallengeTrackingMode(metric) {
  return metric === 'duration'
    ? CHALLENGE_TRACKING_MODE_DURATION
    : CHALLENGE_TRACKING_MODE_REPS
}

/**
 * Normalisiert die optionale Belohnungsrate (null = Profil-Standard).
 *
 * @param {*} value Rohwert
 * @returns {number|null} Ganze Zahl 0–999 oder null
 */
export function normalizeChallengeRewardPerUnit(value) {
  if (value === '' || value === null || value === undefined) {
    return null
  }

  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return null
  }

  return Math.max(
    0,
    Math.min(
      CHALLENGE_REWARD_PER_UNIT_MAX,
      Math.trunc(numeric)
    )
  )
}

/**
 * Normalisiert einen Skill-Ref auf `{treeId, nodeId}` oder null.
 *
 * @param {*} raw Roher Skill-Ref
 * @returns {{treeId: string, nodeId: string}|null} Skill-Ref
 */
export function normalizeChallengeSkillRef(raw) {
  if (!raw || typeof raw !== 'object') {
    return null
  }

  const treeId = String(raw.treeId ?? '').trim()
  const nodeId = String(raw.nodeId ?? '').trim()

  return treeId && nodeId ? {treeId, nodeId} : null
}

/**
 * Liest die Tracking-Konfiguration einer Challenge inklusive Defaults.
 *
 * @param {Object} challenge Challenge-Ansicht (mit `config` und `metric`)
 * @returns {{
 *   mode: string,
 *   category: string,
 *   skillRef: {treeId: string, nodeId: string}|null,
 *   secondsPerRep: number,
 *   axis: 'workout'|'knowledge',
 *   rewardPerUnit: number|null
 * }} Normalisierte Konfiguration
 */
export function resolveChallengeTrackingConfig(challenge) {
  const raw = challenge?.config?.tracking
  const isCheckin = challenge?.type === 'checkin' ||
    challenge?.metric === 'checkin'

  let mode = CHALLENGE_TRACKING_MODES.includes(raw?.mode)
    ? raw.mode
    : defaultChallengeTrackingMode(challenge?.metric)

  if (isCheckin) {
    mode = CHALLENGE_TRACKING_MODE_NONE
  }

  const rawCategory = String(raw?.category ?? '').trim()
  const secondsRaw = Number(raw?.secondsPerRep)
  const secondsPerRep = Number.isFinite(secondsRaw)
    ? Math.max(
      CHALLENGE_SECONDS_PER_REP_MIN,
      Math.min(
        CHALLENGE_SECONDS_PER_REP_MAX,
        Math.trunc(secondsRaw)
      )
    )
    : CHALLENGE_SECONDS_PER_REP_DEFAULT

  return {
    mode,
    category: (rawCategory || DEFAULT_TRAINING_CATEGORY).slice(0, 40),
    skillRef: normalizeChallengeSkillRef(raw?.skillRef),
    secondsPerRep,
    axis: raw?.axis === CHALLENGE_TRACKING_AXIS_KNOWLEDGE
      ? CHALLENGE_TRACKING_AXIS_KNOWLEDGE
      : CHALLENGE_TRACKING_AXIS_WORKOUT,
    rewardPerUnit: normalizeChallengeRewardPerUnit(raw?.rewardPerUnit)
  }
}
