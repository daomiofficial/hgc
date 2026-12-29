/**
 * -------------------------------------------------------------------------
 * Skill-Tracking-Rewards (Store-gebunden)
 *
 * Verbindet Statistik-Einträge mit Skill-XP und Mastery:
 * - Reps buchen Mastery (Standard 1 pro Rep, im Profil einstellbar)
 * - Workout-Videos buchen Mastery (Standard 4 pro Minute)
 * - Wissensvideos buchen XP (Standard 4 pro Minute)
 * - Rückbuchungen laufen über die am Eintrag/Marker gespeicherten Werte
 *
 * Wird bewusst hier gebündelt, damit Statistik-Seite, Skill-Panel und
 * Workout-Builder dieselbe Regel nutzen.
 * -------------------------------------------------------------------------
 */

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'
import {
  knowledgeMinutesXp,
  knowledgeXpAmount,
  normalizeTrackingPoints,
  repMasteryAmount,
  workoutMasteryAmount
} from '@/utils/skilltree/trackingRewards'

function skillStore() {
  return useSkillTreeStore()
}

/**
 * Optionaler Challenge-Override (0–999) oder Profil-Standard.
 *
 * @param {*} override Override-Wert
 * @param {number} fallback Profil-Standard
 * @returns {number} Rate
 */
function resolveRate(override, fallback) {
  if (override === null || override === undefined || override === '') {
    return fallback
  }

  return normalizeTrackingPoints(override, fallback)
}

function applyMasteryMultiplier(amount, multiplier) {
  const base = Math.max(0, Math.floor(Number(amount) || 0))
  const factor = Number(multiplier)

  if (!Number.isFinite(factor) || factor <= 1 || base <= 0) {
    return base
  }

  return Math.round(base * factor)
}

/**
 * Bucht Reps als Mastery auf einen Skill.
 *
 * @param {{treeId: string, nodeId: string}|null} skillRef
 * @param {number} reps
 * @returns {{mastery: number, xp: number}}
 */
export function estimateRepRewards(
  skillRef,
  reps,
  pointsPerRepOverride = null,
  multiplier = 1
) {
  const node = skillStore().getSkillNode(skillRef)

  if (!node) {
    return {mastery: 0, xp: 0}
  }

  const {pointsPerRep} = getTrackingRates()
  const rate = resolveRate(pointsPerRepOverride, pointsPerRep)
  const amount = repMasteryAmount(node.data?.state, reps, rate)

  return {
    mastery: applyMasteryMultiplier(amount, multiplier),
    xp: 0
  }
}

export function applyRepRewards(
  skillRef,
  reps,
  pointsPerRepOverride = null,
  multiplier = 1
) {
  const store = skillStore()
  const node = store.getSkillNode(skillRef)

  if (!node) {
    return {mastery: 0, xp: 0}
  }

  const {pointsPerRep} = getTrackingRates()
  const rate = resolveRate(pointsPerRepOverride, pointsPerRep)
  const amount = repMasteryAmount(node.data?.state, reps, rate)

  return {
    mastery: store.addSkillMastery(
      skillRef,
      applyMasteryMultiplier(amount, multiplier)
    ),
    xp: 0
  }
}

/**
 * Bucht Workout-Minuten als Mastery auf einen Skill.
 *
 * @param {{treeId: string, nodeId: string}|null} skillRef
 * @param {number} durationSeconds
 * @param {'low'|'medium'|'high'} [impact] Workout-Variante (Default medium)
 * @returns {number} gebuchte Mastery
 */
export function applyWorkoutRewards(
  skillRef,
  durationSeconds,
  impact = 'medium',
  rateOverride = null,
  multiplier = 1
) {
  const store = skillStore()
  const node = store.getSkillNode(skillRef)

  if (!node) {
    return 0
  }

  const rates = getTrackingRates()
  const baseRate = impact === 'low'
    ? rates.masteryPerMinuteLow
    : impact === 'high'
      ? rates.masteryPerMinuteHigh
      : rates.masteryPerMinute
  const rate = resolveRate(rateOverride, baseRate)
  const amount = workoutMasteryAmount(node.data?.state, durationSeconds, rate)

  return store.addSkillMastery(
    skillRef,
    applyMasteryMultiplier(amount, multiplier)
  )
}

/**
 * Bucht Wissens-Minuten als XP auf einen Skill.
 *
 * @param {{treeId: string, nodeId: string}|null} skillRef
 * @param {number} durationSeconds
 * @returns {number} gebuchte XP
 */
