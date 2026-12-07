/**
 * -------------------------------------------------------------------------
 * Charakterpunkte
 *
 * Beschreibung:
 * Standard-Eigenschaften für das Anzeigefeld "Charakterpunkte". Die
 * Werte werden live aus den Skilltrees abgeleitet (1 Punkt pro
 * Mastery-Stufe, nur aktive/gemeisterte Skills im Stufen-Modus).
 *
 * Ein Anzeigefeld speichert die IDs in `field.points`, in der Reihenfolge
 * der Auswahl. Es gibt keine feste Slot-Grenze: die Zahl der möglichen
 * Felder wächst mit `CHARACTER_POINT_STATS` mit.
 * -------------------------------------------------------------------------
 */

import {getGlobalLanguage} from '@/utils/browserUtils'

// Untergrenze der Balkenskala; höhere Summen skalieren relativ weiter.
export const CHARACTER_POINT_BAR_MAX = 20

export const CHARACTER_POINT_STATS = [
  {
    id: 'strength',
    label: 'Stärke',
    short: 'STR',
    icon: 'mdi-arm-flex',
    color: 'deep-orange'
  },
  {
    id: 'dexterity',
    label: 'Geschicklichkeit',
    short: 'DEX',
    icon: 'mdi-run-fast',
    color: 'teal'
  },
  {
    id: 'intelligence',
    label: 'Intelligenz',
    short: 'INT',
    icon: 'mdi-brain',
    color: 'indigo'
  },
  {
    id: 'wisdom',
    label: 'Weisheit',
    short: 'WIS',
    icon: 'mdi-owl',
    color: 'amber'
  },
  {
    // ENGL. Titel: Endurance. Kürzel deutsch AUS, englisch END.
    id: 'endurance',
    label: 'Ausdauer',
    short: 'END',
    shortDe: 'AUS',
    icon: 'mdi-lightning-bolt',
    color: 'lime'
  },
  {
    // ID bleibt `constitution` (steht so in `pointStat`/`skillTreePointStats`);
    // nur der angezeigte Name ist Vitalität.
    id: 'constitution',
    label: 'Vitalität',
    short: 'VIT',
    icon: 'mdi-heart-pulse',
    color: 'red'
  },
  {
    id: 'charisma',
    label: 'Charisma',
    short: 'CHA',
    icon: 'mdi-account-voice',
    color: 'pink'
  }
]

export const CHARACTER_POINT_STAT_IDS = CHARACTER_POINT_STATS.map(
  stat => stat.id
)

/**
 * Paletten-Designs für die Charakterpunkt-Farben.
 * `colors` = Quasar-Farbnamen (für Icon/Balken), `dots` = Hexvorschau.
 * `default` erbt die Farben aus `CHARACTER_POINT_STATS`.
 */
export const CHARACTER_POINT_PALETTES = [
  {
    id: 'default',
    label: 'Default',
    colors: null,
    dots: ['#ff7043', '#009688', '#3f51b5', '#ffc107', '#cddc39', '#f44336', '#e91e63']
  },
  {
    id: 'soft',
    label: 'Sanft',
    colors: {
      strength: 'blue-grey-4',
      dexterity: 'teal-4',
      intelligence: 'indigo-4',
      wisdom: 'amber-4',
      endurance: 'lime-4',
      constitution: 'red-4',
      charisma: 'pink-4'
    },
    dots: ['#90a4ae', '#4dd0e1', '#7986cb', '#ffd54f', '#dce775', '#e57373', '#f06292']
  },
  {
    id: 'vivid',
    label: 'Kräftig',
    colors: {
      strength: 'red',
      dexterity: 'light-green',
      intelligence: 'blue',
      wisdom: 'yellow',
      endurance: 'green',
      constitution: 'deep-orange',
      charisma: 'purple'
    },
    dots: ['#f44336', '#8bc34a', '#2196f3', '#ffeb3b', '#4caf50', '#ff5722', '#9c27b0']
  }
]

/**
 * @param {string} id Paletten-ID
 * @returns {Object} Palette (Fallback: Default)
 */
export function resolveCharacterPointPalette(id) {
  return CHARACTER_POINT_PALETTES.find(palette => palette.id === id) ??
    CHARACTER_POINT_PALETTES[0]
}

/**
 * Farbe eines Charakterwerts in der gewählten Palette.
 *
 * @param {Object|string} stat Eigenschaft oder ID
 * @param {string} [paletteId]
 * @returns {string} Quasar-Farbname
 */
export function characterPointColor(stat, paletteId = 'default') {
  const id = typeof stat === 'string' ? stat : stat?.id
  const palette = resolveCharacterPointPalette(paletteId)
  const fallback = typeof stat === 'object' ? stat?.color : null

  return palette.colors?.[id] ??
    fallback ??
    resolveCharacterPointStat(id)?.color ??
    'primary'
}

// Keine feste Grenze: die Zahl der Anzeigefelder wächst mit den Werten mit.
export const MAX_CHARACTER_POINT_SLOTS = CHARACTER_POINT_STAT_IDS.length

/**
 * Sprachabhängiges Kürzel (DE/EN) für die Anzeige.
 *
 * @param {Object} stat Eigenschaft
 * @param {string} [language] 'de' oder 'en'
 * @returns {string} Kürzel
 */
export function characterPointShort(stat, language = getGlobalLanguage()) {
  if (!stat) {
    return ''
  }

  return language === 'de'
    ? stat.shortDe ?? stat.short ?? ''
    : stat.short ?? ''
}

// Gespeicherter Sonderwert: Skill gibt bewusst keine Charakterpunkte.
export const CHARACTER_POINT_NONE = 'none'

/**
 * Normalisiert einen gespeicherten Charakterwert.
 * `null` = Tree-Standard erben, `none` = bewusst kein Wert.
 *
 * @param {*} value Rohwert
 * @returns {string|null} gültige ID, 'none' oder null
 */
export function normalizeCharacterPointStat(value) {
  return value === CHARACTER_POINT_NONE ||
    CHARACTER_POINT_STAT_IDS.includes(value)
    ? value
    : null
}

/**
 * Liefert die Definition zu einer Eigenschaft.
 *
 * @param {string} id Eigenschafts-ID
 * @returns {Object|null} Definition oder null
 */
export function resolveCharacterPointStat(id) {
  return CHARACTER_POINT_STATS.find(stat => stat.id === id) ?? null
}

/**
 * Validiert und begrenzt die gespeicherte Auswahl (Reihenfolge bleibt).
 *
 * @param {Array} values Rohwerte aus dem Store
 * @returns {string[]} gültige, eindeutige IDs
 */
export function normalizeCharacterPointStats(values) {
  if (!Array.isArray(values)) {
    return []
  }

  const seen = new Set()
  const result = []

  for (const value of values) {
    if (
      !CHARACTER_POINT_STAT_IDS.includes(value) ||
      seen.has(value)
    ) {
      continue
    }

    seen.add(value)
    result.push(value)

    if (result.length >= MAX_CHARACTER_POINT_SLOTS) {
      break
    }
  }

  return result
}
