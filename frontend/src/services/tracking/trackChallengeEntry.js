/**
 * -------------------------------------------------------------------------
 * Challenge-Tracking (gemeinsamer Buchungs-Kern für Challenge-Einträge)
 *
 * Ein Challenge-Wert ("Wert eintragen") wird in die Workout-Statistik
 * gebucht und — wenn die Challenge einen Skill als Ziel hat — über die
 * bestehenden Skill-Reward-Funktionen (Mastery/XP) gutgeschrieben.
 * Rückbuchungen laufen exakt über die am Eintrag gespeicherten Marker.
 *
 * Modi:
 * - reps:     Wert = Wiederholungen → Statistik `count` + s/Rep
 * - duration: Wert = Dauer (Metrik `duration`: Sekunden, sonst Minuten)
 * -------------------------------------------------------------------------
 */

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {
  applyKnowledgeRewards,
  applyRepRewards,
  applyWorkoutRewards
} from '@/services/skilltree/skillTrackingRewards'
import {
  CHALLENGE_TRACKING_AXIS_KNOWLEDGE,
  CHALLENGE_TRACKING_MODE_DURATION,
  CHALLENGE_TRACKING_MODE_NONE,
  resolveChallengeTrackingConfig
} from '@/data/challenges/challengeTracking'
import {
  CHALLENGE_METRIC_DURATION
} from '@/data/challenges/challengeData'
import {
  masteryLevelFromValue,
  masteryThresholdsFor,
  xpLevelFromValue
} from '@/utils/skilltree/skillProgress'

function skillStore() {
  return useSkillTreeStore()
}

/**
 * Liest den aktuellen Skill-Stand für die Level-Berechnung.
 *
 * @param {{treeId: string, nodeId: string}|null} skillRef Skill-Ref
 * @returns {{mastery: number, xp: number, state: string|null}} Stand
 */
function readSkillSnapshot(skillRef) {
  if (!skillRef?.nodeId) {
    return {mastery: 0, xp: 0, state: null}
  }

  const node = skillStore().getSkillNode(skillRef)

  return {
    mastery: Math.max(0, Number(node?.data?.mastery) || 0),
    xp: Math.max(0, Number(node?.data?.xp) || 0),
    state: node?.data?.state ?? null
  }
}

/**
 * Anzeigename des Statistik-Eintrags.
 *
 * @param {Object} challenge Challenge
 * @returns {string} Name
 */
function statNameForChallenge(challenge) {
  const title = String(challenge?.title ?? '').trim()

  return title ? `Challenge: ${title}` : 'Challenge'
}

/**
 * Bucht einen Challenge-Eintrag. Idempotent über die Server-ID des
 * Challenge-Eintrags: derselbe Eintrag wird nie doppelt gebucht.
 *
 * @param {Object} input
 * @param {Object} input.challenge Challenge-Ansicht (mit `config`, `metric`)
 * @param {string} input.entryId Server-ID des Challenge-Eintrags
 * @param {number} input.amount Eingetragener Wert
 * @returns {{
 *   entry: Object|null,
 *   skill: {mastery: number, xp: number, state: string|null},
 *   rewards: {mastery: number, xp: number},
 *   characterXp: number,
 *   levels: {
 *     mastery: {from: number, to: number},
 *     xp: {from: number, to: number}
 *   },
 *   skipped?: boolean,
 *   duplicate?: boolean
 * }} Buchungsergebnis
 */