export function applyKnowledgeRewards(
  skillRef,
  durationSeconds,
  pointsPerMinuteOverride = null
) {
  const store = skillStore()
  const node = store.getSkillNode(skillRef)

  if (!node) {
    return 0
  }

  const {pointsPerMinute} = getTrackingRates()
  const rate = resolveRate(pointsPerMinuteOverride, pointsPerMinute)

  return store.addSkillXp(
    skillRef,
    knowledgeXpAmount(node.data?.state, durationSeconds, rate)
  )
}

/**
 * Bucht Minuten-Differenzen eines Skill-Eintrags.
 *
 * `axis: 'knowledge'` → XP (1/min, ab `available`)
 * `axis: 'workout'`   → Mastery (1/min, ab `active`)
 * Negative Deltas ziehen höchstens das am Eintrag hinterlegte Guthaben ab.
 *
 * @param {Object} entry Skill-Statistik-Eintrag
 * @param {number} deltaMinutes Differenz der Minuten
 * @param {'knowledge'|'workout'} axis Achse
 * @returns {{mastery: number, xp: number}} tatsächliche Änderung
 */
export function adjustSkillMinutesRewards(entry, deltaMinutes, axis = 'knowledge') {
  if (!entry?.skillRef?.nodeId) {
    return {mastery: 0, xp: 0}
  }

  const minutes = Math.trunc(Number(deltaMinutes) || 0)

  if (minutes === 0) {
    return {mastery: 0, xp: 0}
  }

  const store = skillStore()
  const node = store.getSkillNode(entry.skillRef)

  if (!node) {
    return {mastery: 0, xp: 0}
  }

  const state = node.data?.state
  const isWorkout = axis === 'workout'
  const {pointsPerMinute, masteryPerMinute} = getTrackingRates()
  const stored = Math.max(
    0,
    Number(isWorkout ? entry.mastery : entry.xp) || 0
  )

  if (minutes > 0) {
    const override = entry.rewardPerUnit ?? null
    const applied = isWorkout
      ? store.addSkillMastery(
        entry.skillRef,
        workoutMasteryAmount(state, minutes * 60, resolveRate(override, masteryPerMinute))
      )
      : store.addSkillXp(
        entry.skillRef,
        knowledgeMinutesXp(state, minutes, resolveRate(override, pointsPerMinute))
      )

    if (isWorkout) {
      entry.mastery = stored + applied
    } else {
      entry.xp = stored + applied
    }

    return isWorkout
      ? {mastery: applied, xp: 0}
      : {mastery: 0, xp: applied}
  }

  const remove = Math.min(-minutes, stored > 0 ? totalMinutesBefore(entry, isWorkout) : 0)

  if (remove > 0 && stored > 0) {
    // Negative Deltas proportional zum tatsächlich gebuchten Guthaben
    // zurücknehmen (die Rate kann sich seit der Buchung geändert haben).
    const totalBefore = totalMinutesBefore(entry, isWorkout)
    const ratio = totalBefore > 0 ? remove / totalBefore : 0
    const amount = Math.min(stored, Math.round(stored * ratio))

    if (amount > 0) {
      if (isWorkout) {
        store.addSkillMastery(entry.skillRef, -amount)
        entry.mastery = stored - amount
      } else {
        store.addSkillXp(entry.skillRef, -amount)
        entry.xp = stored - amount
      }

      return isWorkout
        ? {mastery: -amount, xp: 0}
        : {mastery: 0, xp: -amount}
    }
  }

  return {mastery: 0, xp: 0}
}

function totalMinutesBefore(entry, isWorkout) {
  const field = isWorkout ? 'workoutMinutes' : 'minutes'

  return Math.max(0, Math.floor(Number(entry?.[field]) || 0))
}

/**
 * Passt die Rewards eines Skill-Statistik-Eintrags um `deltaReps` an.
 * Positive Werte buchen nach aktueller Skill-Regel, negative ziehen
 * höchstens das am Eintrag hinterlegte Guthaben ab.
 *
 * @param {Object} entry Statistik-Eintrag (`type: 'skill'`)
 * @param {number} deltaReps Differenz der Reps
 * @returns {{mastery: number, xp: number}} tatsächliche Änderung
 */
