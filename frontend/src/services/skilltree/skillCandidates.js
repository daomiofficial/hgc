/**
 * -------------------------------------------------------------------------
 * Skill-Kandidaten für Vorschläge
 *
 * Wandelt gespeicherte Trees bzw. Seed-Skills in einfache Kandidaten um.
 * Bewusst ohne Stores: Der Aufrufer liefert `savedTrees` und `catalog`.
 * -------------------------------------------------------------------------
 */

const NON_SKILL_NODE_TYPES = new Set([
  'header',
  'externalLink',
  'text',
  'content',
  'class',
  'teleport',
  'subtreeCard',
  'subtreeFrame'
])

function getSkillData(node) {
  return node?.data && typeof node.data === 'object'
    ? node.data
    : node
}

/**
 * @param {{
 *   savedTrees?: Object,
 *   catalog?: Object,
 *   treeId?: string,
 *   lastUsedBySkill?: Map<string, number>
 * }} options
 * @returns {Array<{treeId: string, skillId: string, title: string, focusTier: number, lastUsedAt: number|null}>}
 */
export function collectSkillCandidates({
  savedTrees = {},
  catalog = {},
  treeId = '',
  lastUsedBySkill = new Map()
} = {}) {
  const treeIds = treeId
    ? [treeId]
    : [...new Set([
      ...Object.keys(catalog ?? {}),
      ...Object.keys(savedTrees ?? {})
    ])]
  const result = []

  for (const currentTreeId of treeIds) {
    const storedTree = savedTrees?.[currentTreeId]
    const nodes = storedTree?.nodes ?? catalog?.[currentTreeId]?.skills ?? []

    for (const node of nodes) {
      if (!node || NON_SKILL_NODE_TYPES.has(node.type)) {
        continue
      }

      const data = getSkillData(node)

      if (data?.embeddedTreeId) {
        continue
      }

      const skillId = node.id

      if (!skillId) {
        continue
      }

      const focusTier = Math.max(0, Math.min(4, Number(data?.focusTier) || 0))

      result.push({
        treeId: currentTreeId,
        skillId,
        title: String(data?.title || node.title || 'Skill'),
        focusTier,
        lastUsedAt: lastUsedBySkill.get(`${currentTreeId}:${skillId}`) ?? null
      })
    }
  }

  return result
}
