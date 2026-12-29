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

import {
  getDateKeyRange,
  getLocalDateKey,
  getWeekEnd,
  getWeekStart
} from '@/utils/dateUtils'
import {getVideoKey} from '@/utils/videoIdentity'
import {getStatistics} from '@/services/api/statisticsApi'
import {
  adjustEntryRewards,
  adjustSkillMinutesRewards,
  revertEntryRewards
} from '@/services/skilltree/skillTrackingRewards'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

// Tracking-Perioden der Template-Checkboxen.
export const TRACKING_PERIODS = ['session', 'daily', 'weekly']

/**
 * Normalisiert eine Template-Periode; unbekannte/fehlende Werte
 * fallen auf `session` (Default für Bestands-Templates).
 */
export function normalizeTrackingPeriod(period) {
  return TRACKING_PERIODS.includes(period)
    ? period
    : 'session'
}

// Trainingsart eines Video-Statistik-Eintrags. Fehlende Werte sind
// Bestandsdaten und werden wie ein normales Video behandelt.
export const VIDEO_TRAINING_TYPES = ['follow', 'reps', 'tutorial', 'knowledge']

export function normalizeVideoTrainingType(type) {
  return VIDEO_TRAINING_TYPES.includes(type)
    ? type
    : 'follow'
}

// Workout und Wissen messen die Videolänge; Reps messen s/Rep.
export function usesVideoDuration(type) {
  const normalized = normalizeVideoTrainingType(type)

  return normalized === 'follow' || normalized === 'knowledge'
}

// Rep-Länge (Sekunden pro Rep) für Sets/Reps. Semantik wie beim
// Skill-Tracking: `duration` = s/Rep, `count` = Reps.
export const REP_DURATION_DEFAULT = 5
export const REP_DURATION_MAX = 60

export function normalizeRepDuration(value) {
  const number = Math.trunc(Number(value) || 0)

  if (number < 1) {
    return REP_DURATION_DEFAULT
  }

  return Math.min(number, REP_DURATION_MAX)
}

