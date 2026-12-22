/**
 * -------------------------------------------------------------------------
 * Skilltree Share
 *
 * Beschreibung:
 * Snapshot-Erzeugung und Import für geteilte Skilltrees.
 *
 * Bewusst NICHT geteilt werden:
 * - Sub-Trees / `composition`
 * - Mastery, XP, Aktivierungsstatus
 * - persönliche Notizen und Charakterpunkt-Zuordnungen
 *
 * Der Import erzeugt immer einen NEUEN Tree mit neuen Tree-/Node-/Edge-IDs.
 *
 * Konzept: `@/services/share/README - Share.md`
 * -------------------------------------------------------------------------
 */

import {buildSkillTreeCatalog, seedSkillTrees} from '@/data/skilltree/catalog'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {createDefaultSkillProgress} from '@/utils/skilltree/skillProgress'
import {normalizeNodeTitleData} from '@/utils/skilltree/titleVariants'

const PERSONAL_NODE_FIELDS = [
  'mastery',
  'xp',
  'state',
  'personalNote',
  'personalNoteOrigin',
  'pointStat'
]

/**
 * Baut den rohen Share-Snapshot aus einem bereits geladenen Tree.
 * Wird von der Skilltree-Seite genutzt, damit auch ungespeicherte
 * Änderungen im aktuell offenen Tree mitgehen.
 *
 * @param {{title: string, version?: number, nodes: Array, edges: Array}} tree
 * @returns {Object}
 */
export function createSkilltreeSharePayload(tree) {
  return {
    title: String(tree?.title ?? '').trim(),
    version: Number(tree?.version) || 1,
    nodes: Array.isArray(tree?.nodes) ? tree.nodes : [],
    edges: Array.isArray(tree?.edges) ? tree.edges : []
  }
}

/**
 * Baut den Snapshot direkt aus den Stores. Ein noch nie geöffneter
 * Seed-Tree wird aus den Seed-Daten materialisiert (ohne ihn zu speichern).
 *
 * @param {string} treeId
 * @returns {Promise<Object>}
 */
export async function buildSkilltreeSharePayload(treeId) {
  const treeStore = useSkillTreeStore()
  const settings = useSkillTreeSettingsStore()

  await Promise.all([
    treeStore.ensureLoaded(),
    settings.ensureLoaded()
  ])

  const catalog = buildSkillTreeCatalog({
    customSkillTrees: settings.customSkillTrees,
    skillTreeTitles: settings.skillTreeTitles,
    skillTreeOrder: settings.skillTreeOrder,
    removedSeedTrees: settings.removedSeedTrees ?? [],
  })

  const meta = catalog[treeId]

  if (!meta) {
    const error = new Error('Dieser Skilltree existiert nicht mehr.')

    error.code = 'share_kind_invalid'

    throw error
  }

  const stored = treeStore.getSkillTree(treeId)

  return createSkilltreeSharePayload({
    title: meta.title,
    version: stored?.version ?? meta.version ?? 1,
    nodes: stored?.nodes ?? materializeSeedNodes(meta.skills),
    edges: stored?.edges ?? materializeSeedEdges(meta.connections)
  })
}

/**
 * Importiert einen geteilten Skilltree als Kopie.
 *
 * @param {Object} payload Sanitisierter Payload
 * @returns {Promise<{id: string, title: string, message: string, route: string}>}
 */
