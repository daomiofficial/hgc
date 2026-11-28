/**
 * -------------------------------------------------------------------------
 * Skill-Progress-Tracking (gemeinsamer Buchungs-Kern)
 *
 * Ein Weg für alle Fortschritts-Buchungen, die an einen Skill gehen:
 * - Reps            → Mastery
 * - Wissens-Minuten → XP
 * - Workout-Minuten → Mastery
 * - Video           → XP (Wissen) oder Mastery (Workout)
 *
 * Der Kern kapselt NICHT die Formeln (die bleiben in
 * `utils/skilltree/trackingRewards.js`), sondern die Reihenfolge
 * „Skill-Stand lesen → buchen → tatsächlich angewendete Rewards und
 * Stufen-Sprünge zurückgeben“. Die Oberflächen (Log-Menü, Video-Menü,
 * später Builder) müssen dadurch nichts mehr selbst nachrechnen.
 * -------------------------------------------------------------------------
 */

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {
  applyKnowledgeRewards,
  applyWorkoutRewards
} from '@/services/skilltree/skillTrackingRewards'
import {
  masteryLevelFromValue,
  masteryThresholdsFor,
  xpLevelFromValue
} from '@/utils/skilltree/skillProgress'

function stores() {
  return {
    statistics: useStoreWorkoutStatistics(),
    skills: useSkillTreeStore()
  }
}

/**
 * Liest den aktuellen Skill-Stand (0, wenn kein Skill-Ziel existiert).
 *
 * @param {{treeId: string, nodeId: string}|null} skillRef
 * @returns {{mastery: number, xp: number, state: string|null}}
 */
function readSkillSnapshot(skillRef) {
  if (!skillRef?.nodeId) {
    return {mastery: 0, xp: 0, state: null}
  }

  const node = stores().skills.getSkillNode(skillRef)

  return {
    mastery: Math.max(0, Number(node?.data?.mastery) || 0),
    xp: Math.max(0, Number(node?.data?.xp) || 0),
    state: node?.data?.state ?? null
  }
}

/**
 * Baut das einheitliche Ergebnis für die Oberflächen.
 *
 * @param {Object} options
 * @param {{treeId: string, nodeId: string}|null} options.skillRef
 * @param {{mastery: number, xp: number}} options.before Stand vor der Buchung
 * @param {Object|null} options.entry Gebuchter Statistik-Eintrag
 * @returns {{
 *   entry: Object|null,
 *   skill: {mastery: number, xp: number, state: string|null},
 *   rewards: {mastery: number, xp: number},
 *   levels: {mastery: {from: number, to: number}, xp: {from: number, to: number}}
 * }}
 */
function buildResult({skillRef, before, entry}) {
  const after = readSkillSnapshot(skillRef)
  // Stufen-Sprünge folgen dem Cap des Trees (Dance 1000 → 200er-Schritte).
  const masteryThresholds = masteryThresholdsFor(
    stores().skills.getMasteryMax(skillRef?.treeId)
  )

  return {
    entry,
    // Nach der Buchung: damit Oberflächen ihre lokale Kopie live nachziehen.
    skill: after,
    rewards: {
      mastery: Math.max(0, after.mastery - before.mastery),
      xp: Math.max(0, after.xp - before.xp)
    },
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
 * Bucht Fortschritt und liefert die tatsächlich angewendeten Rewards.
 *
 * @param {Object} input
 * @param {'reps'|'minutes'|'video'} [input.kind]
 * @param {{treeId: string, nodeId: string}|null} [input.skillRef]
 * @param {string} [input.name] Anzeigename des Tageseintrags
 * @param {string|null} [input.category]
 * @param {number} [input.reps]
 * @param {number} [input.minutes]
 * @param {'knowledge'|'workout'} [input.axis] Achse bei `minutes`
 * @param {number} [input.secondsPerRep]
 * @param {number|null} [input.weight]
 * @param {Object|null} [input.video] Video-Objekt bei `kind: 'video'`
 * @param {'follow'|'knowledge'} [input.usage] Nutzung bei `video`
 * @param {number|null} [input.duration] Videolänge in Sekunden (Override)
 * @returns {{
 *   entry: Object|null,
 *   rewards: {mastery: number, xp: number},
 *   levels: {mastery: {from: number, to: number}, xp: {from: number, to: number}}
 * }}
 */
export function trackSkillProgress({
  kind = 'reps',
  skillRef = null,
  name = '',
  category = null,
  reps = 1,
  minutes = 0,
  axis = 'knowledge',
  secondsPerRep = 5,
  weight = null,
  video = null,
  usage = 'follow',
  duration = null
} = {}) {
  const {statistics} = stores()
  const before = readSkillSnapshot(skillRef)

  if (kind === 'video') {
    if (!video) {
      return buildResult({skillRef, before, entry: null})
    }

    const usageType = usage === 'knowledge' ? 'knowledge' : 'follow'
    const seconds = Number(duration) || Number(video.duration) || null
    let mastery = 0
    let xp = 0

    if (skillRef?.nodeId) {
      if (usageType === 'knowledge') {
        xp = applyKnowledgeRewards(skillRef, seconds)
      } else {
        mastery = applyWorkoutRewards(skillRef, seconds)
      }
    }

    const entry = statistics.trackVideo(video, {
      category,
      trainingType: usageType,
      skillRef,
      duration: seconds,
      mastery,
      xp,
      // Wissen: keine Workout-Kategorie am Eintrag.
      clearCategory: usageType === 'knowledge'
    })

    return buildResult({skillRef, before, entry})
  }

  if (kind === 'minutes') {
    const entry = statistics.trackSkillMinutes({
      name,
      category,
      minutes,
      axis,
      skillRef
    })

    return buildResult({skillRef, before, entry})
  }

  const entry = statistics.trackSkill({
    name,
    category,
    reps,
    weight,
    secondsPerRep,
    skillRef
  })

  return buildResult({skillRef, before, entry})
}
