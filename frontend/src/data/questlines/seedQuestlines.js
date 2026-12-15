/**
 * -------------------------------------------------------------------------
 * Questline-Seeds (Demo)
 *
 * Seeds werden nur einmalig ergänzt (seedVersion im Store) und nie
 * überschrieben. Löscht der Nutzer einen Seed, bleibt er gelöscht.
 *
 * `seedContentVersion` füllt neue Seeds mit Inhalten, ersetzt einmalig den
 * alten Workout-Platzhalter (v2), ergänzt Skilltree-Links (v3), tauscht
 * die Platzhalter von Task/Food/Skills gegen echte Einstiege (v4), verbindet
 * Tagesanfang/Sleep mit dem Sleep-Modul (v5, ab v6 direktes Tracking) und
 * stellt die Sleep-Antworten nach oben + öffnet das Modul (v7); v8 entfernt
 * die überflüssigen „Später“-Buttons (der Dialog hat bereits „Schließen“);
 * v9 entfernt die Hilfe-Antworten (reine Info-Questline); v10 ersetzt den
 * unveränderten Task-Seed durch den dreiteiligen Gesprächsfluss; v11 lässt
 * den Narrator nach Seiten-/Skilltree-/Tracking-Antworten offen; v12 ergänzt
 * im Wake-Seed den RLG-Folgeblock und den Branch dorthin; v13 ergänzt
 * Workout- und Frühstück-Folgeblöcke samt Branches; v14 stellt Wake/Sleep
 * auf „Sleep-Modul öffnen“ um (kein automatisches Tracking); v15 sichert
 * das Offenbleiben der Wake/Sleep-Aktionsantworten ab; v16 lässt die
 * Wake-Info-Blöcke bei „Weiter“ enden. v17–v19 bauen die Hierarchie
 * (`parentResponseId`), ersetzen unveränderte Seeds durch den Rework und
 * vereinheitlichen die Ritual-Namen; v20 macht Task zu einem einzelnen
 * Block mit vier Direktaktionen; v21 gibt Food direkte Ziele (Rezepte,
 * Tracker, Statistik-Tab); v22 ergänzt Wake um Musik; v23 stellt die
 * Skilltree-Fokus-Ansicht nach vorn; v24 baut Hilfe zu drei Blöcken aus,
 * v25 lässt Hilfe nur noch über den Weiter-Pfeil blättern, v26 verlinkt den
 * Animations-Test (Tools-Test), v27 benennt ihn so, v28 reduziert Food auf
 * einen Block mit drei Direktaktionen.
 * Nutzer-Inhalte werden nie überschrieben.
 * -------------------------------------------------------------------------
 */

import {STORYLINE_HELP_HTML} from '@/data/storyline/storylineHelp'

export const QUESTLINE_SEED_VERSION = 8
export const QUESTLINE_SEED_CONTENT_VERSION = 44

// Harte Obergrenze für Seed-Antworten: pro Block höchstens fünf Buttons.
// Nutzer-Inhalte bleiben davon unberührt.
export const MAX_SEED_RESPONSES_PER_BLOCK = 5

export const WAKE_QUESTLINE_SEED_ID = 'questline-seed-wake'
export const TASK_QUESTLINE_SEED_ID = 'questline-seed-task'
export const WORKOUT_QUESTLINE_SEED_ID = 'questline-seed-workout'
export const FOOD_QUESTLINE_SEED_ID = 'questline-seed-food'
export const SKILLS_QUESTLINE_SEED_ID = 'questline-seed-skills'
export const SLEEP_QUESTLINE_SEED_ID = 'questline-seed-sleep'
export const HELP_QUESTLINE_SEED_ID = 'questline-seed-help'
export const SOCIAL_QUESTLINE_SEED_ID = 'questline-seed-social'
export const DAILY_START_QUESTLINE_SEED_ID = 'questline-seed-daily-start'
export const QUEST_REMINDER_QUESTLINE_SEED_ID = 'questline-seed-quest-reminder'
export const STORYLINE_KEEPER_QUESTLINE_SEED_ID = 'questline-seed-storyline-keeper'
export const DAYTIME_OFFER_QUESTLINE_SEED_ID = 'questline-seed-daytime-offer'
export const MORNING_REMINDER_QUESTLINE_SEED_ID = 'questline-seed-morning-reminder'

