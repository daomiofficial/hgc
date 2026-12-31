/**
 * Nutrition-Rewards (N1: Kalorien-XP).
 *
 * Ein Eintrag (Food oder Rezept) speichert optional `kcal` und `xp` als
 * Snapshot. Neue Einträge buchen 1 XP pro 10 kcal (ohne Cap); alte Einträge
 * ohne Snapshot fallen in der Statistik auf die bisherige Portions-/Rezept-
 * Formel zurück. Kein neuer Storage-Key – die Felder liegen am Tagebuch-
 * Eintrag in `hgc-nutrition`.
 */

export const NUTRITION_XP_KCAL_STEP = 10

/**
 * @param {number} calories
 * @returns {number} ganzzahlige XP (0 bei ungültigen/≤0 Werten)
 */
export function caloriesToXp(calories) {
  const kcal = Number(calories)

  if (!Number.isFinite(kcal) || kcal <= 0) {
    return 0
  }

  return Math.max(0, Math.round(kcal / NUTRITION_XP_KCAL_STEP))
}

/**
 * Kalorien je 100 g aus einem Katalog-/Custom-Food (`n.ENERCC`).
 */
function foodCaloriesPer100g(food) {
  const value = food?.n?.ENERCC

  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0
  }

  return value
}

function recipeEntryScale(entry) {
  const total = Number(entry?.recipeGrams)
  const grams = Number(entry?.grams)

  if (!Number.isFinite(total) || total <= 0 ||
    !Number.isFinite(grams) || grams <= 0) {
    return 0
  }

  return grams / total
}

/**
 * Kalorien eines Tagebuch-Eintrags über einen Food-Resolver (BLS-Cache oder
 * Custom-Foods). `resolved: false` bedeutet, dass mindestens eine Komponente
 * nicht aufgelöst werden konnte (dann keinen Snapshot schreiben).
 *
 * @param {Object} entry
 * @param {(foodId: string) => Object|null} resolveFood
 * @returns {{calories: number, resolved: boolean}}
 */
export function resolveEntryCalories(entry, resolveFood) {
  if (!entry || typeof entry !== 'object') {
    return {calories: 0, resolved: false}
  }

  if (entry.type === 'recipe') {
    const scale = recipeEntryScale(entry)
    const ingredients = Array.isArray(entry.ingredients)
      ? entry.ingredients
      : []

    if (scale <= 0 || ingredients.length === 0) {
      return {calories: 0, resolved: scale > 0}
    }

    let calories = 0

    for (const ingredient of ingredients) {
      const food = resolveFood?.(ingredient?.foodId)

      if (!food) {
        return {calories: 0, resolved: false}
      }

      const grams = Number(ingredient?.grams)

      if (Number.isFinite(grams) && grams > 0) {
        calories += foodCaloriesPer100g(food) * grams / 100
      }
    }

    return {
      calories: Math.round(calories * scale),
      resolved: true
    }
  }

  const food = resolveFood?.(entry.foodId)

  if (!food) {
    return {calories: 0, resolved: false}
  }

  const grams = Number(entry.grams)

  if (!Number.isFinite(grams) || grams <= 0) {
    return {calories: 0, resolved: true}
  }

  return {
    calories: Math.round(foodCaloriesPer100g(food) * grams / 100),
    resolved: true
  }
}

/**
 * Setzt `kcal`/`xp`-Snapshots am Eintrag. Ohne auflösbare Kalorien werden
 * vorhandene Snapshots entfernt (Fallback-Regel greift).
 *
 * @returns {{kcal: number, xp: number}|null}
 */
export function applyEntryNutritionRewards(entry, resolveFood) {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  const {calories, resolved} = resolveEntryCalories(entry, resolveFood)

  if (!resolved) {
    delete entry.kcal
    delete entry.xp
    return null
  }

  entry.kcal = calories
  entry.xp = caloriesToXp(calories)

  return {kcal: entry.kcal, xp: entry.xp}
}

/**
 * Gespeicherter XP-Snapshot eines Eintrags oder `null` für Altbestand ohne
 * Snapshot (dann gilt die bisherige Portions-/Rezept-Formel).
 */
export function entrySnapshotXp(entry) {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  if (typeof entry.xp !== 'number' || !Number.isFinite(entry.xp)) {
    return null
  }

  return Math.max(0, Math.floor(entry.xp))
}

/**
 * Bisherige Portionsstaffel (Altbestand ohne Snapshot):
 * Lebensmittel ≤150 g = 1, danach je 100 g +1, Cap 6; Getränke (Gruppe N)
 * je 100 ml +1, Cap 20.
 */
export function foodPortionReps(entry) {
  const grams = Math.max(0, Number(entry?.grams) || 0)

  if (entry?.group === 'N') {
    return Math.min(20, Math.max(1, Math.ceil(grams / 100)))
  }

  if (grams <= 150) {
    return 1
  }

  return Math.min(6, 1 + Math.ceil((grams - 150) / 100))
}
