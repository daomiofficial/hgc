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
