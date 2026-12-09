/**
 * Layout-Strategien des Skilltrees.
 *
 * Eine Quelle für den Layout-Dialog, die Normalisierung im Settings-Store
 * und die Captions. Die `value`s werden gespeichert (`hgc-skilltree-settings`,
 * Feld `skillLayoutPreset`) und dürfen sich deshalb nie ändern.
 */
export const LAYOUT_STRATEGIES = [
  {
    value: 'tree',
    label: 'Baum / Zweige',
    caption: 'Jeder Skill hängt an einem Eltern-Skill; Familien bleiben als Block zusammen.'
  },
  {
    value: 'anchored',
    label: 'Anker (Eltern bleiben zusammen)',
    caption: 'Haupt-Nodes bleiben dicht beieinander; Unterknoten suchen sich darunter den Platz, statt die Eltern auseinanderzuziehen.'
  },
  {
    value: 'hierarchy',
    label: 'Hierarchie',
    caption: 'Jede Verbindung schiebt nach unten – klare Ebenen, dafür breiter.'
  },
  {
    value: 'compact',
    label: 'Kompakt',
    caption: 'Nur die stärkste Verbindung je Skill ordnet; platzsparend, Hierarchie schwächer.'
  },
  {
    value: 'focus',
    label: 'Fokus unter Skill',
    caption: 'Der gewählte Skill bleibt stehen, alles andere ordnet sich reihenweise darunter.',
    needsFocus: true
  },
  {
    value: 'spine',
    label: 'Prerequisite-Mitte',
    caption: 'Die längste Voraussetzungs-Kette läuft mittig, Zweige bleiben links und rechts.'
  },
  {
    value: 'universe-focus',
    label: 'Universum: Fokus um Skill',
    caption: 'Der gewählte Skill bleibt in der Mitte; alle anderen verteilen sich gleichmäßig im Kreis darum – ohne Hierarchie.',
    needsFocus: true,
    universeOnly: true
  },
  {
    value: 'universe-circle',
    label: 'Universum: Kreis',
    caption: 'Alle Nodes gleichmäßig auf einem Kreis, gleiche Abstände, keine Ebenen.',
    universeOnly: true
  },
  {
    value: 'universe-grid',
    label: 'Universum: Raster',
    caption: 'Gleichmäßiges Raster ohne Hierarchie; gut für viele lose Vault-Nodes.',
    universeOnly: true
  },
  {
    value: 'universe-radial',
    label: 'Universum: Path of Exile',
    caption: 'Haupt-Node in der Mitte; Äste wachsen 360° nach außen, Abzweigungen immer weiter vom Zentrum weg.',
    universeOnly: true
  }
]

export const DEFAULT_LAYOUT_STRATEGY = 'tree'

const LAYOUT_STRATEGY_VALUES = LAYOUT_STRATEGIES.map(
  strategy => strategy.value
)

export function normalizeLayoutStrategy(
  value,
  fallback = DEFAULT_LAYOUT_STRATEGY
) {
  return LAYOUT_STRATEGY_VALUES.includes(value) ? value : fallback
}

export function layoutStrategyLabel(value) {
  return LAYOUT_STRATEGIES.find(
    strategy => strategy.value === value
  )?.label ?? ''
}

export function layoutStrategyCaption(value) {
  return LAYOUT_STRATEGIES.find(
    strategy => strategy.value === value
  )?.caption ?? ''
}

export function layoutStrategyNeedsFocus(value) {
  return LAYOUT_STRATEGIES.find(
    strategy => strategy.value === value
  )?.needsFocus === true
}
