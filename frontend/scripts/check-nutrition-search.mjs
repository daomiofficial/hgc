/**
 * Ad-hoc-Prüfung der Lebensmittelsuche.
 * Ausführen: node scripts/check-nutrition-search.mjs
 *
 * Prüft:
 * 1. Normalisierung (Umlaute, Akzente, Trennzeichen)
 * 2. Zustandserkennung und Filtergruppen
 * 3. Grundsuche, Komposita, Synonyme, Englisch
 * 4. Ranking (Grundlebensmittel vor Gerichten/Zutaten)
 * 5. Einschlussfilter (inkl. "ohne Angabe", "sonstige" und frittiert)
 * 6. Pins (Sortierung, Filterung, ungültige Werte)
 * 7. Zuletzt verwendet (Ranking nach Pins)
 * 8. Ergebnisform und Synonymdatei
 * 9. Mengenangabe am Ende des Suchtexts
 *
 * Die Prüfungen arbeiten gegen den echten BLS-Index. Ändert sich die
 * BLS-Tabelle, können IDs wandern; dann müssen die Erwartungen hier
 * bewusst nachgezogen werden.
 */

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
  extractState,
  normalizeText,
  searchFoods,
  STATE_FILTERS
} from '../src/services/nutrition/nutritionSearch.js'
import {
  NUTRITION_PHRASE_SYNONYMS,
  NUTRITION_SYNONYMS
} from '../src/services/nutrition/nutritionSynonyms.js'
import {parseNutritionSearchInput} from '../src/services/nutrition/nutritionSearchInput.js'

const index = JSON.parse(readFileSync(
  new URL('../public/data/nutrition-index.json', import.meta.url),
  'utf8'
))
const foods = index.foods

let checks = 0
let failures = 0

function check(label, fn) {
  try {
    fn()
    checks++
    console.log(`  ok   ${label}`)
  } catch (error) {
    failures++
    console.log(`  FAIL ${label} → ${error.message}`)
  }
}

function search(query, options) {
  return searchFoods(foods, query, options)
}

function top(query, options) {
  return search(query, options)[0]
}

function topId(query, options) {
  return top(query, options)?.id
}

function ids(hits, count = 10) {
  return hits.slice(0, count).map(food => food.id)
}

function indexOfId(hits, id) {
  return hits.findIndex(food => food.id === id)
}

function allNames(hits, count = 10) {
  return hits.slice(0, count).map(food => food.nameDe)
}

// region 1) NORMALISIERUNG
console.log('1) Normalisierung')

check('Umlaute, Bindestriche, Klammern und &', () => {
  assert.equal(
    normalizeText('Hähnchen-Flügel, gegrillt (mit Haut) & Reis'),
    'haehnchen fluegel gegrillt mit haut und reis'
  )
})

check('Akzente', () => {
  assert.equal(normalizeText('Crème brûlée'), 'creme brulee')
})

check('ß und Unterstriche', () => {
  assert.equal(normalizeText('  Weißkohl__roh  '), 'weisskohl roh')
})

check('null/undefined werden zu Leerstring', () => {
  assert.equal(normalizeText(null), '')
  assert.equal(normalizeText(undefined), '')
})
// endregion


// region 2) ZUSTAND
console.log('2) Zustand und Filtergruppen')

check('roh', () => {
  assert.deepEqual(extractState('Apfel roh'), {
    state: 'roh',
    bucket: 'roh',
    buckets: ['roh']
  })
})

check('gegrillt → gebraten', () => {
  assert.deepEqual(extractState('Hähnchen Flügel, gegrillt'), {
    state: 'gegrillt',
    bucket: 'gebraten',
    buckets: ['gebraten']
  })
})

check('frittiert gehört zu trocken gegart', () => {
  assert.deepEqual(
    extractState('Berliner/Pfannkuchen/Krapfen (Hefeteig) frittiert, ungefüllt'),
    {
      state: 'frittiert',
      bucket: 'gebraten',
      buckets: ['gebraten']
    }
  )
})

