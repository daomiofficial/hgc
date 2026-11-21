/**
 * -------------------------------------------------------------------------
 * Nutrition Diary Migration
 *
 * Beschreibung:
 * Hebt gespeicherte Ernährungstagebuch-Daten auf das aktuelle Schema an.
 *
 * WER NUTZT DAS?
 * - migration/versions/v1-to-v2.js (die globale Daten-Migration, läuft
 *   einmalig beim Laden über den storageService)
 * - storeNutrition.js (beim Laden, falls Daten doch direkt ankommen)
 *
 * Warum eine eigene Datei? Die Eintrags-Umformung ist Store-Wissen und
 * gehört nicht in die Migration selbst. Beide Nutzer greifen so auf
 * DIESELBE Umformung zu, statt sie doppelt zu pflegen.
 *
 * Schemata:
 * - 1 (Demo): { current: {...}, target: {...} } – noch kein Tagebuch.
 * - 2: days = { 'YYYY-MM-DD': [ { id: '<foodId>', grams } ] }
 * - 3: days = { 'YYYY-MM-DD': [ { id: '<uuid>', foodId, grams,
 *                                weighedGrams?, edibleShare?,
 *                                updatedAt?, updatedBy? } ] },
 *      pins = { '<foodId>': Zeitstempel },
 *      recipes = { '<recipeId>': { id, title, ingredients, ... } }
 * - 4: wie 3, zusätzlich
 *      customFoods = { 'custom:<uuid>': { id, nameDe, nameEn, n, ... } },
 *      recent = { '<Such-ID>': Zeitstempel } (zuletzt eingetragen),
 *      recipeSizes = [ { id: 's'|'m'|'l'|'xl', label, grams } ]
 *
 * Schema 3 trennt die Eintrags-Identität (`id`, UUID) von der
 * Lebensmittel-Referenz (`foodId`). Nötig für den Sync: der Dreier-Merge
 * identifiziert Array-Einträge über `id`. Im Schema 2 war `id` die
 * Lebensmittel-Kennung – zwei Einträge desselben Lebensmittels am selben
 * Tag hätten dieselbe `id` getragen und wären nicht unterscheidbar.
 *
 * `pins`, `recipes`, `customFoods`, `recent` und `recipeSizes` kamen ohne
 * eigenen Bruch dazu (optional). Die Migration reicht alle Maps/Listen in
 * JEDEM Zweig weiter – würden sie das nicht tun, gingen sie beim Anheben
 * still verloren.
 * -------------------------------------------------------------------------
 */

import {
  normalizeRecipeIngredients,
  normalizeRecipeTitle
} from '../../services/nutrition/nutritionRecipeModel.js'
import {normalizeCustomFoods} from '../../services/nutrition/nutritionCustomFoods.js'
import {createRecipeSizes} from '../../data/nutrition/recipeSizes.js'

// Aktuelle Version des gespeicherten Tagebuch-Schemas.
export const NUTRITION_SCHEMA_VERSION = 4

/**
 * Bringt einen rohen, geparsten Tagebuchstand auf das aktuelle Schema.
 *
 * Reine Funktion: verändert die Eingabe nicht. Fehlende/ungültige Teile
 * werden tolerant behandelt – der Aufrufer bekommt immer eine nutzbare
 * Struktur zurück.
 *
 * Wichtig: Es werden KEINE Sync-Stempel (updatedAt/updatedBy) gesetzt.
 * Das Schema-Anheben ist keine Nutzeränderung.
 *
 * @param {*} saved Rohdaten aus dem storageService
 * @param {(entry: Object, dateKey: string, index: number) => string}
 *   [idFactory] Erzeugt die neue Eintrags-ID. Standard: zufällige UUID.
 *   Für einen deterministischen Lauf (z.B. wenn Daten UND Merge-Basis
 *   migriert werden und übereinstimmende Einträge dieselbe ID bekommen
 *   müssen) eine inhaltsabhängige Fabrik übergeben.
 * @returns {{schema: number, target: Object, days: Object, pins: Object,
 *   recipes: Object, customFoods: Object, recent: Object,
 *   recipeSizes: Array<Object>, changed: boolean}}
 *   `changed` = true, wenn eine Migration nötig war.
 */
export function migrateDiary(saved, idFactory = createId) {
  // Kein Stand oder kein Objekt: leeres Tagebuch.
  if (saved === null || typeof saved !== 'object' || Array.isArray(saved)) {
    return {
      schema: NUTRITION_SCHEMA_VERSION,
      target: {},
      days: {},
      pins: {},
      recipes: {},
      customFoods: {},
      recent: {},
      recipeSizes: createRecipeSizes(),
      changed: saved !== null && saved !== undefined
    }
  }

  const target = saved.target ?? {}
  const pins = normalizePins(saved.pins)
  const recipes = normalizeRecipes(saved.recipes)
  const customFoods = normalizeCustomFoods(saved.customFoods)
  const recent = normalizePins(saved.recent)
  const recipeSizes = createRecipeSizes(saved.recipeSizes)
  const schema = Number.isInteger(saved.schema) ? saved.schema : 1

  // Schema 3 bleibt inhaltlich unverändert; Schema 4 ergänzt nur die
  // customFoods-Map. Beide Wege müssen Tages-Einträge und Rezepte
  // unangetastet weiterreichen.
  if (schema === 3 || schema === NUTRITION_SCHEMA_VERSION) {
    return {
      schema: NUTRITION_SCHEMA_VERSION,
      target,
      days: saved.days ?? {},
      pins,
      recipes,
      customFoods,
      recent,
      recipeSizes,
      changed: schema !== NUTRITION_SCHEMA_VERSION
    }
  }

  // Schema 1 (Demo) hatte noch keine Tage.
  if (schema !== 2) {
    return {
      schema: NUTRITION_SCHEMA_VERSION,
      target,
      days: {},
      pins,
      recipes,
      customFoods,
      recent,
      recipeSizes,
      changed: true
    }
  }

  // Schema 2 → 3: alte `id` (war die Lebensmittel-Kennung) nach `foodId`
  // umziehen und jedem Eintrag eine eigene ID geben.
  const days = {}

  for (const [dateKey, entries] of Object.entries(saved.days ?? {})) {
    days[dateKey] = (entries ?? []).map((entry, index) => {
      const foodId = entry?.foodId ?? entry?.id

      // Einträge ohne erkennbare Lebensmittel-Referenz sind wertlos.
      if (foodId === undefined || foodId === null) {
        return null
      }

      const migrated = {
        id: idFactory(entry, dateKey, index),
        foodId,
        grams: Number(entry?.grams) || 0
      }

      // Optionale Felder erhalten, falls ein Zwischenstand sie schon hat.
      copyOptionalNumber(migrated, entry, 'weighedGrams')
      copyOptionalNumber(migrated, entry, 'edibleShare')
      copyOptionalNumber(migrated, entry, 'updatedAt')
      copyOptionalString(migrated, entry, 'updatedBy')

      return migrated
    }).filter(entry => entry !== null)
  }

  return {
    schema: NUTRITION_SCHEMA_VERSION,
    target,
    days,
    pins,
    recipes,
    customFoods,
    recent,
    recipeSizes,
    changed: true
  }
}

