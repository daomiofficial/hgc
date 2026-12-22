/**
 * -------------------------------------------------------------------------
 * Questlines Store
 *
 * Beschreibung:
 * Verwaltet die Session-Questlines des Nutzers (Demo).
 *
 * Ein Questline-Objekt:
 * {
 *   id, title, trigger, manualGroup: 'seed' | 'user', active, lastRunAt,
 *   intervalMinutes, timeOfDay, timeWindowMinutes,
 *   timeWindowBeforeMinutes, timeWindowAfterMinutes, dynamicWakeWindow,
 *   narratorMode: 'default' | 'narrator',
 *   narratorImageUrl,
 *   narratorName,
 *   nextSound, backgroundMusic,
 *   blocks: [{id, type: 'text', text, imageUrl, createdAt, updatedAt}],
 *   actions: [{id, title, trigger, target, …}],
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
  normalizeQuestlineIntervalMinutes,
  normalizeQuestlineTimeOfDay,
  normalizeQuestlineTimeWindowMinutes,
  normalizeQuestlineWindowAfterMinutes,
  normalizeQuestlineWindowBeforeMinutes,
  QUESTLINE_TRIGGERS
} from '@/data/questlines/questlineTriggers'
import {
  normalizeNarratorImageUrl,
  normalizeQuestlineNarratorMode
} from '@/data/questlines/questlineNarratorModes'
import {
  QUESTLINE_BACKGROUND_MUSIC_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {
  DAILY_START_QUESTLINE_SEED_ID,
  DAYTIME_OFFER_QUESTLINE_SEED_ID,
  FOOD_QUESTLINE_SEED_ID,
  HELP_QUESTLINE_SEED_ID,
  MAX_SEED_RESPONSES_PER_BLOCK,
  QUESTLINE_SEED_CONTENT_VERSION,
  QUESTLINE_SEEDS,
  QUESTLINE_SEED_VERSION,
  QUEST_REMINDER_QUESTLINE_SEED_ID,
  SKILLS_QUESTLINE_SEED_ID,
  SLEEP_QUESTLINE_SEED_ID,
  STORYLINE_KEEPER_QUESTLINE_SEED_ID,
  TASK_QUESTLINE_SEED_ID,
  WAKE_QUESTLINE_SEED_ID,
  WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID,
  WORKOUT_QUESTLINE_SEED_ID
} from '@/data/questlines/seedQuestlines'
import {
  QUESTLINE_SEEDS_V17
} from '@/data/questlines/seedQuestlinesV17'
import {
  DEFAULT_QUESTLINE_RESPONSE_TRIGGER,
  LEGACY_RESPONSE_TRIGGER_TARGETS,
  normalizeQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {
  normalizeResponseSubsection,
  normalizeResponseTarget
} from '@/data/questlines/questlineResponseSchema'

// Interne Datenform des Stores (nicht der Envelope-SchemaVersion).
const STORE_SCHEMA = 1

// Seed-IDs: Nur sie landen standardmäßig im Bereich „Standard-Schnellzugriffe“.
const SEED_QUESTLINE_IDS = new Set(QUESTLINE_SEEDS.map(seed => seed.id))

const MANUAL_GROUPS = ['seed', 'user']

/**
 * Bereich für manuelle Questlines: `seed` (ausgeliefert) oder `user` (eigen).
 * Fehlt der Wert (Altbestand), entscheidet die Seed-ID. Nur relevant, solange
 * `trigger === 'manual'`; beim Verschieben in „Regelmäßig“ bleibt der Wert
 * erhalten, damit ein späterer Wechsel zurück an die alte Stelle führt.
 */
function normalizeManualGroup(value, id) {
  if (MANUAL_GROUPS.includes(value)) {
    return value
  }

  return SEED_QUESTLINE_IDS.has(id) ? 'seed' : 'user'
}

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

function normalizeResponse(response) {
  const rawTrigger = response?.trigger
  const rawTargetValue = String(response?.target ?? '').trim()

  // Ganz alte Daten: `open-skilltree` war früher ein fester Verweis auf die
  // Skilltree-Übersicht (ohne Ziel). Seit 21.11.2026 ist der Wert ein echter
  // Trigger mit Tree-ID als Ziel; Daten ohne Ziel bleiben die Übersicht.
  const isLegacySkillTree =
    rawTrigger === 'open-skilltree' && rawTargetValue === ''

  const trigger = isLegacySkillTree
    ? 'open-route'
    : normalizeQuestlineResponseTrigger(rawTrigger)
  const legacyTarget = LEGACY_RESPONSE_TRIGGER_TARGETS[rawTrigger] ?? ''
  const rawTarget = isLegacySkillTree
    ? '/skill-tree'
    : String(response?.target ?? legacyTarget).trim()

  const target = normalizeResponseTarget(trigger, rawTarget)

  // Subsection: Tree-Scope bei Vorschlägen oder Route-Subsection.
  const subsection = normalizeResponseSubsection(
    trigger,
    target,
    response?.subsection
  )

  return {
    id: response?.id || crypto.randomUUID(),
    title: String(response?.title || '').trim(),
    trigger,
    target,
    // Optionaler Verweis auf einen anderen Block (Sprung/Loop). Der
    // reguläre Unterdialog steht in `block.parentResponseId`; leer =
    // auf dem aktuellen Block bleiben bzw. beim `next`-Trigger weiter.
    nextBlockId: String(response?.nextBlockId || '').trim(),
    // Optionales konkretes Modul (bevorzugt vor dem Typ-Fallback)
    moduleId: trigger === 'open-rlg-module'
      ? String(response?.moduleId || '').trim()
      : '',
    subsection,
    // Narrator nach der Aktion offen lassen (Default); explizit `true`
    // schließt ihn weiterhin.
    closeNarrator: response?.closeNarrator === true,
    // Nur für `track-sleep`: Sleep-Modul nach dem Erfassen öffnen.
    openModule: trigger === 'track-sleep' && response?.openModule === true
  }
}

function normalizeBlock(block) {
  const now = Date.now()

  return {
    id: block.id || crypto.randomUUID(),
    // Vorerst gibt es nur Text-Blöcke – weitere Typen können folgen.
    type: 'text',
    // Kurzer Titel für Listen/Baum; leer = erste Textzeile.
    title: String(block.title || '').trim(),
    text: String(block.text || ''),
    // Optionales Bild nur für diesen Schritt; leer = Questline-Bild.
    imageUrl: normalizeNarratorImageUrl(block.imageUrl),
    // Eltern-Antwort im Hierarchie-Baum. Leer = Wurzel-Ebene.
    parentResponseId: String(block.parentResponseId || '').trim(),
    // „Weiter“-Verhalten: auto = nächster Geschwister-Dialog,
    // end = beenden, block = Verweis auf nextBlockId.
    nextMode: ['auto', 'end', 'block'].includes(block.nextMode)
      ? block.nextMode
      : 'auto',
    nextBlockId: String(block.nextBlockId || '').trim(),
    // Antwortmöglichkeiten unter dem Text (Titel + Trigger).
    responses: Array.isArray(block.responses)
      ? block.responses.map(normalizeResponse)
      : [],
    createdAt: normalizeTimestamp(block.createdAt, now),
    updatedAt: normalizeTimestamp(block.updatedAt, now)
  }
}

/**
 * Seeds liefern pro Block höchstens fünf Antworten. Nutzer-Inhalte bleiben
 * unberührt; die Grenze gilt nur beim Einspielen der Seed-Blöcke.
 */
function normalizeSeedBlocks(seed) {
  return (seed.blocks ?? []).map(block => normalizeBlock({
    ...block,
    responses: (block.responses ?? []).slice(
      0,
      MAX_SEED_RESPONSES_PER_BLOCK
    )
  }))
}

