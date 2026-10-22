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
 *   storageService (Storage-Key hgc-nutrition). Enthält nur Verweise auf
 *   Katalog-Lebensmittel (id + Gramm) – nie die Katalogwerte selbst. So
 *   bleiben die Nutzerdaten klein und Änderungen am Katalog wirken
 *   automatisch.
 *
 * Datenform (Storage-Key hgc-nutrition):
 *   {
 *     schema: 2,
 *     target: { calories, carbs, protein, fat },
 *     days: {
 *       '2026-10-23': [
 *         { id: '<uuid>', foodId: 'bls:C131000', grams: 50,
 *           updatedAt: 1730000000000, updatedBy: '<deviceId>' }
 *       ]
 *     }
 *   }
 *
 * `days` ist nach lokalem Datum (YYYY-MM-DD) geschlüsselt. `target` ist
 * handgepflegt (Tagesziele, bewusst KEINE Referenzwerte).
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

    // Katalog-Zugriff wird lazy von der Seite angestoßen.
    const catalogReady = ref(false)
    const catalogLoading = ref(false)
    const catalogError = ref(null)

    // endregion STATE


    // region CATALOG

    /**
     * Lädt den Suchindex (schlank, beim Öffnen der Seite) sowie die vollen
     * Nährwertdaten (schwer, einmalig danach) und hält beides im Cache.
     */
    async function loadCatalog() {
      if (catalogReady.value || catalogLoading.value) {
        return
      }

      catalogLoading.value = true
      catalogError.value = null

      try {
        await nutritionCatalogService.loadIndex()
        await nutritionCatalogService.loadFoods()

        catalogReady.value = true
      } catch (error) {
        catalogError.value = error
      } finally {
        catalogLoading.value = false
      }
    }

    /**
     * Suchindex (id + Namen aller Lebensmittel) über den Service.
     */
    async function searchFoods(query) {
      const index = await nutritionCatalogService.loadIndex()
      const needle = query.trim().toLowerCase()

      if (needle.length === 0) {
        return []
      }

      return index.foods.filter(food => (
        food.nameDe.toLowerCase().includes(needle) ||
        food.nameEn.toLowerCase().includes(needle)
      ))
    }

    /**
     * Ein Lebensmittel inklusive Nährwerten.
     */
    async function getFood(id) {
      return await nutritionCatalogService.loadFood(id)
    }

    // endregion CATALOG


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

    // endregion CHANGE TRACKING


    // region ENTRIES

    /**
     * Einträge eines Tages (Standard: heute).
     */
    function getEntries(dateKey = getLocalDateKey()) {
      return days.value[dateKey] ?? []
    }

    /**
     * Fügt ein Lebensmittel mit Grammzahl zum Tag hinzu.
     */
    function addEntry(id, grams, dateKey = getLocalDateKey()) {
      if (!days.value[dateKey]) {
        days.value[dateKey] = []
      }

      const entry = {
        id: createId(),
        foodId: id,
        grams: toPositiveNumber(grams)
      }

      touch(entry)

      days.value[dateKey].push(entry)

      saveStore()

      return entry
    }

    /**
     * Aktualisiert die Grammzahl eines Eintrags.
     */
    function updateEntry(dateKey, index, grams) {
      const entry = days.value[dateKey]?.[index]

      if (!entry) {
        return
      }

      entry.grams = toPositiveNumber(grams)

      touch(entry)

      saveStore()
    }

    /**
     * Entfernt einen Eintrag aus dem Tag.
     */
    function removeEntry(dateKey, index) {
      const entries = days.value[dateKey]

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
     * Leert die Einträge eines Tages.
     */
    function resetDay(dateKey = getLocalDateKey()) {
      days.value[dateKey] = []

      saveStore()
    }

    // endregion ENTRIES


    // region TOTALS

    /**
     * Summiert die vier angezeigten Werte für ein Datum.
     * Braucht die vollen Nährwertdaten (loadCatalog vorher aufrufen).
     *
     * Fehlende Nährwerte (Marker oder nicht erfasst) zählen als 0.
     * Das ist bewusst so: die Summe ist eine Untergrenze, kein Messwert.
     */
    async function getTotals(dateKey = getLocalDateKey()) {
      const foods = await nutritionCatalogService.loadFoods()

      return sumDay(getEntries(dateKey), foods)
    }

    /**
     * Tageswerte für eine Liste von Datums-Schlüsseln – Grundlage für
     * Diagramme. Liefert einen Eintrag pro Tag, auch wenn nichts
     * eingetragen ist (dann alles 0), damit ein Zeitraum lückenlos ist.
     *
     * @param {string[]} dateKeys
     * @returns {Promise<Array<{date: string, calories: number, carbs: number, protein: number, fat: number}>>}
     */
    async function getDailyTotals(dateKeys) {
      const foods = await nutritionCatalogService.loadFoods()

      return dateKeys.map(dateKey => ({
        date: dateKey,
        ...sumDay(getEntries(dateKey), foods)
      }))
    }

    /**
     * Summiert die Einträge eines Tages in die vier Werte.
     *
     * @param {Array<{id: string, grams: number}>} entries
     * @param {Map<string, object>} foods
     */
    function sumDay(entries, foods) {
      const totals = {
        calories: 0,
        carbs: 0,
        protein: 0,
        fat: 0
      }

      for (const entry of entries) {
        const food = foods.get(entry.foodId)

        if (!food) {
          continue
        }

        const factor = toPositiveNumber(entry.grams) / 100

        for (const [key, code] of Object.entries(NUTRIENT_CODES)) {
          const value = food.n[code]

          if (isNumericNutrient(value)) {
            totals[key] += value * factor
          }
        }
      }

      return totals
    }

    // endregion TOTALS


    // region PERSISTENCE

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.nutrition)

      if (!saved) {
        return
      }

      applySaved(saved)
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
    }

    function buildSnapshot() {
      return {
        schema: SCHEMA_VERSION,
        target: normalizeTarget(target.value),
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

    // endregion HELPER FUNCTIONS


    // region PUBLIC API

    return {
      // STATE
      target,
      days,
      catalogReady,
      catalogLoading,
      catalogError,

      // CATALOG
      loadCatalog,
      searchFoods,
      getFood,

      // ENTRIES
      getEntries,
      addEntry,
      updateEntry,
      removeEntry,
      setTarget,
      resetDay,

      // TOTALS
      getTotals,
      getDailyTotals,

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
