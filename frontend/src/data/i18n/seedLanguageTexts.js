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

export const LANGUAGE_TEXT_SEED_VERSION = 15

const QUESTLINE_TITLES_EN = {
  'questline-seed-wake': 'Wake',
  'questline-seed-task': 'Task',
  'questline-seed-workout': 'Workout',
  'questline-seed-food': 'Food',
  'questline-seed-skills': 'Skills',
  'questline-seed-sleep': 'Sleep',
  'questline-seed-help': 'Help',
  'questline-seed-social': 'Social',
  'questline-seed-daily-start': 'Daily start',
  'questline-seed-quest-reminder': 'Quest reminder',
  'questline-seed-daytime-offer': 'Afternoon reminder (demo)',
  'questline-seed-morning-reminder': 'Morning reminder'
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

const QUICK_BUTTON_SUBTITLES_EN = {
  wake: 'Day start',
  sleep: 'Day end',
  task: "Today's focus",
  workout: 'Start training',
  food: 'Log a meal',
  skills: 'Abilities',
  social: 'Profile & friends',
  help: 'Commands & tips'
}

const BLOCK_TITLES_EN = {
  'Aufgabe zerlegen': 'Break down the task',
  'Challenges': 'Challenges',
  'Dailies & Quests': 'Dailies & quests',
  'Drei Dinge priorisieren': 'Prioritize three things',
  'Ernährung nachtragen': 'Log nutrition',
  'Feierabend': 'Wind down',
  'Food: Einstieg': 'Food: Start',
  'Freunde': 'Friends',
  'Frühstück im Tracker': 'Breakfast in the tracker',
  'Frühstück planen': 'Plan breakfast',
  'Guten Morgen': 'Good morning',
  'Heute öffnen': 'Open today',
  'Hilfe': 'Help',
  'Im Ernährungstracker': 'In the nutrition tracker',
  'Im Workout Builder': 'In the Workout Builder',
  'Kopf leeren': 'Clear your head',
  'Mahlzeit planen': 'Plan a meal',
  'Nachmittag': 'Afternoon',
  'Morning Flow': 'Morning Flow',
  'Morning Flow im Builder': 'Morning Flow in the Builder',
  'Nutrition-Statistik': 'Nutrition stats',
  'Orientierung': 'Orientation',
  'Profil': 'Profile',
  'Quest-Reminder': 'Quest reminder',
  'Skills: Tree wählen': 'Skills: Choose a tree',
  'Skilltree wählen': 'Choose a skill tree',
  'Sleep-Modul': 'Sleep module',
  'Social': 'Social',
  'Statistik': 'Statistics',
  'Tagesabschluss': 'Daily wrap-up',
  'Tagesplan im RLG': 'Day plan in the RLG',
  'Tagesstart': 'Daily start',
  'Tageszeit-Angebot': 'Time-of-day pick',
  'Tests & Infos': 'Tests & info',
  'Weitere Einstellungen': 'More settings',
  'Was steht heute an?': 'What is on today?',
  'Workout: Einstieg': 'Workout: Start'
}

const RESPONSE_TITLES_EN = {
  '10-Minuten-Fokus': '10-minute focus',
  '10 Minuten starten': 'Start 10 minutes',
  'Alle Trees': 'All trees',
  'Algorithmen öffnen': 'Open algorithms',
  'Alles erledigt': 'All done',
  'Aufgabenliste öffnen': 'Open task list',
  'Breathwork': 'Breathwork',
  'Builder öffnen': 'Open Builder',
  'Calisthenics': 'Calisthenics',
  'Challenges': 'Challenges',
  'Challenges ansehen': 'View challenges',
  'Challenges öffnen': 'Open challenges',
  'Dailies & Quests': 'Dailies & quests',
  'Dailies & Quests öffnen': 'Open dailies & quests',
  'Design anpassen': 'Adjust design',
  'Design-Test öffnen': 'Open design test',
  'Drei Dinge priorisieren': 'Prioritize three things',
  'Eine Sache markieren': 'Check one thing off',
  'Einstellungen öffnen': 'Open settings',
  'Ernährung loggen': 'Log nutrition',
  'Ernährung nachtragen': 'Log nutrition',
  'Ernährung planen': 'Plan nutrition',
  'Ernährung öffnen': 'Open nutrition',
  'Erst bewegen': 'Move first',
  'Erst orientieren': 'Get oriented first',
  'Erst planen': 'Plan first',
  'Fertig': 'Done',
  'Fertig für jetzt': 'Done for now',
  'Fertig – zur Storyline': 'Done – back to Storyline',
  'Food-Questline': 'Food questline',
  'Freunde': 'Friends',
  'Freunde öffnen': 'Open friends',
  'Frühstück planen': 'Plan breakfast',
  'Gedanken notieren': 'Write thoughts down',
  'Große Aufgabe zerlegen': 'Break down a big task',
  'Gute Nacht': 'Good night',
  'Im Builder bleiben': 'Stay in the Builder',
  'Im RLG bleiben': 'Stay in the RLG',
  'Im Tracker bleiben': 'Stay in the tracker',
  'Kopf leeren': 'Clear your head',
  'Kurz atmen': 'Breathe for a moment',
  'Main Skilltrees': 'Main skill trees',
  'Morning Flow': 'Morning Flow',
  'Morning Flow starten': 'Start Morning Flow',
  'Profil öffnen': 'Open profile',
  'Profil: XP & Mastery': 'Profile: XP & mastery',
  'Offline-Dateien': 'Offline files',
  'Quests öffnen': 'Open quests',
  'Rezepte öffnen': 'Open recipes',
  'RLG öffnen': 'Open RLG',
  'Skills-Questline': 'Skills questline',
  'Skilltree öffnen': 'Open skill tree',
  'Skilltrees verwalten': 'Manage skill trees',
  '3 Main Trees': '3 main trees',
  'Sleep-Modul öffnen': 'Open Sleep module',
  'Statistik ansehen': 'View statistics',
  'Storyline öffnen': 'Open storyline',
  'System-Map öffnen': 'Open system map',
  'Statistik öffnen': 'Open statistics',
  'Strength': 'Strength',
  'Tagesabschluss im RLG': 'Daily wrap-up in the RLG',
  'Tagesanfang öffnen': 'Open day start',
  'Tagesanfang loggen': 'Log day start',
  'Tagesplan öffnen': 'Open day plan',
  'Task-Questline': 'Task questline',
  'Task-Questline starten': 'Start Task questline',
  'Timer öffnen': 'Open timer',
  'Tracker öffnen': 'Open tracker',
  'Verwalten': 'Manage',
  'Workout Builder': 'Workout Builder',
  'Workout Builder öffnen': 'Open Workout Builder',
  'Workout als Pause': 'Workout as a break',
  'Workout Skilltrees ansehen': 'View workout skill trees',
  'Animationen testen': 'Test animations',
  'Workout-Questline': 'Workout questline',
  'Weitere Einstellungen': 'More settings',
  'Credits öffnen': 'Open credits',
  'Zu viel im Kopf': 'Too much in your head',
  'Zum Skilltree': 'To the skill tree',
  'Zum Tracker': 'To the tracker'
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

const quickButtonSubtitleSeeds = STORYLINE_INTENTS.flatMap(intent => {
  const subtitle = String(intent.subtitle || '').trim()

  if (!subtitle) {
    return []
  }

  return [{
    context: 'quick-button',
    entityId: `quick-${intent.value}`,
    field: 'subtitle',
    locale: 'en',
    value: QUICK_BUTTON_SUBTITLES_EN[intent.value] ?? subtitle
  }]
})

const blockTitleSeeds = QUESTLINE_SEEDS.flatMap(seed => (
  seed.blocks.flatMap(block => {
    const title = String(block.title || '').trim()

    if (!title) {
      return []
    }

    return [{
      context: 'questline-block',
      entityId: block.id,
      field: 'title',
      locale: 'en',
      value: BLOCK_TITLES_EN[title] ?? title
    }]
  })
))

const responseTitleSeeds = QUESTLINE_SEEDS.flatMap(seed => (
  seed.blocks.flatMap(block => (
    (block.responses ?? []).flatMap(response => {
      const title = String(response.title || '').trim()

      if (!title) {
        return []
      }

      return [{
        context: 'questline-response',
        entityId: response.id,
        field: 'title',
        locale: 'en',
        value: RESPONSE_TITLES_EN[title] ?? title
      }]
    })
  ))
))

export const LANGUAGE_TEXT_SEEDS = [
  ...questlineTitleSeeds,
  ...quickButtonLabelSeeds,
  ...quickButtonSubtitleSeeds,
  ...blockTitleSeeds,
  ...responseTitleSeeds
]

/**
 * Einmalige Korrekturen für bereits ausgelieferte Seed-Sprachtexte.
 * `from` wird nur ersetzt, wenn der Nutzer den Wert nicht verändert hat.
 */
export const LANGUAGE_TEXT_REWRITES = [
  {
    context: 'questline',
    entityId: 'questline-seed-wake',
    field: 'title',
    locale: 'de',
    from: 'Tagesanfang',
    to: 'Erwachen'
  },
  {
    context: 'questline',
    entityId: 'questline-seed-wake',
    field: 'title',
    locale: 'en',
    from: 'Day start',
    to: 'Wake'
  },
  {
    context: 'questline',
    entityId: 'questline-seed-sleep',
    field: 'title',
    locale: 'de',
    from: 'Sleep',
    to: 'Schlafen'
  },
  {
    context: 'quick-button',
    entityId: 'quick-wake',
    field: 'label',
    locale: 'de',
    from: 'Tagesanfang',
    to: 'Erwachen'
  },
  {
    context: 'quick-button',
    entityId: 'quick-wake',
    field: 'subtitle',
    locale: 'en',
    from: 'Start your routine',
    to: 'Day start'
  },
  {
    context: 'quick-button',
    entityId: 'quick-sleep',
    field: 'label',
    locale: 'de',
    from: 'Sleep',
    to: 'Schlafen'
  },
  {
    context: 'quick-button',
    entityId: 'quick-sleep',
    field: 'subtitle',
    locale: 'en',
    from: 'Close the day',
    to: 'Day end'
  },
  {
    context: 'quick-button',
    entityId: 'quick-task',
    field: 'subtitle',
    locale: 'en',
    from: 'Find focus',
    to: "Today's focus"
  },
  {
    context: 'quick-button',
    entityId: 'quick-food',
    field: 'subtitle',
    locale: 'en',
    from: 'Plan a meal',
    to: 'Log a meal'
  },
  {
    context: 'quick-button',
    entityId: 'quick-skills',
    field: 'subtitle',
    locale: 'en',
    from: 'Open a tree',
    to: 'Abilities'
  },
  {
    context: 'questline-response',
    entityId: 'questline-seed-workout-response-skilltree',
    field: 'title',
    locale: 'en',
    from: 'To the skill tree',
    to: 'View workout skill trees'
  },
  {
    context: 'questline-response',
    entityId: 'questline-seed-daily-start-response-wake',
    field: 'title',
    locale: 'en',
    from: 'Open day start',
    to: 'Log day start'
  },
  {
    context: 'questline',
    entityId: 'questline-seed-daytime-offer',
    field: 'title',
    locale: 'de',
    from: 'Tageszeit-Angebot',
    to: 'Nachmittag Reminder (Demo)'
  },
  {
    context: 'questline',
    entityId: 'questline-seed-daytime-offer',
    field: 'title',
    locale: 'en',
    from: 'Time-of-day pick',
    to: 'Afternoon reminder (demo)'
  },
  {
    context: 'questline-block',
    entityId: 'questline-seed-daytime-offer-intro',
    field: 'title',
    locale: 'en',
    from: 'Time-of-day pick',
    to: 'Afternoon'
  }
]
