// region DANCE SKILLS

export const danceSkills = [

  // ============================================================
  // DANCE ROOT
  // ============================================================

  {
    id: 'dance',
    title: 'Dance',
    icon: '💃',
    description: 'Die gemeinsame Basis für verschiedene Tanzstile und freie Bewegung.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 600, y: 0},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'f4efc451-6dcc-46fb-aab2-6e65bafbbb51'
      }
    ]
  },

  {
    id: 'get-into-movement',
    title: 'Get Into Movement',
    icon: '🌊',
    description: 'Rhythmus, Körpergefühl, Gewichtsverlagerung und freie Bewegung als gemeinsame Grundlage des Tanzens.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 600, y: 200},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'ec346203-7b3f-4438-a3ca-3d9c9a3b4f9a'
      }
    ]
  },


  // ============================================================
  // STYLE ROOTS
  // ============================================================

  {
    id: 'breakdance',
    title: 'Breakdance',
    icon: '🕺',
    description: 'Breaking mit Top Rock, Footwork, Freezes und Powermoves.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 100, y: 400},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '7c7ccb70-c450-4b2f-8702-a9f600eebb85'
      }
    ]
  },

  {
    id: 'shuffle',
    title: 'Shuffle',
    icon: '👟',
    description: 'Rhythmische Footwork mit schnellen, fließenden Schrittfolgen.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 350, y: 400},
    content: []
  },

  {
    id: 'bhangra',
    title: 'Bhangra',
    icon: '🪘',
    description: 'Energiegeladener Tanz mit starken Ganzkörperbewegungen, Rhythmus und Footwork.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 600, y: 400},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '5ce20ef4-a631-4df1-8e22-887be3279a7d'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'b7b7dd5d-a8ab-4d2f-99b7-6e97e36db5e1'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'a98eb066-cab4-43c9-995e-d4bf86034ee5'
      }
    ]
  },

  {
    id: 'hagalla',
    title: 'Hagalla',
    icon: '🌙',
    description: 'Rhythmischer Tanz mit charakteristischen Schritt-, Hüft- und Ganzkörperbewegungen.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 850, y: 400},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'c10de6d0-746b-4399-ae95-fb4c2ae19fa4'
      }
    ]
  },

  {
    id: 'michael-jackson',
    title: 'Michael Jackson',
    icon: '🕴️',
    description: 'Charakteristische Bewegungen, Footwork, Slides, Isolations und Grooves inspiriert von Michael Jackson.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 1100, y: 400},
    content: []
  },


  // ============================================================
  // BREAKDANCE
  // ============================================================

  {
    id: 'top-rock',
    title: 'Top Rock',
    icon: '🕺',
    description: 'Grundlegende Standbewegung im Breaking.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 600},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '579102ca-629f-49fe-9648-fbd3c501b724'
      }
    ]
  },

  {
    id: 'indian-step',
    title: 'Indian Step',
    icon: '👣',
    description: 'Ein grundlegender Schritt für Rhythmus und Footwork.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -50, y: 800},
    content: []
  },

  {
    id: 'go-down',
    title: 'Go Down',
    icon: '⬇️',
    description: 'Der Übergang vom Stand in die Bodenarbeit.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 800},
    content: []
  },

  {
    id: 'six-step',
    title: '6-Step',
    icon: '🔄',
    description: 'Eine zentrale grundlegende Footwork-Bewegung.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 1000},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'cda7ce60-f149-43d0-8a63-2a9de866c85f'
      }
    ]
  },

  {
    id: 'cc',
    title: 'CC',
    icon: '⚡',
    description: 'Dynamische Footwork-Bewegung mit Kick und Gewichtsverlagerung.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 50, y: 1200},
    content: []
  },

  {
    id: 'sweep',
    title: 'Sweep',
    icon: '🌀',
    description: 'Bewegung zum Übergang zwischen verschiedenen Footwork-Positionen.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 450, y: 1200},
    content: []
  },

  {
    id: 'baby-freeze',
    title: 'Baby Freeze',
    icon: '🧊',
    description: 'Ein grundlegender Freeze und Einstieg in das Balancieren auf Händen und Armen.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 1400},
    content: []
  },

  {
    id: 'chair-freeze',
    title: 'Chair Freeze',
    icon: '🪑',
    description: 'Freeze mit einer charakteristischen seitlichen Körperposition.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 50, y: 1600},
    content: []
  },

  {
    id: 'turtle',
    title: 'Turtle',
    icon: '🐢',
    description: 'Grundlage für spätere Powermoves und Handbalancing.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 450, y: 1600},
    content: []
  },

  {
    id: 'windmill',
    title: 'Windmill',
    icon: '🌪️',
    description: 'Klassischer Powermove mit kontinuierlicher Rotation über Rücken und Schultern.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 1800},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '426fc9d5-484d-4fa1-9c59-5cfd9a4c861d'
      }
    ]
  },

  {
    id: 'flare',
    title: 'Flare',
    icon: '🔥',
    description: 'Anspruchsvoller Powermove mit kreisender Beinbewegung.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 2000},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '4c6e2d39-baa5-4217-863c-f3293c27cfac'
      }
    ]
  }
]


// region DANCE CONNECTIONS

export const danceConnections = [

  // ============================================================
  // MAIN DANCE TREE
  // ============================================================

  {
    id: 'dance-get-into-movement',
    source: 'dance',
    target: 'get-into-movement',
    type: 'prerequisite'
  },


  // ============================================================
  // STYLE TREES
  // ============================================================

  {
    id: 'get-into-movement-breakdance',
    source: 'get-into-movement',
    target: 'breakdance',
    type: 'prerequisite'
  },

  {
    id: 'get-into-movement-shuffle',
    source: 'get-into-movement',
    target: 'shuffle',
    type: 'prerequisite'
  },

  {
    id: 'get-into-movement-bhangra',
    source: 'get-into-movement',
    target: 'bhangra',
    type: 'prerequisite'
  },

  {
    id: 'get-into-movement-hagalla',
    source: 'get-into-movement',
    target: 'hagalla',
    type: 'prerequisite'
  },

  {
    id: 'get-into-movement-michael-jackson',
    source: 'get-into-movement',
    target: 'michael-jackson',
    type: 'prerequisite'
  },


  // ============================================================
  // BREAKDANCE TREE
  // ============================================================

  {
    id: 'breakdance-top-rock',
    source: 'breakdance',
    target: 'top-rock',
    type: 'prerequisite'
  },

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

// endregion
