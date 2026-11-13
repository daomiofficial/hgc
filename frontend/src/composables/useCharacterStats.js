/**
 * -------------------------------------------------------------------------
 * useCharacterStats
 *
 * Bündelt die Live-Zahlen für das Charakter-Profil aus den vorhandenen
 * Stores. Es wird nichts zusätzlich gespeichert – das Profil zeigt immer
 * den aktuellen Stand der Tools.
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'

const XP_PER_LEVEL = 750

// Knoten, die keine echten Skills sind (Header, Links, Subtree-Rahmen).
const NON_SKILL_NODE_TYPES = new Set([
  'header',
  'externalLink',
  'subtreeCard',
  'subtreeFrame'
])

/**
 * Formatiert Sekunden kompakt als Minuten bzw. Stunden.
 *
 * @param {number} seconds
 * @returns {string}
 */
export function formatTrainingDuration(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0)

  if (safeSeconds < 3600) {
    return `${Math.round(safeSeconds / 60)} min`
  }

  const hours = safeSeconds / 3600

  return `${hours >= 10 ? Math.round(hours) : hours.toFixed(1)} h`
}

function collectWorkoutStats(statistics) {
  const days = new Set()
  let reps = 0
  let sessions = 0
  let seconds = 0

  Object.entries(statistics ?? {}).forEach(([date, entries]) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      return
    }

    days.add(date)

    entries.forEach(entry => {
      const count = Number(entry?.count) || 0
      const duration = Number(entry?.duration) || 0

      if (entry?.type === 'skill') {
        reps += count
        seconds += duration * count
        return
      }

      if (entry?.type === 'video') {
        // Sets/Reps: `duration` = Sekunden pro Rep, `count` = Reps.
        if (entry.trainingType === 'reps' || entry.trainingType === 'tutorial') {
          reps += count
          sessions += Array.isArray(entry.checks) ? entry.checks.length : 0
          seconds += duration * count
          return
        }

        sessions += count
        seconds += duration * count
      }
    })
  })

  return {days, reps, sessions, seconds}
}

function collectQuestStats(statistics) {
  const days = new Set()
  let quests = 0

  Object.entries(statistics ?? {}).forEach(([date, entries]) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      return
    }

    days.add(date)
    quests += entries.length
  })

  return {days, quests}
}

function collectNutritionDays(days) {
  const result = new Set()

  Object.entries(days ?? {}).forEach(([date, entries]) => {
    if (Array.isArray(entries) && entries.length > 0) {
      result.add(date)
    }
  })

  return result
}

function countSkillNodes(nodes) {
  return (nodes ?? []).filter(node =>
    node && !NON_SKILL_NODE_TYPES.has(node.type)
  )
}

export function useCharacterStats() {
  const workoutStatisticsStore = useStoreWorkoutStatistics()
  const questStatisticsStore = useStoreQuestStatistics()
  const nutritionStore = useStoreNutrition()
  const skillTreeStore = useSkillTreeStore()
  const skillTreeSettingsStore = useSkillTreeSettingsStore()

  const stats = computed(() => {
    const workout = collectWorkoutStats(workoutStatisticsStore.statistics)
    const quests = collectQuestStats(questStatisticsStore.statistics)
    const nutritionDays = collectNutritionDays(nutritionStore.days)

    // Seeds mitzählen, auch wenn ein Tree noch nie geöffnet wurde. Sobald
    // ein gespeicherter Stand existiert, gewinnt dieser.
    const treeCatalog = buildSkillTreeCatalog({
      customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
      skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
      skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? []
    })

    const treeIds = new Set([
      ...Object.keys(treeCatalog),
      ...Object.keys(skillTreeStore.savedTrees.trees ?? {})
    ])

    let totalSkills = 0
    let activeSkills = 0
    let masteredSkills = 0

    treeIds.forEach(treeId => {
      const storedTree = skillTreeStore.savedTrees.trees?.[treeId]
      const nodes = storedTree?.nodes
        ?? treeCatalog[treeId]?.skills
        ?? []

      countSkillNodes(nodes).forEach(node => {
        totalSkills += 1

        if (node.state === 'mastered' || Number(node.mastery) >= 1000) {
          masteredSkills += 1
          activeSkills += 1
          return
        }

        if (node.state === 'active') {
          activeSkills += 1
        }
      })
    })

    const activeDays = new Set([
      ...workout.days,
      ...quests.days,
      ...nutritionDays
    ])

    const trainingMinutes = Math.round(workout.seconds / 60)
    const xp =
      quests.quests * 25
      + workout.reps
      + workout.sessions * 10
      + activeDays.size * 20
      + masteredSkills * 150
      + nutritionDays.size * 10

    const level = Math.floor(xp / XP_PER_LEVEL) + 1
    const levelXp = xp % XP_PER_LEVEL

    return {
      quests: quests.quests,
      reps: workout.reps,
      trainingSessions: workout.sessions,
      trainingSeconds: workout.seconds,
      trainingSecondsLabel: formatTrainingDuration(workout.seconds),
      trainingMinutes,
      activeDays: activeDays.size,
      nutritionDays: nutritionDays.size,
      totalSkills,
      activeSkills,
      masteredSkills,
      xp,
      xpPerLevel: XP_PER_LEVEL,
      level,
      levelXp,
      levelProgress: levelXp / XP_PER_LEVEL
    }
  })

  return {stats}
}
