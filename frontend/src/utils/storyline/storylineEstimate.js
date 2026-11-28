/**
 * -------------------------------------------------------------------------
 * Storyline-Estimate
 *
 * Bewertet Kandidaten (Tree-Namen, Skill-Titel, Workout-Templates, Intents)
 * gegen die halb getippte Eingabe. Der beste Treffer steht in der
 * Vorschlagsliste ganz oben und wird per Tab ins Feld übernommen.
 *
 * Reihenfolge der Bewertung: exakt → Präfix → Wortanfang → enthält →
 * Gegenrichtung → kleine Tippfehler (Distanz ≤ 2). Groß-/Kleinschreibung
 * und Umlaute sind egal, weil vorher normalisiert wird.
 * -------------------------------------------------------------------------
 */

import {normalizeStorylineText} from '@/data/storyline/storylineIntents'

/**
 * Levenshtein-Distanz mit frühem Abbruch.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function editDistance(a, b) {
  if (a === b) {
    return 0
  }

  if (!a.length) {
    return b.length
  }

  if (!b.length) {
    return a.length
  }

  let previous = Array.from({length: b.length + 1}, (_, index) => index)

  for (let row = 1; row <= a.length; row += 1) {
    const current = [row]
    let rowMin = row

    for (let column = 1; column <= b.length; column += 1) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1
      const value = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + cost
      )

      current[column] = value
      rowMin = Math.min(rowMin, value)
    }

    if (rowMin > 2) {
      return 3
    }

    previous = current
  }

  return previous[b.length]
}

/**
 * Punktzahl eines einzelnen Suchbegriffs.
 *
 * @param {string} term Bereits normalisierter Begriff
 * @param {string} needle Bereits normalisierte Eingabe
 * @returns {number} 0 = kein Treffer
 */
function scoreTerm(term, needle) {
  if (!term || !needle) {
    return 0
  }

  if (term === needle) {
    return 1000
  }

  if (term.startsWith(needle)) {
    return 900 - Math.min(100, term.length - needle.length)
  }

  if (term.split(' ').some(word => word.startsWith(needle))) {
    return 800 - Math.min(100, term.length - needle.length)
  }

  const position = term.indexOf(needle)

  if (position >= 0) {
    return 700 - Math.min(100, position)
  }

  if (needle.includes(term)) {
    return 600 - Math.min(100, needle.length - term.length)
  }

  if (needle.length >= 3) {
    const distance = editDistance(term, needle)

    if (distance <= 2) {
      return 500 - distance * 50
    }
  }

  return 0
}

/**
 * Sortiert Kandidaten nach Passgenauigkeit; der beste Treffer steht vorn.
 *
 * @template T
 * @param {T[]} items
 * @param {string} query
 * @param {(item: T) => string[]} getTerms
 * @param {number} [limit]
 * @returns {T[]}
 */
export function rankStorylineCandidates(items, query, getTerms, limit = 8) {
  const needle = normalizeStorylineText(query)

  if (!needle) {
    return items.slice(0, limit)
  }

  const scored = items
    .map((item, index) => {
      const terms = (getTerms(item) ?? [])
        .map(term => normalizeStorylineText(term))
        .filter(Boolean)
      const score = terms.reduce(
        (best, term) => Math.max(best, scoreTerm(term, needle)),
        0
      )

      return {
        item,
        score,
        boost: Number(item?.rankBoost) || 0,
        index
      }
    })
    .filter(entry => entry.score > 0)

  scored.sort((a, b) =>
    b.score - a.score ||
    b.boost - a.boost ||
    a.index - b.index
  )

  return scored.slice(0, limit).map(entry => entry.item)
}
