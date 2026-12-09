/**
 * Skilltree-Templates (Phase A)
 *
 * Reine Frontend-Vorlagen: `build({treeId, title})` liefert Nodes/Edges
 * mit eindeutigen IDs. Keine Persistenz außer dem daraus erzeugten Tree.
 * Template-Metadaten werden in `customSkillTrees[id].templateId` vermerkt.
 */

export const DEFAULT_MASTERY_MAX = 10000

function headerNode(id, title, position, extra = {}) {
  return {
    id,
    type: 'header',
    position,
    data: {
      id,
      title,
      description: '',
      state: 'available',
      multiline: false,
      scopeRoot: false,
      content: [],
      ...extra
    }
  }
}

function skillNode(id, title, position, extra = {}) {
  return {
    id,
    type: 'skill',
    position,
    data: {
      id,
      title,
      icon: '✨',
      description: '',
      rarity: 'common',
      mastery: 0,
      state: 'available',
      content: [],
      ...extra
    }
  }
}

function contentNode(id, title, position, extra = {}) {
  return {
    id,
    type: 'content',
    position,
    data: {
      id,
      title,
      contentType: 'image',
      imageUrl: '',
      linkUrl: '',
      linkTitle: '',
      videoId: '',
      ...extra
    }
  }
}

function textNode(id, title, position, description = '') {
  return {
    id,
    type: 'text',
    position,
    data: {
      id,
      title,
      description,
      content: []
    }
  }
}

function edge(
  id,
  source,
  target,
  type = 'prerequisite',
  sides = {}
) {
  return {
    id,
    type: 'skill',
    source,
    target,
    data: {type, ...sides}
  }
}

function buildDefault({treeId, title}) {
  const headerId = `${treeId}-n1`
  const skillId = `${treeId}-n2`

  return {
    treeMode: 'default',
    nodes: [
      headerNode(headerId, title, {x: 400, y: 120}),
      skillNode(skillId, title, {x: 400, y: 360}, {
        icon: '✨',
        description: 'Kurze Beschreibung – im Edit-Modus anpassen.'
      })
    ],
    edges: [edge(`${treeId}-e1`, headerId, skillId)]
  }
}

function buildEmpty({treeId, title}) {
  return {
    nodes: [headerNode(`${treeId}-n1`, title || 'Neuer Bereich', {x: 400, y: 160})],
    edges: []
  }
}

function buildHierarchy3({treeId, title}) {
  const ids = [1, 2, 3].map(index => `${treeId}-n${index}`)
  return {
    nodes: [
      headerNode(ids[0], title, {x: 400, y: 80}),
      skillNode(ids[1], 'Ebene 2', {x: 400, y: 320}),
      skillNode(ids[2], 'Ebene 3', {x: 400, y: 560})
    ],
    edges: [
      edge(`${treeId}-e1`, ids[0], ids[1]),
      edge(`${treeId}-e2`, ids[1], ids[2])
    ]
  }
}

function buildChain5({treeId, title}) {
  const ids = Array.from({length: 5}, (_, index) => `${treeId}-n${index + 1}`)
  return {
    nodes: ids.map((id, index) => skillNode(
      id,
      index === 0 ? title : `Schritt ${index + 1}`,
      {x: 400, y: 80 + index * 220}
    )),
    edges: ids.slice(1).map((id, index) =>
      edge(`${treeId}-e${index + 1}`, ids[index], id)
    )
  }
}

function buildBranch3({treeId, title}) {
  const rootId = `${treeId}-n1`
  const childIds = ['A', 'B', 'C'].map((_, index) => `${treeId}-n${index + 2}`)
  return {
    nodes: [
      headerNode(rootId, title, {x: 400, y: 80}),
      skillNode(childIds[0], 'Pfad A', {x: 120, y: 340}),
      skillNode(childIds[1], 'Pfad B', {x: 400, y: 340}),
      skillNode(childIds[2], 'Pfad C', {x: 680, y: 340})
    ],
    edges: childIds.map((id, index) =>
      edge(`${treeId}-e${index + 1}`, rootId, id)
    )
  }
}

function buildFamilyTree({treeId, title}) {
  const parentA = `${treeId}-n1`
  const parentB = `${treeId}-n2`
  const child = `${treeId}-n3`
  const grandChild = `${treeId}-n4`

  return {
    nodes: [
      skillNode(parentA, 'Elternteil A', {x: 220, y: 80}),
      skillNode(parentB, 'Elternteil B', {x: 580, y: 80}),
      skillNode(child, title, {x: 400, y: 340}),
      skillNode(grandChild, 'Nächste Generation', {x: 400, y: 600})
    ],
    edges: [
      edge(`${treeId}-e1`, parentA, child),
      edge(`${treeId}-e2`, parentB, child),
      edge(`${treeId}-e3`, child, grandChild)
    ]
  }
}

