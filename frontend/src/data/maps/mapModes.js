/**
 * Anzeigemodi des Maps-Tools (OpenStreetMap + Alternativen).
 * Reihenfolge = Cycle-Reihenfolge des Toolbar-Buttons.
 */

export const MAP_MODES = Object.freeze([
  {
    id: 'standard',
    icon: 'mdi-map-outline',
    labelKey: 'mapsPage.modes.standard'
  },
  {
    id: 'terrain',
    icon: 'mdi-terrain',
    labelKey: 'mapsPage.modes.terrain'
  },
  {
    id: 'dark',
    icon: 'mdi-weather-night',
    labelKey: 'mapsPage.modes.dark'
  }
])

export const MAP_MODE_IDS = Object.freeze(MAP_MODES.map(mode => mode.id))

export function normalizeMapMode(value) {
  return MAP_MODE_IDS.includes(value) ? value : 'standard'
}

export function nextMapMode(value) {
  const current = normalizeMapMode(value)
  const index = MAP_MODE_IDS.indexOf(current)

  return MAP_MODE_IDS[(index + 1) % MAP_MODE_IDS.length]
}
