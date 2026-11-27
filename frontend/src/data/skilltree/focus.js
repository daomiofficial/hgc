// FOCUS
//
// Eigener Seed-Tree für die Focus-Seite (`/focus`) im Fokus-Tripel.
// Aufbau bewusst als schmale Trichter-Form: oben die Aufmerksamkeit,
// darunter drei Wege (Störquellen, Willenskraft, Umgebung), die in
// Deep Work und Flow zusammenlaufen.
//
// v1: Node-Positionen sind MITTELPUNKTE (wie seit Strength v4).
export const focusVersion = 1

export const focusSkills = [
  // KOPF
  {
    id: 'header-focus',
    type: 'header',
    title: 'Focus',
    position: {x: 0, y: 0},
    content: []
  },
  {
    id: 'focus-attention',
    title: 'Aufmerksamkeit',
    icon: '🎯',
    description:
      'Aufmerksamkeit ist die Ressource, auf der jeder Fokus aufbaut. ' +
      'Sie ist begrenzt, erholbar und lässt sich lenken – nicht erzwingen. ' +
      'Der Ausgangspunkt für alle drei Wege dieses Trees.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 0, y: 220},
    content: []
  },

  // DREI WEGE
  {
    id: 'focus-distractions',
    title: 'Störquellen',
    icon: '📵',
    description:
      'Erkennen, was Aufmerksamkeit zieht: Benachrichtigungen, offene Tabs, ' +
      'Geräusche, Menschen. Erst benennen, dann eine nach der anderen ' +
      'aus dem Weg räumen.',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {x: -420, y: 440},
    content: []
  },
  {
    id: 'focus-willpower',
    title: 'Willenskraft',
    icon: '🧭',
    description:
      'Willenskraft ist kein Dauerzustand, sondern ein kurzer Impuls. ' +
      'Sie hilft beim Start und bei Entscheidungen – tragen muss sie ' +
      'die Routine, nicht die Anstrengung.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 0, y: 440},
    content: []
  },
  {
    id: 'focus-environment',
    title: 'Umgebung',
    icon: '🏡',
    description:
      'Ein Platz, der eine einzige Tätigkeit nahelegt: aufgeräumt, ' +
      'bereitgelegt, ohne Ablenkung in Sichtweite. Die Umgebung arbeitet ' +
      'mit, wenn der Kopf nachlässt.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 420, y: 440},
    content: []
  },

  // VERTIEFUNG
  {
    id: 'focus-digital-detox',
    title: 'Digital Detox',
    icon: '🌿',
    description:
      'Bewusste Offline-Fenster: Flugmodus, Benachrichtigungen aus, ' +
      'Gerät außer Reichweite. Nicht als Verzicht, sondern als klar ' +
      'begrenzte Zeit, in der nichts dazwischenkommen darf.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -420, y: 660},
    content: []
  },
  {
    id: 'focus-timeblock',
    title: 'Zeitblock',
    icon: '🕐',
    description:
      'Feste Blöcke im Kalender statt „später“: eine Aufgabe, eine Dauer, ' +
      'ein sichtbares Ende. Pomodoro (25/5) eignet sich zum Einstieg, ' +
      'längere Blöcke für vertraute Arbeit.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 660},
    content: []
  },
  {
    id: 'focus-ritual',
    title: 'Fokus-Ritual',
    icon: '🕯️',
    description:
      'Ein kurzer, immer gleicher Ablauf vor dem Block: Wasser, Stift, ' +
      'Ziel notieren, Timer starten. Das Ritual nimmt dem Start die ' +
      'Entscheidung ab.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 420, y: 660},
    content: []
  },

  // ZUSAMMENLAUF
  {
    id: 'focus-deep-work',
    title: 'Deep Work',
    icon: '🧠',
    description:
      'Längere, ungestörte Arbeit an einer kognitiv fordernden Aufgabe. ' +
      'Setzt Störquellen, Zeitblock und Ritual voraus – und wird mit ' +
      'jedem Durchgang leichter.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 880},
    content: []
  },
  {
    id: 'focus-flow',
    title: 'Flow',
    icon: '🌊',
    description:
      'Der Zustand, in dem Anforderung und Können zusammenpassen und die ' +
      'Zeit verschwindet. Er lässt sich nicht erzwingen, aber über klare ' +
      'Ziele, passende Schwierigkeit und ungestörte Blöcke wahrscheinlicher ' +
      'machen.',
    rarity: 'legendary',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 1100},
    content: []
  }
]

export const focusConnections = [
  {
    id: 'focus-attention-distractions',
    source: 'focus-attention',
    target: 'focus-distractions',
    type: 'prerequisite'
  },
  {
    id: 'focus-attention-willpower',
    source: 'focus-attention',
    target: 'focus-willpower',
    type: 'prerequisite'
  },
  {
    id: 'focus-attention-environment',
    source: 'focus-attention',
    target: 'focus-environment',
    type: 'prerequisite'
  },
  {
    id: 'focus-distractions-digital-detox',
    source: 'focus-distractions',
    target: 'focus-digital-detox',
    type: 'prerequisite'
  },
  {
    id: 'focus-willpower-timeblock',
    source: 'focus-willpower',
    target: 'focus-timeblock',
    type: 'prerequisite'
  },
  {
    id: 'focus-environment-ritual',
    source: 'focus-environment',
    target: 'focus-ritual',
    type: 'prerequisite'
  },
  {
    id: 'focus-timeblock-deep-work',
    source: 'focus-timeblock',
    target: 'focus-deep-work',
    type: 'prerequisite'
  },
  {
    id: 'focus-digital-detox-deep-work',
    source: 'focus-digital-detox',
    target: 'focus-deep-work',
    type: 'recommended'
  },
  {
    id: 'focus-ritual-deep-work',
    source: 'focus-ritual',
    target: 'focus-deep-work',
    type: 'recommended'
  },
  {
    id: 'focus-deep-work-flow',
    source: 'focus-deep-work',
    target: 'focus-flow',
    type: 'prerequisite'
  }
]
