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
  characterView: 'overview',
  // Muss zu WORKOUT_ALL_CATEGORIES in StatisticsPage.vue passen.
  workoutCategory: '__all__',
  // 'week' oder 'month' für die Ernährungsstatistik.
  nutritionPeriod: 'week',
  // Nährwert-Ansicht im Ernährung-Verlauf:
  // 'kcal' | 'macros' | 'macros-kcal' | 'micros' | 'custom'.
  nutritionView: 'macros-kcal',
  // Freie Reihen-Auswahl für 'custom' (Keys aus nutritionDefinitions).
  nutritionSeries: ['calories', 'carbs', 'protein', 'fat'],
  // 'percent' = % des Referenzwerts, 'absolute' = Rohwerte.
  nutritionScale: 'percent',
  // Heatmap unter dem Nährwert-Verlauf an/aus.
  nutritionHeatmap: false,
  // 'week' oder 'month' für die Chart-Ansichten von Workout und ToDo.
  workoutPeriod: 'week',
  todoPeriod: 'week',
  // Zeitraum der Heatmap in Tagen (7 | 30 | 90 | 180 | 365), endet immer heute.
  heatmapDays: 90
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
    const characterView = ref(DEFAULTS.characterView)
    const workoutCategory = ref(DEFAULTS.workoutCategory)
    const nutritionPeriod = ref(DEFAULTS.nutritionPeriod)
    const nutritionView = ref(DEFAULTS.nutritionView)
    const nutritionSeries = ref([...DEFAULTS.nutritionSeries])
    const nutritionScale = ref(DEFAULTS.nutritionScale)
    const nutritionHeatmap = ref(DEFAULTS.nutritionHeatmap)
    const workoutPeriod = ref(DEFAULTS.workoutPeriod)
    const todoPeriod = ref(DEFAULTS.todoPeriod)
    const heatmapDays = ref(DEFAULTS.heatmapDays)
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
      if (['overview', 'history'].includes(saved.characterView)) {
        characterView.value = saved.characterView
      }
      workoutCategory.value =
        saved.workoutCategory ?? DEFAULTS.workoutCategory

      if (['week', 'month'].includes(saved.nutritionPeriod)) {
        nutritionPeriod.value = saved.nutritionPeriod
      }

      if (['kcal', 'macros', 'macros-kcal', 'micros', 'custom'].includes(saved.nutritionView)) {
        nutritionView.value = saved.nutritionView
      }

      if (Array.isArray(saved.nutritionSeries)) {
        nutritionSeries.value = [
          ...new Set(
            saved.nutritionSeries.filter(key => (
              typeof key === 'string' && key.length > 0
            ))
          )
        ].slice(0, 50)
      }

      if (['percent', 'absolute'].includes(saved.nutritionScale)) {
        nutritionScale.value = saved.nutritionScale
      }

      if (typeof saved.nutritionHeatmap === 'boolean') {
        nutritionHeatmap.value = saved.nutritionHeatmap
      }

      if (['week', 'month'].includes(saved.workoutPeriod)) {
        workoutPeriod.value = saved.workoutPeriod
      }

      if (['week', 'month'].includes(saved.todoPeriod)) {
        todoPeriod.value = saved.todoPeriod
      }

      if ([7, 30, 90, 180, 365].includes(saved.heatmapDays)) {
        heatmapDays.value = saved.heatmapDays
      }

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
        characterView: characterView.value,
        workoutCategory: workoutCategory.value,
        nutritionPeriod: nutritionPeriod.value,
        nutritionView: nutritionView.value,
        nutritionSeries: [...nutritionSeries.value],
        nutritionScale: nutritionScale.value,
        nutritionHeatmap: nutritionHeatmap.value,
        workoutPeriod: workoutPeriod.value,
        todoPeriod: todoPeriod.value,
        heatmapDays: heatmapDays.value,
        selectedDateKey: selectedDateKey.value
      })
    }

    function resetStore() {
      activeTab.value = DEFAULTS.activeTab
      workoutView.value = DEFAULTS.workoutView
      todoView.value = DEFAULTS.todoView
      characterView.value = DEFAULTS.characterView
      workoutCategory.value = DEFAULTS.workoutCategory
      nutritionPeriod.value = DEFAULTS.nutritionPeriod
      nutritionView.value = DEFAULTS.nutritionView
      nutritionSeries.value = [...DEFAULTS.nutritionSeries]
      nutritionScale.value = DEFAULTS.nutritionScale
      nutritionHeatmap.value = DEFAULTS.nutritionHeatmap
      workoutPeriod.value = DEFAULTS.workoutPeriod
      todoPeriod.value = DEFAULTS.todoPeriod
      heatmapDays.value = DEFAULTS.heatmapDays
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
      characterView,
      workoutCategory,
      nutritionPeriod,
      nutritionView,
      nutritionSeries,
      nutritionScale,
      nutritionHeatmap,
      workoutPeriod,
      todoPeriod,
      heatmapDays,
      selectedDateKey,

      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