check('mehrere Zustände: letzter gewinnt fürs Badge, Filter kennt beide', () => {
  const state = extractState('Tomate gekocht, Konserve')

  assert.equal(state.state, 'Konserve')
  assert.equal(state.bucket, 'haltbar')
  assert.deepEqual(state.buckets, ['gegart', 'haltbar'])
})

check('tiefgefroren → sonstige', () => {
  assert.deepEqual(extractState('Lachs tiefgefroren'), {
    state: 'tiefgefroren',
    bucket: 'sonstige',
    buckets: ['sonstige']
  })
})

check('ohne Zustand → ohne', () => {
  assert.deepEqual(extractState('Haferbrot'), {
    state: null,
    bucket: null,
    buckets: ['ohne']
  })
})

check('Filtergruppen sind vollständig', () => {
  assert.deepEqual(
    STATE_FILTERS.map(filter => filter.value),
    ['roh', 'gegart', 'gebraten', 'haltbar', 'sonstige', 'ohne']
  )
})

check('Filterlabels unterscheiden feucht und trocken gegart', () => {
  const labels = Object.fromEntries(
    STATE_FILTERS.map(filter => [filter.value, filter.label])
  )

  assert.equal(labels.gegart, 'feucht gegart')
  assert.equal(labels.gebraten, 'trocken gegart')
})
// endregion


// region 3) GRUNDSUCHE
console.log('3) Grundsuche, Komposita, Synonyme, Englisch')

check('leere Suche ohne Pins ist leer', () => {
  assert.equal(search('').length, 0)
  assert.equal(search('   ').length, 0)
})

check('einzelnes Zeichen wird ignoriert', () => {
  assert.equal(search('a').length, 0)
})

check('unbekannter Begriff', () => {
  assert.equal(search('xyzzy').length, 0)
})

check('Groß-/Kleinschreibung und Umlaute', () => {
  assert.equal(topId('HÄHNCHEN'), 'bls:V414100')
  assert.equal(topId('haehnchen'), 'bls:V414100')
  assert.equal(topId('Haferbrot'), 'bls:B231000')
})

check('Komposita: Hähnchenflügel', () => {
  assert.equal(topId('Hähnchenflügel'), 'bls:V417100')
  assert.equal(topId('Hähnchen Flügel'), 'bls:V417100')
  assert.equal(topId('haehnchenfluegel'), 'bls:V417100')
})

check('Haferflocken: getrennte BLS-Schreibweise zuerst', () => {
  assert.equal(topId('Haferflocken'), 'bls:C133000')
  assert.equal(topId('haferflocken'), 'bls:C133000')
})

check('Katalogschreibweise: Brokkoli findet Broccoli', () => {
  assert.ok(top('Brokkoli').nameDe.includes('Broccoli'))
  assert.equal(topId('Brokkoli'), topId('Broccoli'))
})

check('Pluralformen: Beeren, Kerne und Pilze', () => {
  assert.ok(top('Blaubeeren').nameDe.includes('Heidelbeere'))
  assert.ok(top('Walnüsse').nameDe.includes('Walnuss'))
  assert.ok(top('Pfifferlinge').nameDe.includes('Pfifferling'))
  assert.ok(top('Kürbiskerne').nameDe.includes('Kürbiskern'))
})

check('Regionale Begriffe: Marillen, Karfiol und Paradeiser', () => {
  assert.ok(top('Marillen').nameDe.includes('Aprikose'))
  assert.ok(top('Karfiol').nameDe.includes('Blumenkohl'))
  assert.ok(top('Paradeiser').nameDe.includes('Tomate'))
})

check('Englische Varianten: arugula, squid und oatmeal', () => {
  assert.ok(top('arugula').nameDe.includes('Rucola'))
  assert.ok(top('squid').nameDe.includes('Tintenfisch'))
  assert.ok(top('oatmeal').nameDe.includes('Hafer Flocken'))
})

