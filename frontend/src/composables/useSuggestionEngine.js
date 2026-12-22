/**
 * -------------------------------------------------------------------------
 * Suggestion-Engine (Datenbeschaffung + Algorithmen)
 *
 * Sammelt Kandidaten aus Skilltree, Workout-Templates und Statistiken und
 * übergibt sie an die reinen Algorithmen in `src/algorithms/`. Die Ausgabe
 * ist bewusst ein einfaches Vorschlags-Objekt für den Narrator; nichts
 * wird hier persistiert.
 * -------------------------------------------------------------------------
 */

import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {collectSkillCandidates} from '@/services/skilltree/skillCandidates'
import {suggestSkills, suggestWorkouts} from '@/algorithms'
import {getVideoKey} from '@/utils/videoIdentity'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'

const DEFAULT_COUNT = 3

function dateKeyToTimestamp(dateKey) {
  const timestamp = Date.parse(`${dateKey}T12:00:00`)

  return Number.isFinite(timestamp) ? timestamp : 0
}

function buildSkillLastUsed(statistics) {
  const result = new Map()

  for (const [dateKey, entries] of Object.entries(statistics ?? {})) {
    const at = dateKeyToTimestamp(dateKey)

    if (!at) {
      continue
    }

    for (const entry of entries ?? []) {
      const ref = entry?.skillRef

      if (!ref?.treeId || !ref?.nodeId) {
        continue
      }

      const key = `${ref.treeId}:${ref.nodeId}`
      const previous = result.get(key) ?? 0

      if (at > previous) {
        result.set(key, at)
      }
    }
  }

  return result
}

function buildVideoLastUsed(statistics) {
  const result = new Map()

  for (const [dateKey, entries] of Object.entries(statistics ?? {})) {
    const at = dateKeyToTimestamp(dateKey)

    if (!at) {
      continue
    }

    for (const entry of entries ?? []) {
      const key = String(entry?.videoKey || '')

      if (!key) {
        continue
      }

      const previous = result.get(key) ?? 0

      if (at > previous) {
        result.set(key, at)
      }
    }
  }

  return result
}

export function useSuggestionEngine() {
  const skillTreeStore = useSkillTreeStore()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const workoutStore = useStoreWorkouts()
  const workoutBuilder = useStoreWorkoutBuilder()
  const workoutStatistics = useStoreWorkoutStatistics()

  async function prepare() {
    await skillTreeStore.ensureLoaded()
    await skillTreeSettings.loadStore()
    await workoutStore.initializeSeedWorkouts()
  }

  function catalog() {
    return buildSkillTreeCatalog({
      customSkillTrees: skillTreeSettings.customSkillTrees ?? {},
      skillTreeTitles: skillTreeSettings.skillTreeTitles ?? {},
      skillTreeOrder: skillTreeSettings.skillTreeOrder ?? [],
      removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
    })
  }

  async function getSkillSuggestions({
    mode = 'focus',
    treeId = '',
    count = DEFAULT_COUNT
  } = {}) {
    await prepare()

    const treeCatalog = catalog()
    const lastUsed = buildSkillLastUsed(workoutStatistics.statistics)
    const hiddenTrees = new Set(skillTreeSettings.hiddenSkillTrees ?? [])
    const candidates = collectSkillCandidates({
      savedTrees: skillTreeStore.savedTrees?.trees ?? {},
      catalog: treeCatalog,
      treeId,
      lastUsedBySkill: lastUsed
    }).filter(candidate => (
      treeId ? true : !hiddenTrees.has(candidate.treeId)
    ))

    return suggestSkills({
      skills: candidates,
      mode,
      count
    }).map(candidate => ({
      id: `suggestion-skill-${candidate.treeId}-${candidate.skillId}`,
      type: 'skill',
      title: candidate.title,
      treeId: candidate.treeId,
      treeTitle: treeCatalog[candidate.treeId]?.title ?? candidate.treeId,
      skillId: candidate.skillId
    }))
  }

  async function getWorkoutSuggestions({
    mode = 'period',
    count = DEFAULT_COUNT
  } = {}) {
    await prepare()

    const videoLastUsed = buildVideoLastUsed(workoutStatistics.statistics)
    const candidates = workoutStore.workouts.map(template => {
      const playlist = template.playlist ?? []
      const period = template.trackingPeriod ?? 'session'
      const completed = playlist.length === 0 || playlist.every(video => (
        workoutStatistics.isVideoChecked(video, {
          period,
          sessionId: workoutBuilder.sessionId
        })
      ))
      const lastUsedAt = playlist.reduce((latest, video) => {
        const key = getVideoKey(video)
        const at = key ? (videoLastUsed.get(key) ?? 0) : 0

        return Math.max(latest, at)
      }, 0) || null

      return {
        templateId: template.id,
        title: String(template.name || 'Workout'),
        trackingPeriod: period,
        completed,
        lastUsedAt
      }
    })

    return suggestWorkouts({
      templates: candidates,
      mode,
      count
    }).map(template => ({
      id: `suggestion-workout-${template.templateId}`,
      type: 'workout',
      title: template.title,
      templateId: template.templateId
    }))
  }

  return {
    getSkillSuggestions,
    getWorkoutSuggestions
  }
}
