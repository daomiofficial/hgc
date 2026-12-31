/**
 * Shard-Zuordnung für den BLS-Katalog (Build-Skript + Runtime).
 *
 * Der Katalog wird deterministisch per FNV-1a-32-Hash der stabilen Food-ID
 * auf feste Buckets verteilt. Build-Skript und App müssen exakt denselben
 * Hash verwenden, deshalb liegt er hier an einer gemeinsamen Stelle.
 */

export const NUTRITION_SHARD_COUNT = 32

/**
 * @param {string} foodId z. B. "bls:C131000"
 * @param {number} [shardCount]
 * @returns {number} Bucket-Index 0 … shardCount - 1
 */
export function nutritionShardIndex (foodId, shardCount = NUTRITION_SHARD_COUNT) {
  const text = String(foodId ?? '')
  const count = Math.max(1, Math.trunc(Number(shardCount) || NUTRITION_SHARD_COUNT))
  let hash = 0x811c9dc5

  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }

  return hash % count
}
