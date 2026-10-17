// MARTIAL ARTS
export const martialArtsVersion = 2

export const martialArtsSkills = [
  {
    id: 'martial-arts',
    title: 'Martial Arts',
    icon: '🥋',
    description: 'Die Kampfkunst ist die Basis für einen gesunden Körper und eine gute Verteidigung.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 300, y: 50},
    content: []
  },

  {
    id: 'boxing',
    title: 'Boxing',
    icon: '🥊',
    description: 'Boxen ist eine der ersten Kampfkünste, die man traditionell lernt.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 250},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '50b9dd46-c8e9-4c39-be4f-0ec23712d837'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'f23ff92d-86d4-4422-9329-c07ab036ad65'
      }
    ]
  },

  {
    id: 'kickboxing',
    title: 'Kickboxing',
    icon: '🥊',
    description: 'Kickboxen ist eine Erweiterung zum Boxen, wo auch Kicks verwendet werden.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 400, y: 450},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '88b5f92f-1685-4dcd-95b8-e1f0c86654c2'
      }
    ]
  },

  // {
  //   id: 'fighting-stance',
  //   title: 'Fighting Stance',
  //   icon: '🥋',
  //   description: 'Eine stabile Kampfstellung mit guter Balance, Beweglichkeit und Bereitschaft zur Bewegung.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'available',
  //   position: {x: 300, y: 50},
  //   content: []
  // },
  //
  // {
  //   id: 'guard',
  //   title: 'Guard',
  //   icon: '🛡️',
  //   description: 'Grundlegende Deckung zum Schutz von Kopf und Körper.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 100, y: 250},
  //   content: []
  // },
  //
  // {
  //   id: 'footwork',
  //   title: 'Footwork',
  //   icon: '👣',
  //   description: 'Kontrolliertes Vorwärts-, Rückwärts- und Seitwärtsbewegen aus der Kampfstellung.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 500, y: 250},
  //   content: []
  // },
  //
  // {
  //   id: 'jab',
  //   title: 'Jab',
  //   icon: '👊',
  //   description: 'Schneller gerader Schlag mit der vorderen Hand.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 50, y: 450},
  //   content: []
  // },
  //
  // {
  //   id: 'cross',
  //   title: 'Cross',
  //   icon: '🥊',
  //   description: 'Gerader Schlag mit der hinteren Hand und Rotation von Hüfte und Schulter.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 250, y: 450},
  //   content: []
  // },
  //
  // {
  //   id: 'front-kick',
  //   title: 'Front Kick',
  //   icon: '🦶',
  //   description: 'Gerader Tritt nach vorne mit kontrollierter Hüft- und Beinarbeit.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 550, y: 450},
  //   content: []
  // },
  //
  // {
  //   id: 'hook',
  //   title: 'Hook',
  //   icon: '🪝',
  //   description: 'Seitlicher Schlag mit Rotation von Hüfte, Oberkörper und Schulter.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 50, y: 650},
  //   content: []
  // },
  //
  // {
  //   id: 'uppercut',
  //   title: 'Uppercut',
  //   icon: '⬆️',
  //   description: 'Aufwärts gerichteter Schlag aus einer kontrollierten Körperrotation.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 250, y: 650},
  //   content: []
  // },
  //
  // {
  //   id: 'roundhouse-kick',
  //   title: 'Roundhouse Kick',
  //   icon: '🌪️',
  //   description: 'Kreisförmiger Tritt mit Rotation der Hüfte und des Standbeins.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 550, y: 650},
  //   content: []
  // },
  //
  // {
  //   id: 'slip',
  //   title: 'Slip',
  //   icon: '↔️',
  //   description: 'Kleine Ausweichbewegung des Oberkörpers zur Seite.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 50, y: 850},
  //   content: []
  // },
  //
  // {
  //   id: 'roll',
  //   title: 'Roll',
  //   icon: '🔄',
  //   description: 'Ausweichbewegung unter einem imaginären oder tatsächlichen Haken.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 250, y: 850},
  //   content: []
  // },
  //
  // {
  //   id: 'check',
  //   title: 'Leg Check',
  //   icon: '🦵',
  //   description: 'Defensive Beinbewegung zum Abfangen oder Kontrollieren eines Low Kicks.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 550, y: 850},
  //   content: []
  // },
  //
  // {
  //   id: 'one-two',
  //   title: '1–2 Combination',
  //   icon: '⚡',
  //   description: 'Klassische Kombination aus Jab und Cross mit sauberer Rückkehr in die Deckung.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 100, y: 1050},
  //   content: []
  // },
  //
  // {
  //   id: 'jab-cross-hook',
  //   title: '1–2–3 Combination',
  //   icon: '💥',
  //   description: 'Jab, Cross und Hook als grundlegende Boxkombination.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 300, y: 1050},
  //   content: []
  // },
  //
  // {
  //   id: 'kick-punch-combination',
  //   title: 'Kick & Punch Combination',
  //   icon: '🔥',
  //   description: 'Kombination aus Boxschlägen und einem kontrollierten Kick.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 550, y: 1050},
  //   content: []
  // },
  //
  // {
  //   id: 'shadowboxing-basics',
  //   title: 'Shadow Boxing Basics',
  //   icon: '👤',
  //   description: 'Freies Üben von Haltung, Footwork und einzelnen Techniken gegen einen imaginären Gegner.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 50, y: 1250},
  //   content: []
  // },
  //
  // {
  //   id: 'shadowboxing-combinations',
  //   title: 'Shadow Boxing Combos',
  //   icon: '🥊',
  //   description: 'Shadowboxing mit festgelegten Schlag-, Kick- und Ausweichkombinationen.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 250, y: 1250},
  //   content: []
  // },
  //
  // {
  //   id: 'shadowboxing-movement',
  //   title: 'Shadow Boxing Movement',
  //   icon: '🕺',
  //   description: 'Shadowboxing mit kontinuierlichem Footwork, Winkeln und Richtungswechseln.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 450, y: 1250},
  //   content: []
  // },
  //
  // {
  //   id: 'shadowboxing-round',
  //   title: 'Shadow Boxing Round',
  //   icon: '⏱️',
  //   description: 'Eine vollständige Shadowboxing-Runde mit Warm-up, Kombinationen, Defense und Bewegung.',
  //   rarity: 'epic',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 250, y: 1450},
  //   content: []
  // },
  //
  // {
  //   id: 'sprawl',
  //   title: 'Sprawl',
  //   icon: '🫳',
  //   description: 'Grundlegende defensive Bewegung gegen einen Takedown-Versuch.',
  //   rarity: 'rare',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 650, y: 1250},
  //   content: []
  // },
  //
  // {
  //   id: 'breakfall',
  //   title: 'Breakfall',
  //   icon: '🛡️',
  //   description: 'Kontrolliertes Fallen und Abfangen eines Sturzes aus dem Grappling.',
  //   rarity: 'common',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 650, y: 1050},
  //   content: []
  // },
  //
  // {
  //   id: 'technical-standup',
  //   title: 'Technical Stand-Up',
  //   icon: '⬆️',
  //   description: 'Kontrolliertes Aufstehen aus einer Bodenposition unter Beibehaltung einer defensiven Struktur.',
  //   rarity: 'uncommon',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 650, y: 1450},
  //   content: []
  // },
  //
  // {
  //   id: 'conditioning-round',
  //   title: 'Fight Conditioning',
  //   icon: '🔥',
  //   description: 'Kampfsportspezifisches Konditionstraining mit Footwork, Schlägen, Kicks und kurzen Belastungsintervallen.',
  //   rarity: 'epic',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 100, y: 1650},
  //   content: []
  // },
  //
  // {
  //   id: 'freestyle-shadowboxing',
  //   title: 'Freestyle Shadowboxing',
  //   icon: '🌪️',
  //   description: 'Freies Kombinieren von Angriff, Defense, Footwork und Rhythmus ohne festgelegte Sequenz.',
  //   rarity: 'epic',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 350, y: 1650},
  //   content: []
  // },
  //
  // {
  //   id: 'martial-arts-flow',
  //   title: 'Martial Arts Flow',
  //   icon: '☯️',
  //   description: 'Fließender Bewegungsablauf aus Striking, Defense, Footwork und Körperrotation.',
  //   rarity: 'legendary',
  //   mastery: 0,
  //   state: 'locked',
  //   position: {x: 350, y: 1850},
  //   content: []
  // }
]

