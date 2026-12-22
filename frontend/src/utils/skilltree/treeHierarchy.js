/**
 * -------------------------------------------------------------------------
 * Skilltree Visual Hierarchy
 *
 * Rein visuelle Unterordnung der Skilltree-Liste:
 * - alle Trees bleiben normale, eindeutige Trees (keine Composition-Änderung)
 * - `parents[childId] = parentId` (ein Elternteil je Tree)
 * - Zyklen, Selbstbezüge und Waisen werden ignoriert/bereinigt
 * -------------------------------------------------------------------------
 */

function isTreeId(value) {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Bereinigt die visuelle Eltern-Map:
 * - nur String-IDs, keine Selbstbezüge
 * - optional nur gültige Tree-IDs
 * - Zyklen werden deterministisch gebrochen (Kante verwerfen)
 *
 * @param {*} value Rohwert aus Settings/Storage
 * @param {Set<string>|Array<string>} [validIds] gültige Tree-IDs
 * @returns {Object<string, string>}
 */
export function normalizeTreeVisualParents(value, validIds) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  const valid = validIds instanceof Set
    ? validIds
    : (Array.isArray(validIds) ? new Set(validIds) : null)
  const candidates = {}

  for (const [rawChildId, rawParentId] of Object.entries(value)) {
    const childId = typeof rawChildId === 'string' ? rawChildId.trim() : ''
    const parentId = typeof rawParentId === 'string' ? rawParentId.trim() : ''

    if (!isTreeId(childId) || !isTreeId(parentId) || childId === parentId) {
      continue
    }

    if (valid && (!valid.has(childId) || !valid.has(parentId))) {
      continue
    }

    candidates[childId] = parentId
  }

  const result = {}

  for (const childId of Object.keys(candidates)) {
    const parentId = candidates[childId]
    const chain = new Set([childId])
    let cursor = parentId
    let cyclic = false

    while (cursor && isTreeId(cursor)) {
      if (chain.has(cursor)) {
        cyclic = true
        break
      }

      chain.add(cursor)
      cursor = candidates[cursor]
    }

    if (!cyclic) {
      result[childId] = parentId
    }
  }

  return result
}

/**
 * Prüft, ob `parentId` als visueller Elternteil von `childId` erlaubt ist.
 *
 * @param {Object<string, string>} parents
 * @param {string} childId
 * @param {string} parentId
 * @returns {boolean}
 */
export function canSetTreeVisualParent(parents, childId, parentId) {
  if (!isTreeId(childId) || !isTreeId(parentId) || childId === parentId) {
    return false
  }

  let cursor = parentId
  const seen = new Set()

  while (cursor && isTreeId(cursor)) {
    if (cursor === childId) {
      return false
    }

    if (seen.has(cursor)) {
      return false
    }

    seen.add(cursor)
    cursor = parents?.[cursor]
  }

  return true
}

/**
 * Sortiert Tree-Einträge wie die Manager-Liste: Pins zuerst, danach der
 * gewählte Modus. Die Reihenfolge bleibt bei der Waldbildung pro
 * Geschwistergruppe erhalten.
 *
 * @param {Array<{id: string, title: string}>} entries
 * @param {{
 *   sortMode?: string,
 *   pins?: string[],
 *   lastUsedOf?: (id: string) => number,
 *   skillCountOf?: (id: string) => number
 * }} [options]
 * @returns {Array<{id: string, title: string}>}
 */
export function sortTreeVisualEntries(entries, {
  sortMode = 'manual',
  pins = [],
  lastUsedOf = () => 0,
  skillCountOf = () => 0
} = {}) {
  const list = Array.isArray(entries) ? entries.slice() : []
  const metric = fn => id => {
    const value = Number(fn(id))
    return Number.isFinite(value) ? value : 0
  }

  if (sortMode === 'name') {
    list.sort((a, b) => String(a.title ?? '').localeCompare(
      String(b.title ?? ''),
      'de',
      {sensitivity: 'base'}
    ))
  } else if (sortMode === 'recent') {
    const lastUsed = metric(lastUsedOf)
    list.sort((a, b) => lastUsed(b.id) - lastUsed(a.id))
  } else if (sortMode === 'size') {
    const skillCount = metric(skillCountOf)
    list.sort((a, b) => skillCount(b.id) - skillCount(a.id))
  }

  const pinned = new Set(Array.isArray(pins) ? pins : [])

  return [
    ...list.filter(entry => pinned.has(entry.id)),
    ...list.filter(entry => !pinned.has(entry.id))
  ]
}

