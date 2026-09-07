import {defineStore} from 'pinia'

const STORAGE_KEY = 'hgc-workout-statistics'

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const useStoreWorkoutStatistics = defineStore(
  'storeWorkoutStatistics',
  {
    state: () => {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        try {
          return {
            statistics: JSON.parse(saved)
          }
        } catch (error) {
          console.error(
            'Failed to load workout statistics:',
            error
          )
        }
      }

      return {
        statistics: {}
      }
    },

    actions: {
      saveToStorage() {
        console.log(
          'SAVE STATISTICS:',
          JSON.stringify(this.statistics, null, 2)
        )

        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(this.statistics)
        )
      },

      trackVideo(video) {
        const date = getLocalDateKey()

        if (!this.statistics[date]) {
          this.statistics[date] = []
        }

        const existingEntry = this.statistics[date].find(
          entry =>
            entry.type === 'video' &&
            entry.videoId === video.id
        )

        if (existingEntry) {
          existingEntry.count++
        } else {
          this.statistics[date].push({
            id: crypto.randomUUID(),
            type: 'video',
            videoId: video.id,
            name: video.name,
            count: 1
          })
        }

        this.saveToStorage()
      },

      addTextEntry(text, date = getLocalDateKey()) {
        if (!this.statistics[date]) {
          this.statistics[date] = []
        }

        this.statistics[date].push({
          id: crypto.randomUUID(),
          type: 'text',
          text,
          count: 1
        })

        this.saveToStorage()
      },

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