/**
 * Übernimmt eine optionale positive Zahl, wenn sie gültig ist.
 *
 * @param {Object} target
 * @param {Object} source
 * @param {string} key
 */
function copyOptionalNumber(target, source, key) {
  const value = Number(source?.[key])

  if (Number.isFinite(value) && value > 0) {
    target[key] = value
  }
}

/**
 * Übernimmt eine optionale nicht-leere Zeichenkette.
 *
 * @param {Object} target
 * @param {Object} source
 * @param {string} key
 */
function copyOptionalString(target, source, key) {
  const value = source?.[key]

  if (typeof value === 'string' && value.length > 0) {
    target[key] = value
  }
}

/**
 * Macht aus einem beliebigen Wert eine saubere Zeitstempel-Map.
 * Nur ID -> positiver Zeitstempel; alles andere wird verworfen.
 * Wird für `pins` und `recent` genutzt.
 *
 * @param {unknown} source
 * @returns {Object<string, number>}
 */
function normalizePins(source) {
  if (
    source === null ||
    typeof source !== 'object' ||
    Array.isArray(source)
  ) {
    return {}
  }

  const pins = {}

  for (const [foodId, value] of Object.entries(source)) {
    const timestamp = Number(value)

    if (foodId.length > 0 && Number.isFinite(timestamp) && timestamp > 0) {
      pins[foodId] = timestamp
    }
  }

  return pins
}

/**
 * Macht aus einem beliebigen Wert eine saubere Rezept-Map.
 * Nur Rezepte mit ID und Titel bleiben erhalten; Zutaten werden auf
 * gültige foodId + positive Grammzahl normalisiert.
 *
 * @param {unknown} source
 * @returns {Object<string, object>}
 */
function normalizeRecipes(source) {
  if (
    source === null ||
    typeof source !== 'object' ||
    Array.isArray(source)
  ) {
    return {}
  }

  const recipes = {}

  for (const [key, recipe] of Object.entries(source)) {
    if (recipe === null || typeof recipe !== 'object' || Array.isArray(recipe)) {
      continue
    }

    const id = typeof recipe.id === 'string' && recipe.id.length > 0
      ? recipe.id
      : key

    if (typeof id !== 'string' || id.length === 0) {
      continue
    }

    const title = normalizeRecipeTitle(recipe.title)

    recipes[id] = {
      ...recipe,
      id,
      title: title || 'Unbenanntes Rezept',
      ingredients: normalizeRecipeIngredients(recipe.ingredients)
    }
  }

  return recipes
}

/**
 * Deterministische ID-Fabrik für einen Migrationslauf.
 *
 * Zwei Stände, die denselben Eintrag beschreiben, liefern dieselbe ID –
 * die ID hängt nur von Datum, Position, Lebensmittel und Grammzahl ab.
 * Das ist nötig, wenn im selben Lauf sowohl `data` als auch die
 * Merge-Basis (`sync.lastSyncedData`) angehoben werden: nur dann bleiben
 * sie inhaltlich vergleichbar.
 *
 * Bewusst KEINE zufällige UUID: die wäre bei jedem Aufruf anders und
 * würde jeden Vergleich unbrauchbar machen.
 *
 * @returns {(entry: Object, dateKey: string, index: number) => string}
 */
export function createDeterministicIdFactory() {
  return (entry, dateKey, index) => {
    const key = `${dateKey}|${index}|${entry?.foodId ?? entry?.id}|${Number(entry?.grams) || 0}`

    return `mig-${hashString(key)}`
  }
}

/**
 * Kleine, stabile Zeichenketten-Hashfunktion (FNV-1a, 32 Bit).
 * Reicht als Identitätsstempel für die Migration – es geht um
 * Unterscheidbarkeit, nicht um Kryptografie.
 *
 * @param {string} value
 * @returns {string} Hex-Hash
 */
function hashString(value) {
  let hash = 0x811c9dc5

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }

  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * Zufällige UUID für einen NEUEN Tagebuch-Eintrag (Nutzer legt an).
 * Fällt auf eine zeitbasierte Ersatz-Kennung zurück, falls
 * crypto.randomUUID fehlt (ältere Browser, unsichere Kontexte).
 *
 * @returns {string}
 */
export function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
