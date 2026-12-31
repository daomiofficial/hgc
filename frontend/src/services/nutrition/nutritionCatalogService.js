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
 * - public/data/nutrition-index.json             schlanker Suchindex
 * - public/data/nutrition-catalog-manifest.json  Shard-Karte + Meta
 * - public/data/nutrition-nutrients.json         Nährstoff-Dictionary
 * - public/data/nutrition-shard-XX.json          volle Daten, pro 100 g
 *
 * Ladestrategie (lazy):
 * - Nichts wird beim App-Start geladen. Der Index (Suche) und das Manifest
 *   (Shard-Karte) werden getrennt geladen und im Modul-Speicher gecacht.
 * - Nährwerte kommen shard-weise: `loadFoodsFor(ids)` lädt nur die Buckets
 *   der angefragten IDs, `loadFood(id)` ist ein Wrapper darum.
 * - `loadFoods()` lädt weiterhin alle Shards (Legacy-/Fallback-Pfad).
 *
 * Offline / IndexedDB:
 * - Vor jedem Netzwerkzugriff wird der IndexedDB-Cache (catalogCache)
 *   geprüft. "Aktuell" heißt: die winzige nutrition-version.json (72 B)
 *   passt zur im Cache gespeicherten Version. Ist keine Verbindung da,
 *   gilt der Cache blind — offline gibt es nichts zu vergleichen.
 * - Shards nutzen die Manifest-Version als Cache-Version. Jeder Shard hat
 *   eigene Cache-Keys (`shard-0`, `shard-0-version`, …), kein neuer
 *   Storage-Key und keine Sync-/Backup-Änderung.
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

import {catalogCache} from './catalogCache.js'
import {
  nutritionShardIndex
} from './nutritionShard.js'

const INDEX_URL = '/data/nutrition-index.json'
const MANIFEST_URL = '/data/nutrition-catalog-manifest.json'
const NUTRIENTS_URL = '/data/nutrition-nutrients.json'
const VERSION_URL = '/data/nutrition-version.json'
const SHARD_CONCURRENCY = 4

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
let manifestPromise = null
let nutrientsPromise = null
let versionPromise = null
let allFoodsPromise = null
let legacyCacheCleanupStarted = false

let indexData = null
let manifestData = null
let nutrientsData = null

// Geladene Foods (über alle bereits geladenen Shards) + Shard-Zustand.
const foodsById = new Map()
const shardData = new Map()
const loadedShards = new Set()
const shardPromises = new Map()
const shardErrors = new Map()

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
      .then(data => {
        indexData = data
        return data
      })
      .catch(error => {
        indexPromise = null
        throw error
      })
  }

  return await indexPromise
}

/**
 * Shard-Manifest: Meta, Bucket-Anzahl und Dateiliste.
 *
 * @returns {Promise<{ meta: object, shardCount: number, shards: Array<object> }>}
 */
export async function loadManifest () {
  if (manifestData !== null) {
    return manifestData
  }

  if (manifestPromise === null) {
    manifestPromise = loadWithCache(MANIFEST_URL, 'manifest')
      .then(data => {
        if (
          !data ||
          !Array.isArray(data.shards) ||
          !Number.isInteger(data.shardCount) ||
          data.shardCount <= 0 ||
          data.shards.length !== data.shardCount
        ) {
          throw new Error('Invalid nutrition catalog manifest')
        }

        manifestData = data
        return data
      })
      .catch(error => {
        manifestPromise = null
        throw error
      })
  }

  return await manifestPromise
}

/**
 * Nährstoff-Definitionen (code -> DE/EN-Name, Einheit, Gruppe).
 * Lädt bei Bedarf die kleine Nutrient-Datei (nicht mehr den vollen Katalog).
 *
 * @returns {Promise<Array<object>>}
 */
export async function loadNutrients () {
  if (nutrientsData !== null) {
    return nutrientsData
  }

  if (nutrientsPromise === null) {
    nutrientsPromise = (async () => {
      const manifest = await loadManifest()
      const data = await loadWithCache(
        NUTRIENTS_URL,
        'nutrients',
        manifest?.meta?.generated ?? undefined
      )
      const nutrients = Array.isArray(data) ? data : data?.nutrients

      if (!Array.isArray(nutrients)) {
        throw new Error('Invalid nutrition nutrient dictionary')
      }

      nutrientsData = nutrients
      return nutrients
    })().catch(error => {
      nutrientsPromise = null
      throw error
    })
  }

  return await nutrientsPromise
}

/**
 * Einen Shard-Bucket laden (mit In-Flight-Dedup, IDB-Cache, Fehler-Retry).
 * Der erfolgreiche Ladevorgang füllt `foodsById` für alle enthaltenen Foods.
 *
 * @param {number} shardIndex
 * @returns {Promise<Array<object>>}
 */
