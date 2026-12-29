/**
 * Workout-Summary-Zustand (Phase B).
 *
 * Leichtgewichtiger Singleton für das globale Summary-Overlay nach einer
 * Workout-Buchung. Enthält nur Anzeige-Daten + einen Undo-Callback; keine
 * Persistenz.
 */

import {reactive} from 'vue'

export const workoutSummaryState = reactive({
  visible: false,
  contextKey: '',
  title: '',
  subtitle: '',
  lines: [],
  buffs: [],
  achievements: [],
  secondsLeft: 10
})

let undoHandler = null
let tickTimer = null

function stopTimer() {
  if (tickTimer !== null) {
    clearInterval(tickTimer)
    tickTimer = null
  }
}

export function closeWorkoutSummary() {
  stopTimer()
  workoutSummaryState.visible = false
  workoutSummaryState.contextKey = ''
  undoHandler = null
}

export function showWorkoutSummary(payload = {}, onUndo = null) {
  stopTimer()
  undoHandler = typeof onUndo === 'function' ? onUndo : null
  workoutSummaryState.contextKey = String(payload.contextKey || '')
  workoutSummaryState.title = String(payload.title || '')
  workoutSummaryState.subtitle = String(payload.subtitle || '')
  workoutSummaryState.lines = Array.isArray(payload.lines) ? payload.lines : []
  workoutSummaryState.buffs = Array.isArray(payload.buffs) ? payload.buffs : []
  workoutSummaryState.achievements = Array.isArray(payload.achievements)
    ? payload.achievements
    : []
  workoutSummaryState.secondsLeft = Math.max(1, Math.round(Number(payload.seconds) || 10))
  workoutSummaryState.visible = true

  tickTimer = setInterval(() => {
    if (workoutSummaryState.secondsLeft <= 1) {
      closeWorkoutSummary()
      return
    }

    workoutSummaryState.secondsLeft -= 1
  }, 1000)
}

/**
 * Schließt die Summary beim Zurücknehmen eines Hakens: passt der Kontext
 * (Video-Key), ist es eine Sammel-Summary ohne Kontext oder kein Kontext
 * angegeben, verschwindet die Karte sofort und der Countdown stoppt.
 */
export function closeWorkoutSummaryFor(contextKey = '') {
  const current = workoutSummaryState.contextKey

  if (!contextKey || !current || current === contextKey) {
    closeWorkoutSummary()
  }
}

export function undoWorkoutSummary() {
  const handler = undoHandler

  closeWorkoutSummary()
  handler?.()
}
