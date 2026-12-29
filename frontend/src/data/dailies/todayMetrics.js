/**
 * Read-only Tageskennzahlen für die `today-*`-Module.
 *
 * Reine Funktionen auf den bestehenden Store-Daten; hier wird nichts
 * gespeichert und kein Store geschrieben. Die Formeln spiegeln die
 * entsprechenden Stellen in `composables/useCharacterStats.js`.
 */

import {questDurationMinutes} from '@/data/RLG/questDifficultyRewards'
import {entryCharacterXpBonus} from '@/utils/workout/characterXpBonus'

export const SLEEP_TARGET_HOURS = 8

const ACTIVE_DAY_XP = 20
const NUTRITION_DAY_XP = 10
const FALLBACK_POINTS_PER_MINUTE = 4
const FALLBACK_POINTS_PER_REP = 1

/** Gleiche Tagesziel-Regel wie im Dailies-Modul. */
export function isDailyCompletedForDate(quest, dateKey) {
  if (!quest || typeof quest !== 'object') {
    return false
  }

  if (quest.valueInputActive) {
    const value = Number(quest.values?.[dateKey]) || 0
    const target = Number(quest.dailyTarget) || 1

    return value >= target
  }

  return Array.isArray(quest.completedDates) &&
    quest.completedDates.includes(dateKey)
}

export function collectDailiesProgress(modules, dateKey) {
  let done = 0
  let total = 0

  for (const module of modules ?? []) {
    if (module?.type !== 'dailies') {
      continue
    }

    const quests = module.data?.[0]?.dailyQuests

    if (!Array.isArray(quests)) {
      continue
    }

    for (const quest of quests) {
      if (!quest || typeof quest !== 'object') {
        continue
      }

      total += 1

      if (isDailyCompletedForDate(quest, dateKey)) {
        done += 1
      }
    }
  }

  return {done, total}
}

export function countQuestsRecursive(quests) {
  let count = 0

  for (const quest of quests ?? []) {
    if (!quest || typeof quest !== 'object') {
      continue
    }

    count += 1

    if (Array.isArray(quest.children) && quest.children.length) {
      count += countQuestsRecursive(quest.children)
    }
  }

  return count
}

export function collectQuestsToday(
  modules,
  questStatistics,
  dateKey,
  todoDailyCount = 0
) {
  const entries = Array.isArray(questStatistics?.[dateKey])
    ? questStatistics[dateKey]
    : []

  // Dailies haben eine eigene Buchung (`source: 'daily'`) und eine eigene Bar.
  const done = entries.filter(entry =>
    entry && entry.source !== 'daily'
  ).length

  let totalQuests = 0

  for (const module of modules ?? []) {
    if (module?.type !== 'quests') {
      continue
    }

    totalQuests += countQuestsRecursive(module.data?.[0]?.quests)
  }

  const goal = Math.max(0, Math.floor(Number(todoDailyCount) || 0))
  const max = goal > 0 ? goal : totalQuests

  return {done, max, hasData: max > 0 || done > 0}
}

export function collectWorkoutToday(workoutStatistics, dateKey) {
  const entries = Array.isArray(workoutStatistics?.[dateKey])
    ? workoutStatistics[dateKey]
    : []

  let reps = 0
  let seconds = 0

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      continue
    }

    const count = Math.max(0, Number(entry.count) || 0)
    const duration = Math.max(0, Number(entry.duration) || 0)

    if (entry.type === 'skill') {
      reps += count
      seconds += duration * count

      if (entry.source === 'challenge' && entry.challengeMode === 'duration') {
        seconds += Math.max(0, Number(entry.challengeSeconds) || 0)
      }

      continue
    }

    if (entry.type !== 'video') {
      continue
    }

    if (entry.trainingType === 'reps' || entry.trainingType === 'tutorial') {
      reps += count
    } else {
      // follow / knowledge: `duration` = Videolänge, `count` = Durchläufe.
      seconds += duration * count
    }
  }

  return {
    reps,
    seconds,
    minutes: Math.round(seconds / 60),
    hasEntries: entries.length > 0
  }
}

export function getSleepForDay(sessions, dateKey) {
  let durationMs = 0
  let count = 0

  for (const session of sessions ?? []) {
    if (!session?.valid || session.dateKey !== dateKey) {
      continue
    }

    const duration = Number(session.duration) || 0

    if (duration <= 0) {
      continue
    }

    durationMs += duration
    count += 1
  }

  return {durationMs, count}
}

