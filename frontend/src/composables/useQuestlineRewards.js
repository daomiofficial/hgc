/**
 * -------------------------------------------------------------------------
 * Questline-Rewards: Snapshot + Delta
 *
 * Nimmt beim Start eines Laufs einen Schnappschuss der aggregierten Werte
 * (Charakter-XP, Skill-XP, Mastery, Level, Punkte, Quests, Minuten) plus der
 * Auslöser (Trainingsart/Kategorie, Nutrition-Einträge) und liefert während
 * des Laufs die Differenz. Grundlage ist `useCharacterStats`; die Stores
 * werden global in `MainLayout` geladen.
 * -------------------------------------------------------------------------
 */

import {computed, watch} from 'vue'

import {useCharacterStats} from '@/composables/useCharacterStats'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreQuestlineRewards} from '@/stores/storeQuestlineRewards'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'

function trainingAxis(entry) {
  return ['reps', 'sets'].includes(entry?.trainingType) ? 'Reps' : 'Duration'
}

export function useQuestlineRewards() {
  const runner = useStoreQuestlineRunner()
  const rewardStore = useStoreQuestlineRewards()
  const workoutStatisticsStore = useStoreWorkoutStatistics()
  const nutritionStore = useStoreNutrition()
  const {stats} = useCharacterStats()

  /** Punkte je Auslöser (Trainingsart + Kategorie) aus der Statistik. */
  function collectTriggers() {
    const totals = {}

    for (const entries of Object.values(
      workoutStatisticsStore.statistics ?? {}
    )) {
      for (const entry of entries ?? []) {
        if (entry?.type !== 'video') {
          continue
        }

        const axis = trainingAxis(entry)
        const category = String(entry.category || 'Ohne Kategorie')
        const key = `${axis}|${category}`
        const points = Math.max(0, Number(entry.mastery) || 0) +
          Math.max(0, Number(entry.xp) || 0)

        totals[key] = totals[key] ?? {key, axis, category, points: 0}
        totals[key].points += points
      }
    }

    return totals
  }

  /** Nutrition-Einträge zählen (Food wie ein Rep, Rezept wie eine Minute). */
  function countNutritionEntries() {
    let food = 0
    let recipes = 0

    for (const entries of Object.values(nutritionStore.days ?? {})) {
      for (const entry of entries ?? []) {
        if (entry?.type === 'recipe') {
          recipes += 1
        } else if (entry?.type === 'food') {
          food += 1
        }
      }
    }

    return {food, recipes}
  }

  function snapshot() {
    const value = stats.value
    const nutrition = countNutritionEntries()

    return {
      xp: value.xp,
      level: value.level,
      skillXp: value.skillXpTotal,
      mastery: value.masteryTotal,
      mastered: value.masteredSkills,
      points: value.characterPointTotal,
      quests: value.quests,
      minutes: value.trainingMinutes,
      reps: value.reps,
      sessions: value.trainingSessions,
      foodEntries: nutrition.food,
      recipeEntries: nutrition.recipes,
      triggers: collectTriggers()
    }
  }

  // Ein neuer Lauf beginnt mit dem aktuellen Stand als Nullpunkt.
  watch(
    () => runner.runId,
    id => {
      if (!id) {
        rewardStore.clear()

        return
      }

      if (rewardStore.runId === id && rewardStore.baseline) {
        return
      }

      rewardStore.start(id, snapshot())
    },
    {immediate: true}
  )

  const delta = computed(() => {
    const baseline = rewardStore.baseline

    if (!runner.currentId || !baseline) {
      return null
    }

    const now = snapshot()
    const positive = (value, base) => Math.max(0, (value || 0) - (base || 0))
    const result = {
      xp: positive(now.xp, baseline.xp),
      skillXp: positive(now.skillXp, baseline.skillXp),
      mastery: positive(now.mastery, baseline.mastery),
      mastered: positive(now.mastered, baseline.mastered),
      points: positive(now.points, baseline.points),
      quests: positive(now.quests, baseline.quests),
      minutes: positive(now.minutes, baseline.minutes),
      reps: positive(now.reps, baseline.reps),
      sessions: positive(now.sessions, baseline.sessions),
      foodEntries: positive(now.foodEntries, baseline.foodEntries),
      recipeEntries: positive(now.recipeEntries, baseline.recipeEntries),
      levelFrom: baseline.level || 0,
      levelTo: now.level || 0,
      triggers: []
    }

    for (const [key, current] of Object.entries(now.triggers ?? {})) {
      const before = baseline.triggers?.[key]?.points ?? 0
      const points = Math.max(0, current.points - before)

      if (points > 0) {
        result.triggers.push({
          key,
          axis: current.axis,
          category: current.category,
          points
        })
      }
    }

    result.triggers.sort((a, b) => b.points - a.points)
    result.triggers = result.triggers.slice(0, 3)

    result.hasAny = result.xp > 0 ||
      result.skillXp > 0 ||
      result.mastery > 0 ||
      result.mastered > 0 ||
      result.points > 0 ||
      result.quests > 0 ||
      result.minutes > 0 ||
      result.reps > 0 ||
      result.foodEntries > 0 ||
      result.recipeEntries > 0 ||
      result.triggers.length > 0 ||
      result.levelTo > result.levelFrom

    return result
  })

  return {snapshot, delta}
}
