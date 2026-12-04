/**
 * -------------------------------------------------------------------------
 * Skilltree Composition Helpers
 *
 * Beschreibung:
 * Grundlage für Multi-Skilltrees: Jeder Tree besitzt ein Territorium in
 * seinem lokalen Koordinatensystem. Ein Main-Tree referenziert Sub-Trees
 * lediglich über IDs und platziert deren Territorium per frameOrigin.
 *
 * Alle Funktionen sind bewusst rein (ohne Store-/Vue-Abhängigkeit), damit
 * sie migriert, getestet und später auch im Canvas-Rendering verwendet
 * werden können.
 * -------------------------------------------------------------------------
 */

// v3: Jeder Tree trägt eigene Sync-Metadaten (`updatedAt`, `contentHash`),
// damit einzelne Trees unabhängig verglichen, geladen und gespeichert
// werden können. Die Hülle bleibt `{schemaVersion, trees}`.
export const SKILLTREE_SCHEMA_VERSION = 3

// Großzügiger Rand um den tatsächlichen Inhalt. Node-Maße sind im Store
// nicht bekannt (werden erst im Canvas gemessen); 200 × 150 ist die
// konservative Standardgröße aus dem SkillTree.
export const TERRITORY_PADDING = 120
export const TERRITORY_NODE_SIZE = {
  width: 200,
  height: 150
}

