/**
 * -------------------------------------------------------------------------
 * Questlines Store
 *
 * Beschreibung:
 * Verwaltet die Session-Questlines des Nutzers (Demo).
 *
 * Ein Questline-Objekt:
 * {
 *   id, title, trigger, active, lastRunAt,
 *   narratorMode: 'default' | 'narrator',
 *   narratorImageUrl,
 *   narratorName,
 *   introSound, introSoundLoop,
 *   blocks: [{id, type: 'text', text, imageUrl, createdAt, updatedAt}],
 *   createdAt, updatedAt
 * }
 *
 * `text` ist Rich-Text-HTML (q-editor / RichTextView). Altbestand aus
 * reinem Text wird beim Rendern über utils/richText.js normalisiert –
 * es findet kein Storage-Key-Wechsel statt.
 *
 * Jeder Eintrag und jeder Block trägt `updatedAt`, damit der Dreier-Merge
 * (V0.5) Feldkonflikte pro Eintrag entscheiden kann. Löschen gewinnt wie
 * bei den anderen Listen-Stores.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  DEFAULT_QUESTLINE_TRIGGER,
  QUESTLINE_TRIGGERS
} from '@/data/questlines/questlineTriggers'
import {
  normalizeNarratorImageUrl,
  normalizeQuestlineNarratorMode
} from '@/data/questlines/questlineNarratorModes'
import {normalizeQuestlineSoundUrl} from '@/data/questlines/questlineSounds'

// Interne Datenform des Stores (nicht der Envelope-SchemaVersion).
const STORE_SCHEMA = 1

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const parsed = Date.parse(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeTrigger(value) {
  return QUESTLINE_TRIGGERS.some(trigger => trigger.value === value)
    ? value
    : DEFAULT_QUESTLINE_TRIGGER
}

function normalizeBlock(block) {
  const now = Date.now()

  return {
    id: block.id || crypto.randomUUID(),
    // Vorerst gibt es nur Text-Blöcke – weitere Typen können folgen.
    type: 'text',
    text: String(block.text || ''),
    // Optionales Bild nur für diesen Schritt; leer = Questline-Bild.
    imageUrl: normalizeNarratorImageUrl(block.imageUrl),
    createdAt: normalizeTimestamp(block.createdAt, now),
    updatedAt: normalizeTimestamp(block.updatedAt, now)
  }
}

function normalizeQuestline(questline) {
  const now = Date.now()

  return {
    id: questline.id || crypto.randomUUID(),
    title: String(questline.title || '').trim(),
    trigger: normalizeTrigger(questline.trigger),
    // Aktiv = die Trigger-Logik darf diese Questline starten.
    active: questline.active === true,
    // Laufzeit-Metadatum: wann die Questline zuletzt gestartet wurde.
    // Wird bewusst NICHT in `updatedAt` gespiegelt (kein Edit-Konflikt).
    lastRunAt: Number.isFinite(questline.lastRunAt)
      ? questline.lastRunAt
      : null,
    // Standard = reine Textblase; `narrator` blendet zusätzlich ein
    // Charakterbild rechts ein (URL wird nur dann verwendet).
    narratorMode: normalizeQuestlineNarratorMode(questline.narratorMode),
    narratorImageUrl: normalizeNarratorImageUrl(questline.narratorImageUrl),
    // Optionaler Anzeigename des Sprechers; leer = kein Name in der Blase.
    narratorName: String(questline.narratorName || '').trim(),
    // Optionaler Intro-/Quest-Sound; `introSoundLoop` wiederholt ihn,
    // bis der Narrator geschlossen wird.
    introSound: normalizeQuestlineSoundUrl(questline.introSound),
    introSoundLoop: questline.introSoundLoop === true,
    blocks: Array.isArray(questline.blocks)
      ? questline.blocks.map(normalizeBlock)
      : [],
    createdAt: normalizeTimestamp(questline.createdAt, now),
    updatedAt: normalizeTimestamp(questline.updatedAt, now)
  }
}

/**
 * Erzeugt einen neuen, leeren Text-Block. Exportiert, damit die UI neue
 * Blöcke mit derselben Form anlegen kann wie der Store.
 */
export function createTextBlock(text = '') {
  const now = Date.now()

  return {
    id: crypto.randomUUID(),
    type: 'text',
    text: String(text || ''),
    imageUrl: '',
    createdAt: now,
    updatedAt: now
  }
}

export const useStoreQuestlines = defineStore(
  'storeQuestlines',
  () => {

    // region STATE

    const questlines = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.questlines)

      if (!stored || !Array.isArray(stored.questlines)) {
        return
      }

      questlines.value = stored.questlines.map(normalizeQuestline)
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.questlines, {
        schema: STORE_SCHEMA,
        questlines: questlines.value
      })
    }

    function resetStore() {
      questlines.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region QUESTLINES

    function getQuestline(id) {
      return questlines.value.find(questline => questline.id === id) ?? null
    }

    function addQuestline(questline) {
      const newQuestline = normalizeQuestline({
        ...questline,
        id: crypto.randomUUID()
      })

      questlines.value.push(newQuestline)

      saveStore()

      return newQuestline
    }

    /**
     * Übernimmt Titel, Trigger und Blöcke. `createdAt` bleibt erhalten,
     * `updatedAt` wird neu gesetzt. Blocks behalten ihren eigenen Stempel;
     * die UI aktualisiert ihn beim Bearbeiten des Textes.
     */
    function updateQuestline(updatedQuestline) {
      const index = questlines.value.findIndex(
        questline => questline.id === updatedQuestline.id
      )

      if (index === -1) {
        return
      }

      questlines.value[index] = normalizeQuestline({
        ...questlines.value[index],
        ...updatedQuestline,
        updatedAt: Date.now()
      })

      saveStore()
    }

    function deleteQuestline(id) {
      questlines.value = questlines.value.filter(
        questline => questline.id !== id
      )

      saveStore()
    }

    /**
     * Schaltet die Trigger-Bereitschaft einer Questline um. `updatedAt`
     * wandert mit, damit der Dreier-Merge die Änderung korrekt einordnet.
     */
    function setQuestlineActive(id, active) {
      const questline = getQuestline(id)

      if (!questline || questline.active === Boolean(active)) {
        return
      }

      questline.active = Boolean(active)
      questline.updatedAt = Date.now()

      saveStore()
    }

    /**
     * Merkt den letzten Start (Anzeige/Statistik, Gating für
     * `session-start`). Bewusst ohne `updatedAt`-Bump: reine Laufzeit-Info,
     * kein inhaltlicher Edit.
     */
    function markQuestlineRun(id) {
      const questline = getQuestline(id)

      if (!questline) {
        return
      }

      questline.lastRunAt = Date.now()

      saveStore()
    }

    // endregion QUESTLINES


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      questlines,

      loadStore,
      saveStore,
      resetStore,

      getQuestline,
      addQuestline,
      updateQuestline,
      deleteQuestline,
      setQuestlineActive,
      markQuestlineRun
    }

    // endregion PUBLIC API
  }
)
