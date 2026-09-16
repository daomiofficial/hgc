import {defineStore} from 'pinia'
import {getStatistics} from '@/services/api/statisticsApi'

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
    state: () => ({
      statistics: {}
    }),

    actions: {
      loadFromStorage() {
        const saved = localStorage.getItem(STORAGE_KEY)

        if (!saved) {
          return
        }

        try {
          this.statistics = JSON.parse(saved)
        } catch (error) {
          console.error(
            'Failed to load workout statistics from storage:',
            error
          )
        }
      },

      async loadFromApi() {
        try {
          const rows = await getStatistics()

          const statistics = {}

          rows.forEach(row => {
            if (!statistics[row.date]) {
              statistics[row.date] = []
            }

            statistics[row.date].push({
              id: row.id,
              type: row.type,
              videoId: row.video_id,
              name: row.name,
              text: row.text,
              count: row.count,
              position: row.position
            })
          })

          Object.keys(statistics).forEach(date => {
            statistics[date].sort(
              (a, b) => a.position - b.position
            )
          })

          this.statistics = statistics
        } catch (error) {
          console.error(
            'Failed to load workout statistics from API:',
            error
          )
        }
      },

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

      increaseCount(date, entryId) {
        const entry = this.statistics[date]?.find(
          entry => entry.id === entryId
        )

        if (!entry) {
          return
        }

        entry.count++
        this.saveToStorage()
      },

      decreaseCount(date, entryId) {
        const entry = this.statistics[date]?.find(
          entry => entry.id === entryId
        )

        if (!entry) {
          return
        }

        entry.count--

        if (entry.count <= 0) {
          this.deleteEntry(date, entryId)
          return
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
