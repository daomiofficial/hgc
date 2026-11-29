// MONK · MÖNCH — Klassen-Skilltree
//
// Erster Seed eines Klassen-Trees (Kategorie `class`). Der Klassenname
// trägt bewusst englisches und deutsches Wort; die Skills bleiben
// zweisprachig benannt, damit die Klasse in beiden Sprachen lesbar ist.
//
// v1: Node-Positionen sind MITTELPUNKTE (wie seit Strength v4).
export const monkVersion = 1

export const monkSkills = [
  {
    id: 'monk-header',
    type: 'header',
    title: 'Monk · Mönch',
    position: {x: 0, y: 0},
    content: []
  },
  {
    id: 'monk-path',
    title: 'Der Weg',
    icon: '☯️',
    description:
      'Die Klasse des Mönchs verbindet Körper, Geist und Atem zu einer ' +
      'täglichen Praxis. Kein einzelner Skill trägt sie – die Verbindung ' +
      'macht den Unterschied.',
    rarity: 'epic',
    mastery: 0,
    state: 'active',
    position: {x: 0, y: 200},
    content: []
  },

  // KÖRPER
  {
    id: 'monk-body',
    title: 'Körper',
    icon: '🧘',
    description:
      'Der Körper ist das Werkzeug der Praxis: beweglich, stabil und ' +
      'ausdauernd. Training und Regeneration gehören zusammen.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: -400, y: 440},
    content: []
  },
  {
    id: 'monk-mobility',
    title: 'Mobility',
    icon: '🤸',
    description:
      'Beweglichkeit in Hüfte, Schultern und Wirbelsäule. Regelmäßige ' +
      'kurze Einheiten schlagen einzelne lange Sessions.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -520, y: 680},
    content: []
  },
  {
    id: 'monk-strength',
    title: 'Strength',
    icon: '💪',
    description:
      'Kraft ohne Geräte: Liegestütze, Kniebeugen, Halteübungen. ' +
      'Sauber vor schwer – die Technik bleibt der Maßstab.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -400, y: 680},
    content: []
  },
  {
    id: 'monk-endurance',
    title: 'Endurance',
    icon: '🫁',
    description:
      'Ausdauer als ruhige Grundlage: Gehen, Laufen, Treppen. Die ' +
      'Atmung bleibt dabei kontrolliert, nicht hetzend.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -280, y: 680},
    content: []
  },

  // GEIST
  {
    id: 'monk-mind',
    title: 'Geist',
    icon: '🧠',
    description:
      'Aufmerksamkeit ist trainierbar. Der Geist lernt, bei einer Sache ' +
      'zu bleiben, ohne gegen Gedanken anzukämpfen.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 0, y: 440},
    content: []
  },
  {
    id: 'monk-focus',
    title: 'Fokus',
    icon: '🎯',
    description:
      'Eine Aufgabe, ein Zeitfenster, kein Wechsel. Kurz und klar üben, ' +
      'dann Pause – wie ein Muskel.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -120, y: 680},
    content: []
  },
  {
    id: 'monk-stillness',
    title: 'Stille',
    icon: '🌑',
    description:
      'Sitzen ohne Ablenkung: keine Musik, kein Bildschirm, keine ' +
      'Bewegung. Erst unangenehm, dann tragend.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 680},
    content: []
  },
  {
    id: 'monk-equanimity',
    title: 'Gleichmut',
    icon: '⚖️',
    description:
      'Reize kommen und gehen, ohne dass sie die Stimmung bestimmen. ' +
      'Nicht Gleichgültigkeit – Abstand zum ersten Impuls.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 120, y: 680},
    content: []
  },

  // ATEM
  {
    id: 'monk-breath',
    title: 'Atem',
    icon: '🌬️',
    description:
      'Der Atem ist der direkteste Zugang zum Nervensystem: verlängern, ' +
      'halten, gleichmäßig führen. Nie erzwingen, immer beobachten.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 440},
    content: []
  },
  {
    id: 'monk-breath-control',
    title: 'Atemkontrolle',
    icon: '🕯️',
    description:
      'Gleichmäßig ein und aus, länger aus als ein. Die Basis für alle ' +
      'weiteren Atemübungen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 280, y: 680},
    content: []
  },
  {
    id: 'monk-breath-hold',
    title: 'Atem halten',
    icon: '⏳',
    description:
      'Pausen zwischen Ein und Aus bewusst setzen. Nur so lange, wie es ' +
      'sich ruhig anfühlt – Schwindel ist das Ende der Übung.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 400, y: 680},
    content: []
  },
  {
    id: 'monk-breath-flow',
    title: 'Atem im Fluss',
    icon: '🌊',
    description:
      'Atem und Bewegung koppeln: eine Bewegung, ein Atemzug. Der ' +
      'Übergang von Übung zu Praxis.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 520, y: 680},
    content: []
  }
]

export const monkConnections = [
  {id: 'monk-path-body', source: 'monk-path', target: 'monk-body', type: 'prerequisite'},
  {id: 'monk-path-mind', source: 'monk-path', target: 'monk-mind', type: 'prerequisite'},
  {id: 'monk-path-breath', source: 'monk-path', target: 'monk-breath', type: 'prerequisite'},

  {id: 'monk-body-mobility', source: 'monk-body', target: 'monk-mobility', type: 'prerequisite'},
  {id: 'monk-body-strength', source: 'monk-body', target: 'monk-strength', type: 'prerequisite'},
  {id: 'monk-body-endurance', source: 'monk-body', target: 'monk-endurance', type: 'recommended'},

  {id: 'monk-mind-focus', source: 'monk-mind', target: 'monk-focus', type: 'prerequisite'},
  {id: 'monk-mind-stillness', source: 'monk-mind', target: 'monk-stillness', type: 'prerequisite'},
  {id: 'monk-mind-equanimity', source: 'monk-mind', target: 'monk-equanimity', type: 'recommended'},

  {id: 'monk-breath-control', source: 'monk-breath', target: 'monk-breath-control', type: 'prerequisite'},
  {id: 'monk-breath-hold', source: 'monk-breath', target: 'monk-breath-hold', type: 'prerequisite'},
  {id: 'monk-breath-flow', source: 'monk-breath', target: 'monk-breath-flow', type: 'recommended'},

  {id: 'monk-mobility-strength', source: 'monk-mobility', target: 'monk-strength', type: 'related'},
  {id: 'monk-focus-stillness', source: 'monk-focus', target: 'monk-stillness', type: 'related'},
  {id: 'monk-stillness-equanimity', source: 'monk-stillness', target: 'monk-equanimity', type: 'related'},
  {id: 'monk-control-hold', source: 'monk-breath-control', target: 'monk-breath-hold', type: 'related'},
  {id: 'monk-hold-flow', source: 'monk-breath-hold', target: 'monk-breath-flow', type: 'related'}
]
