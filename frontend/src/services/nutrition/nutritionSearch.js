/**
 * -------------------------------------------------------------------------
 * Nutrition Search
 *
 * Beschreibung:
 * Reine, testbare Suchlogik für den BLS-Katalog. Kein Store, kein Netz,
 * keine UI – nur Daten rein, Treffer raus.
 *
 * Was die Suche leistet:
 * - Normalisierung: Groß/klein, Umlaute (ä→ae), Akzente, Trennzeichen.
 * - Wortgrenzen statt `includes`: "Reis" trifft nicht mehr "Preiselbeere".
 * - Komposita: "Hähnchenflügel" → "hähnchen" + "flügel".
 * - Synonyme aus nutritionSynonyms.js (Begriff → Begriff, keine IDs).
 * - Ranking: Grundlebensmittel vor Fertiggerichten. Kriterien sind
 *   Kapitel (X/Y = zusammengesetzte Gerichte), Wortform (Kopfwort),
 *   Verarbeitungswörter, Klammern/"mit …"-Zusätze und Zustand.
 * - Zustand: erkennt roh/gekocht/gebraten/getrocknet/… für Badges und
 *   Zustandsfilter. Kein kuratiertes BLS-ID-Ranking - das würde bei
 *   einer neuen BLS-Tabelle veralten.
 * - Pins: angepinnte Lebensmittel stehen immer oben; leere Suche liefert
 *   die Pins.
 * - Zuletzt verwendet: Treffer, die der Nutzer zuletzt eingetragen hat,
 *   stehen nach den Pins und vor der normalen Relevanz (neueste zuerst).
 *
 * Bewusst KEINE Nährwerte: die Suche arbeitet nur auf dem schlanken
 * Index (id, nameDe, nameEn, group).
 * -------------------------------------------------------------------------
 */

import {
  NUTRITION_PHRASE_SYNONYMS,
  NUTRITION_SYNONYMS
} from './nutritionSynonyms.js'

// region STATE DEFINITIONS

/**
 * Zustände, die in BLS-Namen vorkommen. `bucket` ist die grobe Gruppe
 * für den Filter, `label` der genaue Text für das Badge.
 *
 * Auch Zustände ohne eigene Zubereitungsgruppe ("tiefgefroren",
 * "mariniert", …) bekommen einen Bucket (`sonstige`), damit der
 * Einschlussfilter vollständig ist: Sobald ein Filter aktiv ist, soll
 * kein Lebensmittel unsichtbar werden, ohne dass es dafür einen Chip
 * gibt.
 */
const STATE_DEFINITIONS = Object.freeze([
  {token: 'roh', label: 'roh', bucket: 'roh'},

  // feucht gegart
  {token: 'gegart', label: 'gegart', bucket: 'gegart'},
  {token: 'gekocht', label: 'gekocht', bucket: 'gegart'},
  {token: 'geduenstet', label: 'gedünstet', bucket: 'gegart'},
  {token: 'gedaempft', label: 'gedämpft', bucket: 'gegart'},
  {token: 'druckgedaempft', label: 'druckgedämpft', bucket: 'gegart'},
  {token: 'geschmort', label: 'geschmort', bucket: 'gegart'},
  {token: 'pochiert', label: 'pochiert', bucket: 'gegart'},

  // trocken gegart (Braten, Backen, Frittieren, Grillen …)
  {token: 'gebraten', label: 'gebraten', bucket: 'gebraten'},
  {token: 'gegrillt', label: 'gegrillt', bucket: 'gebraten'},
  {token: 'gebacken', label: 'gebacken', bucket: 'gebraten'},
  {token: 'ueberbacken', label: 'überbacken', bucket: 'gebraten'},
  {token: 'geroestet', label: 'geröstet', bucket: 'gebraten'},
  {token: 'getoastet', label: 'getoastet', bucket: 'gebraten'},
  {token: 'frittiert', label: 'frittiert', bucket: 'gebraten'},

  // haltbar gemacht
  {token: 'getrocknet', label: 'getrocknet', bucket: 'haltbar'},
  {token: 'konserve', label: 'Konserve', bucket: 'haltbar'},
  {token: 'geraeuchert', label: 'geräuchert', bucket: 'haltbar'},
  {token: 'eingelegt', label: 'eingelegt', bucket: 'haltbar'},
  {token: 'fermentiert', label: 'fermentiert', bucket: 'haltbar'},

  // Zustand vorhanden, aber keiner der Hauptgruppen zugeordnet
  {token: 'tiefgefroren', label: 'tiefgefroren', bucket: 'sonstige'},
  {token: 'gefroren', label: 'tiefgefroren', bucket: 'sonstige'},
  {token: 'tk', label: 'TK', bucket: 'sonstige'},
  {token: 'aufgetaut', label: 'aufgetaut', bucket: 'sonstige'},
  {token: 'mariniert', label: 'mariniert', bucket: 'sonstige'},
  {token: 'instant', label: 'instant', bucket: 'sonstige'}
])