function normalizeQuestline(questline) {
  const now = Date.now()
  const id = questline.id || crypto.randomUUID()
  const trigger = normalizeTrigger(questline.trigger)

  // Altbestand: Früher gab es nur `introSound` (+ Loop). Der Song (Moments)
  // wird zur Background Music, der kurze Button-Sound zum Next Dialog Sound.
  const legacyIntroSound = normalizeQuestlineSoundUrl(questline.introSound)
  const legacyBackgroundMusic = QUESTLINE_BACKGROUND_MUSIC_OPTIONS.some(
    option => option.value !== '' && option.value === legacyIntroSound
  )
    ? legacyIntroSound
    : ''

  return {
    id,
    title: String(questline.title || '').trim(),
    trigger,
    // UI-Bereich für manuelle Questlines (seed/user); bei getriggerten
    // Questlines nur ein gemerkter Rückkehrwert.
    manualGroup: normalizeManualGroup(questline.manualGroup, id),
    // Konfiguration für `interval` und `time-window`; wird auch bei anderen
    // Triggern mitgeführt, damit ein Wechsel die Werte nicht verliert.
    intervalMinutes: normalizeQuestlineIntervalMinutes(questline.intervalMinutes),
    timeOfDay: normalizeQuestlineTimeOfDay(questline.timeOfDay),
    timeWindowMinutes: normalizeQuestlineTimeWindowMinutes(
      questline.timeWindowMinutes
    ),
    // Vor-/Nachlauf des manuellen Zeitfensters (auch Fallback des
    // dynamischen Morgenfensters); Altbestand fällt auf Defaults bzw.
    // `timeWindowMinutes` zurück.
    timeWindowBeforeMinutes: normalizeQuestlineWindowBeforeMinutes(
      questline.timeWindowBeforeMinutes
    ),
    timeWindowAfterMinutes: normalizeQuestlineWindowAfterMinutes(
      questline.timeWindowAfterMinutes,
      questline.timeWindowMinutes
    ),
    // Nur bei `trigger: 'time-window'` relevant: ±3 h um die dynamische
    // Median-Aufstehzeit statt manuellem Fenster (Default aus).
    dynamicWakeWindow: questline.dynamicWakeWindow === true,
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
    // Start nach einem Seitenwechsel: 'mini' (Kompaktleiste, Default) oder
    // 'full' (aufgeklappter Dialog).
    pageStartMode: questline.pageStartMode === 'full' ? 'full' : 'mini',
    // Darstellung des Narrators: klassischer Bottom-Dialog oder frei
    // schwebende Bubble („Freiflug").
    presentation: questline.presentation === 'bubble' ? 'bubble' : 'dialog',
    narratorImageUrl: normalizeNarratorImageUrl(questline.narratorImageUrl),
    // Optionaler Anzeigename des Sprechers; leer = kein Name in der Blase.
    narratorName: String(questline.narratorName || '').trim(),
    // Kurzer Sound beim Wechsel zum nächsten Text (leer = aus).
    nextSound: questline.nextSound !== undefined
      ? normalizeQuestlineSoundUrl(questline.nextSound)
      : (legacyIntroSound && !legacyBackgroundMusic ? legacyIntroSound : ''),
    // Song, der während der Questline im Hintergrund looped (leer = aus).
    backgroundMusic: questline.backgroundMusic !== undefined
      ? normalizeQuestlineSoundUrl(questline.backgroundMusic)
      : legacyBackgroundMusic,
    // Aktionen ohne Dialog: Antwort-Buttons auf Questline-Ebene. Sie werden
    // im Narrator zusätzlich zu den Block-Antworten angezeigt und brauchen
    // keinen Block als Überpunkt (Weg A, 26.11.2026).
    actions: Array.isArray(questline.actions)
      ? questline.actions.map(normalizeResponse)
      : [],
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
export function createTextBlock(text = '', title = '', parentResponseId = '') {
  const now = Date.now()

  return {
    id: crypto.randomUUID(),
    type: 'text',
    title: String(title || '').trim(),
    text: String(text || ''),
    imageUrl: '',
    parentResponseId: String(parentResponseId || '').trim(),
    nextMode: 'auto',
    nextBlockId: '',
    responses: [],
    createdAt: now,
    updatedAt: now
  }
}

/**
 * Erzeugt eine neue Antwortmöglichkeit mit Default-Trigger.
 */
export function createResponse() {
  return {
    id: crypto.randomUUID(),
    title: '',
    trigger: DEFAULT_QUESTLINE_RESPONSE_TRIGGER,
    target: '',
    nextBlockId: '',
    moduleId: '',
    subsection: '',
    closeNarrator: false,
    openModule: false
  }
}

/**
 * Content-Version 2: Der Workout-Seed bestand bisher nur aus einem
 * Platzhalter-Block. Er wird einmalig durch die echten Einstiegs-Blöcke
 * ersetzt – aber nur, solange der Nutzer ihn nicht angefasst hat.
 */
function upgradeWorkoutSeedContent(questlines) {
  const workout = questlines.find(
    questline => questline.id === WORKOUT_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    questlineSeed => questlineSeed.id === WORKOUT_QUESTLINE_SEED_ID
  )

  if (!workout || !seed) {
    return false
  }

  const index = workout.blocks.findIndex(
    block =>
      block.id === WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID &&
      block.responses.length === 0 &&
      block.text.includes('Platzhalter')
  )

  if (index === -1) {
    return false
  }

  workout.blocks.splice(
    index,
    1,
    ...normalizeSeedBlocks(seed)
  )

  return true
}

/**
 * Content-Version 3: Skilltree-Antworten des Workout-Seeds zeigen direkt
 * auf den Strength-Tree – nur solange der Nutzer Titel und Ziel nicht
 * verändert hat.
 */
function upgradeWorkoutSkilltreeLinks(questlines) {
  const workout = questlines.find(
    questline => questline.id === WORKOUT_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    questlineSeed => questlineSeed.id === WORKOUT_QUESTLINE_SEED_ID
  )

  if (!workout || !seed) {
    return false
  }

  let changed = false

  for (const seedBlock of seed.blocks ?? []) {
    for (const seedResponse of seedBlock.responses ?? []) {
      if (!seedResponse.subsection) {
        continue
      }

      for (const block of workout.blocks) {
        const existing = (block.responses ?? []).find(
          response => response.id === seedResponse.id
        )

        if (
          existing &&
          !existing.subsection &&
          existing.trigger === 'open-route' &&
          existing.target === seedResponse.target &&
          existing.title === seedResponse.title
        ) {
          existing.subsection = seedResponse.subsection
          changed = true
        }
      }
    }
  }

  return changed
}

const PLACEHOLDER_SEED_IDS = [
  TASK_QUESTLINE_SEED_ID,
  FOOD_QUESTLINE_SEED_ID,
  SKILLS_QUESTLINE_SEED_ID
]

/**
 * Content-Version 4: Task, Food und Skills waren bisher nur Platzhalter.
 * Unveränderte Platzhalter-Blöcke werden durch den jeweiligen Seed-Inhalt
 * ersetzt; Nutzer-Edits bleiben unangetastet.
 */
function upgradePlaceholderSeedContent(questlines) {
  let changed = false

  for (const seedId of PLACEHOLDER_SEED_IDS) {
    const questline = questlines.find(item => item.id === seedId)
    const seed = QUESTLINE_SEEDS.find(item => item.id === seedId)

    if (!questline || !seed) {
      continue
    }

    const index = questline.blocks.findIndex(
      block =>
        block.responses.length === 0 &&
        block.text.includes('Platzhalter')
    )

    if (index === -1) {
      continue
    }

    questline.blocks.splice(
      index,
      1,
      ...normalizeSeedBlocks(seed)
    )

    changed = true
  }

  return changed
}

/**
 * Content-Version 4: Workout bekommt zusätzlich den Morning-Flow-Einstieg.
 * Wird nur ergänzt, solange der Seed-Aufbau (Builder-Antwort) intakt ist.
 */
function upgradeWorkoutMorningFlowResponse(questlines) {
  const workout = questlines.find(
    questline => questline.id === WORKOUT_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    questlineSeed => questlineSeed.id === WORKOUT_QUESTLINE_SEED_ID
  )

  if (!workout || !seed) {
    return false
  }

  const seedResponse = seed.blocks
    .flatMap(block => block.responses ?? [])
    .find(
      response => response.id === 'questline-seed-workout-response-morning-flow'
    )

  const block = workout.blocks.find(
    item => item.id === 'questline-seed-workout-intro'
  )

  if (!seedResponse || !block) {
    return false
  }

  const builderIndex = block.responses.findIndex(
    response => response.id === 'questline-seed-workout-response-builder'
  )

  if (
    builderIndex === -1 ||
    block.responses.some(response => response.id === seedResponse.id)
  ) {
    return false
  }

  block.responses.splice(
    builderIndex + 1,
    0,
    normalizeResponse(seedResponse)
  )

  return true
}

/**
 * Content-Version 40: Tagesanfang komplett neu (Aufwachzeit-Fenster,
 * Guten-Morgen-Dialog, Sleep-Modul, Tagesstruktur-Erinnerung).
 *
 * Bestehende Questline wird ersetzt, sofern sie noch existiert – bewusst
 * auch bei eigenen Texten, weil der Ablauf ein neues Gerüst braucht.
 * Gelöschte Seeds bleiben gelöscht (kein Eintrag ⇒ nichts passiert).
 */
function upgradeDailyStartSeed(questlines) {
  const seed = QUESTLINE_SEEDS.find(
    entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
  )

  if (!seed) {
    return
  }

  const existing = questlines.find(
    entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
  )

  if (!existing) {
    return
  }

  // Schon der neue Aufbau? Dann nichts anfassen.
  const alreadyNew = (existing.blocks ?? []).some(
    block => block.id === 'questline-seed-daily-start-greeting'
  )

  if (alreadyNew) {
    return
  }

  existing.title = seed.title
  existing.trigger = seed.trigger
  existing.presentation = seed.presentation
  existing.timeWindowBeforeMinutes = seed.timeWindowBeforeMinutes
  existing.timeWindowAfterMinutes = seed.timeWindowAfterMinutes
  existing.blocks = normalizeSeedBlocks(seed)
  existing.updatedAt = Date.now()
}

/**
 * Content-Version 5: Tagesanfang und Sleep bekommen den Sprung ins
 * Sleep-Modul. Wird nur bei intaktem Seed-Aufbau ergänzt.
 */
function upgradeWakeSleepModuleResponses(questlines) {
  const cases = [
    {
      questlineId: WAKE_QUESTLINE_SEED_ID,
      blockId: 'questline-seed-wake-intro',
      anchorId: 'questline-seed-wake-response-food',
      responseId: 'questline-seed-wake-response-sleep-module'
    },
    {
      questlineId: SLEEP_QUESTLINE_SEED_ID,
      blockId: 'questline-seed-sleep-intro',
      anchorId: 'questline-seed-sleep-response-food',
      responseId: 'questline-seed-sleep-response-sleep-module'
    }
  ]

  let changed = false

  for (const entry of cases) {
    const questline = questlines.find(item => item.id === entry.questlineId)
    const seed = QUESTLINE_SEEDS.find(item => item.id === entry.questlineId)
    const block = questline?.blocks.find(item => item.id === entry.blockId)
    const seedResponse = seed?.blocks
      .flatMap(item => item.responses ?? [])
      .find(item => item.id === entry.responseId)

    if (
      !block ||
      !seedResponse ||
      block.responses.some(item => item.id === entry.responseId)
    ) {
      continue
    }

    const anchorIndex = block.responses.findIndex(
      item => item.id === entry.anchorId
    )

    if (anchorIndex === -1) {
      continue
    }

    block.responses.splice(
      anchorIndex + 1,
      0,
      normalizeResponse(seedResponse)
    )

    changed = true
  }

  return changed
}

/**
 * Content-Version 6: Tagesanfang und Sleep erfassen „Aufwachen" bzw.
 * „Schlafen" direkt im Sleep-Store statt nur das Modul zu öffnen. Nur
 * unveränderte v5-Modul-Antworten werden umgestellt.
 */
function upgradeWakeSleepTrackingResponses(questlines) {
  let changed = false

  for (const questlineId of [WAKE_QUESTLINE_SEED_ID, SLEEP_QUESTLINE_SEED_ID]) {
    const questline = questlines.find(item => item.id === questlineId)
    const seed = QUESTLINE_SEEDS.find(item => item.id === questlineId)

    if (!questline || !seed) {
      continue
    }

    for (const seedBlock of seed.blocks ?? []) {
      const block = questline.blocks.find(item => item.id === seedBlock.id)

      if (!block) {
        continue
      }

      for (const seedResponse of seedBlock.responses ?? []) {
        if (seedResponse.trigger !== 'track-sleep') {
          continue
        }

        const existing = block.responses.find(
          item => item.id === seedResponse.id
        )

        if (
          !existing ||
          existing.trigger !== 'open-rlg-module' ||
          existing.target !== 'sleep' ||
          existing.title !== seedResponse.title
        ) {
          continue
        }

        existing.trigger = seedResponse.trigger
        existing.target = seedResponse.target
        existing.openModule = seedResponse.openModule === true
        changed = true
      }
    }
  }

  return changed
}

/**
 * Content-Version 7: „Aufwachen erfassen"/„Schlafen gehen" stehen oben und
 * öffnen nach dem Erfassen immer das Sleep-Modul. Nur unveränderte
 * Tracking-Antworten werden verschoben/angepasst.
 */
function upgradeSleepTrackingResponseOrder(questlines) {
  const responseIds = [
    {
      questlineId: WAKE_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-wake-response-sleep-module'
    },
    {
      questlineId: SLEEP_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-sleep-response-sleep-module'
    }
  ]

  let changed = false

  for (const entry of responseIds) {
    const questline = questlines.find(item => item.id === entry.questlineId)
    const seed = QUESTLINE_SEEDS.find(item => item.id === entry.questlineId)
    const seedResponse = seed?.blocks
      .flatMap(block => block.responses ?? [])
      .find(response => response.id === entry.responseId)

    if (!questline || !seedResponse) {
      continue
    }

    const block = questline.blocks.find(
      item => (item.responses ?? []).some(
        response => response.id === entry.responseId
      )
    )

    if (!block) {
      continue
    }

    const index = block.responses.findIndex(
      response => response.id === entry.responseId
    )
    const existing = block.responses[index]

    if (
      existing.trigger !== 'track-sleep' ||
      existing.target !== seedResponse.target ||
      existing.title !== seedResponse.title
    ) {
      continue
    }

    if (existing.openModule !== true) {
      existing.openModule = true
      changed = true
    }

    if (index > 0) {
      block.responses.splice(index, 1)
      block.responses.unshift(existing)
      changed = true
    }
  }

  return changed
}

/**
 * Content-Version 8: Die „Später“-Buttons entfallen – der Narrator bietet
 * bereits standardmäßig „Schließen“. Nur unveränderte Seed-Antworten werden
 * entfernt.
 */
function removeSeedLaterResponses(questlines) {
  const cases = [
    {
      questlineId: WAKE_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-wake-response-later'
    },
    {
      questlineId: TASK_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-task-response-later'
    },
    {
      questlineId: WORKOUT_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-workout-response-later'
    },
    {
      questlineId: FOOD_QUESTLINE_SEED_ID,
      responseId: 'questline-seed-food-response-later'
    }
  ]

  let changed = false

  for (const entry of cases) {
    const questline = questlines.find(item => item.id === entry.questlineId)

    if (!questline) {
      continue
    }

    const block = questline.blocks.find(
      item => (item.responses ?? []).some(
        response => response.id === entry.responseId
      )
    )

    if (!block) {
      continue
    }

    const existing = block.responses.find(
      response => response.id === entry.responseId
    )

    if (
      existing?.title !== 'Später' ||
      existing.trigger !== 'close' ||
      existing.target !== ''
    ) {
      continue
    }

    block.responses = block.responses.filter(
      response => response.id !== entry.responseId
    )
    changed = true
  }

  return changed
}

/**
 * Content-Version 9: Die Hilfe-Questline ist eine reine Info-Nachricht und
 * braucht keine Antwort-Buttons. Nur die bekannten Seed-Antworten werden
 * entfernt; eigene Antworten bleiben erhalten.
 */
function removeHelpSeedResponses(questlines) {
  const questline = questlines.find(
    item => item.id === HELP_QUESTLINE_SEED_ID
  )

  const block = questline?.blocks.find(
    item => item.id === 'questline-seed-help-block'
  )

  if (!block) {
    return false
  }

  const seedResponseIds = new Set([
    'questline-seed-help-response-questlines',
    'questline-seed-help-response-system-map',
    'questline-seed-help-response-tools-test',
    'questline-seed-help-response-close'
  ])

  const nextResponses = block.responses.filter(
    response => !seedResponseIds.has(response.id)
  )

  if (nextResponses.length === block.responses.length) {
    return false
  }

  block.responses = nextResponses

  return true
}

/**
 * Content-Version 10: Der Task-Seed bekommt einen dreiteiligen Gesprächs-
 * fluss mit mehr Antworten. Ersetzt nur den unveränderten v9-Seed oder
 * einen komplett leeren Task; Nutzer-Edits bleiben stehen.
 */
function upgradeTaskSeedContent(questlines) {
  const questline = questlines.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []
  const sameResponseIds = (block, ids) => {
    const actual = (block.responses ?? [])
      .map(response => response.id)
      .sort()
    const expected = [...ids].sort()

    return actual.length === expected.length &&
      actual.every((id, index) => id === expected[index])
  }
  const isEmpty = blocks.length === 0 || blocks.every(
    block =>
      !String(block.text ?? '').trim() &&
      (block.responses?.length ?? 0) === 0
  )
  const isOldSeed =
    blocks.length === 2 &&
    blocks[0]?.id === 'questline-seed-task-block' &&
    blocks[1]?.id === 'questline-seed-task-plan' &&
    String(blocks[0]?.text ?? '').includes('Was steht heute an?') &&
    String(blocks[1]?.text ?? '').includes('Priorisiere drei Dinge') &&
    sameResponseIds(blocks[0], [
      'questline-seed-task-response-rlg',
      'questline-seed-task-response-challenges',
      'questline-seed-task-response-plan'
    ]) &&
    sameResponseIds(blocks[1], [
      'questline-seed-task-response-tasks',
      'questline-seed-task-response-workout',
      'questline-seed-task-response-food',
      'questline-seed-task-response-done'
    ])

  if (!isEmpty && !isOldSeed) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)

  return true
}

/**
 * Content-Version 11: Seed-Antworten lassen den Narrator nach dem Öffnen
 * offen. Nur unveränderte Seed-Antworten (Titel/Trigger/Ziel) werden
 * angepasst; eigene Antworten behalten ihre Wahl.
 */
function upgradeSeedNarratorStayOpen(questlines) {
  const relevantTriggers = new Set([
    'open-route',
    'open-skilltree',
    'track-sleep'
  ])
  let changed = false

  for (const seed of QUESTLINE_SEEDS) {
    const questline = questlines.find(item => item.id === seed.id)

    if (!questline) {
      continue
    }

    const responses = questline.blocks.flatMap(block => block.responses ?? [])

    for (const seedBlock of seed.blocks ?? []) {
      for (const seedResponse of seedBlock.responses ?? []) {
        if (!relevantTriggers.has(seedResponse.trigger)) {
          continue
        }

        const existing = responses.find(
          response => response.id === seedResponse.id
        )

        if (
          existing &&
          existing.closeNarrator === true &&
          existing.trigger === seedResponse.trigger &&
          existing.target === seedResponse.target &&
          existing.title === seedResponse.title
        ) {
          existing.closeNarrator = false
          changed = true
        }
      }
    }
  }

  return changed
}

/**
 * Content-Version 12: Wake bekommt den RLG-Folgeblock; die unveränderte
 * "Tagesplan öffnen"-Antwort springt dorthin.
 */
function upgradeWakeRlgFollowUp(questlines) {
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )
  const introSeed = seed?.blocks?.find(
    block => block.id === 'questline-seed-wake-intro'
  )
  const infoSeed = seed?.blocks?.find(
    block => block.id === 'questline-seed-wake-rlg-info'
  )
  const questline = questlines.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )

  if (!introSeed || !infoSeed || !questline) {
    return false
  }

  let changed = false

  if (!questline.blocks.some(block => block.id === infoSeed.id)) {
    questline.blocks.push(normalizeBlock(infoSeed))
    changed = true
  }

  const intro = questline.blocks.find(block => block.id === introSeed.id)
  const response = intro?.responses?.find(
    item => item.id === 'questline-seed-wake-response-plan'
  )
  const seedResponse = introSeed.responses?.find(
    item => item.id === 'questline-seed-wake-response-plan'
  )

  if (
    response &&
    seedResponse &&
    !response.nextBlockId &&
    response.title === seedResponse.title &&
    response.trigger === seedResponse.trigger &&
    response.target === seedResponse.target
  ) {
    response.nextBlockId = infoSeed.id
    changed = true
  }

  return changed
}

