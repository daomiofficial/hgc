/**
 * -------------------------------------------------------------------------
 * Journal Store (Phase 1)
 *
 * Ein Markdown-Text pro Kalendertag. Bewusst ein eigener Store:
 * - Journal bleibt lokal-first (wie das Storyline-Archiv), ist aber im
 *   Fullbackup, weil die Texte über die Registry laufen.
 * - Der Tages-Schlüssel (`YYYY-MM-DD`) ist stabil; kein Array-Umbau.
 *
 * Modell: `entries[YYYY-MM-DD] = {text, updatedAt, updatedBy}`.
 * Es gibt nur Tage mit Inhalt: leerer oder reiner Whitespace-Text legt
 * keinen Eintrag an und entfernt einen bestehenden. Zeigt ein Tag nur die
 * Vorlage (`template`), wird ebenfalls nichts gespeichert – erst eine
 * echte Abweichung erzeugt einen Eintrag, ein Zurücksetzen auf den
 * Vorlagen-Text entfernt ihn wieder. Die Map wird nach jedem Schreiben
 * chronologisch sortiert (ISO-Keys), damit ein nachträglich angelegter
 * alter Tag an der richtigen Stelle steht.
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const STORE_SCHEMA = 1

/**
 * Gültiger Tages-Schlüssel (`YYYY-MM-DD`). Alles andere wird verworfen.
 *
 * @param {*} value
 * @returns {string}
 */
function normalizeDayKey(value) {
  const key = String(value || '').trim()

  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : ''
}

/**
 * Sortiert die Tages-Map chronologisch. ISO-Tages-Keys (`YYYY-MM-DD`)
 * sortieren lexikografisch korrekt, dadurch steht der Store immer in
 * Zeitreihenfolge – auch wenn ein alter Tag nachträglich angelegt wird.
 *
 * @param {Object<string, Object>} map
 * @returns {Object<string, Object>}
 */
function sortEntryMap(map) {
  const sorted = {}

  for (const day of Object.keys(map).sort()) {
    sorted[day] = map[day]
  }

  return sorted
}

/**
 * Prüft/normalisiert einen gespeicherten Eintrag.
 *
 * @param {*} entry
 * @returns {{text: string, updatedAt: number, updatedBy: string}|null}
 */
function normalizeEntry(entry) {
  if (typeof entry === 'string') {
    return {text: entry, updatedAt: 0, updatedBy: ''}
  }

  if (!entry || typeof entry.text !== 'string') {
    return null
  }

  return {
    text: entry.text,
    updatedAt: Number(entry.updatedAt) || 0,
    updatedBy: typeof entry.updatedBy === 'string' ? entry.updatedBy : ''
  }
}

/**
 * Prüft/normalisiert die Vorlage. Leer → null.
 *
 * @param {*} value
 * @returns {{text: string, updatedAt: number, updatedBy: string}|null}
 */
function normalizeTemplate(value) {
  if (!value || typeof value.text !== 'string' || !value.text.trim()) {
    return null
  }

  return {
    text: value.text,
    updatedAt: Number(value.updatedAt) || 0,
    updatedBy: typeof value.updatedBy === 'string' ? value.updatedBy : ''
  }
}

