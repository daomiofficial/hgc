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

const QUICK_BUTTON_SEED_VERSION = 14

function defaultQuestlineForIntent(intent) {
  return QUICK_BUTTON_QUESTLINES[`quick-${intent.value}`] ?? ''
}

// 2×4-Raster: Zeile 1 = Tagesstart → Aufgaben → Bewegung → Ernährung,
// Zeile 2 = Abschluss → Skills → Social → Hilfe.
const QUICK_BUTTON_INTENT_ORDER = [
  'wake',
  'task',
  'workout',
  'food',
  'sleep',
  'skills',
  'social',
  'help'
]

const DEFAULT_QUICK_BUTTONS = QUICK_BUTTON_INTENT_ORDER
  .map(value => STORYLINE_INTENTS.find(intent => intent.value === value))
  .filter(Boolean)
  .map(intent => ({
    id: `quick-${intent.value}`,
    label: intent.label,
    subtitle: intent.subtitle || '',
    icon: intent.icon,
    questlineId: defaultQuestlineForIntent(intent)
  }))

function normalizeRewards(value) {
  if (!value || typeof value !== 'object') {
    return null
  }

  const count = key => Math.max(0, Number(value[key]) || 0)
  const triggers = Array.isArray(value.triggers)
    ? value.triggers
      .map(trigger => ({
        key: String(trigger?.key || ''),
        axis: String(trigger?.axis || ''),
        category: String(trigger?.category || ''),
        points: Math.max(0, Number(trigger?.points) || 0)
      }))
      .filter(trigger => trigger.key && trigger.points > 0)
      .slice(0, 3)
    : []

  return {
    xp: count('xp'),
    skillXp: count('skillXp'),
    mastery: count('mastery'),
    mastered: count('mastered'),
    points: count('points'),
    quests: count('quests'),
    minutes: count('minutes'),
    reps: count('reps'),
    sessions: count('sessions'),
    foodEntries: count('foodEntries'),
    recipeEntries: count('recipeEntries'),
    triggers,
    breakdown: {
      xp: Array.isArray(value.breakdown?.xp)
        ? value.breakdown.xp.filter(line => typeof line === 'string').slice(0, 12)
        : [],
      mastery: Array.isArray(value.breakdown?.mastery)
        ? value.breakdown.mastery
          .filter(line => typeof line === 'string')
          .slice(0, 12)
        : []
    },
    levelFrom: count('levelFrom'),
    levelTo: count('levelTo')
  }
}

function normalizeEntryTarget(target) {
  if (!target || typeof target !== 'object') {
    return null
  }

  const normalized = {
    route: String(target.route || ''),
    moduleType: String(target.moduleType || ''),
    moduleId: String(target.moduleId || ''),
    questlineId: String(target.questlineId || '')
  }

  if (
    !normalized.route &&
    !normalized.moduleType &&
    !normalized.questlineId
  ) {
    return null
  }

  return normalized
}

function normalizeTodayReview(value) {
  if (!value || typeof value !== 'object') {
    return null
  }

  const count = key => Math.max(0, Math.round(Number(value[key]) || 0))

  return {
    dateKey: String(value.dateKey || ''),
    xp: count('xp'),
    goalsDone: count('goalsDone'),
    goalsTotal: count('goalsTotal'),
    dailiesDone: count('dailiesDone'),
    dailiesTotal: count('dailiesTotal'),
    questsDone: count('questsDone'),
    questsTotal: count('questsTotal'),
    sleepMinutes: count('sleepMinutes')
  }
}

function normalizeEntry(entry) {
  const now = Date.now()
  const kind = [
    'message',
    'action',
    'options',
    'start',
    'rewards',
    'reward',
    'today-review'
  ].includes(entry?.kind)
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
    // Seite der Interaktion: `narrator` (Tools/Dialoge, links) oder
    // `user` (eigene Aktionen/Rewards, rechts). Nur für Ereigniszeilen.
    side: entry?.side === 'user' ? 'user' : 'narrator',
    // Optionales Sprungziel der Ereigniszeile (klickbar).
    target: normalizeEntryTarget(entry?.target),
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
    // Mini-Zusammenfassung dieses Laufs (nur bei kind === 'rewards').
    rewards: normalizeRewards(entry?.rewards),
    // Kompakte Belohnungs-Bubble (kind 'reward'): XP + erkannte Daten.
    xp: Math.max(0, Math.round(Number(entry?.xp) || 0)),
    details: String(entry?.details || ''),
    // Optionaler Verweis auf den Datensatz, der zu diesem Eintrag gehört
    // (z. B. Aktivitäts-ID einer Walk-Belohnung) – für gezieltes Löschen.
    refId: String(entry?.refId || ''),
    // Kompakter, read-only Tagesrückblick (kind === 'today-review').
    review: normalizeTodayReview(entry?.review),
    at: Number.isFinite(entry?.at) ? entry.at : now
  }
}

