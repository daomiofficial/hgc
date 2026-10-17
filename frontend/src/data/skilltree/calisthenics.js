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
        videoId: '7ef7d29b-0d5b-495d-9b9e-342f824f93a1'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'c2459b4b-0082-4803-b7d0-5d48886554ce'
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
        videoId: '0534ebe3-98f4-4580-8e6f-d64eba4ec54c'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'd4aff47d-a722-4c25-94de-ea3a9eff7758'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '71dc76e0-f294-4ba1-89a6-b101727004df'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '1b8fe297-215c-408a-a80b-a7d8ef2def0d'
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
        videoId: '514a15da-e510-40e0-92df-91f0210ab82b'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '6c3da3eb-d9a6-4c2c-b026-b522f4b37e2f'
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
        videoId: '2bb6d81e-777e-4fdc-b742-e82414eb3882'
      },
    ]
  },

  {
    id: 'mobility',
    title: 'Mobility',
    icon: '️🤸‍♂️',
    description: 'Mobilität für den Körper.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 800, y: 250},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '69f44f3c-98b5-4187-9c6c-615a3e977bfc'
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
