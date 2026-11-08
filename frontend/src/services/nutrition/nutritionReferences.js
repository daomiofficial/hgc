/**
 * -------------------------------------------------------------------------
 * Nutrition References
 *
 * Beschreibung:
 * Lädt die DGE-/ÖGE-Referenzwerte und die EU-NRV (Referenzmengen für die
 * tägliche Zufuhr) und bereitet sie für die Mikronährstoffliste auf.
 *
 * Bewusst getrennt vom BLS-Katalog:
 * - Der Katalog liefert nur Nährwerte pro 100 g.
 * - DGE und EU sind eigene Datenebenen mit eigener Einheit und Zielgruppe.
 *
 * DGE-Zielgruppe:
 * DGE-Werte sind alters- und geschlechtsabhängig. Ohne Nutzerprofil wird
 * die erwachsene Referenzgruppe `adult-25-51-years-male` verwendet. Die
 * UI benennt diese Gruppe sichtbar, damit die Prozentwerte einordenbar
 * bleiben.
 *
 * Einheiten:
 * `unitFactor` bedeutet: BLS-Wert × unitFactor = Wert in Referenz-Einheit.
 * Beispiel Vitamin B6: BLS führt µg, DGE/EU empfehlen mg → Faktor 0,001.
 *
 * Offline:
 * Die JSONs sind klein genug für einen Netzwerk-First-Load mit
 * IndexedDB-Fallback über den bestehenden catalogCache.
 * -------------------------------------------------------------------------
 */

import {catalogCache} from './catalogCache.js'

const DGE_URL = '/data/nutrition-reference-dge.json'
const EU_URL = '/data/nutrition-reference-eu-nrv.json'
const BOUNDS_URL = '/data/nutrition-reference-bounds.json'
const DGE_CACHE_KEY = 'reference-dge'
const EU_CACHE_KEY = 'reference-eu'
const BOUNDS_CACHE_KEY = 'reference-bounds'

export const DEFAULT_DGE_GROUP_ID = 'adult-25-51-years-male'
export const DEFAULT_DGE_GROUP_LABEL = 'Männer 25–51'

/**
 * Referenz-Codes, die nicht 1:1 zum angezeigten BLS-Code passen.
 * Vitamin A: DGE nutzt RAE (VITAA), die EU-NRV nur „Vitamin A“ (VITA).
 * Niacin: DGE führt Niacin (NIA), die Anzeige nutzt das Äquivalent (NIAEQ).
 */
const CODE_ALIASES = Object.freeze({
  VITAA: ['VITA'],
  VITA: ['VITAA'],
  NIAEQ: ['NIA'],
  NIA: ['NIAEQ']
})

let dgePromise = null
let euPromise = null
let boundsPromise = null
let dgeData = null
let euData = null
let boundsData = null

const referenceCache = new Map()

/**
 * Lädt beide Referenzdateien und baut den Index für eine DGE-Zielgruppe.
 *
 * @param {string} [dgeGroupId]
 * @returns {Promise<{
 *   dgeGroup: object|null,
 *   dgeByCode: Map<string, object>,
 *   euByCode: Map<string, object>
 * }>}
 */
export async function loadMicronutrientReferences (
  dgeGroupId = DEFAULT_DGE_GROUP_ID
) {
  const [dge, eu, bounds] = await Promise.all([
    loadDge(),
    loadEu(),
    loadBounds()
  ])
  const cacheKey = dgeGroupId

  if (referenceCache.has(cacheKey)) {
    return referenceCache.get(cacheKey)
  }

  const references = buildReferenceIndex(dge, eu, dgeGroupId, bounds)
  referenceCache.set(cacheKey, references)

  return references
}

/**
 * Baut den Referenzindex aus bereits geparsten JSON-Daten. Pur und damit
 * ohne Netz/IndexedDB testbar.
 *
 * @param {object} dge
 * @param {object} eu
 * @param {string} dgeGroupId
 * @param {object|null} [bounds]
 * @returns {{dgeGroup: object|null, dgeByCode: Map<string, object>, euByCode: Map<string, object>, boundsByCode: Map<string, object>}}
 */
