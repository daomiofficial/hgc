/**
 * -------------------------------------------------------------------------
 * Nutrition Store
 *
 * Beschreibung:
 * Verwaltet das Ernährungstagebuch des Nutzers (Nutzerdaten).
 *
 * Zwei getrennte Ebenen:
 * - KATALOG (BLS 4.0): nur lesend, über nutritionCatalogService. Hier
 *   liegt KEINE Nutzerdata.
 * - TAGEBUCH (dieser Store): die Einträge des Nutzers, gespeichert über
 *   storageService (Storage-Key hgc-nutrition). Enthält Verweise auf
 *   BLS-Lebensmittel (id + Gramm) sowie eigene Lebensmittel
 *   (`customFoods`) mit ihren selbst erfassten Nährwerten. BLS-Werte
 *   werden nie kopiert; eigene Foods bleiben Nutzerdaten und werden
 *   automatisch mitgesichert/synchronisiert.
 *
 * Datenform (Storage-Key hgc-nutrition):
 *   {
 *     schema: 4,
 *     target: { calories, carbs, protein, fat },
 *     pins: { 'bls:C352000': 1730000000000 },
 *     recent: { 'bls:C352000': 1730000000000, 'recipe:<uuid>': 1730000000000 },
 *     recipeSizes: [ { id: 's', label: 'S', grams: 200 }, … ],
 *     recipes: { '<recipeId>': { id, title, ingredients: [{ foodId, grams }], ... } },
 *     customFoods: { 'custom:<uuid>': { id, nameDe, nameEn, n, ... } },
 *     days: {
 *       '2026-10-23': [
 *         { id: '<uuid>', type: 'food', foodId: 'bls:C131000', grams: 50,
 *           weighedGrams?: 260, edibleShare?: 60,
 *           updatedAt: 1730000000000, updatedBy: '<deviceId>' },
 *         { id: '<uuid>', type: 'recipe', recipeId: '<recipeId>',
 *           title: 'Bowl', ingredients: [{ foodId, grams }],
 *           recipeGrams: 450, grams: 225,
 *           updatedAt: 1730000000000, updatedBy: '<deviceId>' }
 *       ]
 *     }
 *   }
 *
 * `days` ist nach lokalem Datum (YYYY-MM-DD) geschlüsselt. `target` ist
 * handgepflegt (Tagesziele, bewusst KEINE Referenzwerte). `pins` ist eine
 * Objekt-Map (foodId -> Zeitstempel): Objekte werden vom Sync pro Schlüssel
 * gemergt, Arrays würden vom Merge über die Position gepaart. Pins liegen
 * bewusst hier und nicht im Katalog – sie sind Nutzerdaten und werden so
 * automatisch mitgesichert und synchronisiert.
 *
 * `recipes` ist ebenfalls eine Objekt-Map (recipeId -> Rezept), damit der
 * Sync pro Rezept mergen kann. Ein Rezept-Eintrag im Tag ist ein Snapshot:
 * `ingredients` + `recipeGrams` bleiben die Originalmenge, `grams` ist die
 * gewählte Gesamtmenge. Änderungen am Rezept verändern vergangene Tage
 * dadurch nicht; ein gelöschtes Rezept bleibt im Tagebuch lesbar.
 *
 * `recent` ist eine Objekt-Map (Such-ID -> Zeitstempel) der zuletzt
 * eingetragenen Lebensmittel/Rezepte. Such-IDs sind `bls:…`, `custom:…`
 * oder `recipe:…`; so kann die kombinierte Suche direkt nachschlagen.
 * Aufgezeichnet wird nur beim Hinzufügen zu einem Tag. Wie `pins` ist die
 * Map Nutzerdaten und läuft über Sync + Fullbackup (Merge pro Schlüssel).
 *
 * `recipeSizes` sind die S/M/L/XL-Schnellwahl-Mengen für Rezepte
 * (`[{id, label, grams}]`). Nutzerdaten und bewusst im Tagebuch statt in
 * `hgc-config`, damit sie über Sync + Fullbackup mitgehen.
 *
 * `grams` ist immer die ESSBARE Menge (die Zahl, mit der gerechnet wird).
 * `weighedGrams`/`edibleShare` sind optionale Herkunftsangaben, wenn mit
 * Knochen/Schale gewogen wurde. Sie ändern die Nährwertrechnung nicht.
 *
 * `id` ist der Identitätsschlüssel des EINTRAGS (UUID, unabhängig vom
 * Lebensmittel) – nötig für den Sync: der Dreier-Merge identifiziert
 * Array-Einträge über `id`. `foodId` verweist auf den Katalog.
 * `updatedAt`/`updatedBy` sind Sync-Metadaten: Sie entstehen nur bei
 * echten Nutzeränderungen (lazy, kein Schema-Sprung).
 *
 * Werte werden pro 100 g im Katalog geführt und hier mit der Grammzahl
 * verrechnet. Fehlende Nährwerte (Marker oder gar nicht erfasst) zählen
 * als 0 in die Summe, bleiben aber über isNumericNutrient erkennbar.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {getLocalDateKey} from '@/utils/dateUtils'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  isNumericNutrient,
  nutritionCatalogService
} from '@/services/nutrition/nutritionCatalogService'
import {
  searchFoods as searchNutritionFoods,
  searchPinnedFoods
} from '@/services/nutrition/nutritionSearch'
import {
  prepareNutritionSearch,
  searchCatalogFoods
} from '@/services/nutrition/nutritionSearchClient'
import {applyEntryNutritionRewards} from '@/services/nutrition/nutritionRewards'
import {
  normalizeRecipeEntryIngredients,
  normalizeRecipeIngredients,
  normalizeRecipeTitle,
  recipeEntryScale,
  recipeSearchId,
  recipeTotalGrams
} from '@/services/nutrition/nutritionRecipeModel'
import {
  searchRecipes,
  toRecipeSearchResult
} from '@/services/nutrition/nutritionRecipes'
import {
  customFoodId,
  isCustomFoodId,
  normalizeCustomFoodInput,
  normalizeCustomFoodName
} from '@/services/nutrition/nutritionCustomFoods'
import {SEED_CUSTOM_FOODS} from '@/data/nutrition/seedCustomFoods'
import {createRecipeSizes} from '@/data/nutrition/recipeSizes'
import {MICRONUTRIENT_DEFINITIONS} from './nutritionDefinitions'
import {
  NUTRITION_SCHEMA_VERSION,
  createId,
  migrateDiary
} from './nutritionDiaryMigration'

// BLS-Nährstoffcodes, die die vier angezeigten Werte speisen.
export const NUTRIENT_CODES = Object.freeze({
  calories: 'ENERCC',
  carbs: 'CHO',
  protein: 'PROT625',
  fat: 'FAT'
})

/**
 * Sammelt alle Lebensmittel-IDs (Food-Einträge + Rezeptzutaten) einer Liste
 * von Tagebuch-Einträgen. Wird für das lazy Shard-Nachladen genutzt.
 *
 * @param {Array<object>} entries
 * @returns {string[]}
 */
