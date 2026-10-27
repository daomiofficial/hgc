/**
 * -------------------------------------------------------------------------
 * Statistics Goals Store
 *
 * Beschreibung:
 * Speichert die täglichen Ziele für die Statistik-Seite:
 * - Workout-Minuten pro Tag
 * - erledigte ToDos pro Tag
 *
 * 0 bedeutet: kein Ziel gesetzt. Die Charts blenden die Ziellinie dann aus.
 * Die Ziele sind Nutzereinstellungen und werden separat von den
 * Ansichtspräferenzen (storeStatisticsUi) gespeichert.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const DEFAULTS = Object.freeze({
  workoutDailyMinutes: 0,
  todoDailyCount: 0
})

function normalizeGoal(value) {
  const number = Number(value)

  return Number.isFinite(number) && number > 0
    ? Math.round(number)
    : 0
}

export const useStoreStatisticsGoals = defineStore(
  'storeStatisticsGoals',
  () => {

    // region STATE

    const workoutDailyMinutes = ref(DEFAULTS.workoutDailyMinutes)
    const todoDailyCount = ref(DEFAULTS.todoDailyCount)

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.statisticsGoals)

      if (!saved) {
        return
      }

      workoutDailyMinutes.value =
        normalizeGoal(saved.workoutDailyMinutes)
      todoDailyCount.value =
        normalizeGoal(saved.todoDailyCount)
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.statisticsGoals, {
        workoutDailyMinutes: workoutDailyMinutes.value,
        todoDailyCount: todoDailyCount.value
      })
    }

    function setGoal(key, value) {
      if (!(key in DEFAULTS)) {
        return
      }

      if (key === 'workoutDailyMinutes') {
        workoutDailyMinutes.value = normalizeGoal(value)
      } else {
        todoDailyCount.value = normalizeGoal(value)
      }

      saveStore()
    }

    function resetStore() {
      workoutDailyMinutes.value = DEFAULTS.workoutDailyMinutes
      todoDailyCount.value = DEFAULTS.todoDailyCount

      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      workoutDailyMinutes,
      todoDailyCount,

      loadStore,
      saveStore,
      setGoal,
      resetStore
    }

    // endregion PUBLIC API
  }
)
