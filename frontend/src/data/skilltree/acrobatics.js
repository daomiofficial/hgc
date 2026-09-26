export const acrobaticsSkills = [
  {
    id: 'body-tension',
    title: 'Körperspannung',
    icon: '🧱',
    description: 'Den Körper bewusst anspannen und stabil halten.',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {x: 300, y: 50},
    // CONTENT
    // Reihenfolge = Darstellungsreihenfolge im Skill
    content: []
  },
  {
    id: 'balance',
    title: 'Balance',
    icon: '⚖️',
    description: 'Das Gleichgewicht bewusst wahrnehmen und kontrollieren.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 50},
    content: []
  },
  {
    id: 'forward-roll',
    title: 'Vorwärtsrolle',
    icon: '🔄',
    description: 'Kontrolliert über den Rücken nach vorne rollen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 200},
    content: []
  },
  {
    id: 'backward-roll',
    title: 'Rückwärtsrolle',
    icon: '🔄',
    description: 'Kontrolliert rückwärts über den Rücken rollen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 400, y: 200},
    content: []
  },
  {
    id: 'bear-crawl',
    title: 'Bear Crawl',
    icon: '🐻',
    description: 'Auf Händen und Füßen kontrolliert vorwärts und rückwärts bewegen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 600, y: 200},
    content: []
  },
  {
    id: 'tripod',
    title: 'Tripod',
    icon: '🔻',
    description: 'Den Körper auf Händen und Kopf stabilisieren.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 350},
    content: []
  },
  {
    id: 'handstand',
    title: 'Handstand',
    icon: '🤸',
    description: 'Den Körper kontrolliert über den Händen balancieren.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 350},
    content: []
  },
  {
    id: 'cartwheel',
    title: 'Cartwheel',
    icon: '🤸',
    description: 'Seitlich über die Hände in eine aufrechte Position drehen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 350},
    content: []
  },
  {
    id: 'handstand-roll',
    title: 'Handstand Roll',
    icon: '🔄',
    description: 'Aus dem Handstand kontrolliert in eine Rolle übergehen.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 500},
    content: []
  },
  {
    id: 'roundoff',
    title: 'Roundoff',
    icon: '🤸',
    description: 'Eine dynamische Radbewegung mit beidbeinigem Abschluss.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 500},
    content: []
  },
  {
    id: 'bridge',
    title: 'Bridge',
    icon: '🌉',
    description: 'Den Körper in einer stabilen Rückbeuge auf Händen und Füßen halten.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 350},
    content: []
  }
]

export const acrobaticsConnections = [
  {
    id: 'body-tension-tripod',
    source: 'body-tension',
    target: 'tripod',
    type: 'prerequisite'
  },
  {
    id: 'balance-tripod',
    source: 'balance',
    target: 'tripod',
    type: 'prerequisite'
  },
  {
    id: 'forward-roll-handstand-roll',
    source: 'forward-roll',
    target: 'handstand-roll',
    type: 'recommended'
  },
  {
    id: 'tripod-handstand',
    source: 'tripod',
    target: 'handstand',
    type: 'prerequisite'
  },
  {
    id: 'balance-handstand',
    source: 'balance',
    target: 'handstand',
    type: 'prerequisite'
  },
  {
    id: 'balance-cartwheel',
    source: 'balance',
    target: 'cartwheel',
    type: 'prerequisite'
  },
  {
    id: 'handstand-handstand-roll',
    source: 'handstand',
    target: 'handstand-roll',
    type: 'prerequisite'
  },
  {
    id: 'cartwheel-roundoff',
    source: 'cartwheel',
    target: 'roundoff',
    type: 'prerequisite'
  }
]
