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
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {questDurationMinutes} from '@/data/RLG/questDifficultyRewards'
import {
  getLevelLabels,
  MASTERY_MAX,
  masteryLevelFromValue,
  masteryThresholdsFor,
  normalizeMasteryMax,
  resolveMasteryDisplayMode,
  withTreeMasteryCaps,
  xpLevelFromValue
} from '@/utils/skilltree/skillProgress'
import {
  calculateCharacterPointTotals,
  resolveSkillPointStat
} from '@/utils/skilltree/skillPoints'
import {entryCharacterXpBonus} from '@/utils/workout/characterXpBonus'
import {
  entrySnapshotXp,
  foodPortionReps
} from '@/services/nutrition/nutritionRewards'

export const XP_PER_LEVEL = 750

// Faktoren der abgeleiteten Charakter-XP. Reine Anzeige-/Summenlogik;
// gespeichert wird weiterhin nichts.
/**
 * Fundament aller Punkte: Aufwand (Dauer oder Reps) × Kategorie.
 * - Dauer-Workouts (Video/Wissen): duration = Videolänge (Library/Player).
 * - Rep-Workouts: duration = s/Rep; XP/Charakter-Punkte laufen über Reps.
 * - Keine Session-Punkte, keine Pauschale pro Video.
 */
const XP_SOURCES = Object.freeze([
  {key: 'questMinutes', label: 'Quests (Dauer)', factor: 4},
  {key: 'dailyXp', label: 'Dailies', factor: 1},
  {key: 'reps', label: 'Reps', factor: 1},
  {key: 'durationMinutes', label: 'Dauer (Minuten)', factor: 1},
  {key: 'workoutBonus', label: 'Workout-Bonus (Feuer)', factor: 1},
  {key: 'activityMinutes', label: 'Aktivitäten (Minuten)', factor: 4},
  {key: 'nutritionCalories', label: 'Ernährung (Kalorien-XP)', factor: 1},
  {key: 'foodReps', label: 'Lebensmittel (Portionen)', factor: 1},
  {key: 'recipes', label: 'Rezepte (Minuten)', factor: 4},
  {key: 'activeDays', label: 'Aktive Tage', factor: 20},
  {key: 'masteredSkills', label: 'Gemeisterte Skills', factor: 150},
  {key: 'nutritionDays', label: 'Nutrition-Tage', factor: 10}
])

// Knoten, die keine echten Skills sind (Header, Links, Text, Content, Subtree-Rahmen).
const NON_SKILL_NODE_TYPES = new Set([
  'header',
  'externalLink',
  'text',
  'content',
  'class',
  'teleport',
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
  let durationSeconds = 0
  let bonusXp = 0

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

        if (entry?.source === 'challenge' && entry?.challengeMode === 'duration') {
          const extraSeconds = Math.max(0, Number(entry.challengeSeconds) || 0)

          seconds += extraSeconds
          durationSeconds += extraSeconds
        }

        return
      }

      if (entry?.type === 'video') {
        bonusXp += entryCharacterXpBonus(entry)

        // Sets/Reps: `duration` = Sekunden pro Rep, `count` = Reps.
        if (entry.trainingType === 'reps' || entry.trainingType === 'tutorial') {
          reps += count
          sessions += Array.isArray(entry.checks) ? entry.checks.length : 0
          seconds += duration * count
          return
        }

        sessions += count
        seconds += duration * count
        // Nur Dauer-Workouts zählen als Zeit-XP (Reps sind die andere Achse).
        durationSeconds += duration * count
      }
    })
  })

  return {days, reps, sessions, seconds, durationSeconds, bonusXp}
}

/**
 * Aktivitäten (Gehen/Wandern/Laufen): Dauer in Sekunden und die Tage mit
 * mindestens einem Eintrag. XP = Minuten × globale Duration-Rate.
 *
 * @param {Array<Object>} entries Einträge aus `hgc-activities`
 * @returns {{days: Set<string>, durationSeconds: number}}
 */
