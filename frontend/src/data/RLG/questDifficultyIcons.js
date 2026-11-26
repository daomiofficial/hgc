/**
 * Icons für die fünf Quest-Schwierigkeitsstufen.
 *
 * Die kuratierten Design-Test-Reihen haben sieben Stufen; die Quest-Daten
 * kennen fünf. Deshalb: Kreis/Feuer → drei Schilde → Krone/Schädel für
 * „sehr schwer“. Die Schwert-Icons bleiben für eine spätere 7-Stufen-Variante.
 */

export const DIFFICULTY_ICON_SETS = {
  default: {
    trivial: 'mdi-circle-outline',
    easy: 'mdi-shield-outline',
    normal: 'mdi-shield-half-full',
    hard: 'mdi-shield',
    veryHard: 'mdi-crown'
  },
  fire: {
    trivial: 'mdi-fire',
    easy: 'mdi-shield-outline',
    normal: 'mdi-shield-half-full',
    hard: 'mdi-shield',
    veryHard: 'mdi-crown'
  },
  fireSkull: {
    trivial: 'mdi-fire',
    easy: 'mdi-shield-outline',
    normal: 'mdi-shield-half-full',
    hard: 'mdi-shield',
    veryHard: 'mdi-skull-scan-outline'
  },
  defaultSkull: {
    trivial: 'mdi-circle-outline',
    easy: 'mdi-shield-outline',
    normal: 'mdi-shield-half-full',
    hard: 'mdi-shield',
    veryHard: 'mdi-skull-scan-outline'
  }
}

export const DIFFICULTY_ICON_SET_VALUES = [
  'default',
  'fire',
  'fireSkull',
  'defaultSkull',
  'off'
]

/**
 * Icon einer Stufe innerhalb eines Sets. Unbekannte Sets/Stufen (inkl.
 * „Keine“ und „Unklar“) liefern einen leeren String.
 *
 * @param {string} setId Einstellungswert (`default` … `off`)
 * @param {string} level Quest-Schwierigkeit
 * @returns {string} MDI-Iconname oder ''
 */
export function difficultyIcon(setId, level) {
  return DIFFICULTY_ICON_SETS[setId]?.[level] || ''
}
