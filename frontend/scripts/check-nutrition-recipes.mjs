/**
 * HGC Nutrition – Prüft Rezept-Suche und Rezept-Snapshots.
 * Ausführen: node scripts/check-nutrition-recipes.mjs
 */

import {
  normalizeRecipeEntryIngredients,
  normalizeRecipeIngredients,
  normalizeRecipeTitle,
  recipeEntryIngredients,
  recipeEntryScale,
  recipeTotalGrams
} from '../src/services/nutrition/nutritionRecipeModel.js'
import {
  searchRecipes,
  toRecipeSearchResult
} from '../src/services/nutrition/nutritionRecipes.js'
import {createRecipeSizes} from '../src/data/nutrition/recipeSizes.js'
import {mergeStoreData} from '../src/services/sync/mergeService.js'

let failures = 0

function check (label, condition, detail = '') {
  if (condition) {
    console.log(`  ok   ${label}`)
  } else {
    failures++
    console.log(`  FAIL ${label}${detail ? ` → ${detail}` : ''}`)
  }
}

const recipes = [
  {
    id: 'r1',
    title: 'Protein Bowl',
    ingredients: [
      {foodId: 'bls:C131000', grams: 100},
      {foodId: 'bls:F100000', grams: 50}
    ]
  },
  {
    id: 'r2',
    title: 'Bowl mit Hähnchen',
    ingredients: [{foodId: 'bls:F100000', grams: 200}]
  },
  {
    id: 'r3',
    title: 'Apfel-Kuchen',
    ingredients: [{foodId: 'bls:C131000', grams: 80}]
  },
  {
    id: 'r4',
    title: 'Bowl',
    ingredients: [{foodId: 'bls:C131000', grams: 120}]
  }
]

console.log('1) Normalisierung')
check('Titel trimmt und kollabiert Leerzeichen', normalizeRecipeTitle('  Test   Bowl  ') === 'Test Bowl')
check(
  'ungültige Zutaten werden verworfen',
  normalizeRecipeIngredients([
    {foodId: 'bls:X', grams: 10},
    {foodId: '', grams: 20},
    {foodId: 'bls:Y', grams: 0}
  ]).length === 1
)

console.log('2) Rezeptmenge')
check('Gesamtmenge summiert Zutaten', recipeTotalGrams(recipes[0]) === 150)
check('leeres Rezept hat 0 g', recipeTotalGrams({}) === 0)

console.log('3) Suche und Priorisierung')
check('leere Suche liefert alle Rezepte', searchRecipes(recipes, '').length === 4)
check('exakter Titel zuerst', searchRecipes(recipes, 'Bowl')[0].id === 'r4')
check('Präfix vor Wortpräfix', searchRecipes(recipes, 'Protein')[0].id === 'r1')
check('mehrere Wörter sind UND', searchRecipes(recipes, 'bowl hähnchen').map(r => r.id).join(',') === 'r2')
check('Umlaut-Suche funktioniert', searchRecipes(recipes, 'haehnchen')[0].id === 'r2')
check('unbekannter Titel liefert leer', searchRecipes(recipes, 'Pizza').length === 0)
check('alphabetisch bei leerer Suche', searchRecipes(recipes, '').map(r => r.title).join('|') === 'Apfel-Kuchen|Bowl|Bowl mit Hähnchen|Protein Bowl')

console.log('4) Suchresultat')
const result = toRecipeSearchResult(recipes[0])
check('Typ recipe', result.type === 'recipe')
check('ID ist präfixiert', result.id === 'recipe:r1')
check('recipeId bleibt erhalten', result.recipeId === 'r1')
check('nameDe ist der Titel', result.nameDe === 'Protein Bowl')
check('Gesamtmenge im Resultat', result.totalGrams === 150)
check('Zutatenanzahl im Resultat', result.ingredientCount === 2)

console.log('5) Tagebuch-Snapshot')
const entry = {
  type: 'recipe',
  ingredients: [
    {foodId: 'bls:C131000', grams: 100},
    {foodId: 'bls:F100000', grams: 50}
  ],
  recipeGrams: 150,
  grams: 75
}
check('halbe Menge → Faktor 0.5', recipeEntryScale(entry) === 0.5)
check(
  'Zutaten werden skaliert',
  recipeEntryIngredients(entry).map(i => i.grams).join(',') === '50,25'
)
check('0 g → Faktor 0', recipeEntryScale({...entry, grams: 0}) === 0)

