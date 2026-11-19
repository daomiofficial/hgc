/**
 * -------------------------------------------------------------------------
 * Questline-Seeds (Demo)
 *
 * Seeds werden nur einmalig ergänzt (seedVersion im Store) und nie
 * überschrieben. Löscht der Nutzer einen Seed, bleibt er gelöscht.
 *
 * `seedContentVersion` füllt neue Seeds mit Inhalten und ersetzt einmalig
 * den alten Workout-Platzhalter (v2), sofern der Block unverändert ist.
 * Nutzer-Inhalte werden nie überschrieben.
 * -------------------------------------------------------------------------
 */

export const QUESTLINE_SEED_VERSION = 2
export const QUESTLINE_SEED_CONTENT_VERSION = 2

export const TASK_QUESTLINE_SEED_ID = 'questline-seed-task'
export const WORKOUT_QUESTLINE_SEED_ID = 'questline-seed-workout'
export const FOOD_QUESTLINE_SEED_ID = 'questline-seed-food'
export const SKILLS_QUESTLINE_SEED_ID = 'questline-seed-skills'

// Alter Platzhalter-Block des Workout-Seeds; wird ab Content-Version 2
// einmalig durch die echten Einstiegs-Blöcke ersetzt.
export const WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID =
  'questline-seed-workout-block'

// `seedAddedIn` sorgt dafür, dass ein neuer Seed nur bei einem Upgrade
// ergänzt wird. Bereits gelöschte ältere Seeds tauchen so nicht wieder auf.
export const QUESTLINE_SEEDS = [
  {
    id: TASK_QUESTLINE_SEED_ID,
    title: 'Task',
    trigger: 'manual',
    active: true,
    blocks: [
      {
        id: 'questline-seed-task-block',
        type: 'text',
        text: 'Task-Questline (Platzhalter). Hier entsteht später deine Aufgaben-Questline mit TODOs, Dailies und nächsten Schritten.'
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
            id: 'questline-seed-workout-response-skilltree',
            title: 'Zum Skilltree',
            trigger: 'open-route',
            target: '/skill-tree',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-orient',
            title: 'Erst orientieren',
            trigger: 'next',
            target: '',
            closeNarrator: true
          },
          {
            id: 'questline-seed-workout-response-later',
            title: 'Später',
            trigger: 'close',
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
        text: 'Food-Questline (Platzhalter). Hier entsteht später dein Einstieg in den Ernährungstracker.'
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
        text: 'Skills-Questline (Platzhalter). Hier entsteht später dein Einstieg in den Skilltree.'
      }
    ],
    seedAddedIn: 2
  }
]
