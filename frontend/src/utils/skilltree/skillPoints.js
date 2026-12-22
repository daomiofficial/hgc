/**
 * -------------------------------------------------------------------------
 * Skillpunkte → Charakterwerte
 *
 * Punkte werden nie gespeichert, sondern aus dem aktuellen Skill-Zustand
 * abgeleitet:
 * - nur Skills mit aufgelöster Anzeige `levels`
 * - nur `active`/`mastered` bzw. volle Mastery (bleibt auch ausgeschaltet
 *   gezählt)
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
  masteryThresholdsFor,
  normalizeMasteryMax,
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
    addTreePoints(totals, tree, stats[treeId], masteryDefaultDisplay)
  }

  return totals
}

/**
 * Punkte eines einzelnen Trees je Charakterwert.
 *
 * @param {Object} options
 * @param {Object} options.tree Tree mit `nodes`
 * @param {string} [options.treeStat] Leitwert des Trees
 * @param {string} options.masteryDefaultDisplay globaler Mastery-Default
 * @returns {Object<string, number>} Punkte je Charakterwert
 */
export function calculateTreeCharacterPoints({
  tree,
  treeStat,
  masteryDefaultDisplay
}) {
  const totals = Object.fromEntries(
    CHARACTER_POINT_STAT_IDS.map(id => [id, 0])
  )

  addTreePoints(totals, tree, treeStat, masteryDefaultDisplay)

  return totals
}

/**
 * Summiert die Punkte eines Trees in `totals`.
 *
 * @param {Object<string, number>} totals Ziel-Map
 * @param {Object} tree Tree mit `nodes`
 * @param {string} treeStat Leitwert des Trees
 * @param {string} masteryDefaultDisplay globaler Mastery-Default
 */
function addTreePoints(totals, tree, treeStat, masteryDefaultDisplay) {
  const masteryMax = normalizeMasteryMax(tree?.masteryMax)
  const masteryThresholds = masteryThresholdsFor(masteryMax)

  for (const node of tree?.nodes ?? []) {
    const data = node?.data

    if (!data) {
      continue
    }

    if (['header', 'externalLink', 'class', 'teleport'].includes(node.type) ||
      node.type === 'text' || node.type === 'content') {
      continue
    }

    if (data.embeddedTreeId) {
      continue
    }

    // „Gemeistert“ hängt an der Mastery, nicht am An/Aus: Ein
    // ausgeschalteter gemeisterter Skill zählt weiter.
    const isMastered = (Number(data.mastery) || 0) >= masteryMax

    if (
      data.state !== 'active' &&
      data.state !== 'mastered' &&
      !isMastered
    ) {
      continue
    }

    if (
      resolveMasteryDisplayMode(data, masteryDefaultDisplay) !== 'levels'
    ) {
      continue
    }

    const level = masteryLevelFromValue(data.mastery, masteryThresholds)

    if (level <= 0) {
      continue
    }

    const stat = resolveSkillPointStat(data, treeStat)

    if (stat) {
      totals[stat] += level
    }
  }
}
