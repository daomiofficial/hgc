/**
 * -------------------------------------------------------------------------
 * Activities Store
 *
 * Beschreibung:
 * Aktivitäts-Log für freie Aktivitäten (Gehen, Wandern, Laufen …), die
 * weder an ein Video noch an einen Skill gebunden sind.
 *
 * Phase 1 (26.11.2026): nur Datenmodell + Persistenz. Die Chat-Anbindung
 * (`resolveInput`/`runInput`) folgt in Phase 2.
 *
 * Jeder Eintrag trägt Dauer UND Distanz. Wird in Phase 2 nur einer der
 * beiden Werte erfasst, schätzt der Buchungsweg den fehlenden Wert und
 * markiert ihn über `durationSource`/`distanceSource` als `estimated`.
 * Die Statistik kann daraus Badges bauen („gemessen" vs. „geschätzt").
 *
 * Bewusst ein eigener Store (eigener Storage-Key) statt Feldern in
 * Workout-Statistiken:
 * - Workout-Statistiken sind video-/skill-gebunden (videoKey, checks).
 * - Eine Aktivität hat keine Playlist, keinen Skill, keinen Marker.
 * - Der Sync kann den Bereich einzeln mergen (Eintrags-ID + Stempel).
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - Einträge anlegen/ändern/löschen
 * - Tages-Auswertung (Summe Dauer + Distanz)
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {getLocalDateKey} from '@/utils/dateUtils'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const STORE_SCHEMA = 1

// Werte sind stabil – Labels dürfen sich ändern, die Werte nicht.
export const ACTIVITY_KINDS = [
  'walk',
  'hike',
  'run',
  'cycle',
  'jog',
  'sprint',
  'driving',
  'train'
]

// Herkunft eines Werts: real erfasst oder geschätzt (Phase 2).
export const ACTIVITY_SOURCES = ['measured', 'estimated']

// Obergrenzen nur gegen kaputte Eingaben, keine fachliche Wertung.
const MAX_DURATION_SECONDS = 24 * 60 * 60
const MAX_DISTANCE_KM = 1000

/**
 * Normalisiert eine Zahl auf einen gültigen, gerundeten Bereich.
 *
 * @param {*} value Rohwert
 * @param {number} max Obergrenze
 * @param {number} digits Nachkommastellen
 * @returns {number} 0, wenn der Wert unbrauchbar ist
 */
function normalizeNumber(value, max, digits = 0) {
  const number = Number(value)

  if (!Number.isFinite(number) || number <= 0) {
    return 0
  }

  const factor = 10 ** digits

  return Math.min(Math.round(number * factor) / factor, max)
}

/**
 * Herkunft eines Werts. Ohne Wert gibt es keine Herkunft (null).
 *
 * @param {*} source Rohwert (`measured`/`estimated`)
 * @param {number} value normalisierter Wert
 * @returns {'measured'|'estimated'|null}
 */
function normalizeSource(source, value) {
  if (value <= 0) {
    return null
  }

  return source === 'estimated' ? 'estimated' : 'measured'
}

/**
 * Prüft/normalisiert einen gespeicherten Eintrag. Unbrauchbare Einträge
 * liefern null (der Store verwirft sie beim Laden).
 *
 * @param {*} entry Roher Eintrag
 * @returns {Object|null} normalisierter Eintrag
 */
function normalizeEntry(entry) {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  if (!ACTIVITY_KINDS.includes(entry.kind)) {
    return null
  }

  const at = Number(entry.at)

  if (!Number.isFinite(at) || at <= 0) {
    return null
  }

  const durationSeconds = normalizeNumber(
    entry.durationSeconds,
    MAX_DURATION_SECONDS
  )
  const distanceKm = normalizeNumber(entry.distanceKm, MAX_DISTANCE_KM, 2)

  const now = Date.now()

  return {
    id: typeof entry.id === 'string' && entry.id.length > 0
      ? entry.id
      : null,
    kind: entry.kind,
    at,
    // Tages-Schlüssel (lokal) – aus `at` abgeleitet, nie separat gepflegt.
    day: getLocalDateKey(new Date(at)),
    durationSeconds,
    distanceKm,
    durationSource: normalizeSource(entry.durationSource, durationSeconds),
    distanceSource: normalizeSource(entry.distanceSource, distanceKm),
    note: String(entry.note || '').trim(),
    createdAt: Number(entry.createdAt) || now,
    updatedAt: Number(entry.updatedAt) || 0,
    updatedBy: typeof entry.updatedBy === 'string' ? entry.updatedBy : ''
  }
}

/**
 * Summiert Dauer und Distanz einer Eintragsliste.
 *
 * @param {Array<Object>} entries
 * @returns {{durationSeconds: number, distanceKm: number, count: number}}
 */
function sumEntries(entries) {
  return (entries ?? []).reduce((sum, entry) => ({
    durationSeconds: sum.durationSeconds + (Number(entry?.durationSeconds) || 0),
    distanceKm: Math.round(
      (sum.distanceKm + (Number(entry?.distanceKm) || 0)) * 100
    ) / 100,
    count: sum.count + 1
  }), {durationSeconds: 0, distanceKm: 0, count: 0})
}