const STATE_BY_TOKEN = new Map(
  STATE_DEFINITIONS.map(definition => [definition.token, definition])
)

const STATE_TOKENS = new Set(STATE_BY_TOKEN.keys())

/**
 * Filtergruppen für die UI. Es sind EINSCHLUSS-Filter: Wer "roh"
 * auswählt, sieht nur rohe Lebensmittel. Keine Auswahl = alle anzeigen.
 *
 * "ohne" ist die Gruppe für Lebensmittel, deren Name keinen Zustand
 * nennt (3.401 von 7.140). Sie werden nur angezeigt, wenn "ohne Angabe"
 * ausgewählt ist oder gar kein Filter aktiv ist.
 */
export const STATE_FILTERS = Object.freeze([
  {
    value: 'roh',
    label: 'roh',
    description: 'Nur rohe Lebensmittel anzeigen'
  },
  {
    value: 'gegart',
    label: 'feucht gegart',
    description: 'Nur mit Wasser, Dampf oder im eigenen Saft gegarte Lebensmittel anzeigen (gekocht, gedünstet, gedämpft, geschmort, pochiert)'
  },
  {
    value: 'gebraten',
    label: 'trocken gegart',
    description: 'Nur mit trockener Hitze oder Fett gegarte Lebensmittel anzeigen (gebraten, gebacken, frittiert, gegrillt, überbacken, geröstet, getoastet)'
  },
  {
    value: 'haltbar',
    label: 'haltbar',
    description: 'Nur getrocknete, eingelegte, geräucherte oder fermentierte Lebensmittel anzeigen'
  },
  {
    value: 'sonstige',
    label: 'sonstige',
    description: 'Nur tiefgefrorene, marinierte, aufgetaute oder Instant-Lebensmittel anzeigen'
  },
  {
    value: 'ohne',
    label: 'ohne Angabe',
    description: 'Nur Lebensmittel ohne Zustandsangabe anzeigen'
  }
])

// endregion


// region QUERY / HEAD WORD LISTS

/**
 * Füllwörter, die in einer Suchanfrage nichts unterscheiden. "mit" und
 * "ohne" bleiben absichtlich drin: Sie sind in BLS-Namen bedeutsam
 * ("mit Haut", "ohne Haut").
 */
const QUERY_STOPWORDS = new Set([
  'und',
  'im',
  'in',
  'von',
  'zu',
  'der',
  'die',
  'das',
  'den',
  'dem',
  'des',
  'fuer',
  'pro',
  'je',
  'ca',
  'etwa',
  'als',
  'aus',
  'auf',
  'bei',
  'nach',
  'vor',
  'oder',
  'sowie',
  'am',
  'an'
])

/** Wörter, die beim Kopfwort nicht zählen (Eigenschaften, keine Substanz). */
const HEAD_QUALIFIERS = new Set([
  'poliert',
  'unpoliert',
  'parboiled',
  'geschaelt',
  'ungeschaelt',
  'entbeint',
  'ausgeloest',
  'eifrei',
  'eihaltig',
  'glutenfrei',
  'laktosefrei',
  'fettfrei',
  'zuckerfrei',
  'salzfrei',
  'alkoholfrei',
  'koffeinfrei',
  'vollkorn',
  'mager',
  'fett',
  'fettarm',
  'fettreduziert',
  'vollfett',
  'frisch',
  'natur',
  'klassisch',
  'klassische',
  'ganz',
  'ganze',
  'ganzer',
  'ganzes',
  'diverse',
  'verschiedene',
  'sorten',
  'mind',
  'mindestens',
  'max',
  'hoechstens',
  'i',
  'tr',
  's',
  'xi',
  'x'
])

/**
 * Verarbeitungswörter, die ein Grundlebensmittel zur Zutat machen.
 * Geprüft wird am Wortende (deutsche Komposita haben den Kopf hinten):
 * "milchpulver" endet auf "pulver", "apfelsaft" auf "saft".
 */
const PROCESS_PENALTIES = Object.freeze([
  ['pulver', 2],
  ['instant', 2],
  ['trockenprodukt', 2],
  ['fertiggericht', 2],
  ['chips', 1.5],
  ['sticks', 1.5],
  ['waffel', 1],
  ['waffeln', 1],
  ['mehl', 1.2],
  ['griess', 1.2],
  ['staerke', 1.2],
  ['saft', 1.2],
  ['essig', 1.2],
  ['wein', 1.2],
  ['likoer', 1.2],
  ['ketchup', 1.5],
  ['mark', 1],
  ['pueree', 1.2],
  ['puree', 1.2],
  ['suppe', 1.5],
  ['sauce', 1.5],
  ['sosse', 1.5],
  ['salat', 1],
  ['auflauf', 1.5],
  ['gratin', 1.5],
  ['fertig', 1.5],
  ['zubereitung', 1],
  ['gericht', 1],
  ['snack', 1],
  ['riegel', 1.2],
  ['keks', 1],
  ['kuchen', 1.5],
  ['torte', 1.5],
  ['gebaeck', 1.5],
  ['brotaufstrich', 1.5],
  ['aufstrich', 1.2],
  ['mus', 1],
  ['kompott', 1],
  ['konfituere', 1.2],
  ['marmelade', 1.2],
  ['schokolade', 1.5],
  ['wurst', 1.5],
  ['drink', 1],
  ['getraenk', 1],
  ['konserve', 0.8]
])