function collectActivityStats(entries) {
  const days = new Set()
  let durationSeconds = 0

  for (const entry of entries ?? []) {
    if (!entry?.day) {
      continue
    }

    days.add(entry.day)
    durationSeconds += Number(entry.durationSeconds) || 0
  }

  return {days, durationSeconds}
}

function collectQuestStats(statistics) {
  const days = new Set()
  let quests = 0
  let minutes = 0
  let dailyXp = 0

  Object.entries(statistics ?? {}).forEach(([date, entries]) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      return
    }

    days.add(date)

    for (const entry of entries) {
      // Dailies bringen ihr XP als Snapshot mit (Dauer aus Modus/Rate).
      if (entry?.source === 'daily') {
        dailyXp += Math.max(0, Number(entry.xp) || 0)
        continue
      }

      quests += 1

      const count = entry?.valueXpMode === 'perCheck'
        ? Math.max(0, Number(entry?.count) || 0)
        : 1

      minutes += questDurationMinutes(entry?.difficulty) * count
    }
  })

  return {days, quests, minutes, dailyXp}
}

/**
 * Nutrition: Tage, Kalorien-XP-Snapshots und Altbestand-Fallback.
 * Einträge mit `xp`-Snapshot zählen nur über Kalorien; alte Einträge ohne
 * Snapshot nutzen weiter die bisherige Portions-/Rezept-Formel.
 */
function collectNutritionStats(days) {
  const result = new Set()
  let foodReps = 0
  let recipes = 0
  let calorieXp = 0

  Object.entries(days ?? {}).forEach(([date, entries]) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      return
    }

    result.add(date)

    for (const entry of entries) {
      const snapshotXp = entrySnapshotXp(entry)

      if (snapshotXp !== null) {
        calorieXp += snapshotXp
        continue
      }

      if (entry?.type === 'recipe') {
        recipes += 1
      } else if (entry?.type === 'food') {
        foodReps += foodPortionReps(entry)
      }
    }
  })

  return {days: result, foodReps, recipes, calorieXp}
}

function countSkillNodes(nodes) {
  return (nodes ?? []).filter(node =>
    node && !NON_SKILL_NODE_TYPES.has(node.type)
  )
}

/**
 * Seeds liegen flach vor, gespeicherte Vue-Flow-Nodes unter `data`.
 * Diese Helper macht beide Formen lesbar.
 */
function getSkillData(node) {
  return node?.data && typeof node.data === 'object'
    ? node.data
    : node
}

function resolveTreeTitle(treeId, storedTree, treeCatalog, treeTitles) {
  return treeTitles?.[treeId]
    ?? storedTree?.title
    ?? treeCatalog[treeId]?.title
    ?? treeId
}

/**
 * Sammelt alle echten Skills inkl. abgeleiteter Mastery-/XP-Stufen.
 */
function collectSkillEntries({
  savedTrees,
  treeCatalog,
  treeTitles,
  treePointStats,
  masteryDefaultDisplay
}) {
  const treeIds = new Set([
    ...Object.keys(treeCatalog),
    ...Object.keys(savedTrees ?? {})
  ])

  const entries = []

  treeIds.forEach(treeId => {
    const storedTree = savedTrees?.[treeId]
    const nodes = storedTree?.nodes
      ?? treeCatalog[treeId]?.skills
      ?? []
    const treeTitle = resolveTreeTitle(
      treeId,
      storedTree,
      treeCatalog,
      treeTitles
    )
    const treeStat = treePointStats?.[treeId]
    // Per-Tree-Cap (Dance 1000); Seeds/Trees ohne Angabe bleiben 10000.
    const treeMasteryMax = normalizeMasteryMax(
      storedTree?.masteryMax ?? treeCatalog[treeId]?.masteryMax ?? MASTERY_MAX
    )
    const treeMasteryThresholds = masteryThresholdsFor(treeMasteryMax)

    countSkillNodes(nodes).forEach(node => {
      const data = getSkillData(node)

      // Eingebettete Kopien zählen nicht doppelt; der Haupt-Tree
      // enthält den echten Skill bereits.
      if (data?.embeddedTreeId) {
        return
      }

      const mastery = Math.max(
        0,
        Math.min(treeMasteryMax, Number(data?.mastery) || 0)
      )
      const xp = Math.max(0, Number(data?.xp) || 0)
      const isMastered =
        data?.state === 'mastered' || mastery >= treeMasteryMax
      const isActive = isMastered || data?.state === 'active'

      entries.push({
        id: node.id,
        title: data?.title || node.title || 'Skill',
        treeId,
        treeTitle,
        state: data?.state,
        mastery,
        masteryMax: treeMasteryMax,
        masteryLevel: masteryLevelFromValue(
          mastery,
          treeMasteryThresholds
        ),
        xp,
        xpLevel: xpLevelFromValue(xp),
        isActive,
        isMastered,
        saved: Boolean(storedTree),
        pointStat: resolveSkillPointStat(data, treeStat),
        masteryDisplay: resolveMasteryDisplayMode(
          data,
          masteryDefaultDisplay
        )
      })
    })
  })

  return entries
}