function normalizeQuickButton(button) {
  return {
    id: button?.id || crypto.randomUUID(),
    label: String(button?.label || '').trim(),
    subtitle: String(button?.subtitle || '').trim(),
    icon: String(button?.icon || 'mdi-circle-outline'),
    questlineId: String(button?.questlineId || '')
  }
}

const QUICK_BUTTON_SUBTITLES = Object.fromEntries(
  STORYLINE_INTENTS.map(intent => [
    `quick-${intent.value}`,
    String(intent.subtitle || '').trim()
  ])
)

const QUICK_BUTTON_REWRITES = {
  'quick-wake': {
    label: {from: 'Tagesanfang', to: 'Erwachen'},
    subtitle: {from: 'Routine starten', to: 'Tagesstart'},
    // MDI 7.4.47 (Quasar `mdi-v7`) kennt kein `weather-sunrise`; ältere
    // Seeds haben das Glyph aber schon gespeichert. Beide Altwerte auf ein
    // vorhandenes Icon umstellen, sonst bleibt der Button ohne Symbol.
    icon: {
      from: ['mdi-weather-sunset-up', 'mdi-weather-sunrise'],
      to: 'mdi-weather-sunset'
    }
  },
  'quick-sleep': {
    label: {from: 'Sleep', to: 'Schlafen'},
    subtitle: {from: 'Tag abschließen', to: 'Tagessende'}
  },
  'quick-task': {
    subtitle: {from: 'Fokus finden', to: 'Heutiger Fokus'},
    icon: {
      from: 'mdi-format-list-checks',
      to: 'mdi-checkbox-marked-circle-auto-outline'
    }
  },
  'quick-food': {
    subtitle: {from: 'Mahlzeit planen', to: 'Mahlzeit eintragen'}
  },
  'quick-skills': {
    subtitle: {from: 'Tree öffnen', to: 'Fähigkeiten'}
  }
}

