/**
 * -------------------------------------------------------------------------
 * Neuen Skilltree anlegen
 *
 * Ein gemeinsamer Weg für Menü und Verwaltungsseite:
 * - eindeutiger Name/ID
 * - Struktur aus einer Vorlage (eingebaut oder nutzereigen)
 * - Header und Start-Node tragen direkt den Tree-Namen
 * -------------------------------------------------------------------------
 */

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog, seedSkillTrees} from '@/data/skilltree/catalog'
import {buildTemplateGraph} from '@/services/skilltree/skillTreeTemplates'
import {
  createSkillTreeId,
  createUniqueSkillTreeTitle
} from '@/services/skilltree/skillTreeIdentity'

/**
 * @param {string} rawTitle Name aus dem Eingabefeld
 * @param {string} [templateId] ID aus `data/skilltree/templates.js`
 *   oder `user:<id>` für eine eigene Vorlage
 * @returns {{id: string, title: string}|null} Angelegter Tree
 */
export async function createSkillTree(rawTitle, templateId = 'default') {
  const planned = String(rawTitle ?? '').trim()

  if (!planned) {
    return null
  }

  const settings = useSkillTreeSettingsStore()
  const skillTreeStore = useSkillTreeStore()

  // Ohne geladene Stores würde saveSkillTree den bestehenden Bestand mit
  // einem Einzel-Tree-Objekt überschreiben.
  await Promise.all([
    skillTreeStore.ensureLoaded(),
    settings.ensureLoaded()
  ])

  const catalog = buildSkillTreeCatalog({
    customSkillTrees: settings.customSkillTrees ?? {},
    skillTreeTitles: settings.skillTreeTitles ?? {},
    skillTreeOrder: settings.skillTreeOrder ?? [],
    removedSeedTrees: settings.removedSeedTrees ?? [],
    savedTreeIds: Object.keys(skillTreeStore.savedTrees?.trees ?? {})
  })

  const title = createUniqueSkillTreeTitle(
    planned,
    Object.values(catalog).map(tree => tree.title)
  )
  const id = createSkillTreeId(
    title,
    [...new Set([...Object.keys(catalog), ...Object.keys(seedSkillTrees)])]
  )
  const template = buildTemplateGraph(templateId, {treeId: id, title})

  settings.customSkillTrees = {
    ...(settings.customSkillTrees ?? {}),
    [id]: {
      id,
      title,
      version: 1,
      templateId: template.templateId,
      templateVersion: template.templateVersion ?? 1,
      masteryMax: template.masteryMax,
      skills: [],
      connections: []
    }
  }

  // Baum-Modus aus der Vorlage als per-Tree-Setting übernehmen.
  if (
    template.treeMode ||
    template.nodeShape ||
    template.universeNodeBackground
  ) {
    const mode = ['compass', 'universe'].includes(template.treeMode)
      ? template.treeMode
      : 'default'
    const shape = mode === 'universe'
      ? 'round'
      : (template.nodeShape === 'round' ? 'round' : 'default')
    const background = template.universeNodeBackground === 'transparent'
      ? 'transparent'
      : (['blur-2', 'blur-4', 'blur-10'].includes(
        template.universeNodeBackground
      )
        ? template.universeNodeBackground
        : 'blur-4')

    settings.treeAppearance = {
      ...(settings.treeAppearance ?? {}),
      [id]: {
        ...(settings.treeAppearance?.[id] ?? {}),
        treeMode: mode,
        nodeShape: shape,
        universeNodeBackground: background
      }
    }
  }

  // Beispiel-Stand direkt speichern, damit er beim Laden greift.
  skillTreeStore.saveSkillTree(
    id,
    template.nodes,
    template.edges,
    1,
    {},
    undefined,
    undefined,
    undefined,
    template.masteryMax
  )

  return {id, title}
}