check('Kompositum mit Synonym: Hühnerbrust', () => {
  assert.equal(topId('Hühnerbrust'), 'bls:V4A6100')
  assert.equal(topId('Huehnerbrust'), 'bls:V4A6100')
})

check('Kompositum: Kartoffelschupfnudeln', () => {
  assert.equal(topId('Kartoffelschupfnudeln'), 'bls:E605000')
})

check('Englisch → Deutsch', () => {
  assert.equal(topId('chicken'), 'bls:V414100')
  assert.equal(topId('milk'), 'bls:M111200')
  assert.equal(topId('egg'), 'bls:E111100')
  assert.equal(topId('rice'), 'bls:C352000')
  assert.equal(topId('potato'), 'bls:K110100')
  assert.equal(topId('bread'), 'bls:B231000')
  assert.equal(topId('pasta'), 'bls:E401000')
})

check('Milchalternativen: Milch → Drink im BLS', () => {
  assert.equal(topId('Hafermilch'), 'bls:C660000')
  assert.equal(topId('hafermilch'), 'bls:C660000')
  assert.equal(topId('Sojamilch'), 'bls:H841100')
  assert.equal(topId('Mandelmilch'), 'bls:H800000')
  assert.equal(topId('Reismilch'), 'bls:C650000')
})

check('Milchalternativen: getrennte Schreibweise', () => {
  assert.equal(topId('Hafer Milch'), 'bls:C660000')
  assert.equal(topId('Soja Milch'), 'bls:H841100')
  assert.equal(topId('Mandel Milch'), 'bls:H800000')
})

check('Milchalternativen englisch: oat/soy/almond/rice milk', () => {
  assert.equal(topId('oat milk'), 'bls:C660000')
  assert.equal(topId('oatmilk'), 'bls:C660000')
  assert.equal(topId('soy milk'), 'bls:H841100')
  assert.equal(topId('almond milk'), 'bls:H800000')
  assert.equal(topId('rice milk'), 'bls:C650000')
})

check('Kokosmilch bleibt Kokosmilch (kein Drink-Umbau)', () => {
  assert.equal(topId('Kokosmilch'), 'bls:H154000')
  assert.equal(topId('coconut milk'), 'bls:H154000')
})
// endregion


// region 4) RANKING
console.log('4) Ranking')

check('Apfel: roh zuerst, dann geschält roh, dann gegart/haltbar', () => {
  const hits = search('Apfel')

  assert.equal(hits[0].id, 'bls:F110100')
  assert.ok(ids(hits, 6).includes('bls:F120100'))
  assert.ok(ids(hits, 6).includes('bls:F110152'))
  assert.ok(ids(hits, 6).includes('bls:F110400'))
})

check('Tomate: roh zuerst', () => {
  const hits = search('Tomate')

  assert.equal(hits[0].id, 'bls:G561100')
  assert.ok(allNames(hits, 4).every(name => name.startsWith('Tomate')))
})

check('Lachs: roh zuerst', () => {
  const hits = search('Lachs')

  assert.equal(hits[0].id, 'bls:T410100')
  assert.ok(allNames(hits, 3).every(name => name.startsWith('Lachs')))
})

check('Kartoffel: Grundkartoffel vor Schupfnudeln', () => {
  const hits = search('Kartoffel')

  assert.equal(hits[0].id, 'bls:K110100')
  assert.ok(ids(hits, 3).includes('bls:K120100'))
  assert.ok(ids(hits, 3).includes('bls:K110132'))
  assert.ok(indexOfId(hits, 'bls:K110100') < indexOfId(hits, 'bls:E605000'))
})

check('Reis: kein Preiselbeer-Treffer', () => {
  const hits = search('Reis')

  assert.equal(hits[0].id, 'bls:C352000')
  assert.ok(allNames(hits, 5).every(name => name.startsWith('Reis')))
  assert.ok(!ids(hits, 10).includes('bls:F401100'))
})

