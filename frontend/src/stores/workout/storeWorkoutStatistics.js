import {defineStore} from 'pinia'
import {getLocalDateKey} from '@/utils/dateUtils'
import {getStatistics} from '@/services/api/statisticsApi'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'

const STORAGE_KEY = 'hgc-workout-statistics'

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

      // get summary of daily activities (category, duration)
      getDailySummary(date) {
        const storeVideoLibrary = useStoreVideoLibrary()

        const entries = this.statistics[date] ?? []

        const categories = {}
        const summaryEntries = []

        entries.forEach(entry => {
          if (entry.type !== 'video') {
            return
          }

          const video = storeVideoLibrary.videos.find(
            video => video.id === entry.videoId
          )

          if (!video) {
            return
          }

          const duration = Number(video.duration) || 0
          const totalDuration = duration * entry.count
          const category = video.category || 'Sonstiges'

          if (!categories[category]) {
            categories[category] = 0
          }

          categories[category] += totalDuration

          summaryEntries.push({
            name: entry.name,
            category,
            duration,
            count: entry.count,
            totalDuration
          })
        })

        const totalDuration = Object.values(categories)
        .reduce(
          (total, duration) => total + duration,
          0
        )

        return {
          date,
          categories,
          totalDuration,
          entries: summaryEntries
        }
      },

      // get summary of weekly activities (category, duration)
      getWeeklySummary(date) {
        const targetDate = new Date(`${date}T12:00:00`)

        const dayOfWeek = targetDate.getDay()

        const mondayOffset =
          dayOfWeek === 0
            ? -6
            : 1 - dayOfWeek

        const startDate = new Date(targetDate)
        startDate.setDate(
          targetDate.getDate() + mondayOffset
        )

        const days = []
        const categories = {}

        let totalDuration = 0

        for (let i = 0; i < 7; i++) {
          const currentDate = new Date(startDate)

          currentDate.setDate(
            startDate.getDate() + i
          )

          const dateKey =
            currentDate.toISOString().slice(0, 10)

          const dailySummary =
            this.getDailySummary(dateKey)

          days.push({
            date: dateKey,
            totalDuration: dailySummary.totalDuration,
            categories: dailySummary.categories
          })

          totalDuration += dailySummary.totalDuration

          Object.entries(
            dailySummary.categories
          ).forEach(([category, duration]) => {

            if (!categories[category]) {
              categories[category] = 0
            }

            categories[category] += duration
          })
        }

        const endDate = new Date(startDate)

        endDate.setDate(
          startDate.getDate() + 6
        )

        return {
          startDate: startDate.toISOString().slice(0, 10),
          endDate: endDate.toISOString().slice(0, 10),
          totalDuration,
          categories,
          days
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
