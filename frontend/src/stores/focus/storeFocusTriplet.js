/**
 * -------------------------------------------------------------------------
 * Fokus-Tripel Store (Vorlagen Awareness · Focus · Release)
 *
 * Beschreibung:
 * Pro Reiter ein Inhaltstext (`templates[tab] = {text, updatedAt}`).
 * Fehlt ein Eintrag, gilt der Standard aus
 * `data/focus/focusTripletTemplates.js`. Bewusst eigener Store: die
 * Vorlagen sind Nutzerdaten (Vollbackup + Sync, E2EE-geversiegelt wie
 * Journal/Storyline), nicht gerätespezifisches Design (`hgc-config`).
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  FOCUS_TRIPLET_TABS,
  FOCUS_TRIPLET_DEFAULT_TEMPLATES
} from '@/data/focus/focusTripletTemplates'

const STORE_SCHEMA = 1

/**
 * Prüft/normalisiert einen gespeicherten Vorlagen-Eintrag.
 *
 * @param {*} value
 * @returns {{text: string, updatedAt: number}|null}
 */
function normalizeTemplate(value) {
  if (!value || typeof value.text !== 'string') {
    return null
  }

  return {
    text: value.text,
    updatedAt: Number(value.updatedAt) || 0
  }
}

export const useStoreFocusTriplet = defineStore(
  'storeFocusTriplet',
  () => {

    // region STATE

    // Vollständiges Bild: Standard-Texte plus genutzte Tab-Keys.
    const templates = ref({})

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.focusTriplet)
      const savedTemplates = saved?.templates && typeof saved.templates === 'object'
        ? saved.templates
        : {}

      const normalized = {}

      for (const tab of FOCUS_TRIPLET_TABS) {
        const entry = normalizeTemplate(savedTemplates[tab])

        normalized[tab] = entry ?? {
          text: FOCUS_TRIPLET_DEFAULT_TEMPLATES[tab],
          updatedAt: 0
        }
      }

      templates.value = normalized
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.focusTriplet, {
        schema: STORE_SCHEMA,
        templates: templates.value
      })
    }

    function resetStore() {
      templates.value = {}

      loadStore()
    }

    /**
     * Text eines Reiters (Standard, wenn nichts gespeichert ist).
     *
     * @param {string} tab `awareness`|`focus`|`release`
     * @returns {string}
     */
    function getTemplateText(tab) {
      return templates.value[tab]?.text
        ?? FOCUS_TRIPLET_DEFAULT_TEMPLATES[tab]
        ?? ''
    }

    /**
     * Setzt den Text eines Reiters; leer = zurück auf Standard.
     *
     * @param {string} tab
     * @param {string} text
     */
    async function setTemplate(tab, text) {
      if (!FOCUS_TRIPLET_TABS.includes(tab)) {
        return
      }

      const value = String(text ?? '')

      templates.value = {
        ...templates.value,
        [tab]: value.trim()
          ? {text: value, updatedAt: Date.now()}
          : {text: FOCUS_TRIPLET_DEFAULT_TEMPLATES[tab], updatedAt: 0}
      }

      await saveStore()
    }

    /**
     * Stellt den Standard-Text eines Reiters wieder her.
     *
     * @param {string} tab
     */
    async function resetTemplate(tab) {
      await setTemplate(tab, FOCUS_TRIPLET_DEFAULT_TEMPLATES[tab])
    }

    // endregion FUNCTIONS


    // region PUBLIC API

    return {
      templates,
      loadStore,
      saveStore,
      resetStore,
      getTemplateText,
      setTemplate,
      resetTemplate
    }

    // endregion PUBLIC API
  }
)
