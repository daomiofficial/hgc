/**
 * Ad-hoc-Verifikation der v1→v2-Migration (Ernährungstagebuch).
 * Ausführen: node frontend/scripts/check-nutrition-migration.mjs
 *
 * Prüft:
 * 1. Schema 2 → 3: id (war foodId) → eigene id + foodId
 * 2. Zwei Einträge desselben Lebensmittels bekommen VERSCHIEDENE ids
 * 3. data und sync.lastSyncedData werden KONSISTENT migriert
 *    (gleicher Eintrag → gleiche id)
 * 4. Migration ist idempotent (zweiter Lauf ändert nichts)
 * 5. Andere Stores bleiben unangetastet
 * 6. Gramm-Werte und target bleiben erhalten
 * 7. Pins (foodId -> Zeitstempel) überleben data und Merge-Basis
 * 8. Optionale Portionsfelder (weighedGrams/edibleShare) bleiben erhalten
 */

import {migrateV1toV2} from '../src/migration/versions/v1-to-v2.js'
import {migrateDiary} from '../src/stores/nutrition/nutritionDiaryMigration.js'

let failures = 0

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ok   ${label}`)
  } else {
    failures++
    console.log(`  FAIL ${label}${detail ? ' → ' + detail : ''}`)
  }
}

// --- Fixture: alter Stand, zwei Einträge desselben Lebensmittels ---
const diaryV2 = {
  schema: 2,
  target: {calories: 2200, carbs: 250, protein: 150, fat: 70},
  pins: {
    'bls:C131000': 111,
    'bls:F100000': '222',
    'bls:invalid': -1,
    '': 5
  },
  recipes: {
    'recipe-1': {
      id: 'recipe-1',
      title: 'Test-Bowl',
      ingredients: [
        {foodId: 'bls:C131000', grams: 100},
        {foodId: 'bls:F100000', grams: 50}
      ],
      createdAt: 100,
      updatedAt: 200,
      updatedBy: 'dev-a'
    }
  },
  days: {
    '2026-10-23': [
      {
        id: 'bls:C131000',
        grams: 50,
        weighedGrams: 100,
        edibleShare: 50,
        updatedAt: 123,
        updatedBy: 'dev-a'
      },
      {id: 'bls:C131000', grams: 120},
      {id: 'bls:F100000', grams: 200}
    ],
    '2026-10-22': [
      {id: 'bls:C131000', grams: 80}
    ]
  }
}

const envelopeV1 = {
  schemaVersion: 1,
  data: diaryV2,
  sync: {
    deviceId: 'dev-a',
    updatedAt: 1000,
    lastSyncedAt: 1000,
    lastSyncedRevision: 3,
    lastSyncedData: JSON.parse(JSON.stringify(diaryV2)),
    lastSyncSummary: 'test'
  }
}

console.log('1) Schema-Anhebung data')
const out = migrateV1toV2(envelopeV1, {deviceId: 'dev-b', now: 2000, key: 'hgc-nutrition'})

check('envelope ist jetzt v2', out.schemaVersion === 2)
check('data.schema ist 4', out.data.schema === 4)
check('target erhalten', out.data.target.calories === 2200)
check(
  'pins normalisiert (nur positive Zeitstempel)',
  JSON.stringify(out.data.pins) === JSON.stringify({
    'bls:C131000': 111,
    'bls:F100000': 222
  }),
  JSON.stringify(out.data.pins)
)
check(
  'Rezepte bleiben beim Schema-Anheben erhalten',
  out.data.recipes['recipe-1']?.title === 'Test-Bowl' &&
  out.data.recipes['recipe-1']?.ingredients.length === 2,
  JSON.stringify(out.data.recipes)
)
check(
  'Portionsfelder erhalten',
  out.data.days['2026-10-23'][0].weighedGrams === 100 &&
  out.data.days['2026-10-23'][0].edibleShare === 50
)
check(
  'updatedAt/updatedBy erhalten',
  out.data.days['2026-10-23'][0].updatedAt === 123 &&
  out.data.days['2026-10-23'][0].updatedBy === 'dev-a'
)

const day1 = out.data.days['2026-10-23']
check('Tag 1 hat 3 Einträge', day1.length === 3)
check('Eintrag hat foodId', day1[0].foodId === 'bls:C131000')
check('Eintrag hat eigene id', typeof day1[0].id === 'string' && day1[0].id.length > 0)
check('id != foodId', day1[0].id !== day1[0].foodId)

console.log('2) Doppelte Lebensmittel → verschiedene ids')
check('Eintrag 1 und 2 unterscheiden sich', day1[0].id !== day1[1].id)
check('gleiche foodId bleibt gleich', day1[0].foodId === day1[1].foodId)
check('unterschiedliche Gramm erhalten', day1[0].grams === 50 && day1[1].grams === 120)

console.log('3) data und lastSyncedData konsistent')
const base = out.sync.lastSyncedData
check('Basis ist auch v2', base.schema === 4)
check(
  'Basis-Pins identisch zu data',
  JSON.stringify(base.pins) === JSON.stringify(out.data.pins)
)
check(
  'Basis-Rezepte identisch zu data',
  JSON.stringify(base.recipes) === JSON.stringify(out.data.recipes)
)
check('Basis Tag 1 hat 3 Einträge', base.days['2026-10-23'].length === 3)
check(
  'gleicher Eintrag → gleiche id (data vs Basis)',
  base.days['2026-10-23'][0].id === day1[0].id,
  `${base.days['2026-10-23'][0].id} vs ${day1[0].id}`
)
check('alle ids identisch zwischen data und Basis',
  JSON.stringify(out.data.days) === JSON.stringify(base.days))

console.log('4) Idempotenz')
const twice = migrateV1toV2(out, {deviceId: 'dev-b', now: 3000, key: 'hgc-nutrition'})
check('zweiter Lauf ändert data nicht', JSON.stringify(twice.data) === JSON.stringify(out.data))
check('zweiter Lauf ändert Basis nicht', JSON.stringify(twice.sync.lastSyncedData) === JSON.stringify(out.sync.lastSyncedData))

console.log('5) Fremde Stores unberührt')
const otherV1 = {
  schemaVersion: 1,
  data: {'2026-10-23': [{id: 'x1', type: 'video', count: 2}]},
  sync: null
}
const otherOut = migrateV1toV2(otherV1, {deviceId: 'dev-b', now: 2000, key: 'hgc-workout-statistics'})
check('Store-Daten unverändert', JSON.stringify(otherOut.data) === JSON.stringify(otherV1.data))
check('nur Version angehoben', otherOut.schemaVersion === 2)

console.log('6) Robustheit')
check('null-Basis bleibt null', migrateV1toV2({schemaVersion: 1, data: diaryV2, sync: null}, {key: 'hgc-nutrition'}).sync === null)
check('kaputter Eintrag ohne foodId fliegt raus',
  migrateDiary({schema: 2, days: {'2026-10-23': [{grams: 10}, {id: 'bls:X', grams: 5}]}}).days['2026-10-23'].length === 1)
check('Demo-Schema 1 → leeres Tagebuch',
  Object.keys(migrateDiary({current: {}, target: {calories: 1}}).days).length === 0)

console.log('7) Pins und optionale Portionsfelder')
const schema3 = {
  schema: 3,
  target: {calories: 1800},
  pins: {'bls:C131000': 999, 'bls:bad': 'x'},
  recipes: {
    'recipe-1': {
      id: 'recipe-1',
      title: '  Test-Bowl  ',
      ingredients: [
        {foodId: 'bls:C131000', grams: 100},
        {foodId: '', grams: 50},
        {foodId: 'bls:F100000', grams: 0}
      ]
    }
  },
  days: {
    '2026-10-23': [{
      id: 'entry-1',
      foodId: 'bls:C131000',
      grams: 42,
      weighedGrams: 70,
      edibleShare: 60,
      updatedAt: 1234,
      updatedBy: 'dev-a'
    }]
  }
}
const s3 = migrateDiary(schema3)
check('Schema 3 wird auf 4 angehoben', s3.changed === true && s3.schema === 4)
check(
  'Schema 3 Pins bleiben erhalten',
  JSON.stringify(s3.pins) === JSON.stringify({'bls:C131000': 999}),
  JSON.stringify(s3.pins)
)
check(
  'Schema 3 Rezepte werden normalisiert',
  s3.recipes['recipe-1']?.title === 'Test-Bowl' &&
  s3.recipes['recipe-1']?.ingredients.length === 1,
  JSON.stringify(s3.recipes)
)
check(
  'Rezepte als Array werden verworfen',
  Object.keys(migrateDiary({schema: 3, recipes: ['x']}).recipes).length === 0
)
check(
  'Schema 3 Portionsfelder bleiben erhalten',
  s3.days['2026-10-23'][0].weighedGrams === 70 &&
  s3.days['2026-10-23'][0].edibleShare === 60
)
check(
  'Schema 3 Tage bleiben unverändert',
  JSON.stringify(s3.days) === JSON.stringify(schema3.days)
)
check(
  'Schema 1 Pins gehen nicht verloren',
  migrateDiary({
    current: {},
    target: {calories: 1},
    pins: {'bls:X': 5}
  }).pins['bls:X'] === 5
)
check(
  'Pins als Array werden verworfen',
  Object.keys(migrateDiary({schema: 3, pins: ['x']}).pins).length === 0
)
check(
  'recent (zuletzt verwendet) bleibt beim Schema-Anheben erhalten',
  migrateDiary({schema: 3, recent: {'bls:X': 7, 'recipe:r1': 9}})
    .recent['recipe:r1'] === 9
)
check(
  'recent ohne gültige Werte wird zu einer leeren Map',
  Object.keys(migrateDiary({
    schema: 4,
    recent: {'bls:X': 'kaputt', 'bls:Y': 0}
  }).recent).length === 0
)
check(
  'Rezept-Schnellwahl bleibt beim Schema-Anheben erhalten',
  migrateDiary({
    schema: 3,
    recipeSizes: [{id: 's', grams: 250}]
  }).recipeSizes[0].grams === 250
)
check(
  'fehlende Rezept-Schnellwahl fällt auf den Standard',
  migrateDiary({schema: 4}).recipeSizes
    .map(size => size.grams)
    .join(',') === '200,300,400,500'
)

console.log('7b) Eigene Lebensmittel')
const customMigration = migrateDiary({
  schema: 3,
  customFoods: {
    'custom:a': {
      id: 'custom:a',
      nameDe: '  Hanfsamen  ',
      n: {ENERCC: 550, CHO: 'keine Zahl'},
      archived: false
    }
  }
})
check(
  'customFoods bleiben beim Schema-Anheben erhalten',
  customMigration.customFoods['custom:a']?.nameDe === 'Hanfsamen' &&
  customMigration.customFoods['custom:a']?.n.ENERCC === 550,
  JSON.stringify(customMigration.customFoods)
)
check(
  'ungültige Nährwerte werden aus customFoods entfernt',
  customMigration.customFoods['custom:a']?.n.CHO === undefined
)
check(
  'fehlende customFoods werden zu einer leeren Map',
  Object.keys(migrateDiary({schema: 3}).customFoods).length === 0
)
const invalidPortion = migrateDiary({
  schema: 2,
  days: {
    '2026-10-23': [{
      id: 'bls:X',
      grams: 10,
      weighedGrams: 0,
      edibleShare: -5,
      updatedAt: -1,
      updatedBy: ''
    }]
  }
}).days['2026-10-23'][0]
check(
  'ungültige Portions-/Sync-Felder werden verworfen',
  !('weighedGrams' in invalidPortion) &&
  !('edibleShare' in invalidPortion) &&
  !('updatedAt' in invalidPortion) &&
  !('updatedBy' in invalidPortion)
)

console.log('8) Array-Daten (andere Stores) brechen die Kette nicht')
const arrOut = migrateV1toV2({schemaVersion: 1, data: [1, 2, 3], sync: null}, {key: 'hgc-whatever'})
check('Version trotzdem angehoben', arrOut.schemaVersion === 2)
check('Array-Daten unverändert', JSON.stringify(arrOut.data) === '[1,2,3]')

console.log('')
console.log(failures === 0 ? 'ALLE PRÜFUNGEN BESTANDEN' : `${failures} FEHLGESCHLAGEN`)
process.exit(failures === 0 ? 0 : 1)
