/**
 * -------------------------------------------------------------------------
 * Quest Statistics Store
 *
 * Beschreibung:
 * Verwaltet die Statistiken der erledigten Quests.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - quest tracking
 * - statistics entry management
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {getLocalDateKey} from '@/utils/dateUtils'

const STORAGE_KEY = 'hgc-quest-statistics'

export const useStoreQuestStatistics = defineStore(
  'storeQuestStatistics',
  () => {

    // region STATE

    const statistics = ref({})

    // endregion STATE


    // region FUNCTIONS

    // Lädt die gespeicherten Quest-Statistiken aus dem LocalStorage.
    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        statistics.value = JSON.parse(saved)
      } catch (error) {
        console.error(
          'Failed to load quest statistics from storage:',
          error
        )
      }
    }

    // Speichert die aktuellen Quest-Statistiken im LocalStorage.
    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(statistics.value)
      )
    }

    function resetStore() {
      statistics.value = {}
      saveStore()
    }

    // endregion FUNCTIONS


    // region QUESTS

    // Fügt einen erledigten Quest für den heutigen Tag zur Statistik hinzu.
    function trackQuest(quest) {
      const date = getLocalDateKey()

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(
        entry => entry.questId === quest.id
      )

      if (existingEntry) {
        return
      }

      statistics.value[date].push({
        id: crypto.randomUUID(),
        questId: quest.id,
        name: quest.name
      })

      saveStore()
    }

    // Entfernt einen Quest für den heutigen Tag aus der Statistik.
    function untrackQuest(questId) {
      const date = getLocalDateKey()

      if (!statistics.value[date]) {
        return
      }

      const existingEntry = statistics.value[date].find(
        entry => entry.questId === questId
      )

      if (!existingEntry) {
        return
      }

      deleteEntry(date, existingEntry.id)
    }

    // endregion QUESTS


    // region STATISTICS

    // Löscht einen Statistik-Eintrag anhand seiner eigenen Entry-ID.
    function deleteEntry(date, entryId) {
      if (!statistics.value[date]) {
        return
      }

      statistics.value[date] = statistics.value[date].filter(
        entry => entry.id !== entryId
      )

      if (statistics.value[date].length === 0) {
        delete statistics.value[date]
      }

      saveStore()
    }

    // endregion STATISTICS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      statistics,
      loadStore,
      saveStore,
      resetStore,
      trackQuest,
      untrackQuest,
      deleteEntry
    }
    // endregion PUBLIC API
  }
)
