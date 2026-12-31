/**
 * Workout → Buff-Brücke (Phase A: Commit-Trigger).
 *
 * Liest die heutigen Builder-Commit-Marker aus `storeWorkoutStatistics`
 * (nur Einträge mit `checks`, also keine manuellen Track-Video-Buchungen)
 * und aktiviert/aktualisiert Feuer sowie den Heilungs-Workout-Stack.
 * Kein neuer Speicher: Statistik bleibt Source of Truth.
 */

import {
  REP_DURATION_DEFAULT,
  normalizeRepDuration,
  normalizeVideoTrainingType
} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'
import {getLocalDateKey} from '@/utils/dateUtils'

const MINUTE_MS = 60 * 1000
const FIRE_WINDOW_MS = 60 * MINUTE_MS
const FIRE_PAUSE_RESET_MS = 10 * MINUTE_MS
const FIRE_REP_WINDOW_MS = 3 * MINUTE_MS

export const FIRE_BUFF_STAGES = [
  {id: 'fire-embers', tier: 1, durationMs: 15 * MINUTE_MS, multiplier: 1.25},
  {id: 'fire-sparks', tier: 2, durationMs: 30 * MINUTE_MS, multiplier: 1.5},
  {id: 'fire-blaze', tier: 3, durationMs: 60 * MINUTE_MS, multiplier: 2}
]

export const HEAL_BUFF_STAGES = {
  1: {id: 'heal-well', durationMs: 45 * MINUTE_MS},
  2: {id: 'heal-rays', durationMs: 90 * MINUTE_MS},
  3: {id: 'heal-dawn', durationMs: 3 * 60 * MINUTE_MS}
}

const HEAL_STACK_MIN_SECONDS = 10 * 60

// Tages-Guard für den einmaligen Heilungs-Stack per Workout liegt in der
// Runtime (wird mit `hgc-buff-runtime` persistiert).

function fireMultiplierForTier(tier) {
  return FIRE_BUFF_STAGES.find(stage => stage.tier === Number(tier))?.multiplier ?? 1
}

function fireStageForSeconds(seconds) {
  if (seconds >= 30 * 60) {
    return 3
  }

  if (seconds >= 10 * 60) {
    return 2
  }

  return seconds >= 60 ? 1 : 0
}

function maxRepsInWindow(events, windowMs) {
  let best = 0
  let left = 0
  let sum = 0

  for (let right = 0; right < events.length; right += 1) {
    sum += events[right].reps

    while (events[right].at - events[left].at > windowMs && left <= right) {
      sum -= events[left].reps
      left += 1
    }

    best = Math.max(best, sum)
  }

  return best
}

function fireStageForEvents(events) {
  if (!events.length) {
    return 0
  }

  const seconds = events.reduce((sum, event) => sum + event.seconds, 0)
  const reps = events.reduce((sum, event) => sum + event.reps, 0)
  const maxWindowReps = maxRepsInWindow(events, FIRE_REP_WINDOW_MS)
  const timeStage = fireStageForSeconds(seconds)
  const repStage = reps >= 100
    ? 3
    : (reps >= 50 ? 2 : (maxWindowReps >= 10 ? 1 : 0))

  return Math.max(timeStage, repStage)
}

function movementForMarker(entry, marker) {
  const trainingType = normalizeVideoTrainingType(entry?.trainingType)

  if (trainingType === 'knowledge') {
    return null
  }

  const at = Number(marker?.at)

  if (!Number.isFinite(at)) {
    return null
  }

  if (trainingType === 'follow') {
    const duration = Math.max(0, Number(entry?.duration) || 0)
    const repetitions = Math.max(1, Math.floor(Number(marker?.reps) || 1))

    return {
      at,
      seconds: duration * repetitions,
      reps: 0
    }
  }

  const reps = Math.max(0, Math.floor(Number(marker?.reps) || 0))
  const secondsPerRep = Number(entry?.duration) > 0
    ? Number(entry.duration)
    : REP_DURATION_DEFAULT

  return {
    at,
    seconds: reps * secondsPerRep,
    reps
  }
}

function collectWorkoutEvents(statisticsStore) {
  const statistics = statisticsStore.statistics || {}
  const events = []

  for (const entries of Object.values(statistics)) {
    if (!Array.isArray(entries)) {
      continue
    }

    for (const entry of entries) {
      if (entry?.type !== 'video' || !Array.isArray(entry.checks)) {
        continue
      }

      for (const marker of entry.checks) {
        const movement = movementForMarker(entry, marker)

        if (movement && (movement.seconds > 0 || movement.reps > 0)) {
          events.push(movement)
        }
      }
    }
  }

  return events.sort((a, b) => a.at - b.at)
}