export const martialArtsConnections = [
  {
    id: 'martial-arts-to-boxing',
    source: 'martial-arts',
    target: 'boxing',
    type: 'related'
  },
  {
    id: 'boxing-to-kickboxing',
    source: 'boxing',
    target: 'kickboxing',
    type: 'prerequisite'
  },

  // {
  //   id: 'stance-guard',
  //   source: 'fighting-stance',
  //   target: 'guard',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'stance-footwork',
  //   source: 'fighting-stance',
  //   target: 'footwork',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'stance-front-kick',
  //   source: 'fighting-stance',
  //   target: 'front-kick',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'guard-jab',
  //   source: 'guard',
  //   target: 'jab',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'footwork-cross',
  //   source: 'footwork',
  //   target: 'cross',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'jab-cross',
  //   source: 'jab',
  //   target: 'cross',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'cross-hook',
  //   source: 'cross',
  //   target: 'hook',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'cross-uppercut',
  //   source: 'cross',
  //   target: 'uppercut',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'front-roundhouse',
  //   source: 'front-kick',
  //   target: 'roundhouse-kick',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'jab-slip',
  //   source: 'jab',
  //   target: 'slip',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'hook-roll',
  //   source: 'hook',
  //   target: 'roll',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'roundhouse-check',
  //   source: 'roundhouse-kick',
  //   target: 'check',
  //   type: 'related'
  // },
  //
  // {
  //   id: 'jab-cross-combination',
  //   source: 'cross',
  //   target: 'one-two',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'hook-combination',
  //   source: 'one-two',
  //   target: 'jab-cross-hook',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'kick-combination',
  //   source: 'jab-cross-hook',
  //   target: 'kick-punch-combination',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'footwork-shadow',
  //   source: 'footwork',
  //   target: 'shadowboxing-basics',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'one-two-shadow',
  //   source: 'one-two',
  //   target: 'shadowboxing-combinations',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'shadow-basics-combos',
  //   source: 'shadowboxing-basics',
  //   target: 'shadowboxing-combinations',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'shadow-combos-movement',
  //   source: 'shadowboxing-combinations',
  //   target: 'shadowboxing-movement',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'movement-round',
  //   source: 'shadowboxing-movement',
  //   target: 'shadowboxing-round',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'combos-round',
  //   source: 'shadowboxing-combinations',
  //   target: 'shadowboxing-round',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'breakfall-technical',
  //   source: 'breakfall',
  //   target: 'technical-standup',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'technical-sprawl',
  //   source: 'technical-standup',
  //   target: 'sprawl',
  //   type: 'related'
  // },
  //
  // {
  //   id: 'round-conditioning',
  //   source: 'shadowboxing-round',
  //   target: 'conditioning-round',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'shadow-freestyle',
  //   source: 'shadowboxing-round',
  //   target: 'freestyle-shadowboxing',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'conditioning-flow',
  //   source: 'conditioning-round',
  //   target: 'martial-arts-flow',
  //   type: 'recommended'
  // },
  //
  // {
  //   id: 'freestyle-flow',
  //   source: 'freestyle-shadowboxing',
  //   target: 'martial-arts-flow',
  //   type: 'prerequisite'
  // },
  //
  // {
  //   id: 'defense-flow',
  //   source: 'roll',
  //   target: 'martial-arts-flow',
  //   type: 'recommended'
  // }
]