/** Dasselbe für englische Namen (die Suche findet auch nameEn). */
const PROCESS_PENALTIES_EN = Object.freeze([
  ['powder', 2],
  ['instant', 2],
  ['chips', 1.5],
  ['flour', 1.2],
  ['juice', 1.2],
  ['wine', 1.2],
  ['vinegar', 1.2],
  ['ketchup', 1.5],
  ['sauce', 1.5],
  ['soup', 1.5],
  ['salad', 1],
  ['casserole', 1.5],
  ['cake', 1.5],
  ['chocolate', 1.5],
  ['sausage', 1.5],
  ['drink', 1],
  ['beverage', 1]
])

/** Wörter, die beim "Zutaten-Zuschlag" nicht als Zutat gelten. */
const INGREDIENT_EXEMPT = new Set(['mit', 'ohne'])

/** Innereien: bei "Hähnchen" sollen Brust/Keule vor Herz/Leber stehen. */
const OFFAL_WORDS = Object.freeze([
  'herz',
  'leber',
  'magen',
  'niere',
  'lunge',
  'hirn',
  'zunge',
  'innereien',
  'kutteln',
  'bries',
  'milz',
  'darm'
])

// endregion


// region CACHE

const corpusCache = new WeakMap()
const splitCache = new WeakMap()
// Leichtgewichtige ID->Food-Map nur für die Pin-/Leer-Suche (ohne Corpus).
const foodsByIdCache = new WeakMap()
// Pro Index-Array gecachte Meta-Objekte der angepinnten Foods.
const pinnedMetaCache = new WeakMap()

// endregion


// region NORMALIZATION

/**
 * Vereinheitlicht Text für den Vergleich.
 *
 * Umlaute werden VOR der Akzent-Entfernung zu ae/oe/ue/ss. Dadurch
 * treffen sich "Hähnchen" und "haehnchen" – sonst würde NFD aus "ä"
 * ein "a" machen und die deutsche Ersatzschreibweise nicht passen.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' und ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Zerlegt Text in Wörter.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function tokenize(value) {
  return normalizeText(value).split(' ').filter(Boolean)
}

// endregion


// region STATE EXTRACTION

/**
 * Liest den Zustand aus einem Namen.
 *
 * Mehrere Zustände sind möglich ("Kartoffel gekocht, Konserve"). Das
 * Badge zeigt den letzten (BLS hängt die Zubereitung meist hinten an),
 * der Filter kennt alle Gruppen.
 *
 * @param {string} name
 * @returns {{state: string|null, bucket: string|null, buckets: string[]}}
 */
export function extractState(name) {
  const tokens = tokenize(name).filter(token => token.length >= 2)
  const states = findStates(tokens)

  if (states.length === 0) {
    return {
      state: null,
      bucket: null,
      buckets: ['ohne']
    }
  }

  const buckets = [...new Set(
    states.map(definition => definition.bucket).filter(Boolean)
  )]

  const lastWithBucket = [...states]
    .reverse()
    .find(definition => definition.bucket)

  return {
    state: states[states.length - 1].label,
    bucket: lastWithBucket?.bucket ?? null,
    buckets
  }
}

/**
 * @param {string[]} tokens
 * @returns {Array<{token: string, label: string, bucket: string|null}>}
 */
function findStates(tokens) {
  const found = []
  const seen = new Set()

  for (const token of tokens) {
    const definition = STATE_BY_TOKEN.get(token)

    if (!definition || seen.has(definition.label)) {
      continue
    }

    seen.add(definition.label)
    found.push(definition)
  }

  return found
}

// endregion


// region CORPUS

/**
 * Baut (einmal pro Index-Array) die Suchmetadaten auf.
 *
 * @param {Array<object>} foods
 * @returns {{entries: Array<object>, byId: Map<string, object>, vocabulary: Set<string>}}
 */
function getCorpus(foods) {
  if (!Array.isArray(foods)) {
    return {entries: [], byId: new Map(), vocabulary: new Set()}
  }

  const cached = corpusCache.get(foods)

  if (cached) {
    return cached
  }

  const entries = foods.map(createMeta)
  const vocabulary = new Set()
  const byId = new Map()

  for (const meta of entries) {
    byId.set(meta.food.id, meta)

    for (const token of meta.tokensDe) {
      if (token.length >= 3) {
        vocabulary.add(token)
      }
    }

    for (const token of meta.tokensEn) {
      if (token.length >= 3) {
        vocabulary.add(token)
      }
    }
  }

  const corpus = {entries, byId, vocabulary}

  corpusCache.set(foods, corpus)

  return corpus
}