export function loadShard (shardIndex) {
  const index = Number(shardIndex)

  if (!Number.isInteger(index) || index < 0) {
    return Promise.reject(new Error(`Invalid nutrition shard index: ${shardIndex}`))
  }

  if (loadedShards.has(index)) {
    return Promise.resolve(shardData.get(index) ?? [])
  }

  if (shardPromises.has(index)) {
    return shardPromises.get(index)
  }

  const promise = loadShardInternal(index).then(
    foods => {
      shardPromises.delete(index)
      return foods
    },
    error => {
      shardPromises.delete(index)
      shardErrors.set(index, error)
      throw error
    }
  )

  shardPromises.set(index, promise)
  return promise
}

async function loadShardInternal (shardIndex) {
  const manifest = await loadManifest()
  const shard = manifest.shards?.[shardIndex]

  if (!shard?.file) {
    throw new Error(`Unknown nutrition shard: ${shardIndex}`)
  }

  const data = await loadWithCache(
    `/data/${shard.file}`,
    `shard-${shardIndex}`,
    manifest?.meta?.generated ?? undefined
  )
  const foods = Array.isArray(data) ? data : data?.foods

  if (!Array.isArray(foods)) {
    throw new Error(`Invalid nutrition shard file: ${shard.file}`)
  }

  for (const food of foods) {
    if (food?.id) {
      foodsById.set(food.id, food)
    }
  }

  shardData.set(shardIndex, foods)
  loadedShards.add(shardIndex)
  shardErrors.delete(shardIndex)
  cleanupLegacyCatalogCache()

  return foods
}

/**
 * Lädt die Shards für eine Liste von BLS-IDs. Liefert auch bei einzeln
 * fehlgeschlagenen Shards ein Ergebnis (partielle Foods + failedIds/errors),
 * damit die UI pro Bereich/Zeile einen Fehler + Retry zeigen kann.
 *
 * @param {string|string[]} ids
 * @returns {Promise<{
 *   foods: Map<string, object>,
 *   failedIds: string[],
 *   failedShards: number[],
 *   errors: Error[],
 *   changed: boolean
 * }>}
 */
export async function loadFoodsFor (ids) {
  const requestedIds = [...new Set(
    (Array.isArray(ids) ? ids : [ids])
      .filter(id => typeof id === 'string' && id.length > 0)
  )]
  const foods = new Map()

  for (const id of requestedIds) {
    const food = foodsById.get(id)

    if (food) {
      foods.set(id, food)
    }
  }

  const missingCatalogIds = requestedIds.filter(id => (
    isCatalogFoodId(id) && !foodsById.has(id)
  ))

  if (missingCatalogIds.length === 0) {
    return {
      foods,
      failedIds: [],
      failedShards: [],
      errors: [],
      changed: false
    }
  }

  let manifest

  try {
    manifest = await loadManifest()
  } catch (error) {
    return {
      foods,
      failedIds: missingCatalogIds,
      failedShards: [],
      errors: [error],
      changed: false
    }
  }

  const bucketIndexes = [...new Set(
    missingCatalogIds.map(id => nutritionShardIndex(id, manifest.shardCount))
  )]
  const loadedBefore = loadedShards.size
  const results = await mapWithConcurrency(
    bucketIndexes,
    SHARD_CONCURRENCY,
    bucket => loadShard(bucket)
  )
  const failedShards = []
  const errors = []

  for (let index = 0; index < results.length; index++) {
    const result = results[index]

    if (result.status === 'rejected') {
      failedShards.push(bucketIndexes[index])

      if (result.reason) {
        errors.push(result.reason)
      }
    }
  }

  for (const id of missingCatalogIds) {
    const food = foodsById.get(id)

    if (food) {
      foods.set(id, food)
    }
  }

  const failedBucketSet = new Set(failedShards)
  const failedIds = missingCatalogIds.filter(id => (
    failedBucketSet.has(nutritionShardIndex(id, manifest.shardCount))
  ))

  return {
    foods,
    failedIds,
    failedShards,
    errors,
    changed: loadedShards.size > loadedBefore
  }
}

/**
 * Alias für `loadFoodsFor`: lädt alle Shards, die für die IDs nötig sind.
 */
export async function ensureFoods (ids) {
  return await loadFoodsFor(ids)
}

/**
 * Vollständige Daten aller Lebensmittel, nach id indiziert.
 * Legacy-/Fallback-Pfad: lädt ALLE Shards (z. B. wenn ein Aufrufer die
 * komplette Map braucht). Neue Aufrufer nutzen `loadFoodsFor(ids)`.
 *
 * @returns {Promise<Map<string, object>>}
 */
export async function loadFoods () {
  if (allFoodsPromise !== null) {
    return await allFoodsPromise
  }

  allFoodsPromise = (async () => {
    const manifest = await loadManifest()
    const shardIndexes = manifest.shards.map((shard, index) => shard.id ?? index)
    const results = await mapWithConcurrency(
      shardIndexes,
      SHARD_CONCURRENCY,
      index => loadShard(index)
    )
    const failure = results.find(result => result.status === 'rejected')

    if (failure) {
      throw failure.reason ?? new Error('Nutrition shard load failed')
    }

    return foodsById
  })().catch(error => {
    allFoodsPromise = null
    throw error
  })

  return await allFoodsPromise
}

