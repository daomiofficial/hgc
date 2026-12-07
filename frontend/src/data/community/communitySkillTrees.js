/**
 * Community Hub – Phase 1
 *
 * Statische, kuratierte Einträge (noch kein Supabase). Pro Eintrag liegt
 * ein vollständiges Skilltree-Payload im Export-Format vor; zusätzlich
 * nur Metadaten für die Karte. Globale User-Settings sind bewusst nicht
 * enthalten.
 */

import {seedSkillTrees} from '@/data/skilltree/catalog'

function buildExamplePayload() {
  const tree = seedSkillTrees.example

  const nodes = (tree?.skills ?? []).map(skill => ({
    id: skill.id,
    type: skill.type ?? 'skill',
    position: {
      x: Number(skill.position?.x) || 0,
      y: Number(skill.position?.y) || 0
    },
    data: {
      ...skill
    }
  }))

  const edges = (tree?.connections ?? []).map(connection => ({
    id: connection.id,
    type: 'skill',
    source: connection.source,
    target: connection.target,
    data: {
      type: connection.type ?? 'prerequisite'
    }
  }))

  return {
    format: 'hgc-skilltree',
    formatVersion: 3,
    id: 'example',
    title: tree?.title ?? 'Beispiel-Tree',
    category: 'general',
    masteryMax: Number(tree?.masteryMax) || 10000,
    nodes,
    edges
  }
}

export const COMMUNITY_SKILLTREES = [
  {
    id: 'example',
    title: seedSkillTrees.example?.title ?? 'Beispiel-Tree',
    description: 'Kuratierter Beispiel-Tree aus den Seeds. Ideal zum Ausprobieren des Community-Imports.',
    tags: ['Seed', 'Beispiel'],
    version: 1,
    payload: buildExamplePayload()
  }
]
