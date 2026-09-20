export const breakdanceSkills = [
  {
    id: 'top-rock',
    title: 'Top Rock',
    icon: '🕺',
    category: 'Top Rock',
    description: 'Grundlegende Standbewegung im Breaking.',
    level: 1,
    state: 'available',
    position: { x: 300, y: 50 }
  },

  {
    id: 'indian-step',
    title: 'Indian Step',
    icon: '👣',
    category: 'Top Rock',
    description: 'Ein grundlegender Schritt für Rhythmus und Footwork.',
    level: 1,
    state: 'locked',
    position: { x: 50, y: 250 }
  },

  {
    id: 'go-down',
    title: 'Go Down',
    icon: '⬇️',
    category: 'Transition',
    description: 'Der Übergang vom Stand in die Bodenarbeit.',
    level: 1,
    state: 'locked',
    position: { x: 300, y: 250 }
  },

  {
    id: 'six-step',
    title: '6-Step',
    icon: '🔄',
    category: 'Footwork',
    description: 'Eine zentrale grundlegende Footwork-Bewegung.',
    level: 1,
    state: 'locked',
    position: { x: 300, y: 450 }
  },

  {
    id: 'cc',
    title: 'CC',
    icon: '⚡',
    category: 'Footwork',
    description: 'Dynamische Footwork-Bewegung mit Kick und Gewichtsverlagerung.',
    level: 1,
    state: 'locked',
    position: { x: 100, y: 650 }
  },

  {
    id: 'sweep',
    title: 'Sweep',
    icon: '🌀',
    category: 'Footwork',
    description: 'Bewegung zum Übergang zwischen verschiedenen Footwork-Positionen.',
    level: 1,
    state: 'locked',
    position: { x: 500, y: 650 }
  },

  {
    id: 'baby-freeze',
    title: 'Baby Freeze',
    icon: '🧊',
    category: 'Freeze',
    description: 'Ein grundlegender Freeze und Einstieg in das Balancieren auf Händen und Armen.',
    level: 1,
    state: 'locked',
    position: { x: 100, y: 850 }
  },

  {
    id: 'chair-freeze',
    title: 'Chair Freeze',
    icon: '🪑',
    category: 'Freeze',
    description: 'Freeze mit einer charakteristischen seitlichen Körperposition.',
    level: 2,
    state: 'locked',
    position: { x: 50, y: 1050 }
  },

  {
    id: 'turtle',
    title: 'Turtle',
    icon: '🐢',
    category: 'Power',
    description: 'Grundlage für spätere Powermoves und Handbalancing.',
    level: 2,
    state: 'locked',
    position: { x: 450, y: 1050 }
  },

  {
    id: 'windmill',
    title: 'Windmill',
    icon: '🌪️',
    category: 'Power',
    description: 'Klassischer Powermove mit kontinuierlicher Rotation über Rücken und Schultern.',
    level: 3,
    state: 'locked',
    position: { x: 250, y: 1250 }
  },

  {
    id: 'flare',
    title: 'Flare',
    icon: '🔥',
    category: 'Power',
    description: 'Anspruchsvoller Powermove mit kreisender Beinbewegung.',
    level: 4,
    state: 'locked',
    position: { x: 250, y: 1450 }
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