export function trackChallengeEntry({challenge, entryId, amount} = {}) {
  const tracking = resolveChallengeTrackingConfig(challenge)
  const empty = {
    entry: null,
    skill: {mastery: 0, xp: 0, state: null},
    rewards: {mastery: 0, xp: 0},
    characterXp: 0,
    levels: {
      mastery: {from: 0, to: 0},
      xp: {from: 0, to: 0}
    }
  }

  if (!challenge?.id || !entryId || tracking.mode === CHALLENGE_TRACKING_MODE_NONE) {
    return {...empty, skipped: true}
  }

  const statistics = useStoreWorkoutStatistics()

  if (statistics.hasChallengeEntryMarker(entryId)) {
    return {...empty, skipped: true, duplicate: true}
  }

  const skills = skillStore()
  const before = readSkillSnapshot(tracking.skillRef)
  let entry
  let rewards = {mastery: 0, xp: 0}
  let characterXp

  if (tracking.mode === CHALLENGE_TRACKING_MODE_DURATION) {
    const rawAmount = Number(amount) || 0
    const seconds = challenge.metric === CHALLENGE_METRIC_DURATION
      ? Math.max(1, Math.round(rawAmount))
      : Math.max(1, Math.round(rawAmount * 60))

    if (tracking.skillRef?.nodeId) {
      if (tracking.axis === CHALLENGE_TRACKING_AXIS_KNOWLEDGE) {
        rewards = {
          mastery: 0,
          xp: applyKnowledgeRewards(
            tracking.skillRef,
            seconds,
            tracking.rewardPerUnit
          )
        }
      } else {
        rewards = {
          mastery: applyWorkoutRewards(
            tracking.skillRef,
            seconds,
            'medium',
            tracking.rewardPerUnit
          ),
          xp: 0
        }
      }
    }

    characterXp = Math.round(seconds / 60)

    const result = statistics.trackChallengeEntry({
      challengeId: challenge.id,
      challengeEntryId: entryId,
      name: statNameForChallenge(challenge),
      category: tracking.category,
      mode: 'duration',
      seconds,
      axis: tracking.axis,
      skillRef: tracking.skillRef,
      mastery: rewards.mastery,
      xp: rewards.xp,
      rewardPerUnit: tracking.rewardPerUnit
    })

    entry = result.entry
  } else {
    const reps = Math.max(1, Math.floor(Number(amount) || 0))

    if (tracking.skillRef?.nodeId) {
      const applied = applyRepRewards(
        tracking.skillRef,
        reps,
        tracking.rewardPerUnit
      )

      rewards = {mastery: applied.mastery, xp: applied.xp}
    }

    characterXp = reps

    const result = statistics.trackChallengeEntry({
      challengeId: challenge.id,
      challengeEntryId: entryId,
      name: statNameForChallenge(challenge),
      category: tracking.category,
      mode: 'reps',
      reps,
      secondsPerRep: tracking.secondsPerRep,
      skillRef: tracking.skillRef,
      mastery: rewards.mastery,
      xp: rewards.xp,
      rewardPerUnit: tracking.rewardPerUnit
    })

    entry = result.entry
  }

  const after = readSkillSnapshot(tracking.skillRef)
  const masteryThresholds = masteryThresholdsFor(
    skills.getMasteryMax(tracking.skillRef?.treeId)
  )

  return {
    entry,
    skill: after,
    rewards,
    characterXp,
    levels: {
      mastery: {
        from: masteryLevelFromValue(before.mastery, masteryThresholds),
        to: masteryLevelFromValue(after.mastery, masteryThresholds)
      },
      xp: {
        from: xpLevelFromValue(before.xp),
        to: xpLevelFromValue(after.xp)
      }
    }
  }
}

/**
 * Nimmt die Statistik-Buchung eines Challenge-Eintrags zurück und bucht
 * die damals gewährten Skill-Rewards exakt zurück.
 *
 * @param {string} entryId Server-ID des Challenge-Eintrags
 * @returns {{date: string, entry: Object, marker: Object, removed: boolean}|null} Rückbuchung
 */
export function revertChallengeEntryTracking(entryId) {
  if (!entryId) {
    return null
  }

  const statistics = useStoreWorkoutStatistics()
  const result = statistics.removeChallengeEntryTracking(entryId)

  if (!result?.marker) {
    return null
  }

  const skillRef = result.entry?.skillRef
  const mastery = Math.max(0, Number(result.marker.mastery) || 0)
  const xp = Math.max(0, Number(result.marker.xp) || 0)

  if (skillRef?.nodeId && (mastery > 0 || xp > 0)) {
    const skills = skillStore()

    if (mastery > 0) {
      skills.addSkillMastery(skillRef, -mastery)
    }

    if (xp > 0) {
      skills.addSkillXp(skillRef, -xp)
    }
  }

  return result
}