check('Milch: Grundmilch vor Buttermilch und Milchrezepten', () => {
  const hits = search('Milch')

  assert.equal(hits[0].id, 'bls:M111200')
  assert.ok(ids(hits, 10).includes('bls:M113200'))
  assert.ok(indexOfId(hits, 'bls:M111200') < indexOfId(hits, 'bls:M150000'))
  assert.ok(indexOfId(hits, 'bls:M111200') < indexOfId(hits, 'bls:B227300'))
})

check('Ei/Eier: Hühnerei zuerst', () => {
  const egg = search('Ei')
  const eggs = search('Eier')

  assert.equal(egg[0].id, 'bls:E111100')
  assert.ok(allNames(egg, 5).every(name => name.startsWith('Hühnerei')))
  assert.equal(eggs[0].id, 'bls:E111100')
})

check('Nudeln/Pasta/Spaghetti: Teigwaren zuerst', () => {
  const nudeln = search('Nudeln')

  assert.equal(nudeln[0].id, 'bls:E401000')
  assert.ok(ids(nudeln, 5).includes('bls:E401032'))
  assert.equal(topId('Pasta'), 'bls:E401000')
  assert.equal(topId('Spaghetti'), 'bls:E401000')
  assert.equal(topId('Teigwaren'), 'bls:E401000')
})

check('Brot: Brotnamen zuerst, keine zusammengesetzten Gerichte', () => {
  const hits = search('Brot')

  assert.equal(hits[0].id, 'bls:B231000')
  assert.ok(allNames(hits, 10).every(name => name.toLowerCase().includes('brot')))
  assert.ok(hits.slice(0, 10).every(food => food.group !== 'X' && food.group !== 'Y'))
})

check('Roggenbrot: Grundbrot vor Zusätzen', () => {
  const hits = search('Roggenbrot')

  assert.equal(hits[0].id, 'bls:B221000')
  assert.ok(ids(hits, 3).includes('bls:B226800'))
})

check('Hähnchen: ganze Stücke/Brust vor Innereien, keine Gerichte', () => {
  const hits = search('Hähnchen')

  assert.equal(hits[0].id, 'bls:V414100')
  assert.ok(ids(hits, 10).includes('bls:V416100'))
  assert.ok(hits.slice(0, 10).every(food => food.group !== 'X' && food.group !== 'Y'))
})

check('Hähnchen ohne Haut: mit Haut wird abgestraft', () => {
  const hits = search('Hähnchen ohne Haut')

  assert.equal(hits[0].id, 'bls:V4A6100')
  assert.ok(allNames(hits, 3).every(name => name.includes('ohne Haut')))
  assert.ok(allNames(hits, 3).every(name => !name.includes('mit Haut')))
})

check('Hähnchen mit Haut: ohne Haut wird abgestraft', () => {
  const hits = search('Hähnchen mit Haut')

  assert.ok(hits[0].nameDe.includes('mit Haut'))
  assert.ok(allNames(hits, 3).every(name => name.includes('mit Haut')))
  assert.ok(allNames(hits, 3).every(name => !name.includes('ohne Haut')))
})

check('Möhren: Karotte/Möhre zuerst', () => {
  const hits = search('Möhren')

  assert.equal(hits[0].id, 'bls:G620100')
  assert.ok(allNames(hits, 3).every(name => name.startsWith('Karotte/Möhre')))
})
// endregion


// region 5) EINSCHLUSSFILTER
console.log('5) Einschlussfilter')

check('nur roh', () => {
  const hits = search('Apfel', {includeBuckets: ['roh']})

  assert.equal(hits[0].id, 'bls:F110100')
  assert.ok(hits.every(food => food.buckets.includes('roh')))
  assert.ok(!ids(hits, 20).includes('bls:F110152'))
})

check('nur gegart', () => {
  const hits = search('Apfel', {includeBuckets: ['gegart']})

  assert.equal(hits[0].id, 'bls:F110152')
  assert.ok(hits.every(food => food.buckets.includes('gegart')))
})

