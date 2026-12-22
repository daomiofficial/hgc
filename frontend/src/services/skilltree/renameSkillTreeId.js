/**
 * Technische Skilltree-ID (Storage-Key) umbenennen.
 *
 * Die ID ist der Schlüssel in `hgc-skilltrees` und in vielen Settings-Maps.
 * Beim Umbenennen werden Tree-Record, Metadaten und alle bekannten Verweise
 * (Design, Punkte, Pins, Fokus, Sub-Tree-Kompositionen, eingebettete Nodes)
 * mitgezogen. Seed-IDs bleiben fest, weil die Seeds bei jedem Laden aus dem
 * Code kommen und sonst doppelt erschienen.
 */

import {seedSkillTrees} from '@/data/skilltree/catalog'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {renameTreeInVisualParents} from '@/utils/skilltree/treeHierarchy'

export function isSeedSkillTreeId(id) {
  return Object.prototype.hasOwnProperty.call(seedSkillTrees, String(id ?? ''))
}

export function normalizeSkillTreeId(rawId) {
  return String(rawId ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object ?? {}, key)
}

function renameKey(map, oldId, newId) {
  if (!map || typeof map !== 'object' || !hasOwn(map, oldId)) {
    return map
  }

  const next = {...map}
  next[newId] = next[oldId]
  delete next[oldId]

  return next
}

function replaceInArray(list, oldId, newId) {
  if (!Array.isArray(list)) {
    return list
  }

  return [...new Set(list.map(id => (id === oldId ? newId : id)))]
}

function renameSubtreeViewState(state, oldId, newId) {
  if (!state || typeof state !== 'object') {
    return state
  }

  const next = {}

  for (const [key, value] of Object.entries(state)) {
    const [mainId, subId] = key.split(':')
    const mappedMain = mainId === oldId ? newId : mainId
    const mappedSub = subId === oldId ? newId : subId
    next[subId === undefined ? mappedMain : `${mappedMain}:${mappedSub}`] = value
  }

  return next
}

/** Verweise in einem Tree-Record (Komposition + Node-Daten) umschreiben. */
function renameRecordReferences(record, oldId, newId) {
  if (!record || typeof record !== 'object') {
    return record
  }

  const next = {...record}

  if (record.id === oldId) {
    next.id = newId
  }

  if (Array.isArray(record.composition?.subtrees)) {
    next.composition = {
      ...record.composition,
      subtrees: record.composition.subtrees.map(item => (
        item?.treeId === oldId ? {...item, treeId: newId} : item
      ))
    }
  }

  if (Array.isArray(record.nodes)) {
    next.nodes = record.nodes.map(node => {
      const data = node?.data

      if (!data) {
        return node
      }

      const patch = {}

      if (data.embeddedTreeId === oldId) {
        patch.embeddedTreeId = newId
      }

      if (data.treeId === oldId) {
        patch.treeId = newId
      }

      return Object.keys(patch).length
        ? {...node, data: {...data, ...patch}}
        : node
    })
  }

  return next
}

/**
 * @param {string} oldId
 * @param {string} rawNewId
 * @returns {Promise<{id: string, changed: boolean}>}
 * @throws {Error} bei ungültiger/fremder ID
 */
export async function renameSkillTreeId(oldId, rawNewId) {
  const sourceId = String(oldId ?? '')
  const nextId = normalizeSkillTreeId(rawNewId)

  if (!sourceId) {
    throw new Error('Tree-ID fehlt.')
  }

  if (isSeedSkillTreeId(sourceId)) {
    throw new Error('Seed-IDs sind fest und können nicht geändert werden.')
  }

  if (!nextId) {
    throw new Error('Bitte eine gültige ID angeben (a-z, 0-9, Bindestriche).')
  }

  if (nextId === sourceId) {
    return {id: sourceId, changed: false}
  }

  const skillTreeStore = useSkillTreeStore()
  const settings = useSkillTreeSettingsStore()

  await Promise.all([
    skillTreeStore.ensureLoaded(),
    settings.ensureLoaded()
  ])

  const trees = skillTreeStore.savedTrees?.trees ?? {}

  // Seed-IDs sind fest reserviert; ohne diese Prüfung würde ein Custom-Tree
  // den Seed im Katalog überschatten. Bestehende IDs bleiben gesperrt.
  if (
    isSeedSkillTreeId(nextId) ||
    hasOwn(trees, nextId) ||
    hasOwn(settings.customSkillTrees, nextId)
  ) {
    throw new Error('Diese ID ist bereits vergeben.')
  }

  // 1) Tree-Record unter neuem Schlüssel ablegen (saveTree aktualisiert
  // contentHash/updatedAt, damit Sync/Export die Umbenennung mitbekommen).
  if (hasOwn(trees, sourceId)) {
    const renamed = renameRecordReferences(trees[sourceId], sourceId, nextId)
    skillTreeStore.saveTree(nextId, renamed)
    skillTreeStore.removeTree(sourceId)
  }

  // 2) Verweise in allen übrigen Records (Kompositionen, eingebettete Nodes).
  for (const [id, record] of Object.entries({...(skillTreeStore.savedTrees.trees ?? {})})) {
    if (id === nextId) {
      continue
    }

    const renamed = renameRecordReferences(record, sourceId, nextId)

    if (JSON.stringify(renamed) !== JSON.stringify(record)) {
      skillTreeStore.saveTree(id, renamed)
    }
  }

  // 3) Settings-Maps und -Arrays.
  settings.customSkillTrees = renameKey(
    settings.customSkillTrees,
    sourceId,
    nextId
  )

  if (hasOwn(settings.customSkillTrees, nextId)) {
    settings.customSkillTrees = {
      ...settings.customSkillTrees,
      [nextId]: {
        ...settings.customSkillTrees[nextId],
        id: nextId
      }
    }
  }

  settings.treeAppearance = renameKey(settings.treeAppearance, sourceId, nextId)
  settings.skillTreeTitles = renameKey(settings.skillTreeTitles, sourceId, nextId)
  settings.skillTreeCategories = renameKey(
    settings.skillTreeCategories,
    sourceId,
    nextId
  )
  settings.skillTreePointStats = renameKey(
    settings.skillTreePointStats,
    sourceId,
    nextId
  )
  settings.skillTreeLastUsed = renameKey(
    settings.skillTreeLastUsed,
    sourceId,
    nextId
  )

  settings.skillTreeOrder = replaceInArray(
    settings.skillTreeOrder,
    sourceId,
    nextId
  )
  settings.skillTreePins = replaceInArray(settings.skillTreePins, sourceId, nextId)
  settings.hiddenSkillTrees = replaceInArray(
    settings.hiddenSkillTrees,
    sourceId,
    nextId
  )
  settings.focusViewTreeIds = replaceInArray(
    settings.focusViewTreeIds,
    sourceId,
    nextId
  )
  settings.subtreeViewState = renameSubtreeViewState(
    settings.subtreeViewState,
    sourceId,
    nextId
  )
  settings.skillTreeVisualParents = renameTreeInVisualParents(
    settings.skillTreeVisualParents,
    sourceId,
    nextId
  )

  if (settings.activeSkillTreeId === sourceId) {
    settings.activeSkillTreeId = nextId
  }

  await skillTreeStore.saveStore({silent: true})
  await settings.saveStore?.()

  return {id: nextId, changed: true}
}