/**
 * Baut den vollständigen Such-Corpus im Voraus auf (im Web Worker beim
 * Prewarm, damit die erste echte Suche nicht mehr ~450 ms Corpus-Bau zahlt).
 *
 * @param {Array<object>} foods
 * @returns {number} Anzahl der Einträge
 */
export function warmSearchCorpus(foods) {
  return getCorpus(foods).entries.length
}

/**
 * Schlanke ID->Food-Referenz für leere Suchen (Pins/Rezepte), ohne
 * Tokenisierung oder Corpus-Aufbau.
 *
 * @param {Array<object>} foods
 * @returns {Map<string, object>}
 */
function getFoodsById(foods) {
  if (!Array.isArray(foods)) {
    return new Map()
  }

  const cached = foodsByIdCache.get(foods)

  if (cached) {
    return cached
  }

  const byId = new Map()

  for (const food of foods) {
    if (food?.id) {
      byId.set(food.id, food)
    }
  }

  foodsByIdCache.set(foods, byId)

  return byId
}

function getPinnedMetaCache(foods) {
  if (!Array.isArray(foods)) {
    return new Map()
  }

  let cache = pinnedMetaCache.get(foods)

  if (!cache) {
    cache = new Map()
    pinnedMetaCache.set(foods, cache)
  }

  return cache
}

/**
 * @param {object} food
 * @returns {object}
 */
function createMeta(food) {
  const nameDe = String(food.nameDe ?? '')
  const nameEn = String(food.nameEn ?? '')
  const tokensDe = tokenize(nameDe).filter(token => token.length >= 2)
  const tokensEn = tokenize(nameEn).filter(token => token.length >= 2)
  const state = extractState(nameDe)
  const coreText = coreOf(nameDe)
  const coreTokens = new Set(
    tokenize(coreText).filter(token => token.length >= 2)
  )
  const headTokens = tokenize(coreText).filter(token => (
    token.length >= 2 &&
    !/^\d+$/.test(token) &&
    !HEAD_QUALIFIERS.has(token) &&
    !STATE_TOKENS.has(token)
  ))

  return {
    food,
    nameDe,
    nameEn,
    normDe: normalizeText(nameDe),
    normEn: normalizeText(nameEn),
    tokensDe,
    tokensEn,
    firstToken: tokensDe[0] ?? null,
    head: headTokens[headTokens.length - 1] ?? null,
    coreTokens,
    state: state.state,
    stateBucket: state.bucket,
    buckets: state.buckets,
    commaCount: (nameDe.match(/,/g) ?? []).length,
    hasParenthesis: nameDe.includes('('),
    wordCount: tokensDe.length,
    nameLength: nameDe.length,
    group: String(food.group ?? '')
  }
}

/**
 * Der "Kern" eines Namens: alles vor Klammer, Komma oder einer
 * Zutaten-/Zubereitungsphrase ("mit", "ohne", "aus", …).
 *
 * @param {string} name
 * @returns {string}
 */