function applyQuickButtonSeed(buttons, {addMissing = true} = {}) {
  const result = buttons.map(button => {
    let next = button

    if (!next.questlineId && QUICK_BUTTON_QUESTLINES[next.id]) {
      next = {...next, questlineId: QUICK_BUTTON_QUESTLINES[next.id]}
    }

    const rewrite = QUICK_BUTTON_REWRITES[next.id]

    if (rewrite?.label && next.label === rewrite.label.from) {
      next = {...next, label: rewrite.label.to}
    }

    if (rewrite?.icon) {
      const sources = Array.isArray(rewrite.icon.from)
        ? rewrite.icon.from
        : [rewrite.icon.from]

      if (sources.includes(next.icon)) {
        next = {...next, icon: rewrite.icon.to}
      }
    }

    if (
      rewrite?.subtitle &&
      (!next.subtitle || next.subtitle === rewrite.subtitle.from)
    ) {
      next = {...next, subtitle: rewrite.subtitle.to}
    }

    if (!next.subtitle && QUICK_BUTTON_SUBTITLES[next.id]) {
      next = {...next, subtitle: QUICK_BUTTON_SUBTITLES[next.id]}
    }

    return next
  })

  // 2×4-Reihenfolge der acht Standard-Buttons durchsetzen: Zeile 1
  // Erwachen/Task/Workout/Food, Zeile 2 Schlafen/Skills/Social/Hilfe.
  // Eigene Buttons bleiben in ihrer Reihenfolge dahinter. Läuft nur bei
  // einem Seed-Versionssprung, manuelles Sortieren bleibt dazwischen erhalten.
  const byId = new Map(result.map(button => [button.id, button]))
  const ordered = DEFAULT_QUICK_BUTTONS
    .map(button => byId.get(button.id))
    .filter(Boolean)
  const extras = result.filter(
    button => !DEFAULT_QUICK_BUTTONS.some(item => item.id === button.id)
  )

  result.splice(0, result.length, ...ordered, ...extras)

  if (!addMissing) {
    return result
  }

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
    /*
     * Laufzeit-Session der Website: bleibt beim Seitenwechsel erhalten und
     * endet erst mit einem Reload / einer neuen Browser-Instanz. `session`-
     * Modus zeigt damit alles seit dem letzten Laden – nicht seit dem
     * letzten Öffnen der Storyline.
     */
    const sessionId = crypto.randomUUID()
    // 'session' = seit Seiten-Reload, 'persist' = gesamten Verlauf zeigen.
    const historyMode = ref('session')
    // Anzeigerichtung der Historie: 'bottom' (neueste unten, Default) oder
    // 'top' (neueste zuerst oben, Verlauf schiebt sich nach unten).
    const historyOrder = ref('bottom')
    // Hinweis-Box "Dein Weg durch den Club" ein-/ausblenden.
    const showHint = ref(true)
    // Begrüßungs-Nachricht dauerhaft ausblenden (User-First-Hinweis).
    const welcomeHidden = ref(false)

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
      historyOrder.value = stored.historyOrder === 'top' ? 'top' : 'bottom'

      const storedSeedVersion = Number(stored.quickButtonSeedVersion) || 0

      // Altbestand/fehlender Wert → Hinweis standardmäßig an.
      if (typeof stored.showHint === 'boolean') {
        showHint.value = stored.showHint
      } else {
        showHint.value = true
        changed = true
      }

      welcomeHidden.value = stored.welcomeHidden === true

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
          quickButtons.value = applyQuickButtonSeed(quickButtons.value, {
            addMissing: storedSeedVersion < 6
          })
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
        historyOrder: historyOrder.value,
        showHint: showHint.value,
        welcomeHidden: welcomeHidden.value,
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
      historyOrder.value = 'bottom'
      showHint.value = true
      welcomeHidden.value = false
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
      side = 'narrator',
      target = null,
      options = [],
      sourceQuestlineId = '',
      sourceBlockId = '',
      runId = '',
      sessionId = '',
      rich = false,
      rewards = null,
      xp = 0,
      details = '',
      refId = '',
      review = null
    }) {
      const entry = normalizeEntry({
        role,
        text,
        intent,
        questlineTitle,
        kind,
        visibility,
        side,
        target,
        options,
        sourceQuestlineId,
        sourceBlockId,
        runId,
        sessionId,
        rich,
        rewards,
        xp,
        details,
        refId,
        review,
        at: Date.now()
      })

      history.value.push(entry)

      if (history.value.length > MAX_HISTORY) {
        history.value = history.value.slice(-MAX_HISTORY)
      }

      saveStore()

      return entry
    }

    /**
     * Legt den Tagesrückblick für ein Datum ab bzw. aktualisiert ihn.
     * Pro Tag gibt es genau einen Eintrag; er rückt beim erneuten Öffnen
     * ans Ende der aktuellen Session und bleibt read-only.
     */
    function upsertTodayReview(payload) {
      const review = normalizeTodayReview(payload)

      if (!review?.dateKey) {
        return null
      }

      history.value = history.value.filter(entry => !(
        entry.kind === 'today-review' &&
        entry.review?.dateKey === review.dateKey
      ))

      const entry = normalizeEntry({
        role: 'narrator',
        text: '',
        kind: 'today-review',
        sessionId,
        review,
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

    /**
     * Anzeigerichtung der Historie (Default 'bottom').
     *
     * @param {'bottom'|'top'} value
     */
    function setHistoryOrder(value) {
      historyOrder.value = value === 'top' ? 'top' : 'bottom'
      saveStore()
    }

    function setShowHint(value) {
      showHint.value = value !== false
      saveStore()
    }

    /**
     * Blendet die Begrüßung dauerhaft aus (User-First-Hinweis); bleibt
     * über Neustarts/Reloads weg, bis der Store zurückgesetzt wird.
     *
     * @param {boolean} value
     */
    function setWelcomeHidden(value) {
      welcomeHidden.value = value === true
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

    function removeEntry(id) {
      const next = history.value.filter(entry => entry.id !== id)

      if (next.length === history.value.length) {
        return false
      }

      history.value = next
      saveStore()

      return true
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
      sessionId,
      historyMode,
      historyOrder,
      showHint,
      welcomeHidden,
      narratorName,
      narratorImageUrl,
      showNarratorImage,

      loadStore,
      saveStore,
      resetStore,
      replaceHistory,
      addEntry,
      upsertTodayReview,
      removeEntry,
      saveQuickButtons,
      setViewMode,
      setHistoryMode,
      setHistoryOrder,
      setShowHint,
      setWelcomeHidden,
      setNarratorName,
      setNarratorImageUrl,
      setShowNarratorImage
    }

    // endregion PUBLIC API
  }
)
