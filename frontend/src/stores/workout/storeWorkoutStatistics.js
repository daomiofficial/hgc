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

import {getDateKeyRange, getLocalDateKey} from '@/utils/dateUtils'
import {getStatistics} from '@/services/api/statisticsApi'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useStoreWorkoutStatistics = defineStore(
  'storeWorkoutStatistics',
  () => {

    // region STATE

    const statistics = ref({})

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(
        STORAGE_KEYS.workoutStatistics
      )

      if (!saved) {
        return
      }

      statistics.value = saved
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.workoutStatistics,
        statistics.value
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


    // region CHANGE TRACKING (V0.3)

    /**
     * Stempelt einen Statistik-Eintrag mit Änderungs-Metadaten.
     *
     * Regeln:
     * - Jede Mutations-Action (Anlegen, Zähler ±, Bearbeiten) ruft
     *   touch() auf den betroffenen Einträgen auf.
     * - Bewusst KEIN Watcher: Ladevorgänge (loadStore, loadFromApi)
     *   und Seeds sind keine Nutzeränderungen und werden nicht
     *   gestempelt – sonst wäre die History verdreht.
     * - Die Felder sind optional (lazy): Bestandseinträge ohne
     *   updatedAt/updatedBy werden beim nächsten echten Change
     *   normal mitgestempelt. Kein Schema-Sprung nötig.
     *
     * Bekannte Lücken (bewusst, Thema V0.4/V0.5):
     * - Löschen: Der Eintrag existiert danach nicht mehr – es gibt
     *   nichts zu stempeln. Tombstones sind spätere Arbeit.
     * - Sortieren/Verschieben per Drag & Drop (StatisticsPage)
     *   ändert nur Reihenfolge/Datums-Zuordnung und läuft außerhalb
     *   der Actions – wird hier nicht gestempelt.
     *
     * Grundlage für Sync (V0.4) und Merge (V0.5): Dort wird pro
     * Eintrag verglichen "wann zuletzt geändert, von welchem Gerät".
     *
     * @param {Object} entry Ein Statistik-Eintrag (wird verändert)
     */
    function touch(entry) {
      entry.updatedAt = Date.now()
      entry.updatedBy = storageService.getDeviceId()
    }

    // endregion CHANGE TRACKING


    // region SUMMARIES

    // Get summary of daily activities (category, duration).

    function getDailySummary(date) {
      const entries = statistics.value[date] ?? []

      const categories = {}
      const summaryEntries = []

      entries.forEach(entry => {
        // 'skill' = Skill-Training aus dem Skilltree.
        // Beide Typen tragen "Dauer pro Einheit × Anzahl Einheiten":
        // video = Länge pro Anschauen × Anschauen,
        // skill = Sekunden pro Rep × Reps.
        if (entry.type !== 'video' && entry.type !== 'skill') {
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
          id: entry.id,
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


    // Get summary of a date range (category, duration).
    // Liefert lückenlose Tageswerte für Charts (Woche oder Monat).
    function getRangeSummary(startDate, endDate) {
      const days = []
      const categories = {}

      let totalDuration = 0

      getDateKeyRange(startDate, endDate).forEach(dateKey => {
        const dailySummary = getDailySummary(dateKey)

        days.push({
          date: dateKey,
          totalDuration: dailySummary.totalDuration,
          categories: dailySummary.categories
        })

        totalDuration += dailySummary.totalDuration

        Object.entries(dailySummary.categories).forEach(
          ([category, duration]) => {
            categories[category] =
              (categories[category] ?? 0) + duration
          }
        )
      })

      return {
        startDate,
        endDate,
        totalDuration,
        categories,
        days
      }
    }


    // Get summary of weekly activities (category, duration).
    function getWeeklySummary(date) {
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

      const endDate = new Date(startDate)

      endDate.setDate(
        startDate.getDate() + 6
      )

      return getRangeSummary(
        getLocalDateKey(startDate),
        getLocalDateKey(endDate)
      )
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

        touch(existingEntry)
      } else {
        const newEntry = {
          id: crypto.randomUUID(),
          type: 'video',
          videoId: video.id,
          name: video.name,
          category: video.category ?? null,
          duration: video.duration ?? null,
          count: 1
        }

        touch(newEntry)

        statistics.value[date].push(newEntry)
      }

      saveStore()
    }


    /**
     * Trackt Skill-Training (Reps) in der Workout-Statistik.
     *
     * Modell (identisch zur Video-Logik):
     * - duration = Sekunden pro Wiederholung
     * - count    = Anzahl Wiederholungen
     * - Tagessumme = duration * count
     *
     * Pro Skill und Tag existiert genau EIN Eintrag: weitere Logs addieren
     * die Reps. Kategorie und Rep-Länge bleiben dabei die des bestehenden
     * Eintrags (das Menü ist entsprechend vorbelegt), damit die Zeitrechnung
     * eindeutig bleibt.
     *
     * @param {Object} payload
     * @param {string} payload.name Anzeigename
     * @param {string} payload.category Kategorie
     * @param {number} payload.reps Wiederholungen (>= 1)
     * @param {number} payload.secondsPerRep Sekunden pro Wiederholung (>= 1)
     * @param {number} [payload.weight] Gewicht in kg (optional)
     * @param {{treeId: string, nodeId: string}} payload.skillRef Herkunft
     * @returns {Object|null} Der betroffene Statistik-Eintrag
     */
    function trackSkill(payload) {
      const {
        name,
        category,
        reps,
        secondsPerRep,
        weight,
        skillRef
      } = payload

      const normalizedReps = Math.max(
        1,
        Math.floor(Number(reps) || 0)
      )

      const rawWeight = weight === '' || weight == null
        ? null
        : Number(weight)
      const normalizedWeight = rawWeight != null && Number.isFinite(rawWeight)
        ? Math.max(0, rawWeight)
        : null
      const hasWeight = normalizedWeight != null

      if (!skillRef?.nodeId) {
        return null
      }

      const date = getLocalDateKey()

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(
        entry =>
          entry.type === 'skill' &&
          entry.skillRef?.treeId === skillRef.treeId &&
          entry.skillRef?.nodeId === skillRef.nodeId
      )

      if (existingEntry) {
        const previousCount = Number(existingEntry.count) || 0
        const hasExistingWeight =
          existingEntry.weight != null &&
          Number.isFinite(Number(existingEntry.weight))

        // Gewicht als gewichtetes Mittel über die gewichteten Reps führen.
        // Ohne neues Gewicht wird das bisherige Gewicht fortgeschrieben.
        if (hasWeight || hasExistingWeight) {
          const effectiveWeight = hasWeight
            ? normalizedWeight
            : Number(existingEntry.weight)
          const previousWeightedCount = Number(existingEntry.weightedCount)
          const weightedCount =
            Number.isFinite(previousWeightedCount) &&
            previousWeightedCount > 0
              ? previousWeightedCount
              : (hasExistingWeight ? previousCount : 0)
          const previousWeightSum = Number(existingEntry.weightSum)
          const weightSum = Number.isFinite(previousWeightSum)
            ? previousWeightSum
            : (hasExistingWeight ? effectiveWeight * previousCount : 0)
          const nextWeightSum =
            weightSum + effectiveWeight * normalizedReps
          const nextWeightedCount = weightedCount + normalizedReps

          existingEntry.weightSum = nextWeightSum
          existingEntry.weightedCount = nextWeightedCount
          existingEntry.weight = nextWeightSum / nextWeightedCount

          if (hasWeight) {
            const currentMin = Number(existingEntry.weightMin)
            const currentMax = Number(existingEntry.weightMax)
            const baseMin = Number.isFinite(currentMin)
              ? currentMin
              : (hasExistingWeight
                ? Number(existingEntry.weight)
                : normalizedWeight)
            const baseMax = Number.isFinite(currentMax)
              ? currentMax
              : (hasExistingWeight
                ? Number(existingEntry.weight)
                : normalizedWeight)

            existingEntry.weightMin = Math.min(baseMin, normalizedWeight)
            existingEntry.weightMax = Math.max(baseMax, normalizedWeight)
          }
        }

        existingEntry.count = previousCount + normalizedReps

        // Name darf der Nutzer beim Nachloggen anpassen; Kategorie und
        // Rep-Länge bleiben bewusst die des bestehenden Eintrags.
        existingEntry.name = name || existingEntry.name

        touch(existingEntry)
        saveStore()

        return existingEntry
      }

      const normalizedSecondsPerRep = Math.max(
        1,
        Math.floor(Number(secondsPerRep) || 0)
      )

      const newEntry = {
        id: crypto.randomUUID(),
        type: 'skill',
        name,
        category: category ?? null,
        duration: normalizedSecondsPerRep,
        count: normalizedReps,
        ...(hasWeight
          ? {
            weight: normalizedWeight,
            weightSum: normalizedWeight * normalizedReps,
            weightedCount: normalizedReps,
            weightMin: normalizedWeight,
            weightMax: normalizedWeight
          }
          : {}),
        skillRef: {
          treeId: skillRef.treeId,
          nodeId: skillRef.nodeId
        }
      }

      touch(newEntry)

      statistics.value[date].push(newEntry)

      saveStore()

      return newEntry
    }

    /**
     * Setzt die Anzahl (Reps bzw. Durchläufe) eines Eintrags absolut.
     * Wird vom CounterPopup im Skilltree genutzt.
     *
     * @param {string} date Tages-Key
     * @param {string} entryId Eintrags-ID
     * @param {number} count Neuer Wert (wird auf >= 1 begrenzt)
     */
    function setEntryCount(date, entryId, count) {
      const entry =
        statistics.value[date]?.find(
          entry => entry.id === entryId
        )

      if (!entry) {
        return
      }

      const nextCount = Math.max(
        1,
        Math.floor(Number(count) || 0)
      )

      if (nextCount === entry.count) {
        return
      }

      entry.count = nextCount

      touch(entry)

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

      touch(entry)

      saveStore()
    }

    /**
     * Stempelt einen bestehenden Eintrag als geändert. Wird nach einem
     * Drag zwischen zwei Tagen genutzt, weil dabei nur die Array-
     * Zuordnung wechselt und der Eintrag selbst unverändert bleibt.
     */
    function touchEntry(date, entryId) {
      const entry =
        statistics.value[date]?.find(
          entry => entry.id === entryId
        )

      if (!entry) {
        return
      }

      touch(entry)

      saveStore()
    }

    /**
     * Verschiebt einen Eintrag auf einen anderen Tag.
     *
     * `position` bestimmt die Reihenfolge im Zieltages-Array:
     * - 'start' = an den Anfang (neuerer Tag)
     * - 'end'   = ans Ende (älterer Tag)
     *
     * Ein leerer Quelltag bleibt zunächst als leeres Array stehen. Im
     * Bearbeitungsmodus der Statistik dient er weiter als Drop-Ziel und
     * wird erst beim Verlassen des Modus aufgeräumt.
     */
    function moveEntry(
      fromDate,
      entryId,
      toDate,
      position = 'end'
    ) {
      if (fromDate === toDate) {
        return
      }

      const fromEntries = statistics.value[fromDate]

      if (!fromEntries) {
        return
      }

      const index = fromEntries.findIndex(
        entry => entry.id === entryId
      )

      if (index === -1) {
        return
      }

      const [entry] = fromEntries.splice(index, 1)

      if (!statistics.value[toDate]) {
        statistics.value[toDate] = []
      }

      if (position === 'start') {
        statistics.value[toDate].unshift(entry)
      } else {
        statistics.value[toDate].push(entry)
      }

      touch(entry)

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
        // Löschungen tracken wir (noch) nicht pro Eintrag:
        // Tombstones sind V0.4/V0.5-Thema.
        deleteEntry(date, entryId)
        return
      }

      touch(entry)

      saveStore()
    }

    // endregion TRACKING


    // region ENTRIES

    function addTextEntry(text, date = getLocalDateKey()) {
      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const newEntry = {
        id: crypto.randomUUID(),
        type: 'text',
        text,
        count: 1
      }

      touch(newEntry)

      statistics.value[date].push(newEntry)

      saveStore()
    }

    // Löschungen tracken wir (noch) nicht pro Eintrag: Der Eintrag
    // existiert danach nicht mehr – Tombstones sind V0.4/V0.5-Thema.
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
      getRangeSummary,
      getWeeklySummary,

      trackVideo,
      trackSkill,
      setEntryCount,
      increaseCount,
      decreaseCount,
      touchEntry,
      moveEntry,

      addTextEntry,
      deleteEntry
    }

    // endregion PUBLIC API
  }
)
