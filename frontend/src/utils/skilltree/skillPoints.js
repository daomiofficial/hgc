/**
 * -------------------------------------------------------------------------
 * Skillpunkte → Charakterwerte
 *
 * Punkte werden nie gespeichert, sondern aus dem aktuellen Skill-Zustand
 * abgeleitet:
 * - nur Skills mit aufgelöster Anzeige `levels`
 * - nur `active`/`mastered`
 * - 1 Punkt pro Mastery-Stufe (0-5)
 *
 * Zuordnung:
 * - `data.pointStat` am Skill (null = Tree-Standard erben)
 * - `skillTreePointStats[treeId]` als Tree-Leitwert
 * - `none` am Skill = bewusst keine Punkte
 * -------------------------------------------------------------------------
 */

import {
  CHARACTER_POINT_NONE,
  CHARACTER_POINT_STAT_IDS,
  normalizeCharacterPointStat
} from '@/data/profile/characterPoints'
import {
  masteryLevelFromValue,
  resolveMasteryDisplayMode
} from '@/utils/skilltree/skillProgress'

/**
 * Effektiver Charakterwert eines Skills.
 *
 * @param {Object} data Skill-Daten
 * @param {string} treeStat Leitwert des Trees
 * @returns {string|null} Charakterwert-ID oder null
 */
export function resolveSkillPointStat(data, treeStat) {
  const override = normalizeCharacterPointStat(data?.pointStat)

  if (override === CHARACTER_POINT_NONE) {
    return null
  }

  if (override) {
    return override
  }

  return CHARACTER_POINT_STAT_IDS.includes(treeStat) ? treeStat : null
}

/**
 * Summiert alle Skillpunkte über alle Trees.
 *
 * Eingebettete Kopien (`data.embeddedTreeId`) werden übersprungen, damit
 * ein Sub-Tree nicht doppelt zählt.
 *
 * @param {Object} options
 * @param {Object} options.trees Alle Trees (`savedTrees.trees`)
 * @param {Object} options.treePointStats Tree-Leitwerte
 * @param {string} options.masteryDefaultDisplay globaler Mastery-Default
 * @returns {Object<string, number>} Punkte je Charakterwert
 */
export function calculateCharacterPointTotals({
  trees,
  treePointStats,
  masteryDefaultDisplay
}) {
  const totals = Object.fromEntries(
    CHARACTER_POINT_STAT_IDS.map(id => [id, 0])
  )
  const stats = treePointStats && typeof treePointStats === 'object'
    ? treePointStats
    : {}

  for (const [treeId, tree] of Object.entries(trees ?? {})) {
    const treeStat = stats[treeId]

    for (const node of tree?.nodes ?? []) {
      const data = node?.data

      if (!data) {
        continue
      }

      if (node.type === 'header' || node.type === 'externalLink') {
        continue
      }

      if (data.embeddedTreeId) {
        continue
      }

      if (data.state !== 'active' && data.state !== 'mastered') {
        continue
      }

      if (
        resolveMasteryDisplayMode(data, masteryDefaultDisplay) !== 'levels'
      ) {
        continue
      }

      const level = masteryLevelFromValue(data.mastery)

      if (level <= 0) {
        continue
      }

      const stat = resolveSkillPointStat(data, treeStat)

      if (stat) {
        totals[stat] += level
      }
    }
  }

  return totals
}
