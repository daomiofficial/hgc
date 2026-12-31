/**
 * HGC Nutrition – Catalog builder (build/import script).
 *
 * Converts the raw BLS 4.0 source files (123 MB + 55 KB) into the files the
 * app lazy-loads:
 *
 *   frontend/public/data/nutrition-index.json             slim search index
 *   frontend/public/data/nutrition-catalog-manifest.json  shard map + meta
 *   frontend/public/data/nutrition-nutrients.json         nutrient dictionary
 *   frontend/public/data/nutrition-shard-XX.json          full data, per 100 g
 *
 * Why a build step instead of loading the raw file?
 *   - The raw file is ~93 % noise for the app: every nutrient appears three
 *     times (value + "Datenherkunft" + "Referenz"). We only keep the value.
 *   - The full data is split into deterministic shards (FNV-1a-32 of the food
 *     id), so the app only loads the buckets it needs for visible diary
 *     entries instead of parsing ~12 MB on page open. The search index stays
 *     slim (~0.9 MB raw / ~0.2 MB gzip) for name search.
 *
 * Data model (HGC standard, per 100 g edible portion):
 *   - Missing values must stay distinguishable from REAL zeros:
 *       real measured/calculated 0   -> numeric 0 (kept)
 *       "-" / "<LOD" / "<LOQ" / "TR" -> kept as the ORIGINAL string marker
 *     A nutrient that is genuinely absent is simply not present in `n`.
 *   - Original BLS id + provenance are preserved: id = "bls:<BLS Code>".
 *
 * Input: the raw source files are NOT part of the repo (they are big, and
 * they are input only). They live in the gitignored `local_assets/bls/`
 * folder. Override the folder with a CLI argument if needed:
 *
 *   node scripts/build-nutrition-catalog.mjs [sourceFolder]
 *
 * Run (from frontend/):
 *   node scripts/build-nutrition-catalog.mjs
 *
 * The script is idempotent: it only reads the raw files and rewrites the
 * generated files. It never touches the app's user data.
 */