function coreOf(name) {
  const cut = name.search(
    /[,(]|\s+(?:mit|ohne|in|im|von|aus|auf)\s+/i
  )

  return cut === -1 ? name : name.slice(0, cut)
}

// endregion


// region COMPOUND SPLITTING

/**
 * Zerlegt ein langes Wort an bekannten Wörtern (max. 3 Teile).
 * "haehnchenfluegel" → ["haehnchen", "fluegel"].
 *
 * Nur für Suchwörter, nicht für jeden Katalogeintrag: Der Wortschatz
 * kommt aus allen Namen und ist damit datengetrieben.
 *
 * @param {string} token
 * @param {Set<string>} vocabulary
 * @returns {string[]}
 */
function splitCompound(token, vocabulary) {
  if (token.length < 6 || vocabulary.has(token)) {
    return [token]
  }

  let cache = splitCache.get(vocabulary)

  if (!cache) {
    cache = new Map()
    splitCache.set(vocabulary, cache)
  }

  if (cache.has(token)) {
    return cache.get(token)
  }

  const memo = new Map()
  const minPart = 3
  const maxParts = 3

  function solve(start, partsLeft) {
    if (start === token.length) {
      return []
    }

    if (partsLeft === 0) {
      return null
    }

    const key = `${start}:${partsLeft}`

    if (memo.has(key)) {
      return memo.get(key)
    }

    let best = null

    for (let end = start + minPart; end <= token.length; end++) {
      const part = token.slice(start, end)

      if (!vocabulary.has(part)) {
        continue
      }

      const rest = solve(end, partsLeft - 1)

      if (rest === null) {
        continue
      }

      const candidate = [part, ...rest]

      if (best === null || candidate.length < best.length) {
        best = candidate
      }
    }

    memo.set(key, best)

    return best
  }

  const parts = solve(0, maxParts)
  const result = parts && parts.length > 1 ? parts : [token]

  cache.set(token, result)

  return result
}

// endregion


// region QUERY GROUPS

/**
 * Wandelt eine Anfrage in Gruppen um.
 *
 * Jede Gruppe ist eine ODER-Liste von Alternativen; jede Alternative
 * ist eine UND-Liste von Wörtern. Beispiel:
 *
 *   "hähnchenflügel" → [
 *     ["haehnchenfluegel"],
 *     ["haehnchen", "fluegel"]
 *   ]
 *
 * "huehnerbrust" → [
 *   ["huehnerbrust"],
 *   ["haehnchen", "brust"]      (aus den Synonymen)
 * ]
 *
 * Mehrwort-Synonyme werden vor der Einzelwort-Zuordnung geprüft:
 * "oat milk" ergibt EINE Gruppe, die auch auf "haferdrink" passt. Sonst
 * würden "oat" und "milk" getrennt gesucht und nie zusammenpassen.
 *
 * @param {string} query
 * @param {Set<string>} vocabulary
 * @returns {string[][][]}
 */
function buildQueryGroups(query, vocabulary) {
  const rawTokens = tokenize(query).filter(token => (
    token.length >= 2 && !QUERY_STOPWORDS.has(token)
  ))

  const groups = []
  let index = 0

  while (index < rawTokens.length) {
    const phrase = findPhrase(rawTokens, index)

    if (phrase) {
      const alternatives = new Map()

      addAlternative(alternatives, phrase.parts)

      for (const synonym of NUTRITION_PHRASE_SYNONYMS[phrase.key] ?? []) {
        const parts = synonym.split(' ').filter(Boolean)

        if (parts.length > 0) {
          addAlternative(alternatives, parts)
        }
      }

      groups.push([...alternatives.values()])
      index += phrase.parts.length
      continue
    }

    groups.push(buildTokenGroup(rawTokens[index], vocabulary))
    index++
  }

  return groups
}

/** Längste Wortfolge, für die ein Mehrwort-Synonym existiert. */
const MAX_PHRASE_TOKENS = 3

/**
 * Sucht am aktuellen Wortindex das längste bekannte Mehrwort-Synonym.
 *
 * @param {string[]} tokens
 * @param {number} start
 * @returns {{key: string, parts: string[]}|null}
 */
function findPhrase(tokens, start) {
  const maxLength = Math.min(MAX_PHRASE_TOKENS, tokens.length - start)

  for (let length = maxLength; length >= 2; length--) {
    const parts = tokens.slice(start, start + length)
    const key = parts.join(' ')

    if (Object.prototype.hasOwnProperty.call(NUTRITION_PHRASE_SYNONYMS, key)) {
      return {key, parts}
    }
  }

  return null
}

/**
 * ODER-Alternativen für ein einzelnes Suchwort (Original, Synonyme,
 * zerlegtes Kompositum).
 *
 * @param {string} token
 * @param {Set<string>} vocabulary
 * @returns {string[][]}
 */
function buildTokenGroup(token, vocabulary) {
  const alternatives = new Map()

  addAlternative(alternatives, [token])

  for (const synonym of NUTRITION_SYNONYMS[token] ?? []) {
    const parts = synonym.split(' ').filter(Boolean)

    if (parts.length > 0) {
      addAlternative(alternatives, parts)
    }
  }

  const split = splitCompound(token, vocabulary)

  if (split.length > 1) {
    addAlternative(alternatives, split)
  }

  return [...alternatives.values()]
}

/**
 * @param {Map<string, string[]>} alternatives
 * @param {string[]} parts
 */
function addAlternative(alternatives, parts) {
  alternatives.set(parts.join(' '), parts)
}

// endregion


// region MATCHING

/**
 * Bewertet einen Treffer eines Suchworts in einem Lebensmittelnamen.
 *
 * - exakt: 4
 * - Endung (Kopfwort): 3.2 – "Haferbrot" trifft "Brot"
 * - Anfang (Bestimmungswort): 2.2 – "Tomatenketchup" trifft "Tomate"
 *
 * Bewusst KEIN beliebiges `includes`: Sonst träfe "Reis" wieder
 * "Preiselbeere".
 *
 * @param {string} token
 * @param {string} queryToken
 * @returns {number}
 */
function tokenScore(token, queryToken) {
  if (token === queryToken) {
    return 4
  }

  if (queryToken.length >= 2 && token.endsWith(queryToken)) {
    return 3.2
  }

  if (queryToken.length >= 3 && token.startsWith(queryToken)) {
    return 2.2
  }

  return 0
}

/**
 * Prüft eine Alternative (UND-Liste) gegen ein Lebensmittel.
 *
 * @param {string[]} parts
 * @param {object} meta
 * @returns {{score: number, parts: string[]}|null}
 */
function matchAlternative(parts, meta) {
  let score = 0
  let startBonus = false
  let firstBonus = false
  let headBonus = false

  for (const part of parts) {
    const match = bestTokenMatch(part, meta)

    if (!match) {
      return null
    }

    score += match.score

    if (isNameStart(meta, part)) {
      startBonus = true
    }

    if (meta.firstToken === part) {
      firstBonus = true
    }

    if (isHeadMatch(meta.head, part)) {
      headBonus = true
    }
  }

  if (startBonus) {
    score += 0.5
  }

  if (firstBonus) {
    score += 1
  }

  if (headBonus) {
    score += 1.5
  }

  return {score, parts}
}

/**
 * Bestes Token im deutschen Namen, danach (schwächer) im englischen.
 *
 * @param {string} queryToken
 * @param {object} meta
 * @returns {{score: number, token: string}|null}
 */
function bestTokenMatch(queryToken, meta) {
  let best = null

  for (const token of meta.tokensDe) {
    const score = tokenScore(token, queryToken)

    if (score > 0 && (!best || score > best.score)) {
      best = {score, token}
    }
  }

  for (const token of meta.tokensEn) {
    const score = tokenScore(token, queryToken) - 1.5

    if (score > 0 && (!best || score > best.score)) {
      best = {score, token}
    }
  }

  return best
}

/**
 * Steht das Wort am Namensanfang? "Brotfrucht" ist kein Anfangstreffer
 * für "Brot", "Brot roh" schon.
 *
 * @param {object} meta
 * @param {string} part
 * @returns {boolean}
 */
function isNameStart(meta, part) {
  return meta.normDe === part ||
    meta.normDe.startsWith(`${part} `) ||
    meta.normDe.startsWith(`${part}/`) ||
    meta.normDe.startsWith(`${part},`)
}

/**
 * Ist das Wort das Kopfwort (oder dessen Ende)? "Haferbrot" ist ein
 * Brot, "Brotfrucht" nicht.
 *
 * @param {string|null} head
 * @param {string} part
 * @returns {boolean}
 */
function isHeadMatch(head, part) {
  if (!head) {
    return false
  }

  return head === part || (part.length >= 2 && head.endsWith(part))
}

// endregion


// region PENALTIES

/**
 * Zuschlag, wenn ein Suchwort nur in der Zutatenliste steht.
 *
 * "Roggenbrot mit Milch" soll bei "Milch" nicht oben stehen. Steht das
 * Wort auch im Kern ("Hähnchen Flügel, mit Haut"), gibt es keinen oder
 * nur einen kleinen Abzug.
 *
 * @param {string[]} parts
 * @param {object} meta
 * @returns {number}
 */
function ingredientPenalty(parts, meta) {
  const relevant = parts.filter(part => (
    !STATE_TOKENS.has(part) && !INGREDIENT_EXEMPT.has(part)
  ))

  if (relevant.length === 0) {
    return 0
  }

  const onlyOutside = relevant.filter(part => !matchesCore(part, meta))

  if (onlyOutside.length === 0) {
    return 0
  }

  if (onlyOutside.length === relevant.length) {
    return 3
  }

  return onlyOutside.length * 0.75
}

/**
 * @param {string} part
 * @param {object} meta
 * @returns {boolean}
 */
function matchesCore(part, meta) {
  for (const token of meta.coreTokens) {
    if (tokenScore(token, part) > 0) {
      return true
    }
  }

  return false
}

/**
 * Abzug für Verarbeitungswörter ("Pulver", "Saft", "Chips", …).
 *
 * @param {object} meta
 * @returns {number}
 */
function processPenalty(meta) {
  let penalty = 0

  for (const [word, value] of PROCESS_PENALTIES) {
    if (meta.tokensDe.some(token => token.endsWith(word))) {
      penalty += value
    }
  }

  for (const [word, value] of PROCESS_PENALTIES_EN) {
    if (meta.tokensEn.some(token => token.endsWith(word))) {
      penalty += value
    }
  }

  return Math.min(6, penalty)
}

/**
 * Kapitel X/Y sind laut BLS zusammengesetzte Gerichte. Sie sollen bei
 * einer Suche nach einer Zutat nicht vor dem Grundlebensmittel stehen.
 *
 * @param {object} meta
 * @returns {number}
 */
function chapterPenalty(meta) {
  if (meta.group === 'X' || meta.group === 'Y') {
    return 6
  }

  // Dauergebäck (D) ist oft Gebäck/Dessert, kein Grundnahrungsmittel.
  return meta.group === 'D' ? 0.5 : 0
}

/**
 * \"mit Haut\" und \"ohne Haut\" sind Gegensätze. Ohne diese Regel würde
 * \"Hähnchen ohne Haut\" auch Fleisch mit Haut treffen, sobald im Namen
 * irgendwo \"ohne\" (z. B. \"ohne Fett\") steht.
 *
 * @param {string} queryNorm
 * @param {object} meta
 * @returns {number}
 */
function phrasePenalty(queryNorm, meta) {
  if (queryNorm.includes('ohne haut')) {
    if (meta.normDe.includes('ohne haut')) {
      return 0
    }

    return meta.normDe.includes('mit haut') ? 6 : 1
  }

  if (queryNorm.includes('mit haut')) {
    if (meta.normDe.includes('mit haut')) {
      return 0
    }

    return meta.normDe.includes('ohne haut') ? 6 : 1
  }

  return 0
}

/**
 * Kleiner Abzug für Innereien. Die Suche bleibt rein begrifflich – es
 * gibt keine kuratierte BLS-ID-Liste, die bei einer neuen Tabelle
 * veralten würde.
 *
 * @param {object} meta
 * @returns {number}
 */
function offalPenalty(meta) {
  const hasOffal = meta.tokensDe.some(token => (
    OFFAL_WORDS.some(word => token.endsWith(word))
  ))

  return hasOffal ? 0.8 : 0
}

/**
 * @param {object} meta
 * @returns {number}
 */
function shapePenalty(meta) {
  return meta.commaCount * 0.35 +
    (meta.hasParenthesis ? 0.5 : 0) +
    Math.max(0, meta.wordCount - 3) * 0.1 +
    meta.nameLength * 0.01
}

// endregion


// region SEARCH

/**
 * Leere Suche: nur Pins (nach Zeitstempel), ohne den ~7.140er-Corpus
 * aufzubauen. Wird von `searchFoods` und dem Store für Fokus/leere Eingabe
 * genutzt.
 *
 * @param {Array<object>} foods
 * @param {{
 *   pins?: Object<string, number>,
 *   recent?: Object<string, number>,
 *   includeBuckets?: string[],
 *   excludeBuckets?: string[]
 * }} [options]
 * @returns {Array<object>}
 */
export function searchPinnedFoods(foods, options = {}) {
  return getPinnedResults(
    foods,
    normalizePins(options.pins),
    normalizeBuckets(options.includeBuckets),
    normalizeBuckets(options.excludeBuckets),
    normalizePins(options.recent)
  )
}

/**
 * Sucht Lebensmittel.
 *
 * @param {Array<object>} foods Schlanker Index (id, nameDe, nameEn, group)
 * @param {string} query
 * @param {{
 *   pins?: Object<string, number>,
 *   recent?: Object<string, number>,
 *   includeBuckets?: string[],
 *   excludeBuckets?: string[]
 * }} [options] `includeBuckets` ist der Normalfall (leer = alle).
 *   `excludeBuckets` bleibt für Aufrufer/Tests erhalten.
 * @returns {Array<object>} Treffer mit `state`, `stateBucket`, `buckets`,
 *   `pinned`, `pinnedAt`, `recent` und `recentAt`; sortiert (Pins zuerst,
 *   dann zuletzt verwendete).
 */
export function searchFoods(foods, query, options = {}) {
  const pins = normalizePins(options.pins)
  const recent = normalizePins(options.recent)
  const included = normalizeBuckets(options.includeBuckets)
  const excluded = normalizeBuckets(options.excludeBuckets)
  const trimmed = String(query ?? '').trim()

  // Leere Suche: die Pins sind die Liste – früh raus, bevor irgendein
  // Such-Corpus gebaut wird.
  if (trimmed === '') {
    return getPinnedResults(foods, pins, included, excluded, recent)
  }

  const corpus = getCorpus(foods)
  const groups = buildQueryGroups(trimmed, corpus.vocabulary)

  if (groups.length === 0) {
    return []
  }

  const queryNorm = normalizeText(trimmed)
  const results = []

  for (const meta of corpus.entries) {
    if (!matchesBuckets(meta, included, excluded)) {
      continue
    }

    let score = 0
    let matchedParts = []
    let matchesAll = true

    for (const group of groups) {
      let best = null

      for (const alternative of group) {
        const match = matchAlternative(alternative, meta)

        if (match && (!best || match.score > best.score)) {
          best = match
        }
      }

      if (!best) {
        matchesAll = false
        break
      }

      score += best.score
      matchedParts = matchedParts.concat(best.parts)
    }

    if (!matchesAll) {
      continue
    }

    score -= ingredientPenalty(matchedParts, meta)
    score -= processPenalty(meta)
    score -= chapterPenalty(meta)
    score -= phrasePenalty(queryNorm, meta)
    score -= offalPenalty(meta)
    score -= shapePenalty(meta)

    if (meta.buckets.includes('roh')) {
      score += 0.5
    }

    if (meta.normDe === queryNorm) {
      score += 2
    }

    const pinnedAt = pins[meta.food.id] ?? 0
    const recentAt = recent[meta.food.id] ?? 0

    results.push({
      meta,
      score,
      pinned: pinnedAt > 0,
      pinnedAt,
      recentAt
    })
  }

  results.sort(compareResults)

  return results.map(result => (
    toResult(result.meta, result.pinnedAt, result.recentAt)
  ))
}

/**
 * Pin-Liste ohne Voll-Corpus: nutzt eine leichte ID->Food-Map und baut
 * Metadaten nur für tatsächlich angepinnte IDs.
 *
 * @param {Array<object>} foods
 * @param {Object<string, number>} pins
 * @param {Set<string>} included
 * @param {Set<string>} excluded
 * @param {Object<string, number>} recent
 * @returns {Array<object>}
 */
function getPinnedResults(foods, pins, included, excluded, recent) {
  const foodsById = getFoodsById(foods)
  const metaCache = getPinnedMetaCache(foods)
  const results = []

  for (const [id, pinnedAt] of Object.entries(pins)) {
    let meta = metaCache.get(id)

    if (!meta) {
      const food = foodsById.get(id)

      if (!food) {
        continue
      }

      meta = createMeta(food)
      metaCache.set(id, meta)
    }

    if (!matchesBuckets(meta, included, excluded)) {
      continue
    }

    results.push({
      meta,
      pinnedAt,
      recentAt: recent[id] ?? 0
    })
  }

  results.sort((a, b) => (
    b.pinnedAt - a.pinnedAt ||
    a.meta.nameDe.localeCompare(b.meta.nameDe, 'de')
  ))

  return results.map(result => (
    toResult(result.meta, result.pinnedAt, result.recentAt)
  ))
}

/**
 * Sortierung: Pins zuerst, danach zuletzt verwendete Treffer (neueste
 * zuerst), dann die normale Relevanz. Innerhalb der letzten Gruppe
 * entscheidet der Such-Score.
 *
 * @param {Object} result
 * @param {Object} result.meta
 * @param {number} result.pinnedAt
 * @param {number} result.recentAt
 * @param {number} result.score
 * @returns {number}
 */
function compareResults(a, b) {
  if (a.pinned !== b.pinned) {
    return a.pinned ? -1 : 1
  }

  if (a.pinned && b.pinned) {
    return b.pinnedAt - a.pinnedAt ||
      a.meta.nameDe.localeCompare(b.meta.nameDe, 'de')
  }

  const aRecent = a.recentAt > 0
  const bRecent = b.recentAt > 0

  if (aRecent !== bRecent) {
    return aRecent ? -1 : 1
  }

  if (aRecent && bRecent) {
    return b.recentAt - a.recentAt ||
      b.score - a.score ||
      a.meta.nameDe.length - b.meta.nameDe.length ||
      a.meta.nameDe.localeCompare(b.meta.nameDe, 'de')
  }

  return b.score - a.score ||
    a.meta.nameDe.length - b.meta.nameDe.length ||
    a.meta.nameDe.localeCompare(b.meta.nameDe, 'de')
}

/**
 * @param {object} meta
 * @param {number} pinnedAt
 * @param {number} [recentAt]
 * @returns {object}
 */
function toResult(meta, pinnedAt, recentAt = 0) {
  return {
    ...meta.food,
    state: meta.state,
    stateBucket: meta.stateBucket,
    buckets: meta.buckets,
    pinned: pinnedAt > 0,
    pinnedAt,
    recent: recentAt > 0,
    recentAt
  }
}

/**
 * Prüft die Zustandsfilter.
 *
 * - `include` leer: alle Zustände.
 * - `include` gesetzt: mindestens ein Bucket des Lebensmittels muss passen.
 * - `exclude` gewinnt immer (für alte Aufrufer/Tests).
 *
 * @param {object} meta
 * @param {Set<string>} included
 * @param {Set<string>} excluded
 * @returns {boolean}
 */
function matchesBuckets(meta, included, excluded) {
  if (meta.buckets.some(bucket => excluded.has(bucket))) {
    return false
  }

  if (included.size === 0) {
    return true
  }

  return meta.buckets.some(bucket => included.has(bucket))
}

/**
 * Macht aus einer beliebigen Map foodId → Zeitstempel eine saubere
 * Kopie. Wird für Pins und "zuletzt verwendet" gleichermaßen genutzt.
 *
 * @param {unknown} pins
 * @returns {Object<string, number>}
 */
function normalizePins(pins) {
  if (
    pins === null ||
    typeof pins !== 'object' ||
    Array.isArray(pins)
  ) {
    return {}
  }

  const normalized = {}

  for (const [id, value] of Object.entries(pins)) {
    const timestamp = Number(value)

    if (
      id.length > 0 &&
      id !== '__proto__' &&
      id !== 'constructor' &&
      id !== 'prototype' &&
      Number.isFinite(timestamp) &&
      timestamp > 0
    ) {
      normalized[id] = timestamp
    }
  }

  return normalized
}

/**
 * @param {unknown} buckets
 * @returns {Set<string>}
 */
function normalizeBuckets(buckets) {
  if (!buckets) {
    return new Set()
  }

  if (Array.isArray(buckets)) {
    return new Set(buckets)
  }

  if (typeof buckets === 'object' && typeof buckets[Symbol.iterator] === 'function') {
    return new Set(buckets)
  }

  return new Set()
}

// endregion