/**
 * Content-Version 13: Wake bekommt Workout- und Frühstück-Folgeblöcke;
 * die unveränderten "Morning Flow"/"Frühstück"-Antworten zeigen dorthin.
 */
function upgradeWakeActionFollowUps(questlines) {
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )
  const questline = questlines.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )

  if (!seed || !questline) {
    return false
  }

  let changed = false

  const addBlock = blockId => {
    const seedBlock = seed.blocks.find(block => block.id === blockId)

    if (seedBlock && !questline.blocks.some(block => block.id === blockId)) {
      questline.blocks.push(normalizeBlock(seedBlock))
      changed = true
    }
  }

  addBlock('questline-seed-wake-workout-info')
  addBlock('questline-seed-wake-food-info')

  const applyBranch = (responseId, targetBlockId) => {
    const seedBlock = seed.blocks.find(
      block => block.id === 'questline-seed-wake-intro'
    )
    const intro = questline.blocks.find(
      block => block.id === 'questline-seed-wake-intro'
    )
    const response = intro?.responses?.find(item => item.id === responseId)
    const seedResponse = seedBlock?.responses?.find(
      item => item.id === responseId
    )

    if (
      response &&
      seedResponse &&
      !response.nextBlockId &&
      response.title === seedResponse.title &&
      response.trigger === seedResponse.trigger &&
      response.target === seedResponse.target
    ) {
      response.nextBlockId = targetBlockId
      changed = true
    }
  }

  applyBranch(
    'questline-seed-wake-response-morning-flow',
    'questline-seed-wake-workout-info'
  )
  applyBranch(
    'questline-seed-wake-response-food',
    'questline-seed-wake-food-info'
  )

  return changed
}