import {existsSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

import {
  NUTRITION_SHARD_COUNT,
  nutritionShardIndex
} from '../src/services/nutrition/nutritionShard.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Where the generated files go (shipped with the app).
const OUT_DIR = join(__dirname, '..', 'public', 'data')

// Where the raw source files live (gitignored, not shipped).
// Resolved relative to the repo root: frontend/scripts → ../../local_assets/bls
const DEFAULT_SRC_DIR = resolve(__dirname, '..', '..', 'local_assets', 'bls')
const SRC_DIR = process.argv[2] ? resolve(process.argv[2]) : DEFAULT_SRC_DIR

const SRC_FOODS = join(SRC_DIR, 'BLS_4_0_Daten_2025_DE.json')
const SRC_COMPONENTS = join(SRC_DIR, 'BLS_4_0_Components_DE_EN.json')
const OUT_LEGACY_CATALOG = join(OUT_DIR, 'nutrition-catalog.json')
const OUT_INDEX = join(OUT_DIR, 'nutrition-index.json')
const OUT_VERSION = join(OUT_DIR, 'nutrition-version.json')
const OUT_MANIFEST = join(OUT_DIR, 'nutrition-catalog-manifest.json')
const OUT_NUTRIENTS = join(OUT_DIR, 'nutrition-nutrients.json')
const SHARD_PREFIX = 'nutrition-shard-'
const SHARD_WIDTH = String(NUTRITION_SHARD_COUNT - 1).length

// Source keys (exact German column names).
const K_CODE = 'BLS Code'
const K_NAME_DE = 'Lebensmittelbezeichnung'
const K_NAME_EN = 'Food name'

// Component keys.
const C_CODE = 'Nährstoffcode / Component code'
const C_NAME_DE = 'Nährstoffbezeichnung'
const C_NAME_EN = 'Component name'
const C_UNIT = 'Einheit / Unit'
const C_GROUP_DE = 'Nährstoffgruppe'
const C_GROUP_EN = 'Component group'

/**
 * The set of nutrient value keys, e.g.
 *   "ENERCC Energie (Kilokalorien) [kcal/100g]"
 * keyed by their leading component code ("ENERCC").
 *
 * The component dictionary is authoritative for the code charset: some codes
 * contain a colon (fatty acids like "F18:2CN6"), so we cannot regex the code.
 * We therefore build the key list from the known codes instead.
 *
 * @param {Record<string, unknown>} sampleFood
 * @param {string[]} codes
 * @returns {Map<string, string>} code -> value key
 */
function buildValueKeyMap (sampleFood, codes) {
  const map = new Map()

  for (const key of Object.keys(sampleFood)) {
    if (key.endsWith(' Datenherkunft') || key.endsWith(' Referenz')) continue

    const code = key.split(' ')[0]
    // Only accept keys whose code is a known component and that carry a
    // per-100g unit suffix, so "BLS Code"/names/"Hinweis" never match.
    if (codes.includes(code) && key.endsWith('/100g]')) {
      map.set(code, key)
    }
  }

  return map
}

/**
 * Splits a food's raw object into metadata + a compact nutrient map, and
 * supplies the matching search-index entry.
 *
 * @param {Record<string, unknown>} food
 * @param {Map<string, string>} valueKeys code -> value key
 * @returns {{ id: string, nameDe: string, nameEn: string, group: string, n: Record<string, number|string> }}
 */
function buildFood (food, valueKeys) {
  const code = food[K_CODE]
  const n = {}

  for (const [nutrientCode, key] of valueKeys) {
    const value = food[key]
    // Keep numeric values (including real 0) and original string markers
    // ("-", "<LOD", "<LOQ", "TR"). Skip genuinely absent (null) values.
    if (typeof value === 'number' || typeof value === 'string') {
      n[nutrientCode] = value
    }
  }

  return {
    id: `bls:${code}`,
    nameDe: food[K_NAME_DE],
    nameEn: food[K_NAME_EN],
    // Coarse top-level group from the BLS code letter. Finer grouping comes
    // later from the code digits; the letter alone is enough for filtering.
    group: String(code).charAt(0),
    n
  }
}

/**
 * Search-index entry for a food. Everything the UI needs to render a search
 * hit (and to later fetch the full record by id) without loading the catalog.
 *
 * @param {{ id: string, nameDe: string, nameEn: string, group: string }} food
 */
function buildIndexEntry (food) {
  return {
    id: food.id,
    nameDe: food.nameDe,
    nameEn: food.nameEn,
    group: food.group
  }
}

/**
 * Slims the component dictionary down to what the UI needs.
 *
 * @param {Record<string, unknown>} c
 */
function buildNutrient (c) {
  return {
    code: c[C_CODE],
    nameDe: c[C_NAME_DE],
    nameEn: c[C_NAME_EN],
    unit: c[C_UNIT],
    groupDe: c[C_GROUP_DE],
    groupEn: c[C_GROUP_EN]
  }
}

function main () {
  console.log('Source folder:', SRC_DIR)

  console.log('Reading components …')
  const components = JSON.parse(readFileSync(SRC_COMPONENTS, 'utf8'))
  const nutrients = components.map(buildNutrient)
  const codes = nutrients.map(n => n.code)

  console.log('Reading foods (this parses the full 123 MB source) …')
  const foods = JSON.parse(readFileSync(SRC_FOODS, 'utf8'))

  const valueKeys = buildValueKeyMap(foods[0], codes)
  if (valueKeys.size !== codes.length) {
    console.warn(
      `WARNING: found ${valueKeys.size} value keys for ${codes.length} components.`
    )
  }

  console.log(`Converting ${foods.length} foods …`)
  const slimFoods = foods.map(food => buildFood(food, valueKeys))

  const meta = {
    source: 'BLS 4.0',
    license: 'CC BY 4.0',
    published: '2025-12-15',
    // Base unit of every value below.
    per: 100,
    unit: 'g',
    count: slimFoods.length,
    generated: new Date().toISOString()
  }

  const buckets = Array.from(
    {length: NUTRITION_SHARD_COUNT},
    () => []
  )

  for (const food of slimFoods) {
    buckets[nutritionShardIndex(food.id)].push(food)
  }

  const index = {
    meta,
    foods: slimFoods.map(buildIndexEntry)
  }

  // Alte Shards entfernen, damit eine geänderte Bucket-Anzahl keine
  // verwaisten Dateien im public-Ordner hinterlässt.
  for (const name of readdirSync(OUT_DIR)) {
    if (name.startsWith(SHARD_PREFIX) && name.endsWith('.json')) {
      rmSync(join(OUT_DIR, name))
    }
  }

  // Compact JSON: no whitespace, these are machine-only data files.
  const shards = buckets.map((foods, shardIndex) => {
    const file = `${SHARD_PREFIX}${String(shardIndex).padStart(SHARD_WIDTH, '0')}.json`
    const bytes = writeJson(join(OUT_DIR, file), foods, {log: false})

    return {
      id: shardIndex,
      file,
      count: foods.length,
      bytes
    }
  })

  writeJson(OUT_MANIFEST, {
    schema: 1,
    meta,
    shardCount: NUTRITION_SHARD_COUNT,
    hash: 'fnv1a32',
    nutrientsFile: 'nutrition-nutrients.json',
    shards
  })
  writeJson(OUT_NUTRIENTS, {
    meta,
    // Nutrient dictionary: code -> DE/EN name, unit, group.
    nutrients
  })
  writeJson(OUT_INDEX, index)

  // Winzige Versionsdatei: die App prüft beim Start NUR diese (~200 B),
  // ob der IndexedDB-Cache noch aktuell ist – statt alle Shards zu laden,
  // nur um die meta.generated zu vergleichen.
  writeJson(OUT_VERSION, {
    source: meta.source,
    count: meta.count,
    generated: meta.generated
  })

  // Der frühere Monolith wird nicht mehr ausgeliefert; niemand liest ihn
  // noch (die App lädt Index + Manifest + Shards).
  if (existsSync(OUT_LEGACY_CATALOG)) {
    rmSync(OUT_LEGACY_CATALOG)
    console.log('Removed legacy', OUT_LEGACY_CATALOG)
  }

  console.log(
    `Shards: ${shards.length} · ` +
    `max ${(Math.max(...shards.map(shard => shard.bytes)) / 1024).toFixed(1)} KB raw · ` +
    `total ${(shards.reduce((sum, shard) => sum + shard.bytes, 0) / 1024 / 1024).toFixed(2)} MB`
  )
}

function writeJson (path, data, {log = true} = {}) {
  if (log) {
    console.log('Writing', path, '…')
  }

  const json = JSON.stringify(data)

  writeFileSync(path, json, 'utf8')

  const bytes = Buffer.byteLength(json, 'utf8')

  if (log) {
    console.log(`  ${(bytes / 1024 / 1024).toFixed(2)} MB`)
  }

  return bytes
}

main()
