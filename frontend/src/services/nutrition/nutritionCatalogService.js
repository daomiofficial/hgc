/**
 * -------------------------------------------------------------------------
 * Nutrition Catalog Service
 *
 * Beschreibung:
 * Der EINZIGE Zugang der App zu den BLS-4.0-Katalogdateien. Genau wie
 * storageService die einzige Stelle für localStorage ist, ist dieser
 * Service die einzige Stelle, die die Katalogdateien liest.
 *
 * Dateien (erzeugt von frontend/scripts/build-nutrition-catalog.mjs):
 * - public/data/nutrition-index.json    schlanker Suchindex (0,2 MB gzip)
 * - public/data/nutrition-catalog.json  volle Daten, pro 100 g (2,5 MB gzip)
 *
 * Ladestrategie (lazy):
 * - Nichts wird beim App-Start geladen. Die Seite ruft loadIndex() beim
 *   Öffnen auf, danach ist der Index im Modul-Speicher gecacht.
 * - Die vollen Daten kommen über loadFoods()/loadFood(id) — ebenfalls
 *   einmalig geladen, danach gecacht.
 *
 * Offline / IndexedDB:
 * - Vor jedem Netzwerkzugriff wird der IndexedDB-Cache (catalogCache)
 *   geprüft. Ist er aktuell, kommt der Katalog ohne Netz aus.
 * - "Aktuell" heißt: die winzige nutrition-version.json (72 B) passt
 *   zur im Cache gespeicherten Version. Ist keine Verbindung da, gilt
 *   der Cache blind — offline gibt es nichts zu vergleichen.
 * - Ist IndexedDB nicht verfügbar (Safari privat, Speicher voll),
 *   läuft alles unverändert über fetch weiter.
 *
 * Datenmodell (HGC-Standard, pro 100 g essbarem Anteil):
 * - `n` enthält Nährwerte: Zahl = gemessener/berechneter Wert (0 ist ein
 *   echter Nullwert!), Zeichenkette = Original-Marker aus der Quelle
 *   ("-", "<LOD", "<LOQ", "TR"). Ein fehlender Eintrag heißt: nicht erfasst.
 *   Fehlend und 0 sind also bewusst unterscheidbar.
 * - id ist "bls:<BLS Code>" und bleibt stabil (Herkunft erhalten).
 *
 * Herkunft / Lizenz: BLS 4.0, CC BY 4.0 (blsdb.de).
 * -------------------------------------------------------------------------
 */

import {catalogCache} from './catalogCache'

const INDEX_URL = '/data/nutrition-index.json'
const CATALOG_URL = '/data/nutrition-catalog.json'
const VERSION_URL = '/data/nutrition-version.json'

// Marker, die "nicht erfasst / unter Nachweisgrenze" bedeuten — keine Zahlen.
export const NUTRIENT_MARKERS = Object.freeze([
  '-',
  '<LOD',
  '<LOQ',
  '<LOD or <LOQ',
  'TR'
])

// Modul-Speicher: einmal geladen, danach sofort verfügbar.
let indexPromise = null
let catalogPromise = null

let indexData = null
let foodsById = null
let nutrientDefinitions = null

/**
 * Schlanker Suchindex: id, nameDe, nameEn, group für alle Lebensmittel.
 * Wird beim ersten Aufruf geladen und danach gecacht.
 *
 * @returns {Promise<{ meta: object, foods: Array<object> }>}
 */
export async function loadIndex () {
  if (indexData !== null) {
    return indexData
  }

  if (indexPromise === null) {
    indexPromise = loadWithCache(INDEX_URL, 'index')
  }

  indexData = await indexPromise

  return indexData
}

/**
 * Vollständige Daten aller Lebensmittel, nach id indiziert.
 * Erst hier werden die schweren Nährwert-Daten geladen.
 *
 * @returns {Promise<Map<string, object>>}
 */