export const useStoreActivities = defineStore(
  'storeActivities',
  () => {

    // region STATE

    const entries = ref([])

    // endregion STATE


    // region DERIVED

    // Einträge nach Tag gruppiert (Tages-Schlüssel → Liste).
    const entriesByDay = computed(() => {
      const map = new Map()

      for (const entry of entries.value) {
        const list = map.get(entry.day) ?? []

        list.push(entry)
        map.set(entry.day, list)
      }

      return map
    })

    // Summen über den gesamten Bestand.
    const totals = computed(() => sumEntries(entries.value))

    // endregion DERIVED


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.activities)

      const savedEntries = Array.isArray(saved?.entries)
        ? saved.entries
        : []

      let repaired = false
      const normalized = []

      for (const entry of savedEntries) {
        const value = normalizeEntry(entry)

        if (!value) {
          repaired = true
          continue
        }

        // Ohne ID wäre der Eintrag im Merge nicht stabil.
        if (!value.id) {
          value.id = crypto.randomUUID()
          repaired = true
        }

        // Alte/reparierte Einträge ohne Stempel bekommen einen.
        if (!value.updatedAt) {
          value.updatedAt = value.createdAt
          repaired = true
        }

        normalized.push(value)
      }

      normalized.sort((a, b) => a.at - b.at)

      entries.value = normalized

      if (repaired) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.activities, {
        schema: STORE_SCHEMA,
        entries: entries.value
      })
    }

    function resetStore() {
      entries.value = []

      saveStore()
    }

    /**
     * Legt einen Eintrag an und speichert sofort.
     *
     * Dauer und Distanz dürfen einzeln fehlen; die fehlende Größe wird in
     * Phase 2 geschätzt. Hier wird nur festgehalten, welche Werte real
     * erfasst wurden (`measured`) und welche aus einer Schätzung kommen.
     *
     * @param {Object} input
     * @param {string} input.kind Aktivitätsart (`walk`, `hike`, `run`)
     * @param {number} [input.at] Zeitpunkt (ms), Default = jetzt
     * @param {number} [input.durationSeconds] Dauer in Sekunden
     * @param {number} [input.distanceKm] Distanz in Kilometern
     * @param {'measured'|'estimated'} [input.durationSource]
     * @param {'measured'|'estimated'} [input.distanceSource]
     * @param {string} [input.note]
     * @returns {Object|null} der neue Eintrag
     */
    function addEntry(input = {}) {
      if (!ACTIVITY_KINDS.includes(input.kind)) {
        return null
      }

      const now = Date.now()
      const entry = normalizeEntry({
        ...input,
        id: crypto.randomUUID(),
        // Ohne `at` gab es keinen gültigen Zeitpunkt und der Eintrag fiel
        // in der Normalisierung raus (realer Bug beim Chat-Tracking).
        at: Number(input.at) > 0 ? Number(input.at) : now,
        createdAt: now,
        updatedAt: now,
        updatedBy: storageService.getDeviceId()
      })

      if (!entry) {
        return null
      }

      entries.value = [...entries.value, entry]
        .sort((a, b) => a.at - b.at)

      saveStore()

      return entry
    }

    /**
     * Ändert Werte eines Eintrags. `at` verschiebt den Tages-Schlüssel.
     *
     * @param {string} id Eintrags-ID
     * @param {Object} changes
     * @returns {Object|null} der geänderte Eintrag
     */
    function updateEntry(id, changes = {}) {
      const index = entries.value.findIndex(entry => entry.id === id)

      if (index === -1) {
        return null
      }

      const next = normalizeEntry({
        ...entries.value[index],
        ...changes,
        id,
        createdAt: entries.value[index].createdAt,
        updatedAt: Date.now(),
        updatedBy: storageService.getDeviceId()
      })

      if (!next) {
        return null
      }

      const list = [...entries.value]

      list[index] = next
      entries.value = list.sort((a, b) => a.at - b.at)

      saveStore()

      return next
    }

    /**
     * Entfernt mehrere Einträge mit einem Speichervorgang.
     *
     * @param {string[]} ids
     */
    function removeEntries(ids) {
      const remove = new Set(ids)

      entries.value = entries.value.filter(entry => !remove.has(entry.id))
      saveStore()
    }

    /**
     * Entfernt einen Eintrag.
     *
     * @param {string} id
     */
    function removeEntry(id) {
      removeEntries([id])
    }

    /**
     * Einträge eines Tages (Tages-Schlüssel `YYYY-MM-DD`).
     *
     * @param {string} day
     * @returns {Array<Object>}
     */
    function getEntriesForDay(day) {
      return entriesByDay.value.get(day) ?? []
    }

    /**
     * Summe (Dauer, Distanz, Anzahl) eines Tages.
     *
     * @param {string} day
     * @returns {{durationSeconds: number, distanceKm: number, count: number}}
     */
    function getTotalsForDay(day) {
      return sumEntries(getEntriesForDay(day))
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      entries,
      entriesByDay,
      totals,

      loadStore,
      saveStore,
      resetStore,
      addEntry,
      updateEntry,
      removeEntry,
      removeEntries,
      getEntriesForDay,
      getTotalsForDay
    }

    // endregion PUBLIC API
  }
)