check('roh oder gegart', () => {
  const hits = search('Apfel', {includeBuckets: ['roh', 'gegart']})

  assert.ok(hits.every(food => (
    food.buckets.includes('roh') || food.buckets.includes('gegart')
  )))
  assert.equal(hits[0].id, 'bls:F110100')
  assert.ok(ids(hits, 10).includes('bls:F110152'))
})

check('nur ohne Angabe', () => {
  const hits = search('Apfel', {includeBuckets: ['ohne']})

  assert.ok(hits.length > 0)
  assert.ok(hits.every(food => (
    food.buckets.length === 1 && food.buckets[0] === 'ohne'
  )))
  assert.ok(!ids(hits, 20).includes('bls:F110100'))
})

check('nur sonstige Zustände', () => {
  const hits = search('Hähnchen', {includeBuckets: ['sonstige']})

  assert.ok(hits.length > 0)
  assert.ok(hits.every(food => food.buckets.includes('sonstige')))
  assert.ok(ids(hits, 10).includes('bls:V414200'))
  assert.ok(!ids(hits, 10).includes('bls:V414100'))
})

check('trocken gegart enthält frittierte Treffer', () => {
  const hits = search('Pfannkuchen', {includeBuckets: ['gebraten']})

  assert.ok(hits.length > 0)
  assert.ok(hits.every(food => food.buckets.includes('gebraten')))
  assert.ok(hits.some(food => food.id === 'bls:D7A6000'))
})

check('leerer Einschlussfilter = keine Einschränkung', () => {
  assert.deepEqual(
    search('Apfel', {includeBuckets: []}).map(food => food.id),
    search('Apfel').map(food => food.id)
  )
})

check('Set als Filter funktioniert', () => {
  const hits = search('Apfel', {includeBuckets: new Set(['roh'])})

  assert.ok(hits.length > 0)
  assert.ok(hits.every(food => food.buckets.includes('roh')))
})

check('unbekannter Filter trifft nichts', () => {
  assert.equal(search('Apfel', {includeBuckets: ['gibt-es-nicht']}).length, 0)
})

check('Ausschlussfilter bleibt kompatibel', () => {
  const hits = search('Apfel', {excludeBuckets: ['roh']})

  assert.equal(hits[0].id, 'bls:F110152')
  assert.ok(hits.every(food => !food.buckets.includes('roh')))
})

check('Einschluss und Ausschluss kombinierbar', () => {
  const hits = search('Apfel', {
    includeBuckets: ['roh', 'gegart'],
    excludeBuckets: ['roh']
  })

  assert.ok(hits.length > 0)
  assert.ok(hits.every(food => food.buckets.includes('gegart')))
  assert.ok(hits.every(food => !food.buckets.includes('roh')))
})

check('Pins respektieren den Einschlussfilter', () => {
  const roh = search('', {
    pins: {'bls:C352000': 1},
    includeBuckets: ['roh']
  })
  const gegart = search('', {
    pins: {'bls:C352000': 1},
    includeBuckets: ['gegart']
  })

  assert.equal(roh.length, 1)
  assert.equal(roh[0].id, 'bls:C352000')
  assert.equal(gegart.length, 0)
})
// endregion


// region 6) PINS
console.log('6) Pins')

check('angeheftetes Lebensmittel steht oben', () => {
  const hits = search('Reis', {pins: {'bls:C453000': 123}})

  assert.equal(hits[0].id, 'bls:C453000')
  assert.equal(hits[0].pinned, true)
  assert.equal(hits[0].pinnedAt, 123)
  assert.equal(hits[1].id, 'bls:C352000')
})

check('leere Suche zeigt Pins nach Zeitstempel', () => {
  const hits = search('', {
    pins: {
      'bls:C453000': 123,
      'bls:E401000': 200
    }
  })

  assert.deepEqual(hits.map(food => food.id), [
    'bls:E401000',
    'bls:C453000'
  ])
})

check('Pin-Zeitstempel als String wird akzeptiert', () => {
  const hits = search('', {pins: {'bls:C453000': '123'}})

  assert.equal(hits.length, 1)
  assert.equal(hits[0].pinnedAt, 123)
})