/**
 * Baut aus einer geordneten Tree-Liste und der Eltern-Map einen verschachtelten
 * Anzeigewald. Ist der Parent nicht in `trees` (gefiltert/ausgeblendet), rückt
 * das Kind zum nächsten sichtbaren Parent bzw. zur Wurzel hoch.
 *
 * @param {Array<{id: string, title?: string}>} trees
 * @param {Object<string, string>} parents
 * @returns {Array<Object>} Knoten `{...tree, children: []}`
 */
export function buildTreeVisualForest(trees, parents) {
  const entries = Array.isArray(trees) ? trees : []
  const parentMap = parents && typeof parents === 'object' ? parents : {}
  const nodes = new Map()

  for (const entry of entries) {
    if (!isTreeId(entry?.id) || nodes.has(entry.id)) {
      continue
    }

    nodes.set(entry.id, {...entry, children: []})
  }

  const roots = []

  for (const entry of entries) {
    const node = nodes.get(entry?.id)

    if (!node) {
      continue
    }

    let parentId = parentMap[node.id]
    const seen = new Set()

    while (parentId && isTreeId(parentId) && !nodes.has(parentId)) {
      if (seen.has(parentId)) {
        parentId = null
        break
      }

      seen.add(parentId)
      parentId = parentMap[parentId]
    }

    const parent = parentId ? nodes.get(parentId) : null

    if (parent && parent !== node) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  }

  return roots
}

/**
 * Entfernt doppelte/zyklische Einträge aus einem Anzeigewald (z. B. nach Drag).
 *
 * @param {Array<Object>} nodes
 * @returns {Array<Object>}
 */
export function sanitizeTreeVisualForest(nodes) {
  const seen = new Set()

  const visit = (list, ancestors) => {
    const result = []

    for (const node of Array.isArray(list) ? list : []) {
      if (!node || !isTreeId(node.id) || seen.has(node.id) || ancestors.has(node.id)) {
        continue
      }

      seen.add(node.id)
      const nextAncestors = new Set(ancestors)
      nextAncestors.add(node.id)

      const nextChildren = node.children === undefined
        ? []
        : visit(node.children, nextAncestors)

      result.push({...node, children: nextChildren})
    }

    return result
  }

  return visit(nodes, new Set())
}

/**
 * Entfernt einen Tree aus der visuellen Eltern-Map und zieht seine Kinder
 * eine Ebene hoch (zum Parent des gelöschten Trees oder zur Wurzel).
 *
 * @param {Object<string, string>} parents
 * @param {string} treeId
 * @returns {Object<string, string>}
 */
export function removeTreeFromVisualParents(parents, treeId) {
  if (!parents || typeof parents !== 'object' || !isTreeId(treeId)) {
    return parents && typeof parents === 'object' && !Array.isArray(parents)
      ? {...parents}
      : {}
  }

  const next = {...parents}
  const promotedParent = isTreeId(next[treeId]) ? next[treeId] : null
  delete next[treeId]

  for (const [childId, parentId] of Object.entries(next)) {
    if (parentId !== treeId) {
      continue
    }

    if (promotedParent && promotedParent !== childId) {
      next[childId] = promotedParent
    } else {
      delete next[childId]
    }
  }

  return next
}

/**
 * Benennt eine Tree-ID in der visuellen Eltern-Map um (Schlüssel + Wert).
 *
 * @param {Object<string, string>} parents
 * @param {string} oldId
 * @param {string} newId
 * @returns {Object<string, string>}
 */
export function renameTreeInVisualParents(parents, oldId, newId) {
  if (!parents || typeof parents !== 'object' || Array.isArray(parents)) {
    return {}
  }

  if (!isTreeId(oldId) || !isTreeId(newId) || oldId === newId) {
    return {...parents}
  }

  const next = {}

  for (const [childId, parentId] of Object.entries(parents)) {
    const mappedChild = childId === oldId ? newId : childId
    const mappedParent = parentId === oldId ? newId : parentId

    if (mappedChild && mappedParent && mappedChild !== mappedParent) {
      next[mappedChild] = mappedParent
    }
  }

  return next
}