function buildFamilyTreeAncestors({treeId, title}) {
  const self = `${treeId}-n1`
  const mother = `${treeId}-n2`
  const father = `${treeId}-n3`
  const grandparents = [4, 5, 6, 7].map(index => `${treeId}-n${index}`)

  return {
    nodes: [
      skillNode(self, title, {x: 400, y: 80}),
      skillNode(mother, 'Mutter', {x: 200, y: 340}),
      skillNode(father, 'Vater', {x: 600, y: 340}),
      skillNode(grandparents[0], 'Oma (Mutter)', {x: 100, y: 600}),
      skillNode(grandparents[1], 'Opa (Mutter)', {x: 300, y: 600}),
      skillNode(grandparents[2], 'Oma (Vater)', {x: 500, y: 600}),
      skillNode(grandparents[3], 'Opa (Vater)', {x: 700, y: 600})
    ],
    edges: [
      edge(`${treeId}-e1`, self, mother),
      edge(`${treeId}-e2`, self, father),
      edge(`${treeId}-e3`, mother, grandparents[0]),
      edge(`${treeId}-e4`, mother, grandparents[1]),
      edge(`${treeId}-e5`, father, grandparents[2]),
      edge(`${treeId}-e6`, father, grandparents[3])
    ]
  }
}

function buildModeCompass({treeId, title}) {
  const center = `${treeId}-n1`
  const top = `${treeId}-n2`
  const right = `${treeId}-n3`
  const bottom = `${treeId}-n4`
  const left = `${treeId}-n5`

  return {
    treeMode: 'compass',
    nodes: [
      skillNode(center, title, {x: 400, y: 320}),
      skillNode(top, 'Norden', {x: 400, y: 60}),
      skillNode(right, 'Osten', {x: 700, y: 320}),
      skillNode(bottom, 'Süden', {x: 400, y: 580}),
      skillNode(left, 'Westen', {x: 100, y: 320})
    ],
    edges: [
      edge(`${treeId}-e1`, center, top, 'related', {
        sourceSide: 'top',
        targetSide: 'bottom'
      }),
      edge(`${treeId}-e2`, center, right, 'related', {
        sourceSide: 'right',
        targetSide: 'left'
      }),
      edge(`${treeId}-e3`, center, bottom, 'related', {
        sourceSide: 'bottom',
        targetSide: 'top'
      }),
      edge(`${treeId}-e4`, center, left, 'related', {
        sourceSide: 'left',
        targetSide: 'right'
      })
    ]
  }
}

function buildModeUniverse({treeId, title}) {
  const ids = Array.from({length: 6}, (_, index) => `${treeId}-n${index + 1}`)
  const positions = [
    {x: 400, y: 320},
    {x: 640, y: 220},
    {x: 660, y: 470},
    {x: 400, y: 600},
    {x: 150, y: 470},
    {x: 160, y: 200}
  ]

  return {
    treeMode: 'universe',
    nodes: ids.map((id, index) => skillNode(
      id,
      index === 0 ? title : `Stern ${index + 1}`,
      positions[index]
    )),
    edges: [
      edge(`${treeId}-e1`, ids[0], ids[1], 'related'),
      edge(`${treeId}-e2`, ids[1], ids[2], 'related'),
      edge(`${treeId}-e3`, ids[2], ids[3], 'related'),
      edge(`${treeId}-e4`, ids[3], ids[4], 'related'),
      edge(`${treeId}-e5`, ids[4], ids[5], 'related'),
      edge(`${treeId}-e6`, ids[5], ids[0], 'related'),
      edge(`${treeId}-e7`, ids[0], ids[3], 'related'),
      edge(`${treeId}-e8`, ids[1], ids[4], 'related')
    ]
  }
}

function buildModeClassic(context) {
  return {
    ...buildDefault(context),
    treeMode: 'default'
  }
}

function buildMilestones5({treeId, title}) {
  const ids = Array.from({length: 5}, (_, index) => `${treeId}-n${index + 1}`)
  return {
    nodes: ids.map((id, index) => skillNode(
      id,
      index === 0 ? title : `Meilenstein ${index + 1}`,
      {x: 100 + index * 240, y: 200}
    )),
    edges: ids.slice(1).map((id, index) =>
      edge(`${treeId}-e${index + 1}`, ids[index], id)
    )
  }
}

function buildImageGallery({treeId, title}) {
  const nodes = []
  const columns = 3

  for (let index = 0; index < 6; index++) {
    nodes.push(contentNode(
      `${treeId}-n${index + 1}`,
      index === 0 ? title : `Bild ${index + 1}`,
      {
        x: 160 + (index % columns) * 280,
        y: 120 + Math.floor(index / columns) * 240
      },
      {contentType: 'image', placeholder: 'Bild-URL eintragen'}
    ))
  }

  return {nodes, edges: []}
}

function buildVideoChain5({treeId, title}) {
  const ids = Array.from({length: 5}, (_, index) => `${treeId}-n${index + 1}`)
  return {
    nodes: ids.map((id, index) => contentNode(
      id,
      index === 0 ? title : `Video ${index + 1}`,
      {x: 400, y: 80 + index * 220},
      {contentType: 'video', placeholder: 'Video-ID eintragen'}
    )),
    edges: ids.slice(1).map((id, index) =>
      edge(`${treeId}-e${index + 1}`, ids[index], id, 'related')
    )
  }
}