export function countNutritionEntriesForDay(nutritionDays, dateKey) {
  const entries = nutritionDays?.[dateKey]
  return Array.isArray(entries) ? entries.length : 0
}

/** Portions-/Rep-Äquivalent wie in `useCharacterStats`. */
function foodPortionReps(entry) {
  const grams = Math.max(0, Number(entry?.grams) || 0)

  if (entry?.group === 'N') {
    return Math.min(20, Math.max(1, Math.ceil(grams / 100)))
  }

  if (grams <= 150) {
    return 1
  }

  return Math.min(6, 1 + Math.ceil((grams - 150) / 100))
}

/**
 * Charakter-XP-Anteil eines einzelnen Tages (ohne globale Meister-Boni).
 */
export function collectCharacterXpToday({
  workoutStatistics,
  questStatistics,
  nutritionDays,
  activityEntries,
  dateKey,
  pointsPerMinute,
  pointsPerRep
}) {
  const workoutEntries = Array.isArray(workoutStatistics?.[dateKey])
    ? workoutStatistics[dateKey]
    : []
  const questEntries = Array.isArray(questStatistics?.[dateKey])
    ? questStatistics[dateKey]
    : []
  const nutritionEntries = Array.isArray(nutritionDays?.[dateKey])
    ? nutritionDays[dateKey]
    : []
  const activities = Array.isArray(activityEntries) ? activityEntries : []

  const rateMin = Number.isFinite(Number(pointsPerMinute))
    ? Math.max(0, Number(pointsPerMinute))
    : FALLBACK_POINTS_PER_MINUTE
  const rateRep = Number.isFinite(Number(pointsPerRep))
    ? Math.max(0, Number(pointsPerRep))
    : FALLBACK_POINTS_PER_REP

  let reps = 0
  let durationSeconds = 0
  let workoutBonusXp = 0

  for (const entry of workoutEntries) {
    if (!entry || typeof entry !== 'object') {
      continue
    }

    const count = Math.max(0, Number(entry.count) || 0)
    const duration = Math.max(0, Number(entry.duration) || 0)

    if (entry.type === 'skill') {
      reps += count

      if (entry.source === 'challenge' && entry.challengeMode === 'duration') {
        durationSeconds += Math.max(0, Number(entry.challengeSeconds) || 0)
      }

      continue
    }

    if (entry.type !== 'video') {
      continue
    }

    workoutBonusXp += entryCharacterXpBonus(entry)

    if (entry.trainingType === 'reps' || entry.trainingType === 'tutorial') {
      reps += count
    } else {
      durationSeconds += duration * count
    }
  }

  let questMinutes = 0
  let dailyXp = 0

  for (const entry of questEntries) {
    if (!entry || typeof entry !== 'object') {
      continue
    }

    if (entry.source === 'daily') {
      dailyXp += Math.max(0, Number(entry.xp) || 0)
      continue
    }

    const count = entry.valueXpMode === 'perCheck'
      ? Math.max(0, Number(entry.count) || 0)
      : 1

    questMinutes += questDurationMinutes(entry.difficulty) * count
  }

  let foodReps = 0
  let recipes = 0

  for (const entry of nutritionEntries) {
    if (entry?.type === 'recipe') {
      recipes += 1
    } else if (entry?.type === 'food') {
      foodReps += foodPortionReps(entry)
    }
  }

  const activitySeconds = activities.reduce(
    (sum, entry) => sum + Math.max(0, Number(entry?.durationSeconds) || 0),
    0
  )

  const hasActivity =
    workoutEntries.length > 0 ||
    questEntries.length > 0 ||
    nutritionEntries.length > 0 ||
    activities.length > 0
  const hasNutrition = nutritionEntries.length > 0

  return [
    Math.round(questMinutes * rateMin),
    Math.round(dailyXp),
    Math.round(reps * rateRep),
    Math.round(durationSeconds / 60),
    Math.round(workoutBonusXp),
    Math.round((activitySeconds / 60) * rateMin),
    Math.round(foodReps * rateRep),
    Math.round(recipes * rateMin),
    hasActivity ? ACTIVE_DAY_XP : 0,
    hasNutrition ? NUTRITION_DAY_XP : 0
  ].reduce((sum, value) => sum + value, 0)
}
