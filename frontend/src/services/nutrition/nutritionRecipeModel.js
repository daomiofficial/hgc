/**
 * -------------------------------------------------------------------------
 * Nutrition Recipe Model
 *
 * Reine Datenlogik für selbst angelegte Rezepte. Bewusst ohne Vue, Store
 * oder Suchindex – so kann dieselbe Normalisierung auch in der Migration
 * verwendet werden.
 *
 * Ein Rezept ist eine benannte Liste von BLS-Lebensmitteln:
 *   { id, title, ingredients: [{ foodId, grams }], createdAt, updatedAt, updatedBy }
 *
 * Ein Tagebuch-Eintrag eines Rezepts ist ein SNAPSHOT:
 *   { type: 'recipe', recipeId, title, ingredients, recipeGrams, grams, ... }
 *
 * `ingredients` im Snapshot bleiben die Originalmengen des Rezepts.
 * `grams` ist die gewählte Gesamtmenge; die Zutaten werden über
 * `grams / recipeGrams` skaliert. Dadurch bleibt ein bereits eingetragener
 * Tag stabil, wenn das Rezept später bearbeitet oder gelöscht wird.
 * -------------------------------------------------------------------------
 */

export const RECIPE_SEARCH_PREFIX = 'recipe:'

export function normalizeRecipeTitle (title) {
  return String(title ?? '').replace(/\s+/g, ' ').trim()
}

export function normalizeRecipeIngredients (ingredients) {
  if (!Array.isArray(ingredients)) {
    return []
  }

  return ingredients
    .map(ingredient => ({
      foodId: typeof ingredient?.foodId === 'string' ? ingredient.foodId : '',
      grams: Math.max(0, Number(ingredient?.grams) || 0)
    }))
    .filter(ingredient => ingredient.foodId.length > 0 && ingredient.grams > 0)
}

/**
 * Normalisiert die Zutaten eines bereits angelegten Tagebuch-Eintrags.
 *
 * Anders als `normalizeRecipeIngredients` wird auf eine Nachkommastelle
 * gerundet: beim Bearbeiten eines Eintrags werden die angezeigten
 * (skalierten) Mengen übernommen, und die können krumm sein.
 *
 * @param {unknown} ingredients
 * @returns {Array<{foodId: string, grams: number}>}
 */
export function normalizeRecipeEntryIngredients (ingredients) {
  if (!Array.isArray(ingredients)) {
    return []
  }

  return ingredients
    .map(ingredient => ({
      foodId: typeof ingredient?.foodId === 'string' ? ingredient.foodId : '',
      grams: Math.round(Math.max(0, Number(ingredient?.grams) || 0) * 10) / 10
    }))
    .filter(ingredient => ingredient.foodId.length > 0 && ingredient.grams > 0)
}

export function recipeTotalGrams (recipe) {
  return (recipe?.ingredients ?? []).reduce(
    (sum, ingredient) => sum + Math.max(0, Number(ingredient?.grams) || 0),
    0
  )
}

/**
 * Skalierungsfaktor eines Tagebuch-Eintrags gegenüber den Originalmengen.
 * 1 = ganze Rezeptmenge, 0.5 = halbe Rezeptmenge.
 */
export function recipeEntryScale (entry) {
  const recipeGrams = Math.max(0, Number(entry?.recipeGrams) || 0)

  if (recipeGrams <= 0) {
    return 0
  }

  return Math.max(0, Number(entry?.grams) || 0) / recipeGrams
}

/**
 * Zutaten eines Rezept-Eintrags mit auf die gewählte Menge skalierten Gramm.
 */
export function recipeEntryIngredients (entry) {
  const scale = recipeEntryScale(entry)

  return (entry?.ingredients ?? []).map((ingredient, index) => ({
    ...ingredient,
    index,
    grams: Math.max(0, Number(ingredient?.grams) || 0) * scale
  }))
}

export function isRecipeId (id) {
  return typeof id === 'string' && id.startsWith(RECIPE_SEARCH_PREFIX)
}

export function recipeIdFromSearchId (id) {
  return isRecipeId(id) ? id.slice(RECIPE_SEARCH_PREFIX.length) : null
}

export function recipeSearchId (recipeId) {
  return `${RECIPE_SEARCH_PREFIX}${recipeId}`
}
