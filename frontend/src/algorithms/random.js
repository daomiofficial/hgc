/**
 * -------------------------------------------------------------------------
 * Zufalls-Helfer für Algorithmen
 *
 * Reine Funktionen ohne Store-/DOM-Bezug. `rng` ist injizierbar, damit
 * Tests reproduzierbar bleiben (Default: Math.random).
 * -------------------------------------------------------------------------
 */

/**
 * Zieht ein Element gewichtet aus der Liste.
 *
 * @template T
 * @param {T[]} items
 * @param {(item: T) => number} getWeight
 * @param {() => number} rng
 * @returns {T|null}
 */
export function weightedPick(items, getWeight, rng = Math.random) {
  const weights = items.map(item => Math.max(0, Number(getWeight(item)) || 0))
  const total = weights.reduce((sum, weight) => sum + weight, 0)

  if (total <= 0) {
    return null
  }

  let roll = rng() * total

  for (let index = 0; index < items.length; index += 1) {
    roll -= weights[index]

    if (roll < 0) {
      return items[index]
    }
  }

  return items.at(-1) ?? null
}

/**
 * Gewichtete Zufallsauswahl ohne Wiederholung.
 *
 * @template T
 * @param {T[]} items
 * @param {number} count
 * @param {{getWeight?: (item: T) => number, rng?: () => number}} options
 * @returns {T[]}
 */
export function weightedSample(
  items,
  count,
  {getWeight = item => item.weight, rng = Math.random} = {}
) {
  const pool = items.filter(item => (Number(getWeight(item)) || 0) > 0)
  const result = []
  const limit = Math.max(0, Math.trunc(Number(count) || 0))

  while (pool.length > 0 && result.length < limit) {
    const picked = weightedPick(pool, getWeight, rng)

    if (!picked) {
      break
    }

    result.push(picked)
    pool.splice(pool.indexOf(picked), 1)
  }

  return result
}

/**
 * Abklingendes Gewicht für „zuletzt genutzt“.
 * Heute = 1, nach einer Halbwertszeit = 0,5 usw.
 *
 * @param {number|null} lastUsedAt
 * @param {number} now
 * @param {number} halfLifeDays
 * @returns {number}
 */
export function recencyWeight(
  lastUsedAt,
  now = Date.now(),
  halfLifeDays = 14
) {
  const timestamp = Number(lastUsedAt)

  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return 0
  }

  const ageDays = Math.max(0, (now - timestamp) / 86_400_000)

  return Math.pow(0.5, ageDays / Math.max(1, halfLifeDays))
}
