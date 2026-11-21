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
 * v9 entfernt die Hilfe-Antworten (reine Info-Questline).
 * Nutzer-Inhalte werden nie überschrieben.
 * -------------------------------------------------------------------------
 */

import {STORYLINE_HELP_HTML} from '@/data/storyline/storylineHelp'

export const QUESTLINE_SEED_VERSION = 4
export const QUESTLINE_SEED_CONTENT_VERSION = 9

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

// Alter Platzhalter-Block des Workout-Seeds; wird ab Content-Version 2
// einmalig durch die echten Einstiegs-Blöcke ersetzt.
export const WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID =
  'questline-seed-workout-block'

// `seedAddedIn` sorgt dafür, dass ein neuer Seed nur bei einem Upgrade
// ergänzt wird. Bereits gelöschte ältere Seeds tauchen so nicht wieder auf.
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
        text: [
          '<p><strong>Guten Morgen!</strong></p>',
          '<p>Womit möchtest du in den Tag starten?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-wake-response-sleep-module',
            title: 'Aufwachen erfassen',
            trigger: 'track-sleep',
            target: 'wake',
            closeNarrator: true,
            openModule: true
          },
          {
            id: 'questline-seed-wake-response-plan',
            title: 'Tagesplan öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: true
          },
          {
            id: 'questline-seed-wake-response-morning-flow',
            title: 'Morning Flow starten',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: true
          },
          {
            id: 'questline-seed-wake-response-food',
            title: 'Frühstück planen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: true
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
        text: [
          '<p><strong>Was steht heute an?</strong></p>',
          '<p>Ich kann dir deine Quests öffnen, Challenges zeigen oder mit ',
          'dir die wichtigsten drei Dinge sortieren.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-rlg',
            title: 'Dailies & Quests öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: true
          },
          {
            id: 'questline-seed-task-response-challenges',
            title: 'Challenges ansehen',
            trigger: 'open-route',
            target: '/challenges',
            closeNarrator: true
          },
          {
            id: 'questline-seed-task-response-plan',
            title: 'Erst planen',
            trigger: 'next',
            target: '',
            closeNarrator: true
          }
        ]
      },
      {
        id: 'questline-seed-task-plan',
        type: 'text',
        text: [
          '<p>Priorisiere drei Dinge: eine wichtige Aufgabe, eine kleine ',
          'Bewegungseinheit und eine Mahlzeit, die dir gut tut.</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-task-response-tasks',
            title: 'Aufgaben öffnen',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: true
          },
          {
            id: 'questline-seed-task-response-workout',
            title: 'Workout planen',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: true
          },
          {
            id: 'questline-seed-task-response-food',
            title: 'Ernährung planen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: true
          },
          {
            id: 'questline-seed-task-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: true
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
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-morning-flow',
            title: 'Morning Flow starten',
            trigger: 'open-route',
            target: '/builder',
            subsection: 'Morning Flow',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-skilltree',
            title: 'Zum Skilltree',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'strength',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-orient',
            title: 'Erst orientieren',
            trigger: 'next',
            target: '',
            closeNarrator: true
          }
        ]
      },
      {
        id: 'questline-seed-workout-orient',
        type: 'text',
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
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-manage-trees',
            title: 'Skilltrees verwalten',
            trigger: 'open-route',
            target: '/skill-tree/manage',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-builder-late',
            title: 'Workout Builder',
            trigger: 'open-route',
            target: '/builder',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: true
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
            closeNarrator: true
          },
          {
            id: 'questline-seed-food-response-stats',
            title: 'Statistik ansehen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: true
          },
          {
            id: 'questline-seed-food-response-plan',
            title: 'Erst planen',
            trigger: 'next',
            target: '',
            closeNarrator: true
          }
        ]
      },
      {
        id: 'questline-seed-food-plan',
        type: 'text',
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
            closeNarrator: true
          },
          {
            id: 'questline-seed-food-response-plan-stats',
            title: 'Statistik öffnen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: true
          },
          {
            id: 'questline-seed-food-response-done',
            title: 'Fertig',
            trigger: 'close',
            target: '',
            closeNarrator: true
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
            closeNarrator: true
          },
          {
            id: 'questline-seed-skills-response-calisthenics',
            title: 'Calisthenics',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'calisthenics',
            closeNarrator: true
          },
          {
            id: 'questline-seed-skills-response-breathwork',
            title: 'Breathwork',
            trigger: 'open-route',
            target: '/skill-tree',
            subsection: 'breathwork',
            closeNarrator: true
          },
          {
            id: 'questline-seed-skills-response-overview',
            title: 'Alle Trees',
            trigger: 'open-route',
            target: '/skill-tree',
            closeNarrator: true
          },
          {
            id: 'questline-seed-skills-response-manage',
            title: 'Verwalten',
            trigger: 'open-route',
            target: '/skill-tree/manage',
            closeNarrator: true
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
        text: [
          '<p><strong>Der Tag ist vorbei.</strong></p>',
          '<p>Möchtest du noch etwas abschließen oder direkt ',
          'Feierabend machen?</p>'
        ].join(''),
        responses: [
          {
            id: 'questline-seed-sleep-response-sleep-module',
            title: 'Schlafen gehen',
            trigger: 'track-sleep',
            target: 'sleep',
            closeNarrator: true,
            openModule: true
          },
          {
            id: 'questline-seed-sleep-response-rlg',
            title: 'Tagesabschluss im RLG',
            trigger: 'open-route',
            target: '/rlg',
            closeNarrator: true
          },
          {
            id: 'questline-seed-sleep-response-stats',
            title: 'Statistik ansehen',
            trigger: 'open-route',
            target: '/statistics',
            closeNarrator: true
          },
          {
            id: 'questline-seed-sleep-response-food',
            title: 'Ernährung nachtragen',
            trigger: 'open-route',
            target: '/nutrition',
            closeNarrator: true
          },
          {
            id: 'questline-seed-sleep-response-later',
            title: 'Gute Nacht',
            trigger: 'close',
            target: '',
            closeNarrator: true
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
        text: STORYLINE_HELP_HTML,
        responses: []
      }
    ],
    seedAddedIn: 4
  }
]
