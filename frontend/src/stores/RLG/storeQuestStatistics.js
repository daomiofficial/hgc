import {defineStore} from 'pinia'
import {getLocalDateKey} from '@/utils/dateUtils'

const STORAGE_KEY = 'hgc-quest-statistics'

export const useStoreQuestStatistics = defineStore(
  'storeQuestStatistics',
  {
    state: () => ({
      statistics: {}
    }),

    actions: {
      // Lädt die gespeicherten Quest-Statistiken aus dem LocalStorage.
      loadFromStorage() {
        const saved = localStorage.getItem(STORAGE_KEY)

        if (!saved) {
          return
        }

        try {
          this.statistics = JSON.parse(saved)
        } catch (error) {
          console.error(
            'Failed to load quest statistics from storage:',
            error
          )
        }
      },

      // Speichert die aktuellen Quest-Statistiken im LocalStorage.
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(this.statistics)
        )
      },

      // Fügt einen erledigten Quest für den heutigen Tag zur Statistik hinzu.
      trackQuest(quest) {
        const date = getLocalDateKey()

        if (!this.statistics[date]) {
          this.statistics[date] = []
        }

        const existingEntry = this.statistics[date].find(
          entry => entry.questId === quest.id
        )

        if (existingEntry) {
          return
        }

        this.statistics[date].push({
          id: crypto.randomUUID(),
          questId: quest.id,
          name: quest.name
        })

        this.saveToStorage()
      },

      // Entfernt einen Quest für den heutigen Tag aus der Statistik.
      untrackQuest(questId) {
        const date = getLocalDateKey()

        if (!this.statistics[date]) {
          return
        }

        const existingEntry = this.statistics[date].find(
          entry => entry.questId === questId
        )

        if (!existingEntry) {
          return
        }

        this.deleteEntry(date, existingEntry.id)
      },

      // Löscht einen Statistik-Eintrag anhand seiner eigenen Entry-ID.
      deleteEntry(date, entryId) {
        if (!this.statistics[date]) {
          return
        }

        this.statistics[date] = this.statistics[date].filter(
          entry => entry.id !== entryId
        )

        if (this.statistics[date].length === 0) {
          delete this.statistics[date]
        }

        this.saveToStorage()
      }
    }
  }
)