/**
 * Nur der letzte zusammenhängende Aktivitätsblock zählt: max. 60 Min
 * zurück, Pause > 10 Min setzt den Fortschritt zurück.
 */
function activeFireEvents(events, now) {
  const cutoff = now - FIRE_WINDOW_MS
  const recent = events.filter(event => event.at >= cutoff && event.at <= now + 5000)

  if (!recent.length) {
    return []
  }

  if (now - recent.at(-1).at > FIRE_PAUSE_RESET_MS) {
    return []
  }

  let start = recent.length - 1

  for (let index = recent.length - 2; index >= 0; index -= 1) {
    if (recent[index + 1].at - recent[index].at > FIRE_PAUSE_RESET_MS) {
      break
    }

    start = index
  }

  return recent.slice(start)
}

/**
 * Aktiver Feuer-Multiplikator auf Workout-Ertrag (XP + Mastery; 1, wenn
 * kein Feuer aktiv). Wissen/Lernen bleibt unberührt.
 *
 * @returns {number}
 */
export function getWorkoutMultiplier() {
  const runtime = useStoreBuffRuntime()
  const fireEntry = runtime.active.find(entry => entry.groupId === 'fire')

  if (!fireEntry) {
    return 1
  }

  return fireMultiplierForTier(fireEntry.tier)
}

/**
 * Wendet den Workout-Multiplikator auf einen Basiswert an (abgerundet).
 *
 * @param {number} amount
 * @param {number} [multiplier]
 * @returns {number}
 */
export function applyWorkoutRewardMultiplier(amount, multiplier = getWorkoutMultiplier()) {
  const base = Math.max(0, Math.floor(Number(amount) || 0))
  const factor = Number(multiplier)

  if (!Number.isFinite(factor) || factor <= 1 || base <= 0) {
    return base
  }

  return Math.round(base * factor)
}

/**
 * Bewegungsdauer eines Commits für den Heilungs-Workout-Stack.
 *
 * @param {Object} video
 * @param {Object} marker
 * @returns {number} Sekunden
 */
export function resolveWorkoutCommitMovementSeconds(video, marker) {
  if (!video || !marker) {
    return 0
  }

  const movement = movementForMarker({
    trainingType: video.trainingType,
    duration: normalizeVideoTrainingType(video.trainingType) === 'follow'
      ? video.duration
      : normalizeRepDuration(video.repDuration)
  }, marker)

  return Math.max(0, Math.floor(movement?.seconds || 0))
}

/**
 * Feuer aus den heutigen Commit-Markern neu bewerten.
 *
 * @param {Object} [options]
 * @param {boolean} [options.allowDeactivate] beim Uncheck: Stufe 0 beendet Feuer
 * @param {boolean} [options.allowActivate] false = nur bestehende Stufe
 *   abschwächen, nie neu aktivieren oder Dauer refreshen (Bearbeiten)
 * @returns {number} erkannte Feuer-Stufe (0–3)
 */
export function syncFireBuffFromWorkoutStatistics({
  allowDeactivate = false,
  allowActivate = true
} = {}) {
  const statisticsStore = useStoreWorkoutStatistics()
  const runtime = useStoreBuffRuntime()
  const now = Date.now()
  const events = collectWorkoutEvents(statisticsStore)
  const stage = fireStageForEvents(activeFireEvents(events, now))

  if (stage > 0) {
    const target = FIRE_BUFF_STAGES[stage - 1]
    const currentEntry = runtime.active.find(entry => entry.groupId === 'fire')
    const currentTier = Number(currentEntry?.tier) || 0

    if (!allowActivate) {
      // Keine Neuaktivierung/Refresh: nur eine höhere Stufe abschwächen.
      if (!currentEntry || stage >= currentTier) {
        return currentTier
      }
    }

    runtime.activate(target.id, {
      durationMs: target.durationMs,
      source: 'workout'
    })

    return stage
  }

  if (allowDeactivate) {
    for (const buff of FIRE_BUFF_STAGES) {
      runtime.deactivate(buff.id)
    }
  }

  return 0
}

/**
 * Nach einer Bearbeitung eines bereits gebuchten Commits (Sets/Reps
 * geändert): Feuer nie neu aktivieren oder verlängern, nur abschwächen.
 */