export function collectNutritionFoodIds(entries = []) {
  const ids = new Set()

  for (const entry of entries ?? []) {
    if (entry?.type === 'recipe') {
      for (const ingredient of entry.ingredients ?? []) {
        if (ingredient?.foodId) {
          ids.add(ingredient.foodId)
        }
      }
    } else if (entry?.foodId) {
      ids.add(entry.foodId)
    }
  }

  return [...ids]
}

// Aktuelle Version des gespeicherten Schemas (siehe nutritionDiaryMigration).
const SCHEMA_VERSION = NUTRITION_SCHEMA_VERSION

const DEFAULT_TARGET = {
  calories: 2500,
  carbs: 280,
  protein: 160,
  fat: 80
}

export const useStoreNutrition = defineStore(
  'storeNutrition',
  () => {

    // region STATE

    // Handgepflegte Tagesziele.
    const target = ref({...DEFAULT_TARGET})

    // Datum (YYYY-MM-DD) -> Liste von Einträgen { id, foodId, grams }.
    const days = ref({})

    // Angepinnte Lebensmittel: foodId -> Zeitstempel. Objekt-Map, kein
    // Array, damit der Sync pro Schlüssel mergen kann (Löschen gewinnt
    // über die Merge-Basis).
    const pins = ref({})

    // Zuletzt eingetragene Lebensmittel/Rezepte: Such-ID -> Zeitstempel.
    // Schlüssel sind `bls:…`, `custom:…` oder `recipe:…` (siehe
    // nutritionRecipeModel), damit die Suche direkt nachschlagen kann.
    const recent = ref({})

    // Schnellwahl-Mengen für Rezept-Portionen (S/M/L/XL). Bewusst hier
    // statt in hgc-config, damit sie synchronisiert und mitgesichert werden.
    const recipeSizes = ref(createRecipeSizes())

    // Eigene Rezepte: recipeId -> Rezept. Objekt-Map aus demselben Grund
    // wie pins; die Reihenfolge wird in der UI über den Titel bestimmt.
    const recipes = ref({})

    // Eigene Lebensmittel: 'custom:<uuid>' -> Lebensmittel. Objekt-Map,
    // damit der Sync pro Lebensmittel mergen kann. Archivierte bleiben
    // erhalten, damit alte Tagebuch-Einträge/Rezepte weiter auflösen.
    const customFoods = ref({})

    // Katalog-Zugriff wird lazy von der Seite angestoßen. `catalogReady`
    // bedeutet jetzt: Suchindex + Shard-Manifest stehen (nicht mehr der
    // volle 12-MB-Katalog).
    const catalogReady = ref(false)
    const catalogLoading = ref(false)
    const catalogError = ref(null)
    // Zähler: steigt, sobald ein Shard geladen wurde oder Custom-Foods
    // dazukamen; berechnete Zeilen/Totals können daran reaktiv andocken.
    const foodCatalogRevision = ref(0)
    let catalogBootstrapPromise = null

    // endregion STATE


    // region CATALOG

    /**
     * Lädt Suchindex + Shard-Manifest (beide klein) parallel. Die schweren
     * Nährwerte werden erst shard-weise über `ensureFoods(ids)` geladen.
     * Fehler bleiben in `catalogError`; ein erneuter Aufruf versucht es
     * nochmals (Service setzt fehlgeschlagene Promises zurück).
     */
    async function loadCatalog() {
      if (catalogReady.value) {
        return true
      }

      if (catalogBootstrapPromise) {
        return catalogBootstrapPromise
      }

      catalogLoading.value = true
      catalogError.value = null

      catalogBootstrapPromise = (async () => {
        try {
          await Promise.all([
            nutritionCatalogService.loadIndex(),
            nutritionCatalogService.loadManifest()
          ])
          catalogReady.value = true
          return true
        } catch (error) {
          catalogError.value = error
          return false
        } finally {
          catalogLoading.value = false
          catalogBootstrapPromise = null
        }
      })()

      return catalogBootstrapPromise
    }

    /**
     * Stellt Nährwertdaten für die übergebenen IDs bereit (Custom-Foods
     * sofort, BLS per lazy Shard). Liefert partielle Ergebnisse + Fehler,
     * damit die UI zeilenweise Lade-/Fehlerzustände zeigen kann.
     *
     * @param {string[]} ids
     * @returns {Promise<{
     *   foods: Map<string, object>,
     *   failedIds: string[],
     *   failedShards: number[],
     *   errors: Error[],
     *   changed: boolean
     * }>}
     */
    async function ensureFoods(ids = []) {
      const uniqueIds = [...new Set(
        (Array.isArray(ids) ? ids : [ids])
          .filter(id => typeof id === 'string' && id.length > 0)
      )]
      const foods = new Map()
      const catalogIds = []

      for (const id of uniqueIds) {
        const customFood = customFoods.value[id]

        if (customFood) {
          foods.set(id, customFood)
          continue
        }

        if (nutritionCatalogService.isCatalogFoodId(id)) {
          catalogIds.push(id)
        }
      }

      const result = {
        foods,
        failedIds: [],
        failedShards: [],
        errors: [],
        changed: false
      }

      if (catalogIds.length === 0) {
        return result
      }

      let serviceResult

      try {
        serviceResult = await nutritionCatalogService.loadFoodsFor(catalogIds)
      } catch (error) {
        return {
          ...result,
          failedIds: catalogIds,
          errors: [error]
        }
      }

      for (const [id, food] of serviceResult.foods) {
        result.foods.set(id, food)
      }

      result.failedIds = serviceResult.failedIds
      result.failedShards = serviceResult.failedShards
      result.errors = serviceResult.errors
      result.changed = serviceResult.changed

      if (serviceResult.changed) {
        foodCatalogRevision.value++
      }

      return result
    }

    /** Synchroner Zugriff auf ein bereits geladenes Food (Custom oder Shard). */
    function getLoadedFood(id) {
      if (!id) {
        return null
      }

      return customFoods.value[id] ??
        nutritionCatalogService.getCachedFood(id) ??
        null
    }

    /**
     * Sucht in eigenen Lebensmitteln und im Katalog-Index. Die eigentliche
     * Logik (Normalisierung, Synonyme, Komposita, Ranking, Zustand) liegt
     * in nutritionSearch – hier werden nur Quellen und Pins kombiniert.
     *
     * Eine leere Suche liefert die angepinnten Lebensmittel. Bei aktiver
     * Suche stehen Pins und zuletzt verwendete Treffer oben.
     *
     * @param {string} query
     * @param {{includeBuckets?: string[], excludeBuckets?: string[]}} [options]
     * @returns {Promise<Array<object>>}
     */
    async function searchFoods(query, options = {}) {
      const includeBuckets = options.includeBuckets ?? []
      const customResults = searchCustomFoods(query, includeBuckets)

      if (typeof options.onPartial === 'function') {
        try {
          options.onPartial(orderSearchResults(customResults, query))
        } catch {
          // Ein UI-Callback darf die Suche nie abbrechen.
        }
      }

      const index = await nutritionCatalogService.loadIndex()
      const foodResults = await searchCatalogFoods(index.foods, query, {
        pins: pins.value,
        recent: recent.value,
        includeBuckets,
        excludeBuckets: options.excludeBuckets ?? []
      })

      return orderSearchResults([...customResults, ...foodResults], query)
    }

    /**
     * Leere Suche (Fokus/leeres Feld): Rezepte + angepinnte eigene/BLS-Foods,
     * ohne den vollen BLS-Such-Corpus aufzubauen und ohne `searchAll('')`.
     *
     * @param {{includeBuckets?: string[], excludeBuckets?: string[],
     *   onlyRecipes?: boolean, onPartial?: (results: Array<object>) => void}} [options]
     * @returns {Promise<Array<object>>}
     */
    async function searchEmpty(options = {}) {
      const recipeResults = searchRecipes(
        Object.values(recipes.value),
        ''
      ).map(recipe => markRecent(toRecipeSearchResult(recipe)))

      if (options.onlyRecipes) {
        return orderSearchResults(recipeResults, '')
      }

      const includeBuckets = options.includeBuckets ?? []
      const customResults = searchCustomFoods('', includeBuckets)
      const localResults = includeBuckets.length === 0
        ? [...recipeResults, ...customResults]
        : []

      if (typeof options.onPartial === 'function') {
        try {
          options.onPartial(orderSearchResults(localResults, ''))
        } catch {
          // Ein UI-Callback darf die Suche nie abbrechen.
        }
      }

      const index = await nutritionCatalogService.loadIndex()
      const foodResults = searchPinnedFoods(index.foods, {
        pins: pins.value,
        recent: recent.value,
        includeBuckets,
        excludeBuckets: options.excludeBuckets ?? []
      })

      return includeBuckets.length === 0
        ? orderSearchResults([...localResults, ...foodResults], '')
        : orderSearchResults(foodResults, '')
    }

    /**
     * Kombinierte Suche für das Haupt-Suchfeld: bei aktiver Suche Pins
     * zuerst, dann zuletzt eingetragene Treffer, dann eigene Rezepte,
     * eigene Lebensmittel und BLS. Bei aktiven Zustandsfiltern werden
     * Rezepte und eigene Foods ausgeblendet, weil sie keinen BLS-Zustand
     * haben. `onlyRecipes` liefert ausschließlich Rezepte.
     * `onPartial` erhält lokale Treffer sofort, bevor der Worker antwortet.
     *
     * @param {string} query
     * @param {{includeBuckets?: string[], excludeBuckets?: string[],
     *   onlyRecipes?: boolean, onPartial?: (results: Array<object>) => void}} [options]
     * @returns {Promise<Array<object>>}
     */
    async function searchAll(query, options = {}) {
      if (String(query ?? '').trim() === '') {
        return searchEmpty(options)
      }

      const recipeResults = searchRecipes(
        Object.values(recipes.value),
        query
      ).map(recipe => markRecent(toRecipeSearchResult(recipe)))

      if (options.onlyRecipes) {
        return orderSearchResults(recipeResults, query)
      }

      const includeBuckets = options.includeBuckets ?? []
      const customResults = searchCustomFoods(query, includeBuckets)
      const localResults = includeBuckets.length === 0
        ? [...recipeResults, ...customResults]
        : []

      if (typeof options.onPartial === 'function') {
        try {
          options.onPartial(orderSearchResults(localResults, query))
        } catch {
          // Ein UI-Callback darf die Suche nie abbrechen.
        }
      }

      const index = await nutritionCatalogService.loadIndex()
      const foodResults = await searchCatalogFoods(index.foods, query, {
        pins: pins.value,
        recent: recent.value,
        includeBuckets,
        excludeBuckets: options.excludeBuckets ?? []
      })

      return includeBuckets.length === 0
        ? orderSearchResults([...localResults, ...foodResults], query)
        : orderSearchResults(foodResults, query)
    }

    /**
     * Stößt Index-Laden + Worker-Prewarm an (idle, ohne die Seite zu blockieren).
     */
    async function prepareSearch() {
      try {
        const index = await nutritionCatalogService.loadIndex()
        return await prepareNutritionSearch(index.foods)
      } catch {
        return false
      }
    }

    /**
     * Sucht nur in aktiven eigenen Lebensmitteln. Bei aktiven
     * Zustandsfiltern bleiben sie ausgeblendet, weil sie keinen
     * BLS-Zustand haben.
     *
     * @param {string} query
     * @param {string[]} includeBuckets
     * @returns {Array<object>}
     */
    function searchCustomFoods(query, includeBuckets) {
      if (includeBuckets.length > 0) {
        return []
      }

      const activeFoods = Object.values(customFoods.value)
        .filter(food => !food.archived)

      return searchNutritionFoods(activeFoods, query, {
        pins: pins.value,
        recent: recent.value
      }).map(food => ({
        ...food,
        type: 'custom'
      }))
    }

    /**
     * Alle Rezepte, alphabetisch sortiert.
     */
    function getRecipes() {
      return searchRecipes(Object.values(recipes.value), '')
    }

    /**
     * Ein einzelnes Rezept oder null.
     */
    function getRecipe(id) {
      return recipes.value[id] ?? null
    }

    /**
     * Ein Lebensmittel inklusive Nährwerten.
     */
    async function getFood(id) {
      if (isCustomFoodId(id)) {
        return customFoods.value[id] ?? null
      }

      const food = await nutritionCatalogService.loadFood(id)

      if (food) {
        foodCatalogRevision.value++
      }

      return food
    }

    // endregion CATALOG


    // region PINS

    /**
     * Pinnt ein Lebensmittel an oder entfernt den Pin.
     *
     * @param {string} foodId
     */
    function togglePin(foodId) {
      if (!foodId) {
        return
      }

      if (pins.value[foodId]) {
        delete pins.value[foodId]
      } else {
        pins.value[foodId] = Date.now()
      }

      saveStore()
    }

    /**
     * @param {string} foodId
     * @returns {boolean}
     */
    function isPinned(foodId) {
      return Boolean(foodId && pins.value[foodId])
    }

    // endregion PINS


    // region RECIPES

    /**
     * Legt ein neues Rezept an. Der Titel ist Pflicht; Zutaten werden auf
     * gültige foodId + positive Grammzahl normalisiert.
     *
     * @param {string} title
     * @param {Array<{foodId: string, grams: number}>} ingredients
     * @returns {Object|null}
     */
    function addRecipe(title, ingredients) {
      const normalizedTitle = normalizeRecipeTitle(title)

      if (normalizedTitle.length === 0) {
        return null
      }

      const id = createId()
      const recipe = {
        id,
        title: normalizedTitle,
        ingredients: normalizeRecipeIngredients(ingredients),
        createdAt: Date.now()
      }

      touch(recipe)
      recipes.value[id] = recipe
      saveStore()

      return recipe
    }

    /**
     * Aktualisiert Titel und Zutaten eines bestehenden Rezepts.
     * Bereits angelegte Tagebuch-Einträge bleiben unverändert (Snapshot).
     *
     * @param {string} id
     * @param {string} title
     * @param {Array<{foodId: string, grams: number}>} ingredients
     * @returns {Object|null}
     */
    function updateRecipe(id, title, ingredients) {
      const recipe = recipes.value[id]

      if (!recipe) {
        return null
      }

      const normalizedTitle = normalizeRecipeTitle(title)

      if (normalizedTitle.length > 0) {
        recipe.title = normalizedTitle
      }

      recipe.ingredients = normalizeRecipeIngredients(ingredients)
      touch(recipe)
      saveStore()

      return recipe
    }

    /**
     * Löscht ein Rezept. Tagebuch-Einträge mit Rezept-Snapshot bleiben
     * bewusst erhalten und weiter lesbar.
     *
     * @param {string} id
     * @returns {boolean}
     */
    function removeRecipe(id) {
      if (!recipes.value[id]) {
        return false
      }

      delete recipes.value[id]
      saveStore()

      return true
    }

    /**
     * Fügt ein Rezept als einen Tages-Eintrag hinzu.
     *
     * Der Eintrag speichert einen Snapshot von Titel und Zutaten. `grams`
     * ist die gewählte Gesamtmenge; die Zutaten werden für die Anzeige
     * über `grams / recipeGrams` skaliert.
     *
     * @param {string} recipeId
     * @param {number} grams gewählte Gesamtmenge
     * @param {string} [dateKey]
     * @returns {Object|null}
     */
    function addRecipeEntry(recipeId, grams, dateKey = getLocalDateKey()) {
      const recipe = recipes.value[recipeId]
      const totalGrams = recipeTotalGrams(recipe)
      const amount = toPositiveNumber(grams)

      if (!recipe || totalGrams <= 0 || amount <= 0) {
        return null
      }

      if (!days.value[dateKey]) {
        days.value[dateKey] = []
      }

      const entry = {
        id: createId(),
        type: 'recipe',
        recipeId: recipe.id,
        title: recipe.title,
        ingredients: recipe.ingredients.map(ingredient => ({
          foodId: ingredient.foodId,
          grams: ingredient.grams
        })),
        recipeGrams: totalGrams,
        grams: amount
      }

      refreshEntryNutritionSnapshot(entry)
      touch(entry)
      days.value[dateKey].push(entry)
      recordRecent(recipeSearchId(recipe.id))
      saveStore()

      return entry
    }

    // endregion RECIPES


    // region CUSTOM FOODS

    /**
     * Eigene Lebensmittel, alphabetisch. Archivierte sind für alte
     * Tagebucheinträge weiter auflösbar, werden aber standardmäßig nicht
     * in der Suche/Liste angeboten.
     *
     * @param {{includeArchived?: boolean}} [options]
     * @returns {Array<object>}
     */
    function getCustomFoods(options = {}) {
      return Object.values(customFoods.value)
        .filter(food => options.includeArchived || !food.archived)
        .sort((a, b) => a.nameDe.localeCompare(b.nameDe, 'de'))
    }

    function getCustomFood(id) {
      return customFoods.value[id] ?? null
    }

    /**
     * Legt ein eigenes Lebensmittel an. Name ist Pflicht; Nährwerte
     * werden als echte Zahlen übernommen, Leerfelder bleiben "keine
     * Angabe".
     */
    function addCustomFood(payload) {
      const input = normalizeCustomFoodInput(payload)

      if (!input) {
        return null
      }

      const id = customFoodId(createId())
      const food = {
        id,
        ...input,
        group: 'custom',
        per: 100,
        unit: 'g',
        createdAt: Date.now()
      }

      touch(food)
      customFoods.value[id] = food
      foodCatalogRevision.value++
      saveStore()

      return food
    }

    function updateCustomFood(id, payload) {
      const food = customFoods.value[id]

      if (!food) {
        return null
      }

      const input = normalizeCustomFoodInput({
        ...food,
        ...payload,
        archived: payload.archived ?? food.archived
      })

      if (!input) {
        return null
      }

      Object.assign(food, input)
      touch(food)
      foodCatalogRevision.value++
      saveStore()

      return food
    }

    /**
     * Archiviert ein eigenes Lebensmittel oder holt es zurück. Bewusst
     * kein Hard-Delete: alte Tagebuch-Einträge und Rezept-Zutaten bleiben
     * sonst nicht mehr auflösbar.
     */
    function setCustomFoodArchived(id, archived) {
      const food = customFoods.value[id]

      if (!food) {
        return null
      }

      food.archived = Boolean(archived)
      touch(food)
      foodCatalogRevision.value++
      saveStore()

      return food
    }

    // endregion CUSTOM FOODS


    // region CHANGE TRACKING (V0.6)

    /**
     * Stempelt einen Tagebuch-Eintrag mit Änderungs-Metadaten.
     *
     * Gleiche Regeln wie in storeWorkoutStatistics:
     * - Nur echte Nutzeränderungen (Anlegen, Gramm ändern) rufen
     *   touch() auf. Ladevorgänge stempeln NICHT.
     * - Die Felder sind optional (lazy): Bestandseinträge ohne
     *   updatedAt werden beim nächsten echten Change nachgestempelt.
     *   Kein Schema-Sprung nötig.
     *
     * Grundlage für Sync: der Dreier-Merge entscheidet Feld-Konflikte
     * pro Eintrag über "wann zuletzt geändert" – ohne Stempel würde
     * immer das zuletzt gespeicherte Gerät den ganzen Tag gewinnen.
     *
     * @param {Object} entry Ein Tagebuch-Eintrag (wird verändert)
     */
    function touch(entry) {
      entry.updatedAt = Date.now()
      entry.updatedBy = storageService.getDeviceId()
    }

    /**
     * Merkt sich ein zuletzt eingetragenes Lebensmittel/Rezept. Die
     * Such-ID ist der Schlüssel, den auch die Trefferliste verwendet
     * (`bls:…`, `custom:…`, `recipe:…`).
     *
     * @param {string} id
     */
    function recordRecent(id) {
      if (typeof id !== 'string' || id.length === 0) {
        return
      }

      recent.value[id] = Date.now()
    }

    // endregion CHANGE TRACKING


    // region ENTRIES

    /**
     * Einträge eines Tages (Standard: heute).
     */
    function getEntries(dateKey = getLocalDateKey()) {
      return days.value[dateKey] ?? []
    }

    /**
     * Fügt ein Lebensmittel mit essbarer Grammzahl zum Tag hinzu.
     *
     * `meta.weighedGrams`/`meta.edibleShare` sind optional und nur für
     * die Anzeige ("260 g gewogen, 60 % essbar"). Gerechnet wird immer
     * mit `grams` (= essbare Menge).
     *
     * @param {string} id Lebensmittel-ID
     * @param {number} grams essbare Menge
     * @param {string} [dateKey]
     * @param {{weighedGrams?: number, edibleShare?: number}} [meta]
     */
    function addEntry(id, grams, dateKey = getLocalDateKey(), meta = {}) {
      if (!days.value[dateKey]) {
        days.value[dateKey] = []
      }

      const entry = {
        id: createId(),
        type: 'food',
        foodId: id,
        grams: toPositiveNumber(grams),
        // BLS-Gruppe mitschreiben (N = Getränke); fehlt bei Altbestand.
        group: nutritionCatalogService.getCachedFood(id)?.group ?? ''
      }

      const weighedGrams = toPositiveNumber(meta.weighedGrams)
      const edibleShare = Math.min(100, toPositiveNumber(meta.edibleShare))

      // Nur speichern, wenn die Angabe tatsächlich etwas aussagt und zur
      // gerechneten Menge passt (Rundung auf ganze Gramm erlauben).
      if (
        weighedGrams > 0 &&
        edibleShare > 0 &&
        edibleShare < 100 &&
        Math.abs(weighedGrams * edibleShare / 100 - entry.grams) <= 1
      ) {
        entry.weighedGrams = weighedGrams
        entry.edibleShare = edibleShare
      }

      refreshEntryNutritionSnapshot(entry)
      touch(entry)

      days.value[dateKey].push(entry)
      recordRecent(id)

      saveStore()

      return entry
    }

    /**
     * Aktualisiert die essbare Grammzahl eines Eintrags.
     *
     * Ändert der Nutzer die Menge direkt, wird die alte Herkunftsangabe
     * (gewogen/essbar) entfernt – sie würde sonst nicht mehr passen.
     */
    function updateEntry(dateKey, index, grams) {
      const entry = days.value[dateKey]?.[index]

      if (!entry) {
        return
      }

      const next = toPositiveNumber(grams)

      if (next === entry.grams) {
        return
      }

      entry.grams = next

      delete entry.weighedGrams
      delete entry.edibleShare

      refreshEntryNutritionSnapshot(entry)
      touch(entry)

      saveStore()
    }

    /**
     * Ersetzt die Zutaten eines Rezept-Eintrags (Snapshot) und rechnet
     * die Gesamtmenge neu.
     *
     * Die übergebenen Gramm sind die ANGEZEIGTEN Mengen. Der Eintrag wird
     * dabei auf 1:1 gesetzt (`recipeGrams` = `grams` = Summe), damit die
     * bearbeiteten Werte stabil bleiben und die Nährwerte zur neuen
     * Summe passen. `recipeId`/Titel bleiben unangetastet.
     *
     * Eine leere Liste entfernt den Eintrag (ein Rezept ohne Zutaten hat
     * keine Nährwerte).
     *
     * @param {string} dateKey
     * @param {number} index
     * @param {Array<{foodId: string, grams: number}>} ingredients
     * @returns {Object|null} der geänderte Eintrag oder null
     */
    function setRecipeEntryIngredients(dateKey, index, ingredients) {
      const entry = days.value[dateKey]?.[index]

      if (!entry || entry.type !== 'recipe') {
        return null
      }

      const normalized = normalizeRecipeEntryIngredients(ingredients)

      if (normalized.length === 0) {
        days.value[dateKey].splice(index, 1)
        saveStore()

        return null
      }

      const total = recipeTotalGrams({ingredients: normalized})

      entry.ingredients = normalized
      entry.recipeGrams = total
      entry.grams = total

      refreshEntryNutritionSnapshot(entry)
      touch(entry)
      saveStore()

      return entry
    }

    /**
     * Entfernt einen Eintrag aus dem Tag.
     */
    function removeEntry(dateKey, index) {      const entries = days.value[dateKey]

      if (!entries?.[index]) {
        return
      }

      entries.splice(index, 1)

      saveStore()
    }

    /**
     * Setzt einen einzelnen Tageswert im Ziel.
     */
    function setTarget(key, value) {
      if (!(key in target.value)) {
        return
      }

      target.value[key] = toPositiveNumber(value)

      saveStore()
    }

    /**
     * Setzt die S/M/L/XL-Schnellwahl-Mengen für Rezepte. Normalisiert
     * Reihenfolge/Labels und speichert; ungültige Werte fallen auf den
     * Standard zurück.
     *
     * @param {Array<{id: string, grams: number}>} sizes
     */
    function setRecipeSizes(sizes) {
      recipeSizes.value = createRecipeSizes(sizes)
      saveStore()
    }

    /**
     * Leert die Einträge eines Tages.
     */
    function resetDay(dateKey = getLocalDateKey()) {
      days.value[dateKey] = []

      saveStore()
    }

    // endregion ENTRIES


    // region TOTALS

    /**
     * Summiert die vier angezeigten Werte eines Datums nur aus bereits
     * geladenen Shards/Custom-Foods (synchron, z. B. für Diary-first).
     * Fehlende Foods bleiben außen vor; die UI markiert Lade-/Fehlerzustände.
     */
    function getLoadedTotals(dateKey = getLocalDateKey()) {
      return sumDay(getEntries(dateKey))
    }

    /** Wirft den ersten Shard-/Manifest-Fehler, statt stille 0-Werte zu liefern. */
    function throwIfFoodsFailed(result) {
      if (result?.failedIds?.length) {
        throw result.errors?.[0] ??
          new Error('Nutrition food data could not be loaded')
      }
    }

    /**
     * Summiert die vier angezeigten Werte für ein Datum. Lädt vorher nur die
     * Shards der in diesem Tag verwendeten Lebensmittel.
     *
     * Fehlende Nährwerte (Marker oder nicht erfasst) zählen als 0.
     * Das ist bewusst so: die Summe ist eine Untergrenze, kein Messwert.
     */
    async function getTotals(dateKey = getLocalDateKey()) {
      const entries = getEntries(dateKey)
      const result = await ensureFoods(collectNutritionFoodIds(entries))

      throwIfFoodsFailed(result)

      return sumDay(entries)
    }

    /**
     * Tageswerte für eine Liste von Datums-Schlüsseln – Grundlage für
     * Diagramme. Lädt die benötigten Shards einmal gebündelt für alle Tage.
     * Liefert einen Eintrag pro Tag, auch wenn nichts eingetragen ist
     * (dann alles 0), damit ein Zeitraum lückenlos ist.
     *
     * @param {string[]} dateKeys
     * @returns {Promise<Array<{date: string, calories: number, carbs: number, protein: number, fat: number}>>}
     */
    async function getDailyTotals(dateKeys) {
      const entriesByDay = dateKeys.map(dateKey => getEntries(dateKey))
      const result = await ensureFoods(
        collectNutritionFoodIds(entriesByDay.flat())
      )

      throwIfFoodsFailed(result)

      return dateKeys.map((dateKey, index) => ({
        date: dateKey,
        ...sumDay(entriesByDay[index])
      }))
    }

    /**
     * Mikronährstoff-Tageswerte für eine Liste von Datums-Schlüsseln.
     * Lädt Nährstoff-Dictionary + benötigte Shards einmalig für alle Tage.
     * Liefert pro Tag ein Objekt `{date, <code>: number|null}` – `null`
     * bleibt erhalten (keine Angabe), damit die Statistik es von einer
     * echten 0 unterscheiden kann.
     *
     * @param {string[]} dateKeys
     * @returns {Promise<Array<{date: string} & Object<string, number|null>>>}
     */
    async function getDailyMicronutrientTotals(dateKeys) {
      const entriesByDay = dateKeys.map(dateKey => getEntries(dateKey))
      const [definitions, ensureResult] = await Promise.all([
        nutritionCatalogService.loadNutrients(),
        ensureFoods(collectNutritionFoodIds(entriesByDay.flat()))
      ])

      throwIfFoodsFailed(ensureResult)

      return dateKeys.map((dateKey, index) => {
        const nutrients = computeMicronutrients(
          entriesByDay[index],
          definitions
        )

        return {
          date: dateKey,
          ...Object.fromEntries(
            nutrients.map(nutrient => [nutrient.code, nutrient.value])
          )
        }
      })
    }

    /**
     * Summiert die Mikronährstoffe des Tages für die Anzeige unter den
     * Makro-Karten. Lädt die Shards des Tages bei Bedarf (die Seite ruft
     * das erst beim Aufklappen der Mikro-Liste auf).
     *
     * Fehlende Angaben zählen nicht als 0: `value` bleibt `null`, wenn
     * kein Eintrag einen Zahlenwert hat. `missing` zählt die Einträge,
     * bei denen der Wert fehlt – so kann die UI Mindestwerte markieren.
     *
     * @param {string} [dateKey]
     * @returns {Promise<Array<{code: string, label: string, unit: string,
     *   value: number|null, missing: number}>>}
     */
    async function getMicronutrientTotals(dateKey = getLocalDateKey()) {
      const entries = getEntries(dateKey)
      const [definitions, ensureResult] = await Promise.all([
        nutritionCatalogService.loadNutrients(),
        ensureFoods(collectNutritionFoodIds(entries))
      ])

      throwIfFoodsFailed(ensureResult)

      return computeMicronutrients(entries, definitions)
    }

    function computeMicronutrients(entries, definitions) {
      const definitionsByCode = new Map(
        (definitions ?? []).map(definition => [definition.code, definition])
      )
      const sums = new Map()
      let componentCount = 0

      for (const entry of entries) {
        forEachEntryComponent(entry, (component, entryScale) => {
          componentCount++

          const food = resolveSnapshotFood(component.foodId)
          const factor = entryScale * toPositiveNumber(component.grams) / 100

          for (const { code } of MICRONUTRIENT_DEFINITIONS) {
            const value = food?.n?.[code]

            if (!isNumericNutrient(value)) {
              continue
            }

            const sum = sums.get(code) ?? { value: 0, known: 0 }

            sum.value += value * factor
            sum.known += 1
            sums.set(code, sum)
          }
        })
      }

      return MICRONUTRIENT_DEFINITIONS.map(definition => {
        const sum = sums.get(definition.code)
        const metadata = definitionsByCode.get(definition.code)

        return {
          code: definition.code,
          label: definition.label,
          unit: metadata?.unit ?? '',
          value: sum?.value ?? null,
          missing: componentCount - (sum?.known ?? 0)
        }
      })
    }

    /**
     * Summiert die Einträge eines Tages in die vier Werte (nur geladene
     * Foods; fehlende Shards werfen beim aufrufenden Totals-Aufrufer).
     *
     * @param {Array<{id: string, grams: number}>} entries
     */
    function sumDay(entries) {
      const totals = {
        calories: 0,
        carbs: 0,
        protein: 0,
        fat: 0
      }

      for (const entry of entries) {
        forEachEntryComponent(entry, (component, entryScale) => {
          const food = resolveSnapshotFood(component.foodId)

          if (!food) {
            return
          }

          const factor = entryScale * toPositiveNumber(component.grams) / 100

          for (const [key, code] of Object.entries(NUTRIENT_CODES)) {
            const value = food.n[code]

            if (isNumericNutrient(value)) {
              totals[key] += value * factor
            }
          }
        })
      }

      return totals
    }

    // endregion TOTALS


    // region PERSISTENCE

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.nutrition)

      if (saved) {
        applySaved(saved)
      }

      // Seeds bleiben zunächst nur im Speicher. Erst eine echte
      // Nutzeränderung schreibt sie mit; so löst das Laden keinen
      // Schreibvorgang aus (wichtig bei neueren Datenständen).
      ensureSeedCustomFoods()
    }

    /**
     * Legt feste Start-Lebensmittel nur an, wenn weder ihre ID noch ein
     * gleichnamiges eigenes Lebensmittel existiert. So werden weder
     * Nutzeränderungen noch Archivierungen überschrieben.
     *
     * @returns {boolean} true, wenn etwas hinzugefügt wurde
     */
    function ensureSeedCustomFoods() {
      const existingNames = new Set(
        Object.values(customFoods.value).map(food => (
          normalizeCustomFoodName(food.nameDe).toLowerCase()
        ))
      )
      let changed = false

      for (const seed of SEED_CUSTOM_FOODS) {
        const input = normalizeCustomFoodInput(seed)
        const name = normalizeCustomFoodName(seed.nameDe).toLowerCase()

        if (!input || customFoods.value[seed.id] || existingNames.has(name)) {
          continue
        }

        customFoods.value[seed.id] = {
          ...seed,
          ...input,
          id: seed.id,
          group: 'custom',
          per: 100,
          unit: 'g'
        }
        existingNames.add(name)
        changed = true
      }

      return changed
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.nutrition, buildSnapshot())
    }

    /**
     * Übernimmt einen gespeicherten Stand.
     *
     * Der storageService hat die Daten bereits über die globale
     * Migration (migration/versions/v1-to-v2.js) auf das aktuelle
     * Tagebuch-Schema angehoben und gespeichert. migrateDiary() liefe
     * hier nur noch als Sicherheitsnetz, falls doch einmal Rohes
     * ankommt – es schreibt bewusst NICHT zurück (das ist Sache der
     * Migration, nicht des Stores).
     */
    function applySaved(saved) {
      const migrated = migrateDiary(saved)

      target.value = {
        ...DEFAULT_TARGET,
        ...normalizeTarget(migrated.target)
      }
      days.value = migrated.days
      pins.value = migrated.pins
      recipes.value = migrated.recipes
      customFoods.value = migrated.customFoods
      recent.value = migrated.recent
      recipeSizes.value = migrated.recipeSizes
    }

    function buildSnapshot() {
      return {
        schema: SCHEMA_VERSION,
        target: normalizeTarget(target.value),
        pins: {...pins.value},
        recent: {...recent.value},
        recipeSizes: createRecipeSizes(recipeSizes.value),
        recipes: {...recipes.value},
        customFoods: {...customFoods.value},
        days: days.value
      }
    }

    // endregion PERSISTENCE


    // region HELPER FUNCTIONS

    function normalizeTarget(source) {
      if (!source) {
        return {...DEFAULT_TARGET}
      }

      return Object.fromEntries(
        Object.keys(DEFAULT_TARGET).map(key => [
          key,
          toPositiveNumber(source[key], DEFAULT_TARGET[key])
        ])
      )
    }

    /**
     * Ergänzt ein Suchergebnis um die "zuletzt verwendet"-Markierung.
     * Wird für Rezepte gebraucht; BLS/eigene Foods liefern die Felder
     * bereits aus nutritionSearch.
     *
     * @param {Object} result
     * @returns {Object}
     */
    function markRecent(result) {
      const recentAt = Number(recent.value[result?.id]) || 0

      return {
        ...result,
        pinned: false,
        pinnedAt: 0,
        recent: recentAt > 0,
        recentAt
      }
    }

    /**
     * Sortiert die kombinierte Trefferliste bei aktiver Suche:
     * Pins zuerst, dann zuletzt verwendete (neueste zuerst), dann die
     * bisherige Reihenfolge (Rezepte → eigene Foods → BLS).
     *
     * Eine leere Suche bleibt bewusst unverändert (Pins/Rezepte), damit
     * der gewohnte Startzustand erhalten bleibt.
     *
     * @param {Array<Object>} results
     * @param {string} query
     * @returns {Array<Object>}
     */
    function orderSearchResults(results, query) {
      if (String(query ?? '').trim() === '') {
        return results
      }

      const pinned = []
      const recentHits = []
      const rest = []

      for (const result of results) {
        if (result?.pinned) {
          pinned.push(result)
        } else if (result?.recent) {
          recentHits.push(result)
        } else {
          rest.push(result)
        }
      }

      pinned.sort((a, b) => (
        (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0) ||
        (a.nameDe ?? '').localeCompare(b.nameDe ?? '', 'de')
      ))

      recentHits.sort((a, b) => (b.recentAt ?? 0) - (a.recentAt ?? 0))

      return [...pinned, ...recentHits, ...rest]
    }

    /**
     * Zerlegt einen Tagebuch-Eintrag in seine Nährwert-Komponenten.
     * Ein Lebensmittel ist eine Komponente; ein Rezept liefert alle
     * Zutaten mit dem gemeinsamen Skalierungsfaktor des Eintrags.
     *
     * @param {Object} entry
     * @param {(component: Object, entryScale: number) => void} callback
     */
    /** Auflösung aus Custom-Foods + bereits geladenen Shards (Cache). */
    function resolveSnapshotFood(foodId) {
      return customFoods.value[foodId] ??
        nutritionCatalogService.getCachedFood(foodId) ??
        null
    }

    function refreshEntryNutritionSnapshot(entry) {
      return applyEntryNutritionRewards(entry, resolveSnapshotFood)
    }

    function forEachEntryComponent(entry, callback) {
      if (entry?.type === 'recipe') {
        const scale = recipeEntryScale(entry)

        if (scale <= 0) {
          return
        }

        for (const ingredient of entry.ingredients ?? []) {
          callback(ingredient, scale)
        }

        return
      }

      callback(entry, 1)
    }

    // endregion HELPER FUNCTIONS


    // region PUBLIC API

    return {
      // STATE
      target,
      days,
      pins,
      recipes,
      customFoods,
      recipeSizes,
      catalogReady,
      catalogLoading,
      catalogError,
      foodCatalogRevision,

      // CATALOG
      loadCatalog,
      ensureFoods,
      getLoadedFood,
      searchFoods,
      searchAll,
      searchEmpty,
      prepareSearch,
      getFood,
      getRecipes,
      getRecipe,

      // CUSTOM FOODS
      getCustomFoods,
      getCustomFood,
      addCustomFood,
      updateCustomFood,
      setCustomFoodArchived,

      // PINS
      togglePin,
      isPinned,

      // RECIPES
      addRecipe,
      updateRecipe,
      removeRecipe,
      addRecipeEntry,

      // ENTRIES
      getEntries,
      addEntry,
      updateEntry,
      setRecipeEntryIngredients,
      removeEntry,
      setTarget,
      setRecipeSizes,
      resetDay,

      // TOTALS
      getLoadedTotals,
      getTotals,
      getDailyTotals,
      getDailyMicronutrientTotals,
      getMicronutrientTotals,

      // PERSISTENCE
      loadStore,
      saveStore
    }

    // endregion PUBLIC API
  }
)

/**
 * Wandelt einen Wert in eine nicht-negative Zahl (0 als Untergrenze).
 */
function toPositiveNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.max(0, parsed)
    : fallback
}
