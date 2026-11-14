/**
 * -------------------------------------------------------------------------
 * Node-Fortschritts-Bausteine
 *
 * Vier unabhängige, kombinierbare Anzeigen:
 * - badges:     2 Kreise (Stufe/Prozent/Check)
 * - bars:       Fortschrittsbalken
 * - milestones: 5 Striche (nur im Stufen-Modus)
 * - frame:      Glow-Ringe um den Node (Mastery außen, XP außen dünner)
 *
 * Der Datenmodus pro Skill (binary/percent/bar/levels) bleibt unabhängig.
 * -------------------------------------------------------------------------
 */

export const NODE_PROGRESS_MODES = [
  {
    id: 'badges',
    label: '2 Kreise',
    caption: 'Stufe, Prozent oder Check an den Ecken.'
  },
  {
    id: 'bars',
    label: 'Balken',
    caption: 'Fortschrittsbalken, bündig unter den Strichen.'
  },
  {
    id: 'milestones',
    label: '5 Striche',
    caption: 'Fünf Segmente pro Achse (Stufen-Modus).'
  },
  {
    id: 'frame',
    label: 'Rahmen (Glow)',
    caption: 'Mastery außen, XP als dünnerer Ring darum.'
  }
]

export const NODE_PROGRESS_MODE_IDS = NODE_PROGRESS_MODES.map(
  mode => mode.id
)

export const DEFAULT_NODE_PROGRESS_MODES = Object.freeze([
  'badges',
  'bars'
])

/**
 * Normalisiert die aktive Auswahl. Eine leere Liste ist gültig
 * (bewusst keine Fortschritts-Anzeige am Node).
 *
 * @param {*} value Rohwert aus dem Store
 * @returns {string[]} gültige Modus-IDs in fester Reihenfolge
 */
export function normalizeNodeProgressModes(value) {
  if (!Array.isArray(value)) {
    return [...DEFAULT_NODE_PROGRESS_MODES]
  }

  const selected = new Set(value)

  return NODE_PROGRESS_MODE_IDS.filter(id => selected.has(id))
}

export const NODE_BADGE_PLACEMENTS = [
  {
    id: 'inline',
    label: 'Inline'
  },
  {
    id: 'border',
    label: 'Am Rand'
  }
]

export const NODE_BADGE_PLACEMENT_IDS = NODE_BADGE_PLACEMENTS.map(
  placement => placement.id
)

export const DEFAULT_NODE_BADGE_PLACEMENT = 'inline'

export function normalizeNodeBadgePlacement(value) {
  return NODE_BADGE_PLACEMENT_IDS.includes(value)
    ? value
    : DEFAULT_NODE_BADGE_PLACEMENT
}