function buildKnowledgePath({treeId, title}) {
  const headerId = `${treeId}-n1`
  const textIds = [2, 3, 4].map(index => `${treeId}-n${index}`)

  return {
    nodes: [
      headerNode(headerId, title, {x: 400, y: 40}),
      ...textIds.map((id, index) => textNode(
        id,
        `Kapitel ${index + 1}`,
        {x: 400, y: 260 + index * 240},
        index === 0 ? 'Kurzer Einstieg …' : ''
      ))
    ],
    edges: textIds.map((id, index) =>
      edge(`${treeId}-e${index + 1}`, index === 0 ? headerId : textIds[index - 1], id, 'related')
    )
  }
}

export const SKILL_TREE_TEMPLATES = [
  {
    id: 'default',
    label: 'Standard',
    category: 'structure',
    description: 'Header + erster Skill',
    icon: 'mdi-file-tree',
    build: buildDefault
  },
  {
    id: 'mode-classic',
    label: 'Modus: Klassisch',
    category: 'mode',
    description: 'Hierarchisch oben/unten wie bisher',
    icon: 'mdi-file-tree-outline',
    build: buildModeClassic
  },
  {
    id: 'mode-compass',
    label: 'Modus: 4 Himmelsrichtungen',
    category: 'mode',
    description: 'Zusätzlich links/rechts verbinden',
    icon: 'mdi-compass-outline',
    build: buildModeCompass
  },
  {
    id: 'mode-universe',
    label: 'Modus: 360° (Universum)',
    category: 'mode',
    description: 'Runde Nodes, direkte Vault-Verbindungen',
    icon: 'mdi-creation-outline',
    build: buildModeUniverse
  },
  {
    id: 'empty',
    label: 'Leer',
    category: 'structure',
    description: 'Nur ein Start-Header',
    icon: 'mdi-square-outline',
    build: buildEmpty
  },
  {
    id: 'hierarchy-3',
    label: 'Hierarchie (3)',
    category: 'structure',
    description: 'Drei Ebenen untereinander',
    icon: 'mdi-sitemap-outline',
    build: buildHierarchy3
  },
  {
    id: 'chain-5',
    label: 'Kette (5)',
    category: 'structure',
    description: 'Lineare Lern-/Workout-Kette',
    icon: 'mdi-link-variant',
    build: buildChain5
  },
  {
    id: 'branch-3',
    label: 'Verzweigung (3)',
    category: 'structure',
    description: 'Ein Root mit drei Pfaden',
    icon: 'mdi-source-branch',
    build: buildBranch3
  },
  {
    id: 'family-tree',
    label: 'Stammbaum (Nachfahren)',
    category: 'structure',
    description: 'Eltern oben, darunter Kind und nächste Generation',
    icon: 'mdi-family-tree',
    build: buildFamilyTree
  },
  {
    id: 'family-tree-ancestors',
    label: 'Stammbaum (Vorfahren)',
    category: 'structure',
    description: 'Start oben, darunter Eltern, dann Großeltern',
    icon: 'mdi-file-tree-outline',
    build: buildFamilyTreeAncestors
  },
  {
    id: 'milestones-5',
    label: 'Meilensteine (5)',
    category: 'structure',
    description: 'Fünf Stufen von links nach rechts',
    icon: 'mdi-flag-checkered',
    build: buildMilestones5
  },
  {
    id: 'image-gallery',
    label: 'Bild-Galerie',
    category: 'content',
    description: 'Sechs Bild-/Content-Karten als Raster',
    icon: 'mdi-image-multiple-outline',
    build: buildImageGallery
  },
  {
    id: 'video-chain-5',
    label: 'Video-/Workout-String',
    category: 'content',
    description: 'Fünf Video-Content-Knoten als Kette',
    icon: 'mdi-playlist-play',
    build: buildVideoChain5
  },
  {
    id: 'knowledge-path',
    label: 'Wissenspfad',
    category: 'content',
    description: 'Header + drei Text-Kapitel',
    icon: 'mdi-book-open-variant',
    build: buildKnowledgePath
  }
]

export const SKILL_TREE_TEMPLATE_OPTIONS = SKILL_TREE_TEMPLATES.map(template => ({
  label: template.label,
  value: template.id,
  description: template.description,
  icon: template.icon,
  category: template.category
}))

export function resolveSkillTreeTemplate(id) {
  return SKILL_TREE_TEMPLATES.find(template => template.id === id) ??
    SKILL_TREE_TEMPLATES[0]
}

export function buildSkillTreeTemplate(id, context) {
  const template = resolveSkillTreeTemplate(id)

  return {
    templateId: template.id,
    templateVersion: 1,
    masteryMax: DEFAULT_MASTERY_MAX,
    ...template.build(context)
  }
}
