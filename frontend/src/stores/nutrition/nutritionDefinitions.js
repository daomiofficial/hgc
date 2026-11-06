/**
 * -------------------------------------------------------------------------
 * Nutrition Display Definitions
 *
 * Beschreibung:
 * Darstellung der vier angezeigten Nährwerte (Kalorien + Makros) an EINER
 * Stelle. Tracker (NutritionPage) und Statistik (StatisticsPage / Chart)
 * beziehen Reihenfolge, Beschriftung, Symbol und Farbe von hier.
 *
 * Damit können die Farben der Diagrammlinien nicht mehr von den Farben im
 * Tracker abweichen – die frühere Doppelpflege war genau die Fehlerquelle.
 *
 * `color` ist bewusst ein CSS-Wert und darf eine Variable sein
 * (z. B. var(--q-primary) für Kalorien). Im SVG wird er als `stroke`
 * verwendet, im Tracker als Text-/Icon-Farbe.
 * -------------------------------------------------------------------------
 */

// Reihenfolge = Anzeigereihenfolge in Tracker und Diagramm.
export const NUTRIENT_SERIES = Object.freeze([
  {
    key: 'calories',
    label: 'Kalorien',
    suffix: 'kcal',
    icon: 'mdi-fire',
    color: 'var(--q-primary)'
  },
  {
    key: 'carbs',
    label: 'Kohlenhydrate',
    suffix: 'g',
    icon: 'mdi-grain',
    color: '#f2a33c'
  },
  {
    key: 'protein',
    label: 'Protein',
    suffix: 'g',
    icon: 'mdi-food-steak',
    color: '#4f8ef7'
  },
  {
    key: 'fat',
    label: 'Fett',
    suffix: 'g',
    icon: 'mdi-water-outline',
    color: '#a56ce3'
  }
])

// Nur die Makros (ohne Kalorien) – für Ring/Anzeige ohne Kalorienreihe.
export const MACRO_SERIES = Object.freeze(
  NUTRIENT_SERIES.filter(series => series.key !== 'calories')
)

// Farben der Zustands-Badges für Lebensmittel. Die Gruppen selbst kommen
// aus nutritionSearch; hier liegt nur die UI-Zuordnung (Tracker + Picker).
export const STATE_BUCKET_COLORS = Object.freeze({
  roh: 'green-7',
  gegart: 'blue-7',
  gebraten: 'orange-8',
  haltbar: 'brown-6',
  sonstige: 'grey-7'
})

/**
 * Anzeige-Reihenfolge der Mikronährstoffe unter den Makro-Karten.
 *
 * Nur Code + kurzer Anzeigename stehen hier; Einheit und vollständiger
 * BLS-Name kommen aus den Katalog-Metadaten (`catalog.nutrients`).
 * Unterformen (z. B. einzelne Tocopherole oder Vitamin-D-Fraktionen)
 * werden bewusst nicht zusätzlich gelistet, damit die Liste schlank bleibt.
 */
export const MICRONUTRIENT_DEFINITIONS = Object.freeze([
  // Vitamine
  { code: 'VITAA', label: 'Vitamin A (RAE)' },
  { code: 'VITD', label: 'Vitamin D' },
  { code: 'VITE', label: 'Vitamin E' },
  { code: 'VITK', label: 'Vitamin K' },
  { code: 'THIA', label: 'Vitamin B1' },
  { code: 'RIBF', label: 'Vitamin B2' },
  { code: 'NIAEQ', label: 'Niacin (Äquivalent)' },
  { code: 'PANTAC', label: 'Pantothensäure' },
  { code: 'VITB6', label: 'Vitamin B6' },
  { code: 'BIOT', label: 'Biotin' },
  { code: 'FOL', label: 'Folat (Äquivalent)' },
  { code: 'VITB12', label: 'Vitamin B12' },
  { code: 'VITC', label: 'Vitamin C' },

  // Mengen- und Spurenelemente
  { code: 'NA', label: 'Natrium' },
  { code: 'K', label: 'Kalium' },
  { code: 'CA', label: 'Calcium' },
  { code: 'MG', label: 'Magnesium' },
  { code: 'P', label: 'Phosphor' },
  { code: 'FE', label: 'Eisen' },
  { code: 'ZN', label: 'Zink' },
  { code: 'ID', label: 'Iodid' },
  { code: 'CU', label: 'Kupfer' },
  { code: 'MN', label: 'Mangan' },
  { code: 'FD', label: 'Fluorid' },
  { code: 'CR', label: 'Chrom' },
  { code: 'MO', label: 'Molybdän' },
  { code: 'CLD', label: 'Chlorid' }
])