export async function loadFoods () {
  if (foodsById !== null) {
    return foodsById
  }

  if (catalogPromise === null) {
    catalogPromise = loadWithCache(CATALOG_URL, 'catalog')
  }

  const catalog = await catalogPromise

  foodsById = new Map(catalog.foods.map(food => [food.id, food]))
  nutrientDefinitions = catalog.nutrients

  return foodsById
}

/**
 * Nährstoff-Definitionen (code -> DE/EN-Name, Einheit, Gruppe).
 * Lädt bei Bedarf die vollen Daten.
 *
 * @returns {Promise<Array<object>>}
 */
export async function loadNutrients () {
  await loadFoods()

  return nutrientDefinitions
}

/**
 * Ein einzelnes Lebensmittel inklusive aller Nährwerte.
 *
 * @param {string} id z. B. "bls:C131000"
 * @returns {Promise<object|undefined>}
 */
export async function loadFood (id) {
  const foods = await loadFoods()

  return foods.get(id)
}

/**
 * Synchroner Zugriff auf ein bereits geladenes Lebensmittel (z. B. für
 * Snapshots beim Tagebuch-Eintrag). `null`, solange der Katalog fehlt.
 */
export function getCachedFood (id) {
  return foodsById?.get(String(id)) ?? null
}

/**
 * Prüft, ob ein Nährwert ein echter Zahlenwert ist (0 eingeschlossen).
 * Marker wie "-" oder "<LOD" gelten bewusst NICHT als Zahl.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isNumericNutrient (value) {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Holt eine JSON-Datei aus public/ und wirft bei Fehlern deutlich.
 *
 * @param {string} url
 */
async function fetchJson (url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Nutrition data not found: ${url} (${response.status})`)
  }

  return await response.json()
}

/**
 * Holt den Versionsstempel des veröffentlichten Katalogs – 72 Bytes.
 * Schlägt still fehl (Rückgabe null), wenn kein Netz da ist: dann
 * entscheidet der Aufrufer anhand des Caches.
 *
 * @returns {Promise<string|null>}
 */
async function fetchVersion () {
  try {
    const meta = await fetchJson(VERSION_URL)

    return meta?.generated ?? null
  } catch {
    return null
  }
}

/**
 * Lädt eine Katalogdatei mit IndexedDB-Cache davor.
 *
 * Ablauf:
 * 1. Version abfragen. Ist sie identisch mit der gecachten Version,
 *    kommt die Datei ohne Netz aus dem Cache.
 * 2. Sonst (neue Version, kein Netz, kein Cache) normal fetchen und
 *    das Ergebnis für offline ablegen.
 *
 * Der Cache darf die App nie stören: schlägt irgendetwas fehl, wird
 * der Netzwerkweg genommen bzw. der Fehler klar geworfen.
 *
 * @param {string} url Datei-URL
 * @param {string} cacheKey 'index' oder 'catalog'
 * @returns {Promise<*>} Geparste Daten
 */
async function loadWithCache (url, cacheKey) {
  const remoteVersion = await fetchVersion()
  const cachedVersion = await catalogCache.readCache(`${cacheKey}-version`)

  // Cache passt zur veröffentlichten Version → kein Download nötig.
  if (remoteVersion !== null && remoteVersion === cachedVersion) {
    const cached = await catalogCache.readCache(cacheKey)

    if (cached !== null) {
      return cached
    }
  }

  // Offline (keine Version ermittelbar): nimm, was da ist.
  if (remoteVersion === null) {
    const cached = await catalogCache.readCache(cacheKey)

    if (cached !== null) {
      return cached
    }
  }

  const data = await fetchJson(url)

  // Für offline ablegen. Beides wird verankert, damit der nächste
  // Start Cache und Version passend vorfindet.
  const version = data?.meta?.generated ?? remoteVersion

  if (version !== null) {
    await catalogCache.writeCache(`${cacheKey}-version`, version)
    await catalogCache.writeCache(cacheKey, data)
  }

  return data
}

export const nutritionCatalogService = {
  loadIndex,
  loadFoods,
  loadNutrients,
  loadFood,
  getCachedFood,
  isNumericNutrient,
  NUTRIENT_MARKERS
}