export function buildReferenceIndex (
  dge,
  eu,
  dgeGroupId = DEFAULT_DGE_GROUP_ID,
  bounds = null
) {
  const group = (dge?.populationGroups ?? []).find(
    entry => entry.id === dgeGroupId
  ) ?? null
  const valuesByKey = new Map(
    (dge?.values ?? []).map(value => [
      `${value.groupId}|${value.nutrientId}`,
      value
    ])
  )
  const nutrientsByCode = new Map()

  for (const nutrient of dge?.nutrients ?? []) {
    if (!nutrient.blsCode) {
      continue
    }

    if (!nutrientsByCode.has(nutrient.blsCode)) {
      nutrientsByCode.set(nutrient.blsCode, [])
    }

    nutrientsByCode.get(nutrient.blsCode).push(nutrient)
  }

  const dgeByCode = new Map()

  for (const [code, nutrients] of nutrientsByCode) {
    const nutrient = selectDgeNutrient(nutrients, dgeGroupId, valuesByKey)

    if (!nutrient) {
      continue
    }

    const value = valuesByKey.get(`${dgeGroupId}|${nutrient.id}`)
    const reference = normalizeDgeReference(nutrient, value)

    if (reference) {
      dgeByCode.set(code, reference)
    }
  }

  const euByCode = new Map()

  for (const value of eu?.values ?? []) {
    if (!value.blsCode) {
      continue
    }

    const reference = normalizeEuReference(value)

    if (reference) {
      euByCode.set(value.blsCode, reference)
    }
  }

  const boundsByCode = new Map(
    Object.entries(bounds?.bounds ?? {})
  )

  return {dgeGroup: group, dgeByCode, euByCode, boundsByCode}
}

/**
 * Liefert DGE- und EU-Referenz für einen Anzeige-Code. Alias-Codes werden
 * einbezogen, damit z. B. VITAA (DGE) und VITA (EU) zusammenfinden.
 *
 * @param {{dgeByCode: Map<string, object>, euByCode: Map<string, object>}|null} references
 * @param {string} code
 * @returns {{dge: object|null, eu: object|null}}
 */
export function getReferencePair (references, code) {
  if (!references || !code) {
    return {dge: null, eu: null}
  }

  const codes = [code, ...(CODE_ALIASES[code] ?? [])]
  let dge = null
  let eu = null

  for (const candidate of codes) {
    if (!dge) {
      const reference = references.dgeByCode.get(candidate)

      if (reference) {
        dge = candidate === code
          ? reference
          : {...reference, approximate: true}
      }
    }

    if (!eu) {
      const reference = references.euByCode.get(candidate)

      if (reference) {
        eu = candidate === code
          ? reference
          : {...reference, approximate: true}
      }
    }
  }

  const bound = references.boundsByCode?.get(code)

  if (bound) {
    dge = applyBoundsReference(dge, bound)
  }

  return {dge, eu}
}

/**
 * Ersetzt den DGE-Einzelwert durch den kuratierten Min-/Max-Bereich.
 * `unitFactor` bleibt vom DGE-Eintrag erhalten, damit der BLS-Wert in
 * derselben Einheit ankommt wie die Grenzen.
 *
 * @param {object|null} reference
 * @param {object} bound
 * @returns {object}
 */
function applyBoundsReference (reference, bound) {
  const hasMax = Number.isFinite(bound.max)
  const min = Number.isFinite(bound.min) ? bound.min : null

  return {
    ...(reference ?? {}),
    source: 'bounds',
    label: bound.label ?? reference?.label ?? '',
    match: 'curated',
    approximate: false,
    valueKind: hasMax ? 'range' : 'number',
    min,
    max: hasMax ? bound.max : null,
    value: hasMax ? null : min,
    target: min,
    unit: bound.unit ?? reference?.unit ?? '',
    unitFactor: reference?.unitFactor ?? 1,
    note: bound.note ?? null,
    minNote: bound.minNote ?? null,
    maxNote: bound.maxNote ?? null
  }
}

