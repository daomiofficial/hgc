/**
 * HGC Nutrition – Prüft die beiden Referenzwerte-JSONs gegen den BLS-Katalog.
 *
 * Ausführen (aus frontend/):
 *   node scripts/check-nutrition-references.mjs
 */

import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname, join} from 'node:path'

import {
  buildReferenceIndex,
  getReferencePair,
  getReferencePercent,
  getReferenceStatusKey
} from '../src/services/nutrition/nutritionReferences.js'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const dataDir = join(scriptDir, '..', 'public', 'data')

const catalog = readJson(join(dataDir, 'nutrition-nutrients.json'))
const dge = readJson(join(dataDir, 'nutrition-reference-dge.json'))
const eu = readJson(join(dataDir, 'nutrition-reference-eu-nrv.json'))
const bounds = readJson(join(dataDir, 'nutrition-reference-bounds.json'))

const catalogByCode = new Map(catalog.nutrients.map(entry => [entry.code, entry]))
const checks = []

function check (label, condition, detail = '') {
  checks.push({label, ok: Boolean(condition), detail})
}

function readJson (path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function unique (items) {
  return new Set(items).size === items.length
}

function unitBase (unit) {
  if (!unit) return null
  let value = String(unit).replaceAll('µg', 'ug').replaceAll('μg', 'ug')
  if (value.startsWith('ug-RAE') || value.startsWith('ug-rae')) return 'ug'
  if (value.startsWith('g/kg')) return 'g/kg'
  if (value.includes('/')) value = value.split('/')[0]
  value = value.trim().toLowerCase()
  if (value.startsWith('kcal')) return 'kcal'
  if (value.startsWith('kj')) return 'kJ'
  if (value.startsWith('ug')) return 'ug'
  if (value.startsWith('mg')) return 'mg'
  if (value.startsWith('g')) return 'g'
  if (value.startsWith('ml')) return 'ml'
  if (value.includes('%')) return '%'
  return value
}

const massToMicrogram = {g: 1e6, mg: 1e3, ug: 1}

function expectedUnitFactor (sourceUnit, targetUnit) {
  const source = unitBase(sourceUnit)
  const target = unitBase(targetUnit)
  if (source === null || target === null) return null

  if (massToMicrogram[source] && massToMicrogram[target]) {
    return massToMicrogram[target] / massToMicrogram[source]
  }

  if (source === target) return 1
  if (source === 'ml' && target === 'g') return 1

  return null
}

// ---- DGE ---------------------------------------------------------------

check('DGE: Meta-Schema 1', dge.meta?.schema === 1)
check('DGE: 1.209 Werte', dge.values?.length === 1209, String(dge.values?.length))
check('DGE: 28 Zielgruppen', dge.populationGroups?.length === 28, String(dge.populationGroups?.length))
check('DGE: 47 Nährstoffe', dge.nutrients?.length === 47, String(dge.nutrients?.length))
check('DGE: 43 Fußnoten', Object.keys(dge.footnotes ?? {}).length === 43, String(Object.keys(dge.footnotes ?? {}).length))
check('DGE: Meta-Counts stimmen', dge.meta?.counts?.values === dge.values.length && dge.meta?.counts?.populationGroups === dge.populationGroups.length && dge.meta?.counts?.nutrients === dge.nutrients.length)

const dgeGroupIds = new Set(dge.populationGroups.map(group => group.id))
const dgeNutrientIds = new Set(dge.nutrients.map(nutrient => nutrient.id))
check('DGE: Zielgruppen-IDs eindeutig', unique(dge.populationGroups.map(group => group.id)))
check('DGE: Nährstoff-IDs eindeutig', unique(dge.nutrients.map(nutrient => nutrient.id)))
check('DGE: keine doppelten Gruppen+Nährstoffe', unique(dge.values.map(value => `${value.groupId}|${value.nutrientId}`)))
check('DGE: alle Werte referenzieren gültige Gruppen', dge.values.every(value => dgeGroupIds.has(value.groupId)))
check('DGE: alle Werte referenzieren gültige Nährstoffe', dge.values.every(value => dgeNutrientIds.has(value.nutrientId)))
check('DGE: alle Fußnoten-IDs existieren', dge.values.every(value => value.footnoteIds.every(id => id in dge.footnotes)))
check('DGE: valueKind gültig', dge.values.every(value => ['number', 'operator', 'range', 'text', 'none'].includes(value.valueKind)))
check('DGE: valueKind passt zu den Feldern', dge.values.every(value => {
  if (value.valueKind === 'number') return value.value !== null && value.min === null && value.max === null && value.operator === null && value.valueText === null
  if (value.valueKind === 'operator') return value.value !== null && value.operator !== null && value.min === null && value.max === null && value.valueText === null
  if (value.valueKind === 'range') return value.value === null && value.min !== null && value.max !== null && value.operator === null && value.valueText === null
  if (value.valueKind === 'text') return value.value === null && value.min === null && value.max === null && value.valueText !== null && value.valueText !== '-'
  return value.value === null && value.min === null && value.max === null && (value.valueText === null || value.valueText === '-')
}))
check('DGE: jeder Wert hat genau eine Darstellung', dge.values.every(value => {
  const numeric = value.value !== null
  const range = value.min !== null || value.max !== null
  const text = value.valueText !== null
  return [numeric, range, text].filter(Boolean).length === 1 || (!numeric && !range && !text)
}))
check('DGE: valueTypes-Summe stimmt', Object.values(dge.meta?.valueTypes ?? {}).reduce((sum, count) => sum + count, 0) === dge.values.length)
check('DGE: Bereiche sind vollständig', dge.values.every(value => (value.min === null) === (value.max === null)))
check('DGE: Zahlen sind endlich', dge.values.every(value => value.value === null || Number.isFinite(value.value)))
check('DGE: Ranges sind endlich', dge.values.every(value => (value.min === null || Number.isFinite(value.min)) && (value.max === null || Number.isFinite(value.max))))
check('DGE: Wert-Einheit passt zur Nährstoff-Einheit', dge.values.every(value => {
  if (value.unit === null) return true
  const nutrient = dge.nutrients.find(entry => entry.id === value.nutrientId)
  return nutrient.units.includes(value.unit)
}))

let dgeMappingErrors = []
for (const nutrient of dge.nutrients) {
  if (nutrient.blsCode === null) continue
  const bls = catalogByCode.get(nutrient.blsCode)
  if (!bls) {
    dgeMappingErrors.push(`${nutrient.id}: BLS-Code ${nutrient.blsCode} fehlt`)
    continue
  }
  if (bls.unit !== nutrient.blsUnit) {
    dgeMappingErrors.push(`${nutrient.id}: blsUnit ${nutrient.blsUnit} != Katalog ${bls.unit}`)
  }
  const expected = expectedUnitFactor(nutrient.unit, bls.unit)
  if (expected !== nutrient.unitFactor) {
    dgeMappingErrors.push(`${nutrient.id}: unitFactor ${nutrient.unitFactor} != ${expected}`)
  }
}
check('DGE: BLS-Mapping und Einheitenfaktoren konsistent', dgeMappingErrors.length === 0, dgeMappingErrors.slice(0, 5).join('; '))

const dgeDayExact = dge.nutrients.filter(nutrient => (
  nutrient.referenceBasis === 'day' && nutrient.match === 'exact' && nutrient.blsCode !== null
))
check('DGE: direkte Tageswerte haben Einheitenfaktor', dgeDayExact.every(nutrient => Number.isFinite(nutrient.unitFactor)))

// ---- EU ----------------------------------------------------------------

check('EU: Meta-Schema 1', eu.meta?.schema === 1)
check('EU: 35 Werte', eu.values?.length === 35, String(eu.values?.length))
check('EU: Part A = 27', eu.values.filter(value => value.part === 'A').length === 27)
check('EU: Part B = 8', eu.values.filter(value => value.part === 'B').length === 8)
check('EU: IDs eindeutig', unique(eu.values.map(value => value.id)))
check('EU: alle Werte numerisch', eu.values.every(value => Number.isFinite(value.value) && value.value > 0))
check('EU: valueKind number', eu.values.every(value => value.valueKind === 'number'))
check('EU: jede Einheit gesetzt', eu.values.every(value => typeof value.unit === 'string' && value.unit.length > 0))

let euMappingErrors = []
for (const value of eu.values) {
  if (value.blsCode === null) continue
  const bls = catalogByCode.get(value.blsCode)
  if (!bls) {
    euMappingErrors.push(`${value.id}: BLS-Code ${value.blsCode} fehlt`)
    continue
  }
  if (bls.unit !== value.blsUnit) {
    euMappingErrors.push(`${value.id}: blsUnit ${value.blsUnit} != Katalog ${bls.unit}`)
  }
  const expected = expectedUnitFactor(value.unit, bls.unit)
  if (expected !== value.unitFactor) {
    euMappingErrors.push(`${value.id}: unitFactor ${value.unitFactor} != ${expected}`)
  }
}
check('EU: BLS-Mapping und Einheitenfaktoren konsistent', euMappingErrors.length === 0, euMappingErrors.slice(0, 5).join('; '))
check('EU: direkte Tageswerte haben Einheitenfaktor', eu.values.every(value => value.blsCode === null || Number.isFinite(value.unitFactor)))

// ---- Kuratierte Min-/Max-Bereiche --------------------------------------

check('Bounds: Meta-Schema 1', bounds.meta?.schema === 1)
check('Bounds: 27 Einträge', Object.keys(bounds.bounds ?? {}).length === 27, String(Object.keys(bounds.bounds ?? {}).length))
check('Bounds: alle Codes sind BLS-Codes', Object.keys(bounds.bounds ?? {}).every(code => catalogByCode.has(code)))
check('Bounds: min/max plausibel', Object.values(bounds.bounds ?? {}).every(bound => (
  Number.isFinite(bound.min) &&
  bound.min > 0 &&
  (bound.max === null || (Number.isFinite(bound.max) && bound.max > bound.min)) &&
  typeof bound.unit === 'string' &&
  bound.unit.length > 0
)))

// ---- Anzeige-Modell ----------------------------------------------------
// Dieselbe Aufbereitung, die die Mikronährstoffliste verwendet.

const referenceIndex = buildReferenceIndex(dge, eu, undefined, bounds)
const pair = code => getReferencePair(referenceIndex, code)

check('Modell: Default-Gruppe ist Männer 25–51', referenceIndex.dgeGroup?.id === 'adult-25-51-years-male')

const vitaminA = pair('VITAA')
check('Modell: Vitamin A nutzt den kuratierten Bereich', vitaminA.dge?.source === 'bounds' && vitaminA.dge?.min === 875 && vitaminA.dge?.max === 3000 && vitaminA.dge?.unit === 'µg RAE')
check('Modell: EU-Vitamin A ist als näherungsweise markiert', vitaminA.eu?.value === 800 && vitaminA.eu?.approximate === true)

const vitaminB6 = pair('VITB6')
check('Modell: Vitamin B6 rechnet µg in mg um', vitaminB6.dge?.unitFactor === 0.001 && getReferencePercent({value: 800}, vitaminB6.dge) === 53)

const zinc = pair('ZN')
check('Modell: Zink nutzt gemittelten Min/Max-Bereich', zinc.dge?.min === 12 && zinc.dge?.max === 32)

const copper = pair('CU')
check('Modell: Kupfer nutzt gemittelten Min/Max-Bereich', copper.dge?.valueKind === 'range' && copper.dge?.target === 0.9 && copper.dge?.max === 7.5)

check('Modell: Bereichsfarben richten sich nach min und max', () => {
  const reference = copper.dge

  return getReferenceStatusKey(reference, 0.4) === 'very-low' &&
    getReferenceStatusKey(reference, 0.8) === 'low' &&
    getReferenceStatusKey(reference, 1.2) === 'on' &&
    getReferenceStatusKey(reference, 8) === 'high' &&
    getReferenceStatusKey(reference, 16) === 'very-high'
})

check('Modell: Min ohne UL bleibt oben grün', () => {
  const reference = pair('VITK').dge

  return getReferenceStatusKey(reference, 40) === 'very-low' &&
    getReferenceStatusKey(reference, 60) === 'low' &&
    getReferenceStatusKey(reference, 100) === 'on' &&
    getReferenceStatusKey(reference, 500) === 'on'
})

check('Modell: EU-Einzelziel behält die Prozentbänder', () => {
  const reference = pair('VITB6').eu

  return getReferenceStatusKey(reference, 0.4) === 'very-low' &&
    getReferenceStatusKey(reference, 0.9) === 'low' &&
    getReferenceStatusKey(reference, 1.5) === 'on' &&
    getReferenceStatusKey(reference, 2) === 'high' &&
    getReferenceStatusKey(reference, 3.2) === 'very-high'
})

check('Modell: UL wird als Obergrenze erkannt', () => {
  const reference = pair('VITC').dge

  return getReferenceStatusKey(reference, 2500) === 'high' &&
    getReferenceStatusKey(reference, 4500) === 'very-high'
})

check('Modell: fehlende EU-Referenz bleibt null', pair('FOL').eu === null)
check('Modell: Prozent ohne Tageswert bleibt null', getReferencePercent({value: null}, copper.dge) === null)

// ---- Ergebnis ----------------------------------------------------------

const failed = checks.filter(entry => !entry.ok)
for (const entry of checks) {
  console.log(`${entry.ok ? 'ok  ' : 'FAIL'} ${entry.label}${entry.detail ? ` (${entry.detail})` : ''}`)
}

console.log(`\nDGE: ${dge.values.length} Werte · ${dge.populationGroups.length} Zielgruppen · ${dge.nutrients.length} Nährstoffe`)
console.log(`EU:  ${eu.values.length} Werte · ${eu.values.filter(value => value.part === 'A').length} Vitamine/Mineralstoffe · ${eu.values.filter(value => value.part === 'B').length} Energie/Nährstoffe`)

if (failed.length > 0) {
  console.error(`\n${failed.length} Prüfung(en) fehlgeschlagen.`)
  process.exitCode = 1
} else {
  console.log('\nALLE PRÜFUNGEN BESTANDEN')
}
