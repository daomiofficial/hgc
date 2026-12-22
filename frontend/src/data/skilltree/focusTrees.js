/**
 * Fokus-Skilltree-Momentaufnahmen für Profil und Heute-Module.
 *
 * Reine Lese-Logik über die bestehenden Skilltree-Stores/Kataloge; es wird
 * nichts gespeichert und kein Profil-Store berührt. Profil-Ansicht
 * (`ProfileSkilltreesView.vue`) und `today-focus` nutzen dieselbe Quelle.
 */

import {normalizeMasteryMax} from '@/utils/skilltree/skillProgress'

const NON_SKILL_NODE_TYPES = new Set([
  'header',
  'externalLink',
  'text',
  'content',
  'teleport',
  'subtreeCard',
  'subtreeFrame',
  'class'
])

function treeSnapshot(treeId, {catalog, savedTrees, activeId}) {
  const storedTree = savedTrees?.[treeId]
  const catalogTree = catalog?.[treeId]
  const nodes = (storedTree?.nodes ?? catalogTree?.skills ?? [])
    .filter(node => node && !NON_SKILL_NODE_TYPES.has(node.type))
    .map(node => (
      node.data && typeof node.data === 'object' ? node.data : node
    ))
  const masteryMax = normalizeMasteryMax(
    storedTree?.masteryMax ?? catalogTree?.masteryMax
  )
  const mastered = nodes.filter(node =>
    node.state === 'mastered' || Number(node.mastery) >= masteryMax
  ).length
  const active = nodes.filter(node =>
    node.state === 'active' || Number(node.mastery) >= masteryMax
  ).length

  return {
    id: treeId,
    title: catalogTree?.title ?? treeId,
    total: nodes.length,
    mastered,
    active,
    progress: nodes.length > 0 ? mastered / nodes.length : 0,
    isActive: activeId === treeId
  }
}

/**
 * Liefert bis zu `limit` Fokus-Trees (gespeicherte Fokus-Slots, aktiver Tree,
 * dann sichtbare Trees – ohne Duplikate/ausgeblendete Trees).
 */
export function collectFocusTreeSnapshots({
  catalog = {},
  savedTrees = {},
  hiddenTreeIds = [],
  activeId = '',
  focusViewTreeIds = [],
  limit = 3
} = {}) {
  const hidden = hiddenTreeIds instanceof Set
    ? hiddenTreeIds
    : new Set(hiddenTreeIds ?? [])
  const validIds = Object.keys(catalog ?? {}).filter(id => !hidden.has(id))
  const candidates = [
    ...(Array.isArray(focusViewTreeIds) ? focusViewTreeIds : []),
    activeId,
    ...validIds
  ]
  const ids = []

  for (const id of candidates) {
    if (!id || !validIds.includes(id) || ids.includes(id)) {
      continue
    }

    ids.push(id)

    if (ids.length >= limit) {
      break
    }
  }

  return ids.map(treeId => treeSnapshot(treeId, {
    catalog,
    savedTrees,
    activeId
  }))
}
