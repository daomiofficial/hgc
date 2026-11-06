/**
 * Suche und Anzeige-Metadaten für eigene Rezepte.
 *
 * Rezepte sind lokale Nutzerdaten und werden getrennt vom BLS-Katalog
 * gesucht. Die Normalisierung liegt in nutritionRecipeModel, damit die
 * Migration keine Suchabhängigkeiten zieht.
 */

import {normalizeText} from './nutritionSearch.js'
import {
  recipeSearchId,
  recipeTotalGrams
} from './nutritionRecipeModel.js'

/**
 * Sucht Rezepte nach Titel. Alle Suchbegriffe müssen im Titel vorkommen.
 * Sortierung: exakter Treffer, Präfix, Wortpräfix, sonst enthält.
 * Bei leerer Suche werden alle Rezepte alphabetisch geliefert.
 *
 * @param {Array<object>} recipes
 * @param {string} query
 * @returns {Array<object>}
 */
export function searchRecipes (recipes, query) {
  const normalizedQuery = normalizeText(query)
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)

  return (recipes ?? [])
    .map(recipe => {
      const title = normalizeText(recipe?.title ?? '')
      const score = scoreRecipe(title, normalizedQuery, tokens)

      return {recipe, title, score}
    })
    .filter(item => item.score !== null)
    .sort((a, b) => (
      a.score - b.score ||
      a.title.localeCompare(b.title, 'de')
    ))
    .map(item => item.recipe)
}

/**
 * Form, die der gemeinsame Such-QSelect erwartet.
 */
export function toRecipeSearchResult (recipe) {
  return {
    ...recipe,
    type: 'recipe',
    id: recipeSearchId(recipe.id),
    recipeId: recipe.id,
    nameDe: recipe.title,
    nameEn: '',
    totalGrams: recipeTotalGrams(recipe),
    ingredientCount: (recipe.ingredients ?? []).length
  }
}

function scoreRecipe (title, query, tokens) {
  if (!query) {
    return 3
  }

  if (!tokens.every(token => title.includes(token))) {
    return null
  }

  if (title === query) {
    return 0
  }

  if (title.startsWith(query)) {
    return 1
  }

  if (title.split(/\s+/).some(word => word.startsWith(query))) {
    return 2
  }

  return 3
}
