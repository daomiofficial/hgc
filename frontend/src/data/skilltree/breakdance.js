export const breakdanceSkills = [
  {
    id: 'top-rock',
    title: 'Top Rock',
    icon: '🕺',
    description: 'Grundlegende Standbewegung im Breaking.',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {x: 300, y: 50},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'ZKL-G-tmPzk'
      }
    ]
  },

  {
    id: 'indian-step',
    title: 'Indian Step',
    icon: '👣',
    description: 'Ein grundlegender Schritt für Rhythmus und Footwork.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 50, y: 250},
    content: []
  },

  {
    id: 'go-down',
    title: 'Go Down',
    icon: '⬇️',
    description: 'Der Übergang vom Stand in die Bodenarbeit.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 250},
    content: []
  },

  {
    id: 'six-step',
    title: '6-Step',
    icon: '🔄',
    description: 'Eine zentrale grundlegende Footwork-Bewegung.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 450},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'zPdQ1gN7Ngo'
      }
    ]
  },

  {
    id: 'cc',
    title: 'CC',
    icon: '⚡',
    description: 'Dynamische Footwork-Bewegung mit Kick und Gewichtsverlagerung.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 650},
    content: []
  },

  {
    id: 'sweep',
    title: 'Sweep',
    icon: '🌀',
    description: 'Bewegung zum Übergang zwischen verschiedenen Footwork-Positionen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 650},
    content: []
  },

  {
    id: 'baby-freeze',
    title: 'Baby Freeze',
    icon: '🧊',
    description: 'Ein grundlegender Freeze und Einstieg in das Balancieren auf Händen und Armen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 850},
    content: []
  },

  {
    id: 'chair-freeze',
    title: 'Chair Freeze',
    icon: '🪑',
    description: 'Freeze mit einer charakteristischen seitlichen Körperposition.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 50, y: 1050},
    content: []
  },

  {
    id: 'turtle',
    title: 'Turtle',
    icon: '🐢',
    description: 'Grundlage für spätere Powermoves und Handbalancing.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 450, y: 1050},
    content: []
  },

  {
    id: 'windmill',
    title: 'Windmill',
    icon: '🌪️',
    description: 'Klassischer Powermove mit kontinuierlicher Rotation über Rücken und Schultern.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 1250},
    content: []
  },

  {
    id: 'flare',
    title: 'Flare',
    icon: '🔥',
    description: 'Anspruchsvoller Powermove mit kreisender Beinbewegung.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 1450},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'dQw4w9WgXcQ'
      }
    ]
  }
]

export const breakdanceConnections = [
  {
    id: 'top-rock-indian-step',
    source: 'top-rock',
    target: 'indian-step',
    type: 'prerequisite'
  },

  {
    id: 'top-rock-go-down',
    source: 'top-rock',
    target: 'go-down',
    type: 'prerequisite'
  },

  {
    id: 'go-down-six-step',
    source: 'go-down',
    target: 'six-step',
    type: 'prerequisite'
  },

  {
    id: 'six-step-cc',
    source: 'six-step',
    target: 'cc',
    type: 'recommended'
  },

  {
    id: 'six-step-sweep',
    source: 'six-step',
    target: 'sweep',
    type: 'recommended'
  },

  {
    id: 'cc-baby-freeze',
    source: 'cc',
    target: 'baby-freeze',
    type: 'prerequisite'
  },

  {
    id: 'sweep-baby-freeze',
    source: 'sweep',
    target: 'baby-freeze',
    type: 'recommended'
  },

  {
    id: 'baby-freeze-chair',
    source: 'baby-freeze',
    target: 'chair-freeze',
    type: 'prerequisite'
  },

  {
    id: 'baby-freeze-turtle',
    source: 'baby-freeze',
    target: 'turtle',
    type: 'recommended'
  },

  {
    id: 'chair-turtle',
    source: 'chair-freeze',
    target: 'turtle',
    type: 'related'
  },

  {
    id: 'turtle-windmill',
    source: 'turtle',
    target: 'windmill',
    type: 'prerequisite'
  },

  {
    id: 'chair-windmill',
    source: 'chair-freeze',
    target: 'windmill',
    type: 'recommended'
  },

  {
    id: 'windmill-flare',
    source: 'windmill',
    target: 'flare',
    type: 'recommended'
  }
]