/**
 * Content-Version 14: Wake/Sleep öffnen nur noch das Sleep-Modul; der
 * Nutzer pflegt den Eintrag dort selbst. Unveränderte Seed-Antworten
 * werden vom automatischen `track-sleep` umgestellt.
 */
function upgradeWakeSleepManualModule(questlines) {
  const cases = [
    {
      questlineId: WAKE_QUESTLINE_SEED_ID,
      blockId: 'questline-seed-wake-intro',
      responseId: 'questline-seed-wake-response-sleep-module',
      oldTitle: 'Aufwachen erfassen',
      oldTarget: 'wake'
    },
    {
      questlineId: SLEEP_QUESTLINE_SEED_ID,
      blockId: 'questline-seed-sleep-intro',
      responseId: 'questline-seed-sleep-response-sleep-module',
      oldTitle: 'Schlafen gehen',
      oldTarget: 'sleep'
    }
  ]
  let changed = false

  for (const entry of cases) {
    const questline = questlines.find(item => item.id === entry.questlineId)
    const block = questline?.blocks.find(item => item.id === entry.blockId)
    const response = block?.responses?.find(
      item => item.id === entry.responseId
    )

    if (
      !response ||
      response.trigger !== 'track-sleep' ||
      response.target !== entry.oldTarget ||
      response.title !== entry.oldTitle
    ) {
      continue
    }

    response.title = 'Sleep-Modul öffnen'
    response.trigger = 'open-rlg-module'
    response.target = 'sleep'
    response.moduleId = ''
    response.openModule = false
    response.closeNarrator = false
    changed = true
  }

  return changed
}

/**
 * Content-Version 15: Die vier Wake/Sleep-Aktionsantworten lassen den
 * Narrator garantiert offen (auch nach Sync/Altbestand). Die bewussten
 * "Fertig"-Antworten bleiben unberührt.
 */
function upgradeWakeActionNarratorOpen(questlines) {
  const responseIds = new Set([
    'questline-seed-wake-response-plan',
    'questline-seed-wake-response-morning-flow',
    'questline-seed-wake-response-food',
    'questline-seed-sleep-response-sleep-module'
  ])
  let changed = false

  for (const questline of questlines) {
    for (const block of questline.blocks ?? []) {
      for (const response of block.responses ?? []) {
        if (responseIds.has(response.id) && response.closeNarrator === true) {
          response.closeNarrator = false
          changed = true
        }
      }
    }
  }

  return changed
}

/**
 * Content-Version 16: Die drei Wake-Info-Blöcke beenden den Lauf bei
 * „Weiter“, statt in den nächsten Info-Block zu laufen.
 */
function upgradeWakeInfoBlockEnds(questlines) {
  const blockIds = new Set([
    'questline-seed-wake-rlg-info',
    'questline-seed-wake-workout-info',
    'questline-seed-wake-food-info'
  ])
  const questline = questlines.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )

  if (!questline) {
    return false
  }

  let changed = false

  for (const block of questline.blocks ?? []) {
    if (blockIds.has(block.id) && block.nextMode !== 'end') {
      block.nextMode = 'end'
      block.nextBlockId = ''
      changed = true
    }
  }

  return changed
}

/**
 * Content-Version 17: Dialoge und Antworten bilden einen alternierenden
 * Baum. Die bisherige Antwort-Kante (`nextBlockId`) wird zum Besitzer:
 * Der Zielblock erhält `parentResponseId`, die Antwort behält
 * `nextBlockId` nur für echte Verweise und Schleifen.
 *
 * Ein Block gehört höchstens einer Antwort. Mehrfachziele und Zyklen
 * bleiben Verweise; bestehende `parentResponseId`-Werte werden übernommen.
 */
function upgradeQuestlineHierarchy(questlines) {
  let changed = false

  for (const questline of questlines) {
    const blocks = Array.isArray(questline.blocks) ? questline.blocks : []
    const blockById = new Map(blocks.map(block => [block.id, block]))
    const responseToBlock = new Map()

    for (const block of blocks) {
      for (const response of block.responses ?? []) {
        responseToBlock.set(response.id, block)
      }
    }

    const parentByBlock = new Map()

    // Bereits gesetzte Eltern übernehmen, solange die Antwort existiert.
    for (const block of blocks) {
      const parentId = String(block.parentResponseId || '').trim()

      if (parentId && responseToBlock.has(parentId)) {
        parentByBlock.set(block.id, parentId)
      }
    }

    const isAncestor = (candidateId, startBlock) => {
      let cursor = startBlock
      const seen = new Set()

      while (cursor) {
        if (cursor.id === candidateId) {
          return true
        }

        if (seen.has(cursor.id)) {
          return true
        }

        seen.add(cursor.id)

        const parentResponseId = parentByBlock.get(cursor.id) || ''
        cursor = parentResponseId
          ? responseToBlock.get(parentResponseId) ?? null
          : null
      }

      return false
    }

    for (const block of blocks) {
      for (const response of block.responses ?? []) {
        const targetId = String(response.nextBlockId || '').trim()

        if (
          !targetId ||
          !blockById.has(targetId)
        ) {
          continue
        }

        // Ein Dialog gehört nur einer Antwort. Weitere Kanten bleiben
        // Verweise; Schleifen dürfen nie Besitzer werden.
        if (parentByBlock.has(targetId)) {
          // Dieselbe Antwort hat den Besitz schon – die alte Zielkante
          // wäre nur ein doppelter Verweis auf das eigene Kind.
          if (parentByBlock.get(targetId) === response.id) {
            response.nextBlockId = ''
            changed = true
          }

          continue
        }

        if (isAncestor(targetId, block)) {
          continue
        }

        parentByBlock.set(targetId, response.id)
        response.nextBlockId = ''
        // Ein eigener Unterdialog ist der Folgeweg; ein gleichzeitig
        // gesetztes „Dialog schließen“ würde ihn unerreichbar machen.
        response.closeNarrator = false
        changed = true
      }
    }

    for (const [blockId, parentResponseId] of parentByBlock) {
      const block = blockById.get(blockId)

      if (block && block.parentResponseId !== parentResponseId) {
        block.parentResponseId = parentResponseId
        changed = true
      }
    }
  }

  return changed
}

function seedBlockProjection(block) {
  return {
    id: block.id,
    type: block.type,
    title: block.title,
    text: block.text,
    imageUrl: block.imageUrl,
    parentResponseId: block.parentResponseId,
    nextMode: block.nextMode,
    nextBlockId: block.nextBlockId,
    responses: (block.responses ?? []).map(response => ({
      id: response.id,
      title: response.title,
      trigger: response.trigger,
      target: response.target,
      subsection: response.subsection,
      nextBlockId: response.nextBlockId,
      moduleId: response.moduleId,
      closeNarrator: response.closeNarrator,
      openModule: response.openModule
    }))
  }
}

function seedBlocksEqual(existingBlocks, legacySeed) {
  const legacyBlocks = normalizeSeedBlocks(legacySeed)

  return JSON.stringify(
    (existingBlocks ?? []).map(seedBlockProjection)
  ) === JSON.stringify(legacyBlocks.map(seedBlockProjection))
}

/**
 * Content-Version 18: Rework der Seed-Questlines. Ein Seed, dessen Blöcke
 * noch exakt dem v17-Stand entsprechen, wird einmalig durch den neuen
 * hierarchischen Inhalt ersetzt. Vom Nutzer bearbeitete Seeds bleiben
 * unangetastet; dort werden nur die eindeutigen Trigger-Fehler korrigiert.
 */
function upgradeQuestlineSeedsV18(questlines) {
  let changed = false

  for (const seed of QUESTLINE_SEEDS) {
    const existing = questlines.find(questline => questline.id === seed.id)
    const legacy = QUESTLINE_SEEDS_V17.find(item => item.id === seed.id)

    if (!existing || !legacy) {
      continue
    }

    if (seedBlocksEqual(existing.blocks, legacy)) {
      existing.blocks = normalizeSeedBlocks(seed)
      existing.updatedAt = Date.now()
      changed = true
    }
  }

  return fixSeedStayResponses(questlines) || changed
}

/**
 * Content-Version 19: Einheitliche Namen für die beiden Ritual-Seeds.
 * Nur unveränderte Seed-Titel werden umbenannt.
 */
