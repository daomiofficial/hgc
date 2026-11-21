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
 * Wake-Info-Blöcke bei „Weiter“ enden.
 * Nutzer-Inhalte werden nie überschrieben.
 * -------------------------------------------------------------------------
 */

import {STORYLINE_HELP_HTML} from '@/data/storyline/storylineHelp'

export const QUESTLINE_SEED_VERSION = 6
export const QUESTLINE_SEED_CONTENT_VERSION = 18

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
export const DAYTIME_OFFER_QUESTLINE_SEED_ID = 'questline-seed-daytime-offer'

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
    id: WAKE_QUESTLINE_SEED_ID,
    title: 'Tagesanfang',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-wake-intro',
        type: 'text',
        title: 'Guten Morgen',
        text: [
          '<p><strong>Guten Morgen!</strong></p>',
          '<p>Womit möchtest du in den Tag starten?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-wake-response-sleep-module',
            title: 'Sleep-Modul öffnen',
            trigger: 'open-rlg-module',
            target: 'sleep',
            closeNarrator: false
          },
          {
            id: 'questline-seed-wake-response-plan',
            title: 'Tagesplan öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-wake-response-morning-flow',
            title: 'Morning Flow starten',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: false
          },
          {
            id: 'questline-seed-wake-response-food',
            title: 'Frühstück planen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-wake-rlg-info',
        type: 'text',
        title: 'Tagesplan im RLG',
        parentResponseId: 'questline-seed-wake-response-plan',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Tagesplan im RLG.</strong></p>',
          '<p>Hier pflegst du deinen Tag: Quests und Dailies abhaken, ',
          'Timer starten, Notizen festhalten und Werte in Bar oder Ticker ',
          'beobachten.</p>',
          '<p>Wenn du fertig bist, kehrst du zur Storyline zurück.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-wake-response-back-storyline',
            title: 'Fertig – zur Storyline',
            trigger: 'open-route',
            target: '/storyline',
            closeNarrator: true
          },
          {
            id: 'questline-seed-wake-response-rlg-quests',
            title: 'Quests öffnen',
            trigger: 'open-rlg-module',
            target: 'quests',
            closeNarrator: false
          },
          {
            id: 'questline-seed-wake-response-rlg-timer',
            title: 'Timer öffnen',
            trigger: 'open-rlg-module',
            target: 'timer',
            closeNarrator: false
          },
          {
            id: 'questline-seed-wake-response-rlg-stay',
            title: 'Im RLG bleiben',
            trigger: 'stay',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-wake-workout-info',
        type: 'text',
        title: 'Morning Flow im Builder',
        parentResponseId: 'questline-seed-wake-response-morning-flow',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Morning Flow im Workout Builder.</strong></p>',
          '<p>Wähle die Playlist, starte das Video und tracke Sätze und ',
          'Wiederholungen direkt daneben. Im Vollbild hat der Video-Player ',
          'Vorrang – der Narrator tritt so lange zurück.</p>',
          '<p>Wenn du fertig bist, geht es zurück zur Storyline.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-wake-response-workout-back',
            title: 'Fertig – zur Storyline',
            trigger: 'open-route',
            target: '/storyline',
            closeNarrator: true
          },
          {
            id: 'questline-seed-wake-response-workout-stay',
            title: 'Im Builder bleiben',
            trigger: 'stay',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-wake-food-info',
        type: 'text',
        title: 'Frühstück im Tracker',
        parentResponseId: 'questline-seed-wake-response-food',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Frühstück im Ernährungstracker.</strong></p>',
          '<p>Suche Lebensmittel oder Rezepte, wähle die Menge und ordne ',
          'sie dem Frühstück zu. Eigene Lebensmittel kannst du dort ebenfalls ',
          'anlegen.</p>',
          '<p>Wenn du fertig bist, geht es zurück zur Storyline.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-wake-response-food-back',
            title: 'Fertig – zur Storyline',
            trigger: 'open-route',
            target: '/storyline',
            closeNarrator: true
          },
          {
            id: 'questline-seed-wake-response-food-stay',
            title: 'Im Tracker bleiben',
            trigger: 'stay',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 3
  },
  {
    id: TASK_QUESTLINE_SEED_ID,
    title: 'Task',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-task-block',
        type: 'text',
        title: 'Was steht heute an?',
        text: [
          '<p><strong>Was steht heute an?</strong></p>',
          '<p>Wir müssen nicht alles auf einmal. Such dir den Einstieg, ',
          'der gerade passt.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-rlg',
            title: 'Dailies & Quests öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-challenges',
            title: 'Challenges ansehen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-breakdown',
            title: 'Große Aufgabe zerlegen',
            trigger: 'next',
            target: '',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-overwhelm',
            title: 'Zu viel im Kopf',
            trigger: 'next',
            target: '',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-plan',
            title: 'Drei Dinge priorisieren',
            trigger: 'next',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-task-plan',
        type: 'text',
        title: 'Aufgabe zerlegen',
        parentResponseId: 'questline-seed-task-response-breakdown',
        nextMode: 'end',
        text: [
          '<p><strong>Erst sortieren, dann entscheiden.</strong></p>',
          '<p>Schreib alles auf, was dir durch den Kopf geht. Danach ',
          'markierst du nur eine Sache, die heute wirklich zählt – der Rest ',
          'darf warten.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-tasks',
            title: 'Aufgabenliste öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-mark-one',
            title: 'Eine Sache markieren',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-workout',
            title: 'Erst bewegen',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-pause',
            title: 'Fertig für jetzt',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-task-focus',
        type: 'text',
        title: 'Drei Dinge priorisieren',
        parentResponseId: 'questline-seed-task-response-plan',
        nextMode: 'end',
        text: [
          '<p><strong>Zehn Minuten reichen für den Anfang.</strong></p>',
          '<p>Nimm dir den kleinsten nächsten Schritt. Danach darfst du ',
          'neu entscheiden: weitermachen oder bewusst aufhören.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-ten-minutes',
            title: '10 Minuten starten',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-workout-break',
            title: 'Workout als Pause',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-food',
            title: 'Ernährung planen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-task-clear',
        type: 'text',
        title: 'Kopf leeren',
        parentResponseId: 'questline-seed-task-response-overwhelm',
        nextMode: 'end',
        text: [
          '<p><strong>Drei Minuten reichen.</strong></p>',
          '<p>Atme einmal tief durch und schreib die Gedanken auf, die dich ',
          'gerade blockieren. Danach suchst du dir die kleinste nächste ',
          'Handlung – nicht die perfekte.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-breathe',
            title: 'Kurz atmen',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'breathwork',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-write',
            title: 'Gedanken notieren',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-task-response-clear-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 1
  },
  {
    id: WORKOUT_QUESTLINE_SEED_ID,
    title: 'Workout',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-workout-intro',
        type: 'text',
        title: 'Workout: Einstieg',
        text: [
          '<p><strong>Bereit für dein Workout?</strong></p>',
          '<p>Ich kann dir den Workout Builder öffnen, deinen Skilltree ',
          'zeigen oder erst gemeinsam sortieren, was heute dran ist.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-workout-response-builder',
            title: 'Workout Builder öffnen',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-morning-flow',
            title: 'Morning Flow starten',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-skilltree',
            title: 'Zum Skilltree',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'strength',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-orient',
            title: 'Erst orientieren',
            trigger: 'next',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-workout-orient',
        type: 'text',
        title: 'Orientierung',
        parentResponseId: 'questline-seed-workout-response-orient',
        nextMode: 'end',
        text: [
          '<p>Im Skilltree siehst du, welche Fähigkeiten du gerade ',
          'ausbaust. Such dir dort einen Fokus und starte danach ein ',
          'passendes Workout – oder verwalte deine Trees, wenn du ',
          'mehrere hast.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-workout-response-focus-tree',
            title: 'Skilltree öffnen',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'strength',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-manage-trees',
            title: 'Skilltrees verwalten',
            trigger: 'open-route',
            target: '/skill-tree/manage',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-builder-late',
            title: 'Workout Builder',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-workout-builder-info',
        type: 'text',
        title: 'Im Workout Builder',
        parentResponseId: 'questline-seed-workout-response-builder',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Workout im Builder.</strong></p>',
          '<p>Wähle eine Playlist, starte ein Video und tracke Sätze und ',
          'Wiederholungen direkt daneben. Im Vollbild hat das Video Vorrang.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-workout-response-builder-open',
            title: 'Builder öffnen',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-builder-flow',
            title: 'Morning Flow',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-builder-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-workout-morning-info',
        type: 'text',
        title: 'Morning Flow',
        parentResponseId: 'questline-seed-workout-response-morning-flow',
        nextMode: 'end',
        text: [
          '<p><strong>Kurz und fokussiert in den Tag.</strong></p>',
          '<p>Der Morning Flow ist eine kurze Playlist für den Start. ',
          'Du kannst sie direkt im Builder starten.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-workout-response-morning-open',
            title: 'Morning Flow starten',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-morning-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-workout-skilltree-info',
        type: 'text',
        title: 'Skilltree wählen',
        parentResponseId: 'questline-seed-workout-response-skilltree',
        nextMode: 'end',
        text: [
          '<p><strong>Woran möchtest du arbeiten?</strong></p>',
          '<p>Wähle einen Tree und schau, welche Fähigkeiten du ausbaust.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-workout-response-tree-strength',
            title: 'Strength',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'strength',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-tree-calisthenics',
            title: 'Calisthenics',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'calisthenics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-tree-breathwork',
            title: 'Breathwork',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'breathwork',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-tree-all',
            title: 'Alle Trees',
            trigger: 'open-route',
            target: '/skill-tree',
            closeNarrator: false
          },
          {
            id: 'questline-seed-workout-response-tree-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 2
  },
  {
    id: FOOD_QUESTLINE_SEED_ID,
    title: 'Food',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-food-block',
        type: 'text',
        title: 'Food: Einstieg',
        text: [
          '<p><strong>Wie möchtest du heute essen?</strong></p>',
          '<p>Ich kann dir den Ernährungstracker öffnen oder mit dir den ',
          'Tag grob planen.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-food-response-tracker',
            title: 'Ernährung öffnen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-stats',
            title: 'Statistik ansehen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-plan',
            title: 'Erst planen',
            trigger: 'next',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-food-plan',
        type: 'text',
        title: 'Mahlzeit planen',
        parentResponseId: 'questline-seed-food-response-plan',
        nextMode: 'end',
        text: [
          '<p>Plane eine einfache Mahlzeit mit Protein, Gemüse und einer ',
          'Kohlenhydratquelle. Du kannst sie direkt im Tracker ',
          'nachtragen.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-food-response-plan-tracker',
            title: 'Zum Tracker',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-plan-stats',
            title: 'Statistik öffnen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-food-tracker-info',
        type: 'text',
        title: 'Im Ernährungstracker',
        parentResponseId: 'questline-seed-food-response-tracker',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Tag im Tracker.</strong></p>',
          '<p>Suche Lebensmittel oder Rezepte, wähle die Menge und ordne ',
          'sie einer Mahlzeit zu.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-food-response-tracker-open',
            title: 'Tracker öffnen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-tracker-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-food-stats-info',
        type: 'text',
        title: 'Nutrition-Statistik',
        parentResponseId: 'questline-seed-food-response-stats',
        nextMode: 'end',
        text: [
          '<p><strong>Deine Muster über die Zeit.</strong></p>',
          '<p>Die Statistik zeigt dir deine Einträge und Entwicklungen.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-food-response-stats-open',
            title: 'Statistik öffnen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-food-response-stats-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 2
  },
  {
    id: SKILLS_QUESTLINE_SEED_ID,
    title: 'Skills',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-skills-block',
        type: 'text',
        title: 'Skills: Tree wählen',
        text: [
          '<p><strong>Woran möchtest du arbeiten?</strong></p>',
          '<p>Wähle einen Tree – ich springe direkt hinein.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-skills-response-strength',
            title: 'Strength',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'strength',
            closeNarrator: false
          },
          {
            id: 'questline-seed-skills-response-calisthenics',
            title: 'Calisthenics',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'calisthenics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-skills-response-breathwork',
            title: 'Breathwork',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'breathwork',
            closeNarrator: false
          },
          {
            id: 'questline-seed-skills-response-overview',
            title: 'Alle Trees',
            trigger: 'open-route',
            target: '/skill-tree',
            closeNarrator: false
          },
          {
            id: 'questline-seed-skills-response-manage',
            title: 'Verwalten',
            trigger: 'open-route',
            target: '/skill-tree/manage',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 2
  },
  {
    id: SLEEP_QUESTLINE_SEED_ID,
    title: 'Sleep',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-sleep-intro',
        type: 'text',
        title: 'Feierabend',
        text: [
          '<p><strong>Der Tag ist vorbei.</strong></p>',
          '<p>Möchtest du noch etwas abschließen oder direkt ',
          'Feierabend machen?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-sleep-module',
            title: 'Sleep-Modul öffnen',
            trigger: 'open-rlg-module',
            target: 'sleep',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-rlg',
            title: 'Tagesabschluss im RLG',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-stats',
            title: 'Statistik ansehen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-food',
            title: 'Ernährung nachtragen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-later',
            title: 'Gute Nacht',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-sleep-module-info',
        type: 'text',
        title: 'Sleep-Modul',
        parentResponseId: 'questline-seed-sleep-response-sleep-module',
        nextMode: 'end',
        text: [
          '<p><strong>Schlaf erfassen.</strong></p>',
          '<p>Im Sleep-Modul trägst du Aufwachen oder Schlafen direkt ein.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-module-open',
            title: 'Sleep-Modul öffnen',
            trigger: 'open-rlg-module',
            target: 'sleep',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-module-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-sleep-rlg-info',
        type: 'text',
        title: 'Tagesabschluss',
        parentResponseId: 'questline-seed-sleep-response-rlg',
        nextMode: 'end',
        text: [
          '<p><strong>Den Tag abschließen.</strong></p>',
          '<p>Im RLG hakst du Quests ab und ordnest den Tag.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-rlg-open',
            title: 'RLG öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-rlg-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-sleep-stats-info',
        type: 'text',
        title: 'Statistik',
        parentResponseId: 'questline-seed-sleep-response-stats',
        nextMode: 'end',
        text: [
          '<p><strong>Deine Entwicklung.</strong></p>',
          '<p>Die Statistik zeigt dir deine Einträge und Muster.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-stats-open',
            title: 'Statistik öffnen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-stats-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-sleep-food-info',
        type: 'text',
        title: 'Ernährung nachtragen',
        parentResponseId: 'questline-seed-sleep-response-food',
        nextMode: 'end',
        text: [
          '<p><strong>Noch etwas offen?</strong></p>',
          '<p>Im Tracker kannst du Mahlzeiten nachtragen.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-food-open',
            title: 'Tracker öffnen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-sleep-response-food-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      }
    ],
    seedAddedIn: 3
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
        responses: []
      }
    ],
    seedAddedIn: 4
  },
  {
    id: DAILY_START_QUESTLINE_SEED_ID,
    title: 'Tagesstart',
    trigger: 'session-start',
    active: true,
    blocks: [
      {
        id: 'questline-seed-daily-start-intro',
        type: 'text',
        title: 'Tagesstart',
        text: [
          '<p><strong>Erstes Mal heute.</strong></p>',
          '<p>Schön, dass du da bist. Womit möchtest du in den Tag starten?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-daily-start-response-wake',
            title: 'Tagesanfang öffnen',
            trigger: 'open-questline',
            target: WAKE_QUESTLINE_SEED_ID,
            closeNarrator: false
          },
          {
            id: 'questline-seed-daily-start-response-rlg',
            title: 'Dailies & Quests',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-daily-start-response-food',
            title: 'Frühstück planen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-daily-start-rlg-info',
        type: 'text',
        title: 'Dailies & Quests',
        parentResponseId: 'questline-seed-daily-start-response-rlg',
        nextMode: 'end',
        text: [
          '<p><strong>Dein Tagesplan.</strong></p>',
          '<p>Im RLG siehst du Quests, Dailies und Timer für heute.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-daily-start-response-rlg-open',
            title: 'RLG öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: false
          },
          {
            id: 'questline-seed-daily-start-response-rlg-stay',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: false
          }
        ]
      },
      {
        id: 'questline-seed-daily-start-food-info',
        type: 'text',
        title: 'Frühstück planen',
        parentResponseId: 'questline-seed-daily-start-response-food',
        nextMode: 'end',
        text: [
          '<p><strong>Gut starten.</strong></p>',
          '<p>Plane dein Frühstück direkt im Ernährungstracker.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-daily-start-response-food-open',
            title: 'Tracker öffnen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: false
          },
          {
            id: 'questline-seed-daily-start-response-food-stay',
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
    id: QUEST_REMINDER_QUESTLINE_SEED_ID,
    title: 'Quest-Reminder',
    trigger: 'interval',
    intervalMinutes: 120,
    active: true,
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
    title: 'Tageszeit-Angebot',
    trigger: 'time-window',
    timeOfDay: '17:00',
    timeWindowMinutes: 180,
    active: true,
    blocks: [
      {
        id: 'questline-seed-daytime-offer-intro',
        type: 'text',
        title: 'Tageszeit-Angebot',
        text: [
          '<p><strong>Der Nachmittag neigt sich.</strong></p>',
          '<p>Was passt jetzt noch in deinen Tag?</p>'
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
  }
]
