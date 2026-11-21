/**
 * -------------------------------------------------------------------------
 * Nutrition Recipe Sizes
 *
 * Beschreibung:
 * Schnellwahl-Mengen für Rezept-Portionen im Kalorien-Tracker.
 * Vier feste Stufen (S/M/L/XL), nur die Grammzahl ist einstellbar.
 * Der Standard (200/300/400/500 g) gilt, solange der Nutzer nichts
 * anderes gespeichert hat.
 *
 * Gespeichert wird die Liste gerätespezifisch in `hgc-config`
 * (`nutritionRecipeSizes`), nicht im Tagebuch: es ist eine UI-Präferenz
 * und keine Mahlzeit.
 * -------------------------------------------------------------------------
 */

export const RECIPE_SIZE_IDS = Object.freeze(['s', 'm', 'l', 'xl'])

const DEFAULTS = Object.freeze({
  s: {label: 'S', grams: 200},
  m: {label: 'M', grams: 300},
  l: {label: 'L', grams: 400},
  xl: {label: 'XL', grams: 500}
})

/**
 * Baut die vier Stufen in fester Reihenfolge. Ungültige oder fehlende
 * Werte fallen auf den Standard zurück; doppelte IDs werden ignoriert.
 *
 * @param {unknown} [source] gespeicherte Liste (z. B. aus hgc-config)
 * @returns {Array<{id: string, label: string, grams: number}>}
 */
export function createRecipeSizes(source) {
  const savedById = new Map()

  if (Array.isArray(source)) {
    for (const entry of source) {
      const id = entry?.id

      if (RECIPE_SIZE_IDS.includes(id) && !savedById.has(id)) {
        savedById.set(id, entry)
      }
    }
  }

  return RECIPE_SIZE_IDS.map(id => {
    const defaults = DEFAULTS[id]
    const grams = Number(savedById.get(id)?.grams)

    return {
      id,
      label: defaults.label,
      grams: Number.isFinite(grams) && grams > 0
        ? Math.min(9999, Math.round(grams))
        : defaults.grams
    }
  })
}
