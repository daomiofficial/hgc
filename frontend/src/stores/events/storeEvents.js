/**
 * -------------------------------------------------------------------------
 * Event-Ledger Store (Phase 0)
 *
 * Beschreibung:
 * Hält `hgc-events`: eine append-only Liste fachlicher Buchungen. Keine
 * Domänen-Daten (Workout-Vorlagen, Rezepte, Skilltree-Knoten) – nur das,
 * was tatsächlich passiert ist.
 *
 * Wichtig:
 * - Es wird nie eine Zeile geändert. Korrekturen kommen später als eigene
 *   Storno-Zeile dazu (noch nicht implementiert).
 * - `record()` ist idempotent über `refId`: Wird dieselbe Domänen-Buchung
 *   doppelt gemeldet (Retry, Sync), entsteht keine zweite Zeile.
 * - Vorerst NUR lokal. Sync/Backup werden bewusst später angebunden, damit
 *   Schema und Schreibpfade erst reifen (siehe AI-README §13).
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  createEvent,
  filterEvents,
  normalizeEvent,
  pruneEvents,
  sumEvents
} from '@/services/events/eventLedger'

const STORE_SCHEMA = 1

/** Kurze Verzögerung, damit Serienbuchungen nur einmal schreiben. */
const SAVE_DEBOUNCE_MS = 400

export const useStoreEvents = defineStore('storeEvents', () => {
  // region STATE

  /** Chronologisch (älteste zuerst). */
  const events = ref([])

  const loaded = ref(false)

  let saveTimer = null

  // endregion STATE

  // region GETTER

  const totals = computed(() => sumEvents(events.value))

  // endregion GETTER

  // region PERSISTENCE

  async function loadStore() {
    const saved = await storageService.load(STORAGE_KEYS.events)
    const list = Array.isArray(saved?.events) ? saved.events : []

    events.value = pruneEvents(
      list
        .map(event => normalizeEvent(event))
        .filter(Boolean)
        .sort((a, b) => a.at - b.at)
    )

    loaded.value = true
  }

  /**
   * Schreibt den Ledger verzögert (Serienbuchungen bündeln sich).
   */
  function scheduleSave() {
    clearTimeout(saveTimer)

    saveTimer = setTimeout(() => {
      void storageService.save(STORAGE_KEYS.events, {
        schema: STORE_SCHEMA,
        events: events.value
      })
    }, SAVE_DEBOUNCE_MS)
  }

  // endregion PERSISTENCE

  // region ACTIONS

  /**
   * Trägt eine Buchung ein (append-only, idempotent über `refId`).
   *
   * @param {Object} input `{source, type, amount, unit, xp, mastery, refId, meta}`
   * @returns {Object|null} eingetragenes Event oder bestehendes bei Duplikat
   */
  function record(input) {
    const event = createEvent(input)

    if (!event) {
      return null
    }

    if (event.refId) {
      const existing = events.value.find(
        item => item.refId === event.refId
      )

      if (existing) {
        return existing
      }
    }

    events.value = pruneEvents([...events.value, event])
    scheduleSave()

    return event
  }

  /**
   * Abfrage mit Filter (Zeitraum, Quelle, Typ, refId).
   *
   * @param {Object} [filter]
   * @returns {Object[]}
   */
  function query(filter = {}) {
    return filterEvents(events.value, filter)
  }

  /**
   * Summen für einen Filter (z. B. „heute", „nur workouts").
   *
   * @param {Object} [filter]
   * @returns {{count: number, xp: number, mastery: number}}
   */
  function summarize(filter = {}) {
    return sumEvents(query(filter))
  }

  /**
   * Löscht den kompletten Ledger (nur Admin/Test, nicht im Normalbetrieb).
   */
  async function clearStore() {
    events.value = []

    await storageService.save(STORAGE_KEYS.events, {
      schema: STORE_SCHEMA,
      events: []
    })
  }

  // endregion ACTIONS

  return {
    events,
    loaded,
    totals,
    loadStore,
    record,
    query,
    summarize,
    clearStore
  }
})
