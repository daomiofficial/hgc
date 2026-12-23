/**
 * -------------------------------------------------------------------------
 * Sleep Store
 *
 * Beschreibung:
 * Verwaltet die Schlaf-/Wach-Einträge des Sleep-Moduls (RLG).
 *
 * Bewusst ein EIGENER Store (eigener Storage-Key) statt Felder im
 * `rlg.page`-Modul:
 * - Die Historie überlebt das Löschen des Moduls im Page Builder.
 * - Der Sync kann den Bereich einzeln mergen (Eintrags-ID + Stempel).
 * - Die Statistik ist unabhängig vom Seitenaufbau lesbar.
 *
 * Modell: eine flache Ereignisliste. Ein `sleep`-Eintrag startet eine
 * Session, das nächste `wake` beendet sie. Mehrere Einträge pro Tag sind
 * erlaubt (Mittagsschlaf); eine Session ohne `wake` bleibt offen und
 * zählt nicht als Dauer.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - Einträge anlegen/löschen
 * - abgeleitete Sessions + aktueller Zustand
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {getLocalDateKey} from '@/utils/dateUtils'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const STORE_SCHEMA = 1
const VALID_KINDS = ['sleep', 'wake']

// Längere Schlafphasen gelten als unplausibel (z. B. vergessenes
// „Aufwachen"). Sie bleiben als Ereignis erhalten und sind im Verlauf
// markiert, fließen aber nicht in Dauer/Averages/Tagesbalken ein.
const MAX_VALID_SESSION_MS = 24 * 60 * 60 * 1000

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

  if (!VALID_KINDS.includes(entry.kind)) {
    return null
  }

  const at = Number(entry.at)

  if (!Number.isFinite(at) || at <= 0) {
    return null
  }

  const normalized = {
    id: typeof entry.id === 'string' && entry.id.length > 0
      ? entry.id
      : null,
    kind: entry.kind,
    at,
    updatedAt: Number(entry.updatedAt) || 0,
    updatedBy: typeof entry.updatedBy === 'string' ? entry.updatedBy : ''
  }

  // Herkunft: per Präsenzrhythmus bestätigte Paare (bleiben in hgc-sleep,
  // damit Sync/Statistik sie wie echte Einträge behandeln). Manuelle
  // Einträge tragen keinen Marker.
  if (entry.createdBy === 'presence') {
    normalized.createdBy = 'presence'
  }

  if (
    entry.createdBy === 'presence' &&
    typeof entry.presenceProposalId === 'string' &&
    entry.presenceProposalId.trim()
  ) {
    normalized.presenceProposalId = entry.presenceProposalId.trim().slice(0, 160)
  }

  // Optionale Selbsteinschätzung „ausgeschlafen" (0–100, nur Aufwachen).
  const quality = Number(entry.quality)

  if (entry.kind === 'wake' && Number.isFinite(quality)) {
    normalized.quality = Math.min(100, Math.max(0, Math.round(quality)))
  }

  return normalized
}

/**
 * Paart die (nach Zeit sortierte) Ereignisliste zu abgeschlossenen
 * Schlaf-Sessions und merkt sich, welche Einträge dabei verwendet wurden.
 *
 * Ein neues `sleep` ersetzt einen noch offenen Start: So zählt immer die
 * letzte Schlafphase vor dem Aufwachen. Ohne diese Regel würde ein
 * vergessener Mittagsschlaf die folgende Nacht um Stunden verlängern.
 *
 * Ein `wake` ohne offenes `sleep` (z. B. mehrfach „Aufwachen" getrackt)
 * erzeugt KEINE Session; sein Eintrag gilt als verwaist und wird im
 * Verlauf markiert. Paare über 24 h gelten als unplausibel (`valid:
 * false`) und werden aus der Statistik ausgeschlossen.
 *
 * @param {Array<Object>} entries sortierte Einträge
 * @returns {{sessions: Array<{start: number, end: number, duration: number,
 *   dateKey: string, sleepId: string, wakeId: string, valid: boolean}>,
 *   pairedIds: Set<string>, implausibleIds: Set<string>}}
 */
function pairEntries(entries) {
  const sessions = []
  const pairedIds = new Set()
  const implausibleIds = new Set()
  let openEntry = null

  for (const entry of entries) {
    if (entry.kind === 'sleep') {
      openEntry = entry
      continue
    }

    if (openEntry !== null && entry.at > openEntry.at) {
      const duration = entry.at - openEntry.at
      const valid = duration <= MAX_VALID_SESSION_MS

      const bothPresence = openEntry.createdBy === 'presence' &&
        entry.createdBy === 'presence'
      const proposalId = bothPresence &&
        openEntry.presenceProposalId &&
        openEntry.presenceProposalId === entry.presenceProposalId
        ? openEntry.presenceProposalId
        : ''

      sessions.push({
        start: openEntry.at,
        end: entry.at,
        duration,
        dateKey: getLocalDateKey(new Date(entry.at)),
        sleepId: openEntry.id,
        wakeId: entry.id,
        valid,
        quality: Number.isFinite(Number(entry.quality))
          ? Number(entry.quality)
          : null,
        createdBy: bothPresence ? 'presence' : '',
        presenceProposalId: proposalId
      })

      pairedIds.add(openEntry.id)
      pairedIds.add(entry.id)

      if (!valid) {
        implausibleIds.add(openEntry.id)
        implausibleIds.add(entry.id)
      }

      openEntry = null
    }
  }

  return {sessions, pairedIds, implausibleIds}
}