console.log('6) Sync-Merge (Rezept-Map)')
const base = {
  recipes: {
    r1: {id: 'r1', title: 'Alt', ingredients: [], updatedAt: 1}
  }
}
const local = {
  recipes: {
    r1: {id: 'r1', title: 'Lokal', ingredients: [], updatedAt: 3},
    r2: {id: 'r2', title: 'Neu lokal', ingredients: [], updatedAt: 3}
  }
}
const server = {
  recipes: {
    r1: {id: 'r1', title: 'Server', ingredients: [], updatedAt: 2},
    r3: {id: 'r3', title: 'Neu server', ingredients: [], updatedAt: 2}
  }
}
const merged = mergeStoreData(base, local, server).data
check('neueres Rezept gewinnt per updatedAt', merged.recipes.r1.title === 'Lokal')
check('lokales neues Rezept bleibt', merged.recipes.r2?.title === 'Neu lokal')
check('Server-Neuheit wird übernommen', merged.recipes.r3?.title === 'Neu server')

const deleted = mergeStoreData(base, {recipes: {}}, {
  recipes: {
    r1: {id: 'r1', title: 'Server-Änderung', ingredients: [], updatedAt: 9}
  }
}).data
check('Löschen gewinnt gegen Server-Änderung', deleted.recipes.r1 === undefined)

console.log('7) Rezept-Schnellwahl (S/M/L/XL)')
const defaultSizes = createRecipeSizes()
check('vier Stufen in fester Reihenfolge', defaultSizes.map(s => s.id).join(',') === 's,m,l,xl')
check('Standardmengen 200/300/400/500', defaultSizes.map(s => s.grams).join(',') === '200,300,400,500')
check('Labels S/M/L/XL', defaultSizes.map(s => s.label).join(',') === 'S,M,L,XL')
const customSizes = createRecipeSizes([
  {id: 'l', grams: 420},
  {id: 's', grams: '150'},
  {id: 'm', grams: 0},
  {id: 'xl', grams: -10},
  {id: 'l', grams: 999}
])
check('gespeicherte Mengen werden übernommen', customSizes[0].grams === 150 && customSizes[2].grams === 420)
check('ungültige Werte fallen auf den Standard', customSizes[1].grams === 300 && customSizes[3].grams === 500)
check('doppelte IDs: erster Wert gewinnt', customSizes[2].grams === 420)
check('Mengen werden gerundet', createRecipeSizes([{id: 's', grams: 250.6}])[0].grams === 251)

console.log('8) Zutaten im Tagebuch-Eintrag')
const scaled = recipeEntryIngredients({
  type: 'recipe',
  ingredients: [
    {foodId: 'bls:A', grams: 100},
    {foodId: 'bls:B', grams: 33.333}
  ],
  recipeGrams: 200,
  grams: 100
})
check('angezeigte Zutaten sind skaliert', scaled.map(i => i.grams).join(',') === '50,16.6665')
const editedIngredients = normalizeRecipeEntryIngredients(scaled)
check('Eintrags-Zutaten werden auf 1 Dezimale gerundet', editedIngredients[1].grams === 16.7)
check('ungültige Zutaten werden verworfen', normalizeRecipeEntryIngredients([
  {foodId: '', grams: 10},
  {foodId: 'bls:A', grams: 0},
  {foodId: 'bls:B', grams: 5}
]).length === 1)
check('Gesamtmenge nach Bearbeitung = Summe', recipeTotalGrams({
  ingredients: editedIngredients
}) === 66.7)

console.log('9) Sync-Merge (Rezept-Schnellwahl)')
const sizesBase = {recipeSizes: createRecipeSizes()}
const sizesLocal = {
  recipeSizes: createRecipeSizes().map(size => (
    size.id === 's' ? {...size, grams: 250} : size
  ))
}
const sizesServer = {
  recipeSizes: createRecipeSizes().map(size => (
    size.id === 'm' ? {...size, grams: 350} : size
  ))
}
const mergedSizes = mergeStoreData(sizesBase, sizesLocal, sizesServer)
  .data.recipeSizes
check('lokale Änderung bleibt', mergedSizes.find(s => s.id === 's').grams === 250)
check('Server-Änderung wird übernommen', mergedSizes.find(s => s.id === 'm').grams === 350)
check('unveränderte Stufe bleibt Standard', mergedSizes.find(s => s.id === 'l').grams === 400)

console.log('')
console.log(failures === 0 ? 'ALLE PRÜFUNGEN BESTANDEN' : `${failures} FEHLGESCHLAGEN`)
process.exit(failures === 0 ? 0 : 1)