function upgradeSeedQuestlineTitlesV19(questlines) {
  const renames = new Map([
    [WAKE_QUESTLINE_SEED_ID, {from: 'Tagesanfang', to: 'Erwachen'}],
    [SLEEP_QUESTLINE_SEED_ID, {from: 'Sleep', to: 'Schlafen'}]
  ])
  let changed = false

  for (const questline of questlines) {
    const rename = renames.get(questline.id)

    if (rename && questline.title === rename.from) {
      questline.title = rename.to
      questline.updatedAt = Date.now()
      changed = true
    }
  }

  return changed
}

const TASK_SEED_BLOCK_IDS = new Set([
  'questline-seed-task-block',
  'questline-seed-task-plan',
  'questline-seed-task-focus',
  'questline-seed-task-clear'
])

// Alle Antworten, die der Task-Seed je mitgebracht hat (v4–v19).
const TASK_SEED_RESPONSE_IDS = new Set([
  'questline-seed-task-response-later',
  'questline-seed-task-response-rlg',
  'questline-seed-task-response-challenges',
  'questline-seed-task-response-breakdown',
  'questline-seed-task-response-overwhelm',
  'questline-seed-task-response-plan',
  'questline-seed-task-response-tasks',
  'questline-seed-task-response-mark-one',
  'questline-seed-task-response-workout',
  'questline-seed-task-response-pause',
  'questline-seed-task-response-ten-minutes',
  'questline-seed-task-response-workout-break',
  'questline-seed-task-response-food',
  'questline-seed-task-response-done',
  'questline-seed-task-response-breathe',
  'questline-seed-task-response-write',
  'questline-seed-task-response-clear-done'
])

/**
 * Content-Version 20: Task wird ein einzelner Block mit vier direkten
 * Aktionen (RLG, Fokus-Timer, Skilltrees, Notiz) statt eines Gesprächs mit
 * Unterdialogen. Ersetzt wird nur, solange ausschließlich Seed-eigene Blöcke
 * und Antworten vorhanden sind – eigene Blöcke/Antworten schützen den
 * Bestand, Text-Anpassungen werden mitgezogen.
 */