export const useStoreSleep = defineStore(
  'storeSleep',
  () => {

    // region STATE

    const entries = ref([])

    // endregion STATE


    // region DERIVED

    // Sessions + die dafür verwendeten Eintrags-IDs (für „verwaist?" im Verlauf)
    const pairing = computed(() => pairEntries(entries.value))

    // Abgeschlossene Sessions (nur Sleep → Wake-Paare)
    const sessions = computed(() => pairing.value.sessions)

    // Einträge, die zu einer Session gehören (alles andere ist offen/verwaist)
    const pairedEntryIds = computed(() => pairing.value.pairedIds)

    // Einträge eines unplausiblen Paars (> 24 h) – zählt nicht in die Statistik
    const implausibleEntryIds = computed(() => pairing.value.implausibleIds)

    // Letzte abgeschlossene Session (für „letzte Session löschen")
    const lastSession = computed(() =>
      sessions.value.length
        ? sessions.value[sessions.value.length - 1]
        : null
    )

    // Letzter Eintrag – bestimmt den aktuellen Zustand
    const lastEntry = computed(() =>
      entries.value.length
        ? entries.value[entries.value.length - 1]
        : null
    )

    const isSleeping = computed(() =>
      lastEntry.value?.kind === 'sleep'
    )

    // endregion DERIVED


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.sleep)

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

        // Einträge ohne ID (sehr alter/kaputter Stand) bekommen eine
        // feste ID – sonst wäre der Merge nicht stabil.
        if (!value.id) {
          value.id = crypto.randomUUID()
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
      await storageService.save(STORAGE_KEYS.sleep, {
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
     * @param {'sleep'|'wake'} kind Art des Ereignisses
     * @param {number} [at] Zeitpunkt (ms), Default = jetzt
     * @param {number|null} [quality] Selbsteinschätzung 0–100 (nur `wake`)
     * @returns {Object|null} der neue Eintrag
     */
    function addEntry(kind, at = Date.now(), quality = null) {
      if (!VALID_KINDS.includes(kind)) {
        return null
      }

      const entry = {
        id: crypto.randomUUID(),
        kind,
        at,
        updatedAt: Date.now(),
        updatedBy: storageService.getDeviceId()
      }

      const normalizedQuality = Number(quality)

      if (kind === 'wake' && Number.isFinite(normalizedQuality)) {
        entry.quality = Math.min(100, Math.max(0, Math.round(normalizedQuality)))
      }

      entries.value = [...entries.value, entry]
      .sort((a, b) => a.at - b.at)

      saveStore()

      return entry
    }

    /**
     * Erfasst ein Live-Ereignis nur, wenn es zum aktuellen Zustand passt.
     * Einzige Quelle für „wake nur beim Schlafen, sleep nur beim Wachsein“.
     *
     * @param {'sleep'|'wake'} kind
     * @param {number} [at]
     * @returns {{entry: Object|null, reason: 'created'|'already-awake'|'already-sleeping'|'invalid'}}
     */
    function trackEntry(kind, at = Date.now()) {
      if (!VALID_KINDS.includes(kind)) {
        return {entry: null, reason: 'invalid'}
      }

      if (kind === 'wake' && !isSleeping.value) {
        return {entry: null, reason: 'already-awake'}
      }

      if (kind === 'sleep' && isSleeping.value) {
        return {entry: null, reason: 'already-sleeping'}
      }

      const entry = addEntry(kind, at)

      return {
        entry,
        reason: entry ? 'created' : 'invalid'
      }
    }

    /**
     * Ändert Art und/oder Zeitpunkt eines Eintrags (Nachtragen/Korrektur).
     *
     * @param {string} id Eintrags-ID
     * @param {{kind?: 'sleep'|'wake', at?: number}} changes
     * @returns {Object|null} der geänderte Eintrag
     */
    function updateEntry(id, changes = {}) {
      const index = entries.value.findIndex(entry => entry.id === id)

      if (index === -1) {
        return null
      }

      const next = {...entries.value[index]}

      if (changes.kind !== undefined) {
        if (!VALID_KINDS.includes(changes.kind)) {
          return null
        }

        next.kind = changes.kind
      }

      if (changes.at !== undefined) {
        const at = Number(changes.at)

        if (!Number.isFinite(at) || at <= 0) {
          return null
        }

        next.at = at
      }

      if (changes.quality !== undefined) {
        const quality = Number(changes.quality)

        if (next.kind === 'wake' && changes.quality !== null &&
          Number.isFinite(quality)) {
          next.quality = Math.min(100, Math.max(0, Math.round(quality)))
        } else {
          delete next.quality
        }
      }

      if (next.kind !== 'wake') {
        delete next.quality
      }

      next.updatedAt = Date.now()
      next.updatedBy = storageService.getDeviceId()

      const list = [...entries.value]
      list[index] = next

      entries.value = list.sort((a, b) => a.at - b.at)

      saveStore()

      return next
    }

    /**
     * Entfernt mehrere Einträge mit einem einzigen Speichervorgang
     * (z. B. beide Einträge einer Session).
     *
     * @param {string[]} ids Eintrags-IDs
     */
    function removeEntries(ids) {
      const remove = new Set(ids)

      entries.value = entries.value.filter(entry => !remove.has(entry.id))
      saveStore()
    }

    /**
     * Legt ein bestätigtes Sleep/Wake-Paar aus dem Präsenzrhythmus an
     * (ein Speichervorgang, Markierung `createdBy: 'presence'` + Vorschlags-ID).
     *
     * @param {number} startAt
     * @param {number} endAt
     * @param {string} proposalId
     * @returns {{sleepId: string, wakeId: string}|null}
     */
    function createPresencePhaseEntries(startAt, endAt, proposalId = '') {
      const start = Number(startAt)
      const end = Number(endAt)

      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        return null
      }

      const updatedAt = Date.now()
      const updatedBy = storageService.getDeviceId()
      const proposal = typeof proposalId === 'string'
        ? proposalId.trim().slice(0, 160)
        : ''
      const sleepEntry = {
        id: crypto.randomUUID(),
        kind: 'sleep',
        at: start,
        updatedAt,
        updatedBy,
        createdBy: 'presence'
      }
      const wakeEntry = {
        id: crypto.randomUUID(),
        kind: 'wake',
        at: end,
        updatedAt,
        updatedBy,
        createdBy: 'presence'
      }

      if (proposal) {
        sleepEntry.presenceProposalId = proposal
        wakeEntry.presenceProposalId = proposal
      }

      entries.value = [...entries.value, sleepEntry, wakeEntry]
      .sort((a, b) => a.at - b.at)

      saveStore()

      return {sleepId: sleepEntry.id, wakeId: wakeEntry.id}
    }

    /**
     * Verschiebt/justiert ein bestehendes Sleep/Wake-Paar (Drag im Chart)
     * in einem Speichervorgang. IDs und Marker bleiben erhalten.
     *
     * @param {string} sleepId
     * @param {string} wakeId
     * @param {{start?: number, end?: number}} changes
     * @returns {boolean}
     */
    function updateSessionEntries(sleepId, wakeId, changes = {}) {
      const sleepIndex = entries.value.findIndex(entry => entry.id === sleepId)
      const wakeIndex = entries.value.findIndex(entry => entry.id === wakeId)

      if (sleepIndex === -1 || wakeIndex === -1) {
        return false
      }

      const sleepEntry = entries.value[sleepIndex]
      const wakeEntry = entries.value[wakeIndex]

      if (sleepEntry.kind !== 'sleep' || wakeEntry.kind !== 'wake') {
        return false
      }

      const start = changes.start === undefined
        ? sleepEntry.at
        : Number(changes.start)
      const end = changes.end === undefined
        ? wakeEntry.at
        : Number(changes.end)

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start <= 0 ||
        end <= start
      ) {
        return false
      }

      const updatedAt = Date.now()
      const updatedBy = storageService.getDeviceId()
      const nextEntries = entries.value.map(entry => {
        if (entry.id === sleepId) {
          return {...entry, at: start, updatedAt, updatedBy}
        }

        if (entry.id === wakeId) {
          return {...entry, at: end, updatedAt, updatedBy}
        }

        return entry
      })

      entries.value = nextEntries.sort((a, b) => a.at - b.at)
      saveStore()

      return true
    }

    /**
     * Entfernt einen Eintrag (z. B. den versehentlich letzten).
     *
     * @param {string} id Eintrags-ID
     */
    function removeEntry(id) {
      removeEntries([id])
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      entries,
      sessions,
      pairedEntryIds,
      implausibleEntryIds,
      lastSession,
      lastEntry,
      isSleeping,

      loadStore,
      saveStore,
      resetStore,
      addEntry,
      trackEntry,
      createPresencePhaseEntries,
      updateEntry,
      updateSessionEntries,
      removeEntry,
      removeEntries
    }

    // endregion PUBLIC API
  }
)