// Alter Platzhalter-Block des Workout-Seeds; wird ab Content-Version 2
// einmalig durch die echten Einstiegs-Blöcke ersetzt.
export const WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID =
  'questline-seed-workout-block'

// `seedAddedIn` sorgt dafür, dass ein neuer Seed nur bei einem Upgrade
// ergänzt wird. Bereits gelöschte ältere Seeds tauchen so nicht wieder auf.
// Ab Content-Version 17 tragen Seed-Blöcke ihre Zugehörigkeit nativ über
// `parentResponseId`; `response.nextBlockId` bleibt Verweisen vorbehalten.
export const QUESTLINE_SEEDS = [
  {
    /*
     * Storyline Keeper: Fallback nach jedem Seitenwechsel aus der Storyline,
     * wenn keine programmierte Questline offen ist. Bewusst minimal – nur
     * „Weiter im Flow" und ein „Weiter", das zurück zur Storyline führt.
     */
    id: STORYLINE_KEEPER_QUESTLINE_SEED_ID,
    title: 'Storyline Keeper',
    trigger: 'storyline-route',
    active: true,
    blocks: [
      {
        id: 'questline-seed-storyline-keeper-block',
        type: 'text',
        title: 'Storyline Keeper',
        text: '<p><strong>Weiter im Flow</strong></p>',
        responses: [
          {
            id: 'questline-seed-storyline-keeper-response-back',
            title: 'Weiter',
            trigger: 'open-route',
            target: '/storyline',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 7
  },
  {
    id: DAILY_START_QUESTLINE_SEED_ID,
    title: 'Tagesanfang',
    trigger: 'wake-window',
    active: false,
    // Rund um die durchschnittliche Aufwachzeit (Sleep-Modul).
    timeWindowBeforeMinutes: 120,
    timeWindowAfterMinutes: 240,
    presentation: 'dialog',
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
    ],
    seedAddedIn: 1
  },
  {
    id: WAKE_QUESTLINE_SEED_ID,
    title: 'Erwachen',
    trigger: 'manual',
    active: true,
    // Content 36: reine Aktions-Questline ohne Dialoge.
    blocks: [],
    actions: [
      {
        id: 'questline-seed-wake-action-sleep',
        title: 'Sleep-Modul öffnen',
        trigger: 'open-rlg-module',
        target: 'sleep',
        closeNarrator: false
      }
    ],
    seedAddedIn: 3
  },
  {
    id: TASK_QUESTLINE_SEED_ID,
    title: 'Task',
    trigger: 'manual',
    active: true,
    blocks: [],
    actions: [
      {
        id: 'questline-seed-task-action-rlg',
        title: 'Quests öffnen',
        trigger: 'open-route',
        target: '/rlg',
        closeNarrator: false
      }
    ],
    seedAddedIn: 1
  },
  {
    id: WORKOUT_QUESTLINE_SEED_ID,
    title: 'Workout',
    trigger: 'manual',
    active: true,
    blocks: [],
    actions: [
      {
        id: 'questline-seed-workout-action-builder',
        title: 'Workout Builder öffnen',
        trigger: 'open-route',
        target: '/builder',
        closeNarrator: false
      }
    ],
    seedAddedIn: 2
  },
  {
    id: FOOD_QUESTLINE_SEED_ID,
    title: 'Food',
    trigger: 'manual',
    active: true,
    blocks: [],
    actions: [
      {
        id: 'questline-seed-food-action-nutrition',
        title: 'Ern├ñhrung öffnen',
        trigger: 'open-route',
        target: '/nutrition',
        closeNarrator: false
      }
    ],
    seedAddedIn: 2
  },
  {
    id: SKILLS_QUESTLINE_SEED_ID,
    title: 'Skills',
    trigger: 'manual',
    active: true,
    blocks: [],
    actions: [
      {
        id: 'questline-seed-skills-action-focus',
        title: 'Skilltrees öffnen',
        trigger: 'open-route',
        target: '/skill-tree/focus',
        closeNarrator: false
      }
    ],
    seedAddedIn: 2
  },
  {
    id: SLEEP_QUESTLINE_SEED_ID,
    title: 'Schlafen',
    trigger: 'manual',
    active: true,
    // Content 36: reine Aktions-Questline ohne Dialoge.
    blocks: [],
    actions: [
      {
        id: 'questline-seed-sleep-action-sleep',
        title: 'Sleep-Modul öffnen',
        trigger: 'open-rlg-module',
        target: 'sleep',
        closeNarrator: false
      }
    ],
    seedAddedIn: 2
  },
  {
    id: HELP_QUESTLINE_SEED_ID,
    title: 'Hilfe',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-help-block',
        type: 'text',
        title: 'Hilfe',
        text: STORYLINE_HELP_HTML,
        responses: [
          {
            id: 'questline-seed-help-response-settings',
            title: 'Einstellungen öffnen',
            trigger: 'open-ui',
            target: 'settings',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-layout',
            title: 'Design anpassen',
            trigger: 'open-ui',
            target: 'layout',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-offline',
            title: 'Offline-Dateien',
            trigger: 'open-ui',
            target: 'offline',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-help-settings',
        type: 'text',
        title: 'Weitere Einstellungen',
        text: [
          '<p><strong>Welche Einstellungen?</strong></p>',
          '<p>Details zu Fortschritt, Zahlen und Algorithmen.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-help-response-tracking',
            title: 'Profil: XP & Mastery',
            trigger: 'open-ui',
            target: 'profile-tracking',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-system-map',
            title: 'System-Map öffnen',
            trigger: 'open-route',
            target: '/system-map',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-algorithms',
            title: 'Algorithmen öffnen',
            trigger: 'open-route',
            target: '/algorithms',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-help-tests',
        type: 'text',
        title: 'Tests & Infos',
        text: [
          '<p><strong>Tests & Infos.</strong></p>',
          '<p>Schau dir Designs an oder lies nach, wer hinter HGC steht.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-help-response-design-test',
            title: 'Design-Test öffnen',
            trigger: 'open-route',
            target: '/design-test',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-tools-test',
            title: 'Animationen testen',
            trigger: 'open-route',
            target: '/tools-test',
            closeNarrator: false
          },
          {
            id: 'questline-seed-help-response-credits',
            title: 'Credits öffnen',
            trigger: 'open-route',
            target: '/credits',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 4
  },
  {
    id: QUEST_REMINDER_QUESTLINE_SEED_ID,
    title: 'Quest-Reminder',
    trigger: 'interval',
    intervalMinutes: 120,
    active: false,
    blocks: [
      {
        id: 'questline-seed-quest-reminder-intro',
        type: 'text',
        title: 'Quest-Reminder',
        text: [
          '<p><strong>Kurzer Reminder.</strong></p>',
          '<p>Hast du noch offene Quests oder Challenges?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-quest-reminder-response-rlg',
            title: 'Dailies & Quests öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-quest-reminder-response-challenges',
            title: 'Challenges ansehen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          },
          {
            id: 'questline-seed-quest-reminder-response-task',
            title: 'Task-Questline starten',
            trigger: 'open-questline',
            target: TASK_QUESTLINE_SEED_ID,
            closeNarrator: false
          },
          {
            id: 'questline-seed-quest-reminder-response-done',
            title: 'Alles erledigt',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-quest-reminder-rlg-info',
        type: 'text',
        title: 'Dailies & Quests',
        parentResponseId: 'questline-seed-quest-reminder-response-rlg',
        nextMode: 'end',
        text: [
          '<p><strong>Was ist noch offen?</strong></p>',
          '<p>Im RLG siehst du deine Quests und Dailies für heute.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-quest-reminder-response-rlg-open',
            title: 'RLG öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-quest-reminder-response-rlg-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-quest-reminder-challenges-info',
        type: 'text',
        title: 'Challenges',
        parentResponseId: 'questline-seed-quest-reminder-response-challenges',
        nextMode: 'end',
        text: [
          '<p><strong>Gemeinsam dranbleiben.</strong></p>',
          '<p>Challenges geben dir ein Ziel und zeigen deinen Fortschritt.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-quest-reminder-response-challenges-open',
            title: 'Challenges öffnen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          },
          {
            id: 'questline-seed-quest-reminder-response-challenges-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 5
  },
  {
    id: DAYTIME_OFFER_QUESTLINE_SEED_ID,
    title: 'Nachmittag Reminder (Demo)',
    trigger: 'time-window',
    timeOfDay: '17:00',
    timeWindowMinutes: 180,
    active: false,
    blocks: [
      {
        id: 'questline-seed-daytime-offer-intro',
        type: 'text',
        title: 'Nachmittag',
        text: [
          '<p>17 Uhr ist rum – willst du eine neue Phase beginnen?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-daytime-offer-response-workout',
            title: 'Workout-Questline',
            trigger: 'open-questline',
            target: WORKOUT_QUESTLINE_SEED_ID,
            closeNarrator: false
          },
          {
            id: 'questline-seed-daytime-offer-response-food',
            title: 'Food-Questline',
            trigger: 'open-questline',
            target: FOOD_QUESTLINE_SEED_ID,
            closeNarrator: false
          },
          {
            id: 'questline-seed-daytime-offer-response-skills',
            title: 'Skills-Questline',
            trigger: 'open-questline',
            target: SKILLS_QUESTLINE_SEED_ID,
            closeNarrator: false
          },
          {
            id: 'questline-seed-daytime-offer-response-task',
            title: 'Task-Questline',
            trigger: 'open-questline',
            target: TASK_QUESTLINE_SEED_ID,
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 5
  },
  {
    id: SOCIAL_QUESTLINE_SEED_ID,
    title: 'Social',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-social-intro',
        type: 'text',
        title: 'Social',
        text: [
          '<p><strong>Social.</strong></p>',
          '<p>Wohin möchtest du? Dein Profil, deine Freunde oder die ',
          'Challenges?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-social-response-profile',
            title: 'Profil öffnen',
            trigger: 'open-route',
            target: '/profile',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-friends',
            title: 'Freunde öffnen',
            trigger: 'open-route',
            target: '/challenges?friends=1',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-challenges',
            title: 'Challenges öffnen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-social-profile-info',
        type: 'text',
        title: 'Profil',
        parentResponseId: 'questline-seed-social-response-profile',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Profil.</strong></p>',
          '<p>Hier siehst du Charakterwerte, Level und Fortschritte.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-social-response-profile-open',
            title: 'Profil öffnen',
            trigger: 'open-route',
            target: '/profile',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-profile-friends',
            title: 'Freunde',
            trigger: 'open-route',
            target: '/challenges?friends=1',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-profile-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-social-friends-info',
        type: 'text',
        title: 'Freunde',
        parentResponseId: 'questline-seed-social-response-friends',
        nextMode: 'end',
        text: [
          '<p><strong>Gemeinsam dranbleiben.</strong></p>',
          '<p>Vergleiche dich mit Freunden und sieh dir Challenges an.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-social-response-friends-open',
            title: 'Freunde öffnen',
            trigger: 'open-route',
            target: '/challenges?friends=1',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-friends-challenges',
            title: 'Challenges',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-friends-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-social-challenges-info',
        type: 'text',
        title: 'Challenges',
        parentResponseId: 'questline-seed-social-response-challenges',
        nextMode: 'end',
        text: [
          '<p><strong>Ein Ziel vor Augen.</strong></p>',
          '<p>Challenges zeigen dir, was gerade gemeinsam läuft.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-social-response-challenges-open',
            title: 'Challenges öffnen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-challenges-friends',
            title: 'Freunde',
            trigger: 'open-route',
            target: '/challenges?friends=1',
            closeNarrator: false
          },
          {
            id: 'questline-seed-social-response-challenges-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 6
  },
  {
    // Morgens (Standard aus): öffnet auf Wunsch die Heute-/Dailies-Seite.
    id: MORNING_REMINDER_QUESTLINE_SEED_ID,
    title: 'Morgen-Reminder',
    trigger: 'time-window',
    timeOfDay: '06:00',
    timeWindowMinutes: 240,
    // Standard aus: Nutzer aktiviert das dynamische Morgenfenster im Editor.
    dynamicWakeWindow: false,
    active: false,
    blocks: [
      {
        id: 'questline-seed-morning-reminder-intro',
        type: 'text',
        title: 'Guten Morgen',
        text: [
          '<p>Guten Morgen! Zeit für deinen Tagesstart – ',
          'öffne die Heute-Seite mit deinen Zielen, Daten und Dailies.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-morning-reminder-open-dailies',
            title: 'Heute öffnen',
            trigger: 'open-route',
            target: '/dailies',
            closeNarrator: true
          }
        ]
      }
    ],
    seedAddedIn: 8
  }
]