/**
 * Prozent der Tagesempfehlung. Bei Bereichen zählt bewusst die Untergrenze
 * („mindestens so viel“); ohne Zahlenwert oder Einheitenfaktor gibt es
 * keinen Prozentwert.
 *
 * @param {{value: number|null}} nutrient
 * @param {{target: number|null, unitFactor: number|null}|null} reference
 * @returns {number|null}
 */
export function getReferencePercent (nutrient, reference) {
  if (!reference || !Number.isFinite(reference.target) || reference.target <= 0) {
    return null
  }

  if (nutrient?.value === null || !Number.isFinite(nutrient?.value)) {
    return null
  }

  const factor = Number.isFinite(reference.unitFactor)
    ? reference.unitFactor
    : 1

  return Math.round((nutrient.value * factor / reference.target) * 100)
}

/**
 * Status relativ zur Referenz.
 *
 * Bei echten Bereichen (min + max) zählen beide Grenzen:
 * - unter min → Unterversorgung
 * - zwischen min und max → im Ziel
 * - über max → Überschreitung
 *
 * „deutlich unter“ beginnt bei weniger als 50 % des Minimums,
 * „stark über“ bei mehr als dem Doppelten des Maximums. Bei einzelnen
 * Zielwerten gelten dieselben Prozentbänder wie bisher.
 *
 * @param {object|null} reference
 * @param {number|null} current Wert in Referenz-Einheit
 * @returns {'none'|'very-low'|'low'|'on'|'high'|'very-high'}
 */
export function getReferenceStatusKey (reference, current) {
  if (!reference || !Number.isFinite(current)) {
    return 'none'
  }

  if (isRangeReference(reference)) {
    if (current < reference.min) {
      return current / reference.min < 0.5 ? 'very-low' : 'low'
    }

    if (current > reference.max) {
      return current / reference.max > 2 ? 'very-high' : 'high'
    }

    return 'on'
  }

  if (isLowerBoundReference(reference)) {
    if (current < reference.min) {
      return current / reference.min < 0.5 ? 'very-low' : 'low'
    }

    return 'on'
  }

  if (!Number.isFinite(reference.target) || reference.target <= 0) {
    return 'none'
  }

  const percent = current / reference.target * 100

  if (percent < 50) {
    return 'very-low'
  }

  if (percent < 80) {
    return 'low'
  }

  if (percent < 120) {
    return 'on'
  }

  if (percent < 200) {
    return 'high'
  }

  return 'very-high'
}

/**
 * @param {object} reference
 * @returns {boolean}
 */
function isRangeReference (reference) {
  return reference.valueKind === 'range' &&
    Number.isFinite(reference.min) &&
    Number.isFinite(reference.max) &&
    reference.min > 0 &&
    reference.max > reference.min
}

/**
 * Untergrenze ohne belastbare Obergrenze: Ab erreichtem Minimum ist der
 * Status grün, darüber gibt es keine „zu viel“-Warnung.
 *
 * @param {object} reference
 * @returns {boolean}
 */
function isLowerBoundReference (reference) {
  return Number.isFinite(reference.min) &&
    reference.min > 0 &&
    !Number.isFinite(reference.max)
}

/**
 * Wählt bei mehreren DGE-Nährstoffen mit gleichem BLS-Code den passenden
 * Eintrag. Zink existiert z. B. dreimal (Phytatzufuhr); ohne Profil wird
 * die mittlere Phytatzufuhr verwendet.
 *
 * @param {Array<object>} nutrients
 * @param {string} groupId
 * @param {Map<string, object>} valuesByKey
 * @returns {object|null}
 */
function selectDgeNutrient (nutrients, groupId, valuesByKey) {
  const candidates = nutrients.filter(nutrient => {
    const value = valuesByKey.get(`${groupId}|${nutrient.id}`)

    return Boolean(value) && (
      value.value !== null ||
      value.min !== null ||
      value.valueText !== null
    )
  })

  if (candidates.length === 0) {
    return null
  }

  return candidates
    .slice()
    .sort((a, b) => variantRank(a) - variantRank(b))[0]
}

/**
 * @param {object} nutrient
 * @returns {number}
 */