export function adjustEntryRewards(entry, deltaReps) {
  const amount = Math.trunc(Number(deltaReps) || 0)

  if (!entry || amount === 0) {
    return {mastery: 0, xp: 0}
  }

  if (entry.type === 'video' && (
    entry.masteryUnit != null ||
    entry.xpUnit != null
  )) {
    return adjustVideoEntryRewards(entry, amount)
  }

  if (entry.type !== 'skill' || !entry.skillRef?.nodeId) {
    return {mastery: 0, xp: 0}
  }

  const storedMastery = Math.max(0, Number(entry.mastery) || 0)
  const storedXp = Math.max(0, Number(entry.xp) || 0)

  if (amount > 0) {
    const applied = applyRepRewards(
      entry.skillRef,
      amount,
      entry.rewardPerUnit ?? null
    )

    entry.mastery = storedMastery + applied.mastery
    entry.xp = storedXp + applied.xp

    return applied
  }

  // Reps buchen ausschließlich Mastery; XP aus Wissens-Minuten am selben
  // Tages-Eintrag bleibt beim Ändern der Rep-Anzahl unberührt.
  const mastery = Math.min(-amount, storedMastery)
  const store = skillStore()

  if (mastery > 0) {
    store.addSkillMastery(entry.skillRef, -mastery)
  }

  entry.mastery = storedMastery - mastery

  return {mastery: -mastery, xp: 0}
}

/**
 * Direkt getrackte Video-Einträge speichern Mastery/XP je Durchlauf.
 * Zähler-Änderungen buchen entsprechend nach bzw. zurück.
 *
 * @param {Object} entry Video-Statistik-Eintrag
 * @param {number} amount Differenz der Durchläufe
 * @returns {{mastery: number, xp: number}}
 */
function adjustVideoEntryRewards(entry, amount) {
  if (!entry.skillRef?.nodeId) {
    return {mastery: 0, xp: 0}
  }

  const store = skillStore()
  const masteryUnit = Math.max(0, Number(entry.masteryUnit) || 0)
  const xpUnit = Math.max(0, Number(entry.xpUnit) || 0)
  const storedMastery = Math.max(0, Number(entry.mastery) || 0)
  const storedXp = Math.max(0, Number(entry.xp) || 0)

  if (amount > 0) {
    const mastery = masteryUnit * amount
    const xp = xpUnit * amount

    if (mastery > 0) {
      store.addSkillMastery(entry.skillRef, mastery)
    }

    if (xp > 0) {
      store.addSkillXp(entry.skillRef, xp)
    }

    entry.mastery = storedMastery + mastery
    entry.xp = storedXp + xp

    return {mastery, xp}
  }

  const units = Math.min(-amount, Math.max(1, Number(entry.count) || 1))
  const mastery = Math.min(storedMastery, masteryUnit * units)
  const xp = Math.min(storedXp, xpUnit * units)

  if (mastery > 0) {
    store.addSkillMastery(entry.skillRef, -mastery)
  }

  if (xp > 0) {
    store.addSkillXp(entry.skillRef, -xp)
  }

  entry.mastery = storedMastery - mastery
  entry.xp = storedXp - xp

  return {mastery: -mastery, xp: -xp}
}

/**
 * Nimmt die an einem Check-Marker gespeicherten Rewards zurück.
 *
 * @param {Object} check Video-Check-Marker
 */
export function revertCheckRewards(check) {
  if (!check?.skillRef?.nodeId) {
    return
  }

  const store = skillStore()
  const mastery = Math.max(0, Number(check.mastery) || 0)
  const xp = Math.max(0, Number(check.xp) || 0)

  if (mastery > 0) {
    store.addSkillMastery(check.skillRef, -mastery)
  }

  if (xp > 0) {
    store.addSkillXp(check.skillRef, -xp)
  }

  check.mastery = 0
  check.xp = 0
}

/**
 * Nimmt alle am Statistik-Eintrag hängenden Rewards zurück.
 * - Skill-Einträge: Summen am Eintrag
 * - Video-Einträge: Summen am Eintrag (direktes Tracken) und Marker
 *
 * @param {Object} entry Statistik-Eintrag
 */
export function revertEntryRewards(entry) {
  if (!entry) {
    return
  }

  if (entry.type === 'skill') {
    const store = skillStore()
    const mastery = Math.max(0, Number(entry.mastery) || 0)
    const xp = Math.max(0, Number(entry.xp) || 0)

    if (entry.skillRef?.nodeId) {
      if (mastery > 0) {
        store.addSkillMastery(entry.skillRef, -mastery)
      }

      if (xp > 0) {
        store.addSkillXp(entry.skillRef, -xp)
      }
    }

    entry.mastery = 0
    entry.xp = 0

    return
  }

  if (entry.type !== 'video') {
    return
  }

  const store = skillStore()
  const mastery = Math.max(0, Number(entry.mastery) || 0)
  const xp = Math.max(0, Number(entry.xp) || 0)

  if (mastery > 0) {
    store.addSkillMastery(entry.skillRef, -mastery)
  }

  if (xp > 0) {
    store.addSkillXp(entry.skillRef, -xp)
  }

  entry.mastery = 0
  entry.xp = 0

  if (Array.isArray(entry.checks)) {
    entry.checks.forEach(revertCheckRewards)
  }
}