export async function importSkilltreeShare(payload) {
  const treeStore = useSkillTreeStore()
  const settings = useSkillTreeSettingsStore()

  await Promise.all([
    treeStore.ensureLoaded(),
    settings.ensureLoaded()
  ])

  const catalog = buildSkillTreeCatalog({
    customSkillTrees: settings.customSkillTrees,
    skillTreeTitles: settings.skillTreeTitles,
    skillTreeOrder: settings.skillTreeOrder,
    removedSeedTrees: settings.removedSeedTrees ?? [],
  })

  const baseTitle = String(payload?.title ?? '').trim() || 'Importierter Skilltree'
  const title = createUniqueTitle(baseTitle, catalog)
  const id = createUniqueTreeId(title, catalog)
  const version = Number(payload?.version) || 1

  const idMap = new Map()
  const nodes = []
  let nodeIndex = 0

  for (const node of Array.isArray(payload?.nodes) ? payload.nodes : []) {
    if (!node || typeof node !== 'object') {
      continue
    }

    nodeIndex++

    const newId = `${id}-node-${nodeIndex}`
    const type = SHARE_NODE_TYPES.includes(node.type)
      ? node.type
      : 'skill'

    if (node.id != null) {
      idMap.set(String(node.id), newId)
    }

    const data = {...(node.data ?? {})}

    for (const field of PERSONAL_NODE_FIELDS) {
      delete data[field]
    }

    nodes.push({
      ...node,
      id: newId,
      type,
      position: {
        x: Number(node.position?.x) || 0,
        y: Number(node.position?.y) || 0
      },
      data: {
        title: 'Importierter Skill',
        icon: '✨',
        description: '',
        rarity: 'common',
        ...(type === 'skill' ? createDefaultSkillProgress() : {}),
        state: 'available',
        content: [],
        ...data,
        id: newId
      }
    })
  }

  for (const node of nodes) {
    if (node?.data) {
      node.data = normalizeNodeTitleData(node.data)
    }
  }

  const edges = (Array.isArray(payload?.edges) ? payload.edges : [])
    .map((edge, index) => {
      const source = idMap.get(String(edge?.source))
      const target = idMap.get(String(edge?.target))

      if (!source || !target) {
        return null
      }

      return {
        ...edge,
        id: `${id}-edge-${index + 1}`,
        type: edge?.type ?? 'skill',
        source,
        target,
        data: {
          ...(edge?.data ?? {})
        }
      }
    })
    .filter(Boolean)

  settings.customSkillTrees = {
    ...settings.customSkillTrees,
    [id]: {
      id,
      title,
      version,
      skills: [],
      connections: []
    }
  }

  settings.activeSkillTreeId = id

  treeStore.saveSkillTree(id, nodes, edges, version)

  // Settings werden normalerweise vom SkillTree-Watcher gespeichert.
  // Der Import läuft auf der Share-Seite, deshalb hier explizit.
  await settings.saveStore()

  return {
    id,
    title,
    route: '/skill-tree',
    message: `„${title}“ importiert (${nodes.length} Skills).`
  }
}

/**
 * Erzeugt einen eindeutigen Anzeigenamen.
 *
 * @param {string} baseTitle
 * @param {Object} catalog
 * @returns {string}
 */
function createUniqueTitle(baseTitle, catalog) {
  const titles = new Set(
    Object.values(catalog).map(tree => tree.title)
  )

  if (!titles.has(baseTitle)) {
    return baseTitle
  }

  const base = `${baseTitle} (Import)`

  if (!titles.has(base)) {
    return base
  }

  let index = 2
  let candidate = `${base} (${index})`

  while (titles.has(candidate)) {
    index++
    candidate = `${base} (${index})`
  }

  return candidate
}

/**
 * Erzeugt eine eindeutige Tree-ID aus dem Titel.
 *
 * @param {string} title
 * @param {Object} catalog
 * @returns {string}
 */
function createUniqueTreeId(title, catalog) {
  const base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'skilltree'

  let id = base
  let suffix = 2

  while (catalog[id] || Object.prototype.hasOwnProperty.call(seedSkillTrees, id)) {
    id = `${base}-${suffix}`
    suffix++
  }

  return id
}

/**
 * Seed-Skills in das gespeicherte Node-Format überführen.
 *
 * @param {Array} skills
 * @returns {Array}
 */
const SHARE_NODE_TYPES = [
  'skill',
  'class',
  'header',
  'externalLink',
  'text',
  'content',
  'teleport'
]

function normalizeShareNodeType(type) {
  return SHARE_NODE_TYPES.includes(type) ? type : 'skill'
}

function materializeSeedNodes(skills) {
  return (Array.isArray(skills) ? skills : []).map(skill => ({
    id: skill.id,
    type: normalizeShareNodeType(skill.type),
    position: {
      x: Number(skill.position?.x) || 0,
      y: Number(skill.position?.y) || 0
    },
    data: {...skill}
  }))
}

/**
 * Seed-Verbindungen in das gespeicherte Edge-Format überführen.
 *
 * @param {Array} connections
 * @returns {Array}
 */
function materializeSeedEdges(connections) {
  return (Array.isArray(connections) ? connections : []).map(
    (connection, index) => ({
      id: connection.id ?? `seed-edge-${index + 1}`,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    })
  )
}
