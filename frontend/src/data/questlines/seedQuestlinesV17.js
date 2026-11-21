// Eingefrorener Seed-Stand vor dem Hierarchie-Rework (Content v17).
// Nur für die einmalige v18-Migration: unveränderte Seeds werden ersetzt.
export const QUESTLINE_SEEDS_V17 = [
  {
    "id": "questline-seed-wake",
    "title": "Tagesanfang",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-wake-intro",
        "type": "text",
        "text": "<p><strong>Guten Morgen!</strong></p><p>Womit möchtest du in den Tag starten?</p>",
        "responses": [
          {
            "id": "questline-seed-wake-response-sleep-module",
            "title": "Sleep-Modul öffnen",
            "trigger": "open-rlg-module",
            "target": "sleep",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-wake-response-plan",
            "title": "Tagesplan öffnen",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-wake-response-morning-flow",
            "title": "Morning Flow starten",
            "trigger": "open-route",
            "target": "/builder",
            "subsection": "Morning Flow",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-wake-response-food",
            "title": "Frühstück planen",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-wake-rlg-info",
        "type": "text",
        "parentResponseId": "questline-seed-wake-response-plan",
        "nextMode": "end",
        "text": "<p><strong>Dein Tagesplan im RLG.</strong></p><p>Hier pflegst du deinen Tag: Quests und Dailies abhaken, Timer starten, Notizen festhalten und Werte in Bar oder Ticker beobachten.</p><p>Wenn du fertig bist, kehrst du zur Storyline zurück.</p>",
        "responses": [
          {
            "id": "questline-seed-wake-response-back-storyline",
            "title": "Fertig – zur Storyline",
            "trigger": "open-route",
            "target": "/storyline",
            "closeNarrator": true
          },
          {
            "id": "questline-seed-wake-response-rlg-quests",
            "title": "Quests öffnen",
            "trigger": "open-rlg-module",
            "target": "quests",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-wake-response-rlg-timer",
            "title": "Timer öffnen",
            "trigger": "open-rlg-module",
            "target": "timer",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-wake-response-rlg-stay",
            "title": "Im RLG bleiben",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-wake-workout-info",
        "type": "text",
        "parentResponseId": "questline-seed-wake-response-morning-flow",
        "nextMode": "end",
        "text": "<p><strong>Dein Morning Flow im Workout Builder.</strong></p><p>Wähle die Playlist, starte das Video und tracke Sätze und Wiederholungen direkt daneben. Im Vollbild hat der Video-Player Vorrang – der Narrator tritt so lange zurück.</p><p>Wenn du fertig bist, geht es zurück zur Storyline.</p>",
        "responses": [
          {
            "id": "questline-seed-wake-response-workout-back",
            "title": "Fertig – zur Storyline",
            "trigger": "open-route",
            "target": "/storyline",
            "closeNarrator": true
          },
          {
            "id": "questline-seed-wake-response-workout-stay",
            "title": "Im Builder bleiben",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-wake-food-info",
        "type": "text",
        "parentResponseId": "questline-seed-wake-response-food",
        "nextMode": "end",
        "text": "<p><strong>Dein Frühstück im Ernährungstracker.</strong></p><p>Suche Lebensmittel oder Rezepte, wähle die Menge und ordne sie dem Frühstück zu. Eigene Lebensmittel kannst du dort ebenfalls anlegen.</p><p>Wenn du fertig bist, geht es zurück zur Storyline.</p>",
        "responses": [
          {
            "id": "questline-seed-wake-response-food-back",
            "title": "Fertig – zur Storyline",
            "trigger": "open-route",
            "target": "/storyline",
            "closeNarrator": true
          },
          {
            "id": "questline-seed-wake-response-food-stay",
            "title": "Im Tracker bleiben",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 3
  },
  {
    "id": "questline-seed-task",
    "title": "Task",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-task-block",
        "type": "text",
        "text": "<p><strong>Was steht heute an?</strong></p><p>Wir müssen nicht alles auf einmal. Such dir den Einstieg, der gerade passt.</p>",
        "responses": [
          {
            "id": "questline-seed-task-response-rlg",
            "title": "Dailies & Quests öffnen",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-challenges",
            "title": "Challenges ansehen",
            "trigger": "open-route",
            "target": "/challenges",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-breakdown",
            "title": "Große Aufgabe zerlegen",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-overwhelm",
            "title": "Zu viel im Kopf",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-plan",
            "title": "Drei Dinge priorisieren",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-task-plan",
        "type": "text",
        "text": "<p><strong>Erst sortieren, dann entscheiden.</strong></p><p>Schreib alles auf, was dir durch den Kopf geht. Danach markierst du nur eine Sache, die heute wirklich zählt – der Rest darf warten.</p>",
        "responses": [
          {
            "id": "questline-seed-task-response-tasks",
            "title": "Aufgabenliste öffnen",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-mark-one",
            "title": "Eine Sache markieren",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-workout",
            "title": "Erst bewegen",
            "trigger": "open-route",
            "target": "/builder",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-pause",
            "title": "Fertig für jetzt",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-task-focus",
        "type": "text",
        "text": "<p><strong>Zehn Minuten reichen für den Anfang.</strong></p><p>Nimm dir den kleinsten nächsten Schritt. Danach darfst du neu entscheiden: weitermachen oder bewusst aufhören.</p>",
        "responses": [
          {
            "id": "questline-seed-task-response-ten-minutes",
            "title": "10 Minuten starten",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-workout-break",
            "title": "Workout als Pause",
            "trigger": "open-route",
            "target": "/builder",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-food",
            "title": "Ernährung planen",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-task-response-done",
            "title": "Fertig",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 1
  },
  {
    "id": "questline-seed-workout",
    "title": "Workout",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-workout-intro",
        "type": "text",
        "text": "<p><strong>Bereit für dein Workout?</strong></p><p>Ich kann dir den Workout Builder öffnen, deinen Skilltree zeigen oder erst gemeinsam sortieren, was heute dran ist.</p>",
        "responses": [
          {
            "id": "questline-seed-workout-response-builder",
            "title": "Workout Builder öffnen",
            "trigger": "open-route",
            "target": "/builder",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-morning-flow",
            "title": "Morning Flow starten",
            "trigger": "open-route",
            "target": "/builder",
            "subsection": "Morning Flow",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-skilltree",
            "title": "Zum Skilltree",
            "trigger": "open-route",
            "target": "/skill-tree",
            "subsection": "strength",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-orient",
            "title": "Erst orientieren",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-workout-orient",
        "type": "text",
        "text": "<p>Im Skilltree siehst du, welche Fähigkeiten du gerade ausbaust. Such dir dort einen Fokus und starte danach ein passendes Workout – oder verwalte deine Trees, wenn du mehrere hast.</p>",
        "responses": [
          {
            "id": "questline-seed-workout-response-focus-tree",
            "title": "Skilltree öffnen",
            "trigger": "open-route",
            "target": "/skill-tree",
            "subsection": "strength",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-manage-trees",
            "title": "Skilltrees verwalten",
            "trigger": "open-route",
            "target": "/skill-tree/manage",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-builder-late",
            "title": "Workout Builder",
            "trigger": "open-route",
            "target": "/builder",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-workout-response-done",
            "title": "Fertig",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 2
  },
  {
    "id": "questline-seed-food",
    "title": "Food",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-food-block",
        "type": "text",
        "text": "<p><strong>Wie möchtest du heute essen?</strong></p><p>Ich kann dir den Ernährungstracker öffnen oder mit dir den Tag grob planen.</p>",
        "responses": [
          {
            "id": "questline-seed-food-response-tracker",
            "title": "Ernährung öffnen",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-food-response-stats",
            "title": "Statistik ansehen",
            "trigger": "open-route",
            "target": "/statistics",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-food-response-plan",
            "title": "Erst planen",
            "trigger": "next",
            "target": "",
            "closeNarrator": false
          }
        ]
      },
      {
        "id": "questline-seed-food-plan",
        "type": "text",
        "text": "<p>Plane eine einfache Mahlzeit mit Protein, Gemüse und einer Kohlenhydratquelle. Du kannst sie direkt im Tracker nachtragen.</p>",
        "responses": [
          {
            "id": "questline-seed-food-response-plan-tracker",
            "title": "Zum Tracker",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-food-response-plan-stats",
            "title": "Statistik öffnen",
            "trigger": "open-route",
            "target": "/statistics",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-food-response-done",
            "title": "Fertig",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 2
  },
  {
    "id": "questline-seed-skills",
    "title": "Skills",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-skills-block",
        "type": "text",
        "text": "<p><strong>Woran möchtest du arbeiten?</strong></p><p>Wähle einen Tree – ich springe direkt hinein.</p>",
        "responses": [
          {
            "id": "questline-seed-skills-response-strength",
            "title": "Strength",
            "trigger": "open-route",
            "target": "/skill-tree",
            "subsection": "strength",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-skills-response-calisthenics",
            "title": "Calisthenics",
            "trigger": "open-route",
            "target": "/skill-tree",
            "subsection": "calisthenics",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-skills-response-breathwork",
            "title": "Breathwork",
            "trigger": "open-route",
            "target": "/skill-tree",
            "subsection": "breathwork",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-skills-response-overview",
            "title": "Alle Trees",
            "trigger": "open-route",
            "target": "/skill-tree",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-skills-response-manage",
            "title": "Verwalten",
            "trigger": "open-route",
            "target": "/skill-tree/manage",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 2
  },
  {
    "id": "questline-seed-sleep",
    "title": "Sleep",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-sleep-intro",
        "type": "text",
        "text": "<p><strong>Der Tag ist vorbei.</strong></p><p>Möchtest du noch etwas abschließen oder direkt Feierabend machen?</p>",
        "responses": [
          {
            "id": "questline-seed-sleep-response-sleep-module",
            "title": "Sleep-Modul öffnen",
            "trigger": "open-rlg-module",
            "target": "sleep",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-sleep-response-rlg",
            "title": "Tagesabschluss im RLG",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-sleep-response-stats",
            "title": "Statistik ansehen",
            "trigger": "open-route",
            "target": "/statistics",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-sleep-response-food",
            "title": "Ernährung nachtragen",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-sleep-response-later",
            "title": "Gute Nacht",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 3
  },
  {
    "id": "questline-seed-help",
    "title": "Hilfe",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-help-block",
        "type": "text",
        "text": "<p><strong>Hilfe</strong></p><p>Schreibe einen Befehl oder nutze die Schnellstart-Buttons:</p><ul><li><strong>Tagesanfang</strong> (wake) – Aufwach-Routine und Start in den Tag.</li><li><strong>Sleep</strong> (sleep) – Tagesabschluss und Reflexion.</li><li><strong>Task</strong> (task) – Aufgaben, Todos und nächste Schritte.</li><li><strong>Workout</strong> (workout) – Workout Builder, Vorschläge und Skilltree.</li><li><strong>Food</strong> (food) – Ernährungstracker und Tagesübersicht.</li><li><strong>Skills</strong> (skills) – Skilltrees und Fokus.</li><li><strong>Hilfe</strong> (help) – Diese Übersicht.</li></ul><p>Die Schnellstart-Buttons lösen dieselben Befehle aus.</p>",
        "responses": []
      }
    ],
    "seedAddedIn": 4
  },
  {
    "id": "questline-seed-daily-start",
    "title": "Tagesstart",
    "trigger": "session-start",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-daily-start-intro",
        "type": "text",
        "text": "<p><strong>Erstes Mal heute.</strong></p><p>Schön, dass du da bist. Womit möchtest du in den Tag starten?</p>",
        "responses": [
          {
            "id": "questline-seed-daily-start-response-wake",
            "title": "Tagesanfang öffnen",
            "trigger": "open-questline",
            "target": "questline-seed-wake",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-daily-start-response-rlg",
            "title": "Dailies & Quests",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-daily-start-response-food",
            "title": "Frühstück planen",
            "trigger": "open-route",
            "target": "/nutrition",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 5
  },
  {
    "id": "questline-seed-quest-reminder",
    "title": "Quest-Reminder",
    "trigger": "interval",
    "intervalMinutes": 120,
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-quest-reminder-intro",
        "type": "text",
        "text": "<p><strong>Kurzer Reminder.</strong></p><p>Hast du noch offene Quests oder Challenges?</p>",
        "responses": [
          {
            "id": "questline-seed-quest-reminder-response-rlg",
            "title": "Dailies & Quests öffnen",
            "trigger": "open-route",
            "target": "/rlg",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-quest-reminder-response-challenges",
            "title": "Challenges ansehen",
            "trigger": "open-route",
            "target": "/challenges",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-quest-reminder-response-task",
            "title": "Task-Questline starten",
            "trigger": "open-questline",
            "target": "questline-seed-task",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-quest-reminder-response-done",
            "title": "Alles erledigt",
            "trigger": "close",
            "target": "",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 5
  },
  {
    "id": "questline-seed-daytime-offer",
    "title": "Tageszeit-Angebot",
    "trigger": "time-window",
    "timeOfDay": "17:00",
    "timeWindowMinutes": 180,
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-daytime-offer-intro",
        "type": "text",
        "text": "<p><strong>Der Nachmittag neigt sich.</strong></p><p>Was passt jetzt noch in deinen Tag?</p>",
        "responses": [
          {
            "id": "questline-seed-daytime-offer-response-workout",
            "title": "Workout-Questline",
            "trigger": "open-questline",
            "target": "questline-seed-workout",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-daytime-offer-response-food",
            "title": "Food-Questline",
            "trigger": "open-questline",
            "target": "questline-seed-food",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-daytime-offer-response-skills",
            "title": "Skills-Questline",
            "trigger": "open-questline",
            "target": "questline-seed-skills",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-daytime-offer-response-task",
            "title": "Task-Questline",
            "trigger": "open-questline",
            "target": "questline-seed-task",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 5
  },
  {
    "id": "questline-seed-social",
    "title": "Social",
    "trigger": "manual",
    "active": true,
    "blocks": [
      {
        "id": "questline-seed-social-intro",
        "type": "text",
        "text": "<p><strong>Social.</strong></p><p>Wohin möchtest du? Dein Profil, deine Freunde oder die Challenges?</p>",
        "responses": [
          {
            "id": "questline-seed-social-response-profile",
            "title": "Profil öffnen",
            "trigger": "open-route",
            "target": "/profile",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-social-response-friends",
            "title": "Freunde öffnen",
            "trigger": "open-route",
            "target": "/challenges?friends=1",
            "closeNarrator": false
          },
          {
            "id": "questline-seed-social-response-challenges",
            "title": "Challenges öffnen",
            "trigger": "open-route",
            "target": "/challenges",
            "closeNarrator": false
          }
        ]
      }
    ],
    "seedAddedIn": 6
  }
]
