/**
 * -------------------------------------------------------------------------
 * Neuen Skilltree anlegen
 *
 * Ein gemeinsamer Weg für Menü und Verwaltungsseite:
 * - eindeutiger Name/ID
 * - Basis-Layout: Header oben, darunter der erste Skill (prerequisite)
 * - Header und erster Skill tragen direkt den Tree-Namen
 * -------------------------------------------------------------------------
 */

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {
  createSkillTreeId,
  createUniqueSkillTreeTitle
} from '@/services/skilltree/skillTreeIdentity'

/**
 * @param {string} rawTitle Name aus dem Eingabefeld
 * @returns {{id: string, title: string}|null} Angelegter Tree
 */
export function createSkillTree(rawTitle) {
  const planned = String(rawTitle ?? '').trim()

  if (!planned) {
    return null
  }

  const settings = useSkillTreeSettingsStore()
  const skillTreeStore = useSkillTreeStore()
  const catalog = buildSkillTreeCatalog({
    customSkillTrees: settings.customSkillTrees ?? {},
    skillTreeTitles: settings.skillTreeTitles ?? {},
    skillTreeOrder: settings.skillTreeOrder ?? []
  })

  const title = createUniqueSkillTreeTitle(
    planned,
    Object.values(catalog).map(tree => tree.title)
  )
  const id = createSkillTreeId(title, Object.keys(catalog))

  // Basis-Layout: Header ist Parent, der erste Skill hängt darunter.
  // Beide tragen den Tree-Namen, damit der Einstieg ohne Umbenennen klappt.
  const headerId = `${id}-header`
  const startId = `${id}-start`
  const templateNodes = [
    {
      id: headerId,
      type: 'header',
      position: {x: 400, y: 120},
      data: {
        id: headerId,
        title,
        description: '',
        state: 'available',
        multiline: false,
        scopeRoot: false,
        content: []
      }
    },
    {
      id: startId,
      type: 'skill',
      position: {x: 400, y: 360},
      data: {
        id: startId,
        title,
        icon: '✨',
        description: 'Kurze Beschreibung – im Edit-Modus anpassen.',
        rarity: 'common',
        mastery: 0,
        state: 'available',
        content: []
      }
    }
  ]

  const templateEdges = [
    {
      id: `${id}-header-to-start`,
      type: 'skill',
      source: headerId,
      target: startId,
      data: {
        type: 'prerequisite'
      }
    }
  ]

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

  // Beispiel-Stand direkt speichern, damit er beim Laden greift.
  skillTreeStore.saveSkillTree(id, templateNodes, templateEdges, 1)

  return {id, title}
}