export function useCharacterStats() {
  const workoutStatisticsStore = useStoreWorkoutStatistics()
  const questStatisticsStore = useStoreQuestStatistics()
  const nutritionStore = useStoreNutrition()
  const activitiesStore = useStoreActivities()
  const skillTreeStore = useSkillTreeStore()
  const skillTreeSettingsStore = useSkillTreeSettingsStore()

  const stats = computed(() => {
    const workout = collectWorkoutStats(workoutStatisticsStore.statistics)
    const quests = collectQuestStats(questStatisticsStore.statistics)
    const nutrition = collectNutritionStats(nutritionStore.days)
    const activities = collectActivityStats(activitiesStore.entries)

    // Seeds mitzählen, auch wenn ein Tree noch nie geöffnet wurde. Sobald
    // ein gespeicherter Stand existiert, gewinnt dieser.
    const treeCatalog = buildSkillTreeCatalog({
      customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
      skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
      skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
      removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
    })

    const skills = collectSkillEntries({
      savedTrees: skillTreeStore.savedTrees.trees,
      treeCatalog,
      treeTitles: skillTreeSettingsStore.skillTreeTitles,
      treePointStats: skillTreeSettingsStore.skillTreePointStats,
      masteryDefaultDisplay:
        skillTreeSettingsStore.skillProgressDefaultDisplay
    })

    const totalSkills = skills.length
    const activeEntries = skills.filter(skill => skill.isActive)
    const activeSkills = activeEntries.length
    const masteredSkills = skills.filter(skill => skill.isMastered).length

    const masteryTotal = activeEntries.reduce(
      (sum, skill) => sum + skill.mastery,
      0
    )
    // Durchschnitt relativ zu den Caps der aktiven Skills (gemischte
    // Skalen, z. B. Dance 1000 + Strength 10000, bleiben vergleichbar).
    const masteryMaxTotal = activeEntries.reduce(
      (sum, skill) => sum + (Number(skill.masteryMax) || MASTERY_MAX),
      0
    )
    const masteryAveragePercent = masteryMaxTotal > 0
      ? Math.round((masteryTotal / masteryMaxTotal) * 100)
      : 0

    const levelLabels = getLevelLabels(
      skillTreeSettingsStore.levelNamingStyle
    )
    const masteryLevels = Array.from({length: 6}, (_, level) => ({
      level,
      label: level === 0 ? 'Ohne Level' : levelLabels[level - 1],
      count: activeEntries.filter(
        skill => skill.masteryLevel === level
      ).length
    }))

    const skillsWithXp = skills.filter(skill => skill.xp > 0)
    const skillXpTotal = skillsWithXp.reduce(
      (sum, skill) => sum + skill.xp,
      0
    )
    const skillXpAverageLevel = skillsWithXp.length > 0
      ? Number((
          skillsWithXp.reduce(
            (sum, skill) => sum + skill.xpLevel,
            0
          ) / skillsWithXp.length
        ).toFixed(1))
      : 0

    const topSkills = activeEntries
      .filter(skill => skill.mastery > 0)
      .sort((a, b) =>
        b.mastery - a.mastery ||
        b.xp - a.xp
      )
      .slice(0, 5)

    const characterPoints = calculateCharacterPointTotals({
      trees: withTreeMasteryCaps(
        skillTreeStore.savedTrees?.trees ?? {},
        treeCatalog
      ),
      treePointStats: skillTreeSettingsStore.skillTreePointStats,
      masteryDefaultDisplay:
        skillTreeSettingsStore.skillProgressDefaultDisplay
    })
    const characterPointTotal = Object.values(characterPoints).reduce(
      (sum, value) => sum + value,
      0
    )

    const activeDays = new Set([
      ...workout.days,
      ...quests.days,
      ...nutrition.days,
      ...activities.days
    ])

    const xpCounts = {
      questMinutes: quests.minutes,
      dailyXp: quests.dailyXp,
      reps: workout.reps,
      durationMinutes: Math.round(workout.durationSeconds / 60),
      workoutBonus: workout.bonusXp,
      activityMinutes: Math.round(activities.durationSeconds / 60),
      activeDays: activeDays.size,
      masteredSkills,
      nutritionDays: nutrition.days.size,
      nutritionCalories: nutrition.calorieXp,
      foodReps: nutrition.foodReps,
      recipes: nutrition.recipes
    }
    const xpSources = XP_SOURCES.map(source => {
      // Dauer-basierte Quellen nutzen die Profil-Raten (Verhalten wie beim
      // Buchen: Lebensmittel = 1 Rep, Rezept = 1 Minute, Quest = Stufen-Dauer).
      const rates = {
        questMinutes: Number(skillTreeSettingsStore.trackingPointsPerMinute),
        activityMinutes: Number(skillTreeSettingsStore.trackingPointsPerMinute),
        foodReps: Number(skillTreeSettingsStore.trackingPointsPerRep),
        recipes: Number(skillTreeSettingsStore.trackingPointsPerMinute)
      }
      const factor = Object.prototype.hasOwnProperty.call(rates, source.key)
        ? (Number.isFinite(rates[source.key]) ? rates[source.key] : source.factor)
        : source.factor
      const count = xpCounts[source.key]

      return {
        ...source,
        count,
        factor,
        xp: Math.round(count * factor)
      }
    })
    const xp = xpSources.reduce(
      (sum, source) => sum + source.xp,
      0
    )

    const trainingMinutes = Math.round(workout.seconds / 60)
    // Dauer-XP nur aus Dauer-Workouts (ohne Rep-Anteile).
    const trainingDurationMinutes = Math.round(workout.durationSeconds / 60)
    const level = Math.floor(xp / XP_PER_LEVEL) + 1
    const levelXp = xp % XP_PER_LEVEL

    return {
      quests: quests.quests,
      reps: workout.reps,
      trainingSessions: workout.sessions,
      trainingSeconds: workout.seconds,
      trainingSecondsLabel: formatTrainingDuration(workout.seconds),
      trainingMinutes,
      trainingDurationMinutes,
      activityMinutes: Math.round(activities.durationSeconds / 60),
      activeDays: activeDays.size,
      nutritionDays: nutrition.days.size,
      totalSkills,
      activeSkills,
      masteredSkills,
      skillXpTotal,
      skillXpAverageLevel,
      skillsWithXp: skillsWithXp.length,
      nutritionCaloriesXp: nutrition.calorieXp,
      masteryTotal,
      masteryAveragePercent,
      masteryLevels,
      topSkills,
      skills,
      characterPoints,
      characterPointTotal,
      xpSources,
      xp,
      xpPerLevel: XP_PER_LEVEL,
      level,
      levelXp,
      levelProgress: levelXp / XP_PER_LEVEL
    }
  })

  return {stats}
}