export const useStoreJournal = defineStore(
  'storeJournal',
  () => {

    // region STATE

    const entries = ref({})

    // Vorlage: datumsunabhängiger Starttext für leere Tage (Phase 1 nur
    // speicherbar; die Anwendung auf leere Tage folgt in Phase 2).
    const template = ref(null)

    // endregion STATE


    // region DERIVED

    // Tage mit Inhalt, aufsteigend – für spätere Suche/Verlauf.
    const days = computed(() => Object.keys(entries.value).sort())

    // endregion DERIVED


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.journal)

      const savedEntries = saved?.entries && typeof saved.entries === 'object'
        ? saved.entries
        : {}

      let repaired = false
      const normalized = {}

      for (const [rawDay, rawEntry] of Object.entries(savedEntries)) {
        const day = normalizeDayKey(rawDay)
        const entry = normalizeEntry(rawEntry)

        if (!day || !entry) {
          repaired = true
          continue
        }

        normalized[day] = entry
      }

      entries.value = sortEntryMap(normalized)
      template.value = normalizeTemplate(saved?.template)

      if (repaired) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.journal, {
        schema: STORE_SCHEMA,
        entries: entries.value,
        template: template.value
      })
    }

    function resetStore() {
      entries.value = {}
      template.value = null

      saveStore()
    }

    /**
     * Eintrag eines Tages (oder null).
     *
     * @param {string} day `YYYY-MM-DD`
     * @returns {{text: string, updatedAt: number, updatedBy: string}|null}
     */
    function getEntry(day) {
      return entries.value[normalizeDayKey(day)] ?? null
    }

    /**
     * Text eines Tages (leer, wenn kein Eintrag existiert).
     *
     * @param {string} day
     * @returns {string}
     */
    function getText(day) {
      return getEntry(day)?.text ?? ''
    }

    /**
     * Anzeige-Text eines Tages: eigener Eintrag, sonst die Vorlage.
     * Nichts wird dabei gespeichert.
     *
     * @param {string} day
     * @returns {string}
     */
    function getDayText(day) {
      return getText(day) || getTemplateText()
    }

    /**
     * Setzt den Text eines Tages. Leerer Text entfernt den Eintrag.
     * Ist der Text (getrimmt) identisch mit der aktuellen Vorlage, gilt er
     * als „nur Platzhalter" und wird ebenfalls nicht gespeichert bzw.
     * entfernt – so entsteht kein Tages-Eintrag allein durch die Vorlage.
     *
     * @param {string} day `YYYY-MM-DD`
     * @param {string} text Markdown-Text
     * @returns {Object|null} gespeicherter Eintrag
     */
    function setEntryText(day, text) {
      const key = normalizeDayKey(day)

      if (!key) {
        return null
      }

      const value = String(text ?? '')
      const trimmed = value.trim()
      const templateText = String(template.value?.text ?? '').trim()
      const isTemplateContent = templateText !== '' && trimmed === templateText

      if (!trimmed || isTemplateContent) {
        if (entries.value[key]) {
          const next = {...entries.value}

          delete next[key]
          entries.value = next
          saveStore()
        }

        return null
      }

      const entry = {
        text: value,
        updatedAt: Date.now(),
        updatedBy: storageService.getDeviceId()
      }

      entries.value = sortEntryMap({...entries.value, [key]: entry})
      saveStore()

      return entry
    }

    /**
     * Entfernt einen Tages-Eintrag.
     *
     * @param {string} day
     */
    function removeEntry(day) {
      const key = normalizeDayKey(day)

      if (!key || !entries.value[key]) {
        return
      }

      const next = {...entries.value}

      delete next[key]
      entries.value = next
      saveStore()
    }

    /**
     * Vorlagen-Text (leer, wenn keine Vorlage existiert).
     *
     * @returns {string}
     */
    function getTemplateText() {
      return template.value?.text ?? ''
    }

    /**
     * Setzt die Vorlage. Leerer/Whitespace-Text entfernt sie.
     *
     * @param {string} text Markdown
     * @returns {Object|null}
     */
    function setTemplateText(text) {
      const value = String(text ?? '')

      if (!value.trim()) {
        if (template.value) {
          template.value = null
          saveStore()
        }

        return null
      }

      const entry = {
        text: value,
        updatedAt: Date.now(),
        updatedBy: storageService.getDeviceId()
      }

      template.value = entry
      saveStore()

      return entry
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      entries,
      days,
      template,

      loadStore,
      saveStore,
      resetStore,
      getEntry,
      getText,
      getDayText,
      setEntryText,
      removeEntry,
      getTemplateText,
      setTemplateText
    }

    // endregion PUBLIC API
  }
)