const EMPTY_TERRITORY = {
  x: -300,
  y: -200,
  width: 600,
  height: 400
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function round(value) {
  return Math.round(value)
}

function isValidTerritory(territory) {
  return Boolean(
    territory &&
    isFiniteNumber(territory.x) &&
    isFiniteNumber(territory.y) &&
    isFiniteNumber(territory.width) &&
    territory.width > 0 &&
    isFiniteNumber(territory.height) &&
    territory.height > 0
  )
}

/**
 * Berechnet das Territorium aus den Node-Mittelpunkten (node.position).
 * Header und Skill-Nodes werden gleich behandelt; entscheidend ist nur
 * die Position.
 *
 * @param {Array} nodes
 * @param {{padding?: number, nodeSize?: {width: number, height: number}}} [options]
 * @returns {{x: number, y: number, width: number, height: number}}
 */
export function computeTerritoryFromNodes(nodes, options = {}) {
  const padding = isFiniteNumber(options.padding)
    ? options.padding
    : TERRITORY_PADDING
  const nodeSize = options.nodeSize ?? TERRITORY_NODE_SIZE
  const halfWidth = nodeSize.width / 2
  const halfHeight = nodeSize.height / 2

  const validNodes = (Array.isArray(nodes) ? nodes : []).filter(node =>
    isFiniteNumber(node?.position?.x) &&
    isFiniteNumber(node?.position?.y)
  )

  if (validNodes.length === 0) {
    return {...EMPTY_TERRITORY}
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const node of validNodes) {
    minX = Math.min(minX, node.position.x - halfWidth)
    minY = Math.min(minY, node.position.y - halfHeight)
    maxX = Math.max(maxX, node.position.x + halfWidth)
    maxY = Math.max(maxY, node.position.y + halfHeight)
  }

  return {
    x: round(minX - padding),
    y: round(minY - padding),
    width: round(maxX - minX + padding * 2),
    height: round(maxY - minY + padding * 2)
  }
}

/**
 * Nimmt ein vorhandenes Territorium, wenn es gültig ist – sonst wird es
 * aus den Nodes berechnet.
 */
export function normalizeTerritory(territory, nodes, options = {}) {
  if (isValidTerritory(territory)) {
    return {
      x: round(territory.x),
      y: round(territory.y),
      width: round(territory.width),
      height: round(territory.height)
    }
  }

  return computeTerritoryFromNodes(nodes, options)
}

/**
 * Vergrößert ein Territorium nur so weit, dass alle Nodes hineinpassen.
 * Es wird nie verkleinert – das Territorium bleibt als stabile Heimat
 * erhalten und verhindert, dass Fences beim Drag automatisch mitwachsen.
 */
export function expandTerritory(territory, nodes, options = {}) {
  const computed = computeTerritoryFromNodes(nodes, options)

  if (!isValidTerritory(territory)) {
    return computed
  }

  const current = normalizeTerritory(territory, nodes, options)

  const minX = Math.min(current.x, computed.x)
  const minY = Math.min(current.y, computed.y)
  const maxX = Math.max(
    current.x + current.width,
    computed.x + computed.width
  )
  const maxY = Math.max(
    current.y + current.height,
    computed.y + computed.height
  )

  return {
    x: round(minX),
    y: round(minY),
    width: round(maxX - minX),
    height: round(maxY - minY)
  }
}

/**
 * Normalisiert eine Composition und entfernt ungültige Referenzen:
 * - leere/ungültige IDs
 * - Selbstreferenz
 * - unbekannte Trees OHNE Titel (Importe behalten fehlende Referenzen
 *   mitsamt Titel, damit die Karte sichtbar bleibt)
 * - Duplikate
 *
 * @param {string} treeId
 * @param {{subtrees?: Array}} composition
 * @param {Set<string>|Array<string>} validTreeIds
 * @returns {{subtrees: Array<{treeId: string, order: number, mode: string, frameOrigin: {x: number, y: number}, title?: string}>}}
 */
export function sanitizeComposition(treeId, composition, validTreeIds) {
  const validIds = validTreeIds instanceof Set
    ? validTreeIds
    : new Set(validTreeIds ?? [])

  const seen = new Set()
  const subtrees = []

  for (const item of Array.isArray(composition?.subtrees)
    ? composition.subtrees
    : []) {
    const subTreeId = typeof item?.treeId === 'string'
      ? item.treeId.trim()
      : ''
    const title = typeof item?.title === 'string'
      ? item.title.trim()
      : ''

    if (
      !subTreeId ||
      subTreeId === treeId ||
      (!validIds.has(subTreeId) && !title) ||
      seen.has(subTreeId)
    ) {
      continue
    }

    seen.add(subTreeId)

    const order = Number(item.order)
    const mode = item.mode === 'embedded' ? 'embedded' : 'reference'

    subtrees.push({
      treeId: subTreeId,
      order: Number.isFinite(order) ? order : subtrees.length,
      mode,
      frameOrigin: normalizeFrameOrigin(item.frameOrigin),
      ...(title ? {title} : {})
    })
  }

  subtrees.sort((a, b) => a.order - b.order)

  return {
    subtrees: subtrees.map((item, index) => ({
      ...item,
      order: index
    }))
  }
}

/**
 * Prüft, ob `subId` (direkt oder indirekt) wieder auf `mainId` verweist.
 */
export function wouldCreateCompositionCycle(trees, mainId, subId) {
  if (mainId === subId) {
    return true
  }

  const visited = new Set()

  const visit = id => {
    if (id === mainId) {
      return true
    }

    if (visited.has(id)) {
      return false
    }

    visited.add(id)

    const subtrees = trees?.[id]?.composition?.subtrees ?? []

    return subtrees.some(item => visit(item.treeId))
  }

  return visit(subId)
}

/**
 * Entfernt Zyklen aus allen Composition-Graphen. Eine Kante, die einen
 * bereits besuchten Knoten im aktuellen Pfad erreicht, wird entfernt.
 *
 * @param {Object<string, Object>} trees
 * @param {Set<string>|Array<string>} [validTreeIds]
 * @returns {{trees: Object, changed: boolean}}
 */
export function sanitizeTreeCompositions(trees, validTreeIds) {
  const validIds = validTreeIds instanceof Set
    ? validTreeIds
    : new Set(validTreeIds ?? Object.keys(trees ?? {}))

  const nextTrees = {}
  let changed = false

  for (const [id, tree] of Object.entries(trees ?? {})) {
    const composition = sanitizeComposition(
      id,
      tree?.composition,
      validIds
    )

    if (JSON.stringify(composition) !== JSON.stringify(tree?.composition)) {
      changed = true
    }

    nextTrees[id] = {
      ...tree,
      composition
    }
  }

  const state = new Map()

  const visit = id => {
    state.set(id, 1)

    const subtrees = nextTrees[id]?.composition?.subtrees ?? []
    const kept = []

    for (const item of subtrees) {
      const childState = state.get(item.treeId)

      if (childState === 1) {
        // Zyklus: Diese Referenz würde wieder in den aktuellen Pfad führen.
        changed = true
        continue
      }

      if (childState === undefined) {
        visit(item.treeId)
      }

      kept.push(item)
    }

    if (kept.length !== subtrees.length) {
      changed = true

      nextTrees[id] = {
        ...nextTrees[id],
        composition: {
          subtrees: kept.map((item, index) => ({
            ...item,
            order: index
          }))
        }
      }
    }

    state.set(id, 2)
  }

  for (const id of Object.keys(nextTrees)) {
    if (!state.has(id)) {
      visit(id)
    }
  }

  return {
    trees: nextTrees,
    changed
  }
}

/**
 * Liefert alle Main-Trees, die `treeId` referenzieren.
 */
export function getTreeUsage(trees, treeId) {
  const parents = []

  for (const [id, tree] of Object.entries(trees ?? {})) {
    if (id === treeId) {
      continue
    }

    const subtrees = tree?.composition?.subtrees ?? []

    if (subtrees.some(item => item.treeId === treeId)) {
      parents.push(id)
    }
  }

  const tree = trees?.[treeId]
  const subtreeCount = tree?.composition?.subtrees?.length ?? 0

  return {
    treeId,
    parents,
    subtreeCount,
    isMain: subtreeCount > 0,
    isSubtree: parents.length > 0
  }
}

export function normalizeFrameOrigin(frameOrigin) {
  return {
    x: isFiniteNumber(frameOrigin?.x) ? round(frameOrigin.x) : 0,
    y: isFiniteNumber(frameOrigin?.y) ? round(frameOrigin.y) : 0
  }
}

export function pointInRect(point, rect) {
  return Boolean(
    point &&
    rect &&
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  )
}

export function rectsOverlap(a, b, epsilon = 0) {
  if (!isValidTerritory(a) || !isValidTerritory(b)) {
    return false
  }

  return (
    Math.min(a.x + a.width, b.x + b.width) -
      Math.max(a.x, b.x) > epsilon &&
    Math.min(a.y + a.height, b.y + b.height) -
      Math.max(a.y, b.y) > epsilon
  )
}
