/**
 * -------------------------------------------------------------------------
 * Storyline Store (Demo)
 *
 * Beschreibung:
 * Hält den narrativen Verlauf der Storyline-Seite. Vorerst nur lokal über
 * storageService; bewusst noch NICHT im Sync (die Storyline ist eine Demo
 * und soll erst reifen, bevor sie Cloud-/Backup-Verträge bekommt).
 *
 * Ein Eintrag:
 * {
 *   id, role: 'narrator' | 'user', text, intent, at,
 *   questlineTitle,
 *   kind: 'message' | 'action' | 'options' | 'start',
 *   visibility: 'user' | 'dev',
 *   options: [{title, detail}]
 * }
 *
 * `visibility: 'dev'` blendet den Eintrag im User-Modus aus; die
 * Storyline-Seite filtert dynamisch, statt Einträge umzuschreiben.
 *
 * `intent` ist der optionale Storyline-Intent-Wert (z. B. `wake`), damit
 * spätere Module den Verlauf auswerten können, ohne Text zu parsen.
 *
 * Zusätzlich liegen die Schnellstart-Buttons und die Ansicht hier:
 * { id, label, icon, questlineId } — questlineId ist die Questline, die
 * beim Klick später gestartet werden soll (leer = noch nicht verknüpft).
 * `viewMode` ist 'user' (schlank) oder 'dev' (detailliert).
 * `historyMode` ist 'session' (pro Öffnen leeren) oder 'persist'
 * (Verlauf behalten). `showHint` blendet die Hinweis-Box ein/aus.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {
  FOOD_QUESTLINE_SEED_ID,
  HELP_QUESTLINE_SEED_ID,
  SKILLS_QUESTLINE_SEED_ID,
  SLEEP_QUESTLINE_SEED_ID,
  SOCIAL_QUESTLINE_SEED_ID,
  TASK_QUESTLINE_SEED_ID,
  WAKE_QUESTLINE_SEED_ID,
  WORKOUT_QUESTLINE_SEED_ID
} from '@/data/questlines/seedQuestlines'
import {normalizeNarratorImageUrl} from '@/data/questlines/questlineNarratorModes'
import {
  DEFAULT_STORYLINE_NARRATOR_IMAGE,
  DEFAULT_STORYLINE_NARRATOR_NAME
} from '@/data/storyline/storylineNarrator'
import {STORYLINE_INTENTS} from '@/data/storyline/storylineIntents'
import {isStorylineWelcomeEntry} from '@/data/storyline/storylineGreeting'
import {onStorylineEvent} from '@/data/storyline/storylineEvents'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const STORE_SCHEMA = 1

// Der Verlauf ist ein Demo-Feed, kein Archiv: alte Einträge werden gekappt.
const MAX_HISTORY = 200

// Zuordnung der Demo-Schnellstart-Buttons auf ihre Seed-Questlines.
const QUICK_BUTTON_QUESTLINES = {
  'quick-wake': WAKE_QUESTLINE_SEED_ID,
  'quick-task': TASK_QUESTLINE_SEED_ID,
  'quick-workout': WORKOUT_QUESTLINE_SEED_ID,
  'quick-food': FOOD_QUESTLINE_SEED_ID,
  'quick-skills': SKILLS_QUESTLINE_SEED_ID,
  'quick-sleep': SLEEP_QUESTLINE_SEED_ID,
  'quick-social': SOCIAL_QUESTLINE_SEED_ID,
  'quick-help': HELP_QUESTLINE_SEED_ID
}

const QUICK_BUTTON_SEED_VERSION = 6

function defaultQuestlineForIntent(intent) {
  return QUICK_BUTTON_QUESTLINES[`quick-${intent.value}`] ?? ''
}

// Tagesfluss statt Intent-Reihenfolge: Start → Aufgaben → Bewegung →
// Ernährung → Skills → Abschluss → Hilfe.
const QUICK_BUTTON_INTENT_ORDER = [
  'wake',
  'task',
  'workout',
  'food',
  'skills',
  'sleep',
  'social',
  'help'
]

const DEFAULT_QUICK_BUTTONS = QUICK_BUTTON_INTENT_ORDER
  .map(value => STORYLINE_INTENTS.find(intent => intent.value === value))
  .filter(Boolean)
  .map(intent => ({
    id: `quick-${intent.value}`,
    label: intent.label,
    icon: intent.icon,
    questlineId: defaultQuestlineForIntent(intent)
  }))

function normalizeEntry(entry) {
  const now = Date.now()
  const kind = ['message', 'action', 'options', 'start'].includes(entry?.kind)
    ? entry.kind
    : 'message'

  return {
    id: entry?.id || crypto.randomUUID(),
    role: entry?.role === 'user' ? 'user' : 'narrator',
    text: String(entry?.text || ''),
    intent: String(entry?.intent || ''),
    // Gesetzt, wenn der Eintrag aus einem Questline-Inhalt stammt.
    questlineTitle: String(entry?.questlineTitle || ''),
    // Pro Öffnung der Storyline eine neue Session; alte Einträge haben
    // eine ältere (oder gar keine) ID.
    sessionId: String(entry?.sessionId || ''),
    // HTML-Inhalt (z. B. formatierte Hilfe) über RichTextView rendern.
    rich: entry?.rich === true,
    kind,
    // Dev-Einträge werden im User-Modus ausgeblendet.
    visibility: entry?.visibility === 'dev' ? 'dev' : 'user',
    // Herkunft aus dem Questline-Runner (für Duplikat-Schutz beim
    // Wiederöffnen der Storyline im Persistenz-Modus).
    sourceQuestlineId: String(entry?.sourceQuestlineId || ''),
    sourceBlockId: String(entry?.sourceBlockId || ''),
    // Pro Questline-Lauf; erlaubt das Entfernen eines unbenutzten Laufs.
    runId: String(entry?.runId || ''),
    options: Array.isArray(entry?.options)
      ? entry.options
        .map(option => ({
          title: String(option?.title || '').trim(),
          detail: String(option?.detail || '').trim()
        }))
        .filter(option => option.title)
      : [],
    at: Number.isFinite(entry?.at) ? entry.at : now
  }
}

function normalizeQuickButton(button) {
  return {
    id: button?.id || crypto.randomUUID(),
    label: String(button?.label || '').trim(),
    icon: String(button?.icon || 'mdi-circle-outline'),
    questlineId: String(button?.questlineId || '')
  }
}

function applyQuickButtonSeed(buttons) {
  const result = buttons.map(button => (
    !button.questlineId && QUICK_BUTTON_QUESTLINES[button.id]
      ? {...button, questlineId: QUICK_BUTTON_QUESTLINES[button.id]}
      : button
  ))

  const existingIds = new Set(result.map(button => button.id))

  for (const defaultButton of DEFAULT_QUICK_BUTTONS) {
    if (!existingIds.has(defaultButton.id)) {
      result.push({...defaultButton})
    }
  }

  return result
}

export const useStoreStoryline = defineStore(
  'storeStoryline',
  () => {

    // region STATE

    const history = ref([])
    const quickButtons = ref(DEFAULT_QUICK_BUTTONS.map(button => ({...button})))
    const viewMode = ref('user')
    // 'session' = pro Öffnen leeren, 'persist' = Verlauf behalten.
    const historyMode = ref('session')
    // Hinweis-Box "Dein Weg durch den Club" ein-/ausblenden.
    const showHint = ref(true)

    // Storyline-Narrator (Chat-Absender, Cover im Verlauf).
    const narratorName = ref(DEFAULT_STORYLINE_NARRATOR_NAME)
    const narratorImageUrl = ref(DEFAULT_STORYLINE_NARRATOR_IMAGE)
    const showNarratorImage = ref(true)

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.storyline)

      if (!stored) {
        return
      }

      let changed = false

      if (Array.isArray(stored.history)) {
        const entries = stored.history.map(normalizeEntry)
        // Begrüßungen sind UI-only und gehören nie in den gespeicherten
        // Verlauf – Altbestände werden hier einmalig entfernt.
        const historyWithoutGreetings = entries.filter(
          entry => !isStorylineWelcomeEntry(entry)
        )

        history.value = historyWithoutGreetings.slice(-MAX_HISTORY)

        if (historyWithoutGreetings.length !== entries.length) {
          changed = true
        }
      }

      viewMode.value = stored.viewMode === 'dev' ? 'dev' : 'user'
      historyMode.value = stored.historyMode === 'persist'
        ? 'persist'
        : 'session'

      const storedSeedVersion = Number(stored.quickButtonSeedVersion) || 0

      // Altbestand/fehlender Wert → Hinweis standardmäßig an.
      if (typeof stored.showHint === 'boolean') {
        showHint.value = stored.showHint
      } else {
        showHint.value = true
        changed = true
      }

      narratorName.value = typeof stored.narratorName === 'string'
        ? stored.narratorName.trim()
        : DEFAULT_STORYLINE_NARRATOR_NAME
      narratorImageUrl.value = typeof stored.narratorImageUrl === 'string'
        ? normalizeNarratorImageUrl(stored.narratorImageUrl)
        : DEFAULT_STORYLINE_NARRATOR_IMAGE
      showNarratorImage.value = stored.showNarratorImage !== false

      if (Array.isArray(stored.quickButtons)) {
        quickButtons.value = stored.quickButtons.map(normalizeQuickButton)

        if (storedSeedVersion < QUICK_BUTTON_SEED_VERSION) {
          quickButtons.value = applyQuickButtonSeed(quickButtons.value)
          changed = true
        }
      } else if (storedSeedVersion < QUICK_BUTTON_SEED_VERSION) {
        changed = true
      }

      if (changed) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.storyline, {
        schema: STORE_SCHEMA,
        quickButtonSeedVersion: QUICK_BUTTON_SEED_VERSION,
        history: history.value,
        quickButtons: quickButtons.value,
        viewMode: viewMode.value,
        historyMode: historyMode.value,
        showHint: showHint.value,
        narratorName: narratorName.value.trim(),
        narratorImageUrl: normalizeNarratorImageUrl(narratorImageUrl.value),
        showNarratorImage: showNarratorImage.value
      })
    }

    function resetStore() {
      history.value = []
      quickButtons.value = DEFAULT_QUICK_BUTTONS.map(button => ({...button}))
      viewMode.value = 'user'
      historyMode.value = 'session'
      showHint.value = true
      narratorName.value = DEFAULT_STORYLINE_NARRATOR_NAME
      narratorImageUrl.value = DEFAULT_STORYLINE_NARRATOR_IMAGE
      showNarratorImage.value = true
      saveStore()
    }

    async function replaceHistory(entries) {
      history.value = (Array.isArray(entries) ? entries : [])
        .map(normalizeEntry)
        .slice(-MAX_HISTORY)

      await saveStore()
    }

    function addEntry({
      role,
      text,
      intent = '',
      questlineTitle = '',
      kind = 'message',
      visibility = 'user',
      options = [],
      sourceQuestlineId = '',
      sourceBlockId = '',
      runId = '',
      sessionId = '',
      rich = false
    }) {
      const entry = normalizeEntry({
        role,
        text,
        intent,
        questlineTitle,
        kind,
        visibility,
        options,
        sourceQuestlineId,
        sourceBlockId,
        runId,
        sessionId,
        rich,
        at: Date.now()
      })

      history.value.push(entry)

      if (history.value.length > MAX_HISTORY) {
        history.value = history.value.slice(-MAX_HISTORY)
      }

      saveStore()

      return entry
    }

    function setViewMode(mode) {
      viewMode.value = mode === 'dev' ? 'dev' : 'user'
      saveStore()
    }

    function setHistoryMode(mode) {
      historyMode.value = mode === 'persist' ? 'persist' : 'session'
      saveStore()
    }

    function setShowHint(value) {
      showHint.value = value !== false
      saveStore()
    }

    function setNarratorName(value) {
      narratorName.value = String(value || '')
      saveStore()
    }

    function setNarratorImageUrl(value) {
      narratorImageUrl.value = String(value || '')
      saveStore()
    }

    function setShowNarratorImage(value) {
      showNarratorImage.value = value !== false
      saveStore()
    }

    function saveQuickButtons(buttons) {
      quickButtons.value = (Array.isArray(buttons) ? buttons : [])
        .map(normalizeQuickButton)

      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // Ein unbenutzter Questline-Lauf verschwindet aus dem Verlauf, sobald
    // der Runner ihn schließt. Der Listener lebt am Store, damit das auch
    // außerhalb der Storyline-Seite funktioniert.
    onStorylineEvent(event => {
      if (event?.type !== 'questline-abandoned' || !event.runId) {
        return
      }

      const nextHistory = history.value.filter(
        entry => entry.runId !== event.runId
      )

      if (nextHistory.length === history.value.length) {
        return
      }

      history.value = nextHistory
      saveStore()
    })

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      history,
      quickButtons,
      viewMode,
      historyMode,
      showHint,
      narratorName,
      narratorImageUrl,
      showNarratorImage,

      loadStore,
      saveStore,
      resetStore,
      replaceHistory,
      addEntry,
      saveQuickButtons,
      setViewMode,
      setHistoryMode,
      setShowHint,
      setNarratorName,
      setNarratorImageUrl,
      setShowNarratorImage
    }

    // endregion PUBLIC API
  }
)