check('unbekannte Pins werden ignoriert', () => {
  assert.equal(search('', {pins: {'bls:gibt-es-nicht': 1}}).length, 0)
})

check('ungültige Pin-Werte werden ignoriert', () => {
  assert.equal(search('', {pins: ['x']}).length, 0)
  assert.equal(search('', {pins: null}).length, 0)
  assert.equal(search('', {pins: {'bls:C352000': -1}}).length, 0)
  assert.equal(search('', {pins: {'bls:C352000': 0}}).length, 0)
  assert.equal(search('', {pins: {'bls:C352000': 'x'}}).length, 0)
})
// endregion


// region 7) ZULETZT VERWENDET
console.log('7) Zuletzt verwendet')

check('zuletzt verwendeter Treffer steht vor der normalen Relevanz', () => {
  const hits = search('Apfel', {recent: {'bls:F110400': 100}})

  assert.equal(hits[0].id, 'bls:F110400')
  assert.equal(hits[0].recent, true)
  assert.equal(hits[0].recentAt, 100)
  assert.equal(hits[1].recent, false)
})

check('Pins bleiben vor zuletzt verwendeten Treffern', () => {
  const hits = search('Apfel', {
    pins: {'bls:F110400': 50},
    recent: {'bls:F110152': 100}
  })

  assert.equal(hits[0].id, 'bls:F110400')
  assert.equal(hits[1].id, 'bls:F110152')
})

check('mehrere zuletzt verwendete: neueste zuerst', () => {
  const hits = search('Apfel', {
    recent: {
      'bls:F110400': 100,
      'bls:F110152': 200
    }
  })

  assert.deepEqual(ids(hits, 2), ['bls:F110152', 'bls:F110400'])
})

check('Nicht-Treffer werden nicht nach oben gezogen', () => {
  const hits = search('Apfel', {recent: {'bls:C352000': 999}})

  assert.ok(!ids(hits, 50).includes('bls:C352000'))
  assert.equal(hits[0].recent, false)
})

check('leere Suche bleibt die Pin-Liste', () => {
  const hits = search('', {
    pins: {'bls:C352000': 5},
    recent: {'bls:F110100': 9}
  })

  assert.deepEqual(hits.map(food => food.id), ['bls:C352000'])
})

check('recent/recentAt stehen in jedem Treffer', () => {
  const hit = top('Apfel')

  assert.equal(hit.recent, false)
  assert.equal(hit.recentAt, 0)
})
// endregion


// region 8) ERGEBNISFORM UND SYNONYME
console.log('8) Ergebnisform und Synonymdatei')

check('Treffer enthält Originalfelder plus Suchmetadaten', () => {
  const hit = top('Apfel')

  assert.equal(typeof hit.id, 'string')
  assert.equal(typeof hit.nameDe, 'string')
  assert.equal(typeof hit.nameEn, 'string')
  assert.equal(typeof hit.group, 'string')
  assert.equal(hit.state, 'roh')
  assert.equal(hit.stateBucket, 'roh')
  assert.ok(Array.isArray(hit.buckets))
  assert.equal(hit.pinned, false)
  assert.equal(hit.pinnedAt, 0)
})

check('keine doppelten Treffer', () => {
  const hits = search('Milch', {includeBuckets: ['ohne']}).slice(0, 50)
  const unique = new Set(hits.map(food => food.id))

  assert.equal(unique.size, hits.length)
})

check('Synonyme sind normalisiert, nicht leer und ohne BLS-IDs', () => {
  for (const [key, values] of Object.entries(NUTRITION_SYNONYMS)) {
    assert.equal(normalizeText(key), key, `Schlüssel "${key}"`)
    assert.ok(Array.isArray(values) && values.length > 0, `Werte für "${key}"`)

    for (const value of values) {
      assert.equal(typeof value, 'string')
      assert.ok(value.length > 0)
      assert.equal(normalizeText(value), value, `Wert "${value}"`)
      assert.ok(!value.includes('bls:'), `BLS-ID in "${value}"`)
    }
  }
})