/**
 * Ein einzelnes Lebensmittel inklusive aller Nährwerte.
 *
 * @param {string} id z. B. "bls:C131000"
 * @returns {Promise<object|undefined>}
 */
export async function loadFood (id) {
  const result = await loadFoodsFor(id)
  const food = result.foods.get(id)

  if (food) {
    return food
  }

  if (result.failedIds.includes(id)) {
    throw result.errors[0] ?? new Error(`Nutrition food load failed: ${id}`)
  }

  return undefined
}

/**
 * Synchroner Zugriff auf ein bereits geladenes Lebensmittel (z. B. für
 * Snapshots beim Tagebuch-Eintrag oder vorbereitete Listenzeilen).
 * `null`, solange der passende Shard fehlt.
 */
export function getCachedFood (id) {
  return foodsById.get(String(id)) ?? null
}

export function isCatalogFoodId (id) {
  return typeof id === 'string' && id.startsWith('bls:')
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
 * entscheidet der Aufrufer anhand des Caches. Erfolgreiche Antworten
 * werden für die Sitzung geteilt; Fehlschläge nicht, damit ein späterer
 * Online-Wechsel erneut prüfen kann.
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

function getRemoteVersion () {
  if (versionPromise === null) {
    versionPromise = fetchVersion().then(version => {
      if (version === null) {
        versionPromise = null
      }

      return version
    })
  }

  return versionPromise
}

/**
 * Lädt eine Katalogdatei mit IndexedDB-Cache davor.
 *
 * Ablauf:
 * 1. Version abfragen (oder übergebene Manifest-Version nutzen). Ist sie
 *    identisch mit der gecachten Version, kommt die Datei ohne Netz aus
 *    dem Cache.
 * 2. Sonst (neue Version, kein Netz, kein Cache) normal fetchen und
 *    das Ergebnis für offline ablegen.
 *
 * Der Cache darf die App nie stören: schlägt irgendetwas fehl, wird
 * der Netzwerkweg genommen bzw. der Fehler klar geworfen.
 *
 * @param {string} url Datei-URL
 * @param {string} cacheKey z. B. 'index', 'manifest', 'shard-0'
 * @param {string|undefined} expectedVersion Manifest-Version (optional)
 * @returns {Promise<*>} Geparste Daten
 */
async function loadWithCache (url, cacheKey, expectedVersion = undefined) {
  const remoteVersion = expectedVersion === undefined || expectedVersion === null
    ? await getRemoteVersion()
    : expectedVersion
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
  const version = data?.meta?.generated ?? remoteVersion

  if (version !== null && version !== undefined) {
    persistCache(cacheKey, version, data)
  }

  return data
}

/**
 * Cache-Schreiben nicht blockierend: die UI wartet nicht auf IDB-Klone
 * großer Shards. Fehler bleiben still (Cache ist optional).
 */
function persistCache (cacheKey, version, data) {
  Promise.resolve()
    .then(async () => {
      await catalogCache.writeCache(`${cacheKey}-version`, version)
      await catalogCache.writeCache(cacheKey, data)
    })
    .catch(error => {
      console.warn('Nutrition catalog cache write failed:', error)
    })
}

/**
 * Der frühere Monolith (`catalog`) liegt evtl. noch im IDB-Cache alter
 * App-Stände (~12 MB). Nach dem ersten erfolgreichen Shard-Load einmalig
 * aufräumen; die Shards sind die neue Quelle.
 */
function cleanupLegacyCatalogCache () {
  if (legacyCacheCleanupStarted) {
    return
  }

  legacyCacheCleanupStarted = true

  if (typeof catalogCache.removeCache !== 'function') {
    return
  }

  Promise.resolve()
    .then(async () => {
      await catalogCache.removeCache('catalog')
      await catalogCache.removeCache('catalog-version')
    })
    .catch(() => {})
}

/**
 * Führt async-Arbeit mit begrenzter Parallelität aus und liefert je Eintrag
 * ein allSettled-förmiges Ergebnis. Begrenzt Netzwerk-/Parse-Spitzen beim
 * Laden vieler Shards (z. B. Statistik-Zeitraum).
 *
 * @template T
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T, index: number) => Promise<*>} worker
 * @returns {Promise<Array<{status: 'fulfilled'|'rejected', value?: *, reason?: *}>>}
 */
async function mapWithConcurrency (items, limit, worker) {
  const results = new Array(items.length)
  let nextIndex = 0

  async function run () {
    while (true) {
      const index = nextIndex++

      if (index >= items.length) {
        return
      }

      try {
        results[index] = {
          status: 'fulfilled',
          value: await worker(items[index], index)
        }
      } catch (error) {
        results[index] = {status: 'rejected', reason: error}
      }
    }
  }

  const workerCount = Math.min(Math.max(1, limit), items.length)

  await Promise.all(Array.from({length: workerCount}, run))

  return results
}

export const nutritionCatalogService = {
  loadIndex,
  loadManifest,
  loadFoods,
  loadFoodsFor,
  ensureFoods,
  loadShard,
  loadNutrients,
  loadFood,
  getCachedFood,
  isCatalogFoodId,
  isNumericNutrient,
  NUTRIENT_MARKERS
}
