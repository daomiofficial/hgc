/**
 * Nutrition → Heilungs-Buff-Brücke (Konzept C-18, N2).
 *
 * Leitet die Basis-Stufe aus den heutigen Kalorien relativ zum Tagesziel ab
 * (5 / 15 / 30 % → Stufe 1/2/3, 45/90/180 Min) und aktiviert/refresh/
 * aktualisiert den Heilungs-Buff in `storeBuffRuntime`. Es wird nur bei
 * lokalen Nutrition-Mutationen aufgerufen (nicht beim Laden/Sync), damit
 * Reloads oder Remote-Änderungen keinen Buff neu auslösen.
 */

import {HEAL_BUFF_STAGES} from '@/services/buffs/workoutBuffBridge'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'
import {getLocalDateKey} from '@/utils/dateUtils'

export const HEAL_CALORIE_THRESHOLDS = Object.freeze([0.05, 0.15, 0.30])

/**
 * Basis-Stufe (0–3) aus Kalorien relativ zum Tagesziel.
 *
 * @param {number} calories
 * @param {number} targetCalories
 * @returns {number}
 */
export function healStageForCalories(calories, targetCalories) {
  const kcal = Math.max(0, Number(calories) || 0)
  const target = Number(targetCalories)

  if (!Number.isFinite(target) || target <= 0) {
    return 0
  }

  const ratio = kcal / target

  if (ratio >= HEAL_CALORIE_THRESHOLDS[2]) {
    return 3
  }

  if (ratio >= HEAL_CALORIE_THRESHOLDS[1]) {
    return 2
  }

  if (ratio >= HEAL_CALORIE_THRESHOLDS[0]) {
    return 1
  }

  return 0
}

function deactivateHealBuffs(runtime) {
  for (const stage of Object.values(HEAL_BUFF_STAGES)) {
    runtime.deactivate(stage.id)
  }
}

function effectiveHealStage(baseStage, runtime, today) {
  if (baseStage <= 0) {
    return 0
  }

  const stacked = runtime.getHealStackDate() === today

  return Math.min(3, baseStage + (stacked ? 1 : 0))
}

/**
 * Reagiert auf eine lokale heutige Nutrition-Änderung.
 *
 * - Positiver Kalorienzuwachs: Stufe aktivieren, hochstufen oder (gleiche
 *   Stufe) Dauer refreshen.
 * - Rücknahme/Löschen/Reset: sofort absenken bzw. bei < 5 % deaktivieren
 *   (wie Workout-Uncheck; keine Dauer-Rückwirkung).
 * - Andere Tage oder fehlendes Tagesziel: kein Trigger.
 *
 * @param {Object} input
 * @param {string} [input.dateKey]
 * @param {number} [input.caloriesBefore]
 * @param {number} [input.caloriesAfter]
 * @param {number} [input.targetCalories]
 * @returns {{action: string, baseStage: number, effectiveStage: number}}
 */
export function syncHealBuffFromNutrition({
  dateKey = getLocalDateKey(),
  caloriesBefore = 0,
  caloriesAfter = 0,
  targetCalories = 0
} = {}) {
  const today = getLocalDateKey()
  const target = Number(targetCalories)

  if (dateKey !== today) {
    return {action: 'ignored-date', baseStage: 0, effectiveStage: 0}
  }

  if (!Number.isFinite(target) || target <= 0) {
    return {action: 'ignored-target', baseStage: 0, effectiveStage: 0}
  }

  const before = Math.max(0, Number(caloriesBefore) || 0)
  const after = Math.max(0, Number(caloriesAfter) || 0)
  const runtime = useStoreBuffRuntime()

  if (after === before) {
    return {action: 'none', baseStage: 0, effectiveStage: 0}
  }

  const baseStage = healStageForCalories(after, target)
  const effectiveStage = effectiveHealStage(baseStage, runtime, today)
  const currentEntry = runtime.active.find(entry => entry.groupId === 'heal') ?? null
  const currentTier = Number(currentEntry?.tier) || 0

  // Kalorien zurückgenommen (Bearbeiten nach unten, Löschen, Reset):
  // Heilung sofort an den neuen Stand anpassen, aber nicht refreshen.
  if (after < before) {
    if (effectiveStage <= 0) {
      if (currentEntry) {
        deactivateHealBuffs(runtime)
      }

      return {
        action: currentEntry ? 'deactivated' : 'none',
        baseStage,
        effectiveStage
      }
    }

    if (!currentEntry) {
      return {action: 'none', baseStage, effectiveStage}
    }

    if (effectiveStage < currentTier) {
      const targetStage = HEAL_BUFF_STAGES[effectiveStage]

      runtime.activate(targetStage.id, {
        durationMs: targetStage.durationMs,
        source: 'nutrition'
      })

      return {action: 'downgraded', baseStage, effectiveStage}
    }

    return {action: 'none', baseStage, effectiveStage}
  }

  // Positiver Eintrag/Zuwachs: aktivieren, hochstufen oder gleiche Stufe
  // (inkl. gestackter Tier) refreshen.
  if (effectiveStage <= 0 || (currentEntry && effectiveStage < currentTier)) {
    return {action: 'none', baseStage, effectiveStage}
  }

  const targetStage = HEAL_BUFF_STAGES[effectiveStage]
  const action = !currentEntry
    ? 'activated'
    : (effectiveStage > currentTier ? 'upgraded' : 'refreshed')

  runtime.activate(targetStage.id, {
    durationMs: targetStage.durationMs,
    source: 'nutrition'
  })

  return {action, baseStage, effectiveStage}
}
