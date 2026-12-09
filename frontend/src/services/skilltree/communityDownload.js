/**
 * Community-Download: erzeugt aus einem Community-Payload eine neue,
 * unabhängige lokale Skilltree-Kopie mit neuen Tree-/Node-/Edge-IDs.
 *
 * Versionierung: Pro Community-Tree-ID wird in den Skilltree-Settings
 * mitgezählt. Erster Download = Titel, Konflikt = „(Community)“,
 * weitere Downloads desselben Trees = „(Community v2/v3 …)“.
 */

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {CHARACTER_POINT_STAT_IDS} from '@/data/profile/characterPoints'
import {
  cloneJson,
  remapGraphIds,
  remapIds
} from '@/services/skilltree/cloneTreeGraph'
import {
  createSkillTreeId,
  createUniqueSkillTreeTitle
} from '@/services/skilltree/skillTreeIdentity'

/**
 * @param {Object} entry Community-Eintrag (`id`, `title`, `version`, `payload`)
 * @returns {{id: string, title: string, version: number}}
 */
export function downloadCommunitySkillTree(entry) {
  const payload = entry?.payload

  if (!payload || !Array.isArray(payload.nodes)) {
    throw new Error('Community-Payload ist unvollständig.')
  }

  const settings = useSkillTreeSettingsStore()
  const skillTreeStore = useSkillTreeStore()

  const catalog = buildSkillTreeCatalog({
    customSkillTrees: settings.customSkillTrees ?? {},
    skillTreeTitles: settings.skillTreeTitles ?? {},
    skillTreeOrder: settings.skillTreeOrder ?? [],
    savedTreeIds: Object.keys(skillTreeStore.savedTrees?.trees ?? {})
  })
  const existingTitles = Object.values(catalog).map(tree => tree.title)
  const existingIds = Object.keys(catalog)

  const downloads = settings.communityDownloads ?? {}
  const version = Math.max(1, Number(downloads[entry.id]) || 0) + 1
  const baseTitle = String(entry.title ?? payload.title ?? 'Community-Tree')

  let title

  if (version > 1) {
    title = createUniqueSkillTreeTitle(
      baseTitle,
      existingTitles,
      `(Community v${version})`
    )
  } else if (existingTitles.includes(baseTitle)) {
    title = createUniqueSkillTreeTitle(
      baseTitle,
      existingTitles,
      '(Community)'
    )
  } else {
    title = baseTitle
  }

  const id = createSkillTreeId(title, existingIds)
  const {nodes, edges, idMap} = remapGraphIds(payload, id)

  settings.customSkillTrees = {
    ...(settings.customSkillTrees ?? {}),
    [id]: {
      id,
      title,
      version: 1,
      skills: [],
      connections: []
    }
  }

  settings.skillTreeOrder = [
    ...new Set([...(settings.skillTreeOrder ?? []), id])
  ]

  settings.communityDownloads = {
    ...downloads,
    [entry.id]: version
  }

  if (payload.appearance && typeof payload.appearance === 'object') {
    settings.treeAppearance = {
      ...(settings.treeAppearance ?? {}),
      [id]: cloneJson(payload.appearance)
    }
  }

  if (CHARACTER_POINT_STAT_IDS.includes(payload.pointStat)) {
    settings.skillTreePointStats = {
      ...(settings.skillTreePointStats ?? {}),
      [id]: payload.pointStat
    }
  }

  skillTreeStore.saveSkillTree(
    id,
    nodes,
    edges,
    Number(payload.version) || 1,
    {},
    remapIds(payload.collapsedNodes, idMap),
    undefined,
    remapIds(payload.selfCollapsedNodes, idMap),
    payload.masteryMax
  )

  const subtreeRefs = payload.composition?.subtrees ?? payload.subtrees

  if (
    Array.isArray(subtreeRefs) &&
    typeof skillTreeStore.setImportedComposition === 'function'
  ) {
    skillTreeStore.setImportedComposition(id, subtreeRefs)
  }

  void settings.saveStore?.()

  return {id, title, version}
}
