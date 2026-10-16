/**
 * -------------------------------------------------------------------------
 * Workout Statistics Store
 *
 * Beschreibung:
 * Verwaltet die Workout-Statistiken.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - API synchronization
 * - daily & weekly summaries
 * - video tracking
 * - statistics entry management
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {getLocalDateKey} from '@/utils/dateUtils'
import {getStatistics} from '@/services/api/statisticsApi'

const STORAGE_KEY = 'hgc-workout-statistics'

export const useStoreWorkoutStatistics = defineStore(
  'storeWorkoutStatistics',
  () => {

    // region STATE

    const statistics = ref({})

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        statistics.value = JSON.parse(saved)
      } catch (error) {
        console.error(
          'Failed to load workout statistics from storage:',
          error
        )
      }
    }

    function saveStore() {
      console.log(
        'SAVE STATISTICS:',
        JSON.stringify(
          statistics.value,
          null,
          2
        )
      )

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(statistics.value)
      )
    }

    function resetStore() {
      statistics.value = {}

      saveStore()
    }

    // TODO: delete or use
    async function loadFromApi() {
      try {
        const rows = await getStatistics()

        const loadedStatistics = {}

        rows.forEach(row => {
          if (!loadedStatistics[row.date]) {
            loadedStatistics[row.date] = []
          }

          loadedStatistics[row.date].push({
            id: row.id,
            type: row.type,
            videoId: row.video_id,
            name: row.name,
            text: row.text,
            count: row.count,
            position: row.position
          })
        })

        Object.keys(loadedStatistics).forEach(
          date => {
            loadedStatistics[date].sort(
              (a, b) => a.position - b.position
            )
          }
        )

        statistics.value = loadedStatistics
      } catch (error) {
        console.error(
          'Failed to load workout statistics from API:',
          error
        )
      }
    }

    // endregion FUNCTIONS


    // region SUMMARIES

    // Get summary of daily activities (category, duration).

    function getDailySummary(date) {
      const entries = statistics.value[date] ?? []

      const categories = {}
      const summaryEntries = []

      entries.forEach(entry => {
        if (entry.type !== 'video') {
          return
        }

        // Legacy-Einträge können noch unvollständige Metadaten besitzen.
        const duration = Number(entry.duration) || 0
        const category = entry.category || 'Sonstiges'
        const count = Number(entry.count) || 0

        const totalDuration = duration * count

        categories[category] =
          (categories[category] ?? 0) + totalDuration

        summaryEntries.push({
          name: entry.name,
          category,
          duration,
          count,
          totalDuration
        })
      })

      const totalDuration = Object.values(categories).reduce(
        (total, duration) => total + duration,
        0
      )

      return {
        date,
        categories,
        totalDuration,
        entries: summaryEntries
      }
    }


    // Get summary of weekly activities (category, duration).
    function getWeeklySummary(date) {
      const targetDate =
        new Date(`${date}T12:00:00`)

      const dayOfWeek =
        targetDate.getDay()

      const mondayOffset =
        dayOfWeek === 0
          ? -6
          : 1 - dayOfWeek

      const startDate =
        new Date(targetDate)

      startDate.setDate(
        targetDate.getDate() + mondayOffset
      )

      const days = []
      const categories = {}

      let totalDuration = 0

      for (let i = 0; i < 7; i++) {
        const currentDate =
          new Date(startDate)

        currentDate.setDate(
          startDate.getDate() + i
        )

        const dateKey =
          currentDate
            .toISOString()
            .slice(0, 10)

        const dailySummary =
          getDailySummary(dateKey)

        days.push({
          date: dateKey,
          totalDuration:
            dailySummary.totalDuration,
          categories:
            dailySummary.categories
        })

        totalDuration +=
          dailySummary.totalDuration

        Object.entries(
          dailySummary.categories
        ).forEach(
          ([category, duration]) => {
            if (!categories[category]) {
              categories[category] = 0
            }

            categories[category] += duration
          }
        )
      }

      const endDate =
        new Date(startDate)

      endDate.setDate(
        startDate.getDate() + 6
      )

      return {
        startDate:
          startDate
            .toISOString()
            .slice(0, 10),

        endDate:
          endDate
            .toISOString()
            .slice(0, 10),

        totalDuration,
        categories,
        days
      }
    }

    // endregion SUMMARIES


    // region TRACKING


    function trackVideo(video) {
      const date = getLocalDateKey()

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(
        entry =>
          entry.type === 'video' &&
          entry.videoId === video.id
      )

      if (existingEntry) {
        existingEntry.count++

        // Metadaten aktualisieren, falls sie inzwischen ergänzt wurden.
        existingEntry.name = video.name ?? existingEntry.name
        existingEntry.category = video.category ?? existingEntry.category ?? null
        existingEntry.duration = video.duration ?? existingEntry.duration ?? null
      } else {
        statistics.value[date].push({
          id: crypto.randomUUID(),
          type: 'video',
          videoId: video.id,
          name: video.name,
          category: video.category ?? null,
          duration: video.duration ?? null,
          count: 1
        })
      }

      saveStore()
    }


    function increaseCount(date, entryId) {
      const entry =
        statistics.value[date]?.find(
          entry => entry.id === entryId
        )

      if (!entry) {
        return
      }

      entry.count++

      saveStore()
    }

    function decreaseCount(date, entryId) {
      const entry =
        statistics.value[date]?.find(
          entry => entry.id === entryId
        )

      if (!entry) {
        return
      }

      entry.count--

      if (entry.count <= 0) {
        deleteEntry(date, entryId)
        return
      }

      saveStore()
    }

    // endregion TRACKING


    // region ENTRIES

    function addTextEntry(text, date = getLocalDateKey()) {
      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      statistics.value[date].push({
        id: crypto.randomUUID(),
        type: 'text',
        text,
        count: 1
      })

      saveStore()
    }

    function deleteEntry(date, entryId) {
      if (!statistics.value[date]) {
        return
      }

      statistics.value[date] =
        statistics.value[date].filter(
          entry => entry.id !== entryId
        )

      if (
        statistics.value[date].length === 0
      ) {
        delete statistics.value[date]
      }

      saveStore()
    }

    // endregion ENTRIES


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      statistics,

      loadStore,
      saveStore,
      resetStore,
      loadFromApi,

      getDailySummary,
      getWeeklySummary,

      trackVideo,
      increaseCount,
      decreaseCount,

      addTextEntry,
      deleteEntry
    }

    // endregion PUBLIC API
  }
)