check('mehrwortige Synonyme bleiben erhalten', () => {
  assert.deepEqual(NUTRITION_SYNONYMS.huehnerbrust, ['haehnchen brust'])
})

check('Ei-Synonyme zeigen auf Hühnerei', () => {
  assert.deepEqual(NUTRITION_SYNONYMS.ei, ['huehnerei'])
  assert.ok(NUTRITION_SYNONYMS.eier.includes('huehnerei'))
})

check('Mehrwort-Synonyme sind normalisiert und mehrteilig', () => {
  for (const [key, values] of Object.entries(NUTRITION_PHRASE_SYNONYMS)) {
    assert.equal(normalizeText(key), key, `Schlüssel "${key}"`)
    assert.ok(key.includes(' '), `Schlüssel "${key}" ist mehrteilig`)
    assert.ok(Array.isArray(values) && values.length > 0, `Werte für "${key}"`)

    for (const value of values) {
      assert.equal(typeof value, 'string')
      assert.ok(value.length > 0)
      assert.equal(normalizeText(value), value, `Wert "${value}"`)
      assert.ok(!value.includes('bls:'), `BLS-ID in "${value}"`)
    }
  }
})

check('Milch-Synonyme zeigen auf die Drink-Schreibweise', () => {
  assert.ok(NUTRITION_SYNONYMS.hafermilch.includes('haferdrink'))
  assert.ok(NUTRITION_SYNONYMS.sojamilch.includes('sojadrink'))
  assert.ok(NUTRITION_SYNONYMS.mandelmilch.includes('mandeldrink'))
  assert.ok(NUTRITION_SYNONYMS.reismilch.includes('reisdrink'))
  assert.deepEqual(NUTRITION_PHRASE_SYNONYMS['oat milk'], ['haferdrink', 'hafer drink'])
})
// endregion


// region 9) SUCHFELD-EINGABE
console.log('9) Menge im Suchfeld')

check('Zahl am Ende wird abgetrennt', () => {
  assert.deepEqual(parseNutritionSearchInput('Haferdrink 250'), {
    query: 'Haferdrink',
    amount: 250
  })
  assert.deepEqual(parseNutritionSearchInput('Haferdrink 250 g'), {
    query: 'Haferdrink',
    amount: 250
  })
  assert.deepEqual(parseNutritionSearchInput('Haferdrink 250g'), {
    query: 'Haferdrink',
    amount: 250
  })
})

check('Dezimalzahl mit Komma', () => {
  assert.deepEqual(parseNutritionSearchInput('Mandeldrink 12,5 g'), {
    query: 'Mandeldrink',
    amount: 12.5
  })
})

check('Ohne Zahl bleibt alles Suchtext', () => {
  assert.deepEqual(parseNutritionSearchInput('Haferdrink'), {
    query: 'Haferdrink',
    amount: null
  })
  assert.deepEqual(parseNutritionSearchInput(''), {
    query: '',
    amount: null
  })
})

check('Zahl im Wort (B12) ist keine Menge', () => {
  assert.deepEqual(parseNutritionSearchInput('Vitamin B12'), {
    query: 'Vitamin B12',
    amount: null
  })
})

check('Reine Zahl ohne Wörter ist keine Menge', () => {
  assert.deepEqual(parseNutritionSearchInput('250'), {
    query: '250',
    amount: null
  })
})

check('Mehrwort-Suche mit Menge bleibt erhalten', () => {
  assert.deepEqual(parseNutritionSearchInput('Hafer Milch 200 g'), {
    query: 'Hafer Milch',
    amount: 200
  })
})
// endregion

console.log('')
console.log(
  failures === 0
    ? `ALLE PRÜFUNGEN BESTANDEN (${checks})`
    : `${failures} FEHLGESCHLAGEN (${checks} bestanden)`
)
process.exit(failures === 0 ? 0 : 1)