function upgradeTaskSeedFlatV20(questlines) {
  const questline = questlines.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []
  const isSeedOnly = blocks.length > 0 && blocks.every(block => (
    TASK_SEED_BLOCK_IDS.has(block.id) &&
    (block.responses ?? []).every(
      response => TASK_SEED_RESPONSE_IDS.has(response.id)
    )
  ))

  if (!isSeedOnly) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

const FOOD_SEED_BLOCK_IDS = new Set([
  'questline-seed-food-block',
  'questline-seed-food-plan',
  'questline-seed-food-tracker-info',
  'questline-seed-food-stats-info'
])

// Alle Antworten, die der Food-Seed je mitgebracht hat.
const FOOD_SEED_RESPONSE_IDS = new Set([
  'questline-seed-food-response-later',
  'questline-seed-food-response-recipes',
  'questline-seed-food-response-tracker',
  'questline-seed-food-response-stats',
  'questline-seed-food-response-plan',
  'questline-seed-food-response-plan-tracker',
  'questline-seed-food-response-plan-stats',
  'questline-seed-food-response-done',
  'questline-seed-food-response-tracker-open',
  'questline-seed-food-response-tracker-stay',
  'questline-seed-food-response-stats-open',
  'questline-seed-food-response-stats-stay'
])

/**
 * Content-Version 21/28: Food antwortet direkt – Rezepte (Skilltree),
 * Ernährung loggen (Tracker) und Statistik auf dem Ernährung-Tab. Seit v28
 * gibt es nur noch einen Block ohne Unterdialoge. Ersetzt nur Seed-eigene
 * Blöcke/Antworten; eigene Inhalte schützen den Bestand.
 */
function upgradeFoodSeedV21(questlines) {
  const questline = questlines.find(
    item => item.id === FOOD_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === FOOD_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []
  const isSeedOnly = blocks.length > 0 && blocks.every(block => (
    FOOD_SEED_BLOCK_IDS.has(block.id) &&
    (block.responses ?? []).every(
      response => FOOD_SEED_RESPONSE_IDS.has(response.id)
    )
  ))

  if (!isSeedOnly) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

/**
 * Content-Version 22: Wake bietet zusätzlich Musik an. Die Antwort wird nur
 * ergänzt, wenn sie fehlt und der Einstiegsblock noch Platz hat – eigene
 * Antworten und bearbeitete Texte bleiben unangetastet.
 */
function upgradeWakeMusicResponseV22(questlines) {
  const questline = questlines.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === WAKE_QUESTLINE_SEED_ID
  )
  const seedResponse = seed?.blocks
    ?.flatMap(block => block.responses ?? [])
    .find(response => response.id === 'questline-seed-wake-response-music')
  const block = questline?.blocks.find(
    item => item.id === 'questline-seed-wake-intro'
  )

  if (!seedResponse || !block) {
    return false
  }

  const responses = block.responses ?? []

  if (
    responses.some(response => response.id === seedResponse.id) ||
    responses.length >= MAX_SEED_RESPONSES_PER_BLOCK
  ) {
    return false
  }

  const [normalized] = normalizeBlock({
    id: block.id,
    type: 'text',
    responses: [seedResponse]
  }).responses

  block.responses = [...responses, normalized]
  questline.updatedAt = Date.now()

  return true
}

const SKILLS_SEED_BLOCK_IDS = new Set(['questline-seed-skills-block'])

const SKILLS_SEED_RESPONSE_IDS = new Set([
  'questline-seed-skills-response-focus',
  'questline-seed-skills-response-strength',
  'questline-seed-skills-response-calisthenics',
  'questline-seed-skills-response-breathwork',
  'questline-seed-skills-response-overview',
  'questline-seed-skills-response-manage'
])

/**
 * Content-Version 23: Der Skills-Einstieg bietet zuerst die Fokus-Ansicht
 * mit den drei Haupt-Trees (`/skill-tree/focus`). Ersetzt nur Seed-eigene
 * Blöcke/Antworten; eigene Inhalte schützen den Bestand.
 */
function upgradeSkillsSeedV23(questlines) {
  const questline = questlines.find(
    item => item.id === SKILLS_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === SKILLS_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []
  const isSeedOnly = blocks.length > 0 && blocks.every(block => (
    SKILLS_SEED_BLOCK_IDS.has(block.id) &&
    (block.responses ?? []).every(
      response => SKILLS_SEED_RESPONSE_IDS.has(response.id)
    )
  ))

  if (!isSeedOnly) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

const HELP_SEED_BLOCK_IDS = new Set([
  'questline-seed-help-block',
  'questline-seed-help-settings',
  'questline-seed-help-tests'
])

const HELP_SEED_RESPONSE_IDS = new Set([
  // v9 entfernte diese Antworten; sie zählen weiter als Seed-Bestand.
  'questline-seed-help-response-questlines',
  'questline-seed-help-response-system-map',
  'questline-seed-help-response-tools-test',
  'questline-seed-help-response-close',
  // Content 24
  'questline-seed-help-response-settings',
  'questline-seed-help-response-layout',
  'questline-seed-help-response-offline',
  'questline-seed-help-response-more',
  'questline-seed-help-response-tracking',
  'questline-seed-help-response-algorithms',
  'questline-seed-help-response-more-2',
  'questline-seed-help-response-design-test',
  'questline-seed-help-response-credits'
])

/**
 * Content-Version 24/25: Hilfe bekommt drei Blöcke mit Zugängen zu
 * Einstellungen (Header-Menüs, Offline-Dialog, Profil-Tracking), System-Map,
 * Algorithmen, Design-Test und Credits. Seit v25 navigieren die Blöcke nur
 * noch über den Weiter-Pfeil (kein eigener „Weitere Einstellungen“-Button);
 * v26 ergänzt den Tools-Test im letzten Block (Label „Animationen testen“).
 * Ersetzt nur Seed-Inhalte.
 */
function upgradeHelpSeedContent(questlines) {
  const questline = questlines.find(
    item => item.id === HELP_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === HELP_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []
  const isSeedOnly = blocks.length > 0 && blocks.every(block => (
    HELP_SEED_BLOCK_IDS.has(block.id) &&
    (block.responses ?? []).every(
      response => HELP_SEED_RESPONSE_IDS.has(response.id)
    )
  ))

  if (!isSeedOnly) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

const TASK_SEED_V29_BLOCK_IDS = new Set([
  'questline-seed-task-block',
  'questline-seed-task-plan',
  'questline-seed-task-focus',
  'questline-seed-task-clear'
])

/**
 * Content-Version 29: Das Task-Rework wird erneut angewendet. Anders als v20
 * zählen hier nur die Blöcke: Wer nur Antworten ergänzt/umbenannt hat (z. B.
 * „Questline beenden“), bekommt den flachen Seed trotzdem. Eigene *Blöcke*
 * schützen den Bestand weiterhin.
 */
function upgradeTaskSeedFlatV29(questlines) {
  const questline = questlines.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  const blocks = questline.blocks ?? []

  if (
    blocks.length === 0 ||
    !blocks.every(block => TASK_SEED_V29_BLOCK_IDS.has(block.id))
  ) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

/**
 * Content-Version 30: Task wird ohne Schutz neu gesetzt. Altbestände trugen
 * noch Platzhalter-Antworten („Nächster Schritt“/„Öffne Seite X“) mit
 * fremden Block-IDs, die jede Migration übersprungen hat. Der Seed ist hier
 * ausdrücklich maßgeblich; Titel/Trigger der Questline bleiben erhalten.
 */
function forceResetTaskSeedV30(questlines) {
  const questline = questlines.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )

  if (!questline || !seed) {
    return false
  }

  questline.blocks = normalizeSeedBlocks(seed)
  questline.updatedAt = Date.now()

  return true
}

/**
 * Content-Version 31: „Tagesstart“ bekommt „Storyline öffnen“ als erste
 * Antwort. Bestehende Antworten bleiben erhalten, die neue wird vorangestellt.
 */
function addDailyStartStorylineV31(questlines) {
  const questline = questlines.find(
    item => item.id === DAILY_START_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    item => item.id === DAILY_START_QUESTLINE_SEED_ID
  )
  const seedResponse = seed?.blocks
    ?.flatMap(block => block.responses ?? [])
    .find(
      response => response.id ===
        'questline-seed-daily-start-response-storyline'
    )
  const block = questline?.blocks.find(
    item => item.id === 'questline-seed-daily-start-intro'
  )

  if (!seedResponse || !block) {
    return false
  }

  const responses = block.responses ?? []

  if (
    responses.some(response => response.id === seedResponse.id) ||
    responses.length >= MAX_SEED_RESPONSES_PER_BLOCK
  ) {
    return false
  }

  const [normalized] = normalizeBlock({
    id: block.id,
    type: 'text',
    responses: [seedResponse]
  }).responses

  block.responses = [normalized, ...responses]
  questline.updatedAt = Date.now()

  return true
}

/**
 * Content-Version 32: Die Workout-Antwort „Zum Skilltree“ heißt jetzt
 * „Workout Skilltrees ansehen“. Nur der exakte Alt-Titel wird ersetzt,
 * Ziel/Trigger bleiben.
 */
function renameWorkoutSkilltreeResponseV32(questlines) {
  let changed = false

  for (const questline of questlines) {
    for (const block of questline.blocks ?? []) {
      for (const response of block.responses ?? []) {
        if (
          response.id === 'questline-seed-workout-response-skilltree' &&
          response.title === 'Zum Skilltree'
        ) {
          response.title = 'Workout Skilltrees ansehen'
          changed = true
        }
      }
    }
  }

  return changed
}

/**
 * Content-Version 33: „Tagesstart“ wird als frei schwebende Bubble
 * dargestellt; die Antwort „Tagesanfang öffnen“ heißt „Tagesanfang loggen“.
 */
function upgradeDailyStartBubbleV33(questlines) {
  const questline = questlines.find(
    item => item.id === DAILY_START_QUESTLINE_SEED_ID
  )

  if (!questline) {
    return false
  }

  let changed = false

  if (questline.presentation !== 'bubble') {
    questline.presentation = 'bubble'
    changed = true
  }

  for (const block of questline.blocks ?? []) {
    for (const response of block.responses ?? []) {
      if (
        response.id === 'questline-seed-daily-start-response-wake' &&
        response.title === 'Tagesanfang öffnen'
      ) {
        response.title = 'Tagesanfang loggen'
        changed = true
      }
    }
  }

  if (changed) {
    questline.updatedAt = Date.now()
  }

  return changed
}

/**
 * Content-Version 34: „Tageszeit-Angebot“ heißt „Nachmittag Reminder (Demo)“;
 * der Einstiegsblock bekommt den kurzen Nachmittagstext. Antworten bleiben.
 */
function upgradeDaytimeOfferV34(questlines) {
  const questline = questlines.find(
    item => item.id === DAYTIME_OFFER_QUESTLINE_SEED_ID
  )

  if (!questline) {
    return false
  }

  let changed = false

  if (questline.title === 'Tageszeit-Angebot') {
    questline.title = 'Nachmittag Reminder (Demo)'
    changed = true
  }

  const block = questline.blocks.find(
    item => item.id === 'questline-seed-daytime-offer-intro'
  )

  if (block) {
    if (block.title === 'Tageszeit-Angebot') {
      block.title = 'Nachmittag'
      changed = true
    }

    if (
      String(block.text || '').includes('Der Nachmittag neigt sich')
    ) {
      block.text = '<p>17 Uhr ist rum – willst du eine neue Phase beginnen?</p>'
      block.updatedAt = Date.now()
      changed = true
    }
  }

  if (changed) {
    questline.updatedAt = Date.now()
  }

  return changed
}

/**
 * Content-Version 37: Die Task-Direktaktionen werden klarer –
 * „Dailies & Quests öffnen" heißt „Quests", „Main Skilltrees" zeigt die
 * 3-Spalten-Fokusansicht (`/skill-tree/focus`) und „Kopf leeren" wird zu
 * „Journal" (öffnet `/journal` statt der RLG-Notiz). Nur unveränderte
 * Seed-Antworten werden umgestellt.
 */
function upgradeTaskQuickLinksV37(questlines) {
  const questline = questlines.find(
    item => item.id === TASK_QUESTLINE_SEED_ID
  )

  if (!questline) {
    return false
  }

  const responses = (questline.blocks ?? [])
    .flatMap(block => block.responses ?? [])
  const byId = new Map(responses.map(response => [response.id, response]))
  let changed = false

  const rlg = byId.get('questline-seed-task-response-rlg')

  if (
    rlg &&
    rlg.title === 'Dailies & Quests öffnen' &&
    rlg.trigger === 'open-route' &&
    rlg.target === '/rlg'
  ) {
    rlg.title = 'Quests'
    changed = true
  }

  const skilltrees = byId.get('questline-seed-task-response-skilltrees')

  if (
    skilltrees &&
    skilltrees.title === 'Main Skilltrees' &&
    skilltrees.trigger === 'open-route' &&
    skilltrees.target === '/skill-tree'
  ) {
    skilltrees.target = '/skill-tree/focus'
    changed = true
  }

  const note = byId.get('questline-seed-task-response-note')

  if (
    note &&
    note.title === 'Kopf leeren' &&
    note.trigger === 'open-rlg-module' &&
    note.target === 'note'
  ) {
    note.title = 'Journal'
    note.trigger = 'open-route'
    note.target = '/journal'
    note.moduleId = ''
    changed = true
  }

  if (changed) {
    questline.updatedAt = Date.now()
  }

  return changed
}

/**
 * Content-Version 36: „Erwachen“ und „Schlafen“ sind reine Aktions-Questlines.
 * Alle Dialoge und weiteren Aktionen entfallen; übrig bleibt die eine Aktion
 * „Sleep-Modul öffnen“. Gilt auch für bearbeitete Seeds (bewusster Reset).
 */
function resetWakeSleepActionSeedsV36(questlines) {
  let changed = false

  for (const seed of QUESTLINE_SEEDS) {
    if (
      seed.id !== WAKE_QUESTLINE_SEED_ID &&
      seed.id !== SLEEP_QUESTLINE_SEED_ID
    ) {
      continue
    }

    const questline = questlines.find(item => item.id === seed.id)

    if (!questline) {
      continue
    }

    questline.blocks = []
    questline.actions = (seed.actions ?? []).map(normalizeResponse)
    questline.updatedAt = Date.now()
    changed = true
  }

  return changed
}

/**
 * Content-Version 39: Der Keeper-Dialog heißt nicht mehr „Fertig?", sondern
 * „Weiter im Flow". Bestehende Stände werden einmalig umbenannt.
 */
function renameKeeperTextV39(questlines) {
  const keeper = questlines.find(
    questline => questline.id === STORYLINE_KEEPER_QUESTLINE_SEED_ID
  )

  if (!keeper) {
    return false
  }

  const block = (keeper.blocks ?? []).find(item => item?.type === 'text')

  if (!block) {
    return false
  }

  const next = '<p><strong>Weiter im Flow</strong></p>'

  if (block.text === next) {
    return false
  }

  block.text = next
  keeper.updatedAt = Date.now()

  return true
}

/**
 * Content-Version 38: Task, Workout, Skills und Food werden – wie Erwachen/
 * Schlafen – reine Aktions-Questlines: ein Ziel, kein Dialog. Bestehende
 * Stände werden einmalig auf die Seed-Aktionen zurückgesetzt.
 */
function simplifyQuickActionSeedsV38(questlines) {
  const ids = new Set([
    TASK_QUESTLINE_SEED_ID,
    WORKOUT_QUESTLINE_SEED_ID,
    SKILLS_QUESTLINE_SEED_ID,
    FOOD_QUESTLINE_SEED_ID
  ])

  let changed = false

  for (const seed of QUESTLINE_SEEDS) {
    if (!ids.has(seed.id)) {
      continue
    }

    const questline = questlines.find(item => item.id === seed.id)

    if (!questline) {
      continue
    }

    questline.blocks = []
    questline.actions = (seed.actions ?? []).map(normalizeResponse)
    questline.updatedAt = Date.now()
    changed = true
  }

  return changed
}

/**
 * Content-Version 35: Die drei zeitgebundenen Seeds (Tagesstart,
 * Quest-Reminder, Nachmittag Reminder) starten standardmäßig aus. Einmalig
 * auch für bestehende Stände, damit die Timer nicht ungefragt weiterlaufen;
 * danach gilt wieder die Nutzerwahl über Start/Stop.
 */
function disableTimeBoundSeedsV35(questlines) {
  const ids = new Set([
    DAILY_START_QUESTLINE_SEED_ID,
    QUEST_REMINDER_QUESTLINE_SEED_ID,
    DAYTIME_OFFER_QUESTLINE_SEED_ID
  ])

  let changed = false

  for (const questline of questlines) {
    if (!ids.has(questline.id) || !questline.active) {
      continue
    }

    questline.active = false
    questline.updatedAt = Date.now()
    changed = true
  }

  return changed
}

// Altstand des Tagesanfang-Seeds (vor Content-Version 45) – exakt die drei
// Blöcke inklusive Antworten/Texten. Nur ein exakt unveränderter Alt-Seed
// wird auf den neuen Durchstich (Begrüßung → „Heute öffnen“) umgestellt.
const DAILY_START_SEED_V44 = {
  blocks: [
    {
      id: 'questline-seed-daily-start-greeting',
      type: 'text',
      title: 'Guten Morgen',
      text: [
        '<p><strong>Guten Morgen.</strong></p>',
        '<p>Schön, dass du da bist. Trag kurz deine Aufwachzeit ein –',
        ' danach kommt ein sanfter Vorschlag für den Start.</p>'
      ].join(''),
      responses: [
        {
          id: 'questline-seed-daily-start-greeting-next',
          title: 'Aufwachzeit eintragen',
          trigger: 'next',
          nextBlockId: 'questline-seed-daily-start-sleep',
          closeNarrator: false
        }
      ]
    },
    {
      id: 'questline-seed-daily-start-sleep',
      type: 'text',
      title: 'Aufwachen eintragen',
      text: '<p>Öffne das Sleep-Modul und trage dein Aufwachen ein.</p>',
      responses: [
        {
          id: 'questline-seed-daily-start-sleep-open',
          title: 'Sleep-Modul öffnen',
          trigger: 'open-rlg-module',
          target: 'sleep',
          nextBlockId: 'questline-seed-daily-start-ideas',
          closeNarrator: false
        }
      ]
    },
    {
      id: 'questline-seed-daily-start-ideas',
      type: 'text',
      title: 'Sanft in den Tag',
      text: [
        '<p><strong>Direkt nach dem Aufstehen:</strong></p>',
        '<ul>',
        '<li>Tee machen und eine Runde spazieren.</li>',
        '<li>Musik auf der Box anmachen und tanzen.</li>',
        '<li>Die Gitarre in die Hand nehmen und spielen.</li>',
        '</ul>',
        '<p>Such dir eine Sache aus – der Rest kann warten.</p>'
      ].join(''),
      responses: [
        {
          id: 'questline-seed-daily-start-ideas-done',
          title: 'Fertig',
          trigger: 'close',
          closeNarrator: true
        }
      ]
    }
  ]
}

/**
 * Content-Version 45: Tagesanfang wird zum kurzen Durchstich
 * („Guten Morgen“ → „Heute öffnen“ `/dailies`, `closeNarrator: true`).
 * Nur exakt unveränderte Alt-Seeds werden ersetzt; `active`, `lastRunAt`
 * und andere Questlines bleiben unberührt. Gelöschte Seeds bleiben weg.
 */
function upgradeDailyStartSeedV45(questlines) {
  const existing = questlines.find(
    entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
  )

  if (!existing) {
    return false
  }

  const seed = QUESTLINE_SEEDS.find(
    entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
  )

  if (!seed) {
    return false
  }

  // Jede sichtbare Abweichung (Titel, Trigger, Fenster, Darstellung,
  // Aktionen, Blöcke/Antworten) gilt als Nutzer-Anpassung.
  const untouched = (
    existing.title === 'Tagesanfang' &&
    existing.trigger === 'wake-window' &&
    existing.presentation === 'dialog' &&
    Number(existing.timeWindowBeforeMinutes) === 120 &&
    Number(existing.timeWindowAfterMinutes) === 240 &&
    (existing.actions ?? []).length === 0 &&
    seedBlocksEqual(existing.blocks, DAILY_START_SEED_V44)
  )

  if (!untouched) {
    return false
  }

  // Schon der neue Inhalt? Nichts tun (idempotent).
  const alreadyNew = (existing.blocks ?? []).some(
    block => block.id === 'questline-seed-daily-start-response-dailies' ||
      (block.responses ?? []).some(
        response => response.id === 'questline-seed-daily-start-response-dailies'
      )
  )

  if (alreadyNew) {
    return false
  }

  existing.blocks = normalizeSeedBlocks(seed)
  existing.updatedAt = Date.now()

  return true
}

const STAY_RESPONSE_IDS = new Set([
  'questline-seed-wake-response-rlg-stay',
  'questline-seed-wake-response-workout-stay',
  'questline-seed-wake-response-food-stay'
])

/**
 * Die drei „Im … bleiben“-Antworten nutzten früher `close` und schlossen
 * dadurch den Narrator. Sie werden auch in bearbeiteten Seeds korrigiert.
 */
function fixSeedStayResponses(questlines) {
  let changed = false

  for (const questline of questlines) {
    for (const block of questline.blocks ?? []) {
      for (const response of block.responses ?? []) {
        if (
          STAY_RESPONSE_IDS.has(response.id) &&
          response.trigger === 'close'
        ) {
          response.trigger = 'stay'
          response.target = ''
          response.closeNarrator = false
          block.updatedAt = Date.now()
          changed = true
        }
      }
    }
  }

  return changed
}

export const useStoreQuestlines = defineStore(
  'storeQuestlines',
  () => {    // region STATE

    const questlines = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.questlines)

      const storedQuestlines = Array.isArray(stored?.questlines)
        ? stored.questlines.map(normalizeQuestline)
        : []

      const storedSeedVersion = Number(stored?.seedVersion) || 0
      let changed = !stored

      if (storedSeedVersion < QUESTLINE_SEED_VERSION) {
        for (const seed of QUESTLINE_SEEDS) {
          const addedIn = Number(seed.seedAddedIn) || 1

          if (
            addedIn > storedSeedVersion &&
            !storedQuestlines.some(questline => questline.id === seed.id)
          ) {
            storedQuestlines.push(normalizeQuestline({
              ...seed,
              blocks: normalizeSeedBlocks(seed)
            }))
          }
        }

        // Auch wenn kein neuer Seed nötig war: Version einmalig setzen,
        // damit ein später gelöschter Seed nicht erneut auftaucht.
        changed = true
      }

      const storedContentVersion = Number(stored?.seedContentVersion) || 0

      if (storedContentVersion < QUESTLINE_SEED_CONTENT_VERSION) {
        // Bestehende, noch leere Seed-Questlines bekommen einmalig ihren
        // Platzhalter-Inhalt. Nutzer-Inhalte werden nie überschrieben.
        for (const seed of QUESTLINE_SEEDS) {
          const existing = storedQuestlines.find(
            questline => questline.id === seed.id
          )

          if (
            existing &&
            existing.blocks.length === 0 &&
            Array.isArray(seed.blocks) &&
            seed.blocks.length > 0
          ) {
            existing.blocks = normalizeSeedBlocks(seed)
          }
        }

        // v2: unveränderten Workout-Platzhalter durch den echten Einstieg
        // ersetzen (nur wenn weder Text noch Antworten angepasst wurden).
        upgradeWorkoutSeedContent(storedQuestlines)

        // v3: unveränderte Skilltree-Antworten auf den Strength-Tree zeigen.
        if (storedContentVersion < 3) {
          upgradeWorkoutSkilltreeLinks(storedQuestlines)
        }

        // v4: Platzhalter von Task/Food/Skills ersetzen und Morning Flow
        // in den Workout-Einstieg ergänzen.
        if (storedContentVersion < 4) {
          upgradePlaceholderSeedContent(storedQuestlines)
          upgradeWorkoutMorningFlowResponse(storedQuestlines)
        }

        // v5: Tagesanfang/Sleep verbinden sich mit dem Sleep-Modul.
        if (storedContentVersion < 5) {
          upgradeWakeSleepModuleResponses(storedQuestlines)
        }

        // v6: Die Modul-Antworten erfassen Aufwachen/Schlafen direkt.
        if (storedContentVersion < 6) {
          upgradeWakeSleepTrackingResponses(storedQuestlines)
        }

        // v7: Tracking-Antworten nach oben und Sleep-Modul immer öffnen.
        if (storedContentVersion < 7) {
          upgradeSleepTrackingResponseOrder(storedQuestlines)
        }

        // v8: „Später“-Buttons entfernen (Narrator hat „Schließen“).
        if (storedContentVersion < 8) {
          removeSeedLaterResponses(storedQuestlines)
        }

        // v9: Hilfe ist reine Info – Seed-Antworten entfernen.
        if (storedContentVersion < 9) {
          removeHelpSeedResponses(storedQuestlines)
        }

        // v10: Task bekommt den dreiteiligen Gesprächsfluss.
        if (storedContentVersion < 10) {
          upgradeTaskSeedContent(storedQuestlines)
        }

        // v11: Seed-Antworten lassen den Narrator offen.
        if (storedContentVersion < 11) {
          upgradeSeedNarratorStayOpen(storedQuestlines)
        }

        // v12: Wake bekommt den RLG-Folgeblock samt Branch.
        if (storedContentVersion < 12) {
          upgradeWakeRlgFollowUp(storedQuestlines)
        }

        // v13: Workout- und Frühstück-Folgeblöcke samt Branches.
        if (storedContentVersion < 13) {
          upgradeWakeActionFollowUps(storedQuestlines)
        }

        // v14: Wake/Sleep öffnen nur das Modul, kein Auto-Tracking.
        if (storedContentVersion < 14) {
          upgradeWakeSleepManualModule(storedQuestlines)
        }

        // v15: Wake/Sleep-Aktionsantworten lassen den Narrator offen.
        if (storedContentVersion < 15) {
          upgradeWakeActionNarratorOpen(storedQuestlines)
        }

        // v16: Wake-Info-Blöcke enden bei „Weiter“.
        if (storedContentVersion < 16) {
          upgradeWakeInfoBlockEnds(storedQuestlines)
        }

        // v17: Antworten werden zu Besitzern ihrer Unterdialoge.
        if (storedContentVersion < 17) {
          upgradeQuestlineHierarchy(storedQuestlines)
        }

        // v18: Hierarchischer Seed-Rework (nur unveränderte Seeds).
        if (storedContentVersion < 18) {
          upgradeQuestlineSeedsV18(storedQuestlines)
        }

        // v19: Einheitliche Ritual-Namen (Erwachen/Schlafen).
        if (storedContentVersion < 19) {
          upgradeSeedQuestlineTitlesV19(storedQuestlines)
        }

        // v20: Task wird ein einzelner Block mit vier Direktaktionen.
        if (storedContentVersion < 20) {
          upgradeTaskSeedFlatV20(storedQuestlines)
        }

        // v21: Food bekommt Rezepte, Tracker und den Statistik-Tab direkt.
        if (storedContentVersion < 21) {
          upgradeFoodSeedV21(storedQuestlines)
        }

        // v22: Wake bietet zusätzlich Musik (Player + letzte Warteschlange).
        if (storedContentVersion < 22) {
          upgradeWakeMusicResponseV22(storedQuestlines)
        }

        // v23: Skills bietet zuerst die Fokus-Ansicht (drei Haupt-Trees).
        if (storedContentVersion < 23) {
          upgradeSkillsSeedV23(storedQuestlines)
        }

        // v24: Hilfe bietet Zugänge zu Einstellungen, Tests und Infos.
        if (storedContentVersion < 24) {
          upgradeHelpSeedContent(storedQuestlines)
        }

        // v25: Hilfe-Blöcke folgen nur noch dem Weiter-Pfeil.
        if (storedContentVersion < 25) {
          upgradeHelpSeedContent(storedQuestlines)
        }

        // v26: Hilfe verlinkt im letzten Block zusätzlich den Tools-Test.
        if (storedContentVersion < 26) {
          upgradeHelpSeedContent(storedQuestlines)
        }

        // v27: Der Help-Link heißt „Animationen testen“ (Tools-Test).
        if (storedContentVersion < 27) {
          upgradeHelpSeedContent(storedQuestlines)
        }

        // v28: Food schrumpft auf einen Block mit drei Direktaktionen.
        if (storedContentVersion < 28) {
          upgradeFoodSeedV21(storedQuestlines)
        }

        // v29: Task-Rework erneut (eigene Antworten blockieren nicht mehr).
        if (storedContentVersion < 29) {
          upgradeTaskSeedFlatV29(storedQuestlines)
        }

        // v30: Task zwangsweise auf den Seed setzen (Altbestand mit
        // Platzhalter-Antworten ohne eigene Block-IDs).
        if (storedContentVersion < 30) {
          forceResetTaskSeedV30(storedQuestlines)
        }

        // v31: „Tagesstart“ bietet zusätzlich zuerst „Storyline öffnen“.
        if (storedContentVersion < 31) {
          addDailyStartStorylineV31(storedQuestlines)
        }

        // v32: Workout-Antwort heißt „Workout Skilltrees ansehen“.
        if (storedContentVersion < 32) {
          renameWorkoutSkilltreeResponseV32(storedQuestlines)
        }

        // v33: Tagesstart als Freiflug-Bubble + „Tagesanfang loggen“.
        if (storedContentVersion < 33) {
          upgradeDailyStartBubbleV33(storedQuestlines)
        }

        // v34: „Tageszeit-Angebot“ → „Nachmittag Reminder (Demo)“.
        if (storedContentVersion < 34) {
          upgradeDaytimeOfferV34(storedQuestlines)
        }

        // v35: Zeitgebundene Seeds einmalig deaktivieren.
        if (storedContentVersion < 35) {
          disableTimeBoundSeedsV35(storedQuestlines)
        }

        // v36: „Erwachen“/„Schlafen“ werden reine Aktions-Questlines.
        if (storedContentVersion < 36) {
          resetWakeSleepActionSeedsV36(storedQuestlines)
        }

        // v37: Task-Direktaktionen (Quests / Fokus-Trees / Journal).
        if (storedContentVersion < 37) {
          upgradeTaskQuickLinksV37(storedQuestlines)
        }

        // v38: Task, Workout, Skills und Food werden reine Aktions-Questlines.
        if (storedContentVersion < 38) {
          simplifyQuickActionSeedsV38(storedQuestlines)
        }

        // v39: Keeper-Text „Fertig?" → „Weiter im Flow".
        if (storedContentVersion < 39) {
          renameKeeperTextV39(storedQuestlines)
        }

        // v40/v41: Tagesanfang neu aufbauen (Aufwachzeit-Fenster).
        if (storedContentVersion < 41) {
          upgradeDailyStartSeed(storedQuestlines)
        }

        // v45: Tagesanfang wird Begrüßung → „Heute öffnen“ (/dailies).
        if (storedContentVersion < 45) {
          upgradeDailyStartSeedV45(storedQuestlines)
        }

        // v44: Tagesanfang direkt hinter dem Keeper einsortieren.
        if (storedContentVersion < 44) {
          const daily = storedQuestlines.find(
            entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
          )
          const keeper = storedQuestlines.find(
            entry => entry.id === STORYLINE_KEEPER_QUESTLINE_SEED_ID
          )

          if (daily && keeper) {
            const index = storedQuestlines.indexOf(daily)

            if (index >= 0) {
              storedQuestlines.splice(index, 1)

              const keeperIndex = storedQuestlines.indexOf(keeper)
              storedQuestlines.splice(keeperIndex + 1, 0, daily)
            }
          }
        }

        // v43: Storyline Keeper steht oben und ist aktiv.
        if (storedContentVersion < 43) {
          const keeper = storedQuestlines.find(
            entry => entry.id === STORYLINE_KEEPER_QUESTLINE_SEED_ID
          )

          if (keeper) {
            keeper.active = true

            const index = storedQuestlines.indexOf(keeper)

            if (index > 0) {
              storedQuestlines.splice(index, 1)
              storedQuestlines.unshift(keeper)
            }
          }
        }

        // v42: Tagesanfang ist standardmäßig AUS.
        if (storedContentVersion < 42) {
          const dailyStart = storedQuestlines.find(
            entry => entry.id === DAILY_START_QUESTLINE_SEED_ID
          )

          if (dailyStart) {
            dailyStart.active = false
          }
        }

        changed = true
      }

      questlines.value = storedQuestlines

      if (changed) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.questlines, {
        schema: STORE_SCHEMA,
        seedVersion: QUESTLINE_SEED_VERSION,
        seedContentVersion: QUESTLINE_SEED_CONTENT_VERSION,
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
     * Setzt den Inhalt einer Seed-Questline auf die ausgelieferte Version
     * zurück (Titel, Trigger und Sounds bleiben). Für Fälle, in denen eine
     * Migration den bearbeiteten Seed bewusst ausgelassen hat.
     */
    function resetSeedContent(id) {
      const questline = getQuestline(id)
      const seed = QUESTLINE_SEEDS.find(item => item.id === id)

      if (!questline || !seed) {
        return false
      }

      questline.blocks = normalizeSeedBlocks(seed)
      questline.actions = (seed.actions ?? []).map(normalizeResponse)
      questline.updatedAt = Date.now()
      saveStore()

      return true
    }

    /**
     * Übernimmt die per Drag-and-drop gewählte Reihenfolge. Die Reihenfolge
     * ist reiner UI-Zustand (kein Feld) und wird als Array-Ordnung
     * gespeichert; `updatedAt` bleibt unangetastet, damit ein reines
     * Umsortieren keinen Edit-Konflikt im Dreier-Merge erzeugt.
     */
    function reorderQuestlines(orderedIds) {
      const byId = new Map(
        questlines.value.map(questline => [questline.id, questline])
      )
      const reordered = orderedIds
        .map(id => byId.get(id))
        .filter(Boolean)

      // Sicherheitsnetz: nur übernehmen, wenn keine Questline verloren geht.
      if (reordered.length !== questlines.value.length) {
        return
      }

      questlines.value = reordered

      saveStore()
    }

    /**
     * Verschiebt eine Questline per Drag in einen der drei UI-Bereiche.
     * „Regelmäßig“ braucht einen zeitlichen Trigger (Default `app-open`);
     * „Standard“/„Eigen“ setzen `manual` und merken den manuellen Bereich.
     * Rückgabe meldet einen Trigger-Wechsel für den UI-Hinweis.
     */
    function moveQuestlineToSection(id, section) {
      const questline = getQuestline(id)

      if (!questline) {
        return null
      }

      const previousTrigger = questline.trigger
      const nextGroup = section === 'seed' || section === 'user'
        ? section
        : questline.manualGroup
      const nextTrigger = section === 'regular'
        ? (previousTrigger === 'manual'
          ? DEFAULT_QUESTLINE_TRIGGER
          : previousTrigger)
        : 'manual'

      if (
        questline.manualGroup !== nextGroup ||
        questline.trigger !== nextTrigger
      ) {
        questline.manualGroup = nextGroup
        questline.trigger = nextTrigger
        questline.updatedAt = Date.now()

        saveStore()
      }

      return {
        triggerChanged: previousTrigger !== nextTrigger,
        previousTrigger,
        trigger: nextTrigger
      }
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

    /**
     * Setzt nur das An/Aus aller Seed-Questlines auf den Auslieferungszustand
     * zurück. Inhalte, eigene Questlines und Reihenfolge bleiben unberührt.
     *
     * @returns {number} Anzahl geänderter Questlines
     */
    function resetActiveToSeedDefaults() {
      const seeds = new Map(QUESTLINE_SEEDS.map(seed => [seed.id, seed]))
      let changed = 0

      questlines.value = questlines.value.map(questline => {
        const seed = seeds.get(questline.id)

        if (!seed) {
          return questline
        }

        const active = seed.active !== false

        if (questline.active === active) {
          return questline
        }

        changed += 1

        return {...questline, active}
      })

      if (changed > 0) {
        void saveStore()
      }

      return changed
    }

    return {
      questlines,

      loadStore,
      saveStore,
      resetStore,

      getQuestline,
      addQuestline,
      updateQuestline,
      deleteQuestline,
      resetSeedContent,
      reorderQuestlines,
      moveQuestlineToSection,
      setQuestlineActive,
      markQuestlineRun,
      resetActiveToSeedDefaults
    }

    // endregion PUBLIC API
  }
)
