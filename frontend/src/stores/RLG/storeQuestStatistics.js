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

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useStoreQuestStatistics = defineStore(
  'storeQuestStatistics',
  () => {

    // region STATE

    const statistics = ref({})

    // endregion STATE


    // region FUNCTIONS

    // Lädt die gespeicherten Quest-Statistiken aus dem LocalStorage.
    async function loadStore() {
      const saved = await storageService.load(
        STORAGE_KEYS.questStatistics
      )

      if (!saved) {
        return
      }

      statistics.value = saved
    }

    // Speichert die aktuellen Quest-Statistiken im LocalStorage.
    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.questStatistics,
        statistics.value
      )
    }

    function resetStore() {
      statistics.value = {}
      saveStore()
    }

    // endregion FUNCTIONS


    // region CHANGE TRACKING

    /**
     * Stempelt einen Statistik-Eintrag mit Änderungs-Metadaten, damit
     * der Cloud-Sync Änderungen pro Eintrag erkennen kann. Bestands-
     * einträge ohne Stempel bleiben gültig und werden beim nächsten
     * echten Change mitgestempelt.
     *
     * @param {Object} entry Ein Statistik-Eintrag (wird verändert)
     */
    function touch(entry) {
      entry.updatedAt = Date.now()
      entry.updatedBy = storageService.getDeviceId()
    }

    // endregion CHANGE TRACKING


    // region QUESTS

    // Fügt einen erledigten Quest für den heutigen Tag zur Statistik hinzu.
    // Bei bestehendem Eintrag werden Zähler/Modus nachgezogen; die
    // Schwierigkeit bleibt als XP-Snapshot unverändert.
    function trackQuest(quest) {
      const date = getLocalDateKey()
      const count = Math.max(0, Math.floor(Number(quest.value) || 0))
      const valueXpMode = quest.valueXpMode === 'perCheck' ? 'perCheck' : 'single'

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(
        entry => entry.questId === quest.id
      )

      if (existingEntry) {
        if (
          existingEntry.name !== quest.name ||
          existingEntry.count !== count ||
          existingEntry.valueXpMode !== valueXpMode
        ) {
          existingEntry.name = quest.name
          existingEntry.count = count
          existingEntry.valueXpMode = valueXpMode
          touch(existingEntry)
          saveStore()
        }

        return
      }

      const newEntry = {
        id: crypto.randomUUID(),
        questId: quest.id,
        name: quest.name,
        // Snapshot der Schwierigkeit: spätere Änderungen an der Quest
        // verändern die bereits verdienten XP nicht.
        difficulty: String(quest.difficulty || ''),
        count,
        valueXpMode
      }

      touch(newEntry)

      statistics.value[date].push(newEntry)

      saveStore()
    }

    /**
     * Synchronisiert den Zählerstand einer Quest mit der Statistik.
     * „single“ zählt nur, solange die Checkbox gesetzt ist; „perCheck“
     * bucht nur das Tages-Delta, damit ein fortlaufender Zähler nicht an
     * jedem Folgetag komplett neu als XP zählt.
     */
    function syncQuestValue(quest, previousValue = null) {
      const count = Math.max(0, Math.floor(Number(quest.value) || 0))
      const mode = quest.valueXpMode === 'perCheck' ? 'perCheck' : 'single'

      if (mode === 'single') {
        if (quest.checked !== true) {
          untrackQuest(quest.id)

          return
        }

        trackQuest(quest)

        return
      }

      const previous = Math.max(0, Math.floor(Number(previousValue) || 0))
      const delta = count - previous

      if (delta === 0) {
        return
      }

      const date = getLocalDateKey()

      if (!statistics.value[date]) {
        statistics.value[date] = []
      }

      const existingEntry = statistics.value[date].find(
        entry => entry.questId === quest.id
      )

      if (!existingEntry) {
        if (delta <= 0) {
          return
        }

        const newEntry = {
          id: crypto.randomUUID(),
          questId: quest.id,
          name: quest.name,
          difficulty: String(quest.difficulty || ''),
          count: delta,
          valueXpMode: 'perCheck'
        }

        touch(newEntry)
        statistics.value[date].push(newEntry)
        saveStore()

        return
      }

      const nextCount = Math.max(0, (Math.floor(Number(existingEntry.count) || 0)) + delta)

      if (nextCount === 0) {
        statistics.value[date] = statistics.value[date].filter(
          entry => entry !== existingEntry
        )
        saveStore()

        return
      }

      existingEntry.count = nextCount
      existingEntry.name = quest.name
      existingEntry.valueXpMode = 'perCheck'
      touch(existingEntry)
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

    /**
     * Bucht eine erledigte Daily in die ToDo-Statistik (Quelle `daily`).
     * XP werden als Snapshot gespeichert; Dedupe pro Daily + Datum.
     */
    function trackDaily(daily, date, {xp = 0, difficulty = ''} = {}) {
      const key = String(date || getLocalDateKey())

      if (!statistics.value[key]) {
        statistics.value[key] = []
      }

      const amount = Math.max(0, Math.round(Number(xp) || 0))
      const level = String(difficulty || '')
      const existing = statistics.value[key].find(
        entry => entry.source === 'daily' && entry.dailyId === daily.id
      )

      if (existing) {
        if (
          existing.xp !== amount ||
          existing.difficulty !== level ||
          existing.name !== daily.name
        ) {
          existing.xp = amount
          existing.difficulty = level
          existing.name = daily.name
          touch(existing)
          saveStore()
        }

        return
      }

      const entry = {
        id: crypto.randomUUID(),
        dailyId: daily.id,
        name: daily.name,
        source: 'daily',
        difficulty: level,
        xp: amount
      }

      touch(entry)
      statistics.value[key].push(entry)
      saveStore()
    }

    // Entfernt die Daily-Buchung eines Tages (Uncheck/Ziel verfehlt).
    function untrackDaily(dailyId, date) {
      const key = String(date || getLocalDateKey())
      const entries = statistics.value[key]

      if (!Array.isArray(entries)) {
        return
      }

      const next = entries.filter(
        entry => !(entry.source === 'daily' && entry.dailyId === dailyId)
      )

      if (next.length === entries.length) {
        return
      }

      statistics.value[key] = next
      saveStore()
    }

    // endregion QUESTS


    // region STATISTICS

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
     * Ein leerer Quelltag bleibt als leeres Array stehen. Im
     * Bearbeitungsmodus der Statistik dient er weiter als Drop-Ziel
     * und wird erst beim Verlassen des Modus aufgeräumt.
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
      syncQuestValue,
      trackDaily,
      untrackDaily,
      touchEntry,
      moveEntry,
      deleteEntry
    }
    // endregion PUBLIC API
  }
)