export const useStoreWorkoutStatistics = defineStore(
  'storeWorkoutStatistics',
  () => {

    // region STATE

    const statistics = ref({})

    // endregion STATE


    // region FUNCTIONS

    /**
     * Altbestand: Das Satz-Tracking schrieb Reps direkt als `count` und
     * übernahm die Video-Länge als `duration`. Solche Einträge werden
     * als `reps` markiert und ihre Video-Länge entfernt, damit sie die
     * Dauer-Charts nicht mehr verfälschen.
     */
    function migrateLegacyRepsEntries(data) {
      Object.values(data ?? {}).forEach(entries => {
        if (!Array.isArray(entries)) {
          return
        }

        entries.forEach(entry => {
          if (entry?.type !== 'video' || entry.trainingType) {
            return
          }

          const checks = Array.isArray(entry.checks) ? entry.checks : []
          const hasSetMarkers = checks.some(
            check => Number.isInteger(check.setIndex)
          )

          if (hasSetMarkers) {
            entry.trainingType = 'reps'
            entry.duration = null
          }
        })
      })

      return data
    }

    async function loadStore() {
      const saved = await storageService.load(
        STORAGE_KEYS.workoutStatistics
      )

      if (!saved) {
        return
      }

      statistics.value = migrateLegacyRepsEntries(saved)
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

        // Einheitliche Semantik: `duration` ist die Zeit pro Einheit –
        // Videolänge bei `follow`, Sekunden pro Rep bei Sets/Reps/Skill.
        // Challenge-Dauer-Einträge tragen ihre Sekunden separat.
        const challengeSeconds = entry?.source === 'challenge' &&
          entry?.challengeMode === 'duration'
          ? Math.max(0, Number(entry.challengeSeconds) || 0)
          : 0
        const totalDuration = duration * count + challengeSeconds

        categories[category] =
          (categories[category] ?? 0) + totalDuration

        summaryEntries.push({
          id: entry.id,
          name: entry.name,
          category,
          trainingType: normalizeVideoTrainingType(entry.trainingType),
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


    function trackVideo(
      video,
      {
        category = null,
        trainingType = null,
        skillRef = null,
        duration = null,
        mastery = 0,
        xp = 0,
        // Wissen hat keine Workout-Kategorie: Video-Fallback nicht übernehmen.
        clearCategory = false
      } = {}
    ) {
      const date = getLocalDateKey()
      const effectiveTrainingType = normalizeVideoTrainingType(
        trainingType ?? video?.trainingType
      )
      const target = {
        ...video,
        trainingType: effectiveTrainingType
      }
      const entry = ensureVideoEntry(target, date)

      entry.count = (Number(entry.count) || 0) + 1

      applyVideoMeta(entry, target, category)

      if (clearCategory) {
        entry.category = null
      }

      if (Number.isFinite(Number(duration)) && Number(duration) > 0) {
        entry.duration = Math.round(Number(duration))
      }

      if (skillRef?.treeId && skillRef?.nodeId) {
        entry.skillRef = {
          treeId: skillRef.treeId,
          nodeId: skillRef.nodeId
        }
      }

      entry.mastery =
        Math.max(0, Number(entry.mastery) || 0) +
        Math.max(0, Math.floor(Number(mastery) || 0))
      entry.xp =
        Math.max(0, Number(entry.xp) || 0) +
        Math.max(0, Math.floor(Number(xp) || 0))

      // Einheit für spätere Zähler-Änderungen merken (aktueller Track).
      entry.masteryUnit = Math.max(0, Math.floor(Number(mastery) || 0))
      entry.xpUnit = Math.max(0, Math.floor(Number(xp) || 0))

      touch(entry)
      saveStore()

      return entry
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

        // Bisher reiner Minuten-Eintrag (`duration: 0`): Rep-Länge aus dem
        // Formular übernehmen, sonst bliebe die Zeitrechnung bei 0.
        if (!(Number(existingEntry.duration) >= 1)) {
          existingEntry.duration = Math.max(
            1,
            Math.floor(Number(secondsPerRep) || 0)
          )
        }

        // Reps buchen XP + Mastery (1:1, abhängig vom Skill-Status).
        adjustEntryRewards(existingEntry, normalizedReps)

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
        },
        mastery: 0,
        xp: 0
      }

      // Reps buchen XP + Mastery (1:1, abhängig vom Skill-Status).
      adjustEntryRewards(newEntry, normalizedReps)

      touch(newEntry)

      statistics.value[date].push(newEntry)

      saveStore()

      return newEntry
    }

    /**
     * Trackt Minuten auf einen Skill (Selbsteinschätzung).
     *
     * `axis: 'knowledge'` → Wissen, Standard 4 XP je Minute (ab `available`)
     * `axis: 'workout'`   → Workout, Standard 4 Mastery je Minute (ab `active`)
     *
     * Minuten liegen im selben Tages-Sammel-Eintrag wie Reps, damit die
     * Statistik eine Zeile bleibt. Gespeichert werden die tatsächlich
     * gebuchten Summen (`mastery` / `xp`).
     *
     * @param {Object} payload
     * @param {string} payload.name Anzeigename
     * @param {string} payload.category Kategorie
     * @param {number} payload.minutes Minuten (>= 1)
     * @param {'knowledge'|'workout'} [payload.axis] Achse
     * @param {{treeId: string, nodeId: string}} payload.skillRef Herkunft
     * @returns {Object|null} Der betroffene Statistik-Eintrag
     */
    function trackSkillMinutes(payload) {
      const {
        name,
        category,
        minutes,
        axis = 'knowledge',
        skillRef
      } = payload

      if (!skillRef?.nodeId) {
        return null
      }

      const normalizedMinutes = Math.max(
        1,
        Math.floor(Number(minutes) || 0)
      )
      const isWorkout = axis === 'workout'
      const field = isWorkout ? 'workoutMinutes' : 'minutes'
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
        existingEntry[field] =
          Math.max(0, Math.floor(Number(existingEntry[field]) || 0)) +
          normalizedMinutes

        adjustSkillMinutesRewards(existingEntry, normalizedMinutes, axis)

        existingEntry.name = name || existingEntry.name

        if (!existingEntry.category && category) {
          existingEntry.category = category
        }

        touch(existingEntry)
        saveStore()

        return existingEntry
      }

      const newEntry = {
        id: crypto.randomUUID(),
        type: 'skill',
        name,
        category: category ?? null,
        duration: 0,
        count: 0,
        ...(isWorkout
          ? {workoutMinutes: normalizedMinutes}
          : {minutes: normalizedMinutes}),
        skillRef: {
          treeId: skillRef.treeId,
          nodeId: skillRef.nodeId
        },
        mastery: 0,
        xp: 0
      }

      adjustSkillMinutesRewards(newEntry, normalizedMinutes, axis)

      touch(newEntry)

      statistics.value[date].push(newEntry)

      saveStore()

      return newEntry
    }

    /**
     * Rundet Dauer-Sekunden auf angezeigte Minuten (2 Dezimalstellen).
     *
     * @param {number} seconds Dauer in Sekunden
     * @returns {number} Minuten
     */
    function challengeMinutes(seconds) {
      const minutes = Math.max(0, Number(seconds) || 0) / 60

      return Math.round(minutes * 100) / 100
    }

    /**
     * Sucht den Challenge-Statistik-Eintrag, der einen Marker trägt.
     *
     * @param {string} entryId Challenge-Eintrags-ID (Server-ID)
     * @returns {Object|null} Fundstelle
     */
    function findChallengeEntryMarker(entryId) {
      if (!entryId) {
        return null
      }

      for (const [date, entries] of Object.entries(statistics.value)) {
        if (!Array.isArray(entries)) {
          continue
        }

        const index = entries.findIndex(entry => {
          return entry?.source === 'challenge' &&
            Array.isArray(entry.challengeMarkers) &&
            entry.challengeMarkers.some(marker => marker.entryId === entryId)
        })

        if (index === -1) {
          continue
        }

        const entry = entries[index]
        const markerIndex = entry.challengeMarkers.findIndex(
          marker => marker.entryId === entryId
        )

        return {
          date,
          entries,
          index,
          entry,
          markerIndex,
          marker: entry.challengeMarkers[markerIndex]
        }
      }

      return null
    }

    /**
     * Ist ein Challenge-Eintrag bereits in der Statistik gebucht?
     *
     * @param {string} entryId Challenge-Eintrags-ID
     * @returns {boolean} true = bereits gebucht
     */
    function hasChallengeEntryMarker(entryId) {
      return Boolean(findChallengeEntryMarker(entryId))
    }

    /**
     * Bucht einen Challenge-Eintrag in die Workout-Statistik. Die Rewards
     * werden vorher im Service berechnet und als Snapshot übergeben; jeder
     * Challenge-Eintrag hinterlässt einen Marker für exaktes Rückbuchen.
     *
     * @param {Object} payload Buchungsdaten
     * @returns {{entry: Object|null, applied: boolean}} Ergebnis
     */
    function trackChallengeEntry(payload) {
      const {
        challengeId,
        challengeEntryId,
        name,
        category,
        mode = 'reps',
        reps = 0,
        seconds = 0,
        secondsPerRep = 5,
        axis = 'workout',
        skillRef = null,
        mastery = 0,
        xp = 0,
        rewardPerUnit = null
      } = payload

      if (!challengeId || !challengeEntryId) {
        return {entry: null, applied: false}
      }

      const existingMarker = findChallengeEntryMarker(challengeEntryId)

      if (existingMarker) {
        return {entry: existingMarker.entry, applied: false}
      }

      const date = getLocalDateKey()
      const isDuration = mode === 'duration'
      const normalizedMastery = Math.max(0, Math.floor(Number(mastery) || 0))
      const normalizedXp = Math.max(0, Math.floor(Number(xp) || 0))
      const marker = isDuration
        ? {
          entryId: challengeEntryId,
          mode,
          seconds: Math.max(0, Number(seconds) || 0),
          axis: axis === 'knowledge' ? 'knowledge' : 'workout',
          mastery: normalizedMastery,
          xp: normalizedXp
        }
        : {
          entryId: challengeEntryId,
          mode,
          reps: Math.max(1, Math.floor(Number(reps) || 0)),
          mastery: normalizedMastery,
          xp: normalizedXp
        }

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(entry => {
        return entry?.source === 'challenge' &&
          entry.type === 'skill' &&
          entry.challengeId === challengeId
      })

      if (existingEntry) {
        if (isDuration) {
          existingEntry.challengeSeconds =
            Math.max(0, Number(existingEntry.challengeSeconds) || 0) +
            marker.seconds
          const field = marker.axis === 'workout'
            ? 'workoutMinutes'
            : 'minutes'
          existingEntry[field] = challengeMinutes(existingEntry.challengeSeconds)
          existingEntry.challengeAxis = marker.axis
        } else {
          existingEntry.count =
            Math.max(0, Number(existingEntry.count) || 0) + marker.reps
        }

        existingEntry.mastery =
          Math.max(0, Number(existingEntry.mastery) || 0) + normalizedMastery
        existingEntry.xp =
          Math.max(0, Number(existingEntry.xp) || 0) + normalizedXp
        existingEntry.challengeMarkers.push(marker)

        if (name && !existingEntry.name) {
          existingEntry.name = name
        }

        touch(existingEntry)
        saveStore()

        return {entry: existingEntry, applied: true}
      }

      const entry = {
        id: crypto.randomUUID(),
        type: 'skill',
        source: 'challenge',
        challengeId,
        challengeMode: isDuration ? 'duration' : 'reps',
        name: name || '',
        category: category ?? null,
        duration: isDuration
          ? 0
          : Math.max(1, Math.min(60, Math.floor(Number(secondsPerRep) || 5))),
        count: isDuration ? 0 : marker.reps,
        ...(isDuration
          ? {
            challengeSeconds: marker.seconds,
            challengeAxis: marker.axis,
            [marker.axis === 'workout' ? 'workoutMinutes' : 'minutes']:
              challengeMinutes(marker.seconds)
          }
          : {}),
        skillRef: skillRef?.treeId && skillRef?.nodeId
          ? {treeId: skillRef.treeId, nodeId: skillRef.nodeId}
          : null,
        rewardPerUnit: rewardPerUnit !== null &&
          rewardPerUnit !== undefined &&
          rewardPerUnit !== '' &&
          Number.isFinite(Number(rewardPerUnit))
          ? Number(rewardPerUnit)
          : null,
        mastery: normalizedMastery,
        xp: normalizedXp,
        challengeMarkers: [marker]
      }

      touch(entry)
      statistics.value[date].push(entry)
      saveStore()

      return {entry, applied: true}
    }

    /**
     * Nimmt einen Challenge-Eintrag aus der Statistik zurück (Marker
     * entfernen, Mengen/Rewards-Summen kürzen, leeren Eintrag löschen).
     * Die Skill-Rewards selbst bucht der aufrufende Service zurück.
     *
     * @param {string} entryId Challenge-Eintrags-ID
     * @returns {{date: string, entry: Object, marker: Object, removed: boolean}|null} Rückbuchung
     */
    function removeChallengeEntryTracking(entryId) {
      const found = findChallengeEntryMarker(entryId)

      if (!found) {
        return null
      }

      const {date, entries, index, entry, markerIndex, marker} = found

      entry.challengeMarkers.splice(markerIndex, 1)

      if (entry.challengeMode === 'duration') {
        entry.challengeSeconds = Math.max(
          0,
          (Number(entry.challengeSeconds) || 0) - (Number(marker.seconds) || 0)
        )
        const field = marker.axis === 'workout'
          ? 'workoutMinutes'
          : 'minutes'
        entry[field] = challengeMinutes(entry.challengeSeconds)
      } else {
        entry.count = Math.max(
          0,
          (Number(entry.count) || 0) - (Number(marker.reps) || 0)
        )
      }

      entry.mastery = Math.max(
        0,
        (Number(entry.mastery) || 0) - (Number(marker.mastery) || 0)
      )
      entry.xp = Math.max(
        0,
        (Number(entry.xp) || 0) - (Number(marker.xp) || 0)
      )

      const empty = entry.challengeMarkers.length === 0 ||
        (entry.challengeMode === 'duration'
          ? entry.challengeSeconds <= 0
          : entry.count <= 0)

      if (empty) {
        entries.splice(index, 1)

        if (entries.length === 0) {
          delete statistics.value[date]
        }
      } else {
        touch(entry)
      }

      saveStore()

      return {date, entry, marker, removed: empty}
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

      adjustEntryRewards(entry, nextCount - entry.count)

      entry.count = nextCount

      touch(entry)

      saveStore()
    }

    /**
     * Setzt geloggte Minuten eines Skill-Eintrags absolut.
     *
     * `axis: 'knowledge'` bucht XP, `'workout'` bucht Mastery.
     * Wird von den Minuten-Chips in der Statistik genutzt.
     *
     * @param {string} date Tages-Key
     * @param {string} entryId Eintrags-ID
     * @param {number} minutes Neuer Wert (>= 1)
     * @param {'knowledge'|'workout'} [axis] Achse
     */
    function setEntryMinutes(date, entryId, minutes, axis = 'knowledge') {
      const entry =
        statistics.value[date]?.find(
          entry => entry.id === entryId
        )

      if (!entry) {
        return
      }

      const field = axis === 'workout' ? 'workoutMinutes' : 'minutes'
      const current = Math.max(0, Math.floor(Number(entry[field]) || 0))
      const nextMinutes = Math.max(1, Math.floor(Number(minutes) || 0))

      if (nextMinutes === current) {
        return
      }

      adjustSkillMinutesRewards(entry, nextMinutes - current, axis)

      entry[field] = nextMinutes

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

      adjustEntryRewards(entry, 1)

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

      adjustEntryRewards(entry, -1)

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


    // region VIDEO CHECKS (Checkbox-Tracking)

    /**
     * Ein Video-Eintrag gilt als derselbe, wenn der stabile videoKey
     * passt. Für Altdaten (vor videoKey) zählt zusätzlich die videoId.
     */
    function videoMatchesEntry(entry, video, key) {
      if (!entry || entry.type !== 'video') {
        return false
      }

      if (key && entry.videoKey === key) {
        return true
      }

      return Boolean(video?.id && entry.videoId === video.id)
    }

    function findVideoEntry(video, date, key = getVideoKey(video)) {
      return (statistics.value[date] ?? []).find(
        entry => videoMatchesEntry(entry, video, key)
      ) ?? null
    }

    /**
     * Holt den Tages-Eintrag eines Videos oder legt ihn an.
     * `checks` hält die Check-Marker (id/at/sessionId/reps/sets).
     * `duration` = Zeit pro Einheit: Videolänge bei `follow`,
     * Sekunden pro Rep bei Sets/Reps.
     */
    function ensureVideoEntry(video, date, key = getVideoKey(video)) {
      const existing = findVideoEntry(video, date, key)

      if (existing) {
        if (key && !existing.videoKey) {
          existing.videoKey = key
        }

        if (!Array.isArray(existing.checks)) {
          existing.checks = []
        }

        return existing
      }

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const trainingType = normalizeVideoTrainingType(video?.trainingType)

      const entry = {
        id: crypto.randomUUID(),
        type: 'video',
        videoId: video?.id ?? null,
        videoKey: key || null,
        name: video?.name,
        category: video?.category ?? null,
        trainingType,
        duration: usesVideoDuration(trainingType)
          ? (video?.duration ?? null)
          : normalizeRepDuration(video?.repDuration),
        count: 0,
        checks: []
      }

      statistics.value[date].push(entry)

      return entry
    }

    function applyVideoMeta(entry, video, categoryOverride = null) {
      if (!entry || !video) {
        return
      }

      entry.name = video.name ?? entry.name
      entry.category = categoryOverride ?? video.category ?? entry.category ?? null

      const previousType = normalizeVideoTrainingType(entry.trainingType)

      if (video.trainingType) {
        entry.trainingType = normalizeVideoTrainingType(video.trainingType)
      }

      // `duration` = Zeit pro Einheit: Videolänge bei Workout/Wissen,
      // Sekunden pro Rep bei Sets/Reps.
      if (usesVideoDuration(entry.trainingType)) {
        entry.duration = video.duration ?? entry.duration ?? null
      } else {
        // Beim Typwechsel nicht die alte Videolänge als s/Rep übernehmen.
        const fallback = previousType === normalizeVideoTrainingType(entry.trainingType)
          ? entry.duration
          : null

        entry.duration = normalizeRepDuration(
          video.repDuration ?? fallback
        )
      }
    }

    /**
     * Datums-Keys der aktuellen Periode. Sessions enden spätestens um
     * Mitternacht, daher immer nur „heute".
     */
    function periodDateKeys(period) {
      if (normalizeTrackingPeriod(period) === 'weekly') {
        return getDateKeyRange(getWeekStart(), getWeekEnd())
      }

      return [getLocalDateKey()]
    }

    /**
     * Ist das Video in der Periode als erledigt markiert?
     * - session: Check-Marker mit current sessionId
     * - daily:   Marker im heutigen Eintrag
     * - weekly:  Marker in der aktuellen Woche (Mo–So)
     */
    function isVideoChecked(video, {period = 'session', sessionId = null} = {}) {
      const normalizedPeriod = normalizeTrackingPeriod(period)
      const key = getVideoKey(video)

      for (const date of periodDateKeys(normalizedPeriod)) {
        const entry = findVideoEntry(video, date, key)
        // Satz-Marker (reps) sind kein Video-Check.
        const checks = (Array.isArray(entry?.checks) ? entry.checks : [])
          .filter(check => !Number.isInteger(check.setIndex))

        if (normalizedPeriod === 'session') {
          if (sessionId && checks.some(check => check.sessionId === sessionId)) {
            return true
          }

          continue
        }

        if (checks.length > 0) {
          return true
        }
      }

      return false
    }

    /**
     * Set aller videoKeys, die in der Periode erledigt sind (für die
     * Listen-Darstellung und Bulk-Check).
     */
    function getCheckedVideoKeys({period = 'session', sessionId = null} = {}) {
      const normalizedPeriod = normalizeTrackingPeriod(period)
      const keys = new Set()

      for (const date of periodDateKeys(normalizedPeriod)) {
        for (const entry of statistics.value[date] ?? []) {
          if (!entry?.videoKey) {
            continue
          }

          const checks = (Array.isArray(entry.checks) ? entry.checks : [])
            .filter(check => !Number.isInteger(check.setIndex))
          const done = normalizedPeriod === 'session'
            ? Boolean(sessionId) && checks.some(check => check.sessionId === sessionId)
            : checks.length > 0

          if (done) {
            keys.add(entry.videoKey)
          }
        }
      }

      return keys
    }

    /** Heute getrackte Reps eines Videos (unabhängig vom Check). */
    function getTrackedReps(video, date = getLocalDateKey()) {
      const entry = findVideoEntry(video, date)

      return Math.max(0, Number(entry?.count) || 0)
    }

    /**
     * Zeitpunkt des letzten gültigen Video-Check-Markers der Periode
     * (0, wenn keiner existiert). Für Resyncs, damit bearbeitete Commits
     * ihr ursprüngliches Zeitfenster behalten und keine neuen Buffs
     * auslösen.
     */
    function getLatestCheckAt(video, {period = 'session', sessionId = null} = {}) {
      if (!video) {
        return 0
      }

      const normalizedPeriod = normalizeTrackingPeriod(period)
      const key = getVideoKey(video)
      let latest = 0

      for (const date of periodDateKeys(normalizedPeriod)) {
        const entry = findVideoEntry(video, date, key)
        const checks = Array.isArray(entry?.checks) ? entry.checks : []

        for (const check of checks) {
          if (Number.isInteger(check?.setIndex)) {
            continue
          }

          if (
            normalizedPeriod === 'session' &&
            (!sessionId || check.sessionId !== sessionId)
          ) {
            continue
          }

          const at = Number(check?.at) || 0

          if (at > latest) {
            latest = at
          }
        }
      }

      return latest
    }

    /**
     * Check: erledigt die Zeile für die Periode. Bucht die übergebenen
     * Reps (bei `reps` die angehakten Sätze, bei `tutorial` die lokal
     * geloggten Reps, bei `follow` die Durchläufe) und legt einen
     * Marker für exaktes Uncheck an.
     * Idempotent: ist die Periode schon erledigt, passiert nichts.
     */
    function trackCheckedVideo(
      video,
      {
        reps = 1,
        sets = null,
        mastery = 0,
        xp = 0,
        characterXpBonus = 0,
        skillRef = null,
        sessionId = null,
        period = 'session',
        at = null,
        append = false
      } = {}
    ) {
      if (!append && isVideoChecked(video, {period, sessionId})) {
        return null
      }

      const date = getLocalDateKey()
      const entry = ensureVideoEntry(video, date)
      const normalizedReps = Math.max(0, Math.floor(Number(reps) || 0))
      const normalizedMastery = Math.max(0, Math.floor(Number(mastery) || 0))
      const normalizedXp = Math.max(0, Math.floor(Number(xp) || 0))
      const normalizedCharacterXpBonus = Math.max(
        0,
        Math.floor(Number(characterXpBonus) || 0)
      )
      const markerAt = Number(at)

      const marker = {
        id: crypto.randomUUID(),
        at: Number.isFinite(markerAt) && markerAt > 0 ? markerAt : Date.now(),
        sessionId: sessionId ?? null,
        reps: normalizedReps
      }

      // Feuer-Bonus auf die abgeleitete Charakter-XP (Workout-Ertrag);
      // Uncheck entfernt den Marker und damit auch den Bonus.
      if (normalizedCharacterXpBonus > 0) {
        marker.characterXpBonus = normalizedCharacterXpBonus
      }

      // Nur `reps`-Format: welche Sätze in den Commit eingeflossen sind.
      if (Array.isArray(sets) && sets.length > 0) {
        marker.sets = sets.map(index => Math.max(0, Math.trunc(index) || 0))
      }

      // Skill-Verknüpfung: tatsächlich gebuchte Mastery/XP für exaktes
      // Uncheck (Snapshot, inkl. Clamping am jeweiligen Maximum).
      if (
        (normalizedMastery > 0 || normalizedXp > 0) &&
        skillRef?.treeId &&
        skillRef?.nodeId
      ) {
        if (normalizedMastery > 0) {
          marker.mastery = normalizedMastery
        }

        if (normalizedXp > 0) {
          marker.xp = normalizedXp
        }

        marker.skillRef = {
          treeId: skillRef.treeId,
          nodeId: skillRef.nodeId
        }
      }

      entry.checks.push(marker)

      entry.count = (Number(entry.count) || 0) + normalizedReps

      applyVideoMeta(entry, video)
      touch(entry)
      saveStore()

      return entry.checks.at(-1)
    }

    /**
     * Uncheck: entfernt die Check-Marker der aktuellen Periode und
     * zieht genau deren Reps ab (Snapshot). Count 0 ⇒ Eintrag löschen
     * (dadurch gehen auch verbliebene Marker weg → Auto-Uncheck).
     */
    function untrackCheckedVideo(
      video,
      {period = 'session', sessionId = null} = {}
    ) {
      const normalizedPeriod = normalizeTrackingPeriod(period)
      const key = getVideoKey(video)
      let removed = 0
      let repsRemoved = 0

      // Gebuchte Mastery/XP je Skill, damit der Aufrufer sie exakt
      // zurückschreiben kann (auch bei mehreren Tagen/Perioden).
      const rewardsByRef = new Map()

      for (const date of periodDateKeys(normalizedPeriod)) {
        const entry = findVideoEntry(video, date, key)

        if (!entry) {
          continue
        }

        const checks = Array.isArray(entry.checks) ? entry.checks : []
        const keep = []
        const remove = []

        for (const check of checks) {
          const matches = normalizedPeriod === 'session'
            ? Boolean(sessionId) && check.sessionId === sessionId
            : true

          if (matches) {
            remove.push(check)
          } else {
            keep.push(check)
          }
        }

        if (remove.length === 0) {
          continue
        }

        for (const check of remove) {
          const mastery = Number(check.mastery) || 0
          const xp = Number(check.xp) || 0

          if (
            (mastery > 0 || xp > 0) &&
            check.skillRef?.treeId &&
            check.skillRef?.nodeId
          ) {
            const refKey = `${check.skillRef.treeId}:${check.skillRef.nodeId}`
            const existing = rewardsByRef.get(refKey) ?? {
              skillRef: {
                treeId: check.skillRef.treeId,
                nodeId: check.skillRef.nodeId
              },
              mastery: 0,
              xp: 0
            }

            existing.mastery += mastery
            existing.xp += xp
            rewardsByRef.set(refKey, existing)
          }
        }

        const repsToRemove = remove.reduce(
          (sum, check) => sum + (Number(check.reps) || 0),
          0
        )

        entry.checks = keep
        entry.count = Math.max(
          0,
          (Number(entry.count) || 0) - repsToRemove
        )

        removed += remove.length
        repsRemoved += repsToRemove

        if (entry.count <= 0) {
          deleteEntry(date, entry.id)
        } else {
          touch(entry)
        }
      }

      if (removed > 0) {
        saveStore()
      }

      return {
        removed,
        reps: repsRemoved,
        mastery: [...rewardsByRef.values()]
          .filter(entry => entry.mastery > 0)
          .map(entry => ({
            skillRef: entry.skillRef,
            amount: entry.mastery
          })),
        xp: [...rewardsByRef.values()]
          .filter(entry => entry.xp > 0)
          .map(entry => ({
            skillRef: entry.skillRef,
            amount: entry.xp
          }))
      }
    }

    /**
     * Legacy: direktes Satz-Tracking schrieb Reps sofort in die
     * Statistik. Der Builder nutzt stattdessen den lokalen Fortschritt
     * und committet erst über `trackCheckedVideo()`.
     */
    function toggleVideoSet(
      video,
      {setIndex = 0, reps = 1, sessionId = null} = {}
    ) {
      const normalizedIndex = Math.max(0, Math.trunc(Number(setIndex) || 0))
      const normalizedReps = Math.max(1, Math.floor(Number(reps) || 1))
      const date = getLocalDateKey()
      const key = getVideoKey(video)
      const existing = findVideoEntry(video, date, key)
      const checks = Array.isArray(existing?.checks) ? existing.checks : []
      const existingCheck = checks.find(
        check => check.sessionId === sessionId
          && check.setIndex === normalizedIndex
      )

      if (existingCheck) {
        const removedReps = Number(existingCheck.reps) || 0

        existing.checks = checks.filter(check => check !== existingCheck)
        existing.count = Math.max(
          0,
          (Number(existing.count) || 0) - removedReps
        )

        if (existing.count <= 0) {
          deleteEntry(date, existing.id)
        } else {
          touch(existing)
          saveStore()
        }

        return {checked: false, reps: removedReps}
      }

      const entry = ensureVideoEntry(video, date, key)

      entry.checks.push({
        id: crypto.randomUUID(),
        at: Date.now(),
        sessionId: sessionId ?? null,
        reps: normalizedReps,
        setIndex: normalizedIndex
      })

      entry.count = (Number(entry.count) || 0) + normalizedReps

      applyVideoMeta(entry, video)
      touch(entry)
      saveStore()

      return {checked: true, reps: normalizedReps}
    }

    /**
     * Entfernt genau einen einzelnen Check-Marker (z. B. Undo eines
     * Zusatz-Tracks an bereits erledigtem Video) und nimmt seine Reps
     * vom Eintrag zurück. Gibt die gebuchten Skill-Rewards wie
     * `untrackCheckedVideo` zurück.
     */
    function untrackVideoMarker(video, markerId) {
      const empty = {removed: 0, reps: 0, mastery: [], xp: []}

      if (!video || !markerId) {
        return empty
      }

      const date = getLocalDateKey()
      const entry = findVideoEntry(video, date)
      const checks = Array.isArray(entry?.checks) ? entry.checks : []
      const marker = checks.find(check =>
        check?.id === markerId && !Number.isInteger(check.setIndex)
      )

      if (!entry || !marker) {
        return empty
      }

      const reps = Number(marker.reps) || 0
      const mastery = Number(marker.mastery) || 0
      const xp = Number(marker.xp) || 0
      const skillRef = marker.skillRef

      entry.checks = checks.filter(check => check !== marker)
      entry.count = Math.max(0, (Number(entry.count) || 0) - reps)

      if (entry.count <= 0) {
        deleteEntry(date, entry.id)
      } else {
        touch(entry)
        saveStore()
      }

      return {
        removed: 1,
        reps,
        mastery: mastery > 0 && skillRef?.nodeId
          ? [{skillRef, amount: mastery}]
          : [],
        xp: xp > 0 && skillRef?.nodeId
          ? [{skillRef, amount: xp}]
          : []
      }
    }

    /**
     * Legacy: liest Satz-Marker alter Reps-Einträge. Neue Commits
     * speichern die Sätze im Check-Marker (`sets`).
     */
    function getCheckedSetIndexes(video, {sessionId = null} = {}) {
      const entry = findVideoEntry(video, getLocalDateKey())
      const checks = Array.isArray(entry?.checks) ? entry.checks : []

      return checks
        .filter(check =>
          check.sessionId === sessionId
          && Number.isInteger(check.setIndex)
        )
        .map(check => check.setIndex)
    }

    /**
     * Log reps: unabhängige Anpassung des Tages-Counts.
     * Min 0; bei 0 wird der Eintrag (inkl. Marker) entfernt.
     */
    function adjustTrackedReps(video, delta, date = getLocalDateKey()) {
      const amount = Math.trunc(Number(delta) || 0)

      if (amount === 0) {
        return getTrackedReps(video, date)
      }

      const key = getVideoKey(video)
      let entry = findVideoEntry(video, date, key)

      if (!entry) {
        if (amount < 0) {
          return 0
        }

        entry = ensureVideoEntry(video, date, key)
      }

      const nextCount = Math.max(
        0,
        (Number(entry.count) || 0) + amount
      )

      if (nextCount === 0) {
        deleteEntry(date, entry.id)
        return 0
      }

      entry.count = nextCount

      applyVideoMeta(entry, video)
      touch(entry)
      saveStore()

      return nextCount
    }

    // endregion VIDEO CHECKS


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
        return null
      }

      const entry = statistics.value[date].find(
        item => item.id === entryId
      )

      if (!entry) {
        return null
      }

      // Hängende XP/Mastery zuerst zurückbuchen (Skill- und Video-Einträge).
      revertEntryRewards(entry)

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

      return entry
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
      trackSkillMinutes,
      hasChallengeEntryMarker,
      trackChallengeEntry,
      removeChallengeEntryTracking,
      setEntryCount,
      setEntryMinutes,
      increaseCount,
      decreaseCount,
      touchEntry,
      moveEntry,

      isVideoChecked,
      getCheckedVideoKeys,
      getTrackedReps,
      getLatestCheckAt,
      trackCheckedVideo,
      untrackCheckedVideo,
      untrackVideoMarker,
      toggleVideoSet,
      getCheckedSetIndexes,
      adjustTrackedReps,

      addTextEntry,
      deleteEntry
    }

    // endregion PUBLIC API
  }
)