function variantRank (nutrient) {
  if (!nutrient.variant) {
    return 0
  }

  if (nutrient.variant.kind === 'phytate') {
    if (nutrient.variant.level === 'medium') {
      return 1
    }

    if (nutrient.variant.level === 'high') {
      return 2
    }

    if (nutrient.variant.level === 'low') {
      return 3
    }
  }

  return 4
}

/**
 * @param {object} nutrient
 * @param {object|undefined} value
 * @returns {object|null}
 */
function normalizeDgeReference (nutrient, value) {
  if (!value) {
    return null
  }

  return normalizeReference({
    source: 'dge',
    label: nutrient.name,
    match: nutrient.match,
    valueKind: value.valueKind,
    value: value.value,
    min: value.min,
    max: value.max,
    operator: value.operator,
    text: value.valueText,
    unit: normalizeUnit(value.unit ?? nutrient.unit),
    unitFactor: nutrient.unitFactor,
    approximate: nutrient.match === 'approximate'
  })
}

/**
 * @param {object} value
 * @returns {object|null}
 */
function normalizeEuReference (value) {
  return normalizeReference({
    source: 'eu',
    label: value.label,
    match: value.match,
    valueKind: value.valueKind,
    value: value.value,
    min: null,
    max: null,
    operator: null,
    text: null,
    unit: normalizeUnit(value.unit),
    unitFactor: value.unitFactor,
    approximate: value.match === 'approximate'
  })
}

/**
 * @param {object} reference
 * @returns {object|null}
 */
function normalizeReference (reference) {
  if (reference.valueKind === 'none') {
    return null
  }

  const target = reference.valueKind === 'range'
    ? reference.min
    : reference.value

  if (reference.valueKind === 'text' && !reference.text) {
    return null
  }

  return {
    ...reference,
    target: Number.isFinite(target) ? target : null,
    unit: reference.unit ?? '',
    unitFactor: Number.isFinite(reference.unitFactor)
      ? reference.unitFactor
      : 1
  }
}

/**
 * Entfernt den /Tag-Zusatz und vereinheitlicht die RAE-Schreibweise.
 *
 * @param {unknown} unit
 * @returns {string}
 */
function normalizeUnit (unit) {
  if (!unit) {
    return ''
  }

  return String(unit)
    .replace(/\/Tag$/i, '')
    .replace(/[µμ]g-RAE/i, 'µg RAE')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Lädt die DGE-Datei. Netzwerk zuerst (Updates kommen an), IndexedDB als
 * Offline-Fallback. Fehler werden klar weitergereicht.
 *
 * @returns {Promise<object>}
 */
async function loadDge () {
  if (dgeData !== null) {
    return dgeData
  }

  if (dgePromise === null) {
    dgePromise = loadWithCache(DGE_URL, DGE_CACHE_KEY)
  }

  dgeData = await dgePromise

  return dgeData
}

/**
 * @returns {Promise<object>}
 */
async function loadEu () {
  if (euData !== null) {
    return euData
  }

  if (euPromise === null) {
    euPromise = loadWithCache(EU_URL, EU_CACHE_KEY)
  }

  euData = await euPromise

  return euData
}

/**
 * Kuratierte Min-/Max-Bereiche. Sie sind bewusst eine eigene Datei und
 * überschreiben nur die DGE-Spalte; die EU-NRV bleibt unverändert.
 *
 * @returns {Promise<object>}
 */
async function loadBounds () {
  if (boundsData !== null) {
    return boundsData
  }

  if (boundsPromise === null) {
    boundsPromise = loadWithCache(BOUNDS_URL, BOUNDS_CACHE_KEY)
  }

  boundsData = await boundsPromise

  return boundsData
}

/**
 * @param {string} url
 * @param {string} cacheKey
 * @returns {Promise<object>}
 */
async function loadWithCache (url, cacheKey) {
  try {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`Nutrition reference not found: ${url} (${response.status})`)
    }

    const data = await response.json()
    await catalogCache.writeCache(cacheKey, data)

    return data
  } catch (error) {
    const cached = await catalogCache.readCache(cacheKey)

    if (cached !== null) {
      return cached
    }

    throw error
  }
}
