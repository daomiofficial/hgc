/**
 * -------------------------------------------------------------------------
 * Seed-Sprachtexte
 *
 * Liefert die DE/EN-Texte für ausgelieferte Seeds direkt in den
 * User-Sprachtext-Store (`hgc-language-texts`) – statt sie über vue-i18n
 * zu lösen. So sind beide Sprachen im Sprachtext-Editor sichtbar und
 * editierbar; der Store ergänzt nur fehlende Einträge und überschreibt
 * keine Nutzer-Texte.
 *
 * Neue Seeds/Übersetzungen: Einträge ergänzen und
 * `LANGUAGE_TEXT_SEED_VERSION` erhöhen.
 * -------------------------------------------------------------------------
 */

import {QUESTLINE_SEEDS} from '@/data/questlines/seedQuestlines'
import {STORYLINE_INTENTS} from '@/data/storyline/storylineIntents'

export const LANGUAGE_TEXT_SEED_VERSION = 2

const QUESTLINE_TITLES_EN = {
  'questline-seed-wake': 'Day start',
  'questline-seed-task': 'Task',
  'questline-seed-workout': 'Workout',
  'questline-seed-food': 'Food',
  'questline-seed-skills': 'Skills',
  'questline-seed-sleep': 'Sleep',
  'questline-seed-help': 'Help',
  'questline-seed-social': 'Social',
  'questline-seed-daily-start': 'Daily start',
  'questline-seed-quest-reminder': 'Quest reminder',
  'questline-seed-daytime-offer': 'Time-of-day pick'
}

const QUICK_BUTTON_LABELS_EN = {
  wake: 'Wake',
  sleep: 'Sleep',
  task: 'Task',
  workout: 'Workout',
  food: 'Food',
  skills: 'Skills',
  social: 'Social',
  help: 'Help'
}

const questlineTitleSeeds = QUESTLINE_SEEDS.flatMap(seed => [
  {
    context: 'questline',
    entityId: seed.id,
    field: 'title',
    locale: 'de',
    value: seed.title
  },
  {
    context: 'questline',
    entityId: seed.id,
    field: 'title',
    locale: 'en',
    value: QUESTLINE_TITLES_EN[seed.id] ?? seed.title
  }
])

const quickButtonLabelSeeds = STORYLINE_INTENTS.flatMap(intent => {
  const entityId = `quick-${intent.value}`

  return [
    {
      context: 'quick-button',
      entityId,
      field: 'label',
      locale: 'de',
      value: intent.label
    },
    {
      context: 'quick-button',
      entityId,
      field: 'label',
      locale: 'en',
      value: QUICK_BUTTON_LABELS_EN[intent.value] ?? intent.label
    }
  ]
})

export const LANGUAGE_TEXT_SEEDS = [
  ...questlineTitleSeeds,
  ...quickButtonLabelSeeds
]