export function reconcileWorkoutEdit() {
  syncFireBuffFromWorkoutStatistics({allowActivate: false})
}

/**
 * Workout ≥ 10 Min hebt eine bereits aktive Heilung um +1 Stufe
 * (max. 1×/Tag, Deckel Stufe 3) und refresht deren Dauer.
 *
 * @param {number} movementSeconds
 * @returns {boolean}
 */
export function applyHealWorkoutStack(movementSeconds) {
  if (Number(movementSeconds) < HEAL_STACK_MIN_SECONDS) {
    return null
  }

  const runtime = useStoreBuffRuntime()
  const healEntry = runtime.active.find(entry => entry.groupId === 'heal')

  if (!healEntry) {
    return null
  }

  const currentTier = Number(healEntry.tier) || 1

  if (currentTier >= 3) {
    return null
  }

  const today = getLocalDateKey()

  if (runtime.getHealStackDate() === today) {
    return null
  }

  const nextTier = currentTier + 1
  const target = HEAL_BUFF_STAGES[nextTier]

  if (!target) {
    return null
  }

  const previousEntry = {...healEntry}
  const previousDateKey = runtime.getHealStackDate()
  const activated = Boolean(runtime.activate(target.id, {
    durationMs: target.durationMs,
    source: 'workout-stack'
  }))

  if (!activated) {
    return null
  }

  runtime.setHealStackDate(today)

  return {
    stacked: true,
    rollback: () => {
      runtime.deactivate(target.id)

      const remaining = Number(previousEntry.expiresAt) - Date.now()

      if (remaining > 0) {
        runtime.activate(previousEntry.buffId, {
          durationMs: remaining,
          source: previousEntry.source,
          triggerKey: previousEntry.triggerKey
        })
      }

      runtime.setHealStackDate(previousDateKey)
    }
  }
}

/**
 * Live-Feuerstufe während eines laufenden Follow-Tracks (nur erhöhen).
 *
 * @param {number} stage 1–3
 * @returns {number}
 */
/**
 * Live-Reps (Sets/Tutorial): aktiviert Feuer-Stufe nach Gesamt-Reps,
 * aber nur wenn die Stufe höher als die bereits aktive ist.
 *
 * @param {number} totalReps
 * @returns {number}
 */
export function activateLiveRepFireStage(totalReps) {
  const reps = Math.max(0, Math.floor(Number(totalReps) || 0))
  const stage = reps >= 100 ? 3 : (reps >= 50 ? 2 : (reps >= 10 ? 1 : 0))

  if (stage < 1) {
    return 0
  }

  const runtime = useStoreBuffRuntime()
  const currentStage = Number(
    runtime.active.find(entry => entry.groupId === 'fire')?.tier
  ) || 0

  if (stage <= currentStage) {
    return currentStage
  }

  return activateLiveFireStage(stage)
}

export function activateLiveFireStage(stage) {
  const normalized = Math.min(3, Math.max(0, Math.round(Number(stage) || 0)))

  if (normalized < 1) {
    return 0
  }

  const target = FIRE_BUFF_STAGES[normalized - 1]

  if (!target) {
    return 0
  }

  const runtime = useStoreBuffRuntime()
  const currentStage = Number(
    runtime.active.find(entry => entry.groupId === 'fire')?.tier
  ) || 0

  // Live-Track darf eine bereits höhere Feuerstufe (z. B. aus einem
  // parallelen Check-Commit) weder herabsetzen noch unnötig refreshen.
  if (currentStage >= normalized) {
    return currentStage
  }

  runtime.activate(target.id, {
    durationMs: target.durationMs,
    source: 'workout-live'
  })

  return normalized
}

/**
 * Nach erfolgreichem Workout-Commit: Feuer neu bewerten + Heilungs-Stack.
 *
 * @param {Object} [payload]
 * @param {number} [payload.movementSeconds]
 */
export function registerWorkoutCommit({movementSeconds = 0} = {}) {
  const fireStage = syncFireBuffFromWorkoutStatistics()
  const heal = applyHealWorkoutStack(movementSeconds)

  return {fireStage, heal}
}

/**
 * Nach Uncheck: Feuer-Stufe aus den verbleibenden Markern neu berechnen.
 */
export function registerWorkoutUncheck() {
  syncFireBuffFromWorkoutStatistics({allowDeactivate: true})
}
