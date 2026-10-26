/**
 * -------------------------------------------------------------------------
 * Statistics UI Store
 *
 * Beschreibung:
 * Merkt sich die zuletzt geöffneten Ansichten und Filter der Statistik-
 * Seite. So landet man beim erneuten Öffnen direkt wieder im letzten
 * Zustand (z. B. Workout → Wochenverlauf → Alle Kategorien (aufgeteilt)).
 *
 * Die Daten sind reine UI-Präferenzen und werden lokal gespeichert.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {getLocalDateKey} from '@/utils/dateUtils'

const DEFAULTS = Object.freeze({
  activeTab: 'workout',
  workoutView: 'raw',
  todoView: 'raw',
  // Muss zu WORKOUT_ALL_CATEGORIES in StatisticsPage.vue passen.
  workoutCategory: '__all__'
})

function getCurrentDateKey() {
  return getLocalDateKey(new Date())
}

export const useStoreStatisticsUi = defineStore(
  'storeStatisticsUi',
  () => {

    // region STATE

    const activeTab = ref(DEFAULTS.activeTab)
    const workoutView = ref(DEFAULTS.workoutView)
    const todoView = ref(DEFAULTS.todoView)
    const workoutCategory = ref(DEFAULTS.workoutCategory)
    const selectedDateKey = ref(getCurrentDateKey())

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.statisticsUi)

      if (!saved) {
        return
      }

      activeTab.value = saved.activeTab ?? DEFAULTS.activeTab
      workoutView.value = saved.workoutView ?? DEFAULTS.workoutView
      todoView.value = saved.todoView ?? DEFAULTS.todoView
      workoutCategory.value =
        saved.workoutCategory ?? DEFAULTS.workoutCategory

      if (
        typeof saved.selectedDateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(saved.selectedDateKey)
      ) {
        selectedDateKey.value = saved.selectedDateKey
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.statisticsUi, {
        activeTab: activeTab.value,
        workoutView: workoutView.value,
        todoView: todoView.value,
        workoutCategory: workoutCategory.value,
        selectedDateKey: selectedDateKey.value
      })
    }

    function resetStore() {
      activeTab.value = DEFAULTS.activeTab
      workoutView.value = DEFAULTS.workoutView
      todoView.value = DEFAULTS.todoView
      workoutCategory.value = DEFAULTS.workoutCategory
      selectedDateKey.value = getCurrentDateKey()

      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      activeTab,
      workoutView,
      todoView,
      workoutCategory,
      selectedDateKey,

      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
