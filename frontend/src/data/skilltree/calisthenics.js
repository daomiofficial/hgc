// CALISTHENICS
export const calisthenicsVersion = 1

export const calisthenicsSkills = [
  // missing:
  // core -> abs, back, dome (kegels) etc.
  // legs -> glutes, feet etc.
  // arms, bicep, tricep, shoulders
  // mixed practices = all mixed videos
  // dumbell videos extra, calisthenics holds extra

  {
    id: 'calisthenics',
    title: 'Calisthenics',
    icon: '🤸🏻',
    description: 'Calisthenics bedeutet so viel wie "Ganzkörpertraining" und beinhaltet hauptsächlich Training mit dem Körpergewicht. Es ist die Basis für einen gesunden, starken Körper.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 300, y: 50},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'd-d5kuSFBMk'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'Yq3EMpaRPcE'
      },
    ]
  },

  {
    id: 'legs',
    title: 'Legs',
    icon: '🦵',
    description: 'Die Beine zu trainieren ist einer der wichtigsten Bestandteile von Ganzkörper-Fitness.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 250},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: '9aBKNTFo2E0'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'Jbvb_MMGc8s'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'vEPOU_fKmR8'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'DpDsRqQ6Bcc'
      },
    ]
  },

  {
    id: 'chest',
    title: 'Chest',
    icon: '🏋🏻',
    description: 'Die Brustmuskulatur, zusammen mit den Armen ist die Basis für die Handlung durch den Körper. Ein starker Oberkörper macht uns Handlungsfähig, Kräftig und Fokussiert.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 200, y: 250},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'AK6yZKvJ0uY'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'BkS1-El_WlE'
      },
    ]
  },

  {
    id: 'abs',
    title: 'Abs',
    icon: '💪',
    description: 'Die Bauchmuskulatur ist extrem wichtig für eine stabile Körpermitte. Bauchmuskeln helfen auch gegen Hüftfehlstellung und Rückenschmerzen durch Muskelschwund.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 600, y: 250},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'HVV84F_Zn5s'
      },
    ]
  },
]

export const calisthenicsConnections = [
  {
    id: 'calisthenics-to-legs',
    source: 'calisthenics',
    target: 'legs',
    type: 'related'
  },
  {
    id: 'calisthenics-to-chest',
    source: 'calisthenics',
    target: 'chest',
    type: 'related'
  },
  {
    id: 'calisthenics-to-abs',
    source: 'calisthenics',
    target: 'abs',
    type: 'related'
  },
]
