/**
 * -------------------------------------------------------------------------
 * useCharacterHistory
 *
 * Rekonstruiert den Charakter-Verlauf aus den vorhandenen Statistiken:
 * - Skill-Mastery/XP: aktuelle Node-Werte minus spätere Statistik-Buchungen
 *   (Reps, Minuten, Videos) → Altwerte/Seeds bilden die Baseline.
 * - Charakter-XP: Quests, Reps, Sessions, aktive Tage, Nutrition-Tage und
 *   gemeisterte Skills pro Tag.
 * - Charakterpunkte: aus den rekonstruierten Mastery-Stufen.
 *
 * Es wird nichts zusätzlich gespeichert; die Historie ist eine Ableitung.
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'

import {
  XP_PER_LEVEL,
  useCharacterStats
} from '@/composables/useCharacterStats'
import {CHARACTER_POINT_STAT_IDS} from '@/data/profile/characterPoints'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {getDateKeyRange, getLocalDateKey} from '@/utils/dateUtils'
import {entryCharacterXpBonus} from '@/utils/workout/characterXpBonus'
import {
  entrySnapshotXp,
  foodPortionReps
} from '@/services/nutrition/nutritionRewards'
import {
  MASTERY_MAX,
  masteryLevelFromValue,
  masteryThresholdsFor
} from '@/utils/skilltree/skillProgress'

function activityFromEntry(entry) {
  if (entry?.type === 'skill') {
    return {
      reps: Math.max(0, Number(entry.count) || 0),
      sessions: 0
    }
  }

  if (entry?.type === 'video') {
    const count = Math.max(0, Number(entry.count) || 0)

    if (
      entry.trainingType === 'reps' ||
      entry.trainingType === 'tutorial'
    ) {
      return {
        reps: count,
        sessions: Array.isArray(entry.checks) ? entry.checks.length : 0
      }
    }

    return {reps: 0, sessions: count}
  }

  return {reps: 0, sessions: 0}
}

function collectSkillGains(statistics) {
  const gains = new Map()

  Object.entries(statistics ?? {}).forEach(([date, entries]) => {
    if (!Array.isArray(entries)) {
      return
    }

    entries.forEach(entry => {
      const treeId = entry?.skillRef?.treeId
      const nodeId = entry?.skillRef?.nodeId

      if (!treeId || !nodeId) {
        return
      }

      const key = `${treeId}:${nodeId}`
      let gain = gains.get(key)

      if (!gain) {
        gain = {
          masteryByDate: new Map(),
          xpByDate: new Map(),
          totalMastery: 0,
          totalXp: 0
        }
        gains.set(key, gain)
      }

      const mastery = Math.max(0, Math.round(Number(entry.mastery) || 0))
      const xp = Math.max(0, Math.round(Number(entry.xp) || 0))

      if (mastery > 0) {
        gain.masteryByDate.set(
          date,
          (gain.masteryByDate.get(date) ?? 0) + mastery
        )
        gain.totalMastery += mastery
      }

      if (xp > 0) {
        gain.xpByDate.set(
          date,
          (gain.xpByDate.get(date) ?? 0) + xp
        )
        gain.totalXp += xp
      }
    })
  })

  return gains
}

export function useCharacterHistory() {
  const {stats} = useCharacterStats()
  const workoutStore = useStoreWorkoutStatistics()
  const questStore = useStoreQuestStatistics()
  const nutritionStore = useStoreNutrition()
  const skillSettingsStore = useSkillTreeSettingsStore()
  const legacyRatePerMinute = Number.isFinite(
    Number(skillSettingsStore.trackingPointsPerMinute)
  )
    ? Math.max(0, Number(skillSettingsStore.trackingPointsPerMinute))
    : 4
  const legacyRatePerRep = Number.isFinite(
    Number(skillSettingsStore.trackingPointsPerRep)
  )
    ? Math.max(0, Number(skillSettingsStore.trackingPointsPerRep))
    : 1

  const days = computed(() => {
    const today = getLocalDateKey()
    const workout = workoutStore.statistics ?? {}
    const quests = questStore.statistics ?? {}
    const nutrition = nutritionStore.days ?? {}
    const allDates = new Set([
      ...Object.keys(workout),
      ...Object.keys(quests),
      ...Object.keys(nutrition)
    ])
    const sortedDates = [...allDates].sort()
    const startDate = sortedDates.length > 0 &&
      sortedDates[0] < today
      ? sortedDates[0]
      : today
    const gains = collectSkillGains(workout)

    const skills = (stats.value.skills ?? []).map(skill => {
      const key = `${skill.treeId}:${skill.id}`
      const gain = gains.get(key)

      return {
        ...skill,
        key,
        baselineMastery: skill.mastery - (gain?.totalMastery ?? 0),
        baselineXp: skill.xp - (gain?.totalXp ?? 0),
        masteryByDate: gain?.masteryByDate ?? new Map(),
        xpByDate: gain?.xpByDate ?? new Map()
      }
    })

    const masteryGain = new Map(skills.map(skill => [skill.key, 0]))
    const xpGain = new Map(skills.map(skill => [skill.key, 0]))

    let cumulativeQuests = 0
    let cumulativeReps = 0
    let cumulativeSessions = 0
    let cumulativeWorkoutBonusXp = 0
    let cumulativeNutritionXp = 0
    let activeDays = 0
    let nutritionDays = 0

    const rawDays = getDateKeyRange(startDate, today).map(date => {
      const workoutEntries = Array.isArray(workout[date])
        ? workout[date]
        : []
      const questEntries = Array.isArray(quests[date])
        ? quests[date]
        : []
      const nutritionEntries = Array.isArray(nutrition[date])
        ? nutrition[date]
        : []
      const dailyQuests = questEntries.length
      const hasWorkoutActivity = workoutEntries.length > 0
      const hasQuestActivity = dailyQuests > 0
      const isNutritionDay = nutritionEntries.length > 0
      const hasActivity =
        hasWorkoutActivity || hasQuestActivity || isNutritionDay
      let dailyReps = 0
      let dailySessions = 0
      let dailyWorkoutBonusXp = 0
      let dailyNutritionXp = 0
      const skillRows = new Map()

      cumulativeQuests += dailyQuests

      nutritionEntries.forEach(entry => {
        const snapshotXp = entrySnapshotXp(entry)

        if (snapshotXp !== null) {
          dailyNutritionXp += snapshotXp
          return
        }

        // Altbestand ohne Snapshot: bisherige Portions-/Rezept-Formel.
        if (entry?.type === 'recipe') {
          dailyNutritionXp += legacyRatePerMinute
        } else if (entry?.type === 'food') {
          dailyNutritionXp += foodPortionReps(entry) * legacyRatePerRep
        }
      })
      cumulativeNutritionXp += dailyNutritionXp

      workoutEntries.forEach(entry => {
        const activity = activityFromEntry(entry)
        const bonusXp = entryCharacterXpBonus(entry)

        cumulativeReps += activity.reps
        cumulativeSessions += activity.sessions
        dailyReps += activity.reps
        dailySessions += activity.sessions
        dailyWorkoutBonusXp += bonusXp
        cumulativeWorkoutBonusXp += bonusXp

        const mastery = Math.max(
          0,
          Math.round(Number(entry.mastery) || 0)
        )
        const xp = Math.max(0, Math.round(Number(entry.xp) || 0))

        if (mastery <= 0 && xp <= 0) {
          return
        }

        const label = entry.name || 'Skill'
        const row = skillRows.get(label) ?? {
          label,
          mastery: 0,
          xp: 0
        }

        row.mastery += mastery
        row.xp += xp
        skillRows.set(label, row)
      })

      if (hasActivity) {
        activeDays += 1
      }

      if (isNutritionDay) {
        nutritionDays += 1
      }

      let masteryTotal = 0
      let masteryMaxTotal = 0
      let activeSkills = 0
      let masteredSkills = 0
      let skillXpTotal = 0
      let characterPointTotal = 0
      const characterPoints = Object.fromEntries(
        CHARACTER_POINT_STAT_IDS.map(id => [id, 0])
      )

      skills.forEach(skill => {
        const nextMasteryGain = (masteryGain.get(skill.key) ?? 0) +
          (skill.masteryByDate.get(date) ?? 0)
        const nextXpGain = (xpGain.get(skill.key) ?? 0) +
          (skill.xpByDate.get(date) ?? 0)

        masteryGain.set(skill.key, nextMasteryGain)
        xpGain.set(skill.key, nextXpGain)

        const mastery = Math.max(
          0,
          skill.baselineMastery + nextMasteryGain
        )
        const xp = Math.max(0, skill.baselineXp + nextXpGain)

        skillXpTotal += xp

        if (skill.isActive) {
          const skillMasteryMax = Number(skill.masteryMax) || MASTERY_MAX

          masteryTotal += mastery
          masteryMaxTotal += skillMasteryMax
          activeSkills += 1

          if (mastery >= skillMasteryMax) {
            masteredSkills += 1
          }

          if (
            skill.saved &&
            skill.masteryDisplay === 'levels' &&
            skill.pointStat
          ) {
            const level = masteryLevelFromValue(
              mastery,
              masteryThresholdsFor(skillMasteryMax)
            )
            characterPoints[skill.pointStat] += level
            characterPointTotal += level
          }
        }
      })

      return {
        date,
        masteryTotal,
        masteryAveragePercent: masteryMaxTotal > 0
          ? Math.round((masteryTotal / masteryMaxTotal) * 100)
          : 0,
        skillXpTotal,
        activeSkills,
        masteredSkills,
        totalSkills: skills.length,
        characterPoints,
        characterPointTotal,
        cumulativeQuests,
        cumulativeReps,
        cumulativeSessions,
        activeDays,
        nutritionDays,
        dailyQuests,
        dailyReps,
        dailySessions,
        dailyWorkoutBonusXp,
        dailyNutritionXp,
        hasActivity,
        isNutritionDay,
        skillRows: [...skillRows.values()]
      }
    })

    // Altwerte/Seeds als Baseline: heutige gemeisterte Skills mit dem
    // aktuellen Stand abgleichen, damit der letzte Punkt dem Dashboard
    // entspricht. Die Korrektur gilt rückwirkend als Baseline.
    const rawToday = rawDays[rawDays.length - 1]
    const masteredCorrection =
      stats.value.masteredSkills - (rawToday?.masteredSkills ?? 0)

    let previousMastered = 0

    return rawDays.map(day => {
      const masteredSkills = Math.max(
        0,
        day.masteredSkills + masteredCorrection
      )
      const newMastered = Math.max(
        0,
        masteredSkills - previousMastered
      )
      previousMastered = masteredSkills

      const sources = []

      day.skillRows.forEach(row => {
        sources.push({
          label: row.label,
          mastery: row.mastery,
          xp: row.xp
        })
      })

      if (day.dailyQuests > 0) {
        sources.push({
          label: 'Quests',
          count: day.dailyQuests,
          xp: day.dailyQuests * 25
        })
      }

      if (day.dailyReps > 0) {
        sources.push({
          label: 'Reps',
          xp: day.dailyReps
        })
      }

      if (day.dailyWorkoutBonusXp > 0) {
        sources.push({
          label: 'Workout-Bonus (Feuer)',
          count: day.dailyWorkoutBonusXp,
          xp: day.dailyWorkoutBonusXp
        })
      }

      if (day.dailyNutritionXp > 0) {
        sources.push({
          label: 'Ernährung (Kalorien-XP)',
          count: day.dailyNutritionXp,
          xp: day.dailyNutritionXp
        })
      }

      if (day.dailySessions > 0) {
        sources.push({
          label: 'Sessions',
          count: day.dailySessions,
          xp: day.dailySessions * 10
        })
      }

      if (day.hasActivity) {
        sources.push({label: 'Aktiver Tag', xp: 20})
      }

      if (day.isNutritionDay) {
        sources.push({label: 'Nutrition-Tag', xp: 10})
      }

      if (newMastered > 0) {
        sources.push({
          label: 'Gemeistert-Bonus',
          count: newMastered,
          xp: newMastered * 150
        })
      }

      const xp =
        day.cumulativeQuests * 25 +
        day.cumulativeReps +
        day.cumulativeSessions * 10 +
        cumulativeWorkoutBonusXp +
        cumulativeNutritionXp +
        day.activeDays * 20 +
        masteredSkills * 150 +
        day.nutritionDays * 10

      return {
        ...day,
        masteredSkills,
        xp,
        level: Math.floor(xp / XP_PER_LEVEL) + 1,
        levelXp: xp % XP_PER_LEVEL,
        sources
      }
    })
  })

  return {days}
}
