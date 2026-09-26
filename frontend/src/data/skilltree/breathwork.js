export const breathworkSkills = [
  {
    id: 'breath-awareness',
    title: 'Atemwahrnehmung',
    icon: '🌬️',
    description: 'Den eigenen Atem beobachten, ohne ihn bewusst zu verändern.',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {x: 300, y: 50},
    content: []
  },

  {
    id: 'diaphragmatic-breathing',
    title: 'Bauchatmung',
    icon: '🫁',
    description: 'Ruhige, tiefe Atmung mit bewusster Bewegung des Zwerchfells.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 250},
    content: []
  },

  {
    id: 'nasal-breathing',
    title: 'Nasenatmung',
    icon: '👃',
    description: 'Bewusstes Atmen durch die Nase für einen ruhigen und kontrollierten Atemfluss.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 250},
    content: []
  },

  {
    id: 'slow-breathing',
    title: 'Langsame Atmung',
    icon: '🐢',
    description: 'Den Atem bewusst verlangsamen und einen gleichmäßigen Atemrhythmus entwickeln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 450},
    content: []
  },

  {
    id: 'box-breathing',
    title: 'Box Breathing',
    icon: '⬜',
    description: 'Gleichmäßiges Atemmuster mit Einatmung, Pause, Ausatmung und Pause.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 450},
    content: []
  },

  {
    id: 'extended-exhale',
    title: 'Verlängerte Ausatmung',
    icon: '🌊',
    description: 'Die Ausatmung bewusst länger als die Einatmung gestalten.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 450},
    content: []
  },

  {
    id: 'coherent-breathing',
    title: 'Coherent Breathing',
    icon: '〰️',
    description: 'Ruhige, gleichmäßige Atmung mit einem konstanten Atemrhythmus.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 650},
    content: []
  },

  {
    id: 'breath-retention',
    title: 'Atempause',
    icon: '⏸️',
    description: 'Eine kurze, kontrollierte Atempause nach Ein- oder Ausatmung wahrnehmen und halten.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 650},
    content: []
  },

  {
    id: 'alternate-nostril',
    title: 'Wechselatmung',
    icon: '☯️',
    description: 'Abwechselndes Atmen durch das linke und rechte Nasenloch.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 650},
    content: []
  },

  {
    id: 'resonance-breathing',
    title: 'Resonanzatmung',
    icon: '〰️',
    description: 'Langsame, rhythmische Atmung mit einem möglichst gleichmäßigen Atemfluss.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 100, y: 850},
    content: []
  },

  {
    id: 'energizing-breath',
    title: 'Aktivierende Atmung',
    icon: '⚡',
    description: 'Dynamischere Atemmuster zur bewussten Veränderung von Atemtempo und Aktivierungsniveau.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 850},
    content: []
  },

  {
    id: 'breath-body-connection',
    title: 'Atem & Körper',
    icon: '🧘',
    description: 'Atembewegung bewusst mit Haltung, Spannung und Bewegung des Körpers verbinden.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 500, y: 850},
    content: []
  },

  {
    id: 'rhythmic-breathing',
    title: 'Rhythmische Atmung',
    icon: '🥁',
    description: 'Atem und Bewegung in einen stabilen, wiederholbaren Rhythmus bringen.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 1050},
    content: []
  },

  {
    id: 'breath-induced-flow',
    title: 'Breath Flow',
    icon: '🌊',
    description: 'Atem, Bewegung und Aufmerksamkeit zu einem fließenden Bewegungsablauf verbinden.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 400, y: 1050},
    content: []
  },

  {
    id: 'advanced-breath-control',
    title: 'Atemkontrolle',
    icon: '🎯',
    description: 'Fortgeschrittene Kontrolle über Atemrhythmus, Atemtiefe und Atempausen.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 1250},
    content: []
  },

  {
    id: 'breath-meditation',
    title: 'Atemmeditation',
    icon: '🕉️',
    description: 'Den Atem als Anker für Konzentration, Körperwahrnehmung und Meditation nutzen.',
    rarity: 'legendary',
    mastery: 0,
    state: 'locked',
    position: {x: 300, y: 1450},
    content: []
  }
]

export const breathworkConnections = [
  {
    id: 'awareness-diaphragmatic',
    source: 'breath-awareness',
    target: 'diaphragmatic-breathing',
    type: 'prerequisite'
  },

  {
    id: 'awareness-nasal',
    source: 'breath-awareness',
    target: 'nasal-breathing',
    type: 'prerequisite'
  },

  {
    id: 'diaphragmatic-slow',
    source: 'diaphragmatic-breathing',
    target: 'slow-breathing',
    type: 'prerequisite'
  },

  {
    id: 'nasal-slow',
    source: 'nasal-breathing',
    target: 'slow-breathing',
    type: 'recommended'
  },

  {
    id: 'slow-box',
    source: 'slow-breathing',
    target: 'box-breathing',
    type: 'recommended'
  },

  {
    id: 'slow-extended-exhale',
    source: 'slow-breathing',
    target: 'extended-exhale',
    type: 'recommended'
  },

  {
    id: 'box-coherent',
    source: 'box-breathing',
    target: 'coherent-breathing',
    type: 'recommended'
  },

  {
    id: 'extended-coherent',
    source: 'extended-exhale',
    target: 'coherent-breathing',
    type: 'prerequisite'
  },

  {
    id: 'box-retention',
    source: 'box-breathing',
    target: 'breath-retention',
    type: 'recommended'
  },

  {
    id: 'nasal-alternate',
    source: 'nasal-breathing',
    target: 'alternate-nostril',
    type: 'recommended'
  },

  {
    id: 'coherent-resonance',
    source: 'coherent-breathing',
    target: 'resonance-breathing',
    type: 'prerequisite'
  },

  {
    id: 'retention-energizing',
    source: 'breath-retention',
    target: 'energizing-breath',
    type: 'recommended'
  },

  {
    id: 'slow-body',
    source: 'slow-breathing',
    target: 'breath-body-connection',
    type: 'recommended'
  },

  {
    id: 'resonance-rhythmic',
    source: 'resonance-breathing',
    target: 'rhythmic-breathing',
    type: 'prerequisite'
  },

  {
    id: 'energizing-rhythmic',
    source: 'energizing-breath',
    target: 'rhythmic-breathing',
    type: 'recommended'
  },

  {
    id: 'body-flow',
    source: 'breath-body-connection',
    target: 'breath-induced-flow',
    type: 'prerequisite'
  },

  {
    id: 'rhythmic-flow',
    source: 'rhythmic-breathing',
    target: 'breath-induced-flow',
    type: 'related'
  },

  {
    id: 'flow-control',
    source: 'breath-induced-flow',
    target: 'advanced-breath-control',
    type: 'recommended'
  },

  {
    id: 'retention-control',
    source: 'breath-retention',
    target: 'advanced-breath-control',
    type: 'recommended'
  },

  {
    id: 'control-meditation',
    source: 'advanced-breath-control',
    target: 'breath-meditation',
    type: 'prerequisite'
  },

  {
    id: 'resonance-meditation',
    source: 'resonance-breathing',
    target: 'breath-meditation',
    type: 'recommended'
  }
]
